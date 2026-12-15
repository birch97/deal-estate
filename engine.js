/* Deal Estate — rules engine, deck and bots. Pure logic, runs in browser and Node. */
(function (root) {
  'use strict';

  // Each property card is a real world location. `loc` holds the place data so later features
  // (maps, flags, travel themes) can build on it; `names` is derived from it for the deck.
  // `place` names a set that is all one country.
  const COL = {
    br: { n: 'Brown', hex: '#8a5530', sz: 2, r: [1, 2], v: 1, place: 'Portugal', loc: [
      { nm: 'Lisbon', country: 'Portugal', cc: 'PT' }, { nm: 'Porto', country: 'Portugal', cc: 'PT' }] },
    lb: { n: 'Sky', hex: '#63c6ef', sz: 3, r: [1, 2, 3], v: 1, loc: [
      { nm: 'Mexico City', country: 'Mexico', cc: 'MX' }, { nm: 'Buenos Aires', country: 'Argentina', cc: 'AR' }, { nm: 'Rio de Janeiro', country: 'Brazil', cc: 'BR' }] },
    pk: { n: 'Pink', hex: '#e2549a', sz: 3, r: [1, 2, 4], v: 2, loc: [
      { nm: 'Cairo', country: 'Egypt', cc: 'EG' }, { nm: 'Istanbul', country: 'Türkiye', cc: 'TR' }, { nm: 'Marrakesh', country: 'Morocco', cc: 'MA' }] },
    or: { n: 'Orange', hex: '#f08a24', sz: 3, r: [1, 3, 5], v: 2, loc: [
      { nm: 'Sydney', country: 'Australia', cc: 'AU' }, { nm: 'Tokyo', country: 'Japan', cc: 'JP' }, { nm: 'Seoul', country: 'South Korea', cc: 'KR' }] },
    rd: { n: 'Red', hex: '#dc3434', sz: 3, r: [2, 3, 6], v: 3, place: 'Italy', loc: [
      { nm: 'Rome', country: 'Italy', cc: 'IT' }, { nm: 'Milan', country: 'Italy', cc: 'IT' }, { nm: 'Venice', country: 'Italy', cc: 'IT' }] },
    ye: { n: 'Yellow', hex: '#f4cd25', sz: 3, r: [2, 4, 6], v: 3, loc: [
      { nm: 'Paris', country: 'France', cc: 'FR' }, { nm: 'Barcelona', country: 'Spain', cc: 'ES' }, { nm: 'Amsterdam', country: 'Netherlands', cc: 'NL' }] },
    gr: { n: 'Green', hex: '#26985a', sz: 3, r: [2, 4, 7], v: 4, place: 'USA', loc: [
      { nm: 'New York', country: 'USA', cc: 'US' }, { nm: 'Los Angeles', country: 'USA', cc: 'US' }, { nm: 'Chicago', country: 'USA', cc: 'US' }] },
    db: { n: 'Navy', hex: '#2747a8', sz: 2, r: [3, 8], v: 4, loc: [
      { nm: 'London', country: 'United Kingdom', cc: 'GB' }, { nm: 'Dubai', country: 'UAE', cc: 'AE' }] },
    rr: { n: 'Transit', hex: '#33302e', sz: 4, r: [1, 2, 3, 4], v: 2, loc: [
      { nm: 'JFK Airport', country: 'USA', cc: 'US', kind: 'air' }, { nm: 'Orient Express', country: 'Europe', kind: 'rail' },
      { nm: 'Panama Canal', country: 'Panama', cc: 'PA', kind: 'sea' }, { nm: 'London Underground', country: 'United Kingdom', cc: 'GB', kind: 'metro' }] },
    ut: { n: 'Utility', hex: '#8fc7a0', sz: 2, r: [1, 2], v: 2, loc: [
      { nm: 'Hoover Dam', country: 'USA', cc: 'US' }, { nm: 'Suez Canal', country: 'Egypt', cc: 'EG' }] },
  };
  Object.values(COL).forEach(C => { C.names = C.loc.map(l => l.nm); });
  const CK = Object.keys(COL);
  const NOBUILD = { rr: 1, ut: 1 };

  const ACT = {
    brk: { n: 'Hostile Takeover', v: 5, d: 'Take a complete property set from any player, buildings included.' },
    no: { n: 'Nope!', v: 4, d: 'Cancel an action played against you. Can be Noped back.' },
    sly: { n: 'Swipe', v: 3, d: 'Take one property from any player. Not from a complete set.' },
    swap: { n: 'Swap', v: 3, d: 'Trade one of your properties for one of another player’s. Not from complete sets.' },
    debt: { n: 'Collect Debt', v: 3, d: 'One player of your choice pays you $5M.' },
    bday: { n: 'Party Time!', v: 2, d: 'Every other player pays you $2M.' },
    go: { n: 'Payday', v: 1, d: 'Draw 2 extra cards.' },
    house: { n: 'House', v: 3, d: 'Add to a complete set. Rent +$3M. Not on Transit or Utilities.' },
    hotel: { n: 'Hotel', v: 4, d: 'Add to a complete set that has a House. Rent +$4M.' },
    dbl: { n: 'Double Rent', v: 1, d: 'Play with a Rent card to double the rent. Counts as a play.' },
  };

  // ---------- deck ----------
  const D = [];
  function add(n, o) { for (let i = 0; i < n; i++) D.push(Object.assign({ id: D.length }, o)); }
  [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]].forEach(([v, n]) => add(n, { t: 'm', v }));
  CK.forEach(c => COL[c].loc.forEach((l, li) => add(1, { t: 'p', c, v: COL[c].v, nm: l.nm, li })));
  [[['db', 'gr'], 4], [['gr', 'rr'], 4], [['ut', 'rr'], 2], [['lb', 'rr'], 4], [['lb', 'br'], 1], [['pk', 'or'], 2], [['pk', 'or'], 2], [['rd', 'ye'], 3], [['rd', 'ye'], 3]]
    .forEach(([cs, v]) => add(1, { t: 'w', cs, v }));
  add(2, { t: 'w', cs: CK.slice(), v: 0, multi: 1 });
  add(2, { t: 'r', cs: CK.slice(), v: 3, multi: 1 });
  [['gr', 'db'], ['rd', 'ye'], ['pk', 'or'], ['lb', 'br'], ['rr', 'ut']].forEach(cs => add(2, { t: 'r', cs, v: 1 }));
  [['brk', 2], ['no', 3], ['sly', 3], ['swap', 4], ['debt', 3], ['bday', 3], ['go', 10], ['house', 3], ['hotel', 2], ['dbl', 2]]
    .forEach(([a, n]) => add(n, { t: 'a', a, v: ACT[a].v }));
  if (D.length !== 106) throw new Error('deck size ' + D.length);

  function cardName(id) {
    const d = D[id];
    if (d.t === 'm') return '$' + d.v + 'M';
    if (d.t === 'p') return d.nm;
    if (d.t === 'w') return d.multi ? 'Rainbow Wild' : COL[d.cs[0]].n + '/' + COL[d.cs[1]].n + ' Wild';
    if (d.t === 'r') return d.multi ? 'Any-color Rent' : COL[d.cs[0]].n + '/' + COL[d.cs[1]].n + ' Rent';
    return ACT[d.a].n;
  }

  // ---------- helpers ----------
  function shuffle(a, rnd) { rnd = rnd || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const isFull = s => s.k.length >= COL[s.c].sz;
  function fullColors(p) { const o = {}; p.s.forEach(s => { if (isFull(s)) o[s.c] = 1; }); return Object.keys(o); }
  function bankTotal(p) { return p.b.reduce((t, id) => t + D[id].v, 0); }
  function setOf(p, id) { return p.s.find(s => s.k.includes(id)); }
  function inFullSet(p, id) { const s = setOf(p, id); return !!(s && isFull(s)); }
  function rentFor(p, c) {
    let best = 0;
    p.s.forEach(s => {
      if (s.c !== c || !s.k.length) return;
      const n = Math.min(s.k.length, COL[c].sz);
      let r = COL[c].r[n - 1];
      if (isFull(s)) { if (s.h != null) r += 3; if (s.t != null) r += 4; }
      best = Math.max(best, r);
    });
    return best;
  }
  function payables(p) {
    const out = p.b.slice();
    p.s.forEach(s => { s.k.forEach(id => { if (D[id].v > 0) out.push(id); }); if (s.h != null) out.push(s.h); if (s.t != null) out.push(s.t); });
    return out;
  }
  function assetTotal(p) { return payables(p).reduce((t, id) => t + D[id].v, 0); }

  // rebuild one player's sets: chunk cards per color into full sets, keep buildings on full ones
  function normalize(p) {
    const byC = {}; const bh = {}; const bt = {};
    p.s.forEach(s => {
      (byC[s.c] = byC[s.c] || []).push(...s.k);
      if (s.h != null) (bh[s.c] = bh[s.c] || []).push(s.h);
      if (s.t != null) (bt[s.c] = bt[s.c] || []).push(s.t);
    });
    const out = [];
    const order = [];
    p.s.forEach(s => { if (!order.includes(s.c)) order.push(s.c); });
    order.forEach(c => {
      const cards = byC[c] || []; const sz = COL[c].sz;
      // non-multi first so a set is anchored by real properties
      cards.sort((a, b) => (D[a].multi ? 1 : 0) - (D[b].multi ? 1 : 0));
      const hs = bh[c] || [], ts = bt[c] || [];
      for (let i = 0; i < cards.length; i += sz) {
        const s = { c, k: cards.slice(i, i + sz), h: null, t: null };
        if (isFull(s) && !NOBUILD[c]) {
          if (hs.length) s.h = hs.shift();
          if (s.h != null && ts.length) s.t = ts.shift();
        }
        out.push(s);
      }
      hs.concat(ts).forEach(id => p.b.push(id)); // orphaned buildings fall to the bank
    });
    p.s = out.filter(s => s.k.length);
  }
  function addProp(p, id, c) { p.s.push({ c, k: [id], h: null, t: null }); normalize(p); }
  function bestColor(p, id) {
    const d = D[id];
    if (d.t === 'p') return d.c;
    let best = d.cs[0], bs = -1;
    d.cs.forEach(c => {
      const have = p.s.filter(s => s.c === c).reduce((t, s) => t + s.k.length, 0);
      const need = COL[c].sz;
      const sc = have >= need ? -1 + have / 10 : have + COL[c].r[Math.min(have, need - 1)] / 10;
      if (sc > bs) { bs = sc; best = c; }
    });
    return best;
  }
  function removeCard(p, id) {
    let i = p.h.indexOf(id); if (i >= 0) { p.h.splice(i, 1); return 'h'; }
    i = p.b.indexOf(id); if (i >= 0) { p.b.splice(i, 1); return 'b'; }
    for (const s of p.s) {
      i = s.k.indexOf(id); if (i >= 0) { s.k.splice(i, 1); return 's'; }
      if (s.h === id) { s.h = null; return 'bh'; }
      if (s.t === id) { s.t = null; return 'bt'; }
    }
    return null;
  }

  // ---------- state ----------
  function newGame(code, host) {
    return { v: 1, code, ph: 'lobby', p: [], deck: [], disc: [], turn: 0, plays: 0, pend: null, log: [], ln: 0, win: -1, ack: {}, host };
  }
  const NAV = 5;
  function freeAvatar(S, want, skip) {
    const used = S.p.filter(p => p !== skip).map(p => p.av);
    want = want | 0;
    if (want >= 0 && want < NAV && !used.includes(want)) return want;
    for (let i = 0; i < NAV; i++) if (!used.includes(i)) return i;
    return 0;
  }
  function addPlayer(S, id, n, hu, bot, av) {
    if (S.ph !== 'lobby' || S.p.length >= 5 || S.p.some(p => p.id === id)) return false;
    S.p.push({ id, n: String(n || 'Player').slice(0, 14), hu: hu | 0, av: freeAvatar(S, av == null ? -1 : av), bot: bot ? 1 : 0, away: 0, h: [], b: [], s: [] });
    return true;
  }
  function log(S, m, pi, k, x) { S.ln++; S.log.push({ n: S.ln, m, p: pi == null ? -1 : pi, k: k || '', x: x == null ? 0 : x }); if (S.log.length > 7) S.log.shift(); }
  function draw(S, pi, n) {
    const p = S.p[pi]; let got = 0;
    for (let i = 0; i < n; i++) {
      if (!S.deck.length) {
        if (!S.disc.length) break;
        S.deck = shuffle(S.disc.splice(0)); log(S, 'Discards shuffled into a new draw pile', -1, 'shuf');
      }
      p.h.push(S.deck.pop()); got++;
    }
    return got;
  }
  function start(S) {
    if (S.ph !== 'lobby' && S.ph !== 'over') return 'Game already running';
    if (S.p.length < 2) return 'Need at least 2 players';
    S.p.forEach(p => { p.h = []; p.b = []; p.s = []; });
    S.deck = shuffle(D.map(d => d.id)); S.disc = []; S.pend = null; S.win = -1; S.plays = 0;
    S.ph = 'roll'; S.turn = 0;
    S.roll = { need: S.p.map((_, i) => i), r: {}, round: 1, tie: [] };
    log(S, 'New game! Roll the die to see who goes first', -1, 'start');
    return null;
  }
  function rollDie(S, pi) {
    const R = S.roll;
    if (!R || !R.need.includes(pi)) return 'You don\u2019t need to roll';
    if (R.r[pi] != null) return 'You already rolled';
    const v = 1 + Math.floor(Math.random() * 6);
    R.r[pi] = v;
    log(S, S.p[pi].n + ' rolls a ' + v, pi, 'dice', v);
    if (R.need.every(i => R.r[i] != null)) {
      const hi = Math.max(...R.need.map(i => R.r[i]));
      const top = R.need.filter(i => R.r[i] === hi);
      if (top.length > 1) {
        R.tie = top.slice(); R.prev = Object.assign({}, R.r);
        log(S, 'Tie on ' + hi + '! ' + top.map(i => S.p[i].n).join(' and ') + ' roll again', -1, 'tie', hi);
        R.need = top; R.r = {}; R.round++;
      } else {
        const w = top[0];
        S.p.forEach((p, i) => draw(S, i, 5));
        S.ph = 'play'; S.turn = w; S.roll = null;
        log(S, S.p[w].n + ' rolled highest and goes first!', w, 'first', hi);
        beginTurn(S);
      }
    }
    return null;
  }
  function rollWaiting(S) { return S.ph === 'roll' && S.roll ? S.roll.need.filter(i => S.roll.r[i] == null) : []; }
  function beginTurn(S) {
    const p = S.p[S.turn]; S.plays = 0;
    const n = draw(S, S.turn, p.h.length ? 2 : 5);
    log(S, p.n + ' draws ' + n, S.turn, 'turn');
  }
  function checkWin(S) {
    if (S.ph !== 'play') return;
    const order = S.p.map((_, i) => (S.turn + i) % S.p.length);
    for (const i of order) if (fullColors(S.p[i]).length >= 3) {
      S.ph = 'over'; S.win = i; S.pend = null; log(S, S.p[i].n + ' wins with three complete sets!', i, 'win'); return;
    }
  }
  function noteComplete(S, pi, before) {
    const after = fullColors(S.p[pi]);
    after.forEach(c => { if (!before.includes(c)) log(S, S.p[pi].n + ' completes the ' + COL[c].n + ' set!', pi, 'set', c); });
  }

  const PEND_WORD = { pay: 'pay', sly: 'Swipe', swap: 'Swap', brk: 'Hostile Takeover' };

  // ---------- actions ----------
  // returns error string or null; mutates S
  function apply(S, pi, m) {
    if (!m || typeof m !== 'object') return 'Bad move';
    const P = S.p[pi];
    if (!P) return 'Not a player';
    if (S.ph === 'roll') return m.k === 'roll' ? rollDie(S, pi) : 'Roll the die first';
    if (S.ph !== 'play') return 'Game is not running';
    if (m.k === 'no' || m.k === 'ok') return respond(S, pi, m);
    if (S.turn !== pi) return 'Not your turn';
    if (S.pend) return 'Waiting for others to respond';
    const before = fullColors(P);
    let e = null;
    if (m.k === 'play') e = play(S, pi, m);
    else if (m.k === 'move') e = moveWild(S, pi, m);
    else if (m.k === 'end') e = endTurn(S, pi, m);
    else e = 'Unknown move';
    if (!e) { if (S.ph === 'play' && S.turn === pi) noteComplete(S, pi, before); checkWin(S); }
    return e;
  }

  function moveWild(S, pi, m) {
    const P = S.p[pi]; const id = m.id | 0; const d = D[id];
    if (!d || d.t !== 'w') return 'Not a wild card';
    const s = setOf(P, id); if (!s) return 'You don’t have that card on the table';
    if (!d.cs.includes(m.c)) return 'That wild can’t be that color';
    if (s.c === m.c) return null;
    s.k.splice(s.k.indexOf(id), 1);
    P.s.push({ c: m.c, k: [id], h: null, t: null }); normalize(P);
    log(S, P.n + ' moves a wild to ' + COL[m.c].n, pi, 'move');
    return null;
  }

  function endTurn(S, pi, m) {
    const P = S.p[pi];
    const over = P.h.length - 7;
    if (over > 0) {
      const ds = Array.isArray(m.disc) ? m.disc.map(x => x | 0) : [];
      if (ds.length !== over || new Set(ds).size !== over || !ds.every(id => P.h.includes(id))) return 'Discard ' + over + ' card' + (over > 1 ? 's' : '');
      ds.forEach(id => { P.h.splice(P.h.indexOf(id), 1); S.disc.push(id); });
      log(S, P.n + ' discards ' + over, pi, 'disc');
    }
    S.turn = (S.turn + 1) % S.p.length;
    beginTurn(S);
    return null;
  }

  function play(S, pi, m) {
    const P = S.p[pi]; const id = m.id | 0; const d = D[id];
    if (!d || !P.h.includes(id)) return 'That card isn’t in your hand';
    if (S.plays >= 3) return 'No plays left this turn';
    const others = S.p.map((_, i) => i).filter(i => i !== pi);
    const tp = m.tp | 0; const T = S.p[tp];
    const validTarget = () => T && tp !== pi;
    if (m.as === 'bank') {
      if (d.t === 'p' || d.t === 'w') return 'Properties can’t go in the bank';
      P.h.splice(P.h.indexOf(id), 1); P.b.push(id); S.plays++;
      log(S, P.n + ' banks ' + cardName(id) + (d.t === 'm' ? '' : ' as $' + d.v + 'M'), pi, 'bank');
      return null;
    }
    if (d.t === 'm') return 'Money can only be banked';
    if (d.t === 'p' || d.t === 'w') {
      const c = d.t === 'p' ? d.c : m.c;
      if (d.t === 'w' && !d.cs.includes(c)) return 'Pick a color for the wild';
      P.h.splice(P.h.indexOf(id), 1); addProp(P, id, c); S.plays++;
      log(S, P.n + ' plays ' + (d.t === 'p' ? d.nm : 'a wild as ' + COL[c].n), pi, 'prop');
      return null;
    }
    const discard = () => { P.h.splice(P.h.indexOf(id), 1); S.disc.push(id); };
    if (d.t === 'r') {
      const c = m.c; if (!d.cs.includes(c)) return 'Pick a color this rent card covers';
      const base = rentFor(P, c); if (!base) return 'You have no ' + COL[c].n + ' properties';
      let dbl = Array.isArray(m.dbl) ? [...new Set(m.dbl.map(x => x | 0))] : [];
      if (!dbl.every(x => P.h.includes(x) && D[x].t === 'a' && D[x].a === 'dbl')) return 'Bad Double Rent';
      if (S.plays + 1 + dbl.length > 3) return 'Not enough plays left for that';
      if (d.multi && !validTarget()) return 'Pick a player to charge';
      discard(); dbl.forEach(x => { P.h.splice(P.h.indexOf(x), 1); S.disc.push(x); });
      S.plays += 1 + dbl.length;
      const amt = base * Math.pow(2, dbl.length);
      const tg = d.multi ? [tp] : others;
      S.pend = { k: 'pay', by: pi, card: id, amt, c, tg: tg.map(p => ({ p, amt, n: 0, turn: 't', done: 0 })) };
      log(S, P.n + ' charges ' + (d.multi ? T.n : 'everyone') + ' $' + amt + 'M ' + COL[c].n + ' rent' + (dbl.length ? ' (doubled' + (dbl.length > 1 ? ' twice' : '') + ')' : ''), pi, 'rent', amt);
      return null;
    }
    // action cards
    const a = d.a;
    if (a === 'no' || a === 'dbl') return a === 'no' ? 'Nope! is played in response. You can bank it.' : 'Double Rent is played with a Rent card.';
    if (a === 'go') { discard(); S.plays++; draw(S, pi, 2); log(S, P.n + ' plays Payday and draws 2', pi, 'go'); return null; }
    if (a === 'house' || a === 'hotel') {
      const s = P.s[m.si | 0];
      if (!s || !isFull(s) || NOBUILD[s.c]) return 'Pick a complete set (not Transit or Utilities)';
      if (a === 'house' && s.h != null) return 'That set already has a House';
      if (a === 'hotel' && (s.h == null || s.t != null)) return 'A Hotel needs a set with a House and no Hotel';
      P.h.splice(P.h.indexOf(id), 1); if (a === 'house') s.h = id; else s.t = id; S.plays++;
      log(S, P.n + ' builds a ' + ACT[a].n + ' on ' + COL[s.c].n, pi, 'build');
      return null;
    }
    if (a === 'debt') {
      if (!validTarget()) return 'Pick a player';
      discard(); S.plays++;
      S.pend = { k: 'pay', by: pi, card: id, amt: 5, tg: [{ p: tp, amt: 5, n: 0, turn: 't', done: 0 }] };
      log(S, P.n + ' sends a debt collector to ' + T.n + ' for $5M', pi, 'debt', 5);
      return null;
    }
    if (a === 'bday') {
      discard(); S.plays++;
      S.pend = { k: 'pay', by: pi, card: id, amt: 2, tg: others.map(p => ({ p, amt: 2, n: 0, turn: 't', done: 0 })) };
      log(S, P.n + ' throws a party! Everyone pays $2M', pi, 'bday', 2);
      return null;
    }
    if (a === 'sly') {
      if (!validTarget()) return 'Pick a player';
      const tc = m.tc | 0; if (!setOf(T, tc) || inFullSet(T, tc)) return 'Pick a property not in a complete set';
      discard(); S.plays++;
      S.pend = { k: 'sly', by: pi, card: id, tc, tg: [{ p: tp, n: 0, turn: 't', done: 0 }] };
      log(S, P.n + ' tries to Swipe ' + cardName(tc) + ' from ' + T.n, pi, 'sly');
      return null;
    }
    if (a === 'swap') {
      if (!validTarget()) return 'Pick a player';
      const tc = m.tc | 0, mc = m.mc | 0;
      if (!setOf(T, tc) || inFullSet(T, tc)) return 'Pick their property not in a complete set';
      if (!setOf(P, mc) || inFullSet(P, mc)) return 'Pick your property not in a complete set';
      discard(); S.plays++;
      S.pend = { k: 'swap', by: pi, card: id, tc, mc, tg: [{ p: tp, n: 0, turn: 't', done: 0 }] };
      log(S, P.n + ' offers a Swap: ' + cardName(mc) + ' for ' + T.n + '’s ' + cardName(tc), pi, 'swap');
      return null;
    }
    if (a === 'brk') {
      if (!validTarget()) return 'Pick a player';
      const s = T.s[m.si | 0]; if (!s || !isFull(s)) return 'Pick a complete set';
      discard(); S.plays++;
      S.pend = { k: 'brk', by: pi, card: id, key: s.k[0], c: s.c, tg: [{ p: tp, n: 0, turn: 't', done: 0 }] };
      log(S, P.n + ' attempts a Hostile Takeover of ' + T.n + '’s ' + COL[s.c].n + ' set!', pi, 'brk');
      return null;
    }
    return 'Unknown card';
  }

  // who must answer right now: list of {tgi, who}
  function waiting(S) {
    if (!S.pend) return [];
    return S.pend.tg.map((t, i) => ({ tgi: i, who: t.done ? -1 : (t.turn === 't' ? t.p : S.pend.by), t })).filter(x => x.who >= 0);
  }

  function respond(S, pi, m) {
    const pd = S.pend; if (!pd) return 'Nothing to respond to';
    const i = m.tgi | 0; const t = pd.tg[i];
    if (!t || t.done) return 'Already answered';
    const who = t.turn === 't' ? t.p : pd.by;
    if (who !== pi) return 'Not yours to answer';
    const P = S.p[pi];
    if (m.k === 'no') {
      const nid = P.h.find(id => D[id].t === 'a' && D[id].a === 'no');
      if (nid == null) return 'You have no Nope! card';
      P.h.splice(P.h.indexOf(nid), 1); S.disc.push(nid);
      t.n++; t.turn = t.turn === 't' ? 'a' : 't';
      log(S, P.n + ' says Nope!' + (t.n > 1 ? ' (again!)' : ''), pi, 'no');
      return null;
    }
    // ok
    if (t.turn === 'a') { t.done = 1; log(S, S.p[pd.by].n + '’s action on ' + S.p[t.p].n + ' is cancelled', t.p, 'cancel'); }
    else {
      const before = fullColors(S.p[pd.by]);
      const e = resolveFor(S, pd, t, m); if (e) return e;
      t.done = 1;
      noteComplete(S, pd.by, before);
    }
    if (pd.tg.every(x => x.done)) S.pend = null;
    checkWin(S);
    return null;
  }

  function resolveFor(S, pd, t, m) {
    const A = S.p[pd.by], T = S.p[t.p];
    if (pd.k === 'pay') {
      const ids = Array.isArray(m.pay) ? [...new Set(m.pay.map(x => x | 0))] : [];
      const pay = payables(T);
      if (!ids.every(id => pay.includes(id))) return 'You can’t pay with that';
      const sum = ids.reduce((s, id) => s + D[id].v, 0);
      const rest = pay.filter(id => !ids.includes(id));
      if (sum < t.amt && rest.length) return 'Pick at least $' + t.amt + 'M';
      // remove buildings first so set integrity is preserved during removal
      ids.forEach(id => {
        const where = removeCard(T, id);
        if (where === 'b' || where === 'bh' || where === 'bt') A.b.push(id);
        else if (where === 's') A.s.push({ c: bestColor(A, id), k: [id], h: null, t: null });
      });
      normalize(T); normalize(A);
      log(S, T.n + (ids.length ? ' pays $' + sum + 'M to ' + A.n : ' has nothing to pay ' + A.n), t.p, 'paid', pd.by);
      return null;
    }
    if (pd.k === 'sly') {
      if (!setOf(T, pd.tc) || inFullSet(T, pd.tc)) { log(S, 'The Swipe fizzles', t.p, 'cancel'); return null; }
      const c = setOf(T, pd.tc).c; removeCard(T, pd.tc); normalize(T);
      addProp(A, pd.tc, D[pd.tc].cs ? (D[pd.tc].cs.includes(c) ? c : bestColor(A, pd.tc)) : D[pd.tc].c);
      log(S, A.n + ' swipes ' + cardName(pd.tc) + ' from ' + T.n, pd.by, 'stole');
      return null;
    }
    if (pd.k === 'swap') {
      if (!setOf(T, pd.tc) || inFullSet(T, pd.tc) || !setOf(A, pd.mc) || inFullSet(A, pd.mc)) { log(S, 'The Swap fizzles', t.p, 'cancel'); return null; }
      const tcC = setOf(T, pd.tc).c, mcC = setOf(A, pd.mc).c;
      removeCard(T, pd.tc); removeCard(A, pd.mc); normalize(T); normalize(A);
      addProp(A, pd.tc, D[pd.tc].cs ? (D[pd.tc].cs.includes(tcC) ? tcC : bestColor(A, pd.tc)) : D[pd.tc].c);
      addProp(T, pd.mc, D[pd.mc].cs ? (D[pd.mc].cs.includes(mcC) ? mcC : bestColor(T, pd.mc)) : D[pd.mc].c);
      log(S, A.n + ' and ' + T.n + ' swap properties', pd.by, 'stole');
      return null;
    }
    if (pd.k === 'brk') {
      const si = T.s.findIndex(s => s.k.includes(pd.key) && isFull(s));
      if (si < 0) { log(S, 'The takeover fizzles', t.p, 'cancel'); return null; }
      const s = T.s.splice(si, 1)[0]; A.s.push(s); normalize(A); normalize(T);
      log(S, A.n + ' takes over ' + T.n + '’s ' + COL[s.c].n + ' set!', pd.by, 'stole');
      return null;
    }
    return 'Bad pending';
  }

  // ---------- bots ----------
  function choosePay(S, pi, amt) {
    const P = S.p[pi];
    const bank = P.b.slice();
    const bt = bankTotal(P);
    if (bt >= amt) {
      // best subset of bank minimizing overpay (bank is small)
      if (bank.length <= 14) {
        let best = null, bs = 1e9;
        for (let mask = 1; mask < (1 << bank.length); mask++) {
          let s = 0, c = 0; for (let j = 0; j < bank.length; j++) if (mask & (1 << j)) { s += D[bank[j]].v; c++; }
          if (s >= amt && (s - amt) * 10 + c < bs) { bs = (s - amt) * 10 + c; best = mask; }
        }
        return bank.filter((_, j) => best & (1 << j));
      }
      const sorted = bank.sort((a, b) => D[b].v - D[a].v); const out = []; let s = 0;
      for (const id of sorted) { if (s >= amt) break; out.push(id); s += D[id].v; }
      return out;
    }
    const out = bank.slice(); let s = bt;
    const props = payables(P).filter(id => !bank.includes(id));
    props.sort((a, b) => (inFullSet(P, a) ? 10 : 0) + D[a].v - ((inFullSet(P, b) ? 10 : 0) + D[b].v));
    for (const id of props) { if (s >= amt) break; out.push(id); s += D[id].v; }
    return out;
  }
  function hasNo(P) { return P.h.some(id => D[id].t === 'a' && D[id].a === 'no'); }
  function botMove(S, pi) {
    const P = S.p[pi];
    if (S.ph === 'roll') return rollWaiting(S).includes(pi) ? { k: 'roll' } : null;
    if (S.ph !== 'play') return null;
    if (S.pend) {
      const w = waiting(S).find(x => x.who === pi); if (!w) return null;
      const pd = S.pend, t = w.t;
      if (t.turn === 't') {
        const big = pd.k === 'brk' || pd.k === 'sly' || pd.k === 'swap' || (t.amt >= 4 && assetTotal(P) > 0);
        if (hasNo(P) && big) return { k: 'no', tgi: w.tgi };
        return { k: 'ok', tgi: w.tgi, pay: pd.k === 'pay' ? choosePay(S, pi, t.amt) : [] };
      }
      const worth = pd.k === 'brk' || (pd.k === 'pay' && t.amt >= 4);
      if (hasNo(P) && worth) return { k: 'no', tgi: w.tgi };
      return { k: 'ok', tgi: w.tgi };
    }
    if (S.turn !== pi) return null;
    const hand = P.h.slice();
    const of = (pred) => hand.filter(id => pred(D[id]));
    const act = a => of(d => d.t === 'a' && d.a === a);
    const opp = S.p.map((_, i) => i).filter(i => i !== pi);
    if (S.plays < 3) {
      // 1 payday
      if (act('go').length && hand.length <= 8) return { k: 'play', id: act('go')[0] };
      // 2 takeover
      if (act('brk').length) {
        let best = null, bv = -1;
        opp.forEach(i => S.p[i].s.forEach((s, si) => { if (isFull(s)) { const v = COL[s.c].r[COL[s.c].sz - 1] + (s.h != null ? 3 : 0) + (s.t != null ? 4 : 0) + (fullColors(P).includes(s.c) ? -6 : 0); if (v > bv) { bv = v; best = { tp: i, si }; } } }));
        if (best) return { k: 'play', id: act('brk')[0], tp: best.tp, si: best.si };
      }
      // 3 properties
      const pr = of(d => d.t === 'p');
      if (pr.length) return { k: 'play', id: pr[0] };
      const wl = of(d => d.t === 'w' && !d.multi);
      if (wl.length) return { k: 'play', id: wl[0], c: bestColor(P, wl[0]) };
      const ml = of(d => d.t === 'w' && d.multi);
      if (ml.length && P.s.some(s => !isFull(s))) {
        const s = P.s.filter(s => !isFull(s)).sort((a, b) => (COL[b.c].sz - b.k.length === 1 ? 10 : 0) - (COL[a.c].sz - a.k.length === 1 ? 10 : 0) + COL[b.c].r[COL[b.c].sz - 1] - COL[a.c].r[COL[a.c].sz - 1])[0];
        return { k: 'play', id: ml[0], c: s.c };
      }
      // 4 buildings
      for (const a of ['hotel', 'house']) if (act(a).length) {
        const si = P.s.findIndex(s => isFull(s) && !NOBUILD[s.c] && (a === 'house' ? s.h == null : s.h != null && s.t == null));
        if (si >= 0) return { k: 'play', id: act(a)[0], si };
      }
      // 5 swipe
      if (act('sly').length) {
        let best = null, bv = -1;
        opp.forEach(i => S.p[i].s.forEach(s => { if (!isFull(s)) s.k.forEach(id => { const mine = P.s.some(x => x.c === s.c && !isFull(x)); const v = D[id].v + (mine ? 5 : 0); if (v > bv) { bv = v; best = { tp: i, tc: id }; } }); }));
        if (best) return { k: 'play', id: act('sly')[0], tp: best.tp, tc: best.tc };
      }
      // 6 rent
      const rents = of(d => d.t === 'r');
      if (rents.length) {
        let best = null, bv = 0;
        rents.forEach(id => D[id].cs.forEach(c => { const r = rentFor(P, c) * (D[id].multi ? 1 : Math.max(1, opp.length * 0.8)); if (r > bv) { bv = r; best = { id, c }; } }));
        if (best && bv >= 2) {
          const m = { k: 'play', id: best.id, c: best.c, dbl: [] };
          const dl = act('dbl');
          if (dl.length && S.plays < 2 && rentFor(P, best.c) >= 3) m.dbl = [dl[0]];
          if (D[best.id].multi) m.tp = opp.slice().sort((a, b) => assetTotal(S.p[b]) - assetTotal(S.p[a]))[0];
          return m;
        }
      }
      // 7 debt / party
      if (act('debt').length) { const tp = opp.slice().sort((a, b) => assetTotal(S.p[b]) - assetTotal(S.p[a]))[0]; if (assetTotal(S.p[tp]) > 0) return { k: 'play', id: act('debt')[0], tp }; }
      if (act('bday').length && opp.some(i => assetTotal(S.p[i]) > 0)) return { k: 'play', id: act('bday')[0] };
      // 8 swap if it completes a set
      if (act('swap').length) {
        const mine = []; P.s.forEach(s => { if (!isFull(s)) s.k.forEach(id => mine.push({ id, c: s.c, need: COL[s.c].sz - s.k.length })); });
        let best = null;
        opp.forEach(i => S.p[i].s.forEach(s => { if (!isFull(s)) s.k.forEach(id => {
          const want = P.s.find(x => x.c === s.c && !isFull(x) && COL[x.c].sz - x.k.length === 1);
          if (want) { const give = mine.filter(x => x.c !== s.c).sort((a, b) => b.need - a.need)[0]; if (give && !best) best = { tp: i, tc: id, mc: give.id }; }
        }); }));
        if (best) return { k: 'play', id: act('swap')[0], tp: best.tp, tc: best.tc, mc: best.mc };
      }
      // 9 bank
      const money = of(d => d.t === 'm').sort((a, b) => D[b].v - D[a].v);
      if (money.length) return { k: 'play', id: money[0], as: 'bank' };
      if (bankTotal(P) < 6) {
        const junk = of(d => (d.t === 'r') || (d.t === 'a' && !['no', 'brk'].includes(d.a))).sort((a, b) => D[b].v - D[a].v);
        if (junk.length) return { k: 'play', id: junk[0], as: 'bank' };
      }
    }
    const over = P.h.length - 7;
    const disc = over > 0 ? P.h.slice().sort((a, b) => keepScore(a) - keepScore(b)).slice(0, over) : [];
    return { k: 'end', disc };
  }
  function keepScore(id) { const d = D[id]; if (d.t === 'p' || d.t === 'w') return 50 + d.v; if (d.t === 'a' && (d.a === 'no' || d.a === 'brk')) return 60; return d.v; }

  const API = { COL, CK, ACT, D, NOBUILD, cardName, shuffle, isFull, fullColors, bankTotal, setOf, inFullSet, rentFor, payables, assetTotal, normalize,
    newGame, addPlayer, freeAvatar, NAV, start, apply, waiting, rollWaiting, botMove, choosePay, PEND_WORD };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DE = API;
})(typeof window !== 'undefined' ? window : globalThis);
