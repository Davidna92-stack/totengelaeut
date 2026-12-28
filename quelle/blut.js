'use strict';
/* Blut: Spritzer, Lachen und Fußspuren am Boden, blutige Klingen, sichtbare Wunden, abgeschlagene Köpfe.
   Einstellung G.opt.blut: 0 aus, 1 normal, 2 viel. Kreaturen können mit blut: [r, g, b] ihre eigene Farbe haben, [0, 0, 0] blutet nicht.
   Dazu die beiden Regeln, die den Kampf gefährlich halten: Kein Hieb nimmt mehr als einen Teil des Lebens, und die Welt wächst mit dem Helden mit.
   Lädt nach kampf.js. */

const stufeB = () => G.opt.blut ?? 2;
const TROCKEN = new Set(['golem', 'eisgolem', 'glutgolem', 'stollenwart', 'glutgeist', 'frostgeist', 'glaskaefer', 'scherbe', 'glasgeist', 'spiegelich', 'goldwache', 'goldleiche', 'goldkoenig', 'salzleiche', 'salzkoenig', 'irrlicht', 'totenlicht', 'steinkriecher', 'mimik', 'ringwolf', 'stehender']);
/* Farbe des Bluts als Zahl zwischen 0 und 1; null heißt trocken */
const blutfarbe = t => {
  const m = t.m || {}, L = t.look || {}; if (m.blut) return m.blut[0] + m.blut[1] + m.blut[2] < .02 ? null : m.blut; if (t.rig === 'wisp' || L.bones || L.ghost || TROCKEN.has(t.k)) return null;
  if (t.rig === 'crawl') return [.13, .19, .03]; if (L.zomb || m.dead) return [.085, .05, .022]; return [.21, .008, .006];
};
const Blut = {
  F: [], spaeter: [], unter: [], K: [], MAXF: 120,
  /* flache Kleckse: Fläche nach oben, unregelmäßiger Rand, einzelne Tropfen außen */
  modelle() {
    const fl = (n, finger, tropfen, keim, wellig = 1) => { const b = new MB(), r = rng(keim), P = [], W = [2, 3, 4, 5, 7].map(k => [k, r() * 6, (.17 / Math.sqrt(k)) * wellig * (.6 + r() * .8)]), Fi = Array.from({ length: finger }, () => [r() * TAU, .22 + r() * .55, .07 + r() * .07]); b.mat(MAT.blut, 0xffffff);
      for (let i = 0; i < n; i++) { const a = -i / n * TAU; let d = .56; for (const [k, p, q] of W) d += Math.sin(a * k + p) * q; for (const [f, q, w] of Fi) { const e = Math.abs(((a - f) % TAU + TAU * 1.5) % TAU - Math.PI); d += q * Math.exp(-((e / w) ** 4)); } P.push([Math.cos(a) * d, 0, Math.sin(a) * d]); } /* Das Netz ragt über den sichtbaren Fleck hinaus: Der Rand entsteht im Shader aus Rauschen, nie an einer geraden Kante */ const fächer = (Q, mx, mz, g) => { const V = Q.map(p => b.vert(mx + (p[0] - mx) * g, 0, mz + (p[2] - mz) * g, 0, 1, 0, null, undefined, 1.15, 0)), M = b.vert(mx, 0, mz, 0, 1, 0, null, undefined, 0, 0); for (let i = 0; i < Q.length; i++) b.i.push(M, V[i], V[(i + 1) % Q.length]); }; fächer(P, 0, 0, 1.36);
      for (let i = 0; i < tropfen; i++) { const a = r() < .5 && Fi.length ? Fi[i % Fi.length][0] + (r() - .5) * .3 : r() * TAU, d = .95 + r() * .9, q = .02 + r() * r() * .085, k = 1 + r() * 1.3, c = Math.cos(a), t = Math.sin(a), Q = []; for (let e = 0; e < 7; e++) { const u = -e / 7 * TAU, x = Math.cos(u) * q * k, z = Math.sin(u) * q; Q.push([c * d + x * c - z * t, 0, t * d + x * t + z * c]); } fächer(Q, c * d, t * d, 1.5); } return b.build(); };
    for (let i = 0; i < 4; i++) Mesh['bl_f' + i] = fl(44, 4 + i, 12, 31 + i * 7); for (let i = 0; i < 2; i++) Mesh['bl_l' + i] = fl(48, 1, 4, 77 + i * 5, .8); Mesh.bl_t = fl(14, 0, 0, 5, .7);
    { const b = new MB(); b.mat(MAT.plain, 0xffffff); const oval = (z, rx, rz) => { const P = []; for (let i = 0; i < 9; i++) { const a = -i / 9 * TAU; P.push([Math.cos(a) * rx, 0, z + Math.sin(a) * rz]); } for (let i = 1; i < 8; i++) b.face(P[0], P[i], P[i + 1]); }; oval(.07, .048, .085); oval(-.09, .036, .048); Mesh.bl_s = b.build(); }
    { const b = new MB(); b.mat(MAT.skin, 0x6a0c0a).lathe([[.062, -.03], [.060, .008], [.034, .016], [.001, .012]], 11, 1, .95); b.mat(MAT.bone, 0xd8ccb0).lathe([[.017, 0], [.017, .026], [.001, .027]], 7); Mesh.bl_h = b.build(); }
  },
  /* Fleck auf den Boden legen: s Größe, wachs Sekunden bis zur vollen Größe */
  fleck(mesh, x, z, s, c, y0, wachs = 0, ry = rnd(TAU), alt = 90) {
    if (!stufeB() || !c) return; const w = x < 500, h = w ? World.height(x, z) : 0, g = w ? World.ground(x, z, (y0 ?? h) + .4) : 0; if (w && g < waterAt(x, z) + .02 && World.height(x, z) < waterAt(x, z)) return; let nx = 0, nz = 0; if (w && g < h + .06) { nx = World.height(x - .5, z) - World.height(x + .5, z); nz = World.height(x, z - .5) - World.height(x, z + .5); if (nx * nx + nz * nz > 1.7) return; }
    const m = A.id(); A.tr(m, x, g + .022, z); const l = Math.hypot(nx, 1, nz); { const u = [nx / l, 1 / l, nz / l], X = [u[1], -u[0], 0], q = Math.hypot(...X) || 1; X[0] /= q; X[1] /= q; const Z = [X[1] * u[2] - X[2] * u[1], X[2] * u[0] - X[0] * u[2], X[0] * u[1] - X[1] * u[0]]; for (let i = 0; i < 3; i++) { m[i] = X[i]; m[3 + i] = u[i]; m[6 + i] = Z[i]; } } A.ry(m, ry);
    this.F.push({ mesh, m, x, z, s, c, t: G.t, w: wachs, alt }); if (this.F.length > this.MAXF) this.F.shift();
  },
  /* Spritzer in Hiebrichtung: fliegende Tropfen und die Stellen, an denen sie aufkommen */
  spritz(x, y, z, dx, dz, n, c, kraft = 1) {
    const B = stufeB(); if (!B || !c) return; n = Math.round(n * (B > 1 ? 1 : .5)); const boden = x > 500 ? 0 : World.ground(x, z, y); const hell = x > 500 ? .44 : .36 + (G.dayK ?? 1) * .84;
    n = Math.round(n * 1.6); for (let i = 0; i < n; i++) { const w = Math.atan2(dx, dz) + rnd(-.75, .75), g = Math.random() ** 2, /* Das Blut bleibt beim Körper: große Tropfen fallen gleich herunter, nur feine fliegen bis zwei Meter (vorher bis sechs, dann lag die Lache scheinbar woanders als der Tote) */ v = rnd(.5, 2.5) * kraft * (1.2 - g * .8), vy = rnd(.3, 2.4) * kraft, vx = Math.sin(w) * v, vz = Math.cos(w) * v, T = (vy + Math.sqrt(vy * vy + 2 * 9 * Math.max(.05, y - boden))) / 9; G.part({ x, y, z, vx, vy, vz, gr: 9, s: .005 + g * .019, r: c[0] * hell, g: c[1] * hell, b: c[2] * hell, o: 1, life: T, k: 7 }); if (i % 3 === 0) this.spaeter.push([G.t + T, x + vx * T, z + vz * T, rnd(.05, .11) + g * .20, c, y]); }
    for (let i = 0; i < (B > 1 ? 3 : 1); i++) G.part({ x: x + rnd(-.1, .1), y: y + rnd(-.1, .1), z: z + rnd(-.1, .1), vx: dx * rnd(.4, 1.8), vy: rnd(-.2, .6), vz: dz * rnd(.4, 1.8), s: rnd(.035, .07), ds: .42, r: c[0] * .34 * hell, g: c[1] * .34 * hell, b: c[2] * .34 * hell, o: .42, life: rnd(.16, .30), k: 1, soft: 1, rot: rnd(6) });
  },
  /* aus hurt(): jemand wurde getroffen */
  treffer(t, dmg, src, o) {
    const c = blutfarbe(t), S = t.look && t.look.scale || 1, h = t.y + (t.rig === 'human' ? 1.22 : .6) * S; let dx = 0, dz = 0; if (src) { const d = Math.hypot(t.x - src.x, t.z - src.z) || 1; dx = (t.x - src.x) / d; dz = (t.z - src.z) / d; }
    const u = dmg / Math.max(20, t.hpMax); t.bl = Math.min(1, (t.bl || 0) + u * (t.isP ? .8 : .9) + .04); if (!c) { if (stufeB() && t.look && (t.look.bones || TROCKEN.has(t.k))) for (let i = 0; i < 7; i++) G.part({ x: t.x, y: h, z: t.z, vx: dx * 2 + rnd(-1.4, 1.4), vy: rnd(.4, 2.8), vz: dz * 2 + rnd(-1.4, 1.4), gr: 9, s: rnd(.02, .05), r: .62, g: .58, b: .48, o: 1, life: rnd(.4, .8) }); return; }
    const sx = -dz, k = src && src.swing ? src.swing.ri === 'l' ? .8 : src.swing.ri === 'r' ? -.8 : 0 : 0; this.spritz(lerp(t.x, src ? src.x : t.x, .18), h, lerp(t.z, src ? src.z : t.z, .18), dx + sx * k, dz + dx * k, clamp(6 + u * 42, 6, 30) * (o && o.crit ? 1.4 : 1), c, .8 + Math.min(.6, u * 1.4)); if (src && src.weapon && !(o && o.magic)) src.wb = Math.min(1, (src.wb || 0) + .22 + u * .6), src.wbc = c;
  },
  /* aus die(): Lache unter dem Körper, manchmal rollt der Kopf */
  tod(t, src, o) {
    const c = blutfarbe(t); if (!stufeB()) return; const S = t.look && t.look.scale || 1; if (c) this.unter.push({ a: t, t: G.t, s: (t.rig === 'human' ? .95 : .8) * Math.min(1.9, S) * (stufeB() > 1 ? 1 : .7), c, y: t.y, f: t.yaw + (t.dv === 1 ? 0 : Math.PI), d: t.rig === 'human' ? .75 * S : .2 });
    const w = src && src.isP && src.eq && IT[src.eq.w]; if (stufeB() > 1 && t.rig === 'human' && t.mon && !(t.m.boss || t.m.big) && !t.look.bell && w && (w.i === 'sword' || w.i === 'axe') && o && !o.magic && Math.random() < (o.heavy ? .42 : o.crit ? .24 : .05)) this.kopfab(t, src);
  },
  kopfab(t, src) {
    if (t.kopf || !t.M || !t.M[3]) return; const d = Math.hypot(t.x - src.x, t.z - src.z) || 1, m = new Float32Array(t.M[3]), dx = (t.x - src.x) / d, dz = (t.z - src.z) / d, s = src.swing && src.swing.ri === 'l' ? 1 : -1; m[9] = t.x; m[10] = t.y + 1.52 * (t.look.scale || 1); m[11] = t.z;
    t.kopf = { m, vx: dx * rnd(1.4, 2.6) + dz * s * rnd(.8, 2), vy: rnd(2.8, 4.2), vz: dz * rnd(1.4, 2.6) - dx * s * rnd(.8, 2), w: rnd(8, 14) * (Math.random() < .5 ? -1 : 1), q: rnd(-5, 5), t: 0, c: blutfarbe(t) }; this.K.push(t); G.slow = Math.max(G.slow || 0, .3); G.punch = 1.2; AU.play('hitbone', .9); say3(t, 'Enthauptet');
  },
  tick(dt) {
    const p = G.p; if (!p) return; if (p.stepS && !p.stepS.bl) { const s0 = p.stepS; p.stepS = () => { s0(); Blut.tritt(); }; p.stepS.bl = 1; }
    /* Die Lache entsteht unter dem Körper, dort wo er zur Ruhe kommt, nicht dort, wo er getroffen wurde (Davids Fund, 28.12.: „Gegner bleiben nicht in ihrem Blut liegen, sondern fliegen weiter“) */
    for (let i = this.unter.length - 1; i >= 0; i--) { const u = this.unter[i], a = u.a, r = a.rd, v = G.t - u.t; if (v < 0 || a.zone !== G.zone || a.hp > 0) { this.unter.splice(i, 1); continue; } let x, z; if (r && r.X) { if (!r.still && v < 4.7) continue; x = r.X[0] * .4 + r.X[3] * .6; z = r.X[2] * .4 + r.X[5] * .6; } else { if (v < .9) continue; x = a.x + Math.sin(u.f) * u.d; z = a.z + Math.cos(u.f) * u.d; } this.unter.splice(i, 1); a.lache = [x, z]; this.fleck(Mesh['bl_l' + (Math.random() * 2 | 0)], x, z, u.s, u.c, u.y, 3.2, undefined, 240); }
    if (this.spaeter.length) { const L = this.spaeter; for (let i = L.length - 1; i >= 0; i--) if (L[i][0] <= G.t || L[i][0] > G.t + 8) { const q = L[i]; L.splice(i, 1); this.fleck(q[6] ? Mesh['bl_l' + (Math.random() * 2 | 0)] : q[3] > .17 ? Mesh['bl_f' + (Math.random() * 4 | 0)] : Mesh.bl_t, q[1], q[2], q[3] * (q[6] ? 1 : 1.25), q[4], q[5], q[6] || 0, undefined, q[6] ? 240 : 70); } }
    for (let i = this.K.length - 1; i >= 0; i--) { const a = this.K[i], k = a.kopf; if (!k || a.zone !== G.zone || !G.actors.includes(a)) { this.K.splice(i, 1); continue; } k.t += dt; const m = k.m, S = a.look.scale || 1;
      if (!k.ruht) { k.vy -= 11 * dt; m[9] += k.vx * dt; m[10] += k.vy * dt; m[11] += k.vz * dt; A.rx(m, k.w * dt); A.rz(m, k.q * dt); const g = World.ground(m[9], m[11], m[10] + .3) + .10 * S; if (m[10] < g) { m[10] = g; if (k.vy < -1.6) { k.vy *= -.32; AU.at('thud', { x: m[9], z: m[11] }, .35); if (k.c) this.fleck(Mesh['bl_f' + (k.t * 7 & 3)], m[9], m[11], .20, k.c, g); } else k.vy = 0; const r = Math.exp(-dt * 3.2); k.vx *= r; k.vz *= r; k.w *= r; k.q *= r; if (Math.hypot(k.vx, k.vz) < .12) { k.ruht = 1; if (k.c) this.fleck(Mesh.bl_l0, m[9], m[11], .26, k.c, g, 4, undefined, 240); } } }
      if (k.c && k.t < 3.6 && a.M) { k.p = (k.p || 0) - dt; if (k.p <= 0) { const puls = Math.max(0, Math.sin(k.t * 9)) * (1 - k.t / 3.6); k.p = .035; const B = a.M[2], u = [B[3], B[4], B[5]], l = Math.hypot(...u) || 1, x = B[9] + u[0] * .36, y = B[10] + u[1] * .36, z = B[11] + u[2] * .36, v = 1 + puls * 3.4, h = .55 + (G.dayK ?? 1) * .75; for (let q = 0; q < 2; q++) G.part({ x, y, z, vx: u[0] / l * v + rnd(-.45, .45), vy: u[1] / l * v + rnd(-.2, .5), vz: u[2] / l * v + rnd(-.45, .45), gr: 9, s: rnd(.03, .06), r: k.c[0] * 1.2 * h, g: k.c[1] * 1.2 * h, b: k.c[2] * 1.2 * h, o: 1, life: rnd(.35, .7) }); if (Math.random() < .3) this.spaeter.push([G.t + .5, x + rnd(-.7, .7), z + rnd(-.7, .7), rnd(.09, .2), k.c, y]); } } }
    this.u = (this.u || 0) + dt; if (this.u < .2) return; const s = this.u; this.u = 0; const nass = G.zone === 'world' && G.rain > .2 ? .05 : 0; { const c = p.wb > .02 && !p.wfest; if (p.wb > 0) { p.wb = Math.max(0, p.wb - s * (p.swim ? .8 : .010 + nass)); if (p.drawn !== 1 && this.zog === 1 && p.wb > .25) { p.wb *= .45; for (let i = 0; i < 3; i++) this.spaeter.push([G.t + .3 + i * .1, p.x + rnd(-.6, .6), p.z + rnd(-.6, .6), rnd(.06, .12), p.wbc || [.2, .01, .01], p.y]); } } this.zog = p.drawn; if (p.bl > 0) p.bl = Math.max(p.hp < p.hpMax * .3 ? .35 : 0, p.bl - s * (p.swim ? .7 : .012 + nass + (p.heal > 0 ? .05 : 0))); if (!stufeB()) p.bl = p.wb = 0; void c; }
    for (const a of G.nah) { a.wtint = a.wb > .03 && stufeB() ? this.klinge(a) : null; if (a.hp > 0 && a.bl > .42 && a.spd > .8 && !(a.m && a.m.dead) && stufeB()) { a.tr0 = (a.tr0 || 0) - s; if (a.tr0 <= 0) { a.tr0 = a.isP ? 1.1 : .55; const c = blutfarbe(a); if (c && (!a.isP || a.hp < a.hpMax * .45)) this.fleck(Mesh.bl_t, a.x + rnd(-.15, .15), a.z + rnd(-.15, .15), rnd(.05, .11), c, a.y); } } }
  },
  klinge(a) { const k = Math.min(1, a.wb) * .92, c = a.wbc || [.2, .01, .01], w = a.wt3 || (a.wt3 = [1, 1, 1]); for (let i = 0; i < 3; i++) w[i] = lerp(1, clamp(c[i] * 1.35 + .02, 0, 1), k); return w; },
  /* Wer durch eine frische Lache läuft, trägt sie an den Sohlen weiter */
  tritt() { const p = G.p; if (!stufeB()) return; for (let i = this.F.length - 1; i >= 0; i--) { const f = this.F[i]; if (f.w && G.t - f.t > 1 && G.t - f.t < 80 && Math.abs(f.x - p.x) < f.s && Math.hypot(f.x - p.x, f.z - p.z) < f.s * .75) { p.sohle = 11; p.sohlc = f.c; break; } } if (!(p.sohle > 0)) return; p.sohle--; p.fus = -(p.fus || 1); const q = p.sohle / 11; this.fleck(Mesh.bl_s, p.x + Math.cos(p.yaw) * .10 * p.fus, p.z - Math.sin(p.yaw) * .10 * p.fus, .75 + q * .3, p.sohlc.map(v => v * (.35 + q * .65)), p.y, 0, p.yaw, 45); },
  malen() {
    if (!stufeB()) return; const c = G.cam, m = this.q || (this.q = A.id()); for (let i = this.F.length - 1; i >= 0; i--) { const f = this.F[i], a = G.t - f.t; if (a > f.alt || a < 0) { this.F.splice(i, 1); continue; } const dx = f.x - c.x, dz = f.z - c.z, d = dx * dx + dz * dz; if (d > 1300) continue; let s = f.s * (f.w ? lerp(.18, 1, smooth(0, f.w, a)) : Math.min(1, .4 + a * 6)); if (a > f.alt - 6) s *= (f.alt - a) / 6; m.set(f.m); m[10] += Math.sqrt(d) * .0016; A.sc(m, s, 1, s); const k = f.w ? 1 : 1 - Math.min(.35, a * .008); GLX.put(f.mesh, m, f.c[0] * k, f.c[1] * k, f.c[2] * k); }
  }
};
{ const m0 = Content.meshes; Content.meshes = () => { m0(); Blut.modelle(); }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Blut.malen(); }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.mode === 'title' || G.mode === 'menu') return; Blut.tick(dt); }; }

/* ---------- Es bleibt gefährlich ---------- */
/* Ab Stufe drei wird es ernst: Je nach Art stecken Gegner mehr ein und treffen härter. Sonst wären Gleichstarke nach drei Hieben tot. [Leben, Schlag] bei voller Wirkung ab Stufe acht. */
const ZAEH = { mensch: [2.0, 1.22], rudel: [1.7, 1.18], stoss: [2.1, 1.5], panzer: [1.75, 1.36], tot: [2.0, 1.34], wand: [1.8, 1.10], fern: [1.75, 1.25], herr: [5.2, .68] };
const artM = m => m.boss ? 'herr' : m.magic || m.rig === 'wisp' ? 'fern' : m.big ? 'wand' : STOSS[m.key] ? 'stoss' : m.rig === 'quad' || m.key === 'spinne' ? 'rudel' : m.rig === 'crawl' ? 'panzer' : m.look && m.look.zomb ? 'tot' : 'mensch';
const haerte = (m, i) => { if (!m || m.peace || m.tame) return 1; const b = MON[m.key]; return 1 + (ZAEH[artM(m)][i] - 1) * smooth(2.5, 8, m.lvl || 3) * (b && b.hp < 45 && !m.boss ? .4 : 1); };
{ const i0 = Content.install; Content.install = () => { i0(); for (const k in MON) MON[k].key = k; }; }
/* ---------- Kein Hieb beendet einen Kampf ---------- */
/* Höchster Anteil am vollen Leben, den ein einzelner Treffer nehmen kann. Wer taumelt, ist verwundbarer; ein Todesstoß dagegen darf sitzen. */
const deckel = (t, o) => {
  const m = t.m || {}; if (m.peace || m.tame || globalThis.TESTTOD) return 1e9; const l = G.lvlOf(t); let k = m.boss ? l < 6 ? .07 : .05 : m.big ? .13 : m.elite ? .19 : l <= 1 ? .52 : l <= 3 ? .36 : .27; if (o.heavy) k *= 1.45; if (o.crit) k *= 1.2; if (o.magic) k *= 1.15; if (o.stoss) k *= m.boss ? 1.6 : 2.1; if (o.schleich) k = Math.max(k, m.boss ? .14 : .66); if (!o.stoss && !o.schleich && l > 3) k = Math.min(k, m.boss ? .125 : .36); return Math.ceil(t.hpMax * Math.min(k, m.boss ? .2 : .92));
};
/* Und umgekehrt: Aus voller Gesundheit stirbt man nicht an einem einzigen Schlag, ausser auf »Gnadenlos« */
const schonung = (t, src) => globalThis.TESTTOD ? 1e9 : Math.ceil(t.hpMax * Werte.grenze(t, src));

/* Auch wer kein Ungeheuer ist, lässt sich nicht im Vorbeigehen umwerfen */
G.wappnen = a => { if (a.gewappnet) return; a.gewappnet = 1; const l = G.lvlOf({ hpMax: a.npc.hp, at0: a.npc.at }), r = Stufen.rahmen(a.x, a.z, a.zone), s = r ? Math.max(l, Math.min(r[1], G.p.lvl)) : l; if (s <= l) return; const q = a.hp / a.hpMax; a.hpMax = Math.round(a.npc.hp * Math.pow((s + 3) / (l + 3), 1.25)); a.hp = Math.max(1, Math.round(a.hpMax * q)); a.at0 = Math.round(a.npc.at * (s + 4) / (l + 4)); a.ar = Math.round((a.npc.g ? 30 : 8) * (s + 3) / (l + 3)); };
