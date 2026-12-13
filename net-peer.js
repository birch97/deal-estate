/* Deal Estate standalone: peer-to-peer rooms over PeerJS (WebRTC).
   Gives app.js the same presence/onPeers interface the claude.ai room capability offers.
   One browser in each room acts as the hub that relays presence; if it leaves, the rest re-elect one.
   Phones suspend pages in the background, so every link is watched with heartbeats and rebuilt when it dies. */
(function () {
  'use strict';
  window.__standalone = true;
  const PREFIX = 'dealestate-v1-';
  const OPTS = Object.assign({ debug: 0 }, window.__peerOpts || {});
  const BEAT = 3000, DEAD = 11000, OPEN_WAIT = 10000;
  const net = window.__netStatus = { state: 'idle', role: '', p2pFails: 0, lastErr: '', since: Date.now() };
  const setState = (s, role) => { net.state = s; if (role !== undefined) net.role = role; net.since = Date.now(); };
  function makeRoom(name) {
    const hubId = PREFIX + name;
    let peer = null, isHub = false, hubConn = null, myId = null, closed = false, rejoining = false, gen = 0;
    let lastHub = 0, openTimer = null;
    const conns = new Map(), heard = new Map(), all = new Map(), subs = new Set();
    let mine = {};
    const snap = () => [...all.entries()].filter(([, p]) => p).map(([pid, p]) => ({ peer: pid, by: null, isMe: pid === myId, sameTab: pid === myId, kind: 'viewer', guest: false, presence: p, updatedAt: Date.now() }));
    const emit = () => { const ps = snap(); subs.forEach(f => { try { f({ peers: ps, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); };
    const hubSend = () => { const msg = { t: 'all', all: [...all.entries()] }; conns.forEach(c => { if (c.open) try { c.send(msg); } catch (e) { } }); };
    function reset() { all.clear(); if (myId) all.set(myId, mine); }
    function start() {
      const g = ++gen;
      setState('connecting', '');
      return new Promise(resolve => {
        let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
        const p = new Peer(hubId, OPTS);
        p.on('open', id => {
          if (g !== gen) { try { p.destroy(); } catch (e) { } return; }
          peer = p; isHub = true; myId = id; reset(); setupHub(p); setState('ready', 'hub'); emit(); fin();
        });
        p.on('error', err => {
          net.lastErr = err.type;
          if (g !== gen) return;
          if (!done && err.type === 'unavailable-id') { done = true; try { p.destroy(); } catch (e) { } becomeClient(g).then(resolve); return; }
          console.warn('peer', err.type, err); fin();
          // A hub that lost its ID or its link to the server would sit alone while someone else takes the room: rebuild.
          if (peer === p) rejoin();
          else if (!peer) rejoin();
        });
        setTimeout(() => { if (!done && g === gen && !peer) { try { p.destroy(); } catch (e) { } fin(); rejoin(); } }, 12000);
      });
    }
    function setupHub(p) {
      p.on('connection', c => {
        c.on('open', () => { conns.set(c.peer, c); heard.set(c.peer, Date.now()); try { c.send({ t: 'all', all: [...all.entries()] }); } catch (e) { } });
        c.on('data', m => { heard.set(c.peer, Date.now()); if (m && m.t === 'p') { all.set(c.peer, m.p); emit(); hubSend(); } });
        const gone = () => { if (conns.get(c.peer) !== c) return; conns.delete(c.peer); heard.delete(c.peer); all.delete(c.peer); emit(); hubSend(); };
        c.on('close', gone); c.on('error', gone);
      });
      p.on('disconnected', () => {
        if (closed || peer !== p) return;
        setState('reconnecting', 'hub');
        try { p.reconnect(); } catch (e) { }
        // If the server gave our ID away meanwhile, reconnect fails: fall back to a fresh join.
        setTimeout(() => { if (peer === p && (p.disconnected || p.destroyed)) rejoin(); else if (peer === p) setState('ready', 'hub'); }, 4000);
      });
    }
    function becomeClient(g) {
      setState('connecting', 'client');
      return new Promise(resolve => {
        let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
        const p = new Peer(OPTS); peer = p; isHub = false;
        p.on('open', id => {
          if (g !== gen) return;
          myId = id; reset(); emit();
          const c = p.connect(hubId, { reliable: true }); hubConn = c;
          clearTimeout(openTimer);
          // The room server answered but the direct link to the hub never opened: usually a network that blocks peer-to-peer.
          openTimer = setTimeout(() => { if (hubConn === c && !c.open) { net.p2pFails++; setState('p2p-failed', 'client'); emit(); rejoin(); } }, OPEN_WAIT);
          c.on('open', () => { lastHub = Date.now(); net.p2pFails = 0; setState('ready', 'client'); try { c.send({ t: 'p', p: mine }); } catch (e) { } emit(); fin(); });
          c.on('data', m => { lastHub = Date.now(); if (m && m.t === 'all') { all.clear(); m.all.forEach(([k, v]) => all.set(k, v)); all.set(myId, mine); emit(); } });
          c.on('close', () => { if (hubConn === c) rejoin(); });
          c.on('error', () => { if (hubConn === c) rejoin(); });
        });
        p.on('error', err => { net.lastErr = err.type; console.warn('peer', err.type); if (g === gen && peer === p) rejoin(); fin(); });
        p.on('disconnected', () => { if (!closed && peer === p) try { p.reconnect(); } catch (e) { } });
        setTimeout(fin, 12000);
      });
    }
    function rejoin() {
      if (closed || rejoining) return; rejoining = true;
      gen++;
      const old = peer; peer = null; hubConn = null; isHub = false; conns.clear(); heard.clear(); clearTimeout(openTimer);
      try { old && old.destroy(); } catch (e) { }
      reset(); emit();
      if (net.state !== 'p2p-failed') setState('connecting', '');
      setTimeout(() => { rejoining = false; if (!closed) start(); }, 400 + Math.random() * 1600);
    }
    // Heartbeats: the hub rebroadcasts, clients echo presence. Silent links are treated as dead.
    const beat = setInterval(() => {
      if (closed) return;
      const now = Date.now();
      if (isHub && peer) {
        heard.forEach((t, pid) => { if (now - t > DEAD) { const c = conns.get(pid); conns.delete(pid); heard.delete(pid); all.delete(pid); try { c && c.close(); } catch (e) { } emit(); } });
        hubSend();
      } else if (hubConn && hubConn.open) {
        try { hubConn.send({ t: 'p', p: mine }); } catch (e) { }
        if (now - lastHub > DEAD) rejoin();
      }
    }, BEAT);
    // Coming back from another app (e.g. after sharing the invite): check every link at once.
    const wake = () => {
      if (closed || document.visibilityState === 'hidden') return;
      if (!peer) { if (!rejoining) rejoin(); return; }
      if (peer.destroyed) return rejoin();
      if (peer.disconnected) { try { peer.reconnect(); } catch (e) { } setTimeout(() => { if (peer && (peer.disconnected || peer.destroyed)) rejoin(); }, 3000); }
      if (!isHub && hubConn && hubConn.open && Date.now() - lastHub > 5000) rejoin();
    };
    document.addEventListener('visibilitychange', wake);
    addEventListener('pageshow', wake); addEventListener('online', wake);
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
      leave() {
        closed = true; clearInterval(beat); clearTimeout(openTimer);
        document.removeEventListener('visibilitychange', wake); removeEventListener('pageshow', wake); removeEventListener('online', wake);
        try { peer && peer.destroy(); } catch (e) { } subs.clear(); setState('idle', ''); return Promise.resolve();
      },
      _debug: () => ({ isHub, myId, conns: conns.size, hubOpen: !!(hubConn && hubConn.open), peers: all.size }),
    };
    addEventListener('pagehide', e => { if (!e.persisted) try { peer && peer.destroy(); } catch (x) { } });
    return R;
  }
  // In-app browsers (Instagram, Facebook, TikTok, Snapchat...) suspend and limit pages more than Safari or Chrome.
  const ua = navigator.userAgent || '';
  window.__inApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|TikTok|musical_ly|Snapchat|Line\/|LinkedInApp|Twitter|GSA\//.test(ua) ? (ua.match(/Instagram|FBAN|FBAV|Messenger|TikTok|Snapchat|Line|LinkedInApp|Twitter|GSA/) || ['an app'])[0].replace(/FBAN|FBAV/, 'Facebook').replace('GSA', 'Google app') : '';
  window.__mockRoom = {
    join: async n => { if (typeof Peer === 'undefined') throw new Error('PeerJS failed to load'); const r = makeRoom(n); await r._start(); return r; },
    presence() { return Promise.resolve(); }, onPeers() { return () => { }; },
  };
})();
