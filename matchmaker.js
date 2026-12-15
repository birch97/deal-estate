/* Deal Estate — Quick Play matchmaking.
   app.js only talks to this interface, so the backend can change without touching the game:

     const h = MATCH.search(profile, { onUpdate(u), onMatch(m) });   // profile: { pid, name, hue, av }
       onUpdate({ phase: 'search' | 'count', players: [profile...], endsAt })   // endsAt: local ms timestamp, phase 'count' only
       onMatch({ code, host: true | false, ids: [pid...] })                     // then join room `code` as usual
     h.cancel()

   Rules (Alex's spec):
   - A lone player keeps searching until a second human is found. No "play with bots now" option.
   - Once two humans are matched, a countdown starts. Every new human who joins the group restarts it.
   - When the countdown ends (or the table is full of humans) the group goes to a fresh room, and the host fills
     the empty seats with bots.

   Backend today: 'relay'. Every searcher joins one shared, encrypted lobby room on the public MQTT relays and
   publishes a small presence record. The oldest searcher in each group of up to `tableSize` is that group's
   leader: it runs the countdown, picks a room code and hosts the game. Everyone runs the same sort, so no server
   is needed. Later this moves to a Cloudflare Worker + Durable Object that holds the queue (see docs/BACKEND.md);
   only this file changes. */
(function () {
  'use strict';
  const CFG = (window.DE_CONFIG && window.DE_CONFIG.quickPlay) || {};
  const COUNT_MS = Math.min(15, Math.max(5, CFG.countdownSec || 12)) * 1000;
  const TABLE = Math.min(5, Math.max(2, CFG.tableSize || 4));
  const LOBBY = 'de-quickplay-v1';
  const genCode = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.random() * a.length | 0]; return s; };
  const cmp = (a, b) => (a.t - b.t) || (a.pid < b.pid ? -1 : a.pid > b.pid ? 1 : 0);
  const prof = q => ({ pid: q.pid, name: q.name, hue: q.hue, av: q.av });

  function relaySearch(roomApi, me, cb) {
    let room = null, unsub = null, done = false, tick = null, peers = [];
    const mine = { v: 1, pid: me.pid, name: me.name, hue: me.hue | 0, av: me.av | 0, t: Date.now() };
    // leader state
    let group = [], deadline = 0, lastPub = 0;
    // follower state: best local estimate of each leader deadline
    const est = new Map();   // leaderPid + ':' + dl -> local deadline
    let lastUpd = '';

    const pub = patch => { Object.assign(mine, patch); if (room) room.presence({ qp: Object.assign({}, mine) }).catch(() => { }); };
    function update(u) { const k = JSON.stringify([u.phase, u.players.map(p => p.pid), u.endsAt ? Math.round(u.endsAt / 250) : 0]); if (k !== lastUpd) { lastUpd = k; try { cb.onUpdate && cb.onUpdate(u); } catch (e) { console.error(e); } } }
    function finish(m) {
      if (done) return; done = true; clearInterval(tick);
      try { cb.onMatch && cb.onMatch(m); } catch (e) { console.error(e); }
      // the leader stays a moment so followers who missed a message still see the room code
      setTimeout(close, m.host ? 4000 : 300);
    }
    function close() { clearInterval(tick); if (unsub) { try { unsub(); } catch (e) { } unsub = null; } if (room) { const r = room; room = null; r.presence({ qp: null }).catch(() => { }); if (r !== roomApi && r.leave) r.leave().catch(() => { }); } }

    function step() {
      if (done || !room) return;
      const now = Date.now();
      const all = [mine];
      for (const p of peers) { const q = p.presence && p.presence.qp; if (!p.isMe && q && q.v === 1 && typeof q.pid === 'string' && q.pid !== me.pid && typeof q.t === 'number') all.push(Object.assign({ seen: p.updatedAt || now }, q)); }
      // anyone already sent to a room is out of the queue
      const gone = new Set(); all.forEach(q => { if (q.go && Array.isArray(q.go.ids)) q.go.ids.forEach(id => gone.add(id)); });
      // a leader that has sent me to a room: go
      for (const q of all) if (q !== mine && q.go && typeof q.go.code === 'string' && Array.isArray(q.go.ids) && q.go.ids.includes(me.pid)) return finish({ code: q.go.code, host: false, ids: q.go.ids.slice(), hostPid: q.pid });
      const queue = all.filter(q => !gone.has(q.pid)).sort(cmp);
      const at = queue.indexOf(mine); if (at < 0) return;
      const g = queue.slice(at - at % TABLE, at - at % TABLE + TABLE);
      if (g[0] === mine) {
        // leader: run the countdown
        const ids = g.map(q => q.pid);
        const added = ids.some(id => !group.includes(id));
        group = ids;
        if (ids.length < 2) deadline = 0;
        else if (added || !deadline) deadline = now + COUNT_MS;    // a new human restarts the countdown
        if (ids.length >= 2 && (now >= deadline || ids.length >= TABLE)) {
          const code = genCode(); pub({ m: null, go: { code, ids } });
          return finish({ code, host: true, ids });
        }
        const m = ids.length >= 2 ? { ids, dl: deadline, at: now } : null;
        if (added || (m && now - lastPub > 1000) || (!m && mine.m)) { lastPub = now; pub({ m }); }
        update(ids.length >= 2 ? { phase: 'count', players: g.map(prof), endsAt: deadline } : { phase: 'search', players: [prof(mine)], waiting: queue.length });
        return;
      }
      // follower: show the countdown of the leader that has picked me
      if (mine.m) pub({ m: null });
      const L = all.find(q => q !== mine && q.m && Array.isArray(q.m.ids) && q.m.ids.includes(me.pid) && typeof q.m.dl === 'number');
      if (L) {
        const k = L.pid + ':' + L.m.dl, guess = L.seen + (L.m.dl - (L.m.at || L.m.dl));
        const local = Math.min(est.has(k) ? est.get(k) : Infinity, guess, now + COUNT_MS);
        est.set(k, local); if (est.size > 40) est.delete(est.keys().next().value);
        const byId = new Map(all.map(q => [q.pid, q]));
        update({ phase: 'count', players: L.m.ids.map(id => byId.get(id)).filter(Boolean).map(prof), endsAt: local });
      } else update({ phase: 'search', players: [prof(mine)], waiting: queue.length });
    }

    (async () => {
      try { room = await roomApi.join(LOBBY); } catch (e) { room = null; }
      if (done) { if (room && room !== roomApi && room.leave) room.leave().catch(() => { }); room = null; return; }
      if (!room) { try { cb.onError && cb.onError('Could not reach the matchmaking lobby'); } catch (e) { } return; }
      unsub = room.onPeers(ch => { peers = ch.peers || []; step(); });
      pub({});
      tick = setInterval(step, 250);
      step();
    })();
    update({ phase: 'search', players: [prof(mine)] });
    return { cancel() { if (done) return; done = true; close(); } };
  }

  window.MATCH = {
    COUNT_MS, TABLE,
    backend: 'relay',
    search(roomApi, me, cb) { return relaySearch(roomApi, me, cb); },
  };
})();
