/* Deal Estate — meme avatar packs (side project, not loaded by the game yet).
   Three packs of original parody avatars, using the same { name, blurb, color, build() }
   shape as avatars.js, so a pack can be merged into AV.LIST later with
   AV_PACKS.install('brainrot') or similar.

   Art direction: chunky chibi proportions (head about as big as the body), cel shading with
   three tone steps, a consistent ink outline, and hand-drawn faces painted on canvas so
   every character can blink, talk and emote.

   Legal guardrails (see docs/AVATAR-PACKS.md):
   - No real person's name, face or signature look. "Presidential" avatars are job
     archetypes (wig, podium, earpiece), not any actual president or politician.
   - No copyrighted or trademarked characters. Character parodies only riff on
     public-domain literature and folklore, and avoid studio-owned designs.
   - Brainrot avatars use slang and original hybrid creatures, never the named
     viral characters themselves. */
(function () {
  'use strict';
  const T = window.THREE;
  const INK = '#1d1530';
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ================= Character kit ================= */

  // Three-step cel ramp shared by every toon material.
  const RAMP = (() => { const t = new T.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
  const C = (c, o) => new T.MeshToonMaterial(Object.assign({ color: c, gradientMap: RAMP }, o || {}));
  const GLOW = (c, o) => { const m = new T.MeshBasicMaterial(Object.assign({ color: c }, o || {})); m.userData.noInk = true; return m; };

  const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; return m; };
  const sph = (r, mat, x, y, z, seg) => mesh(new T.SphereGeometry(r, seg || 28, seg ? Math.max(8, seg >> 1) : 18), mat, x, y, z);
  const cyl = (rt, rb, h, mat, x, y, z, seg) => mesh(new T.CylinderGeometry(rt, rb, h, seg || 24), mat, x, y, z);
  const cone = (r, h, mat, x, y, z, seg) => mesh(new T.ConeGeometry(r, h, seg || 18), mat, x, y, z);
  const cap = (r, len, mat, x, y, z) => mesh(new T.CapsuleGeometry(r, len, 8, 20), mat, x, y, z);
  const tor = (r, t, mat, x, y, z, arc) => mesh(new T.TorusGeometry(r, t, 12, 36, arc || Math.PI * 2), mat, x, y, z);
  const tube = (pts, r, mat, seg) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), seg || 28, r, 10, false), mat);
  const put = (parent, child) => { parent.add(child); return child; };
  const scl = (m, x, y, z) => { m.scale.set(x, y, z); return m; };
  const rot = (m, x, y, z) => { m.rotation.set(x || 0, y || 0, z || 0); return m; };
  // Rounded box: an extruded rounded rectangle with a bevel on the faces.
  function rbox(w, h, d, r, mat, x, y, z) {
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    const iw = w - 2 * r, ih = h - 2 * r, cr = Math.min(iw, ih) * .25, s = new T.Shape();
    s.moveTo(-iw / 2 + cr, -ih / 2); s.lineTo(iw / 2 - cr, -ih / 2); s.quadraticCurveTo(iw / 2, -ih / 2, iw / 2, -ih / 2 + cr);
    s.lineTo(iw / 2, ih / 2 - cr); s.quadraticCurveTo(iw / 2, ih / 2, iw / 2 - cr, ih / 2); s.lineTo(-iw / 2 + cr, ih / 2);
    s.quadraticCurveTo(-iw / 2, ih / 2, -iw / 2, ih / 2 - cr); s.lineTo(-iw / 2, -ih / 2 + cr); s.quadraticCurveTo(-iw / 2, -ih / 2, -iw / 2 + cr, -ih / 2);
    const geo = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 6 });
    geo.translate(0, 0, -(d - 2 * r) / 2); return mesh(geo, mat, x, y, z);
  }
  // Point an arm group's -Y axis at a target given in the parent's space.
  function aim(arm, x, y, z) { const d = V(x, y, z).sub(arm.position).normalize(); arm.quaternion.setFromUnitVectors(V(0, -1, 0), d); }
  const blinkAt = (t, period, phase) => ((t + (phase || 0)) % period) < .13;
  const step = (v, n) => Math.round(v * n) / n;

  // Canvas texture helper for fabric patterns.
  function pattern(size, draw, rep) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; draw(cv.getContext('2d'), size);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep, rep); return t;
  }

  /* ---- Ink outline: inverted hull pushed out along smoothed normals in view space ---- */
  const INK_W = .022;
  const INKMAT = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
  INKMAT.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>',
      'vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\n mvPosition.xyz += normalize( normalMatrix * normal ) * ' + INK_W.toFixed(4) + ';\n gl_Position = projectionMatrix * mvPosition;');
  };
  const smoothCache = new WeakMap();
  function smoothed(geo) {
    if (smoothCache.has(geo)) return smoothCache.get(geo);
    const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, acc = new Map();
    const key = i => p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
    for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
    for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
    smoothCache.set(geo, g); return g;
  }
  function inkify(root) {
    root.updateMatrixWorld(true);
    const list = []; const ws = new T.Vector3();
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.ink || o.userData.noInk) return;
      const mt = o.material; if (!mt || mt.transparent || mt.userData.noInk || !mt.isMeshToonMaterial) return;
      const t = o.geometry.type; if (t === 'PlaneGeometry' || t === 'CircleGeometry') return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      o.getWorldScale(ws); if (o.geometry.boundingSphere.radius * Math.min(ws.x, ws.y, ws.z) < .035) return;
      list.push(o);
    });
    list.forEach(o => { const h = new T.Mesh(smoothed(o.geometry), INKMAT); h.userData.ink = true; h.castShadow = false; h.raycast = () => {}; o.add(h); });
  }

  /* ---- Painted faces: a canvas mapped onto a slice of sphere or cylinder over the head ---- */
  function face(r, draw, o) {
    o = o || {};
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const L = o.span || 1.9, H = o.tall || 1.75, R = r * (o.lift || 1.012);
    let geo;
    if (o.plane) geo = new T.PlaneGeometry(o.plane[0], o.plane[1]);
    else if (o.cyl) geo = new T.CylinderGeometry(R, R, o.cyl, 36, 1, true, -L / 2, L);
    else geo = new T.SphereGeometry(R, 44, 30, Math.PI / 2 - L / 2, L, Math.PI / 2 - H / 2 + (o.down || 0), H);
    const m = new T.Mesh(geo, C('#ffffff', { map: tex, transparent: true, alphaTest: .04, polygonOffset: true, polygonOffsetFactor: -2 }));
    if (o.plane) m.position.z = r;
    m.name = 'faceSlot'; m.userData.noInk = true;
    const st = { blink: false, talk: 0, look: 0, mood: 0 }; let key = null;
    function update(next) {
      Object.assign(st, next || {}); const k = st.blink + '|' + st.talk + '|' + st.look + '|' + st.mood;
      if (k === key) return; key = k; c.clearRect(0, 0, S, S); c.lineCap = c.lineJoin = 'round'; draw(c, st); tex.needsUpdate = true;
    }
    update();
    return { m, st, update };
  }

  // Drawing helpers for faces (canvas is 256 x 256, eyes sit around y 118).
  const F = {
    eye(c, x, y, o) {
      const w = o.w || 24, h = o.h || 28, lw = o.lw || 6;
      c.strokeStyle = INK; c.lineWidth = lw;
      if (o.blink || o.closed) {
        c.beginPath();
        if (o.closed === 'happy') { c.moveTo(x - w, y + h * .2); c.quadraticCurveTo(x, y - h * .9, x + w, y + h * .2); }
        else { c.moveTo(x - w, y); c.quadraticCurveTo(x, y + h * .55, x + w, y); }
        c.stroke(); return;
      }
      c.save(); c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fillStyle = o.white || '#ffffff'; c.fill(); c.clip();
      const lx = x + (o.look || 0) * w * .38, ly = y + (o.lookY || 0) * h * .3 + h * .06, ir = Math.min(w, h) * (o.irisR || .7);
      if (o.iris) {
        c.fillStyle = o.iris; c.beginPath(); c.arc(lx, ly, ir, 0, 7); c.fill();
        if (o.glow) { c.fillStyle = o.glow; c.beginPath(); c.arc(lx, ly, ir * .55, 0, 7); c.fill(); }
      }
      c.fillStyle = o.pupil || INK; c.beginPath(); c.arc(lx, ly, o.iris ? ir * .5 : ir * .8, 0, 7); c.fill();
      if (o.shine !== false) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(lx - ir * .38, ly - ir * .4, ir * .3, 0, 7); c.fill(); c.beginPath(); c.arc(lx + ir * .35, ly + ir * .35, ir * .13, 0, 7); c.fill(); }
      if (o.lid) {
        const ly2 = -h + o.lid * h * 1.7;
        c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.fillStyle = o.skin || '#f2c4a0'; c.fillRect(-w * 2, -h * 2, w * 4, h * 2 + ly2);
        c.beginPath(); c.moveTo(-w * 1.5, ly2); c.lineTo(w * 1.5, ly2); c.lineWidth = lw; c.stroke(); c.restore();
      }
      if (o.lower) { const yy = y + h - o.lower * h * 1.4; c.fillStyle = o.skin || '#f2c4a0'; c.fillRect(x - w * 2, yy, w * 4, h * 2); c.beginPath(); c.moveTo(x - w * 1.5, yy); c.lineTo(x + w * 1.5, yy); c.stroke(); }
      c.restore();
      c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.lineWidth = lw; c.stroke();
      if (o.lash) { c.beginPath(); const s = o.lash; c.moveTo(x + s * w * .7, y - h * .7); c.lineTo(x + s * w * 1.25, y - h * 1.05); c.moveTo(x + s * w * .95, y - h * .3); c.lineTo(x + s * w * 1.45, y - h * .5); c.stroke(); }
    },
    brow(c, x, y, w, ang, th, col, arch) {
      c.save(); c.translate(x, y); c.rotate(ang || 0); c.strokeStyle = col || INK; c.lineWidth = th || 9;
      c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(0, -(arch == null ? th * .7 : arch), w / 2, 0); c.stroke(); c.restore();
    },
    mouth(c, kind, x, y, w, o) {
      o = o || {}; const open = o.open == null ? 1 : o.open; c.strokeStyle = INK; c.lineWidth = o.lw || 6;
      const inside = o.inside || '#6b1f33', tongue = o.tongue || '#ff7a8a';
      if (kind === 'smile') { c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + w * .5, x + w / 2, y); c.stroke(); }
      else if (kind === 'frown') { c.beginPath(); c.moveTo(x - w / 2, y + w * .2); c.quadraticCurveTo(x, y - w * .25, x + w / 2, y + w * .2); c.stroke(); }
      else if (kind === 'flat') { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); }
      else if (kind === 'smirk') { c.beginPath(); c.moveTo(x - w / 2, y + w * .05); c.quadraticCurveTo(x + w * .05, y + w * .22, x + w / 2, y - w * .18); c.stroke(); c.beginPath(); c.moveTo(x + w * .46, y - w * .26); c.lineTo(x + w * .56, y - w * .1); c.stroke(); }
      else if (kind === 'o') { c.beginPath(); c.ellipse(x, y, w * .22, w * .28 * open, 0, 0, 7); c.fillStyle = inside; c.fill(); c.stroke(); }
      else {
        const d = (kind === 'talk' ? w * (.12 + .4 * open) : kind === 'laugh' ? w * .62 : w * .46);
        c.beginPath();
        if (kind === 'evil') { c.moveTo(x - w / 2, y - w * .12); c.quadraticCurveTo(x, y + w * .2, x + w / 2, y - w * .12); c.quadraticCurveTo(x, y + d * 1.1, x - w / 2, y - w * .12); }
        else if (kind === 'talk') { c.ellipse(x, y + d * .3, w * .36, d * .55 + 2, 0, 0, 7); }
        else { c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + w * .08, x + w / 2, y); c.quadraticCurveTo(x, y + d * 1.35, x - w / 2, y); }
        c.closePath(); c.fillStyle = inside; c.fill(); c.save(); c.clip();
        if (kind !== 'talk') { c.fillStyle = tongue; c.beginPath(); c.ellipse(x, y + d * 1.05, w * .3, d * .45, 0, 0, 7); c.fill(); }
        if (kind === 'grin' || kind === 'laugh' || kind === 'evil') { c.fillStyle = '#ffffff'; c.fillRect(x - w / 2, y - 20, w, 20 + d * .32); c.strokeStyle = 'rgba(29,21,48,.35)'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - w / 2 + i * w / 5, y - 10); c.lineTo(x - w / 2 + i * w / 5, y + d * .3); c.stroke(); } }
        if (kind === 'talk') { c.fillStyle = tongue; c.beginPath(); c.ellipse(x, y + d * .75, w * .22, d * .3 + 1, 0, 0, 7); c.fill(); }
        c.restore(); c.strokeStyle = INK; c.lineWidth = o.lw || 6; c.stroke();
        if (kind === 'fangs') { c.fillStyle = '#fff'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(x + s * w * .32, y + 2); c.lineTo(x + s * w * .18, y + 2); c.lineTo(x + s * w * .25, y + w * .3); c.closePath(); c.fill(); c.lineWidth = 3; c.stroke(); }); }
      }
    },
    blush(c, x, y, r, col) { c.fillStyle = col || 'rgba(255,92,120,.42)'; c.beginPath(); c.ellipse(x, y, r, r * .55, 0, 0, 7); c.fill(); },
    lines(c, pts, lw, col) { c.strokeStyle = col || INK; c.lineWidth = lw || 5; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); },
    dot(c, x, y, r, col) { c.fillStyle = col || INK; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
  };

  // 3D eyeball for snouts and beaks: white, iris, pupil, glint and a lid that blinks.
  function eyeball(r, iris, lidMat) {
    const g = new T.Group();
    g.add(sph(r, C('#ffffff')));
    put(g, scl(sph(r * .55, C(iris || '#3a2a1a'), 0, 0, r * .62), 1, 1, .5));
    put(g, scl(sph(r * .3, C(INK), 0, 0, r * .86), 1, 1, .4));
    put(g, sph(r * .14, GLOW('#ffffff'), -r * .22, r * .22, r * .95, 10));
    const lid = mesh(new T.SphereGeometry(r * 1.08, 20, 12, 0, Math.PI * 2, 0, Math.PI * .5), lidMat || C('#ffffff')); lid.rotation.x = -1.2; g.add(lid);
    g.userData.lid = lid; return g;
  }
  const lidTo = (e, v) => { e.userData.lid.rotation.x = -1.6 + v * 1.55; };

  // Chibi body: soft torso, stubby legs, mitten hands. Returns the parts for posing.
  function chibi(g, o) {
    const w = o.w || 1, top = C(o.top), bottom = C(o.bottom || o.top), skin = C(o.skin || '#f2c4a0');
    const torso = scl(cap(.42 * w, .32, top, 0, .98, 0), 1, 1, .86); g.add(torso);
    const hips = scl(sph(.42 * w, bottom, 0, .66, 0), 1, .62, .86); g.add(hips);
    const legs = [-1, 1].map(sd => {
      const l = new T.Group(); l.position.set(sd * .19 * w, .55, 0); g.add(l);
      const peg = sd < 0 && o.pegLeft;
      l.add(peg ? cyl(.07, .05, .52, C('#8b5a2b'), 0, -.28, 0, 12) : cap(.135, .22, bottom, 0, -.24, 0));
      if (!peg) l.add(scl(sph(.17, C(o.shoe || '#2b2b33'), 0, -.47, .07), 1, .62, 1.35));
      return l;
    });
    const arms = [-1, 1].map(sd => {
      const a = new T.Group(); a.position.set(sd * .47 * w, 1.24, 0); g.add(a);
      a.add(cap(.115, .34, o.sleeve ? C(o.sleeve) : top, 0, -.24, 0));
      const hand = sph(.135, o.hand ? C(o.hand) : skin, 0, -.5, 0); a.add(hand); a.userData.hand = hand;
      a.rotation.z = sd * .32; return a;
    });
    return { torso, hips, legs, arms, skin };
  }
  // Hair or hat cap that covers the top of a head of radius r.
  function capOn(h, r, mat, theta, tiltX, s) {
    const m = mesh(new T.SphereGeometry(r * (s || 1.05), 32, 16, 0, Math.PI * 2, 0, theta || 1.15), mat);
    m.rotation.x = tiltX || 0; h.add(m); return m;
  }
  // Text sign on a plane (bubbles, sashes, health bars). m.userData.draw(text) redraws it.
  function sign(text, w, h, o) {
    o = o || {};
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const g = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    function draw(txt) {
      g.clearRect(0, 0, cv.width, cv.height);
      if (o.bg) { g.fillStyle = o.bg; g.strokeStyle = INK; g.lineWidth = o.border || 10; g.beginPath(); g.roundRect(8, 8, cv.width - 16, cv.height - 16, o.round == null ? 36 : o.round); g.fill(); if (o.border !== 0) g.stroke(); }
      g.fillStyle = o.fg || INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = o.size || Math.round(cv.height * .58); const font = s => s + 'px "Lilita One", "Arial Black", sans-serif'; g.font = font(fs);
      while (g.measureText(txt).width > cv.width - 50 && fs > 10) { fs -= 2; g.font = font(fs); }
      if (o.stroke) { g.lineWidth = fs * .16; g.strokeStyle = o.stroke; g.strokeText(txt, cv.width / 2, cv.height / 2 + fs * .05); }
      g.fillText(txt, cv.width / 2, cv.height / 2 + fs * .05); tex.needsUpdate = true;
    }
    draw(text);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false }));
    m.userData.noInk = true; m.userData.draw = draw; return m;
  }
  // Ends every build: outline the meshes and hand back the animation hook.
  const done = (g, anim) => { inkify(g); return { g, anim }; };

  /* ================= Pack 1: Brainrot Block ================= */
  const BRAINROT = [
    {
      name: 'Mewing Max', blurb: 'Jawline so sharp it cuts the deck', color: '#ffb37a',
      build() {
        const g = new T.Group(), SK = '#f2c09a';
        const b = chibi(g, { top: '#2a2a34', bottom: '#4a4f6a', shoe: '#f4f4f4', skin: SK });
        put(g, rot(scl(tor(.33, .13, C('#2a2a34'), 0, 1.36, -.06), 1, 1, .8), Math.PI / 2 + .25, 0, 0));
        const gold = C('#ffcf4a');
        put(g, rot(tor(.3, .028, gold, 0, 1.3, .08), Math.PI / 2 - .45, 0, 0));
        const H = new T.Group(); H.position.set(0, 1.98, 0); g.add(H);
        const skin = C(SK);
        put(H, scl(sph(.62, skin), 1, 1.02, .96));
        put(H, scl(sph(.5, skin, 0, -.3, -.02), 1.26, .7, .86));
        put(H, scl(sph(.17, skin, 0, -.55, .26), 1.3, .6, .9));
        [-1, 1].forEach(sd => put(H, scl(sph(.13, skin, sd * .62, -.02, 0), .5, 1, .8)));
        const hair = C('#3b2414');
        capOn(H, .62, hair, 1.05, -.35);
        const quiff = put(H, rot(scl(sph(.34, hair, .08, .5, .26), 1.6, .62, 1), 0, 0, -.25));
        put(H, rot(scl(sph(.2, hair, -.32, .42, .3), 1.3, .55, 1), 0, 0, .35));
        const fc = face(.62, (c, s) => {
          const lid = s.blink ? 1 : .42;
          F.eye(c, 86, 120, { w: 25, h: 17, iris: '#3c7fc4', look: s.look, lid, tilt: .16, skin: SK, lower: .25 });
          F.eye(c, 170, 120, { w: 25, h: 17, iris: '#3c7fc4', look: s.look, lid, tilt: -.16, skin: SK, lower: .25 });
          F.brow(c, 86, 90, 54, .2, 11, '#3b2414', 3);
          F.brow(c, 170, 90 - (s.mood ? 16 : 0), 54, s.mood ? -.3 : -.2, 11, '#3b2414', 3);
          F.lines(c, [[124, 128], [118, 158], [130, 160]], 4, 'rgba(29,21,48,.55)');
          F.mouth(c, 'smirk', 130, 188, 52);
          F.lines(c, [[40, 170], [58, 214]], 4, 'rgba(29,21,48,.35)'); F.lines(c, [[216, 170], [198, 214]], 4, 'rgba(29,21,48,.35)');
        }, { span: 2.0, tall: 1.9, down: .12 });
        H.add(fc.m);
        // Right hand cups the jaw: the classic "checking my jawline" pose.
        aim(b.arms[1], .5, 1.66, .3);
        put(b.arms[1].userData.hand, rot(cap(.04, .14, b.skin, 0, -.06, .12), 1.2, 0, 0));
        const sig = put(g, sign('SIGMA', .6, .18, { fg: '#ffcf4a', stroke: INK })); sig.position.set(0, .98, .37); sig.rotation.x = -.1;
        return done(g, t => {
          fc.update({ blink: blinkAt(t, 3.6), look: step(Math.sin(t * .7), 2), mood: Math.sin(t * 1.1) > .55 ? 1 : 0 });
          H.rotation.x = -.12 + Math.sin(t * .9) * .04; H.rotation.y = Math.sin(t * .5) * .22; quiff.rotation.z = -.25 + Math.sin(t * 2) * .04;
        });
      },
    },
    {
      name: 'NPC Ned', blurb: 'Same line, every single turn', color: '#a7b4c2',
      build() {
        const g = new T.Group(), SK = '#d8c3a5';
        const flat = c => C(c, { flatShading: true });
        const shirt = flat('#7f9aa3'), pants = flat('#4c5866'), skin = flat(SK);
        put(g, rbox(.86, .72, .5, .06, shirt, 0, 1.0, 0));
        put(g, rbox(.8, .3, .46, .06, pants, 0, .55, 0));
        [-1, 1].forEach(sd => { put(g, rbox(.28, .42, .3, .05, pants, sd * .2, .25, 0)); put(g, rbox(.3, .14, .4, .04, flat('#2b2f36'), sd * .2, .05, .05)); });
        // Default T-pose arms.
        const arms = [-1, 1].map(sd => { const a = new T.Group(); a.position.set(sd * .43, 1.22, 0); g.add(a); put(a, rbox(.62, .2, .22, .05, shirt, sd * .31, 0, 0)); put(a, rbox(.2, .2, .2, .05, skin, sd * .7, 0, 0)); return a; });
        const H = new T.Group(); H.position.set(0, 1.86, 0); g.add(H);
        put(H, rbox(.84, .78, .74, .12, skin));
        put(H, rbox(.88, .2, .78, .08, flat('#6b5a48'), 0, .34, -.02));
        [-1, 1].forEach(sd => put(H, rbox(.08, .2, .14, .03, skin, sd * .45, 0, 0)));
        const fc = face(.38, (c, s) => {
          if (s.mood) { c.fillStyle = 'rgba(80,255,160,.25)'; for (let y = 0; y < 256; y += 10) c.fillRect(0, y, 256, 4); }
          const o = s.mood ? 10 : 0;
          if (s.blink) { F.lines(c, [[80 + o, 112], [106 + o, 112]], 6); F.lines(c, [[150 + o, 112], [176 + o, 112]], 6); }
          else { c.fillStyle = INK; c.fillRect(84 + o, 96, 18, 30); c.fillRect(154 + o, 96, 18, 30); }
          F.lines(c, [[98, 178], [158, 178]], 7);
        }, { plane: [.66, .62] });
        H.add(fc.m);
        // Floating quest marker.
        const Q = new T.Group(); Q.position.set(0, 2.85, 0); g.add(Q);
        const qm = C('#ffd23f', { emissive: '#7a5a00', emissiveIntensity: .5 });
        put(Q, cap(.08, .3, qm, 0, .12, 0)); put(Q, sph(.09, qm, 0, -.22, 0));
        const tag = put(g, sign('NPC', .5, .16, { bg: '#ffd23f', fg: INK, border: 6 })); tag.position.set(0, 1.22, .26);
        return done(g, t => {
          const glitch = (t % 4.3) < .25;
          fc.update({ blink: blinkAt(t, 2.9, .4), mood: glitch ? 1 : 0 });
          H.rotation.y = Math.round(Math.sin(t * .8) * 2) * .22; H.position.x = glitch ? (Math.random() - .5) * .08 : 0;
          arms.forEach((a, i) => a.rotation.z = glitch ? (i ? .15 : -.15) : 0);
          Q.rotation.y = t * 2.4; Q.position.y = 2.85 + Math.sin(t * 2.2) * .08;
        });
      },
    },
    {
      name: 'Aura Farmer', blurb: '+1000 aura per rent collected', color: '#c77dff',
      build() {
        const g = new T.Group(), SK = '#d99a6c';
        const plaid = pattern(64, (c, s) => { c.fillStyle = '#c7413a'; c.fillRect(0, 0, s, s); c.fillStyle = 'rgba(40,10,10,.35)'; c.fillRect(0, 22, s, 12); c.fillRect(22, 0, 12, s); c.fillStyle = 'rgba(255,220,200,.35)'; c.fillRect(0, 52, s, 3); c.fillRect(52, 0, 3, s); }, 3);
        const b = chibi(g, { top: '#ffffff', bottom: '#3d6fb0', shoe: '#6b4423', skin: SK });
        b.torso.material = C('#ffffff', { map: plaid }); b.arms.forEach(a => a.children[0].material = b.torso.material);
        const denim = C('#3d6fb0');
        put(g, rbox(.56, .42, .2, .06, denim, 0, 1.0, .3));
        [-1, 1].forEach(sd => { put(g, rot(rbox(.09, .5, .06, .02, denim, sd * .2, 1.25, .3), 0, 0, sd * .12)); put(g, rot(cyl(.04, .04, .03, C('#ffcf4a'), sd * .2, 1.18, .37, 12), Math.PI / 2, 0, 0)); });
        const H = new T.Group(); H.position.set(0, 1.98, 0); g.add(H);
        const skin = C(SK);
        put(H, scl(sph(.62, skin), 1, .98, .96));
        [-1, 1].forEach(sd => put(H, scl(sph(.13, skin, sd * .62, -.04, 0), .5, 1, .8)));
        capOn(H, .62, C('#7a4a22'), .8, -.2);
        const straw = C('#e8c46a');
        const hat = new T.Group(); hat.position.set(0, .42, -.02); hat.rotation.set(-.12, 0, .1); H.add(hat);
        put(hat, cyl(1.0, 1.0, .05, straw, 0, 0, 0, 40)); put(hat, cyl(.5, .58, .38, straw, 0, .2, 0, 32)); put(hat, cyl(.585, .59, .1, C('#c7413a'), 0, .06, 0, 32));
        const fc = face(.62, (c, s) => {
          F.eye(c, 86, 124, { closed: 'happy', w: 22, h: 16 }); F.eye(c, 170, 124, { closed: 'happy', w: 22, h: 16 });
          F.brow(c, 86, 92, 44, .08, 8, '#5a3218'); F.brow(c, 170, 92, 44, -.08, 8, '#5a3218');
          F.blush(c, 62, 156, 20); F.blush(c, 194, 156, 20);
          F.mouth(c, 'smirk', 128, 182, 50);
          for (let i = 0; i < 7; i++) F.dot(c, 70 + (i * 37) % 120, 146 + (i * 13) % 18, 2.4, 'rgba(120,60,30,.5)');
        }, { span: 2.0, tall: 1.8, down: .08 });
        H.add(fc.m);
        const wheat = new T.Group(); wheat.position.set(.2, -.28, .54); wheat.rotation.set(.3, 0, -1.25); H.add(wheat);
        put(wheat, cyl(.012, .012, .5, C('#d8b04a'), 0, .25, 0, 6));
        for (let i = 0; i < 5; i++) put(wheat, scl(sph(.035, C('#e8c46a'), (i % 2 ? .025 : -.025), .45 + i * .05, 0, 10), 1, 1.6, 1));
        // Pitchfork resting on the left shoulder.
        const fork = new T.Group(); fork.position.set(-.62, .55, .32); fork.rotation.z = .25; g.add(fork);
        put(fork, cyl(.035, .035, 2.1, C('#8b5a2b'), 0, .5, 0, 10));
        put(fork, rot(cap(.025, .34, C('#cfd6de'), 0, 1.62, 0), 0, 0, Math.PI / 2));
        [-.15, 0, .15].forEach(x => put(fork, cone(.03, .4, C('#cfd6de'), x, 1.82, 0, 8)));
        aim(b.arms[0], -.62, 1.0, .35);
        // Aura flames: additive cones that rise and fade.
        const flames = [0, 1, 2, 3, 4, 5].map(i => { const f = mesh(new T.ConeGeometry(.16, .7, 10, 1, true), new T.MeshBasicMaterial({ color: '#b46bff', transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false })); const a = i / 6 * Math.PI * 2; f.position.set(Math.cos(a) * 1.0, 0, Math.sin(a) * .7 - .15); g.add(f); return f; });
        const plus = put(g, sign('+1000 AURA', 1.2, .26, { fg: '#e7c6ff', stroke: '#4a1a7a' })); plus.position.set(0, 3.1, 0);
        return done(g, t => {
          fc.update({});
          flames.forEach((f, i) => { const u = (t * .7 + i / 6) % 1; f.position.y = .1 + u * 2.6; f.material.opacity = .55 * Math.sin(u * Math.PI); f.scale.set(1 - u * .4, 1 + u, 1 - u * .4); });
          const u = (t * .35) % 1; plus.position.y = 2.95 + u * .45; plus.material.opacity = Math.sin(u * Math.PI);
          H.rotation.z = Math.sin(t * .8) * .06; H.rotation.x = -.06; hat.rotation.z = .1 + Math.sin(t * .8) * .03; wheat.rotation.z = -1.25 + Math.sin(t * 2.2) * .1;
        });
      },
    },
    {
      name: 'Corn Final Boss', blurb: 'Final boss of the flyover states', color: '#ffd23f',
      build() {
        const g = new T.Group(), KC = '#ffcc33';
        put(g, cap(.6, 1.05, C(KC), 0, 1.45, 0));
        // Kernels: one instanced mesh, leaving a window for the face.
        const kGeo = new T.SphereGeometry(.085, 10, 8), kMat = C('#ffe066'); const pos = [];
        for (let r = 0; r < 15; r++) for (let k = 0; k < 18; k++) {
          const a = k / 18 * Math.PI * 2 + (r % 2) * (Math.PI / 18), y = .62 + r * .118;
          const rr = y > 1.98 ? Math.sqrt(Math.max(0, .36 - (y - 1.98) ** 2)) : y < .92 ? Math.sqrt(Math.max(0, .36 - (.92 - y) ** 2)) : .6;
          const front = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - Math.PI / 2) < .95;
          if (rr < .12 || (front && y > 1.15 && y < 2.12)) continue; pos.push([Math.cos(a) * rr, y, Math.sin(a) * rr]);
        }
        const K = new T.InstancedMesh(kGeo, kMat, pos.length); const dm = new T.Object3D();
        pos.forEach((p, i) => { dm.position.set(...p); dm.lookAt(0, p[1], 0); dm.scale.set(1, 1.15, .7); dm.updateMatrix(); K.setMatrixAt(i, dm.matrix); }); g.add(K);
        // Husk cape.
        const husk = C('#5fb043', { side: T.DoubleSide });
        const leaves = [-2, -1, 0, 1, 2].map(i => { const l = new T.Group(); l.position.set(0, .45, 0); l.rotation.y = Math.PI + i * .55; g.add(l); put(l, rot(scl(sph(.42, husk, 0, .55, .55), .55, 1.45, .14), -.28, 0, 0)); return l; });
        const fc = face(.6, (c, s) => {
          F.eye(c, 84, 104, { w: 26, h: 24, iris: '#ff2a2a', glow: '#ffd0d0', look: s.look, lid: s.blink ? 1 : .32, tilt: .45, skin: KC });
          F.eye(c, 172, 104, { w: 26, h: 24, iris: '#ff2a2a', glow: '#ffd0d0', look: s.look, lid: s.blink ? 1 : .32, tilt: -.45, skin: KC });
          F.brow(c, 84, 72, 64, .42, 14, INK, 0); F.brow(c, 172, 72, 64, -.42, 14, INK, 0);
          F.mouth(c, 'evil', 128, 168, 104);
        }, { cyl: .95, span: 1.95 });
        fc.m.position.y = 1.62; g.add(fc.m);
        const gold = C('#ffcf4a'), gem = C('#e0284a', { emissive: '#600010', emissiveIntensity: .6 });
        const crown = new T.Group(); crown.position.set(0, 2.42, 0); crown.rotation.z = .12; g.add(crown);
        put(crown, cyl(.4, .44, .2, gold, 0, 0, 0, 28));
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(crown, cone(.08, .3, gold, Math.cos(a) * .4, .24, Math.sin(a) * .4, 10)); put(crown, sph(.05, gem, Math.cos(a) * .44, 0, Math.sin(a) * .44, 10)); }
        const arms = [-1, 1].map(sd => { const a = new T.Group(); a.position.set(sd * .58, 1.4, .05); g.add(a); put(a, scl(sph(.2, husk, 0, -.25, 0), .5, 1.3, .3)); a.rotation.z = sd * .7; return a; });
        const hp = put(g, sign('FINAL BOSS', 1.5, .2, { fg: '#ffffff', stroke: INK })); hp.position.set(0, 3.08, 0);
        const bar = new T.Group(); bar.position.set(0, 2.9, 0); g.add(bar);
        put(bar, mesh(new T.PlaneGeometry(1.4, .13), GLOW(INK))); const fill = put(bar, mesh(new T.PlaneGeometry(1.32, .08), GLOW('#ff3a3a'))); fill.position.z = .01;
        const motes = [0, 1, 2, 3, 4].map(() => put(g, sph(.06, GLOW('#a040ff'), 0, 0, 0, 8)));
        return done(g, t => {
          fc.update({ blink: blinkAt(t, 4.2, 1), look: step(Math.sin(t * .6), 2) });
          g.position.y = Math.sin(t * 1.4) * .06; leaves.forEach((l, i) => l.rotation.x = Math.sin(t * 2 + i) * .06);
          arms.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * (.7 + Math.sin(t * 2.4) * .15));
          crown.rotation.y = Math.sin(t * .7) * .3; const w = .55 + .45 * Math.abs(Math.sin(t * .3)); fill.scale.x = w; fill.position.x = -(1 - w) * .66;
          motes.forEach((m, i) => { const a = t * 1.2 + i * 1.26; m.position.set(Math.cos(a) * .95, .6 + ((t * .4 + i * .2) % 1) * 2.2, Math.sin(a) * .95); });
        });
      },
    },
    {
      name: 'Croccodillo Croissantino', blurb: 'Half crocodile, half pastry, all rent', color: '#d99a4e',
      build() {
        const g = new T.Group(), GR = '#5fae4e';
        const crust = C('#d9893a'), crumb = C('#f0b765'), green = C(GR), belly = C('#cde59a');
        // Croissant body: tapered, laminated segments along a crescent.
        const segs = [];
        // Crescent faces the camera, tips curling up like a smile.
        for (let i = 0; i < 9; i++) {
          const u = (i - 4) / 4, a = u * 1.35, s = .44 - Math.abs(u) * .26;
          const m = sph(s, i % 2 ? crust : crumb, Math.sin(a) * .66, .62 + (1 - Math.cos(a)) * .5, 0);
          m.scale.set(.5, 1, 1.15); m.rotation.set(0, 0, a); g.add(m); segs.push(m);
        }
        [-1, 1].forEach(sd => put(g, rot(cone(.1, .34, crust, sd * .74, 1.22, 0, 12), 0, 0, -sd * .5)));
        // Stubby legs and tail.
        [[-.35, .3], [.35, .3], [-.3, -.4], [.3, -.4]].forEach(p => { put(g, cap(.1, .14, green, p[0], .22, p[1])); put(g, scl(sph(.13, green, p[0], .08, p[1] + .05), 1.1, .5, 1.3)); });
        put(g, tube([[0, .55, -.45], [0, .4, -.9], [.25, .3, -1.25], [.5, .28, -1.35]], .12, green));
        // Head.
        const H = new T.Group(); H.position.set(0, 1.42, .12); g.add(H);
        put(H, scl(sph(.46, green), 1, .9, 1));
        put(H, rbox(.62, .26, .78, .12, green, 0, .02, .55));
        const jaw = new T.Group(); jaw.position.set(0, -.16, .2); H.add(jaw);
        put(jaw, rbox(.58, .14, .76, .07, belly, 0, -.02, .36));
        const tooth = C('#ffffff');
        for (let i = 0; i < 5; i++) [-1, 1].forEach(sd => { put(H, rot(cone(.04, .1, tooth, sd * .26, -.13, .3 + i * .14, 6), Math.PI, 0, 0)); put(jaw, cone(.035, .09, tooth, sd * .24, .08, .1 + i * .14, 6)); });
        [-1, 1].forEach(sd => put(H, scl(sph(.05, C('#2f6a2a'), sd * .1, .16, .9, 10), 1, .6, 1)));
        const eyes = [-1, 1].map(sd => { put(H, sph(.17, green, sd * .21, .3, .26)); const e = eyeball(.13, '#e6a400', green); e.position.set(sd * .21, .36, .36); H.add(e); return e; });
        // Italian flourish: beret and a curled moustache.
        const beret = put(H, rot(scl(sph(.36, C('#2c3e8f'), -.05, .4, -.2), 1.15, .36, 1.05), -.2, 0, .3)); put(H, sph(.05, C('#2c3e8f'), -.1, .54, -.22, 10));
        const stache = C('#3b2414');
        [-1, 1].forEach(sd => put(H, tube([[0, .17, .95], [sd * .14, .14, .94], [sd * .26, .2, .9], [sd * .24, .28, .86]], .03, stache)));
        return done(g, t => {
          jaw.rotation.x = Math.max(0, Math.sin(t * 2.6)) * .28;
          eyes.forEach(e => lidTo(e, blinkAt(t, 3.3) ? 0 : .8));
          H.rotation.y = Math.sin(t * .8) * .25; H.rotation.z = Math.sin(t * 1.1) * .05; beret.rotation.z = .25 + Math.sin(t * 1.6) * .05;
          segs.forEach((s, i) => { const a = (i - 4) / 4 * 1.35; s.position.y = .62 + (1 - Math.cos(a)) * .5 + Math.sin(t * 2.4 + i * .6) * .03; });
        });
      },
    },
    {
      name: 'Pinguino Tostapane', blurb: 'A penguin who is also a toaster', color: '#9fb6c8',
      build() {
        const g = new T.Group();
        const chrome = C('#c9d5e0'), black = C('#232a3a'), orange = C('#ff9a1f');
        put(g, rbox(1.3, 1.2, .9, .2, chrome, 0, 1.0, 0));
        put(g, rbox(1.32, .12, .92, .05, black, 0, .45, 0));
        const shine = put(g, mesh(new T.PlaneGeometry(.08, .9), GLOW('#ffffff', { transparent: true, opacity: .6 }))); shine.position.set(-.5, 1.05, .456); shine.rotation.z = -.15;
        [-.24, .24].forEach(x => put(g, rbox(.32, .06, .62, .03, black, x, 1.6, 0)));
        const toast = C('#e2b26a'), crustM = C('#a8682e');
        const toasts = [-.24, .24].map(x => { const s = new T.Group(); s.position.set(x, 1.45, 0); g.add(s); put(s, rbox(.24, .5, .5, .06, crustM)); put(s, rbox(.26, .44, .42, .05, toast, 0, .02, 0)); return s; });
        const lever = put(g, rbox(.14, .1, .18, .04, black, .7, 1.2, 0));
        put(g, rot(cyl(.08, .08, .06, black, .68, .8, .2, 16), 0, 0, Math.PI / 2));
        // Penguin face plate painted on the front.
        const fc = face(.456, (c, s) => {
          c.fillStyle = '#232a3a'; c.beginPath(); c.roundRect(6, 6, 244, 244, 60); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(128, 70); c.bezierCurveTo(60, 20, 10, 110, 50, 170); c.bezierCurveTo(80, 230, 176, 230, 206, 170); c.bezierCurveTo(246, 110, 196, 20, 128, 70); c.fill();
          F.eye(c, 92, 122, { w: 22, h: 26, look: s.look, blink: s.blink }); F.eye(c, 164, 122, { w: 22, h: 26, look: s.look, blink: s.blink });
          F.blush(c, 70, 165, 16); F.blush(c, 186, 165, 16);
          F.mouth(c, s.mood ? 'o' : 'smile', 128, 196, 34);
        }, { plane: [.92, .86] });
        fc.m.position.y = 1.0; g.add(fc.m);
        put(g, rot(cone(.11, .26, orange, 0, .97, .58, 14), Math.PI / 2, 0, 0));
        const wings = [-1, 1].map(sd => { const w = new T.Group(); w.position.set(sd * .68, 1.25, 0); g.add(w); put(w, scl(sph(.32, black, 0, -.32, 0), .26, 1, .62)); return w; });
        [-1, 1].forEach(sd => put(g, scl(sph(.2, orange, sd * .3, .3, .25), 1, .35, 1.5)));
        const steam = [0, 1, 2].map(() => put(g, sph(.08, C('#ffffff', { transparent: true, opacity: .7 }), 0, 0, 0, 12)));
        return done(g, t => {
          const u = (t % 4) / 4, pop = u > .62 ? Math.sin(Math.min(1, (u - .62) / .25) * Math.PI) : 0;
          toasts.forEach((s, i) => { s.position.y = 1.45 + pop * (.55 - i * .1); s.rotation.z = pop * (i ? .2 : -.2); });
          lever.position.y = pop > .01 ? 1.45 : 1.2;
          fc.update({ blink: blinkAt(t, 3.1, .5), look: step(Math.sin(t * .9), 2), mood: pop > .3 ? 1 : 0 });
          wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (.15 + (pop > .01 ? .9 : Math.abs(Math.sin(t * 2.5)) * .25)));
          steam.forEach((s, i) => { const v = (t * .6 + i / 3) % 1; s.position.set(-.24 + i * .24, 1.75 + v * .9, 0); s.material.opacity = .6 * (1 - v); s.scale.setScalar(.6 + v); });
          g.rotation.z = Math.sin(t * 1.4) * .04;
        });
      },
    },
    {
      name: 'Skull Emoji', blurb: 'Literally dead at every rent card', color: '#f2efe6',
      build() {
        const g = new T.Group(), BONE = '#f4efe2';
        const b = chibi(g, { top: '#2a2a34', bottom: '#2a2a34', shoe: '#e33a3a', hand: BONE, skin: BONE });
        put(g, rot(scl(tor(.3, .12, C('#2a2a34'), 0, 1.36, -.06), 1, 1, .8), Math.PI / 2 + .25, 0, 0));
        const H = new T.Group(); H.position.set(0, 2.0, 0); g.add(H);
        const bone = C(BONE);
        put(H, scl(sph(.66, bone), 1, .95, .95));
        [-1, 1].forEach(sd => put(H, scl(sph(.2, bone, sd * .42, -.32, .22), 1, .8, 1)));
        const fc = face(.66, (c, s) => {
          c.fillStyle = INK;
          [80, 176].forEach(x => { c.beginPath(); c.moveTo(x - 30, 128); c.quadraticCurveTo(x, 70, x + 30, 128); c.quadraticCurveTo(x, 112, x - 30, 128); c.fill(); });
          c.beginPath(); c.moveTo(128, 150); c.lineTo(116, 172); c.lineTo(140, 172); c.closePath(); c.fill();
          c.fillStyle = 'rgba(90,200,255,.85)'; [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(128 + sd * 70, 160, 9, 22, sd * .2, 0, 7); c.fill(); });
        }, { span: 2.0, tall: 1.6, down: -.05 });
        H.add(fc.m);
        const jaw = new T.Group(); jaw.position.set(0, -.42, .08); H.add(jaw);
        put(jaw, scl(sph(.44, bone, 0, -.08, 0), 1.1, .5, .95));
        const teeth = C('#ffffff');
        for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .22; put(H, rbox(.1, .14, .07, .03, teeth, Math.sin(a) * .42, -.38, Math.cos(a) * .42 + .06)).rotation.y = a; put(jaw, rbox(.1, .12, .07, .03, teeth, Math.sin(a) * .4, .02, Math.cos(a) * .4)).rotation.y = a; }
        aim(b.arms[0], -.3, .8, .45); aim(b.arms[1], .3, .8, .45);
        const tears = [0, 1, 2, 3].map(() => put(g, scl(sph(.07, C('#5ac8ff', { emissive: '#1a6a9a', emissiveIntensity: .4 }), 0, 0, 0, 12), 1, 1.4, 1)));
        return done(g, t => {
          const laugh = Math.abs(Math.sin(t * 10));
          jaw.position.y = -.42 - laugh * .1; H.rotation.x = -.15 + laugh * .05; H.rotation.z = Math.sin(t * 5) * .06;
          g.position.y = laugh * .03;
          tears.forEach((d, i) => { const u = (t * 1.1 + i / 4) % 1, sd = i % 2 ? 1 : -1; d.position.set(sd * (.5 + u * .55), 2.05 + u * .35 - u * u * 1.3, .35); d.scale.setScalar(1 - u * .5); });
        });
      },
    },
  ];

  // Suit kit shared by the politician archetypes: jacket, shirt V, lapels, optional tie.
  function suitUp(g, o) {
    const b = chibi(g, { top: o.jacket, bottom: o.pants || o.jacket, shoe: o.shoe || '#1b1b22', skin: o.skin, hand: o.hand });
    put(g, rot(scl(cone(.21, .44, C(o.shirt || '#ffffff'), 0, 1.2, .32, 3), 1, 1, .32), Math.PI, 0, 0));
    if (o.tie) { const tie = C(o.tie); put(g, scl(sph(.065, tie, 0, 1.33, .37, 12), 1.1, .8, .6)); put(g, rot(scl(cone(.075, .4, tie, 0, 1.1, .37, 4), 1, 1, .35), Math.PI, Math.PI / 4, 0)); }
    const lap = C(o.lapel || o.jacket);
    [-1, 1].forEach(sd => put(g, rot(rbox(.1, .42, .05, .02, lap, sd * .14, 1.15, .345), 0, 0, sd * .38)));
    return b;
  }
  function humanHead(g, y, r, SK, o) {
    o = o || {};
    const H = new T.Group(); H.position.set(0, y, 0); g.add(H); const skin = C(SK);
    put(H, scl(sph(r, skin), 1, o.tallY || .98, .96));
    if (o.ears !== false) [-1, 1].forEach(sd => put(H, scl(sph(r * .21, skin, sd * r, -.03, 0), .5, 1, .8)));
    if (o.nose) put(H, scl(sph(r * .14, skin, 0, -r * .1, r * .96), 1, .85, .8));
    return { H, skin };
  }

  /* ================= Pack 2: Executive Branch ================= */
  const EXECUTIVE = [
    {
      name: 'The Founding Wig', blurb: 'Signed the lease with a quill', color: '#e8e4da',
      build() {
        const g = new T.Group(), SK = '#f3c9a8';
        const b = suitUp(g, { jacket: '#2f4f8f', pants: '#efe6cf', shoe: '#1b1b22', skin: SK, shirt: '#f4ecd6', lapel: '#ffcf4a' });
        const gold = C('#ffcf4a'), lace = C('#ffffff');
        [1.05, .92].forEach(y => [-1, 1].forEach(sd => put(g, sph(.035, gold, sd * .2, y, .37, 10))));
        [1.34, 1.26, 1.18].forEach((y, i) => put(g, scl(sph(.09 - i * .012, lace, 0, y, .36 + i * .01, 14), 1.5, .6, .7)));
        [-1, 1].forEach(sd => put(b.legs[sd < 0 ? 0 : 1], rbox(.12, .06, .04, .015, gold, 0, -.44, .27)));
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        const wig = C('#f4f1ea');
        capOn(H, .6, wig, 1.3, -.3, 1.07);
        [-1, 1].forEach(sd => [0, 1].forEach(k => put(H, rot(cap(.12, .26, wig, sd * .6, .06 - k * .24, -.08), Math.PI / 2, 0, 0))));
        put(H, rot(cap(.09, .28, wig, 0, -.32, -.6), .55, 0, 0));
        const bow = C('#1d1530'); [-1, 1].forEach(sd => put(H, rot(scl(sph(.08, bow, sd * .08, -.12, -.64, 12), 1.2, .7, .5), 0, 0, sd * .5)));
        const fc = face(.6, (c, s) => {
          F.eye(c, 88, 122, { w: 21, h: 24, iris: '#4a6fa0', look: s.look, blink: s.blink, lid: .22, skin: SK });
          F.eye(c, 168, 122, { w: 21, h: 24, iris: '#4a6fa0', look: s.look, blink: s.blink, lid: .22, skin: SK });
          F.brow(c, 88, 88, 40, -.12, 7, '#c9c2b4'); F.brow(c, 168, 88, 40, .12, 7, '#c9c2b4');
          F.blush(c, 62, 160, 20); F.blush(c, 194, 160, 20);
          F.mouth(c, s.mood ? 'grin' : 'smile', 128, 188, 46);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        // Scroll in the left hand, quill in the right.
        const scroll = new T.Group(); scroll.position.set(-.08, 1.0, .68); scroll.rotation.set(-.6, .25, 0); g.add(scroll);
        const paper = pattern(128, (c, s) => { c.fillStyle = '#f3e3b8'; c.fillRect(0, 0, s, s); c.strokeStyle = 'rgba(60,40,20,.55)'; c.lineWidth = 3; for (let y = 22; y < s - 10; y += 14) { c.beginPath(); c.moveTo(14, y); for (let x = 14; x < s - 14; x += 10) c.lineTo(x, y + Math.sin(x * .7 + y) * 2); c.stroke(); } });
        put(scroll, mesh(new T.PlaneGeometry(.48, .5), C('#ffffff', { map: paper, side: T.DoubleSide })));
        [.25, -.25].forEach(y => put(scroll, rot(cyl(.045, .045, .54, C('#e8d29a'), 0, y, .02, 12), 0, 0, Math.PI / 2)));
        aim(b.arms[0], -.32, .98, .66);
        const quill = new T.Group(); g.add(quill);
        put(quill, rot(scl(sph(.16, lace, 0, .32, 0, 16), .32, 1.7, .1), 0, 0, -.15));
        put(quill, cyl(.012, .006, .42, C('#d8c9a0'), 0, .05, 0, 6));
        return done(g, t => {
          const wx = .1 + Math.sin(t * 3) * .1, wy = 1.06 + Math.sin(t * 6) * .03;
          aim(b.arms[1], wx + .05, wy, .72); quill.position.set(wx + .08, wy - .02, .78); quill.rotation.set(-.4, 0, -.35 + Math.sin(t * 9) * .15);
          fc.update({ blink: blinkAt(t, 3.8), look: step(Math.sin(t * .6) * .6, 2), mood: Math.sin(t * .5) > .7 ? 1 : 0 });
          H.rotation.x = .08 + Math.sin(t * .7) * .04; H.rotation.y = Math.sin(t * .5) * .15;
        });
      },
    },
    {
      name: 'Senator Filibuster', blurb: 'Has been talking since turn one', color: '#8c2f39',
      build() {
        const g = new T.Group(), SK = '#f0b49a';
        const b = suitUp(g, { jacket: '#2b3550', skin: SK, tie: '#c0392b' });
        const { H, skin } = humanHead(g, 2.0, .6, SK, { nose: true });
        const silver = C('#cfd3dc');
        capOn(H, .6, silver, 1.2, -.28, 1.07);
        put(H, rot(scl(sph(.3, silver, .05, .5, .22), 1.6, .55, 1), 0, 0, -.12));
        [-1, 1].forEach(sd => put(H, scl(sph(.2, skin, sd * .36, -.36, .28), 1, .8, .8)));
        const fc = face(.6, (c, s) => {
          F.eye(c, 88, 118, { w: 21, h: 23, iris: '#5a3a2a', look: s.look, blink: s.blink, lid: .25, skin: SK });
          F.eye(c, 168, 118, { w: 21, h: 23, iris: '#5a3a2a', look: s.look, blink: s.blink, lid: .25, skin: SK });
          F.brow(c, 88, 84 - s.mood * 8, 50, -.25 + s.mood * .2, 12, '#a9adb6'); F.brow(c, 168, 84 - s.mood * 8, 50, .25 - s.mood * .2, 12, '#a9adb6');
          F.blush(c, 58, 158, 24, 'rgba(230,70,70,.35)'); F.blush(c, 198, 158, 24, 'rgba(230,70,70,.35)');
          F.mouth(c, 'talk', 128, 180, 54, { open: s.talk / 3 });
          c.fillStyle = '#8fd6ff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(214, 62); c.quadraticCurveTo(228, 86, 214, 92); c.quadraticCurveTo(200, 86, 214, 62); c.fill(); c.stroke();
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        // Podium with a generic seal and two goose-neck mics.
        const wood = C('#7a4a2a'), dark = C('#5a3420');
        put(g, rbox(1.1, .92, .5, .06, wood, 0, .46, .78));
        put(g, rot(rbox(1.2, .1, .6, .04, dark, 0, .96, .76), .2, 0, 0));
        put(g, rot(cyl(.2, .2, .03, C('#2c4a9a'), 0, .56, 1.04, 28), Math.PI / 2, 0, 0));
        put(g, rot(cyl(.12, .12, .04, C('#ffcf4a'), 0, .56, 1.05, 5), Math.PI / 2, 0, 0));
        [-1, 1].forEach(sd => { put(g, tube([[sd * .2, 1.0, .82], [sd * .22, 1.3, .8], [sd * .14, 1.55, .66]], .015, C('#333344'))); put(g, scl(sph(.05, C('#222233'), sd * .13, 1.57, .64, 10), 1, 1.3, 1)); });
        const bub = put(g, sign('blah blah blah', 1.5, .4, { bg: '#ffffff', fg: INK })); bub.position.set(0, 3.0, .1);
        const lines = ['blah blah blah', '...and ANOTHER thing', 'point of order!', 'in conclusion... no', 'yield? never.'];
        let li = -1;
        return done(g, t => {
          const talk = Math.round(Math.abs(Math.sin(t * 9)) * 3);
          fc.update({ talk, blink: blinkAt(t, 3.1), mood: Math.sin(t * 1.3) > .3 ? 1 : 0, look: 0 });
          const n = Math.floor(t / 2.2) % lines.length; if (n !== li) { li = n; bub.userData.draw(lines[n]); }
          aim(b.arms[0], -.75 - Math.abs(Math.sin(t * 2.2)) * .3, 1.5 + Math.sin(t * 2.2) * .3, .5);
          aim(b.arms[1], .75 + Math.abs(Math.cos(t * 1.9)) * .3, 1.45 + Math.cos(t * 1.9) * .3, .5);
          H.rotation.y = Math.sin(t * 1.1) * .3; H.rotation.x = Math.sin(t * 9) * .02; bub.position.y = 3.0 + Math.sin(t * 2) * .04;
        });
      },
    },
    {
      name: 'Secret Service Sam', blurb: 'The bank is the package. Secure it.', color: '#1b1b1b',
      build() {
        const g = new T.Group(), SK = '#8a5a3c';
        const b = suitUp(g, { jacket: '#17171e', skin: SK, tie: '#17171e' });
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        capOn(H, .6, C('#141414'), .9, -.12, 1.02);
        const fc = face(.6, (c, s) => {
          F.brow(c, 86, 86 - s.mood * 8, 58, .16, 13, '#141414', 0); F.brow(c, 170, 86 - s.mood * 8, 58, -.16, 13, '#141414', 0);
          F.mouth(c, s.mood ? 'o' : 'frown', 128, 186, 44);
          F.lines(c, [[116, 150], [140, 150]], 3, 'rgba(29,21,48,.4)');
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        const lens = C('#0c0c12');
        const shades = new T.Group(); shades.position.set(0, .02, .02); H.add(shades);
        [-1, 1].forEach(sd => { put(shades, rot(rbox(.3, .16, .05, .03, lens, sd * .19, 0, .56), 0, sd * .32, 0)); const gl = put(shades, mesh(new T.PlaneGeometry(.04, .14), GLOW('#ffffff', { transparent: true, opacity: .7 }))); gl.position.set(sd * .19 - .06, 0, .595); gl.rotation.set(0, sd * .32, .5); });
        put(shades, rbox(.1, .04, .04, .015, lens, 0, .03, .6));
        [-1, 1].forEach(sd => put(shades, rot(cyl(.015, .015, .5, lens, sd * .56, .02, .32, 6), Math.PI / 2, 0, 0)));
        put(H, tube([[.6, -.04, .04], [.66, -.3, -.04], [.55, -.55, -.12], [.38, -.66, -.14]], .018, C('#e8ecf0')));
        put(H, sph(.05, C('#e8ecf0'), .6, -.02, .07, 10));
        put(g, rbox(.07, .05, .03, .01, C('#c0392b'), -.28, 1.3, .34)); put(g, rbox(.035, .05, .032, .01, C('#2c4a9a'), -.3, 1.3, .345));
        return done(g, t => {
          const u = (t % 6) / 6, ear = u > .55 && u < .85;
          if (ear) aim(b.arms[1], .66, 1.95, .2); else { b.arms[1].quaternion.identity(); b.arms[1].rotation.z = .2; }
          b.arms[0].quaternion.identity(); b.arms[0].rotation.z = -.2;
          const look = Math.sin(t * 1.3); H.rotation.y = look > .55 ? .55 : look < -.55 ? -.55 : 0;
          fc.update({ mood: ear ? 1 : 0 });
        });
      },
    },
    {
      name: 'Landslide Larry', blurb: 'Campaigning on free parking for all', color: '#3a6ee0',
      build() {
        const g = new T.Group(), SK = '#f2c4a0';
        const b = suitUp(g, { jacket: '#dfe9f5', skin: SK, tie: '#2c4a9a', lapel: '#c9d8ec' });
        const stripes = pattern(64, (c, s) => { c.fillStyle = '#eef4fb'; c.fillRect(0, 0, s, s); c.fillStyle = '#8fb0db'; for (let x = 0; x < s; x += 16) c.fillRect(x, 0, 6, s); }, 4);
        const seer = C('#ffffff', { map: stripes }); b.torso.material = seer; b.hips.material = seer; b.arms.forEach(a => a.children[0].material = seer); b.legs.forEach(l => l.children[0].material = seer);
        put(g, rot(rbox(.16, 1.0, .05, .02, C('#d23a3a'), .05, 1.02, .37), 0, 0, -.65));
        const ros = new T.Group(); ros.position.set(-.22, 1.24, .36); g.add(ros);
        put(ros, rot(cyl(.12, .12, .03, C('#2c4a9a'), 0, 0, 0, 18), Math.PI / 2, 0, 0)); put(ros, rot(cyl(.07, .07, .04, C('#ffffff'), 0, 0, .01, 18), Math.PI / 2, 0, 0));
        [-1, 1].forEach(sd => put(ros, rot(rbox(.06, .2, .02, .01, C('#d23a3a'), sd * .045, -.16, 0), 0, 0, sd * .2)));
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        capOn(H, .6, C('#6b4423'), 1.0, -.25, 1.05);
        const straw = C('#e8c46a');
        const hat = new T.Group(); hat.position.set(0, .42, -.02); hat.rotation.set(-.1, 0, -.12); H.add(hat);
        put(hat, cyl(.82, .82, .05, straw, 0, 0, 0, 40)); put(hat, cyl(.46, .48, .26, straw, 0, .14, 0, 32)); put(hat, cyl(.485, .49, .1, C('#2c4a9a'), 0, .07, 0, 32)); put(hat, cyl(.487, .49, .03, C('#d23a3a'), 0, .07, 0, 32));
        const fc = face(.6, (c, s) => {
          F.eye(c, 88, 116, { w: 20, h: 24, iris: '#5a8a3a', look: s.look, blink: s.blink });
          F.eye(c, 168, 116, { w: 20, h: 24, iris: '#5a8a3a', look: s.look, blink: s.blink });
          F.brow(c, 88, 80, 40, -.15, 8, '#6b4423'); F.brow(c, 168, 80, 40, .15, 8, '#6b4423');
          F.blush(c, 58, 156, 20); F.blush(c, 198, 156, 20);
          F.mouth(c, 'grin', 128, 170, 92);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        const placard = new T.Group(); g.add(placard);
        const card = put(placard, sign('VOTE LARRY', 1.0, .42, { bg: '#ffffff', fg: '#d23a3a', border: 10 })); card.position.y = .95;
        put(placard, cyl(.025, .025, 1.0, C('#8b5a2b'), 0, .45, -.01, 8));
        const thumb = put(b.arms[0].userData.hand, cap(.04, .08, C(SK), 0, .02, .12)); thumb.rotation.x = -.6;
        const conf = [];
        const cols = ['#d23a3a', '#2c4a9a', '#ffffff', '#ffcf4a'];
        for (let i = 0; i < 14; i++) { const p = mesh(new T.PlaneGeometry(.07, .04), GLOW(cols[i % 4], { side: T.DoubleSide })); g.add(p); conf.push(p); }
        return done(g, t => {
          const wave = Math.sin(t * 4);
          aim(b.arms[1], .7, 1.95 + wave * .08, .25);
          placard.position.set(.86, 1.75 + wave * .08, .22); placard.rotation.z = wave * .12;
          aim(b.arms[0], -.55, 1.15, .45);
          fc.update({ blink: blinkAt(t, 3.5), look: step(Math.sin(t * .8), 2) });
          hat.rotation.z = -.12 + Math.sin(t * 2) * .05; H.rotation.y = Math.sin(t * .9) * .2;
          conf.forEach((p, i) => { const u = (t * .35 + i / 14) % 1, a = i * 2.4; p.position.set(Math.cos(a) * (.6 + (i % 3) * .2), 3.1 - u * 3, Math.sin(a) * .6); p.rotation.set(t * 3 + i, t * 2 + i, 0); });
        });
      },
    },
    {
      name: 'Pardoned Turkey', blurb: 'Officially immune from foreclosure', color: '#9c5a2e',
      build() {
        const g = new T.Group();
        const feathers = pattern(64, (c, s) => { c.fillStyle = '#7a4a2a'; c.fillRect(0, 0, s, s); c.strokeStyle = '#5a321a'; c.lineWidth = 3; for (let y = 0; y < s + 8; y += 12) for (let x = (y / 12) % 2 ? 0 : 8; x < s + 8; x += 16) { c.beginPath(); c.arc(x, y, 8, 0, Math.PI); c.stroke(); } }, 3);
        const body = C('#ffffff', { map: feathers });
        put(g, scl(sph(.7, body, 0, 1.0, 0), 1, 1.05, .95));
        put(g, scl(sph(.42, C('#9a6238'), 0, 1.05, .4), 1, 1.1, .6));
        // Tail fan: banded feathers on a pivot behind the body.
        const tail = new T.Group(); tail.position.set(0, 1.05, -.42); g.add(tail);
        const bands = ['#5a321a', '#c0662a', '#f0e6d2'];
        for (let i = 0; i < 11; i++) {
          const a = -1.35 + i * .27, f = new T.Group(); f.rotation.z = -a; tail.add(f);
          put(f, scl(sph(.3, C(bands[0]), 0, .78, 0, 18), .34, 1.15, .1));
          put(f, scl(sph(.17, C(bands[1]), 0, 1.0, .015, 16), .3, .9, .1));
          put(f, scl(sph(.08, C(bands[2]), 0, 1.13, .03, 12), .38, .7, .1));
        }
        // Neck, head, beak, snood and wattle.
        put(g, tube([[0, 1.5, .25], [0, 1.75, .35], [0, 1.95, .32]], .15, C('#c9d5ea')));
        const H = new T.Group(); H.position.set(0, 2.08, .3); g.add(H);
        put(H, scl(sph(.34, C('#c9d5ea')), 1, 1.05, 1));
        const fc = face(.34, (c, s) => {
          F.eye(c, 90, 118, { w: 24, h: 28, iris: '#3a2a1a', blink: s.blink, lid: .28, skin: '#c9d5ea', look: s.look });
          F.eye(c, 166, 118, { w: 24, h: 28, iris: '#3a2a1a', blink: s.blink, lid: .28, skin: '#c9d5ea', look: s.look });
          F.brow(c, 90, 76, 40, -.3, 7); F.brow(c, 166, 76, 40, .3, 7);
          F.blush(c, 60, 160, 18); F.blush(c, 196, 160, 18);
        }, { span: 2.1, tall: 1.8, down: -.05 });
        H.add(fc.m);
        put(H, rot(cone(.09, .24, C('#ffcf4a'), 0, -.04, .4, 12), Math.PI / 2 + .2, 0, 0));
        const red = C('#d83a3a');
        const snood = put(H, tube([[0, .06, .33], [.02, .02, .45], [.05, -.12, .46], [.06, -.26, .42]], .035, red));
        const wattle = put(H, scl(sph(.1, red, 0, -.27, .22, 14), .8, 1.5, .8));
        // Gold sash and medal.
        const tag = put(g, sign('PARDONED', .9, .22, { bg: '#2c4a9a', fg: '#ffffff', border: 6 })); tag.position.set(0, .72, .7); tag.rotation.x = -.25;
        put(g, rot(cyl(.1, .1, .03, C('#ffcf4a'), -.26, 1.28, .62, 20), Math.PI / 2 - .3, 0, 0));
        const wings = [-1, 1].map(sd => { const w = new T.Group(); w.position.set(sd * .64, 1.15, 0); g.add(w); put(w, rot(scl(sph(.32, C('#6b3f22'), 0, -.2, 0), .3, 1, .7), 0, 0, sd * .2)); return w; });
        const leg = C('#ff9a1f');
        [-1, 1].forEach(sd => { put(g, cyl(.04, .04, .4, leg, sd * .22, .22, 0, 8)); [-.4, 0, .4].forEach(a => put(g, rot(cone(.03, .2, leg, sd * .22 + Math.sin(a) * .08, .03, .08 + Math.cos(a) * .05, 6), Math.PI / 2, 0, -a))); });
        return done(g, t => {
          fc.update({ blink: blinkAt(t, 4), look: step(Math.sin(t * .7) * .5, 2) });
          H.position.z = .3 + Math.max(0, Math.sin(t * 3.2)) * .1; H.rotation.x = Math.sin(t * 3.2) * .1;
          snood.rotation.z = Math.sin(t * 3.2 + 1) * .2; wattle.rotation.z = Math.sin(t * 3.2 + 1.5) * .3;
          tail.scale.setScalar(1 + Math.sin(t * 1.4) * .04); tail.rotation.z = Math.sin(t * 1.1) * .05;
          wings[1].rotation.z = .2 + Math.max(0, Math.sin(t * 2.5)) * .8;
        });
      },
    },
    {
      name: 'Vice Eagle', blurb: 'Breaks every tie in the bank vote', color: '#5a3a1a',
      build() {
        const g = new T.Group(), WH = '#f6f3ea';
        const b = suitUp(g, { jacket: '#1f2a44', skin: '#ffcf4a', hand: '#ffcf4a', tie: '#c0392b' });
        b.arms.forEach(a => [-.4, 0, .4].forEach(z => put(a.userData.hand, rot(cone(.03, .1, C('#2a2a2a'), Math.sin(z) * .09, -.12, Math.cos(z) * .06, 6), Math.PI, 0, 0))));
        const brown = C('#5a3a1a');
        const wings = [-1, 1].map(sd => { const w = new T.Group(); w.position.set(sd * .35, 1.35, -.3); g.add(w); for (let k = 0; k < 4; k++) put(w, rot(scl(sph(.3, brown, sd * (.2 + k * .14), -.1 - k * .12, -k * .03, 16), .22, 1, .5), 0, 0, sd * (.6 + k * .25))); return w; });
        const H = new T.Group(); H.position.set(0, 2.02, 0); g.add(H);
        const white = C(WH);
        put(H, scl(sph(.58, white), 1, 1, .98));
        [-.25, 0, .25].forEach(x => put(H, rot(cone(.13, .4, white, x, .12 - Math.abs(x) * .3, -.58, 10), -1.9, 0, x)));
        [-1, 1].forEach(sd => put(H, rot(rbox(.3, .08, .12, .03, white, sd * .2, .18, .5), 0, 0, sd * -.3)));
        const fc = face(.58, (c, s) => {
          F.eye(c, 84, 124, { w: 24, h: 22, iris: '#e0a400', look: s.look, blink: s.blink, lid: .22, tilt: .3, skin: WH });
          F.eye(c, 172, 124, { w: 24, h: 22, iris: '#e0a400', look: s.look, blink: s.blink, lid: .22, tilt: -.3, skin: WH });
        }, { span: 2.0, tall: 1.7, down: .02 });
        H.add(fc.m);
        const beakM = C('#ffcf4a');
        put(H, rot(scl(cone(.17, .42, beakM, 0, -.2, .66, 16), 1, 1, .8), Math.PI / 2 + .7, 0, 0));
        put(H, tube([[0, -.3, .78], [0, -.36, .84], [0, -.46, .8]], .045, beakM));
        put(H, scl(sph(.16, beakM, 0, -.16, .5), 1.1, .7, 1));
        const gavel = new T.Group(); g.add(gavel);
        put(gavel, cyl(.03, .03, .5, C('#7a4a2a'), 0, .2, 0, 8));
        put(gavel, rot(cyl(.09, .09, .3, C('#7a4a2a'), 0, .45, 0, 16), 0, 0, Math.PI / 2));
        put(gavel, rot(cyl(.095, .095, .05, C('#ffcf4a'), .1, .45, 0, 16), 0, 0, Math.PI / 2)); put(gavel, rot(cyl(.095, .095, .05, C('#ffcf4a'), -.1, .45, 0, 16), 0, 0, Math.PI / 2));
        const block = put(g, cyl(.18, .2, .1, C('#5a3420'), .55, .86, .55, 20));
        const tb = put(g, sign('TIE BROKEN', 1.2, .26, { fg: '#ffcf4a', stroke: INK })); tb.position.set(0, 3.0, 0);
        return done(g, t => {
          const u = (t * 1.6) % 1, hit = Math.pow(Math.sin(u * Math.PI), 2);
          aim(b.arms[1], .6, 1.05 + hit * .35, .5);
          gavel.position.set(.62, 1.0 + hit * .35, .52); gavel.rotation.set(-1.2 + hit * .5, 0, 0);
          block.scale.y = u < .08 ? .8 : 1; tb.material.opacity = u < .3 ? 1 : .0; tb.position.y = 3.0 + u * .1;
          fc.update({ blink: blinkAt(t, 3.4), look: step(Math.sin(t * .9) * .6, 2) });
          wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.8) * .12); H.rotation.y = Math.sin(t * .6) * .3;
        });
      },
    },
  ];

  /* ================= Pack 3: Knockoff Legends ================= */
  // Open-front shell (capes, collars, hoods): an open cylinder with a gap facing +z.
  function shell(rt, rb, h, gap, outer, inner, x, y, z) {
    const geo = new T.CylinderGeometry(rt, rb, h, 36, 1, true, gap / 2, Math.PI * 2 - gap);
    const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0);
    g.add(mesh(geo, outer)); const inn = mesh(geo, inner || outer); inn.material = (inner || outer).clone(); inn.material.side = T.BackSide; inn.userData.noInk = true; g.add(inn);
    return g;
  }
  const LEGENDS = [
    {
      name: 'Sherlock Homes', blurb: 'Deduces which property you want', color: '#8a6a3a',
      build() {
        const g = new T.Group(), SK = '#f2c4a0';
        const tweedTex = pattern(64, (c, s) => { c.fillStyle = '#8a6a3a'; c.fillRect(0, 0, s, s); c.fillStyle = 'rgba(50,30,10,.45)'; for (let i = 0; i < s; i += 16) { c.fillRect(i, 0, 5, s); c.fillRect(0, i, s, 5); } c.fillStyle = 'rgba(255,230,190,.18)'; for (let i = 8; i < s; i += 16) c.fillRect(0, i, s, 2); }, 3);
        const tweed = C('#ffffff', { map: tweedTex });
        const b = chibi(g, { top: '#8a6a3a', bottom: '#5a4a3a', shoe: '#3a2414', skin: SK });
        b.torso.material = tweed; b.arms.forEach(a => a.children[0].material = tweed);
        put(g, shell(.5, .78, .62, 1.0, tweed, C('#4a3a6a'), 0, 1.18, 0));
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        capOn(H, .6, C('#3a2414'), 1.0, -.2, 1.03);
        // Deerstalker: crown, front and back bills, tied ear flaps.
        const hat = new T.Group(); hat.position.set(0, .06, 0); H.add(hat);
        capOn(hat, .6, tweed, 1.3, 0, 1.08);
        [1, -1].forEach(sd => { const bill = mesh(new T.CylinderGeometry(.4, .4, .05, 24, 1, false, -Math.PI / 2, Math.PI), tweed); bill.position.set(0, .3, sd * .4); bill.rotation.set(sd * .35, sd < 0 ? Math.PI : 0, 0); hat.add(bill); });
        [-1, 1].forEach(sd => put(hat, rot(rbox(.08, .28, .2, .03, tweed, sd * .52, .38, 0), 0, 0, sd * -.5)));
        [-1, 1].forEach(sd => put(hat, scl(sph(.05, C('#5a3a1a'), sd * .05, .66, 0, 10), 1.4, .7, .7)));
        const fc = face(.6, (c, s) => {
          F.eye(c, 88, 120, { w: 20, h: 22, iris: '#4a7a5a', look: .4, blink: s.blink, lid: .55, tilt: .2, skin: SK });
          F.eye(c, 168, 120, { w: 20, h: 22, iris: '#4a7a5a', look: .4, blink: s.blink, skin: SK });
          F.brow(c, 88, 92, 44, .15, 8, '#3a2414'); F.brow(c, 168, 78, 44, -.2, 8, '#3a2414');
          F.mouth(c, 'smirk', 124, 184, 44);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        // Bubble pipe.
        const pipe = new T.Group(); pipe.position.set(.16, -.27, .54); H.add(pipe);
        put(pipe, rot(cyl(.018, .018, .28, C('#3a2414'), .1, -.04, .06, 8), 0, 0, 1.2));
        put(pipe, cyl(.06, .045, .12, C('#7a4a22'), .23, .02, .08, 12));
        const bubbles = [0, 1, 2].map(i => put(g, sph(.05 + i * .015, C('#d8f2ff', { transparent: true, opacity: .6 }), 0, 0, 0, 12)));
        // Magnifying glass over the right eye shows a giant eye.
        const eyeTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#d8f2ff'; c.fillRect(0, 0, 128, 128); c.lineCap = 'round'; F.eye(c, 64, 64, { w: 44, h: 46, iris: '#4a7a5a', lw: 7 }); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; })();
        const glass = new T.Group(); g.add(glass);
        put(glass, tor(.2, .035, C('#ffcf4a'), 0, 0, 0));
        put(glass, mesh(new T.CircleGeometry(.19, 32), new T.MeshBasicMaterial({ map: eyeTex })));
        put(glass, rot(cyl(.03, .03, .32, C('#3a2414'), .14, -.3, 0, 8), 0, 0, .5));
        // Tiny house held up as evidence: get it, Homes.
        const house = new T.Group(); g.add(house);
        put(house, rbox(.26, .2, .22, .03, C('#ffffff')));
        put(house, rot(scl(cone(.22, .16, C('#d23a3a'), 0, .18, 0, 4), 1, 1, .85), 0, Math.PI / 4, 0));
        put(house, rbox(.06, .1, .02, .01, C('#5a3420'), 0, -.05, .115));
        return done(g, t => {
          const gx = .2 + Math.sin(t * .8) * .03, gy = 1.99 + Math.sin(t * 1.1) * .03;
          glass.position.set(gx, gy, .84); aim(b.arms[1], gx + .24, gy - .4, .78);
          house.position.set(-.55, 1.42 + Math.sin(t * 1.5) * .03, .45); house.rotation.y = Math.sin(t * .9) * .4; aim(b.arms[0], -.55, 1.3, .45);
          fc.update({ blink: blinkAt(t, 4.1) });
          bubbles.forEach((bb, i) => { const u = (t * .5 + i / 3) % 1; bb.position.set(.55 + u * .35 + Math.sin(t * 3 + i) * .05, 1.75 + u * 1.1, .6); bb.material.opacity = .7 * (1 - u); });
          H.rotation.y = Math.sin(t * .5) * .15; H.rotation.z = Math.sin(t * .7) * .05;
        });
      },
    },
    {
      name: 'Count Rentula', blurb: 'Only collects rent after midnight', color: '#6a1b2a',
      build() {
        const g = new T.Group(), SK = '#e1daee';
        const b = chibi(g, { top: '#1b1424', bottom: '#1b1424', shoe: '#0e0b12', skin: SK });
        put(g, rot(scl(cone(.2, .44, C('#f4f0f6'), 0, 1.2, .32, 3), 1, 1, .32), Math.PI, 0, 0));
        put(g, rot(scl(cone(.07, .14, C('#8a1020'), 0, 1.32, .38, 4), 1, .5, .3), 0, 0, Math.PI / 2));
        put(g, rot(cyl(.07, .07, .03, C('#ffcf4a'), 0, 1.05, .37, 16), Math.PI / 2, 0, 0)); put(g, sph(.04, C('#c0102a', { emissive: '#500' }), 0, 1.05, .39, 10));
        const black = C('#16101e'), red = C('#a3122a');
        const cape = put(g, shell(.5, 1.05, 1.5, 1.35, black, red, 0, .82, -.04));
        const collar = put(g, shell(.82, .46, .7, 1.6, black, red, 0, 1.62, -.12));
        const { H } = humanHead(g, 2.02, .6, SK, { nose: true, ears: false });
        [-1, 1].forEach(sd => put(H, rot(scl(cone(.13, .36, C(SK), sd * .6, .04, -.02, 12), 1, 1, .5), 0, 0, -sd * 1.25)));
        capOn(H, .6, black, 1.05, -.1, 1.05);
        put(H, rot(scl(cone(.16, .24, black, 0, .42, .44, 4), 1, 1, .35), Math.PI - .55, 0, 0));
        const fc = face(.6, (c, s) => {
          F.eye(c, 88, 120, { w: 22, h: 22, iris: '#c0102a', glow: '#ff7a7a', look: s.look, blink: s.blink, lid: .3, tilt: .25, skin: SK });
          F.eye(c, 168, 120, { w: 22, h: 22, iris: '#c0102a', glow: '#ff7a7a', look: s.look, blink: s.blink, lid: .3, tilt: -.25, skin: SK });
          F.brow(c, 88, 84 - s.mood * 10, 50, .35 - s.mood * .3, 9, '#16101e', 10); F.brow(c, 168, 84 - s.mood * 10, 50, -.35 + s.mood * .3, 9, '#16101e', 10);
          F.lines(c, [[72, 146], [100, 148]], 3, 'rgba(90,60,120,.5)'); F.lines(c, [[156, 148], [184, 146]], 3, 'rgba(90,60,120,.5)');
          F.mouth(c, 'fangs', 128, 182, 56);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        // Rent ledger in the left hand.
        const ledger = new T.Group(); g.add(ledger);
        put(ledger, rbox(.36, .46, .07, .02, C('#5a1a2a')));
        const lt = put(ledger, sign('RENT DUE', .3, .12, { fg: '#ffcf4a' })); lt.position.z = .04;
        aim(b.arms[0], -.55, .95, .5);
        // A bat on patrol.
        const bat = new T.Group(); g.add(bat);
        put(bat, sph(.09, black, 0, 0, 0, 14)); [-1, 1].forEach(sd => { put(bat, rot(cone(.04, .08, black, sd * .05, .09, 0, 6), 0, 0, -sd * .3)); put(bat, sph(.02, GLOW('#ff3a3a'), sd * .035, .02, .08, 8)); });
        const bw = [-1, 1].map(sd => { const w = new T.Group(); w.position.x = sd * .06; bat.add(w); for (let k = 0; k < 3; k++) put(w, rot(scl(sph(.1, black, sd * (.08 + k * .08), -k * .02, 0, 12), 1, .5, .15), 0, 0, sd * k * .2)); return w; });
        return done(g, t => {
          fc.update({ blink: blinkAt(t, 3.7), look: step(Math.sin(t * .8), 2), mood: Math.sin(t * 1.7) > .6 ? 1 : 0 });
          ledger.position.set(-.55, .9, .55); ledger.rotation.set(-.3, .4, 0);
          const a = t * 1.1; bat.position.set(Math.cos(a) * 1.15, 2.6 + Math.sin(a * 2) * .2, Math.sin(a) * .8); bat.rotation.y = -a;
          bw.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.sin(t * 16) * .6);
          cape.scale.set(1 + Math.sin(t * 1.4) * .04, 1, 1 + Math.sin(t * 1.4) * .06); collar.rotation.y = Math.sin(t * .7) * .05;
          H.rotation.y = Math.sin(t * .6) * .2;
        });
      },
    },
    {
      name: 'Frankenrenter', blurb: 'Stitched together from spare properties', color: '#7fae6a',
      build() {
        const g = new T.Group(), SK = '#94c27a';
        const b = chibi(g, { top: '#4a4a3e', bottom: '#3b3a5a', shoe: '#1e1e24', skin: SK, w: 1.12 });
        [['#a3412f', -.2, 1.1, .3], ['#3f6e9a', .18, .88, .32], ['#c9a43a', .1, 1.25, .28]].forEach(p => put(g, rot(rbox(.18, .16, .04, .02, C(p[0]), p[1], p[2], p[3] + .04), 0, 0, p[1] * 1.5)));
        b.legs.forEach(l => l.children[0].scale.y = .85);
        const { H } = humanHead(g, 2.02, .6, SK, { tallY: 1.12, nose: true });
        const hairM = C('#1b1b22');
        capOn(H, .6, hairM, .95, -.1, 1.05);
        for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; put(H, rot(cone(.11, .34, i === 6 ? C('#f4f4f4') : hairM, Math.sin(a) * .42, .58 + Math.cos(a * 1.3) * .06, Math.cos(a) * .1 - .05, 8), (i % 2 ? .3 : -.2), 0, -a * .9)); }
        const fc = face(.6, (c, s) => {
          F.lines(c, [[50, 70], [206, 64]], 4); for (let x = 60; x < 206; x += 16) F.lines(c, [[x, 60], [x + 2, 76]], 3);
          F.lines(c, [[196, 150], [210, 196]], 4); for (let y = 156; y < 196; y += 12) F.lines(c, [[196, y], [212, y + 4]], 3);
          F.eye(c, 86, 116, { w: 28, h: 30, iris: '#3a7fd0', look: s.look, blink: s.blink });
          F.eye(c, 170, 122, { w: 17, h: 18, iris: '#b06a2a', look: s.look, blink: s.blink, lid: .3, skin: SK });
          F.brow(c, 86, 76, 50, -.1, 10, '#1b1b22'); F.brow(c, 170, 94, 38, .25, 10, '#1b1b22');
          F.lines(c, [[96, 184], [112, 178], [128, 186], [144, 178], [160, 184]], 6);
          [104, 128, 152].forEach(x => F.lines(c, [[x, 172], [x, 192]], 3));
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        const bolt = new T.Group(); bolt.position.set(.15, 2.9, 0); g.add(bolt);
        put(bolt, tube([[0, .4, 0], [.12, .18, 0], [-.04, .1, 0], [.1, -.15, 0]], .035, GLOW('#ffe14a'), 8));
        return done(g, t => {
          const sw = Math.sin(t * 1.6);
          aim(b.arms[0], -.38, 1.28 + sw * .05, 1.0); aim(b.arms[1], .38, 1.28 - sw * .05, 1.0);
          b.legs[0].rotation.x = sw * .25; b.legs[1].rotation.x = -sw * .25; g.rotation.z = sw * .05;
          fc.update({ blink: blinkAt(t, 3.2), look: step(Math.sin(t * .5), 2) });
          bolt.visible = (t % 2.6) < .35; H.rotation.z = -sw * .08;
        });
      },
    },
    {
      name: 'Robin Hoodie', blurb: 'Steals from the rich, rents to the poor', color: '#3f7f3a',
      build() {
        const g = new T.Group(), SK = '#e0ac80';
        const green = C('#2f8a4e');
        const b = chibi(g, { top: '#2f8a4e', bottom: '#4a4232', shoe: '#6b4423', skin: SK });
        put(g, rbox(.48, .2, .08, .04, C('#26703f'), 0, .86, .32));
        [-1, 1].forEach(sd => put(g, cyl(.012, .012, .3, C('#f4f0e6'), sd * .1, 1.2, .37, 6)));
        // Bow and quiver on the back.
        const back = new T.Group(); back.position.set(0, 1.1, -.42); back.rotation.z = .5; g.add(back);
        put(back, rot(tor(.62, .03, C('#8b5a2b'), 0, 0, 0, Math.PI), 0, 0, -Math.PI / 2));
        put(back, cyl(.005, .005, 1.24, C('#f4f0e6'), 0, 0, 0, 4));
        const quiver = put(g, rot(cyl(.13, .11, .7, C('#6b3f22'), .25, 1.2, -.42, 14), 0, 0, -.35));
        [0, 1, 2].forEach(i => put(g, rot(scl(cone(.06, .14, C('#d23a3a'), .38 + i * .06, 1.66 + i * .02, -.42, 3), 1, 1, .2), 0, 0, -.35)));
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        capOn(H, .6, C('#a0522d'), 1.0, -.3, 1.04);
        const hood = mesh(new T.SphereGeometry(.7, 36, 20, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .78), green); hood.position.set(0, .02, -.06); H.add(hood);
        const hin = mesh(hood.geometry, C('#1f5c34', { side: T.BackSide })); hin.position.copy(hood.position); hin.userData.noInk = true; H.add(hin);
        put(H, rot(cone(.18, .5, green, 0, .3, -.62, 12), -2.2, 0, 0));
        const feather = put(H, rot(scl(sph(.13, C('#d23a3a'), .5, .45, -.2, 14), .3, 1.7, .2), 0, 0, -.7));
        const fc = face(.6, (c, s) => {
          c.fillStyle = '#1f5c34'; c.beginPath(); c.roundRect(34, 92, 188, 56, 26); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
          F.eye(c, 88, 120, { w: 20, h: 21, iris: '#5a3a1a', look: s.look, blink: s.blink, lid: .25, skin: '#1f5c34' });
          F.eye(c, 168, 120, { w: 20, h: 21, iris: '#5a3a1a', look: s.look, blink: s.blink, lid: .25, skin: '#1f5c34' });
          F.brow(c, 88, 80, 42, .1, 8, '#5a3218'); F.brow(c, 168, 74 - s.mood * 6, 42, -.25, 8, '#5a3218');
          F.mouth(c, 'grin', 132, 178, 62);
          F.dot(c, 70, 168, 2.5, 'rgba(120,60,30,.55)'); F.dot(c, 82, 174, 2.5, 'rgba(120,60,30,.55)'); F.dot(c, 182, 172, 2.5, 'rgba(120,60,30,.55)');
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        const bag = new T.Group(); g.add(bag);
        put(bag, scl(sph(.24, C('#c9a074'), 0, 0, 0), 1, .95, .9)); put(bag, cyl(.06, .1, .1, C('#c9a074'), 0, .24, 0, 12)); put(bag, tor(.07, .02, C('#6b3f22'), 0, .21, 0)).rotation.x = Math.PI / 2;
        const ds = put(bag, sign('$', .2, .2, { fg: '#2f8a4e' })); ds.position.z = .22;
        const coins = [0, 1].map(() => put(g, rot(cyl(.08, .08, .02, C('#ffcf4a'), 0, 0, 0, 16), Math.PI / 2, 0, 0)));
        return done(g, t => {
          const toss = Math.abs(Math.sin(t * 2.4));
          bag.position.set(.62, 1.08 + toss * .18, .42); bag.rotation.z = Math.sin(t * 2.4) * .2; aim(b.arms[1], .62, .95 + toss * .18, .42);
          coins.forEach((c2, i) => { const u = (t * .9 + i * .5) % 1; c2.position.set(.62 - u * .2, 1.4 + Math.sin(u * Math.PI) * .7, .42); c2.rotation.y = t * 8; });
          fc.update({ blink: blinkAt(t, 3.4), look: step(Math.sin(t * .9), 2), mood: Math.sin(t * 1.5) > .5 ? 1 : 0 });
          feather.rotation.z = -.7 + Math.sin(t * 2.5) * .1; H.rotation.y = Math.sin(t * .6) * .25; H.rotation.z = .06;
        });
      },
    },
    {
      name: 'Genie of the Lease', blurb: 'Three wishes, all of them rent', color: '#b06ab3',
      build() {
        const g = new T.Group(), SK = '#cf5fae';
        const skin = C(SK), gold = C('#ffcf4a'), teal = C('#22a69a');
        // The lamp.
        const lamp = new T.Group(); lamp.position.set(0, .22, .1); g.add(lamp);
        put(lamp, scl(sph(.34, gold), 1.35, .55, .95)); put(lamp, cyl(.12, .2, .12, gold, 0, .2, 0, 20)); put(lamp, sph(.06, gold, 0, .3, 0, 10));
        put(lamp, tube([[.4, 0, 0], [.6, .08, 0], [.75, .22, 0]], .05, gold)); put(lamp, rot(tor(.13, .03, gold, -.48, .05, 0), 0, Math.PI / 2, 0));
        // Smoke tail spiralling up into the torso.
        const smokeM = C('#efd2ff'), puffs = [];
        for (let i = 0; i < 9; i++) { const u = i / 8, p = sph(.1 + u * .32, smokeM, 0, 0, 0, 16); g.add(p); puffs.push(p); }
        const torso = new T.Group(); torso.position.y = 1.5; g.add(torso);
        put(torso, scl(sph(.5, skin), 1.2, .95, .85));
        put(torso, rot(tor(.42, .09, teal, 0, -.36, 0), Math.PI / 2, 0, 0));
        put(torso, scl(sph(.08, gold, 0, -.36, .44, 12), 1, 1, .5));
        // Arms crossed over the chest, with gold cuffs.
        const arms = [-1, 1].map(sd => { const a = new T.Group(); a.position.set(sd * .55, .22, 0); torso.add(a); put(a, cap(.13, .34, skin, 0, -.24, 0)); put(a, sph(.15, skin, 0, -.5, 0)); put(a, rot(tor(.13, .04, gold, 0, -.4, 0), Math.PI / 2, 0, 0)); return a; });
        aim(arms[0], .2, -.12, .5); aim(arms[1], -.2, -.02, .55);
        const H = new T.Group(); H.position.set(0, 2.3, 0); g.add(H);
        put(H, scl(sph(.55, skin), 1, 1, .96));
        [-1, 1].forEach(sd => { put(H, scl(sph(.12, skin, sd * .55, -.02, 0), .5, 1, .8)); put(H, rot(tor(.06, .015, gold, sd * .57, -.16, 0), 0, Math.PI / 2, 0)); });
        const turban = new T.Group(); turban.position.y = .14; H.add(turban);
        capOn(turban, .55, teal, 1.25, -.1, 1.14);
        put(turban, rot(scl(tor(.54, .1, C('#1c8c82'), 0, .05, 0), 1, 1, 1), Math.PI / 2 + .12, 0, 0));
        put(turban, scl(sph(.38, teal, 0, .38, -.04), 1, .7, 1));
        put(turban, rot(tor(.09, .025, gold, 0, .18, .6), 0, 0, 0)); put(turban, sph(.07, C('#e0284a', { emissive: '#600010', emissiveIntensity: .5 }), 0, .18, .61, 12));
        const plume = put(turban, rot(scl(sph(.12, C('#ffffff'), 0, .42, .5, 14), .35, 1.6, .2), -.3, 0, 0));
        const fc = face(.55, (c, s) => {
          F.eye(c, 88, 122, { w: 20, h: 24, iris: '#2b0a3a', look: s.look, blink: s.blink });
          if (s.mood) F.eye(c, 168, 122, { closed: 'happy', w: 20, h: 16 }); else F.eye(c, 168, 122, { w: 20, h: 24, iris: '#2b0a3a', look: s.look, blink: s.blink });
          F.brow(c, 88, 86, 40, -.2, 9, '#4a1a4a'); F.brow(c, 168, 82, 40, .25, 9, '#4a1a4a');
          F.mouth(c, 'grin', 128, 182, 70);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        const stache = C('#3a1240');
        [-1, 1].forEach(sd => put(H, tube([[0, -.2, .54], [sd * .16, -.18, .52], [sd * .3, -.1, .44], [sd * .32, .0, .38], [sd * .24, .02, .4]], .035, stache)));
        const coins = [0, 1, 2].map(() => put(g, rot(cyl(.08, .08, .02, gold, 0, 0, 0, 16), Math.PI / 2, 0, 0)));
        return done(g, t => {
          puffs.forEach((p, i) => { const u = i / 8, a = u * 5 + t * 1.5; p.position.set(.75 * (1 - u) + Math.cos(a) * .15 * (1 - u), .45 + u * .85, Math.sin(a) * .15); });
          const f = Math.sin(t * 1.6) * .06; torso.position.y = 1.5 + f; H.position.y = 2.3 + f;
          fc.update({ blink: blinkAt(t, 3.6), mood: (t % 4) < .6 ? 1 : 0, look: step(Math.sin(t * .7), 2) });
          coins.forEach((c2, i) => { const a = t * 1.8 + i * 2.1; c2.position.set(Math.cos(a) * 1.0, 1.9 + Math.sin(a * 1.5) * .25, Math.sin(a) * .8); c2.rotation.y = a * 2; });
          plume.rotation.z = Math.sin(t * 2) * .12; H.rotation.z = Math.sin(t * .8) * .05;
        });
      },
    },
    {
      name: 'Captain Foreclosure', blurb: 'Arr, that house be mine now', color: '#2b3a55',
      build() {
        const g = new T.Group(), SK = '#e0a985';
        const b = chibi(g, { top: '#8e2430', bottom: '#e9dfc8', shoe: '#16161c', skin: SK, pegLeft: true });
        const gold = C('#ffcf4a'), black = C('#16161c');
        [-1, 1].forEach(sd => put(g, rot(rbox(.06, .55, .05, .02, gold, sd * .16, 1.02, .355), 0, 0, sd * .2)));
        put(g, scl(cyl(.43, .43, .12, black, 0, .72, 0, 28), 1, 1, .87)); put(g, rbox(.16, .14, .05, .02, gold, 0, .72, .38));
        put(g, rot(scl(cone(.18, .3, C('#f4ecd6'), 0, 1.26, .34, 3), 1, 1, .32), Math.PI, 0, 0));
        // Hook for a left hand.
        b.arms[0].userData.hand.visible = false;
        put(b.arms[0], cyl(.09, .07, .1, C('#5a3420'), 0, -.46, 0, 12));
        put(b.arms[0], rot(tor(.1, .025, C('#d5dbe3'), .08, -.6, 0, Math.PI * 1.3), 0, 0, Math.PI * .9));
        const { H } = humanHead(g, 1.98, .6, SK, { nose: true });
        const beardM = C('#2a1a10');
        put(H, scl(sph(.42, beardM, 0, -.34, .18), 1.2, .9, .85));
        [-1, 1].forEach(sd => put(H, scl(sph(.22, beardM, sd * .4, -.2, .14), .8, 1.1, .9)));
        put(H, rot(tor(.62, .015, black, 0, .1, 0), Math.PI / 2 - .35, 0, .25));
        const fc = face(.6, (c, s) => {
          c.fillStyle = INK; c.beginPath(); c.ellipse(88, 116, 30, 26, 0, 0, 7); c.fill();
          F.eye(c, 168, 120, { w: 21, h: 23, iris: '#3a5a8a', look: s.look, blink: s.blink });
          F.brow(c, 88, 80, 50, .25, 11, '#2a1a10'); F.brow(c, 168, 82 - s.mood * 8, 48, -.3, 11, '#2a1a10');
          F.mouth(c, 'grin', 128, 172, 66, { inside: '#4a1020' });
          c.fillStyle = '#ffcf4a'; c.fillRect(146, 170, 12, 13);
        }, { span: 1.95, tall: 1.8, down: .08 });
        H.add(fc.m);
        [-1, 1].forEach(sd => put(H, tube([[0, -.18, .58], [sd * .14, -.16, .56], [sd * .28, -.22, .48], [sd * .34, -.32, .4]], .04, beardM)));
        // Tricorn with a gold trim and a skull badge.
        const hat = new T.Group(); hat.position.set(0, .42, -.02); hat.rotation.x = -.1; H.add(hat);
        put(hat, cyl(.5, .56, .34, black, 0, .16, 0, 28));
        put(hat, scl(cyl(.86, .86, .07, gold, 0, -.01, 0, 3), 1, 1, .95));
        put(hat, scl(cyl(.82, .82, .08, black, 0, .01, 0, 3), 1, 1, .95));
        [0, 1, 2].forEach(i => { const a = i / 3 * Math.PI * 2 + Math.PI / 3; put(hat, rot(scl(sph(.42, black, Math.sin(a) * .42, .12, Math.cos(a) * .42, 18), .9, .4, .25), 0, a, 0)); });
        put(hat, sph(.08, C('#ffffff'), 0, .2, .5, 12)); [-1, 1].forEach(sd => put(hat, rot(rbox(.22, .035, .03, .012, C('#ffffff'), 0, .2, .49), 0, 0, sd * .65)));
        // Parrot on the right shoulder.
        const parrot = new T.Group(); parrot.position.set(.5, 1.5, -.02); g.add(parrot);
        const pg = C('#2fbf4f');
        put(parrot, scl(cap(.13, .16, pg, 0, .14, 0), 1, 1, .9)); put(parrot, sph(.13, pg, 0, .42, .04));
        put(parrot, rot(cone(.05, .14, C('#ffcf4a'), 0, .38, .2, 10), Math.PI / 2 + .5, 0, 0));
        [-1, 1].forEach(sd => { const e = eyeball(.04, '#1b1b1b', pg); e.position.set(sd * .08, .47, .13); parrot.add(e); put(parrot, rot(scl(sph(.12, C('#2c6ae0'), sd * .12, .14, -.02, 14), .3, 1, .6), 0, 0, sd * .2)); });
        put(parrot, rot(scl(cone(.07, .4, C('#e33a3a'), 0, -.1, -.14, 8), 1, 1, .4), -.5, 0, 0));
        const scroll = new T.Group(); g.add(scroll);
        const sc = put(scroll, sign('FORECLOSED', .8, .3, { bg: '#f3e3b8', fg: '#a3122a', border: 6, round: 8 })); sc.position.y = .1;
        [.25, -.05].forEach(y => put(scroll, rot(cyl(.04, .04, .84, C('#e8d29a'), 0, y, -.01, 12), 0, 0, Math.PI / 2)));
        return done(g, t => {
          aim(b.arms[1], .68, 1.75, .35); scroll.position.set(.78, 1.95 + Math.sin(t * 2) * .04, .4); scroll.rotation.z = Math.sin(t * 2) * .08;
          aim(b.arms[0], -.65, 1.0 + Math.sin(t * 1.5) * .1, .3);
          parrot.rotation.y = Math.sin(t * 2.2) * .4; parrot.position.y = 1.5 + Math.abs(Math.sin(t * 4)) * .04;
          fc.update({ blink: blinkAt(t, 3.3), look: step(Math.sin(t * .8), 2), mood: Math.sin(t * 1.2) > .5 ? 1 : 0 });
          g.rotation.z = Math.sin(t * 1.1) * .05; hat.rotation.z = Math.sin(t * 1.1) * .04;
        });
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
