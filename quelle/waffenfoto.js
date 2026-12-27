'use strict';
/* Waffen nach echten Fotos: Netze und Bilder stammen von abfotografierten Stücken (Poly Haven, CC0). Sie ersetzen die gebauten Modelle, sobald die Fototexturen da sind.
   Aus elf Vorlagen entstehen durch Strecken, Verbreitern und Tönen alle gewöhnlichen Waffen. Lädt nach waffen.js. */
const WFOTO = {
  da: 0, K: {},
  async lade() {
    if (this.da) return; const a = await NETZ.hol('texturen/waffen1.bin'), hl = new DataView(a).getUint32(0, true); let o = 4 + hl;
    for (const k of JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, hl)))) { k.P = new Int16Array(a.slice(o, o += k.v * 6)); k.N = new Int8Array(a.slice(o, o += k.v * 3)); if (k.v * 3 % 2) o++; k.U = new Uint16Array(a.slice(o, o += k.v * 4)); k.I = new Uint16Array(a.slice(o, o += k.t * 6)); this.K[k.n] = k; }
    this.bau(); this.da = 1;
  },
  /* name im Spiel, Vorlage, f(x,y,z) → Lage in Metern (Hand bei y = 0, Klinge nach oben, Schneide nach +x), t(x,y,z) → Tönung, scheide: 0 = keine */
  setz(name, vor, f, t, scheide = 1) {
    const k = this.K[vor], b = new MB(), s = k.s / 32767, mt = 32 + k.l, P = [], e = 1e-3; if (!k) return;
    for (let i = 0; i < k.v; i++) {
      const x = k.P[i * 3] * s, y = k.P[i * 3 + 1] * s, z = k.P[i * 3 + 2] * s, p = f(x, y, z), n = [k.N[i * 3], k.N[i * 3 + 1], k.N[i * 3 + 2]], a = f(x + e, y, z), c = f(x, y + e, z), d = f(x, y, z + e), g = [a, c, d].map(q => [q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      /* Richtung mitverformen: Kreuzprodukte der verzerrten Achsen */ const kr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [kr(g[1], g[2]), kr(g[2], g[0]), kr(g[0], g[1])]; let nx = 0, ny = 0, nz = 0; for (let q = 0; q < 3; q++) { nx += m[q][0] * n[q]; ny += m[q][1] * n[q]; nz += m[q][2] * n[q]; } const l = Math.hypot(nx, ny, nz) || 1, T = t ? t(x, y, z) : [1, 1, 1];
      b.v.push(p[0], p[1], p[2], nx / l, ny / l, nz / l, 0, T[0], T[1], T[2], mt, k.U[i * 2] / 655.35, k.U[i * 2 + 1] / 655.35); b.n++;
    }
    b.i = Array.from(k.I); Mesh[name] = b.build(); delete Mesh['s' + name]; if (scheide) b.scheide(name); (this.fertig = this.fertig || []).push(name);
  },
  bau() {
    /* Klinge ab der Höhe g auf das Maß bringen: h Streckung, w Breite, d Dicke; Griff um q strecken */
    const kl = (g, h, w, d = 1, q = 1, pa = 1) => (x, y, z) => { if (y < g) return [x * pa, y * q + (g * (1 - q)), z]; const u = smooth(g, g + .045, y), v = pa + (w - pa) * u; return [x * v, g + (y - g) * h, z * (1 + (d - 1) * u)]; }, gr = (s, y0 = 0, b = s, d = s) => (x, y, z) => [x * b, y * s + y0, z * d];
    const gold = (a, b) => (x, y) => y > a && y < b ? [1, .82, .50] : [1, 1, 1], rost = () => [.80, .66, .55], dunkel = () => [.72, .72, .76];
    this.setz('w_dag', 'dolch', gr(1.18), rost); this.setz('w_short', 'dolch', kl(.052, 2.72, 1.42, 1.25, 1.42, 1.32)); this.setz('w_sword', 'estoc', (x, y, z) => { const q = kl(.105, .655, 1.75, .95)(x, y, z), b = Math.abs(q[0]); if (b > .032) q[0] = Math.sign(q[0]) * (.032 + (b - .032) * .52); return q; }, (x, y) => Math.abs(x) > .03 || y < .105 ? [.42, .40, .38] : [.80, .81, .85]); this.setz('w_fine', 'dolch', kl(.052, 4.05, 1.30, 1.3, 1.52, 1.75), (x, y) => y < .062 ? [1, .80, .46] : [.96, 1, 1]); this.setz('w_great', 'estoc', (x, y, z) => { const g = .105, b = Math.abs(x); if (b > .020 && y > .05) return [Math.sign(x) * (.026 + (b - .020) * 1.7), (y - g) * 1.3 + g, z * 1.25]; if (y < g) return [x * 1.25, (y - g) * 1.75 + g, z * 1.15]; const u = smooth(g, g + .045, y); return [x * lerp(1.25, 3.0, u), g + (y - g) * 1.0, z * (1 + .5 * u)]; }, (x, y) => y < .110 ? [.44, .42, .40] : [.78, .79, .83], 0);
    this.setz('w_saebel', 'saebel', gr(1.06)); this.setz('w_machete', 'machete', gr(1.36, .05)); this.setz('w_messer', 'messer', gr(2.1, .11));
    this.setz('w_axe', 'axt2', gr(1.24, .13), null, 0); this.setz('w_bartaxt', 'axt1', gr(1.62, .20), null, 0); this.setz('w_beil', 'axt3', gr(1.25, .13), null, 0); this.setz('w_gaxe', 'axt3', gr(1.95, .32), dunkel, 0); this.setz('w_pick', 'hacke', gr(.95, .08), null, 0);
    this.setz('w_mace', 'kolben', gr(1.25, .01), null, 0); this.setz('w_khammer', 'hammer', (x, y, z) => [x * 1.55, y * 1.9 + .06, z * 1.6], null, 0);
    for (const [i, m] of [['schlbeil', 'w_beil'], ['janmesser', 'w_messer'], ['rs_w1', 'w_machete']]) if (IT[i]) IT[i].m = m;
    /* Kettenhemden bestehen jetzt wirklich aus Ringen */
    for (const i of ['kette_r']) if (IT[i] && IT[i].L) IT[i].L.topM = MAT.kette;
  },
};
