// Checks the Deal Estate deck and the deal.
// usage: node scripts/test-cards.js
const DE = require('../engine.js');
const D = DE.D.slice(0, DE.CLASSIC);   // the other games' cards follow in the same list
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.error('FAIL: ' + msg); } else console.log('ok   ' + msg); };
const idOf = a => D.filter(d => d.t === 'a' && d.a === a).map(d => d.id);
const count = pred => D.filter(pred).length;

// ---- deck audit against the classic 106-card deck ----
ok(D.length === 106 && DE.deckOf('deal').length === 106, 'deck has 106 cards');
ok(!D.some(d => ['hswap', 'rev', 'pick', 'skip'].includes(d.a)), 'no test cards (Hand Swap, Reverse, Pickpocket, Skip) in the deck');
ok(count(d => d.t === 'm') === 20, '20 money cards');
ok(D.filter(d => d.t === 'm').reduce((t, d) => t + d.v, 0) === 57, 'money adds up to $57M');
ok(count(d => d.t === 'p') === 28, '28 properties');
ok(count(d => d.t === 'w') === 11 && count(d => d.t === 'w' && d.multi) === 2, '11 property wilds, 2 of them rainbow');
ok(count(d => d.t === 'r') === 13 && count(d => d.t === 'r' && d.multi) === 3, '13 rent cards, 3 of them any-color');
const want = { brk: 2, no: 3, sly: 3, swap: 3, debt: 3, bday: 3, go: 10, house: 3, hotel: 2, dbl: 2 };
Object.entries(want).forEach(([a, n]) => ok(idOf(a).length === n, n + ' x ' + DE.ACT[a].n));
ok(count(d => d.t === 'a' && d.a) === 34, '34 classic action cards');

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
  ok(S.deck.length === 106 - 4 * 5 - 2, 'deal: rest of the deck stays in the draw pile');
  ok(conserved(S), 'deal: every card is somewhere exactly once');
  { const Q = S.p[(first + 1) % 4]; S.disc.push(...Q.h); Q.h = []; }
  endTurn(S);
  ok(S.p[S.turn].h.length === 5, 'a player with an empty hand draws 5 at the start of their turn');
}

// ---- many bot games: every card stays accounted for ----
{
  let bad = 0, refused = 0, done = 0;
  for (let g = 0; g < 120; g++) {
    const n = 2 + (g % 4); const S = DE.newGame('A', 'h');
    for (let i = 0; i < n; i++) DE.addPlayer(S, 'b' + i, 'B' + i, 0, 1, null, g % 3);
    DE.start(S);
    for (let step = 0; step < 6000 && S.ph !== 'over'; step++) {
      const who = S.ph === 'roll' ? DE.rollWaiting(S) : S.pend ? DE.waiting(S).map(w => w.who) : [S.turn];
      const m = DE.botMove(S, who[0]);
      if (!m || DE.apply(S, who[0], m)) { refused++; break; }
      if (S.ph === 'play' && !conserved(S)) { bad++; break; }
    }
    if (S.ph === 'over') done++;
  }
  ok(!bad && !refused, '120 bot games (2 to 5 players, all levels): no refused moves, no lost cards');
  ok(done >= 115, 'bot games finish (' + done + '/120)');
}

// ---- version 1.0 of the app: its deck, its characters, and games it saved ----
{
  const cnt = p => DE.deckOf('deal').filter(i => p(DE.D[i])).length, swaps = () => cnt(d => d.a === 'swap'), anyR = () => cnt(d => d.t === 'r' && d.multi);
  const mk = old => { const S = DE.newGame('V', 'a'); S.old = old; for (let i = 0; i < 4; i++) DE.addPlayer(S, 'p' + i, 'P' + i, 0, 1, 9 - i, 1); DE.start(S); return S; };
  const A = mk(1);
  ok(!A.dk && swaps() === 4 && anyR() === 2, 'a room with a version 1.0 player uses that version\'s deck');
  ok(A.p.every(P => P.av < 5), 'and only the five characters it knows');
  const B = mk(0);
  ok(B.dk === 2 && swaps() === 3 && anyR() === 3, 'every other room uses today\'s deck');
  let bad = 0, over = 0;
  for (let g = 0; g < 60; g++) {
    const S = mk(g % 2);
    for (let i = 0; i < 6000 && S.ph !== 'over'; i++) {
      const who = S.ph === 'roll' ? DE.rollWaiting(S)[0] : S.pend ? DE.waiting(S)[0].who : S.turn, m = DE.botMove(S, who);
      if (!m || DE.apply(S, who, m)) { bad++; break; }
      if (swaps() !== (g % 2 ? 4 : 3)) { bad++; break; }
    }
    over += S.ph === 'over';
  }
  ok(!bad && over === 60, '60 bot games finish, half of them with each deck');
  DE.useDeck(null);
}
console.log(fails ? fails + ' check(s) failed' : 'All checks passed');
process.exit(fails ? 1 : 0);
