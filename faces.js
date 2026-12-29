/* Deal Estate Games: the Last Call and Briscola decks. Each game has its own card stock, layout and back: Last Call is a
   neon bar sign on dark stock, Briscola an old printed deck on cream paper with a tiled back. The type is shared with the
   Deal Estate deck (art.js). ART.backs holds the back each game uses until a player picks another one (cards.js).
   All of it is original art, drawn in code. */
(function () {
  'use strict';
  const { D, LCOL, LACT, BSUIT, BRANK } = window.DE;
  const { rr, fit, wrap, FD, FT } = ART.draw, { W, H } = ART;
  const center = g => { g.textAlign = 'center'; g.textBaseline = 'middle'; };
  // something drawn in the top left corner, and again upside down in the opposite one
  const both = (g, x, y, paint) => [0, 1].forEach(i => { g.save(); g.translate(i ? W - x : x, i ? H - y : y); if (i) g.rotate(Math.PI); center(g); paint(i); g.restore(); });
  const stock = (g, col, line) => { g.clearRect(0, 0, W, H); rr(2, 2, W - 4, H - 4, 22, g); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = line; g.stroke(); };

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
  const TEXT = { s: 'The next player loses their turn.', r: 'Play changes direction.', p: 'The next player draws 2 and loses their turn.', w: 'Play it on anything, then pick the color.', f: 'Pick the color. The next player draws 4 and loses their turn.' };
  const NIGHT = '#17132e', PAPER = '#fffdf7', CX = W / 2, CY = 178;
  // a neon tube: a wide glow, the colored glass, and a hot line down the middle
  function tube(g, col, w, path, glow) { g.save(); g.lineCap = g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = glow == null ? 16 : glow; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); path(); g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w * .3; g.beginPath(); path(); g.stroke(); g.restore(); }
  // a bar coaster with a scalloped edge
  function coaster(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, q = r * (1 + .035 * Math.cos(a * 20)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  const quarter = (i, gap) => [-Math.PI / 2 + i * Math.PI / 2 + gap, -Math.PI / 2 + (i + 1) * Math.PI / 2 - gap];
  const under = (g, v, y, w, h) => { if (v === 6 || v === 9) { rr(-w / 2, y, w, h, h / 2, g); g.fill(); } };
  ART.faces.u = (g, d) => {
    stock(g, NIGHT, '#2f2858'); const C = d.c < 0 ? null : LCOL[d.c];
    if (C) {
      rr(18, 18, W - 36, H - 36, 16, g); g.fillStyle = C.hex; g.fill();
      // light falling from the sign: a paler cone behind the coaster
      g.save(); rr(18, 18, W - 36, H - 36, 16, g); g.clip(); g.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(CX, CY); g.arc(CX, CY, 460, i * Math.PI / 8, (i + .5) * Math.PI / 8); g.fill(); } g.restore();
      rr(26, 26, W - 52, H - 52, 11, g); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,253,247,.55)'; g.stroke();
      coaster(g, CX, CY, 104, NIGHT); coaster(g, CX, CY, 96, PAPER); g.beginPath(); g.arc(CX, CY, 84, 0, 7); g.setLineDash([3, 7]); g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = C.hex; g.stroke(); g.setLineDash([]);
      g.save(); center(g); g.translate(CX, CY); g.fillStyle = g.strokeStyle = C.hex;
      if (d.k === 'n') { g.font = '136px ' + FD; g.fillText(d.v, 0, 7); under(g, d.v, 56, 52, 8); } else mark(g, d.k, 54);
      g.restore();
      both(g, 55, 58, foot => { g.fillStyle = g.strokeStyle = PAPER; if (d.k === 'n') { g.font = '54px ' + FD; g.fillText(d.v, 0, 2); under(g, d.v, 23, 26, 5); } else mark(g, d.k, d.k === 'p' ? 23 : 19); if (!foot || d.k === 'n') sym(g, d.c, 0, 45, 14, PAPER); });
    } else {
      LCOL.forEach((L, i) => { const [a, b] = quarter(i, .1), m = (a + b) / 2; g.beginPath(); g.moveTo(CX, CY); g.arc(CX, CY, 88, a, b); g.closePath(); g.fillStyle = L.hex; g.fill(); tube(g, L.hex, 8, () => g.arc(CX, CY, 104, a, b)); sym(g, i, CX + Math.cos(m) * 65, CY + Math.sin(m) * 65, 18, PAPER); });
      coaster(g, CX, CY, 45, NIGHT); coaster(g, CX, CY, 39, PAPER);
      g.save(); center(g); g.translate(CX, CY); g.fillStyle = NIGHT; if (d.k === 'f') mark(g, 'f', 31); else { g.font = '50px ' + FD; g.fillText('?', 0, 4); } g.restore();
      both(g, 52, 50, () => { g.fillStyle = PAPER; if (d.k === 'f') mark(g, 'f', 27); else { g.font = '52px ' + FD; g.fillText('?', 0, 2); } });
      // the four colors run along the foot of the card
      LCOL.forEach((L, i) => tube(g, L.hex, 6, () => { g.moveTo(76 + i * 44, H - 32); g.lineTo(76 + i * 44 + 26, H - 32); }, 10));
    }
    g.fillStyle = PAPER; center(g);
    if (d.k === 'n') { sym(g, d.c, CX, 338, 34, PAPER); g.font = '17px ' + FT; g.fillText(C.n.toUpperCase(), CX, 396); }
    else { const n = LACT[d.k]; fit(g, n, '%px ' + FD, 36, W - 70); g.fillText(n, CX, 312); g.font = '17px ' + FT; wrap(g, TEXT[d.k], CX, 344, d.k === 'f' ? 210 : 190, 20); }
  };
  ART.backs.lastcall = g => {
    stock(g, NIGHT, '#2f2858'); g.save(); rr(10, 10, W - 20, H - 20, 16, g); g.clip();
    // a brick wall at night, lit by the sign
    for (let y = 0, r = 0; y < H; y += 22, r++) for (let x = r % 2 ? -26 : 0; x < W; x += 52) { g.fillStyle = (x * 7 + y * 3) % 5 ? '#211b42' : '#281f4e'; g.fillRect(x + 1.5, y + 1.5, 49, 19); }
    LCOL.forEach((L, i) => { const m = -Math.PI / 4 + i * Math.PI / 2, x = CX + Math.cos(m) * 120, y = H / 2 + Math.sin(m) * 150, q = g.createRadialGradient(x, y, 0, x, y, 190); q.addColorStop(0, L.hex + '88'); q.addColorStop(1, L.hex + '00'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
    g.restore();
    LCOL.forEach((L, i) => {
      const [a, b] = quarter(i, .09), m = (a + b) / 2, sx = Math.cos(m) > 0 ? 1 : -1, sy = Math.sin(m) > 0 ? 1 : -1;
      tube(g, L.hex, 9, () => g.arc(CX, H / 2, 112, a, b)); tube(g, L.hex, 4, () => g.arc(CX, H / 2, 97, a, b), 8);
      tube(g, L.hex, 5, () => { g.moveTo(CX + sx * 20, H / 2 + sy * 198); g.lineTo(CX + sx * 112, H / 2 + sy * 198); g.arcTo(CX + sx * 134, H / 2 + sy * 198, CX + sx * 134, H / 2 + sy * 176, 22); g.lineTo(CX + sx * 134, H / 2 + sy * 26); }, 10);
      sym(g, i, CX + sx * 94, H / 2 + sy * 156, 25, PAPER);
    });
    g.save(); center(g); g.fillStyle = PAPER; g.shadowColor = '#ee4a86'; g.shadowBlur = 18; for (let i = 0; i < 2; i++) { g.font = '55px ' + FD; g.fillText('LAST', CX, H / 2 - 24); g.fillText('CALL', CX, H / 2 + 28); } g.restore();
  };

  // ---------- Briscola: cream paper, a ruled border in the suit's color, and the rank and suit in two corners ----------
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
    const C = BSUIT[d.c], k = d.k; stock(g, '#fbf2dc', '#d8c9a2');
    // the border: a heavy and a fine line, notched at the corners like old printed cards
    const edge = (o, n, w) => { const a = o + n, x = W - o, y = H - o; g.beginPath(); g.moveTo(a, o); g.lineTo(x - n, o); g.arc(x, o, n, Math.PI, Math.PI / 2, true); g.lineTo(x, y - n); g.arc(x, y, n, -Math.PI / 2, Math.PI, true); g.lineTo(a, y); g.arc(o, y, n, 0, -Math.PI / 2, true); g.lineTo(o, a); g.arc(o, o, n, Math.PI / 2, 0, true); g.closePath(); g.lineWidth = w; g.strokeStyle = C.hex; g.stroke(); };
    edge(13, 11, 5); edge(21, 11, 1.8);
    both(g, 50, 58, () => { g.fillStyle = C.hex; g.font = '50px ' + FD; g.fillText(IDX[k], 0, 2); pip(g, d.c, 0, 47, .33); });
    if (k >= 8) { g.save(); g.translate(CX + (k === 9 ? 8 : 0), 62); g.scale(.74, .74); g.translate(-190, -118); court(g, d.c, k, 380, 520); g.restore(); }
    else if (k === 1) {
      g.save(); g.translate(CX, 212); for (let i = 0; i < 20; i++) { g.rotate(Math.PI / 10); g.fillStyle = i % 2 ? '#f6dc9c' : '#f2c14e'; g.beginPath(); g.moveTo(-9, -72); g.lineTo(0, i % 2 ? -98 : -112); g.lineTo(9, -72); g.fill(); } g.restore();
      disc(g, CX, 212, 82, CREAM, 5); pip(g, d.c, CX, 212, 1.3);
    } else { const z = [0, 0, 1.15, .9, .95, .78, .78, .76][k], dx = k < 4 ? 0 : 48, dy = [0, 0, 78, 84, 74, 84, 84, 82][k]; AT[k].forEach(q => pip(g, d.c, CX + q[0] * dx, 206 + q[1] * dy, z)); }
    // its name, and what it is worth, so nobody has to know the values by heart
    center(g); g.fillStyle = '#5d5443'; g.font = '15px ' + FT; g.fillText(BRANK[k] + ' of ' + C.n + ' · ' + IT[d.c], CX - 6, 378);
    g.fillStyle = d.v ? C.hex : '#7a7366'; g.font = d.v ? '25px ' + FD : '16px ' + FT; g.fillText(d.v ? d.v + ' points' : 'No points', CX - 6, 404);
  };
  // the back: painted kitchen tiles around a plate with the four suits
  ART.backs.briscola = g => {
    stock(g, '#fbf2dc', '#d8c9a2'); const TB = '#1d4f86', TL = '#7fb0d2', TC = '#f7ecd2', S = 70; g.save(); rr(12, 12, W - 24, H - 24, 14, g); g.clip(); g.fillStyle = TC; g.fillRect(0, 0, W, H);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
      g.save(); g.translate(20 + S * (i + .5), 14 + S * (j + .5));
      for (let q = 0; q < 4; q++) {
        g.save(); g.rotate(q * Math.PI / 2); g.fillStyle = TB; g.beginPath(); g.moveTo(-S / 2, -S / 2); g.arc(-S / 2, -S / 2, 25, 0, Math.PI / 2); g.fill(); g.fillStyle = TC; g.beginPath(); g.moveTo(-S / 2, -S / 2); g.arc(-S / 2, -S / 2, 17, 0, Math.PI / 2); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(-S / 2, -S / 2); g.arc(-S / 2, -S / 2, 10, 0, Math.PI / 2); g.fill();
        g.fillStyle = TB; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-15, -12, -9, -27, 0, -33); g.bezierCurveTo(9, -27, 15, -12, 0, 0); g.fill(); g.fillStyle = TL; g.beginPath(); g.ellipse(0, -17, 3.6, 8.5, 0, 0, 7); g.fill(); g.restore();
      }
      g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 3; g.strokeStyle = TC; g.stroke(); g.restore();
    }
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(29,79,134,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(20 + i * S, 0); g.lineTo(20 + i * S, H); g.stroke(); } for (let j = 0; j < 7; j++) { g.beginPath(); g.moveTo(0, 14 + j * S); g.lineTo(W, 14 + j * S); g.stroke(); }
    g.restore(); rr(12, 12, W - 24, H - 24, 14, g); g.lineWidth = 9; g.strokeStyle = TB; g.stroke(); rr(19, 19, W - 38, H - 38, 9, g); g.lineWidth = 2.5; g.strokeStyle = GOLD; g.stroke();
    const y = H / 2; [[118, TB], [111, TC], [104, GOLD], [99, TC]].forEach(([r, c]) => { g.beginPath(); g.arc(CX, y, r, 0, 7); g.fillStyle = c; g.fill(); });
    [[0, -58], [58, 0], [0, 58], [-58, 0]].forEach((q, i) => pip(g, i, CX + q[0], y + q[1], .62));
    g.save(); g.translate(CX, y); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? TB : RED; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -19); g.lineTo(6, 0); g.fill(); } g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fillStyle = GOLD; g.fill(); g.restore();
  };
})();
