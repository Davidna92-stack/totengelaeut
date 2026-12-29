'use strict';
/* Die eingebaute Fassung legt bei jedem Aufruf Speicher an. Hier genügt die schlichte Wurzel, das spart jede Sekunde Millionen kleiner Objekte. */
Math.hypot = function (a, b, c) { const n = arguments.length; if (n === 2) return Math.sqrt(a * a + b * b); if (n === 3) return Math.sqrt(a * a + b * b + c * c); let s = 0; for (let i = 0; i < n; i++) s += arguments[i] * arguments[i]; return Math.sqrt(s); };
/* Small WebGL2 engine: maths, mesh builder, one lit shader with procedural materials,
   shadow map, sky, water, particles, ribbons. No libraries. */

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v) * 2 - 1;
}
function fbm(x, y, o = 4) { let a = 0, s = .5; for (let i = 0; i < o; i++) { a += vnoise(x, y) * s; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; s *= .5; } return a; }

/* 4x4 (column major) for cameras */
const M4 = {
  persp(f, asp, n, r) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (r + n) / (n - r); o[11] = -1; o[14] = 2 * r * n / (n - r); return o; },
  ortho(w, h, n, f) { const o = new Float32Array(16); o[0] = 1 / w; o[5] = 1 / h; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz, l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * ex + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1]);
  },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
};

/* affine 3x4 as 12 floats: X axis, Y axis, Z axis, translation. Post-multiplied in place. */
const A = {
  id() { return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]); },
  reset(m) { m.fill(0); m[0] = m[4] = m[8] = 1; return m; },
  copy(o, a) { o.set(a); return o; },
  tr(m, x, y, z) { m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return m; },
  rx(m, a) { if (!a) return m; const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const y = m[3 + i], z = m[6 + i]; m[3 + i] = y * c + z * s; m[6 + i] = z * c - y * s; } return m; },
  ry(m, a) { if (!a) return m; const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const x = m[i], z = m[6 + i]; m[i] = x * c - z * s; m[6 + i] = z * c + x * s; } return m; },
  rz(m, a) { if (!a) return m; const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 3; i++) { const x = m[i], y = m[3 + i]; m[i] = x * c + y * s; m[3 + i] = y * c - x * s; } return m; },
  sc(m, x, y, z) { if (y === undefined) y = z = x; for (let i = 0; i < 3; i++) { m[i] *= x; m[3 + i] *= y; m[6 + i] *= z; } return m; },
  pt(m, x, y, z) { return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
};

const MAT = { plain: 0, ground: 1, brick: 2, wood: 3, shingle: 4, leaf: 5, metal: 6, cloth: 7, glow: 8, skin: 9, plaster: 10, rock: 11, thatch: 12, leather: 13, ghost: 14, bone: 15, bark: 16, fur: 17, cobble: 18, beam: 19, blut: 22, kette: 23 };
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

/* ---------- mesh builder ---------- */
class MB {
  constructor() { this.v = []; this.i = []; this.m = A.id(); this.st = []; this.mt = 0; this.c = [1, 1, 1]; this.sw = 0; this.n = 0; this.jit = 0; this.r = rng(7); this.uvr = 0; }
  push() { this.st.push(new Float32Array(this.m)); return this; }
  pop() { this.m = this.st.pop(); return this; }
  at(x, y, z, ry = 0) { A.tr(this.m, x, y, z); A.ry(this.m, ry); return this; }
  mat(m, c) { this.mt = m; if (c !== undefined) this.c = typeof c === 'number' ? hex(c) : c; return this; }
  vert(x, y, z, nx, ny, nz, c, sw, u = 0, v = 0) {
    const m = this.m, px = m[0] * x + m[3] * y + m[6] * z + m[9], py = m[1] * x + m[4] * y + m[7] * z + m[10], pz = m[2] * x + m[5] * y + m[8] * z + m[11];
    let a = m[0] * nx + m[3] * ny + m[6] * nz, b = m[1] * nx + m[4] * ny + m[7] * nz, d = m[2] * nx + m[5] * ny + m[8] * nz; const l = Math.hypot(a, b, d) || 1;
    c = c || this.c; this.v.push(px, py, pz, a / l, b / l, d / l, sw === undefined ? this.sw : sw, c[0], c[1], c[2], this.mt, u, v); return this.n++;
  }
  face(...pts) { // flat polygon, counter-clockwise
    const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let col = this.c; if (this.jit) { const k = 1 + (this.r() - .5) * this.jit; col = [clamp(col[0] * k, 0, 1), clamp(col[1] * k, 0, 1), clamp(col[2] * k, 0, 1)]; }
    const s = this.n, l = Math.hypot(nx, ny, nz) || 1, top = Math.abs(ny / l) > .72, hl = Math.hypot(nx, nz) || 1, tx = nz / hl, tz = -nx / hl, sw = this.uvr === 1 || (this.uvr === 2 && !top); const uv = pts.map(p => { const q = top ? [p[0], p[2]] : [p[0] * tx + p[2] * tz, p[1]]; return sw ? [q[1], q[0]] : q; }), U = Math.floor(uv[0][0] / 8) * 8, V = Math.floor(uv[0][1] / 8) * 8;
    pts.forEach((p, i) => this.vert(p[0], p[1], p[2], nx, ny, nz, col, p[3], uv[i][0] - U, uv[i][1] - V));
    for (let k = 2; k < pts.length; k++) this.i.push(s, s + k - 1, s + k); return this;
  }
  box(x, y, z, w, h, d, tw = 1, td = tw) { // centred x,z ; y = bottom ; tw taper of the top
    const X = w / 2, Z = d / 2, a = X * tw, b = Z * td;
    const ov = this.uvr, gr = this.mt === MAT.wood || this.mt === MAT.beam || this.mt === MAT.bark; if (gr && !ov && w > h * 1.4 && w >= d) this.uvr = 1; else if (gr && !ov && d > h * 1.4) this.uvr = 2; const p = [[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [x - a, y + h, z - b], [x + a, y + h, z - b], [x + a, y + h, z + b], [x - a, y + h, z + b]];
    this.face(p[3], p[2], p[6], p[7]).face(p[1], p[0], p[4], p[5]).face(p[2], p[1], p[5], p[6]).face(p[0], p[3], p[7], p[4]).face(p[7], p[6], p[5], p[4]).face(p[0], p[1], p[2], p[3]);
    this.uvr = ov; return this;
  }
  beam(x0, y0, z0, x1, y1, z1, w, h = w) { // box between two points
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz); this.push(); A.tr(this.m, x0, y0, z0); A.ry(this.m, Math.atan2(dx, dz)); A.rx(this.m, Math.acos(clamp(dy / l, -1, 1)));
    this.box(0, 0, 0, w, l, h); return this.pop();
  }
  lathe(prof, seg = 8, sx = 1, sz = 1, fn) { // prof: [radius,y,(zoff)] bottom to top, smooth normals
    const s = this.n, R = prof.length; let mr = 0, vl = 0; for (const p of prof) mr = Math.max(mr, p[0]); const cu = this.wrap || Math.max(.5, Math.round(mr * (sx + sz) / 2 * TAU * 2) / 2);
    for (let r = 0; r < R; r++) {
      const p = prof[r], q0 = prof[Math.max(0, r - 1)], q1 = prof[Math.min(R - 1, r + 1)], dr = q1[0] - q0[0], dy = q1[1] - q0[1] || 1e-4; if (r) vl += Math.hypot(p[0] - prof[r - 1][0], p[1] - prof[r - 1][1]);
      for (let k = 0; k <= seg; k++) {
        const t = k / seg * TAU, c = Math.cos(t), z = Math.sin(t); let x = c * p[0] * sx, y = p[1], w = z * p[0] * sz + (p[2] || 0);
        if (fn) { const o = fn(x, y, w, t, r); x = o[0]; y = o[1]; w = o[2]; }
        this.vert(x, y, w, c * dy / sx, -dr, z * dy / sz, null, undefined, k / seg * cu, vl);
      }
    }
    for (let r = 0; r < R - 1; r++) for (let k = 0; k < seg; k++) { const a = s + r * (seg + 1) + k, b = a + seg + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
    return this;
  }
  cyl(r0, r1, h, seg = 8, y = 0) { this.lathe([[1e-3, y], [r0, y], [r0, y + 1e-3], [r1, y + h - 1e-3], [r1, y + h], [1e-3, y + h]], seg); return this; }
  ball(r, seg = 8, rings = 6, sx = 1, sy = 1, sz = 1, fn) { const p = []; for (let k = 0; k <= rings; k++) { const t = -Math.PI / 2 + Math.PI * k / rings; p.push([Math.max(1e-3, Math.cos(t) * r), Math.sin(t) * r * sy]); } return this.lathe(p, seg, sx, sz, fn); }
  limb(r0, r1, len, seg = 8, sx = 1, sz = 1) { // tapered capsule hanging down from origin
    return this.lathe([[1e-3, -len - r1 * .8], [r1 * .75, -len - r1 * .5], [r1, -len], [lerp(r1, r0, .6) * 1.06, -len * .4], [r0, 0], [r0 * .75, r0 * .55], [1e-3, r0 * .85]], seg, sx, sz);
  }
  bumpy(amp, freq, from = 0) { // displace positions along normals with noise, for rocks and crowns
    for (let k = from * 13; k < this.v.length; k += 13) { const v = this.v, n = vnoise(v[k] * freq + v[k + 1] * 1.7 * freq, v[k + 2] * freq - v[k + 1] * freq) * amp; v[k] += v[k + 3] * n; v[k + 1] += v[k + 4] * n; v[k + 2] += v[k + 5] * n; }
    return this;
  }
  flat(from = 0) { // recompute flat normals by splitting triangles
    const ov = this.v, oi = this.i, nv = [], ni = []; let n = 0;
    for (let t = 0; t < oi.length; t += 3) {
      const P = [oi[t], oi[t + 1], oi[t + 2]].map(k => ov.slice(k * 13, k * 13 + 13)), [a, b, c] = P;
      if (oi[t] >= from) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9) continue; for (const p of P) { p[3] = x / l; p[4] = y / l; p[5] = z / l; } }
      for (const p of P) { nv.push(...p); ni.push(n++); }
    }
    this.v = nv; this.i = ni; this.n = n; return this;
  }
  wing() { const s = this.n; for (const [x, z] of [[0, .22], [0, -.20], [.42, .10], [.40, -.16], [.95, -.10]]) this.vert(x, 0, z, 0, 1, 0, null, undefined, x, z); this.i.push(s, s + 2, s + 1, s + 1, s + 2, s + 3, s + 2, s + 4, s + 3); return this; }
  smooth() { // weiche Normalen, auch über die Naht hinweg
    const v = this.v, N = new Map(), key = i => `${Math.round(v[i * 13] * 500)},${Math.round(v[i * 13 + 1] * 500)},${Math.round(v[i * 13 + 2] * 500)}`;
    for (let t = 0; t < this.i.length; t += 3) { const [a, b, c] = [this.i[t], this.i[t + 1], this.i[t + 2]], A1 = a * 13, B1 = b * 13, C1 = c * 13, ux = v[B1] - v[A1], uy = v[B1 + 1] - v[A1 + 1], uz = v[B1 + 2] - v[A1 + 2], wx = v[C1] - v[A1], wy = v[C1 + 1] - v[A1 + 1], wz = v[C1 + 2] - v[A1 + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const i of [a, b, c]) { const k = key(i), n = N.get(k) || [0, 0, 0]; n[0] += x; n[1] += y; n[2] += z; N.set(k, n); } }
    for (let i = 0; i < v.length / 13; i++) { const n = N.get(key(i)); if (!n) continue; const l = Math.hypot(...n) || 1; v[i * 13 + 3] = n[0] / l; v[i * 13 + 4] = n[1] / l; v[i * 13 + 5] = n[2] / l; } return this;
  }
  build() { return GLX.mesh(this.v, this.i); }
  /* Scheide aus dem Umriss der Klinge: nur Schwerter, Säbel, Dolche. Keulen und Äxte sind zu dick oder zu breit und bekommen keine. */
  scheide(n) {
    delete Mesh['s' + n]; const v = this.v; let hoch = 0; for (let i = 1; i < v.length; i += 13) if (v[i] > hoch) hoch = v[i]; if (hoch < .3 || hoch > 1.12) return;
    const y0 = .115, N = 9, R = []; for (let i = 0; i < N; i++) R.push([9, -9, 0]);
    for (let i = 0; i < v.length; i += 13) { const t = (v[i + 1] - y0) / (hoch - y0) * (N - 1); if (t < -.2) continue; const q = R[clamp(Math.round(t), 0, N - 1)]; q[0] = Math.min(q[0], v[i]); q[1] = Math.max(q[1], v[i]); q[2] = Math.max(q[2], Math.abs(v[i + 2])); }
    for (let i = 0; i < N; i++) if (R[i][0] > 8) { const l = R[i - 1] || R[i + 1], r = R[i + 1] && R[i + 1][0] < 8 ? R[i + 1] : l; if (!l || l[0] > 8) return; R[i] = [0, 1, 2].map(k => (l[k] + r[k]) / 2); }
    const mit = R.slice(2, N - 1); if (mit.some(q => q[1] - q[0] > .17 || q[2] > .028) || mit.every(q => q[1] - q[0] > .115 && q[2] > .02)) return;
    const S = R.map((q, i) => { const w = Math.max(...[i - 1, i, i + 1].filter(k => R[k]).map(k => (R[k][1] - R[k][0]) / 2)); return [(q[0] + q[1]) / 2, Math.min(w, .062) + .007, .0165]; });
    const b = new MB(), rohr = (von, bis, dick, s = 10) => { const P = []; for (let i = 0; i <= 8; i++) P.push([1, lerp(von, bis, i / 8)]); b.lathe(P, s, 1, 1, (x, y, w) => { const u = clamp((y - y0) / (hoch - y0), 0, 1) * (N - 1), k = Math.min(N - 2, u | 0), f = u - k, c = lerp(S[k][0], S[k + 1][0], f), g = lerp(S[k][1], S[k + 1][1], f) * (y > hoch ? .55 : 1) + dick, d = lerp(S[k][2], S[k + 1][2], f) + dick; return [c + Math.sign(x) * Math.abs(x) ** .8 * g, y, Math.sign(w) * Math.abs(w) ** .9 * d]; }); };
    b.mat(MAT.leather, 0x35231a); rohr(y0, hoch, 0); b.mat(MAT.metal, 0x7d7462); rohr(y0 - .006, y0 + .055, .0035); rohr(hoch - .10, hoch + .022, .0035); b.push().at(S[N - 1][0], hoch + .022, 0).ball(.014, 7, 5).pop(); b.mat(MAT.leather, 0x4d3422); rohr(y0 + .12, y0 + .15, .004); Mesh['s' + n] = b.build();
  }
}

/* ---------- shaders ---------- */
const GN = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+.31);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float vn(vec2 p,vec2 per,float s){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per)+s*17.,b=mod(i+1.,per)+s*17.;return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fb(vec2 u,vec2 f,float s){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(u*f,f,s+float(i));f*=2.;a*=.5;}return r/.97;}
float fb1(vec2 u,float f,float s){return fb(u,vec2(f),s);}
vec4 vor(vec2 u,vec2 n,float s,float j){vec2 p=u*n,i=floor(p),f=p-i;float a=9.,b=9.;vec2 id=vec2(0.),o=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n)+s*13.;vec2 r=g+.5+j*(vec2(h1(c),h1(c+71.3))-.5)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=c;o=r;}else if(d<b)b=d;}return vec4(sqrt(a),sqrt(b),h1(id+5.7),h1(id+91.));}`;
const FS_GEN = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform int uL;
${GN}
/* Werkzeug: Steigungsrauschen, Grate, Körnung. Alles kachelt. */
vec2 g2(vec2 p){float a=h1(p)*6.2832;return vec2(cos(a),sin(a));}
float gn(vec2 p,vec2 per,float s){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per)+s*17.,b=mod(i+1.,per)+s*17.;return 1.45*mix(mix(dot(g2(a),f),dot(g2(vec2(b.x,a.y)),f-vec2(1.,0.)),u.x),mix(dot(g2(vec2(a.x,b.y)),f-vec2(0.,1.)),dot(g2(b),f-1.),u.x),u.y);}
float gf(vec2 u,vec2 f,float s){float a=.55,r=0.;for(int i=0;i<5;i++){r+=a*gn(u*f,f,s+float(i)*3.);f*=2.;a*=.52;}return r;}
float gs(vec2 u,vec2 f,float s){return .62*gn(u*f,f,s)+.38*gn(u*f*2.,f*2.,s+5.);}
float rid(vec2 u,vec2 f,float s){float a=.5,r=0.,w=1.;for(int i=0;i<5;i++){float v=1.-abs(gn(u*f,f,s+float(i)*3.));v*=v;r+=a*v*w;w=clamp(v*1.6,0.,1.);f*=2.;a*=.5;}return r;}
float korn(vec2 u,float n,float s){return h1(floor(fract(u)*n)+s*13.);}
vec3 vorO(vec2 u,vec2 n,float s,float j,out vec2 id,out vec2 of){vec2 p=u*n,i=floor(p),f=p-i;float a=9.,b=9.;id=vec2(0.);of=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n)+s*13.;vec2 r=g+.5+j*(vec2(h1(c),h1(c+71.3))-.5)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=c;of=r;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),h1(id+5.7));}
void main(){vec2 u=fract(vU);vec3 c=vec3(.5);float h=.5;float k1=korn(u,512.,1.)-.5,k2=korn(u,256.,2.)-.5,ko=k1*.6+k2*.4;
 if(uL==0){ // Wiese: dichte Halme in fünf Lagen, dazwischen Erde, Moos und Dürres
  float g=0.,id=0.,hl=0.;float cl=gf(u,vec2(5.),5.);for(int k=0;k<5;k++){float n=34.+float(k)*13.;vec2 p=u*n,c0=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=c0+vec2(x,y),m=mod(q,n)+float(k)*41.;float r1=h1(m),r2=h1(m+13.7),r3=h1(m+29.1);vec2 d=p-q-vec2(r1,r2);float an=r3*6.283;vec2 ax=vec2(cos(an),sin(an));float t=dot(d,ax),w=dot(d,vec2(-ax.y,ax.x))+t*t*(r1-.5)*.9;float tt=clamp(t*.62+.5,0.,1.);float br=.085*(1.-tt*.85);float s=smoothstep(br,br*.35,abs(w))*step(abs(t),.80);float hh=s*(.20+.50*tt+.07*float(k)+r2*.16);if(hh>g){g=hh;id=r1;hl=clamp(w/br*.5+.5,0.,1.)*.35+tt*.65;}}}
  float so=gf(u,vec2(22.),3.);h=.10+g*.75+cl*.08+so*.05;vec3 er=vec3(.33,.30,.235)*(.72+so*.5+ko*.25),ha=mix(mix(vec3(.37,.42,.27),vec3(.50,.52,.34),id),vec3(.60,.55,.38),step(.80,fract(id*7.3)));ha*=.62+.60*hl;c=mix(er,ha,smoothstep(.06,.42,g))*(.86+cl*.30);vec2 i1,o1;vec3 v=vorO(u,vec2(17.),7.,.95,i1,o1);float lf=smoothstep(.17,.12,length(o1*vec2(1.,1.+v.z)))*step(.88,v.z);c=mix(c,vec3(.44,.34,.25)*(.8+ko*.5),lf*.6);
 }else if(uL==1){ // Waldboden: Humus, Nadeln, Laub, Zweige
  float s=gf(u,vec2(6.),1.),f=gf(u,vec2(40.),2.);h=.28+s*.14+f*.10;c=vec3(.355,.315,.265)*(.80+s*.45+f*.45+ko*.30);
  for(int k=0;k<4;k++){float n=26.+float(k)*17.;vec2 p=u*n,cc=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=cc+vec2(x,y),m=mod(q,n)+float(k)*31.;float r1=h1(m),r2=h1(m+13.7),r3=h1(m+29.1);vec2 d=p-q-vec2(r1,r2);float an=r3*6.283,t=dot(d,vec2(cos(an),sin(an))),w=abs(dot(d,vec2(-sin(an),cos(an)))+t*t*(r1-.5)*.5);float e=smoothstep(.050,.022,w)*step(abs(t),.72)*step(.30,h1(m+61.));if(e>0.){vec3 nc=mix(vec3(.46,.37,.28),vec3(.34,.27,.21),r2);c=mix(c,nc*(.85+.3*r1),e*.85);h=mix(h,.40+float(k)*.05,e*.8);}}}
  for(int k=0;k<3;k++){float n=11.+float(k)*6.;vec2 p=u*n,cc=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=cc+vec2(x,y),m=mod(q,n)+float(k)*37.;float r1=h1(m),r2=h1(m+13.7),r3=h1(m+29.1),r4=h1(m+47.3);if(r4<.58)continue;vec2 d=p-q-vec2(r1,r2);d+=.05*vec2(gn(u*60.,vec2(60.),21.),gn(u*60.,vec2(60.),22.));float an=r3*6.283;float t=dot(d,vec2(cos(an),sin(an)))/.36,w=dot(d,vec2(-sin(an),cos(an)))/(.15+.05*r1);float e=1.-t*t-abs(w)*(1.+t*.35);if(e>0.){float rib=smoothstep(.0,.14,abs(w)),be=.5+.5*sin(t*3.+r1*6.);vec3 lc=mix(mix(vec3(.46,.35,.25),vec3(.36,.28,.22),r1),vec3(.50,.43,.28),step(.82,r2));c=lc*(.62+.30*smoothstep(0.,.4,e)+.16*be-.10*(1.-rib)+ko*.25);h=.44+float(k)*.07+e*.05+be*.06-.02*(1.-rib)+w*.06;}}}
 }else if(uL==2){ // Fels: gebrochene Flächen, Schichtung, Verwitterung; keine gezeichneten Risse
  vec2 w=u+.035*vec2(gf(u,vec2(4.),1.),gf(u,vec2(4.),2.));vec2 i1,o1,i2,o2;vec3 a=vorO(w,vec2(4.,6.),19.,.95,i1,o1),b=vorO(w+.01*vec2(gn(u*14.,vec2(14.),8.),gn(u*14.,vec2(14.),9.)),vec2(9.,13.),23.,.95,i2,o2);float t1=dot(o1,g2(i1+3.)),t2=dot(o2,g2(i2+5.));float r=rid(w,vec2(3.,5.),4.),f=gf(u,vec2(18.),5.),st=gf(w,vec2(1.,9.),12.);
  h=.42+t1*.30+t2*.17+(r-.45)*.30+f*.13+st*.10+ko*.045;float ks=smoothstep(0.,.10,a.y-a.x);h-=(1.-ks)*.10;vec3 g=mix(vec3(.49,.48,.465),vec3(.545,.50,.43),smoothstep(-.25,.35,gf(u,vec2(2.,4.),15.)));c=g*(.74+(h-.42)*.75+f*.22+ko*.20);c*=mix(.84,1.,ks);c=mix(c,vec3(.47,.40,.30),smoothstep(.12,.45,gf(w,vec2(3.,7.),31.))*.35);float li=smoothstep(.18,.34,gf(u,vec2(9.),9.)+ko*.15);c=mix(c,vec3(.55,.55,.47)*(.85+f*.3),li*.30);
 }else if(uL==3){ // Bruchsteinmauer: ungleiche Lagen, bestoßene Kanten, sandiger Mörtel fast bündig
  #define RJ(q) ((h1(vec2(mod(q,7.),51.))-.5)*.52)
  #define SJ(q) ((h1(vec2(mod(q,n),rr+60.))-.5)*.62)
  vec2 w=u+.010*vec2(gf(u,vec2(9.),1.),gf(u,vec2(9.),2.));float Y=w.y*7.,r=floor(Y);if(Y<r+RJ(r))r-=1.;else if(Y>r+1.+RJ(r+1.))r+=1.;float lo=r+RJ(r),hi=r+1.+RJ(r+1.),rr=mod(r,7.);float n=3.+floor(h1(vec2(rr,77.))*2.6),X=w.x*n+h1(vec2(rr,3.)),k0=floor(X);if(X<k0+SJ(k0))k0-=1.;else if(X>k0+1.+SJ(k0+1.))k0+=1.;float l0=k0+SJ(k0),l1=k0+1.+SJ(k0+1.),k=mod(k0,n);
  vec2 e=vec2(min(X-l0,l1-X)/n,min(Y-lo,hi-Y)/7.);float id=h1(vec2(k,rr+7.)),id2=h1(vec2(k+9.,rr)),id3=h1(vec2(k+21.,rr+3.));float rn=gf(u,vec2(14.),3.),fn=gf(u,vec2(44.),4.);float d=min(e.x,e.y)-length(max(.034-e,0.))*.55+rn*.0095+fn*.0060-.0010;float q=smoothstep(.0005,.0075,d),dm=smoothstep(.0,.040,d);
  vec2 an=vec2(cos(id*3.),sin(id*3.)),ru=vec2(dot(u,an),dot(u,vec2(-an.y,an.x)));float mei=gn(ru*vec2(110.,17.),vec2(1e4),6.);vec2 ip,op;vec3 pv=vorO(u,vec2(88.),7.,1.,ip,op);float pit=smoothstep(.12+.26*h1(ip+3.),.04,pv.x)*step(.72,pv.z)*smoothstep(-.35,.25,gf(u,vec2(7.),17.));vec2 ti=(vec2(id,id2)-.5)*vec2(X-l0-(l1-l0)*.5,Y-lo-(hi-lo)*.5);
  float sh=.50+(id3-.5)*.16+dm*.10+rn*.17+fn*.09+mei*.035-pit*.10+(ti.x+ti.y)*.22+ko*.05,mo=.37+rn*.10+fn*.10+ko*.12;h=mix(mo,sh,q);
  vec3 sc=id2<.40?vec3(.495,.486,.466):id2<.70?vec3(.512,.485,.436):id2<.93?vec3(.450,.444,.433):vec3(.500,.458,.394);sc*=.80+id*.34+rn*.34+fn*.22+ko*.20-pit*.22+mei*.05;sc=mix(sc,sc*vec3(.94,.99,1.05),smoothstep(-.1,.4,gs(u,vec2(6.),14.))*.6);vec3 mc=vec3(.475,.448,.392)*(.80+rn*.28+fn*.25+ko*.34);c=mix(mc,sc*mix(.80,1.,dm),q);
  c*=.93+.20*gf(u,vec2(3.,2.),41.);float ru2=smoothstep(.05,.55,gf(u,vec2(13.,1.),44.));c=mix(c,c*vec3(.76,.72,.67),ru2*.55);float ms=smoothstep(.16,.42,gf(u,vec2(5.),6.)+(1.-q)*.20-dm*.10);c=mix(c,vec3(.315,.330,.205)*(.75+fn*.7+ko*.5),ms*.55);h+=ms*.025;
 }else if(uL==4){ // Katzenkopfpflaster: rund getreten, Sand und Schmutz in den Fugen
  vec2 w=u+.012*vec2(gf(u,vec2(7.),1.),gf(u,vec2(7.),2.));vec2 i1,o1;vec3 v=vorO(w,vec2(10.),3.,.66,i1,o1);float e=v.y-v.x+gn(u*44.,vec2(44.),8.)*.035;float rn=gf(u,vec2(16.),3.),fn=gf(u,vec2(48.),4.),id2=h1(i1+91.),id3=h1(i1+33.);float s=smoothstep(.07,.20,e),dm=1.-pow(1.-clamp(e*1.25,0.,1.),2.4);vec2 ip,op;vec3 pv=vorO(u,vec2(84.),7.,1.,ip,op);float pit=smoothstep(.10+.24*h1(ip+3.),.04,pv.x)*step(.78,pv.z);
  float st=.36+dm*.34+(v.z-.5)*.12+dot(o1,g2(i1+3.))*.16+rn*.07+fn*.04-pit*.05+ko*.03,fu=.33+rn*.09+fn*.08+ko*.10;h=mix(fu,st,s);vec3 sc=id2<.4?vec3(.485,.480,.470):id2<.7?vec3(.500,.472,.425):vec3(.430,.432,.440);sc*=.72+v.z*.32+dm*.16+rn*.28+fn*.18+ko*.16-pit*.15;vec3 fc=vec3(.425,.390,.325)*(.78+rn*.4+fn*.3+ko*.4);vec2 ik,oq;vec3 kv=vorO(u,vec2(46.),29.,.95,ik,oq);float kq=(1.-s)*smoothstep(.36,.22,kv.x)*step(.6,kv.z);fc=mix(fc,vec3(.52,.49,.44)*(.8+kv.z*.3),kq*.7);h+=kq*.06;c=mix(fc,sc,s);float du=smoothstep(-.1,.5,gf(u,vec2(3.),23.));c=mix(c,vec3(.41,.375,.315)*(.85+rn*.4+ko*.3),du*.42*(1.-dm*.55));float ms=(1.-s)*smoothstep(.15,.4,gf(u,vec2(4.),27.));c=mix(c,vec3(.33,.35,.22)*(.8+fn*.6),ms*.55);
 }else if(uL==5||uL==6){ // Holz: gerade Faser, ausgegraut, feine Trockenrisse
  float n=uL==5?8.:2.;float k=floor(u.x*n),f=fract(u.x*n),id=h1(vec2(k,3.)),id2=h1(vec2(k,9.)),id3=h1(vec2(k,17.));vec2 g=vec2(u.x+id*.37,fract(u.y+id));float x=g.x;
  vec2 kp=vec2(f-(.3+.4*id2),(fract(g.y-id3+.5)-.5)*n*.62);float ka=length(kp*vec2(1.,.55)),kn=step(.45,id3)*exp(-ka*ka*150.);float wp=gs(vec2(u.x,g.y),vec2(n*1.,2.),1.)*.030/n*8.*.16+kn*.012*sign(kp.x+.001);float xx=u.x+wp;
  float f1=gn(vec2(xx*150.,g.y*3.),vec2(150.,3.),2.),f2=gn(vec2(xx*340.,g.y*7.),vec2(340.,7.),4.),f3=gn(vec2(xx*70.,g.y*2.),vec2(70.,2.),6.),ja=.5+.5*sin((xx*n*3.4+gs(vec2(u.x,g.y),vec2(n,1.),7.)*.9+id*7.)*6.283);
  float e=min(f,1.-f)/n*2.;float gap=smoothstep(.0015,.0085,e+f1*.0012),ru=smoothstep(.0,.030,e);float rs=smoothstep(.50,.66,gn(vec2(xx*84.,g.y*1.),vec2(84.,1.),11.)+f2*.10)*smoothstep(-.2,.3,gn(vec2(u.x*n*2.,g.y*4.),vec2(n*2.,4.),13.));
  h=(.56+(id-.5)*.10+f1*.075+f2*.055+f3*.06+ja*.025+ko*.03)*mix(.80,1.,ru)*mix(.35,1.,gap)-rs*.15;vec3 b=mix(vec3(.500,.440,.370),vec3(.455,.385,.310),id2);c=b*(.80+id*.26+f1*.17+f2*.15+f3*.14+(ja-.5)*.15+ko*.13);c=mix(c,vec3(.47,.46,.44)*(.86+f1*.24+f2*.18+f3*.12),.30+.25*smoothstep(-.2,.4,gf(u,vec2(3.,2.),8.)));c=mix(c,c*vec3(.55,.46,.38),clamp(kn*1.3-.12,0.,1.));c*=(1.-rs*.42)*mix(.42,1.,gap)*mix(.86,1.,ru);float nz=smoothstep(.1,.6,gf(u,vec2(9.,2.),19.));c*=1.-nz*.16;
  if(uL==5){vec2 q=vec2((abs(f-.5)-.26)/n*2.,fract(g.y*2.)-.05);float nl=smoothstep(.0065,.0045,length(q));c=mix(c,vec3(.27,.25,.235),nl);c*=1.-.25*smoothstep(.03,.0,abs(q.x))*smoothstep(.10,.0,abs(q.y+.05))*step(q.y,0.);h+=nl*.05;}
 }else if(uL==7){ // Biberschwanzziegel, wettergrau, bemoost, keiner wie der andere
  float R=8.,n=9.,r=floor(u.y*R),fy=fract(u.y*R),rn=gf(u,vec2(12.),3.),fn=gf(u,vec2(46.),4.);float ox=mod(r,2.)*.5,x=u.x*n+ox,k=mod(floor(x),n),f=fract(x),id=h1(vec2(k,r+3.)),id2=h1(vec2(k+31.,r));float yy=fy;f=clamp(f+(id2-.5)*.05*(fy-.5),0.,1.);float bt=.02+.23*(1.-sqrt(max(0.,1.-pow(abs(2.*f-1.)*.97,2.4))))+(id2-.5)*.09+fn*.018+step(.93,id)*.10*step(.5,f);float sh=1.;
  if(fy<bt){r=mod(r-1.+R,R);ox=mod(r,2.)*.5;x=u.x*n+ox;k=mod(floor(x),n);f=fract(x);id=h1(vec2(k,r+3.));id2=h1(vec2(k+31.,r));yy=fy+1.;sh=mix(.40,.92,smoothstep(.0,.16,bt-fy));}
  float e=min(f,1.-f);float fu=smoothstep(.008,.040,e+fn*.006);h=(.86-.46*yy+(id-.5)*.10+rn*.05+fn*.05+ko*.04-pow(abs(2.*f-1.),4.)*.07)*mix(.62,1.,fu);vec3 z=id2<.45?vec3(.520,.470,.430):id2<.78?vec3(.470,.430,.405):vec3(.540,.500,.440);z*=.74+id*.34+rn*.30+fn*.22+ko*.18;z=mix(z,z*vec3(.62,.62,.65),step(.86,id)*.75);z*=1.-.24*smoothstep(.45,.0,yy)*step(yy,1.);c=z*sh*mix(.50,1.,fu);
  vec2 il,ol;vec3 lv=vorO(u,vec2(30.),9.,1.,il,ol);float li=smoothstep(.36,.18,lv.x+fn*.10)*step(.66,lv.z)*smoothstep(-.15,.25,gf(u,vec2(3.),12.));c=mix(c,mix(vec3(.56,.55,.47),vec3(.53,.47,.30),step(.86,lv.z))*(.8+fn*.3),li*.42*sh);float ms=smoothstep(.10,.42,gf(u,vec2(4.,5.),8.)+smoothstep(.5,1.05,yy)*.16);c=mix(c,vec3(.35,.38,.22)*(.72+fn*.8+ko*.6)*sh,ms*.60);h+=ms*.05*(1.+fn);c*=.92+.22*gf(u,vec2(2.),25.);
 }else if(uL==8){ // Reetdach: durchgehend, grau und braun, kaum Stufen
  float r=u.y*4.,fy=fract(r);float wx=u.x+.012*gs(u,vec2(6.,5.),1.);float a=gn(vec2(wx*150.,u.y*7.),vec2(150.,7.),2.),b=gn(vec2(wx*330.,u.y*13.),vec2(330.,13.),4.),b2=gn(vec2(wx*60.,u.y*4.),vec2(60.,4.),6.);float ka=gn(vec2(u.x*40.,floor(r)),vec2(40.,4.),5.)*.09+gn(vec2(u.x*7.,floor(r)),vec2(7.,4.),15.)*.10+.12;float st=smoothstep(ka-.09,ka+.09,fy);h=.48-fy*.14+a*.16+b*.13+b2*.12+ko*.05-(1.-st)*.07;c=mix(vec3(.430,.395,.330),vec3(.535,.490,.400),smoothstep(-.6,.6,a*.6+b*.5))*(.84+b2*.24+ko*.16)*mix(.84,1.,st);c=mix(c,vec3(.44,.43,.41)*(.9+a*.2+b*.2),.35+.3*smoothstep(-.2,.4,gf(u,vec2(3.),7.)));float ms=smoothstep(.15,.45,gf(u,vec2(5.),9.));c=mix(c,vec3(.36,.39,.24)*(.8+a*.3+ko*.4),ms*.45);
 }else if(uL==9){ // Kalkputz: von Hand aufgezogen, fleckig, unten feucht; abgeplatzte Stellen zeigen groben Unterputz
  float a=gf(u,vec2(3.),1.),b=gf(u,vec2(26.),2.),d=gf(u,vec2(9.,6.),3.);vec2 w=u+.05*vec2(a,d);float ke=gn(vec2(dot(w,vec2(.8,.6))*34.,dot(w,vec2(-.6,.8))*9.),vec2(1e4),5.);h=.52+d*.11+b*.07+ke*.045+ko*.055;c=vec3(.520,.508,.482)*(.97+a*.13+d*.10+b*.08+ko*.10+ke*.02);
  float hr=1.-smoothstep(.0,.028,abs(gf(u+.02*vec2(b,d),vec2(3.),31.)));hr*=smoothstep(.05,.35,gf(u,vec2(2.),33.));c*=1.-hr*.24;h-=hr*.05;float pl=smoothstep(.36,.39,gf(u,vec2(3.),8.)+b*.05),pr=smoothstep(.31,.37,gf(u,vec2(3.),8.)+b*.05);vec3 un=vec3(.455,.415,.350)*(.86+b*.5+ko*.55);vec2 ik,oq;vec3 kv=vorO(u,vec2(70.),29.,1.,ik,oq);un=mix(un,vec3(.52,.49,.44),smoothstep(.34,.2,kv.x)*step(.72,kv.z)*.6);c=mix(c*mix(1.,1.05,pr),un,pl);h=mix(h,h-.13+ko*.07+b*.05,pl);
  float sl=smoothstep(.10,.60,gf(u,vec2(11.,1.),12.));c=mix(c,c*vec3(.83,.80,.75),sl*.55);c=mix(c,c*vec3(.90,.88,.82),smoothstep(0.,.5,a)*.5);
 }else if(uL==10){ // Rinde: Längsfurchen, dazwischen gebrochene Leisten
  vec2 w=u+vec2(.045*gf(u,vec2(3.,2.),1.)+.010*gn(u*vec2(16.,12.),vec2(16.,12.),2.),0.);float r1=abs(gn(w*vec2(9.,2.),vec2(9.,2.),3.)),r2=abs(gn(w*vec2(19.,4.),vec2(19.,4.),5.)),f=gf(u,vec2(46.,14.),4.),q=0.;{vec2 iq,oq;vec3 qv=vorO(w+vec2(0.,.02*gn(u*vec2(20.,6.),vec2(20.,6.),12.)),vec2(8.,9.),9.,1.,iq,oq);q=(qv.y-qv.x)*.6;}float le=smoothstep(.0,.26,r1)*.62+smoothstep(.0,.24,r2)*.38;float br=mix(1.,smoothstep(.0,.085,q),.42*smoothstep(.3,.8,le));h=.12+le*.62*br+f*.12+ko*.03;c=mix(vec3(.245,.215,.190),vec3(.495,.455,.405),smoothstep(.05,.95,le)*br)*(.86+f*.40+ko*.18);c=mix(c,vec3(.47,.47,.44)*(.8+f*.4),smoothstep(.0,.45,gf(u,vec2(4.,3.),14.))*.34*le);float ms=smoothstep(.12,.42,gf(u,vec2(4.),7.));c=mix(c,vec3(.33,.36,.215)*(.8+f*.6+ko*.4),ms*.42*(.35+.65*le));
 }else if(uL==11){ // Tuch: grobes Leinen mit ungleichen Fäden; Falten kommen aus dem Körper, nicht von hier
  vec2 g=u*64.+.35*vec2(gn(u*vec2(4.,40.),vec2(4.,40.),1.),gn(u*vec2(40.,4.),vec2(40.,4.),2.));float a=.5+.5*sin(g.x*6.2832),b=.5+.5*sin(g.y*6.2832),ov=step(.5,fract((floor(g.x)+floor(g.y))*.5));float th=mix(a*(.72+.5*h1(vec2(floor(g.x),3.))),b*(.72+.5*h1(vec2(floor(g.y),7.))),ov);float sl=gn(vec2(u.x*64.,u.y*6.),vec2(64.,6.),5.)*.5+gn(vec2(u.x*6.,u.y*64.),vec2(6.,64.),6.)*.5,f=gf(u,vec2(3.),8.);h=.40+th*.20+sl*.02+ko*.05;c=vec3(.50)*(.82+th*.20+sl*.05+f*.10+ko*.16);
 }else if(uL==12){ // Leder: feine Narben, Knicke, abgewetzt
  vec2 i1,o1,i2,o2;vec3 v=vorO(u,vec2(74.),1.,.95,i1,o1),v2=vorO(u+.03*vec2(gf(u,vec2(5.),4.),gf(u,vec2(5.),5.)),vec2(6.),2.,1.,i2,o2);float f=gf(u,vec2(5.),3.),g=gf(u,vec2(28.),6.),p=smoothstep(.0,.26,v.y-v.x),kn=1.-smoothstep(.0,.055,v2.y-v2.x);kn*=smoothstep(-.2,.3,g+f);h=.46+p*.075+f*.09+g*.06-kn*.07;c=vec3(.505,.490,.470)*(.82+p*.09+f*.22+g*.22+ko*.10-kn*.12);float ab=smoothstep(.10,.45,gf(u,vec2(9.),9.)+g*.2);c=mix(c,vec3(.62,.575,.51)*(.9+g*.2),ab*.30);
 }else if(uL==13){ // Stahl: gebürstet, zerkratzt, flache Beulen, Anlauf und Rost in den Ecken
  float f=gf(u,vec2(4.),1.),g=gf(u,vec2(22.),2.),bu=gn(vec2(u.x*6.,u.y*260.),vec2(6.,260.),3.)*.6+gn(vec2(u.x*10.,u.y*430.),vec2(10.,430.),4.)*.4;float s=0.;for(int k=0;k<4;k++){float q=float(k),an=.4+q*1.7;vec2 p=mat2(cos(an),sin(an),-sin(an),cos(an))*(u-.5);s+=smoothstep(.62,.80,gn(vec2(p.x*(4.+q),p.y*(150.+q*40.)),vec2(1e4),q*5.+6.))*smoothstep(.0,.4,gn(p*vec2(5.),vec2(1e4),q+31.));}
  h=.52+f*.12+g*.05+bu*.020-s*.045;c=vec3(.485)*(.93+f*.12+g*.10+bu*.07+s*.24+ko*.05);float ro=smoothstep(.22,.55,gf(u,vec2(5.),8.)+g*.30);c=mix(c,vec3(.36,.285,.225)*(.85+g*.5+ko*.4),ro*.42);h+=ro*g*.03;
 }else if(uL==14){ // Fell
  vec2 w=u+vec2(gf(u,vec2(5.),1.),0.)*.045;float a=gn(w*vec2(120.,12.),vec2(120.,12.),2.)*.5+.5,b=gn(w*vec2(240.,22.),vec2(240.,22.),3.)*.5+.5;h=a*.6+b*.4;c=vec3(.5)*(.50+a*.52+b*.36+ko*.10)*(.94+gf(u,vec2(5.),4.)*.22);
 }else if(uL==15){ // Haut: Poren, feine Linien, leichte Flecken
  vec2 i1,o1;vec3 v=vorO(u,vec2(58.),1.,.95,i1,o1);float f=gf(u,vec2(6.),2.),g=gf(u,vec2(30.),3.);h=.5+smoothstep(0.,.32,v.y-v.x)*.09+f*.05+g*.05;c=vec3(.5)*(.965+f*.10+g*.09+ko*.05);c=mix(c,vec3(.545,.455,.435),smoothstep(.0,.5,f)*.30);
 }else if(uL==16){ // Knochen
  float a=gf(u,vec2(10.,4.),1.),b=gf(u,vec2(30.),2.);float cr=1.-smoothstep(.0,.035,abs(gn(vec2(u.x*22.+a*2.,u.y*3.),vec2(22.,3.),3.)));cr*=smoothstep(-.1,.4,b+a);h=.52+a*.14+b*.12-cr*.10+ko*.04;c=vec3(.505,.480,.420)*(.92+a*.24+b*.24+ko*.14)*(1.-cr*.30);c=mix(c,vec3(.40,.34,.26),smoothstep(.1,.5,gf(u,vec2(4.),9.))*.45);
 }else{ // Weg: festgetretene Erde, Kies verschiedener Größe, Spuren
  float s=gf(u,vec2(4.),1.),f=gf(u,vec2(34.),2.),fe=smoothstep(-.05,.45,gf(u,vec2(3.),31.));h=.36+s*.12+f*.09+ko*.05-fe*.06;c=mix(vec3(.500,.445,.370),vec3(.420,.365,.300),fe)*(.86+s*.26+f*.30+ko*.26);
  for(int k=0;k<3;k++){float n=k==0?17.:k==1?31.:58.;vec2 i1,o1;vec3 v=vorO(u+.004*vec2(gn(u*50.,vec2(50.),11.),gn(u*50.,vec2(50.),12.)),vec2(n),3.+float(k),1.,i1,o1);float gr=.20+.22*h1(i1+17.),p=smoothstep(gr,gr*.55,v.x*(1.+.3*dot(normalize(o1+1e-4),g2(i1+5.))))*step(k==0?.80:k==1?.68:.55,v.z);if(p>0.){float dm=1.-pow(clamp(v.x/gr,0.,1.),2.);vec3 pc=mix(vec3(.500,.480,.450),mix(vec3(.420,.405,.390),vec3(.520,.465,.390),h1(i1+3.)),h1(i1+7.))*(.74+dm*.26+f*.3+ko*.18);c=mix(c,pc,p*.88);h=mix(h,.42+dm*.20-float(k)*.04,p);}}
 }
 o=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`;
const FS_NRM = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec3 uK;
float H(ivec2 p){ivec2 s=textureSize(uTex,0);return texelFetch(uTex,(p+s*2)&(s-1),0).a;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(uK.z>.5){o=vec4(texelFetch(uTex,p,0).rgb,H(p));return;}float l=H(p-ivec2(1,0)),r=H(p+ivec2(1,0)),d=H(p-ivec2(0,1)),u=H(p+ivec2(0,1)),h=H(p);float av=0.,z=float(textureSize(uTex,0).x)/512.;for(int i=0;i<8;i++){float a=float(i)*.785;av+=H(p+ivec2(vec2(cos(a),sin(a))*7.*z))+H(p+ivec2(vec2(cos(a+.4),sin(a+.4))*18.*z));}av/=16.;
 vec2 n=vec2(l-r,d-u)*uK.x;n/=sqrt(1.+dot(n,n));o=vec4(n*.5+.5,clamp(uK.y+(.5-h)*.35,.04,1.),clamp(1.-(av-h)*2.2,.25,1.));}`;
const FS_LEAF = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform int uL;
${GN}
float leaf(vec2 p,float l,float w){p.y/=l;float t=clamp(p.y,0.,1.);float e=w*sin(3.1416*pow(t,.8))*(1.-t*.25);return (p.y<0.||p.y>1.)?-1.:(e-abs(p.x))/w;}
void main(){vec2 u=vU*2.-1.;vec3 c=uL==1?vec3(.38,.42,.34):vec3(.44,.46,.36);float a=0.;int N=uL==1?0:uL==2?0:uL==3?150:128;
 if(uL==0||uL==3)for(int i=0;i<9;i++){float q=float(i);float an=q*.698+h1(vec2(q,41.))*.6;vec2 d=vec2(cos(an),sin(an));float t=dot(u,d),n=abs(dot(u,vec2(-d.y,d.x))+sin(t*5.+q)*.045);float L=.55+.3*h1(vec2(q,43.));if(t>0.&&t<L&&n<.017*(1.15-t/L)){c=vec3(.33,.28,.23)*(.8+.4*t);a=1.;}}
 for(int i=0;i<N;i++){float q=float(i);vec2 r=vec2(h1(vec2(q,1.)),h1(vec2(q,2.)));float an=r.x*6.283,rd=sqrt(r.y)*.74;vec2 ct=vec2(cos(an),sin(an))*rd;float d=an+(h1(vec2(q,3.))-.5)*2.2;vec2 p=u-ct;float s=sin(d),k=cos(d);p=vec2(p.x*s-p.y*k,p.x*k+p.y*s);float l=(uL==3?.145:.205)*(.65+.7*h1(vec2(q,4.)));p.x+=sin(p.y/l*3.)*l*.06*(h1(vec2(q,8.))-.5)*4.;float lo=uL==3?0.:.055*sin(p.y/l*22.)*smoothstep(0.,.3,p.y/l);float f=leaf(p,l,l*((uL==3?.34:.31)+lo));if(f>0.){float sh=.55+.65*(q/float(N));float v=smoothstep(.0,.13,abs(p.x)/l*3.);float sv=smoothstep(.0,.10,abs(fract((p.y/l+abs(p.x)/l*.9)*6.)-.5));vec3 lc=mix(vec3(.38,.41,.32),vec3(.55,.565,.42),h1(vec2(q,5.)));lc=mix(lc,vec3(.56,.47,.33),step(.90,h1(vec2(q,6.)))*.8);c=lc*sh*mix(1.14,1.,v)*mix(.90,1.,sv)*(.78+.30*f)*(.92+.16*step(0.,p.x));a=1.;}}
 if(uL==1){ // Fichtenzweig: Stiel entlang y
  float y=vU.y;float st=smoothstep(.020,.012,abs(u.x)*(.5+y));if(st>0.){c=vec3(.36,.29,.22);a=st;}for(int k=0;k<7;k++){float q=float(k);float y0=.06+q*.125;for(int s=0;s<2;s++){float sg=s==0?1.:-1.;vec2 p=vec2(u.x*sg,(vU.y-y0)*2.);float L=.86*(1.-y0*.72)*(.85+.3*h1(vec2(q,sg+3.)));vec2 d=normalize(vec2(.80,.60+.1*h1(vec2(q,9.))));float t=dot(p,d),n=dot(p,vec2(-d.y,d.x));if(t>0.&&t<L){float nd=abs(fract(t*38.+n*sign(n)*12.)-.5)*2.;float w=.115*(1.-t/L*.55)*(.75+.35*h1(vec2(floor(t*38.),q+sg*5.)));float m=step(abs(n),w)*step(.28,nd);if(abs(n)<.010)m=1.;if(m>0.){a=1.;c=mix(vec3(.30,.35,.27),vec3(.55,.62,.46),clamp(abs(n)/w*.6+t/L*.5,0.,1.))*(.75+.4*h1(vec2(floor(t*38.),q)));}}}}}
 if(uL==2){ // Farn
  float y=vU.y,x=u.x;float st=smoothstep(.02,.012,abs(x));if(st>0.){a=st;c=vec3(.42,.44,.26);}for(int s=0;s<2;s++){float sg=s==0?1.:-1.;vec2 p=vec2(x*sg,y);float k=floor((p.y-p.x*.22)*17.);float yc=(k+.5)/17.+p.x*.22;float L=.92*sin(3.14*pow(clamp(k/17.,0.,1.),.62))*(1.-k/17.*.25);float w=.026*(1.-p.x/max(L,.01)*.8)*(.8+.35*sin(p.x*70.));if(p.x>0.&&p.x<L&&abs(p.y-yc)<w){a=1.;c=mix(vec3(.38,.42,.26),vec3(.60,.64,.40),p.x/L)*(.8+.3*h1(vec2(k,sg+2.)));}}}
 {vec2 q=min(vU,1.-vU);a*=smoothstep(.006,.022,q.x)*smoothstep(.004,.022,vU.y<.5?q.y+.02:q.y);}
 o=vec4(c,a);}`;
const SKY_FN = `
uniform vec3 uSunDir,uSunCol,uZen,uHor,uMoonDir;uniform float uNight;
vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.5));float s=max(dot(d,uNight>.5?uMoonDir:uSunDir),0.);
 c+=uSunCol*(pow(s,6.)*.14*(1.-h*.7)+pow(s,48.)*.22+pow(s,400.)*.5);return c;}`;
const CLOUD_FN = `
uniform float uCloud;
vec4 clouds(vec3 d,vec3 sky,float t){if(d.y<.015)return vec4(0.);vec2 q=d.xz/(d.y+.10);vec3 L=uNight>.5?uMoonDir:uSunDir;vec2 l=L.xz/(L.y+.35)*.10;float cv=mix(.60,.33,uCloud);
 #define CD(p) (texture(uTex,(p)*.032+t*.0010).r*.62+texture(uTex,(p)*.105-t*.0014+.3).r*.27+texture(uTex,(p)*.31+t*.002).g*.13)
 float a=CD(q);float den=smoothstep(cv,cv+.26,a);float sh=0.;for(int i=1;i<4;i++)sh+=smoothstep(cv,cv+.3,CD(q+l*float(i)));sh/=3.;float lit=exp(-sh*2.1)*(1.-den*.35);float s=max(dot(d,L),0.);
 vec3 c=mix(uHor*.62+uZen*.55,uHor*.9+uZen*.25,.5)*(1.0-.52*den*(1.-uNight*.4))+uSunCol*lit*(.46+pow(s,8.)*1.5*(1.-den*.6));c=mix(c,sky,smoothstep(.16,.02,d.y)*.8);
 return vec4(c,den*smoothstep(.015,.13,d.y)*.95);}`;
const VS_MAIN = `#version 300 es
//DEF
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;
layout(location=3) in vec3 iX;layout(location=4) in vec3 iY;layout(location=5) in vec3 iZ;layout(location=6) in vec3 iT;layout(location=7) in vec4 iC;layout(location=8) in vec2 aU;
#ifdef SKIN
layout(location=9) in vec4 aB;layout(location=10) in vec4 aW;uniform vec4 uB[216];uniform vec3 uHu,uHa;
#ifdef FUR
uniform vec4 uFur;out float vSh;
#endif
#ifdef HULL
uniform float uHull;
#endif

#endif
uniform mat4 uVP;uniform float uT,uWind,uGrass;uniform vec3 uEye,uPl,uKr;uniform vec4 uWel;
out vec3 vW,vN,vC,vO,vON;out vec2 vU;out float vM;out float vF;out float vKr;
void main(){vec3 p=aP;float fade=1.;vKr=1.;
#ifdef SKIN
 float ws=dot(aW,vec4(1.));vec4 r0=vec4(0.),r1=vec4(0.),r2=vec4(0.);for(int i=0;i<4;i++){int b=int(aB[i]+.5)*3;float w=aW[i]/ws;r0+=uB[b]*w;r1+=uB[b+1]*w;r2+=uB[b+2]*w;}
 vec4 q=vec4(p,1.);vec3 n=normalize(vec3(dot(r0.xyz,aN.xyz),dot(r1.xyz,aN.xyz),dot(r2.xyz,aN.xyz)));vec3 w=vec3(dot(r0,q),dot(r1,q),dot(r2,q));if(aN.w>.004){vec4 z=uB[80];float fl=sin(uT*2.3+aP.x*9.+aP.y*5.)*.5+sin(uT*3.7+aP.z*11.)*.5;w+=aN.w*(z.xyz*(1.-.8*max(0.,-dot(n.xz,z.xz)/max(length(z.xz),.02)))+vec3(fl*.012,0.,fl*.010)*z.w*(1.+uWind));}
 if(uB[79].w>.5){/* nichts liegt unter dem Boden */float gr=dot(uB[79].xyz,vec3(w.xz,1.)),li=gr+.014-w.y;if(li>0.){w.y=gr+.014-min(li,.7)*.016;n=normalize(n+vec3(0.,min(1.6,li*14.),0.));}}
#ifdef FUR
 vSh=float(gl_InstanceID+1)/uFur.x;float fl=abs(aC.a*255.-17.)<.5||abs(aC.a*255.-27.)<.5?1.:0.;w+=(n*uFur.y+vec3(0.,-.45,0.)*uFur.y*vSh)*vSh*fl*(aC.a*255.>20.?min(ws,1.):1.);if(fl<.5)w=vec3(1e5);
#endif
#ifdef HULL
 {float hd=distance(uEye,w);w+=n*uHull*clamp(.004+hd*.0021,.005,.036);}
#endif

 vN=n;
#else
 if(uGrass>0.){float d=distance(iT.xz,uEye.xz);fade=1.-smoothstep(uGrass*.6,uGrass,d);p*=vec3(fade>0.?1.:0.,fade,fade>0.?1.:0.);}
 vec3 w=iX*p.x+iY*p.y+iZ*p.z+iT;
 if(aN.w>.001){float s=aN.w*uWind;float ph=iT.x*.3+iT.z*.27+w.x*.15;float gu=.6+.6*sin(uT*.5+iT.x*.05+iT.z*.04);
  w.x+=s*gu*(sin(uT*1.6+ph)*.5+sin(uT*3.1+ph*2.3)*.22+.35);w.z+=s*gu*(cos(uT*1.3+ph)*.35+sin(uT*4.3+w.y*2.)*.12);
  if(uGrass>0.){vec2 q=w.xz-uPl.xz;float d=length(q);w.xz+=q/max(d,.1)*smoothstep(.9,.1,d)*aN.w*1.4;w.y-=smoothstep(.9,.1,d)*aN.w*.5;if(uWel.w>0.){vec2 k=w.xz-uWel.xy;float e=length(k),z=max(smoothstep(2.6,.2,abs(e-uWel.z)),smoothstep(uWel.z,uWel.z*.55,e)*.72)*uWel.w;w.xz+=k/max(e,.1)*z*aN.w*1.5;w.y-=z*aN.w*.62;}}}
 vN=normalize(iX*aN.x/dot(iX,iX)+iY*aN.y/dot(iY,iY)+iZ*aN.z/dot(iZ,iZ));
 /* Steht eine Krone der Kamera oder dem Blick auf den Helden im Weg, verschwindet sie als Ganzes. So schaut man nie in einen halben Baum hinein. uKr: Mitte der Krone, Breite, Höhe */
 if(uKr.y>0.){vec3 s=vec3(length(iX),length(iY),length(iZ)),K=1./(s*uKr.yzy),ce=iT+vec3(0.,s.y*uKr.x,0.),a=(uEye-ce)*K,ab=(uPl+vec3(0.,1.3,0.)-ce)*K-a;vKr=smoothstep(.96,1.30,length(a+ab*clamp(-dot(a,ab)/max(dot(ab,ab),1e-4),0.,1.)));}
#endif
 vW=w;vO=aP*vec3(length(iX),length(iY),length(iZ));vON=aN.xyz;vU=aU/256.;
 vC=aC.rgb*iC.rgb;
#ifdef SKIN
 vKr=aC.g>.99&&aC.b>.99?2.:1.;if(aC.r>.99&&aC.g<.003)vKr=aC.b>.9?4.:aC.b>.3?5.:3.;/* 2 Stoff, 3 Haut, 4 Haar, 5 Auge */
 if(aC.r>.99&&aC.g<.003)vC=aC.b>.5?uHa:uHu;else if(aC.g>.003&&aC.g<.0055&&aC.b<.001)vC=uHu*aC.r;
#endif
 float im=floor(iC.a);vF=(iC.a-im)*1.02;vM=im>.5?im:floor(aC.a*255.+.5);gl_Position=uVP*vec4(w,1.);}`;
const NIX3 = new Float32Array(3);
const FS_MAIN = `#version 300 es
//DEF
precision highp float;precision highp int;precision mediump sampler2DArray;precision highp sampler2DArrayShadow;
in vec3 vW,vN,vC,vO,vON;in vec2 vU;in float vM;in float vF;in float vKr;out vec4 o;
#ifdef FUR
in float vSh;uniform vec4 uFur;
#endif
#ifdef SKIN
uniform float uFa[18];uniform vec4 uFx,uBl,uAd[3];uniform sampler2D uDa,uHr,uKa,uKb,uGe;uniform float uGz;
#else
uniform sampler2D uDe;
#endif
uniform int uTaps;uniform sampler2D uTex;uniform sampler2DArray uA,uNr,uLeaf;uniform sampler2DArrayShadow uShadow;uniform samplerCube uEnv;uniform mat4 uSM,uSM2;
uniform vec3 uEye,uAmbU,uAmbD;uniform float uFog,uT,uShOn,uIndoor,uWet,uMist;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform int uLN;
precision highp sampler2DShadow;uniform highp sampler2DArray uShT;uniform highp sampler2DShadow uLS;uniform highp sampler2D uLT;uniform vec4 uLk[2];uniform vec4 uHA[2],uHB[2],uHC[2];uniform int uHN;uniform float uExp,uMb;
${SKY_FN}
const int LY[20]=int[20](11,0,3,5,7,0,13,11,0,15,9,2,8,12,11,16,10,14,4,6);
const float TL[20]=float[20](4.,.25,.34722,.5,.5,1.,1.,5.,1.,4.,.25,.25,.5,2.,1.,2.,1.,2.,.38,1.);
float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.31);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
vec3 vnd(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);float a=h2(i),b=h2(i+vec2(1.,0.)),c=h2(i+vec2(0.,1.)),e=h2(i+1.);return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y,d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
uniform mat4 uSMm;uniform float uSMk;
uniform float uCloud;float cld(vec3 w){if(uNight>.5)return 1.;vec2 q=(w.xz-uSunDir.xz/max(uSunDir.y,.2)*w.y)*.0016+vec2(uT*.0021,uT*.0013);float n=texture(uTex,q).r*.65+texture(uTex,q*3.1+.4).g*.35;return mix(1.,mix(.36,1.,smoothstep(.40,.60,n)),clamp(.35+uCloud*.9,0.,.9)*(1.-smoothstep(.75,1.,uCloud)*.6));}
/* acht Proben auf einer Scheibe, je Bildpunkt gedreht; die vier Punkte eines Quadrats teilen sich danach ihr Ergebnis (vier), das nimmt das Korn */
const vec2 VD[8]=vec2[8](vec2(.25,0.),vec2(-.3193,.2925),vec2(.0489,-.5569),vec2(.4024,.5249),vec2(-.7385,-.1306),vec2(.6997,-.4450),vec2(-.2344,.8706),vec2(-.4463,-.8593));
/* Drehung der Scheibe: Die vier Punkte eines Quadrats stehen genau um Vierteldrehungen versetzt, benachbarte Quadrate um Sechzehntel. Gemittelt ergibt das viermal so viele Proben und kein Muster */
float dreh(){ivec2 p=ivec2(gl_FragCoord.xy);int a=(p.x&1)^(p.y&1),c=((p.x>>1)&1)^((p.y>>1)&1);return(float(a*2+(p.y&1))*.25+float(c*2+((p.y>>1)&1))*.0625)*6.283185;}
vec2 vier(vec2 v){vec2 s=1.-2.*mod(floor(gl_FragCoord.xy),2.);v+=dFdx(v)*.5*s.x;return v+dFdy(v)*.5*s.y;}
/* Neigung der Fläche in der Schattenkarte: Damit braucht es kaum Abstand, und unter Schuhen bleibt kein heller Spalt. k = (Breite/Tiefe) zum Quadrat */
vec2 neig(mat4 M,vec3 N,float k){vec3 a=mat3(M)*N;return clamp(k*a.xy/max(-a.z,3e-4),-.6,.6);}
#ifdef SKIN
const float AB=.020;
#else
const float AB=.003;
#endif
float sh(vec3 N,vec3 L){if(uShOn<.5)return 1.;float nl=clamp(dot(N,L),0.,1.),sl=sqrt(1.-nl*nl),jt=ign(gl_FragCoord.xy+3.7),w=dreh(),r=0.;vec2 cs=vec2(cos(w),sin(w));mat2 D=mat2(cs,-cs.y,cs.x);float nt=float(uTaps),st=sqrt(8./nt);
 vec3 P=vW+N*(AB+.012*sl)+L*AB,p=(uSM*vec4(P,1.)).xyz*.5+.5;vec2 e=abs(p.xy-.5);float m=max(e.x,e.y);
 if(m<mix(.44,.485,jt)){vec2 g=neig(uSM,N,.003837);float b=.000022+(abs(g.x)+abs(g.y))*.0003,z=0.,n=0.;
  /* Wie weit ist das Hindernis weg? */ for(int i=0;i<4;i++){vec2 q=D*VD[i*2+1]*.0046;float t=texture(uShT,vec3(p.xy+q,0.)).r;if(t<p.z+dot(q,g)-b){z+=t;n+=1.;}}
  if(n<.5)return 1.;float R=clamp((p.z-z/n)*987.,1.1,9.5)/2048.;for(int i=0;i<uTaps;i++){vec2 q=D*VD[i]*st*R;r+=texture(uShadow,vec4(p.xy+q,0.,p.z+dot(q,g)-b));}return r/nt;}
 P=vW+N*(.02+.05*sl)+L*AB;p=(uSMm*vec4(P,1.)).xyz*.5+.5;e=abs(p.xy-.5);m=max(e.x,e.y);
 if(m<mix(.45,.485,jt)){vec2 g=neig(uSMm,N,uSMk);float b=.00005+(abs(g.x)+abs(g.y))*.0004;for(int i=0;i<uTaps;i++){vec2 q=D*VD[i]*st*(1.7/2048.);r+=texture(uShadow,vec4(p.xy+q,1.,p.z+dot(q,g)-b));}return r/nt;}
 P=vW+N*(.12+.25*(1.-nl));p=(uSM2*vec4(P,1.)).xyz*.5+.5;e=abs(p.xy-.5);m=max(e.x,e.y);if(m>.49)return 1.;for(int i=0;i<4;i++)r+=texture(uShadow,vec4(p.xy+D*VD[i*2]*(1.4/2048.),2.,p.z-.0006));return mix(r*.25,1.,smoothstep(.40,.49,m));}
#ifndef LEAF
/* Fackelschatten: sechs Ansichten rund um das Licht in einer Karte (licht.js). uLk: Nummer des Lichts, Stärke, zwei Werte der Tiefe */
float fk(int j,vec3 N){vec4 K=uLk[j];vec4 l=uLP[int(K.x+.5)];vec3 d=vW-l.xyz;float q=length(d);if(q>l.w||q<.12)return 1.;float nl=clamp(-dot(N,d)/q,0.,1.);d+=N*(AB+.012+.010*q*sqrt(1.-nl*nl));vec3 a=abs(d);float m,f;vec2 u;
 if(a.x>=a.y&&a.x>=a.z){m=a.x;f=d.x>0.?0.:1.;u=vec2(d.x>0.?-d.z:d.z,d.y);}else if(a.y>=a.z){m=a.y;f=d.y>0.?2.:3.;u=vec2(d.x,d.y>0.?-d.z:d.z);}else{m=a.z;f=d.z>0.?4.:5.;u=vec2(d.z>0.?d.x:-d.x,d.y);}
 u=u/m*.45020+.5;m-=.016+.007*m;float z=K.z+K.w/m;vec2 at=vec2(mod(f,3.),floor(f/3.)+2.*float(j)),px=vec2(1./1536.,1./2048.);u=(u+at)*vec2(1./3.,.25);float w=dreh(),zb=0.,n=0.,r=0.;vec2 cs=vec2(cos(w),sin(w));mat2 D=mat2(cs,-cs.y,cs.x);
 for(int i=0;i<4;i++){float t=texture(uLT,u+D*VD[i*2+1]*px*9.).r;if(t<z){zb+=K.w/(t-K.z);n+=1.;}}if(n<.5)return 1.;zb/=n;float R=clamp(11.*(m-zb)/max(zb*m,.05),1.2,11.);
 for(int i=0;i<uTaps;i++)r+=texture(uLS,vec3(u+D*VD[i]*px*R*sqrt(8./float(uTaps)),z));return r/float(uTaps);}
#endif
/* Steht der Punkt in einem Haus? x: drinnen, y: Tageslicht durch die Tür */
vec2 innen(vec3 p){vec2 r=vec2(0.);for(int i=0;i<2;i++){if(i>=uHN)break;vec2 d=p.xz-uHA[i].xy,q=vec2(d.x*uHA[i].z-d.y*uHA[i].w,d.x*uHA[i].w+d.y*uHA[i].z),e=uHB[i].xy-abs(q);float k=smoothstep(-.02,.10,min(e.x,e.y))*step(p.y,uHB[i].w)*step(uHB[i].z,p.y);if(k>0.){vec3 t=vec3(q.x-uHC[i].x,p.y-uHB[i].z-1.2,q.y-uHB[i].y);r=vec2(k,uHC[i].y/(1.+dot(t,t)*.30));}}return r;}
/* Haut: Licht dringt ein, Rot am tiefsten. Der Übergang zum Schatten wird weich und rötlich */
vec3 hw(float n){vec3 w=vec3(.46,.30,.23),k=clamp((vec3(n)+w)/(1.+w),0.,1.);return k*k;}
float sq(float x){return x*x;}
vec3 nz(vec3 v){float l=dot(v,v);return l>1e-14?v*inversesqrt(l):vec3(0.,1.,0.);}
vec3 nmap(vec3 N,vec2 uv,vec2 n){vec3 a=dFdx(vW),b=dFdy(vW);vec2 c=dFdx(uv),d=dFdy(uv);vec3 p=cross(b,N),q=cross(N,a);vec3 T=p*c.x+q*d.x,B=p*c.y+q*d.y;float m=max(dot(T,T),dot(B,B));if(m<1e-28)return N;float i=inversesqrt(m);return normalize(T*i*n.x+B*i*n.y+N*sqrt(max(.05,1.-dot(n,n))));}
void main(){
 vec3 N=nz(vN);int m=int(vM+.5);if(m!=5&&!gl_FrontFacing)N=-N;vec3 tint=vC*vC;float dist=distance(uEye,vW);vec3 V=(uEye-vW)/dist;
 vec3 c=tint;float rough=.8,metal=0.,ao=1.,trans=0.,alpha=1.;vec3 em=vec3(0.);vec4 A,B;float hk=0.,au=0.;/* Haut, Auge */
#ifdef TERR
 {vec2 g=vW.xz;vec4 mc=texture(uTex,g*.0117),m2=texture(uTex,g*.071);float rd=clamp(vU.x,0.,1.),fr=clamp(vU.y,0.,1.);float st=smoothstep(.80,.60,N.y+(m2.r-.5)*.22);
  float mb=exp2(uMb*.8);vec2 gx=dFdx(g)*mb,gy=dFdy(g)*mb;vec4 a0=vec4(.5),a1=vec4(.5),a2=vec4(.5),f0=vec4(.5);bool b0=(1.-fr)*(1.-rd)>.02,b1=fr*(1.-rd)>.02,b2=rd>.02;if(b0){a0=textureGrad(uA,vec3(g*.31,0.),gx*.31,gy*.31);f0=textureGrad(uA,vec3(g*.083,0.),gx*.083,gy*.083);}if(b1)a1=textureGrad(uA,vec3(g*.27+.37,1.),gx*.27,gy*.27);if(b2){a2=textureGrad(uA,vec3(g*.36,17.),gx*.36,gy*.36);float mk=smoothstep(.45,.55,texture(uTex,g*.047+.3).r);a2=mix(a2,textureGrad(uA,vec3(vec2(g.y,-g.x)*.21+.31,17.),vec2(gx.y,-gx.x)*.21,vec2(gy.y,-gy.x)*.21),mk);}
  float w0=(1.-fr)*(1.-rd),w1=fr*(1.-rd),w2=rd;w0*=.25+a0.a;w1*=.25+a1.a;w2=w2*(.35+a2.a);float mx=max(w0,max(w1,w2))-.16;w0=max(w0-mx,0.);w1=max(w1-mx,0.);w2=max(w2-mx,0.);float s=w0+w1+w2;w0/=s;w1/=s;w2/=s;
  vec3 t=(mix(a0.rgb,f0.rgb,.35)*w0+a1.rgb*w1+a2.rgb*w2)*2.;float dk=1.-smoothstep(4.,13.,dist);if(uTaps>3&&dk>0.){float dl=w2>.5?17.:w1>.5?1.:0.;vec4 dt=textureGrad(uA,vec3(g.yx*1.37,dl),gx.yx*1.37,gy.yx*1.37);t*=mix(1.,.45+dot(dt.rgb,vec3(.37))*1.0,dk*.75);}c=tint*t*t*(.62+mc.r*.72)*mix(vec3(1.),vec3(1.16,1.02,.78),smoothstep(.45,.75,m2.g));
  B=vec4(.5,.5,.93,1.)*(1.-(b0?w0:0.)-(b1?w1:0.)-(b2?w2:0.));if(b0)B+=textureGrad(uNr,vec3(g*.31,0.),gx*.31,gy*.31)*w0;if(b1)B+=textureGrad(uNr,vec3(g*.27+.37,1.),gx*.27,gy*.27)*w1;if(b2)B+=textureGrad(uNr,vec3(g*.36,17.),gx*.36,gy*.36)*w2;vec2 n=(B.xy*2.-1.);rough=B.z;ao=B.w;vec3 N0=N;float nk=1.-smoothstep(30.,110.,dist)*.7;N=normalize(N+vec3(n.x,0.,n.y)*nk);
  vec3 px=dFdx(vW)*.17,py=dFdy(vW)*.17;vec2 hx=vec2(px.x+px.z,px.y)*.206,hy=vec2(py.x+py.z,py.y)*.206;if(st>0.){vec3 q=vW*.17;vec3 w=abs(N0);w=pow(w,vec3(4.));w/=w.x+w.y+w.z;vec4 x=textureGrad(uA,vec3(q.zy,2.),px.zy,py.zy),z=textureGrad(uA,vec3(q.xy,2.),px.xy,py.xy),y=textureGrad(uA,vec3(q.xz,2.),px.xz,py.xz),bg=textureGrad(uA,vec3(vec2(vW.x+vW.z,vW.y)*.035,2.),hx,hy);vec3 rk=(x.rgb*w.x+z.rgb*w.z+y.rgb*w.y);rk=mix(rk,bg.rgb,.4)*2.;float sg=texture(uTex,vec2((vW.x+vW.z)*.0075,vW.y*.021)).r,sl=texture(uTex,vec2((vW.x-vW.z)*.021,vW.y*.006)).g;vec3 rc=mix(vec3(.17,.165,.165),vec3(.25,.215,.175),sl)*rk*rk*(.35+smoothstep(.30,.70,sg)*.75+mc.r*.35);vec4 nx=textureGrad(uNr,vec3(q.zy,2.),px.zy,py.zy),nz=textureGrad(uNr,vec3(q.xy,2.),px.xy,py.xy);vec3 rn=normalize(N0+vec3(0.,(nx.y*2.-1.),(nx.x*2.-1.))*w.x*1.1+vec3((nz.x*2.-1.),(nz.y*2.-1.),0.)*w.z*1.1);float hh=x.a*w.x+z.a*w.z+y.a*w.y;float k=smoothstep(.25,.75,st+(hh-.5)*.7);c=mix(c,rc,k);N=normalize(mix(N,rn,k));rough=mix(rough,.78,k);ao=mix(ao,mix(nx.w,nz.w,w.z),k);
   float sn=smoothstep(43.,58.,vW.y+(mc.g-.5)*26.)*smoothstep(.55,.72,N0.y+(hh-.5)*.3);c=mix(c,vec3(.72,.76,.82),sn);rough=mix(rough,.5,sn);}
  float shr=1.-smoothstep(.15,1.1,vW.y);c*=1.-shr*.45;rough=mix(rough,.35,shr*.7);c*=1.-uWet*.35;rough=mix(rough,.30,uWet*.75*(1.-B.w*.3));if(uWet>.2&&N0.y>.93){float pq=m2.r*.55+mc.g*.45+rd*.10+(1.-B.w)*.18,pu=smoothstep(.70,.80,pq+uWet*.17)*smoothstep(.93,.985,N0.y)*(1.-smoothstep(25.,60.,dist));if(pu>0.){rough=mix(rough,.06,pu);c*=1.-pu*.55;N=normalize(mix(N,vec3(0.,1.,0.),pu*.94));ao=mix(ao,1.,pu*.7);}}
 }
#else
#ifdef SKIN
 if(m==20||m==21){ // Haut und Augen nach Bild: Farbe aus dem Atlas, Poren aus der Hautfläche
  vec2 q=vU*.01,gn=vec2(0.);vec4 T=texture(uDa,q);if(uGz>.5){/* eigenes großes Bild für das Gesicht (Deckkraft: Höhe der Haut) und die Augen, siehe Werkstatt gesicht.py */
   if(m==21)T=texture(uGe,(vec2(q.x*2048.,q.y*2048.-834.)*1.84211+vec2(0.,1698.))/2048.);else{vec2 g=vec2((q.x-.30)/.40,(q.y*2.-.32)/.66),e=min(g,1.-g),h=vec2(g.x,g.y*.825195);float r=smoothstep(.004,.07,min(e.x,e.y));vec4 F=texture(uGe,h);float kb=(1.-smoothstep(1.4,5.,dist))*r;if(r>0.)T.rgb=mix(T.rgb,F.rgb,r);if(kb>0.)gn=vec2(F.a-texture(uGe,h+vec2(7e-4,0.)).a,F.a-texture(uGe,h+vec2(0.,7e-4)).a)*kb*2.6;}}
  c=T.rgb*tint;if(m==20)c*=vec3(.640,.592,.548);if(m==21){au=1.;rough=.10;ao=.62;c*=.34+.30*smoothstep(1.6425,1.6330,vO.y);N=nz(vN);}
  else{float k=1.-smoothstep(2.5,8.,dist),hl=smoothstep(.30,.06,dot(T.rgb,vec3(.34)));trans=.17*hl;hk=1.-hl;rough=mix(.47,.74,hl);N=nmap(N,q,(texture(uHr,q).xy*2.-1.)*1.05+gn);if(k>0.){vec2 u=q*44.;vec4 d=texture(uA,vec3(u,15.)),e=texture(uNr,vec3(u,15.));vec3 t=d.rgb*2.;c*=mix(vec3(1.),t*t,k*.55);N=nmap(N,u,(e.xy*2.-1.)*.30*k);rough=clamp(rough+(e.z-.55)*.4*k,.2,1.);}}
 }else
#endif
 if(m==5){trans=.62;rough=.62;
#ifdef LEAF
 if(vU.x>-.5){vec2 dx_=dFdx(vU),dy_=dFdy(vU);float ly=floor((vU.x+.5)*.5);vec2 uv=vec2(vU.x-2.*ly,vU.y);if(uv.x<.002||uv.x>.998||uv.y>.998)discard;{float nd=vKr<.995?vKr:smoothstep(.35,1.1,distance(uEye,vW));if(nd<.995&&ign(gl_FragCoord.xy)>nd)discard;}vec4 L=textureGrad(uLeaf,vec3(uv,ly),dx_,dy_);float lod=min(4.5,max(0.,log2(max(length(dx_),length(dy_))*float(textureSize(uLeaf,0).x))));float a=L.a*(1.+lod*.30);float fw=max(fwidth(a),.02);alpha=clamp((a-.48)/fw+.5,0.,1.);if(alpha<.12)discard;vec3 t=L.rgb*2.;c*=t*t;}
#endif
  ao=.55+.45*smoothstep(0.,.5,max(vC.r,vC.g));
  vec4 mc=texture(uTex,vW.xz*.021);c*=mix(vec3(.82,.95,.8),vec3(1.2,1.04,.8),mc.r);
 }else if(m==11){vec3 q=vO*.42;vec3 w=pow(abs(normalize(vON)),vec3(4.));w/=w.x+w.y+w.z;vec4 x=texture(uA,vec3(q.zy,2.)),z=texture(uA,vec3(q.xy,2.)),y=texture(uA,vec3(q.xz,2.));vec3 t=(x.rgb*w.x+z.rgb*w.z+y.rgb*w.y)*2.;c*=t*t*.8;vec4 nx=texture(uNr,vec3(q.zy,2.)),nz=texture(uNr,vec3(q.xy,2.)),ny=texture(uNr,vec3(q.xz,2.));vec3 d=vec3(0.,nx.y-.5,nx.x-.5)*w.x+vec3(nz.x-.5,nz.y-.5,0.)*w.z+vec3(ny.x-.5,0.,ny.y-.5)*w.y;float up=N.y;N=normalize(N+d*1.8);rough=.8;ao=nx.w*w.x+nz.w*w.z+ny.w*w.y;
  if(uIndoor<.5){float ms=smoothstep(.35,.85,up+(x.a*w.x+z.a*w.z+y.a*w.y-.5)*.9);vec3 g=texture(uA,vec3(vW.xz*.6,0.)).rgb*2.;c=mix(c,vec3(.050,.066,.022)*g*g,ms*.85);}c*=1.-uWet*.3;rough=mix(rough,.4,uWet*.6);
 }else if(m==8){em=tint*7.;c*=.2;
 }else if(m==14){float fr=pow(max(0.,1.-abs(dot(N,V))),1.6);em=tint*(.35+fr*4.)*(.75+.25*sin(uT*3.+vW.y*5.));c*=.15;
#ifdef DEKAL
 }else if(m==22){ // Blut: Rand aus Rauschen, innen dunkel und nass, außen dünn und schon angetrocknet
  vec2 g=vW.xz;float a1=texture(uTex,g*.31).r,a2=texture(uTex,g*1.07+.3).r,a3=texture(uTex,g*3.7).r,r=vU.x+(a1-.5)*.75*min(vU.x*2.,1.)+(a2-.5)*.42+(a3-.5)*.16;if(smoothstep(.86,.70,r)<ign(gl_FragCoord.xy))discard;float t=smoothstep(.80,.35,r);c=tint*mix(.80,.34,t)*vec3(1.,.9,.7)*(.7+a3*.6);rough=mix(.95,.60,t*smoothstep(.42,.60,a2+a3*.3));ao=.5;N=normalize(N+vec3(a3-.5,0.,a2-.5)*.22);
#endif
 }else if(m>=32){vec2 uv=vU*.01;A=texture(uA,vec3(uv,float(m-14)));B=texture(uNr,vec3(uv,float(m-14)));c=tint*A.rgb*A.rgb;rough=clamp(B.z,.16,1.);ao=B.w;N=nmap(N,uv,B.xy*2.-1.);
 
#ifdef SKIN
 }else if(m==24||m==25||m==27){vec2 uv=vU*.01;A=texture(uKa,uv,uMb);if(m==24){float fa=max(fwidth(A.a),.04);alpha=clamp((A.a-.5)/fa+.6,0.,1.);if(alpha<.1)discard;}B=texture(uKb,uv);c=A.rgb*A.rgb;if(B.x+B.y+B.z<.03)B=vec4(.5,.5,.80,0.);/* Relief fehlt: glatt und matt, nie glühend */if(vKr>4.5)au=1.;else{hk=max(0.,1.-abs(vKr-3.));if(hk>0.)hk*=smoothstep(1.24,1.50,c.r/max(c.b,.002));/* Graues Haar, das auf die Haut gemalt ist, ist keine Haut: Es bekam weißes statt warmes Licht und war nachts blau (Hinz Brandes, 29.12.) */}{/* Stoff wirklich umfärben: erst blasser, dann in der neuen Farbe. Metall, Haut und Haar bleiben */vec3 tn=tint;if(vKr>1.5&&vKr<2.5){/* rötliche Stellen sind Haut oder Leder */float ro=smoothstep(1.42,1.76,c.r/max(c.g,.002))*smoothstep(.004,.02,c.r);tn=mix(tint,vec3(min(1.,max(tint.r,max(tint.g,tint.b))*1.1)),max(B.w*.85,ro));float mx=max(tn.r,max(tn.g,tn.b)),st=smoothstep(.10,.42,(mx-min(tn.r,min(tn.g,tn.b)))/max(mx,.01));c=mix(c,vec3(dot(c,vec3(.34,.52,.14))),st*.70)*(1.+.14*st);}else if(vKr>2.5&&vKr<3.5)tn=mix(vec3(dot(tn,vec3(.3334))),tn,smoothstep(1.24,1.50,c.r/max(c.b,.002)));/* der Ausgleich des Hauttons färbt kein graues Haar */c=c*tn/(1.+max(vec3(0.),tn-1.)*c*1.6);}rough=mix(max(B.z,.34),clamp(B.z-.16,.36,.58),hk);ao=1.;{float gl=smoothstep(.30,.05,B.z);if(gl>0.&&vKr<2.5)em+=c*gl*(2.3+.7*sin(uT*2.3+vU.y*.31)*sin(uT*1.1+vU.x*.23));}if(au>.5){rough=.09;ao=.80;N=nz(vN);c*=.80;}else N=nmap(N,uv,(B.xy*2.-1.)*1.3);
#elif defined(DEKAL)
 }else if(m==28){ // Bilder aus dem Bogen: frisches Blut glänzt, Blut fremder Farbe wird umgefärbt
  vec2 uv=vU*.01;A=texture(uDe,uv);if(A.a<ign(gl_FragCoord.xy)*.86+.07)discard;vec3 q=A.rgb*A.rgb;bool blut=uv.y<.5;if(blut){float l=max(q.r,.012);c=mix(tint*l*3.4,q*1.15*max(1.,tint.r*2.),smoothstep(.02,.22,tint.r-tint.g*2.));rough=mix(.72,.22,smoothstep(.9,.5,A.a)*0.+smoothstep(.30,.05,q.r)*A.a);}else{c=q*tint;rough=.62;}ao=.8;
#endif
 }else if(m==23){vec2 uv=vU*7.;A=texture(uA,vec3(uv,21.));B=texture(uNr,vec3(uv,21.));vec3 t=A.rgb*2.;c*=t*t;rough=clamp(B.z+.10,.2,1.);ao=mix(.55,1.,A.a);N=nmap(N,uv,(B.xy*2.-1.)*1.1);
 }else{int l=LY[m];float ts=TL[m];vec2 uv=vU*ts;if(uTaps>4&&dist<6.&&(m==2||m==4||m==12||m==10||m==3||m==18)){vec3 a_=dFdx(vW),b_=dFdy(vW);vec2 c_=dFdx(uv),d_=dFdy(uv);vec3 p_=cross(b_,N),q_=cross(N,a_);vec3 T_=p_*c_.x+q_*d_.x,B_=p_*c_.y+q_*d_.y;float dt_=dot(a_,p_);if(abs(dt_)>1e-12){vec2 vt=vec2(dot(V,T_),dot(V,B_))/dt_/max(dot(V,N),.35);float k_=.030*(1.-smoothstep(3.,6.,dist));vec2 u0=uv;float h1_=texture(uA,vec3(u0,float(l))).a;uv+=vt*(h1_-.7)*k_;float h2_=texture(uA,vec3(uv,float(l))).a;uv=u0+vt*((h1_+h2_)*.5-.7)*k_;}}A=texture(uA,vec3(uv,float(l)),uMb);B=texture(uNr,vec3(uv,float(l)));vec3 t=A.rgb*2.;c*=t*t;rough=B.z;ao=B.w;if(uTaps>4&&dist<5.5&&m!=9&&m!=17){vec4 dt=texture(uA,vec3(uv.yx*3.71+.13,float(l)));float dk=(1.-smoothstep(2.2,5.5,dist))*.55;c*=mix(1.,.5+dot(dt.rgb,vec3(.33)),dk);rough=clamp(rough+(dt.g-.5)*.25*dk,.1,1.);}float ns=m==7||m==0?.55:m==9?.35:m==13?.7:1.;N=nmap(N,uv,(B.xy*2.-1.)*ns);
  if(m==4)c=mix(vec3(dot(c,vec3(.34))),c,.80)*.70;else if(m==10)c*=vec3(.78,.74,.66);else if(m==18)c*=vec3(.80,.79,.77);
  if(m==2||m==4||m==12||m==10||m==3||m==19||m==18){float mc=texture(uTex,vec2(vW.x+vW.z*.7,vW.y*.8+vW.z*.2)*.043).r;c*=.66+mc*.68;if(uIndoor<.5){rough=mix(rough,rough*.6,uWet*.7);c*=1.-uWet*.25*step(0.,N.y);}
   if(m==18&&N.y>.7){float pq=texture(uTex,vW.xz*.031).r*.7+texture(uTex,vW.xz*.12).g*.3;float pu=smoothstep(.60,.70,pq+uWet*.20+(uIndoor>.5?.04:-.02)-(A.a-.5)*.22);rough=mix(rough,.07,pu);c*=1.-pu*.42;N=normalize(mix(N,vec3(0.,1.,0.),pu*.88));ao=mix(ao,1.,pu*.6);}
   else if(uIndoor<.5&&N.y<.4){float st=texture(uTex,vec2(vW.x+vW.z,vW.y*.06)*.19).g;c*=1.-.26*smoothstep(.50,.78,st);}}
#ifdef SKIN
  if(uFa[3]>0.&&m!=9&&m!=17){vec3 fp=(vO-vec3(uFa[0],uFa[1],uFa[2]))/uFa[3]-vec3(0.,.125,0.);vec2 e=vec2(abs(fp.x)-.0315,fp.y-.0172);float r=length(e);if(r<.0142&&fp.z>.074&&fp.z<.094){float px=max(fwidth(fp.y),1e-5)*.8,an=atan(e.y,e.x),sd=uFa[10];vec3 ir=sd<.25?vec3(.05,.12,.22):sd<.5?vec3(.07,.15,.06):sd<.8?vec3(.11,.05,.018):vec3(.12,.15,.16);ir*=.55+.5*sin(an*23.+sin(an*9.)*2.)*.35+.5*smoothstep(.0066,.003,r);
   vec2 e0=e;e-=uFx.zw*vec2(sign(fp.x),1.);r=length(e);an=atan(e.y,e.x);vec3 w=mix(vec3(.37,.355,.335),vec3(.40,.19,.15),smoothstep(.0075,.0130,abs(e.x)));w*=.38+.62*smoothstep(.0088,-.002,e.y);w*=.80+.20*smoothstep(.0135,.009,length(e0));c=mix(w,ir*.30,smoothstep(.0076+px,.0076-px,r));c=mix(c,ir*(1.1-.35*smoothstep(-.002,.006,e.y)),smoothstep(.0066+px,.0066-px,r));c=mix(c,vec3(.003),smoothstep(.0031+px,.0031-px,r));c+=vec3(.75)*smoothstep(.0015+px,.0013-px,length(e0-vec2(.0024,.0024)))+vec3(.12)*smoothstep(.0022+px,.0010-px,length(e0+vec2(.0026,.0026)));rough=.08;ao=1.;N=nz(vN);float ld=.0083-uFx.x*.0195;if(e0.y>ld){vec3 sk=vec3(uFa[15],uFa[16],uFa[17]);sk*=sk;c=sk*vec3(1.42,1.14,1.)*(.62-.34*smoothstep(ld+.0018,ld,e0.y)+.10*smoothstep(ld+.002,ld+.006,e0.y));rough=.62;}}}
#endif
#ifdef SKIN
  /* Stoff fällt in Falten: am Ellbogen, an der Achsel und über dem Gürtel gestaucht, an Rock und Hose senkrecht. Unten sammelt sich Schmutz. */
  if(uFa[3]>0.&&(m==7||m==13)&&dist<40.){vec3 q=vO;float ax=abs(q.x),arm=smoothstep(.172,.200,ax)*smoothstep(.82,.92,q.y),un=(1.-smoothstep(.92,1.03,q.y))*(1.-arm),a=q.z*1.2+(ax-.20*arm)*sign(q.x)*1.1;
   float sg=q.x<0.?-1.:1.,dg=sg*a;bool lo=un>.5;vec2 p1=lo?vec2(a*13.,q.y*2.2+3.):vec2(a*5.5+q.y*3.,q.y*10.-dg*6.5+arm*4.),p2=lo?vec2(a*27.+7.,q.y*5.6):vec2(a*12.-q.y*6.+9.,q.y*19.+dg*8.);vec3 n1=vnd(p1),n2=vnd(p2);float t1=(n1.x-.5)*9.,t2=(n2.x-.5)*9.;
   float w=.40+.9*(arm*exp(-sq((q.y-1.17)/.075))+(1.-arm)*exp(-sq((q.y-1.075)/.055))+.75*exp(-sq((q.y-1.37)/.06))*smoothstep(.09,.17,ax)+.6*(1.-arm)*exp(-sq((q.y-.50)/.09)))+un*.30;w=min(w,1.2)*(m==13?.5:1.)*(1.-smoothstep(20.,40.,dist));float h=((.5+.5*cos(t1))*.68+(.5+.5*cos(t2))*.32)*w;
   vec3 dx=dFdx(vW),dy=dFdy(vW),Ng=nz(vN)*(gl_FrontFacing?1.:-1.),r1=cross(dy,Ng),r2=cross(Ng,dx),qx=dFdx(q),qy=dFdy(q);float dt=dot(dx,r1);if(abs(dt)>1e-14){float ax_=1.1*qx.x+1.2*qx.z,ay_=1.1*qy.x+1.2*qy.z;vec2 g1=-sin(t1)*4.5*.68*w*n1.yz,g2=-sin(t2)*4.5*.32*w*n2.yz;
    float hx=lo?dot(g1,vec2(13.*ax_,2.2*qx.y))+dot(g2,vec2(27.*ax_,5.6*qx.y)):dot(g1,vec2(5.5*ax_+3.*qx.y,10.*qx.y-6.5*sg*ax_))+dot(g2,vec2(12.*ax_-6.*qx.y,19.*qx.y+8.*sg*ax_)),hy=lo?dot(g1,vec2(13.*ay_,2.2*qy.y))+dot(g2,vec2(27.*ay_,5.6*qy.y)):dot(g1,vec2(5.5*ay_+3.*qy.y,10.*qy.y-6.5*sg*ay_))+dot(g2,vec2(12.*ay_-6.*qy.y,19.*qy.y+8.*sg*ay_));
    vec3 g=sign(dt)*(hx*r1+hy*r2);N=normalize(abs(dt)*N-.021*g);}
   c*=.66+.52*h;ao*=.74+.26*min(1.,h*1.6);float di=smoothstep(.62,.0,q.y+(texture(uTex,vec2(a*1.3,q.y*.9)).r-.5)*.55);c=mix(c,c*vec3(.60,.53,.45),di*.75);}
#endif
  if(m>=32)metal=A.a;if(m==24||m==25)metal=B.w*.72;if(m==23)metal=.85*smoothstep(.1,.4,A.a);if(m==6){metal=.9;c=mix(c,vec3(dot(c,vec3(.33))),.35)*1.25;rough=clamp(rough*.85,.24,.85);}if(m==9){trans=.15;rough=.52;
#ifdef SKIN
 vec3 fp=(vO-vec3(uFa[0],uFa[1],uFa[2]))/uFa[3]-vec3(0.,.125,0.);
 if(uFa[3]>0.&&fp.y>-.125&&fp.y<.125){float ax=abs(fp.x),y=fp.y,fem=uFa[4],px=max(fwidth(fp.x)+fwidth(fp.y),1e-5)*.7;vec3 hr=vec3(uFa[7],uFa[8],uFa[9]);hr*=hr;float sd=uFa[10];
  float gn=h2(floor(fp.xy*1400.)+floor(fp.z*900.)),pore=mix(.5,gn,clamp(.0005/px,0.,1.));c*=.93+pore*.14;
  if(fp.z>.035){
   // Lippen
   float t=ax/mix(.0248,.0225,fem),ml=-.0530-.0016*(1.-t*t)+.0010*t,tp=ml+.0074*uFa[14]*max(0.,1.-t*t)*(1.-.24*exp(-ax*ax/1.6e-5)),bt=ml-.0090*uFa[14]*pow(max(0.,1.-t*t),.7);
   float ho=.0064*uFx.y*sqrt(max(0.,1.-t*t*1.35)),y0=y;if(y<ml-ho*1.6)y+=ho*1.6;else if(y<ml+ho*.4)y=ml;float lm=smoothstep(-px,px+.0008,tp-y)*smoothstep(-px,px+.0012,y-bt)*step(t,1.);vec3 lc=vec3(uFa[11],uFa[12],uFa[13]);lc*=lc;c=mix(c,lc*(.85+.3*smoothstep(ml-.008,ml-.003,y)*step(y,ml)),lm*.82);rough=mix(rough,.34,lm*.8);
   float ln=exp(-sq((y-ml)/max(.0008,px)))*smoothstep(1.10,.95,t);c*=1.-ln*.78;if(ho>.0004&&y0<ml+ho*.4&&y0>ml-ho*1.6){c=mix(vec3(.045,.010,.008),vec3(.42,.38,.31),smoothstep(ml+ho*.4-.0036,ml+ho*.4-.0026,y0)*step(t,.72));rough=.4;}y=y0;c*=1.-.22*exp(-sq((ax-.0255)/.004)-sq((y+.0525)/.004));
   c*=1.-.22*exp(-sq((y+.0655)/.0032)-sq(ax/.015));{float wg=exp(-sq((ax-.050)/.013)-sq((y+.040)/.022));c*=1.-.14*wg*(1.-fem*.45);float sch=smoothstep(.052,.070,ax)*smoothstep(.0,.05,y);c*=1.-.12*sch;c=mix(c,c*vec3(1.10,1.02,.92),.35*exp(-sq(ax/.030)-sq((y-.060)/.022)));c=mix(c,c*vec3(.92,.98,1.05),.22*(1.-fem)*smoothstep(-.035,-.075,y));float ul=exp(-sq((ax-.0315)/.015)-sq((y-.0035)/.0045));c=mix(c,c*vec3(.86,.78,.82),ul*.45);}
   // Brauen aus Strichen
   float u=(ax-.0135)/.036,yb=.0335+.0075*sin(clamp(u,0.,1.)*2.3)-.0015*u,th=mix(.0040,.0021,fem)*smoothstep(0.,.14,u)*smoothstep(1.04,.45,u);float st=.55+.45*sin((ax*1.0+(y-yb)*1.6)*2600.+sin(y*900.)*2.);st=mix(.8,st,clamp(.0007/px,0.,1.));float bm=smoothstep(th+px,th-px-.0008,abs(y-yb))*step(0.,u)*step(u,1.04);c=mix(c,hr*.45,bm*st*.92);
   // Lidkante und Augenhöhle
   vec2 e=vec2((ax-.0315)/.0178,(y-.0178)/.0118);float r=length(e);float lash=exp(-sq((r-.96)/.10))*smoothstep(-.15,.45,e.y);c=mix(c,hr*.25,lash*mix(.45,.8,fem));c*=1.-.20*exp(-sq((r-1.0)/.35))*step(e.y,0.);
   float fold=exp(-pow((y-(.0318+.0022*(1.-e.x*e.x)))/.0009,2.))*smoothstep(1.2,.7,abs(e.x));c*=1.-fold*.30;
   // Nase
   c*=1.-.80*smoothstep(1.,.5,length(vec2((ax-.0068)/.0042,(y+.0268)/.0026)));c*=1.-.18*exp(-sq((ax-.0165)/.003)-sq((y+.018)/.009));
   // Röte, Glanz, Alter
   c=mix(c,c*vec3(1.16,.88,.82),.18*exp(-sq((ax-.046)/.020)-sq((y+.014)/.017))+.28*exp(-sq(ax/.012)-sq((y+.014)/.012)));rough=mix(rough,.40,exp(-sq(ax/.022)-sq((y-.055)/.03))*.7+exp(-sq(ax/.007)-sq((y+.006)/.03))*.6);
   float ol=max(uFa[6],smoothstep(.72,.95,sd)*.6*(1.-fem));if(ol>0.){float w1=exp(-pow(sin((y+.0015*sin(ax*160.))*620.)/.35,2.))*smoothstep(.052,.060,y)*smoothstep(.094,.080,y)*smoothstep(.05,.03,ax);float nf=exp(-pow((ax-(.021+(-.018-y)*.42))/.0016,2.))*smoothstep(-.046,-.040,y)*smoothstep(-.012,-.018,y);float cf=exp(-sq(sin(atan(y-.017,ax-.048)*7.)/.3))*smoothstep(.049,.053,ax)*smoothstep(.066,.058,ax)*step(abs(y-.017),.012);c*=1.-(w1*.22+nf*.30+cf*.20)*ol;}
   if(sd>.35&&sd<.55){float fk=step(.955,h2(floor(fp.xy*520.)));c=mix(c,c*vec3(.72,.55,.42),fk*.6*exp(-sq((y+.006)/.02))*smoothstep(.06,.03,ax)*clamp(.0012/px,0.,1.));}
   if(sd>.60&&sd<.70&&fem<.5){float sc=exp(-sq((fp.x-.043-(y+.01)*.25)/.0011))*smoothstep(-.035,-.028,y)*smoothstep(.055,.047,y);c=mix(c,c*vec3(1.25,.95,.92),sc*.8);}
  }
  if(uFa[5]>0.&&fp.z>-.02){float sb=smoothstep(-.030,-.052,y+ax*.18-.004)*smoothstep(-.122,-.1,y)+.8*exp(-sq(ax/.026)-sq((y+.040)/.0055));float dt=mix(.45,step(.45,h2(floor(fp.xy*1100.)+7.)),clamp(.0006/px,0.,1.));c=mix(c,hr*.5+c*.25,clamp(sb,0.,1.)*dt*.42);}
 }
#endif
 }if(m==13)rough*=.8;if(m==17)rough=.7;
 }
#endif
#ifdef FUR
 if(m==17||m==27){vec2 q=vU*uFur.z;if(uFur.w>.5){q.x+=sin(vU.y*26.+vU.x*40.)*1.6;q.y*=.085;}vec2 id=floor(q);float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);vec2 f=fract(q)-.5;if(vSh>0.&&(uFur.w>.5?(r<vSh*.72||abs(f.x)>.60*(1.-vSh*.6)):(r<vSh*.95||length(f)>.62*(1.-vSh*.75))))discard;c*=m==27?.80+vSh*.34:uFur.w>.5?.74+vSh*.42:.42+vSh*.95;c*=uFur.w>.5||m==27?.93+r*.16:.85+r*.35;ao*=.45+.55*vSh;trans=.2;}
#endif
#ifdef SKIN
 if(uBl.a>.01&&m!=8&&m!=14){float b1=texture(uTex,vec2(vO.x+vO.z*.6,vO.y)*1.35).r,b2=texture(uTex,vec2(vO.z-vO.x*.4,vO.y*.7)*3.9+.31).g,b3=texture(uTex,vec2(vO.x*4.+vO.z*3.,vO.y*.42)).r;float bn=b1*.55+b2*.2+b3*.25,bk;if(uBl.a<=1.){bk=smoothstep(0.,.09,bn-(.72-uBl.a*.205));c=mix(c,uBl.rgb*(.22+.42*b2),bk*.90);rough=mix(rough,.24,bk*.85);metal*=1.-bk;trans*=1.-bk;}
 else if(uBl.a<=2.){bk=smoothstep(0.,.16,bn-(.80-(uBl.a-1.)*.66));c=mix(c,vec3(.014,.011,.010)*(.4+1.5*b2),bk*.97);rough=mix(rough,.95,bk);metal*=1.-bk*.9;trans*=1.-bk;float gl=smoothstep(.055,.0,abs(b2-.5))*bk*(.35+.65*b1);em+=vec3(2.6,.46,.05)*gl*uBl.r*(.6+.4*sin(uT*4.+vO.y*11.+vO.x*7.));}
 else if(uBl.a<=3.){bk=smoothstep(0.,.22,bn-(.80-(uBl.a-2.)*.72));c=mix(c,mix(vec3(.035,.10,.17),vec3(.24,.39,.50),smoothstep(.35,.75,b2))+c*.45,bk*.82);rough=mix(rough,.08+.35*b1,bk*.9);metal*=1.-bk;em+=vec3(.05,.13,.22)*bk*(.4+2.2*pow(max(0.,1.-abs(dot(nz(N),V))),3.));}
 else{bk=uBl.a-3.;c=mix(c,c*vec3(.05,.04,.07),bk*.9);em+=vec3(.16,.04,.26)*bk*pow(max(0.,1.-abs(dot(nz(N),V))),2.5);}}
 /* Blutzoll: schwarze Adern am linken Arm, vom Handgelenk aufwärts bis zum Kiefer (hallenzoll.js). uAd: [Handgelenk, Reichweite], [Richtung zum Ellenbogen, Herzschlag], [Schulter, Dichte]. Liegt in der Haut, nie auf Stoff */
 if(uAd[0].w>0.&&(hk>.35||m==9)){vec3 aq=vO-uAd[0].xyz,as=vO-uAd[2].xyz;float al=dot(aq,uAd[1].xyz);vec3 ar=aq-uAd[1].xyz*al;float an=1.-smoothstep(.10,.15,length(ar)+max(0.,al-.50)*1.5),ad=mix(.47+length(as)+max(0.,-as.y)*2.2,al,an);
  float a0=texture(uTex,vec2(ar.x*3.+ar.z*2.,ad*3.)).r,ag=smoothstep(uAd[0].w+.02,uAd[0].w-.09,ad+(a0-.5)*.24);
  if(ag>0.){float dk=uAd[2].w,af=1.-smoothstep(3.,9.,dist),aw=mix(atan(as.y+.02,as.x-.04)*8.,atan(ar.z,ar.x)*5.,step(.5,an))*.159155,a1=texture(uTex,vec2(ar.x*2.3-ar.z*1.6+.13,ad*2.1+ar.z)).r,a2=texture(uTex,vec2(ar.z*5.+ar.x*3.,ad*5.+.4)).r;
   float g1=abs(fract(aw+(a1-.5)*2.6)-.5),g2=abs(fract(aw*2.+(a2-.5)*3.4+a1*1.3)-.5);
   float v1=(1.-smoothstep(.022,.085,g1))*smoothstep(.30,.46,a2+dk*.10),v2=(1.-smoothstep(.012,.060,g2))*smoothstep(.62,.44,a1)*.8,hof=1.-smoothstep(.02,.34,g1),fin=smoothstep(.05,-.13,al)*an;
   float av=mix(ag*(.40+.25*dk),max(v1,v2)*ag,af);
   c*=mix(vec3(1.),vec3(.46,.38,.50),ag*(.30+.70*hof)*(.40+.60*dk));c=mix(c,vec3(.020,.013,.022),fin*ag*dk*dk*.80);c=mix(c,vec3(.010,.006,.013),av*(.62+.36*dk)*(.90+.10*uAd[1].w));rough=mix(rough,.30,av*.7);trans*=1.-av;}}
#endif
 vec3 L=uNight>.5?uMoonDir:uSunDir;float nl=dot(N,L);if(m==9)hk=1.;vec2 inn=uIndoor<.5&&uHN>0?innen(vW):vec2(0.),ls=vec2(1.);vec3 Ng=nz(vN);if(m!=5&&!gl_FrontFacing)Ng=-Ng;
#ifndef LEAF
 if(uLk[0].y>0.)ls.x=fk(0,Ng);if(uLk[1].y>0.)ls.y=fk(1,Ng);ls=mix(vec2(1.),clamp(vier(ls),0.,1.),vec2(uLk[0].y,uLk[1].y));
#endif
 float s=clamp(vier(vec2(sh(Ng,L))).x,0.,1.);if(uIndoor<.5)s*=cld(vW);float nv=clamp(dot(N,V),.05,1.);vec3 H=nz(L+V);float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.);
 vec3 F0=mix(vec3(m==22?.018:mix(.04,.028,hk)),c,metal);vec3 df=c*(1.-metal);float a=rough*rough,a2=a*a;{vec3 u=dFdx(N),v=dFdy(N);a2=min(1.,a2+min(.35*(dot(u,u)+dot(v,v)),.09));}float dd=nh*nh*(a2-1.)+1.;float D=a2/(3.14159*dd*dd+1e-5);float kk=(rough+1.)*(rough+1.)*.125;float G=.25/((max(nl,0.)*(1.-kk)+kk)*(nv*(1.-kk)+kk));vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 vec3 lit=uSunCol*s*(max(nl,0.)*(1.-trans)+trans*(clamp(nl*.5+.5,0.,1.)*.75+pow(max(dot(-V,L),0.),4.)*.9));
 if(hk>0.){/* Mondlicht macht Haut nicht blau: sie behält ihren Ton */vec3 sc=uNight>.5?mix(uSunCol,vec3(dot(uSunCol,vec3(.3,.6,.1)))*vec3(1.06,1.,.94),.65):uSunCol,wr=hw(mix(nl,dot(Ng,L),.35))*mix(vec3(s),vec3(sqrt(s)),vec3(.75,.22,.10));float th=pow(clamp(dot(-V,L),0.,1.),3.)*(1.-nv);lit=mix(lit,sc*(wr+vec3(.75,.17,.08)*th*(.12+.88*s)),hk);}
 if(m==5)lit*=mix(vec3(1.),vec3(1.12,1.10,.62),clamp(dot(-V,L)*.6+.4,0.,1.));
 vec3 col=df*lit*1.12+uSunCol*s*max(nl,0.)*min(D*G,12.)*F;
 if(uNight<.5&&uIndoor<.5)col+=df*uSunCol*max(uSunDir.y,0.)*vec3(.150,.140,.070)*(.55-.45*N.y)*ao*(.45+.55*s)*(1.-inn.x*.85);
 vec3 envd=textureLod(uEnv,N,5.).rgb;vec3 amb=mix(uAmbD,uAmbU,N.y*.5+.5)*.62+envd*(uIndoor>.5?0.:.50);if(inn.x>0.)amb=mix(amb,(uAmbU+uAmbD)*vec3(.205,.200,.190)+amb*inn.y,inn.x);/* Was nach oben zeigt, sieht den ganzen Himmel: Boden, Gras und Dächer im Schatten waren am Tag fast schwarz (28.12.). Nachts und drinnen bleibt es dunkel */if(uIndoor<.5)amb*=1.+(m==5?1.15*max(N.y,.75):.95*max(N.y,0.))*(1.-inn.x)*smoothstep(.10,.34,uAmbU.g);if(hk>0.)amb=mix(amb,vec3(dot(amb,vec3(.3,.6,.1)))*vec3(1.08,1.,.92),.60*hk);col+=df*amb*ao;if(hk>0.)col+=df*amb*hk*(.12+.26*nv);
 {vec3 R=reflect(-V,N);vec3 ev=textureLod(uEnv,R,rough*5.5).rgb;vec4 q=vec4(-1.,-.0275,-.572,.022)*rough+vec4(1.,.0425,1.04,-.04);float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a4+q.zw;float so=clamp(sq(nv+ao)-1.+ao,0.,1.)*(.35+.65*s);col+=ev*(F0*ab.x+ab.y)*so*(uIndoor>.5?.7:1.-.72*inn.x);}
 vec3 hell=amb*1.5+uSunCol*s*.22;
 for(int i=0;i<uLN;i++){vec3 d=uLP[i].xyz-vW;float q=length(d),r=uLP[i].w;{float bn=clamp(1.-q/(r*1.25),0.,1.);col+=df*uLC[i]*bn*bn*.05*ao*(1.+2.2*hk);}float at=clamp(1.-q/r,0.,1.);if(at<=0.)continue;at*=at*(1.+.8/(1.+q*q));d/=max(q,.01);float n1=dot(m==10?normalize(mix(N,Ng,.72)):N,d);/* Putz im Streiflicht einer Laterne sah aus wie Tarnstoff */vec3 h=normalize(d+V);float nh2=max(dot(N,h),0.);float d2=nh2*nh2*(a2-1.)+1.;float sw=i==int(uLk[0].x)?ls.x:i==int(uLk[1].x)?ls.y:1.;vec3 w1=vec3(max(n1,0.)*.86);vec3 lc=uLC[i];if(hk>0.){w1=mix(w1,hw(mix(n1,dot(Ng,d),.35))*.88,hk);lc=mix(lc,vec3(dot(lc,vec3(.3,.6,.1)))*vec3(1.10,1.,.88),.42*hk);}col+=lc*at*(df*(w1*sw+.14*ao*(.4+.6*sw)+trans*.25*sw)+(F0+.02)*min(a2/(3.14*d2*d2+1e-4),8.)*max(n1,0.)*.35*sw);hell+=uLC[i]*at*sw*.30;}
 if(au>0.&&dist<7.){/* Glanzpunkt: der hellste Teil der Umgebung spiegelt sich oben im Auge */vec3 gz=nz(V+vec3(0.,.62,0.)+vec3(V.z,0.,-V.x)*.28);col+=hell*smoothstep(.9925,.9985,dot(Ng,gz))*1.15*(1.-smoothstep(4.,7.,dist));}
 if(m==9||m==7||m==17){float rim=pow(1.-nv,3.5);col+=df*rim*amb*1.4;}
#ifdef SKIN
 {float rm=pow(1.-nv,3.);col+=df*rm*(uSunCol*(.10*(1.-inn.x)+.80*s)*.30*clamp(dot(-V,L)*.5+.6,0.,1.)+amb*.4);}
#endif
#ifdef SKIN
 /* Figuren überstrahlen nie: Helles wird weich gestaucht, der Farbton bleibt. Blankes Metall darf glänzen */
 if(au<.5){float ex=1./max(uExp,.7),mx=max(col.r,max(col.g,col.b)),k=mix(mix(.22,.15,hk),.9,metal)*ex,h=mix(mix(.56,.46,hk),1.6,metal)*ex;if(mx>k)col*=(k+(mx-k)/(1.+(mx-k)/h))/mx;}else col=min(col,vec3(.55/max(uExp,.7)));/* Augenweiß strahlt nicht, der Glanzpunkt bleibt der hellste Punkt */
#endif
 col+=em;col=mix(col,col*vec3(1.9,.62,.55)+vec3(.045,.004,.002),vF*.85);
 float hf=clamp((vW.y-6.)/60.,0.,1.);float f1=pow(dist*uFog,1.35)*mix(1.,.35,hf);f1+=uMist*exp(-max(vW.y-1.,0.)*.22)*(1.-exp(-dist*.012));float fg=1.-exp(-f1);vec3 fc=uIndoor>.5?uHor:skyCol(vec3(-V.x,max(-V.y,.02),-V.z));
 col=mix(col,fc,clamp(fg,0.,1.));if(!(col.r+col.g+col.b<1e5))col=vec3(.02);o=vec4(clamp(col,vec3(0.),vec3(40.)),alpha);}`;
const FS_GRASS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArrayShadow;in vec3 vW,vN,vC,vO,vON;in vec2 vU;in float vM;in float vF;out vec4 o;
uniform sampler2D uTex;uniform sampler2DArrayShadow uShadow;uniform mat4 uSM,uSM2,uSMm;uniform vec3 uEye,uAmbU,uAmbD;uniform float uFog,uShOn,uMist,uWet,uT;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform int uLN;precision highp sampler2DShadow;uniform highp sampler2DShadow uLS;uniform vec4 uLk[2];
float fk(int j){vec4 K=uLk[j];vec4 l=uLP[int(K.x+.5)];vec3 d=vW-l.xyz;float q=length(d);if(K.y<=0.||q>l.w)return 1.;vec3 a=abs(d);float m,f;vec2 u;
 if(a.x>=a.y&&a.x>=a.z){m=a.x;f=d.x>0.?0.:1.;u=vec2(d.x>0.?-d.z:d.z,d.y);}else if(a.y>=a.z){m=a.y;f=d.y>0.?2.:3.;u=vec2(d.x,d.y>0.?-d.z:d.z);}else{m=a.z;f=d.z>0.?4.:5.;u=vec2(d.z>0.?d.x:-d.x,d.y);}
 u=(u/m*.45020+.5+vec2(mod(f,3.),floor(f/3.)+2.*float(j)))*vec2(1./3.,.25);return mix(1.,texture(uLS,vec3(u,K.z+K.w/(m-.05))),K.y);}
${SKY_FN}
uniform float uCloud;float cld(vec3 w){if(uNight>.5)return 1.;vec2 q=(w.xz-uSunDir.xz/max(uSunDir.y,.2)*w.y)*.0016+vec2(uT*.0021,uT*.0013);float n=texture(uTex,q).r*.65+texture(uTex,q*3.1+.4).g*.35;return mix(1.,mix(.36,1.,smoothstep(.40,.60,n)),clamp(.35+uCloud*.9,0.,.9)*(1.-smoothstep(.75,1.,uCloud)*.6));}
void main(){vec3 N=normalize(vN),c=vC*vC;float dist=distance(uEye,vW);vec3 V=(uEye-vW)/dist;c*=mix(vec3(.82,.95,.8),vec3(1.2,1.04,.8),texture(uTex,vW.xz*.021).r);float ao=.42+.58*smoothstep(.05,.45,max(vC.r,vC.g));vec3 L=uNight>.5?uMoonDir:uSunDir;float s=1.;
 if(uShOn>.5){vec3 p=(uSM*vec4(vW,1.)).xyz*.5+.5;vec2 e=abs(p.xy-.5);if(max(e.x,e.y)<.47)s=texture(uShadow,vec4(p.xy,0.,p.z-.0003));else{p=(uSMm*vec4(vW,1.)).xyz*.5+.5;e=abs(p.xy-.5);if(max(e.x,e.y)<.48)s=texture(uShadow,vec4(p.xy,1.,p.z-.0007));else{p=(uSM2*vec4(vW,1.)).xyz*.5+.5;e=abs(p.xy-.5);if(max(e.x,e.y)<.49)s=texture(uShadow,vec4(p.xy,2.,p.z-.0014));}}}s*=cld(vW);
 float nl=dot(N,L);vec3 lit=uSunCol*s*(max(nl,0.)*.42+clamp(nl*.5+.5,0.,1.)*.46+pow(max(dot(-V,L),0.),4.)*.55);vec3 amb=mix(uAmbD,uAmbU,N.y*.5+.5)*1.02;vec3 col=c*vec3(.86,.82,.80)*(lit*1.05+amb*ao*.82);
 for(int i=0;i<min(uLN,4);i++){vec3 d=uLP[i].xyz-vW;float q=length(d);float a=clamp(1.-q/uLP[i].w,0.,1.);if(a>0.)col+=uLC[i]*a*a*(1.+1.6/(1.+q*q))*c*.62*(i==int(uLk[0].x)?fk(0):i==int(uLk[1].x)?fk(1):1.);}
 float hf=clamp((vW.y-6.)/60.,0.,1.);float f1=pow(dist*uFog,1.35)*mix(1.,.35,hf)+uMist*exp(-max(vW.y-1.,0.)*.22)*(1.-exp(-dist*.012));col=mix(col,skyCol(vec3(-V.x,max(-V.y,.02),-V.z)),clamp(1.-exp(-f1),0.,1.));o=vec4(col,1.);}`;
const FS_DOP = `#version 300 es
precision mediump float;void main(){}`;
const FS_DEPTH = `#version 300 es
//DEF
precision mediump float;precision mediump sampler2DArray;in vec3 vW,vN,vC,vO,vON;in highp vec2 vU;in float vM;in float vF;uniform sampler2DArray uLeaf;
void main(){if(abs(vM-5.)<.5&&vU.x>-.5){float ly=floor(vU.x*.5+.001);if(texture(uLeaf,vec3(vU.x-2.*ly,vU.y,ly)).a<.42)discard;}}`;
const VS_FULL = `#version 300 es
precision highp float;uniform vec3 uRt,uUp,uFw;out vec3 vD;out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;vD=uFw+uRt*p.x+uUp*p.y;gl_Position=vec4(p,.99999,1.);}`;
/* mittlere Helligkeit des fertigen Bildes, auf 8 mal 4 Punkten gemessen (licht.js stellt danach die Belichtung in Räumen ein) */
const FS_MASS = `#version 300 es
precision highp float;in vec2 vS;out vec4 o;uniform sampler2D uTex;uniform vec2 uSk;uniform float uEx;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 u=vS+(vec2(x,y)-1.5)*vec2(.03125,.0625);float l=dot(min(texture(uTex,clamp(u,.002,.998)*uSk).rgb,vec3(8.)),vec3(.2126,.7152,.0722))*uEx;l=(l*(l+.0245786)-.000090537)/(l*(.983729*l+.4329510)+.238081);s+=pow(clamp(l,0.,1.),.4545);}o=vec4(s*.0625);}`;
const VS_BILD = `#version 300 es
precision highp float;uniform vec2 uSk;out vec2 vU,vS;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vS=p*.5+.5;vU=vS*uSk;gl_Position=vec4(p,.99999,1.);}`;
const FS_SKY = `#version 300 es
precision highp float;in vec3 vD;out vec4 o;uniform sampler2D uTex;uniform float uT,uEnvP;uniform vec3 uAmbD;
${SKY_FN}${CLOUD_FN}
void main(){vec3 d=normalize(vD);vec3 c=skyCol(vec3(d.x,max(d.y,0.),d.z));
 if(uEnvP<.5){float s=dot(d,uSunDir);c+=uSunCol*smoothstep(.99935,.9998,s)*22.*(1.-uNight);
 float mm=dot(d,uMoonDir);if(uNight>0.){vec2 g=floor(d.xz/(abs(d.y)+.35)*190.);float st=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5);c+=step(.9968,st)*smoothstep(.02,.35,d.y)*uNight*(.5+fract(st*977.)*1.6)*(.6+.4*sin(uT*2.+st*900.));
  vec3 mx=normalize(cross(vec3(0,1,0),uMoonDir)),my=cross(uMoonDir,mx);vec2 q=vec2(dot(d,mx),dot(d,my));float r=length(q);float disc=smoothstep(.040,.038,r)*step(0.,mm);float cr=texture(uTex,q*5.).r*.7+texture(uTex,q*14.).g*.3;c=mix(c,vec3(1.9,1.85,1.6)*(.35+cr*.85),disc*uNight);c+=uNight*vec3(.10,.13,.17)*exp(-r*7.)*.6;}}
 vec4 k=clouds(d,c,uT);c=mix(c,k.rgb,k.a);
 if(uEnvP>.5){float az=atan(d.x,d.z);float hh=.06+.10*texture(uTex,vec2(az*.32,.3)).r+.03*texture(uTex,vec2(az*1.3,.7)).g;c=mix(c,mix(uHor*.55,uAmbD*1.6,.5),smoothstep(hh+.02,hh-.02,d.y));c=mix(c,uAmbD*1.3+uSunCol*vec3(.055,.06,.03)*max(uSunDir.y,0.)*(1.-uNight),smoothstep(.02,-.12,d.y));}
 o=vec4(min(c,vec3(60.)),1.);}`;
const VS_WATER = `#version 300 es
precision highp float;uniform mat4 uVP;uniform vec4 uRect;uniform float uLvl;out vec3 vW;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);vW=vec3(mix(uRect.xy,uRect.zw,p),uLvl).xzy;gl_Position=uVP*vec4(vW,1.);}`;
const FS_WATER = `#version 300 es
precision highp float;in vec3 vW;out vec4 o;uniform sampler2D uTex,uHgt;uniform samplerCube uEnv;uniform vec3 uEye,uAmbU;uniform float uT,uFog,uSize,uMist;uniform vec3 uDeep;
${SKY_FN}
void main(){float g=texture(uHgt,(vW.xz+256.)/vec2(512.,4096.)).r;float dep=vW.y-g;if(dep<0.)discard;float dist=distance(uEye,vW);vec3 V=(uEye-vW)/dist;
 vec2 p=vW.xz;vec4 a=texture(uTex,p*.045+vec2(uT*.012,uT*.007)),b=texture(uTex,p*.12-vec2(uT*.018,-uT*.011)),d=texture(uTex,p.yx*.33+vec2(uT*.03,uT*.021));float nr=1./(1.+dist*.012);vec2 sl=((vec2(a.r,a.g)+vec2(b.g,b.r)-1.)*.34+(vec2(d.g,d.a)-.5)*.17)*nr;vec3 N=normalize(vec3(sl.x,1.,sl.y));
 float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 L=uNight>.5?uMoonDir:uSunDir;
 vec3 sky=textureLod(uEnv,R,.6).rgb;vec3 body=uDeep*(uAmbU*1.7+uSunCol*.5);vec3 tr=exp(-dep*vec3(.95,.50,.46));float sss=pow(max(dot(-V,L),0.),3.)*.35;body+=uDeep*uSunCol*sss;
 vec3 c=body*(1.-fr)+sky*fr;vec3 H=normalize(L+V);float nh=max(dot(N,H),0.);c+=uSunCol*pow(nh,420.)*14.*fr+uSunCol*pow(nh,90.)*.5*fr;
 float w=sin(uT*.9+a.r*11.)*.5+.5;float foam=smoothstep(.42,.0,dep-.10*w)*smoothstep(.42,.62,b.g*.6+d.g*.5);c=mix(c,(uAmbU+uSunCol*.55)*.8,foam*.55);
 float al=clamp(1.-dot(tr,vec3(.33))*.95+fr*.8+foam*.4,0.,1.);float fg=1.-exp(-pow(dist*uFog,1.35)-uMist*(1.-exp(-dist*.012)));c=mix(c,skyCol(vec3(-V.x,.02,-V.z)),fg);al=max(al,fg);
 o=vec4(c,al);}`;
const VS_PART = `#version 300 es
precision highp float;layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aX;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 vU;out vec4 vC;out float vK;out float vR;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=q;vC=aC;vK=aX.y;vR=aX.w;bool tr=vK>6.5&&vK<7.5;if(tr)q.y*=aX.z;float c=cos(aX.x),s=sin(aX.x);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c);if(!tr)r.y*=aX.z;gl_Position=uVP*vec4(aP.xyz+(uRt*r.x+uUp*r.y)*aP.w,1.);}`;
const FS_PART = `#version 300 es
precision highp float;in vec2 vU;in vec4 vC;in float vK;in float vR;out vec4 o;uniform sampler2D uTex,uFb;uniform float uT;
void main(){if(vK>15.5){float i=floor(vK-15.5);vec4 t=texture(uFb,(vec2(mod(i,8.),floor(i/8.))+clamp(vec2(vU.x,-vU.y)*.5+.5,.008,.992))/vec2(8.,4.));vec3 q=t.rgb*t.rgb;q*=t.a>.004?t.a:1.;if(t.a<.004&&max(q.r,max(q.g,q.b))<.0008)discard;o=vec4(q*vC.rgb,t.a*vC.a);return;}float r=length(vU);float a;vec3 c=vC.rgb;if(vK<.5){a=smoothstep(1.,0.,r);a*=a;}else if(vK<1.5){float n=texture(uTex,vU*.20+vR).r*.65+texture(uTex,vU*.5+vR*1.7).g*.35;a=smoothstep(1.,.1,r+(n-.5)*1.3)*.85*smoothstep(1.,.66,r);}else if(vK<2.5)a=step(abs(vU.x),.12)*(1.-abs(vU.y));else if(vK>3.5&&vK<4.5){a=exp(-pow((r-.80)/.085,2.))+.25*exp(-pow((r-.62)/.16,2.));}else if(vK>6.5&&vK<7.5){ // Tropfen: fester Rand, dunkler Saum, kleiner Glanz
  float n=texture(uTex,vU*.21+vR).r-.5;a=smoothstep(1.,.80,r+n*.42);float gl=smoothstep(.30,.0,length((vU-vec2(-.22,.30))*vec2(1.5,1.)));c=c*(.42+.72*(1.-r))+vec3(.10,.075,.07)*gl*vC.a*step(.02,c.r);}else if(vK>7.5){/* Lichthof: heller Kern, der ohne sichtbaren Rand in die Nacht ausläuft */float q=max(0.,1.-r);a=exp(-r*r*38.)+.085*exp(-r*r*5.)*q*q;}else if(vK>5.5){float w=texture(uTex,vec2(vU.x*.20+vR,vU.y*.12-uT*.03)).r-.5;float n=(texture(uTex,vec2(vU.x*.42+w*.35+vR,vU.y*.10-uT*.05)).r-.5)*2.2+(texture(uTex,vec2(vU.x*1.1-vR+w*.5,vU.y*.24-uT*.13)).g-.5)*1.5;float e=smoothstep(1.,.45,abs(vU.x))*smoothstep(1.,.55,vU.y)*smoothstep(-1.,-.85,vU.y);a=e*(.05+.75*smoothstep(-.4,.8,n));c*=.35+2.6*pow(smoothstep(-.35,.95,n),2.);}else if(vK>4.5){vec2 q=abs(vU);a=pow(max(0.,1.-q.x),14.)*pow(max(0.,1.-q.y),2.)+pow(max(0.,1.-q.y),14.)*pow(max(0.,1.-q.x),2.)+smoothstep(.45,0.,r)*.7;a*=smoothstep(1.,.55,r);}else{ // Flamme
  vec2 u=vU;float y=u.y*.5+.5;float n=texture(uTex,vec2(u.x*.16+vR,y*.20-uT*.42+vR)).r-.5;float n2=texture(uTex,vec2(u.x*.4+vR*2.,y*.5-uT*.9)).g-.5;u.x+=(n*.9+n2*.35)*y*1.3;float w=mix(.62,.04,pow(y,.75))*smoothstep(0.,.14,y);float f=1.-abs(u.x)/max(w,.01);f=clamp(f,0.,1.)*smoothstep(1.,.62,y+n*.35);a=f;c=mix(vec3(1.9,.28,.03),mix(vec3(3.6,1.15,.16),vec3(5.2,3.3,1.1),smoothstep(.45,.95,f)),smoothstep(.05,.5,f))*vC.rgb;}
 if(a<.004)discard;o=vec4(c*a,vC.a*a);}`;
const VS_RIB = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
const FS_RIB = `#version 300 es
precision mediump float;in vec4 vC;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,0.);}`;
const FS_AO = `#version 300 es
precision highp float;out vec4 o;uniform highp sampler2D uDep;uniform vec4 uPj;uniform vec2 uSk;uniform sampler2D uGm;uniform float uGa;
/* ganze Bildpunkte abzählen statt runden: Bei halber Auflösung liegt die Mitte genau auf der Kante zweier Punkte, das gab auf dem iPhone schwarze Streifen */
ivec2 G0;vec2 A0;vec3 I(ivec2 c){c=clamp(c,ivec2(0),G0);float z=uPj.z/(texelFetch(uDep,c,0).r*2.-1.+uPj.w);return vec3(((vec2(c)+.5)/A0*2.-1.)*uPj.xy*z,-z);}
float acs(float x){x=clamp(x,-1.,1.);float a=abs(x),r=(1.570796-.156583*a)*sqrt(1.-a);return x>=0.?r:3.141593-r;}
/* Was außerhalb des Bildes läge oder ein Halm ist, verdeckt nichts: sonst dunkle Flecken am Bildrand und um jedes Grasbüschel */
float hz(ivec2 a,vec3 p,vec3 V,float R,float h){if(a.x<0||a.y<0||a.x>G0.x||a.y>G0.y)return h;if(uGa>0.&&texture(uGm,(vec2(a)+.5)*.5/vec2(textureSize(uGm,0))).r>.05)return h;vec3 d=I(a)-p;float e=length(d);return max(h,mix(-1.,dot(d,V)/max(e,1e-4),clamp(1.35-1.35*e*e/(R*R),0.,1.)));}
void main(){A0=floor(vec2(textureSize(uDep,0))*uSk+.5);G0=ivec2(A0)-1;ivec2 c0=ivec2(gl_FragCoord.xy)*2;vec3 p=I(c0);float z=-p.z;if(!(z<70.)){o=vec4(1.,min(z,600.),0.,1.);return;}if(uGa>0.){vec2 gt=1./vec2(textureSize(uGm,0));if(max(texture(uGm,(gl_FragCoord.xy+.5)*gt).r,texture(uGm,(gl_FragCoord.xy-.5)*gt).r)>.1){o=vec4(1.,z,0.,1.);return;}}
 vec3 r=I(c0+ivec2(1,0))-p,l=p-I(c0-ivec2(1,0)),t=I(c0+ivec2(0,1))-p,b=p-I(c0-ivec2(0,1)),N=cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b);float nl=length(N);if(!(nl>1e-12)){o=vec4(1.,z,0.,1.);return;}N/=nl;vec3 V=-p/length(p);
 /* Muster aus vier mal vier Punkten, die Weichzeichnung danach mittelt genau über eines */ivec2 g=ivec2(gl_FragCoord.xy);float n1=float((((g.x+g.y)&3)<<2)+(g.x&3))*.0625,n2=float((g.y-g.x)&3)*.25,R=.35+.075*min(z,10.),rp=min(R/(z*uPj.y)*A0.y*.5,A0.y*.16),v=0.;
 for(int s=0;s<2;s++){float f=1.570796*(float(s)+n1);vec2 w=vec2(cos(f),sin(f));vec3 od=vec3(w,0.)-dot(w,V.xy)*V,ax=cross(vec3(w,0.),V);ax/=max(length(ax),1e-5);vec3 pn=N-ax*dot(N,ax);float pl=length(pn),cn=clamp(dot(pn,V)/max(pl,1e-4),0.,1.),n=(dot(od,pn)<0.?-1.:1.)*acs(cn),h0=-1.,h1=-1.;
  for(int i=0;i<3;i++){float q=(float(i)+n2+.12)/3.;ivec2 k=ivec2(floor(w*(q*q*rp+1.6)+.5));h1=hz(c0+k,p,V,R,h1);h0=hz(c0-k,p,V,R,h0);}
  h0=n+max(-acs(h0)-n,-1.570796);h1=n+min(acs(h1)-n,1.570796);float sn=sin(n);v+=pl*.25*(cn+2.*h0*sn-cos(2.*h0-n)+cn+2.*h1*sn-cos(2.*h1-n));}
 v=clamp(v*.5,0.,1.);v=pow(v,1.45);o=vec4(mix(v,1.,smoothstep(30.,65.,z)),z,0.,1.);}`;
/* Halmbild für das einfache Gras (Sparmodus): dieselben Halme, nur als Umriss, damit sie nichts verdecken */
const FS_HB = `#version 300 es
precision highp float;uniform highp sampler2D uDep;uniform vec4 uPj;out vec4 o;void main(){float a=uPj.z/(gl_FragCoord.z*2.-1.+uPj.w),b=uPj.z/(texelFetch(uDep,ivec2(gl_FragCoord.xy)*2,0).r*2.-1.+uPj.w);if(a>b*1.012+.05)discard;o=vec4(1.);}`;
const FS_BLUR = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uTex;uniform vec2 uSk;void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=ivec2(vec2(textureSize(uTex,0))*uSk+.5)-1;vec2 a=texelFetch(uTex,min(c,m),0).rg;float s=0.,w=0.,e=1./(a.y*.03+.03);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=texelFetch(uTex,clamp(c+ivec2(x,y),ivec2(0),m),0).rg;float k=max(0.,1.-abs(q.y-a.y)*e);s+=q.x*k;w+=k;}o=vec4(w>0.?s/w:a.x,a.y,0.,1.);}`;
const FS_DOWN = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx,uSk;uniform float uTh;vec3 S(vec2 d){vec3 q=texture(uTex,clamp(vU+d*uPx,uPx*.5,uSk-uPx*.5)).rgb;return q.r+q.g+q.b<1e5?min(q,vec3(24.)):vec3(0.);}
void main(){vec3 c=S(vec2(0.))*4.+S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.));c/=8.;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,.001);}o=vec4(c,1.);}`;
const FS_UP = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx,uSk;uniform float uTh;void main(){vec3 c=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture(uTex,clamp(vU+vec2(cos(a),sin(a))*uPx*1.5,uPx*.5,uSk-uPx*.5)).rgb;}o=vec4(c*.125*uTh,1.);}`;
const FS_RAY = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform highp sampler2D uDep;uniform vec4 uSun;uniform vec2 uSk;void main(){vec2 d=(uSun.xy*uSk-vU)/28.;vec2 u=vU+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){u+=d;vec2 q=clamp(u,vec2(.001),uSk-.002);float s=step(.99998,texture(uDep,q).r);c+=min(texture(uTex,q).rgb,vec3(2.6))*s*w;w*=.955;}o=vec4(c/28.*uSun.z,1.);}`;
/* dunkle Kontur um Figuren: dieselbe Haut, leicht aufgeblasen, nur die Rückseiten */
const FS_HULL = `#version 300 es
precision highp float;in vec3 vW;out vec4 o;uniform vec3 uEye,uAmbU;uniform float uFog;void main(){float d=distance(uEye,vW);o=vec4(mix(vec3(.010,.008,.012),uAmbU*.55,1.-exp(-d*uFog*.55)),1.);}`;
const FS_POST = `#version 300 es
precision highp float;in vec2 vU,vS;out vec4 o;uniform sampler2D uTex,uAO,uBl,uRay;uniform highp sampler2D uDep;uniform mediump sampler3D uLa,uLb;uniform float uLk,uOl,uSa,uT;uniform vec3 uWb;uniform vec4 uDof,uPj,uGr,uSt;uniform vec2 uPx,uSk;vec2 tU,mX;
vec2 K(vec2 u){return clamp(u,uPx*.5,mX);}
float vz(vec2 u){return uPj.z/(texture(uDep,K(u)).r*2.-1.+uPj.w);}
float coc(float z){return clamp((abs(z-uDof.x)-uDof.y)/max(z,.3)*uDof.z,0.,1.);}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;c=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
/* zum Vergrößern wird Helles gestaucht, sonst bekommen Flammen und Himmel Ränder */
vec3 TM(vec2 u){vec3 c=min(texture(uTex,K(u)).rgb,vec3(30.));return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec2 wU=vS;if(uSt.w>0.){vec2 sd=vS-uSt.xy;sd.x*=uPx.y/uPx.x*uSk.x/uSk.y;float se=length(sd);wU-=sd/max(se,.001)*smoothstep(.13,0.,abs(se-uSt.z))*uSt.w*.045;}tU=wU*uSk;mX=uSk-uPx*.5;
 vec2 sp=tU/uPx,t1=floor(sp-.5)+.5,ff=sp-t1,w0=ff*(-.5+ff*(1.-.5*ff)),w1=1.+ff*ff*(-2.5+1.5*ff),w2=ff*(.5+ff*(2.-1.5*ff)),w3=ff*ff*(-.5+.5*ff),w12=w1+w2,p0=(t1-1.)*uPx,p3=(t1+2.)*uPx,p12=(t1+w2/w12)*uPx;
 vec3 c=TM(vec2(p12.x,p0.y))*w12.x*w0.y+TM(vec2(p0.x,p12.y))*w0.x*w12.y+TM(p12)*w12.x*w12.y+TM(vec2(p3.x,p12.y))*w3.x*w12.y+TM(vec2(p12.x,p3.y))*w12.x*w3.y;c/=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;
 /* Schärfe je nach Kontrast: feine Zeichnung kräftig, harte Kanten kaum, und nie dunkler als der dunkelste oder merklich heller als der hellste Nachbar: keine Säume, keine schwarzen Punkte */
 {vec3 a=TM(tU+vec2(0.,uPx.y)),b=TM(tU-vec2(0.,uPx.y)),d=TM(tU+vec2(uPx.x,0.)),e=TM(tU-vec2(uPx.x,0.)),z=TM(tU),mn=min(min(min(a,b),min(d,e)),z),mx=max(max(max(a,b),max(d,e)),z);float h=max(mx.r,max(mx.g,mx.b)),t=min(mn.r,min(mn.g,mn.b)),k=sqrt(clamp(min(t,1.-h)/max(h,1e-4),0.,1.));c=clamp(c+(c-(a+b+d+e)*.25)*uSa*(.30+.70*k),mn,mx+(mx-mn)*.05);}
 c=max(c,0.);c/=max(1.-max(c.r,max(c.g,c.b)),.032);
 float z0=vz(tU);
 if(uDof.w>0.){float k0=coc(z0);vec3 S=c;float W=1.;float ro=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<26;i++){float q=sqrt((float(i)+.5)/26.),t=ro+float(i)*2.39996;vec2 u=tU+vec2(cos(t),sin(t)*uPx.y/uPx.x)*q*uDof.w*uSk.x;float z=vz(u),k=coc(z);float w=smoothstep(q-.18,q+.05,z>z0?min(k,max(k0,.0)):k);S+=min(texture(uTex,K(u)).rgb,vec3(12.))*w;W+=w;}c=S/W;}
 if(uOl>0.){vec2 px=uPx*1.15;float z=z0;if(z<45.){float l=vz(tU-vec2(px.x,0.)),r=vz(tU+vec2(px.x,0.)),t=vz(tU+vec2(0.,px.y)),b=vz(tU-vec2(0.,px.y));float e=max(max(l+r-2.*z,t+b-2.*z),0.)/z;c*=1.-uOl*smoothstep(.035,.16,e)*(1.-smoothstep(18.,45.,z));}}
 {/* Verdeckung aus halber Auflösung: Nur Nachbarn in gleicher Tiefe zählen, so läuft nichts über Kanten */vec2 g=vec2(textureSize(uAO,0)),au=tU*g-.5,ab=floor(au),f=au-ab;ivec2 m=ivec2(g*uSk+.5)-1;float s=0.,w=0.;for(int i=0;i<4;i++){ivec2 k=ivec2(i&1,i>>1);vec2 q=texelFetch(uAO,clamp(ivec2(ab)+k,ivec2(0),m),0).rg;float e=(q.g-z0)/(z0*.015+.02),b=((k.x==1?f.x:1.-f.x)*(k.y==1?f.y:1.-f.y)+.02)/(1.+e*e);s+=q.r*b;w+=b;}
  float ao=s/max(w,1e-5);vec3 am=max(vec3(ao),((ao*vec3(.5246,.4022,.2797)-vec3(1.3722,1.0845,.7968))*ao+vec3(1.8475,1.6822,1.5169))*ao);c*=mix(am,vec3(1.),smoothstep(.6,3.2,dot(c,vec3(.3,.6,.1))));}
 c+=texture(uBl,tU).rgb*uGr.x;c+=texture(uRay,tU).rgb;
 vec2 q=wU-.5;c*=(1.-dot(q,q)*uGr.z*.45)*uWb;c=aces(c*uGr.y*1.55);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12-uGr.w)*(1.-uGr.w*.22);c=pow(max(c,0.),vec3(.4545));{vec3 q3=c*(31./32.)+.5/32.;c=mix(texture(uLa,q3).rgb,texture(uLb,q3).rgb,uLk);}
 float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5);o=vec4(c+(n-.5)*.007,1.);}`;

/* Erdiger Bildton: Grün wird oliv und dunkler, Gelb und Blau werden gedämpft, Rot bleibt kräftig */
const erdig = (r, g, b, k) => {
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (d < 1e-4) return [r, g, b]; let h = 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4), s = d / mx, v = mx;
  const bg = (a, m, z) => h <= a || h >= z ? 0 : h < m ? (t => t * t * (3 - 2 * t))((h - a) / (m - a)) : (t => t * t * (3 - 2 * t))((z - h) / (z - m)), gr = bg(58, 98, 175) * k, ge = bg(24, 47, 74) * k, bl = bg(180, 222, 268) * k;
  h -= gr * 15; s *= 1 - gr * .36 - ge * .34 - bl * .26; v *= 1 - gr * .10 - ge * .06; const f = n => { const q = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(q, 4 - q, 1)); }; return [f(5), f(3), f(1)];
};
/* 18 bis 20: Bildfelder der Fotowaffen (Material 32 bis 34), 21: Kettenringe; ohne Fotos bleiben sie ungenutzt */ const NLAY = 22, NRM = [[1.1, .93], [3, .9], [6.2, .80], [6.4, .82], [7, .74], [3.2, .72], [3, .76], [5, .86], [4, .93], [2.6, .93], [6, .92], [1.8, .9], [2, .56], [1.6, .42], [2.6, .8], [1, .55], [2.2, .62], [2.4, .93], [1, .6], [1, .6], [1, .6], [2, .5]];
const EINS3 = new Float32Array([1, 1, 1]), NOFX = new Float32Array(4), KEINBL = new Float32Array(4), KEINAD = new Float32Array(12), NOFACE = new Float32Array(18);
const GLX = {
  gl: null, P: {}, batches: new Map(), skins: [], ribs: [], lv: 3,
  /* Qualitätsstufen; die Automatik im Spiel wählt die passende */
  LV: [{ s: .54, o: 1.3, f: .55, ms: 2, ao: 0, ray: 0, gr: 16, fur: 0, taps: 3, tree: 18, sh: 4, li: 2 }, { s: .64, o: 1.5, f: .65, ms: 2, ao: 0, ray: 0, gr: 22, fur: 3, taps: 4, tree: 24, sh: 3, li: 3 }, { s: .74, o: 1.8, f: .78, ms: 4, ao: 1, ray: 1, gr: 28, fur: 4, taps: 4, tree: 34, sh: 3, li: 4 }, { s: .86, o: 2.2, f: .9, ms: 4, ao: 1, ray: 1, gr: 34, fur: 6, taps: 5, tree: 46, sh: 2, li: 5 }, { s: 1, o: 2.6, f: 1, ms: 4, ao: 1, ray: 1, gr: 42, fur: 8, taps: 7, tree: 64, sh: 2, li: 7 }, { s: 1, o: 3, f: .92, ms: 4, ao: 1, ray: 1, gr: 42, fur: 8, taps: 6, tree: 60, sh: 2, li: 6 }],
  sk: 1, figuren: 0, /* Güte dieses Bildes: die gewählte Stufe, vom Tempowächter fein nachgeregelt (tempo.js) */ guete() { const L = this.LV[this.lv]; return typeof TEMPO === 'undefined' || this.TROCKEN ? L : TEMPO.guete(L); },
  init(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TEST }); if (!gl) return false;
    { const pv = gl.getExtension('WEBGL_provoking_vertex'); if (pv) pv.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL); } this.cv = cv; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = 1; UI.toast(typeof TEMPO !== 'undefined' && TEMPO.verluste().length < 3 ? 'Die Grafik wurde vom Gerät unterbrochen.' : 'Die Grafik wurde vom Gerät unterbrochen. Bitte lade die Seite neu.'); }); const fl = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); this.F = fl ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]; /* Hauptbild mit 32 statt 64 Bit je Punkt: halbe Speicherlast, gleicher Umfang */ this.FS = gl.getExtension('EXT_color_buffer_float') ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : this.F; if (!fl) this.FS = this.F;
    const mk = (n, v, f, def = '') => { const p = gl.createProgram(); for (let [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { if (def) s = s.replace('//DEF', def); if (t === gl.FRAGMENT_SHADER) s = s.replace('precision highp float;', 'precision highp float;precision highp sampler2D;precision highp samplerCube;'); const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(n + ': ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(n + ' link: ' + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); if (a.type >= 35678) (u._s = u._s || {})[k] = 1; } gl.useProgram(p); for (const [k, i] of [['uTex', 0], ['uShadow', 1], ['uHgt', 2], ['uA', 3], ['uNr', 4], ['uLeaf', 5], ['uEnv', 6], ['uDep', 7], ['uAO', 8], ['uBl', 9], ['uGm', 0], ['uRay', 10], ['uLa', 11], ['uLb', 12], ['uDa', 13], ['uHr', 14], ['uKa', 9], ['uKb', 10], ['uGe', 11], ['uDe', 15], ['uFb', 9], ['uShT', 7], ['uLS', 8], ['uLT', 12]]) if (u._s && u._s[k]) gl.uniform1i(u[k], i); return this.P[n] = { p, u }; };
    this.mk = mk; mk('gen', VS_FULL, FS_GEN); mk('nrm', VS_FULL, FS_NRM); mk('leafgen', VS_FULL, FS_LEAF);
    mk('main', VS_MAIN, FS_MAIN); mk('terr', VS_MAIN, FS_MAIN, '#define TERR'); mk('dekal', VS_MAIN, FS_MAIN, '#define DEKAL'); mk('leaf', VS_MAIN, FS_MAIN, '#define LEAF'); mk('grass', VS_MAIN, FS_GRASS); mk('grassb', VS_MAIN, FS_HB); mk('skin', VS_MAIN, FS_MAIN, '#define SKIN'); mk('fur', VS_MAIN, FS_MAIN, '#define SKIN\n#define FUR'); mk('depth', VS_MAIN, FS_DOP); mk('dleaf', VS_MAIN, FS_DEPTH); mk('dskin', VS_MAIN, FS_DOP, '#define SKIN'); mk('hull', VS_MAIN, FS_HULL, '#define SKIN\n#define HULL'); mk('sky', VS_FULL, FS_SKY); mk('water', VS_WATER, FS_WATER); mk('part', VS_PART, FS_PART); mk('rib', VS_RIB, FS_RIB);
    mk('ao', VS_BILD, FS_AO); mk('blur', VS_BILD, FS_BLUR); mk('down', VS_BILD, FS_DOWN); mk('up', VS_BILD, FS_UP); mk('ray', VS_BILD, FS_RAY); mk('post', VS_BILD, FS_POST); mk('mass', VS_BILD, FS_MASS);
    this.empty = gl.createVertexArray();
    const S = 256, d = new Uint8Array(S * S * 4), tn = (x, y, f, k) => { const g = (a, b) => hash2(((a % f) + f) % f + k * 101, ((b % f) + f) % f + k * 57); x *= f / S; y *= f / S; const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(g(xi, yi), g(xi + 1, yi), a), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), a), b); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; d[i] = 255 * (tn(x, y, 4, 1) * .45 + tn(x, y, 8, 2) * .27 + tn(x, y, 16, 3) * .16 + tn(x, y, 32, 4) * .12); d[i + 1] = 255 * (tn(x, y, 16, 5) * .3 + tn(x, y, 32, 6) * .3 + tn(x, y, 64, 7) * .25 + tn(x, y, 128, 8) * .15); d[i + 2] = 255 * clamp(tn(x, y * .12, 64, 9) * .6 + tn(x, y * .25, 128, 10) * .4, 0, 1); d[i + 3] = 255 * tn(x, y, 48 | 0, 11); }
    const tx = this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Schatten: zwei Stufen
    const T3 = gl.TEXTURE_2D_ARRAY, st = this.stex = gl.createTexture(); gl.bindTexture(T3, st); gl.texStorage3D(T3, 1, gl.DEPTH_COMPONENT24, 2048, 2048, 3); for (const [k, v] of [['TEXTURE_MIN_FILTER', 'LINEAR'], ['TEXTURE_MAG_FILTER', 'LINEAR'], ['TEXTURE_COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['TEXTURE_COMPARE_FUNC', 'LEQUAL'], ['TEXTURE_WRAP_S', 'CLAMP_TO_EDGE'], ['TEXTURE_WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(T3, gl[k], gl[v]);
    this.sfb = [0, 1, 2].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, st, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; });
    // Umgebungslicht
    this.env = gl.createTexture(); const TC = gl.TEXTURE_CUBE_MAP; gl.bindTexture(TC, this.env); gl.texStorage2D(TC, 8, this.F[0], 128, 128); gl.texParameteri(TC, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(TC, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of ['S', 'T']) gl.texParameteri(TC, gl['TEXTURE_WRAP_' + k], gl.CLAMP_TO_EDGE); this.efb = gl.createFramebuffer(); this.eface = 0;
    this.pvao = gl.createVertexArray(); this.pbuf = gl.createBuffer(); gl.bindVertexArray(this.pvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); this.pdat = new Float32Array(1400 * 12); gl.bufferData(gl.ARRAY_BUFFER, this.pdat.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.rvao = gl.createVertexArray(); this.rbuf = gl.createBuffer(); gl.bindVertexArray(this.rvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.rbuf); this.rdat = new Float32Array(600 * 7); gl.bufferData(gl.ARRAY_BUFFER, this.rdat.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true;
  },
  /* Materialtexturen auf der Grafikkarte erzeugen */
  *textures() {
    const gl = this.gl, N = this.texN || 512, T3 = gl.TEXTURE_2D_ARRAY, arr = (n, lay) => { const t = gl.createTexture(); gl.bindTexture(T3, t); gl.texStorage3D(T3, Math.log2(n) + 1, gl.RGBA8, n, n, lay); gl.texParameteri(T3, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T3, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(T3, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    this.tA = arr(N, NLAY); this.tN = arr(N, NLAY); this.tL = arr(N, 4); for (const k of ['S', 'T']) gl.texParameteri(T3, gl['TEXTURE_WRAP_' + k], gl.CLAMP_TO_EDGE); const tmp = this.target(N, N, true), fb = gl.createFramebuffer(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty); gl.activeTexture(gl.TEXTURE0);
    for (let l = 0; l < NLAY; l++) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty); gl.viewport(0, 0, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.fb); let p = this.P.gen; gl.useProgram(p.p); gl.uniform1i(p.u.uL, l); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, tmp.t); p = this.P.nrm; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); for (const [t, k] of [[this.tA, 1], [this.tN, 0]]) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, l); gl.uniform3f(p.u.uK, NRM[l][0], NRM[l][1], k); gl.drawArrays(gl.TRIANGLES, 0, 3); } if (l % (N > 512 ? 2 : 6) === 1) { gl.flush(); yield; } }
    const p = this.P.leafgen; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); gl.bindVertexArray(this.empty); for (let l = 0; l < 4; l++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.tL, 0, l); gl.uniform1i(p.u.uL, l); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const t of [this.tA, this.tN, this.tL]) { gl.bindTexture(T3, t); gl.generateMipmap(T3); } gl.deleteTexture(tmp.t); gl.deleteFramebuffer(tmp.fb); gl.deleteFramebuffer(fb); yield;
  },
  target(w, h, rep, F = this.F) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null); for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', rep ? gl.REPEAT : gl.CLAMP_TO_EDGE], ['WRAP_T', rep ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb, w, h }; },
  mesh(v, idx, sk, idx2) { // 28 Byte je Punkt, 36 mit Knochen
    const gl = this.gl, F = 13, n = v.length / F, st = sk ? 36 : 28, ab = new ArrayBuffer(n * st), f = new Float32Array(ab), s = new Int16Array(ab), b = new Uint8Array(ab); let r = 0, two = 0, cat = 'main', blade = 0, erd = 0;
    for (let i = 0; i < n; i++) { const k = i * F, mt = v[k + 10], tw = mt === MAT.leaf || mt === MAT.cloth ? two = 1 : 0, ct = mt === MAT.ground ? erd++ : mt === MAT.leaf ? (v[k + 11] > -.5 ? cat = 'leaf' : blade++) : (mt === 22 || mt === 28) && cat === 'main' ? (cat = 'dekal', 0) : 0, q = i * st; f[q / 4] = v[k]; f[q / 4 + 1] = v[k + 1]; f[q / 4 + 2] = v[k + 2]; for (let j = 0; j < 3; j++) s[q / 2 + 6 + j] = v[k + 3 + j] * 32767; s[q / 2 + 9] = clamp(v[k + 6], 0, 1) * 32767; for (let j = 0; j < 3; j++) b[q + 20 + j] = clamp(v[k + 7 + j], 0, 1) * 255; b[q + 23] = v[k + 10]; s[q / 2 + 12] = clamp(v[k + 11] * 256, -32767, 32767); s[q / 2 + 13] = clamp(v[k + 12] * 256, -32767, 32767); if (sk) for (let j = 0; j < 4; j++) { b[q + 28 + j] = sk[i * 8 + j]; b[q + 32 + j] = Math.round(sk[i * 8 + 4 + j] * 255); } r = Math.max(r, Math.hypot(v[k], v[k + 1], v[k + 2])); }
    const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, ab, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); const big = n > 65535; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW);
    const m = { vb, ib, n: idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, r, st, two, sk: !!sk, cat: erd === n ? 'terr' : cat === 'main' && blade === n ? 'grass' : cat }; m.vao = this.vao(m, null); if (idx2) { const ib2 = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(idx2) : new Uint16Array(idx2), gl.STATIC_DRAW); m.n2 = idx2.length; m.ib2 = ib2; m.vao2 = this.vao({ ...m, ib: ib2 }, null); } return m;
  },
  frei(m) { const gl = this.gl; if (!m || !gl) return; for (const k of ['vao', 'vao2']) if (m[k]) gl.deleteVertexArray(m[k]); for (const k of ['vb', 'ib', 'ib2']) if (m[k]) gl.deleteBuffer(m[k]); m.n = m.n2 = 0; },
  vao(m, inst) {
    const gl = this.gl, a = gl.createVertexArray(), S = m.st; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); const at = (i, n, t, nm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, S, o); }; at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.SHORT, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 20); at(8, 2, gl.SHORT, false, 24); if (m.sk) { at(9, 4, gl.UNSIGNED_BYTE, false, 28); at(10, 4, gl.UNSIGNED_BYTE, true, 32); }
    if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 3, gl.FLOAT, false, 64, i * 12); gl.vertexAttribDivisor(3 + i, 1); } gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 4, gl.FLOAT, false, 64, 48); gl.vertexAttribDivisor(7, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bindVertexArray(null); return a;
  },
  staticInst(mesh, arr) { const gl = this.gl, b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return { mesh, vao: this.vao(mesh, b), count: arr.length / 16, lo: mesh.lo && { mesh: mesh.lo, vao: this.vao(mesh.lo, b) } }; },
  heightTex(data, n, m = n) { const gl = this.gl; this.htex = this.htex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.htex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, m, 0, gl.RED, gl.FLOAT, data); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); },
  /* Entfernte Figuren behalten ihre Haltung für ein, zwei Bilder: Die Aufrufe werden gemerkt und wiederholt */
  rec: null, wieder(r) { for (let i = 0; i < r.n; i++) { const e = r.l[i]; this.put(e.mesh, e.m, e.r, e.g, e.b, e.t, e.f); } if (r.b) this.skins.push(r.b); if (r.b2) this.skins.push(r.b2); },
  put(mesh, m, r = 1, g = 1, b = 1, mat = 0, flash = 0) {
    if (this.rec) { const R = this.rec, e = R.l[R.n] || (R.l[R.n] = { m: new Float32Array(16) }); R.n++; e.mesh = mesh; e.m.set(m); e.r = r; e.g = g; e.b = b; e.t = mat; e.f = flash; }
    let q = this.batches.get(mesh); if (!q) { const buf = this.gl.createBuffer(); q = { mesh, n: 0, d: new Float32Array(16 * 8), buf, vao: this.vao(mesh, buf), cap: 0 }; this.batches.set(mesh, q); }
    if ((q.n + 1) * 16 > q.d.length) { const d = new Float32Array(q.d.length * 2); d.set(q.d); q.d = d; }
    if ((mat === 22 || mat === 28) && mesh.cat === 'main') mesh.cat = 'dekal'; const o = q.n * 16; q.d.set(m, o); q.d[o + 12] = r; q.d[o + 13] = g; q.d[o + 14] = b; q.d[o + 15] = mat + clamp(flash, 0, .98); q.n++;
  },
  /* einen Körper mit Knochen zeichnen; bones: Float32Array mit 12 Werten je Knochen (Welt x inverse Ruhelage) als Zeilen */
  body(mesh, rows, flash, fur, x, y, z, r, fx, bl, pers) { const o = { pers, fx, mesh, rows, flash: clamp(flash || 0, 0, .98), fur, cx: x, cy: y, cz: z, cr: r, bl }; if (this.rec) { if (this.rec.b) this.rec.b2 = o; else this.rec.b = o; } this.skins.push(o); },
  rib(a, b, c, d, col, k0, k1) { this.ribs.push(a, b, c, d, col, k0, k1); },
  /* Farbtabellen (LUT, 32×32×32): jede Gegend und Tageszeit bekommt ihren eigenen Bildton */
  lut(k) {
    const L = this.luts || (this.luts = {}); if (L[k]) return L[k]; const gl = this.gl, n = 32, d = new Uint8Array(n * n * n * 4), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const [sh, mi, hi, sat, con, lift] = { day: [[.97, .99, 1.02], [1.01, 1.0, .965], [1.04, 1.01, .93], .90, .26, .004], dusk: [[.96, .94, 1.07], [1.05, .985, .93], [1.07, 1.0, .87], 1.04, .24, .004], night: [[.86, .98, 1.16], [.93, .99, 1.08], [1.05, 1.0, .93], .92, .16, .006], gloam: [[.95, .92, 1.16], [.94, .98, 1.08], [1.0, 1.0, 1.04], .90, .24, .004], moor: [[.92, 1.03, .98], [1.0, 1.02, .92], [1.04, 1.02, .90], .88, .20, .008], mine: [[.99, .98, 1.02], [1.025, 1.0, .95], [1.05, 1.01, .91], .98, .24, 0], crypt: [[.90, 1.0, 1.10], [.98, 1.0, 1.0], [1.05, 1.01, .92], .90, .26, 0], abbey: [[.84, 1.04, 1.08], [.90, 1.04, 1.02], [1.0, 1.04, .98], .96, .26, 0] }[k === 'pfand' || k === 'ebba' || k === 'kerker' ? 'crypt' : k === 'kanal' ? 'abbey' : k === 'grotte' ? 'mine' : k === 'rot' ? 'dusk' : { raeuber: 'mine', netz: 'crypt', spiegel: 'abbey', hort: 'mine', halle: 'mine', ahnen: 'crypt', wurzel: 'moor', salz: 'mine', eis: 'crypt', leucht: 'abbey', schmelze: 'mine' }[k] || k] || [[1, 1, 1], [1, 1, 1], [1, 1, 1], 1, .18, 0], erd = { day: 1, dusk: .85, rot: .55, moor: .7, gloam: .5, night: .6 }[k] ?? .45;
    for (let b = 0, o = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, o += 4) { const c = erdig(r / 31, g / 31, b / 31, erd), l = c[0] * .3 + c[1] * .59 + c[2] * .11, ws = 1 - ss(.0, .45, l), wh = ss(.45, .95, l), wm = 1 - ws - wh, mx = Math.max(...c), mn = Math.min(...c), S = mx > 0 ? (mx - mn) / mx : 0, vib = mix(sat + (1 - S) * .06, 1, S * .5); for (let i = 0; i < 3; i++) { let v = mix(l, c[i], vib) * (sh[i] * ws + mi[i] * wm + hi[i] * wh); v = Math.max(0, Math.min(1, v)); v = mix(v, v * v * (3 - 2 * v), con); d[o + i] = Math.round(Math.max(0, Math.min(1, v + lift * (1 - v))) * 255); } d[o + 3] = 255; }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 11); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, q, v); return L[k] = t;
  },
  mass() { this.vw = this.cv.clientWidth || innerWidth; this.vh = this.cv.clientHeight || innerHeight; },
  resize() {
    if (!this.vw || (this.mz = (this.mz || 0) + 1) > 90) { this.mz = 0; this.mass(); } const gl = this.gl, cv = this.cv, w = this.vw, h = this.vh, dpr = window.devicePixelRatio || 1, Q = this.LV[this.lv], dp = Math.min(dpr, 2) * Q.s, W = Math.max(8, Math.round(w * dp)), H = Math.max(8, Math.round(h * dp)), co = Math.min(dpr, Q.o), CW = Math.max(8, Math.round(w * co)), CH = Math.max(8, Math.round(h * co)); if (cv.width !== CW || cv.height !== CH) { cv.width = CW; cv.height = CH; } if (this.T && this.T.w === W && this.T.h === H && this.T.ms0 === Q.ms) return;
    if (this.T) { const o = this.T; for (const t of [o.sc, o.ao, o.ao2, o.gm, o.ray, ...o.bl]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.fb); } if (o.gv) { gl.deleteFramebuffer(o.gv.fb); gl.deleteRenderbuffer(o.gv.rb); } gl.deleteTexture(o.dep); gl.deleteFramebuffer(o.ms); gl.deleteRenderbuffer(o.rc); gl.deleteRenderbuffer(o.rd); }
    const T = this.T = { w: W, h: H, ms0: Q.ms }; T.sc = this.target(W, H, 0, this.FS); T.dep = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.dep); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [['MIN_FILTER', gl.NEAREST], ['MAG_FILTER', gl.NEAREST], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); gl.bindFramebuffer(gl.FRAMEBUFFER, T.sc.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T.dep, 0);
    const want = Q.ms, sam = Math.min(want, ...[...(gl.getInternalformatParameter(gl.RENDERBUFFER, this.F[0], gl.SAMPLES) || [0])].slice(0, 1)); T.sam = sam; T.ms = gl.createFramebuffer(); T.rc = gl.createRenderbuffer(); T.rd = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sam, this.FS[0], W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sam, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rd); T.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const D = k => [Math.max(2, W >> k), Math.max(2, H >> k)]; T.ao = this.target(...D(1)); T.ao2 = this.target(...D(1)); T.gm = this.target(...D(1), 0, [gl.R8, gl.RED, gl.UNSIGNED_BYTE]); { const n = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R8, gl.SAMPLES) || [0])[0] || 0); T.gv = null; if (n > 1) { const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.R8, ...D(1)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) T.gv = { fb, rb }; else { gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb); } } } T.ray = this.target(...D(2)); T.bl = [1, 2, 3, 4, 5, 6].map(k => this.target(...D(k))); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  bind(unit, t, k) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(k || gl.TEXTURE_2D, t); },
  /* Abschnitte: Nur was in der Umgebung liegt, wird überhaupt geprüft. Neu gesammelt wird erst nach zehn Metern Weg. */
  sect(f, c) {
    let S = this.sec; if (!S || S.k !== f.statics || S.g !== f.grass || Math.abs(S.x - c.x) + Math.abs(S.z - c.z) > 10) {
      const k = f.statics, g = f.grass, nah = (L, m) => { const o = []; if (L) for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.cx === undefined) { s.dq = 0; o.push(s); continue; } const x = s.cx - c.x, z = s.cz - c.z, R = (m || s.far || 640) + s.cr + 12; if (x * x + z * z < R * R) o.push(s); } return o; };
      S = this.sec = { k, g, x: c.x, z: c.z, st: nah(f.statics), ins: nah(f.insts), gr: g ? nah(g, 58) : null };
    }
    for (const L of [S.st, S.ins, S.gr]) if (L) for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.cx !== undefined) { const x = s.cx - c.x, z = s.cz - c.z; s.dq = Math.sqrt(x * x + z * z); } }
    f.statics = S.st; f.insts = S.ins; f.grass = S.gr;
  },
  versteckt: o => o.far > 0 && o.far < .1,
  render(f) {
    const gl = this.gl; this.resize(); const Q = this.guete(), T = this.T, sk = this.sk = typeof TEMPO === 'undefined' ? 1 : TEMPO.aNun, W = Math.max(8, Math.round(T.w * sk)), H = Math.max(8, Math.round(T.h * sk)), c = f.cam; this.figuren = 0; this.sect(f, c);
    const view = M4.look(c.x, c.y, c.z, c.tx, c.ty, c.tz), asp = T.w / T.h, fov = (asp < 1 ? 1.16 : .92) * (f.fov || 1), near = .12, far = 640, proj = M4.persp(fov, asp, near, far), VP = M4.mul(proj, view); this.VP = VP; this.VP = VP;
    const dc = o => { if (o.dq !== undefined) return o.dq; if (o.cx === undefined) return 0; const x = o.cx - c.x, z = o.cz - c.z; return Math.sqrt(x * x + z * z); };
    const rt = [view[0], view[4], view[8]], up = [view[1], view[5], view[9]], fw = [-view[2], -view[6], -view[10]], th = Math.tan(fov / 2);
    const pl = []; for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, -1]]) { const p = [0, 1, 2, 3].map(k => VP[k * 4 + 3] + s * VP[k * 4 + i]); const l = Math.hypot(p[0], p[1], p[2]); pl.push(p.map(v => v / l)); }
    const weg = this.versteckt, vis = o => { if (weg(o)) return false; /* far = .01 heißt versteckt. Bis 29.12. galt das nur in der Ferne: Wer im Haus stand, sah umgestürzte Bänke und Blut, bevor etwas geschehen war */ if (o.cx === undefined) return true; const x = o.cx, y = o.cy, z = o.cz, r = -o.cr; for (let i = 0; i < 5; i++) { const p = pl[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < r) return false; } return !o.far || dc(o) < o.far * Q.f + o.cr; };
    for (const q of this.batches.values()) if (q.n) { gl.bindBuffer(gl.ARRAY_BUFFER, q.buf); if (q.cap < q.d.byteLength) { gl.bufferData(gl.ARRAY_BUFFER, q.d, gl.DYNAMIC_DRAW); q.cap = q.d.byteLength; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.d, 0, q.n * 16); }
    let ribN = 0, partN = 0; if (this.ribs.length) { const d = this.rdat; let k = 0; const R = this.ribs; for (let i = 0; i < R.length && k < 590 * 7; i += 7) { const [a, b, c2, e, col, k0, k1] = [R[i], R[i + 1], R[i + 2], R[i + 3], R[i + 4], R[i + 5], R[i + 6]]; for (const [q, w] of [[a, 0], [b, k0], [c2, 0], [c2, 0], [b, k0], [e, k1]]) { d[k++] = q[0]; d[k++] = q[1]; d[k++] = q[2]; d[k++] = col[0]; d[k++] = col[1]; d[k++] = col[2]; d[k++] = w; } } gl.bindBuffer(gl.ARRAY_BUFFER, this.rbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, k); ribN = k; }
    const ps = f.parts; if (ps.length) { const d = this.pdat; let n = 0; for (const q of ps) { if (n >= (Q.teile || 1400)) break; const a = q.a, o = n * 12; d[o] = q.x; d[o + 1] = q.y; d[o + 2] = q.z; d[o + 3] = q.s; d[o + 4] = q.r * a; d[o + 5] = q.g * a; d[o + 6] = q.b * a; d[o + 7] = q.o * a; d[o + 8] = q.rot || 0; d[o + 9] = q.k || 0; d[o + 10] = q.st || 1; if (q.k === 7) { const C = f.cam, X = C.tx - C.x, Y = C.ty - C.y, Z = C.tz - C.z, l = Math.hypot(X, Y, Z) || 1, h = Math.hypot(X, Z) || 1, rx = -Z / h, rz = X / h, a1 = q.vx * rx + q.vz * rz, a2 = (q.vy * h * h - (q.vx * X + q.vz * Z) * Y) / (h * l); d[o + 8] = -Math.atan2(a1, a2); d[o + 10] = 1 + Math.min(2.4, Math.hypot(a1, a2) * .42); } d[o + 11] = q.sd === undefined ? (q.sd = Math.random()) : q.sd; n++; } gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 12); partN = n; }
    const L = f.night > .5 ? f.moonDir : f.sunDir; { const q = this.sL; if (!q || f.jump || q[0] * L[0] + q[1] * L[1] + q[2] * L[2] < .9999994) this.sL = L.slice(); } const SL = this.sL, ax = Math.round(f.pl[0] / 24) * 24, az = Math.round(f.pl[2] / 24) * 24;
    const casc = (R, z) => { const sx = f.pl[0] + fw[0] * R * z, sz = f.pl[2] + fw[2] * R * z, sy = f.pl[1]; const SV = M4.look(sx + SL[0] * 160, sy + SL[1] * 160, sz + SL[2] * 160, sx, sy, sz); const tx = R * 2 / 2048; for (const k of [0, 1]) { const o = SV[k] * ax + SV[8 + k] * az, v = SV[12 + k] + o; SV[12 + k] = Math.round(v / tx) * tx - o; } return { M: M4.mul(M4.ortho(R, R, 1, 340), SV), V: SV, x: sx, z: sz, R }; };
    const wind = .5 + f.cloud * .8, com = u => { gl.uniform3f(u.uSunDir, ...f.sunDir); gl.uniform3f(u.uSunCol, ...f.sunCol); gl.uniform3f(u.uZen, ...f.zen); gl.uniform3f(u.uHor, ...f.hor); gl.uniform3f(u.uMoonDir, ...f.moonDir); gl.uniform1f(u.uNight, f.night); gl.uniform1f(u.uT, f.t); gl.uniform1f(u.uCloud, f.cloud); gl.uniform1f(u.uMist, f.mist || 0); };
    this.bind(1, this.stex, gl.TEXTURE_2D_ARRAY); this.bind(2, this.htex); this.bind(3, this.tA, gl.TEXTURE_2D_ARRAY); this.bind(4, this.tN, gl.TEXTURE_2D_ARRAY); this.bind(5, this.tL, gl.TEXTURE_2D_ARRAY); this.bind(6, this.env, gl.TEXTURE_CUBE_MAP); if (this.david) { this.bind(13, this.david); this.bind(14, this.relief); if (this.gesicht) this.bind(11, this.gesicht); } this.bind(0, this.tex);
    // Umgebungslicht: eine Seite je Bild
    { this.ec = (this.ec || 0) + 1; const faces = f.indoor !== this.envIn || f.jump ? 6 : this.ec % (this.hz > 70 ? 6 : 3) ? 0 : 1; this.envIn = f.indoor; if (faces) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.efb); gl.viewport(0, 0, 128, 128); this.bind(6, null, gl.TEXTURE_CUBE_MAP); const p = this.P.sky; gl.useProgram(p.p); com(p.u); gl.uniform1f(p.u.uEnvP, 1); gl.uniform3f(p.u.uAmbD, ...f.ambD); gl.bindVertexArray(this.empty); for (let k = 0; k < faces; k++) { const i = this.eface = (this.eface + 1) % 6, [r, u, w] = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]][i]; gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, this.env, 0); if (f.indoor) { gl.clearColor(...f.ambU.map(v => v * .8), 1); gl.clear(gl.COLOR_BUFFER_BIT); } else { gl.uniform3f(p.u.uRt, ...r); gl.uniform3f(p.u.uUp, ...u); gl.uniform3f(p.u.uFw, ...w); gl.drawArrays(gl.TRIANGLES, 0, 3); } } this.bind(6, this.env, gl.TEXTURE_CUBE_MAP); if (this.eface === 5 || faces > 1) gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.activeTexture(gl.TEXTURE0); } }
    const base = (u, pv) => { gl.uniformMatrix4fv(u.uVP, false, pv); gl.uniform1f(u.uT, f.t); gl.uniform1f(u.uWind, wind); gl.uniform3f(u.uEye, c.x, c.y, c.z); gl.uniform3f(u.uPl, ...f.pl); gl.uniform1f(u.uGrass, 0); if (u.uWel) { const w = f.welle; if (w) gl.uniform4f(u.uWel, w.x, w.z, w.r, w.k); else gl.uniform4f(u.uWel, 0, 0, 0, 0); } };
    let cu = -1; const cull = m => { const k = m.two ? 0 : 1; if (k !== cu) { cu = k; k ? gl.enable(gl.CULL_FACE) : gl.disable(gl.CULL_FACE); } };
    const consts = () => { for (let i = 3; i < 7; i++) gl.vertexAttrib3f(i, i === 3 ? 1 : 0, i === 4 ? 1 : 0, i === 5 ? 1 : 0); gl.vertexAttrib4f(7, 1, 1, 1, 0); };
    const inst = (m, vao, n) => { cull(m); gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, n); }, stat = m => { cull(m); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); }, bones = (p, b) => { gl.uniform4fv(p.u.uB, b.rows, 0, b.mesh.fein ? 864 : Math.min(396, b.rows.length)); if (p.u.uFa) { gl.uniform1fv(p.u.uFa, b.mesh.face || NOFACE); gl.uniform4fv(p.u.uFx, b.fx || NOFX); } if (p.u.uBl) gl.uniform4fv(p.u.uBl, b.bl || KEINBL); if (p.u.uAd) gl.uniform4fv(p.u.uAd, b.rows.ad || KEINAD); if (p.u.uGz) gl.uniform1f(p.u.uGz, this.gesicht ? 1 : 0); const q = b.pers, t = q && q.ton || EINS3; gl.vertexAttrib4f(7, t[0], t[1], t[2], b.flash); if (p.u.uHu) { gl.uniform3fv(p.u.uHu, q && q.hu || EINS3); gl.uniform3fv(p.u.uHa, q && q.ha || EINS3); } };
    const lod = (s, S) => s.lo && (S || dc(s) > Q.tree) ? s.lo : s;
    /* Schattenkarte: nur Tiefe, Laub als einziges mit Aussparungen */
    const lsp = (o, S) => { const V = S.V, y = o.cy ?? 6, q = S.R + o.cr; return Math.abs(V[0] * o.cx + V[4] * y + V[8] * o.cz + V[12]) < q && Math.abs(V[1] * o.cx + V[5] * y + V[9] * o.cz + V[13]) < q; };
    const shadow = S => {
      let zt = 0; const ok = o => !weg(o) && (!S.teil || zt++ % S.teil[1] === S.teil[0]) && (o.cx === undefined || (!o.noShadow && !(S.R > 80 && o.far && o.far < 100) && lsp(o, S))); let p = this.P.depth; gl.useProgram(p.p); base(p.u, S.M); consts(); for (const s of f.statics) if (ok(s)) stat(s.mesh); for (const s of f.insts) if (s.mesh.cat !== 'leaf' && ok(s)) inst(s.mesh, s.vao, s.count); if (S.R < 80) for (const q of this.batches.values()) if (q.n && q.mesh.cat !== 'leaf') inst(q.mesh, q.vao, q.n);
      p = this.P.dleaf; gl.useProgram(p.p); base(p.u, S.M); for (const s of f.insts) if (s.mesh.cat === 'leaf' && ok(s)) { const l = lod(s, S); inst(l.mesh || s.mesh, l.vao, s.count); }
      if (f.natur) NATUR.schatten(f, S, cull, base, lsp);
      if (S.R < 80 && this.skins.length) { p = this.P.dskin; gl.useProgram(p.p); base(p.u, S.M); cull({ two: 1 }); for (const b of this.schS && this.schS.length ? this.skins.concat(this.schS) : this.skins) if (ok(b)) { bones(p, b); const m = b.mesh; gl.bindVertexArray(m.vao2 || m.vao); gl.drawElements(gl.TRIANGLES, m.vao2 ? m.n2 : m.n, m.type, 0); } }
    };
    /* Hauptbild: Undurchsichtiges zuerst und ohne Aussparungen, damit die Grafikkarte Verdecktes überspringt */
    const scene = () => {
      let p = this.P.skin; if (this.skins.length) { if (T.ok && T.sam > 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(p.p); cull({ two: 1 }); consts(); for (const b of this.skins) if (vis(b) && !(b.mesh.kleid && b.mesh.kleid.weg)) { this.figuren++; bones(p, b); const m = b.mesh, lo = m.vao2 && dc(b) > (Q.leute || 13); if (m.kleid && m.kleid.a) { this.bind(9, m.kleid.a); this.bind(10, m.kleid.b); m.kleid.t = G.t; gl.activeTexture(gl.TEXTURE0); } const q = !lo && m.fk && m.kleid.vm && dc(b) < 7 * Math.max(1, b.cr / 1.7) && m.kleid.vm[m.fk] || m; gl.bindVertexArray(lo ? m.vao2 : q.vao); gl.drawElements(gl.TRIANGLES, lo ? m.n2 : q.n, q.type, 0); } gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
      if (f.hull && this.skins.length) { p = this.P.hull; gl.useProgram(p.p); base(p.u, VP); gl.uniform1f(p.u.uHull, f.hull); gl.uniform1f(p.u.uFog, f.fog); gl.uniform3f(p.u.uAmbU, ...f.ambU); consts(); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const b of this.skins) if (dc(b) < 26 && vis(b)) { bones(p, b); const m = b.mesh, lo = m.vao2 && dc(b) > 13; gl.bindVertexArray(lo ? m.vao2 : m.vao); gl.drawElements(gl.TRIANGLES, lo ? m.n2 : m.n, m.type, 0); } gl.cullFace(gl.BACK); cu = -1; }
      p = this.P.main; gl.useProgram(p.p); consts(); for (const q of this.batches.values()) if (q.n && q.mesh.cat === 'main') inst(q.mesh, q.vao, q.n); const V = this.vV || (this.vV = []), I2 = this.vI || (this.vI = []); V.length = I2.length = 0; for (let i = 0; i < f.statics.length; i++) if (vis(f.statics[i])) V.push(f.statics[i]); for (let i = 0; i < f.insts.length; i++) if (vis(f.insts[i])) I2.push(f.insts[i]); V.sort((a, b) => a.dq - a.cr - b.dq + b.cr); for (const s of V) if (s.mesh.cat === 'main') stat(s.mesh); for (const s of I2) if (s.mesh.cat === 'main') inst(s.mesh, s.vao, s.count);
      p = this.P.terr; gl.useProgram(p.p); for (const s of V) if (s.mesh.cat === 'terr') stat(s.mesh);
      p = this.P.dekal; gl.useProgram(p.p); for (const q of this.batches.values()) if (q.n && q.mesh.cat === 'dekal') inst(q.mesh, q.vao, q.n); for (const s of V) if (s.mesh.cat === 'dekal') stat(s.mesh); for (const s of I2) if (s.mesh.cat === 'dekal') inst(s.mesh, s.vao, s.count);
      p = this.P.grass; gl.useProgram(p.p); gl.uniform1f(p.u.uGrass, 0); const GZ = this.GZ = [], halm = (m, v, n, g) => { inst(m, v, n); GZ.push(m, v, n, g); }; for (const s of I2) if (s.mesh.cat === 'grass') halm(s.mesh, s.vao, s.count, 0); for (const q of this.batches.values()) if (q.n && q.mesh.cat === 'grass') halm(q.mesh, q.vao, q.n, 0); if (f.grass) { gl.uniform1f(p.u.uGrass, Q.gr); for (const s of f.grass) { const d = dc(s); if (d < Q.gr + s.cr && vis(s)) { const l = s.lo && d > 15 + this.lv * 2 ? s.lo : s; halm(l.mesh || s.mesh, l.vao, s.count, Q.gr); } } }
      const a2c = T.ok && T.sam > 1; if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); p = this.P.leaf; gl.useProgram(p.p); { let kr = 0; for (const s of I2) if (s.mesh.cat === 'leaf') { const l = lod(s), k = s.mesh.kr && dc(s) < s.cr + 16 ? s.mesh.kr : NIX3; if (k !== kr) { kr = k; gl.uniform3fv(p.u.uKr, k); } inst(l.mesh || s.mesh, l.vao, s.count); } gl.uniform3fv(p.u.uKr, NIX3); }
      if (Q.fur) { p = this.P.fur; let on = 0; for (const b of this.skins) if (b.fur && vis(b)) { const d = dc(b); if (d > 15) continue; if (!on) { gl.useProgram(p.p); cull({ two: 1 }); consts(); on = 1; } bones(p, b); if (b.mesh.kleid && b.mesh.kleid.a) { this.bind(9, b.mesh.kleid.a); this.bind(10, b.mesh.kleid.b); gl.activeTexture(gl.TEXTURE0); } const n = Math.max(3, Math.round(Math.min(Q.fur, b.fur[0]) * (d < 7 ? 1 : .6))); gl.uniform4f(p.u.uFur, n, b.fur[1], b.fur[2], b.fur[3] || 0); gl.bindVertexArray(b.mesh.vao2 || b.mesh.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mesh.vao2 ? b.mesh.n2 : b.mesh.n, b.mesh.type, 0, n); } }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); if (f.natur) NATUR.zeichne(f, cull, vis);
    };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.frontFace(gl.CCW); gl.depthFunc(gl.LEQUAL);
    const shOn = !f.indoor && f.sunCol[0] + f.sunCol[1] + f.sunCol[2] > .06;
    if (shOn) {
      this.fr = (this.fr || 0) + 1; let C1 = this.c1; const up1 = !C1 || f.jump || Math.hypot(C1.x - f.pl[0], C1.z - f.pl[2]) > 11 || this.fr - this.f1 > 150, upm = !this.cm || f.jump || !up1 && this.fr % (Q.sh * (this.hz > 70 ? 2 : 1)) === 0; const s1 = up1 && (!C1 || f.jump || LICHT.kopie === 0); if (s1) { C1 = this.c1 = casc(130, 0); this.f1 = this.fr; this.fern = null; } else if (up1 && !this.fern) this.fern = { C: casc(130, 0), k: 0, st: f.statics, ins: f.insts }; if (upm) this.cm = casc(f.shadowR || 36, .5); this.c0 = casc(10.5, .42); gl.enable(gl.POLYGON_OFFSET_FILL); gl.viewport(0, 0, 2048, 2048); this.bind(1, null, gl.TEXTURE_2D_ARRAY);
      for (const [i, C, on] of [[0, this.c0, true], [1, this.cm, upm], [2, C1, s1]]) if (on) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfb[i]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.polygonOffset([1.2, 1.4, 2.2][i], [2, 2, 4][i]); shadow(C); } if (this.fern) LICHT.ferne(f, this.fern, shadow); gl.disable(gl.CULL_FACE);
      gl.disable(gl.POLYGON_OFFSET_FILL); this.bind(1, this.stex, gl.TEXTURE_2D_ARRAY); gl.activeTexture(gl.TEXTURE0);
    }
    LICHT.karten(f, { base, consts, inst, stat, bones, cull, Q }); cu = -1; gl.bindFramebuffer(gl.FRAMEBUFFER, T.ok ? T.ms : T.sc.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const lp = this.lpA || (this.lpA = new Float32Array(32)), lc = this.lcA || (this.lcA = new Float32Array(24)); lp.fill(0); lc.fill(0); for (let i = 0; i < f.lights.length && i < 8; i++) { const l = f.lights[i], o = i * 4, q = i * 3; lp[o] = l.x; lp[o + 1] = l.y; lp[o + 2] = l.z; lp[o + 3] = l.r; const w = LICHT.farbe(l.c, f.indoor && l.x === f.pl[0] && l.z === f.pl[2]); lc[q] = w[0]; lc[q + 1] = w[1]; lc[q + 2] = w[2]; } const I = M4.ortho(1, 1, 0, 1);
    const nl = Math.min(f.lights.length, Q.li); for (const n of ['skin', 'main', 'dekal', 'terr', 'leaf', 'grass'].concat(Q.fur && this.skins.some(b => b.fur) ? ['fur'] : [], f.natur ? NATUR.PN : [])) { const p = this.P[n]; gl.useProgram(p.p); com(p.u); base(p.u, VP); gl.uniformMatrix4fv(p.u.uSM, false, shOn ? this.c0.M : I); gl.uniformMatrix4fv(p.u.uSM2, false, shOn ? this.c1.M : I); gl.uniformMatrix4fv(p.u.uSMm, false, shOn ? this.cm.M : I); gl.uniform3f(p.u.uAmbU, ...f.ambU); gl.uniform3f(p.u.uAmbD, ...f.ambD); gl.uniform1f(p.u.uFog, f.fog); gl.uniform1f(p.u.uShOn, shOn ? 1 : 0); gl.uniform1f(p.u.uIndoor, f.indoor ? 1 : 0); gl.uniform1f(p.u.uWet, f.wet || 0); gl.uniform4fv(p.u.uLP, lp); gl.uniform3fv(p.u.uLC, lc); gl.uniform1i(p.u.uLN, nl); gl.uniform1i(p.u.uTaps, Q.taps); LICHT.werte(p.u, f, shOn ? this.cm.R : 36); }
    scene(); LICHT.los(); gl.disable(gl.CULL_FACE); cu = -1;
    let p;
    if (!f.indoor) {
      p = this.P.sky; gl.useProgram(p.p); com(p.u); gl.uniform1f(p.u.uEnvP, 0); gl.uniform3f(p.u.uRt, ...rt.map(v => v * th * asp)); gl.uniform3f(p.u.uUp, ...up.map(v => v * th)); gl.uniform3f(p.u.uFw, ...fw); gl.depthMask(false); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); p = this.P.water; gl.useProgram(p.p); com(p.u); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3f(p.u.uEye, c.x, c.y, c.z); gl.uniform3f(p.u.uAmbU, ...f.ambU); gl.uniform1f(p.u.uFog, f.fog); gl.uniform1f(p.u.uSize, f.size);
      for (const w of f.water) { gl.uniform4f(p.u.uRect, ...w.rect); gl.uniform1f(p.u.uLvl, w.y); gl.uniform3f(p.u.uDeep, ...w.col); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (this.dunst) { this.dunst(f, VP, com, rt, up); cu = -1; } /* Rauchsäulen, Flammen, Asche (welt3bild.js) */
    if (ribN) { gl.useProgram(this.P.rib.p); gl.uniformMatrix4fv(this.P.rib.u.uVP, false, VP); gl.bindVertexArray(this.rvao); gl.drawArrays(gl.TRIANGLES, 0, ribN / 7); }
    if (partN) { p = this.P.part; gl.useProgram(p.p); if (this.fxB) { this.bind(9, this.fxB); gl.activeTexture(gl.TEXTURE0); } gl.uniform1f(p.u.uT, f.t); gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3f(p.u.uRt, ...rt); gl.uniform3f(p.u.uUp, ...up); gl.bindVertexArray(this.pvao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, partN); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (T.ok) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sc.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
    LICHT.messen(T, f); // Nachbearbeitung
    gl.bindVertexArray(this.empty); const pass = (n, dst, fn) => { const q = this.P[n]; gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null); dst ? gl.viewport(0, 0, Math.max(1, Math.round(dst.w * W / T.w)), Math.max(1, Math.round(dst.h * H / T.h))) : gl.viewport(0, 0, this.cv.width, this.cv.height); if (q.u.uSk) gl.uniform2f(q.u.uSk, W / T.w, H / T.h); fn && fn(q.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    this.bind(7, T.dep);
    if (Q.ao) { const pj = [th * asp, th, -2 * far * near / (far - near), -(far + near) / (far - near)]; let hb = 0; if (f.natur && NATUR.halmbild || this.GZ && this.GZ.length) { const w2 = Math.max(1, Math.round(T.gm.w * W / T.w)), h2 = Math.max(1, Math.round(T.gm.h * H / T.h)); gl.bindFramebuffer(gl.FRAMEBUFFER, T.gv ? T.gv.fb : T.gm.fb); gl.viewport(0, 0, w2, h2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (this.GZ && this.GZ.length) { const G4 = this.GZ, p = this.P.grassb; hb = 1; gl.disable(gl.CULL_FACE); gl.useProgram(p.p); base(p.u, VP); gl.uniform4f(p.u.uPj, ...pj); gl.uniform3f(p.u.uKr, 0, 0, 0); for (let i = 0; i < G4.length; i += 4) { gl.uniform1f(p.u.uGrass, G4[i + 3]); gl.bindVertexArray(G4[i + 1]); gl.drawElementsInstanced(gl.TRIANGLES, G4[i].n, G4[i].type, 0, G4[i + 2]); } } if (f.natur && NATUR.halmbild) hb += NATUR.halmbild(base, VP, pj); if (T.gv) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.gv.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.gm.fb); gl.blitFramebuffer(0, 0, w2, h2, 0, 0, w2, h2, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); } gl.bindVertexArray(this.empty); this.bind(7, T.dep); } this.bind(0, T.gm.t); pass('ao', T.ao, u => { gl.uniform4f(u.uPj, ...pj); gl.uniform1f(u.uGa, hb ? 1 : 0); }); this.bind(0, T.ao.t); pass('blur', T.ao2); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, T.ao2.fb); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    let src = T.sc; T.bl.forEach((b, i) => { this.bind(0, src.t); pass('down', b, u => { gl.uniform2f(u.uPx, 1 / src.w, 1 / src.h); gl.uniform1f(u.uTh, i ? 0 : f.indoor ? .75 : f.night > .5 ? .5 : 1.15); }); src = b; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = T.bl.length - 1; i > 0; i--) { this.bind(0, T.bl[i].t); pass('up', T.bl[i - 1], u => { gl.uniform2f(u.uPx, 1 / T.bl[i].w, 1 / T.bl[i].h); gl.uniform1f(u.uTh, .85); }); } gl.disable(gl.BLEND);
    let ray = 0; if (Q.ray && !f.indoor) { const D = L, w = VP[3] * (c.x + D[0] * 400) + VP[7] * (c.y + D[1] * 400) + VP[11] * (c.z + D[2] * 400) + VP[15]; if (w > 0) { const X = (VP[0] * (c.x + D[0] * 400) + VP[4] * (c.y + D[1] * 400) + VP[8] * (c.z + D[2] * 400) + VP[12]) / w, Y = (VP[1] * (c.x + D[0] * 400) + VP[5] * (c.y + D[1] * 400) + VP[9] * (c.z + D[2] * 400) + VP[13]) / w, e = Math.max(Math.abs(X), Math.abs(Y)); ray = 1 - smooth(.7, 1.9, e); if (ray > 0) { this.bind(0, T.sc.t); pass('ray', T.ray, u => gl.uniform4f(u.uSun, X * .5 + .5, Y * .5 + .5, ray * (.20 + (f.mist || 0) * .16) * (1 - f.cloud * .4), 0)); } } } if (!ray) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.ray.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    this.bind(7, T.dep); this.bind(8, T.ao2.t); this.bind(9, T.bl[0].t); this.bind(10, T.ray.t); this.bind(0, T.sc.t); pass('post', null, u => { gl.uniform2f(u.uPx, 1 / T.w, 1 / T.h); gl.uniform1f(u.uSa, 1.05); gl.uniform3fv(u.uWb, LICHT.wb); gl.uniform4f(u.uGr, f.indoor ? .30 : .20, (f.exp || 1) * LICHT.em, .85 + (f.fahl || 0) * 1.6, f.fahl || 0); { const w = f.welle; let q = null; if (w && w.k > 0 && w.bild) { const V = this.VP, X = w.x, Y = w.y, Z = w.z, W4 = V[3] * X + V[7] * Y + V[11] * Z + V[15]; if (W4 > .3) q = [(V[0] * X + V[4] * Y + V[8] * Z + V[12]) / W4 * .5 + .5, (V[1] * X + V[5] * Y + V[9] * Z + V[13]) / W4 * .5 + .5, w.r / W4 * .62, w.k * w.bild]; } q ? gl.uniform4f(u.uSt, ...q) : gl.uniform4f(u.uSt, 0, 0, 0, 0); } gl.uniform1f(u.uT, f.t); const lt = f.lut || ['day', 'day', 0]; this.bind(11, this.lut(lt[0]), gl.TEXTURE_3D); this.bind(12, this.lut(lt[1]), gl.TEXTURE_3D); gl.uniform1f(u.uLk, lt[2]); gl.uniform1f(u.uOl, f.outl ?? .5); gl.uniform4f(u.uPj, 0, 0, -2 * far * near / (far - near), -(far + near) / (far - near)); const D = f.dof && this.lv > 0 ? f.dof : [1, 1, 0, 0]; gl.uniform4f(u.uDof, ...D); });
    for (const k of [7, 8, 9, 10]) this.bind(k, null); this.bind(0, this.tex); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    for (const q of this.batches.values()) q.n = 0; this.ribs.length = 0; this.skins.length = 0;
  },
  project(x, y, z) { const m = this.VP; if (!m) return null; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .1) return null; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.vw, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.vh, w]; }
};
