/* PlaySomething! Beta: the 3D layer under the arcade games. The rules, scoring and controls stay in each game;
   this only draws the same state as a lit 3D diorama. Produced by Jack Orville Rose Jr. */
(function () {
'use strict';
const R = window.R3; if (!R || !window.__r3d) return;
const { G3, N, THREE } = R;
const PSB = (() => { try { return parent.PSB; } catch (e) { return null; } })() || window.PSB || { level: () => 'medium', get: () => undefined };
const LV_ = { quick: 'low', medium: 'mid', high: 'high', ultra: 'ultra' };
const A3 = window.A3 = { games: {}, G3, N, THREE };
const PI = Math.PI, TAU = PI * 2;
A3.ST = () => { try { return ST || {}; } catch (e) { return {}; } };

/* ---------- shapes ---------- */
const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
const geo = A3.geo = {
  sph: (r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 18) => at(new THREE.SphereGeometry(r, seg, seg * .7 | 0).scale(sx, sy, sz), x, y, z),
  box: (w, h, d, x, y, z, r = 1.2) => at(N.rbox(w, h, d, r, 2), x, y, z),
  cyl: (rt, rb, h, x, y, z, ax = 'y', seg = 18) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); if (ax === 'x') g.rotateZ(-PI / 2); if (ax === 'z') g.rotateX(PI / 2); return at(g, x, y, z); },
  cone: (r, h, x, y, z, ax = 'y', seg = 14) => geo.cyl(0, r, h, x, y, z, ax, seg),
  tor: (r, t, x, y, z, arc = TAU) => at(new THREE.TorusGeometry(r, t, 10, 36, arc), x, y, z),
  tube: (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8, false),
  poly: (pts, depth, bevel = 1) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 }); }
};

/* ---------- materials: vertex coloured, lit by the kit ---------- */
const MC = {}, shared = new Set();
const mat = A3.mat = kind => { const m = MC[kind] || (MC[kind] = matNew(kind)); shared.add(m); return m; };
const matNew = kind => (
  kind === 'm' ? G3.plain('#ffffff', { vcol: true, rough: .78 }) :
  kind === 'g' ? G3.plain('#ffffff', { vcol: true, rough: .22, coat: .8 }) :
  kind === 'x' ? G3.plain('#ffffff', { vcol: true, rough: .26, metal: .85 }) :
  kind === 'a' ? G3.plain('#ffffff', { vcol: true, rough: .08, coat: 1, trans: true, op: .42 }) :
  new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }));
/* parts: [geometry, colour, kind, glow strength] */
const model = A3.model = parts => {
  const by = {}; for (const p of parts) { const k = p[2] || 'm'; (by[k] || (by[k] = [])).push(N.paint(p[0], p[1], k === 'e' ? p[3] || 2 : 1)); }
  const G = new THREE.Group();
  for (const k in by) { const m = new THREE.Mesh(N.fuse(by[k]), mat(k)); m.castShadow = k !== 'e' && k !== 'a'; m.receiveShadow = k !== 'e'; if (k === 'a') m.renderOrder = 2; G.add(m); }
  return G;
};
/* painted textures made on a canvas */
const paintTex = A3.paintTex = (w, h, fn, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
A3.surface = (w, h, fn, o = {}) => { const m = G3.plain('#ffffff', { rough: o.rough ?? .85, metal: o.metal ?? 0, coat: o.coat }); m.map = paintTex(o.tw || 512, o.th || 512, fn, o.rep); m.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.receiveShadow = true; return p; };
/* speckle and strokes so painted ground is never flat */
A3.speck = (g, w, h, cols, n, a, b, seed = 7) => { const r = G3.rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[r() * cols.length | 0]; g.beginPath(); g.ellipse(r() * w, r() * h, a + r() * b, (a + r() * b) * (.4 + r() * .6), r() * PI, 0, TAU); g.fill(); } };
/* ripple normal map for water */
A3.waves = (() => { let t; return () => { if (t) return t; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), hgt = (x, y) => G3.fbm(x / n * 8 % 8, y / n * 8 % 8, 3, 3) + .5 * Math.sin((x / n * 6 + Math.sin(y / n * TAU * 2) * .4) * TAU) * .25; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = hgt((x + 1) % n, y) - hgt((x + n - 1) % n, y), dy = hgt(x, (y + 1) % n) - hgt(x, (y + n - 1) % n), i = (y * n + x) * 4; d.data[i] = 128 - dx * 260; d.data[i + 1] = 128 - dy * 260; d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();
A3.water = (w, h, color, rep, o = {}) => { const m = G3.plain(color, { rough: o.rough ?? .12, metal: 0, coat: 1, trans: (o.op ?? 1) < 1, op: o.op ?? 1 }); m.normalMap = A3.waves().clone(); m.normalMap.needsUpdate = true; m.normalMap.repeat.set(rep, rep * h / w); m.normalScale.set(.55, .55); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.receiveShadow = true; p.userData.flow = o.flow || [.02, .006]; return p; };

/* a mood with sensible defaults */
const mood = A3.mood = o => ({ az: -.5, el: .75, sun: '#fff0d8', power: 2.6, env: .75, disc: 0, ...o,
  sky: { top: '#2a3350', mid: '#4a5270', hor: '#8a80a0', low: '#2a2018', glow: '#403020', stars: 0, clouds: { cover: 0, soft: 1, op: 0, scale: 1, lit: '#000', shade: '#000' }, ...(o.sky || {}) },
  fog: { d: 0, h: .02, from: 9000, col: '#000000', sun: '#000000', p: 3, ...(o.fog || {}) },
  film: { exposure: 1, bloom: .16, vig: .34, grain: .012, sat: 1.1, con: 1.05, ao: 1, aoR: 9, aoK: 1.3, vol: 0, dof: 0, sharp: .2, ...(o.film || {}) } });

/* ---------- the stage, the camera and the pools ---------- */
let st, scene, cv, G, W = 300, H = 400, pool = {}, statics = {}, lamps = [], lampN = 0, lastKey = '', fr = null, parentNow = null, last = performance.now(), bad = 0, frames = 0;
const table = () => document.getElementById('table');
const put = (name, x, y, z = 0, s = 1, rz = 0) => {
  const root = parentNow || scene, key = name + (parentNow ? parentNow.name : '');
  let p = pool[key]; if (!p) p = pool[key] = { a: [], n: 0 };
  let o = p.a[p.n]; if (!o) { const make = G.models[name] || G.make(name); o = make(); root.add(o); p.a.push(o); }
  p.n++; o.visible = true; o.position.set(x - W / 2, H / 2 - y, z); o.rotation.set(0, 0, rz ? -rz : 0); o.scale.setScalar(s); return o;
};
/* static scenery: rebuilt only when its key changes */
const stat = (slot, key, build) => {
  let s = statics[slot]; if (s && s.key === key) return s.g;
  if (s) { scene.remove(s.g); s.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.dispose) o.dispose(); if (!shared.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } } }); }
  const g = new THREE.Group(); build(g); scene.add(g); statics[slot] = { key, g }; return g;
};
const lamp = (x, y, z, c, power, radius) => { let l = lamps[lampN]; if (!l) l = lamps[lampN] = st.lamp(0, 0, 0, '#ffffff', 0, 1, .2, false); lampN++; l.on = true; l.p.set(x - W / 2, H / 2 - y, z); l.c.set(c); l.k = power; l.r = radius; return l; };
const W2 = (x, y, z = 0) => [x - W / 2, H / 2 - y, z];
/* a painted floor or backdrop covering everything the camera can see, drawn in the game's own coordinates */
const ground = A3.ground = (fn, o = {}) => {
  const f = A3.view, w = f.x1 - f.x0, h = f.y1 - f.y0, k = Math.min(3.5, 2048 / Math.max(w, h));
  const m = A3.surface(w, h, (g, cw, ch) => { g.scale(cw / w, ch / h); g.translate(-(f.x0 + W / 2), -(H / 2 - f.y1)); fn(g, { x0: f.x0 + W / 2, x1: f.x1 + W / 2, y0: H / 2 - f.y1, y1: H / 2 - f.y0, W, H }); }, { ...o, tw: Math.round(w * k), th: Math.round(h * k) });
  /* a far backdrop looks smaller, so it is made larger by as much: it always fills the view */
  const z = o.z || 0, D = Math.max(W, H) * 2.3, ey = (G.tilt || 0) * D, q = z < -5 ? (D - z) / D * 1.02 : 1;
  m.scale.multiplyScalar(q); m.position.set((f.x0 + f.x1) / 2 * q, ey + ((f.y0 + f.y1) / 2 - ey) * q, z); return m;
};
/* a box given by its corner in game coordinates */
A3.slab = (x, y, w, h, z0, z1, colour, kind, r = 1.5) => { const m = model([[geo.box(w, h, z1 - z0, 0, 0, 0, r), colour, kind]]); m.position.set(x + w / 2 - W / 2, H / 2 - y - h / 2, (z0 + z1) / 2); return m; };
A3.viewKey = () => { const f = A3.view; return [f.x0, f.x1, f.y0, f.y1].map(Math.round).join(); };
/* many copies of one piece */
A3.swarm = (geom, colour, kind, max) => { const m = new THREE.InstancedMesh(N.paint(geom, colour, kind === 'e' ? 2 : 1), mat(kind || 'm'), max); m.castShadow = kind !== 'e'; m.receiveShadow = kind !== 'e'; m.frustumCulled = false; m.count = 0;
  const o = new THREE.Object3D(); m.begin = () => { m.count = 0; }; m.add1 = (x, y, z, s = 1, rz = 0, rx = 0, ry = 0, sz) => { if (m.count >= max) return; o.position.set(x - W / 2, H / 2 - y, z); o.rotation.set(rx, ry, -rz); o.scale.set(s, s, sz ?? s); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); m.instanceMatrix.needsUpdate = true; }; return m; };
A3.api = { put, stat, lamp, W2, parent: p => { parentNow = p; }, get scene() { return scene; }, get W() { return W; }, get H() { return H; }, PSB };

function camera() {
  const t = table(), tr = t.getBoundingClientRect(), r = A.cv.getBoundingClientRect(); if (!r.width || !tr.width) return false;
  W = A.g.W; H = A.g.H;
  const key = [tr.width, tr.height, r.left - tr.left, r.top - tr.top, r.width, r.height, W, H].map(Math.round).join();
  if (key !== lastKey) {
    lastKey = key; cv.style.width = tr.width + 'px'; cv.style.height = tr.height + 'px'; st.resize(tr.width, tr.height);
    const s = r.width / W, ox = r.left - tr.left, oy = r.top - tr.top;
    fr = { x0: -W / 2 - ox / s, x1: -W / 2 + (tr.width - ox) / s, y1: H / 2 + oy / s, y0: H / 2 - (tr.height - oy) / s };
    A3.view = fr;
    const span = Math.max(fr.x1 - fr.x0, fr.y1 - fr.y0) * .56, sc = st.sun.shadow.camera; st.span = span; st.sfar = span * 5; sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 1; sc.far = st.sfar; sc.updateProjectionMatrix();
  }
  return true;
}
function project(sx, sy) {
  /* the flat z=0 plane lines up exactly with the 2D canvas, so taps and aiming are unchanged */
  const D = Math.max(W, H) * 2.3, ey = (G.tilt || 0) * D, n = 40, cam = st.cam;
  cam.position.set(sx, ey + sy, D); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld();
  cam.projectionMatrix.makePerspective(fr.x0 * n / D, fr.x1 * n / D, (fr.y1 - ey) * n / D, (fr.y0 - ey) * n / D, n, D * 4);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
}

/* square text plate and words on the flat canvas */
let font = 'Georgia,serif';
A3.tx = (c, s, x, y, sz, col, al, wt) => { c.font = (wt || 700) + ' ' + sz + 'px ' + font; c.textAlign = al || 'center'; c.lineJoin = 'miter'; c.lineWidth = sz * .2; c.strokeStyle = 'rgba(12,8,6,.82)'; c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); };
A3.plate = (c, x, y, w, h) => { c.fillStyle = 'rgba(14,10,8,.78)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(236,200,130,.55)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1); };

function start() {
  const id = window.__r3d, A = window.A, t = table(); G = A3.games[id]; if (!G || !t) return;
  try {
    cv = document.createElement('canvas'); cv.id = 'cv3d';
    st = new G3.Stage({ canvas: cv, fov: 30, near: 40, far: 6000, shadowSpan: 300, shadowFar: 1500, store: 'psbeta-3d', level: LV_[PSB.level()] || 'mid' });
  } catch (e) { console.warn('3D not available, keeping the flat picture', e); window.__r3d = 0; return; }
  cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;display:block'; t.insertBefore(cv, t.firstChild);
  A.cv.style.position = 'relative'; A.cv.style.zIndex = '1';
  const css = document.createElement('style'); css.textContent = '#cv{background:transparent!important}#cv3d+*{z-index:1}html,body{background:#0d0907!important}'; document.head.appendChild(css);
  scene = st.scene; const s = st.sun.shadow; s.bias = -.0005; s.normalBias = 1.2; s.radius = 6;
  G.models = G.models || {}; G.make = G.make || (n => { throw new Error('no model ' + n); });
  font = getComputedStyle(document.body).fontFamily || font;
  const old = A.g.draw, menu = document.getElementById('menu');
  let moodKey = null;
  if (window.__ctxHold) window.__ctxHold(cv, st.r.getContext());
  cv.addEventListener('webglcontextrestored', () => { moodKey = null; lastKey = ''; });
  A3.stage = st;
  A.g.draw = function (c) {
    if (bad > 2) return old.call(A.g, c);
    try {
      if (st.r.getContext().isContextLost() || !camera()) return;
      const now = performance.now(); if (frames > 2 && menu && menu.classList.contains('on') && now - last < 500) return; /* behind the menu, two pictures a second are plenty */
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const mk = G.moodKey ? G.moodKey() : 0;
      if (mk !== moodKey) { moodKey = mk; st.setMood(mood(G.mood(mk))); st.dirty = 2; }
      const m = c.getTransform(), s2 = m.a || 1;
      for (const k in pool) pool[k].n = 0; lampN = 0; parentNow = null;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, A.cv.width, A.cv.height); c.restore();
      c.save(); G.frame(c, A3.api, dt); c.restore();
      parentNow = null;
      for (const k in pool) { const p = pool[k]; for (let i = p.n; i < p.a.length; i++) p.a[i].visible = false; }
      for (let i = lampN; i < lamps.length; i++) lamps[i].on = false;
      for (const k in statics) statics[k].g.traverse(o => { const f = o.userData.flow; if (f && o.material.normalMap) { o.material.normalMap.offset.x += f[0] * dt; o.material.normalMap.offset.y += f[1] * dt; } });
      project(-m.e / s2, m.f / s2);
      st.draw(dt); frames++; A3.frames = frames;
    } catch (e) { bad++; A3.error = String(e && e.stack || e); console.error('3d ' + id, e); if (bad > 2) { cv.remove(); window.__r3d = 0; } }
  };
  A3.ready = true;
}
let tries = 0; const wait = setInterval(() => { if (window.A && A.g && A.cv && table()) { clearInterval(wait); start(); } else if (++tries > 400) clearInterval(wait); }, 25);
})();
/* Hop Across, Chomper Maze and Snake Feast as top-down dioramas. Produced by Jack Orville Rose Jr. */
(function () {
'use strict';
const A3 = window.A3; if (!A3) return;
const { geo: q, model: M, mat, ground, slab, speck, water, swarm, THREE, G3, tx, plate } = A3;
const PI = Math.PI, TAU = PI * 2, shadeHex = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString();

/* small shared scenery */
const bush = (c = '#3f7a2e') => M([[q.sph(9, 0, 0, 7), c], [q.sph(7, 7, 2, 6), shadeHex(c, 1.2)], [q.sph(6.5, -6, 3, 5), shadeHex(c, .8)], [q.sph(1.6, 3, -6, 11), '#e8577a', 'g'], [q.sph(1.4, -4, -5, 9), '#f2d04a', 'g']]);
const tree = (c = '#2f6a34') => M([[q.cyl(3, 4.5, 16, 0, 0, 8, 'z'), '#6b4a2b'], [q.sph(16, 0, 0, 26, 1, 1, .85), c], [q.sph(11, 9, 5, 20), shadeHex(c, 1.25)], [q.sph(12, -9, -4, 21), shadeHex(c, .82)]]);
const rock = (c = '#8b857a') => M([[q.sph(7, 0, 0, 2, 1.3, 1, .7, 8), c], [q.sph(4, 7, 3, 1, 1, 1, .7, 7), shadeHex(c, .85)]]);
A3.scenery = { bush, tree, rock };

/* ---------------- Hop Across: a river and road table model ---------------- */
const C = 28;
const frog = (leap, body = '#4fae2f') => {
  const belly = '#cfe27a', p = [[q.sph(8.6, 0, -1, 6, 1, 1.15, .72), body, 'g'], [q.sph(6.6, 0, 6, 7, 1.15, .9, .75), body, 'g'], [q.sph(5, 0, -2, 4.5, 1.1, 1.2, .6), belly, 'g']];
  for (const s of [-1, 1]) {
    p.push([q.sph(3.3, s * 4.8, 8.6, 11), body, 'g'], [q.sph(2.2, s * 5.1, 9.6, 12.6), '#fffbe8', 'g'], [q.sph(1.25, s * 5.3, 10.5, 13.8), '#15100a', 'g'], [q.sph(1.5, s * 3.4, -3, 10, 1, 1.5, .5), '#2f7a1c', 'g']);
    if (leap) p.push([q.tube([[s * 6, -6, 4], [s * 12, -10, 4], [s * 9, -17, 2]], 2.3), body, 'g'], [q.sph(3, s * 9, -18, 1.6, 1.3, 1.6, .4), belly, 'g'], [q.tube([[s * 6, 3, 4], [s * 11, 8, 3], [s * 10, 13, 2]], 1.7), body, 'g']);
    else p.push([q.sph(4.6, s * 8.6, -5, 4, .85, 1.25, .8), body, 'g'], [q.sph(3.4, s * 9.6, -10, 1.8, 1.4, 1, .45), belly, 'g'], [q.tube([[s * 6, 3, 5], [s * 9.5, 5.5, 3], [s * 9, 9, 1.5]], 1.7), body, 'g']);
  }
  return M(p);
};
const car = (c, long) => {
  const L = long ? 64 : 35, p = [], w = 17;
  const wheel = (x, y) => p.push([q.cyl(4.4, 4.4, 3.6, x, y, 4.4, 'y'), '#191715'], [q.cyl(2.1, 2.1, 3.9, x, y, 4.4, 'y'), '#cfd2d6', 'x']);
  if (long) {
    p.push([q.box(L - 4, w - 3, 3, 0, 0, 5.5), '#2b2a28'], [q.box(L * .66, w + 1, 13, -L * .14, 0, 13.5, 1.5), c, 'g'], [q.box(L * .66, w + 1.6, 1.6, -L * .14, 0, 16, .4), '#f4efe2', 'g']);
    for (let i = 0; i < 6; i++) p.push([q.box(1.1, w + 1.8, 11, -L * .43 + i * L * .115, 0, 13, .3), shadeHex(c, .72)]);
    p.push([q.box(L * .24, w, 12, L * .34, 0, 12.5, 3), shadeHex(c, 1.1), 'g'], [q.box(3, w - 3, 5, L * .45, 0, 15, 1), '#8fc3df', 'g']);
    wheel(-L * .36, w / 2); wheel(-L * .36, -w / 2); wheel(-L * .1, w / 2); wheel(-L * .1, -w / 2); wheel(L * .34, w / 2); wheel(L * .34, -w / 2);
  } else {
    p.push([q.box(L, w, 6.5, 0, 0, 7, 3.2), c, 'g'], [q.box(L * .5, w - 2.5, 6, -L * .07, 0, 12.6, 3), c, 'g'], [q.box(L * .52, w - 4.5, 3.6, -L * .07, 0, 12.8, 1.4), '#1d3342', 'g'], [q.box(L * .3, w - 2, 1.2, -L * .08, 0, 15.6, .4), shadeHex(c, 1.15), 'g'], [q.box(1.6, w - 6, 2, L / 2, 0, 6, .5), '#d7d9dc', 'x'], [q.box(1.6, w - 6, 2, -L / 2, 0, 6, .5), '#d7d9dc', 'x']);
    for (const x of [-L * .3, L * .3]) { wheel(x, w / 2); wheel(x, -w / 2); }
  }
  for (const y of [-w * .3, w * .3]) p.push([q.sph(1.7, L / 2 - .3, y, 8), '#fff2b8', 'e', 2.4], [q.sph(1.4, -L / 2 + .3, y, 8), '#ff4030', 'e', 1.6]);
  return M(p);
};
const bike = c => M([[q.cyl(4.6, 4.6, 2.4, -8, 0, 4.6, 'y'), '#17140f'], [q.cyl(4.6, 4.6, 2.4, 8, 0, 4.6, 'y'), '#17140f'], [q.box(17, 4.5, 4, 0, 0, 7.5, 1.6), c, 'g'], [q.sph(3.6, -1, 0, 13, 1, 1.3, 1), '#e8c79c'], [q.sph(4.1, -1, 0, 15, 1, 1, .9), shadeHex(c, 1.2), 'g'], [q.box(2, 12, 1.6, 6, 0, 11, .5), '#c9ccd0', 'x'], [q.sph(1.4, 11, 0, 8), '#fff2b8', 'e', 2]]);
const log = len => {
  const L = len * C - 2, p = [[q.cyl(9.5, 9.5, L, 0, 0, 3, 'x', 16), '#7a5433'], [q.cyl(8, 8, 1.2, L / 2, 0, 3, 'x'), '#d7ae76'], [q.cyl(8, 8, 1.2, -L / 2, 0, 3, 'x'), '#d7ae76'], [q.cyl(3, 3, 1.6, L / 2, 0, 3, 'x'), '#a97c4a'], [q.cyl(3, 3, 1.6, -L / 2, 0, 3, 'x'), '#a97c4a']];
  const r = G3.rng(len * 9 + 1); for (let i = 0; i < len * 7; i++) p.push([q.box(6 + r() * 16, .9, .9, (r() - .5) * (L - 18), (r() - .5) * 15, 11.3 - r() * 1.6, .3), r() < .5 ? '#5a3c22' : '#94704a']);
  p.push([q.sph(2.6, L * .22, 6, 11), '#5c9a2e']);
  return M(p);
};
const gator = len => {
  const L = len * C - 4, g = '#3f6e2c', p = [[q.sph(10, -L * .06, 0, 2, L * .032, .82, .62), g], [q.box(L * .3, 10, 6, L * .34, 0, 3, 3), g], [q.sph(5.5, -L * .42, 0, 2, 2, .6, .5), g], [q.box(L * .24, 8, 2, L * .37, 0, 6.4, 1), shadeHex(g, 1.15)]];
  for (let i = 0; i < len * 4; i++) p.push([q.cone(2, 4.5, -L * .34 + i * L * .5 / (len * 4), 0, 9.5, 'z', 6), '#5d8a3a']);
  for (const y of [-4, 4]) p.push([q.sph(2.6, L * .22, y, 7.5), g], [q.sph(1.3, L * .23, y, 9.4), '#ffcf30', 'g'], [q.sph(1, L * .45, y * .5, 7), '#1c2a12']);
  for (let i = 0; i < 6; i++) for (const y of [-4.6, 4.6]) p.push([q.cone(.8, 2.4, L * .23 + i * L * .045, y, 2, 'z', 5), '#fffbe8']);
  return M(p);
};
const turtle = () => {
  const p = [[q.sph(10.5, 0, 0, 3, 1, 1, .62), '#8a6a2c', 'g'], [q.tor(8.6, 1.4, 0, 0, 4.2), '#5a7a34', 'g'], [q.sph(4.4, 13, 0, 3.5, 1.15, 1, .8), '#8dbf52', 'g']];
  for (let i = 0; i < 6; i++) p.push([q.sph(2.8, Math.cos(i * PI / 3) * 4.4, Math.sin(i * PI / 3) * 4.4, 8, 1, 1, .45, 6), '#b08a3a', 'g']);
  p.push([q.sph(2.8, 0, 0, 9.2, 1, 1, .45, 6), '#b08a3a', 'g']);
  for (const s of [-1, 1]) p.push([q.sph(1, 15.5, s * 2.3, 5.4), '#15100a', 'g'], [q.sph(3.6, 7, s * 9.6, 1.4, 1.5, .8, .4), '#8dbf52', 'g'], [q.sph(3.2, -7.5, s * 9, 1.4, 1.4, .8, .4), '#8dbf52', 'g']);
  return M(p);
};
const asp = () => { const p = []; for (let i = 0; i < 14; i++) p.push([q.sph(4.8 - i * .22, 18 - i * 3.6, Math.sin(i * .9) * 4, 4), i % 2 ? '#d8a22c' : '#7c3a16', 'g']); p.push([q.sph(5.4, 22, Math.sin(-.9) * 2, 5, 1.3, 1, .8), '#b8701c', 'g'], [q.sph(1.2, 24, 2, 8), '#111', 'g'], [q.sph(1.2, 24, -4, 8), '#111', 'g'], [q.box(7, .9, .6, 30, -1, 4, .2), '#e0304a']); return M(p); };
const lily = () => { const s = new THREE.Shape(); s.absarc(0, 0, 13, .35, TAU - .35, false); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelSize: .8, bevelThickness: .6, bevelSegments: 2, curveSegments: 24 }); return M([[g, '#3d8a34', 'g'], [q.sph(2.4, -5, 6, 3), '#f7b7d2', 'g'], [q.sph(1.1, -5, 6, 5), '#ffd23a', 'g']]); };
const fly = () => M([[q.sph(3, 0, 0, 0, 1, 1.3, 1), '#1d1a22', 'g'], [q.sph(1.6, -1.6, 3.6, 1), '#c02a20', 'g'], [q.sph(1.6, 1.6, 3.6, 1), '#c02a20', 'g'], [q.sph(4, -4, -.5, 1.5, 1, .6, .15), '#dff2ff', 'a'], [q.sph(4, 4, -.5, 1.5, 1, .6, .15), '#dff2ff', 'a']]);

A3.games.hop = {
  tilt: -.42,
  moodKey: () => (HS.p && HS.p.night ? 1 : 0),
  mood: n => n ? { az: -.7, el: .55, sun: '#a8bcff', power: 1.1, env: .45, sky: { top: '#0a1030', mid: '#18204a', hor: '#2a3060' }, film: { exposure: 1.05, bloom: .34, sat: 1.05, vig: .45 } }
    : { az: -.55, el: .68, sun: '#fff1d6', power: 2.7, env: .8, sky: { top: '#5a8ad8', mid: '#8ab4e8', hor: '#e8e0c8', low: '#5a4a30' }, film: { exposure: .98 } },
  make(n) {
    const [k, a] = n.split(':');
    return { frog0: () => frog(false), frog1: () => frog(true), car: () => car(a, false), truck: () => car(a, true), bike: () => bike(a), log: () => log(+a), gator: () => gator(+a), turtle, asp, lily, fly: fly, croc: () => { const g = gator(2); g.scale.setScalar(.5); const w = new THREE.Group(); g.rotation.z = -PI / 2; w.add(g); return w; },
      beam: () => M([[q.poly([[0, -4], [44, -13], [44, 13], [0, 4]], .2, 0), '#ffeaa0', 'a']]), splash: () => M([[q.tor(10, 1.1, 0, 0, 2), '#e8f8ff', 'g']]) }[k];
  },
  frame(c, api, dt) {
    const { put, stat, lamp, W, H } = api, T = A.t, night = HS.p && HS.p.night, sx = [1, 3.5, 6, 8.5, 11];
    stat('world', A3.viewKey(), g => {
      const v = A3.view, x0 = v.x0 + W / 2, x1 = v.x1 + W / 2, r = G3.rng(11);
      g.add(ground((k, b) => {
        k.fillStyle = '#20525c'; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
        k.fillStyle = '#4a4a4f'; k.fillRect(b.x0, 7 * C, b.x1 - b.x0, 5 * C); speck(k, W, H, [], 0, 1, 1);
        const rr = G3.rng(4); for (let i = 0; i < 2600; i++) { k.fillStyle = rr() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)'; k.fillRect(b.x0 + rr() * (b.x1 - b.x0), 7 * C + rr() * 5 * C, 1 + rr(), 1 + rr()); }
        k.fillStyle = '#e9e4d0'; for (let row = 8; row <= 11; row++) for (let x = b.x0 - (b.x0 % 40) - 40; x < b.x1; x += 40) k.fillRect(x + 8, row * C - 1.2, 22, 2.4);
      }));
      const w = water(x1 - x0, 5 * C, night ? '#14304e' : '#1f7280', 4, { flow: [.045, .008] }); w.position.set((x0 + x1) / 2 - W / 2, H / 2 - 3.5 * C, .8); g.add(w);
      const turf = (x, y, ww, hh, z) => { g.add(slab(x, y, ww, hh, -6, z - .4, '#6a4a2a', 'm', 2)); const t = A3.surface(ww - 1.4, hh - 1.4, (k, cw, ch) => { k.fillStyle = '#5a8a2c'; k.fillRect(0, 0, cw, ch); speck(k, cw, ch, ['#6ea234', '#4a7624', '#80b040', '#3f6a1e'], cw * ch / 90, 1.2, 3.4, x * 7 + y); }, { tw: Math.min(1024, ww * 3 | 0), th: Math.min(512, hh * 3 | 0) }); t.position.set(x + ww / 2 - W / 2, H / 2 - y - hh / 2, z); g.add(t); };
      let at = x0; for (const s of [...sx, null]) { const to = s === null ? x1 : (s - .5) * C + C / 2 - .72 * C + 0; if (to > at + 2) turf(at, -C * .9, to - at, C * 1.86, 7); if (s !== null) at = (s - .5) * C + C / 2 + .72 * C; }
      turf(x0, 6 * C + 1, x1 - x0, C - 2, 5); turf(x0, 12 * C + 1, x1 - x0, Math.max(C * 2.6, H / 2 - v.y0 - 12 * C), 5);
      for (const [y, z] of [[7 * C - 1.5, 3], [12 * C + 1.5, 3]]) for (let x = x0; x < x1; x += 26) g.add(slab(x, y - 2.5, 24.6, 5, 0, z, '#c9c4b6', 'm', 1));
      /* banks outside the play field are planted */
      for (let i = 0; i < 90; i++) { const side = i % 2, x = side ? -10 - r() * Math.max(0, -x0 - 8) : W + 10 + r() * Math.max(0, x1 - W - 8), y = [-C * .3, 6.5 * C, 12.7 * C, 13.6 * C][i % 4] + r() * 8; if (x < x0 || x > x1) continue; const o = (i % 5 === 0 ? tree() : i % 7 === 0 ? rock() : bush()); o.position.set(x - W / 2, H / 2 - y, 5); o.scale.setScalar(.6 + r() * .5); g.add(o); }
      for (let i = 0; i < 70; i++) { const x = r() * W, y = i % 3 ? 12.85 * C + r() * C * 1.2 : 6.05 * C + r() * 3; const f = M([[q.sph(2, 0, 0, 2.6, 1, 1, .5, 8), ['#fff6e0', '#ffd84a', '#f09ad8'][i % 3], 'g'], [q.sph(.9, 0, 0, 3.8, 1, 1, .6, 6), '#e09010']]); f.position.set(x - W / 2, H / 2 - y, 5); g.add(f); }
      for (let i = 0; i < 24; i++) { const x = i % 2 ? -14 - r() * 120 : W + 14 + r() * 120, y = C + r() * 5 * C; const reeds = M([0, 1, 2, 3, 4].map(j => [q.cyl(.8, 1.2, 16 + j * 2, j * 3 - 6, (j % 2) * 4, 8, 'z', 5), j % 2 ? '#6a8a34' : '#8a7a3a'])); reeds.position.set(x - W / 2, H / 2 - y, 0); g.add(reeds); }
    });
    for (let s = 0; s < 5; s++) {
      const x = sx[s] * C, y = C / 2; put('lily', x, y, 1.4, 1, Math.sin(T + s) * .08 + s);
      if (HS.slots && HS.slots[s]) put('frog0', x, y, 3.5, 1, PI); else if (HS.croc === s) put('croc', x, y, 2);
    }
    for (const l of HS.lanes || []) {
      const y = l.row * C + C / 2, L = l.dir < 0;
      for (let i = 0; i < l.n; i++) {
        const x = itemX(l, i) * C, w = l.len * C, mx = x + w / 2, b = Math.sin(T * 1.7 + i * 2 + l.row) * .8; if (x > W + 60 || x + w < -60) continue;
        if (l.kind === 'log') { const gt = l.gator && i % 2 === 0; put(gt ? 'gator:' + Math.max(2, Math.min(3, Math.round(l.len))) : 'log:' + Math.max(2, Math.min(4, Math.round(l.len))), mx, y, .5 + b, 1, L ? PI : 0); }
        else if (l.kind === 'turtle') { const dd = divedown(l, i), ph = dive(l, i), u = Math.max(0, Math.min(1, 1 - ph)); for (let k = 0; k < Math.round(l.len); k++) { const tx0 = x + k * C + C / 2; put('turtle', tx0, y, dd ? -7 : .5 - u * 5 + Math.sin(T * 3 + k) * .5, dd ? .8 : 1 - u * .12, L ? PI : 0); if (ph < 1) put('splash', tx0, y, 1.5, .5 + (1 - ph) * .7); } }
        else { const kind = l.bike ? 'bike' : l.truck ? 'truck' : 'car', colr = l.col; put(kind + ':' + colr, mx, y, 0, 1, L ? PI : 0); if (night) { const hx = L ? x : x + w; put('beam', hx, y, 3, 1, L ? PI : 0); lamp(hx + (L ? -14 : 14), y, 14, '#ffe6a0', 1.6, 60); } }
      }
    }
    if (HS.snake) { const zx = (HS.snake.x + .7) * C; put('asp', zx, 6 * C + 14 + Math.sin(T * 5) * 1.5, 5, 1, HS.snake.dir < 0 ? PI : 0); }
    if (HS.alive || HS.dead > 0) {
      let fx = HS.hx, fy = HS.hy, t = 1; if (HS.hopT > 0) { t = 1 - HS.hopT / .12; fx = HS.hx + (HS.fx - HS.hx) * t; fy = HS.hy + (HS.fy - HS.hy) * t; }
      const cx = fx * C + C / 2, cy = fy * C + C / 2, up = HS.hopT > 0 ? Math.sin(t * PI) : 0, rot = { u: 0, r: PI / 2, d: PI, l: -PI / 2 }[HS.dir] || 0, base = HS.fy >= 1 && HS.fy <= 5 ? 9 : 5.5;
      if (!HS.alive) { const wet = HS.fy >= 1 && HS.fy <= 5, e = Math.max(0, 1 - HS.dead / .8); if (wet) { for (let k = 0; k < 3; k++) { const rr = e * 2.6 - k * .6; if (rr > 0) put('splash', cx, cy + k * .01, 2 + k, rr); } put('frog0', cx, cy, -8 * e, 1 - e * .5, rot + e * 6); } else { const o = put('frog1', cx, cy, 1, 1.15, rot); o.scale.z = .25; } }
      else { put(up > .1 ? 'frog1' : 'frog0', cx, cy, base + up * 20, 1 + up * .12, rot); }
      lamp(cx, cy, 34, night ? '#ffe9b0' : '#fff6d0', night ? 2.2 : .5, night ? 90 : 46);
    }
    if (HS.fly != null) put('fly', sx[HS.fly] * C + Math.sin(T * 5) * 4, C / 2 + Math.sin(T * 8) * 3, 18, 1, Math.sin(T * 3) * .6);
    /* time bar and the lane message stay on the flat layer */
    const H0 = 14 * C, tw = A.clamp(HS.time / HS.tmax, 0, 1) * W;
    c.fillStyle = 'rgba(8,10,8,.82)'; c.fillRect(0, H0, W, 8); c.fillStyle = HS.time < 8 ? '#ff5a3a' : '#ffc02a'; c.fillRect(0, H0 + 1.5, tw, 5);
    if (HS.msgT > 0) { plate(c, W / 2 - 72, H0 / 2 - 19, 144, 38); tx(c, HS.msg, W / 2, H0 / 2 + 6, 17, '#fff', 'center', 800); }
  }
};

/* ---------------- Chomper Maze: a walled toy garden that changes material each level ---------------- */
const T = 18, MC = 19, MR = 21;
const THEMES = [['#2f6e2a', '#b49a6c', 1], ['#a4503a', '#79726a', 0], ['#7a7266', '#c9a86a', 0], ['#cfe6f6', '#5f7c9e', 1], ['#96522c', '#38322e', 0], ['#6a4a2c', '#5c4224', 1]];
const WCOL = { '#ff4d4d': '#ff5a3a', '#ff9ad5': '#ff70c8', '#3ddcff': '#3ad8ff', '#ffb347': '#ffa832' };
const jaw = up => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 9.6, up ? 0 : -PI, up ? PI : 0, false); s.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 2.4, bevelSegments: 4, curveSegments: 22 }); const p = [[g, '#ffc31a', 'g']]; for (let i = 0; i < 4; i++) p.push([q.cone(1.3, 3.6, 2 + i * 2.3, up ? -.6 : .6, 5.5, 'y', 6).rotateZ(0), '#fffdf2', 'g']); if (up) p.push([q.sph(2.5, -1.5, 5, 8.6), '#fffdf2', 'g'], [q.sph(1.35, -.5, 5.2, 10.5), '#20130a', 'g'], [q.cyl(.7, .7, 5, -5, 4.6, 10, 'z'), '#b8862a', 'x'], [q.tor(2, .7, -5, 4.6, 13), '#d8a83a', 'x']); if (up) { } return M(p); };
const chomper = () => { const G = new THREE.Group(), u = jaw(true), d = jaw(false); u.name = 'u'; d.name = 'd'; G.add(u, d); return G; };
const wisp = col => {
  const G = M([[q.sph(8.2, 0, 1, 8, 1, 1.08, .9), col, 'a'], [q.cone(4.2, 10, 0, 1, 9, 'y'), col, 'e', 1.7], [q.sph(4.3, 0, -2, 7), col, 'e', 1.9], [q.sph(2.2, 0, -2, 9), '#fff6d0', 'e', 2.2], [q.cyl(6.4, 7.4, 3, 0, -7.4, 6), '#8a6a2a', 'x'], [q.cyl(3, 4, 2.6, 0, 10.6, 8), '#8a6a2a', 'x'], [q.tor(2.6, .8, 0, 13.4, 8), '#c9a24a', 'x']]);
  return G;
};
const eyes = fr => M([[q.sph(2.7, -3, 0, 0, 1, 1.2, .7), '#ffffff', 'g'], [q.sph(2.7, 3, 0, 0, 1, 1.2, .7), '#ffffff', 'g'], [q.sph(1.35, -3, 0, 2), fr ? '#2430b0' : '#180d18', 'g'], [q.sph(1.35, 3, 0, 2), fr ? '#2430b0' : '#180d18', 'g']]);
const fruit = k => M({
  cherry: [[q.sph(4.2, -3.4, -2, 4), '#c8102a', 'g'], [q.sph(4.2, 3.6, -3, 4), '#a80c22', 'g'], [q.tube([[-3, 0, 6], [0, 6, 8], [3, -1, 6]], .7), '#3d6a1a'], [q.sph(2.4, 2, 6.5, 8, 1.6, .8, .3), '#4a8a2a']],
  straw: [[q.cone(6.4, 12, 0, -1, 5, 'y').rotateZ(PI), '#e0203a', 'g'], [q.sph(3, 0, 5.4, 5, 1.7, .5, 1), '#3a8a2a']],
  orange: [[q.sph(6.6, 0, 0, 5), '#ff8c10'], [q.sph(2.2, 2, 6, 7, 1.6, .7, .4), '#3a8a2a'], [q.cyl(.8, .8, 2, 0, 6.8, 6), '#6a4a1a']],
  apple: [[q.sph(6.6, 0, 0, 5, 1.05, .98, 1), '#d81e28', 'g'], [q.cyl(.8, .8, 5, 0, 7.4, 6), '#6a4a1a'], [q.sph(2.2, 3.4, 8, 6, 1.6, .7, .3), '#3a8a2a']],
  grapes: [[q.sph(3, -3, 3, 4), '#6a2a9a', 'g'], [q.sph(3, 3, 3, 4), '#7a34aa', 'g'], [q.sph(3, 0, 3.6, 7), '#8a44ba', 'g'], [q.sph(3, -1.6, -1.6, 5), '#6a2a9a', 'g'], [q.sph(3, 2.2, -1.8, 4), '#7a34aa', 'g'], [q.sph(3, 0, -6, 4), '#6a2a9a', 'g'], [q.cyl(.8, .8, 4, 0, 7.4, 5), '#6a4a1a']],
  bell: [[q.sph(5.4, 0, 2, 5, 1, 1, .9), '#e8b830', 'x'], [q.cyl(5.4, 7, 6, 0, -1, 5), '#e8b830', 'x'], [q.sph(2, 0, -5.4, 5), '#a87a18', 'x'], [q.tor(2, .7, 0, 8, 5), '#e8b830', 'x']]
}[k]);
const mz = { dyn: null, pearls: null };
A3.games.chomp = {
  tilt: -.34,
  moodKey: () => (A.level - 1) % 6,
  mood: z => [
    { az: -.6, el: .72, sun: '#fff0d0', power: 2.4, env: .7, sky: { hor: '#d0e0c0' } },
    { az: .7, el: .55, sun: '#ffd2a0', power: 2.3, env: .6, sky: { top: '#40305a', mid: '#8a5a70', hor: '#e8a878' } },
    { az: -.2, el: .9, sun: '#fff6e0', power: 3, env: .65, sky: { hor: '#e8d8b0' }, film: { exposure: .92 } },
    { az: .5, el: .6, sun: '#dbe8ff', power: 2, env: .95, sky: { top: '#6a8ac0', mid: '#a8c0e0', hor: '#e8f0ff' }, film: { exposure: .9, bloom: .24, sat: 1.02 } },
    { az: -.9, el: .42, sun: '#ff9a50', power: 2.4, env: .45, sky: { top: '#1a1018', mid: '#402018', hor: '#a85020' }, film: { exposure: 1.1, bloom: .3 } },
    { az: -.4, el: .5, sun: '#c8a8ff', power: 1.5, env: .55, sky: { top: '#140c2a', mid: '#302050', hor: '#6a4a80' }, film: { exposure: 1.12, bloom: .34 } }][z],
  make(n) {
    const [k, a] = n.split(':');
    return { chomper, wisp: () => wisp(a), eyes: () => eyes(+a), fruit: () => fruit(a), pearl: () => M([[q.sph(2.6, 0, 0, 0), '#fff2cc', 'g']]), power: () => M([[q.sph(5, 0, 0, 0), '#ffb428', 'e', 2.2], [q.tor(7, .8, 0, 0, 0), '#ffe08a', 'e', 1.5]]) }[k];
  },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api; if (!CM.m || !CM.m.length) return;
    const X = window.__X || {}, z = (A.level - 1) % 6, th = THEMES[z], vh = MR * T, M_ = CM.m;
    const Zm = CM.zoomOff ? 1 : 1.55; let ox = 0, oy = 0; if (Zm > 1 && CM.pl) { const p = posOf(CM.pl); ox = Math.min(0, Math.max(W - W * Zm, W / 2 - (p[0] * T + T / 2) * Zm)); oy = Math.min(0, Math.max(vh - vh * Zm, vh / 2 - (p[1] * T + T / 2) * Zm)); }
    const Wl = (x, y) => y < 0 || y >= MR || x < 0 || x >= MC ? 1 : M_[y][x];
    const walls = stat('maze', A.level + A3.viewKey() + M_.map(r => r.join('')).join('').length, g => {
      const r = G3.rng(A.level * 31 + 7), body = [], cap = [];
      const fl = A3.surface(MC * T, MR * T, (k, cw, ch) => { k.fillStyle = th[1]; k.fillRect(0, 0, cw, ch); speck(k, cw, ch, [shadeHex(th[1], 1.18), shadeHex(th[1], .82), shadeHex(th[1], .92)], 2400, 1.5, 4, z + 3); k.strokeStyle = 'rgba(0,0,0,.16)'; k.lineWidth = 1.5; for (let i = 0; i <= MC; i++) { k.beginPath(); k.moveTo(i * cw / MC, 0); k.lineTo(i * cw / MC, ch); k.stroke(); } for (let j = 0; j <= MR; j++) { k.beginPath(); k.moveTo(0, j * ch / MR); k.lineTo(cw, j * ch / MR); k.stroke(); } }, { tw: 1024, th: 1024 });
      fl.position.set(MC * T / 2 - W / 2, H / 2 - MR * T / 2, 0); g.add(fl);
      for (let y = 0; y < MR; y++) for (let x = 0; x < MC; x++) if (M_[y][x]) {
        const l = Wl(x - 1, y) ? 0 : 2.4, t = Wl(x, y - 1) ? 0 : 2.4, rr = Wl(x + 1, y) ? 0 : 2.4, b = Wl(x, y + 1) ? 0 : 2.4, w = T - l - rr, h = T - t - b, cx = x * T + l + w / 2 - W / 2, cy = H / 2 - (y * T + t + h / 2), v = .88 + r() * .24;
        body.push([q.box(w + .4, h + .4, 9, cx, cy, 4.5, th[2] ? 3.4 : 1), shadeHex(th[0], v)]);
        if (z === 0) for (let i = 0; i < 3; i++) cap.push([q.sph(2.6 + r() * 2.2, cx + (r() - .5) * (w - 5), cy + (r() - .5) * (h - 5), 9, 1, 1, .8, 7), shadeHex(th[0], .9 + r() * .5)]);
        else if (z === 1) cap.push([q.box(w - 2, 2, 1, cx, cy + 3.4, 9.3, .3), '#d8c8b0'], [q.box(w - 2, 2, 1, cx, cy - 3.4, 9.3, .3), '#d8c8b0']);
        else if (z === 2) cap.push([q.sph(5 + r() * 3, cx + (r() - .5) * 4, cy + (r() - .5) * 4, 8, 1, 1, .6, 6), shadeHex(th[0], .8 + r() * .5)]);
        else if (z === 3) cap.push([q.box(w - 1, h - 1, 3, cx, cy, 10, 1.6), '#f6fbff', 'g']);
        else if (z === 4) { for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) if (Math.abs(dx) < w / 2 && Math.abs(dy) < h / 2) cap.push([q.sph(1.3, cx + dx, cy + dy, 9.4, 1, 1, 1, 6), '#c8a070', 'x']); }
        else cap.push([q.cyl(Math.min(w, h) / 2 - 1.5, Math.min(w, h) / 2 - 1, 2.4, cx, cy, 10, 'z', 12), '#c89a66'], [q.tor(3, .5, cx, cy, 11.3), '#8a6236']);
      }
      g.add(M(body)); if (cap.length) g.add(M(cap));
      const rim = shadeHex(th[0], .6), out = [[q.box(MC * T + 16, 8, 12, MC * T / 2 - W / 2, H / 2 + 4, 6, 2), rim], [q.box(MC * T + 16, 8, 12, MC * T / 2 - W / 2, H / 2 - vh - 4, 6, 2), rim], [q.box(8, vh, 12, -W / 2 - 4, H / 2 - vh / 2, 6, 2), rim], [q.box(8, vh, 12, W / 2 + 4, H / 2 - vh / 2, 6, 2), rim]]; g.add(M(out));
      const S = A3.scenery; for (let i = 0; i < 60; i++) { const o = i % 3 ? S.bush(shadeHex(th[0], 1.1)) : z === 3 || z === 4 ? S.rock(shadeHex(th[0], .9)) : S.tree(shadeHex(th[0], 1)); o.position.set((i % 2 ? -1 : 1) * (W / 2 + 26 + r() * 150), (r() - .5) * H * 1.2, 0); o.scale.setScalar(.7 + r() * .6); g.add(o); }
    });
    const floorAll = stat('yard', z + A3.viewKey(), g => { const gr = ground(k => { k.fillStyle = shadeHex(th[1], .42); k.fillRect(-900, -900, 2200, 2200); speck(k, A3.view.x1 * 2 + W, H * 1.4, [shadeHex(th[1], .55), shadeHex(th[1], .34)], 900, 2, 6, 5); }, { z: -1 }); g.add(gr); });
    if (!mz.dyn) { mz.dyn = new THREE.Group(); mz.dyn.name = 'dyn'; api.scene.add(mz.dyn); }
    for (const o of [walls, mz.dyn]) { o.scale.set(Zm, Zm, Zm); o.position.set(ox + Zm * W / 2 - W / 2, H / 2 - oy - Zm * H / 2, 0); }
    api.parent(mz.dyn);
    const t = A.t;
    for (const k in CM.d || {}) { const xy = k.split(','), px = +xy[0] * T + T / 2, py = +xy[1] * T + T / 2; if (CM.d[k] === 1) put('pearl', px, py, 3.4); else put('power', px, py, 8 + Math.sin(t * 6) * 1.5, .85 + .15 * Math.sin(t * 6)); }
    if (CM.fruit) { const fn = { '🍒': 'cherry', '🍓': 'straw', '🍊': 'orange', '🍎': 'apple', '🍇': 'grapes', '🔔': 'bell' }[CM.fruit.e] || 'apple'; put('fruit:' + fn, 9 * T + T / 2, 15 * T + T / 2, 3 + Math.sin(t * 4) * 2); }
    (CM.gh || []).forEach((g, i) => {
      const p = posOf(g), x = p[0] * T + T / 2, y = p[1] * T + T / 2 + Math.sin(t * 5 + i * 2) * .8, frt = CM.pw && !g.dead, fl = frt && CM.pw < 2 && Math.floor(t * 6) % 2, colr = frt ? (fl ? '#f4f6ff' : '#2c46e0') : WCOL[g.col] || '#ff5a3a', dx = g.d === 1 ? 1.3 : g.d === 3 ? -1.3 : 0, dy = g.d === 0 ? -1 : g.d === 2 ? 1 : 0;
      if (!g.dead) { put('wisp:' + colr, x + Math.sin(t * 9 + i) * .4, y - 2, 3 + Math.sin(t * 4 + i) * 1.5); const s = api.W2(ox + x * Zm, oy + y * Zm); lamp(ox + x * Zm, oy + y * Zm, 24, colr, frt ? .7 : 1.4, 46); }
      put('eyes:' + (frt ? 1 : 0), x + dx, y - 3 + dy, g.dead ? 10 : 19);
    });
    if (CM.pl) {
      const E = CM.pl, p = posOf(E), x = p[0] * T + T / 2, y = p[1] * T + T / 2, mo = (Math.sin(E.mouth || 0) + 1) / 2, face = E.face === undefined ? 1 : E.face, rt = [-PI / 2, 0, PI / 2, PI][face];
      const o = put('chomper', x, y, 3, 1, rt); if (face === 3) o.scale.y = -1; o.getObjectByName('u').rotation.z = .06 + mo * .6; o.getObjectByName('d').rotation.z = -.06 - mo * .6;
      lamp(ox + x * Zm, oy + y * Zm, 30, '#ffd84a', CM.pw > 0 ? 2.2 + Math.sin(t * 10) * .5 : .9, CM.pw > 0 ? 80 : 48);
    }
    api.parent(null);
    for (const q_ of CM.pop) tx(c, q_.s, ox + (q_.x * T + T / 2) * Zm, oy + q_.y * T * Zm, 10 * Zm, '#ffe08a', 'center', 800);
    if (CM.ready > 0) tx(c, 'READY!', ox + (9 * T + T / 2) * Zm, oy + (11 * T + T) * Zm, 15 * Zm, '#ffd23a', 'center', 800);
    c.fillStyle = '#17110c'; c.fillRect(0, vh, W, H - vh); c.fillStyle = '#c9a24a'; c.fillRect(0, vh, W, 1);
    for (let l = 0; l < Math.max(0, A.lives - 1); l++) { c.fillStyle = '#ffc31a'; c.beginPath(); c.moveTo(14 + l * 18, vh + 11); c.arc(14 + l * 18, vh + 11, 7, .5, TAU - .5); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(6, H - 4.5, W - 12, 3); c.fillStyle = '#ffc83a'; c.fillRect(6, H - 4.5, Math.max(.1, (W - 12) * (1 - CM.dots / (X.tot || 1))), 3);
  }
};

/* ---------------- Snake Feast: a clay snake in a walled garden, forest floor or desert ---------------- */
const CS = 19, SC = 16, SR = 22;
const apple = (c, k = 'g') => M([[q.sph(8, 0, 0, 7, 1.04, .96, 1), c, k], [q.cyl(.9, .9, 6, 0, 1, 15.5, 'z'), '#6a4a1a'], [q.sph(3, 3.6, 2, 16, 1.7, .8, .35), '#4a9a2a', 'g']]);
const sn = { a: null, b: null };
A3.games.snake = {
  tilt: -.4,
  moodKey: () => Math.floor((A.level - 1) / 8) % 3,
  mood: z => [{ az: -.6, el: .66, sun: '#fff2d8', power: 2.6, env: .75 }, { az: .6, el: .5, sun: '#ffd8a0', power: 2.2, env: .5, film: { exposure: 1.08 }, sky: { top: '#2a3018', mid: '#4a4a28', hor: '#8a7a40' } }, { az: -.15, el: .95, sun: '#fff4d0', power: 3.1, env: .6, film: { exposure: .9 }, sky: { top: '#4a90d8', hor: '#f0d8a0' } }][z],
  make(n) {
    return { food: () => apple('#d8202e'), gold: () => apple('#ffc02a', 'x'), pois: () => M([[q.cyl(3.4, 4.4, 8, 0, 0, 4, 'z'), '#e8dcc0'], [q.sph(9, 0, 0, 10, 1, 1, .6), '#7a2aa0', 'g'], [q.sph(1.8, 3, 3, 15), '#e8f0a0', 'e', 1.2], [q.sph(1.4, -4, -1, 14), '#e8f0a0', 'e', 1.2], [q.sph(1.2, 2, -5, 13.6), '#e8f0a0', 'e', 1.2]]),
      stone: () => M([[q.sph(10.4, 0, 0, 3, 1, 1, .8, 7), '#8d877a'], [q.sph(4.5, 3, 3, 9, 1, 1, .6, 6), '#a8a294'], [q.sph(3, -5, -3, 8, 1, 1, .6, 6), '#6f8a3a']]),
      scorp: () => { const p = [[q.sph(5.5, 0, 0, 4.5, 1.3, 1, .7), '#8a2a10', 'g'], [q.sph(4, 7, 0, 4.5), '#a03414', 'g'], [q.tube([[-6, 0, 4], [-13, 0, 6], [-13, 0, 15], [-6, 0, 17]], 1.8), '#8a2a10', 'g'], [q.cone(2, 5, -3.5, 0, 16.5, 'x'), '#e8c040', 'g']]; for (const s of [-1, 1]) { p.push([q.tube([[7, s * 3, 4], [12, s * 8, 4], [15, s * 5, 4]], 1.4), '#a03414', 'g'], [q.sph(3, 16, s * 4.4, 4, 1.3, .9, .7), '#c0441c', 'g']); for (let i = 0; i < 3; i++) p.push([q.tube([[3 - i * 4, s * 4, 4], [3 - i * 4.5, s * 9, 6], [2 - i * 5, s * 11, .5]], .8), '#6a200c']); } return M(p); },
      head: () => { const g = '#3f9a32', p = [[q.sph(9.6, 2, 0, 0, 1.25, 1, .82), g, 'g'], [q.sph(6, 9, 0, -1.5, 1.2, 1, .7), '#57b042', 'g']]; for (const s of [-1, 1]) p.push([q.sph(3.6, 4, s * 5.6, 5.4), '#fff6c0', 'g'], [q.sph(1.9, 5, s * 6.2, 8.2, .6, 1, 1), '#141008', 'g'], [q.sph(1, 15, s * 2.6, 2.4), '#1c3a12'], [q.tube([[18, 0, -1], [22, 0, -1], [26, s * 2.6, -1]], .55), '#e0304a']); return M(p); } }[n];
  },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, z = Math.floor((A.level - 1) / 8) % 3;
    stat('field', A.level + ':' + SK.wrapE + A3.viewKey(), g => {
      const r = G3.rng(A.level + 3), base = [['#55872c', '#679a36', '#487522'], ['#5a4020', '#7a5a2a', '#44602a'], ['#d0a85c', '#e2bc74', '#b89048']][z];
      g.add(ground((k, b) => { k.fillStyle = base[0]; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); const rr = G3.rng(A.level + 5); for (let i = 0; i < 2600; i++) { k.fillStyle = base[1 + (rr() < .5 ? 0 : 1)]; const x = b.x0 + rr() * (b.x1 - b.x0), y = b.y0 + rr() * (b.y1 - b.y0); k.beginPath(); k.ellipse(x, y, 1 + rr() * 3.5, .8 + rr() * 2, rr() * 3, 0, TAU); k.fill(); } k.fillStyle = 'rgba(0,0,0,.09)'; for (let y = 0; y < SR; y++) for (let x = 0; x < SC; x++) if ((x + y) % 2 === 0) k.fillRect(x * CS, y * CS, CS, CS); }));
      const fence = SK.wrapE ? ['#9a9484', 3] : ['#8a5a30', 11];
      for (let x = -CS / 2; x <= W; x += CS) for (const y of [-6, H + 6]) g.add(slab(x + 1, y - 4, CS - 2, 8, 0, fence[1] + r() * 2, fence[0], 'm', 2));
      for (let y = 0; y < H; y += CS) for (const x of [-6, W + 6]) g.add(slab(x - 4, y + 1, 8, CS - 2, 0, fence[1] + r() * 2, fence[0], 'm', 2));
      const S = A3.scenery, leaf = ['#3f7a2e', '#8a6a20', '#7a8a4a'][z];
      for (let i = 0; i < 90; i++) { const side = i % 2 ? -1 : 1, o = z === 2 ? (i % 4 ? S.rock('#c0985c') : M([[q.cyl(4.5, 5, 30, 0, 0, 15, 'z', 10), '#4a8a44'], [q.tube([[0, 0, 14], [10, 0, 15], [10, 0, 26]], 3), '#4a8a44'], [q.sph(4.5, 0, 0, 30), '#4a8a44']])) : i % 3 ? S.bush(leaf) : S.tree(leaf); o.position.set(side * (W / 2 + 26 + r() * 170), (r() - .5) * (H + 120), 0); o.scale.setScalar(.6 + r() * .7); g.add(o); }
    });
    for (const w of SK.walls) put('stone', w[0] * CS + CS / 2, w[1] * CS + CS / 2, 0, 1, ((w[0] * 7 + w[1] * 3) % 4) * PI / 2);
    const item = (n, p, lift) => put(n, p[0] * CS + CS / 2, p[1] * CS + CS / 2, lift + Math.sin(A.t * 4 + p[0]) * 1.6, 1, Math.sin(A.t + p[1]) * .2);
    if (SK.food) { item('food', SK.food, 1); lamp(SK.food[0] * CS + CS / 2, SK.food[1] * CS + CS / 2, 28, '#ff7050', .7, 44); }
    if (SK.gold && !(SK.gold.t < 2 && Math.floor(A.t * 8) % 2)) { item('gold', SK.gold, 2); lamp(SK.gold[0] * CS + CS / 2, SK.gold[1] * CS + CS / 2, 26, '#ffc02a', 2.4, 70); }
    if (SK.pois) item('pois', SK.pois, 0);
    if (SK.mover) put('scorp', SK.mover.x * CS + CS / 2, SK.mover.y * CS + CS / 2, 0, 1, SK.mover.dx < 0 ? PI : 0);
    /* the body glides between squares */
    if (!sn.a) { sn.a = swarm(q.sph(7.4, 0, 0, 0, 1, 1, .9, 14), '#2f8a2a', 'g', 1400); sn.b = swarm(q.sph(7.4, 0, 0, 0, 1, 1, .9, 14), '#c8bc4a', 'g', 500); api.scene.add(sn.a, sn.b); }
    sn.a.begin(); sn.b.begin();
    const B = SK.body, n = B.length, f = A.state === 'play' && A.ready <= 0 ? Math.min(1, SK.t / SK.step) : 1, pt = [], near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) <= 1;
    for (let i = 0; i < n; i++) { const a = B[i], b = B[Math.min(n - 1, i + 1)]; let k = i === n - 1 ? 1 : f; if (!near(a, b)) k = 1; pt.push([(b[0] + (a[0] - b[0]) * k) * CS + CS / 2, (b[1] + (a[1] - b[1]) * k) * CS + CS / 2]); }
    let cnt = 0;
    for (let i = 0; i < n - 1; i++) { const a = pt[i], b = pt[i + 1]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > CS * 1.9) continue; for (let j = 0; j < 4; j++) { const u = j / 4, along = (i + u) / Math.max(1, n - 1), sc = along > .75 ? 1 - (along - .75) * 2.4 : 1; (cnt++ % 9 === 4 ? sn.b : sn.a).add1(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 6.5 * sc, sc); } }
    if (n > 1) sn.a.add1(pt[n - 1][0], pt[n - 1][1], 3, .4);
    const ang = Math.atan2(SK.dir[1], SK.dir[0]); if (n) { put('head', pt[0][0] + Math.cos(ang) * 2, pt[0][1] + Math.sin(ang) * 2, 8.5, 1, ang); lamp(pt[0][0], pt[0][1], 36, '#f0ffd0', .6, 56); }
  }
};
})();
/* Star Invaders, Rock Blaster and Sky Guard as tin-toy dioramas. Produced by Jack Orville Rose Jr. */
(function () {
'use strict';
const A3 = window.A3; if (!A3) return;
const { geo: q, model: M, ground, speck, swarm, THREE, G3, N, tx, plate } = A3;
const PI = Math.PI, TAU = PI * 2;

/* bursts: a hot core, a ring and tumbling sparks */
const burst = () => { const G = new THREE.Group(), core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(2.2), transparent: true, depthWrite: false, toneMapped: false })), halo = N.halo('#ff8a30', 1, 1.4), bits = M(Array.from({ length: 14 }, (_, i) => [q.box(.12, .12, .12, Math.cos(i * 2.4) * (1 + (i % 3) * .25), Math.sin(i * 2.4) * (1 + (i % 4) * .2), ((i % 5) - 2) * .3, .02), i % 2 ? '#ffb040' : '#8a8f99', i % 2 ? 'e' : 'x'])); core.name = 'c'; halo.name = 'h'; bits.name = 'b'; G.add(core, halo, bits); return G; };
const setBurst = (o, p, size) => { const c = o.getObjectByName('c'), h = o.getObjectByName('h'), b = o.getObjectByName('b'); c.scale.setScalar(size * (.25 + p * .35)); c.material.opacity = Math.max(0, 1 - p * 1.6); h.scale.setScalar(size * (1.2 + p)); h.material.opacity = Math.max(0, 1 - p); b.scale.setScalar(size * (.3 + p * .8)); b.rotation.set(p * 2, p * 3, p); };
/* a soft dot of light */
const dot = (c, s, k = 1.6) => () => N.halo(c, s, k);
const bolt = (c, l, r = 2) => () => { const g = M([[q.sph(r, 0, 0, 0, 1, l / r / 2, 1), '#ffffff', 'e', 2.4], [q.sph(r * 1.7, 0, 0, 0, 1, l / r / 2.6, 1), c, 'a']]); g.add(N.halo(c, l * 1.6, 1.1)); return g; };
const PUC = { rapid: '#ffc832', spread: '#3aa8ff', shield: '#40e890', life: '#ff5070', R: '#ffc832', S: '#3aa8ff' };
const token = c => M([[q.tor(9, 1.8, 0, 0, 0), '#d8b060', 'x'], [q.sph(7.4, 0, 0, 0, 1, 1, .6), c, 'g'], [q.sph(3, -2, 2.5, 4.2, 1, 1, .4), '#ffffff', 'e', 1.3]]);
const stars = (n, seed, spread) => { const m = swarm(q.sph(1.1, 0, 0, 0, 1, 1, 1, 6), '#cfe0ff', 'e', n); const r = G3.rng(seed); const list = Array.from({ length: n }, () => [r(), r(), -60 - r() * spread, .4 + r() * r() * 1.4, r() * TAU]); m.draw = (W, H, t) => { m.begin(); const v = A3.view; for (const s of list) m.add1(v.x0 + W / 2 - 60 + s[0] * (v.x1 - v.x0 + 120), H / 2 - v.y1 - 60 + s[1] * (v.y1 - v.y0 + 120), s[2], s[3] * (.8 + .25 * Math.sin(t * 2 + s[4]))); }; return m; };
const sky = (k, stops, blobs, seed) => { k.save(); const b = k.canvas, m = k.getTransform(); k.setTransform(1, 0, 0, 1, 0, 0); const g = k.createLinearGradient(0, 0, 0, b.height); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); k.fillStyle = g; k.fillRect(0, 0, b.width, b.height); const r = G3.rng(seed); for (let i = 0; i < 46; i++) { const x = r() * b.width, y = r() * b.height, rad = 40 + r() * r() * 260, q_ = k.createRadialGradient(x, y, 0, x, y, rad); q_.addColorStop(0, blobs[i % blobs.length]); q_.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = q_; k.fillRect(x - rad, y - rad, rad * 2, rad * 2); } k.restore(); };

/* ---------------- Star Invaders ---------------- */
const alien = (t, f) => {
  const col = ['#38b868', '#c84ad0', '#e8a020'][t], d = '#1a1420', p = [];
  if (t === 0) { p.push([q.sph(11, 0, 1, 0, 1.2, .85, .8), col, 'x'], [q.sph(3, -4.6, 2, 8.4), '#fff7d0', 'e', 1.8], [q.sph(3, 4.6, 2, 8.4), '#fff7d0', 'e', 1.8], [q.cyl(.8, .8, 7, -5, 11, 0), '#c8ccd4', 'x'], [q.sph(2, -5, 15, 0), '#ff5a40', 'e', 1.6], [q.cyl(.8, .8, 7, 5, 11, 0), '#c8ccd4', 'x'], [q.sph(2, 5, 15, 0), '#ff5a40', 'e', 1.6]); for (const s of [-1, 1]) p.push([q.tube([[s * 6, -6, 0], [s * (f ? 12 : 9), -10, 2], [s * (f ? 8 : 13), -14, 0]], 1.8), col, 'x']); }
  else if (t === 1) { p.push([q.box(21, 15, 13, 0, 0, 0, 5), col, 'x'], [q.box(15, 7, 2, 0, 2, 7, 1), d, 'g'], [q.sph(2.4, -3.6, 2, 8), '#60ffe0', 'e', 2], [q.sph(2.4, 3.6, 2, 8), '#60ffe0', 'e', 2], [q.cyl(1, 1, 6, 0, 10, 0), '#c8ccd4', 'x'], [q.tor(3, 1, 0, 13, 0), '#d8b060', 'x']); for (const s of [-1, 1]) p.push([q.box(4, f ? 12 : 7, 6, s * 13, f ? 2 : -2, 0, 1.6), col, 'x'], [q.box(5, 6, 8, s * 5, -10, 0, 2), '#8a2a90', 'x']); }
  else { p.push([q.sph(9, 0, 3, 0, 1.25, .9, .9), col, 'x'], [q.sph(5.6, 0, 3, 6, 1.2, 1, .7), '#fff1c8', 'g'], [q.sph(2.8, 0, 3, 9.4), d, 'g'], [q.sph(1, 1, 4, 12), '#ffffff', 'e', 2]); for (let i = -2; i <= 2; i++) p.push([q.tube([[i * 4.6, -3, 0], [i * 5.4 + (f ? 2 : -2), -9, 1], [i * 5 + (f ? -1 : 2), -13, 0]], 1.3), col, 'x']); }
  return M(p);
};
const rocket = () => M([[q.sph(9, 0, 2, 0, .82, 1.75, .82), '#e8e4da', 'x'], [q.cone(7.2, 12, 0, 20, 0), '#d8342a', 'g'], [q.tor(6.6, 1.4, 0, 0, 0).rotateX(PI / 2).translate(0, -3, 0), '#d8a83a', 'x'], [q.sph(3.8, 0, 6, 6.4), '#7ad0ff', 'g'], [q.tor(4, .9, 0, 6, 7.6), '#d8a83a', 'x'], [q.poly([[5, 2], [19, -14], [17, -17], [5, -11]], 2.5, .8).translate(0, 0, -1.2), '#d8342a', 'g'], [q.poly([[-5, 2], [-19, -14], [-17, -17], [-5, -11]], 2.5, .8).translate(0, 0, -1.2), '#d8342a', 'g'], [q.cyl(4.4, 5.6, 5, 0, -15, 0), '#5a5e66', 'x']]);
const saucer = (r, c) => { const p = [[q.sph(r, 0, 0, 0, 1, .3, 1, 28), '#9aa4b4', 'x'], [q.sph(r * .5, 0, r * .16, 0, 1, .85, 1), c, 'a'], [q.sph(r * .22, 0, r * .18, 0), '#90ff90', 'e', 1.5], [q.sph(r * .72, 0, -r * .1, 0, 1, .28, 1), '#5a6276', 'x']]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.push([q.sph(r * .07, Math.cos(a) * r * .93, -r * .05, Math.sin(a) * r * .93), i % 2 ? '#ffd040' : '#ff5ad0', 'e', 2]); } return M(p); };
let inv = {};
A3.games.invade = {
  tilt: .06, moodKey: () => Math.floor((A.level - 1) / 10) % 2,
  mood: z => ({ az: -.55, el: .5, sun: z ? '#ffd8c0' : '#d8e4ff', power: 2.3, env: 1.1, sky: z ? { top: '#2a1030', mid: '#50204a', hor: '#c05a40', low: '#301018', glow: '#ff9050' } : { top: '#101c48', mid: '#24387a', hor: '#5a78c0', low: '#101830', glow: '#80b0ff' }, film: { exposure: 1.05, bloom: .36, sat: 1.14, ao: .6 } }),
  make(n) {
    const [k, a, b] = n.split(':');
    return { al: () => alien(+a, +b), rocket, ufo: () => saucer(19, '#ff70d0'), boss: () => { const g = saucer(56, '#b060ff'), e = M([[q.sph(6, -15, 14, 20), '#ff3040', 'e', 2.4], [q.sph(6, 15, 14, 20), '#ff3040', 'e', 2.4], [q.cone(5, 16, -30, 26, 0), '#d8a83a', 'x'], [q.cone(5, 16, 30, 26, 0), '#d8a83a', 'x'], [q.box(24, 4, 6, 0, -2, 30, 1.5), '#201828', 'g']]); g.add(e); return g; },
      ring: () => M([[q.tor(17, 1.2, 0, 0, 0), '#7ac8ff', 'e', 1.3]]), bul: bolt('#3aa8ff', 14, 2), ab: bolt('#ff5a20', 11, 2.6), burst, flame: dot('#60c0ff', 15), pu: () => token(PUC[a]), shield: () => M([[q.sph(28, 0, 0, 0), '#60ffd0', 'a']]) }[k];
  },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, z = Math.floor((A.level - 1) / 10) % 2, T = A.t, s = IS.ship;
    stat('bg', z + A3.viewKey(), g => {
      g.add(ground(k => sky(k, z ? ['#150820', '#3a1038', '#80302c'] : ['#04081c', '#0e1c48', '#28447a'], z ? ['rgba(255,110,60,.16)', 'rgba(190,60,160,.14)'] : ['rgba(80,140,255,.16)', 'rgba(130,70,200,.14)', 'rgba(40,200,200,.08)'], 5 + z), { z: -140, rough: 1 }));
      const planet = new THREE.Mesh(new THREE.SphereGeometry(520, 72, 48), G3.plain(z ? '#8a3a30' : '#2a5a9a', { rough: .9 })); planet.position.set(0, -H / 2 - 462, -60); planet.receiveShadow = true; g.add(planet);
      const r = G3.rng(31 + z), bits = []; for (let i = 0; i < 70; i++) { const x = (r() - .5) * W * 2.4, dy = Math.sqrt(Math.max(0, 520 * 520 - x * x)) - 462; bits.push([q.sph(4 + r() * 12, x, -H / 2 + dy - 8 - r() * 14, -60 + 30 + r() * 20, 1.6, .55, 1, 10), z ? '#6a2a2a' : (r() < .5 ? '#3f8a58' : '#1f4a80')]); } g.add(M(bits));
      const mo = M([[q.sph(30, 0, 0, 0), '#cfd6e6'], [q.sph(8, -8, 8, 24, 1, 1, .4), '#aab2c6'], [q.sph(5, 12, -6, 26, 1, 1, .4), '#aab2c6'], [q.tor(46, 2.4, 0, 0, 0).rotateX(1.2), '#d8b070', 'x']]); mo.position.set(W * .42, H * .38, -110); g.add(mo);
      const st_ = stars(150, 3, 60); g.add(st_); inv.stars = st_; if (!inv.brick) { inv.brick = swarm(q.box(7.6, 7.6, 14, 0, 0, 0, 1.4), '#e8784a', 'm', 400); } api.scene.add(inv.brick);
    });
    inv.stars.draw(W, H, T);
    const f = Math.floor(T * 2) % 2;
    for (const a of IS.al) { if (!a.alive) continue; const y = a.y + 7 + Math.sin(T * 3 + a.x * .05) * .8; const o = put('al:' + a.t % 3 + ':' + f, a.x + 12, y, 4, 1.02); o.rotation.y = Math.sin(T * 1.6 + a.x * .03) * .18; if (a.hp > 1) put('ring', a.x + 12, y, 4); }
    for (const d of IS.div) { const o = put('al:' + d.t % 3 + ':' + (Math.floor(T * 8) % 2), d.x + 12, d.y + 7, 14, 1.08, Math.sin(d.ph * 5) * .35); o.rotation.y = d.ph * 3; lamp(d.x + 12, d.y - 4, 24, '#ff8a3a', 1.6, 50); }
    if (IS.boss) { const B = IS.boss, bx = B.x + B.w / 2, by = B.y + B.h / 2; const o = put('boss', bx, by + 4 + Math.sin(T * 2) * 2, 6); o.rotation.x = .28; o.rotation.z = Math.sin(T * 1.3) * .05; lamp(bx, by + 20, 30, '#b04aff', 2.6 + Math.sin(T * 4), 130); plate(c, B.x - 4, B.y - 20, B.w + 8, 8); c.fillStyle = '#ff4a4a'; c.fillRect(B.x - 2, B.y - 18, (B.w + 4) * Math.max(0, B.hp / B.max), 4); }
    if (IS.ufo) { const o = put('ufo', IS.ufo.x + 15, 23 + Math.sin(T * 6), 8); o.rotation.x = .3; o.rotation.y = T * 3; lamp(IS.ufo.x + 15, 30, 26, '#ff5ad0', 1.8, 60); }
    inv.brick.begin(); for (const h of IS.shields) inv.brick.add1(h.x + 4, h.y + 4, h.hp < 2 ? -3 : h.hp < 3 ? 0 : 3, h.hp < 2 ? .72 : h.hp < 3 ? .88 : 1, h.hp < 3 ? ((h.x * 7 + h.y) % 5 - 2) * .14 : 0);
    for (const b of IS.bul) { put('bul', b.x, b.y + 4, 8); lamp(b.x, b.y + 4, 16, '#4ab8ff', 1.2, 36); }
    for (const b of IS.ab) { put('ab', b.x, b.y + 4, 8); lamp(b.x, b.y + 4, 16, '#ff5a2a', 1.2, 36); }
    if (!(s.inv > 0 && Math.floor(T * 14) % 2)) {
      const lean = Math.max(-.22, Math.min(.22, (s.tx - s.x) * .012)), o = put('rocket', s.x, H - 40, 8, 1.06, lean); o.rotation.y = lean * 2;
      const fl = .8 + .3 * Math.sin(T * 40); put('flame', s.x, H - 17, 6, fl); lamp(s.x, H - 18, 22, '#5ac0ff', 1.6 * fl, 56); lamp(s.x - 30, H - 70, 50, '#fff0d8', .8, 100);
    }
    if (IS.buff.shield) put('shield', s.x, H - 40, 8, 1 + Math.sin(T * 9) * .03);
    for (const u of IS.pu) { const o = put('pu:' + u.k, u.x, u.y, 8); o.rotation.y = T * 3; tx(c, { rapid: 'R', spread: 'S', shield: '🛡', life: '+' }[u.k], u.x, u.y + 4, 11, '#fff'); }
    for (const e of IS.exp) { setBurst(put('burst', e.x, e.y, 14), Math.min(.99, Math.max(0, 1 - e.t / .4)), 24); lamp(e.x, e.y, 30, '#ff9a3a', e.t * 8, 90); }
  }
};

/* ---------------- Rock Blaster ---------------- */
const tinShip = () => M([[q.poly([[18, 0], [-13, 12], [-7, 0], [-13, -12]], 5, 2).translate(0, 0, -2), '#d8dce4', 'x'], [q.sph(5, 1, 0, 5, 1.5, 1, .8), '#4ac0ff', 'g'], [q.box(9, 3, 3, -5, 10, 1, 1), '#d8342a', 'g'], [q.box(9, 3, 3, -5, -10, 1, 1), '#d8342a', 'g'], [q.cyl(3, 4, 5, -10, 0, 1, 'x'), '#5a5e66', 'x']]);
const rockMesh = v => { const g = N.rockGeo(v * 7 + 3, 4, .9, .5); const m = new THREE.Mesh(g, G3.plain(['#9a8878', '#87807c', '#a0765a'][v % 3], { rough: .92 })); m.castShadow = m.receiveShadow = true; const G = new THREE.Group(); G.add(m); return G; };
let rk = {};
A3.games.rocks = {
  tilt: .05,
  mood: () => ({ az: -.8, el: .45, sun: '#ffe4c0', power: 3, env: .7, sky: { top: '#161240', mid: '#2a2460', hor: '#6a4a90', low: '#100c28', glow: '#c080ff' }, film: { exposure: 1.02, bloom: .34, sat: 1.1, ao: .7 } }),
  make(n) {
    const [k, a] = n.split(':');
    return { ship: tinShip, rock: () => rockMesh(+a), bul: bolt('#4af090', 6, 2), ub: bolt('#ff4a2a', 7, 2.8), ufo: () => saucer(18, '#ff70d0'), flame: dot('#ff9a30', 14), pu: () => token(PUC[a]), shield: () => M([[q.sph(22, 0, 0, 0), '#70c8ff', 'a']]), glow: () => M([[q.tor(1, .05, 0, 0, 0), '#ffb52a', 'e', 2]]) }[k];
  },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, T = A.t, s = RK.ship;
    stat('bg', A3.viewKey(), g => {
      g.add(ground(k => sky(k, ['#070618', '#151040', '#2a1850'], ['rgba(150,90,230,.17)', 'rgba(60,120,230,.13)', 'rgba(230,90,120,.08)'], 12), { z: -150 }));
      const st_ = stars(170, 8, 70); g.add(st_); rk.stars = st_;
      const pl = M([[q.sph(62, 0, 0, 0), '#c8704a'], [q.sph(60, -4, 4, 6, 1, .24, 1), '#e8a870'], [q.tor(94, 5, 0, 0, 0).rotateX(1.25).rotateZ(.3), '#d8c090', 'm']]); pl.position.set(-W * .48, -H * .3, -125); g.add(pl);
    });
    rk.stars.draw(W, H, T);
    RK.rocks.forEach((r, i) => { const v = r.vs.length % 3, o = put('rock:' + v, r.x, r.y, 0, r.r * 1.08); o.rotation.set(r.a * .7 + v, r.a * .9, r.a); if (r.hp > 1) lamp(r.x, r.y, r.r + 8, '#ffb52a', 1.4, r.r * 3); });
    for (const b of RK.bul) { put('bul', b.x, b.y, 4); lamp(b.x, b.y, 12, '#5af0a0', 1, 36); }
    for (const b of RK.ub) { put('ub', b.x, b.y, 4); lamp(b.x, b.y, 12, '#ff4a2a', 1.2, 40); }
    if (RK.ufo) { const o = put('ufo', RK.ufo.x, RK.ufo.y, 4); o.rotation.x = .5; o.rotation.y = T * 3; lamp(RK.ufo.x, RK.ufo.y + 6, 24, '#ff5ad0', 2, 60); }
    for (const u of RK.pu) { const o = put('pu:' + u.k, u.x, u.y, 4); o.rotation.y = T * 3; tx(c, u.k, u.x, u.y + 4, 11, '#fff'); }
    if (!(s.inv > 0 && Math.floor(T * 12) % 2)) {
      const o = put('ship', s.x, s.y, 4, 1.04, s.a); o.rotation.x = Math.sin(T * 2) * .12;
      if (A.inp.b) { const fl = .8 + Math.random() * .5; put('flame', s.x - Math.cos(s.a) * 16, s.y - Math.sin(s.a) * 16, 4, fl); lamp(s.x - Math.cos(s.a) * 18, s.y - Math.sin(s.a) * 18, 14, '#ff8a2a', 2 * fl, 50); }
      lamp(s.x - 24, s.y - 24, 40, '#fff4e0', .9, 80);
    }
    if (RK.shield > 0) put('shield', s.x, s.y, 4, 1 + Math.sin(T * 12) * .04);
    if (RK.rapid > 0) { c.fillStyle = '#ffd166'; c.fillRect(0, H - 3, W * RK.rapid / 9, 3); }
  }
};

/* ---------------- Sky Guard: a toy town at night ---------------- */
const house = (x, y, w, h, wall, roof, seed) => { const r = G3.rng(seed), p = [[q.box(w, h, 9, x, y + h / 2, 0, .8), wall], [q.poly([[-w / 2 - 1.4, 0], [0, w * .55], [w / 2 + 1.4, 0]], 11, .6).translate(x, y + h, -5.5), roof, 'g']]; for (let j = 0; j < Math.floor(h / 7); j++) for (let i = 0; i < 2; i++) if (r() < .85) p.push([q.box(2.4, 3.2, .8, x - w * .2 + i * w * .4, y + 4 + j * 7, 5, .2), r() < .7 ? '#ffd46a' : '#ffefc0', 'e', 1.3]); return p; };
const town = v => { const cols = [['#c8b49a', '#b8442e'], ['#a8b8c0', '#3a5a8a'], ['#d8c090', '#4a7a4a']], p = []; const hs = [[-13, 14 + v * 2, 10], [0, 22 - v * 2, 11], [13, 12 + v * 3, 10]]; hs.forEach(([x, h, w], i) => { const [wl, rf] = cols[(i + v) % 3]; p.push(...house(x, -7, w, h, wl, rf, v * 7 + i)); }); p.push([q.box(42, 4, 14, 0, -8, 0, 1), '#5a5648']); return M(p); };
const ruin = () => M([[q.box(9, 8, 8, -12, -2, 0, .5), '#5a4a40'], [q.box(7, 14, 8, -1, 1, -1, .5), '#4a3e38'], [q.box(11, 5, 8, 11, -4, 1, .5), '#6a5448'], [q.box(5, 3, 6, 4, -5, 5, .5), '#3a302c'], [q.sph(3.2, -4, -4, 5), '#ff7a20', 'e', 2], [q.sph(2.2, 8, -3, 6), '#ffb040', 'e', 2], [q.box(42, 4, 14, 0, -8, 0, 1), '#3a342c']]);
const launcher = () => M([[q.cyl(18, 24, 10, 0, -5, 0), '#5a6a5a', 'x'], [q.sph(12, 0, 0, 0, 1, .9, 1), '#7a8a6a', 'x'], [q.cyl(3.4, 4, 22, -6, 9, 0), '#c8ccd0', 'x'], [q.cyl(3.4, 4, 22, 6, 9, 0), '#c8ccd0', 'x'], [q.sph(3, 0, 4, 11), '#60e0ff', 'e', 1.6]]);
const missile = (body, tip) => () => M([[q.cyl(3, 3, 14, 0, 0, 0), body, 'g'], [q.cone(3, 6, 0, -10, 0).rotateZ(0), tip, 'g'], [q.box(10, 4, 1.2, 0, 6, 0, .4), tip, 'g'], [q.sph(2.6, 0, 9, 0), '#ffd080', 'e', 2.6]]);
const plane = () => M([[q.sph(7, 0, 0, 0, 2.7, .75, .75), '#b8c0cc', 'x'], [q.poly([[-4, 0], [8, 0], [-2, -14], [-9, -14]], 2, .5).translate(0, -1, -8).rotateX(.5), '#8a94a4', 'x'], [q.poly([[-17, 0], [-12, 0], [-17, 10], [-20, 10]], 2, .4).translate(0, 0, -1), '#d8342a', 'g'], [q.sph(3.4, 9, 2.6, 3, 1.4, .8, 1), '#60c8ff', 'g'], [q.sph(1.8, -2, -5, 6), '#ff3a3a', 'e', 2.4]]);
let gd = {};
A3.games.guard = {
  tilt: .1,
  mood: () => ({ az: .7, el: .55, sun: '#b8c8ff', power: 1.35, env: .65, sky: { top: '#0c1030', mid: '#24285a', hor: '#a86a60', low: '#181018', glow: '#ffa860' }, film: { exposure: 1.12, bloom: .42, sat: 1.12 } }),
  make(n) { return { town0: () => town(0), town1: () => town(1), town2: () => town(2), ruin, launcher, mis: missile('#c8c4bc', '#d8342a'), mis2: () => { const g = missile('#e8b830', '#7a2a9a')(); g.scale.setScalar(1.25); const w = new THREE.Group(); w.add(g); return w; }, sam: missile('#d8e8f0', '#2a6ad8'), plane, burst, ball: () => { const g = M([[q.sph(1, 0, 0, 0, 1, 1, 1, 26), '#ffb060', 'a']]); return g; }, mark: () => M([[q.tor(4.6, .7, 0, 0, 0), '#90e0ff', 'e', 1.8]]), smoke: () => M([[q.sph(1, 0, 0, 0, 1, 1, 1, 8), '#4a4450', 'a']]) }[n]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, T = A.t, GYp = H - 26;
    stat('bg', A3.viewKey(), g => {
      g.add(ground((k, b) => { const gr = k.createLinearGradient(0, b.y0, 0, H); gr.addColorStop(0, '#05081c'); gr.addColorStop(.55, '#161c46'); gr.addColorStop(.86, '#4a3456'); gr.addColorStop(1, '#a8604a'); k.fillStyle = gr; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); const r = G3.rng(5); for (let i = 0; i < 260; i++) { k.fillStyle = 'rgba(220,230,255,' + (.2 + r() * .7) + ')'; k.fillRect(b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (H * .7 - b.y0), 1 + r(), 1 + r()); } }, { z: -160 }));
      const v = A3.view, r = G3.rng(9), hills = [];
      for (const [z, col, hh, base] of [[-120, '#2a2450', 110, 20], [-80, '#1c1a38', 70, 4], [-45, '#141226', 36, -8]]) { const pts = [[v.x0 * 1.3, -H / 2 - 120]]; for (let x = v.x0 * 1.3; x <= v.x1 * 1.3; x += 34) pts.push([x, -H / 2 + base + hh * (.35 + r() * .65)]); pts.push([v.x1 * 1.3, -H / 2 - 120]); hills.push([q.poly(pts, 8, 2).translate(0, 0, z), col]); }
      g.add(M(hills));
      const moon = M([[q.sph(22, 0, 0, 0), '#fff2d0', 'e', 1.15], [q.sph(5, -7, 5, 19, 1, 1, .3), '#e0d0a8', 'e', 1]]); moon.position.set(W * .34, H * .38, -130); g.add(moon); g.add(N.halo('#c8d0ff', 120, .35).translateX(W * .34).translateY(H * .38).translateZ(-135));
      const land = [[q.box((v.x1 - v.x0) * 1.3, 60, 70, (v.x0 + v.x1) / 2, -H / 2 - 4, -12, 3), '#3a3a2c']]; for (let i = 0; i < 200; i++) land.push([q.sph(2 + r() * 4, v.x0 + r() * (v.x1 - v.x0), -H / 2 + 24 + r() * 3, -28 + r() * 46, 1.4, .6, 1, 6), r() < .5 ? '#46502e' : '#2e3a24']); g.add(M(land));
      for (let i = 0; i < 28; i++) { const o = M([[q.cyl(1.6, 2, 9, 0, 4, 0), '#4a3626'], [q.cone(8, 16, 0, 16, 0), '#1e4a30'], [q.cone(6, 12, 0, 23, 0), '#24583a']]); const side = i % 2 ? 1 : -1; o.position.set(side * (W / 2 + 8 + r() * Math.max(30, v.x1 - W / 2)), -H / 2 + 24, -20 - r() * 30); o.scale.setScalar(.7 + r() * .8); g.add(o); }
    });
    if (!gd.trail) { gd.trail = swarm(q.sph(1.5, 0, 0, 0, 1, 1, 1, 6), '#d8d0d8', 'm', 1500); gd.blue = swarm(q.sph(1.5, 0, 0, 0, 1, 1, 1, 6), '#8ac8ff', 'e', 700); api.scene.add(gd.trail, gd.blue); }
    gd.trail.begin(); gd.blue.begin();
    const line = (m, pts, x, y) => { for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = i < pts.length ? pts[i] : [x, y], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 4)); for (let j = 0; j < n; j++) { const u = j / n, w = (i - 1 + u) / pts.length; m.add1(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0, .35 + w * .75); } } };
    GD.cities.forEach((q_, i) => { if (q_.a) { put('town' + i % 3, q_.x, GYp - 8, 8, i > 2 ? .98 : 1); lamp(q_.x, GYp - 18, 34, '#ffb45a', 1.2, 56); } else { put('ruin', q_.x, GYp - 6, 8); lamp(q_.x - 4, GYp - 12, 26, '#ff6a1a', 1.8 + Math.sin(9 * T + i) * .6, 52); for (let k = 0; k < 3; k++) { const u = (T * .35 + k / 3 + i * .2) % 1; put('smoke', q_.x + Math.sin(u * 5 + k + i) * 5, GYp - 10 - u * 40, 12, 3 + u * 8); } } });
    put('launcher', W / 2, GYp - 8, 12);
    for (const m of GD.miss) { line(gd.trail, m.tr.length ? m.tr : [[m.sx, m.sy]], m.x, m.y); const r = Math.atan2(m.vy, m.vx), x = m.x - Math.cos(r) * 4, y = m.y - Math.sin(r) * 4; put(m.smart ? 'mis2' : 'mis', x, y, 2, 1, r + PI / 2); lamp(x, y, 12, m.smart ? '#ffb02a' : '#ff6a2a', 1.4, 40); }
    for (const p of GD.planes) { const right = (p.vx || p.v || 1) > 0, o = put('plane', p.x, p.y, 6); o.scale.x = right ? 1 : -1; }
    for (const s of GD.sh) { line(gd.blue, [[s.sx, s.sy - 24]], s.x, s.y); const r = Math.atan2(s.ty - s.sy, s.tx - s.sx); put('sam', s.x, s.y, 3, .85, r + PI / 2); put('mark', s.tx, s.ty, 2); lamp(s.x, s.y, 12, '#7ac8ff', 1.4, 40); }
    for (const e of GD.ex) { put('ball', e.x, e.y, 0, Math.max(1, e.r)); setBurst(put('burst', e.x, e.y, 4), Math.min(.99, e.t), e.R * .9); lamp(e.x, e.y, 30, '#ff9a3a', 4 * (1 - e.t * .6), e.R * 3.4); }
    plate(c, W / 2 - 14, GYp + 6, 28, 14); tx(c, GD.ammo, W / 2, GYp + 17, 11, GD.ammo < 4 ? '#ff7a5a' : '#ffd98a');
    if (GD.ammo <= 0 && GD.miss.length) tx(c, 'Out of ammo!', W / 2, H / 2, 14, '#ff9a86', 'center', 800);
  }
};
})();
/* Block Drop, Paddle Duel, Brick Smash, Bubble Pop and Capsule Drop on lit toy tables. Produced by Jack Orville Rose Jr. */
(function () {
'use strict';
const A3 = window.A3; if (!A3) return;
const { geo: q, model: M, mat, ground, slab, speck, water, swarm, THREE, G3, N, tx, plate } = A3;
const PI = Math.PI, TAU = PI * 2, tint = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString();
const planks = (g, base, lines, seed) => ground((k, b) => { const r = G3.rng(seed); k.fillStyle = base; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); for (let x = b.x0; x < b.x1; x += 34) { k.fillStyle = 'rgba(' + (r() < .5 ? '255,220,170' : '0,0,0') + ',' + (.04 + r() * .09) + ')'; k.fillRect(x, b.y0, 34, b.y1 - b.y0); k.fillStyle = 'rgba(0,0,0,.5)'; k.fillRect(x, b.y0, 1, b.y1 - b.y0); } k.strokeStyle = lines; for (let i = 0; i < 260; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0); k.lineWidth = .4 + r() * .8; k.beginPath(); k.moveTo(x, y); k.bezierCurveTo(x + r() * 4 - 2, y + 20, x + r() * 4 - 2, y + 40, x + r() * 6 - 3, y + 30 + r() * 60); k.stroke(); } }, g);
const felt = (colour, seed, o) => ground((k, b) => { k.fillStyle = colour; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); speck(k, 1, 1, [], 0, 1, 1); const r = G3.rng(seed); for (let i = 0; i < 5200; i++) { k.fillStyle = r() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; k.fillRect(b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (b.y1 - b.y0), 1.2, 1.2); } }, o);
/* a candle lamp and a few cards and dice around the edge of the table */
const clutter = (g, W, H, seed) => {
  const r = G3.rng(seed), v = A3.view;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? -1 : 1, x = side * (W / 2 + 34 + r() * Math.max(10, v.x1 - W / 2 - 40)), y = (r() - .5) * H * .95, k = i % 4;
    const o = k === 0 ? M([[q.box(30, 42, 1.4, 0, 0, 1, .6), '#f4efe2', 'g'], [q.sph(5, 0, 0, 2, 1, 1.3, .15), i % 8 ? '#c8202c' : '#1a1a20']]) : k === 1 ? M([[q.box(18, 18, 18, 0, 0, 9, 3.5), '#f2ead8', 'g'], [q.sph(2.4, -4, 4, 18), '#2a1a12'], [q.sph(2.4, 4, -4, 18), '#2a1a12'], [q.sph(2.4, 0, 0, 18), '#2a1a12']]) : k === 2 ? M([[q.cyl(14, 14, 4, 0, 0, 2, 'z', 30), ['#b8202c', '#1c5ab8', '#1a7a40'][i % 3], 'g'], [q.tor(9, 1.2, 0, 0, 4.4), '#f4efe2', 'g']]) : M([[q.cyl(9, 11, 24, 0, 0, 12, 'z'), '#c9a050', 'x'], [q.cyl(5, 5, 14, 0, 0, 30, 'z'), '#f4e8d0'], [q.sph(3.2, 0, 0, 41, 1, 1, 1.8), '#ffc060', 'e', 2.4]]);
    o.position.set(x, y, 0); o.rotation.z = r() * TAU; g.add(o);
  }
};

/* ---------------- Block Drop: painted wooden blocks in a standing wooden well ---------------- */
const cube = c => { const G = M([[q.box(19, 19, 15, 0, 0, 0, 3.2), c, 'g'], [q.box(12, 12, 2, 0, 0, 8, 1), tint(c, 1.18), 'g'], [q.sph(1.1, -3.4, 3.4, 9.6), '#ffffff', 'g']]); return G; };
const ghost = c => M([[q.box(17, 17, 6, 0, 0, 0, 2.4), c, 'a']]);
A3.games.blocks = {
  tilt: -.06,
  mood: () => ({ az: -.65, el: .5, sun: '#ffe0b0', power: 2.5, env: .75, sky: { top: '#3a2a20', mid: '#6a4a34', hor: '#c89060', glow: '#ffb060' }, film: { exposure: 1.02, bloom: .22 } }),
  make(n) { const [k, c] = n.split(':'); return { cube: () => cube(c), ghost: () => ghost(c), flash: () => M([[q.box(200, 19, 2, 0, 0, 0, .5), '#fff0c0', 'e', 1.6]]) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, BXr = BX + COLS * CS, px = BXr + 14, X = window.__X || {};
    stat('well', A3.viewKey(), g => {
      g.add(planks({ z: -16, rough: .7 }, '#5a3820', 'rgba(30,14,4,.4)', 3));
      const wood = '#a06a38', back = (x, y, w, h) => { g.add(slab(x - 1, y - 1, w + 2, h + 2, -16, -9, '#141a2a', 'm', 1)); g.add(slab(x - 7, y - 7, w + 14, 7, -16, 8, wood, 'g', 2)); g.add(slab(x - 7, y + h, w + 14, 7, -16, 8, wood, 'g', 2)); g.add(slab(x - 7, y, 7, h, -16, 8, wood, 'g', 2)); g.add(slab(x + w, y, 7, h, -16, 8, wood, 'g', 2)); };
      back(BX, BY, COLS * CS, ROWS * CS); back(px - 4, 30, 66, 128); back(px - 4, 184, 66, 48);
      for (let i = 1; i < COLS; i++) g.add(slab(BX + i * CS - .35, BY, .7, ROWS * CS, -9.4, -8.4, '#2c3a5c', 'm', .2));
      for (let j = 1; j < ROWS; j++) g.add(slab(BX, BY + j * CS - .35, COLS * CS, .7, -9.4, -8.4, '#2c3a5c', 'm', .2));
      const screws = []; for (const [x, y] of [[BX - 3.5, BY - 3.5], [BXr + 3.5, BY - 3.5], [BX - 3.5, BY + ROWS * CS + 3.5], [BXr + 3.5, BY + ROWS * CS + 3.5]]) screws.push([q.sph(2.6, x - W / 2, H / 2 - y, 8, 1, 1, .5), '#e8c060', 'x']); g.add(M(screws));
      clutter(g, W, H, 21);
    });
    const cell = (k, x, y, s = 1, z = -1) => put('cube:' + COL[k], x, y, z, s);
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) { const v = TS.grid[r] && TS.grid[r][k]; if (v) cell(v, BX + k * CS + CS / 2, BY + r * CS + CS / 2); }
    const fl = TS.clearing > 0 ? TS.clearing / .28 : 0; if (fl) for (const row of TS.rows) { put('flash', BX + COLS * CS / 2, BY + row * CS + CS / 2, 9, 1).scale.y = fl; lamp(BX + COLS * CS / 2, BY + row * CS + CS / 2, 34, '#ffd98a', 3 * fl, 160); }
    const p = TS.cur;
    if (p) {
      const gp = { k: p.k, x: p.x, y: p.y, r: p.r }; while (true) { gp.y++; if (!fits(gp)) { gp.y--; break; } }
      if (gp.y > p.y) for (const [x, y] of cellsOf(gp)) if (y >= 0) put('ghost:' + COL[p.k], BX + x * CS + CS / 2, BY + y * CS + CS / 2, -4);
      let ax = 0, ay = 0, n = 0; for (const [x, y] of cellsOf(p)) if (y >= 0) { const cx = BX + x * CS + CS / 2, cy = BY + y * CS + CS / 2; cell(p.k, cx, cy, 1.02, 1); ax += cx; ay += cy; n++; }
      if (n) lamp(ax / n, ay / n, 30, COL[p.k], 1.3, 70);
    }
    const mini = (k, y, dim) => { const sh = SH[k]; let x0 = 9, x1 = 0, y0 = 9, y1 = 0; for (const [a, b] of sh) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } for (const [a, b] of sh) put((dim ? 'ghost:' : 'cube:') + COL[k], px + 29 - (x1 - x0 + 1) * 6.5 + (a - x0) * 13 + 6.5, y - (y1 - y0 + 1) * 6.5 + (b - y0) * 13 + 6.5, -3, .64); };
    TS.next.slice(0, 3).forEach((k, i) => mini(k, 51 + i * 43)); if (TS.hold) mini(TS.hold, 208, TS.held);
    lamp(W / 2 - 90, 40, 90, '#ffd8a0', 1.1, 300);
    const t = (s, y, sz, col) => tx(c, s, px + 29, y, sz, col || '#ffe2b0', 'center', 800);
    t('NEXT', 23, 10); t('HOLD', 177, 10); t('LINES', 258, 10); t(TS.lines + '/' + TS.goal, 282, 20, '#fff'); if (X.combo >= 2) t('Combo ×' + X.combo, H - 14, 10.5, '#ffd166');
    if (X.top <= 4 && A.state === 'play') { c.strokeStyle = 'rgba(255,60,50,' + (.4 + .35 * Math.sin(A.t * 10)) + ')'; c.lineWidth = 3; c.strokeRect(BX - 2, BY - 2, COLS * CS + 4, ROWS * CS + 4); }
  }
};

/* ---------------- Paddle Duel: a real little table tennis table ---------------- */
const bat = (w, c) => M([[q.box(w, 13, 8, 0, 0, 0, 5), '#c88a4a', 'g'], [q.box(w - 3, 10, 3, 0, 0, 5, 1.4), c], [q.box(9, 17, 5, 0, 0, -2, 2), '#6a4424', 'g']]);
A3.games.pong = {
  tilt: -.16,
  mood: () => ({ az: -.35, el: .9, sun: '#f4fbff', power: 2.6, env: .85, sky: { top: '#1c3040', mid: '#3a6070', hor: '#8ac0c8' }, film: { exposure: .96, bloom: .2 } }),
  make(n) { const [k, a] = n.split(':'); const col = { W: '#40e890', S: '#3ab0ff', M: '#ffd040', F: '#ff8a30' }; return { bat: () => bat(+a.split('/')[0], a.split('/')[1]), ball: () => M([[q.sph(6.4, 0, 0, 0), '#fffaf0', 'g'], [q.tor(6.4, .35, 0, 0, 0).rotateX(.9), '#f08a20', 'g']]), shade: () => M([[q.cyl(6, 6, .4, 0, 0, 0, 'z'), '#06121a', 'a']]), trail: () => M([[q.sph(4.4, 0, 0, 0, 1, 1, 1, 8), '#dff4ff', 'a']]), pu: () => M([[q.tor(9, 1.8, 0, 0, 0), '#d8b060', 'x'], [q.sph(7.4, 0, 0, 0, 1, 1, .6), col[a], 'g']]) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, X = window.__X || {}, mid = H / 2;
    stat('table', A3.viewKey(), g => {
      g.add(planks({ z: -30, rough: .65 }, '#4a2e1c', 'rgba(20,8,2,.45)', 8));
      g.add(slab(-8, -8, W + 16, H + 16, -22, -1, '#8a5a30', 'g', 3));
      const top = A3.surface(W, H, (k, cw, ch) => { k.scale(cw / W, ch / H); k.fillStyle = '#10607a'; k.fillRect(0, 0, W, H); const r = G3.rng(4); for (let i = 0; i < 5000; i++) { k.fillStyle = r() < .5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.08)'; k.fillRect(r() * W, r() * H, 1.3, 1.3); } k.strokeStyle = '#f4f6ee'; k.lineWidth = 3.4; k.strokeRect(4.5, 4.5, W - 9, H - 9); k.lineWidth = 1.4; k.beginPath(); k.moveTo(W / 2, 4); k.lineTo(W / 2, H - 4); k.stroke(); }, { tw: 768, th: 1076, rough: .5 }); g.add(top);
      const net = [[q.box(W + 14, 1.4, 2.2, 0, 0, 13, .5), '#f8f8f0', 'g'], [q.box(W + 8, .8, .8, 0, 0, 1.4, .3), '#cfd8d8']]; for (let x = -W / 2; x <= W / 2; x += 7) net.push([q.box(.7, .7, 12, x, 0, 6.6, .2), '#dfe6e4']); for (const z of [4.4, 7.4, 10.4]) net.push([q.box(W, .5, .7, 0, 0, z, .2), '#dfe6e4']); for (const s of [-1, 1]) net.push([q.box(7, 9, 17, s * (W / 2 + 8), 0, 8, 2), '#2a3038', 'x']); g.add(M(net));
      clutter(g, W, H, 33);
    });
    for (const [s, y] of [[PG.as, mid - 70], [PG.ps, mid + 120]]) { c.globalAlpha = .34; tx(c, s, W / 4, y, 66, '#fff', 'center', 800); c.globalAlpha = 1; }
    const paddle = (x, y, w, col) => put('bat:' + Math.round(w) + '/' + col, x, y, 8);
    paddle(PG.px, H - 25, PG.pw, '#2aa04a'); paddle(PG.ax, 24.5, PG.aw, '#c8202c'); if (PG.bump) paddle(PG.bump.x, PG.bump.y, PG.bump.w, '#2a6ad8');
    lamp(PG.px, H - 40, 30, '#b0ffc8', .6 + PG.flash * 8, 90); lamp(PG.ax, 40, 30, '#ffb0a0', .6, 80);
    for (const t of X.tr || []) put('trail', t.x, t.y, 6, Math.max(.05, t.t * 3));
    for (const b of PG.balls) { const u = Math.max(0, 1 - Math.abs(b.y - mid) / (H / 2)), h = 6 + u * 22; put('shade', b.x + h * .45, b.y + h * .7, .6, 1.05 - u * .3); put('ball', b.x, b.y, h).rotation.x = A.t * 9; lamp(b.x, b.y, h + 14, '#ffffff', .5, 40); }
    for (const p of X.pu || []) { put('pu:' + p.k, p.x, p.y, 8 + Math.sin(A.t * 5) * 2); tx(c, p.k, p.x, p.y + 4, 11, '#fff'); }
    if (PG.hold > 0) tx(c, 'Get ready…', W / 2, mid - 28, 15, '#fff', 'center', 700);
    if (X.rally >= 4) tx(c, 'Rally ' + X.rally, W - 12, mid - 16, 10.5, '#fff', 'right', 700);
    if (X.wide > 0) { c.fillStyle = '#5ef3a0'; c.fillRect(PG.px - PG.pw / 2, H - 13, PG.pw * (X.wide / 10), 2.4); }
  }
};

/* ---------------- Brick Smash: glazed bricks, a steel ball and a brass bat in a tray ---------------- */
const brick = (c, k) => M(k === 'un' ? [[q.box(28.6, 11.8, 13, 0, 0, 0, 1.6), '#8a909c', 'x'], [q.sph(1.6, -11, 0, 7), '#d8dce4', 'x'], [q.sph(1.6, 11, 0, 7), '#d8dce4', 'x']] : [[q.box(28.6, 11.8, 12, 0, 0, 0, 2.6), c, 'g'], [q.box(22, 6, 2, 0, 0, 6.4, .9), tint(c, 1.22), 'g']]);
const crack = n => M([[q.tube([[-3, 6, 8], [0, 1, 8.6], [-4, -2, 8.6], [-2, -6, 8]], .6), '#1a0c08'], ...(n > 1 ? [[q.tube([[0, 1, 8.6], [6, -1, 8.6], [13, 2, 7.5]], .55), '#1a0c08']] : [])]);
const paddleM = w => M([[q.box(w, 12, 11, 0, 0, 0, 5), '#d8a83a', 'x'], [q.box(Math.max(8, w - 22), 12.6, 11.6, 0, 0, 0, 2), '#8a2a20', 'g'], [q.sph(2, -w / 2 + 6, 0, 6.4), '#70ffd0', 'e', 2], [q.sph(2, w / 2 - 6, 0, 6.4), '#70ffd0', 'e', 2]]);
A3.games.brick = {
  tilt: -.2,
  mood: () => ({ az: -.2, el: .85, sun: '#ffe8c0', power: 2.4, env: .8, sky: { top: '#24305a', mid: '#4a5a8a', hor: '#a8b0d0' }, film: { exposure: 1, bloom: .26 } }),
  make(n) { const [k, a] = n.split(':'); const col = { W: '#40e890', M: '#ffd040', S: '#3ab0ff', H: '#ff4a5a', L: '#ff8a30' }; return { brick: () => brick(a), stone: () => brick('', 'un'), rim: () => M([[q.box(25, 8.4, .8, 0, 0, 7.6, .3), '#ffffff', 'a']]), crack: () => crack(+a), bat: () => paddleM(+a), ball: () => M([[q.sph(5.9, 0, 0, 0, 1, 1, 1, 28), '#e8ecf4', 'x']]), shot: () => M([[q.sph(1.8, 0, 0, 0, 1, 5, 1), '#ffb040', 'e', 2.8]]), pu: () => M([[q.box(20, 13, 8, 0, 0, 0, 5), col[a], 'g'], [q.tor(9, 1.2, 0, 0, 0).scale(1.2, .8, 1), '#f4e0b0', 'x']]) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, PYc = H - 34 + 5;
    stat('tray', A3.viewKey(), g => {
      g.add(planks({ z: -34, rough: .65 }, '#3a2418', 'rgba(20,8,2,.45)', 15));
      g.add(felt('#14223c', 6, { z: -16 })); g.children[g.children.length - 1].scale.set(W / (A3.view.x1 - A3.view.x0), 1.12, 1);
      for (const x of [-9, W + 1]) g.add(slab(x, -40, 8, H + 90, -16, 10, '#8a5a2c', 'g', 3));
      g.add(slab(-9, -12, W + 18, 8, -16, 10, '#8a5a2c', 'g', 3));
      clutter(g, W, H, 44);
    });
    for (const k of BR.b) { if (!k.hp) continue; const cx = k.x + k.w / 2, cy = k.y + k.h / 2; const o = put(k.un ? 'stone' : 'brick:' + k.c, cx, cy, -4); o.scale.set(k.w / 28.6 * .99, k.h / 11.8 * .97, 1); if (k.mh > 1 && !k.un) { const lost = k.mh - k.hp; if (lost) put('crack:' + Math.min(2, lost), cx + ((k.x * 3 + k.y) % 7) - 3, cy, -4); else put('rim', cx, cy, -4); } if (k.fl > 0) lamp(cx, cy, 14, '#ffffff', k.fl * 30, 40); }
    for (const u of BR.pu) { put('pu:' + u.k, u.x, u.y, 4).rotation.x = A.t * 4; tx(c, u.k, u.x, u.y + 4, 10.5, '#fff'); }
    for (const s of BR.sh || []) { put('shot', s.x, s.y + 4, 2); lamp(s.x, s.y + 4, 12, '#ff8a1f', 1.4, 34); }
    put('bat:' + Math.round(BR.pw), BR.px, PYc, 0);
    if (BR.laser > 0) { lamp(BR.px - BR.pw / 2 + 5, PYc, 14, '#ff8a1f', 2, 40); lamp(BR.px + BR.pw / 2 - 5, PYc, 14, '#ff8a1f', 2, 40); } if (BR.fl > 0) lamp(BR.px, PYc - 6, 22, '#8affd8', 3, 100);
    for (const b of BR.balls) { put('ball', b.x, b.y, 1, b.r / 5); lamp(b.x, b.y, 18, '#d8ecff', 1.1, 52); }
    lamp(W / 2, 40, 90, '#ffe2aa', 1.3, 340);
    if (BR.stuck) tx(c, 'Tap to launch', W / 2, H / 2 + 40, 13, '#fff', 'center', 700);
    if (BR.slow > 0) { c.fillStyle = '#4cc9f0'; c.fillRect(0, H - 3, W * BR.slow / 9, 3); }
  }
};

/* ---------------- Bubble Pop: glass marbles in a lit water tank ---------------- */
const marble = c => M([[q.sph(15.3, 0, 0, 0, 1, 1, 1, 28), c, 'a'], [q.sph(9.4, 0, 0, 0, 1, 1, 1, 20), c, 'g'], [q.sph(3.2, -5.4, 6, 12.6, 1.3, .9, .5), '#ffffff', 'e', 1.3], [q.tor(9.6, 1, 0, 0, 0).rotateX(1.2).rotateY(.5), tint(c, 1.5), 'g']]);
A3.games.bubble = {
  tilt: .04,
  mood: () => ({ az: -.5, el: .62, sun: '#d8fbff', power: 2.2, env: 1, sky: { top: '#a8f0ff', mid: '#2a8a9a', hor: '#14506a', low: '#04141c' }, film: { exposure: 1, bloom: .28, sat: 1.18 } }),
  make(n) { const [k, a] = n.split(':'); return { m: () => marble(a), stone: () => M([[q.sph(14.8, 0, 0, 0, 1, 1, 1, 9), '#7a8088'], [q.sph(5, 4, 4, 12, 1, 1, .5, 6), '#9aa0a8']]), bomb: () => M([[q.sph(14, 0, 0, 0), '#25222c', 'g'], [q.cyl(5, 5, 5, 0, 14, 0), '#c8a050', 'x'], [q.tube([[0, 16, 0], [4, 20, 2], [9, 19, 4]], 1), '#d8c8a0'], [q.sph(2.6, 9.5, 19, 4), '#ffb030', 'e', 2.8], [q.sph(3, -5, 5, 12, 1.3, 1, .4), '#ffffff', 'e', .9]]), aim: () => M([[q.sph(2.2, 0, 0, 0, 1, 1, 1, 8), '#e8ffff', 'e', 1.5]]), pop: () => M([[q.tor(15, 1, 0, 0, 0), '#e8ffff', 'e', 1.4]]), air: () => M([[q.sph(1, 0, 0, 0, 1, 1, 1, 10), '#dffaff', 'a']]), cannon: () => M([[q.cyl(8, 10, 34, 0, 18, 0), '#c89a3a', 'x'], [q.tor(9, 2, 0, 34, 0).rotateX(PI / 2).translate(0, 34, -34), '#e8c060', 'x'], [q.sph(12, 0, 0, 0, 1, 1, .8), '#a87a20', 'x']]), base: () => M([[q.cyl(26, 34, 14, 0, -10, 0, 'y', 24), '#7a5a28', 'x'], [q.tor(27, 2.4, 0, 0, 0).rotateX(PI / 2).translate(0, -3, 0), '#e8c060', 'x']]) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, T = A.t, R = 15, SXp = W / 2, SYp = H - 34;
    stat('tank', A3.viewKey(), g => {
      g.add(ground((k, b) => { const gr = k.createLinearGradient(0, b.y0, 0, b.y1); gr.addColorStop(0, '#2a93a8'); gr.addColorStop(.5, '#125a74'); gr.addColorStop(1, '#06222e'); k.fillStyle = gr; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); k.fillStyle = 'rgba(190,255,255,.07)'; for (let i = 0; i < 9; i++) { k.beginPath(); const x = -60 + i * 52; k.moveTo(x, b.y0); k.lineTo(x + 22, b.y0); k.lineTo(x + 90, b.y1); k.lineTo(x + 40, b.y1); k.fill(); } }, { z: -70 }));
      const r = G3.rng(12), v = A3.view, weed = [], rocks_ = [];
      for (let i = 0; i < 46; i++) { const x = v.x0 + r() * (v.x1 - v.x0), h = 30 + r() * 110 * (Math.abs(x) > W / 2 ? 1.6 : .4); weed.push([q.tube([[x, -H / 2 - 10, -46], [x + 8, -H / 2 + h * .4, -42], [x - 7, -H / 2 + h * .7, -40], [x + 4, -H / 2 + h, -38]], 2 + r() * 2, 16), r() < .5 ? '#2a8a5a' : '#4aa040']); }
      for (let i = 0; i < 90; i++) rocks_.push([q.sph(4 + r() * 12, v.x0 + r() * (v.x1 - v.x0), -H / 2 - 4 + r() * 8, -40 + r() * 34, 1.3, .7, 1, 8), ['#8a7a62', '#6a6a70', '#b0906a', '#5a4a3a'][i % 4]]);
      g.add(M(weed)); g.add(M(rocks_));
      for (const x of [-7, W + 7]) g.add(M([[q.cyl(4, 4, H + 70, x - W / 2, 0, -6), '#c89a3a', 'x']]));
    });
    for (let i = 0; i < 14; i++) { const u = (T * (.03 + i % 4 * .012) + i * .37) % 1; put('air', (i * 61) % W + Math.sin(T + i) * 6, H * (1 - u), -26, 1.6 + i % 3); }
    const bub = (x, y, b, s = 1, z = 0) => { const o = put(b.t === 's' ? 'stone' : b.t === 'b' ? 'bomb' : 'm:' + PAL6[b.c], x, y, z, s); o.rotation.y = Math.sin(x * .07 + T * .3) * .5; o.rotation.x = Math.sin(y * .05) * .4; return o; };
    BB.g.forEach((row, r) => row.forEach((b, k) => { if (b) { const p = pos(r, k); bub(p.x, p.y + Math.sin(T * 1.4 + k * .7 + r) * .35, b); } }));
    for (const f of BB.fall) bub(f.x, f.y, { t: f.t, c: f.c }, 1, 8);
    for (const p of BB.pop) { const u = 1 - p.t / .25; put('pop', p.x, p.y, 8, 1 + u * .6); lamp(p.x, p.y, 22, '#c8f6ff', Math.max(0, 1 - u) * 3, 70); }
    if (!BB.sh) { let x = SXp, y = SYp, vx = Math.cos(BB.ang), vy = Math.sin(BB.ang); for (let i = 0; i < 26; i++) { x += vx * 14; y += vy * 14; if (x < R) { x = R; vx = Math.abs(vx); } if (x > W - R) { x = W - R; vx = -Math.abs(vx); } if (y < TOP) break; let hit = false; for (let r = 0; r < BB.g.length && !hit; r++) for (let k = 0; k < CW; k++) if (BB.g[r][k]) { const p = pos(r, k); if (Math.hypot(p.x - x, p.y - y) < 2 * R - 4) { hit = true; break; } } if (hit) break; put('aim', x, y, 12, 1 - i * .022); } }
    if (BB.sh) { bub(BB.sh.x, BB.sh.y, BB.sh.b, 1, 6); lamp(BB.sh.x, BB.sh.y, 30, '#d8ffff', 1, 60); }
    put('base', SXp, SYp + 9, -14); put('cannon', SXp, SYp + 2, -12, 1, BB.ang + PI / 2);
    if (BB.cur) { bub(SXp, SYp, BB.cur, 1, 4); lamp(SXp, SYp - 10, 36, '#e0ffff', 1, 70); }
    if (BB.nxt) { plate(c, SXp - 92, SYp - 10, 44, 50); c.clearRect(SXp - 86, SYp - 6, 32, 31); bub(SXp - 70, SYp + 9, BB.nxt, .86, 2); tx(c, 'NEXT', SXp - 70, SYp + 36, 8.5, '#e6fbff', 'center', 800); }
    c.strokeStyle = 'rgba(255,130,110,.8)'; c.lineWidth = 1.6; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(0, LIM); c.lineTo(W, LIM); c.stroke(); c.setLineDash([]);
    tx(c, 'Drop in ' + (BB.p ? BB.p.drop - BB.miss : 0), W - 10, H - 11, 10.5, '#e6fbff', 'right', 700);
    lamp(W * .2, 20, 70, '#c8fbff', 1.2, 260);
  }
};

/* ---------------- Capsule Drop: sugar pills in a glass jar, germs and a card-table doctor ---------------- */
const half = (c, ghostly) => M([[q.sph(9.6, -.8, 0, 0, 1, 1, .92, 22), c, ghostly ? 'a' : 'g'], [q.cyl(9.6, 9.6, 11.4, 5.2, 0, 0, 'x', 22).scale(1, 1, .92), c, ghostly ? 'a' : 'g'], ...(ghostly ? [] : [[q.sph(2, -3.6, 4.6, 8, 2, .8, .5), '#ffffff', 'g']])]);
const single = c => M([[q.sph(9.8, 0, 0, 0, 1, 1, .92, 22), c, 'g'], [q.sph(2, -3, 4, 8.4, 1.6, 1, .5), '#ffffff', 'g']]);
const germ = c => { const p = [[q.sph(8.6, 0, 0, 0, 1, .94, .9, 16), c]]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; p.push([q.cone(2.2, 5.5, 0, 9.6, 0).rotateZ(a), tint(c, .72)], [q.sph(1.4, -Math.sin(a) * 12, Math.cos(a) * 12, 0), tint(c, 1.3), 'g']); } for (const s of [-1, 1]) p.push([q.sph(2.6, s * 3.2, 1.6, 7.4), '#ffffff', 'g'], [q.sph(1.25, s * 2.8, 1.2, 9.6), '#140c10', 'g'], [q.box(5, 1, 1, s * 3.2, 4.8, 9, .3).translate(-s * 3.2, -4.8, 0).rotateZ(s * .35).translate(s * 3.2, 4.8, 0), '#201018']); p.push([q.tor(2.6, .7, 0, -3, 7.8, PI).rotateZ(0), '#201018']); return M(p); };
const doctor = blink => M([[q.box(34, 26, 16, 0, -22, -2, 8), '#f4f4ee'], [q.box(6, 20, 2, 0, -20, 7, .6), '#3a7ac0', 'g'], [q.sph(3, 0, -10, 8, 1.6, 1, .5), '#c8202c', 'g'], [q.sph(14, 0, 4, 0, 1, 1.05, .95), '#f0c8a0'], [q.sph(7, -11, 6, -3, 1, 1.2, 1), '#d8d8d4'], [q.sph(7, 11, 6, -3, 1, 1.2, 1), '#d8d8d4'], [q.sph(8.4, 0, -4.4, 8, 1.2, .9, .6), '#e4e2dc'], [q.sph(3.4, 0, 1.6, 13.6), '#e8b08a'], [q.tor(4.4, .7, -5.4, 6, 13), '#3a2a1a', 'x'], [q.tor(4.4, .7, 5.4, 6, 13), '#3a2a1a', 'x'], [q.box(3, .8, .8, 0, 6.6, 13, .3), '#3a2a1a', 'x'], ...[-5.4, 5.4].map(x => [q.sph(1.5, x, 6, 12.8, 1, blink ? .2 : 1, 1), '#1a120c', 'g'])]);
A3.games.capsule = {
  tilt: -.03,
  mood: () => ({ az: -.7, el: .48, sun: '#fff4e4', power: 2.3, env: .95, sky: { top: '#2a4a54', mid: '#4a7a80', hor: '#b0d8d0' }, film: { exposure: .98, bloom: .2, sat: 1.14 } }),
  make(n) { const [k, a] = n.split(':'); return { half: () => half(a), ghost: () => half(a, true), one: () => single(a), germ: () => germ(a), doc0: () => doctor(false), doc1: () => doctor(true) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, w = COLS * CS, h = ROWS * CS, DXp = BX + w + 14;
    stat('jar', A3.viewKey(), g => {
      g.add(ground((k, b) => { k.fillStyle = '#1c4a50'; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); k.strokeStyle = 'rgba(220,250,240,.13)'; k.lineWidth = 1.4; for (let x = b.x0 - b.x0 % 30; x < b.x1; x += 30) { k.beginPath(); k.moveTo(x, b.y0); k.lineTo(x, b.y1); k.stroke(); } for (let y = b.y0 - b.y0 % 30; y < b.y1; y += 30) { k.beginPath(); k.moveTo(b.x0, y); k.lineTo(b.x1, y); k.stroke(); } }, { z: -44, rough: .3 }));
      g.add(slab(BX - 2, BY - 2, w + 4, h + 4, -26, -14, '#0c1c28', 'm', 3));
      const glass = []; for (const x of [BX - 6, BX + w + 6]) glass.push([q.cyl(5, 5, h + 6, x - W / 2, H / 2 - BY - h / 2, 0), '#bfe4ff', 'a'], [q.cyl(1.2, 1.2, h, x - W / 2 - 1.6, H / 2 - BY - h / 2, 4), '#ffffff', 'e', .8]); glass.push([q.box(w + 22, 8, 26, BX + w / 2 - W / 2, H / 2 - BY - h - 6, -4, 3), '#c8ccd4', 'x'], [q.box(w + 22, 5, 26, BX + w / 2 - W / 2, H / 2 - BY + 5, -4, 2), '#c8ccd4', 'x']); g.add(M(glass));
      g.add(slab(-400, H + 6, 1100, 20, -40, 26, '#7a4a28', 'g', 3));
      g.add(slab(DXp + 36, 8, 62, 68, -20, -12, '#9cc4dc', 'm', 2));
      const bottles = [], r = G3.rng(3); for (let i = 0; i < 22; i++) { const x = (i % 2 ? -1 : 1) * (W / 2 + 18 + r() * 150), c_ = ['#8a2a2a', '#2a6a4a', '#2a4a8a', '#a86a1a'][i % 4], hh = 30 + r() * 40, y = -H / 2 + hh / 2 - 6; bottles.push([q.cyl(10, 10, hh, x, y, -18), c_, 'g'], [q.cyl(4, 4, 10, x, y + hh / 2 + 5, -18), '#e8e0cc'], [q.box(15, hh * .4, 2, x, y, -8, 1), '#f0e8d4']); } g.add(M(bottles));
    });
    const fl = {}; for (const k of CP.flash) fl[k] = 1;
    const ang = { l: 0, r: PI, u: PI / 2, d: -PI / 2 };
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
      const p = CP.g[x][y]; if (!p) continue; const px = BX + x * CS + CS / 2, py = BY + y * CS + CS / 2;
      if (p.v) { const o = put('germ:' + PAL[p.c], px, py + Math.sin(A.t * 2 + x + y) * .5, -3); o.rotation.z = Math.sin(A.t * 3 + x * 2 + y) * .18; }
      else { const s = sideOf(x, y); if (s in ang) put('half:' + PAL[p.c], px, py, -3, 1, ang[s]); else put('one:' + PAL[p.c], px, py, -3); }
      if (fl[x + ',' + y]) lamp(px, py, 14, '#fff2c0', 2 + Math.sin(A.t * 40), 44);
    }
    if (CP.cur) {
      const p = CP.cur, gp = { x: p.x, y: p.y, o: p.o, a: p.a, b: p.b };
      const two = (o, z, kind) => { const cells = cellsP(o); cells.forEach((k, i) => { if (k[1] < 0) return; const other = cells[1 - i]; put(kind + ':' + PAL[i ? p.b : p.a], BX + k[0] * CS + CS / 2, BY + k[1] * CS + CS / 2, z, 1, Math.atan2(other[1] - k[1], other[0] - k[0])); }); };
      while (fits({ x: gp.x, y: gp.y + 1, o: gp.o })) gp.y++; if (gp.y > p.y) two(gp, -8, 'ghost');
      two(p, -1, 'half'); lamp(BX + p.x * CS + CS / 2, BY + Math.max(0, p.y) * CS + CS / 2, 28, '#ffffff', .7, 56);
    }
    if (CP.next) { /* preview */ }
    const d = put((A.t % 3.2) < .14 ? 'doc1' : 'doc0', DXp + 67, 40, 4); d.rotation.y = Math.sin(A.t * .9) * .22;
    tx(c, 'DR. ACE', DXp + 67, 88, 9, '#f2f8ff', 'center', 800);
    c.font = '600 10px Georgia,serif'; const ls = wrap(c, CP.say || JOKES[CP.joke], 100), bh = ls.length * 12 + 11, by = 97;
    c.fillStyle = '#fbf8f0'; c.fillRect(DXp, by, 108, bh); c.beginPath(); c.moveTo(DXp + 54, by + .5); c.lineTo(DXp + 63, by - 7); c.lineTo(DXp + 72, by + .5); c.fill(); c.fillStyle = '#1a1d22'; c.textAlign = 'left'; ls.forEach((l, i) => c.fillText(l, DXp + 6, by + 15 + i * 12));
    const ny = by + bh + 10; plate(c, DXp, ny, 108, 84); c.clearRect(DXp + 46, ny + 5, CS * 2 + 4, CS + 2);
    if (CP.next) { put('half:' + PAL[CP.next.a], DXp + 48 + CS / 2, ny + 5 + CS / 2, -3, 1, 0); put('half:' + PAL[CP.next.b], DXp + 48 + CS * 1.5, ny + 5 + CS / 2, -3, 1, PI); }
    tx(c, 'NEXT', DXp + 26, ny + 20, 10, '#cfe2f4', 'center', 800); tx(c, 'Level ' + A.level, DXp + 10, ny + 42, 10.5, '#fff', 'left', 700); tx(c, lvp(A.level).v + ' viruses', DXp + 10, ny + 57, 10.5, '#cfe2f4', 'left', 500); tx(c, 'Tune: ' + TUNES[(A3.ST().tune | 0) % 5].n, DXp + 10, ny + 72, 9.5, '#cfe2f4', 'left', 500);
    if (A3.ST().cb) { const sym = (px, py, col) => { c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = .8; c.beginPath(); if (col === 0) c.arc(px + CS / 2, py + CS / 2, 3, 0, 7); else if (col === 1) c.rect(px + CS / 2 - 3, py + CS / 2 - 3, 6, 6); else { c.moveTo(px + CS / 2, py + CS / 2 - 4); c.lineTo(px + CS / 2 + 4, py + CS / 2 + 3); c.lineTo(px + CS / 2 - 4, py + CS / 2 + 3); c.closePath(); } c.fill(); c.stroke(); }; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) { const p = CP.g[x][y]; if (p) sym(BX + x * CS, BY + y * CS, p.c); } if (CP.cur) cellsP(CP.cur).forEach((k, i) => { if (k[1] >= 0) sym(BX + k[0] * CS, BY + k[1] * CS, i ? CP.cur.b : CP.cur.a); }); }
    if (CP.top <= 3) { c.strokeStyle = 'rgba(255,60,50,' + (.4 + .35 * Math.sin(A.t * 10)) + ')'; c.lineWidth = 3; c.strokeRect(BX - 3, BY - 3, w + 6, h + 6); }
    lamp(BX + w / 2, -10, 80, '#e8fbff', 1, 240);
  }
};
})();
/* Pipe Hopper 1 to 3 as a toy theatre, and Quack Shot as a pond diorama. Produced by Jack Orville Rose Jr. */
(function () {
'use strict';
const A3 = window.A3; if (!A3) return;
const { geo: q, model: M, mat, ground, slab, speck, water, swarm, THREE, G3, N, tx, plate } = A3;
const PI = Math.PI, TAU = PI * 2, tint = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString();

/* ---------------- Pipe Hopper ---------------- */
const T = 16, GYp = 192;
const SKIES = [['#5fb2f2', '#d8f2ff', '#8a5a30', '#4fae3a'], ['#f08a58', '#ffe0b0', '#7a4a2c', '#9ab438'], ['#10143a', '#34407a', '#4c4a6c', '#2f9a80'], ['#17161f', '#3a2a38', '#55505e', '#8a3a3a']];
const soil = (th, top) => { const s = SKIES[th][2], p = [[q.box(16.2, 16.2, 22, 0, 0, 0, .8), s]]; const r = G3.rng(th * 5 + (top ? 1 : 2)); for (let i = 0; i < 5; i++) p.push([q.sph(.9 + r() * 1.7, -6 + r() * 12, -6 + r() * 11, 10.8, 1.3, 1, .6, 7), tint(s, .65 + r() * .9)]); if (top) { p.push([q.box(16.6, 5, 23.4, 0, 6.4, 0, 1.6), SKIES[th][3]]); for (let i = 0; i < 6; i++) p.push([q.cone(1.3, 4 + r() * 3, -7 + i * 2.8, 10, 9 + r() * 2, 'y', 5), tint(SKIES[th][3], .85 + r() * .4)]); } return M(p); };
const bricks = () => M([[q.box(15.6, 15.6, 18, 0, 0, 0, 1), '#b85a34', 'm'], [q.box(15.8, 1, 18.4, 0, 2.6, 0, .2), '#e8d0a8'], [q.box(15.8, 1, 18.4, 0, -2.8, 0, .2), '#e8d0a8'], [q.box(1, 5, 18.4, 0, 5.4, 0, .2), '#e8d0a8'], [q.box(1, 5, 18.4, -4, 0, 0, .2), '#e8d0a8'], [q.box(1, 5, 18.4, 4, -5.4, 0, .2), '#e8d0a8']]);
const qblock = () => M([[q.box(15.8, 15.8, 18, 0, 0, 0, 2.2), '#f0b030', 'g'], [q.tor(3.4, 1.3, 0, 2, 9.6, PI * 1.4).rotateZ(0), '#fff4d0', 'e', 1.2], [q.sph(1.5, 0, -4.6, 9.8), '#fff4d0', 'e', 1.2], ...[[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]].map(([x, y]) => [q.sph(.9, x, y, 9.4), '#7a4a10', 'x'])]);
const plainBlock = c => M([[q.box(15.8, 15.8, 18, 0, 0, 0, 2), c, 'm'], [q.box(11, 11, 2, 0, 0, 8.6, 1.4), tint(c, 1.16)]]);
const pipe = cap => M(cap ? [[q.cyl(13.4, 13.4, 16, 0, 0, 0, 'y', 24), '#2f9a3a', 'g'], [q.cyl(16.6, 16.6, 7, 0, 4.6, 0, 'y', 24), '#3cb048', 'g'], [q.cyl(11.5, 11.5, .4, 0, 8.2, 0, 'y', 24), '#0c2810'], [q.box(2.4, 13, 2, -7, -2, 12, .8), '#90e898', 'g']] : [[q.cyl(13.4, 13.4, 16.4, 0, 0, 0, 'y', 24), '#2f9a3a', 'g'], [q.box(2.4, 16, 2, -7, 0, 11.6, .6), '#90e898', 'g']]);
const HEROES = [['#f4c020', '#2a7a5a', '#c83a2a'], ['#3aa858', '#f0e8d0', '#2a5a9a'], ['#8a5ac0', '#f4c850', '#3a2a4a'], ['#e8689a', '#fff0d0', '#6a3a8a'], ['#20a8a0', '#e8a030', '#1a5a50'], ['#f07820', '#fff8e8', '#c82818']];
/* an original wooden peg doll in a raincoat: feet at the origin, 22 units tall */
const hero = (k, pose) => {
  const [coat, scarf, boot] = HEROES[k], p = [[q.cyl(3.4, 5.6, 9, 0, 7.6, 0), coat, 'g'], [q.sph(5.2, 0, 17, 0), '#e8b888'], [q.sph(5.6, -.6, 19, -.4, 1, .82, 1), coat, 'g'], [q.cyl(6.2, 7, 1.2, 1.6, 19.4, 0), coat, 'g'], [q.sph(.85, 3.6, 17, 3.6), '#201410', 'g'], [q.sph(.85, 4.8, 17, .4), '#201410', 'g'], [q.sph(1.1, 4.8, 15.4, 2.6), '#e07060'], [q.tor(3.6, 1.4, 0, 0, 0).rotateX(PI / 2).translate(0, 12, 0), scarf], [q.box(2.4, 5, 2, -4.8, 10.5, 1, 1), scarf]];
  const leg = (x, y, z) => p.push([q.cyl(1.5, 1.5, 4, x, y + 2, z), tint(coat, .5)], [q.sph(2.2, x + 1, y + .9, z, 1.4, .8, 1), boot, 'g']);
  const arm = (x, y, z) => p.push([q.sph(1.7, x, y, z), '#e8b888'], [q.tube([[0, 11, z], [x * .6, (11 + y) / 2, z * 1.1], [x, y, z]], 1.3, 8), coat, 'g']);
  if (pose === 'j') { leg(-3.6, 3, 2); leg(3, .5, -2); arm(6, 17, 4.6); arm(-6, 9, -4.6); }
  else if (pose === 'a') { leg(-4, 0, 2.2); leg(3.6, 1.4, -2.2); arm(5.6, 9, 4.6); arm(-5, 9, -4.6); }
  else if (pose === 'b') { leg(3.6, 0, 2.2); leg(-4, 1.4, -2.2); arm(-4, 8, 4.8); arm(6, 10, -4.6); }
  else { leg(-1.8, 0, 2.2); leg(1.8, 0, -2.2); arm(1.5, 7.4, 5.2); arm(1.5, 7.4, -5.2); }
  return M(p);
};
const slug = f => M([[q.sph(8, 0, 5, 0, 1.25, .75, 1), '#c87a3a', 'g'], [q.sph(5.4, 6, 8, 0), '#d89050', 'g'], [q.cyl(.7, .7, 6, 8, 13, 3), '#d89050'], [q.cyl(.7, .7, 6, 8, 13, -3), '#d89050'], [q.sph(2, 8.6, 16.4, 3), '#fff8e0', 'g'], [q.sph(2, 8.6, 16.4, -3), '#fff8e0', 'g'], [q.sph(1, 10.2, 16.6, 3.6), '#140c08', 'g'], [q.sph(1, 10.2, 16.6, -2.4), '#140c08', 'g'], [q.sph(2.6, f ? -6 : -4, 1.6, 4, 1.6, .7, 1), '#8a4a20'], [q.sph(2.6, f ? 4 : 6, 1.6, -4, 1.6, .7, 1), '#8a4a20']]);
const urchin = f => { const p = [[q.sph(6.6, 0, 8, 0), '#5a3a8a', 'g'], [q.sph(1.9, 3.6, 9.6, 5.4), '#fff', 'g'], [q.sph(1.9, 5.8, 9.6, 1.6), '#fff', 'g'], [q.sph(.95, 4.4, 9.6, 6.8), '#111', 'g'], [q.sph(.95, 7.3, 9.6, 2), '#111', 'g']]; for (let i = 0; i < 9; i++) { const a = -.5 + i * .5 + (f ? .12 : 0); p.push([q.cone(1.7, 6.4, 0, 9.4, 0).rotateZ(a - PI / 2 * 0).translate(0, 8, 0), '#e8d8f4', 'x']); } return M(p); };
const shellbug = f => M([[q.sph(8, -1, 9, 0, 1, 1, .9), '#2f9a5a', 'g'], [q.tor(7.4, 1.5, 0, 0, 0).rotateX(PI / 2).translate(-1, 5.4, 0), '#f4e8c0', 'g'], [q.sph(4.4, 8, 12, 0), '#e8d060', 'g'], [q.sph(1.1, 10.6, 13.6, 2.4), '#111', 'g'], [q.sph(2.6, f ? -5 : -3, 2, 3.6, 1.5, .8, 1), '#c89030'], [q.sph(2.6, f ? 3 : 5, 2, -3.6, 1.5, .8, 1), '#c89030']]);
const shell = () => M([[q.sph(8, 0, 0, 0, 1, .78, .9), '#2f9a5a', 'g'], [q.tor(7.4, 1.5, 0, 0, 0).rotateX(PI / 2).translate(0, -3, 0), '#f4e8c0', 'g'], [q.sph(3, 0, 4.4, 6, 1, 1, .4, 6), '#6ac880', 'g']]);
const bat = f => { const p = [[q.sph(5.4, 0, 0, 0), '#4a2a6a', 'g'], [q.sph(1.3, 2, 1.4, 4.8), '#ffe040', 'e', 2], [q.sph(1.3, 4.8, 1.4, 1.8), '#ffe040', 'e', 2], [q.cone(1.6, 4, -2.4, 6, 0), '#4a2a6a'], [q.cone(1.6, 4, 2.4, 6, 0), '#4a2a6a']]; const lift = [7, 1, -6, 1][f]; for (const s of [-1, 1]) p.push([q.poly([[s * 4, 1], [s * 15, lift + 3], [s * 13, lift - 3], [s * 9, lift * .4 - 2], [s * 4, -3]], 1, .4).translate(0, 0, -.5), '#7a4a9a', 'g']); return M(p); };
const chomperPlant = () => M([[q.cyl(2, 2.4, 14, 0, -6, 0), '#2f8a3a'], [q.sph(8, 0, 4, 0, 1, .9, .9), '#c82838', 'g'], [q.sph(8.4, 0, 6.5, 0, 1, .28, .9), '#f4efe0', 'g'], ...[-4, 0, 4].map(x => [q.cone(1.3, 3.4, x, 8.6, 6), '#fff', 'g']), [q.sph(5, -5, -6, 0, 1.4, .35, .8), '#3fa848'], [q.sph(5, 5, -8, 0, 1.4, .35, .8), '#3fa848']]);
const coin = () => M([[q.cyl(5.6, 5.6, 1.8, 0, 0, 0, 'z', 24), '#ffc820', 'x'], [q.tor(4.2, .7, 0, 0, 1), '#fff0a0', 'x'], [q.box(1.4, 6, 2.2, 0, 0, .1, .4), '#c88a10', 'x']]);
const cherry = () => M([[q.sph(3.6, -3, -2, 0), '#d8142c', 'g'], [q.sph(3.6, 3.4, -3, 0), '#b81024', 'g'], [q.tube([[-2.6, 0, 0], [0, 6, 0], [3, -.4, 0]], .6, 10), '#3a7a1c']]);
const mush = () => M([[q.cyl(3.6, 4.4, 7, 0, -2.4, 0), '#f4e4c4'], [q.sph(8, 0, 2.4, 0, 1, .72, 1), '#d83a20', 'g'], [q.sph(2, -4, 5.4, 5.4, 1, 1, .5), '#fff', 'g'], [q.sph(2.4, 3.6, 5, 5.6, 1, 1, .5), '#fff', 'g'], [q.sph(.8, -1.6, -2, 4), '#181008'], [q.sph(.8, 1.6, -2, 4), '#181008']]);
const leafP = () => M([[q.sph(7, 0, 0, 0, 1.15, .62, .3), '#4ab838', 'g'], [q.box(14, .8, .8, -1, -.6, 2.2, .3), '#d8f0a0'], [q.cyl(.6, .6, 6, -8, -2.6, 0), '#6a4a1a']]);
const flower = () => { const p = [[q.sph(3.6, 0, 2, 2), '#ffd020', 'e', 1.3], [q.cyl(1, 1, 8, 0, -4, 0), '#2f8a3a']]; for (let i = 0; i < 6; i++) p.push([q.sph(3.2, Math.cos(i * PI / 3) * 5, 2 + Math.sin(i * PI / 3) * 5, 0, 1, 1, .5), '#ff6030', 'g']); return M(p); };
const veg = k => M([[[q.cone(4.4, 13, 0, 0, 0).rotateZ(PI), '#ff8a20', 'g'], [q.sph(3, 0, 8, 0, 1.4, 1, 1), '#3a9a2a']], [[q.sph(6, 0, 0, 0, 1, .88, 1), '#e0282a', 'g'], [q.sph(3, 0, 5.6, 0, 1.4, .4, 1.4), '#3a9a2a']], [[q.sph(6, 0, -1, 0, 1, 1.05, 1), '#c8c0a0'], [q.sph(3, 0, 6, 0, 1.2, 1.3, 1), '#4aa838']], [[q.sph(5, 0, 0, 0, .85, 1.15, .85), '#f8f0dc', 'g'], [q.sph(1.4, 1.6, 2, 3.8), '#5ab8e0', 'g']]][k]);
const flag = () => M([[q.cyl(1.4, 1.4, 150, 0, 75, 0), '#d8dce4', 'x'], [q.sph(3.6, 0, 152, 0), '#ffc820', 'x'], [q.poly([[0, 146], [-30, 134], [0, 122]], 1.6, .6).translate(0, 0, -.8), '#28b848', 'g'], [q.sph(4, -10, 134, 1.4, 1, 1, .3), '#fff', 'g'], [q.box(17, 8, 17, 0, 3, 0, 1.5), '#8a8478']]);
const boss = n => M([[q.sph(15, 0, 15, 0, 1.1, 1, 1), n === 2 ? '#b8426a' : '#7a3aa8', 'g'], [q.sph(9, 6, 9, 9, 1.2, 1, .6), '#f4d8a0'], [q.sph(3.6, 7, 21, 12), '#fff', 'g'], [q.sph(3.6, -4, 21, 13), '#fff', 'g'], [q.sph(1.8, 8.4, 20.4, 15), '#181008', 'g'], [q.sph(1.8, -2.6, 20.4, 16), '#181008', 'g'], [q.box(8, 1.6, 2, 7, 25.4, 13, .5).translate(-7, -25.4, 0).rotateZ(-.35).translate(7, 25.4, 0), '#281018'], [q.box(8, 1.6, 2, -4, 25.4, 14, .5).translate(4, -25.4, 0).rotateZ(.35).translate(-4, 25.4, 0), '#281018'], [q.cone(3.4, 10, -9, 32, 0).rotateZ(0), '#f4e8c0', 'g'], [q.cone(3.4, 10, 9, 32, 0), '#f4e8c0', 'g'], [q.sph(5.4, -9, 3, 7, 1.4, .8, 1), '#5a2030'], [q.sph(5.4, 9, 3, 7, 1.4, .8, 1), '#5a2030']]);
const fireb = () => { const g = M([[q.sph(3.4, 0, 0, 0), '#fff0b0', 'e', 2.6], [q.sph(5, 0, 0, 0), '#ff6a10', 'a']]); g.add(N.halo('#ff7a1a', 17, 1.5)); return g; };
let hp = {};
const hopper = ver => ({
  tilt: .13,
  moodKey: () => LV.theme || 0,
  mood: th => [{ az: -.55, el: .7, sun: '#fff2d8', power: 2.6, env: .85, sky: { top: '#5fa8f0', mid: '#98ccf4', hor: '#e0f2ff' } }, { az: -.9, el: .34, sun: '#ffb068', power: 2.8, env: .7, sky: { top: '#a85878', mid: '#f08a58', hor: '#ffd8a0' }, film: { sat: 1.14 } }, { az: .7, el: .6, sun: '#a0b8ff', power: 1.5, env: .65, sky: { top: '#10143a', mid: '#24305a', hor: '#4a5a9a' }, film: { exposure: 1.1, bloom: .34 } }, { az: -.2, el: .5, sun: '#e8a890', power: 1.8, env: .5, sky: { top: '#17161f', mid: '#2a2030', hor: '#6a3a3a' }, film: { exposure: 1.1, bloom: .3 } }][th],
  make(n) {
    const [k, a, b] = n.split(':');
    return { soil: () => soil(+a, +b), brick: bricks, q: qblock, stone: () => plainBlock('#8a8890'), used: () => plainBlock('#8a6040'), pipecap: () => pipe(true), pipebody: () => pipe(false), hero: () => hero(+a, b), slug: () => slug(+a), urchin: () => urchin(+a), shellbug: () => shellbug(+a), shell, bat: () => bat(+a), plant: chomperPlant, coin, cherry, mush, leafp: leafP, flower, veg: () => veg(+a), flag, boss: () => boss(+a), fire: fireb, egg: () => M([[q.sph(4.4, 0, 0, 0, 1, 1.2, 1), '#f8f0dc', 'g']]), pip: () => M([[q.sph(3, 0, 0, 0), '#e8303a', 'g']]), star: () => M([[q.sph(1.8, 0, 0, 0, 1, 1, 1, 6), '#ffe060', 'e', 2.4]]), swirl: () => M([[q.tor(16, 1.2, 0, 0, 0, 4), '#ffecc8', 'e', 1]]), shadow: () => M([[q.cyl(8, 8, .4, 0, 0, 0, 'y'), '#08060a', 'a']]) }[k];
  },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, th = LV.theme || 0, cam = Math.round(LV.cam * 4) / 4, N_ = ver, s = SKIES[th], p = PL;
    stat('sky', th + A3.viewKey(), g => {
      const sky = ground((k, b) => { const gr = k.createLinearGradient(0, b.y0, 0, GYp); gr.addColorStop(0, s[0]); gr.addColorStop(1, s[1]); k.fillStyle = gr; k.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); if (th > 1) { const r = G3.rng(th); for (let i = 0; i < 140; i++) { k.fillStyle = 'rgba(230,235,255,' + (.2 + r() * .6) + ')'; k.fillRect(b.x0 + r() * (b.x1 - b.x0), r() * 120, 1, 1); } } }, { z: -150, rough: 1 }); sky.traverse(o => { o.receiveShadow = false; }); g.add(sky); /* a painted sky takes no shadows */
    });
    const hills = stat('hills', th + A3.viewKey(), g => {
      const r = G3.rng(21 + th), far = [], near = [];
      for (let x = -700; x < 900; x += 86) { far.push([q.sph(70, x + r() * 30, -H / 2 + 16 - r() * 20, -110, 1, 1.1 + r() * .5, .4), tint(s[3], th > 1 ? .45 : .72)]); if (x % 172 === 16 || r() < .7) near.push([q.sph(34, x + 40 + r() * 30, -H / 2 + 34 - r() * 14, -62, 1.3, 1, .5), tint(s[3], th > 1 ? .7 : .95)]); }
      for (let x = -690; x < 900; x += 130) { const y = H * .22 + r() * H * .2; for (let i = 0; i < 3; i++) far.push([q.sph(11 + r() * 6, x + i * 13, y - (i === 1 ? 0 : 5), -96, 1, .72, .7), th > 1 ? '#4a4a7a' : '#ffffff']); if (th < 2) near.push([q.cyl(2, 3, 22, x + 70, -H / 2 + 56, -52), '#6a4a2c'], [q.sph(14, x + 70, -H / 2 + 74, -52, 1, 1.15, .8), tint(s[3], 1.15)]); }
      g.add(M(far)); const n_ = M(near); n_.name = 'near'; g.add(n_);
    });
    hills.position.x = -((cam * .12) % 344); hills.getObjectByName('near').position.x = -((cam * .1) % 260);
    stat('frame', A3.viewKey(), g => { const v = A3.view, parts = []; const lw = -W / 2 - v.x0 - W / 2 + W / 2; for (const [x0, x1] of [[v.x0 - 60, -W / 2 - 3], [W / 2 + 3, v.x1 + 60]]) { const w = x1 - x0; if (w > 1) { parts.push([q.box(w, v.y1 - v.y0 + 80, 8, (x0 + x1) / 2, (v.y0 + v.y1) / 2, 26, 1), '#3a1c18']); for (let x = x0 + 6; x < x1; x += 15) parts.push([q.cyl(6, 8, v.y1 - v.y0 + 80, x, (v.y0 + v.y1) / 2, 30), '#8a242c']); } } parts.push([q.box(6, v.y1 - v.y0 + 80, 14, -W / 2 - 3, (v.y0 + v.y1) / 2, 34, 1.5), '#c8943a', 'g'], [q.box(6, v.y1 - v.y0 + 80, 14, W / 2 + 3, (v.y0 + v.y1) / 2, 34, 1.5), '#c8943a', 'g']); g.add(M(parts)); });
    const x0 = Math.floor(cam / T), x1 = Math.min(LV.len - 1, x0 + 19);
    for (let x = x0; x <= x1; x++) for (let y = 0; y < 15; y++) {
      const t = LV.tiles[x] && LV.tiles[x][y]; if (!t) continue; const cx = x * T - cam + T / 2, cy = y * T + T / 2;
      if (t === 1) put('soil:' + th + ':' + (y > 0 && LV.tiles[x][y - 1] !== 1 ? 1 : 0), cx, cy);
      else if (t === 5) { const left = !(LV.tiles[x - 1] && LV.tiles[x - 1][y] === 5); if (left || x === x0) { const lx = left ? cx + T / 2 : cx - T / 2; put(!LV.tiles[x][y - 1] ? 'pipecap' : 'pipebody', lx, cy); } }
      else put({ 2: 'brick', 3: 'q', 4: 'stone', 6: 'used' }[t] || 'stone', cx, cy, t === 3 ? Math.sin(A.t * 4) * .6 : 0);
    }
    put('flag', LV.flag * T - cam + 7.5 + 14, GYp);
    const inX = x => x > -24 && x < W + 24;
    const gs = (x, w, y) => { const o = put('shadow', x, y === undefined ? GYp - .3 : y, 6, 1); o.scale.set(w / 8, 1, w / 10); };
    if (N_ !== 2) LV.coins.forEach((k, i) => { const x = k[0] * T - cam; if (inX(x)) put('coin', x, k[1] * T).rotation.y = A.t * 4 + i; });
    for (const k of LV.plants || []) if (!k.dead && k.h >= 1 && inX(k.cx - cam)) put('plant', k.cx - cam, k.ty - k.h + 10, -6);
    for (const e of LV.en) {
      const x = e.x - cam + 6; if (!inX(x)) continue; const f = Math.floor(A.t * 6 + e.x * .05) % 2, right = e.vx > 0, face = right ? 0 : PI;
      let o;
      if (e.dead) { o = put(e.type === 'bat' ? 'bat:1' : e.type === 'spike' ? 'urchin:0' : e.kp ? 'shell' : 'slug:0', x, e.y + e.h); o.scale.y = .25; continue; }
      if (e.type === 'bat') { o = put('bat:' + [0, 1, 2, 1][Math.floor(A.t * 14) % 4], x, e.y + 5, 2); o.rotation.y = right ? .25 : -.25; }
      else {
        gs(x, 8, e.y + e.h);
        if (e.type === 'spike') o = put('urchin:' + f, x, e.y + e.h);
        else if (e.kp) { if (e.shell) { o = put('shell', x, e.y + e.h - 6.5); if (e.vx) o.rotation.y = A.t * 18; } else o = put('shellbug:' + f, x, e.y + e.h); }
        else o = put('slug:' + f, x, e.y + e.h);
        if (!e.shell) o.rotation.y = face;
        if (e.stun > 0) { o.rotation.z = PI; o.position.y += 14; }
      }
      if (e.stun > 0) for (let k = 0; k < 3; k++) { const a = A.t * 6 + k * 2.1; put('star', x + Math.cos(a) * 8, e.y - 6 + Math.sin(a) * 2.4, 12); }
    }
    for (const i of LV.it) { const x = i.x - cam + 6; gs(x, 6, i.y + 13); put(i.type === 'l' ? 'leafp' : i.type === 'f' ? 'flower' : 'mush', x, i.y + 6, 3); }
    for (const v of LV.veg || []) put('veg:' + v.k, v.x - cam + 5, v.y + 4, 3);
    if (N_ === 2) for (const k of LV.cher) put('cherry', k[0] * T - cam, k[1] * T + Math.sin(A.t * 4 + k[0]));
    for (const k of LV.proj || []) { if (k.boss) put('egg', k.x - cam + 4, k.y + 4, 6).rotation.z = A.t * 9; else { put('fire', k.x - cam + 3, k.y + 3, 6, .7); lamp(k.x - cam + 3, k.y + 3, 14, '#ff8a1f', 1.6, 40); } }
    for (const k of LV.thr || []) put(k.src ? (k.src.type === 'spike' ? 'urchin:0' : k.src.type === 'bat' ? 'bat:1' : 'slug:0') : 'veg:' + k.k, k.x - cam + 5, k.y + 5, 6, .9).rotation.z = A.t * 10;
    for (const f of LV.fb || []) { put('fire', f.x - cam + 3, f.y + 3, 6); lamp(f.x - cam + 3, f.y + 3, 16, '#ff7a1a', 2.6, 52); }
    const B = LV.boss;
    if (B && !B.dead && !(B.inv > 0 && Math.floor(A.t * 14) % 2)) { const bx = B.x - cam + B.w / 2; gs(bx, 16, B.y + B.h); const o = put('boss:' + N_, bx, B.y + B.h, 4); o.rotation.y = (p.x - cam) < bx ? -.45 : .45; for (let i = 0; i < B.hp; i++) put('pip', bx - 8 + i * 8, B.y - 16, 8); }
    if (N_ === 3) { const gx = LV.flag * T - cam + 8, gi = Math.floor(A.t * 3) % 3; if (inX(gx)) { put(['mush', 'coin', 'flower'][gi], gx, 2 * T + 6, 8); c.strokeStyle = '#f3ead6'; c.lineWidth = 2; c.strokeRect(gx - 13, 2 * T - 7, 26, 26); } }
    if (!(p.inv > 0 && Math.floor(A.t * 16) % 2)) {
      const hk = N_ === 2 ? (A3.ST().char | 0) & 3 : N_ === 3 && p.pw === 2 ? 4 : N_ === 3 && p.pw === 3 ? 5 : 0, ps = !p.ground ? 'j' : Math.abs(p.vx) > 10 ? ['a', 's', 'b', 's'][Math.floor(A.t * 11) % 4] : 's', big = p.h > 16, hh = big ? 32 : 22, cx = p.x - cam + 6, fy = p.y + p.h;
      if (p.ground) gs(cx, 6.5, fy);
      const o = put('hero:' + hk + ':' + ps, cx, fy, 8, hh / 22); o.rotation.y = p.face < 0 ? PI - .32 : -.32; if (p.flyT > 0) o.rotation.z = -.25 * p.face;
      lamp(cx - 10, fy - hh - 12, 40, p.star > 0 ? ['#ffd23a', '#5affc0', '#ff7ad0', '#7ab8ff'][Math.floor(A.t * 12) % 4] : '#fff6e8', p.star > 0 ? 3 : .6, p.star > 0 ? 70 : 60);
      if (p.star > 0) for (let k = 0; k < 5; k++) { const a = A.t * 5 + k * 1.26; put('star', cx + Math.cos(a) * 13, fy - hh / 2 + Math.sin(a) * (hh * .6), 14); }
      if (N_ === 3 && p.spin > 0) put('swirl', cx, fy - hh / 2, 10).rotation.z = A.t * 30;
      if (p.held) put(p.held.e ? (p.held.e.type === 'spike' ? 'urchin:0' : p.held.e.type === 'bat' ? 'bat:1' : 'slug:0') : 'veg:' + p.held.k, cx, fy - hh - 5, 8, .9);
    }
    for (const k of LV.pops) tx(c, k.s, k.x - cam, k.y, 9.5, '#fff', 'center', 800);
    c.fillStyle = 'rgba(14,10,8,.78)'; c.fillRect(0, 0, W, 14); c.fillStyle = '#ffc820'; c.beginPath(); c.arc(9, 7, 4.5, 0, 7); c.fill();
    const t_ = (s_, x, col, al) => tx(c, s_, x, 10.4, 9.5, col, al, 800);
    t_(PL.coins || 0, 17, '#ffe6a0', 'left'); t_('Time ' + Math.max(0, Math.ceil(LV.time)), W / 2 + (N_ > 1 ? 22 : 0), LV.time < 30 ? '#ff9a86' : '#fff'); t_(Math.round(LV.cam / (LV.len * T - W + 1) * 100) + '%', W - 5, '#fff', 'right');
    if (N_ === 2) t_('🍒 ' + (p.cher || 0) + '/5' + (p.star > 0 ? '  ★ ' + Math.ceil(p.star) : ''), 46, '#ffd6d6', 'left');
    if (N_ === 3) { for (let i = 0; i < 6; i++) { c.fillStyle = p.pm * 6 > i ? (p.pm >= 1 && Math.floor(A.t * 8) % 2 ? '#fff' : '#ffc83a') : 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(44 + i * 8, 3.4); c.lineTo(51 + i * 8, 7); c.lineTo(44 + i * 8, 10.6); c.fill(); } if (p.pw) t_(['', '🍄', '🍃', '🌼'][p.pw], 102, '#fff'); }
  }
});
A3.games.hopper = hopper(1); A3.games.hopper2 = hopper(2); A3.games.hopper3 = hopper(3);

/* ---------------- Quack Shot: painted decoys over a toy pond, and an old sheepdog ---------------- */
const DUCKS = [['#7a5a3a', '#1c7a52', '#d8c8a8'], ['#c8502a', '#7a2030', '#f0d8a0'], ['#3a5ab8', '#20306a', '#d8e4f8'], ['#f0b820', '#ffd860', '#fff0b0']];
const duck = (ty, fr) => { const [body, head, chest] = DUCKS[ty] || DUCKS[0], k = ty === 3 ? 'x' : 'g', p = [[q.sph(11, -1, 0, 0, 1.55, 1, 1), body, k], [q.sph(8, 8, -2, 3, 1.1, 1, .9), chest, k], [q.sph(7.4, 15, 9, 0), head, k], [q.tor(5.6, 1.2, 0, 0, 0).rotateX(PI / 2).rotateZ(.6).translate(12, 5, 0), '#f8f4e8'], [q.cone(3.6, 9, 25, 7.6, 0, 'x').rotateZ(0), '#f08a18', 'g'], [q.sph(2, 18, 11.4, 5.6), '#fff', 'g'], [q.sph(1.15, 18.8, 11.4, 7.2), '#100a06', 'g'], [q.cone(5, 14, -21, 3, 0, 'x').rotateZ(0), body, k]];
  const lift = { u: 17, m: 3, d: -13, x: -4 }[fr]; const wing = z => q.poly([[-12, 1], [7, 3], [2, lift + (lift >= 0 ? 3 : -3)], [-9, lift], [-15, lift * .5]], 2.4, 1).translate(0, 0, z);
  p.push([wing(9), tint(body, .78), k], [wing(-12), tint(body, .62), k]); if (fr === 'x') p.push([q.box(5, 1.2, 1, 18, 11.4, 8.6, .3).translate(-18, -11.4, 0).rotateZ(.7).translate(18, 11.4, 0), '#100a06'], [q.box(5, 1.2, 1, 18, 11.4, 8.6, .3).translate(-18, -11.4, 0).rotateZ(-.7).translate(18, 11.4, 0), '#100a06']);
  return M(p); };
/* an original shaggy sheepdog, grey and white with a red collar */
const dog = face => { const fur = '#8a8a92', white = '#f0ede4', p = [[q.sph(15, 0, -20, -4, 1.15, 1.25, .9, 14), fur], [q.sph(10, 0, -18, 7, 1, 1.3, .7, 12), white], [q.sph(14, 0, 8, 0, 1.08, 1, .95, 14), white], [q.sph(9, -13, 10, -1, .7, 1.45, .8, 10), fur], [q.sph(9, 13, 10, -1, .7, 1.45, .8, 10), fur], [q.sph(7.6, 0, 1, 11, 1.25, .85, 1, 12), white], [q.sph(3.4, 0, 4, 18.6, 1.3, 1, 1), '#17120e', 'g'], [q.tor(10.4, 2.2, 0, 0, 0).rotateX(PI / 2.3).translate(0, -5.5, 1), '#c8242c', 'g'], [q.sph(2.8, 0, -9.4, 11), '#ffc830', 'x']];
  for (let i = 0; i < 9; i++) p.push([q.sph(4.4, -9 + i * 2.25, 18.4 - Math.abs(i - 4) * .7, 5 + (i % 2) * 1.6, 1, 1.3, 1, 8), i % 3 ? white : fur]);
  for (const s of [-1, 1]) { if (face === 'laugh') p.push([q.tor(2.6, .8, s * 5.4, 10, 13.4, PI), '#17120e']); else p.push([q.sph(2.6, s * 5.4, 10, 12.4), '#fff', 'g'], [q.sph(1.5, s * 5.4, 9.8, 14.4), '#17120e', 'g']); p.push([q.sph(5.4, s * 11, -30, 9, 1, .8, 1.2, 10), white]); }
  if (face === 'laugh') p.push([q.sph(4.4, 0, -3.4, 14, 1.2, .9, .6), '#5a1a20'], [q.sph(2.6, 0, -5.2, 15.4, 1, 1, .5), '#f07080', 'g']); else if (face === 'happy') p.push([q.sph(3, 0, -4, 14.6, 1, 1.4, .5), '#f07080', 'g']);
  return M(p); };
const reed = seed => { const r = G3.rng(seed), p = []; for (let i = 0; i < 9; i++) { const x = (r() - .5) * 30, h = 26 + r() * 36, lean = (r() - .5) * 14; p.push([q.tube([[x, 0, r() * 8], [x + lean * .3, h * .6, 4], [x + lean, h, 4]], 1.1, 8), r() < .5 ? '#3a7a2c' : '#5a8a30']); if (i % 3 === 0) p.push([q.sph(2.8, x + lean, h - 1, 4, 1, 2.6, 1, 8), '#6a3a1c']); } return M(p); };
A3.games.duck = {
  tilt: .1,
  moodKey: () => (DK.p || lvp(1)).sky,
  mood: k => { const s = SKY[k], night = !!NIGHT[k]; return night ? { az: .5, el: .6, sun: '#a8bcff', power: 1.5, env: .75, sky: { top: s[0], mid: s[1], hor: s[1] }, film: { exposure: 1.14, bloom: .36 } } : { az: -.6, el: k === 1 ? .3 : .68, sun: k === 1 ? '#ffb878' : k === 3 ? '#ffd8e8' : '#fff4e0', power: 2.6, env: .9, sky: { top: s[0], mid: s[1], hor: s[1] }, film: { exposure: .98 } }; },
  make(n) { const [k, a, b] = n.split(':'); return { duck: () => duck(+a, b), dog: () => dog(a), shot: () => M([[q.cyl(3.4, 3.4, 9, 0, 0, 0), '#c82c28', 'g'], [q.cyl(3.6, 3.6, 4, 0, -6, 0), '#e8c050', 'x']]), spent: () => M([[q.cyl(3.4, 3.4, 9, 0, 0, 0), '#4a4040'], [q.cyl(3.6, 3.6, 4, 0, -6, 0), '#6a5a40']]), aim: () => M([[q.tor(10, 1.1, 0, 0, 0), '#ffffff', 'e', 1.6], [q.box(9, 1.6, 1, -14, 0, 0, .3), '#ffffff', 'e', 1.6], [q.box(9, 1.6, 1, 14, 0, 0, .3), '#ffffff', 'e', 1.6], [q.box(1.6, 9, 1, 0, -14, 0, .3), '#ffffff', 'e', 1.6], [q.box(1.6, 9, 1, 0, 14, 0, .3), '#ffffff', 'e', 1.6]]) }[k]; },
  frame(c, api) {
    const { put, stat, lamp, W, H } = api, p = DK.p || lvp(1), k = p.sky, night = !!NIGHT[k], t = performance.now() / 1000, GY = 348, s = SKY[k];
    stat('pond', k + A3.viewKey(), g => {
      g.add(ground((x, b) => { const gr = x.createLinearGradient(0, b.y0, 0, GY); gr.addColorStop(0, s[0]); gr.addColorStop(1, s[1]); x.fillStyle = gr; x.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); const r = G3.rng(k + 1); if (night) for (let i = 0; i < 170; i++) { x.fillStyle = 'rgba(230,235,255,' + (.2 + r() * .7) + ')'; x.fillRect(b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (220 - b.y0), 1.1, 1.1); } }, { z: -190, rough: 1 }));
      const v = A3.view, r = G3.rng(40 + k), land = [], orb = M([[q.sph(night ? 19 : 24, 0, 0, 0), night ? '#f4f0d8' : '#fff2c0', 'e', night ? 1.2 : 1.6]]); orb.position.set(W * .3, H * .3, -170); g.add(orb); g.add(N.halo(night ? '#c0ccff' : '#ffe8a0', night ? 100 : 150, .3).translateX(W * .3).translateY(H * .3).translateZ(-175));
      for (let x = v.x0 * 1.5; x < v.x1 * 1.5; x += 62) land.push([q.sph(58, x + r() * 30, H / 2 - 306 - r() * 14, -130, 1, .75 + r() * .7, .4), tint(HILL[k], .8 + r() * .25)]);
      for (let x = v.x0 * 1.3; x < v.x1 * 1.3; x += 24) { const h = 14 + r() * 34; land.push([q.cone(9 + r() * 6, h, x, H / 2 - 318 + h / 2, -90 - r() * 12), tint(s[3], .7 + r() * .4)]); }
      if (!night) for (let i = 0; i < 6; i++) { const x = v.x0 + r() * (v.x1 - v.x0), y = H / 2 - 30 - r() * 110; for (let j = 0; j < 3; j++) land.push([q.sph(10 + r() * 7, x + j * 14, y - (j === 1 ? 0 : 4), -150, 1, .65, .6), '#ffffff']); }
      g.add(M(land));
      const w = water((v.x1 - v.x0) * 1.3, 190, tint(s[1], .42), 3, { rough: .06, flow: [.02, .01] }); w.rotation.x = -PI / 2 + .5; w.position.set(0, -H / 2 + 48, -40); g.add(w);
      g.add(slab(v.x0 + W / 2 - 40, GY + 36, v.x1 - v.x0 + 80, 120, -40, 8, s[3], 'm', 8));
      for (let i = 0; i < 24; i++) { const x = v.x0 + (i + r() * .7) / 24 * (v.x1 - v.x0), o = reed(i + 3); o.position.set(x, H / 2 - GY - 42 + r() * 8, Math.abs(x) < W * .4 ? 14 : -20 - r() * 20); o.scale.setScalar(Math.abs(x) < W * .34 ? .55 : .8 + r() * .7); g.add(o); }
    });
    for (const d of DK.ducks) { if (d.st === 'got' || d.st === 'gone') continue; const left = d.vx < 0; let f = 'x', rz = 0; if (d.st === 'fall') rz = (Math.sin(d.fr) * .7 + d.fr * .3) * (left ? -1 : 1); else if (d.st !== 'stun') { f = ['u', 'm', 'd', 'm'][Math.floor(t * 14 + d.ph) % 4]; rz = (d.vy || 0) * .0022 * (left ? -1 : 1); }
      const o = put('duck:' + (d.type || 0) + ':' + f, d.x, d.y, -8, 1.06, rz); o.rotation.y = left ? PI - .3 : .3; o.visible = !(d.ghost && Math.sin(t * 5 + d.ph) < -.2); if (d.type === 3) lamp(d.x, d.y, 20, '#ffc83a', 2.4, 80); else if (night) lamp(d.x, d.y - 24, 30, '#c8d8ff', 1, 50); }
    const dg = DK.dog;
    if (dg.st !== 'gone') {
      if (dg.st === 'walk' || dg.st === 'jump') { let x, y, sn = 0; if (dg.st === 'walk') { const u = Math.min(1, DK.pt / 2.1); x = -30 + u * 170; sn = Math.sin(DK.pt * 5) > .2 && u < .85; y = GY + 4 - Math.abs(Math.sin(DK.pt * 9)) * 1.6; } else { const j = (DK.pt - 2.1) / .8; x = 140 + j * 40; y = GY + 4 - Math.sin(Math.min(1, j) * PI) * 70 + Math.max(0, j - .55) * 60; }
        const o = put('dog:' + (sn ? 'sniff' : 'happy'), x, y - 26, 22, .95); o.rotation.y = .6; o.rotation.z = sn ? -.28 : 0; if (sn) tx(c, DK.sn || 'sniff sniff', x + 18, y - 66, 10, '#fff', 'center', 800); }
      else { const base = GY + 46 - dg.r * 64, bob = dg.st === 'dance' ? Math.abs(Math.sin(t * 9)) * 9 : 0, by = base - bob - 28, face = dg.st === 'laugh' ? 'laugh' : 'happy';
        const o = put('dog:' + face, dg.x, by, 24, 1); o.rotation.z = dg.st === 'dance' ? Math.sin(t * 9) * .12 : dg.st === 'laugh' ? Math.sin(t * 22) * .05 : 0;
        if (dg.st !== 'laugh') { const n = dg.st === 'dance' ? Math.min(2, Math.max(1, dg.n)) : Math.min(2, dg.n); if (n >= 1) put('duck:0:x', dg.x - 28, by - 26, 30, .75, 1.35); if (n >= 2) put('duck:0:x', dg.x + 28, by - 26, 30, .75, -1.35); }
        const say = dg.st === 'laugh' ? (dg.say || 'HA HA HA!') : dg.st === 'dance' ? (dg.say || 'YIPPEE!') : (dg.r > .6 ? dg.say : ''); if (say) tx(c, say, Math.max(62, Math.min(W - 62, dg.x)), by - 44 - (dg.st === 'laugh' ? Math.abs(Math.sin(t * 12)) * 4 : 0), 13, dg.st === 'laugh' ? '#fff1a0' : '#b6ffc0', 'center', 800); }
    }
    c.fillStyle = 'rgba(14,10,8,.8)'; c.fillRect(0, H - 46, W, 46); c.fillStyle = 'rgba(236,200,130,.5)'; c.fillRect(0, H - 46, W, 1);
    tx(c, 'SHOTS', 10, H - 33, 8.5, '#e9e4d6', 'left', 800); const n = Math.max(4, DK.shotsMax || 4), st_ = Math.min(14, 78 / n);
    c.clearRect(8, H - 30, 82, 28); for (let i = 0; i < n; i++) put(i < DK.shots && DK.phase === 'fly' ? 'shot' : 'spent', 16 + i * st_, H - 17, 20, 1);
    tx(c, 'HITS', 96, H - 33, 8.5, '#e9e4d6', 'left', 800); const sp = Math.min(20, 150 / p.tot);
    for (let i = 0; i < p.tot; i++) { const rs = DK.res[i], x = 104 + i * sp; c.fillStyle = rs === 1 ? '#ffc83a' : rs === 2 ? '#7a3a34' : (i === DK.base && DK.phase === 'fly') ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(x, H - 17, sp * .36, sp * .3, 0, 0, 7); c.fill(); if (rs === 2) { c.strokeStyle = '#ff6a50'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 3.5, H - 21); c.lineTo(x + 3.5, H - 14); c.moveTo(x + 3.5, H - 21); c.lineTo(x - 3.5, H - 14); c.stroke(); } }
    tx(c, 'Need ' + p.q, W - 9, H - 33, 9.5, '#ffd98a', 'right', 800);
    if (DK.phase === 'fly' && DK.p) { const tr = Math.max(0, DK.wt / DK.p.time); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, 5); c.fillStyle = tr < .3 ? '#ff5a4a' : '#ffc83a'; c.fillRect(0, 0, W * tr, 5); }
    if (DK.aim) { const a = DK.aim, al = Math.max(0, a.t / .35); put('aim', a.x, a.y, 30, .8 + (1 - al) * 1.2); lamp(a.x, a.y, 34, a.hit ? '#ff8060' : '#ffe0a0', al * 4, 90); }
    if (DK.phase === 'fly' && DK.shots <= 0 && DK.ducks.some(d => d.st === 'fly')) tx(c, 'Out of shots!', W / 2, 60, 15, '#fff', 'center', 800);
    if (DK.phase === 'intro' && DK.pt > .2 && DK.pt < 2) { plate(c, W / 2 - 104, H * .2 - 4, 208, 48); tx(c, WN[k], W / 2, H * .2 + 16, 13, '#ffd98a', 'center', 800); tx(c, 'Round ' + A.level + ' · hit ' + p.q + ' of ' + p.tot, W / 2, H * .2 + 34, 12.5, '#fff', 'center', 600); }
    lamp(W * .15, 60, 80, night ? '#b8c8ff' : '#fff4d8', .8, 260);
  }
};
})();
