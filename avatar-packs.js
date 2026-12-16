/* Deal Estate — meme avatar packs (side project, not loaded by the game yet).
   Three packs of original parody avatars built from primitives, using the same
   { name, blurb, color, build() } shape as avatars.js, so a pack can be merged into
   AV.LIST later with AV_PACKS.install('brainrot') or similar.

   Legal guardrails (see docs/AVATAR-PACKS.md):
   - No real person's name, face or signature look. "Presidential" avatars are job
     archetypes (wig, podium, earpiece), not any actual president.
   - No copyrighted or trademarked characters. Character parodies only riff on
     public-domain literature and folklore, and avoid studio-owned designs.
   - Brainrot avatars use slang and original hybrid creatures, never the named
     viral characters themselves. */
(function () {
  'use strict';
  const T = window.THREE;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .45 }, o || {}));
  const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; return m; };
  const sph = (r, mat, x, y, z, seg) => mesh(new T.SphereGeometry(r, seg || 24, seg ? Math.max(8, seg / 2) : 16), mat, x, y, z);
  const box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (rt, rb, h, mat, x, y, z, seg) => mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), mat, x, y, z);
  const cone = (r, h, mat, x, y, z, seg) => mesh(new T.ConeGeometry(r, h, seg || 16), mat, x, y, z);
  const tor = (r, t, mat, x, y, z, arc) => mesh(new T.TorusGeometry(r, t, 10, 32, arc || Math.PI * 2), mat, x, y, z);
  const tube = (pts, r, mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 24, r, 10, false), mat);
  function eye(r, x, y, z, iris) {
    const g = new T.Group(); g.position.set(x, y, z);
    g.add(sph(r, M('#ffffff', { roughness: .2 })));
    const p = sph(r * .48, M(iris || '#111111', { roughness: .1 }), 0, 0, r * .62); g.add(p);
    g.userData.pupil = p; return g;
  }
  const put = (parent, child) => { parent.add(child); return child; };
  function faceSlot(w, h, x, y, z) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.position.set(x, y, z); m.name = 'faceSlot'; return m;
  }
  // Flat sign with text on it: badges, sashes, speech bubbles.
  function sign(text, w, h, o) {
    o = o || {};
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const g = cv.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.beginPath(); g.roundRect(4, 4, cv.width - 8, cv.height - 8, o.round == null ? 24 : o.round); g.fill(); }
    g.fillStyle = o.fg || '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = o.size || Math.round(cv.height * .62); g.font = fs + 'px "Lilita One", "Arial Black", sans-serif';
    while (g.measureText(text).width > cv.width - 20 && fs > 10) { fs -= 2; g.font = fs + 'px "Lilita One", "Arial Black", sans-serif'; }
    g.fillText(text, cv.width / 2, cv.height / 2 + fs * .05);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }));
    return m;
  }
  // A suited torso with arms, shared by the politician archetypes.
  function suit(g, jacket, shirt, tie, y0) {
    y0 = y0 || 0;
    g.add(mesh(new T.CapsuleGeometry(.55, .75, 8, 18), jacket, 0, .95 + y0, 0));
    const v = cone(.26, .6, shirt, 0, 1.35 + y0, .46, 3); v.rotation.x = Math.PI; v.rotation.y = Math.PI; v.scale.z = .25; g.add(v);
    if (tie) { const k = cone(.07, .5, tie, 0, 1.25 + y0, .55, 4); k.rotation.x = Math.PI; k.scale.z = .3; g.add(k); g.add(box(.1, .08, .05, tie, 0, 1.52 + y0, .52)); }
    const arms = [-1, 1].map(sd => {
      const a = new T.Group(); a.position.set(sd * .62, 1.45 + y0, 0); g.add(a);
      const s = cyl(.14, .12, .8, jacket, 0, -.38, 0, 12); a.add(s); a.add(sph(.12, M('#f1c7a1'), 0, -.82, 0, 14));
      a.rotation.z = sd * .18; return a;
    });
    return arms;
  }
  function head(skin, r) {
    const h = new T.Group(); h.add(sph(r, skin));
    [-1, 1].forEach(sd => { const e = sph(r * .22, skin, sd * r * .98, 0, 0, 12); e.scale.set(.5, 1, .8); h.add(e); });
    h.add(sph(r * .15, skin, 0, -r * .1, r * .97, 12));
    return h;
  }

  /* ---------------- Pack 1: Brainrot ---------------- */
  const BRAINROT = [
    {
      name: 'Mewing Max', blurb: 'Jawline so sharp it cuts the deck', color: '#ffb37a',
      build() {
        const g = new T.Group(); const skin = M('#f1c7a1', { roughness: .5 }), hoodie = M('#2b2b2f');
        g.add(mesh(new T.CapsuleGeometry(.6, .7, 8, 18), hoodie, 0, .95, 0));
        put(g, sign('SIGMA', .7, .2, { fg: '#ffd23f' })).position.set(0, 1.1, .61);
        const h = new T.Group(); h.position.set(0, 2.25, 0); g.add(h);
        const skull = sph(.5, skin); skull.scale.set(1, 1.05, 1); h.add(skull);
        const jaw = sph(.46, skin, 0, -.3, .02); jaw.scale.set(1.05, .75, .95); h.add(jaw);
        const chin = cone(.32, .32, skin, 0, -.62, .1, 4); chin.rotation.x = Math.PI; chin.rotation.y = Math.PI / 4; chin.scale.set(1.3, 1, .9); h.add(chin);
        const hair = sph(.52, M('#3a2412'), 0, .18, -.04); hair.scale.set(1.02, .6, 1.02); h.add(hair);
        const brows = [-1, 1].map(sd => { const b = box(.24, .06, .05, M('#3a2412'), sd * .19, .17, .48); b.rotation.z = -sd * .25; h.add(b); return b; });
        [-1, 1].forEach(sd => { const e = eye(.075, sd * .18, .05, .44, '#2f6fbf'); e.scale.y = .6; h.add(e); });
        h.add(box(.22, .03, .03, M('#8a4a3a'), 0, -.28, .37));
        const arm = new T.Group(); arm.position.set(.55, 1.4, .2); g.add(arm);
        arm.add(tube([[0, 0, 0], [.12, .3, .35], [-.35, .5, .48]], .1, hoodie));
        g.add(sph(.1, skin, .17, 1.9, .7, 12)); g.add(cyl(.035, .035, .26, skin, .06, 2.02, .7, 8));
        h.add(faceSlot(.7, .7, 0, -.1, .51));
        return { g, anim(t) { h.rotation.y = Math.sin(t * .5) * .3; h.rotation.x = -.08 + Math.sin(t * .9) * .03; brows.forEach((b, i) => b.position.y = .17 + Math.max(0, Math.sin(t * 2 + i * .4)) * .05); } };
      },
    },
    {
      name: 'NPC Ned', blurb: 'Says the same line every turn', color: '#a7b4c2',
      build() {
        const g = new T.Group(); const grey = M('#b9c2cc', { roughness: .8 }), shirt = M('#7d8a99', { roughness: .8 });
        g.add(box(.95, 1.0, .5, shirt, 0, .9, 0));
        [-1, 1].forEach(sd => { g.add(box(.25, .9, .25, shirt, sd * .62, .95, 0)); g.add(box(.26, .26, .26, grey, sd * .62, .38, 0)); });
        const h = new T.Group(); h.position.set(0, 1.95, 0); g.add(h);
        h.add(box(.8, .8, .75, grey));
        h.add(box(.82, .2, .77, M('#5e6670'), 0, .32, 0));
        [-1, 1].forEach(sd => h.add(box(.1, .12, .02, M('#1b1b1b'), sd * .17, .02, .38)));
        h.add(box(.3, .04, .02, M('#1b1b1b'), 0, -.2, .38));
        const bub = new T.Group(); bub.position.set(.55, 3.1, 0); g.add(bub);
        bub.add(sign('...', 1.0, .5, { bg: '#ffffff', fg: '#222', round: 60 }));
        const mark = sign('!', .4, .5, { fg: '#ffd23f' }); mark.position.set(-.55, 3.0, .01); g.add(mark);
        h.add(faceSlot(.7, .55, 0, -.05, .39));
        return { g, anim(t) {
          h.rotation.y = Math.round(Math.sin(t * .8) * 2) * .2;
          const show = (t % 3) < 1.6; bub.visible = show; mark.visible = !show;
          bub.position.y = 3.1 + Math.sin(t * 3) * .04;
        } };
      },
    },
    {
      name: 'Aura Farmer', blurb: '+1000 aura per rent collected', color: '#c77dff',
      build() {
        const g = new T.Group(); const skin = M('#e0ac80'), denim = M('#3e6ea8', { roughness: .8 }), plaid = M('#c0392b', { roughness: .8 });
        g.add(mesh(new T.CapsuleGeometry(.55, .7, 8, 18), plaid, 0, 1.0, 0));
        g.add(box(1.0, .6, .75, denim, 0, .55, 0));
        [-1, 1].forEach(sd => g.add(box(.12, .7, .06, denim, sd * .28, 1.15, .52)));
        const h = head(skin, .46); h.position.set(0, 2.15, 0); g.add(h);
        [-1, 1].forEach(sd => h.add(eye(.07, sd * .16, .06, .4, '#3b2200')));
        put(h, tor(.12, .025, M('#8a4a3a'), 0, -.18, .4, Math.PI)).rotation.z = Math.PI;
        h.add(cyl(.85, .85, .04, M('#e9c46a', { roughness: .9 }), 0, .32, 0, 28));
        h.add(cyl(.38, .44, .32, M('#e9c46a', { roughness: .9 }), 0, .48, 0, 24));
        h.add(cyl(.45, .45, .08, M('#c0392b'), 0, .37, 0, 24));
        const fork = new T.Group(); fork.position.set(-.85, 1.1, .2); g.add(fork);
        fork.add(cyl(.04, .04, 2.0, M('#8b5a2b'), 0, .3, 0, 8));
        [-.12, 0, .12].forEach(x => fork.add(cyl(.02, .02, .35, M('#cfd6de', { metalness: .8 }), x, 1.45, 0, 6)));
        fork.add(box(.3, .04, .04, M('#cfd6de', { metalness: .8 }), 0, 1.28, 0));
        const auraMat = new T.MeshBasicMaterial({ color: '#c77dff', transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false });
        const rings = [0, 1, 2].map(i => { const r = new T.Mesh(new T.TorusGeometry(1.1 + i * .2, .03, 8, 48), auraMat.clone()); r.rotation.x = Math.PI / 2; g.add(r); return r; });
        h.add(faceSlot(.6, .55, 0, 0, .47));
        return { g, anim(t) { rings.forEach((r, i) => { const u = (t * .5 + i / 3) % 1; r.position.y = .1 + u * 2.8; r.material.opacity = .45 * (1 - u); r.scale.setScalar(1 - u * .3); }); h.rotation.y = Math.sin(t * .6) * .25; fork.rotation.z = Math.sin(t * 1.2) * .08; } };
      },
    },
    {
      name: 'Corn Final Boss', blurb: 'The final boss of the flyover states', color: '#ffd23f',
      build() {
        const g = new T.Group(); const kern = M('#ffd23f', { roughness: .35 }), husk = M('#6fbf4a', { roughness: .7, side: T.DoubleSide });
        const cob = mesh(new T.CapsuleGeometry(.55, 1.4, 8, 18), kern, 0, 1.45, 0); g.add(cob);
        for (let r = 0; r < 9; r++) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + (r % 2) * .26; const y = .75 + r * .18; const rr = .5 - Math.max(0, r - 6) * .08; if (Math.cos(a) * 0 + Math.sin(a) > .55 && y > 1.3 && y < 2.1) continue; g.add(sph(.08, M('#ffe066', { roughness: .3 }), Math.cos(a) * rr, y, Math.sin(a) * rr, 8)); }
        const husks = [-1, 0, 1].map(i => { const hk = mesh(new T.PlaneGeometry(.5, 1.6), husk, i * .45, .8, i === 0 ? -.4 : .1); hk.rotation.z = -i * .35; hk.rotation.y = i * .6; g.add(hk); return hk; });
        const shades = new T.Group(); shades.position.set(0, 1.85, .56); g.add(shades);
        [-1, 1].forEach(sd => shades.add(box(.34, .16, .04, M('#111', { metalness: .6, roughness: .2 }), sd * .2, 0, 0)));
        shades.add(box(.1, .04, .03, M('#111'), 0, .04, 0));
        const crown = new T.Group(); crown.position.set(0, 2.45, 0); g.add(crown);
        const gold = M('#f4c860', { metalness: .9, roughness: .25 });
        crown.add(cyl(.4, .42, .2, gold, 0, 0, 0, 24));
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; crown.add(cone(.08, .25, gold, Math.cos(a) * .38, .2, Math.sin(a) * .38, 8)); crown.add(sph(.05, M('#e03a3a', { emissive: '#600' }), Math.cos(a) * .4, .02, Math.sin(a) * .4, 8)); }
        const mouth = tor(.16, .04, M('#7a4a00'), 0, 1.5, .56, Math.PI); mouth.rotation.z = Math.PI; g.add(mouth);
        const hp = sign('BOSS HP ████', 1.3, .22, { bg: '#1b1b1b', fg: '#ff4d4d' }); hp.position.set(0, 3.05, 0); g.add(hp);
        g.add(faceSlot(.8, .7, 0, 1.75, .6));
        return { g, anim(t) { crown.rotation.y = t * .6; husks.forEach((hk, i) => hk.rotation.z = -(i - 1) * .35 + Math.sin(t * 2 + i) * .08); shades.position.y = 1.85 + Math.abs(Math.sin(t * 1.5)) * .04; } };
      },
    },
    {
      name: 'Croccodillo Croissantino', blurb: 'Half crocodile, half pastry, all rent', color: '#d99a4e',
      build() {
        const g = new T.Group(); const pastry = M('#d99a4e', { roughness: .55 }), croc = M('#4f9a4a', { roughness: .5 });
        const segs = [];
        for (let i = 0; i < 5; i++) { const s = sph(.42 - Math.abs(i - 2) * .07, pastry, (i - 2) * .38, 1.0 + Math.abs(i - 2) * .12, 0); s.scale.set(.8, 1, 1); g.add(s); segs.push(s); }
        [-1, 1].forEach(sd => { const tip = cone(.14, .5, pastry, sd * 1.05, 1.35, 0); tip.rotation.z = sd * 2.3; g.add(tip); });
        const h = new T.Group(); h.position.set(0, 1.85, .1); g.add(h);
        h.add(sph(.45, croc));
        const snout = box(.6, .28, .8, croc, 0, -.08, .5); h.add(snout);
        const jaw = new T.Group(); jaw.position.set(0, -.22, .15); h.add(jaw);
        jaw.add(box(.58, .12, .78, M('#8fcf7a'), 0, 0, .35));
        for (let i = 0; i < 5; i++) [-1, 1].forEach(sd => { const tooth = cone(.035, .1, M('#ffffff'), sd * .26, .1, .05 + i * .15, 6); jaw.add(tooth); });
        [-1, 1].forEach(sd => { h.add(sph(.15, croc, sd * .2, .3, .1)); h.add(eye(.1, sd * .2, .34, .2, '#e0a400')); });
        h.add(cyl(.32, .36, .12, M('#ffffff'), 0, .5, -.05, 20));
        const toque = sph(.36, M('#ffffff'), 0, .72, -.05); toque.scale.set(1, .7, 1); h.add(toque);
        [-1, 1].forEach(sd => g.add(cyl(.09, .07, .8, croc, sd * .35, .4, 0, 10)));
        h.add(faceSlot(.6, .5, 0, 0, .46));
        return { g, anim(t) { jaw.rotation.x = Math.max(0, Math.sin(t * 3)) * .4; h.rotation.y = Math.sin(t * .8) * .3; segs.forEach((s, i) => s.position.y = 1.0 + Math.abs(i - 2) * .12 + Math.sin(t * 2 + i) * .03); } };
      },
    },
    {
      name: 'Pinguino Tostapane', blurb: 'A penguin who is also a toaster', color: '#9fb6c8',
      build() {
        const g = new T.Group(); const chrome = M('#cfd8e2', { metalness: .85, roughness: .2 }), black = M('#1d2733', { roughness: .4 }), belly = M('#ffffff', { roughness: .6 });
        const body = box(1.2, 1.3, .9, chrome, 0, 1.0, 0); g.add(body);
        g.add(box(.9, 1.0, .05, belly, 0, .95, .46));
        [-.22, .22].forEach(x => g.add(box(.3, .06, .7, black, x, 1.66, 0)));
        const toasts = [-.22, .22].map(x => { const s = box(.26, .5, .55, M('#d8a35a', { roughness: .9 }), x, 1.6, 0); g.add(s); return s; });
        const lever = box(.1, .3, .14, black, .66, 1.2, 0); g.add(lever);
        const h = new T.Group(); h.position.set(0, 2.05, 0); g.add(h);
        const hd = sph(.42, black); h.add(hd); h.position.z = .3; h.position.y = 2.25;
        put(h, sph(.32, belly, 0, -.05, .18)).scale.set(1, .9, .6);
        [-1, 1].forEach(sd => h.add(eye(.08, sd * .13, .08, .33, '#1b1b1b')));
        const beak = cone(.09, .25, M('#ff9a1f'), 0, -.05, .45, 10); beak.rotation.x = Math.PI / 2; h.add(beak);
        const wings = [-1, 1].map(sd => { const w = sph(.35, black, sd * .68, 1.0, 0); w.scale.set(.25, 1, .6); g.add(w); return w; });
        [-1, 1].forEach(sd => { const f = sph(.18, M('#ff9a1f'), sd * .28, .3, .25); f.scale.set(1, .3, 1.6); g.add(f); });
        h.add(faceSlot(.45, .4, 0, 0, .43));
        return { g, anim(t) { const u = (t % 4) / 4; const pop = u > .7 ? Math.sin((u - .7) / .3 * Math.PI) * .45 : 0; toasts.forEach((s, i) => s.position.y = 1.6 + pop * (1 - i * .2)); lever.position.y = pop > 0 ? 1.4 : 1.2; wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (.1 + Math.abs(Math.sin(t * 3)) * .25)); h.rotation.z = Math.sin(t * 1.4) * .12; } };
      },
    },
    {
      name: 'Skull Emoji', blurb: 'Literally dead at every rent card', color: '#f2efe6',
      build() {
        const g = new T.Group(); const bone = M('#f2efe6', { roughness: .6 }), dark = M('#1b1b1b');
        g.add(mesh(new T.CapsuleGeometry(.5, .7, 8, 18), M('#2b2b2f'), 0, .9, 0));
        const h = new T.Group(); h.position.set(0, 2.1, 0); g.add(h);
        const sk = sph(.62, bone); sk.scale.set(1, .95, .95); h.add(sk);
        [-1, 1].forEach(sd => { const s = sph(.17, dark, sd * .23, .02, .5); s.scale.z = .4; h.add(s); });
        const nose = cone(.07, .12, dark, 0, -.17, .58, 3); nose.rotation.x = Math.PI; h.add(nose);
        const jaw = new T.Group(); jaw.position.set(0, -.38, 0); h.add(jaw);
        jaw.add(box(.6, .26, .55, bone, 0, -.06, .12));
        for (let i = 0; i < 5; i++) jaw.add(box(.02, .2, .02, dark, -.2 + i * .1, -.04, .4));
        const tears = [-1, 1].map(sd => { const d = sph(.08, M('#5ac8ff', { emissive: '#1a6a9a', transparent: true, opacity: .9 }), sd * .3, -.1, .55, 12); h.add(d); return d; });
        h.add(faceSlot(.9, .8, 0, 0, .6));
        return { g, anim(t) { jaw.position.y = -.38 - Math.abs(Math.sin(t * 9)) * .08; h.rotation.z = Math.sin(t * 9) * .05; tears.forEach((d, i) => { const u = (t * .9 + i * .5) % 1; d.position.set((i ? 1 : -1) * (.3 + u * .25), -.1 - u * .6, .55); d.scale.setScalar(1 - u * .5); }); } };
      },
    },
  ];

  /* ---------------- Pack 2: Executive Branch (generic politician archetypes) ---------------- */
  const EXECUTIVE = [
    {
      name: 'The Founding Wig', blurb: 'Signed the lease with a quill', color: '#e8e4da',
      build() {
        const g = new T.Group(); const coat = M('#24406e'), skin = M('#f1c7a1'), wig = M('#f4f1ea', { roughness: .9 });
        const arms = suit(g, coat, M('#fffaf0'), null);
        const jabot = cone(.18, .35, M('#fffaf0'), 0, 1.4, .5, 8); jabot.rotation.x = Math.PI; g.add(jabot);
        [0, 1, 2].forEach(i => g.add(sph(.04, M('#f4c860', { metalness: .9 }), .2, 1.2 - i * .18, .52, 8)));
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        [-1, 1].forEach(sd => { h.add(eye(.065, sd * .15, .06, .39, '#3a5a8a')); [0, 1].forEach(k => { const c = mesh(new T.CylinderGeometry(.12, .12, .3, 14), wig, sd * .44, .02 - k * .2, -.05); c.rotation.x = Math.PI / 2; h.add(c); }); });
        const top = sph(.47, wig, 0, .1, -.04); top.scale.set(1, .75, 1.05); h.add(top);
        put(h, cyl(.06, .03, .4, wig, 0, -.3, -.5, 8)).rotation.x = .5;
        h.add(box(.18, .1, .04, M('#1b1b1b'), 0, -.12, -.5));
        put(h, tor(.1, .02, M('#8a4a3a'), 0, -.2, .39, Math.PI)).rotation.z = Math.PI;
        const quill = new T.Group(); quill.position.set(.62, .63, .1); g.add(quill);
        const feather = sph(.2, M('#ffffff', { side: T.DoubleSide }), 0, .4, 0); feather.scale.set(.25, 1.6, .05); quill.add(feather);
        quill.add(cyl(.012, .012, .7, M('#d8c9a0'), 0, .2, 0, 6));
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { arms[1].rotation.z = .18 + Math.sin(t * 2) * .12; quill.position.y = .63 + Math.sin(t * 2) * .06; quill.rotation.z = Math.sin(t * 6) * .2; h.rotation.y = Math.sin(t * .6) * .2; } };
      },
    },
    {
      name: 'Senator Filibuster', blurb: 'Has been talking since turn one', color: '#8c2f39',
      build() {
        const g = new T.Group(); const jacket = M('#1f2a44'), skin = M('#e8b996');
        const arms = suit(g, jacket, M('#ffffff'), M('#c0392b'));
        const pod = new T.Group(); pod.position.set(0, 0, .85); g.add(pod);
        pod.add(box(1.1, 1.25, .5, M('#6b3f22', { roughness: .6 }), 0, .62, 0));
        const seal = cyl(.25, .25, .03, M('#1f3f8a'), 0, .8, .26, 28); seal.rotation.x = Math.PI / 2; pod.add(seal);
        const star = cyl(.16, .16, .035, M('#f4c860', { metalness: .8 }), 0, .8, .27, 5); star.rotation.x = Math.PI / 2; pod.add(star);
        [-1, 1].forEach(sd => { const mic = cyl(.015, .015, .5, M('#333'), sd * .15, 1.45, -.05, 6); mic.rotation.x = -.5; pod.add(mic); pod.add(sph(.04, M('#111'), sd * .15, 1.66, .07, 8)); });
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        const hair = sph(.46, M('#9a9a9a', { roughness: .9 }), 0, .1, -.06); hair.scale.set(1, .7, 1); h.add(hair);
        [-1, 1].forEach(sd => { h.add(eye(.065, sd * .15, .08, .39, '#2b2b2b')); h.add(box(.16, .04, .04, M('#9a9a9a'), sd * .15, .19, .41)); });
        const mouth = sph(.09, M('#5a1a1a'), 0, -.2, .4, 12); mouth.scale.set(1.4, 1, .5); h.add(mouth);
        const bub = sign('...and ANOTHER thing', 1.6, .42, { bg: '#ffffff', fg: '#222', round: 40 }); bub.position.set(0, 3.0, 0); g.add(bub);
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { mouth.scale.y = .4 + Math.abs(Math.sin(t * 11)) * 1.1; arms[0].rotation.z = -.4 - Math.abs(Math.sin(t * 2.5)) * .6; arms[1].rotation.z = .4 + Math.abs(Math.cos(t * 2.1)) * .5; h.rotation.y = Math.sin(t * 1.3) * .3; bub.position.y = 3.0 + Math.sin(t * 2) * .05; } };
      },
    },
    {
      name: 'Secret Service Sam', blurb: 'The bank is the package. Secure it.', color: '#1b1b1b',
      build() {
        const g = new T.Group(); const jacket = M('#141418', { roughness: .35 }), skin = M('#8d5a3b');
        const arms = suit(g, jacket, M('#ffffff'), M('#141418'));
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        const hair = sph(.45, M('#1b1b1b', { roughness: .9 }), 0, .14, -.04); hair.scale.set(1, .55, 1); h.add(hair);
        const shades = new T.Group(); shades.position.set(0, .07, .4); h.add(shades);
        [-1, 1].forEach(sd => shades.add(box(.26, .13, .04, M('#050505', { metalness: .8, roughness: .1 }), sd * .15, 0, 0)));
        shades.add(box(.08, .03, .03, M('#050505'), 0, .03, 0));
        h.add(box(.2, .03, .03, M('#4a2a1a'), 0, -.2, .41));
        const coil = tube([[.44, 0, 0], [.48, -.25, -.08], [.4, -.55, -.12]], .015, M('#d8dde3', { transparent: true, opacity: .8 })); h.add(coil);
        h.add(sph(.05, M('#d8dde3'), .44, 0, .02, 8));
        const pin = cyl(.06, .06, .02, M('#c0392b'), -.3, 1.45, .55, 12); pin.rotation.x = Math.PI / 2; g.add(pin);
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { const u = (t % 5) / 5; arms[1].rotation.z = u < .4 ? 2.6 : .18; arms[1].rotation.x = u < .4 ? -.3 : 0; h.rotation.y = Math.sin(t * 1.7) > .6 ? .5 : Math.sin(t * 1.7) < -.6 ? -.5 : 0; } };
      },
    },
    {
      name: 'Landslide Larry', blurb: 'Campaigning on free parking for all', color: '#3a6ee0',
      build() {
        const g = new T.Group(); const jacket = M('#e9e4d8', { roughness: .7 }), skin = M('#f1c7a1');
        const arms = suit(g, jacket, M('#cfe3ff'), M('#3a6ee0'));
        const sash = box(.22, 1.5, .05, M('#c0392b'), 0, 1.05, .5); sash.rotation.z = .65; g.add(sash);
        const ros = new T.Group(); ros.position.set(-.32, 1.4, .58); g.add(ros);
        put(ros, cyl(.17, .17, .03, M('#3a6ee0'), 0, 0, 0, 16)).rotation.x = Math.PI / 2;
        put(ros, cyl(.11, .11, .04, M('#ffffff'), 0, 0, .01, 16)).rotation.x = Math.PI / 2;
        [-1, 1].forEach(sd => { const rb = box(.07, .26, .02, M('#c0392b'), sd * .05, -.2, 0); rb.rotation.z = sd * .2; ros.add(rb); });
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        [-1, 1].forEach(sd => h.add(eye(.065, sd * .15, .06, .39, '#5a3a1a')));
        put(h, tor(.15, .03, M('#ffffff'), 0, -.17, .38, Math.PI)).rotation.z = Math.PI;
        const hat = new T.Group(); hat.position.set(0, .34, 0); h.add(hat);
        hat.add(cyl(.66, .66, .04, M('#e9c46a', { roughness: .9 }), 0, 0, 0, 28));
        hat.add(cyl(.4, .4, .22, M('#e9c46a', { roughness: .9 }), 0, .12, 0, 24));
        hat.add(cyl(.41, .41, .08, M('#3a6ee0'), 0, .06, 0, 24));
        const sign1 = sign('VOTE LARRY', 1.0, .4, { bg: '#ffffff', fg: '#c0392b' }); const stick = new T.Group(); stick.add(sign1); sign1.position.y = 1.0; stick.add(cyl(.025, .025, 1.0, M('#8b5a2b'), 0, .4, 0, 6)); stick.position.set(-.85, .6, .2); g.add(stick);
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { arms[1].rotation.z = 2.4 + Math.sin(t * 5) * .4; stick.rotation.z = Math.sin(t * 1.5) * .15; hat.rotation.z = Math.sin(t * 2.5) * .06; h.rotation.y = Math.sin(t * .9) * .25; } };
      },
    },
    {
      name: 'Pardoned Turkey', blurb: 'Officially immune from foreclosure', color: '#9c5a2e',
      build() {
        const g = new T.Group(); const body = M('#7a4a2a', { roughness: .7 }), red = M('#d23a2a');
        const b = sph(.75, body, 0, 1.0, 0); b.scale.set(1, 1.05, .9); g.add(b);
        const tail = new T.Group(); tail.position.set(0, 1.2, -.45); g.add(tail);
        const cols = ['#c0392b', '#e67e22', '#f1c40f', '#8b5a2b'];
        for (let i = 0; i < 9; i++) { const a = -1.2 + i * .3; const f = sph(.32, M(cols[i % 4], { roughness: .6 }), Math.sin(a) * .8, Math.cos(a) * .8, 0); f.scale.set(.45, 1.3, .1); f.rotation.z = -a; tail.add(f); }
        const sash = box(.2, 1.5, .05, M('#f4c860', { metalness: .3 }), 0, 1.05, .62); sash.rotation.z = -.6; g.add(sash);
        const tag = sign('PARDONED', .9, .25, { bg: '#1f3f8a', fg: '#ffffff' }); tag.position.set(0, .7, .72); g.add(tag);
        const h = new T.Group(); h.position.set(0, 2.05, .3); g.add(h);
        h.add(cyl(.14, .2, .6, body, 0, -.3, 0, 12));
        h.add(sph(.28, M('#c9a58a')));
        [-1, 1].forEach(sd => h.add(eye(.07, sd * .12, .06, .22, '#111')));
        const beak = cone(.07, .2, M('#f1c40f'), 0, -.02, .32, 8); beak.rotation.x = Math.PI / 2; h.add(beak);
        const wattle = sph(.08, red, .02, -.18, .27, 10); wattle.scale.set(.7, 1.6, .7); h.add(wattle);
        [-1, 1].forEach(sd => { const l = cyl(.04, .04, .45, M('#f1c40f'), sd * .25, .22, 0, 6); g.add(l); });
        h.add(faceSlot(.4, .4, 0, 0, .29));
        return { g, anim(t) { h.position.z = .3 + Math.sin(t * 4) * .08; wattle.rotation.z = Math.sin(t * 4 + 1) * .3; tail.scale.setScalar(1 + Math.sin(t * 1.5) * .05); tail.rotation.z = Math.sin(t * 1.2) * .05; } };
      },
    },
    {
      name: 'Vice Eagle', blurb: 'Breaks every tie in the bank vote', color: '#5a3a1a',
      build() {
        const g = new T.Group(); const feath = M('#4a2f1a', { roughness: .7 }), white = M('#f7f5ef', { roughness: .7 }), jacket = M('#1f2a44');
        const arms = suit(g, jacket, M('#ffffff'), M('#c0392b'));
        arms.forEach(a => a.children[1].material = M('#f1c40f'));
        const h = new T.Group(); h.position.set(0, 2.2, 0); g.add(h);
        const hd = sph(.46, white); hd.scale.set(1, 1, 1.05); h.add(hd);
        const beak = new T.Group(); beak.position.set(0, -.05, .38); h.add(beak);
        const up = cone(.15, .45, M('#f1c40f'), 0, 0, .15, 12); up.rotation.x = Math.PI / 2 + .35; beak.add(up);
        [-1, 1].forEach(sd => { h.add(eye(.07, sd * .2, .1, .34, '#b38600')); const brow = box(.2, .05, .06, white, sd * .2, .22, .36); brow.rotation.z = sd * .35; h.add(brow); });
        const wings = [-1, 1].map(sd => { const w = sph(.5, feath, sd * .95, 1.3, -.2); w.scale.set(.25, 1, .6); g.add(w); return w; });
        const gavel = new T.Group(); gavel.position.set(.72, .62, .25); g.add(gavel);
        gavel.add(cyl(.025, .025, .45, M('#6b3f22'), 0, .2, 0, 6));
        const ghead = cyl(.08, .08, .26, M('#6b3f22'), 0, .45, 0, 12); ghead.rotation.z = Math.PI / 2; gavel.add(ghead);
        h.add(faceSlot(.6, .55, 0, 0, .48));
        return { g, anim(t) { gavel.rotation.x = -Math.abs(Math.sin(t * 3)) * .9; wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.6) * .15); h.rotation.y = Math.sin(t * .7) * .4; } };
      },
    },
  ];

  /* ---------------- Pack 3: Knockoff Legends (public-domain and folklore riffs) ---------------- */
  const LEGENDS = [
    {
      name: 'Sherlock Homes', blurb: 'Deduces which property you want', color: '#8a6a3a',
      build() {
        const g = new T.Group(); const tweed = M('#8a6a3a', { roughness: .85 }), skin = M('#f1c7a1');
        const arms = suit(g, tweed, M('#ffffff'), M('#3a2a1a'));
        const cape = cyl(.7, .85, .55, tweed, 0, 1.4, 0, 24); g.add(cape);
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        [-1, 1].forEach(sd => h.add(eye(.065, sd * .15, .06, .39, '#3a5a3a')));
        const cap = sph(.48, tweed, 0, .12, 0); cap.scale.set(1, .7, 1); h.add(cap);
        [-1, 1].forEach(sd => { const bill = cone(.18, .28, tweed, 0, .24, sd * .5, 12); bill.rotation.x = sd * (Math.PI / 2 - .3); bill.scale.set(1, 1, .25); h.add(bill); });
        h.add(box(.08, .06, .25, tweed, 0, .45, 0));
        const glass = new T.Group(); glass.position.set(.45, 1.35, .7); g.add(glass);
        glass.add(tor(.18, .03, M('#f4c860', { metalness: .9 }), 0, 0, 0));
        glass.add(mesh(new T.CircleGeometry(.17, 24), new T.MeshPhysicalMaterial({ color: '#cfefff', transparent: true, opacity: .3, roughness: 0 }), 0, 0, 0));
        glass.add(cyl(.03, .03, .35, M('#3a2a1a'), 0, -.35, 0, 8));
        const pipe = new T.Group(); pipe.position.set(.12, -.22, .4); h.add(pipe);
        put(pipe, cyl(.015, .015, .25, M('#3a2a1a'), .06, 0, .06, 6)).rotation.x = Math.PI / 2.4;
        pipe.add(cyl(.05, .04, .1, M('#6b3f22'), .06, -.06, .18, 10));
        const bubbles = [0, 1, 2].map(i => { const b = sph(.04 + i * .015, M('#cfefff', { transparent: true, opacity: .6 }), 0, 0, 0, 10); h.add(b); return b; });
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { glass.position.x = .45 + Math.sin(t * .9) * .15; glass.position.y = 1.35 + Math.cos(t * 1.3) * .08; arms[1].rotation.z = .5; arms[1].rotation.x = -.7; bubbles.forEach((b, i) => { const u = (t * .6 + i / 3) % 1; b.position.set(.18 + u * .2, -.05 + u * .7, .58); b.material.opacity = .7 * (1 - u); }); h.rotation.y = Math.sin(t * .5) * .3; } };
      },
    },
    {
      name: 'Count Rentula', blurb: 'Only collects rent after midnight', color: '#6a1b2a',
      build() {
        const g = new T.Group(); const black = M('#151018', { roughness: .4 }), skin = M('#dfe6d6', { roughness: .4 }), red = M('#8a0f1f', { roughness: .4, side: T.DoubleSide });
        g.add(mesh(new T.CapsuleGeometry(.55, .8, 8, 18), black, 0, 1.0, 0));
        const cape = mesh(new T.CylinderGeometry(.6, 1.05, 1.7, 24, 1, true, Math.PI * .3, Math.PI * 1.4), red, 0, .95, -.05); g.add(cape);
        const collar = mesh(new T.CylinderGeometry(.78, .5, .65, 24, 1, true, Math.PI * .4, Math.PI * 1.2), red, 0, 1.95, -.15); g.add(collar);
        g.add(sph(.08, M('#c0392b', { emissive: '#600' }), 0, 1.55, .5, 10));
        const h = new T.Group(); h.position.set(0, 2.2, 0); g.add(h);
        const hd = sph(.44, skin); hd.scale.set(.95, 1.1, 1); h.add(hd);
        const hair = sph(.46, black, 0, .15, -.05); hair.scale.set(1, .7, 1); h.add(hair);
        const peak = cone(.1, .2, black, 0, .36, .34, 4); peak.rotation.x = Math.PI + .6; h.add(peak);
        [-1, 1].forEach(sd => { h.add(eye(.07, sd * .15, .06, .39, '#b0001a')); const br = box(.17, .04, .04, black, sd * .15, .18, .41); br.rotation.z = sd * .4; h.add(br); put(h, cone(.025, .09, M('#ffffff'), sd * .06, -.26, .4, 6)).rotation.x = Math.PI; });
        h.add(box(.2, .03, .03, M('#5a1a1a'), 0, -.2, .42));
        const bat = new T.Group(); g.add(bat);
        bat.add(sph(.08, black, 0, 0, 0, 10));
        const bw = [-1, 1].map(sd => { const w = cone(.2, .12, black, sd * .16, 0, 0, 3); w.rotation.z = sd * Math.PI / 2; w.scale.z = .2; bat.add(w); return w; });
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { bat.position.set(Math.cos(t * 1.3) * 1.1, 2.6 + Math.sin(t * 2.6) * .2, Math.sin(t * 1.3) * 1.1); bw.forEach((w, i) => w.rotation.x = Math.sin(t * 18) * .6 * (i ? 1 : -1)); cape.scale.x = 1 + Math.sin(t * 1.5) * .05; h.rotation.y = Math.sin(t * .7) * .25; } };
      },
    },
    {
      name: 'Frankenrenter', blurb: 'Stitched together from spare properties', color: '#7fae6a',
      build() {
        const g = new T.Group(); const skin = M('#9cc48a', { roughness: .6 }), jacket = M('#3b3a36', { roughness: .9 }), stitch = M('#2a2a2a');
        g.add(box(1.2, 1.1, .7, jacket, 0, 1.0, 0));
        [-1, 1].forEach(sd => { const a = box(.3, 1.0, .3, jacket, sd * .78, 1.0, .15); a.rotation.x = -1.2; g.add(a); g.add(box(.3, .3, .3, skin, sd * .78, 1.25, .7)); });
        const h = new T.Group(); h.position.set(0, 2.1, 0); g.add(h);
        const hd = sph(.48, skin); hd.scale.set(1, 1.1, 1); h.add(hd);
        for (let i = 0; i < 6; i++) h.add(box(.03, .1, .02, stitch, -.25 + i * .1, .25, .43));
        h.add(box(.55, .02, .02, stitch, 0, .25, .44));
        for (let i = 0; i < 4; i++) h.add(box(.08, .02, .02, stitch, .25, -.05 - i * .07, .42));
        h.add(eye(.1, -.17, .05, .4, '#3a6ee0')); h.add(eye(.07, .17, .06, .42, '#9a5a1a'));
        h.add(box(.26, .04, .03, stitch, 0, -.25, .43));
        const bolts = [];
        for (let i = 0; i < 5; i++) { const z = cone(.07, .3, M('#ffe14a', { emissive: '#aa8a00', emissiveIntensity: .6 }), -.3 + i * .15, .58, -.05, 4); z.rotation.z = (i % 2 ? .4 : -.4); h.add(z); bolts.push(z); }
        const hair = sph(.5, M('#1b1b1b'), 0, .25, -.05); hair.scale.set(1, .5, 1); h.add(hair);
        h.add(faceSlot(.65, .6, 0, 0, .49));
        return { g, anim(t) { g.rotation.y = Math.sin(t * .8) * .1; h.rotation.z = Math.sin(t * 1.6) * .06; bolts.forEach((b, i) => b.material.emissiveIntensity = (Math.sin(t * 9 + i) > .7) ? 2 : .4); } };
      },
    },
    {
      name: 'Robin Hoodie', blurb: 'Steals from the rich, rents to the poor', color: '#3f7f3a',
      build() {
        const g = new T.Group(); const green = M('#3f7f3a', { roughness: .85 }), skin = M('#e0ac80');
        g.add(mesh(new T.CapsuleGeometry(.56, .75, 8, 18), green, 0, .95, 0));
        g.add(box(.5, .25, .05, M('#2f5f2a'), 0, .75, .55));
        put(g, sign('RICH? NOT FOR LONG', 1.0, .12, { fg: '#e9c46a' })).position.set(0, 1.25, .58);
        const h = head(skin, .43); h.position.set(0, 2.15, 0); g.add(h);
        [-1, 1].forEach(sd => h.add(eye(.065, sd * .15, .06, .38, '#3a2a1a')));
        put(h, tor(.1, .02, M('#5a2a1a'), .05, -.18, .38, Math.PI)).rotation.z = Math.PI + .2;
        const hood = sph(.52, green); hood.scale.set(1.02, 1.05, .9); g.add(hood); hood.position.set(0, 2.22, -.2);
        const tip = cone(.2, .5, green, 0, .45, -.35, 10); tip.rotation.x = -.9; h.add(tip);
        const feather = sph(.12, M('#c0392b'), .38, .38, -.1); feather.scale.set(.3, 1.6, .2); feather.rotation.z = -.6; h.add(feather);
        const bow = new T.Group(); bow.position.set(-.85, 1.2, .2); g.add(bow);
        put(bow, tor(.65, .035, M('#8b5a2b'), 0, 0, 0, Math.PI)).rotation.z = Math.PI / 2;
        bow.add(cyl(.006, .006, 1.3, M('#f4f1ea'), 0, 0, 0, 4));
        const quiver = cyl(.14, .12, .8, M('#6b3f22'), .3, 1.3, -.55, 12); quiver.rotation.z = -.4; g.add(quiver);
        [0, 1, 2].forEach(i => { const ar = cyl(.012, .012, .5, M('#d8c9a0'), .42 + i * .05, 1.85, -.55, 4); ar.rotation.z = -.4; g.add(ar); g.add(cone(.04, .1, M('#f4c860', { metalness: .7 }), .52 + i * .05, 2.08, -.55, 6)); });
        const coin = cyl(.12, .12, .03, M('#f4c860', { metalness: .9, roughness: .2 }), .7, .8, .3, 20); coin.rotation.x = Math.PI / 2; g.add(coin);
        h.add(faceSlot(.6, .55, 0, 0, .44));
        return { g, anim(t) { coin.position.y = .8 + Math.abs(Math.sin(t * 3)) * .5; coin.rotation.y = t * 6; bow.rotation.y = Math.sin(t * .8) * .3; h.rotation.y = Math.sin(t * .6) * .25; feather.rotation.z = -.6 + Math.sin(t * 3) * .1; } };
      },
    },
    {
      name: 'Genie of the Lease', blurb: 'Three wishes, all of them rent', color: '#b06ab3',
      build() {
        const g = new T.Group(); const skin = M('#c48ad6', { roughness: .4, emissive: '#3a1a4a', emissiveIntensity: .3 }), gold = M('#f4c860', { metalness: .9, roughness: .2 });
        const lamp = new T.Group(); g.add(lamp);
        const lb = sph(.35, gold, 0, .3, 0); lb.scale.set(1.3, .6, .9); lamp.add(lb);
        const spout = cone(.08, .55, gold, .5, .4, 0, 10); spout.rotation.z = -1.2; lamp.add(spout);
        put(lamp, tor(.15, .03, gold, -.45, .35, 0)).rotation.y = Math.PI / 2;
        const smoke = [];
        for (let i = 0; i < 6; i++) { const s = sph(.22 + i * .06, M('#e0c4f0', { transparent: true, opacity: .7, roughness: .9 }), 0, 0, 0, 14); g.add(s); smoke.push(s); }
        g.add(mesh(new T.CapsuleGeometry(.5, .5, 8, 18), skin, 0, 1.75, 0));
        g.add(cyl(.5, .45, .25, M('#c0392b'), 0, 1.4, 0, 20));
        const arms = [-1, 1].map(sd => { const a = tube([[sd * .45, 2.0, 0], [sd * .85, 1.9, .2], [sd * .4, 1.65, .5]], .11, skin); g.add(a); return a; });
        g.add(box(.7, .12, .25, gold, 0, 1.68, .5));
        const h = new T.Group(); h.position.set(0, 2.6, 0); g.add(h);
        h.add(sph(.4, skin));
        [-1, 1].forEach(sd => { h.add(eye(.07, sd * .14, .06, .35, '#2b0a3a')); put(h, tor(.06, .015, gold, sd * .42, -.12, 0)).rotation.y = Math.PI / 2; });
        put(h, tor(.13, .03, M('#5a1a4a'), 0, -.15, .35, Math.PI)).rotation.z = Math.PI;
        const tuft = cone(.08, .35, M('#2b0a3a'), 0, .5, -.05, 10); h.add(tuft);
        const band = cyl(.36, .38, .1, gold, 0, .25, 0, 20); h.add(band);
        const coins = [0, 1, 2].map(i => { const c = cyl(.08, .08, .02, gold, 0, 0, 0, 14); c.rotation.x = Math.PI / 2; g.add(c); return c; });
        h.add(faceSlot(.5, .5, 0, 0, .41));
        return { g, anim(t) { smoke.forEach((s, i) => s.position.set(.65 * (1 - i / 6) + Math.sin(t * 2 + i) * .06, .5 + i * .18, 0)); g.children.forEach(c => { if (c.isMesh && c.geometry.type === 'CapsuleGeometry') c.position.y = 1.75 + Math.sin(t * 1.6) * .06; }); h.position.y = 2.6 + Math.sin(t * 1.6) * .06; coins.forEach((c, i) => { const a = t * 2 + i * 2.1; c.position.set(Math.cos(a) * .9, 2.3 + Math.sin(a * 1.5) * .15, Math.sin(a) * .9); c.rotation.y = a * 2; }); } };
      },
    },
    {
      name: 'Captain Foreclosure', blurb: 'Arr, that house be mine now', color: '#2b3a55',
      build() {
        const g = new T.Group(); const coat = M('#5a1a1a', { roughness: .6 }), skin = M('#d8a07a'), black = M('#141414'), gold = M('#f4c860', { metalness: .9, roughness: .25 });
        const arms = suit(g, coat, M('#fffaf0'), null);
        g.add(box(1.15, .12, .9, black, 0, .72, 0)); g.add(box(.18, .14, .05, gold, 0, .72, .46));
        g.add(cyl(.12, .1, .5, M('#6b3f22'), -.3, .25, 0, 10)); g.add(cyl(.07, .05, .55, M('#c9a074'), .3, .25, 0, 10));
        const h = head(skin, .44); h.position.set(0, 2.15, 0); g.add(h);
        h.add(eye(.07, .15, .06, .38, '#3a2a1a'));
        put(h, cyl(.1, .1, .03, black, -.15, .06, .43, 16)).rotation.x = Math.PI / 2;
        put(h, box(.95, .03, .02, black, 0, .1, .02)).rotation.z = -.3;
        const beard = sph(.32, M('#2a1a10', { roughness: .9 }), 0, -.3, .2); beard.scale.set(1.1, .9, .7); h.add(beard);
        put(h, tor(.1, .02, M('#5a1a1a'), 0, -.18, .42, Math.PI)).rotation.z = Math.PI;
        const hat = new T.Group(); hat.position.set(0, .35, 0); h.add(hat);
        const brim = cyl(.7, .7, .05, black, 0, 0, 0, 3); brim.rotation.y = Math.PI / 6; hat.add(brim);
        hat.add(cyl(.38, .44, .3, black, 0, .15, 0, 20));
        hat.add(sph(.07, M('#ffffff'), 0, .2, .41, 12)); [-1, 1].forEach(sd => { const xb = box(.2, .03, .02, M('#ffffff'), 0, .1, .42); xb.rotation.z = sd * .6; hat.add(xb); });
        const parrot = new T.Group(); parrot.position.set(.65, 1.7, 0); g.add(parrot);
        const pb = sph(.18, M('#2fbf4f'), 0, .12, 0); pb.scale.y = 1.3; parrot.add(pb);
        parrot.add(sph(.12, M('#2fbf4f'), 0, .38, .03));
        put(parrot, cone(.04, .1, M('#f1c40f'), 0, .36, .16, 8)).rotation.x = Math.PI / 2;
        parrot.add(sph(.04, M('#ffffff'), .06, .42, .1, 8));
        const ptail = cone(.06, .35, M('#e03a3a'), 0, -.15, -.1, 6); ptail.rotation.x = .5; parrot.add(ptail);
        const hook = tor(.12, .025, M('#cfd6de', { metalness: .9 }), -.75, .45, .2, Math.PI * 1.3); g.add(hook);
        h.add(faceSlot(.6, .55, 0, 0, .45));
        return { g, anim(t) { parrot.rotation.y = Math.sin(t * 2) * .4; parrot.position.y = 1.7 + Math.abs(Math.sin(t * 4)) * .05; hook.rotation.z = Math.sin(t * 1.5) * .3; hat.rotation.z = Math.sin(t * 1.2) * .06; g.rotation.z = Math.sin(t * 1.1) * .04; } };
      },
    },
  ];

  const PACKS = [
    { id: 'brainrot', name: 'Brainrot Block', blurb: 'Peak internet, zero copyrights', avatars: BRAINROT },
    { id: 'executive', name: 'Executive Branch', blurb: 'Politician archetypes, no real people', avatars: EXECUTIVE },
    { id: 'legends', name: 'Knockoff Legends', blurb: 'Riffs on public-domain tales and folklore', avatars: LEGENDS },
  ];

  // Not called by the game. When a pack is ready to ship, call install(id) after
  // avatars.js loads; it appends the pack to AV.LIST so the pickers show it.
  function install(id) {
    const p = PACKS.find(x => x.id === id); if (!p || !window.AV) return 0;
    p.avatars.forEach(d => { if (!window.AV.LIST.includes(d)) window.AV.LIST.push(d); });
    window.AV.count = window.AV.LIST.length; return p.avatars.length;
  }

  window.AV_PACKS = { PACKS, install };
})();
