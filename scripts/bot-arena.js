// Plays bot-vs-bot games to compare difficulty levels.
// usage: node scripts/bot-arena.js 0,2 200    (levels per seat: 0 Easy, 1 Medium, 2 Hard; number of games)
const DE = require('../engine.js');
const lvls = (process.argv[2] || '0,1,2').split(',').map(Number); const N = +process.argv[3] || 100;
const wins = lvls.map(() => 0); let unfinished = 0, slowest = 0;
for (let g = 0; g < N; g++) {
  const S = DE.newGame('SIM', 'h');
  const seats = lvls.map((_, i) => (i + g) % lvls.length); // rotate seats so going first doesn't bias
  seats.forEach((li, k) => { DE.addPlayer(S, 'p' + li, DE.LV[lvls[li]] + ' ' + li, 0, 1, null, lvls[li]); S.p[k].li = li; });
  DE.start(S);
  for (let step = 0; step < 6000 && S.ph !== 'over'; step++) {
    const who = S.ph === 'roll' ? DE.rollWaiting(S) : S.pend ? DE.waiting(S).map(w => w.who) : [S.turn];
    const pi = who[0], t0 = Date.now();
    const m = DE.botMove(S, pi); slowest = Math.max(slowest, Date.now() - t0);
    const e = m ? DE.apply(S, pi, m) : 'no move';
    if (e) { console.error('Refused move:', e, JSON.stringify(m)); process.exit(1); }
  }
  if (S.ph === 'over') wins[S.p[S.win].li]++; else unfinished++;
}
console.log(lvls.map((l, i) => DE.LV[l] + ' (seat ' + (i + 1) + '): ' + wins[i] + ' wins').join(', ') + (unfinished ? ', ' + unfinished + ' unfinished' : '') + '. Slowest move ' + slowest + ' ms.');
