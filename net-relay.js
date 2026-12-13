/* Deal Estate standalone: online rooms through public MQTT relays.
   Every player connects out to the same free relay servers over secure WebSockets, so it works on any
   network (cellular, hotel Wi-Fi, other countries) with no direct device-to-device link and no account.
   Gives app.js the same presence/onPeers interface the claude.ai room capability offers.
   Two relays are used at once; messages are de-duplicated, so either one going down is harmless. */
(function () {
  'use strict';
  window.__standalone = true;
  const URLS = window.__mqttUrls || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const NS = 'dealestate/v2/';
  const BEAT = 4000, DEAD = 14000;
  const net = window.__netStatus = { state: 'idle', role: 'relay', relays: 0, lastErr: '', since: Date.now() };
  const rid = n => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(n)); for (let i = 0; i < n; i++) s += a[r[i] % a.length]; return s; };

  function makeRoom(name) {
    const topic = NS + name;
    const myId = 'u' + rid(10);
    let mine = {}, seq = 0, closed = false, pubTimer = null, helloReply = null;
    const others = new Map();   // id -> { p, seen, q }
    const subs = new Set();
    const snap = () => {
      const out = [{ peer: myId, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine, updatedAt: Date.now() }];
      others.forEach((o, id) => { if (o.p) out.push({ peer: id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: o.p, updatedAt: o.seen }); });
      return out;
    };
    const emit = () => { const ps = snap(); subs.forEach(f => { try { f({ peers: ps, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); };
    const clients = [];
    const live = () => clients.filter(c => c.connected);
    const status = () => { const n = live().length; net.relays = n; const s = closed ? 'idle' : n ? 'ready' : 'connecting'; if (s !== net.state) { net.state = s; net.since = Date.now(); } };
    function send(k) {
      const msg = JSON.stringify({ i: myId, q: ++seq, k, p: k === 'b' ? null : mine });
      live().forEach(c => { try { c.publish(topic, msg, { qos: 0 }); } catch (e) { } });
    }
    function onMsg(t, buf) {
      if (t !== topic) return;
      let m; try { m = JSON.parse(typeof buf === 'string' ? buf : new TextDecoder().decode(buf)); } catch (e) { return; }
      if (!m || typeof m.i !== 'string' || m.i === myId) return;
      const o = others.get(m.i);
      if (o && m.q <= o.q) return;            // already seen through the other relay
      if (m.k === 'b') { if (others.delete(m.i)) emit(); return; }
      others.set(m.i, { p: m.p || {}, seen: Date.now(), q: m.q });
      // someone new said hello: answer soon so they see us without waiting for a heartbeat
      if (m.k === 'h' && !helloReply) helloReply = setTimeout(() => { helloReply = null; send('p'); }, 150 + Math.random() * 350);
      emit();
    }
    const ready = new Promise(resolve => {
      let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
      URLS.forEach(url => {
        let c;
        try {
          c = mqtt.connect(url, { clientId: 'de_' + rid(12), clean: true, keepalive: 30, connectTimeout: 9000, reconnectPeriod: 2500, resubscribe: true });
        } catch (e) { net.lastErr = String(e && e.message || e); return; }
        clients.push(c);
        c.on('connect', () => {
          c.subscribe(topic, { qos: 0 }, err => {
            if (err) { net.lastErr = String(err.message || err); return; }
            status();
            try { c.publish(topic, JSON.stringify({ i: myId, q: ++seq, k: 'h', p: mine }), { qos: 0 }); } catch (e) { }
            fin();
          });
        });
        c.on('message', onMsg);
        c.on('close', status); c.on('offline', status);
        c.on('error', e => { net.lastErr = String(e && e.message || e); status(); });
      });
      setTimeout(fin, 12000);
    });
    const beat = setInterval(() => {
      if (closed) return;
      const now = Date.now(); let ch = false;
      others.forEach((o, id) => { if (now - o.seen > DEAD) { others.delete(id); ch = true; } });
      if (ch) emit();
      send('p'); status();
    }, BEAT);
    // Coming back from another app: reconnect at once and say hello so everyone resyncs.
    const wake = () => {
      if (closed || document.visibilityState === 'hidden') return;
      clients.forEach(c => { if (!c.connected && !c.reconnecting) try { c.reconnect(); } catch (e) { } });
      others.forEach(o => { o.seen = Date.now(); });   // don't drop everyone because our own timers were frozen
      setTimeout(() => send('h'), 300);
    };
    document.addEventListener('visibilitychange', wake);
    addEventListener('pageshow', wake); addEventListener('online', wake);
    const bye = () => { try { send('b'); } catch (e) { } };
    addEventListener('pagehide', bye);
    const R = {
      name, _ready: ready,
      presence(patch) {
        mine = Object.assign({}, mine);
        for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
        emit();
        if (!pubTimer) pubTimer = setTimeout(() => { pubTimer = null; send('p'); }, 40);
        return Promise.resolve();
      },
      onPeers(f) { subs.add(f); setTimeout(() => f({ peers: snap(), joined: [], left: [], updated: [] }), 0); return () => subs.delete(f); },
      peers: snap, connected: () => live().length > 0, onConnection(f) { setTimeout(() => f(live().length > 0)); return () => { }; },
      emit() { return Promise.resolve(); }, on() { return () => { }; },
      leave() {
        if (closed) return Promise.resolve();
        bye(); closed = true; clearInterval(beat); clearTimeout(pubTimer); clearTimeout(helloReply);
        document.removeEventListener('visibilitychange', wake); removeEventListener('pageshow', wake); removeEventListener('online', wake); removeEventListener('pagehide', bye);
        setTimeout(() => clients.forEach(c => { try { c.end(true); } catch (e) { } }), 200);
        subs.clear(); status(); return Promise.resolve();
      },
      _debug: () => ({ myId, relays: live().length, others: others.size }),
    };
    return R;
  }
  // In-app browsers (Instagram, Facebook, TikTok, Snapchat...) pause pages more aggressively than Safari or Chrome.
  const ua = navigator.userAgent || '';
  window.__inApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|TikTok|musical_ly|Snapchat|Line\/|LinkedInApp|Twitter|GSA\//.test(ua) ? (ua.match(/Instagram|FBAN|FBAV|Messenger|TikTok|Snapchat|Line|LinkedInApp|Twitter|GSA/) || ['an app'])[0].replace(/FBAN|FBAV/, 'Facebook').replace('GSA', 'Google app') : '';
  window.__mockRoom = {
    join: async n => { if (typeof mqtt === 'undefined') throw new Error('Relay library failed to load'); const r = makeRoom(n); await r._ready; return r; },
    presence() { return Promise.resolve(); }, onPeers() { return () => { }; },
  };
})();
