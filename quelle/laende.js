'use strict';
/* Die Lände: das Unterviertel von Karrow zwischen Nordmauer und See. Gerbergasse mit überhängenden Häusern, Trockengestelle mit Häuten, Wannen an der Mauer, Waschstein,
   Bohlenweg, Schenke „Zum trockenen Fisch“ und das Seetor: ein niedriger Durchgang durch die Mauer und mitten durch das Füllhaus bei (9, 57).
   Lädt nach stadtbild.js. Leute, Aufträge und Klänge kommen vom Autor, ihre Plätze stehen in LAENDE.PLATZ (x, z, Blick, Haltung).
   LAENDE.brand(1) tauscht die acht Häuser gegen ihre verbrannte Fassung (Merker laende_brand), LAENDE.haeute(n) hängt morgens n Häute auf. */
const LAENDE = {
  TOR: [9, 51.9], HAUS: [8.9, 57.3], GASSE: [[-6.5, 43.4], [9, 43.6], [18.5, 43.8], [30, 46.6]],
  /* Gestelle für Häute: x, z, Drehung. Die ersten neun hängen an Lohes Hof und zählen für „Eine Haut zu viel“ */
  GESTELL: [[31, 20, .12], [36, 21.4, -.10], [41, 19.8, .18], [34, 25.6, .05], [39, 26.2, -.16], [44, 25, .10], [32, 31, -.08], [37.4, 31, .14], [42.6, 31.6, -.12], [26.4, 20.6, -.2], [36.4, 36.4, .06], [42, 37, -.05], [47, 21, .3], [47.6, 35.6, -.25]],
  WANNE: [[22, 53.6], [24.8, 55.3], [27.6, 57.3], [30.3, 59.8], [32.8, 62.4], [35.1, 65.2]], /* unter der dritten liegt das Loch der Söldner */
  /* schmale Häuser: x, z, Drehung, Breite, Tiefe, Höhe, Putz, Dach, Balken */
  HAEUSER: [[-2.6, 39.6, 0, 4.5, 4.6, 5.7, 0xa99a7c, 0x4c4038, 0x33261d], [3.3, 39.5, .03, 4.7, 4.6, 5.9, 0x9c8c74, 0x5a4238, 0x3a2c22], [14.8, 39.7, -.02, 4.6, 4.6, 5.6, 0xb0a084, 0x434640, 0x2e241c], [20.7, 40.2, -.07, 4.5, 4.6, 5.8, 0x988a78, 0x54443a, 0x3c3026], [-2.2, 47.7, Math.PI, 4.6, 4.4, 5.8, 0xa3937a, 0x4a3c36, 0x35281e], [3.6, 47.8, Math.PI, 4.4, 4.4, 5.6, 0xb2a48c, 0x5c4a3c, 0x3a2e24], [14.6, 48.0, Math.PI - .03, 4.5, 4.4, 5.9, 0x95866e, 0x3e4240, 0x2c221a], [20.4, 49.0, Math.PI - .12, 4.6, 4.4, 5.7, 0xaa9b82, 0x584036, 0x382a20]],
  PLATZ: {
    lohe: { walken: [31.6, 17.4, 3.0, 'arbeiten, beugt sich über das Wasser'], schaben: [29.0, 53.8, .6, 'arbeiten am Schabebaum'], aufhaengen: [33.2, 24.0, .1, 'greift nach oben'], schenke: ['fisch', -2.6, 1.5, 3.1, 'sitzt'], bett: ['gerber', -1.9, -1.2, 0, 'schläft'] },
    gundel: { waschstein: [2.6, 17.4, 3.1, 'kniet, schlägt Wäsche'], leine: [1.2, 30.6, 0, 'hängt auf'], schwatz: [6.4, 41.9, .6, 'steht, Hände in den Hüften'], bett: ['gerber', 1.9, -1.2, 0, 'schläft'] },
    /* sechs Tagelöhner: morgens am Seetor in einer Reihe, tags verstreut */
    tagelohn: { morgens: [[7.0, 49.9, 2.9], [7.4, 49.0, 2.8], [10.9, 49.3, -2.8], [11.2, 50.1, -2.6], [6.9, 48.1, 2.4], [11.1, 48.2, -2.3]], tags: [[-5.8, 41.6, 1.4, 'sitzt'], [-5.2, 44.9, .4, 'sitzt'], [17.55, 44.9, -2.6, 'lehnt'], [12.7, 41.8, .2, 'sitzt'], [24.2, 45.6, -1.2, 'steht'], [8.0, 20.4, 3.0, 'schaut aufs Wasser']], bett: ['fisch', 3.6, 1.9, 0, 'schläft'] },
    streife: [[9, 50], [9.2, 44], [-5, 43.4], [17, 43.8], [29, 46.2], [27, 38], [16, 30], [12, 24], [9.2, 44]], /* Helge und Dietz, 9, 15 und 21 Uhr */
    anwerber: [9.1, 47.6, 3.1], milde: [9.4, 45.4, 0], kilian: [25.8, 49.6, 2.4, 'lehnt im Schatten'], wirt: ['fisch', 2.0, -2.35, 0, 'steht'], faust: [[22.4, 33.6], [24.6, 34.4]] /* Ring für Faustkämpfe */, wache_nachts: [30.4, 28.4, 2.7, 'David versteckt sich'], karren_bartel: [[52, 44], [44, 40.6], [35, 28.6]]
  },
  heil: [], tot: null, ist: 0
};
{
  const D = Math.PI, H = (x, z) => World.height(x, z), L = LAENDE;
  if (typeof ORTE !== 'undefined') ORTE.laende = ['Die Lände', 14, 38, 30];
  /* Kein Baum auf dem Gelände, kein Gras auf Gasse und Hof */
  KAHL.push([-2, 43, 9], [9, 43, 9], [18, 44, 9], [28, 43, 9], [28, 56, 9], [35, 29, 10.5], [43, 28, 9], [27, 21, 7], [6, 20, 7], [1, 30, 6], [36, 63, 6]);
  /* ebener Boden für das Haus der Gerber, sonst liegt die Schwelle zu hoch */ FLATS.push([38.6, 44.2, 4.3, 7.15, 3.5], [28.4, 39.6, 7, 6.25, 3]);
  (World.graslos = World.graslos || []).push([-4, 43.5, 3.4], [1, 43.5, 3.2], [5.6, 43.6, 3], [9.2, 44.6, 3.2], [9.1, 49.4, 2.6], [13, 43.7, 3], [17.6, 43.9, 3.2], [22.4, 45, 3], [26.6, 46, 3.2], [31, 47, 3.4], [28, 55, 6], [33, 60, 4.5], [10.6, 38, 2.2], [11.6, 33.6, 2.2]);

  /* ---------- Das Seetor ---------- */
  /* Mauerstück 14 des Stadtrings steht bei (7.6, 51.7): dort bleibt eine Lücke von 1,9 m, darüber geht die Mauer weiter */
  const WAND = [7.64, 51.67], LUECKE = { u: -1.38, w: 1.9, h: 2.12 }, boden = () => Math.max(H(9, 50.4), H(9, 53.6));
  { const t0 = buildTown; buildTown = function () {
    const box = MB.prototype.box, obb = World.obb, nah = (x, z) => Math.hypot(x - WAND[0], z - WAND[1]) < .8, l0 = LUECKE.u - LUECKE.w / 2, l1 = LUECKE.u + LUECKE.w / 2; let n = 0;
    MB.prototype.box = function (x, y, z, w, h, d, ...r) { if (d === 1.5 && h > 6 && w > 12 && x === 0 && nah(this.m[9], this.m[11])) { n++; const o = boden() + LUECKE.h; box.call(this, (l0 - w / 2) / 2, y, z, l0 + w / 2, h, d); box.call(this, (l1 + w / 2) / 2, y, z, w / 2 - l1, h, d); this.mat(MAT.brick, 0x8a8274); box.call(this, LUECKE.u, o, z, LUECKE.w, y + h - o, d); box.call(this, LUECKE.u, o - .02, z, LUECKE.w + .7, .34, d + .26); for (const s of [-1, 1]) box.call(this, LUECKE.u + s * (LUECKE.w / 2 + .16), o - LUECKE.h - .4, z, .34, LUECKE.h + .4, d + .2); return this; } return box.call(this, x, y, z, w, h, d, ...r); };
    World.obb = function (x, z, w, d, ry, y0, y1, o) { if (d === 1.5 && w > 12 && nah(x, z)) { const c = Math.cos(ry), s = Math.sin(ry), T = (u, W, a, b) => obb.call(World, x + c * u, z - s * u, W, d, ry, a, b, o), q = boden() + LUECKE.h; T((l0 - w / 2) / 2, l0 + w / 2, y0, y1); T(LUECKE.u, LUECKE.w, q, y1); return T((l1 + w / 2) / 2, w / 2 - l1, y0, y1); } return obb.call(World, x, z, w, d, ry, y0, y1, o); };
    try { return t0.apply(this, arguments); } finally { MB.prototype.box = box; World.obb = obb; if (!n) console.warn('Lände: Mauerstück für das Seetor nicht gefunden'); }
  }; }

  /* ---------- Bauteile ---------- */
  const T = L.T = {
    /* niedrige Laterne an einem Haken, Licht reicht nur ein paar Schritte */
    laterne(b, x, z, h = 1.85) { const y = H(x, z); b.mat(MAT.wood, 0x3a2e22).beam(x, y - .4, z, x + .03, y + h + .16, z, .10); b.mat(MAT.metal, 0x26231f).beam(x, y + h + .1, z, x + .34, y + h + .16, z, .03).box(x + .32, y + h - .30, z, .24, .035, .24).box(x + .32, y + h + .02, z, .28, .07, .28, .35); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(x + .32 + a * .10, y + h - .28, z + c * .10, .018, .31, .018); World.windows.push({ x: x + .32, y: y + h - .25, z, ry: 0, s: [.15, .24, .15] }); World.circ(x, z, .10, y - 1, y + h, { thin: 1 }); World.lights.push({ x: x + .32, y: y + h - .1, z, r: 6.5, c: [1.45, .82, .34], lamp: 1 }); },
    /* Gestell: zwei Böcke, zwei Stangen, darin aufgespannt eine Haut. leer: ohne Haut */
    gestell(b, x, z, ry, k, leer) { const y = H(x, z), r = rng(k * 37 + 5), w = 2.5, h = 2.35 + r() * .2; b.push().at(x, y, z, ry); b.mat(MAT.bark, 0x4a3b2c); for (const s of [-1, 1]) { b.beam(s * w / 2, -.3, -.42, s * (w / 2 - .02), h + .12, .03, .085); b.beam(s * w / 2, -.3, .42, s * (w / 2 - .02), h + .10, -.03, .075); b.beam(s * w / 2, .55, -.30, s * w / 2, .57, .30, .05); } b.beam(-w / 2 - .22, h - .05, 0, w / 2 + .25, h - .02, 0, .075); b.beam(-w / 2 - .1, .42, .02, w / 2 + .12, .40, .02, .06); b.pop(); World.obb(x, z, w + .1, .5, ry, y - .5, y + h, { thin: 1 }); if (!leer) T.haut(b, x, y, z, ry, k, w, h); },
    /* die Haut selbst: unregelmäßiger Umriss, durchhängend, Schnüre zum Rahmen, weht am unteren Rand */
    haut(b, x, y, z, ry, k, w = 2.5, h = 2.4, hell = 0) { const r = rng(k * 91 + 7), n = 8, m = 7, col = hell ? 0xc09a78 : [0x66483a, 0x735340, 0x583f34, 0x7b5f49, 0x604a3c][k % 5], P = []; b.push().at(x, y, z, ry); for (let j = 0; j <= m; j++) { const v = j / m, br = (.80 + .16 * Math.sin(v * D) + (v < .12 || v > .88 ? .10 : 0)) * (w / 2 - .16), R = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, zipf = Math.abs(u) > .7 && (j === 0 || j === m) ? .10 : 0; R.push([u * br + (r() - .5) * .05, .56 + (1 - v) * 0 + v * (h - .74) + (j === 0 ? -zipf - r() * .20 : j === m ? zipf * .6 : 0), .05 + .09 * Math.sin(u * 3 + k) * (1 - v) + .10 * (1 - v) * (1 - u * u), (1 - v) * .30]); } P.push(R); }
      /* Farbe je Punkt statt je Fläche: Die Töne fließen, keine Flicken */ const F = (i, j) => { const g = .82 + .30 * vnoise(i * .55 + k * 3.1, j * .50 + k * 1.7) + (j === 0 || j === m || i === 0 || i === n ? -.12 : 0); return hex(col).map(q => clamp(q * g, 0, 1)); }; b.mat(MAT.leather, col); for (const s of [1, -1]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const e = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = e.map(q => P[q[1]][q[0]]), nx = -(p[1][2] - p[0][2]) / Math.max(.01, p[1][0] - p[0][0]), ny = -(p[3][2] - p[0][2]) / Math.max(.01, p[3][1] - p[0][1]), v = e.map((q, a) => b.vert(p[a][0], p[a][1], p[a][2] - (s < 0 ? .012 : 0), nx * s, ny * s, s, F(q[0], q[1]).map(c => c * (s < 0 ? 1.12 : 1)), p[a][3], p[a][0], p[a][1])); s > 0 ? b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]) : b.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
      b.mat(MAT.cloth, 0x8a7a5c); for (const i of [0, 2, 4, 6, 8]) { const a = P[m][i], c = P[0][i]; b.beam(a[0], a[1], a[2], a[0] * 1.04, h - .04, 0, .010); b.beam(c[0], c[1], c[2], c[0] * 1.02, .42, .02, .010); } for (const j of [2, 4]) for (const i of [0, n]) { const a = P[j][i], s = i ? 1 : -1; b.beam(a[0], a[1], a[2], s * (w / 2), a[1] + .1, 0, .010); } b.pop(); },
    /* Gerberwanne: Dauben, zwei Reifen, trübe Brühe, darin treibt etwas, Rührstange */
    wanne(b, x, z, k) { const y = H(x, z), r = rng(k * 13 + 3); b.push().at(x, y, z, r() * 6); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, e = (i + 1) / 18 * TAU, g = .8 + r() * .35, h = .78 + r() * .03; b.mat(MAT.wood, hex(0x5c4632).map(q => q * g)); const c = Math.cos, s = Math.sin; b.face([c(e) * 1.02, -.3, s(e) * 1.02], [c(a) * 1.02, -.3, s(a) * 1.02], [c(a) * 1.10, h, s(a) * 1.10], [c(e) * 1.10, h, s(e) * 1.10]); b.face([c(a) * 1.02, h, s(a) * 1.02], [c(e) * 1.02, h, s(e) * 1.02], [c(e) * 1.10, h, s(e) * 1.10], [c(a) * 1.10, h, s(a) * 1.10]); b.face([c(a) * .95, .3, s(a) * .95], [c(e) * .95, .3, s(e) * .95], [c(e) * 1.02, h, s(e) * 1.02], [c(a) * 1.02, h, s(a) * 1.02]); } b.mat(MAT.metal, 0x3c3833).cyl(1.052, 1.062, .06, 18, .12).cyl(1.092, 1.10, .06, 18, .56); b.mat(MAT.metal, [0x2c2417, 0x30281a, 0x23281c][k % 3]).lathe([[.99, .60], [.001, .602]], 18); b.mat(MAT.leather, 0x5a3626); for (let i = 0; i < 3; i++) b.push().at((r() - .5) * 1.1, .59, (r() - .5) * 1.1, r() * 6).ball(.26, 8, 5, 1.3, .16, .8).pop(); b.mat(MAT.wood, 0x6a543c).beam(.2, .1, -.3, 1.25, 1.75, .5, .05); b.pop(); World.circ(x, z, 1.10, y - 1, y + .85); },
    leine(...a) { HAUSBAU.leine(...a); },
    /* Waschstein: glatt geschlagene Platte, halb im Wasser */
    waschstein(b, x, z) { const y = H(x, z); b.push().at(x, y, z, .1); A.rx(b.m, .10); b.mat(MAT.rock, 0x7c7a74).box(0, -.35, 0, 1.9, .72, 1.25, .92).box(-1.35, -.4, .3, .9, .55, .8, .85); b.mat(MAT.cloth, 0xb8b0a0).push().at(.35, .38, -.1).ball(.24, 9, 6, 1.4, .30, .9).pop(); b.mat(MAT.wood, 0x7a6248).beam(-.3, .40, .2, -.62, .43, -.12, .07, .03); b.pop(); World.obb(x, z, 1.9, 1.25, .1, y - 1, y + .36, { top: y + .36, thin: 1 }); },
    /* Schabebaum: schräger halber Stamm, darüber eine Haut */
    schabebaum(b, x, z, ry) { const y = H(x, z); b.push().at(x, y, z, ry); b.mat(MAT.bark, 0x54402e).beam(0, .05, .75, 0, .95, -.55, .34, .22); b.mat(MAT.wood, 0x4a3a2a).beam(-.25, -.1, -.6, -.05, .9, -.5, .07).beam(.25, -.1, -.6, .05, .9, -.5, .07); b.mat(MAT.leather, 0x9a7458); for (const s of [-1, 1]) b.face([0, 1.09, -.5], [0, .30, .62], [s * .42, .12, .55], [s * .46, .62, -.42]).face([s * .46, .62, -.42], [s * .42, .12, .55], [0, .30, .62], [0, 1.09, -.5]); b.pop(); World.obb(x, z, .7, 1.5, ry, y - .5, y + .95, { thin: 1 }); },
    lohhaufen(b, x, z, s = 1) { const y = H(x, z); b.push().at(x, y, z, x).mat(MAT.bark, 0x5a3a26).lathe([[1.15 * s, -.1], [.95 * s, .30 * s], [.55 * s, .68 * s], [.02, .92 * s]], 12, 1, .8).pop(); World.circ(x, z, .95 * s, y - 1, y + .6 * s, { thin: 1 }); },
    /* verbranntes Haus: rußige Wände, Dachstuhl als schwarzes Gerippe, Balken quer in der Tür */
    brandhaus(b, q, k) { const [x, z, ry, w, d, h, c] = q, y = H(x, z), r = rng(k * 71 + 9), K = 0x17130f, W = w + .6, fh = h / 2; b.push().at(x, y, z, ry); b.mat(MAT.brick, 0x34302b).box(0, -3, 0, w + .42, 3.35, d + .42); b.mat(MAT.brick, 0x322d28); const wand = (X, Z, a, t, hh) => { let u = -a / 2; while (u < a / 2) { const e = Math.min(.5 + r() * .5, a / 2 - u), o = hh * (.62 + r() * .42); t < a ? b.box(X + u + e / 2, .35, Z, e, o, t) : 0; u += e; } }; wand(0, -d / 2 + .1, w, .24, h * .86); wand(-w * .30, d / 2 - .1, w * .40, .24, fh * 1.25); wand(w * .30, d / 2 - .1, w * .40, .24, h * .78); for (const s of [-1, 1]) { let u = -d / 2; while (u < d / 2) { const e = Math.min(.5 + r() * .5, d / 2 - u); b.box(s * (w / 2 - .1), .35, u + e / 2, .24, h * (.55 + r() * .40), e); u += e; } }
      b.mat(MAT.beam, K); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(sx * w / 2, .3, sz * d / 2, sx * (w / 2 + (r() - .5) * .3), h * (.7 + r() * .4), sz * (d / 2 + (r() - .5) * .3), .19); for (let i = 0; i < 5; i++) { const u = -w / 2 + (i + .5) * w / 5; if (r() < .25) continue; const o = h + 1.9 + r() * .5; b.beam(u, h * .92, -d / 2, u + (r() - .5) * .5, o * (.80 + r() * .2), (r() - .5) * .6, .13); if (r() < .6) b.beam(u, h * .92, d / 2, u + (r() - .5) * .4, o * (.80 + r() * .2), (r() - .5) * .6, .13); } b.beam(-w / 2, fh + .3, -.4, w / 2, fh * .55, .7, .2); b.beam(-w * .3, .4, d / 2 + .5, w * .35, h * .62, -d * .2, .18); for (let i = 0; i < 9; i++) b.push().at((r() - .5) * w, .42, (r() - .5) * d, r() * 6).box(0, 0, 0, .9 + r() * .9, .12, .14).pop(); b.mat(MAT.plain, 0x0c0a09).push().at(0, .36, 0).ball(1.3, 11, 5, 1.2, .12, 1).pop(); b.pop(); }
  };

  /* ---------- Aufbau ---------- */
  { const b0 = World.bauStadt; World.bauStadt = () => {
    /* das Füllhaus über dem Durchgang: gleicher Ort, gleiche Größe, unten offen */
    const bau = BK.bau; BK.bau = function (b, x, z, ry, w, d, h, o) { if (x === L.HAUS[0] && z === L.HAUS[1]) o = { ...o, tuer: 0, tor: { u: .1, w: LUECKE.w, h: LUECKE.h } }; return bau.call(BK, b, x, z, ry, w, d, h, o); }; try { b0(); } finally { BK.bau = bau; }
    let b = new MB(); const St = () => World.statics;
    /* acht schmale Häuser; jedes Paar ein Netz, damit der Brand sie einzeln tauschen kann */
    L.HAEUSER.forEach((q, i) => { const h = new MB(), n0 = St().length; BK.bau(h, q[0], q[1], q[2], q[3], q[4], q[5], { e: 2, ov: .30, c: q[6], r: q[7], t: q[8], chim: i % 3 !== 1 ? 1 : 0, lc: [0x3c4640, 0x4a3a30, 0x44403a][i % 3], schild: i === 3 ? 0x8a8a6a : 0 }); commit(h, q[0], H(q[0], q[1]) + 3, q[1], 8, { far: 240 }); L.heil.push(...St().slice(n0)); });
    /* Schenke und Lohes Haus sind begehbar */
    BK.hs('fisch', { x: 28.4, z: 39.6, y: 6.45, ry: -.06, w: 9.4, d: 6.4, h: 3.0, rh: 3.6, rc: 0x4a4440, wc: 0xa2937a, tim: 0x31261d, chim: -3.2, sign: 0x8a9aa0, furn: [['hearth', -3.2, -2.55], ['counter', 1.5, -1.5, 0, 3.4], ['shelf', 1.4, -2.85], ['barrel', 3.95, -2.55], ['barrel', 3.95, -1.65], ['table', -2.7, .8], ['bench', -2.7, 1.72], ['bench', -2.7, -.12], ['bed', 3.9, 1.9, 0], ['bed', 2.5, 1.9, 0], ['crate', -4.1, 2.5]] });
    BK.hs('gerber', { x: 38.6, z: 44.2, ry: -2.5, w: 6.2, d: 5.2, h: 2.8, rh: 3.0, rc: 0x54443a, wc: 0x9a8a72, tim: 0x3a2c20, furn: [['bed', -2.1, -1.4], ['bed', 2.1, -1.4], ['table', 0, .9], ['barrel', 2.5, 1.6]] });
    /* Pflaster: Gasse, Torweg, Weg zum Steg */
    BK.gasse(L.GASSE, 2.7, 0x6b655b, 150); BK.gasse([[9.05, 53.6], [9.1, 44.6]], 2.1, 0x67615a, 120); BK.gasse([[9.4, 42.4], [11.4, 37.4], [12, 32.6]], 2.1, 0x6b655b, 150);
    /* Hof der Gerber an der Mauer */
    L.WANNE.forEach(([x, z], i) => T.wanne(b, x, z, i)); T.schabebaum(b, 29.4, 54.6, .7); T.schabebaum(b, 26.6, 52.4, .5); T.lohhaufen(b, 33.8, 55.6, 1.1); T.lohhaufen(b, 36.0, 57.8, .8); BK.holz(b, 24.0, 51.0, .5, 3); BK.kiste(b, 31.4, 52.2); BK.fass(b, 32.6, 53.0); BK.fass(b, 23.0, 57.0); b = BK.los(b, 29, 56, 13, 170);
    /* Gestelle */
    L.GESTELL.forEach(([x, z, ry], i) => { if (i < 9) { T.gestell(b, x, z, ry, i, 1); } else T.gestell(b, x, z, ry, i); if (i % 5 === 4) b = BK.los(b, x - 3, z - 2, 14, 220); }); b = BK.los(b, 40, 28, 16, 220);
    L.H9 = L.GESTELL.slice(0, 9).map(([x, z, ry], i) => { const h = new MB(); T.haut(h, x, H(x, z), z, ry, i, 2.5, 2.4, i === 8); const s = commit(h, x, H(x, z) + 1.4, z, 2, { far: 220 }); return s; });
    /* Ufer: Bohlenweg, Waschstein, Leinen, Körbe */
    { const y = Math.max(1.02, .3); BK.bruecke(b, -5.2, 18.6, 10.4, 17.3, 1.7, y, 0); BK.bruecke(b, 13.6, 17.3, 27.4, 17.0, 1.7, y, 0); } T.waschstein(b, 2.6, 17.0 - .9); T.waschstein(b, 30.9, 16.2); T.leine(b, -3.4, 29.4, 2.4, 31.4, 1); T.leine(b, 2.9, 32.6, 7.4, 28.6, 2); T.leine(b, -4.4, 33.6, .6, 35, 3); b = BK.los(b, 8, 24, 19, 170);
    /* niedrige Laternen auf nassem Stein */
    for (const [x, z] of [[-5.4, 42.0], [6.5, 42.2], [11.2, 45.1], [17.7, 42.4], [24.4, 47.0], [31.6, 45.4], [10.0, 36.6], [13.6, 29.8], [25.6, 51.8]]) T.laterne(b, x, z);
    BK.sack(b, 11.4, 46.3, 3); BK.kiste(b, 7.1, 45.6, .8); BK.fass(b, 5.4, 36.0); BK.fass(b, 23.8, 47.9); BK.kiste(b, 24.9, 43.5); BK.karren(b, 33.6, 48.6, .9, 1); BK.los(b, 12, 42, 26, 130);
    if (window.MOEBEL) { const m = MOEBEL.fest; m('eimer2', 1.3, 18.0, .4, 1.1); m('korb1', 3.9, 17.9, 1.2, 1.2); m('korb1', -.4, 30.2, .3, 1.1); m('eimer1', 28.2, 53.2, 2, 1); m('eimer1', 9.9, 45.3, .3, 1); m('spaten', 34.6, 56.4, .2, 1, .8, [-.35, 0]); m('hocker2', 5.5, 44.85, .5); m('hocker2', 12.7, 42.8, 1.4); m('laterne', 25.9, 43.0, .4, 1.3); m('kasten1', 44.6, 30, .7); }
    /* Lichter in den Kellerfenstern über der Gasse kommen aus BK.bau */
  }; }

  /* ---------- Schalter für Aufträge ---------- */
  const raus = s => { const S = World.statics, i = S.indexOf(s); if (i >= 0) S.splice(i, 1); }, rein = s => { if (!World.statics.includes(s)) World.statics.push(s); };
  /* so viele der ersten neun Gestelle tragen eine Haut; die neunte ist hell und weich */
  L.haeute = n => { if (L.H9) L.H9.forEach((s, i) => i < n ? rein(s) : raus(s)); L.n = n; };
  L.brand = an => { if (!!an === !!L.ist) return; if (an && !L.tot) { L.tot = L.HAEUSER.map((q, i) => { const h = new MB(); T.brandhaus(h, q, i); const s = commit(h, q[0], H(q[0], q[1]) + 3, q[1], 8, { far: 240 }); raus(s); return s; }); } for (const s of L.heil) an ? raus(s) : rein(s); for (const s of L.tot || []) an ? rein(s) : raus(s); L.ist = an ? 1 : 0; };
  { const c0 = Content.tick; let u = 0; Content.tick = dt => { c0(dt); if ((u -= dt) > 0 || typeof G === 'undefined' || !G.flag) return; u = 2; L.brand(G.flag.laende_brand); const n = G.flag.kes_mahl ? 8 : G.time >= 3 && G.time < 19 && G.flag.haut_neun ? 9 : 8; if (L.n !== n) L.haeute(n); }; }
}
