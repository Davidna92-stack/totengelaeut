/* koerperteile.js: abgetrennte Körperteile, Eisen und Fleischerware als feste Netze aus EINEM Bildsatz (texturen/r_zteile1, gebaut mit bau/atelier/koerperteile.py).
   Teile.lege(name, x, y, z, ry, o)    legt hin: y = Auflage, o = { zone, ton: [r,g,b], rx, rz }
   Teile.haenge(name, x, y, z, ry, o)  hängt an Kette und Haken: y = Unterkante des Balkens, o.paare = Kettenglieder mehr (je Paar 11 cm), o.tropf = tropft; pendelt, weicht dem Spieler aus
   Teile.netz(name)                    einzelnes Netz mit einem Knochen (für Abgeschlagenes), null solange der Satz lädt
   Namen: unterarm, unterarm_rauch, haken, kette, lache, klotz. Was nah beieinander liegt, wird EIN Netz mit einem Knochen je Stück. */
const Teile = {
  SATZ: 'zteile1', GP: .0556, KOPF: .3886, L: [], G: null, nr: 0,
  lege(n, x, y, z, ry = 0, o = {}) {
    const zone = o.zone || 'world', da = this.L.find(t => t.n === n && t.zone === zone && Math.hypot(t.x - x, t.z - z) < .02); if (da) return da;
    const t = { n, x, y, z, ry, ph: (x * 7.31 + z * 3.17) % TAU, ux: 0, uz: 0, vx: 0, vz: 0, dr: 0, vd: 0, ...o, zone }; this.L.push(t); this.G = null; return t;
  },
  haenge(n, x, y, z, ry = 0, o = {}) { return this.lege(n, x, y, z, ry, { haengt: 1, paare: 0, ...o }); },
  /* Abstand vom Balken bis zum Schnitt */
  tief(t) { return this.KOPF - .008 + (t.paare || 0) * 2 * this.GP; },
  /* Stücke zu Netzen: teile = [{ n, b: Knochen, y: Versatz, ton }] */
  bau(s, teile) {
    const v = [], ix = [], i2 = [], sk = [], f = s.s / 32767; let n = 0;
    for (const e of teile) {
      const q = s.teile[e.n]; if (!q) continue; const T = e.ton || [1, 1, 1], hk = e.n === 'unterarm' ? 3 : 0, K = new Map(), p = i => {
        let k = K.get(i); if (k !== undefined) return k; K.set(i, k = n++);
        v.push(s.P[i * 3] * f, s.P[i * 3 + 1] * f + e.y, s.P[i * 3 + 2] * f, s.N[i * 3] / 127, s.N[i * 3 + 1] / 127, s.N[i * 3 + 2] / 127, hk, T[0], T[1], T[2], 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); sk.push(e.b, 0, 0, 0, 1, 0, 0, 0); return k; };
      for (let k = q[0] * 3; k < q[1] * 3; k++) ix.push(p(s.I[k])); for (let k = q[2] * 3; k < q[3] * 3; k++) i2.push(p(s.I2[k]));
    }
    const m = GLX.mesh(v, ix, sk, i2); m.nv = n; m.kleid = s; (s.vm || (s.vm = {}))['teile' + this.nr++] = m; return m;
  },
  satz() { if (typeof KLEID === 'undefined' || GLX.TROCKEN) return null; const s = KLEID.hol(this.SATZ); return s && s.teile && !s.weg ? s : null; },
  netz(n) { const s = this.satz(); if (!s || !s.teile[n]) return null; const Z = s.zt || (s.zt = {}); return Z[n] || (Z[n] = this.bau(s, [{ n, b: 0, y: 0 }])); },
  /* höchstens zwölf Stücke im Umkreis von 6 m je Netz */
  gruppen() {
    const G = []; for (const t of this.L) { const st = t.haengt ? 2 : 1; let g = G.find(g => g.zone === t.zone && g.L.length < 12 && Math.hypot(g.x - t.x, g.z - t.z) < 6); if (!g) G.push(g = { zone: t.zone, x: t.x, y: t.y, z: t.z, L: [], s: null, m: null }); void st; g.L.push(t); const n = g.L.length; g.x += (t.x - g.x) / n; g.y += (t.y - (t.haengt ? .7 : 0) - g.y) / n; g.z += (t.z - g.z) / n; }
    for (const g of G) { g.r = 1; for (const t of g.L) g.r = Math.max(g.r, Math.hypot(t.x - g.x, t.z - g.z) + 1.3); g.rows = new Float32Array(g.L.length * 12); } return G;
  },
  pendel(t, p, dt, nah) {
    if (dt > 0) {
      const L = this.tief(t) + .25; if (nah && p && Math.abs(p.y + 1.55 - (t.y - L)) < .75) { const dx = t.x + t.ux * L - p.x, dz = t.z + t.uz * L - p.z, d = Math.hypot(dx, dz); if (d < .46 && d > .001) { const k = (.46 - d) * 95 * dt / d; t.vx += dx * k; t.vz += dz * k; t.vd += (dx - dz) * k * 1.5; if ((t.kl || 0) < G.t) { t.kl = G.t + 1.1; AU.at('kette', { x: t.x, z: t.z }, .30); } } }
      const w = 12.5, c = Math.exp(-.75 * dt); t.vx = (t.vx - w * t.ux * dt) * c; t.vz = (t.vz - w * t.uz * dt) * c; t.vd = (t.vd - 1.6 * t.dr * dt) * c; const l = Math.hypot(t.ux += t.vx * dt, t.uz += t.vz * dt); if (l > .55) { t.ux *= .55 / l; t.uz *= .55 / l; } t.dr = clamp(t.dr + t.vd * dt, -1.6, 1.6);
    }
  },
  tropfen(t) { if ((t.tr || 0) > G.t) return; if (t.tr) { const h = .55 + (G.dayK ?? 1) * .75, L = this.tief(t) + .43; G.part({ x: t.x + t.ux * L + .02, y: t.y - L, z: t.z + t.uz * L, vx: 0, vy: 0, vz: 0, gr: 9, s: .013, r: .16 * h, g: .010 * h, b: .008 * h, o: 1, life: .58 }); } t.tr = G.t + 1.1 + Math.abs(Math.sin(G.t * 7.7)) * 1.9; },
  malen() {
    if (!this.L.length || !G.cam || GLX.TROCKEN) return; if (!this.G) this.G = this.gruppen(); const c = G.cam, p = G.p, dt = clamp(G.t - (this.t0 ?? G.t), 0, .05), M = this.M || (this.M = A.id()); this.t0 = G.t;
    for (const g of this.G) {
      const d = Math.hypot(g.x - c.x, g.z - c.z); if (g.zone !== G.zone || d > g.r + 48) continue; const s = this.satz(); if (!s || d > g.r + 34) continue;
      if (g.s !== s) { g.s = s; const E = []; g.L.forEach((t, b) => { const ton = t.ton; if (t.haengt) { const y = -this.tief(t); E.push({ n: t.n, b, y, ton }, { n: 'haken', b, y }); for (let k = 0; k < t.paare; k++) E.push({ n: 'kette', b, y: y + .172 + this.GP * (3.82 + 2 * k) }); } else E.push({ n: t.n, b, y: 0, ton }); }); g.m = this.bau(s, E); }
      g.L.forEach((t, b) => {
        A.reset(M); A.tr(M, t.x, t.y, t.z); if (t.haengt) { this.pendel(t, p, dt, d < 14); A.rx(M, -t.uz + Math.sin(G.t * .83 + t.ph) * .007); A.rz(M, t.ux + Math.sin(G.t * .71 + t.ph * 2) * .007); A.ry(M, t.ry + t.dr + Math.sin(G.t * .27 + t.ph) * .09); if (t.tropf && d < 12 && dt > 0) this.tropfen(t); } else { A.ry(M, t.ry); if (t.rx) A.rx(M, t.rx); if (t.rz) A.rz(M, t.rz); }
        const o = b * 12, R = g.rows; for (let r = 0; r < 3; r++) { R[o + r * 4] = M[r]; R[o + r * 4 + 1] = M[3 + r]; R[o + r * 4 + 2] = M[6 + r]; R[o + r * 4 + 3] = M[9 + r]; } });
      GLX.body(g.m, g.rows, 0, null, g.x, g.y, g.z, g.r, null, null);
    }
  }
};
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Teile.malen(); }; }
