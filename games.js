/* Deal Estate: the rules and bots of Last Call and Briscola. They run on the same game state, dice roll, seats and
   log as Deal Estate (engine.js), so the table, rooms and bots work the same way. Pure logic, runs in browser and Node.
   Each game gives: deal(S, first), apply(S, seat, move), bot(S, seat, level), and for steps nobody has to tap:
   wait(S) in milliseconds (0: nothing to wait for) and step(S). */
(function (root) {
  'use strict';
  const DE = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.DE;
  const { D, GAMES, LCOL, LACT, BSUIT, log, shuffle, nextSeat } = DE;
  const takeOut = (h, id) => { const i = h.indexOf(id); if (i >= 0) h.splice(i, 1); return i >= 0; };
  const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  // ================================================ Last Call ================================================
  // S.x = { col: colour in play (-1: the first player names it), drew: card just drawn that may be played (-1),
  //         open: seat that forgot to call (-1), said: [called], ch: { by, col } a Wild +4 waiting for its answer,
  //         sc: [scores], to: points to win, rd: round, st: who started it, rest: { w, pts } between rounds }
  // S.disc is the discard pile (last card on top), S.dir the direction of play.
  const TARGET = 500, HAND = 7;
  const top = S => D[S.disc[S.disc.length - 1]];
  const fits = (S, id) => { const d = D[id], t = top(S), c = S.x.col; return d.c < 0 || c < 0 || d.c === c || (t.c >= 0 && d.k === t.k && (d.k !== 'n' || d.v === t.v)); };
  // A Wild +4 may only be played with no card of the colour in play. Anyone can bluff, and be challenged for it.
  const honest = (h, id, col) => !h.some(x => x !== id && D[x].c === col);

  function lcDraw(S, pi, n) {
    const P = S.p[pi]; let got = 0;
    while (got < n) {
      if (!S.deck.length) {
        if (S.disc.length < 2) break;
        const t = S.disc.pop(); S.deck = shuffle(S.disc, S._rnd); S.disc = [t];
        log(S, 'Discards shuffled into a new draw pile', -1, 'shuf');
      }
      P.h.push(S.deck.pop()); got++;
    }
    if (P.h.length > 1) { S.x.said[pi] = 0; if (S.x.open === pi) S.x.open = -1; }
    return got;
  }
  function lcTurn(S, i) { S.turn = i; S.x.drew = -1; log(S, S.p[i].n + '’s turn', i, 'turn'); }

  function lcDeal(S, first) {
    S.x = { col: 0, drew: -1, open: -1, said: [], ch: null, sc: S.p.map(() => 0), to: S.to || TARGET, rd: 0, st: first, rest: null };
    lcRound(S, first);
  }
  function lcRound(S, first) {
    const X = S.x, back = S.p.flatMap(P => P.h.splice(0));
    S.deck = shuffle(S.deck.concat(S.disc, back), S._rnd); S.disc = []; S.dir = 1;
    Object.assign(X, { drew: -1, open: -1, said: S.p.map(() => 0), ch: null, rest: null, rd: X.rd + 1, st: first });
    for (let k = 0; k < HAND; k++) S.p.forEach(P => P.h.push(S.deck.pop()));
    // turn over the first card. A Wild +4 goes back and another one is turned.
    let i = S.deck.length - 1; while (D[S.deck[i]].k === 'f') i--;
    const id = S.deck.splice(i, 1)[0], d = D[id]; S.disc.push(id); X.col = d.c;
    log(S, (X.rd > 1 ? 'Round ' + X.rd + '. ' : '') + 'The first card is ' + DE.cardName(id), -1, 'open', id);
    // it counts as if the dealer (the seat before the first player) had played it
    let who = first;
    if (d.k === 's') { log(S, S.p[who].n + ' is skipped!', who, 'skipped'); who = nextSeat(S, who); }
    else if (d.k === 'r') { S.dir = -1; who = nextSeat(S, first); }
    else if (d.k === 'p') { const n = lcDraw(S, who, 2); log(S, S.p[who].n + ' draws ' + n + ' and is skipped', who, 'took', n); who = nextSeat(S, who); }
    lcTurn(S, who);
  }
  function lcOut(S, w) {
    const X = S.x; let pts = 0; S.p.forEach((P, i) => { if (i !== w) pts += P.h.reduce((t, id) => t + D[id].v, 0); });
    X.sc[w] += pts; X.open = -1; X.ch = null; X.drew = -1; S.turn = w;
    if (X.sc[w] >= X.to) { S.ph = 'over'; S.win = w; log(S, S.p[w].n + ' wins the game with ' + X.sc[w] + ' points!', w, 'win'); return; }
    X.rest = { w, pts }; log(S, S.p[w].n + ' goes out and scores ' + pts, w, 'round', pts);
  }
  function lcApply(S, pi, m) {
    const X = S.x, P = S.p[pi], N = S.p.length;
    if (X.rest) { if (m.k !== 'next') return 'The next round is about to start'; lcRound(S, (X.st + 1) % N); return null; }
    if (m.k === 'next') return null;
    if (m.k === 'call') {
      if (X.said[pi]) return null;
      if (!(X.open === pi || (S.turn === pi && P.h.length === 2 && !X.ch && P.h.some(id => fits(S, id))))) return 'Call it when you’re playing your second-to-last card';
      X.said[pi] = 1; if (X.open === pi) X.open = -1; log(S, P.n + ': “Last call!”', pi, 'call'); return null;
    }
    if (m.k === 'catch') {
      const o = X.open; if (o < 0) return 'Too late'; if (o === pi) return 'You can’t catch yourself';
      X.open = -1; const n = lcDraw(S, o, 2); log(S, P.n + ' catches ' + S.p[o].n + ', who draws ' + n, o, 'caught', pi); return null;
    }
    if (S.turn !== pi) return 'Not your turn';
    if (X.ch) {
      const A = S.p[X.ch.by], by = X.ch.by;
      if (m.k !== 'take' && m.k !== 'chal') return 'Take the 4 cards or challenge';
      const col = X.ch.col, guilty = m.k === 'chal' && !honest(A.h, -1, col); X.ch = null; X.open = -1;
      if (guilty) {
        const n = lcDraw(S, by, 4); log(S, A.n + ' had ' + LCOL[col].n + '! ' + A.n + ' draws ' + n, by, 'caught', pi);
        lcTurn(S, pi); return null;                                     // the challenger was right, and plays as normal
      }
      const n = lcDraw(S, pi, m.k === 'chal' ? 6 : 4);
      log(S, (m.k === 'chal' ? 'Fair play by ' + A.n + '. ' : '') + P.n + ' draws ' + n, pi, 'took', n);
      lcTurn(S, nextSeat(S, pi)); return null;
    }
    if (X.col < 0) {
      if (m.k !== 'col' || !LCOL[m.c]) return 'Pick a color first';
      X.col = m.c | 0; log(S, P.n + ' picks ' + LCOL[X.col].n, pi, 'color', X.col); return null;
    }
    if (m.k === 'draw') {
      if (X.drew >= 0) return 'You already drew';
      X.open = -1; const n = lcDraw(S, pi, 1), id = P.h[P.h.length - 1]; log(S, P.n + (n ? ' draws a card' : ' passes'), pi, 'draw');
      if (n && fits(S, id)) X.drew = id; else lcTurn(S, nextSeat(S, pi));
      return null;
    }
    if (m.k === 'keep') { if (X.drew < 0) return 'Draw a card first'; log(S, P.n + ' keeps it', pi, 'keep'); lcTurn(S, nextSeat(S, pi)); return null; }
    if (m.k !== 'play') return 'Unknown move';
    const id = m.id | 0, d = D[id];
    if (!P.h.includes(id)) return 'That card isn’t in your hand';
    if (X.drew >= 0 && id !== X.drew) return 'You can only play the card you just drew';
    if (!fits(S, id)) return 'Match the color, number or symbol';
    if (d.c < 0 && !LCOL[m.c]) return 'Pick a color';
    X.open = -1; const was = X.col; if (m.call && P.h.length === 2) X.said[pi] = 1;
    takeOut(P.h, id); S.disc.push(id); X.col = d.c < 0 ? m.c | 0 : d.c; X.drew = -1;
    log(S, P.n + ' plays ' + DE.cardName(id) + (d.c < 0 ? ' and picks ' + LCOL[X.col].n : ''), pi, d.c < 0 ? 'wild' : 'prop', X.col);
    if (m.call && P.h.length === 1) log(S, P.n + ': “Last call!”', pi, 'call');
    const out = !P.h.length; if (P.h.length === 1 && !X.said[pi]) X.open = pi;
    let nx = nextSeat(S, pi);
    if (d.k === 'r') { S.dir = -S.dir; nx = N === 2 ? pi : nextSeat(S, pi); if (!out) log(S, N === 2 ? S.p[1 - pi].n + ' is skipped!' : 'Play changes direction', N === 2 ? 1 - pi : pi, N === 2 ? 'skipped' : 'rev'); }
    else if (d.k === 's') { if (!out) log(S, S.p[nx].n + ' is skipped!', nx, 'skipped'); nx = nextSeat(S, nx); }
    else if (d.k === 'p' || (d.k === 'f' && out)) { const n = lcDraw(S, nx, d.k === 'p' ? 2 : 4); log(S, S.p[nx].n + ' draws ' + n + (out ? '' : ' and is skipped'), nx, 'took', n); nx = nextSeat(S, nx); }
    else if (d.k === 'f') X.ch = { by: pi, col: was };
    if (out) lcOut(S, pi); else lcTurn(S, nx);
    return null;
  }

  // ---------- bots: they use only their own hand, the discard pile and how many cards everyone holds ----------
  const roll = S => (S._rnd || Math.random)();
  function lcRate(S, pi) {
    const P = S.p[pi], X = S.x, N = S.p.length, nx = nextSeat(S, pi), danger = S.p[nx].h.length <= 2;
    const cnt = [0, 0, 0, 0]; P.h.forEach(id => { if (D[id].c >= 0) cnt[D[id].c]++; });
    const out = [];
    (X.drew >= 0 ? [X.drew] : P.h).forEach(id => {
      const d = D[id]; if (!fits(S, id)) return; if (d.k === 'f' && !honest(P.h, id, X.col)) return;
      (d.c < 0 ? [0, 1, 2, 3] : [d.c]).forEach(c => {
        let s = (cnt[c] - (d.c >= 0 ? 1 : 0)) * 1.1 + d.v * .02;                       // leave a colour I can follow; shed points
        if (d.c < 0) s -= P.h.length <= 2 ? -4 : 5;                                     // a wild is an escape, keep it
        if (danger && (d.k === 'p' || d.k === 'f' || d.k === 's' || (d.k === 'r' && N === 2))) s += 9;
        if (danger && d.k === 'r' && N > 2) s += 5;
        out.push({ id, c, s });
      });
    });
    return out.sort((a, b) => b.s - a.s);
  }
  function lcBot(S, pi, lv) {
    const X = S.x, P = S.p[pi], r = () => roll(S);
    if (X.rest) return null;
    if (X.open >= 0 && X.open !== pi && r() < [.3, .6, .9][lv]) return { k: 'catch' };
    if (S.turn !== pi) return null;
    if (X.ch) {
      // the more cards they hold, the likelier they had the colour; the more of it I hold, the less likely
      const n = S.p[X.ch.by].h.length, mine = P.h.filter(id => D[id].c === X.ch.col).length;
      return { k: r() < [.2, .28, .34][lv] * Math.min(1, n / 5) * (lv === 2 ? Math.max(.3, 1.2 - mine * .2) : 1) ? 'chal' : 'take' };
    }
    if (X.col < 0) { const c = [0, 0, 0, 0]; P.h.forEach(id => { if (D[id].c >= 0) c[D[id].c]++; }); return { k: 'col', c: c.indexOf(Math.max(...c)) }; }
    let L = lcRate(S, pi);
    if (!L.length) {
      // only a Wild +4 that breaks the rule is left: draw, or now and then bluff
      const f = (X.drew >= 0 ? [X.drew] : P.h).find(id => D[id].k === 'f');
      if (f != null && r() < [.5, .25, .2][lv]) L = [{ id: f, c: Math.floor(r() * 4), s: 0 }]; else return { k: X.drew >= 0 ? 'keep' : 'draw' };
    }
    let q = L[0];
    if (lv === 0) q = L[Math.floor(r() * L.length)]; else if (lv === 2 && L.length > 1) q = lcThink(S, pi, L);
    const m = { k: 'play', id: q.id, c: q.c }; if (P.h.length === 2 && r() < [.7, .9, 1][lv]) m.call = 1;
    return m;
  }
  // Hard: deal the cards it can't see at random, play each choice out, and keep the one that ends best.
  function lcThink(S, pi, L) {
    const X = S.x, twin = new Set(), best = L.filter(q => { const d = D[q.id], k = [d.c, d.k, d.v, q.c].join(); return twin.has(k) ? false : twin.add(k); }).slice(0, 4);
    if (best.length < 2) return best[0];
    const seen = new Set(S.p[pi].h.concat(S.disc)), pool = DE.deckOf('lastcall').filter(id => !seen.has(id)), RUNS = 50, sc = best.map(q => q.s * RUNS * .02);
    for (let n = 0; n < RUNS; n++) {
      const a = shuffle(pool.slice(), S._rnd); let k = 0; const H = S.p.map((P, i) => i === pi ? P.h : a.slice(k, k += P.h.length)), deck = a.slice(k);
      best.forEach((q, b) => {
        const T = { g: 'lastcall', ph: 'play', _sim: 1, _rnd: S._rnd, p: H.map(h => ({ n: '', h: h.slice() })), deck: deck.slice(), disc: S.disc.slice(), turn: pi, dir: S.dir, log: [], ln: 0,
          x: { col: X.col, drew: X.drew, open: -1, said: S.p.map(() => 1), ch: null, sc: S.p.map(() => 0), to: 1e9, rd: 1, st: 0, rest: null } };
        lcApply(T, pi, { k: 'play', id: q.id, c: q.c });
        for (let t = 0; t < 45 && !T.x.rest; t++) {
          const i = T.turn; if (T.x.ch) { lcApply(T, i, { k: 'take' }); continue; }
          const R = lcRate(T, i); lcApply(T, i, R.length ? { k: 'play', id: R[0].id, c: R[0].c } : { k: T.x.drew >= 0 ? 'keep' : 'draw' });
        }
        const mine = T.p[pi].h.length; sc[b] += T.x.rest ? (T.x.rest.w === pi ? 1 : -.012 * mine) : .3 / (1 + mine);
      });
    }
    return best[sc.indexOf(Math.max(...sc))];
  }
  Object.assign(GAMES.lastcall, {
    deal: lcDeal, apply: lcApply, bot: lcBot, fits, honest,
    wait: S => S.x && S.x.rest ? 9000 : 0, step: S => lcRound(S, (S.x.st + 1) % S.p.length),
    say: 'Last call!', target: TARGET,
  });

  // ================================================ Briscola ================================================
  // S.x = { tr: trump suit, up: the trump card under the deck, trick: [{ p, c }], last: who took the last trick }
  // The trump card is S.deck[0], so it is drawn last. S.p[i].b holds the cards a player has won.
  const POW = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];                       // how the ranks beat each other: A 3 K Kn J 7 6 5 4 2
  const beats = (b, a, tr) => D[b].c === D[a].c ? POW[D[b].k] > POW[D[a].k] : D[b].c === tr;
  const taker = (t, tr) => t.reduce((w, q) => !w || beats(q.c, w.c, tr) ? q : w, null);
  const pts = a => a.reduce((t, id) => t + D[id].v, 0);
  const side = (i, N) => N === 4 ? i % 2 : i;                           // four play in two teams, partners opposite
  const seatsOf = (S, s) => S.p.map((_, i) => i).filter(i => side(i, S.p.length) === s);
  const sidePts = (S, i) => { const N = S.p.length; return S.p.reduce((t, P, j) => t + (side(j, N) === side(i, N) ? pts(P.b) : 0), 0); };

  function brDeal(S, first) {
    if (S.p.length === 3) S.deck = S.deck.filter(id => !(D[id].k === 2 && D[id].c === 0));       // an even deal for three: one 2 stays out
    for (let k = 0; k < 3; k++) S.p.forEach(P => P.h.push(S.deck.pop()));
    const up = S.deck.pop(); S.deck.unshift(up);
    S.x = { tr: D[up].c, up, trick: [], last: -1 };
    log(S, 'Trump is ' + BSUIT[D[up].c].n + ' (' + DE.cardName(up) + ')', -1, 'open', up);
    brTurn(S, first);
  }
  function brTurn(S, i) { S.turn = i; log(S, S.p[i].n + '’s turn', i, 'turn'); }
  function brApply(S, pi, m) {
    const X = S.x, P = S.p[pi];
    if (X.trick.length === S.p.length) return 'Wait for the trick to be taken';
    if (S.turn !== pi) return 'Not your turn';
    if (m.k !== 'play') return 'Play a card';
    const id = m.id | 0; if (!takeOut(P.h, id)) return 'That card isn’t in your hand';
    X.trick.push({ p: pi, c: id }); log(S, P.n + ' plays ' + DE.cardName(id), pi, 'prop');
    if (X.trick.length < S.p.length) brTurn(S, nextSeat(S, pi)); else S.turn = taker(X.trick, X.tr).p;
    return null;
  }
  function brStep(S) {
    const X = S.x, N = S.p.length; if (X.trick.length < N) return;
    const w = taker(X.trick, X.tr).p, got = X.trick.map(q => q.c), v = pts(got);
    S.p[w].b.push(...got); X.trick = []; X.last = w;
    log(S, S.p[w].n + ' takes the trick' + (v ? ', ' + pl(v, 'point') : ''), w, 'trick', v);
    if (S.deck.length) for (let k = 0; k < N; k++) S.p[(w + k) % N].h.push(S.deck.pop());
    if (S.p.some(P => P.h.length)) return brTurn(S, w);
    const sides = N === 4 ? 2 : N, T = Array.from({ length: sides }, (_, s) => sidePts(S, s)), hi = Math.max(...T), tops = T.map((x, s) => x === hi ? s : -1).filter(s => s >= 0);
    S.ph = 'over'; S.turn = w;
    if (tops.length > 1) { S.draw = 1; S.win = -1; log(S, 'A draw! ' + hi + ' points each', -1, 'cancel'); return; }
    const W = seatsOf(S, tops[0]); S.win = W.includes(w) ? w : W[0]; S.wins = W;
    log(S, W.map(i => S.p[i].n).join(' and ') + (W.length > 1 ? ' win with ' : ' wins with ') + hi + ' points!', S.win, 'win');
  }
  // One sensible card, from the cards in hand and the trick so far.
  function brSense(h, trick, tr, me, N) {
    const cost = c => D[c].v + (D[c].c === tr ? 5 + POW[D[c].k] * .25 : 0) + POW[D[c].k] * .05, least = (a, f) => a.reduce((x, y) => f(y) < f(x) ? y : x), cheap = least(h, cost);
    if (!trick.length) return least(h, c => cost(c) + (D[c].v >= 10 ? 9 : 0));
    const w = taker(trick, tr), pot = pts(trick.map(q => q.c)), last = trick.length === N - 1;
    if (N === 4 && side(w.p, 4) === side(me, 4)) { if (last) { const rich = h.filter(c => D[c].c !== tr); if (rich.length) return least(rich, c => -D[c].v); } return cheap; }
    let best = cheap, bs = -cost(cheap) - pot * (last ? 1 : .7) - D[cheap].v;
    h.filter(c => beats(c, w.c, tr)).forEach(c => { const s = (last ? 1 : .6) * (pot + D[c].v) - (D[c].c === tr ? 4 + POW[D[c].k] * .5 : 0) - (last ? 0 : D[c].v * .5); if (s > bs) { bs = s; best = c; } });
    return best;
  }
  function brBot(S, pi, lv) {
    const X = S.x, h = S.p[pi].h, N = S.p.length; if (S.turn !== pi || X.trick.length === N || !h.length) return null;
    const c = lv === 0 ? h[Math.floor(roll(S) * h.length)] : lv === 1 || h.length < 2 ? brSense(h, X.trick, X.tr, pi, N) : brThink(S, pi);
    return { k: 'play', id: c };
  }
  // Hard: deal the unseen cards at random many times, play every deal out, and keep the card that scores best.
  function brThink(S, pi) {
    const X = S.x, h = S.p[pi].h, N = S.p.length, seen = new Set(h.concat(X.trick.map(q => q.c), ...S.p.map(P => P.b)));
    if (S.deck.length) seen.add(X.up); if (N === 3) seen.add(DE.deckOf('briscola').find(id => D[id].k === 2 && D[id].c === 0));
    const pool = DE.deckOf('briscola').filter(id => !seen.has(id)), sc = h.map(() => 0), mine = side(pi, N), sides = N === 4 ? 2 : N;
    for (let n = 0; n < 70; n++) {
      const a = shuffle(pool.slice(), S._rnd); let k = 0; const H = S.p.map((P, i) => i === pi ? h : a.slice(k, k += P.h.length)), deck = a.slice(k); if (S.deck.length) deck.push(X.up);
      h.forEach((c, b) => {
        const G = H.map(x => x.slice()), Q = deck.slice(); let trick = X.trick.slice(), t = pi, f = c;
        while (G[t].length) {
          const p = f != null ? f : brSense(G[t], trick, X.tr, t, N); f = null; takeOut(G[t], p); trick.push({ p: t, c: p }); t = (t + 1) % N;
          if (trick.length === N) { const w = taker(trick, X.tr).p, v = pts(trick.map(q => q.c)); sc[b] += side(w, N) === mine ? v : -v / (sides - 1); trick = []; t = w; if (Q.length) for (let j = 0; j < N; j++) G[(w + j) % N].push(Q.shift()); }
        }
      });
    }
    return h[sc.indexOf(Math.max(...sc))];
  }
  Object.assign(GAMES.briscola, {
    deal: brDeal, apply: brApply, bot: brBot, step: brStep, taker, sidePts, side,
    wait: S => S.x && S.ph === 'play' && S.x.trick.length === S.p.length ? 1700 : 0,
  });

  // cards that lie somewhere other than a hand, bank, set, the draw pile or the discards
  DE.looseOf = S => S.x && S.x.trick ? S.x.trick.map(q => q.c) : [];
  // how many cards the running game holds in all (three-player Briscola leaves one out)
  DE.sizeOf = S => { const G = DE.gameOf(S); return G.to - G.from - (G.id === 'briscola' && S.p.length === 3 ? 1 : 0); };
  DE.autoWait = S => { const G = DE.gameOf(S); return S.ph === 'play' && G.wait ? G.wait(S) : 0; };
  DE.autoStep = S => DE.gameOf(S).step(S);
  // did this seat win? (a Briscola team shares the win)
  DE.won = (S, i) => i >= 0 && (S.win === i || (S.g === 'briscola' && !S.draw && S.ph === 'over' && S.win >= 0 && side(i, S.p.length) === side(S.win, S.p.length)));
  if (typeof module !== 'undefined' && module.exports) module.exports = DE;
})(typeof window !== 'undefined' ? window : globalThis);
