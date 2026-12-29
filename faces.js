/* Deal Estate Games: card faces for Last Call and Briscola, drawn with the same card stock, color panels, round badges and
   type as the Deal Estate deck (art.js). All of it is original art, drawn in code. */
(function () {
  'use strict';
  const { D, LCOL, LACT, BSUIT, BRANK } = window.DE;
  const { base, rr, fit, wrap, FD, FT } = ART.draw, { W, H } = ART;
  const center = g => { g.textAlign = 'center'; g.textBaseline = 'middle'; };
  // the round white badge in a card's corner, like the $ badge of a Deal Estate card
  function badge(g, x, y, col, paint) { g.save(); g.beginPath(); g.arc(x, y, 34, 0, 7); g.fillStyle = '#fffdf7'; g.fill(); g.lineWidth = 4; g.strokeStyle = col; g.stroke(); g.fillStyle = g.strokeStyle = col; center(g); g.translate(x, y); paint(); g.restore(); }
  const both = f => { f(56, 56, 0); f(W - 56, H - 56, Math.PI); };

  // ---------- Last Call: each colour also has its own symbol, so colours never have to be told apart by hue ----------
  const SYM = [
    (g, s) => { g.beginPath(); g.arc(0, 0, s * .52, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(-s * .17, -s * .66); g.lineTo(0, -s); g.lineTo(s * .17, -s * .66); g.fill(); g.restore(); } },
    (g, s) => { g.beginPath(); g.arc(0, 0, s * .92, .75, 5.53); g.arc(s * .4, 0, s * .69, 5.1, 1.18, true); g.closePath(); g.fill(); },
    (g, s) => { g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 1.05, -s * .4, s * .8, s * .6, 0, s * .72); g.bezierCurveTo(-s * .8, s * .6, -s * 1.05, -s * .4, 0, -s); g.fill(); g.fillRect(-s * .07, s * .6, s * .14, s * .42); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = s * .08; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(0, s * .7); g.moveTo(0, s * .05); g.lineTo(s * .36, -s * .25); g.moveTo(0, s * .35); g.lineTo(-s * .38, s * .02); g.stroke(); g.restore(); },
    (g, s) => { g.beginPath(); g.moveTo(0, s * .92); g.bezierCurveTo(-s * 1.5, -s * .1, -s * .8, -s * 1.15, 0, -s * .42); g.bezierCurveTo(s * .8, -s * 1.15, s * 1.5, -s * .1, 0, s * .92); g.fill(); },
  ];
  /** A line's symbol in one flat color; cut-outs show what is underneath. */
  function sym(g, i, x, y, s, col) { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * 2.4); const q = c.getContext('2d'); q.translate(c.width / 2, c.width / 2); q.fillStyle = col; SYM[i](q, s); g.drawImage(c, x - c.width / 2, y - c.width / 2); }

  // the action marks: double arrow, U-turn, or the number of cards
  function mark(g, k, s) {
    g.lineWidth = s * .26; g.lineCap = g.lineJoin = 'round';
    if (k === 's') [-1, 1].forEach(q => { g.beginPath(); g.moveTo(q * s * .42 - s * .38, -s * .62); g.lineTo(q * s * .42 + s * .26, 0); g.lineTo(q * s * .42 - s * .38, s * .62); g.stroke(); });
    else if (k === 'r') { g.beginPath(); g.moveTo(s * .72, s * .62); g.lineTo(s * .1, s * .62); g.arc(s * .1, 0, s * .62, Math.PI / 2, -Math.PI / 2); g.lineTo(s * .3, -s * .62); g.stroke(); g.beginPath(); g.moveTo(s * .3, -s * 1.08); g.lineTo(s * .92, -s * .62); g.lineTo(s * .3, -s * .16); g.closePath(); g.fill(); }
    else { g.font = s * 1.5 + 'px ' + FD; g.fillText(k === 'p' ? '+2' : '+4', 0, s * .08); }
  }
  const stripes = g => { g.save(); rr(14, 14, W - 28, H - 28, 14, g); g.clip(); g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = -H; i < W; i += 28) { g.beginPath(); g.moveTo(i, 14); g.lineTo(i + 14, 14); g.lineTo(i + 14 + H, H); g.lineTo(i + H, H); g.fill(); } g.restore(); };
  const TEXT = { s: 'The next player loses their turn.', r: 'Play changes direction.', p: 'The next player draws 2 and loses their turn.', w: 'Play it on anything, then pick the color.', f: 'Pick the color. The next player draws 4 and loses their turn.' };
  ART.faces.u = (g, d) => {
    if (d.c < 0) {
      base(g, '#1d1a3a'); stripes(g);
      // four quarters of a disc, one per colour, with their symbols
      LCOL.forEach((C, i) => { const a = -Math.PI / 2 + i * Math.PI / 2; g.beginPath(); g.moveTo(W / 2, 176); g.arc(W / 2, 176, 112, a, a + Math.PI / 2); g.closePath(); g.fillStyle = C.hex; g.fill(); sym(g, i, W / 2 + Math.cos(a + Math.PI / 4) * 78, 176 + Math.sin(a + Math.PI / 4) * 78, 21, '#fffdf7'); });
      g.beginPath(); g.arc(W / 2, 176, 112, 0, 7); g.lineWidth = 6; g.strokeStyle = '#fffdf7'; g.stroke();
      g.beginPath(); g.arc(W / 2, 176, 48, 0, 7); g.fillStyle = '#fffdf7'; g.fill();
      g.save(); center(g); g.translate(W / 2, 176); g.fillStyle = '#1d1a3a'; if (d.k === 'f') mark(g, 'f', 37); else { g.font = '58px ' + FD; g.fillText('?', 0, 4); } g.restore();
      both((x, y, r) => badge(g, x, y, '#1d1a3a', () => { g.rotate(r); if (d.k === 'f') mark(g, 'f', 25); else { g.font = '40px ' + FD; g.fillText('?', 0, 3); } }));
    } else {
      const C = LCOL[d.c]; base(g, C.hex); stripes(g);
      g.beginPath(); g.arc(W / 2, 172, 100, 0, 7); g.fillStyle = '#fffdf7'; g.fill();
      g.save(); center(g); g.translate(W / 2, 172); g.fillStyle = g.strokeStyle = C.hex;
      if (d.k === 'n') { g.font = '158px ' + FD; g.fillText(d.v, 0, 8); if (d.v === 6 || d.v === 9) { rr(-30, 66, 60, 8, 4, g); g.fill(); } } else mark(g, d.k, 64);
      g.restore();
      both((x, y, r) => badge(g, x, y, C.hex, () => { g.rotate(r); if (d.k === 'n') { g.font = '44px ' + FD; g.fillText(d.v, 0, 3); if (d.v === 6 || d.v === 9) { rr(-11, 20, 22, 4, 2, g); g.fill(); } } else mark(g, d.k, d.k === 'p' ? 25 : 19); }));
    }
    rr(14, 14, W - 28, H - 28, 14, g); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
    g.fillStyle = '#fff'; center(g);
    if (d.k === 'n') { sym(g, d.c, W / 2, 330, 38, '#fffdf7'); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '17px ' + FT; g.fillText(LCOL[d.c].n.toUpperCase(), W / 2, 394); }
    else {
      const n = LACT[d.k]; fit(g, n, '%px ' + FD, 38, W - 50); g.fillText(n, W / 2, 312);
      g.font = '17px ' + FT; g.fillStyle = 'rgba(255,255,255,.94)'; wrap(g, TEXT[d.k], W / 2, 346, W - 90, 21);
      if (d.c >= 0) sym(g, d.c, 44, H - 44, 15, '#fffdf7');
    }
  };

  // ---------- Briscola: laid out like a property card, with the suit's color in the header ----------
  const CREAM = '#fffdf7', INK = '#22201f', RED = '#c8372a', BLUE = '#1f5f8f', GOLD = '#eaa820', GREEN = '#2f7d4b', SKIN = '#f3c79c';
  const pen = (g, f, w) => { if (f) { g.fillStyle = f; g.fill(); } g.lineWidth = w || 5; g.strokeStyle = INK; g.stroke(); };
  const poly = (g, p, f, w) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); pen(g, f, w); };
  const disc = (g, x, y, r, f, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); pen(g, f, w); };
  // each suit mark is drawn about 100 units tall, centered on 0,0
  const PIP = [
    g => { disc(g, 0, 0, 46, GOLD); disc(g, 0, 0, 33, CREAM, 4); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); poly(g, [[-8, -14], [0, -31], [8, -14]], i % 2 ? RED : BLUE, 3); g.restore(); } disc(g, 0, 0, 13, GOLD, 4); },
    g => { g.beginPath(); g.moveTo(-36, -44); g.lineTo(36, -44); g.bezierCurveTo(36, 4, 22, 14, 8, 18); g.lineTo(8, 32); g.lineTo(28, 46); g.lineTo(-28, 46); g.lineTo(-8, 32); g.lineTo(-8, 18); g.bezierCurveTo(-22, 14, -36, 4, -36, -44); g.closePath(); pen(g, RED); g.beginPath(); g.ellipse(0, -44, 36, 9, 0, 0, 7); pen(g, GOLD); g.beginPath(); g.moveTo(-31, -20); g.quadraticCurveTo(0, -4, 31, -20); g.lineWidth = 5; g.strokeStyle = GOLD; g.stroke(); disc(g, 0, 25, 9, GOLD, 4); },
    g => { poly(g, [[-8, 18], [-8, -36], [0, -52], [8, -36], [8, 18]], '#bcd6e2'); g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 14); g.lineWidth = 3; g.stroke(); poly(g, [[-26, 16], [26, 16], [26, 26], [-26, 26]], GOLD); poly(g, [[-6, 26], [6, 26], [6, 42], [-6, 42]], RED); disc(g, 0, 46, 8, GOLD, 4); },
    g => { g.beginPath(); g.moveTo(-8, 50); g.bezierCurveTo(-10, 10, -20, -20, -16, -40); g.bezierCurveTo(-12, -56, 14, -56, 17, -38); g.bezierCurveTo(20, -18, 10, 12, 8, 50); g.closePath(); pen(g, GREEN); [[-7, -28], [8, -16], [-2, 4]].forEach(q => disc(g, q[0], q[1], 5, GOLD, 3)); g.beginPath(); g.moveTo(14, -6); g.quadraticCurveTo(34, -10, 34, -28); g.quadraticCurveTo(16, -26, 14, -6); pen(g, '#7fb84f', 4); },
  ];
  const pip = (g, s, x, y, k, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(k, k); g.lineJoin = g.lineCap = 'round'; PIP[s](g); g.restore(); };
  const AT = { 2: [[0, -1], [0, 1]], 3: [[0, -1.25], [0, 0], [0, 1.25]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1.2], [1, -1.2], [0, 0], [-1, 1.2], [1, 1.2]], 6: [[-1, -1.25], [1, -1.25], [-1, 0], [1, 0], [-1, 1.25], [1, 1.25]], 7: [[-1, -1.3], [1, -1.3], [0, -.65], [-1, 0], [1, 0], [-1, 1.3], [1, 1.3]] };

  function head(g, x, y, kind) {
    disc(g, x, y, 34, SKIN); g.fillStyle = INK; [-12, 12].forEach(q => { g.beginPath(); g.arc(x + q, y - 2, 4, 0, 7); g.fill(); });
    g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 9); g.lineTo(x + 2, y + 10); g.stroke();
    if (kind === 10) { g.beginPath(); g.moveTo(x - 33, y + 4); g.quadraticCurveTo(x - 30, y + 62, x, y + 66); g.quadraticCurveTo(x + 30, y + 62, x + 33, y + 4); g.quadraticCurveTo(x, y + 26, x - 33, y + 4); pen(g, '#e9e2d2'); poly(g, [[x - 36, y - 18], [x - 42, y - 62], [x - 18, y - 40], [x, y - 70], [x + 18, y - 40], [x + 42, y - 62], [x + 36, y - 18]], GOLD); disc(g, x, y - 30, 6, RED, 3); }
    else if (kind === 9) { g.beginPath(); g.moveTo(x - 38, y - 8); g.quadraticCurveTo(x - 34, y - 48, x, y - 48); g.quadraticCurveTo(x + 34, y - 48, x + 38, y - 8); g.closePath(); pen(g, '#bcd6e2'); g.beginPath(); g.moveTo(x, y - 46); g.quadraticCurveTo(x - 20, y - 86, x - 54, y - 66); g.quadraticCurveTo(x - 30, y - 60, x - 14, y - 44); g.closePath(); pen(g, RED); g.beginPath(); g.moveTo(x - 10, y + 18); g.quadraticCurveTo(x, y + 12, x + 10, y + 18); g.stroke(); }
    else { g.beginPath(); g.ellipse(x, y - 28, 44, 17, -.12, 0, 7); pen(g, RED); g.beginPath(); g.moveTo(x + 26, y - 36); g.quadraticCurveTo(x + 66, y - 76, x + 60, y - 26); g.quadraticCurveTo(x + 46, y - 34, x + 26, y - 28); pen(g, GOLD, 4); g.beginPath(); g.arc(x, y + 12, 9, .2, 2.9); g.stroke(); }
  }
  function court(g, s, k, W, H) {
    const cx = W / 2, A = [GOLD, RED, BLUE, GREEN][s], B = s === 1 ? BLUE : RED; g.lineJoin = g.lineCap = 'round';
    if (k === 8) {                                        // the jack: a page on foot, one hand on his hip
      [[-30, 0], [18, 0]].forEach(q => { poly(g, [[cx + q[0], 400], [cx + q[0] + 24, 400], [cx + q[0] + 22, 494], [cx + q[0] + 2, 494]], CREAM); poly(g, [[cx + q[0] - 8, 494], [cx + q[0] + 30, 494], [cx + q[0] + 34, 508], [cx + q[0] - 12, 508]], INK); });
      poly(g, [[cx - 46, 236], [cx + 46, 236], [cx + 40, 320], [cx + 62, 412], [cx - 62, 412], [cx - 40, 320]], A); poly(g, [[cx - 42, 308], [cx + 42, 308], [cx + 42, 326], [cx - 42, 326]], INK);
      [-34, 0, 34].forEach(q => { g.beginPath(); g.moveTo(cx + q * .6, 330); g.lineTo(cx + q * 1.2, 408); g.lineWidth = 5; g.stroke(); });
      g.beginPath(); g.moveTo(cx - 46, 244); g.lineTo(cx - 88, 296); g.lineTo(cx - 44, 330); g.lineWidth = 30; g.strokeStyle = INK; g.stroke(); g.lineWidth = 20; g.strokeStyle = B; g.stroke();
      g.beginPath(); g.moveTo(cx + 46, 246); g.lineTo(cx + 92, 262); g.lineWidth = 30; g.strokeStyle = INK; g.stroke(); g.lineWidth = 20; g.strokeStyle = B; g.stroke(); disc(g, cx + 100, 262, 13, SKIN, 4);
      head(g, cx, 196, 8); pip(g, s, cx + 104, 202, 1.05);
    } else if (k === 9) {                                 // the knight on his horse
      const m = s === 3 ? '#e9e2d2' : '#8a5a34';
      [[cx - 78, 1], [cx - 46, 0], [cx + 44, 0], [cx + 76, 1]].forEach(q => { poly(g, [[q[0] - 12, 410], [q[0] + 12, 410], [q[0] + (q[1] ? 14 : 8), 500], [q[0] - (q[1] ? 2 : 8), 500]], m); });
      g.beginPath(); g.moveTo(cx - 92, 356); g.quadraticCurveTo(cx - 136, 372, cx - 128, 446); g.lineWidth = 20; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.ellipse(cx, 384, 104, 48, 0, 0, 7); pen(g, m);
      poly(g, [[cx + 56, 372], [cx + 78, 288], [cx + 96, 258], [cx + 106, 272], [cx + 148, 308], [cx + 138, 330], [cx + 108, 324], [cx + 104, 388]], m); disc(g, cx + 110, 292, 4, INK, 1); g.beginPath(); g.moveTo(cx + 62, 344); g.lineTo(cx + 88, 266); g.lineWidth = 13; g.stroke();
      poly(g, [[cx - 40, 342], [cx + 34, 342], [cx + 28, 410], [cx - 34, 410]], B); poly(g, [[cx - 34, 236], [cx + 30, 236], [cx + 34, 350], [cx - 40, 350]], A);
      g.beginPath(); g.moveTo(cx + 26, 256); g.lineTo(cx + 62, 300); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 17; g.strokeStyle = A; g.stroke();
      g.beginPath(); g.moveTo(cx - 30, 256); g.lineTo(cx - 80, 240); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 17; g.strokeStyle = A; g.stroke(); disc(g, cx - 86, 238, 12, SKIN, 4);
      head(g, cx - 2, 196, 9); pip(g, s, cx - 96, 178, 1);
    } else {                                              // the king: a long robe, and the suit held up high
      poly(g, [[cx - 62, 244], [cx + 62, 244], [cx + 112, 504], [cx - 112, 504]], A); poly(g, [[cx - 22, 262], [cx + 22, 262], [cx + 42, 504], [cx - 42, 504]], CREAM); [0, 1, 2, 3].forEach(q => disc(g, cx, 330 + q * 46, 9, B, 4));
      poly(g, [[cx - 68, 240], [cx + 68, 240], [cx + 78, 288], [cx, 316], [cx - 78, 288]], '#e9e2d2'); [[-46, 268], [-22, 284], [22, 284], [46, 268]].forEach(q => { g.fillStyle = INK; g.fillRect(cx + q[0] - 3, q[1] - 7, 6, 13); });
      g.beginPath(); g.moveTo(cx + 66, 278); g.lineTo(cx + 104, 250); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 23; g.strokeStyle = A; g.stroke(); disc(g, cx + 110, 244, 14, SKIN, 4);
      head(g, cx, 192, 10); pip(g, s, cx + 112, 178, 1.12);
    }
  }

  const IDX = ['', 'A', '2', '3', '4', '5', '6', '7', 'J', 'N', 'K'], IT = ['Denari', 'Coppe', 'Spade', 'Bastoni'];
  ART.faces.b = (g, d) => {
    const C = BSUIT[d.c], k = d.k; base(g, '#fbf4e2');
    rr(14, 14, W - 28, 84, 14, g); g.fillStyle = C.hex; g.fill();
    g.fillStyle = '#fff'; center(g); const nm = BRANK[k]; fit(g, nm, '%px ' + FD, 34, 170); g.fillText(nm, W / 2 + 22, 48);
    g.font = '15px ' + FT; g.fillText(('of ' + C.n + ' · ' + IT[d.c]).toUpperCase(), W / 2 + 22, 78);
    badge(g, 54, 56, C.hex, () => { g.font = '46px ' + FD; g.fillText(IDX[k], 0, 3); });
    if (k >= 8) { g.save(); g.translate(W / 2, 104); g.scale(.74, .74); g.translate(-190, -118); court(g, d.c, k, 380, 520); g.restore(); }
    else if (k === 1) {
      g.save(); g.translate(W / 2, 252); for (let i = 0; i < 20; i++) { g.rotate(Math.PI / 10); g.fillStyle = i % 2 ? '#f6dc9c' : '#f2c14e'; g.beginPath(); g.moveTo(-10, -80); g.lineTo(0, i % 2 ? -114 : -130); g.lineTo(10, -80); g.fill(); } g.restore();
      disc(g, W / 2, 252, 92, CREAM, 5); pip(g, d.c, W / 2, 252, 1.45);
    } else { const z = [0, 0, 1.15, .9, .95, .82, .8, .74][k], dx = k < 4 ? 0 : 66, dy = [0, 0, 80, 84, 76, 82, 80, 80][k]; AT[k].forEach(q => pip(g, d.c, W / 2 + q[0] * dx, 252 + q[1] * dy, z)); }
    // what the card is worth, so nobody has to know the values by heart
    g.fillStyle = d.v ? C.hex : '#7a7366'; g.font = (d.v ? '24px ' + FD : '15px ' + FT); center(g); g.fillText(d.v ? d.v + ' points' : 'No points', W / 2, H - 30);
  };
})();
