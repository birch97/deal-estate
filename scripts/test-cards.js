// Checks the deck, the deal and the test cards (Pickpocket, Hand Swap, Skip, Reverse).
// usage: node scripts/test-cards.js
const DE = require('../engine.js');
const { D } = DE;
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.error('FAIL: ' + msg); } else console.log('ok   ' + msg); };
const idOf = a => D.filter(d => d.t === 'a' && d.a === a).map(d => d.id);
const count = pred => D.filter(pred).length;

// ---- deck audit against the classic 106-card deck (plus 9 test cards) ----
ok(D.length === 115, 'deck has 115 cards (106 classic + 9 test)');
ok(count(d => d.t === 'm') === 20, '20 money cards');
ok(D.filter(d => d.t === 'm').reduce((t, d) => t + d.v, 0) === 57, 'money adds up to $57M');
ok(count(d => d.t === 'p') === 28, '28 properties');
ok(count(d => d.t === 'w') === 11 && count(d => d.t === 'w' && d.multi) === 2, '11 property wilds, 2 of them rainbow');
ok(count(d => d.t === 'r') === 13 && count(d => d.t === 'r' && d.multi) === 3, '13 rent cards, 3 of them any-color');
const want = { brk: 2, no: 3, sly: 3, swap: 3, debt: 3, bday: 3, go: 10, house: 3, hotel: 2, dbl: 2, pick: 3, hswap: 2, skip: 2, rev: 2 };
Object.entries(want).forEach(([a, n]) => ok(idOf(a).length === n, n + ' x ' + DE.ACT[a].n));
ok(count(d => d.t === 'a' && !['pick', 'hswap', 'skip', 'rev'].includes(d.a)) === 34, '34 classic action cards');

// ---- helpers ----
function game(n) {
  const S = DE.newGame('T', 'h');
  for (let i = 0; i < n; i++) DE.addPlayer(S, 'p' + i, 'P' + i, 0, 1, null, 1);
  DE.start(S);
  for (let g = 0; g < 50 && S.ph === 'roll'; g++) DE.rollWaiting(S).forEach(i => DE.apply(S, i, { k: 'roll' }));
  return S;
}
const allIds = S => [...S.deck, ...S.disc, ...S.p.flatMap(P => [...P.h, ...P.b, ...P.s.flatMap(s => [...s.k, ...(s.h != null ? [s.h] : []), ...(s.t != null ? [s.t] : [])])])];
const conserved = S => { const a = allIds(S); return a.length === D.length && new Set(a).size === D.length; };
// put a card into the current player's hand, taking it from wherever it is
function give(S, pi, id) {
  S.deck = S.deck.filter(x => x !== id); S.disc = S.disc.filter(x => x !== id);
  S.p.forEach(P => { P.h = P.h.filter(x => x !== id); });
  S.p[pi].h.push(id);
}
// move any Nope cards out of a hand so a test can't be blocked
function stripNo(S, pi) { const P = S.p[pi]; P.h.filter(x => D[x].a === 'no').forEach(x => { P.h.splice(P.h.indexOf(x), 1); S.disc.push(x); }); }
function endTurn(S) { const P = S.p[S.turn]; DE.apply(S, S.turn, { k: 'end', disc: P.h.slice(0, Math.max(0, P.h.length - 7)) }); }

// ---- the deal ----
{
  const S = game(4);
  const first = S.turn;
  ok(S.p.every((P, i) => P.h.length === (i === first ? 7 : 5)), 'deal: 5 cards each, first player then draws 2');
  ok(S.deck.length === 115 - 4 * 5 - 2, 'deal: rest of the deck stays in the draw pile');
  ok(conserved(S), 'deal: every card is somewhere exactly once');
  { const Q = S.p[(first + 1) % 4]; S.disc.push(...Q.h); Q.h = []; }
  endTurn(S);
  ok(S.p[S.turn].h.length === 5, 'a player with an empty hand draws 5 at the start of their turn');
}

// ---- Pickpocket ----
{
  const S = game(3); const me = S.turn, tp = (me + 1) % 3; const id = idOf('pick')[0];
  give(S, me, id);
  const mine = S.p[me].h.length, theirs = S.p[tp].h.length, theirIds = S.p[tp].h.slice();
  ok(!DE.apply(S, me, { k: 'play', id, tp }), 'Pickpocket can be played on a player with cards');
  ok(S.pend && S.pend.k === 'pick', 'Pickpocket waits for the target to answer');
  stripNo(S, tp);
  const left = S.p[tp].h.slice();
  ok(!DE.apply(S, tp, { k: 'ok', tgi: 0 }), 'target lets it go');
  const got = S.p[me].h.filter(x => left.includes(x));
  ok(got.length === 1 && S.p[tp].h.length === left.length - 1 && S.p[me].h.length === mine, 'thief gets exactly one card from the target hand');
  ok(conserved(S), 'Pickpocket: no card lost or duplicated');
  const S2 = game(2); const me2 = S2.turn, tp2 = 1 - me2; S2.disc.push(...S2.p[tp2].h); S2.p[tp2].h = []; give(S2, me2, idOf('pick')[0]);
  ok(!!DE.apply(S2, me2, { k: 'play', id: idOf('pick')[0], tp: tp2 }), 'Pickpocket is refused on an empty hand');
}

// ---- Hand Swap ----
{
  const S = game(3); const me = S.turn, tp = (me + 2) % 3; const id = idOf('hswap')[0];
  give(S, me, id);
  stripNo(S, tp);
  const a = S.p[me].h.filter(x => x !== id), b = S.p[tp].h.slice();
  ok(!DE.apply(S, me, { k: 'play', id, tp }), 'Hand Swap can be played');
  ok(!DE.apply(S, tp, { k: 'ok', tgi: 0 }), 'target accepts');
  ok(JSON.stringify(S.p[me].h) === JSON.stringify(b) && JSON.stringify(S.p[tp].h) === JSON.stringify(a), 'hands are swapped (the Hand Swap card itself is discarded)');
  ok(conserved(S), 'Hand Swap: no card lost or duplicated');
}

// ---- Skip ----
{
  const S = game(3); const me = S.turn, nx = (me + 1) % 3, after = (me + 2) % 3; const id = idOf('skip')[0];
  give(S, me, id); stripNo(S, nx);
  ok(!DE.apply(S, me, { k: 'play', id }), 'Skip can be played');
  ok(S.pend && S.pend.tg[0].p === nx, 'Skip targets the next player');
  DE.apply(S, nx, { k: 'ok', tgi: 0 });
  endTurn(S);
  ok(S.turn === after, '3 players: the skipped player is passed over');
  endTurn(S);
  ok(S.turn === me, 'turn order carries on normally after the skip');
  endTurn(S);
  ok(S.turn === nx, 'the skip only costs one turn');
}
{
  const S = game(2); const me = S.turn, op = 1 - me; const id = idOf('skip')[0];
  give(S, me, id); stripNo(S, op);
  DE.apply(S, me, { k: 'play', id }); DE.apply(S, op, { k: 'ok', tgi: 0 });
  endTurn(S);
  ok(S.turn === me, '2 players: Skip means you go again');
}
{
  const S = game(3); const me = S.turn, nx = (me + 1) % 3; const id = idOf('skip')[0], no = idOf('no')[0];
  give(S, me, id); stripNo(S, me); give(S, nx, no);
  DE.apply(S, me, { k: 'play', id });
  ok(!DE.apply(S, nx, { k: 'no', tgi: 0 }), 'the next player can Nope a Skip');
  DE.apply(S, me, { k: 'ok', tgi: 0 });
  ok(!S.pend, 'Noped Skip is cancelled');
  endTurn(S);
  ok(S.turn === nx, 'after a Noped Skip the next player still plays');
}

// ---- Reverse ----
{
  const S = game(4); const me = S.turn; const id = idOf('rev')[0];
  give(S, me, id);
  ok(!DE.apply(S, me, { k: 'play', id }), 'Reverse can be played with 4 players');
  ok(S.dir === -1, 'direction flips');
  endTurn(S);
  ok(S.turn === (me + 3) % 4, 'play passes to the previous player');
  const S2 = game(2); give(S2, S2.turn, id);
  ok(!!DE.apply(S2, S2.turn, { k: 'play', id }), 'Reverse is refused with 2 players (it can still be banked)');
  ok(!DE.apply(S2, S2.turn, { k: 'play', id, as: 'bank' }), 'Reverse can be banked');
}
{
  // Reverse then Skip: the skip hits the new next player
  const S = game(4); const me = S.turn; give(S, me, idOf('rev')[0]); give(S, me, idOf('skip')[0]);
  const prev = (me + 3) % 4; stripNo(S, prev);
  DE.apply(S, me, { k: 'play', id: idOf('rev')[0] }); DE.apply(S, me, { k: 'play', id: idOf('skip')[0] });
  ok(S.pend && S.pend.tg[0].p === prev, 'after a Reverse, Skip targets the new next player');
  DE.apply(S, prev, { k: 'ok', tgi: 0 }); endTurn(S);
  ok(S.turn === (me + 2) % 4, 'Reverse + Skip passes two seats back');
}

// ---- many bot games: every card stays accounted for ----
{
  let bad = 0, refused = 0, done = 0, seen = {};
  for (let g = 0; g < 120; g++) {
    const n = 2 + (g % 4); const S = DE.newGame('A', 'h');
    for (let i = 0; i < n; i++) DE.addPlayer(S, 'b' + i, 'B' + i, 0, 1, null, g % 3);
    DE.start(S);
    for (let step = 0; step < 6000 && S.ph !== 'over'; step++) {
      const who = S.ph === 'roll' ? DE.rollWaiting(S) : S.pend ? DE.waiting(S).map(w => w.who) : [S.turn];
      const m = DE.botMove(S, who[0]);
      if (m && m.k === 'play' && D[m.id].t === 'a' && m.as !== 'bank') seen[D[m.id].a] = (seen[D[m.id].a] || 0) + 1;
      if (!m || DE.apply(S, who[0], m)) { refused++; break; }
      if (S.ph === 'play' && !conserved(S)) { bad++; break; }
    }
    if (S.ph === 'over') done++;
  }
  ok(!bad && !refused, '120 bot games (2 to 5 players, all levels): no refused moves, no lost cards');
  ok(done >= 115, 'bot games finish (' + done + '/120)');
  ok(['pick', 'hswap', 'skip', 'rev'].every(a => seen[a] > 0), 'bots play every test card (' + ['pick', 'hswap', 'skip', 'rev'].map(a => a + ' ' + (seen[a] || 0)).join(', ') + ')');
}

console.log(fails ? fails + ' check(s) failed' : 'All checks passed');
process.exit(fails ? 1 : 0);
