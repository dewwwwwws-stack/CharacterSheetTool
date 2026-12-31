// ═══════════════════════════════════════════════════════════════════════
// DICE 3D - the dice roller's optional 3D dice
// No libraries: real polyhedra drawn on a canvas, thrown with a small
// rigid-body simulation (gravity, corner impacts, friction that makes them
// tumble, rocking to rest on a face). The roller decides every number first;
// once a throw has been worked out, each die is relabelled by one of its own
// symmetry turns so the face that physically lands on top carries that number.
// Two places to roll: inside the roller panel's tray, or across the sheet.
// window.Dice3D = { throw(dice, opt), clear(), redraw(), busy() }
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  // ── vectors, quaternions ─────────────────────────────────────────────
  const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  const Q = {
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]],
    axis: (ax, ang) => { const s = Math.sin(ang / 2), n = V.norm(ax); return [Math.cos(ang / 2), n[0] * s, n[1] * s, n[2] * s]; },
    rot: (q, p) => { const u = [q[1], q[2], q[3]], s = q[0]; const t = V.mul(V.cross(u, p), 2); return V.add(V.add(p, V.mul(t, s)), V.cross(u, t)); },
    fromTo: (a, b) => { const d = V.dot(a, b); if (d < -0.9999) { let ax = V.cross([1, 0, 0], a); if (V.len(ax) < 1e-3) ax = V.cross([0, 1, 0], a); return Q.axis(ax, Math.PI); }
      const c = V.cross(a, b), q = [1 + d, c[0], c[1], c[2]], l = Math.hypot(...q); return q.map(x => x / l); }
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const randAxis = () => V.norm([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]);
  function slerp(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(x => -x); d = -d; }
    if (d > 0.9995) { const r = a.map((x, i) => x + (b[i] - x) * t), l = Math.hypot(...r); return r.map(x => x / l); }
    const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s; return a.map((x, i) => x * wa + b[i] * wb);
  }

  // ── the dice ─────────────────────────────────────────────────────────
  const PHI = (1 + Math.sqrt(5)) / 2;
  function icosa() {
    const v = []; [-1, 1].forEach(a => [-1, 1].forEach(b => { v.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]); }));
    const f = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
      const e = (p, q) => Math.abs(V.len(V.sub(v[p], v[q])) - 2) < 1e-6; if (e(i, j) && e(j, k) && e(i, k)) f.push([i, j, k]); }
    return { v, f };
  }
  // the number on each face, in the order build() makes the faces
  const LAYOUT = {6: [1, 6, 2, 5, 4, 3], 8: [1, 7, 6, 4, 5, 3, 2, 8], 12: [1, 11, 9, 6, 5, 10, 7, 8, 3, 12, 2, 4], 20: [19, 1, 17, 9, 7, 5, 13, 15, 10, 3, 11, 12, 4, 8, 14, 20, 6, 18, 16, 2]};
  function build(kind) {
    let v, f;
    if (kind === 4) { v = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]; f = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]; }
    else if (kind === 6) { v = []; [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => v.push([x, y, z])))); f = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]; }
    else if (kind === 8) { v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; f = []; [0, 1].forEach(a => [2, 3].forEach(b => [4, 5].forEach(c => f.push([a, b, c])))); }
    else if (kind === 20) { ({ v, f } = icosa()); }
    else if (kind === 12) {
      const I = icosa(); v = I.f.map(t => V.norm(V.mul(V.add(V.add(I.v[t[0]], I.v[t[1]]), I.v[t[2]]), 1 / 3)));
      f = I.v.map((p, vi) => { const around = I.f.map((t, i) => [t, i]).filter(([t]) => t.includes(vi)).map(([, i]) => i);
        const ax = V.norm(p), ref = V.norm(V.sub(v[around[0]], V.mul(ax, V.dot(v[around[0]], ax)))), r2 = V.cross(ax, ref);
        return around.sort((a, b) => Math.atan2(V.dot(v[a], r2), V.dot(v[a], ref)) - Math.atan2(V.dot(v[b], r2), V.dot(v[b], ref))); });
    } else { // d10: pentagonal trapezohedron, the points' height solved so every kite is flat
      const a = 0.105, U = k => [Math.cos(k * 2 * Math.PI / 5), Math.sin(k * 2 * Math.PI / 5), a], L = k => [Math.cos((k + .5) * 2 * Math.PI / 5), Math.sin((k + .5) * 2 * Math.PI / 5), -a];
      const n = V.cross(V.sub(L(0), U(0)), V.sub(U(1), U(0))); const h = V.dot(n, U(0)) / n[2];
      v = [[0, 0, h], [0, 0, -h]]; for (let k = 0; k < 5; k++) v.push(U(k), L(k));
      const u = k => 2 + 2 * (k % 5), l = k => 3 + 2 * (k % 5); f = [];
      for (let k = 0; k < 5; k++) { f.push([0, u(k), l(k), u(k + 1)]); f.push([1, l(k), u(k + 1), l(k + 1)]); }
    }
    const c = V.mul(v.reduce((s, p) => V.add(s, p), [0, 0, 0]), 1 / v.length); v = v.map(p => V.sub(p, c));
    const R = Math.max(...v.map(V.len)); v = v.map(p => V.mul(p, 1 / R));
    const faces = f.map(ix => { const pts = ix.map(i => v[i]); const cen = V.mul(pts.reduce((s, p) => V.add(s, p), [0, 0, 0]), 1 / pts.length);
      let n = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0]))); if (V.dot(n, cen) < 0) { ix = ix.slice().reverse(); n = V.mul(n, -1); }
      let inr = Infinity; for (let i = 0; i < ix.length; i++) { const p = v[ix[i]], q = v[ix[(i + 1) % ix.length]], e = V.sub(q, p); const t = Math.max(0, Math.min(1, V.dot(V.sub(cen, p), e) / V.dot(e, e))); inr = Math.min(inr, V.len(V.sub(cen, V.add(p, V.mul(e, t))))); }
      return { ix, n, c: cen, inr }; });
    faces.forEach(g => {
      if (kind === 6) { const m = V.mul(V.add(v[g.ix[0]], v[g.ix[1]]), 0.5); g.up = V.norm(V.sub(m, g.c)); }
      else if (kind === 10) { const pole = g.ix.includes(0) ? 0 : 1; g.pole = pole; g.up = V.norm(V.sub(v[pole], g.c)); }
      // neighbouring numbers line up instead of pointing at random corners
      else { const P = V.norm(v[0]), pr = V.sub(P, V.mul(g.n, V.dot(P, g.n))); g.up = V.len(pr) > 1e-6 ? V.norm(pr) : V.norm(V.sub(v[g.ix[0]], g.c)); }
    });
    const opp = i => faces.findIndex((g, j) => j !== i && V.dot(g.n, faces[i].n) < -0.98);
    if (kind === 10) {
      // odd numbers round one point, even round the other; opposite faces add up to 9 (0 stands for 10)
      const top = faces.map((g, i) => [g, i]).filter(([g]) => g.pole === 0).sort((a, b) => Math.atan2(a[0].c[1], a[0].c[0]) - Math.atan2(b[0].c[1], b[0].c[0]));
      [1, 7, 3, 9, 5].forEach((val, k) => { const [g, i] = top[k]; g.val = val; faces[opp(i)].val = (9 - val) || 10; });
    } else if (kind !== 4) {
      // laid out like real dice: opposite faces add up to the number of sides + 1; on the d6, 1-2-3 run
      // counter-clockwise round their corner; the d8, d12 and d20 are numerically balanced (no two consecutive numbers
      // side by side, the numbers round each corner adding up to about the same), and the d20's 20 sits between 2, 8 and 14
      const N = faces.length, L = LAYOUT[kind];
      const ok = L && L.length === N && L.every((x, i) => x + L[opp(i)] === N + 1);
      if (ok) faces.forEach((g, i) => { g.val = L[i]; });
      else {
        const val = new Array(N).fill(0); let next = 1;
        for (let i = 0; i < N; i++) { if (val[i]) continue; while (val.includes(next)) next++; val[i] = next; const o = opp(i); if (o >= 0) val[o] = N + 1 - next; }
        faces.forEach((g, i) => { g.val = val[i]; });
      }
    }
    const sh = { v, faces, kind, vval: kind === 4 ? [1, 2, 3, 4] : null };
    sh.sym = symmetries(sh);
    // the size of the rounding (the same as in block 98): rd is the ball at each corner, ci how far in its middle sits
    sh.D = V.dot(sh.faces[0].n, sh.faces[0].c); sh.rd = sh.D * ({ 4: .16, 6: .17, 8: .1, 10: .09, 12: .075, 20: .06 })[kind]; sh.ci = (sh.D - sh.rd) / sh.D;
    return sh;
  }
  // every rotation that maps a die's shape onto itself
  function matToQ(m) {
    const tr = m[0][0] + m[1][1] + m[2][2]; let w, x, y, z;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m[2][1] - m[1][2]) / s; y = (m[0][2] - m[2][0]) / s; z = (m[1][0] - m[0][1]) / s; }
    else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; w = (m[2][1] - m[1][2]) / s; x = s / 4; y = (m[0][1] + m[1][0]) / s; z = (m[0][2] + m[2][0]) / s; }
    else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; w = (m[0][2] - m[2][0]) / s; x = (m[0][1] + m[1][0]) / s; y = s / 4; z = (m[1][2] + m[2][1]) / s; }
    else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; w = (m[1][0] - m[0][1]) / s; x = (m[0][2] + m[2][0]) / s; y = (m[1][2] + m[2][1]) / s; z = s / 4; }
    const l = Math.hypot(w, x, y, z); return [w / l, x / l, y / l, z / l];
  }
  const frameOf = (a, b) => { const e1 = V.norm(a), e2 = V.norm(V.sub(b, V.mul(e1, V.dot(b, e1)))); return [e1, e2, V.cross(e1, e2)]; };
  function symmetries(sh) {
    const vs = sh.v, a = vs[0], b = vs.find(p => Math.abs(V.dot(V.norm(p), V.norm(a))) < 0.9), out = [], F1 = frameOf(a, b);
    vs.forEach(a2 => vs.forEach(b2 => {
      if (Math.abs(V.len(a2) - V.len(a)) > 1e-6 || Math.abs(V.len(b2) - V.len(b)) > 1e-6 || Math.abs(V.dot(a2, b2) - V.dot(a, b)) > 1e-6) return;
      const F2 = frameOf(a2, b2), m = [0, 1, 2].map(i => [0, 1, 2].map(j => F2[0][i] * F1[0][j] + F2[1][i] * F1[1][j] + F2[2][i] * F1[2][j]));
      const q = matToQ(m);
      if (vs.every(p => { const r = Q.rot(q, p); return vs.some(s => V.len(V.sub(s, r)) < 1e-5); })) out.push(q);
    }));
    return out;
  }
  let SHAPES = null;
  const shapes = () => SHAPES || (SHAPES = { 4: build(4), 6: build(6), 8: build(8), 10: build(10), 12: build(12), 20: build(20) });
  const TEXT_SCALE = { 4: 0.62, 6: 1.0, 8: 1.05, 10: 0.95, 12: 1.15, 20: 1.25 };
  const SCALE = { 4: 1.12, 6: 0.86, 8: 1, 10: 1, 12: 1, 20: 1 };
  // How many dice to show is decided for this device: enough room to read them, and a throw that starts promptly.
  // perDie is how long this device takes to work out one die (timed quietly after the sheet opens and on every throw).
  const LIMIT_TOP = 150, LIMIT_LOW = 20, READY_MS = 260; let perDie = 0, slowCap = LIMIT_TOP;
  function roomFor(w, h, tray, size) { const least = (tray ? 13 : w < 600 ? 17 : 22) * Math.min(1.15, Math.max(.9, size || 1)), S = Object.values(SCALE), one = S.reduce((a, x) => a + 4 * x * x, 0) / S.length; return Math.floor(Math.max(0, w) * Math.max(0, h) * .45 / (one * least * least)); }
  // the player's own number instead, if they set one (kept on this device, not on the character: another device has its own)
  const OWN_TOP = 300; let own = 0;
  const cleanOwn = v => { const n = Math.round(Number(v)); return n > 0 ? Math.min(OWN_TOP, n) : 0; };
  try { own = cleanOwn(localStorage.getItem('dice_max')); } catch (e) {}
  function setOwn(v) { own = cleanOwn(v); try { if (own) localStorage.setItem('dice_max', own); else localStorage.removeItem('dice_max'); } catch (e) {} return own; }
  function limitFor(w, h, tray, size) { return own || autoLimit(w, h, tray, size); }
  function autoLimit(w, h, tray, size) {
    const touch = matchMedia('(pointer: coarse)').matches, speed = perDie ? READY_MS / perDie : touch ? 40 : 80;
    return Math.max(LIMIT_LOW, Math.min(LIMIT_TOP, slowCap, Math.floor(speed), roomFor(w, h, tray, size)));
  }

  // ── camera: looking down at the table, tipped a little towards the viewer ──
  const TILT = 15 * Math.PI / 180, CT = Math.cos(TILT), ST = Math.sin(TILT), VIEW = [0, ST, CT];
  const LIGHT = V.norm([-0.5, 0.35, 1]), HALF = V.norm(V.add(LIGHT, VIEW)), DCAM = 1100;
  const flat = p => [p[0], p[1] * CT - p[2] * ST, p[1] * ST + p[2] * CT];
  function toScreen(p, o) { const a = flat(p); if (!o) return a; const c = flat(o), f = DCAM / (DCAM - (a[2] - c[2])); return [c[0] + (a[0] - c[0]) * f, c[1] + (a[1] - c[1]) * f, a[2]]; }

  // ── physics ──────────────────────────────────────────────────────────
  const G = 5200, REST = 0.32, MU = 0.45, HZ = 240, DT = 1 / HZ, FPS = HZ / 4;
  const CONTACT = 0.92;   // how close two dice may come while rolling, as a share of their sizes (they knock as spheres)
  const CONTACT_END = 1.0; // once they stop, no two dice overlap at all
  const NONE = [];
  // lying: dice already at rest on the table. New dice are thrown at them and shove them about; they slide and spin but never turn over
  function simulate(list, S, B, tray, lying) {
    const side = Math.floor(Math.random() * 4), W = B.x1 - B.x0;
    const dice = list.map((b, i) => {
      const sc = S * SCALE[b.kind], R = sc, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
      let p = tray
        // into the tray: dropped in from above near one side, already over it
        ? (side === 0 ? [B.x1 - rand(0, S), rand(B.y0, B.y1), 0] : side === 1 ? [B.x0 + rand(0, S), rand(B.y0, B.y1), 0] : side === 2 ? [rand(B.x0, B.x1), B.y1 - rand(0, S), 0] : [rand(B.x0, B.x1), B.y0 + rand(0, S), 0])
        // across the sheet: from off-screen beyond one edge
        : (side === 0 ? [B.x1 + S * rand(2.5, 4), rand(B.y0, B.y1), 0] : side === 1 ? [B.x0 - S * rand(2.5, 4), rand(B.y0, B.y1), 0] : side === 2 ? [rand(B.x0, B.x1), B.y1 + S * rand(2.5, 4), 0] : [rand(B.x0, B.x1), B.y0 - S * rand(2, 3), 0]);
      p[2] = (tray ? rand(3.5, 5.5) : rand(3.2, 5.5)) * R;
      const aim = lying && lying.length ? lying[i % lying.length].frames.slice(-1)[0].p : null, target = aim ? [aim[0] + rand(-.5, .5) * S, aim[1] + rand(-.5, .5) * S] : [cx + rand(-0.35, 0.35) * (B.x1 - B.x0), cy + rand(-0.3, 0.3) * (B.y1 - B.y0)];
      const dir = V.norm([target[0] - p[0], target[1] - p[1], 0]);
      const speed = tray ? rand(300, 560) * Math.min(1.1, Math.max(0.6, W / 300)) : rand(1000, 1600) * Math.min(1.25, Math.max(0.7, Math.min(innerWidth, innerHeight) / 700));
      return { b, sc, R, m: 1, I: 0.4 * R * R, p, v: [dir[0] * speed, dir[1] * speed, rand(-150, 250)], q: Q.axis(randAxis(), rand(0, 6.3)),
        w: V.mul(randAxis(), rand(14, 26)), start: i * rand(0.03, 0.07) * Math.min(1, 26 / list.length) + (b.late || 0), asleep: false, still: 0, inside: !!tray, frames: [], rd: sc * b.shape.rd, ci: sc * b.shape.ci, hits: [], lastHit: -1, ease: null };
    });
    if (lying) lying.forEach(b => { const f = b.frames[b.frames.length - 1]; dice.push({ b, sc: b.sc, R: b.sc, m: 1, I: .4 * b.sc * b.sc, p: f.p.slice(), v: [0, 0, 0], q: f.q.slice(), w: [0, 0, 0], start: 0, asleep: true, still: 0, inside: true, frames: [], hits: [], lastHit: -1, ease: null, slide: true }); });
    const T = 3.4, steps = Math.round(T * HZ);
    for (let s = 0; s <= steps; s++) {
      const t = s * DT;
      dice.forEach(d => {
        if (t < d.start || d.asleep) return;
        if (d.slide) {
          const sp = Math.hypot(d.v[0], d.v[1]), sp2 = Math.max(0, sp - MU * G * .55 * DT), wz = d.w[2] * .985; if (sp2 < 6) { d.v = [0, 0, 0]; d.w = [0, 0, 0]; d.asleep = true; return; }
          d.v = [d.v[0] * sp2 / sp, d.v[1] * sp2 / sp, 0]; d.w = [0, 0, wz]; d.p = [d.p[0] + d.v[0] * DT, d.p[1] + d.v[1] * DT, d.p[2]]; d.q = Q.mul(Q.axis([0, 0, 1], wz * DT), d.q);
          [[0, B.x0, B.x1], [1, B.y0, B.y1]].forEach(([i, lo, hi]) => { if (d.p[i] < lo && d.v[i] < 0 || d.p[i] > hi && d.v[i] > 0) d.v[i] *= -.6; });
          return;
        }
        d.v[2] -= G * DT; d.p = V.add(d.p, V.mul(d.v, DT));
        const wl = V.len(d.w); if (wl > 1e-6) d.q = Q.mul(Q.axis(d.w, wl * DT), d.q);
        const L = Math.hypot(...d.q); d.q = d.q.map(x => x / L);
        // the corners are rounded: each is a small ball, touching the table at its lowest point
        const high = d.p[2] - d.R > 1;   // in the air: nothing to touch
        const corners = high ? NONE : d.b.shape.v.map(v => { const r = V.mul(Q.rot(d.q, v), d.ci); r[2] -= d.rd; return r; });
        let minZ = high ? 1 : Infinity, touching = 0; corners.forEach(r => { const z = d.p[2] + r[2]; if (z < minZ) minZ = z; });
        for (let it = 0; it < 2; it++) corners.forEach(r => {
          if (d.p[2] + r[2] > 0.6) return;
          touching++;
          const vp = V.add(d.v, V.cross(d.w, r)), vn = vp[2]; if (vn >= 0) return;
          if (vn < -55 && t - d.lastHit > 0.03) { d.hits.push([t, Math.min(1, -vn / 1500), 0, d.p[0]]); d.lastHit = t; }
          const rn = V.cross(r, [0, 0, 1]), kn = 1 / d.m + V.dot(rn, rn) / d.I;
          const j = -(1 + (Math.abs(vn) < 60 ? 0 : REST)) * vn / kn;
          d.v = V.add(d.v, [0, 0, j / d.m]); d.w = V.add(d.w, V.mul(V.cross(r, [0, 0, j]), 1 / d.I));
          // friction at the corner turns sliding into tumbling
          const vp2 = V.add(d.v, V.cross(d.w, r)), vt = [vp2[0], vp2[1], 0], vtl = V.len(vt);
          if (vtl > 1e-4) { const t1 = V.mul(vt, 1 / vtl), rt = V.cross(r, t1), kt = 1 / d.m + V.dot(rt, rt) / d.I;
            const jt = Math.min(MU * j, vtl / kt), J = V.mul(t1, -jt); d.v = V.add(d.v, V.mul(J, 1 / d.m)); d.w = V.add(d.w, V.mul(V.cross(r, J), 1 / d.I)); }
        });
        if (minZ < 0) d.p[2] -= minZ;
        if (!d.inside) {
          d.inside = d.p[0] >= B.x0 && d.p[0] <= B.x1 && d.p[1] >= B.y0 && d.p[1] <= B.y1;
          // knocked back by its neighbours before reaching the table: send it in again
          if (!d.inside && t - d.start > 0.35) { const to = V.norm([(B.x0 + B.x1) / 2 - d.p[0], (B.y0 + B.y1) / 2 - d.p[1], 0]), sp = Math.max(500, Math.hypot(d.v[0], d.v[1])); d.v[0] = to[0] * sp; d.v[1] = to[1] * sp; }
          if (!d.inside && t - d.start > 0.9) d.inside = true;
        }
        if (d.inside) {
          // bounce off the walls; a real knock adds a little spin, resting against a wall does not
          // walls bounce a die back (and a hard knock adds a little spin); a die leaning on a wall is eased off it
          // so it can't sit there cocked on an edge
          const wall = (i, lo, hi) => {
            if (d.p[i] >= lo && d.p[i] <= hi) return;
            const inward = d.p[i] < lo ? 1 : -1, sp = Math.abs(d.v[i]);
            d.p[i] = d.p[i] < lo ? lo : hi;
            if (sp > 60) d.w = V.add(d.w, [0, 0, rand(-3, 3)]);
            d.v[i] = inward * Math.max(sp * 0.72, 40);
          };
          wall(0, B.x0, B.x1); wall(1, B.y0, B.y1);
        }
        // rolling friction grows the longer a die is on the table, so round dice don't roll forever
        const ramp = touching ? Math.min(0.02, Math.max(0, t - d.start - 1.0) * 0.018) : 0;
        d.v = V.mul(d.v, touching ? 0.997 - ramp : 0.9998); d.w = V.mul(d.w, touching ? 0.993 - ramp : 0.9995);
        const slow = V.len(d.v) < 30 && V.len(d.w) < 1.2 && touching >= 2;
        d.still = slow ? d.still + DT : 0;
        if (d.still > (touching >= 3 ? 0.12 : 0.25) || t > T - 0.3) { const q0 = d.q.slice(), p0 = d.p.slice(); settle(d); d.ease = { q0, p0, t }; }      // eased flat over the next moments, not snapped
      });
      // dice knock each other (as spheres)
      for (let i = 0; i < dice.length; i++) for (let k = i + 1; k < dice.length; k++) {
        const a = dice[i], c = dice[k]; if (t < a.start || t < c.start || (a.asleep && c.asleep)) continue;
        { const m = (a.R + c.R) * CONTACT, x = c.p[0] - a.p[0], y = c.p[1] - a.p[1]; if (x > m || x < -m || y > m || y < -m) continue; }
        const dvec = V.sub(c.p, a.p), dist = V.len(dvec), min = (a.R + c.R) * CONTACT; if (dist >= min || dist < 1e-3) continue;
        const n = V.mul([dvec[0], dvec[1], 0], 1 / Math.max(1e-3, Math.hypot(dvec[0], dvec[1]))), push = (min - dist) / 2;
        if (!a.asleep) a.p = V.sub(a.p, V.mul(n, c.asleep ? push * 2 : push)); if (!c.asleep) c.p = V.add(c.p, V.mul(n, a.asleep ? push * 2 : push));
        const rel = V.dot(V.sub(c.v, a.v), n);
        if (rel < -120) a.hits.push([t, Math.min(1, -rel / 1100), 1, a.p[0]]);
        if (rel < -40) { const j = -1.5 * rel / 2, hard = rel < -160;
          [a, c].forEach((d, k) => { if (d.asleep && !hard) return; d.v = (k ? V.add : V.sub)(d.v, V.mul(n, (a.asleep || c.asleep) && !hard ? 2 * j : j)); d.asleep = false; d.still = 0; d.w = V.add(d.w, V.mul(randAxis(), Math.min(6, -rel / 120))); if (d.slide) { d.w = [0, 0, Math.max(-9, Math.min(9, d.w[2] + rand(-1, 1) * -rel / 90))]; d.v[2] = 0; } }); }
      }
      // knocks between dice never push one through a wall
      dice.forEach(d => { if (!d.inside) return; d.p[0] = Math.min(B.x1, Math.max(B.x0, d.p[0])); d.p[1] = Math.min(B.y1, Math.max(B.y0, d.p[1])); });
      if (s % 4 === 0) dice.forEach(d => {
        let p = d.p.slice(), q = d.q.slice();
        if (d.ease && !d.asleep) d.ease = null;
        if (d.ease) { const e = Math.min(1, (t - d.ease.t) / 0.13), k = e * e * (3 - 2 * e); if (e < 1) { p = V.add(d.ease.p0, V.mul(V.sub(p, d.ease.p0), k)); q = slerp(d.ease.q0, q, k); } else d.ease = null; }
        d.frames.push(t < d.start ? null : { p, q });
      });
      if (dice.every(d => d.asleep && !d.ease)) break;
    }
    dice.forEach(d => {
      if (d.asleep) return; if (d.slide) { d.asleep = true; return; }
      const q0 = d.q.slice(), p0 = d.p.slice(); settle(d);
      for (let k = 1; k <= 8; k++) { const t = k / 8, e = t * t * (3 - 2 * t); d.frames.push({ p: V.add(p0, V.mul(V.sub(d.p, p0), e)), q: slerp(q0, d.q, e) }); }
    });
    dice.forEach(d => { if (d.frames.length) d.frames.push({ p: d.p.slice(), q: d.q.slice() }); });
    separate(dice, B);
    return dice;
  }
  // dice that came to rest overlapping are slid apart over their last few frames (kept inside the walls)
  function separate(dice, B) {
    const end = dice.map(d => d.p.slice());
    for (let it = 0; it < 500; it++) {
      let moved = false;
      for (let i = 0; i < dice.length; i++) for (let k = i + 1; k < dice.length; k++) {
        const a = end[i], c = end[k], dx = c[0] - a[0], dy = c[1] - a[1], dist = Math.hypot(dx, dy), min = (dice[i].R + dice[k].R) * CONTACT_END;
        if (dist >= min) continue;
        // a little sideways too when they are stubborn, so a row squeezed along a wall can spread out
        const tw = it > 30 ? .35 * ((i + k) % 2 ? 1 : -1) : 0, ex = dist > 1e-3 ? dx / dist : Math.cos(i + k), ey = dist > 1e-3 ? dy / dist : Math.sin(i + k), ux = ex - ey * tw, uy = ey + ex * tw, push = (min - dist) / 2 + 0.5;
        a[0] -= ux * push; a[1] -= uy * push; c[0] += ux * push; c[1] += uy * push; moved = true;
      }
      end.forEach(p => { p[0] = Math.min(B.x1, Math.max(B.x0, p[0])); p[1] = Math.min(B.y1, Math.max(B.y0, p[1])); });
      if (!moved) break;
    }
    dice.forEach((d, i) => {
      const dx = end[i][0] - d.p[0], dy = end[i][1] - d.p[1]; if (Math.hypot(dx, dy) < 0.5) return;
      const F = d.frames, n = Math.min(10, F.length);
      for (let k = 0; k < n; k++) { const f = F[F.length - n + k]; if (!f) continue; const e = (k + 1) / n, s = e * e * (3 - 2 * e); f.p = [f.p[0] + dx * s, f.p[1] + dy * s, f.p[2]]; }
      d.p = end[i].slice();
    });
  }

  // lay it flat on whichever face is lowest
  function settle(d) {
    const sh = d.b.shape; let best = null, bz = 2;
    sh.faces.forEach(f => { const n = Q.rot(d.q, f.n)[2]; if (n < bz) { bz = n; best = f; } });
    d.q = Q.mul(Q.fromTo(Q.rot(d.q, best.n), [0, 0, -1]), d.q);
    d.p[2] = sh.D * d.sc;
    d.v = [0, 0, 0]; d.w = [0, 0, 0]; d.asleep = true;
  }

  // ── drawing ──────────────────────────────────────────────────────────
  let glc = null, tLand = 0, crits = [], sparks = [];
  // the graphics-chip drawing (block 98) when it can run, the plain one below when it can't
  const useGL = () => { const g = !!window.DiceGL && DiceGL.ok(); if (cv) { cv.hidden = g; glc.hidden = !g; } return g; };
  let stage = null, cv = null, ctx = null, W = 0, H = 0, DPR = 1;
  let bodies = [], raf = 0, t0 = 0, opt = {}, landed = true, trayAt = null;
  function ensure() {
    if (stage) return;
    const st = document.createElement('style');
    st.textContent = `#d3-stage{position:fixed;inset:0;z-index:10051;pointer-events:none;display:none}
#d3-stage.on{display:block}
#d3-stage.fading{opacity:0;transition:opacity .45s ease-out}
#d3-cv{position:absolute;inset:0;width:100%;height:100%}#d3-gl{position:absolute;left:0;top:0;width:1px;height:1px;contain:strict}#d3-gl[hidden],#d3-cv[hidden]{display:none}`;
    document.head.appendChild(st);
    stage = document.createElement('div'); stage.id = 'd3-stage'; stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<canvas id="d3-cv" hidden></canvas><canvas id="d3-gl"></canvas>';
    document.body.appendChild(stage);
    cv = stage.querySelector('#d3-cv'); ctx = cv.getContext('2d'); glc = stage.querySelector('#d3-gl');
    if (window.DiceGL && !window._diceNoGL) { DiceGL.init(glc); DiceGL.onLost = () => { useGL(); size(); redraw(); }; }
    useGL(); size(); addEventListener('resize', () => { size(); area = null; redraw(); });
    // keep the dice in the tray when the panel scrolls
    document.addEventListener('scroll', () => { if (opt.tray) redraw(); }, true);
  }
  function size() { DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; if (cv.hidden) cv.width = cv.height = 1; else { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); } }
  function rectOf(el) { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function shade(rgb, k) { const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(rgb[0])},${f(rgb[1])},${f(rgb[2])})`; }
  function label(p, posW, upW, txt, fs) {
    const right = V.cross(p.n, upW);
    const P0 = toScreen(posW, p.o), Px = toScreen(V.add(posW, right), p.o), Py = toScreen(V.sub(posW, upW), p.o);
    const off = p.off;
    ctx.save();
    ctx.setTransform(DPR * (Px[0] - P0[0]), DPR * (Px[1] - P0[1]), DPR * (Py[0] - P0[0]), DPR * (Py[1] - P0[1]), DPR * (P0[0] + off[0]), DPR * (P0[1] + off[1]));
    ctx.font = `700 ${fs}px Jost, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = opt.colour.ink;
    ctx.fillText(txt, 0, fs * 0.04);
    if ((txt === '6' || txt === '9') && p.b.kind >= 6) ctx.fillRect(-fs * 0.22, fs * 0.42, fs * 0.44, Math.max(1, fs * 0.07));
    ctx.restore();
  }
  // A throw always finishes: if drawing fails, or the browser stops giving animation
  // frames (a hidden tab, some embedded views), the result is shown anyway.
  let guardT = 0;
  function finishNow() {
    if (landed) return;
    cancelAnimationFrame(raf); raf = 0; landed = true; clearTimeout(guardT);
    try { opt.onLanded && opt.onLanded(); } catch (e) { console.warn('[dice 3d]', e); }
  }
  function frame(now) {
    try { useGL() ? drawGL(now) : drawFrame(now); } catch (e) { console.warn('[dice 3d] could not draw the dice', e); finishNow(); }
  }
  // where a die is at a moment, between the worked-out frames, so it moves smoothly on fast screens
  function pose(b, el) {
    const F = b.frames, x = Math.max(0, el * FPS), i = Math.floor(x); if (i >= F.length - 1) return F[F.length - 1];
    const a = F[i], c = F[i + 1]; if (!a || !c) return a; const k = x - i;
    return { p: V.add(a.p, V.mul(V.sub(c.p, a.p), k)), q: slerp(a.q, c.q, k) };
  }
  const lastOf = b => b.frames[b.frames.length - 1];
  const topOf = b => { if (b.top != null) return b.top; const q = Q.mul(lastOf(b).q, b.fix); let z = -2, t = 0; b.shape.faces.forEach((fc, i) => { const n = Q.rot(q, fc.n)[2]; if (n > z) { z = n; t = i; } }); return (b.top = b.kind === 4 ? -1 : t); };
  // the part of the screen this throw uses: only that is painted, not the whole window
  let area = null;
  function region() {
    if (opt.tray) return { x: trayAt.x, y: trayAt.y, w: Math.round(trayAt.w), h: Math.round(trayAt.h) };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const put = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    bodies.forEach(b => {
      b.frames.forEach(f => { if (!f) return; const c = toScreen(f.p), h = f.p[2], r = b.sc * 1.7 * (1 + h / 900) + 8; put(c[0], c[1], r); put(f.p[0] + h * .42, (f.p[1] + h * .5) * CT, r); });
      if (b.crit && b.kept !== false) { const c = toScreen(lastOf(b).p); put(c[0], c[1], b.sc * 4.2); put(c[0], c[1] + 150, b.sc * 2); }
    });
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
  }
  // a device that can't keep up gets slightly less fine dice instead of jerky ones; if that doesn't help, it goes back
  const QUAL = [1, .8, .62]; let qual = 0, qLock = false, gaps = [], lastT = 0, before = 0;
  function pace(now) {
    const g = now - lastT; lastT = now; if (qLock || landed || g > 250 || g <= 0) return;
    gaps.push(g); if (gaps.length < 14) return;
    const m = gaps.slice(4).sort((a, b) => a - b)[5]; gaps = [];
    if (m > 45 && qual === QUAL.length - 1 && bodies.length > LIMIT_LOW) slowCap = Math.max(LIMIT_LOW, Math.min(slowCap, Math.round(bodies.length * .75)));
    if (before) { if (m > before * .88) { qual--; qLock = true; } before = 0; }
    else if (m > 23 && qual < QUAL.length - 1) { before = m; qual++; }
  }
  function drawGL(now) {
    const el = (now - t0) / 1000; let at = [0, 0];
    if (opt.tray) {
      const r = opt.tray.isConnected ? rectOf(opt.tray) : { w: 0 }; if (!r.w) { if (!landed) raf = requestAnimationFrame(frame); return; }
      at = [r.x - trayAt.x, r.y - trayAt.y];
    }
    const A = area || (area = region()); if (!A.w || !A.h) { if (!landed) raf = requestAnimationFrame(frame); return; }
    { const st = `left:${A.x + at[0]}px;top:${A.y + at[1]}px;width:${A.w}px;height:${A.h}px;${opt.tray ? 'clip-path:inset(0px round 10px)' : ''}`; if (glc._st !== st) glc.style.cssText = glc._st = st; }
    pace(now);
    const len = Math.max(...bodies.map(b => b.frames.length)), done = el * FPS >= len - 1;
    if (done && !tLand) { tLand = now; burst(); }
    const after = tLand ? (now - tLand) / 1000 : 0, ease = Math.min(1, after / .35);
    playHits(el);
    // the glow and sparks play on for a moment after the result is in; the last picture, at rest, is always drawn at full sharpness
    const more = !done || after < (crits.length ? 2.6 : .75);
    const list = []; bodies.forEach(b => { const f = pose(b, el); if (!f) return;
      const kept = b.kept !== false, cr = b.crit;
      list.push({ b, q: Q.mul(f.q, b.fix), o: f.p, sc: b.sc, seed: b.seed, dim: kept ? 0 : b.wasDim ? 1 : ease, top: tLand && kept ? topOf(b) : -1,
        glow: !tLand || !kept ? 0 : cr ? Math.min(1, after / .15) * (.75 + .25 * Math.cos(after * 5)) : Math.max(0, 1 - Math.abs(after - .22) / .45) * .55, crit: cr === 'success' ? [1, .62, .16] : cr === 'fail' ? [1, .05, .03] : null }); });
    DiceGL.draw({ w: A.w, h: A.h, dpr: Math.max(1, Math.min(DPR * (more ? QUAL[qual] : 1), Math.sqrt(2.6e6 / (A.w * A.h)))), off: [-A.x, -A.y], set: opt.set, dice: list, fx: effects(after) });
    if (done) finishNow();
    raf = more && bodies.length ? requestAnimationFrame(frame) : 0;
  }
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // a natural 20 throws off golden sparks and a ring of light; a natural 1 smoulders
  function burst() {
    crits = bodies.filter(b => b.crit && b.kept !== false); sparks = []; if (still()) return;
    crits.forEach(b => { const c = toScreen(lastOf(b).p), good = b.crit === 'success', u = b.sc / 46;
      for (let i = 0; i < (good ? 46 : 22); i++) { const a = rand(0, 6.283), v = good ? rand(90, 430) : rand(10, 60); sparks.push({ x: c[0], y: c[1], vx: Math.cos(a) * v * u, vy: (Math.sin(a) * v - (good ? 90 : 30)) * u, s: rand(3, good ? 11 : 8) * u, life: rand(.5, good ? 1.5 : 2.2), good }); } });
    if (navigator.vibrate && opt.sound) try { navigator.vibrate(crits.length ? [25, 50, 60] : 18); } catch (e) {}
  }
  function effects(t) {
    const under = [], over = []; if (!tLand || !crits.length) return { under, over };
    crits.forEach(b => { const c = toScreen(lastOf(b).p), good = b.crit === 'success', col = good ? [1, .72, .25] : [.9, .08, .05];
      under.push([c[0], c[1], b.sc * 4.6, 2, ...col, Math.min(1, t / .2) * (good ? .8 : .6) * (.85 + .15 * Math.cos(t * 5))]);
      if (good && t < .8 && !still()) { const e = 1 - Math.pow(1 - t / .8, 3); under.push([c[0], c[1], b.sc * (2 + 5.5 * e), 1, 1, .85, .5, (1 - t / .8) * .9]); } });
    sparks.forEach(s => { if (t > s.life) return; const k = t / s.life, d = (1 - Math.exp(-3.2 * t)) / 3.2;
      over.push([s.x + s.vx * d, s.y + s.vy * d + (s.good ? 190 : -26) * t * t * .5, s.s * (1 - k * .5) * (s.good ? 1 : 1.6), 0, ...(s.good ? [1, .78 - k * .3, .36 - k * .25] : [.85, .16, .06]), (1 - k) * (s.good ? 1 : .6)]); });
    return { under, over };
  }

  // -- sound: real knocks (window.DICE_WAV, block 122), one for each time a die hits the table or another die.
  //    A soft knock is duller as well as quieter; metal, gem, stone and bone dice add their own ring on top of the table --
  let ac = null, bus = null, hits = [], hitAt = 0, wav = null, wavOn = null, lastHit = -1, last = {};
  function loadWav(c) {
    if (!window.DICE_WAV) return Promise.reject(); if (wavOn) return wavOn;
    const s = atob(DICE_WAV.mp3), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return wavOn = new Promise((yes, no) => { const p = c.decodeAudioData(u.buffer, yes, no); if (p && p.catch) p.catch(no); }).then(b => {
      // the strip opens with a beep: where it is found says how much silence this browser's decoder put in front
      const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .3) i++; wav = { b, zero: i / b.sampleRate }; return wav; }).catch(e => { wavOn = null; throw e; });
  }
  function makeBus(c) {
    const dry = c.createGain(), wet = c.createGain(), room = c.createConvolver(), comp = c.createDynamicsCompressor(), out = c.createGain(), sr = c.sampleRate, ir = c.createBuffer(2, Math.round(sr * .28), sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += .16 * (rand(-1, 1) - lp); d[i] = t < .007 ? 0 : lp * Math.exp(-t / .05); } }
    room.buffer = ir; wet.gain.value = .16; comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .12; out.gain.value = .95;
    dry.connect(comp); dry.connect(room); room.connect(wet); wet.connect(comp); comp.connect(out); out.connect(c.destination); return dry;
  }
  // one clip: o = { rate, gain, low (cut the treble above), high (cut the bass below), pan, fade (seconds), hold }
  function clip(c, to, name, when, o) {
    const L = DICE_WAV.at[name]; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;
    const [at, len] = L[i], s = c.createBufferSource(), g = c.createGain(), rate = o.rate || 1, secs = Math.min(len / rate, o.fade || 9); s.buffer = wav.b; s.playbackRate.value = rate;
    g.gain.setValueAtTime(o.soft ? .0001 : o.gain, when); if (o.soft) g.gain.linearRampToValueAtTime(o.gain, when + o.soft); if (o.fade) { g.gain.setValueAtTime(o.gain, when + Math.max(o.soft || 0, secs * .25)); g.gain.exponentialRampToValueAtTime(o.gain * .003, when + secs); }
    let n = s.connect(g); [['lowpass', o.low], ['highpass', o.high]].forEach(([t, hz]) => { if (!hz) return; const f = c.createBiquadFilter(); f.type = t; f.frequency.value = hz; f.Q.value = .5; n = n.connect(f); });
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, o.pan * .6)); n = n.connect(p); }
    n.connect(to); s.start(when, wav.zero + at, len);
  }
  // [clip laid over the table, how loud, its pitch, bass cut, the table's own pitch, treble left] by material: resin, metal, gem, stone, starfield, bone
  const OVER = [null, ['metal', .2, 1.15, 900, .97, 1], ['glass', .2, 1.12, 700, 1.05, 1], ['stone', .34, 1.1, 120, .9, .8], ['glass', .08, .95, 700, 1, 1], ['wood', .16, 1.7, 250, 1.12, .7]];
  function knock(c, to, t, when, v, dice, sc, pan) {
    const crowd = when - lastHit < .1 && when >= lastHit ? .66 : 1, size = Math.min(1.18, Math.max(.86, Math.pow(46 / Math.max(14, sc), .16))), M = OVER[t]; lastHit = when;
    const g = (.03 + .97 * Math.pow(v, 1.15)) * crowd * rand(.88, 1.08), low = (900 + 7600 * Math.pow(v, .85)) * (M ? M[5] : 1);
    if (dice) clip(c, to, 'clack', when, { rate: rand(.86, 1.06) * size, gain: g * .5, low: low * .9, pan });
    else clip(c, to, 'table', when, { rate: rand(.93, 1.08) * size * (M ? M[4] : 1), gain: g * .95, low, pan });
    if (M && v > .1) clip(c, to, M[0], when, { rate: M[2] * rand(.94, 1.07) * size * (dice ? 1.12 : 1), gain: g * M[1] * (dice ? 1.3 : 1), high: M[3], low: 1800 + 6500 * v, pan, fade: .1 + .2 * v });
  }
  // the hand letting go, and the last die coming to rest: a soft wooden thump; bells for a natural 20, something low and wrong for a natural 1
  const toss = (c, to, when) => clip(c, to, 'toss', when, { rate: rand(.92, 1.06), gain: .22, low: 2600, soft: .03, fade: .3 });
  function rest(c, to, when, crit) {
    clip(c, to, 'wood', when, { rate: rand(.8, .92), gain: crit == null ? .2 : .36, low: 1500, fade: .28 });
    if (crit === true) [[1.5, 0, .3], [2.25, .09, .22], [3, .18, .17]].forEach(([r, d, g]) => clip(c, to, 'bell', when + d, { rate: r, gain: g, high: 200, low: 5200, soft: .004 }));
    if (crit === false) { clip(c, to, 'wood', when + .16, { rate: .52, gain: .5, low: 700 }); clip(c, to, 'bell', when + .03, { rate: .46, gain: .34, low: 620, soft: .02, fade: 1.7 }); clip(c, to, 'bell', when + .05, { rate: .49, gain: .2, low: 520, soft: .02, fade: 1.5 }); }
  }
  const stuff = () => (opt.set && opt.set.t) || 0;
  function soundOn() { if (!opt.sound) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = makeBus(ac); } if (ac.state !== 'running') ac.resume(); const o = opt; loadWav(ac).then(() => { if (opt === o && !opt.instant && ac.state === 'running' && !tLand) toss(ac, bus, ac.currentTime); }).catch(() => {}); } catch (e) {} }
  // knocks are booked a moment ahead on the sound clock, so a slow frame can't bunch them up
  function playHits(el) {
    if (!opt.sound || !wav || !ac || ac.state !== 'running') { while (hitAt < hits.length && hits[hitAt][0] < el) hitAt++; return; }
    while (hitAt < hits.length && hits[hitAt][0] <= el + .09) { const h = hits[hitAt++], d = h[0] - el; if (d > -.1) knock(ac, bus, stuff(), ac.currentTime + Math.max(0, d), h[1], h[2], h[3], h[4]); }
    if (tLand && !opt.rung) { opt.rung = true; rest(ac, bus, ac.currentTime + .01, crits.length ? crits[0].crit === 'success' : null); }
  }
  // the knocks worth playing: ones on top of each other merge, and a great pile of dice stays a rattle rather than a roar
  function pickHits(sim, x0, x1) {
    const mid = (x0 + x1) / 2, half = Math.max(1, (x1 - x0) / 2), all = sim.flatMap(d => d.hits.map(h => [h[0], h[1], h[2], d.sc, ((h[3] == null ? mid : h[3]) - mid) / half])).sort((a, b) => a[0] - b[0]), out = [];
    all.forEach(h => { const p = out[out.length - 1]; if (p && h[0] - p[0] < .007) { if (h[1] > p[1]) out[out.length - 1] = [p[0], ...h.slice(1)]; return; } if (out.length > 5 && h[0] - out[out.length - 6][0] < .06 && h[1] < .55) return; out.push(h); });
    return out;
  }

  function drawFrame(now) {
    if (!stage) return;
    const el = (now - t0) / 1000, fi = Math.floor(el * FPS);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    let off = [0, 0], clipped = false;
    if (opt.tray) {
      if (!opt.tray.isConnected) { if (!landed) raf = requestAnimationFrame(frame); return; }
      const r = rectOf(opt.tray); if (!r.w) { if (!landed) raf = requestAnimationFrame(frame); return; }
      off = [r.x - trayAt.x, r.y - trayAt.y];
      ctx.save(); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, 10); else ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); clipped = true;
      ctx.translate(off[0], off[1]);
    }
    const polys = []; let done = true;
    const body = opt.colour.body, edge = opt.colour.edge;
    bodies.forEach(b => {
      const f = b.frames[Math.min(fi, b.frames.length - 1)]; if (fi < b.frames.length - 1) done = false; if (!f) return;
      const q = Q.mul(f.q, b.fix), o = f.p, last = fi >= b.frames.length - 1;
      const sh = toScreen([o[0], o[1], 0]), lift = o[2] / b.sc, rad = b.sc * (0.95 + lift * 0.15), a = 0.5 / (1 + Math.max(0, lift - 0.7) * 0.9);
      const g = ctx.createRadialGradient(sh[0] + 4, sh[1] + 5, 0, sh[0] + 4, sh[1] + 5, rad * 1.1);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sh[0] + 4, sh[1] + 5, rad * 1.1, rad * 1.1 * CT, 0, 0, Math.PI * 2); ctx.fill();
      const world = v => { const r = Q.rot(q, v); return [o[0] + r[0] * b.sc, o[1] + r[1] * b.sc, o[2] + r[2] * b.sc]; };
      const pts = b.shape.v.map(world), scr = pts.map(p => toScreen(p, o));
      let topF = null, tz = -2; b.shape.faces.forEach(fc => { const n = Q.rot(q, fc.n); if (n[2] > tz) { tz = n[2]; topF = fc; } });
      b.shape.faces.forEach(fc => {
        const n = Q.rot(q, fc.n), facing = V.dot(n, VIEW); if (facing <= 0.02) return;
        polys.push({ z: fc.ix.reduce((s, k) => s + scr[k][2], 0) / fc.ix.length, P: fc.ix.map(k => scr[k]), n, facing, fc, b, world, sc: b.sc, pts, o, off, settled: last, hi: last && fc === topF && b.kind !== 4 });
      });
    });
    polys.sort((a, b) => a.z - b.z);
    polys.forEach(p => {
      const dif = Math.max(0, V.dot(p.n, LIGHT)), spec = Math.pow(Math.max(0, V.dot(p.n, HALF)), 40), dimmed = p.settled && p.b.kept === false;
      ctx.globalAlpha = dimmed ? 0.42 : 1;
      ctx.beginPath(); p.P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
      ctx.fillStyle = shade(body, 0.4 + dif * 0.8 + (p.hi ? 0.12 : 0)); ctx.fill();
      if (spec > 0.01) { ctx.fillStyle = `rgba(255,255,255,${spec * 0.35})`; ctx.fill(); }
      ctx.lineJoin = 'round'; ctx.lineWidth = 1.3; ctx.strokeStyle = shade(edge, 0.9 + dif * 0.4); ctx.stroke();
      if (p.facing > 0.18) {
        ctx.globalAlpha = (dimmed ? 0.42 : 1) * Math.min(1, (p.facing - 0.18) / 0.3);
        const c = p.world(p.fc.c);
        if (p.b.kind === 4) p.fc.ix.forEach(k => { const corner = p.pts[k], up = V.norm(V.sub(corner, c)), pos = V.add(c, V.mul(V.sub(corner, c), 0.52)); label(p, pos, up, String(p.b.shape.vval[k]), p.fc.inr * p.sc * TEXT_SCALE[4]); });
        else { const upW = V.norm(V.sub(p.world(V.add(p.fc.c, p.fc.up)), c)), txt = p.b.show(p.fc.val); label(p, c, upW, txt, p.fc.inr * p.sc * TEXT_SCALE[p.b.kind] * (txt.length > 1 ? 0.78 : 1)); }
      }
      ctx.globalAlpha = 1;
    });
    if (clipped) ctx.restore();
    if (!done) raf = requestAnimationFrame(frame);
    else { raf = 0; finishNow(); }
  }
  // slide the dice that have landed to new places: at(key, i) gives [x, y] in the tray, from 0 to 1. Each hops over with its number turned upright
  function arrange(at, done) {
    if (!landed || !opt.tray || !trayAt || !bodies.length) return false;
    const L = Math.max(...bodies.map(b => b.frames.length)), still0 = still(), run = Math.round(FPS * .55), gap = Math.round(FPS * .035);
    bodies.forEach((b, i) => {
      const to = at(b.key, i), last = lastOf(b), F = b.frames; if (!to) return; while (F.length < L + i * gap) F.push(last);
      const z = last.p[2], sx = trayAt.x + to[0] * trayAt.w, sy = trayAt.y + to[1] * trayAt.h, s0 = toScreen(last.p), end = [last.p[0] + sx - s0[0], last.p[1] + (sy - s0[1]) / CT, z];
      const fc = b.shape.faces[topOf(b)]; let q1 = last.q; if (fc && fc.up) { const u = Q.rot(Q.mul(last.q, b.fix), fc.up); q1 = Q.mul(Q.axis([0, 0, 1], -Math.PI / 2 - Math.atan2(u[1], u[0])), last.q); }
      for (let k = 1; k <= run; k++) { const t = k / run, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; F.push({ p: [last.p[0] + (end[0] - last.p[0]) * e, last.p[1] + (end[1] - last.p[1]) * e, z + Math.sin(Math.PI * t) * b.sc * 2.2], q: slerp(last.q, q1, e) }); }
      F.push({ p: end, q: q1 });
    });
    area = null; crits = []; opt.onLanded = done; landed = false; clearTimeout(fadeT); stage.classList.remove('fading'); cancelAnimationFrame(raf);
    t0 = still0 ? performance.now() - 1e6 : performance.now() - L / FPS * 1000; if (still0) { frame(performance.now()); return true; } raf = requestAnimationFrame(frame);
    clearTimeout(guardT); guardT = setTimeout(() => { if (!landed) finishNow(); }, (run + gap * bodies.length) / FPS * 1000 + 2000); return true;
  }
  function redraw() { if (stage && stage.classList.contains('on') && !raf && bodies.length) frame(performance.now()); }

  // ── colours: a preset, or the sheet's own accent ─────────────────────
  function toRgb(css) {
    const c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#000'; c.fillStyle = String(css || '').trim() || '#000';
    const v = c.fillStyle; if (v[0] === '#') { const n = parseInt(v.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    const m = v.match(/\d+(\.\d+)?/g) || [0, 0, 0]; return m.slice(0, 3).map(Number);
  }
  const PRESETS = {
    crimson: { body: '#9b1f28', edge: '#4d0c11', ink: '#f6e9d3' }, ivory: { body: '#e8e0cc', edge: '#9a8f78', ink: '#2b2118' },
    obsidian: { body: '#2a2633', edge: '#0f0d14', ink: '#e1c387' }, arcane: { body: '#5e3fa3', edge: '#2a1757', ink: '#f1eaff' }, gold: { body: '#c2914c', edge: '#6b4a1c', ink: '#1a1206' }
  };
  function colourOf(key) {
    // the newer sets, where only the plain drawing is available: their main colours
    if (key && !PRESETS[key] && window.DiceGL && DiceGL.sets[key]?.a) { const p = DiceGL.sets[key]; return { body: toRgb(p.a), edge: toRgb(p.b), ink: p.ink }; }
    if (key && PRESETS[key]) { const p = PRESETS[key]; return { body: toRgb(p.body), edge: toRgb(p.edge), ink: p.ink }; }
    // match the sheet: its accent colour, with dark or light numbers to suit
    const acc = toRgb(getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#c2914c');
    const lum = (0.299 * acc[0] + 0.587 * acc[1] + 0.114 * acc[2]) / 255;
    return { body: acc, edge: acc.map(c => c * 0.45), ink: lum > 0.55 ? '#16120c' : '#f8f2e6' };
  }

  // shrink the dice when there are too many to lie side by side in the space (with some room to spare)
  function fitSize(S, list, w, h, floor) {
    const area = list.reduce((a, b) => a + Math.pow(2 * SCALE[b.kind], 2), 0);   // each die needs about (2R)^2
    const fit = Math.sqrt((w * h * 0.45) / Math.max(1e-6, area));
    return Math.max(floor, Math.min(S, fit));
  }

  // ── the public part ──────────────────────────────────────────────────
  // dice: [{ die, v, kept }]; opt: { tray: element (roll inside it) | null (across the sheet), bounds: {top, bottom, left, right}, colour: key, onLanded }
  let lastS = 0;
  function throwDice(dice, o) {
    ensure(); cancelAnimationFrame(raf); raf = 0;
    if (o.keep && landed) bodies.forEach(b => { b.wasDim = b.kept === false; });
    // drop: dice being picked up again (their keys); dim: dice that no longer count
    if (o.keep && landed) { if (o.drop) bodies = bodies.filter(b => !o.drop.includes(b.key)); if (o.dim) bodies.forEach(b => { b.kept = !o.dim.includes(b.key); }); }
    // keep: throw these in beside the dice already lying there (exploding dice)
    const lying = o.keep && landed && bodies.length && !!o.tray === !!(opt && opt.tray) ? bodies : null;
    const sh = shapes();
    opt = Object.assign({}, o, { colour: colourOf(o.colour), set: window.DiceGL ? DiceGL.setOf(o.colour) : null, instant: o.instant || still() });
    tLand = 0; crits = []; sparks = []; area = null; gaps = []; before = 0; lastT = 0; soundOn();
    const list = [];
    dice.forEach(d => {
      if (d.die === 100) { const v = d.v % 100, tens = Math.floor(v / 10), units = v % 10; list.push({ kind: 10, want: tens === 0 ? 10 : tens, show: x => String((x % 10) * 10).padStart(2, '0'), kept: d.kept, crit: d.crit, key: d.key }, { kind: 10, want: units === 0 ? 10 : units, show: x => String(x % 10), kept: d.kept, crit: d.crit, key: d.key }); }
      else if (sh[d.die]) list.push({ kind: d.die, want: d.v, show: d.die === 10 ? x => String(x % 10) : x => String(x), kept: d.kept, crit: d.crit, key: d.key, zone: d.zone });
    });
    const cap = o.max || (opt.tray ? (r => limitFor(r.width - 6, (r.height - 6) / CT, true, 1))(opt.tray.getBoundingClientRect()) : limitFor(W - ((o.bounds && o.bounds.left) || 0) - ((o.bounds && o.bounds.right) || 0), (H - ((o.bounds && o.bounds.top) || 200) - ((o.bounds && o.bounds.bottom) || 8)) / CT, false, o.size));
    const shown = list.slice(0, cap), n = shown.length; try { o.onCount && o.onCount(list.length - n); } catch (e) {}
    if (!n) { landed = true; bodies = []; stage.classList.remove('on'); setTimeout(() => o.onLanded && o.onLanded(), 0); return 0; }
    shown.forEach(b => { b.shape = sh[b.kind]; });
    let B, S;
    if (opt.tray) {
      const r = trayAt = rectOf(opt.tray);
      S = Math.max(13, Math.min(40, Math.min(r.w, r.h) / (n > 26 ? 14 : n > 14 ? 11.5 : n > 10 ? 10 : n > 6 ? 8 : n > 3 ? 6.4 : 4.4)));
      const pad = S;
      B = { x0: r.x + 3 + pad, x1: r.x + r.w - 3 - pad, y0: (r.y + 3 + pad) / CT, y1: (r.y + r.h - 3 - pad) / CT };
      S = fitSize(S, shown, r.w - 6, (r.h - 6) / CT, own ? 5 : 9); B = { x0: r.x + 3 + S, x1: r.x + r.w - 3 - S, y0: (r.y + 3 + S) / CT, y1: (r.y + r.h - 3 - S) / CT };
    } else {
      trayAt = null;
      S = Math.max(20, Math.min(56, Math.min(W, H) / (n > 14 ? 14 : n > 10 ? 12 : n > 6 ? 10 : n > 3 ? 8.5 : 7))) * (o.size || 1);
      const pad = S * 1.15, top = (o.bounds && o.bounds.top) || (W < 600 ? 270 : 200), bottom = (o.bounds && o.bounds.bottom) || 8;
      const left = (o.bounds && o.bounds.left) || 0, right = (o.bounds && o.bounds.right) || 0;
      B = { x0: left + pad, x1: W - right - pad, y0: (top + pad) / CT, y1: (H - pad - bottom) / CT };
      const S2 = fitSize(S, shown, W - right - left, (H - bottom - top) / CT, own ? 6 : 14);
      if (S2 < S) { S = S2; const p2 = S * 1.15; B = { x0: left + p2, x1: W - right - p2, y0: (top + p2) / CT, y1: (H - p2 - bottom) / CT }; }
    }
    // zones: the tray is split into compartments, each die (zone: which one) thrown and kept inside its own. Small separate throws, so nothing has to be sorted afterwards
    const Z = o.zones && opt.tray && o.zones.map(rectOf), zoneB = Z && ((s, r) => ({ x0: r.x + 3 + s, x1: Math.max(r.x + 4 + s, r.x + r.w - 3 - s), y0: (r.y + 3 + s) / CT, y1: Math.max((r.y + 4 + s) / CT, (r.y + r.h - 3 - s) / CT) }));
    if (Z) { S = 26; o.zones.forEach((_, z) => { const L = shown.filter(b => b.zone === z).concat((lying || []).filter(b => b.zone === z)); if (L.length) S = Math.min(S, Math.min(Z[z].w, Z[z].h) / 4.4, fitSize(S, L, Z[z].w - 6, (Z[z].h - 6) / CT, 8)); }); }
    if (lying && lastS && lastS < S) { const g = (S - lastS) * 1.15; B = { x0: B.x0 - g, x1: B.x1 + g, y0: B.y0 - g / CT, y1: B.y1 + g / CT }; S = lastS; } lastS = S;   // the same size as the ones lying there
    const simT = performance.now(); let sim;
    if (Z) { sim = []; Z.forEach((r, z) => { const L = shown.filter(b => b.zone === z), old = (lying || []).filter(b => b.zone === z); L.forEach(b => { b.late = z * .045; }); if (L.length) sim.push(...simulate(L, S, zoneB(S, r), true, old)); else old.forEach(b => sim.push({ b, slide: true, sc: b.sc, p: lastOf(b).p, q: lastOf(b).q, frames: [lastOf(b)], hits: [] })); }); }
    else sim = simulate(shown, S, B, !!opt.tray, lying);
    // the throw that really hits one of them, out of a few
    if (lying && !Z) { const knocked = m => m.some(d => d.slide && Math.hypot(d.p[0] - d.frames[0].p[0], d.p[1] - d.frames[0].p[1]) > d.sc * .35); for (let i = 0; i < 8 && !knocked(sim); i++) sim = simulate(shown, S, B, !!opt.tray, lying); }
    if (n >= 10) learn((performance.now() - simT) / n);
    bodies = sim.map(d => {
      if (d.slide) return Object.assign(d.b, { frames: d.frames });
      const b = d.b, s = b.shape, last = d.frames[d.frames.length - 1] || { q: d.q };
      let fix = [1, 0, 0, 0];
      if (b.kind === 4) {
        let top = 0, tz = -9; s.v.forEach((v, i) => { const z = Q.rot(last.q, v)[2]; if (z > tz) { tz = z; top = i; } });
        const want = s.v[s.vval.indexOf(b.want)]; fix = s.sym.find(q => V.len(V.sub(Q.rot(q, want), s.v[top])) < 1e-4) || fix;
      } else {
        let up = null, uz = -2; s.faces.forEach(f => { const z = Q.rot(last.q, f.n)[2]; if (z > uz) { uz = z; up = f; } });
        const wf = s.faces.find(f => f.val === b.want) || s.faces[0], want = wf.n;
        // of the turns that put the wanted face on top, use the one that shows its number most upright
        let bestU = Infinity; s.sym.forEach(q => { if (V.dot(Q.rot(q, want), up.n) <= 0.9999) return;
          const u = Q.rot(Q.mul(last.q, q), wf.up), sy = u[1] * CT - u[2] * ST; if (sy < bestU) { bestU = sy; fix = q; } });
      }
      return Object.assign(b, { sc: d.sc, frames: d.frames, fix, seed: Math.random() * 6, top: null });
    });
    hitAt = 0; hits = pickHits(sim, B.x0, B.x1);
    stage.classList.toggle('sheet', !opt.tray);
    clearTimeout(fadeT); stage.classList.remove('fading');
    stage.classList.add('on');
    landed = false;
    if (opt.instant) { t0 = performance.now() - 1e6; frame(performance.now()); return list.length; }
    t0 = performance.now(); raf = requestAnimationFrame(frame);
    clearTimeout(guardT);
    const longest = bodies.reduce((m, b) => Math.max(m, b.frames.length), 0);
    guardT = setTimeout(() => { if (!landed) { console.warn('[dice 3d] the animation stalled - showing the result'); try { const n = performance.now() + 1e6; useGL() ? drawGL(n) : drawFrame(n); } catch (e) {} finishNow(); } }, longest / FPS * 1000 + 2500);
    return list.length;
  }
  const learn = ms => { perDie = perDie ? perDie * .6 + ms * .4 : ms; };
  // time this device on a small pretend throw (nothing is shown); the first run only warms up
  function timeDevice() { try { const sh = shapes(), L = Array.from({ length: 12 }, (_, i) => { const kind = [6, 20, 8][i % 3]; return { kind, shape: sh[kind] }; }), B = { x0: 40, x1: 700, y0: 200, y1: 700 }; simulate(L, 30, B, false); const t = performance.now(); simulate(L, 30, B, false); if (!perDie) learn((performance.now() - t) / L.length); } catch (e) {} }
  // get the dice ready in quiet moments after the sheet opens, so the first throw doesn't wait
  let warmed = '';
  function warm(key) {
    if (!perDie) window.requestIdleCallback ? requestIdleCallback(timeDevice, { timeout: 2000 }) : setTimeout(timeDevice, 60);
    if (landed === false || warmed === (key || 'sheet')) return; warmed = key || 'sheet';
    try { ensure(); if (!useGL()) return; const sh = shapes(), idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 60);
      const go = () => { Dice3D.thumb && DiceGL.warm(DiceGL.setOf(key), [20, 6, 8, 12, 4, 10].map(k => ({ kind: k, shape: sh[k], show: k === 10 ? x => String(x % 10) : x => String(x) })), idle, d20Pose()); };
      document.fonts && document.fonts.load ? document.fonts.load('700 40px Jost', '0123456789').then(go, go) : go();
    } catch (e) { console.warn('[dice 3d] getting ready', e); }
  }
  function d20Pose() { const sh = shapes()[20], f = sh.faces.find(x => x.val === 20); let q = Q.fromTo(f.n, [0, 0, 1]); const u = Q.rot(q, f.up); q = Q.mul(Q.axis([0, 0, 1], -Math.PI / 2 - Math.atan2(u[1], u[0])), q); return { b: { kind: 20, shape: sh, show: x => String(x) }, q }; }
  function clear() { if (!stage) return; clearTimeout(fadeT); clearTimeout(guardT); cancelAnimationFrame(raf); raf = 0; bodies = []; landed = true; stage.classList.remove('on', 'fading'); if (useGL()) DiceGL.rest(); }
  // fade the dice away, then clear them
  let fadeT = 0;
  function fade() { if (!stage || !stage.classList.contains('on')) return; stage.classList.add('fading'); clearTimeout(fadeT); fadeT = setTimeout(clear, 480); }
  // for testing: the number on top of each die once it has stopped, and where it is
  function result() { return bodies.map(b => { const f = b.frames[b.frames.length - 1], q = Q.mul(f.q, b.fix);
    if (b.kind === 4) { let bi = 0, bz = -9; b.shape.v.forEach((p, i) => { const z = Q.rot(q, p)[2]; if (z > bz) { bz = z; bi = i; } }); const c4 = toScreen(f.p); return { key: b.key, kind: 4, want: b.want, top: b.shape.vval[bi], flat: 1, x: Math.round(c4[0] + (opt.tray && trayAt ? rectOf(opt.tray).x - trayAt.x : 0)), y: Math.round(c4[1] + (opt.tray && trayAt ? rectOf(opt.tray).y - trayAt.y : 0)), r: Math.round(b.sc), secs: +(b.frames.length / FPS).toFixed(2) }; }
    let best = null, bz = -2; b.shape.faces.forEach(fc => { const z = Q.rot(q, fc.n)[2]; if (z > bz) { bz = z; best = fc; } });
    const c = toScreen(f.p); if (opt.tray && trayAt) { const r = rectOf(opt.tray); c[0] += r.x - trayAt.x; c[1] += r.y - trayAt.y; } return { key: b.key, kind: b.kind, want: b.want, top: best.val, label: b.show(best.val), flat: +bz.toFixed(3), x: Math.round(c[0]), y: Math.round(c[1]), r: Math.round(b.sc), secs: +(b.frames.length / FPS).toFixed(2) }; }); }
  // dice that turned out not to count go dim where they lie
  const dimNow = keys => { if (!landed || !bodies.length || !keys.length) return; bodies.forEach(b => { b.wasDim = b.kept === false; if (keys.includes(b.key)) b.kept = false; }); tLand = performance.now(); if (!raf) raf = requestAnimationFrame(frame); };
  window.Dice3D = { throw: throwDice, dim: dimNow, arrange, clear, fade, fading: () => !!stage && stage.classList.contains('fading'), redraw, busy: () => !landed, result, presets: Object.keys(PRESETS), setOwn, _snd: { makeBus, knock, toss, rest, load: loadWav, get hits() { return hits; } }, get own() { return own; }, ownTop: OWN_TOP, get auto() { return autoLimit(innerWidth, (innerHeight - (innerWidth < 600 ? 342 : 198)) / CT, false, 1); }, get max() { return limitFor(innerWidth, (innerHeight - (innerWidth < 600 ? 342 : 198)) / CT, false, 1); },
    // a picture of a set, for the picker: a d20 lying with the 20 up
    thumb: key => { ensure(); return useGL() ? DiceGL.thumb(key, d20Pose()) : ''; }, warm, quality: () => QUAL[qual], speed: () => perDie };
})();
