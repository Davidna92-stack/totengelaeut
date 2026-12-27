'use strict';
/* Tore: Verliese betritt und verlässt man, indem man hindurchläuft. Kein Knopf.
   Jeder Eingang hat ein beleuchtetes Inneres, Feuerschalen, Fahnen und einen Steinpfad davor, jeder Ausgang eine Treppe ins Tageslicht. Beide tragen aus der Nähe ihren Namen und ihre Stufe.
   World.schlund baut das Innere eines Eingangs, World.ausgang die Treppe im Verlies. Lädt vor world.js nicht, wohl aber vor dem Bauen der Welt. */
const Tore = { L: [], key: '', zone: null, frei: false, u: 0, schild: null, lx: 0, lz: 0, W: {} };

/* ---------- Bauteile ---------- */
/* Inneres eines Eingangs im Raum des Bauteils: w breit, h hoch, vorn bei z = v, hinten bei z = n. Nach hinten wird es dunkel. */
World.schlund = (b, w, h, v, n, c, m = MAT.brick) => {
  const S = 6, d = (n - v) / S, L = Math.abs(d) + .02, f = [.95, .74, .52, .34, .20, .10], q = hex(c); for (let i = 0; i < S; i++) { const z = v + d * (i + .5), k = q.map(t => t * f[i]); b.mat(m, k); b.box(-w / 2 - .06, -.3, z, .16, h + .3, L).box(w / 2 + .06, -.3, z, .16, h + .3, L).box(0, h - .06, z, w + .2, .16, L); b.mat(MAT.cobble, k); b.box(0, -.6, z, w + .1, .66, L); if (i % 2 === 0) { b.mat(MAT.brick, k.map(t => t * 1.15)); for (const s of [-1, 1]) b.box(s * (w / 2 - .1), 0, z, .26, h - .1, .26); b.box(0, h - .3, z, w, .24, .26); } }
  b.mat(MAT.plain, 0x040405).box(0, -.3, n + Math.sign(d) * .06, w + .3, h + .4, .12);
};
/* Treppe hinaus. b steht in der Mitte der Zelle, +z zeigt zur Außenwand. H: Deckenhöhe */
World.ausgang = (b, H, tone, jag, m) => {
  const t = hex(tone), k = f => t.map(v => v * f), w = 2.5, h = 3.05; b.mat(m, k(.95)); b.box(-1.66, 0, 2.26, .78, H, .56).box(1.66, 0, 2.26, .78, H, .56).box(0, h, 2.26, 2.6, H - h, .56);
  if (jag) { b.mat(MAT.wood, 0x6e5236); for (const s of [-1, 1]) b.box(s * 1.32, 0, 1.92, .3, h + .12, .3).beam(s * 1.3, h - .7, 1.92, s * .5, h, 1.92, .16); b.box(0, h, 1.92, 3.2, .32, .36); }
  else { b.mat(m, k(1.25)); for (const s of [-1, 1]) b.box(s * 1.36, 0, 1.92, .34, h - .5, .34).box(s * 1.36, h - .5, 1.9, .46, .16, .46); for (let i = 0; i < 7; i++) { const a = Math.PI * (i + .5) / 7, x = Math.cos(a) * 1.36, y = h - .34 + Math.sin(a) * .62; b.push().at(x, y, 1.92); A.rz(b.m, a - Math.PI / 2); b.box(0, -.18, 0, .66, .36, .38, .9); b.pop(); } }
  for (let i = 0; i < 7; i++) { b.mat(MAT.cobble, k(.8 + i * .05)); b.box(0, 0, 2.2 + i * .4, w, .17 * (i + 1), .42); }
  b.mat(m, k(.8)); for (const s of [-1, 1]) b.box(s * (w / 2 + .1), 0, 3.5, .22, H + 1.4, 2.8); b.box(0, H + .6, 3.2, w + .3, .2, 2.4);
};
/* Vor jeden Eingang der Welt: Steinpfad, Feuerschalen, Fahnen. aus: Richtung vom Tor weg */
Tore.richtung = q => q.aus || (q.vor || q.zone === 'crypt' ? [0, -1] : q.zone === 'kanal' ? [.717, .697] : [0, 1]);
Tore.farbe = { mine: 0xa8642c, crypt: 0x5a5a72, abbey: 0x2c7a6c, raeuber: 0x8a2c22, ahnen: 0x8a7434, netz: 0x5a5864, wurzel: 0x4a7034, spiegel: 0x7890b0, pfand: 0x6a3c90, schmelze: 0xb04a1c, hort: 0xb0601c, kanal: 0x3c6a44, ebba: 0x6a6c80, grotte: 0x2c6078, salz: 0xb08c86, eis: 0x6aa0cc, leucht: 0x2a8a88, kerker: 0x6a2420, halle: 0xd0a030 };
Tore.schmuck = L => {
  const H = World.height; for (const q of L) {
    if (q.schmuck) continue; q.schmuck = 1; const [ax, az] = q.aus = Tore.richtung(q), sx = az, sz = -ax, P3 = (a, s) => [q.x + ax * a + sx * s, q.z + az * a + sz * s], r = rng(Math.round(q.x * 7 + q.z * 3) + 11), yaw = Math.atan2(ax, az), nass = H(q.x, q.z) < -2, b = new MB(), frei = (x, z, w) => !World.near(x, z).some(c => !c.off && Math.hypot(c.x - x, c.z - z) < (c.r || Math.min(c.hx, c.hz)) + w && !c.thin) && Math.abs(H(x, z) - H(q.x, q.z)) < 1.6;
    /* Trittsteine */ for (let i = 0; i < 9; i++) { const a = -.4 + i * .95, s = (r() - .5) * .7, [x, z] = P3(a, s); if (Math.abs(H(x, z) - H(q.x, q.z)) > 2.4) continue; b.push().at(x, H(x, z) - .16, z, yaw + (r() - .5) * .5); b.mat(MAT.cobble, [0x9a9284, 0x8c8478, 0xa49a8a][i % 3]).box(0, 0, 0, 1.5 + r() * .7, .24, .84, .92); b.pop(); }
    /* Feuerschalen */ if (!nass || G.flag) for (const s of [-1, 1]) { let o = null; for (const [a, w] of [[1.5, 2.7], [2.3, 2.7], [1.5, 3.3], [3.2, 2.6], [2.6, 3.6]]) { const [x, z] = P3(a, s * w); if (frei(x, z, .55)) { o = [x, z]; break; } } if (!o) continue; const [x, z] = o, y = H(x, z); b.push().at(x, y, z); b.mat(MAT.brick, 0x8d867a).box(0, -.5, 0, .86, .72, .86).box(0, .22, 0, .62, .62, .62, .86); b.mat(MAT.metal, 0x4a4540).lathe([[.10, .82], [.16, .86], [.42, 1.06], [.50, 1.20], [.46, 1.22], [.36, 1.08], [.02, 1.0]], 12); b.mat(MAT.glow, 0xff7a24).lathe([[.38, 1.12], [.02, 1.16]], 10); b.pop(); World.fires.push({ x, y: y + 1.36, z, s: .5, tor: q.zone }); World.circ(x, z, .46, y - 1, y + 1.3);
      /* Fahne */ let fo = null; for (const [a, w] of [[-.2, 4.3], [.8, 4.5], [2.2, 4.9], [-1.4, 4.4]]) { const o = P3(a, s * w); if (frei(...o, .25)) { fo = o; break; } } if (!fo) continue; const [fx, fz] = fo, fy = H(fx, fz), c = Tore.farbe[q.zone] ?? (DUN[q.zone] || {}).fahne ?? 0x7a2c24; b.push().at(fx, fy, fz, yaw); b.mat(MAT.wood, 0x5a4530).box(0, -.5, 0, .13, 5.7, .13).box(0, 4.75, .06, 1.12, .09, .09); b.mat(MAT.cloth, c); const u = [[-.48, 4.72], [.48, 4.72], [.48, 2.5], [.24, 2.05], [0, 2.42], [-.24, 1.95], [-.48, 2.44]]; for (const zz of [.13, .11]) { const f = u.map(([p, t], i) => [p, t, zz + Math.sin(t * 2.1) * .05]); const g = [[0, 1, 2, 6], [6, 2, 3, 4], [6, 4, 5]]; for (const q of g) b.face(...(zz === .13 ? [...q].reverse() : q).map(i => f[i])); }
      b.mat(MAT.cloth, 0x9a8c6c); b.box(0, 3.35, .16, .34, .5, .02, .8).box(-.09, 3.5, .172, .09, .1, .02).box(.09, 3.5, .172, .09, .1, .02); b.mat(MAT.metal, 0xb89a50).push().at(0, 5.2, 0).lathe([[.09, 0], [.12, .08], [.02, .34]], 8).pop(); b.pop(); World.circ(fx, fz, .14, fy - 1, fy + 5, { thin: 1 }); }
    const y = H(q.x, q.z), t = q.zone; World.fires.push({ x: q.x - ax * (q.innen ?? 1.7), y: y + 1.9, z: q.z - az * (q.innen ?? 1.7), s: .5, ohne: 1, tor: t }); if (b.n) { b.cr = 0; commit(b, q.x + ax * 3, y + 2, q.z + az * 3, 9, { far: 260 }); }
  }
};
/* Vor den Eingängen wächst nichts, was sie verdeckt */
Tore.platz = L => { for (const q of L) { if (q.platz) continue; q.platz = 1; const [ax, az] = Tore.richtung(q); FLATS.push([q.x + ax * 2, q.z + az * 2, 5, 0, 0], [q.x + ax * 8, q.z + az * 8, 5, 0, 0]); } };
{ const b0 = World.bauStadt; World.bauStadt = () => { b0(); Tore.platz(World.portals); Tore.schmuck(World.portals); }; }

/* ---------- Hindurchgehen ---------- */
/* Wie weit kommt man von (x, z) aus in Richtung (dx, dz), bevor etwas im Weg steht? */
Tore.reich = (x, y, z, dx, dz) => { let s = -1.2; if (World.inside(x - dx * 1.2, y + .9, z - dz * 1.2, .3)) s = 0; for (; s < 4; s += .1) if (World.inside(x + dx * s, y + .9, z + dz * s, .3)) return s - .1; return 4; };
/* Alle Durchgänge im Raum, in dem der Held steht: x, z; dx, dz Richtung hinein; t ab hier ist man durch; b halbe Breite; r stattdessen ein Kreis */
Tore.liste = zone => {
  const L = [], w = zone === 'world', hoch = w && G.p.z > LAND2;
  if (w) for (const q of World.portals) { if (q.z > LAND2 !== hoch || q.needDrain && !G.flag.drain || q.ok && !q.ok()) continue; const d = DUN[q.zone], g = GRUND[q.zone], [ax, az] = Tore.richtung(q), y = World.ground(q.x, q.z, World.height(q.x, q.z) + .6), m = Tore.reich(q.x, y, q.z, -ax, -az); L.push({ x: q.x, z: q.z, y: y + (q.hoch || 4.4), dx: -ax, dz: -az, t: Math.max(.2, Math.min(m - .45, 1.9)), b: 1.9, n: d ? d.name : q.zone, g, geh: () => G.goto(q.zone), q }); }
  else { const d = World.dun[zone]; if (d && d.enter && !d.enter.zu) { const e = d.enter, [dx, dz] = e.d || [0, 1], q = World.portals.find(q => q.zone === zone); if (q) L.push({ x: e.x, z: e.z, y: 3.5, dx, dz, t: 1.15, b: 1.8, n: 'Ausgang', s: gebiet(q.x, q.z)[0], geh: () => G.goto('world', zone) }); } }
  for (const q of TUEREN) { if (q.zone !== zone || q.nach === undefined && !q.geh || q.knopf || w && q.z > LAND2 !== hoch || q.ok && !q.ok()) continue; const y = w ? World.ground(q.x, q.z, World.height(q.x, q.z) + .6) : 0; let r = .95; if (World.inside(q.x, y + .9, q.z, .34)) { r = 2; aus: for (let s = .2; s < 2.4; s += .15) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (!World.inside(q.x + Math.cos(a) * s, y + .9, q.z + Math.sin(a) * s, .34)) { r = s + .55; break aus; } } } const n = typeof q.l === 'function' ? q.l() : q.l; L.push({ x: q.x, z: q.z, y: y + (q.hoch || 2.7), r: q.rr || r, n: n.replace(/ (betreten|gehen|steigen|klettern)$/, ''), g: q.nach && q.nach !== 'world' ? GRUND[q.nach] : null, geh: () => q.f ? q.f(q) : G.durch(q.nach, q.x2, q.z2, q.yaw || 0) }); }
  return L;
};
Tore.drin = (t, x, z, m = 0) => { const X = x - t.x, Z = z - t.z; if (t.r) return Math.hypot(X, Z) < t.r + m; const a = X * t.dx + Z * t.dz, c = X * t.dz - Z * t.dx; return a > t.t - m && a < t.t + 4 && Math.abs(c) < t.b + m; };
Tore.tick = dt => {
  const p = G.p; if (!p || G.mode === 'title') { Tore.schild = null; return; } if (Tore.zone !== G.zone || Math.hypot(p.x - Tore.lx, p.z - Tore.lz) > 5) { Tore.frei = false; Tore.u = 0; } Tore.zone = G.zone; Tore.lx = p.x; Tore.lz = p.z; if ((Tore.u -= dt) <= 0) { Tore.u = 1.2; Tore.L = Tore.liste(G.zone); }
  let nah = 0, da = null, s = null, sd = G.zone === 'world' ? 30 : 15; for (const t of Tore.L) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < sd) { sd = d; s = t; } if (d > 7) continue; if (Tore.drin(t, p.x, p.z, .55)) nah = 1; if (Tore.drin(t, p.x, p.z)) da = t; }
  Tore.schild = s; if (s && s.q && !G.known[s.q.zone] && !G.flag['ges_' + s.q.zone] && sd < 24) { G.flag['ges_' + s.q.zone] = 1; if (G.mode === 'play' && !G.fight) UI.toast(`Entdeckt: ${s.n}`); }
  if (!nah) Tore.frei = true; if (!da || !Tore.frei || G.mode !== 'play' || p.hp <= 0 || !(Math.hypot(G.inp.mx, G.inp.mz) > .12 || p.roll > 0)) return; Tore.frei = false; Tore.u = 0; AU.play('gate', .5); da.geh();
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Tore.tick(dt); }; }
/* Tageslicht am Ende der Treppe: die Farbe folgt der Uhrzeit draußen */
Tore.licht = () => { const h = G.time, tag = smooth(5, 7.5, h) * (1 - smooth(18.5, 21, h)), rot = Math.max(0, 1 - Math.abs(h - 6.4) / 1.6, 1 - Math.abs(h - 19.6) / 1.8) * .8; return [lerp(.05, .80, tag) + rot * .42, lerp(.08, .86, tag) - rot * .10, lerp(.16, .90, tag) - rot * .32]; };
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); const d = World.dun && World.dun[G.zone]; if (!d || !d.enter || !d.enter.d || !d.tag) return; const e = d.enter, [dx, dz] = e.d, c = Tore.licht(), w = Math.atan2(dx, dz); if (Math.hypot(G.cam.x - e.x, G.cam.z - e.z) > 60) return; A.reset(TM); A.tr(TM, e.x + dx * 4.95, 1.1, e.z + dz * 4.95); A.ry(TM, w); A.sc(TM, 2.6, 5.2, .1); GLX.put(Mesh.white, TM, c[0] * .78, c[1] * .78, c[2] * .78, MAT.glow); for (let i = 0; i < 3; i++) d.tag.c[i] = c[i] * 1.7 + .25; if (Math.random() < .5) G.part({ x: e.x + dx * rnd(1, 3.6) + dz * rnd(-1, 1), y: rnd(.4, 2.8), z: e.z + dz * rnd(1, 3.6) + dx * rnd(-1, 1), vx: 0, vy: rnd(-.05, .05), vz: 0, s: .018, r: c[0] * .7, g: c[1] * .7, b: c[2] * .7, life: 2.2, soft: 1 }); }; }
/* Schild über dem Durchgang: Name, darunter Stufe oder Ziel. Die Farbe zeigt, ob man stark genug ist. */
Tore.zeigen = () => {
  let e = Tore.e; if (!e) { const l = $('pl'); if (!l) return; e = Tore.e = document.createElement('div'); e.id = 'tschild'; e.innerHTML = '<b></b><small></small>'; e.style.display = 'none'; l.append(e); } const t = Tore.schild, an = t && G.mode === 'play' && !G.fight && GLX.project(t.x + (t.dx || 0) * 1.2, t.y, t.z + (t.dz || 0) * 1.2), ok = an && an[2] > 2.2 && an[0] > 40 && an[0] < GLX.vw - 40 && an[1] < GLX.vh * .72;
  if (!ok) { if (Tore.da) { Tore.da = 0; e.style.display = 'none'; } return; } if (!Tore.da) { Tore.da = 1; e.style.display = ''; } if (Tore.te !== t) { Tore.te = t; e.firstChild.textContent = t.n; const g = t.g, l = G.p.lvl; e.lastChild.textContent = g ? `Stufe ${g[0]} bis ${g[2]}` : t.s || ''; e.dataset.t = !g ? 0 : l >= g[2] ? 0 : l >= g[0] ? 1 : l >= g[0] - 2 ? 2 : 3; }
  const k = clamp(1.25 - an[2] / 34, .72, 1), y = Math.max(58, an[1]); e.style.transform = `translate(${an[0].toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; e.style.opacity = clamp((32 - an[2]) / 8, 0, 1).toFixed(2);
};
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Tore.zeigen(); }; }
/* Unter Wasser brennt nichts: Die Schalen vor der Abtei gehen erst an, wenn der See leer ist */
{ const t0 = Content.tick; let u = 0; Content.tick = dt => { t0(dt); if ((u -= dt) > 0) return; u = 1; for (const f of World.fires) if (f.tor === 'abbey') f.aus = G.flag.drain ? 0 : 1e9; }; }
