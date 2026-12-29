'use strict';
/* Karrow basin: terrain, roads, buildings, vegetation, colliders, navigation, and the three dungeons. */

const SIZE = 512, HN = 257, HZ = 2049, HZ1 = 1025, LAND2 = 1792, CELL = 2; // 512 m breit, 1024 m lang: im Norden Karrow, ab z = 256 die Südmark
const P = { // named places
  start: [-194, 174], farm: [-112, 124], town: [0, 95], lake: [25, -35], reed: [168, 28], tower: [-120, -62], hunter: [-62, -130], ridge: [-20, -196],
  bandit: [96, -142], mine: [176, -158], grave: [114, 160], circle: [-194, -112], gloam: [-178, 18], culvert: [0, 139.5], dock: [12, 33], abbey: [25, -35],
  dorn: [-66, 170], pfahl: [184, 62], koehler: [1, -134], steg: [-36, -40], habicht: [-128, -140], kapelle: [158, 170], asche: [12, -177], weide: [112, -14]
};
const ROADS = [
  { w: 2.6, p: [[-199, 179.5], [-194, 174], [-172, 152], [-142, 134], [-118, 108], [-82, 104], [-60, 95], [-44, 95], [0, 95], [44, 95], [62, 95], [82, 98], [104, 124], [114, 150]] },
  { w: 2, p: [[-82, 104], [-92, 64], [-102, 22], [-96, -22], [-112, -48], [-117.5, -51], [-118.6, -56], [-119.6, -60]] },
  { w: 1.7, p: [[-96, -22], [-66, -78], [-64, -118], [-46, -150], [-30, -172], [-20, -190]] },
  { w: 1.8, p: [[-64, -118], [-10, -118], [48, -120], [96, -138], [136, -146], [166, -150]] },
  { w: 1.8, p: [[82, 98], [108, 72], [136, 48], [146, 28], [160, 28]] },
  { w: 1.5, p: [[172, 10], [176, -40], [162, -92], [166, -132], [170, -150]] },
  { w: 1.4, p: [[-112, -48], [-154, -82], [-190, -110]] },
  { w: 1.6, p: [[12, 95], [30, 95], [44, 95], [56, 78], [48, 52], [12, 40], [12, 26]] },
  // Wege zu den neuen Orten
  { w: 1.4, p: [[-60, 95], [-62, 104], [-72, 122], [-74, 146], [-68, 160]] },
  { w: 1.1, p: [[-10, -118], [-4, -126]] },
  { w: 1.2, p: [[-96, -22], [-74, -30], [-54, -35], [-42, -37]] },
  { w: 1.3, p: [[136, 48], [154, 58], [172, 61]] },
  { w: 1.1, p: [[104, 124], [99, 138], [93, 149]] },
  { w: 1.3, p: [[-154, -82], [-148, -106], [-132, -127]] },
  { w: 1.2, p: [[114, 150], [134, 151], [150, 157], [157, 162]] },
  { w: 1.1, p: [[48, 52], [49, 38]] }
];
const FLATS = [ // x,z,radius,height,falloff
  [0, 95, 48, 4.2, 16], [-112, 126, 22, 7, 16], [114, 162, 17, 8.5, 14], [-120, -62, 15, 25, 30], [-62, -130, 9, 13, 14], [-20, -198, 19, 36, 26], [96, -142, 15, 15, 14], [176, -150, 10, 17, 14], [-194, -112, 13, 15, 14], [-190, 171, 13, 12, 14], [168, 28, 16, 1.0, 14],
  [-66, 170, 19, 6.2, 14], [0, -135, 12, 14.6, 10], [-36, -41, 8, 3, 9], [184, 61, 15, 1.1, 12], [89, 153, 9, 6.6, 10], [-128, -140, 16, 18.4, 14], [158, 170, 10, 8.6, 10], [62, 181, 10, 3.6, 10], [52, 30, 6.5, 4.8, 8], [60, -133, 9, 15, 9], [-163, -100, 8, 17.6, 8], [12, -177, 11, 26, 14], [32, -152, 10, 17, 10], [112, -14, 7, 7.3, 10]
];

const World = {
  h: new Float32Array(HN * HZ), road: new Float32Array(HN * HZ), statics: [], insts: [], grass: [], lights: [], windows: [], herbs: [], animated: [], lakeY: 0,
  S2: { statics: [], insts: [], grass: [] }, grid: new Map(), gc: 8, rect: [-240, -240, 240, 1560], waters: [{ rect: [-165, 398, -35, 530], y: 0, col: [.03, .075, .09] }]
};
const lakeR = (x, z) => { const a = Math.atan2(z - P.lake[1], x - P.lake[0]); return 58 + 7 * Math.sin(a * 3 + 1) + 4 * Math.sin(a * 5) + 3 * Math.sin(a * 9 + 2); };
function rawH(x, z) {
  if (z > LAND2 && World.hoch) return World.hoch(x, z); if (z > 742 && World.kueste) { const k = smooth(746, 770, z), b = World.kueste(x, z); return World.schlucht2(x, z, k >= 1 ? b : lerp(World.sued(x, z), b, k)); } if (z > 610 && World.schlucht2) return World.schlucht2(x, z, World.sued(x, z));
  if (z > 240 && World.sued) { const k = smooth(244, 268, z), b = World.sued(x, z); return World.schlucht(x, z, k >= 1 ? b : lerp(rawN(x, z), b, k)); } return World.schlucht ? World.schlucht(x, z, rawN(x, z)) : rawN(x, z);
}
function rawN(x, z) {
  const m = Math.pow(x * x * x * x + z * z * z * z, .25);
  let h = 7 + fbm(x * .011 + 5, z * .011 + 3, 4) * 15 + fbm(x * .05, z * .05, 3) * 2.2;
  h += smooth(60, -200, z) * 9 + smooth(-40, -200, x) * 5;
  h += Math.exp(-((x + 20) ** 2 + (z + 200) ** 2) / 3200) * 24 + Math.exp(-((x + 120) ** 2 + (z + 62) ** 2) / 1300) * 12;
  const rim = smooth(206, 250, m); h += rim * (52 + 30 * Math.abs(fbm(x * .03, z * .03, 4))) + smooth(196, 215, m) * 3;
  const dl = Math.hypot(x - P.lake[0], z - P.lake[1]), lr = lakeR(x, z);
  h = lerp(h, 2.6 + fbm(x * .06, z * .06, 3) * 1.6, 1 - smooth(lr + 4, lr + 34, dl));
  h = lerp(h, -10 + fbm(x * .07, z * .07, 3) * 2.2, 1 - smooth(lr * .52, lr + 3, dl));
  h = lerp(h, -9.2, 1 - smooth(13, 19, dl));
  const ds = Math.hypot((x - 168) * .95, z - 24); h = lerp(h, -.25 + fbm(x * .09, z * .09, 3) * 1.7, 1 - smooth(34, 62, ds));
  return h;
}
function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t]; }
World.roadDist = (x, z) => { let d = 99; for (const r of ROADS) for (let i = 1; i < r.p.length; i++) { const q = segDist(x, z, r.p[i - 1], r.p[i])[0] - r.w; if (q < d) d = q; } return d; };
World.height = (x, z) => {
  if (x > 500) return 0; const fx = clamp((x + 256) / CELL, 0, HN - 1.001), fz = clamp((z + 256) / CELL, 0, HZ - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, h = World.h, k = j * HN + i;
  // same diagonal as the drawn triangles
  return u + v < 1 ? h[k] + (h[k + 1] - h[k]) * u + (h[k + HN] - h[k]) * v : h[k + HN + 1] + (h[k + HN] - h[k + HN + 1]) * (1 - u) + (h[k + 1] - h[k + HN + 1]) * (1 - v);
};
World.slope = (x, z) => Math.hypot(World.height(x + 1, z) - World.height(x - 1, z), World.height(x, z + 1) - World.height(x, z - 1)) / 2;

/* ---------- colliders ---------- */
World.add = c => { const r = c.r || Math.hypot(c.hx, c.hz), g = World.gc; for (let i = Math.floor((c.x - r) / g); i <= Math.floor((c.x + r) / g); i++) for (let j = Math.floor((c.z - r) / g); j <= Math.floor((c.z + r) / g); j++) { const k = i * 4096 + j; let a = World.grid.get(k); if (!a) World.grid.set(k, a = []); a.push(c); } return c; };
World.near = (x, z) => World.grid.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)) || [];
World.obb = (x, z, w, d, ry, y0, y1, o) => World.add(Object.assign({ x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1 }, o));
/* Abstand zu begehbaren Häusern: Bäume und Felsen wachsen nie in Wände oder vor Türen */
World.hausfrei = (x, z, pad = 1) => { for (const k in World.houses) { const o = World.houses[k]; if (Math.abs(o.x - x) > 14 || Math.abs(o.z - z) > 14) continue; const c = Math.cos(o.ry), s = Math.sin(o.ry), u = c * (x - o.x) - s * (z - o.z), v = s * (x - o.x) + c * (z - o.z); if (Math.abs(u) < o.w / 2 + pad && Math.abs(v) < o.d / 2 + pad || Math.abs(u - (o.dx || 0)) < 1.6 && v > 0 && v < o.d / 2 + 2.6) return false; } return true; };
World.circ = (x, z, r, y0, y1, o) => o && o.tree && !World.hausfrei(x, z) ? null : World.add(Object.assign({ x, z, r, y0, y1 }, o));
/* push a circle out of everything it overlaps; returns true if touched */
World.resolve = (p, r, y) => {
  let hit = false;
  for (let it = 0; it < 2; it++) for (const c of World.near(p.x, p.z)) {
    if (c.off || y + 1.5 < c.y0 || y + .5 > c.y1) continue; const dx = p.x - c.x, dz = p.z - c.z;
    if (c.r) { const d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > .001 ? m / d : 0; p.x = c.x + (k ? dx * k : m); p.z = c.z + dz * k; hit = true; } continue; }
    const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz), nx, nz;
    if (d >= r) continue; hit = true;
    if (d > 1e-4) { nx = qx + ox / d * r; nz = qz + oz / d * r; } else { const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz); if (ex < ez) { nx = Math.sign(lx || 1) * (c.hx + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (c.hz + r); } }
    p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c;
  }
  return hit;
};
World.inside = (x, y, z, pad = 0) => { for (const c of World.near(x, z)) { if (c.off || c.thin || y < c.y0 || y > c.y1) continue; const dx = x - c.x, dz = z - c.z; if (c.r) { if (dx * dx + dz * dz < (c.r + pad) ** 2) return c; } else if (Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad) return c; } return null; };
World.ground = (x, z, y) => { // walkable height below a body standing at y
  let g = x > 500 ? 0 : World.height(x, z);
  for (const c of World.near(x, z)) if (c.top !== undefined && !c.off && c.top <= y + .62 && c.top > g) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hx && Math.abs(dx * c.s + dz * c.c) < c.hz) g = c.top; }
  return g;
};

/* ---------- navigation: 1 m grid, A* ---------- */
World.nav = new Uint8Array(512 * 4096).fill(1, 512 * 2048);
World.buildNav = (J0 = 0, J1 = 2048) => {
  for (let j = J0; j < J1; j++) for (let i = 0; i < 512; i++) { const x = i - 255.5, z = j - 255.5; const h = World.height(x, z); World.nav[j * 512 + i] = h < -.95 || World.slope(x, z) > 1.05 ? 1 : 0; }
  const seen = new Set(); for (const a of World.grid.values()) for (const c of a) { if (seen.has(c) || c.x > 500 || c.door || c.z + 256 < J0 - 40 || c.z + 256 > J1 + 40) continue; seen.add(c); if (c.y1 - World.height(c.x, c.z) < .55 || c.y0 - World.height(c.x, c.z) > 1.7) continue; const r = (c.r || Math.hypot(c.hx, c.hz)) + 1; for (let j = Math.floor(c.z - r + 256); j <= c.z + r + 256; j++) for (let i = Math.floor(c.x - r + 256); i <= c.x + r + 256; i++) { if (i < 0 || j < 0 || i > 511 || j < J0 || j >= J1) continue; const dx = i - 255.5 - c.x, dz = j - 255.5 - c.z; if (c.r ? Math.hypot(dx, dz) < c.r + .35 : Math.abs(dx * c.c - dz * c.s) < c.hx + .25 && Math.abs(dx * c.s + dz * c.c) < c.hz + .25) World.nav[j * 512 + i] = 1; } }
};
World.path = (x0, z0, x1, z1, max = 14000) => {
  const N = 512, nav = World.nav, S = (Math.floor(z0 + 256)) * N + Math.floor(x0 + 256); let gx = Math.floor(x1 + 256), gz = Math.floor(z1 + 256);
  if (nav[gz * N + gx]) { let best = null, bd = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (!nav[(gz + j) * N + gx + i]) { const d = Math.hypot(i, j); if (d < bd) { bd = d; best = [gx + i, gz + j]; } } if (!best) return null;[gx, gz] = best; }
  const T = gz * N + gx, g = new Map([[S, 0]]), from = new Map(), hp = [[0, S]];
  const up = e => { hp.push(e); let i = hp.length - 1; while (i) { const q = (i - 1) >> 1; if (hp[q][0] <= hp[i][0]) break;[hp[q], hp[i]] = [hp[i], hp[q]]; i = q; } }, pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (; ;) { let a = i * 2 + 1; if (a >= hp.length) break; if (a + 1 < hp.length && hp[a + 1][0] < hp[a][0]) a++; if (hp[a][0] >= hp[i][0]) break;[hp[a], hp[i]] = [hp[i], hp[a]]; i = a; } } return r; };
  const H = k => { const dx = Math.abs(k % N - gx), dz = Math.abs((k / N | 0) - gz); return Math.max(dx, dz) + .41 * Math.min(dx, dz); }, done = new Set(); let n = 0;
  while (hp.length && n++ < max) {
    const k = pop()[1]; if (k === T) { const o = []; let c = T; while (c !== undefined) { o.push([c % N - 255.5, (c / N | 0) - 255.5]); c = from.get(c); } o.reverse(); const r = []; for (let i = 0; i < o.length; i += 2) r.push(o[i]); r.push(o[o.length - 1]); return r; }
    if (done.has(k)) continue; done.add(k); const cx = k % N, cz = k / N | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const a = cx + i, b = cz + j; if (a < 1 || b < 1 || a > 510 || b > 4094) continue; const q = b * N + a; if (nav[q] || (i && j && (nav[cz * N + a] || nav[b * N + cx]))) continue; const c = g.get(k) + (i && j ? 1.41 : 1); if (c < (g.get(q) ?? 1e9)) { g.set(q, c); from.set(q, k); up([c + H(q) * 1.05, q]); } }
  } return null;
};

/* ---------- vegetation and prop meshes ---------- */
const Mesh = {};
function makeMeshes() {
  const B = () => new MB(), R = rng(3);
  const card = (b, p, Rv, U, w, h, ly, ctr, c, sw) => { const q = [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], id = q.map(([x, y]) => { const X = p[0] + Rv[0] * w * x + U[0] * h * y, Y = p[1] + Rv[1] * w * x + U[1] * h * y, Z = p[2] + Rv[2] * w * x + U[2] * h * y; let n = [X - ctr[0], Y - ctr[1] + .25, Z - ctr[2]]; const l = Math.hypot(...n) || 1; return b.vert(X, Y, Z, n[0] / l, n[1] / l, n[2] / l, c, sw * (typeof sw === 'number' ? .6 + y * .4 : 1), x + .5 + ly * 2, y); }); b.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); };
  const rdir = () => { const z = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, z, Math.sin(a) * q]; }, perp = d => { const a = rdir(), k = a[0] * d[0] + a[1] * d[1] + a[2] * d[2], q = [a[0] - d[0] * k, a[1] - d[1] * k, a[2] - d[2] * k], l = Math.hypot(...q) || 1; return q.map(v => v / l); };
  let LO = 0; const crown = (b, blobs, tone, ly, size, dens, sw) => { const T = hex(tone); if (LO) { dens /= 4; size *= 1.75; } for (const q of blobs) { const n = Math.round(q[3] * q[3] * dens); for (let i = 0; i < n; i++) { const d = rdir(); d[1] = d[1] * .85 + .08; const r = q[3] * (.50 + .50 * Math.sqrt(R())), p = [q[0] + d[0] * r, q[1] + d[1] * r * .82, q[2] + d[2] * r], U = perp(d).map((v, k) => v * .8 + d[k] * .45), Rv = perp(U), s = size * (.8 + R() * .5); const k = (.50 + .55 * (r / q[3])) * (.80 + .28 * d[1]) * (.88 + R() * .24), hue = (R() - .5) * .10; card(b, [p[0] - U[0] * s / 2, p[1] - U[1] * s / 2, p[2] - U[2] * s / 2], Rv, U, s, s, ly, [q[0], q[1] - .2, q[2]], [clamp(T[0] * k + hue, 0, 1), clamp(T[1] * k, 0, 1), clamp(T[2] * k - hue * .5, 0, 1)], sw); } } };
  const pine = (s, tone) => { const b = B(), KN = LO ? 12 : 15; b.mat(MAT.bark, 0x6a5442); b.lathe([[.46, -.7], [.30, .1], [.23, 1.2], [.15, 5], [.03, 9.4]], 9, 1, 1, (x, y, z, t) => { const f = 1 + (y < .3 ? Math.sin(t * 5) * .16 : 0); return [x * f, y, z * f]; }); b.mat(MAT.leaf); const T = hex(tone); for (let k = 0; k < KN; k++) { const u = k / (KN - 1), y = 1.5 + u * 7.7, len = (2.75 * Math.pow(1 - u, .8) + .42) * (.9 + R() * .2), n = Math.round(lerp(LO ? 6 : 8, LO ? 3 : 4, u)), off = R() * 6; for (let i = 0; i < n; i++) { const a = off + i / n * TAU + (R() - .5) * .4, dr = lerp(-.34, .42, u) + (R() - .5) * .16, c = Math.cos(a), z = Math.sin(a), U = [c * Math.cos(dr), Math.sin(dr), z * Math.cos(dr)], side = [-z, 0, c], up = [-c * Math.sin(dr), Math.cos(dr), -z * Math.sin(dr)]; const l = len * (.82 + R() * .3), q = (.62 + .45 * u) * (.82 + R() * .3), col = T.map(v => clamp(v * q, 0, 1)); for (const ro of LO ? [0] : [.35, -.45]) card(b, [c * .05, y, z * .05], LO ? [side[0] * .9 + up[0] * .42 * (i & 1 ? 1 : -1), side[1] + up[1] * .42 * (i & 1 ? 1 : -1), side[2] * .9 + up[2] * .42 * (i & 1 ? 1 : -1)] : [side[0] * Math.cos(ro) + up[0] * Math.sin(ro), side[1] + up[1] * Math.sin(ro), side[2] * Math.cos(ro) + up[2] * Math.sin(ro)], U, l * (LO ? 1.5 : .86), l, 1, [0, y - len * .55, 0], col, .13 + u * .12); } } return b.build(); };
  const limbT = (b, x0, y0, z0, x1, y1, z1, r0, r1) => { b.push(); const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz); A.tr(b.m, x0, y0, z0); A.ry(b.m, Math.atan2(dx, dz)); A.rx(b.m, Math.acos(clamp(dy / l, -1, 1))); b.lathe([[r0 * 1.05, 0], [(r0 + r1) / 2, l * .5], [r1, l]], 7); b.pop(); };
  const oak = (tone, sc) => { const b = B(); b.mat(MAT.bark, 0x6b5a48); b.lathe([[.78, -.7], [.50, .1], [.37, .8], [.30, 2.1], [.23, 3.5]], 11, 1, 1, (x, y, z, t) => { const f = 1 + (y < .4 ? Math.sin(t * 4 + 1) * .22 * (1 - y) * .6 : 0); return [x * f + Math.sin(y * .9) * .18, y, z * f + Math.cos(y * .7) * .15]; }); const bl = [[0, 5.7, 0, 2.15], [1.8, 4.7, .3, 1.6], [-1.6, 4.8, .9, 1.7], [.2, 4.6, -1.9, 1.6], [-.4, 4.5, 2, 1.4], [.9, 6.7, .5, 1.35]]; for (const q of bl) { limbT(b, .1, 2.6 + R() * .8, .1, q[0] * .75, q[1] - .3, q[2] * .75, .13, .045); } b.mat(MAT.leaf); crown(b, bl, tone, 0, 1.42, 9.5, .22); return b.build(); };
  const birch = () => { const b = B(); b.mat(MAT.bark, 0xf0ece0); b.lathe([[.22, -.5], [.16, .4], [.13, 2.4], [.08, 5.5], [.02, 7.5]], 8, 1, 1, (x, y, z) => [x + Math.sin(y * .5) * .2, y, z]); const bl = [[.3, 6.7, 0, 1], [.95, 5.5, .4, .95], [-.55, 5.3, -.3, 1.05], [.2, 4.3, .75, .85], [.65, 4.7, -.75, .85], [-.4, 6.1, .5, .8]]; for (const q of bl) limbT(b, .2, q[1] - 1, 0, q[0], q[1], q[2], .035, .012); b.mat(MAT.leaf); crown(b, bl, 0x868f4c, 3, .95, 24, .35); return b.build(); };
  const dead = (k) => { const b = B(); b.mat(MAT.bark, 0x7d7264); const r = rng(k); const br = (x, y, z, dx, dy, dz, l, w, d) => { const X = x + dx * l, Y = y + dy * l, Z = z + dz * l; limbT(b, x, y, z, X, Y, Z, w, w * .62); if (d) for (let i = 0; i < 3; i++) br(X, Y, Z, dx * .5 + (r() - .5) * 1.5, dy * .6 + r() * .4, dz * .5 + (r() - .5) * 1.5, l * .62, w * .55, d - 1); }; br(0, -.4, 0, .08, 1, .05, 2.6, .21, 3); return b.build(); };
  for (LO of [1, 0]) for (const [n, f] of [['pine1', () => pine(1, 0x43583a)], ['pine2', () => pine(1, 0x364c3b)], ['oak1', () => oak(0x586a36)], ['oak2', () => oak(0x7f6a36)], ['gloam', () => oak(0x343f46)], ['birch', birch], ['rot', () => oak(0x84402a)], ['rot2', () => oak(0x8c5a32)]]) { const m = f(); if (LO) Mesh[n + '_l'] = m; else { m.lo = Mesh[n + '_l']; Mesh[n] = m; } } Mesh.dead1 = dead(4); Mesh.dead2 = dead(11); /* Maße der Kronen: Mitte, Breite, halbe Höhe (für das Ausblenden vor der Kamera) */ for (const [n, k] of [['pine1', [4.4, 2.35, 3.9]], ['pine2', [4.4, 2.35, 3.9]], ['oak1', [5.3, 3.2, 2.7]], ['oak2', [5.3, 3.2, 2.7]], ['gloam', [5.3, 3.2, 2.7]], ['rot', [5.3, 3.2, 2.7]], ['rot2', [5.3, 3.2, 2.7]], ['birch', [5.5, 1.8, 2.2]]]) Mesh[n].kr = new Float32Array(k);
  const rock = (sd, f) => { const b = B(); b.mat(MAT.rock, 0x8d8a83); const q = rng(sd), pl = []; for (let i = 0; i < 9; i++) { const a = q() * TAU, y = q() * 1.5 - .5, c = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); pl.push([Math.cos(a) * c, y, Math.sin(a) * c, .62 + q() * .28]); } b.ball(1, 16, 10, 1, .8, 1.15, (x, y, z) => { let n = 1.05; const l = Math.hypot(x, y, z) || 1; for (const p of pl) { const d = (x * p[0] + y * p[1] + z * p[2]) / l; if (d > .05) n = Math.min(n, p[3] / d); } n = n / l * (1 + vnoise(x * 2.4 + sd, z * 2.4 + y * 2) * .12 + vnoise(x * 6 + sd, y * 6 - z * 6) * .05); return [x * n, y * n * .82, z * n * 1.1]; }); return b.smooth().build(); };
  Mesh.rock1 = rock(3); Mesh.rock2 = rock(17); Mesh.rock3 = rock(41);
  const bush = c => { const b = B(); b.mat(MAT.leaf); crown(b, [[0, .42, 0, .72], [.55, .32, .2, .5], [-.42, .32, .45, .55]], c, 0, .72, 38, .15); return b.build(); };
  Mesh.bush = bush(0x536537); Mesh.bush2 = bush(0x7a6440); Mesh.bush.kr = Mesh.bush2.kr = new Float32Array([.42, 1.0, .75]);
  const blades = (n, h, w, c0, c1, spread, lean, seg = 3) => { const b = B(); b.mat(MAT.leaf); const A0 = hex(c0), A1 = hex(c1); for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * spread, x = Math.cos(a) * r, z = Math.sin(a) * r, t = R() * TAU, q = h * (.45 + R() * .75), dx = Math.cos(t) * w * (.7 + R() * .6), dz = Math.sin(t) * w, la = a + (R() - .5) * 2, le = lean * (.3 + R()), lx = Math.cos(la) * le, lz = Math.sin(la) * le, tn = .85 + R() * .3; let p = null; for (let k = 0; k <= seg; k++) { const u = k / seg, y = q * (u - u * u * .18) - (k ? 0 : .06), ox = lx * u * u, oz = lz * u * u, ww = 1 - u * u * .92, c = [0, 1, 2].map(j => clamp(lerp(A0[j], A1[j], Math.pow(u, .8)) * tn, 0, 1)), n1 = [-dz * .5 / w + lx * .4, 1, dx * .5 / w + lz * .4]; const v0 = b.vert(x + ox - dx * ww, y, z + oz - dz * ww, ...n1, c, u * u * .5, -1, 0), v1 = b.vert(x + ox + dx * ww, y, z + oz + dz * ww, ...n1, c, u * u * .5, -1, 0); if (p) b.i.push(p[0], p[1], v0, v0, p[1], v1); p = [v0, v1]; } } return b.build(); };
  Mesh.grass = blades(23, .42, .0105, 0x333f22, 0x74824a, .54, .28); Mesh.grass.lo = blades(8, .44, .027, 0x333f22, 0x74824a, .54, .26, 1); Mesh.dry = blades(20, .50, .0095, 0x4c4730, 0x9a8f66, .52, .32); Mesh.dry.lo = blades(7, .52, .025, 0x4c4730, 0x9a8f66, .52, .30, 1); Mesh.reeds = blades(24, 2.1, .018, 0x46502f, 0x8e9260, .6, .5); Mesh.wheat = blades(22, .98, .011, 0x7c6a3a, 0xc2ab68, .5, .16);
  { const b = B(); b.mat(MAT.leaf); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * .4, l = .62 + R() * .3, c = Math.cos(a), z = Math.sin(a), k = .8 + R() * .35, col = hex(0x4c6639).map(v => clamp(v * k, 0, 1)); let y = .02, o = .03, el = 1.05 + R() * .2; let prev = null; for (let q = 0; q <= 3; q++) { const u = q / 3, v = [-1, 1].map(sd => b.vert(c * o - z * sd * .16, y, z * o + c * sd * .16, c * .3, 1, z * .3, col, u * .25, sd * .5 + .5 + 4, u)); if (prev) b.i.push(prev[0], prev[1], v[0], v[0], prev[1], v[1]); prev = v; y += Math.sin(el) * l / 3; o += Math.cos(el) * l / 3; el -= .62; } } Mesh.fern = b.build(); }
  // herbs and pickups
  const plant = (leaf, head, k) => { const b = B(); b.mat(MAT.leaf, leaf); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = Math.cos(a), s = Math.sin(a); const p0 = b.vert(-s * .05, 0, c * .05, 0, 1, 0, null, 0, -1, 0), p1 = b.vert(s * .05, 0, -c * .05, 0, 1, 0, null, 0, -1, 0), p2 = b.vert(c * .3 - s * .03, .22, s * .3 + c * .03, 0, 1, 0, null, .1, -1, 0), p3 = b.vert(c * .42, .12, s * .42, 0, 1, 0, null, .1, -1, 0); b.i.push(p0, p1, p2, p1, p3, p2, p1, p0, p2, p3, p1, p2); } b.mat(MAT.plain, head); if (k === 0) for (let i = 0; i < 5; i++) { b.push().at(Math.cos(i * 2.4) * .12, .34 + i * .05, Math.sin(i * 2.4) * .12); b.ball(.06, 6, 4); b.pop(); } if (k === 1) { b.lathe([[.05, 0], [.04, .25]], 6); b.push().at(0, .25, 0); b.lathe([[.17, 0], [.15, .06], [.02, .13]], 8); b.pop(); } if (k === 2) { b.lathe([[.02, 0], [.02, .5]], 4); b.push().at(0, .5, 0); b.lathe([[.01, 0], [.1, .1], [.12, .18], [.02, .14]], 6); b.pop(); } return b.build(); };
  Mesh.h_mend = plant(0x5f8a45, 0xc8493c, 0); Mesh.h_blue = plant(0x4f7a63, 0x6f8fe0, 2); Mesh.h_cap = plant(0x5c5a3a, 0xc9a071, 1); Mesh.h_marrow = plant(0x7a3a34, 0xe8d8b0, 2); Mesh.h_quick = plant(0x7d8c3a, 0xf0d23c, 0); Mesh.h_gloam = plant(0x3b3a58, 0xb08be8, 1);
  { const b = B(); b.mat(MAT.leather, 0x7a5c3c); b.ball(.2, 8, 6, 1, .9, 1); b.mat(MAT.cloth, 0xa88a55); b.push().at(0, .17, 0).cyl(.07, .1, .1, 7).pop(); Mesh.sack = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x7d5d3a).box(0, 0, 0, 1.05, .5, .62); b.mat(MAT.metal, 0x6f6a60); for (const x of [-.4, .4]) b.box(x, -.01, 0, .09, .53, .66); Mesh.chest = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x86643f); b.push(); A.rz(b.m, Math.PI / 2); A.tr(b.m, 0, -.525, 0); b.lathe([[1e-3, 0], [.31, 0], [.31, 1.05], [1e-3, 1.05]], 12, .7, 1); b.pop(); b.mat(MAT.metal, 0x6f6a60).box(0, -.12, .31, .16, .2, .06); Mesh.lid = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x6e5234).box(0, 0, 0, 1, 1, 1); Mesh.cube = b.build(); }
  { const b = B(); b.mat(MAT.plain, 0xffffff).box(0, 0, 0, 1, 1, 1); Mesh.white = b.build(); }
  { const b = B(); b.mat(MAT.brick, 0x9a958a).cyl(.42, .3, 1.1, 8); b.mat(MAT.metal, 0x57655f).cyl(.09, .07, 1.5, 6, 1); b.box(0, 2.5, 0, .5, .07, .5).box(0, 3.1, 0, .56, .08, .56, .5); for (const [x, z] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) b.box(x, 2.55, z, .05, .56, .05); Mesh.waylamp = b.build(); }
  { const b = B(); /* kleine Flamme im Glas statt einer leuchtenden Kugel */ b.mat(MAT.glow, 0xffffff).lathe([[.001, -.055], [.030, -.040], [.040, -.010], [.030, .035], [.014, .085], [.001, .125]], 10); Mesh.flame = b.build(); }
  { const b = B(); b.mat(MAT.rock, 0x7c8583); b.lathe([[.5, -.5], [.44, .6], [.38, 1.7], [.2, 2.25], [.01, 2.35]], 7, 1.1, .5, (x, y, z) => [x + Math.sin(y) * .06, y, z]); b.flat(); Mesh.echo = b.build(); const g = B(); g.mat(MAT.glow, 0xffffff); for (const [x, y, w, h] of [[-.2, .9, .05, .6], [.02, .7, .05, .9], [.22, 1, .05, .5], [-.1, 1.62, .3, .05], [-.12, .62, .34, .05]]) g.box(x, y, .2, w, h, .06); Mesh.echoMark = g.build(); }
  { const b = B(); b.mat(MAT.wood, 0x5e4630); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.beam(Math.cos(a) * .55, 0, Math.sin(a) * .55, -Math.cos(a) * .1, .35, -Math.sin(a) * .1, .12); } b.mat(MAT.rock, 0x77736c); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.push().at(Math.cos(a) * .8, 0, Math.sin(a) * .8, a); b.box(0, -.05, 0, .26, .22, .3, .8); b.pop(); } Mesh.fire = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x6b5136); for (let i = 0; i < 4; i++) { b.push(); A.rz(b.m, i * Math.PI / 2 + .2); b.box(0, .4, 0, .16, 7.2, .1); b.mat(MAT.cloth, 0xc9bb98); b.face([.1, 1.6, .02], [1.25, 1.6, .02], [1.1, 7.3, .02], [.1, 7.3, .02]).face([.1, 7.3, 0], [1.1, 7.3, 0], [1.25, 1.6, 0], [.1, 1.6, 0]); b.mat(MAT.wood, 0x6b5136); b.pop(); } b.push(); A.rx(b.m, Math.PI / 2); b.cyl(.3, .22, .5, 8, -.1); b.pop(); Mesh.sails = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x7a4a34).box(2.6, -.08, 0, 5.6, .18, .18).box(2.6, -.75, 0, 5.2, .1, .1); for (let i = 0; i < 6; i++) b.box(.4 + i * .95, -.8, 0, .1, .8, .1); b.mat(MAT.rock, 0x77736c).box(-.7, -.4, 0, .7, .7, .6); Mesh.boom = b.build(); }
  { const b = B(); b.mat(MAT.metal, 0x5c564c); for (let i = 0; i < 6; i++) b.box(-.75 + i * .3, 0, 0, .07, 2.1, .07); for (const y of [.4, 1.1, 1.8]) b.box(0, y, 0, 1.7, .07, .09); Mesh.grate = b.build(); }
  { const b = B(); b.mat(MAT.wood, 0x6d4e33).box(.95, 0, 0, 1.9, 2.9, .14); b.mat(MAT.metal, 0x57534b).box(.95, .5, 0, 1.9, .12, .18).box(.95, 2.1, 0, 1.9, .12, .18); Mesh.dgate = b.build(); }
  { const b = B(); b.mat(MAT.leather, 0x9a7a50); b.lathe([[.02, 0], [.08, .06], [.075, .16], [.03, .2], [.035, .25]], 7); Mesh.bottle = b.build(); }
}

/* ---------- buildings ---------- */
let mb, R0 = rng(77);
const satz = z => z > LAND2 - 8 ? World.S2 : World; // jedes Land hat seine eigenen Zeichenlisten
/* r ist nur ein Mindestmaß: gemessen wird am Netz selbst. Sonst verschwindet ein Haus am Bildrand, dessen Block größer ist als angegeben */
function commit(b, x, y, z, r, o) { { const v = b.v; let d = 0; for (let i = 0; i < v.length; i += 13) { const a = v[i] - x, e = v[i + 1] - y, f = v[i + 2] - z, q = a * a + e * e + f * f; if (q > d) d = q; } r = Math.max(r, Math.sqrt(d) + .1); } const s = { mesh: b.build(), cx: x, cy: y, cz: z, cr: r, ...o }; (World.ziel || satz(z)).statics.push(s); return s; } // World.ziel: beim Einrichten eines Verlieses dessen eigene Liste
const toW = (o, x, z) => { const c = Math.cos(o.ry), s = Math.sin(o.ry); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
function house(o) { // door on local +z
  const { w, d, h = 3.1, ry } = o, y = o.y ?? World.height(o.x, o.z), t = .28, dw = o.dw || 1.7, dh = 2.35, dx = o.dx || 0; o.y = y; o.ry = ry;
  const b = new MB(); b.at(o.x, y, o.z, ry); const wm = o.wall ?? MAT.plaster, wc = o.wc ?? 0xcfc2a4, tim = o.tim ?? 0x5a4330;
  const col = (x, z, a, c, y0 = 0, y1 = h, op) => { const q = toW(o, x, z); return World.obb(q[0], q[1], a, c, ry, y + y0 - .3, y + y1, op); };
  b.mat(MAT.brick, 0x8d887e).box(0, -1.6, 0, w + .35, 1.72, d + .35); b.mat(MAT.wood, 0x7c6248).box(0, .1, 0, w - .3, .06, d - .3); { const q = toW(o, 0, 0); World.obb(q[0], q[1], w + .35, d + .35, ry, y - 2, y + .15, { top: y + .16, thin: 1 }); }
  const wall = (x, z, a, c, y0, y1, ext) => { b.mat(wm, wc).box(x, y0, z, a, y1 - y0, c); };
  wall(0, -d / 2, w, t, .1, h); col(0, -d / 2, w, t); wall(-w / 2, 0, t, d, .1, h); col(-w / 2, 0, t, d); wall(w / 2, 0, t, d, .1, h); col(w / 2, 0, t, d);
  if (!o.open) { const L = dx - dw / 2 + w / 2, Rr = w / 2 - dx - dw / 2; wall(-w / 2 + L / 2, d / 2, L, t, .1, h); col(-w / 2 + L / 2, d / 2, L, t); wall(w / 2 - Rr / 2, d / 2, Rr, t, .1, h); col(w / 2 - Rr / 2, d / 2, Rr, t); wall(dx, d / 2, dw, t, dh, h); b.mat(MAT.beam, tim); for (const s of [-1, 1]) b.box(dx + s * dw / 2, .1, d / 2, .18, dh, t + .16); b.box(dx, dh, d / 2, dw + .4, .2, t + .16); b.mat(MAT.wood, 0x6f4f33); b.push().at(dx - dw / 2 + .08, .16, d / 2 + .12, -2.1); b.box(dw / 2 - .05, 0, 0, dw - .1, dh - .1, .09); b.pop(); }
  // timber frame
  b.mat(MAT.beam, tim); if (wm === MAT.plaster) for (const s of [-1, 1]) { const T = t + .1; for (let x = -w / 2; x <= w / 2 + .01; x += w / Math.round(w / 2.2)) { if (s > 0 && Math.abs(x - dx) < dw / 2 + .2) continue; if (s > 0 && o.open) continue; b.box(x, .1, s * d / 2, .2, h - .1, T); } b.box(0, h - .2, s * d / 2, w + .2, .24, T); if (s < 0 || !o.open) for (const q of [-1, 1]) b.beam(q * (w / 2 - .1), 1.3, s * d / 2, q * (w / 2 - w / Math.round(w / 2.2)), h - .1, s * d / 2, .14, T); for (let z = -d / 2; z <= d / 2 + .01; z += d / Math.round(d / 2.2)) b.box(s * w / 2, .1, z, T, h - .1, .2); b.box(s * w / 2, h - .2, 0, T, .24, d); b.box(s * w / 2, 1.25, 0, T, .16, d); }
  if (o.open) for (const x of [-w / 2 + .1, 0, w / 2 - .1]) { b.box(x, .1, d / 2, .24, h, .24); const q = toW(o, x, d / 2); World.circ(q[0], q[1], .2, y, y + h); }
  // roof
  const e = .55, rh = o.rh ?? Math.min(d * .62, 3.6), rm = o.roof ?? MAT.shingle, rc = o.rc ?? 0x7d5847, X = w / 2 + e, Z = d / 2 + e, y0 = h - e * rh / (d / 2);
  b.mat(rm, rc); for (const s of [1, -1]) { const p = [[-X * s, y0, Z * s], [X * s, y0, Z * s], [X * s, h + rh, 0], [-X * s, h + rh, 0]]; b.face(...p.map(q => [q[0], q[1] + .16, q[2]])); b.mat(MAT.wood, 0x6a5543).face(p[3], p[2], p[1], p[0]); b.face([-X * s, y0, Z * s], [X * s, y0, Z * s], [X * s, y0 + .16, Z * s], [-X * s, y0 + .16, Z * s]); b.mat(rm, rc); }
  b.mat(MAT.beam, tim); for (const s of [1, -1]) { b.beam(X * s, y0 + .05, Z, X * s, h + rh + .1, 0, .16, .3); b.beam(X * s, y0 + .05, -Z, X * s, h + rh + .1, 0, .16, .3); }
  b.mat(wm, wc); for (const s of [1, -1]) { b.face([s * w / 2, h, s * d / 2], [s * w / 2, h, -s * d / 2], [s * w / 2, h + rh * .97, 0]); b.face([s * (w / 2 - .1), h, -s * d / 2], [s * (w / 2 - .1), h, s * d / 2], [s * (w / 2 - .1), h + rh * .97, 0]); }
  b.mat(MAT.wood, 0x6a5543).face([-w / 2, h - .02, -d / 2], [w / 2, h - .02, -d / 2], [w / 2, h - .02, d / 2], [-w / 2, h - .02, d / 2]);
  { const q = toW(o, 0, 0); World.obb(q[0], q[1], w + .8, d + .8, ry, y + h, y + h + rh * .7); }
  if (o.chim) { b.mat(MAT.brick, 0x8a7f74).box(o.chim, .1, -d / 2 - .25, 1.2, h + rh + .5, .8, .75); const q = toW(o, o.chim, -d / 2 - .25); World.obb(q[0], q[1], 1.2, .8, ry, y, y + h + rh); World.smoke = World.smoke || []; World.smoke.push([q[0], y + h + rh + .7, q[1]]); }
  // windows
  const win = (x, z, r) => { const q = toW(o, x, z); World.windows.push({ x: q[0], y: y + 1.35, z: q[1], ry: ry + r }); b.mat(MAT.beam, tim); b.push().at(x, 1.25, z, r); b.box(0, 0, 0, 1.05, .1, .5).box(0, .95, 0, 1.05, .1, .46).box(-.5, 0, 0, .1, 1, .44).box(.5, 0, 0, .1, 1, .44); b.pop(); };
  if (!o.nowin) { if (w > 6) { win(dx > 0 ? -w / 4 : w / 3.4, d / 2, 0); if (w > 9) win(-w / 3, d / 2, 0); } win(-w / 2, d / 5, Math.PI / 2); win(w / 2, -d / 5, Math.PI / 2); }
  // furniture
  for (const f of o.furn || []) furn(b, o, f, y);
  if (o.sign) { b.mat(MAT.wood, 0x6a4c30).box(dx + dw / 2 + .5, 2.5, d / 2 + .7, .1, .1, 1.3); b.mat(MAT.wood, o.sign).box(dx + dw / 2 + .5, 1.75, d / 2 + .95, .08, .65, .75); }
  commit(b, o.x, y + 3, o.z, Math.hypot(w, d) / 2 + 4); World.lights.push({ x: toW(o, 0, 0)[0], y: y + 2.3, z: toW(o, 0, 0)[1], r: Math.max(w, d) * .95, c: [2.0, 1.3, .72], lamp: 1, house: 1 }); return o;
}
/* Steht die Kamera im selben Haus wie dieses Fenster? Dann ist es nachts dunkel: Leuchten sieht man Fenster nur von draußen. */
World.drinnen = (c, q) => { let H = q.haus; if (H === undefined) { H = q.haus = null; for (const k in World.houses) { const h = World.houses[k]; if (!h || !h.w) continue; const dx = q.x - h.x, dz = q.z - h.z, s = Math.sin(h.ry), k2 = Math.cos(h.ry), lx = dx * k2 - dz * s, lz = dx * s + dz * k2; if (Math.abs(lx) < h.w / 2 + .5 && Math.abs(lz) < h.d / 2 + .5) { H = q.haus = h; break; } } } if (!H) return false; const dx = c.x - H.x, dz = c.z - H.z, s = Math.sin(H.ry), k = Math.cos(H.ry); return Math.abs(dx * k - dz * s) < H.w / 2 && Math.abs(dx * s + dz * k) < H.d / 2; };
function furn(b, o, f, y) {
  const [k, x, z, r = 0] = f, solid = (w, d, h, op) => { /* ho: echte Oberkante, Häuser haben einen Fußboden von 16 cm */ if (op && op.ho) op.ho += o.fl ?? .16; const q = toW(o, x, z); World.obb(q[0], q[1], w, d, o.ry + r, y, y + h, op); }; b.push().at(x, .16, z, r);
  if (k === 'bed') { b.mat(MAT.wood, 0x6a4c33).box(0, 0, 0, 1.15, .38, 2.1).box(0, 0, -1.02, 1.15, .95, .1); b.mat(MAT.cloth, f[4] || 0x7a5148).box(0, .38, .2, 1.05, .14, 1.6); b.mat(MAT.cloth, 0xcfc6ae).box(0, .38, -.75, .8, .18, .4); solid(1.15, 2.1, .82, { ho: .56 }); { const q = toW(o, x, z); (World.beds = World.beds || []).push({ x: q[0], y: y + .7, z: q[1] }); } }
  if (k === 'table') { b.mat(MAT.wood, 0x7a5a3b).box(0, .74, 0, 1.9, .09, .95); for (const [a, c] of [[-.8, -.35], [.8, -.35], [.8, .35], [-.8, .35]]) b.box(a, 0, c, .11, .75, .11); b.mat(MAT.plain, 0x8a7a60).cyl(.06, .07, .14, 7, .83); b.push().at(.45, .83, .1); b.mat(MAT.metal, 0x9a8a60).cyl(.12, .15, .03, 9); b.pop(); solid(1.9, .95, .9, { ho: .83 }); }
  if (k === 'bench') { b.mat(MAT.wood, 0x745538).box(0, .42, 0, 1.8, .07, .36).box(-.7, 0, 0, .1, .43, .3).box(.7, 0, 0, .1, .43, .3); solid(1.8, .36, .74, { ho: .49 }); }
  if (k === 'shelf') { b.mat(MAT.wood, 0x644830).box(0, 0, -.18, 1.8, 2.1, .06); for (const q of [.1, .7, 1.3, 1.95]) b.box(0, q, 0, 1.8, .06, .42); for (const s of [-1, 1]) b.box(s * .9, 0, 0, .08, 2.1, .42); const rr = rng(x * 31 + z * 7 | 0); for (const q of [.16, .76, 1.36]) for (let i = 0; i < 6; i++) { b.mat(MAT.leather, [0x6f8a7a, 0x9a5a3c, 0xb59a5c, 0x54607a, 0x7a4a5a][rr() * 5 | 0]); b.push().at(-.7 + i * .28, q, .02); if (rr() > .5) b.cyl(.08, .05, .22 + rr() * .12, 6); else b.box(0, 0, 0, .1, .3, .24); b.pop(); } solid(1.8, .42, 2.1); }
  if (k === 'barrel') { b.mat(MAT.wood, 0x7a5836).lathe([[.3, 0], [.4, .45], [.3, .95], [1e-3, .93]], 10); b.mat(MAT.metal, 0x5c574e).cyl(.375, .385, .06, 10, .25).cyl(.385, .375, .06, 10, .62); const q = toW(o, x, z); World.circ(q[0], q[1], .4, y, y + 1.05); }
  if (k === 'crate') { b.mat(MAT.wood, 0x86684a).box(0, 0, 0, .85, .8, .85); b.mat(MAT.wood, 0x5e452e); for (const s of [-1, 1]) b.box(s * .4, 0, 0, .09, .83, .9).box(0, 0, s * .4, .9, .83, .09); solid(.9, .9, .95); }
  if (k === 'counter') { b.mat(MAT.wood, 0x6d4f33).box(0, 0, 0, f[4] || 3, .95, .6); b.mat(MAT.wood, 0x8a6844).box(0, .95, 0, (f[4] || 3) + .2, .09, .8); solid((f[4] || 3) + .1, .75, 1.2); }
  if (k === 'hearth') { b.mat(MAT.brick, 0x857b70).box(-.85, 0, 0, .4, 1.4, .8).box(.85, 0, 0, .4, 1.4, .8).box(0, 1.3, 0, 2.1, .5, .8).box(0, 0, -.35, 1.4, 1.4, .1).box(0, 0, 0, 2.1, .12, .9); solid(2.1, .8, 2); const q = toW(o, x + Math.sin(r) * .1, z + Math.cos(r) * .1); World.fires = World.fires || []; World.fires.push({ x: q[0], y: y + .32, z: q[1], s: .7 }); }
  if (k === 'rug') { b.mat(MAT.cloth, f[4] || 0x7c3f35).box(0, .005, 0, 2.4, .02, 1.7); b.mat(MAT.cloth, 0xc0a878).box(0, .012, 0, 2.1, .02, 1.4); b.mat(MAT.cloth, f[4] || 0x7c3f35).box(0, .02, 0, 1.8, .02, 1.1); }
  if (k === 'anvil') { b.mat(MAT.wood, 0x6a4f36).cyl(.32, .3, .55, 9); b.mat(MAT.metal, 0x5d6062).box(0, .55, 0, .3, .16, .4).box(0, .7, 0, .32, .16, .75); solid(.5, .7, 1); }
  if (k === 'forge') { b.mat(MAT.brick, 0x7d746a).box(0, 0, 0, 1.8, .85, 1.3).box(0, 1.9, -.2, 1.8, 1.2, 1, .5); b.mat(MAT.glow, 0xd8501a).box(0, .8, .05, 1.2, .1, .75); for (const s of [-1, 1]) b.mat(MAT.brick, 0x7d746a).box(s * .8, .85, -.5, .2, 1.1, .3); solid(1.8, 1.3, 2.5); const q = toW(o, x, z); World.fires = World.fires || []; World.fires.push({ x: q[0], y: y + 1.05, z: q[1], s: .8 }); }
  if (k === 'rack') { b.mat(MAT.wood, 0x5e4630).box(0, .5, 0, 1.6, .08, .12).box(0, 1.2, 0, 1.6, .08, .12).box(-.8, 0, 0, .1, 1.4, .3).box(.8, 0, 0, .1, 1.4, .3); for (let i = 0; i < 4; i++) { b.mat(MAT.wood, 0x7a5a3c).beam(-.5 + i * .33, .1, .15, -.5 + i * .33, i % 2 ? 1.5 : 1.9, -.05, .045); b.mat(MAT.metal, 0xa8adb0).box(-.5 + i * .33, i % 2 ? .5 : 1.85, i % 2 ? .1 : -.06, .1, i % 2 ? 1 : .3, .03, .6); } solid(1.6, .3, 1.5); }
  b.pop();
}
function palis(b, pts, h, gapFn, tone = 0x6d553c) { // palisade
  const r = rng(5); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.ceil(l / .42); if (gapFn && gapFn(i)) continue; for (let k = 0; k < n; k++) { const x = lerp(a[0], c[0], k / n), z = lerp(a[1], c[1], k / n), y = World.height(x, z), H = h * (.9 + r() * .2); b.mat(MAT.bark, tone); b.push().at(x, y - .5, z, r() * 6); b.lathe([[.2, 0], [.19, H + .1], [.01, H + .55]], 5); b.pop(); } World.obb((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, l, .5, -Math.atan2(c[1] - a[1], c[0] - a[0]), World.height((a[0] + c[0]) / 2, (a[1] + c[1]) / 2) - 2, World.height((a[0] + c[0]) / 2, (a[1] + c[1]) / 2) + h); }
}
function torch(x, z, h = 1.9, post = true, b) { const y = World.height(x, z); if (post && b) { b.mat(MAT.wood, 0x5d452f).beam(x, y - .3, z, x, y + h, z, .13); b.mat(MAT.metal, 0x4f4a42); b.push().at(x, y + h, z).cyl(.08, .16, .22, 7).pop(); World.circ(x, z, .15, y, y + h); } World.fires = World.fires || []; World.fires.push({ x, y: y + h + .25, z, s: .42, night: 1 }); }
function tent(b, x, z, ry, c = 0x8a7a58) { const y = World.height(x, z); b.push().at(x, y, z, ry); b.mat(MAT.cloth, c); const W = 1.7, D = 1.9, H = 2.3; for (const s of [1, -1]) b.face([W * s, -.1, D * s], [W * s, -.1, -D * s], [0, H, -D * s], [0, H, D * s]).face([0, H, D * s], [0, H, -D * s], [W * s, -.1, -D * s], [W * s, -.1, D * s]); b.face([W, -.1, -D], [-W, -.1, -D], [0, H, -D]).face([0, H, -D], [-W, -.1, -D], [W, -.1, -D]); b.mat(MAT.wood, 0x5a452f).beam(0, 0, D, 0, H + .3, D, .1).beam(0, H, -D - .2, 0, H, D + .3, .09); b.mat(MAT.cloth, 0x6a4c3c).box(.6, 0, -.2, .8, .16, 1.9); b.pop(); const o = { x, z, ry }; { const q = toW(o, .3, .1); (World.beds = World.beds || []).push({ x: q[0], y: y + .5, z: q[1], tent: 1 }); } for (const s of [-1, 1]) { const q = toW(o, s * 1.25, 0); World.obb(q[0], q[1], .7, 3.7, ry, y - 1, y + 1.7); } const q = toW(o, 0, -1.9); World.obb(q[0], q[1], 2.6, .2, ry, y - 1, y + 2); }

function buildTown() {
  const [tx, tz] = P.town, R = 44, b = new MB(), H = 5.2, N = 18; const y = 4.2;
  // stone wall ring with gates at west and east, and a drain to the south
  for (let i = 0; i < N; i++) {
    const a0 = (i - .5) / N * TAU, a1 = (i + .5) / N * TAU, am = i / N * TAU; const x0 = tx + Math.cos(a0) * R, z0 = tz + Math.sin(a0) * R, x1 = tx + Math.cos(a1) * R, z1 = tz + Math.sin(a1) * R, l = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ry = Math.PI / 2 - am;
    const gate = i === 0 || i === N / 2; const seg = (u0, u1, y0, y1, th = 1.5) => { const u = (u0 + u1) / 2, o = { x: mx, z: mz, ry }, q = toW(o, u, 0); b.mat(MAT.brick, 0x9c9486); b.push().at(q[0], 0, q[1], ry); b.box(0, y0, 0, u1 - u0, y1 - y0, th); b.pop(); World.obb(q[0], q[1], u1 - u0, th, ry, y0, y1); };
    if (gate) { seg(-l / 2, -3, y - 2, y + H); seg(3, l / 2, y - 2, y + H); seg(-3, 3, y + 3.9, y + H + 1.2); for (const s of [-1, 1]) { const q = toW({ x: mx, z: mz, ry }, s * 4.4, 0); b.mat(MAT.brick, 0xa39a8b); b.push().at(q[0], y - 2, q[1]); b.lathe([[1.9, 0], [1.75, 3], [1.7, H + 3.6], [1.95, H + 3.8], [1.95, H + 4.7], [1.6, H + 4.7]], 10); b.mat(MAT.shingle, 0x6e4f45).lathe([[2.35, H + 4.6], [1.2, H + 6.4], [.02, H + 8]], 10); b.pop(); World.circ(q[0], q[1], 1.85, y - 2, y + H + 4); } b.mat(MAT.cloth, 0x35655c); for (const s of [-1, 1]) { const out = i === 0 ? 1 : -1; b.push().at(mx + out * .8, y + 4, mz + s * 1.6, out * Math.PI / 2); b.face([-.55, -.9, .05], [0, -1.35, .05], [.55, -.9, .05], [.55, 1.1, .05], [-.55, 1.1, .05]); b.pop(); } torch(mx + (i ? -2 : 2), mz - 4.2, 2.2, true, b); torch(mx + (i ? -2 : 2), mz + 4.2, 2.2, true, b); }
    else if (i === Math.round(N / 4 + .01) && Math.abs(am - Math.PI / 2) < .2) { seg(-l / 2, -.95, y - 2, y + H); seg(.95, l / 2, y - 2, y + H); seg(-.95, .95, y + 2.1, y + H); World.drain = { x: mx, z: mz, ry }; }
    else seg(-l / 2, l / 2, y - 2, y + H);
    b.mat(MAT.brick, 0x9c9486); for (let k = -l / 2 + .6; k < l / 2 - .3; k += 1.5) { const q = toW({ x: mx, z: mz, ry }, k, .5); if (gate && Math.abs(k) < 3) continue; b.push().at(q[0], y + H, q[1], ry); b.box(0, 0, 0, .8, .75, .45); b.pop(); }
    b.push().at(x1, y - 2, z1); b.mat(MAT.brick, 0x98907f).cyl(1.15, 1, H + 3, 8); b.pop();
  }
  commit(b, tx, y, tz, R + 8, { far: 520 });
  const D = Math.PI;
  World.houses = {
    smithy: house({ x: -26, z: 81, ry: 0, w: 9, d: 6.5, open: 1, h: 3.2, rc: 0x6a5a50, chim: -2.5, sign: 0x9aa0a0, nowin: 1, furn: [['forge', -2.6, -2.2], ['anvil', -.4, -.4], ['rack', 3, -2.7], ['crate', 3.6, .2], ['barrel', 1.6, -2.6], ['bed', -3.6, 1.6, 0]] }),
    tavern: house({ x: -4, z: 75, ry: 0, w: 15, d: 9, h: 3.4, rh: 4.4, dw: 2, chim: -4.5, sign: 0xb58a3e, furn: [['hearth', -4.5, -3.7], ['counter', 4.2, -1.6, 0, 4.4], ['shelf', 3.2, -4.1], ['shelf', 5.3, -4.1], ['table', -4.6, .6], ['bench', -4.6, 1.5], ['bench', -4.6, -.3], ['table', -.8, -2.4, 1.57], ['bench', .1, -2.4, 1.57], ['bench', -1.7, -2.4, 1.57], ['barrel', 6.8, .6], ['barrel', 6.8, 1.5], ['bed', 6.4, 3.1, 1.57, 0x4e6a5e], ['rug', -4.2, 2.9]] }),
    trader: house({ x: 18, z: 78, ry: 0, w: 8.5, d: 7, sign: 0x5d7f73, rc: 0x5f6b62, furn: [['counter', 0, -.8, 0, 3.4], ['shelf', -2.6, -3.1], ['shelf', 0, -3.1], ['crate', 3.4, -2.8], ['crate', 3.4, -1.8], ['barrel', -3.6, 2.6], ['bed', -3.3, 0, 0]] }),
    houseA: house({ x: 33, z: 82, ry: -.25, w: 6.5, d: 6, rc: 0x86603f, furn: [['bed', -2.2, -1.6], ['table', 1.6, -1.8], ['barrel', 2.6, 1.8], ['rug', 0, .8, 0, 0x466258]] }),
    toll: house({ x: -29, z: 109, ry: D, w: 8, d: 6.5, wall: MAT.brick, wc: 0xa59b8a, rc: 0x4f5f5a, sign: 0x2f5a50, furn: [['counter', 0, -.6, 0, 3.4], ['shelf', 2.6, -2.8], ['bed', -3, -1.6], ['crate', 3.2, 1.9]] }),
    alchemist: house({ x: -11, z: 113, ry: D, w: 7.5, d: 6.5, sign: 0x7a5a8a, rc: 0x5c6f58, chim: 2, furn: [['hearth', 2, -2.7], ['shelf', -1, -2.8], ['shelf', -2.9, -.4, 1.57], ['table', .6, .2], ['bed', 2.8, 1.4]] }),
    barracks: house({ x: 13, z: 117, ry: D, w: 16, d: 8, h: 3.4, wall: MAT.brick, wc: 0x9d9586, rc: 0x4f5f5a, dw: 2, sign: 0x35655c, furn: [['bed', -6.9, -2.6, 0, 0x35655c], ['bed', -5.2, -2.6, 0, 0x35655c], ['bed', -3.5, -2.6, 0, 0x35655c], ['bed', -1.8, -2.6, 0, 0x35655c], ['table', 4.5, -.6], ['bench', 4.5, .5], ['bench', 4.5, -1.6], ['rack', 5.8, -3.6], ['rack', 3.2, -3.6], ['rug', 4.5, 2.2, 0, 0x35655c]] }),
    houseB: house({ x: 33, z: 109, ry: D + .2, w: 6.5, d: 6, rc: 0x7d5847, furn: [['bed', -2.2, -1.6], ['table', 1.4, -1.6], ['shelf', 2.7, .6, -1.57]] }),
    houseC: house({ x: -21, z: 63, ry: .35, w: 7, d: 6, rc: 0x6b6250, furn: [['bed', -2.4, -1.6], ['bed', 2.4, -1.6], ['table', 0, .6]] }),
    houseD: house({ x: 17, z: 61.5, ry: -.2, w: 7, d: 6, rc: 0x86603f, furn: [['bed', -2.4, -1.6], ['table', 1.4, -1.4], ['barrel', 2.8, 1.8]] })
  };
  // square: well, stalls, bell frame without a bell
  const s = new MB(), Y = World.height(0, 95); s.mat(MAT.brick, 0x9a9388); s.push().at(-6, Y, 90); s.lathe([[1.15, -.3], [1.15, .85], [.85, .85], [.8, -.2]], 12); s.mat(MAT.wood, 0x5e4731).box(-1, .6, 0, .16, 2, .16).box(1, .6, 0, .16, 2, .16).box(0, 2.3, 0, 2.3, .14, .14); s.mat(MAT.shingle, 0x7d5847).face([-1.4, 2.4, .9], [1.4, 2.4, .9], [1.4, 3.1, 0], [-1.4, 3.1, 0]).face([1.4, 2.4, -.9], [-1.4, 2.4, -.9], [-1.4, 3.1, 0], [1.4, 3.1, 0]).face([-1.4, 3.08, 0], [1.4, 3.08, 0], [1.4, 2.38, .9], [-1.4, 2.38, .9]).face([1.4, 3.08, 0], [-1.4, 3.08, 0], [-1.4, 2.38, -.9], [1.4, 2.38, -.9]); s.pop(); World.circ(-6, 90, 1.25, Y, Y + 1.2);
  s.push().at(6, Y, 101); s.mat(MAT.brick, 0x9c9486).box(0, -.3, 0, 3.6, .8, 3.6); s.mat(MAT.wood, 0x54402c); for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) s.beam(x, .4, z, x * .7, 6, z * .7, .26); s.box(0, 5.8, 0, 2.6, .25, .25).box(0, 5.9, -.9, 2.2, .2, .2).box(0, 5.9, .9, 2.2, .2, .2); s.mat(MAT.shingle, 0x4f5f5a).box(0, 6.1, 0, 3, 1.5, 3, .02); s.pop(); World.obb(6, 101, 3.6, 3.6, 0, Y - 1, Y + 1.6);
  const stall = (x, z, ry, c) => { s.push().at(x, Y, z, ry); s.mat(MAT.wood, 0x77593b).box(0, .75, 0, 2.6, .1, 1.1); for (const q of [-1.2, 1.2]) s.box(q, 0, .5, .1, 2.5, .1).box(q, 0, -.5, .1, 2.2, .1); s.mat(MAT.cloth, c).face([-1.5, 2.2, .9], [1.5, 2.2, .9], [1.5, 2.6, -.7], [-1.5, 2.6, -.7]).face([-1.5, 2.58, -.7], [1.5, 2.58, -.7], [1.5, 2.18, .9], [-1.5, 2.18, .9]); for (let i = 0; i < 6; i++) { s.mat(MAT.plain, [0xb5532f, 0xc9a64a, 0x71803c, 0x9a7a54][i % 4]); s.push().at(-1 + i * .4, .93, (i % 2) * .3 - .1); s.ball(.13, 6, 4); s.pop(); } s.pop(); World.obb(x, z, 2.6, 1.1, ry, Y, Y + 1.2); };
  stall(10, 88.5, 0, 0xa8503c); stall(-15.5, 100, Math.PI, 0x4a7568); stall(25, 100.5, Math.PI, 0xc0a05a); torch(-9, 100, 2.1, true, s); torch(9, 91, 2.1, true, s); torch(-19, 90, 2.1, true, s); torch(22, 90, 2.1, true, s); torch(-36, 100, 2.1, true, s); torch(38, 90, 2.1, true, s);
  // training yard
  for (const x of [4, 7]) { s.push().at(x, Y, 125.5); s.mat(MAT.wood, 0x6a4f35).box(0, 0, 0, .16, 1.9, .16).box(0, 1.3, 0, 1.2, .12, .12); s.mat(MAT.cloth, 0xb09a62).box(0, .8, 0, .5, .8, .35).ball(.18, 7, 5); s.pop(); World.circ(x, 125.5, .3, Y, Y + 2); }
  // dock
  const dY = 1; s.mat(MAT.wood, 0x77604a); s.box(12, dY - .15, 22, 3, .16, 22); World.obb(12, 22, 3, 22, 0, -9, dY, { top: dY, thin: 1 }); for (let i = 0; i < 6; i++) for (const q of [-1.4, 1.4]) s.box(12 + q, -9, 32 - i * 4, .24, 10.5, .24);
  s.push().at(16, -.1, 17, .5); s.mat(MAT.wood, 0x6a543c).lathe([[.05, -.15], [.8, .1], [.95, .55], [.85, .55], [.7, .15], [.05, .05]], 10, 1, 2.4); s.pop();
  commit(s, 0, Y, 80, 70);
}

function buildPlaces() {
  const D = Math.PI; let b, y;
  // farm and windmill
  World.houses.farm = house({ x: -122, z: 132, ry: 1.2, w: 10, d: 7, roof: MAT.thatch, rc: 0xb59a5e, chim: 3, furn: [['hearth', 3, -2.9], ['table', 0, .3], ['bench', 0, 1.2], ['bed', -4, -1.9], ['bed', -4, 1.6], ['shelf', -1.2, -3.2]] });
  World.houses.barn = house({ x: -98, z: 138, ry: -1.1, w: 11, d: 7.5, h: 3.6, rh: 4, wall: MAT.wood, wc: 0x7d6248, roof: MAT.thatch, rc: 0xa88d55, dw: 3, nowin: 1, furn: [['crate', -4, -2.6], ['crate', -3, -2.8], ['barrel', 4, -2.6], ['bed', 4.2, .8, 0], ['bed', -4.4, 1.2, 0]] });
  b = new MB(); y = World.height(-90, 118); b.push().at(-90, y, 118); b.mat(MAT.brick, 0xa59c8b).lathe([[2.9, -1], [2.7, 2], [2.4, 4.2]], 12); b.mat(MAT.plaster, 0xcdbf9f).lathe([[2.4, 4.2], [1.8, 9]], 12); b.mat(MAT.shingle, 0x7d5847).lathe([[2.4, 8.9], [1.2, 10.6], [.02, 11.6]], 12); b.mat(MAT.wood, 0x5e4731).box(0, 0, 2.62, 1.2, 2.1, .3); b.pop(); World.circ(-90, 118, 2.85, y - 1, y + 9); commit(b, -90, y + 5, 118, 9, { far: 420 }); World.animated.push({ mesh: Mesh.sails, x: -90, y: y + 8.4, z: 120.7, spin: .45 });
  b = new MB(); const fence = pts => { b.mat(MAT.wood, 0x705a41); for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.4); for (let k = 0; k < n; k++) { const x0 = lerp(a[0], c[0], k / n), z0 = lerp(a[1], c[1], k / n), x1 = lerp(a[0], c[0], (k + 1) / n), z1 = lerp(a[1], c[1], (k + 1) / n), h0 = World.height(x0, z0), h1 = World.height(x1, z1); b.box(x0, h0 - .3, z0, .14, 1.4, .14); for (const q of [.45, .85]) b.beam(x0, h0 + q, z0, x1, h1 + q, z1, .09); /* die Sperre folgt dem Gelände, sonst läuft man am Hang durch den Zaun */ World.obb((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), .2, -Math.atan2(z1 - z0, x1 - x0), Math.min(h0, h1) - 1, Math.max(h0, h1) + 1.05, { thin: 1 }); } } };
  fence([[-140, 160], [-125.8, 160]]); fence([[-119.4, 160], [-104, 160], [-96, 150]]); /* Lücke für den Weg zum Kesslerhof */ fence([[-140, 160], [-142, 142]]); const wheat = []; const wr = rng(9); for (let i = 0; i < 900; i++) { const x = -139 + wr() * 34, z = 143 + wr() * 15; const dr = wr() * 6, gr = .85 + wr() * .3; if (Math.hypot(x + 128, z - 150.5) > 2.2) /* das Nest der Ratten: platt getretenes Korn (quests/ratten.txt) */ wheat.push(...inst(x, World.height(x, z), z, dr, gr)); } World.insts.push({ ...GLX.staticInst(Mesh.wheat, wheat), cx: -122, cy: 7, cz: 150, cr: 24, far: 150, noShadow: 1 });
  for (let i = 0; i < 5; i++) { const x = -104 + (i % 3) * 2.4, z = 124 + (i / 3 | 0) * 2.6, h = World.height(x, z); b.push().at(x, h, z, i); b.mat(MAT.thatch, 0xc7a75c).lathe([[1, -.1], [1.05, .7], [.5, 1.5], [.02, 1.8]], 9); b.pop(); World.circ(x, z, 1, h - 1, h + 1.6); }
  torch(-110, 119, 2, true, b); commit(b, -118, 8, 142, 40);
  // start: wrecked cart and rockfall
  y = World.height(-190, 168); { const q = new MB(); q.push().at(-190, y, 168, .7); Kutsche.wrack(q); q.pop(); Kutsche.W = commit(q, -190, y + 1, 168, 4, { far: 150 }); } b = new MB(); World.obb(-190, 168, 2, 3.2, .7, y - 1, y + 1.2); for (let i = 0; i < 11; i++) { const x = -204 - i % 3 * 3 + R0() * 4, z = 180 + i * 1.6 - 3, s = 1.6 + R0() * 2.4, h = World.height(x, z); instRock.push([1 + i % 3, x, h + s * .2, z, R0() * 6, s]); World.circ(x, z, s * .95, h - 2, h + s); } World.fires.push({ x: -183.8, y: World.height(-183.8, 169.6) + .3, z: 169.6, s: .8, camp: 1 }); World.circ(-183.8, 169.6, .7, y - 1, y + 1); commit(b, -190, y, 168, 5);
  // Kloster: runde Halle mit der Ewigen Flamme auf der Kuppel
  const [tx, tz] = P.tower; y = World.height(tx, tz); b = new MB(); b.push().at(tx, y, tz); b.mat(MAT.brick, 0xb0a894); const n = 14, rO = 6.4, open = 3; for (let i = 0; i < n; i++) { const a = i / n * TAU, A0 = (i - .5) / n * TAU, A1 = (i + .5) / n * TAU, l = 2 * rO * Math.tan(Math.PI / n) + .1; const door = i === open; b.push(); A.ry(b.m, -a); if (!door) b.box(rO, -1.5, 0, .8, 6, l); else b.box(rO, 2.8, 0, .8, 1.7, l); b.pop(); if (!door) World.obb(tx + Math.cos(a) * rO, tz + Math.sin(a) * rO, .8, l, -a, y - 1, y + 20); } World.towerDoor = open / n * TAU;
  b.mat(MAT.wood, 0x6a5543).push().at(0, 4.35, 0); b.cyl(6.4, 6.4, .2, 14); b.pop(); World.obb(tx, tz, 11, 11, 0, y + 4.2, y + 5); b.mat(MAT.brick, 0xb0a894).lathe([[6.9, 4.3], [7.15, 4.5], [7.15, 4.9], [6.7, 5.0]], 14); b.mat(MAT.shingle, 0x6e3026).lathe([[7.0, 4.9], [6.3, 6.1], [5.0, 7.4], [3.4, 8.4], [2.2, 8.85]], 14); b.mat(MAT.brick, 0xa0967f).lathe([[2.3, 8.7], [2.1, 9.9], [2.7, 10.3], [2.75, 10.75], [2.35, 10.75], [1.9, 10.3], [.01, 10.2]], 14); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = Math.cos(a), q = Math.sin(a); b.mat(MAT.brick, 0xb0a894).beam(c * 6.75, 4.9, q * 6.75, c * 2.35, 9.0, q * 2.35, .5, .34); } b.mat(MAT.bark, 0x1c1410); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.beam(Math.cos(a) * 1.4, 10.25, Math.sin(a) * 1.4, -Math.cos(a) * .3, 10.9 + (i % 3) * .1, -Math.sin(a) * .3, .16); } b.mat(MAT.brick, 0x8f8878).cyl(6.6, 6.5, .22, 14, -.12); b.pop(); World.circ(tx, tz, 6.5, y - 2, y + .1, { r2: 1, thin: 1 }); World.towerLight = [tx, y + 11.1, tz];
  { const o = { x: tx, z: tz, ry: 0 }; b.push().at(tx, y, tz); for (const f of [['shelf', -2.2, -4.6], ['shelf', 0, -4.9], ['shelf', 2.2, -4.6], ['table', -3.4, .4, 1.57], ['rug', 0, 0, 0, 0x7a5a2c], ['bed', 4.3, -1.4, 0, 0x8a6a30], ['bed', 4.3, 1.4, 0, 0x8a6a30], ['bed', -4.4, -2.4, .5, 0x8a6a30]]) furn(b, o, f, y); b.pop(); World.lights.push({ x: tx, y: y + 3, z: tz, r: 9, c: [2.4, 1.5, .7], lamp: 1, house: 1 }); }
  commit(b, tx, y + 5, tz, 13, { far: 600 });
  // hunter's hut
  World.houses.hunter = house({ x: P.hunter[0], z: P.hunter[1], ry: .4, w: 7, d: 5.5, wall: MAT.wood, wc: 0x7a6046, roof: MAT.thatch, rc: 0x9a8455, chim: 1.8, furn: [['hearth', 1.8, -2.1], ['bed', -2.6, -1.3], ['table', -.2, .6], ['barrel', 2.8, 1.6]] });
  b = new MB(); y = World.height(-55, -124); b.push().at(-55, y, -123, .3); b.mat(MAT.wood, 0x6a5139).box(-1.1, -.3, 0, .12, 2.3, .12).box(1.1, -.3, 0, .12, 2.3, .12).box(0, 1.9, 0, 2.5, .1, .1); b.mat(MAT.leather, 0xa07a55).box(-.45, .6, 0, .75, 1.3, .04, .8).box(.5, .7, 0, .7, 1.2, .04, .8); b.pop(); World.obb(-55, -123, 2.4, .3, .3, y, y + 2, { thin: 1 }); commit(b, -55, y, -123, 4); World.fires.push({ x: -58.5, y: World.height(-58.5, -122) + .3, z: -122, s: .8, camp: 1 });
  // Reedfolk camp on platforms
  b = new MB(); const [rx, rz] = P.reed; const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU + .1; pts.push([rx + Math.cos(a) * 19, rz + Math.sin(a) * 17]); } palis(b, pts, 2.6, i => i === 8 || i === 9 || i === 13, 0x736248); tent(b, rx + 11, rz + 7, -2.2, 0x6f6f4c); tent(b, rx + 12, rz - 5, -1.4, 0x8a6a4a); tent(b, rx - 1, rz + 12.5, 3.1, 0x5f6a55); torch(rx - 17, rz + 4.6, 2.2, true, b); torch(rx - 17, rz - 3.5, 2.2, true, b); World.fires.push({ x: rx, y: World.height(rx, rz) + .3, z: rz, s: 1, camp: 1 }); World.circ(rx, rz, .8, 0, 1.5); World.houses.reed = house({ x: rx + 4, z: rz - 11.5, ry: 0, w: 8, d: 5.5, y: World.height(rx + 4, rz - 11.5) + .3, wall: MAT.wood, wc: 0x6f5c45, roof: MAT.thatch, rc: 0x8d8455, furn: [['table', 1.8, -1.2], ['bed', -3, -1], ['shelf', -.6, -2.4], ['crate', 3.2, 1.6]] }); commit(b, rx, 2, rz, 24);
  // bandit camp
  b = new MB(); const [bx, bz] = P.bandit; tent(b, bx + 6, bz - 6, -.8, 0x6d4a40); tent(b, bx - 7, bz - 5, .9, 0x5a5348); tent(b, bx + 1, bz - 9.5, 0, 0x6d4a40); World.fires.push({ x: bx, y: World.height(bx, bz) + .3, z: bz, s: 1, camp: 1 }); World.circ(bx, bz, .8, 0, World.height(bx, bz) + 1); const bp = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; bp.push([bx + Math.cos(a) * 14, bz + Math.sin(a) * 14]); } palis(b, bp, 2.4, i => i === 6); commit(b, bx, World.height(bx, bz), bz, 18);
  // copperworks portal
  b = new MB(); y = World.height(176, -156); b.push().at(176, y, -161); b.mat(MAT.rock, 0x7a746a); for (const [x, z, s, h] of [[-4.5, -1, 3.6, 5.5], [4.5, -1, 3.6, 5.5], [0, -3, 9, 7.5], [-7, -3, 4, 4], [7, -3, 4, 4]]) b.box(x, -2, z, s, h + 2, 4, .7); b.mat(MAT.wood, 0x5e462f).box(-2, -.3, 1.3, .4, 3.6, .4).box(2, -.3, 1.3, .4, 3.6, .4).box(0, 3.2, 1.3, 5, .4, .45); World.schlund(b, 3.4, 3.2, 1.4, -.85, 0x7a746a, MAT.rock); b.mat(MAT.wood, 0x6a5139).box(0, -.02, 3.4, 1.6, .05, 5); b.pop(); for (const s of [-1, 1]) World.obb(176 + s * 4.35, -162, 5.3, 5, 0, y - 3, y + 8); World.obb(176, -163.4, 4, 2.6, 0, y - 3, y + 8); torch(173, -157.5, 2.1, true, b); torch(179, -157.5, 2.1, true, b); commit(b, 176, y + 2, -161, 10); World.portals = [{ zone: 'mine', x: 176, z: -158.6 }];
  // graveyard
  b = new MB(); const [gx, gz] = P.grave; y = World.height(gx, gz); const gr = rng(21); for (let i = 0; i < 26; i++) { const x = gx - 13 + (i % 7) * 4.1 + gr(), z = gz - 9 + (i / 7 | 0) * 4 + gr(); if (Math.hypot(x - gx, z - gz - 8) < 5 || Math.abs(x - gx) < 1.8) continue; const h = World.height(x, z); b.push().at(x, h - .1, z, (gr() - .5) * .5); A.rz(b.m, (gr() - .5) * .22); b.mat(MAT.rock, 0x8b8a84); if (gr() > .4) { b.box(0, 0, 0, .75, 1, .18, .85).box(0, 0, .8, .8, .12, 1.5); } else b.box(0, 0, 0, .16, 1.4, .16).box(0, .9, 0, .75, .16, .16); b.pop(); World.obb(x, z, .8, .25, 0, h - .5, h + .9, { thin: 1 }); }
  b.push().at(gx, y, gz + 10); b.mat(MAT.brick, 0x837d72).box(-2.6, -1, 0, 1.4, 4.8, 5).box(2.6, -1, 0, 1.4, 4.8, 5).box(0, 3, 0, 6.6, 1, 5).box(0, -1, 2, 5, 4.8, 1.2).box(0, 4, 0, 7, 1.6, 5.4, .1); World.schlund(b, 3.7, 3, -2.3, 1.3, 0x837d72); b.mat(MAT.metal, 0x5a8a78).box(0, 5.2, -2.2, .12, 1, .12).box(0, 5.7, -2.2, .6, .1, .1); b.pop(); for (const s of [-1, 1]) World.obb(gx + s * 2.65, gz + 10, 1.5, 5, 0, y - 1, y + 5); World.obb(gx, gz + 12.1, 6.6, 1.4, 0, y - 1, y + 5); torch(gx - 3.4, gz + 6.6, 1.8, true, b); torch(gx + 3.4, gz + 6.6, 1.8, true, b); commit(b, gx, y + 2, gz, 22); World.portals.push({ zone: 'crypt', x: gx, z: gz + 6.9 });
  // stone circle
  b = new MB(); const [cx, cz] = P.circle; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = cx + Math.cos(a) * 9, z = cz + Math.sin(a) * 9, h = World.height(x, z), H = 3 + (i * 7 % 5) * .35; if (i === 4) continue; b.push().at(x, h - .6, z, -a + .1); A.rz(b.m, ((i * 13 % 7) - 3) * .025); b.mat(MAT.rock, 0x7f817c).box(0, 0, 0, .8, H, 1.5, .75); b.pop(); World.circ(x, z, .8, h - 1, h + H); } b.flat(); commit(b, cx, World.height(cx, cz), cz, 14, { far: 300 });
  // troll ridge bones
  b = new MB(); const [qx, qz] = P.ridge; b.mat(MAT.bone, 0xd6ccb4); for (let i = 0; i < 6; i++) { const x = qx - 8 + i * 1.1, h = World.height(x, qz + 4); for (const s of [-1, 1]) { b.beam(x, h - .1, qz + 4 + s * .9, x + .1, h + 1.5, qz + 4 + s * 1.2, .13); b.beam(x + .1, h + 1.5, qz + 4 + s * 1.2, x, h + 2.1, qz + 4 + s * .3, .11); } } commit(b, qx, World.height(qx, qz), qz, 14);
  // drowned abbey on the lake bed
  b = new MB(); const [ax, az] = P.abbey; y = -9.2; b.push().at(ax, y, az); const st = (x, z, w, d, h) => { b.mat(MAT.brick, 0x6f8079).box(x, -1.5, z, w, h + 1.5, d); World.obb(ax + x, az + z, w, d, 0, y - 1.5, y + h); }; st(-7, 0, 1.2, 18, 5); st(7, -2, 1.2, 14, 6.5); st(0, -9, 14, 1.2, 9); st(-4.6, 9, 5, 1.2, 4); st(4.8, 9, 4.6, 1.2, 7.4); for (const z of [-5, -.5, 4]) for (const x of [-3.6, 3.6]) { b.push().at(x, -1, z); b.mat(MAT.brick, 0x74857d).lathe([[.75, 0], [.5, 1.2], [.46, z > 3 ? 2.6 : 6], [.7, z > 3 ? 2.8 : 6.6]], 9); b.pop(); World.circ(ax + x, az + z, .65, y - 1, y + 5); } b.mat(MAT.brick, 0x74857d).box(0, 5.4, -5, 8, .9, .9).box(0, 5.4, -.5, 8, .9, .9); World.schlund(b, 3, 3, -4.9, -7.7, 0x809088); b.mat(MAT.brick, 0x809088).box(-1.9, -.5, -6.3, .7, 4.2, 3).box(1.9, -.5, -6.3, .7, 4.2, 3).box(0, 3, -6.3, 4.6, .8, 3); for (const s of [-1, 1]) World.obb(ax + s * 1.95, az - 6.3, .85, 3, 0, y - 1, y + 4); World.obb(ax, az - 8.2, 4.6, .8, 0, y - 1, y + 4); b.push().at(10, -1, -12); b.mat(MAT.brick, 0x6f8079).lathe([[3, 0], [2.6, 5], [2.4, 11], [2.7, 11.4], [2.7, 12.4], [1.8, 12.4]], 9); b.mat(MAT.metal, 0x5a8a78).lathe([[2.9, 12.4], [1.6, 13.8], [.1, 17.4]], 9); b.pop(); World.circ(ax + 10, az - 12, 2.8, y - 2, y + 13); b.pop(); commit(b, ax, y + 4, az, 22, { far: 400 }); World.portals.push({ zone: 'abbey', x: ax, z: az - 5.4, needDrain: 1 });
  // way lamps
  World.lamps = [['Passstraße', -166, 144], ['Marktplatz von Karrow', -2, 101], ['Kloster', -110, -50], ['Schilfmoor', 146, 40], ['Jägerhöhe', -68, -108], ['Kupferstraße', 128, -140], ['Totenacker', 104, 146], ['Alter Steinkreis', -184, -104]].map(([n, x, z], i) => { const y = World.height(x, z); World.circ(x, z, .42, y - 1, y + 3); return { id: i, name: n, x, y, z }; });
  // echo stones
  World.echoes = [[-204, 24], [-34, -104], [60, -170], [205, -60], [-150, 60], [78, 168], [-194, -112], [120, -40], [-120, 190], [40, -96]].map(([x, z], i) => { let y = World.height(x, z); World.circ(x, z, .5, y - 1, y + 2.4); return { id: i, x, y, z, ry: Math.atan2(-x, -z) }; });
}
const instRock = [];
function inst(x, y, z, ry, s, sy = s, c = [1, 1, 1]) { const q = Math.cos(ry), r = Math.sin(ry); return [q * s, 0, -r * s, 0, sy, 0, r * s, 0, q * s, x, y, z, c[0], c[1], c[2], 0]; }

const indoors = (x, z) => { if (Math.hypot(x - P.tower[0], z - P.tower[1]) < 7.2) return true; for (const k in World.houses) { const h = World.houses[k], c = Math.cos(h.ry), s = Math.sin(h.ry), a = x - h.x, b = z - h.z; if (Math.abs(a * c - b * s) < h.w / 2 + .4 && Math.abs(a * s + b * c) < h.d / 2 + .4) return true; } return false; };
/* Lichtungen [x, z, r]: Hier steht kein Baum. Gestrichen wird erst nach dem Würfeln, damit der übrige Wald bleibt, wie er ist. */
const KAHL = [];
function scatter() {
  const r = rng(1234), cells = new Map(); const put = (m, x, z, a) => { if (KAHL.some(k => Math.hypot(x - k[0], z - k[1]) < k[2])) return; const k = m + '|' + Math.floor(x / 64) + '|' + Math.floor(z / 64); let c = cells.get(k); if (!c) cells.set(k, c = { m, a: [], x: Math.floor(x / 64) * 64 + 32, z: Math.floor(z / 64) * 64 + 32 }); c.a.push(...a); };
  const clearOf = (x, z, pad) => { for (const f of FLATS) if (Math.hypot(x - f[0], z - f[1]) < f[2] + pad) return false; for (const l of World.lamps) if (Math.hypot(x - l.x, z - l.z) < 3) return false; for (const l of World.echoes) if (Math.hypot(x - l.x, z - l.z) < 3.5) return false; return World.roadDist(x, z) > 1.6 + pad * .3 && !(x > -146 && x < -98 && z > 138 && z < 164); };
  let n = 0; for (let t = 0; t < 9000 && n < 1500; t++) {
    const x = (r() - .5) * 500, z = (r() - .5) * 500, h = World.height(x, z); if (h < .7 || h > 62 || World.slope(x, z) > .95) continue;
    const gl = 1 - smooth(45, 75, Math.hypot(x - P.gloam[0], (z - P.gloam[1]) * .7)), sw = 1 - smooth(40, 62, Math.hypot(x - 168, z - 24)); let den = smooth(-.12, .3, fbm(x * .022 + 40, z * .022, 3)) * .85 + .06; den = Math.max(den, gl * .95); if (sw > .3) den = .22; if (r() > den || !clearOf(x, z, 1.5)) continue;
    if (World.near(x, z).some(c => c.tree && Math.hypot(c.x - x, c.z - z) < 2.6)) continue;
    const north = z < -60 || h > 20; let m = gl > .3 ? (r() < .6 ? 'gloam' : 'pine2') : sw > .3 ? (r() < .6 ? 'dead1' : 'dead2') : north ? (r() < .85 ? (r() < .5 ? 'pine1' : 'pine2') : 'birch') : (r() < .42 ? 'oak1' : r() < .3 ? 'oak2' : r() < .4 ? 'birch' : 'pine1'); const s = (m === 'gloam' ? 1.25 : .85) + r() * .5, v = .85 + r() * .3; put(m, x, z, inst(x, h, z, r() * 6, s, s * (.9 + r() * .25), [v, v, v * .95])); World.circ(x, z, .38 * s, h - 1, h + 5 * s, { tree: 1, thin: 1 }); n++;
  }
  for (let t = 0; t < 900; t++) { const x = (r() - .5) * 490, z = (r() - .5) * 490, h = World.height(x, z); if (!clearOf(x, z, 1)) continue; if (h < -1 && r() > .5) continue; const s = r() < .12 ? 1.4 + r() * 2 : .3 + r() * .7; const rk = [1 + (r() * 3 | 0), x, h + s * .1, z, r() * 6, s]; if (Math.hypot(World.height(x + 1, z) - World.height(x - 1, z), World.height(x, z + 1) - World.height(x, z - 1)) > 1.7) continue; instRock.push(rk); if (s > .55 && World.hausfrei(x, z)) World.circ(x, z, s * .9, h - 1, h + s * .8); }
  for (const [k, x, y, z, a, s] of instRock) put('rock' + k, x, z, inst(x, y, z, a, s, s * (.8 + (a % 1) * .5)));
  for (let t = 0; t < 1300; t++) { const x = (r() - .5) * 480, z = (r() - .5) * 480, h = World.height(x, z); if (h < .6 || World.slope(x, z) > .8 || !clearOf(x, z, .5)) continue; const f = fbm(x * .03 + 9, z * .03, 2); if (f > .02) put(r() < .75 ? 'bush' : 'bush2', x, z, inst(x, h, z, r() * 6, .6 + r() * .8)); else if (f < -.12) put('fern', x, z, inst(x, h, z, r() * 6, 1 + r() * .9)); }
  for (let t = 0; t < 5200; t++) { const sw = t % 2; const a = r() * TAU; let x, z; if (sw) { x = 168 + (r() - .5) * 110; z = 24 + (r() - .5) * 110; } else { const q = lakeR(P.lake[0] + Math.cos(a), P.lake[1] + Math.sin(a)) + (r() - .5) * 14; x = P.lake[0] + Math.cos(a) * q; z = P.lake[1] + Math.sin(a) * q; } const h = World.height(x, z); if (h > .45 || h < -.8 || World.roadDist(x, z) < .6 || fbm(x * .1, z * .1, 2) < -.1) continue; put('reeds', x, z, inst(x, h, z, r() * 6, .7 + r() * .6)); }
  for (const c of cells.values()) World.insts.push({ ...GLX.staticInst(Mesh[c.m], c.a), cx: c.x, cy: World.height(clamp(c.x, -255, 255), clamp(c.z, -255, 255)) + 4, cz: c.z, cr: 54, far: /bush|fern|reeds/.test(c.m) ? 95 : 360, noShadow: c.m === 'fern' });
  // grass cells
  for (let cx = -248; cx < 256; cx += 16) for (let cz = -248; cz < 256; cz += 16) { const g = [], d = []; for (let i = 0; i < 470; i++) { const x = cx + r() * 16 - 8, z = cz + r() * 16 - 8, h = World.height(x, z); if (h < .55 || h > 48 || World.slope(x, z) > .6) continue; const rd = World.roadDist(x, z); if (rd < .1 + r() * .9) continue; if (Math.hypot(x, z - 95) < 45 && (rd < 3 + r() * 5 || r() < .6)) continue; if (World.inside(x, h + .3, z, .2) || indoors(x, z)) continue; const f = fbm(x * .05, z * .05, 2); if (r() > .62 + f * 1.1) continue; const s = .75 + r() * .65, v = .82 + r() * .3; const rw = r() * 6, sh = s * (.7 + r() * .6); if (Math.hypot(x + 128, z - 150.5) > 2.1) /* im Rattennest steht kein Gras */ (f < -.05 + (z > 60 ? .12 : 0) ? d : g).push(...inst(x, h, z, rw, s, sh, [v, v, v])); } for (const [m, a] of [[Mesh.grass, g], [Mesh.dry, d]]) if (a.length) World.grass.push({ ...GLX.staticInst(m, a), cx, cy: World.height(clamp(cx, -255, 255), clamp(cz, -255, 255)), cz, cr: 13 }); }
  // herbs: [type, x, z]
  const spots = [['mend', 46, () => true], ['blue', 22, (x, z, h) => h < 9], ['cap', 26, (x, z) => World.near(x, z).some(c => c.tree)], ['quick', 7, (x, z, h) => h > 12], ['marrow', 7, (x, z, h) => z < -60], ['gloam', 14, (x, z) => Math.hypot(x - P.gloam[0], z - P.gloam[1]) < 60]];
  for (const [k, n, ok] of spots) { let c = 0, t = 0; while (c < n && t++ < 6000) { const x = (r() - .5) * 420, z = (r() - .5) * 420, h = World.height(x, z); if (h < .8 || World.slope(x, z) > .6 || Math.hypot(x, z - 95) < 46 || World.roadDist(x, z) < 1 || World.inside(x, h + .4, z, .6) || !ok(x, z, h)) continue; World.herbs.push({ id: World.herbs.length, k, x, y: h, z, ry: r() * 6 }); c++; } }
}

function buildTerrain(J0 = 0, Z = HZ1) { // Zeilen J0 bis Z; der zweite Teil gehört zum Hochland und entsteht erst beim Betreten
  const h = World.h, N = HN, FL = FLATS.filter(f => J0 ? f[1] > LAND2 : f[1] < LAND2); for (let j = J0; j < Z; j++) for (let i = 0; i < N; i++) { const x = i * CELL - 256, z = j * CELL - 256; let v = rawH(x, z); for (const f of FL) { const d = Math.hypot(x - f[0], z - f[1]); if (d < f[2] + f[4]) v = lerp(f[3], v, smooth(f[2], f[2] + f[4], d)); } h[j * N + i] = v; }
  // roads: smooth the profile along the line, then press it into the land
  const z0 = J0 * CELL - 256, z1 = (Z - 1) * CELL - 256, pr = ROADS.filter(rd => rd.p[0][1] >= z0 && rd.p[0][1] <= z1).map(rd => { const s = []; for (let i = 1; i < rd.p.length; i++) { const a = rd.p[i - 1], b = rd.p[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); s.push([x, z, World.height(x, z)]); } } const e = rd.p[rd.p.length - 1]; s.push([...e, World.height(...e)]); for (let q = 0; q < 26; q++) for (let i = 1; i < s.length - 1; i++) s[i][2] = (s[i - 1][2] + s[i][2] * 2 + s[i + 1][2]) / 4; for (const q of s) q[2] = Math.max(q[2], .75); return { w: rd.w, s }; });
  for (const rd of pr) { const g = new Map(); for (let i = 1; i < rd.s.length; i++) { const a = rd.s[i - 1], b = rd.s[i], R = rd.w + 8; for (let j = Math.floor((Math.min(a[1], b[1]) - R + 256) / 2); j <= (Math.max(a[1], b[1]) + R + 256) / 2; j++) for (let k = Math.floor((Math.min(a[0], b[0]) - R + 256) / 2); k <= (Math.max(a[0], b[0]) + R + 256) / 2; k++) { if (j < J0 || k < 0 || j >= Z || k >= N) continue; const [d, t] = segDist(k * 2 - 256, j * 2 - 256, a, b), id = j * N + k, o = g.get(id); if (!o || d < o[0]) g.set(id, [d, lerp(a[2], b[2], t)]); } } for (const [id, [d, y]] of g) { const k = 1 - smooth(rd.w + .8, rd.w + 8, d); if (k > 0) h[id] = lerp(h[id], y, k); World.road[id] = Math.max(World.road[id], 1 - smooth(rd.w * .55, rd.w + 1.6, d)); } }
  if (!J0) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i * 2 - 256 + 190, j * 2 - 256 - 171); if (d < 27) h[j * N + i] = lerp(12, h[j * N + i], smooth(12, 27, d)); }
  if (!J0) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * 2 - 256, z = j * 2 - 256, d = Math.hypot(x, z - 95); if (d < 15) World.road[j * N + i] = Math.max(World.road[j * N + i], 1 - smooth(9, 15, d)); if (d < 47) { const q = (1 - smooth(37, 47, d)) * clamp(.50 + fbm(x * .11 + 7, z * .11, 3) * 1.5, 0, .96); World.road[j * N + i] = Math.max(World.road[j * N + i], q); } if (Math.hypot(x + 112, z - 124) < 12) World.road[j * N + i] = Math.max(World.road[j * N + i], .7); if (Math.hypot(x - 168, z - 28) < 13) World.road[j * N + i] = .75; if (Math.hypot(x - 96, z + 142) < 9) World.road[j * N + i] = .8; if (Math.hypot(x + 20, z + 198) < 14) World.road[j * N + i] = .6; }
  if (J0 && World.wegeHoch) World.wegeHoch(J0, Z); GLX.heightTex(h, N, HZ);
  const cols = { g: hex(0x5d653a), g2: hex(0x747048), f: hex(0x574f3e), dirt: hex(0x7a6850), sand: hex(0x9a8f78), mud: hex(0x4a4a34), snow: hex(0xdde1e2), bed: hex(0x4a5248), gl: hex(0x3a4440) }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const at = (i, j) => h[clamp(j, J0, Z - 1) * N + clamp(i, 0, N - 1)], S = 32;
  for (let cj = J0; cj < Z - 1; cj += S) for (let ci = 0; ci < N - 1; ci += S) { const b = new MB(); b.mt = MAT.ground; let lo = 1e9, hi = -1e9; for (let j = cj; j <= cj + S; j++) for (let i = ci; i <= ci + S; i++) { const x = i * 2 - 256, z = j * 2 - 256, y = at(i, j); lo = Math.min(lo, y); hi = Math.max(hi, y); let c = mix(cols.g, cols.g2, smooth(-.25, .3, fbm(x * .02, z * .02, 3))); c = mix(c, cols.f, smooth(0, .35, fbm(x * .022 + 40, z * .022, 3)) * .75); c = mix(c, cols.gl, (1 - smooth(40, 80, Math.hypot(x - P.gloam[0], z - P.gloam[1]))) * .75); const sw = 1 - smooth(44, 66, Math.hypot(x - 168, z - 24)); c = mix(c, cols.mud, sw); c = mix(c, cols.sand, (1 - smooth(.5, 1.8, y)) * (1 - sw)); c = mix(c, cols.bed, 1 - smooth(-3.5, -.4, y)); c = mix(c, cols.snow, smooth(46, 62, y + fbm(x * .05, z * .05, 2) * 14)); c = mix(c, cols.dirt, World.road[j * N + i] * (.75 + fbm(x * .2, z * .2, 2) * .5)); if (z > 250 && World.tint) c = World.tint(x, z, y, c, World.road[j * N + i]); { const fr = clamp(Math.max(smooth(0, .32, fbm(x * .022 + 40, z * .022, 3)) * .95, (1 - smooth(40, 80, Math.hypot(x - P.gloam[0], z - P.gloam[1]))), sw * .8, 1 - smooth(-2, .8, y)), 0, 1); b.vert(x, y, z, at(i - 1, j) - at(i + 1, j), 4, at(i, j - 1) - at(i, j + 1), c, 0, World.road[j * N + i], fr); } } const W = S + 1; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * W + i; b.i.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } commit(b, ci * 2 - 256 + S, (lo + hi) / 2, cj * 2 - 256 + S, Math.hypot(S * 1.42, (hi - lo) / 2)); }
}

/* ---------- dungeons ---------- 4 m cells
   # rock  . floor  E entrance  t torch  c/C chest  L locked gate  lower-case/upper letters: spawn keys, + pillar, w water-ish glow */
const DUN = {
  mine: { x: 1000, tone: 0x857868, mat: MAT.rock, hor: [.035, .026, .018], amb: [.13, .105, .08], name: 'Das Kupferwerk', map: [
    '####################',
    '###...t####cb.######',
    '###.r..####..t######',
    '###..r.##....#######',
    '#####.###.##.####c##',
    '#t...........###.b##',
    '#.b.#.t##b##...t..##',
    '#..##..#####.###.###',
    '####.r.###...t##.###',
    '#c..r..###.J.###.t##',
    '##t...####..C##...##',
    '#####.########..m.##',
    '#####t########.m.c##',
    '#####.###########C##',
    '#####E##############'] },
  crypt: { x: 1200, tone: 0x8d8a80, mat: MAT.brick, hor: [.016, .024, .024], amb: [.085, .105, .1], name: 'Das Beinhaus', map: [
    '####################',
    '#####C.t.C##########',
    '#####..K..##########',
    '#####.+.+.##########',
    '#####t...t####c.s###',
    '#######L######..t###',
    '#c.t.#.s.#.t..s..###',
    '#....#...#..######c#',
    '#.s.......s.t...s..#',
    '#..+.#.t.#..######t#',
    '#c...#...#.s..t....#',
    '#######.######.#.#.#',
    '####t......t##.s...#',
    '####.+.s.+..##..tcK#'.replace('K', '.'),
    '####........########',
    '#######E############'] },
  pfand: { x: 1600, tone: 0x7d7a86, mat: MAT.brick, hor: [.022, .016, .026], amb: [.10, .085, .115], name: 'Das Pfandhaus', map: [
    '####################',
    '#####t.....t########',
    '#####.......########',
    '#####.+...+.########',
    '#####.......########',
    '#####.+...+.########',
    '#####t.....t##.c####',
    '########.#####.#####',
    '#c.t..#t.t#..s.t.###',
    '#.s...#...#......###',
    '#......s.....+s+.###',
    '#.n...#...#......C##',
    '#t...c#.s.#t..n..###',
    '#######...##########',
    '########.###########',
    '#####t.....t########',
    '#####..s.s..########',
    '########E###########'] },
  kanal: { x: 1800, tone: 0x6f7a6c, mat: MAT.brick, hor: [.014, .026, .018], amb: [.085, .11, .085], name: 'Die Kanäle von Brackhafen', map: [
    '######################',
    '#c..r#####t...####C###',
    '#....####..+..###..B##',
    '##.#####t....t##.....#',
    '##.######.##.###.....#',
    '##..r.........##t...t#',
    '#t#####.####.####.####',
    '#.#####.####.....r...#',
    '#.....r.#t##.###.###.#',
    '###.###.#.##.###.###t#',
    '#c..###.r....#c..r.#.#',
    '#t.r###.####.#...t.#r#',
    '#######.####.#######.#',
    '######t......t##.....#',
    '######...r....##c.t###',
    '#########E############'] },
  grotte: { x: 2000, tone: 0x7a7468, mat: MAT.rock, hor: [.020, .028, .034], amb: [.10, .115, .12], name: 'Die Schmugglergrotte', map: [
    '####################',
    '####c.t.###C...#####',
    '####..b.###..J..####',
    '######..##t.....t###',
    '#c.b.#.##...b..#####',
    '#t.....#..#####c.t##',
    '#..b.###.######..b##',
    '####.###...t....r.##',
    '####t.....########.#',
    '######.######c.t##.#',
    '####b....r.........#',
    '####..t.#####t.b.###',
    '#####.###########.##',
    '#####E##############'] },
  ebba: { x: 2200, tone: 0x8f8c82, mat: MAT.brick, hor: [.020, .020, .026], amb: [.09, .095, .11], name: 'Die Krypta von Sankt Ebba', map: [
    '####################',
    '######..C..#########',
    '#####t.....t########',
    '#####.+.K.+.########',
    '#####.......########',
    '#c.t##.+.+.##t.c####',
    '#..s##t...t##.s.####',
    '#.......s.......####',
    '###.###...###.######',
    '#t.s..#.s.#..s.t.###',
    '#..+..#...#..+...###',
    '#c....#t.t#.....c###',
    '#######...##########',
    '########E###########'] },
  kerker: { x: 2400, tone: 0x6c6a72, mat: MAT.brick, hor: [.014, .014, .020], amb: [.075, .072, .09], name: 'Der Kerker von Brackhafen', map: [
    '######################',
    '#c.#t..#..s#t..#...c##',
    '#..#.s.#...#.s.#...###',
    '##.##.###.###.###.####',
    '#t..........n.......t#',
    '#.#################..#',
    '#.#c.t#..C..#t.s#..n.#',
    '#.#...#.....#...#..t##',
    '#.##.##t.B.t##.##.####',
    '#..n....+.+....d....t#',
    '#t####.......####.##.#',
    '#..s.##.+.+.##.s..##.#',
    '#.d..##t...t##..d.##.#',
    '#..c.###.n.####...c#.#',
    '########...#####t###.#',
    '########t.t##........#',
    '########...##t.n..t###',
    '#########E############'] },
  abbey: { x: 1400, tone: 0x72837b, mat: MAT.brick, hor: [.012, .034, .032], amb: [.07, .115, .11], name: 'Das Versunkene Kloster', map: [
    '######################',
    '######...........#####',
    '#####t.+.....+.t.#####',
    '#####....B.......#####',
    '#####..+.....+...#####',
    '#####t.........t.#####',
    '#####..+.....+...#####',
    '########..t..#########',
    '##########L###########',
    '#c.t.#t..d...t#.t..C##',
    '#.d...................',
    '#....#...+.+..#..n..##',
    '#.d.t#..d...d.#t...c##',
    '###.###.+.+..##.######',
    '#...t##..t...##.d.t###',
    '#.n.....d........n.###',
    '#c..###t....t##..c.###',
    '#########..###########',
    '#########.t###########',
    '#########E############'] }
};
for (const k of ['kanal', 'kerker']) DUN[k].map = DUN[k].map.map(r => r.padEnd(22, '#'));
DUN.abbey.map = DUN.abbey.map.map(r => r.slice(0, 21) + '#');
function buildDungeons(nur) { // nur: eine Kennung; sonst alles, was nicht zum Hochland gehört
  World.dun = World.dun || {};
  for (const [id, d] of Object.entries(DUN)) {
    if (nur ? id !== nur : d.land === 2) continue;
    const C = 4, H = d.hoch || (id === 'abbey' ? 5.4 : d.deko ? 4.9 : 4.4), g = d.map, b = new MB(), z = { id, spawns: [], chests: [], fires: [], traps: [], ...d, statics: [] }; const at = (i, j) => (g[j] || '')[i] || '#', wx = i => d.x + i * C, wz = j => j * C; const rr = rng(d.x); let ad = null;
    for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) {
      const ch = at(i, j), x = wx(i), y = 0, Z = wz(j); ad = ch === 'E' && !d.eigen ? [[0, 1], [0, -1], [-1, 0], [1, 0]].filter(([p, q]) => at(i + p, j + q) === '#').sort((p, q) => (at(i - q[0], j - q[1]) !== '#') - (at(i - p[0], j - p[1]) !== '#'))[0] : null; if (ch === '#') { let nb = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (at(i + a, j + c) !== '#') nb = 1; if (nb) World.obb(x, Z, C, C, 0, -2, 9); continue; }
      const jag = id === 'mine' || id === 'grotte' || d.jag; b.mat(jag ? MAT.rock : MAT.brick, jag ? d.jag ? hex(d.tone).map(v => v * .8) : 0x6a5f52 : d.tone);
      const q = (p) => { if (!jag) b.face(...p); else { const n = 3; for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) { const pt = (s, t) => { const o = [0, 1, 2].map(k => lerp(lerp(p[0][k], p[1][k], s), lerp(p[3][k], p[2][k], s), t)); const w = o[1] < .1 ? .12 : .75; return [o[0] + vnoise(o[1] * .9 + o[2] * .7, o[0] * .6) * w, o[1] + vnoise(o[0] * .6, o[2] * .6 + o[1]) * w * .5, o[2] + vnoise(o[0] * .7 + o[1], o[2] * .5) * w]; }; b.face(pt(u / n, v / n), pt((u + 1) / n, v / n), pt((u + 1) / n, (v + 1) / n), pt(u / n, (v + 1) / n)); } } };
      const X0 = x - 2, X1 = x + 2, Z0 = Z - 2, Z1 = Z + 2; if (!jag) b.mat(MAT.cobble, d.tone); q([[X0, 0, Z1], [X1, 0, Z1], [X1, 0, Z0], [X0, 0, Z0]]); if (d.deko && World.deko) World.deko(d, b, x, Z, ch, rr, at, i, j, H); if (ch === 'x') z.traps.push({ x, z: Z, y: 0 }); b.mat(jag ? MAT.rock : MAT.brick, jag && !d.jag ? 0x5a5147 : hex(d.tone).map(v => v * .75)); q([[X0, H, Z0], [X1, H, Z0], [X1, H, Z1], [X0, H, Z1]]); b.mat(d.mat, d.tone);
      const zu = (p, q) => at(i + p, j + q) === '#' && !(ad && ad[0] === p && ad[1] === q); if (zu(0, -1)) q([[X0, 0, Z0], [X1, 0, Z0], [X1, H, Z0], [X0, H, Z0]]); if (zu(0, 1)) q([[X1, 0, Z1], [X0, 0, Z1], [X0, H, Z1], [X1, H, Z1]]); if (zu(-1, 0)) q([[X0, 0, Z1], [X0, 0, Z0], [X0, H, Z0], [X0, H, Z1]]); if (zu(1, 0)) q([[X1, 0, Z0], [X1, 0, Z1], [X1, H, Z1], [X1, H, Z0]]);
      if (jag && !(d.deko && d.deko !== 'salz') && (i + j) % 3 === 0 && (at(i - 1, j) === '#') && (at(i + 1, j) === '#')) { b.mat(MAT.wood, 0x5e462f).box(x - 1.6, 0, Z, .28, 3.6, .28).box(x + 1.6, 0, Z, .28, 3.6, .28).box(x, 3.5, Z, 3.8, .3, .34); }
      if (!jag && (i + j) % 2 === 0 && !(d.ohnepf && d.ohnepf.includes(i + ',' + j))) { b.mat(MAT.brick, hex(d.tone).map(v => v * .9)); for (const [a, c] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (zu(a, c)) b.box(x + a * 1.85, 0, Z + c * 1.85, .5, H, .5); }
      if (ch === '+') { b.push().at(x, 0, Z); b.mat(MAT.brick, d.tone).lathe([[.95, 0], [.95, .4], [.62, .7], [.56, H - .8], [.95, H - .1]], 10); b.pop(); World.circ(x, Z, .8, 0, H); }
      if (ch === 't') { /* Eine Fackel hängt immer an einer Wand, nie mitten im Raum (Davids Fund 29.12.). Steht im Plan keine Wand daneben, rückt sie zur nächsten; ist auch die zu weit weg, steht dort eine Feuerschale auf dem Boden */ const w = World.fackelwand(at, i, j), [a, c, k] = w || [0, 0, 0], bx = x + a * k * 4, bz = Z + c * k * 4, tx = bx + a * 1.55, tz = bz + c * 1.55, hoch = w ? 2.4 : 1.02; if (w) b.mat(MAT.wood, 0x5a4330).beam(bx + a * 1.95, 1.7, bz + c * 1.95, tx, 2.15, tz, .1); else { b.push().at(tx, 0, tz); b.mat(MAT.metal, 0x3c3630).lathe([[.05, .62], [.30, .74], [.36, .88], [.33, .88], [.05, .70]], 12); for (let q = 0; q < 3; q++) { const u = q * TAU / 3; b.beam(Math.cos(u) * .34, 0, Math.sin(u) * .34, Math.cos(u) * .12, .72, Math.sin(u) * .12, .035); } b.pop(); World.circ(tx, tz, .36, 0, 1); } z.fires.push({ x: tx, y: hoch, z: tz, s: .45, col: d.fe !== undefined ? d.fe : id === 'mine' ? 0 : id === 'grotte' ? 0 : id === 'crypt' || id === 'pfand' || id === 'ebba' || id === 'kerker' ? 1 : 2 }); }
      if (ch === 'E') { z.enter = { x, z: Z }; if (ad) { z.enter.d = ad; b.push().at(x, 0, Z, Math.atan2(ad[0], ad[1])); World.ausgang(b, H, jag ? d.tone : d.tone, jag, jag ? MAT.rock : d.mat); b.pop(); z.tag = { x: x + ad[0] * 3, y: 2.5, z: Z + ad[1] * 3, r: 15, c: [1.8, 1.95, 2.1] }; } } if (ch === 'c' || ch === 'C') { let ry = 0; for (const [p, q2, r] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) if (at(i + p, j + q2) === '#') { ry = r; break; } const o = { x, z: Z, ry }; const q3 = toW(o, 0, -1.2); z.chests.push({ x: q3[0], z: q3[1], ry, big: ch === 'C' }); }
      if (ch === 'L') { z.gate = { x, z: Z, col: World.obb(x, Z, 4, .5, 0, 0, 5) }; b.mat(MAT.brick, d.tone).box(x - 1.9, 0, Z, .5, H, .8).box(x + 1.9, 0, Z, .5, H, .8).box(x, 2.9, Z, 4, H - 2.9, .8); }
      if (/[rbmsdnJKB]/.test(ch) || typeof DUNMON !== 'undefined' && DUNMON[id] && DUNMON[id][ch]) z.spawns.push({ k: ch, x, z: Z }); { const f = d.zeichen && d.zeichen[ch]; if (f) f(b, x, Z, z, i, j, at); }
      if (rr() < .16 && ch === '.') { b.mat(MAT.rock, 0x6f6a62); b.push().at(x + (rr() - .5) * 2.6, -.05, Z + (rr() - .5) * 2.6, rr() * 6); if (jag) b.box(0, 0, 0, .6, .35, .5, .6); else { b.mat(MAT.bone, 0xc9c0a8).box(0, 0, 0, .5, .08, .09).box(.1, 0, .25, .09, .08, .45); b.push().at(-.2, .1, .3).ball(.12, 6, 5).pop(); } b.pop(); }
    }
    z.mesh = b.build(); z.statics = [{ mesh: z.mesh }]; World.dun[id] = z;
    if (d.bau) { const L = ['fires', 'lights', 'windows', 'smoke'], n = L.map(k => (World[k] = World[k] || []).length); World.ziel = z; try { d.bau(z, (i, j) => [wx(i), wz(j)], at); } finally { World.ziel = null; } L.forEach((k, i) => { const q = World[k].splice(n[i]); if (k === 'fires') { for (const f of q) f.col = f.col || 0; z.fires.push(...q); } else z[k] = q; }); }
    if (z.tag) (z.lights = z.lights || []).push(z.tag);
  }
}
/* Zusatzinhalt aus content.js; fehlt die Datei, läuft die Welt ohne ihn */
const inhalt = n => { if (typeof Content !== 'undefined' && Content[n]) Content[n](); };
/* nächste Wand für eine Fackel: [Richtung x, Richtung z, Zellen bis davor], höchstens vier Zellen weit, dazwischen muss frei sein */
World.fackelwand = (at, i, j) => { for (let k = 0; k < 4; k++) for (const [p, q] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { let frei = 1; for (let m = 1; m <= k; m++) if (at(i + p * m, j + q * m) === '#') frei = 0; if (frei && at(i + p * (k + 1), j + q * (k + 1)) === '#') return [p, q, k]; } return null; };
World.build = function* () {
  yield 'Stoffe, Stein und Holz entstehen'; yield* GLX.textures(); makeMeshes(); inhalt('meshes'); yield 'Hügel werden aufgeworfen'; buildTerrain(); yield 'Karrow wird gebaut'; buildTown(); yield 'Wege werden getreten'; buildPlaces(); inhalt('places'); if (World.bauSued) World.bauSued(); if (World.bauStadt) World.bauStadt(); yield 'Wälder wachsen'; scatter(); inhalt('scatter'); yield 'Die Südmark erwacht'; if (World.saat) World.saat(); yield 'Schiffe laufen ein'; if (World.saat2) World.saat2(); yield 'Grüfte werden gegraben'; buildDungeons(); yield 'Pfade werden erkundet'; World.buildNav();
  yield 'Die Leute wachen auf'; yield* warmBodies();
  { const b = new MB(); b.mat(MAT.cloth, 0xffffff); b.wing(); Mesh.wing = b.build(); }
  World.boomW = { x: -44, z: 92, ry: -Math.PI / 2, col: World.obb(-43.5, 95, .6, 6, 0, 0, 7) }; World.boomE = { x: 44, z: 92, ry: -Math.PI / 2, col: World.obb(43.5, 95, .6, 6, 0, 0, 7) }; World.grateCol = World.obb(World.drain.x, World.drain.z, 2, .6, 0, 0, 7);
  inhalt('install');
};
