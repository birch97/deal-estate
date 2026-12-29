// Last Call and Briscola: every rule once, then full bot games at every table size, checking after each move that no
// card is lost or doubled. usage: node scripts/test-games.js
const DE = require('../games.js');
const { D, GAMES } = DE; let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.error('FAIL: ' + m); } };
const id = (c, k, v, q = 0) => D.filter(d => d.t === 'u' && d.c === c && d.k === k && (k !== 'n' || d.v === v))[q].id;
const br = (c, k) => D.find(d => d.t === 'b' && d.c === c && d.k === k).id;
const whole = S => { const a = S.deck.concat(S.disc, DE.looseOf(S), ...S.p.map(P => P.h.concat(P.b))), G = DE.gameOf(S); return a.length === DE.sizeOf(S) && new Set(a).size === a.length && a.every(x => x >= G.from && x < G.to); };
function game(g, N, lv = 1) { const S = DE.newGame('T', 'p0'); S.g = g; for (let i = 0; i < N; i++) DE.addPlayer(S, 'p' + i, 'P' + i, 0, 1, null, Array.isArray(lv) ? lv[i] : lv); return S; }
function rolled(S) { DE.start(S); while (S.ph === 'roll') DE.rollWaiting(S).forEach(i => DE.apply(S, i, { k: 'roll' })); return S; }
// a Last Call table with set hands; seat 0 to move, `top` on the pile
function lc(hands, top, N = hands.length) {
  const S = rolled(game('lastcall', N)); S.dir = 1; S.turn = 0; const used = new Set([top, ...hands.flat()]);
  S.p.forEach((P, i) => { P.h = hands[i].slice(); }); S.disc = [top]; S.deck = DE.deckOf('lastcall').filter(x => !used.has(x));
  Object.assign(S.x, { col: D[top].c, drew: -1, open: -1, said: hands.map(() => 0), ch: null, rest: null, sc: hands.map(() => 0) }); return S;
}
const go = (S, i, m) => DE.apply(S, i, m);

// ---- decks ----
ok(DE.deckOf('deal').length === 106 && !DE.deckOf('deal').some(x => ['pick', 'skip'].includes(D[x].a)), 'Deal Estate: the original 106 cards, no Pickpocket or Skip');
{
  const L = DE.deckOf('lastcall').map(x => D[x]); ok(L.length === 108, '108 cards');
  for (let c = 0; c < 4; c++) { ok(L.filter(d => d.c === c).length === 25, '25 a colour'); ok(L.filter(d => d.c === c && d.k === 'n' && d.v === 0).length === 1, 'one 0'); 'srp'.split('').forEach(k => ok(L.filter(d => d.c === c && d.k === k).length === 2, 'two of each action')); }
  ok(L.filter(d => d.k === 'w').length === 4 && L.filter(d => d.k === 'f').length === 4, 'four of each wild');
  ok(DE.deckOf('briscola').reduce((t, x) => t + D[x].v, 0) === 120, 'Briscola: 120 points');
}
// ---- Last Call: matching ----
{
  const S = lc([[id(0, 'n', 5), id(1, 'n', 7), id(2, 'n', 3), id(1, 's')], [id(0, 'n', 1), id(0, 'n', 2)]], id(0, 'n', 7));
  ok(go(S, 1, { k: 'play', id: id(0, 'n', 1) }), 'not your turn'); ok(go(S, 0, { k: 'play', id: id(2, 'n', 3) }), 'no match refused');
  ok(go(S, 0, { k: 'play', id: id(1, 's') }), 'other colour action refused'); ok(!go(S, 0, { k: 'play', id: id(1, 'n', 7) }) && S.x.col === 1 && S.turn === 1, 'same number changes the colour');
}
{
  const S = lc([[id(1, 's'), id(2, 'n', 3), id(2, 'n', 4)], [id(3, 'n', 1), id(3, 'n', 2)], [id(3, 'n', 3), id(3, 'n', 4)]], id(0, 's'));
  ok(!go(S, 0, { k: 'play', id: id(1, 's') }) && S.turn === 2, 'same action matches; Skip skips one');
}
{ // reverse
  const h = [[id(0, 'r'), id(2, 'n', 3), id(2, 'n', 4)], [id(3, 'n', 1), id(3, 'n', 2)], [id(3, 'n', 3), id(3, 'n', 4)]];
  let S = lc(h, id(0, 'n', 1)); go(S, 0, { k: 'play', id: id(0, 'r') }); ok(S.turn === 2 && S.dir === -1, 'Reverse changes direction');
  S = lc(h.slice(0, 2), id(0, 'n', 1)); go(S, 0, { k: 'play', id: id(0, 'r') }); ok(S.turn === 0, 'with two players Reverse is a Skip');
}
{ // plus two, no stacking
  const S = lc([[id(0, 'p'), id(2, 'n', 3), id(2, 'n', 4)], [id(1, 'p'), id(3, 'n', 2)], [id(3, 'n', 3), id(3, 'n', 4)]], id(0, 'n', 1)); go(S, 0, { k: 'play', id: id(0, 'p') });
  ok(S.p[1].h.length === 4 && S.turn === 2, 'Plus Two: draw 2, lose the turn, no stacking');
}
{ // draw, play the drawn card or keep it
  const S = lc([[id(2, 'n', 3), id(0, 'n', 9)], [id(3, 'n', 1), id(3, 'n', 2)]], id(0, 'n', 1)); const c = id(0, 'n', 4); S.deck = S.deck.filter(x => x !== c).concat(c);
  ok(!go(S, 0, { k: 'draw' }) && S.turn === 0 && S.x.drew === c, 'a drawn card that fits may be played'); ok(go(S, 0, { k: 'play', id: id(0, 'n', 9) }), 'but no other card'); ok(go(S, 0, { k: 'draw' }), 'one draw a turn');
  ok(!go(S, 0, { k: 'keep' }) && S.turn === 1, 'or kept');
  const T = lc([[id(2, 'n', 3)], [id(3, 'n', 1), id(3, 'n', 2)]], id(0, 'n', 1)); const d = id(2, 'n', 4); T.deck = T.deck.filter(x => x !== d).concat(d); go(T, 0, { k: 'draw' }); ok(T.turn === 1, 'a drawn card that doesn’t fit ends the turn');
}
// ---- Wild +4 and the challenge ----
{
  const f = id(-1, 'f'), hand = x => [[f, x, id(2, 'n', 4)], [id(3, 'n', 1), id(3, 'n', 2)], [id(3, 'n', 3), id(3, 'n', 4)]];
  let S = lc(hand(id(1, 'n', 1)), id(0, 'n', 1)); ok(go(S, 0, { k: 'play', id: f }), 'a wild needs a colour'); go(S, 0, { k: 'play', id: f, c: 2 });
  ok(S.x.ch && S.turn === 1 && S.x.col === 2, 'Wild +4 waits for an answer'); ok(go(S, 1, { k: 'draw' }), 'nothing else is allowed'); go(S, 1, { k: 'take' }); ok(S.p[1].h.length === 6 && S.turn === 2, 'taking it: 4 cards and no turn');
  S = lc(hand(id(1, 'n', 1)), id(0, 'n', 1)); go(S, 0, { k: 'play', id: f, c: 2 }); go(S, 1, { k: 'chal' }); ok(S.p[1].h.length === 8 && S.turn === 2 && S.p[0].h.length === 2, 'wrong challenge: 6 cards and no turn');
  S = lc(hand(id(0, 'n', 8)), id(0, 'n', 1)); go(S, 0, { k: 'play', id: f, c: 2 }); go(S, 1, { k: 'chal' }); ok(S.p[0].h.length === 6 && S.p[1].h.length === 2 && S.turn === 1, 'right challenge: the bluffer draws 4 and play goes on');
  S = lc(hand(id(1, 'n', 1)), id(0, 'n', 1)); ok(GAMES.lastcall.honest(S.p[0].h, f, 0) && !GAMES.lastcall.honest(S.p[0].h, f, 1), 'only the colour counts');
}
// ---- the call ----
{
  const h = [[id(0, 'n', 5), id(1, 'n', 7)], [id(0, 'n', 1), id(0, 'n', 2)], [id(3, 'n', 3), id(3, 'n', 4)]];
  let S = lc(h, id(0, 'n', 7)); go(S, 0, { k: 'play', id: id(0, 'n', 5) }); ok(S.x.open === 0, 'forgot to call'); ok(!go(S, 2, { k: 'catch' }) && S.p[0].h.length === 3 && S.turn === 1, 'anyone can catch them: 2 cards');
  S = lc(h, id(0, 'n', 7)); go(S, 0, { k: 'play', id: id(0, 'n', 5) }); go(S, 0, { k: 'call' }); ok(go(S, 2, { k: 'catch' }), 'calling late but in time is safe');
  S = lc(h, id(0, 'n', 7)); go(S, 0, { k: 'call' }); go(S, 0, { k: 'play', id: id(0, 'n', 5) }); ok(S.x.open === -1, 'calling before playing is safe');
  S = lc(h, id(0, 'n', 7)); go(S, 0, { k: 'play', id: id(0, 'n', 5) }); go(S, 1, { k: 'play', id: id(0, 'n', 1) }); ok(S.x.open === 1 && S.p[0].h.length === 1, 'too late once the next player moves');
  ok(go(S, 2, { k: 'call' }), 'no calling out of turn');
}
// ---- going out and scoring ----
{
  let S = lc([[id(0, 'p')], [id(0, 'n', 1), id(1, 's'), id(-1, 'w')], [id(3, 'n', 9)]], id(0, 'n', 7)); S.deck = S.deck.filter(x => ![id(2, 'n', 3), id(2, 'n', 4)].includes(x)).concat(id(2, 'n', 3), id(2, 'n', 4));
  go(S, 0, { k: 'play', id: id(0, 'p') }); ok(S.x.rest && S.x.sc[0] === 1 + 20 + 50 + 9 + 7, 'going out on Plus Two: they still draw, then everything counts'); ok(S.ph === 'play' && DE.autoWait(S) > 0, 'next round follows');
  const st = S.x.st; DE.autoStep(S); ok(S.x.rd === 2 && S.x.st === (st + 1) % 3 && !S.x.rest && whole(S), 'a new round is dealt and the start moves on');
  S = lc([[id(0, 'n', 5)], [id(-1, 'w')]], id(0, 'n', 7)); S.x.sc = [460, 499]; go(S, 0, { k: 'play', id: id(0, 'n', 5) }); ok(S.ph === 'over' && S.win === 0 && S.x.sc[0] === 510, 'first to 500 wins');
}
// ---- first card ----
{
  const seen = {}; for (let i = 0; i < 4000; i++) {
    const S = rolled(game('lastcall', 3)), t = D[S.disc[0]], f = S.x.st; seen[t.k] = 1; ok(t.k !== 'f', 'never starts on a Wild +4');
    if (t.k === 'n') ok(S.turn === f, 'number'); if (t.k === 's') ok(S.turn === (f + 1) % 3, 'skip'); if (t.k === 'r') ok(S.turn === (f + 2) % 3 && S.dir === -1, 'reverse');
    if (t.k === 'p') ok(S.p[f].h.length === 9 && S.turn === (f + 1) % 3, 'plus two');
    if (t.k === 'w') { ok(S.x.col === -1 && go(S, S.turn, { k: 'draw' }), 'wild: colour first'); ok(!go(S, S.turn, { k: 'col', c: 2 }) && S.x.col === 2 && S.turn === f, 'then a normal turn'); }
  } ok(Object.keys(seen).length === 5, 'all kinds of first card seen');
}
{ // the draw pile runs out
  const S = lc([[id(2, 'n', 3)], [id(3, 'n', 1), id(3, 'n', 2)]], id(0, 'n', 1)); S.disc = S.deck.concat(S.disc); S.deck = []; go(S, 0, { k: 'draw' }); ok(S.disc.length === 1 && S.p[0].h.length === 2 && whole(S), 'the discards are reshuffled, the top card stays');
}
// ---- Briscola ----
{
  const t = GAMES.briscola.taker, q = a => a.map((c, p) => ({ p, c }));
  ok(t(q([br(0, 1), br(1, 10)]), 2).p === 0, 'another suit loses'); ok(t(q([br(0, 1), br(2, 2)]), 2).p === 1, 'any trump beats an ace'); ok(t(q([br(0, 10), br(0, 3)]), 2).p === 1, 'a 3 beats a King'); ok(t(q([br(0, 3), br(0, 1)]), 2).p === 1, 'an Ace beats a 3'); ok(t(q([br(2, 7), br(2, 8)]), 2).p === 1, 'a Jack beats a 7');
  const S = rolled(game('briscola', 5)); ok(S.p.length === 4, 'at most four players'); ok(S.deck[0] === S.x.up, 'the trump card is drawn last');
}
// ---- whole games ----
function run(g, N, lv, seed) {
  const S = rolled(game(g, N, lv)); let t = 0;
  while (S.ph === 'play' && t++ < 6000) {
    if (DE.autoWait(S)) DE.autoStep(S);
    else { let m = null, i = S.turn; if (S.x.open >= 0) for (let k = 0; k < N && !m; k++) { const b = k !== S.x.open && k !== S.turn ? DE.botMove(S, k) : null; if (b) { m = b; i = k; } } m = m || DE.botMove(S, i); const e = m ? DE.apply(S, i, m) : 'no move'; if (e) { ok(false, g + ' ' + N + ': ' + e + ' ' + JSON.stringify(m)); return S; } }
    if (!whole(S)) { ok(false, g + ' ' + N + ' lost a card'); return S; }
  }
  ok(S.ph === 'over', g + ' ' + N + ' ends'); if (g === 'briscola') ok(S.p.reduce((a, P) => a + P.b.reduce((x, c) => x + D[c].v, 0), 0) === 120, '120 points in all');
  return S;
}
const long = process.argv.includes('--levels');
for (const [g, sizes] of [['lastcall', [2, 3, 4, 5]], ['briscola', [2, 3, 4]]]) for (const N of sizes) for (let k = 0; k < 40; k++) run(g, N, [0, 1]);
for (const [g, N] of [['lastcall', 4], ['briscola', 4], ['briscola', 2]]) run(g, N, 2);
if (long) for (const [g, N, a, b, G] of [['briscola', 2, 1, 0, 300], ['briscola', 2, 2, 1, 200], ['briscola', 4, 2, 1, 100], ['lastcall', 2, 1, 0, 200], ['lastcall', 2, 2, 1, 30], ['lastcall', 4, 1, 0, 200]]) {
  let w = 0, tot = 0; for (let k = 0; k < G; k++) { const f = k % N, lv = Array.from({ length: N }, (_, i) => N === 4 && g === 'briscola' ? (i % 2 === k % 2 ? a : b) : i === f ? a : b), S = run(g, N, lv); if (S.draw) continue; tot++; if (DE.won(S, f)) w++; }
  console.log(g, N, 'players: level', a, 'vs', b, 'wins', (100 * w / tot).toFixed(0) + '%');
}
console.log((n - fails) + ' of ' + n + ' checks passed'); process.exit(fails ? 1 : 0);
