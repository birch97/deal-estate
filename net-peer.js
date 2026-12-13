/* Deal Estate standalone: peer-to-peer rooms over PeerJS (WebRTC).
   Gives app.js the same presence/onPeers interface the claude.ai room capability offers.
   One browser in each room acts as the hub that relays presence; if it leaves, the rest re-elect one. */
(function () {
  'use strict';
  window.__standalone = true;
  const PREFIX = 'dealestate-v1-';
  const OPTS = Object.assign({ debug: 0 }, window.__peerOpts || {});
  function makeRoom(name) {
    const hubId = PREFIX + name;
    let peer = null, isHub = false, hubConn = null, myId = null, closed = false, rejoining = false;
    const conns = new Map(), all = new Map(), subs = new Set();
    let mine = {};
    const snap = () => [...all.entries()].filter(([, p]) => p).map(([pid, p]) => ({ peer: pid, by: null, isMe: pid === myId, sameTab: pid === myId, kind: 'viewer', guest: false, presence: p, updatedAt: Date.now() }));
    const emit = () => { const ps = snap(); subs.forEach(f => { try { f({ peers: ps, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); };
    const hubSend = () => { const msg = { t: 'all', all: [...all.entries()] }; conns.forEach(c => { if (c.open) try { c.send(msg); } catch (e) { } }); };
    function reset() { all.clear(); if (myId) all.set(myId, mine); }
    function start() {
      return new Promise(resolve => {
        let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
        const p = new Peer(hubId, OPTS);
        p.on('open', id => { peer = p; isHub = true; myId = id; reset(); setupHub(); emit(); fin(); });
        p.on('error', err => {
          if (!done && err.type === 'unavailable-id') { done = true; try { p.destroy(); } catch (e) { } becomeClient().then(resolve); return; }
          console.warn('peer', err.type, err); fin();
          if (isHub && peer === p && (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error')) rejoin();
        });
        setTimeout(fin, 12000);
      });
    }
    function setupHub() {
      peer.on('connection', c => {
        c.on('open', () => { conns.set(c.peer, c); try { c.send({ t: 'all', all: [...all.entries()] }); } catch (e) { } });
        c.on('data', m => { if (m && m.t === 'p') { all.set(c.peer, m.p); emit(); hubSend(); } });
        const gone = () => { if (!conns.has(c.peer)) return; conns.delete(c.peer); all.delete(c.peer); emit(); hubSend(); };
        c.on('close', gone); c.on('error', gone);
      });
      peer.on('disconnected', () => { if (!closed) try { peer.reconnect(); } catch (e) { } });
    }
    function becomeClient() {
      return new Promise(resolve => {
        let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
        const p = new Peer(OPTS); peer = p; isHub = false;
        p.on('open', id => {
          myId = id; reset(); emit();
          const c = p.connect(hubId, { reliable: true }); hubConn = c;
          c.on('open', () => { try { c.send({ t: 'p', p: mine }); } catch (e) { } fin(); });
          c.on('data', m => { if (m && m.t === 'all') { all.clear(); m.all.forEach(([k, v]) => all.set(k, v)); all.set(myId, mine); emit(); } });
          c.on('close', () => { if (hubConn === c) rejoin(); });
          c.on('error', () => { if (hubConn === c) rejoin(); });
        });
        p.on('error', err => { console.warn('peer', err.type); if (err.type === 'peer-unavailable' || err.type === 'network') rejoin(); fin(); });
        setTimeout(fin, 12000);
      });
    }
    function rejoin() {
      if (closed || rejoining) return; rejoining = true;
      const old = peer; peer = null; hubConn = null; conns.clear();
      try { old && old.destroy(); } catch (e) { }
      reset(); emit();
      setTimeout(() => { rejoining = false; if (!closed) start(); }, 400 + Math.random() * 1600);
    }
    const R = {
      name,
      _start: start,
      presence(patch) {
        mine = Object.assign({}, mine);
        for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
        if (myId) all.set(myId, mine);
        if (isHub) { emit(); hubSend(); }
        else { if (hubConn && hubConn.open) try { hubConn.send({ t: 'p', p: mine }); } catch (e) { } emit(); }
        return Promise.resolve();
      },
      onPeers(f) { subs.add(f); setTimeout(() => f({ peers: snap(), joined: [], left: [], updated: [] }), 0); return () => subs.delete(f); },
      peers: snap, connected: () => !!peer, onConnection(f) { setTimeout(() => f(!!peer)); return () => { }; },
      emit() { return Promise.resolve(); }, on() { return () => { }; },
      leave() { closed = true; try { peer && peer.destroy(); } catch (e) { } subs.clear(); return Promise.resolve(); },
    };
    addEventListener('pagehide', () => { try { peer && peer.destroy(); } catch (e) { } });
    return R;
  }
  window.__mockRoom = {
    join: async n => { if (typeof Peer === 'undefined') throw new Error('PeerJS failed to load'); const r = makeRoom(n); await r._start(); return r; },
    presence() { return Promise.resolve(); }, onPeers() { return () => { }; },
  };
})();
