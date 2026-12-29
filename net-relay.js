/* Deal Estate standalone: online rooms through public MQTT relays.
   Every player connects out to the same free relay servers over secure WebSockets, so it works on any
   network (cellular, hotel Wi-Fi, other countries) with no direct device-to-device link and no account.
   Gives app.js the same presence/onPeers interface the claude.ai room capability offers.
   Two relays are used at once; messages are de-duplicated, so either one going down is harmless.
   Privacy: the relay never sees a room code or a readable message. The code is stretched with PBKDF2 into
   (1) an AES-GCM key that encrypts every message end to end and (2) an opaque topic id, so someone listening
   to every topic on a public relay sees only random-looking ids and ciphertext. */
(function () {
  'use strict';
  window.__standalone = true;
  const CFG = window.DE_CONFIG || {};
  const URLS = window.__mqttUrls || (CFG.relays && CFG.relays.length ? CFG.relays : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']);
  const NS = 'dealestate/v3/';
  const TE = new TextEncoder(), TD = new TextDecoder();
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function deriveRoom(name) {
    const base = await crypto.subtle.importKey('raw', TE.encode(name), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: TE.encode(((window.DE_CONFIG || {}).lab ? 'dealestate-lab/' : 'dealestate/') + 'v3/room'), iterations: 150000, hash: 'SHA-256' }, base, 384));
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { key, topic: NS + Array.from(bits.slice(32, 48), b => b.toString(16).padStart(2, '0')).join('') };
  }
  async function seal(key, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64(out);
  }
  async function open(key, str) {
    const u = unb64(str);
    return JSON.parse(TD.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12))));
  }
  const BEAT = 4000, DEAD = 14000;
  const net = window.__netStatus = { state: 'idle', role: 'relay', relays: 0, lastErr: '', since: Date.now() };
  const rid = n => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(n)); for (let i = 0; i < n; i++) s += a[r[i] % a.length]; return s; };

  function makeRoom(name) {
    let topic = null, key = null, byeMsg = null;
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
    function pub(msg) { live().forEach(c => { try { c.publish(topic, msg, { qos: 0 }); } catch (e) { } }); }
    function send(k) {
      if (!key) return;
      if (k === 'b') { if (byeMsg) pub(byeMsg); return; }
      seal(key, { i: myId, q: ++seq, k, p: mine }).then(pub, e => { net.lastErr = String(e && e.message || e); });
    }
    async function onMsg(t, buf) {
      if (t !== topic || !key) return;
      let m; try { m = await open(key, typeof buf === 'string' ? buf : TD.decode(buf)); } catch (e) { return; }   // not ours, or tampered
      if (!m || typeof m.i !== 'string' || m.i === myId) return;
      const o = others.get(m.i);
      if (m.k === 'b') { if (others.delete(m.i)) emit(); return; }
      if (o && m.q <= o.q) return;            // already seen through the other relay
      others.set(m.i, { p: m.p || {}, seen: Date.now(), q: m.q });
      // someone new said hello: answer soon so they see us without waiting for a heartbeat
      if (m.k === 'h' && !helloReply) helloReply = setTimeout(() => { helloReply = null; send('p'); }, 150 + Math.random() * 350);
      emit();
    }
    const ready = deriveRoom(name).then(async r => {
      topic = r.topic; key = r.key;
      byeMsg = await seal(key, { i: myId, q: Number.MAX_SAFE_INTEGER, k: 'b', p: null });
    }).then(() => new Promise(resolve => {
      let done = false; const fin = () => { if (!done) { done = true; resolve(); } };
      URLS.forEach(url => {
        let c;
        try {
          const opts = { clientId: 'de_' + rid(12), clean: true, keepalive: 30, connectTimeout: 9000, reconnectPeriod: 2500, resubscribe: true };
          if (CFG.relayUser) { opts.username = CFG.relayUser; opts.password = CFG.relayPass || ''; }
          c = mqtt.connect(url, opts);
        } catch (e) { net.lastErr = String(e && e.message || e); return; }
        clients.push(c);
        c.on('connect', () => {
          c.subscribe(topic, { qos: 0 }, err => {
            if (err) { net.lastErr = String(err.message || err); return; }
            status();
            seal(key, { i: myId, q: ++seq, k: 'h', p: mine }).then(msg => { try { c.publish(topic, msg, { qos: 0 }); } catch (e) { } });
            fin();
          });
        });
        c.on('message', onMsg);
        c.on('close', status); c.on('offline', status);
        c.on('error', e => { net.lastErr = String(e && e.message || e); status(); });
      });
      setTimeout(fin, 12000);
    }));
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
  // The MQTT library (~345 KB) is only needed for this fallback, so it loads on the first join instead of on every launch.
  let mqttLoad = null;
  const loadMqtt = () => typeof mqtt !== 'undefined' ? Promise.resolve() : mqttLoad || (mqttLoad = new Promise(ok => {
    const s = document.createElement('script'); s.src = 'vendor/mqtt.min.js';
    s.onload = () => ok(); s.onerror = () => { mqttLoad = null; ok(); }; // join() reports the failure; a later join retries
    document.head.appendChild(s);
  }));
  window.__mockRoom = {
    join: async n => { await loadMqtt(); if (typeof mqtt === 'undefined') throw new Error('Relay library failed to load'); const r = makeRoom(n); await r._ready; return r; },
    presence() { return Promise.resolve(); }, onPeers() { return () => { }; },
  };
})();
