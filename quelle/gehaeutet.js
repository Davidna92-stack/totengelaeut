'use strict';
/* Leonhard Kessler, der Gehäutete auf der Schlachtbank (Satz qgeh, gebaut mit bau/modell3d/figurbau.py nach Davids Vorlage vom 29.12.2026).
   Er kann sich kaum rühren, aber er lebt: Zwei eigene Augäpfel folgen David (höchstens 25 Grad), der Kopf geht ein Stück mit, ab und zu fällt ein Lid zu oder der Blick gleitet weg. Der Brustkorb hebt sich schwer und ungleich, alle paar Züge bleibt die Luft weg.
   Hängt an jeder Figur mit diesem Satz, gemeint ist kes_gast. Gehaeutet.stirb(a) lässt ihn ein letztes Mal ausatmen, dann bricht der Blick. Lädt nach kleidstand.js, haende.js, leben.js, masken.js und kessler.js. */
const Gehaeutet = {
  SATZ: 'qgeh', AUGE: .436, KOPF: .46, NAH: 8, mesh: null, m: A.id(), q: A.id(),
  /* Mitten der Augäpfel, vom Kopfknochen aus, und ihr Halbmesser, in Metern. Steht in der Kopfzeile des Satzes (aug), das hier gilt nur, falls sie dort fehlt */
  MASS: [[-.0362, .1392, .1073, .0129], [.0311, .1392, .1088, .0129]],
  ist(a) { return !!(a && a.look && a.look.foto === this.SATZ); },
  r: (a, b) => a + Math.random() * (b - a),
  stand(a) { return a.geh || (a.geh = { x: 0, y: 0, spr: 0, zy: 0, zx: 0, ky: 0, kx: 0, lid: .1, lt: 9, lz: 2, wz: 6, weg: 0, wx: 0, wy: 0, v: .3, bv: .3, p: 0, z: this.zug(1), tot: 0, R: new Float32Array(396) }); },
  stirb(a) { const g = this.stand(a); if (!g.tot) g.tot = .001; },

  /* ---------- Atem ---------- */
  /* Ein Zug: einatmen, halten, ausatmen, leer (Sekunden) und wie tief. Jeder ist anders; jeder fünfte endet mit einer langen Pause, danach holt er tief nach */
  zug(n) { const r = this.r, tief = n % 6 === 5; return { n, ein: tief ? r(1.5, 1.9) : r(.8, 1.3), halt: tief ? r(.5, .9) : r(.05, .3), aus: tief ? r(2.2, 2.8) : r(1.2, 1.9), leer: n % 6 === 4 ? r(1.8, 2.7) : r(.15, .9), tief: tief ? 1.35 : r(.65, 1.05) }; },
  atem(g, dt) {
    const z = g.z, w = q => q * q * (3 - 2 * q); let t = g.p += Math.min(dt, .2), v = 0;
    if (g.tot) { g.v += (0 - g.v) * (1 - Math.exp(-dt * .9)); g.bv += (0 - g.bv) * (1 - Math.exp(-dt * .7)); return; }
    if (t < z.ein) v = w(t / z.ein); else if ((t -= z.ein) < z.halt) v = 1; else if ((t -= z.halt) < z.aus) v = 1 - w(t / z.aus) + Math.sin(t * 21) * .035 * Math.sin(t / z.aus * Math.PI); else if (t - z.aus > z.leer) { g.p = 0; g.z = this.zug(z.n + 1); }
    g.v += (v * z.tief - g.v) * (1 - Math.exp(-dt * 12)); g.bv += (g.v - g.bv) * (1 - Math.exp(-dt * 3.5));
  },
  /* Knochen in der Tiefe dehnen; der Rücken bleibt liegen, d ist sein Abstand hinter dem Knochen, b dehnt zur Seite */
  heb(m, k, d, b) { for (let i = 0; i < 3; i++) { m[9 + i] += m[6 + i] * k * d; m[6 + i] *= 1 + k; m[i] *= 1 + k * b; } },

  /* ---------- Blick ---------- */
  /* Richtung nach (x, y, z) von o aus, in den Achsen eines Knochens: [zur Seite, nach oben] im Bogenmaß */
  richtung(m, o, z) { const d = [z[0] - o[0], z[1] - o[1], z[2] - o[2]], l = i => (d[0] * m[i] + d[1] * m[i + 1] + d[2] * m[i + 2]) / (Math.hypot(m[i], m[i + 1], m[i + 2]) || 1), x = l(0), y = l(3), v = l(6); return [Math.atan2(x, v), Math.atan2(y, Math.hypot(x, v))]; },
  blick(a, g, M, dt) {
    const p = G.p, r = this.r, h = M[3], o = A.pt(h, 0, .14, .11), da = !g.tot && p && p.zone === a.zone && Math.hypot(p.x - a.x, p.z - a.z) < this.NAH, z = da ? p.kzt !== undefined && Math.abs((G.t || 0) - p.kzt) < 1 ? [p.kx, p.ky + .13, p.kz] : [p.x, p.y + 1.62, p.z] : null; let x = .05 * Math.sin((a.clock || 0) * .21), y = .06;
    /* ab und zu kurz weg: zur Decke, zur Seite, dorthin, wo oben gekocht wird */
    if (da && (g.wz -= dt) < 0) { g.weg = r(.5, 1.4); g.wx = r(.14, .36) * (Math.random() < .5 ? -1 : 1); g.wy = r(-.10, .24); g.wz = r(7, 16); if (Math.random() < .5) g.lt = 0; }
    if (g.weg > 0) { g.weg -= dt; x = g.wx; y = g.wy; }
    else if (z) { [x, y] = this.richtung(h, o, z); const [ky, kx] = this.richtung(M[2], o, z); g.zy = clamp(ky * .52, -this.KOPF, this.KOPF); g.zx = clamp(-kx * .22, -.07, .07); }
    if (g.tot) { x = .11; y = .10; g.zy += (.30 - g.zy) * (1 - Math.exp(-dt * .5)); g.zx = .02; }
    const l = Math.hypot(x, y); if (l > this.AUGE) { x *= this.AUGE / l; y *= this.AUGE / l; }
    /* Augen ruhen und springen dann weich nach, sie gleiten nicht */
    const f = Math.hypot(x - g.x, y - g.y); if (f > .045) g.spr = 1; else if (f < .008) g.spr = 0; const k = 1 - Math.exp(-dt * (g.tot ? 1.2 : g.spr ? 10 : 1.5)); g.x += (x - g.x) * k; g.y += (y - g.y) * k;
    /* Lider: müde, bei jedem Schlag schnell zu und langsamer auf, manchmal zweimal */
    if (!g.tot && (g.lz -= dt) < 0) { g.lt = 0; g.lz = Math.random() < .16 ? .42 : r(4, 9.5); } g.lt += dt; const t = g.lt, zu = g.tot ? 0 : t < .09 ? smooth(0, .09, t) : t < .14 ? 1 : smooth(.36, .14, t), ruh = g.tot ? .54 : da ? .06  - .10 * Math.max(0, a.mz ? a.mz[4] : 0) : .16 + .06 * Math.sin((a.clock || 0) * .37); g.off = (g.off ?? ruh) + (ruh - (g.off ?? ruh)) * (1 - Math.exp(-dt * (g.tot ? .8 : 2))); g.lid = Math.max(g.off, zu);
  },
  /* hängt in Haende.setz: Dort stehen alle Knochen des Bildes fest, gezeichnet ist noch nichts */
  lebt(a, R, dt) {
    const g = this.stand(a), M = a.M; if (!M || !M[3]) return; /* Gesichtsknochen 19 bis 25 gehen mit dem Kopf, solange mimik.js sie nicht führt (weiter als 15 m weg) */ { const q = this.q, v = invH[3]; q.set(M[3]); A.tr(q, v[9], v[10], v[11]); for (let b = 19; b < 26; b++) this.reihe(R, b, q); }
    if (a.hp <= 0 && !g.tot) g.tot = .001; if (g.tot) g.tot += dt; this.blick(a, g, M, dt); if (a.act !== 'liegt') return; this.atem(g, dt); this.heb(M[2], g.v * .095, .14, .30); this.heb(M[1], g.bv * .055, .13, .2);
    /* er atmet durch den offenen Mund; beim Sprechen führt die Stimme den Kiefer (mimik.js) */ a.mund = g.tot ? .42 : .05 + clamp(g.v, 0, 1.3) * .17;
  },

  /* ---------- Haltung ---------- */
  /* Rücken, Waden, Fersen und Unterarme liegen auf dem Holz (gemessen am Satz), die Handflächen nach oben. Der Kopf ruht auf dem Nackenholz und folgt David langsam */
  haltung(a, T, c, dt) {
    const g = this.stand(a), k = 1 - Math.exp(-Math.min(dt, .1) * 2.3), w = 1.0 * dt, zu = g.tot ? 0 : Math.max(0, Math.sin(c * .31) - .84) * 5; g.ky += clamp((g.zy - g.ky) * k, -w, w); g.kx += clamp((g.zx - g.kx) * k, -w, w); a.lookY = 0;
    T.fill(0); T[J.rx] = -Math.PI / 2; T[J.y] = .145 + (a.hipO || 0); T[J.hy] = g.ky; T[J.hx] = g.kx + (a.speaking ? Math.sin(c * 5.3) * .018 + Math.sin(c * 3.1) * .014 : 0); T[J.hz] = g.ky * -.10 + zu * .03;
    T[J.lx] = .28 - zu * .05; T[J.le] = -.22 - zu * .10; T[J.lz] = .24; T[J.ax] = .19 - zu * .09; T[J.ae] = -.1 - zu * .22; T[J.az] = .31; T[J.gx] = -.016; T[J.gk] = .205; T[J.gz] = .06; T[J.bx] = -.10 - zu * .03; T[J.bk] = .36 + zu * .06; T[J.bz] = .10;
  },

  /* ---------- Augäpfel und Lider ---------- */
  /* Bild 512 × 256: links der Augapfel von vorn (Mitte ist die Pupille, der Rand 75 Grad), rechts die Haut der Lider */
  bild(lid) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), r = this.r, kreis = (R, f) => { x.beginPath(); x.arc(128, 128, R, 0, TAU); x.fillStyle = f; x.fill(); }, ring = (R, d, f) => { x.beginPath(); x.arc(128, 128, R, 0, TAU); x.lineWidth = d; x.strokeStyle = f; x.stroke(); }, lauf = (a, b, L) => { const g = x.createRadialGradient(128, 128, a, 128, 128, b); L.forEach(([k, f]) => g.addColorStop(k, f)); return g; };
    x.fillStyle = lauf(30, 126, [[0, '#d6cbbb'], [.35, '#cdb9a8'], [.65, '#bd8d7c'], [1, '#7c2b22']]); x.fillRect(0, 0, 256, 256);
    /* Adern vom Rand zur Iris */ for (let i = 0; i < 70; i++) { let w = r(0, TAU), R = r(108, 126); const E = r(52, 88); x.beginPath(); x.moveTo(128 + Math.cos(w) * R, 128 + Math.sin(w) * R); while (R > E) { R -= r(4, 9); w += r(-.09, .09); x.lineTo(128 + Math.cos(w) * R, 128 + Math.sin(w) * R); } x.lineWidth = r(.5, 1.5); x.strokeStyle = `rgba(${r(130, 170) | 0},${r(22, 44) | 0},${r(18, 34) | 0},${r(.2, .6)})`; x.stroke(); }
    kreis(50, 'rgba(60,40,38,.35)'); kreis(48, lauf(8, 48, [[0, '#a9c6d4'], [.35, '#a2c1d1'], [.68, '#7fa3ba'], [.90, '#567890'], [1, '#2b3d4b']]));
    for (let i = 0; i < 190; i++) { const w = r(0, TAU), a = r(17, 25), b = r(33, 46), h = Math.random() < .55; x.beginPath(); x.moveTo(128 + Math.cos(w) * a, 128 + Math.sin(w) * a); x.lineTo(128 + Math.cos(w + r(-.05, .05)) * b, 128 + Math.sin(w + r(-.05, .05)) * b); x.lineWidth = r(.5, 1.3); x.strokeStyle = h ? `rgba(214,232,240,${r(.12, .38)})` : `rgba(36,58,78,${r(.12, .34)})`; x.stroke(); }
    ring(42, 4, 'rgba(216,222,220,.16)'); ring(47, 3, 'rgba(24,32,40,.70)'); kreis(20, lauf(14, 20, [[0, 'rgba(4,3,4,1)'], [.55, 'rgba(4,3,4,.96)'], [1, 'rgba(4,3,4,0)']]));
    const f = lid.map(v => Math.round(clamp(v, 0, 1) * 255)); x.fillStyle = `rgb(${f})`; x.fillRect(256, 0, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < .5 ? `rgba(255,190,160,${r(.02, .07)})` : `rgba(40,4,2,${r(.03, .12)})`; x.fillRect(256 + r(0, 250), r(0, 250), r(3, 22), r(1, 4)); }
    const g = x.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(96,20,16,.95)'); g.addColorStop(.35, 'rgba(104,34,26,.55)'); g.addColorStop(1, 'rgba(104,34,26,0)'); x.fillStyle = g; x.fillRect(256, 0, 256, 60);
    /* unten rechts die Zähne: alt, am Hals braun */ const z = x.createLinearGradient(0, 200, 0, 256); z.addColorStop(0, '#4a3018'); z.addColorStop(.4, '#7d6238'); z.addColorStop(1, '#9a855a'); x.fillStyle = z; x.fillRect(256, 200, 256, 56); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${r(40, 80) | 0},${r(24, 44) | 0},16,${r(.08, .3)})`; x.fillRect(256 + r(0, 254), 200 + r(0, 30), r(1, 3), r(8, 26)); } return c;
  },
  netz(au, lid, za) {
    const v = [], sk = [], I = []; let n = 0; const pkt = (R, p, q, w, auge, u, h) => { v.push(p[0] * R, p[1] * R, p[2] * R, q[0], q[1], q[2], 0, 1, auge ? 0 : 1, auge ? .5 : 1, 25, u * 100, h * 100); sk.push(w, 0, 0, 0, 1, 0, 0, 0); return n++; };
    for (let i = 0; i < 2; i++) {
      const R = au[i][3], NR = 20, NS = 32, BR = 14, HR = 8;
      /* Kugel mit vorgewölbter Hornhaut: bekommt dort ihren eigenen Glanzpunkt */
      const f = t => 1 + .05 * smooth(.62, .22, t), s0 = n; for (let j = 0; j <= NR; j++) { const t = j / NR * 1.9, d = (f(t + .01) - f(t - .01)) / .02, k = f(t), l = Math.hypot(k, d), e = Math.min(1, t / 1.309); for (let q = 0; q <= NS; q++) { const w = q / NS * TAU, C = Math.cos(w), S = Math.sin(w), st = Math.sin(t), ct = Math.cos(t), nr = (k * st - d * ct) / l, nz = (k * ct + d * st) / l; pkt(R * k, [st * C, st * S, ct], [nr * C, nr * S, nz], i, 1, .25 + .24 * e * C, .5 - .48 * e * S); } }
      for (let j = 0; j < NR; j++) for (let q = 0; q < NS; q++) { const a = s0 + j * (NS + 1) + q, c = a + NS + 1; I.push(a, c, c + 1, a, c + 1, a + 1); }
      /* Lider wie ein Visier um die Querachse des Augapfels, die Kante läuft bis auf die Kugel */
      for (const o of [1, -1]) { const s1 = n; for (let j = -1; j <= HR; j++) { const e = Math.max(0, j) / HR * 1.36 * o; for (let q = 0; q <= BR; q++) { const b = (q / BR * 2 - 1) * 1.42, P = [Math.sin(b), Math.cos(b) * Math.sin(e), Math.cos(b) * Math.cos(e)]; pkt(R * (j < 0 ? 1.0 : 1.085), P, j < 1 ? [P[0] * .5, -o * .8, P[2] * .5] : P, (o > 0 ? 2 : 4) + i, 0, .505 + q / BR * .49, Math.max(0, j) / HR * .72 + .01); } } for (let j = 0; j <= HR; j++) for (let q = 0; q < BR; q++) { const a = s1 + j * (BR + 1) + q, c = a + BR + 1; o > 0 ? I.push(a, a + 1, c + 1, a, c + 1, c) : I.push(a, c + 1, a + 1, a, c, c + 1); } }
    }
    /* Zähne hinter den Lippen, in der Ruhelage der Figur: oben am Schädel (6), unten am Kiefer (7), mit Lücken */
    if (za) for (const [o, zahl, hoch, k, weg, tief] of [[1, 8, .0044, 6, [2], 0], [-1, 7, .0034, 7, [1, 5], .0022]]) for (let i = 0; i < zahl; i++) {
      if (weg.includes(i)) continue; const w = ((i + .5) / zahl * 2 - 1) * 1.1, B = za[3] * .82, C = Math.sin(w), D = Math.cos(w), X = za[0] + B * C / .891, Z = za[2] - tief - B * 1.05 * (1 - D), br = B * 1.1 / zahl / .891 * .93, h = hoch * (.88 + .24 * Math.abs(Math.sin(i * 7.3 + o))), s2 = n;
      for (let j = 0; j < 4; j++) for (let q = 0; q < 5; q++) { const t = q / 2 - 1, e = j > 1 ? .84 : 1, vor = .0012 * (1 - t * t) - (j === 2 ? .0005 : j === 3 ? .0036 : 0), y = za[1] + o * (.0008 - h * Math.min(j, 2) / 2 * (1 - .10 * t * t)); pkt(1, [X + D * br * t * e + C * vor, y, Z - C * br * t * e + D * vor], j === 3 ? [0, -o, .2] : [C + D * t * .45, j === 2 ? -o * .5 : 0, D - C * t * .45], k, 0, .52 + (i + q / 5) / zahl * .45, .80 + .18 * Math.min(j, 2) / 2); }
      for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) { const a = s2 + j * 5 + q, c = a + 5; o > 0 ? I.push(a, c, c + 1, a, c + 1, a + 1) : I.push(a, c + 1, c, a, a + 1, c + 1); }
    }
    const m = GLX.mesh(v, I, sk), b = new Uint8ClampedArray(64); for (let i = 0; i < 64; i += 4) { b[i] = b[i + 1] = 128; b[i + 2] = 92; b[i + 3] = 0; } m.nv = n; m.kleid = { name: 'geh_auge', a: KLEID.tex(this.bild(lid || [.27, .146, .124])), b: KLEID.tex(new ImageData(b, 4, 4)) }; return m;
  },
  holz() { const b = new MB(); b.mat(MAT.wood, 0x3b2413).box(0, 0, 0, .27, .068, .15); b.mat(MAT.wood, 0x24130a); for (const q of [-1, 1]) b.box(q * .118, 0, 0, .022, .070, .154); return b.build(); },
  reihe(R, i, m) { const o = i * 12; for (let r = 0; r < 3; r++) { R[o + r * 4] = m[r]; R[o + r * 4 + 1] = m[3 + r]; R[o + r * 4 + 2] = m[6 + r]; R[o + r * 4 + 3] = m[9 + r]; } },
  zeichne(a) {
    const g = a.geh, n = BODY.get(a.look), s = n && n.kleid; if (GLX.TROCKEN || !g || !s || s.name !== this.SATZ || !a.M || !a.M[3] || a.splitter) return; const w = Math.hypot(a.x - G.cam.x, a.z - G.cam.z), S = a.look.scale || 1, m = this.m, q = this.q;
    if (a.act === 'liegt' && Mesh.geh_holz && w < 24) { A.reset(m); A.tr(m, a.x, a.y, a.z); A.ry(m, a.yd ?? a.yaw); A.tr(m, 0, 0, -1.70 * S); GLX.put(Mesh.geh_holz, m, 1, 1, 1, 0, 0); }
    if (w > 13) return; const au = s.aug || this.MASS, N = this.mesh || (this.mesh = this.netz(au, s.lid, s.zahn)), H = a.kopf ? a.kopf.m : a.M[3], R = g.R;
    for (let i = 0; i < 2; i++) { m.set(H); A.tr(m, au[i][0], au[i][1], au[i][2]); q.set(m); A.ry(q, g.x); A.rx(q, -g.y); this.reihe(R, i, q); q.set(m); A.rx(q, -(lerp(.53, -.28, g.lid) + g.y * .35 * (1 - g.lid))); this.reihe(R, 2 + i, q); q.set(m); A.rx(q, lerp(.47, .30, g.lid)); this.reihe(R, 4 + i, q); }
    if (a.kopf || !a.rows) R.fill(0, 72, 96); else { R.set(a.rows.subarray(36, 48), 72); R.set(a.rows.subarray(228, 240), 84); }
    /* gebrochener Blick: stumpf statt feucht */ const t = g.tot ? 1 - .34 * smooth(.5, 4, g.tot) : 1, f = g.farbe || (g.farbe = { ton: EINS3, hu: new Float32Array(3), ha: EINS3 }); f.hu.fill(t); GLX.body(N, R, a.flash || 0, null, H[9], H[10], H[11], .25 * S, null, null, f);
  }
};
if (typeof KLEID !== 'undefined') { KLEID.DA = KLEID.DA || new Set(); KLEID.DA.add(Gehaeutet.SATZ); }
{ const s0 = Haende.setz; Haende.setz = function (a, R, act, c, dt) { s0.call(this, a, R, act, c, dt); if (Gehaeutet.ist(a)) Gehaeutet.lebt(a, R, dt); }; }
{ const l0 = Leben.dazu; Leben.dazu = function (a, T, act, c, dt, hieb) { l0.call(this, a, T, act, c, dt, hieb); if (act === 'liegt' && Gehaeutet.ist(a)) Gehaeutet.haltung(a, T, c, dt); }; }
{ const d0 = DRAW.human; DRAW.human = (a, dt) => { d0(a, dt); if (Gehaeutet.ist(a)) Gehaeutet.zeichne(a); }; }
{ const m0 = Content.meshes; Content.meshes = () => { m0(); Mesh.geh_holz = Gehaeutet.holz(); }; }
