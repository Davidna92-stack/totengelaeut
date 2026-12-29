'use strict';
/* Bewegung: verteilt die aufgenommenen Bewegungen aus bewdaten.js auf die Figuren.
   Beim Gehen gibt die Schrittphase den Takt vor, die Füße bleiben deshalb am Boden. Im Stehen laufen Schleifen, je Figur versetzt.
   Lädt nach actors.js und bewdaten.js. */
const Bew = {
  da: 1, A: new Float32Array(32), B: new Float32Array(32), C: new Float32Array(32),
  auf(o) { const s = atob(o.d), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); o.m = o.k.length; o.s = o.lo.map((l, i) => (o.hi[i] - l) / 255); o.j = o.k.map(k => J[k] ?? -1); o.mi = o.k.map((_, i) => { let q = 0; for (let r = 0; r < o.n; r++) q += b[r * o.m + i]; return o.lo[i] + o.s[i] * q / o.n; }); o.b = b; return o; },
  /* alle Werte zur Stelle x (in Bildern); rund: Schleife */
  nimm(o, x, R, rund) { if (!o.b) this.auf(o); const n = o.n, m = o.m, b = o.b; if (rund) x -= Math.floor(x / n) * n; else x = clamp(x, 0, n - 1); const i = Math.min(n - 1, x | 0), f = x - i, p = i * m, q = (rund ? (i + 1) % n : Math.min(n - 1, i + 1)) * m; for (let k = 0; k < m; k++) R[k] = o.lo[k] + o.s[k] * (b[p + k] + (b[q + k] - b[p + k]) * f); return R; },
  zahl(a) { if (a.bz) return a.bz; let h = 7; for (const c of String(a.id || a.k || 'x')) h = h * 31 + c.charCodeAt(0) >>> 0; return a.bz = 1 + h % 997; },
  grau(c) { return !!c && c[0] > .42 && Math.max(...c) - Math.min(...c) < .16; },
  /* Wie bewegt sich diese Figur? */
  art(a) {
    if (a.gst) return a.gst; const L = a.look || {}, N = a.npc, h = this.zahl(a); /* Alle Leute gehen und stehen mit denselben Aufnahmen wie David, nur versetzt und je nach Alter etwas gebeugt */ a.alt1 = !a.isP && !L.zomb && N && !N.wp && (this.grau(L.hair) || this.grau(L.beard)) ? 1 : 0; return a.gst = a.isP ? 'mann' : L.zomb ? 'zomb' : L.trunk || a.m && a.m.boss ? 'stark' : ['mann', 'normal', 'mann'][h % 3];
  },
  gang(a) { if (a.wund && a.hp > 0) return a.look.zomb ? 'lahm' : this.zahl(a) % 2 ? 'lahm' : 'bauch'; if (a.isP) return a.v < 1.9 && G.p.tal && G.p.tal.schl ? 'leise' : 'mann'; const s = this.art(a); return s; },
  schritt(a, v, run) { const rock = a.look.skirt === 'robe' ? .82 : 1, A = BEWD.gang[a.gg0 = this.gang(a)], B = BEWD.gang.lauf; return rock * lerp(Math.max(A.S, .82) * clamp(Math.pow(v / 1.2, .4), .75, 1.25), B.S * clamp(Math.pow(v / B.v, .5), .8, 1.3), run); },
  /* Fuß zur Phase: [vor, hoch, Neigung] */
  fuss(a, s, ph, Sl, run) {
    const A = BEWD.gang[a.gg0 || 'mann'], B = BEWD.gang.lauf; if (!A.b) this.auf(A); if (!B.b) this.auf(B); const o = A.k.indexOf(s > 0 ? 'lf' : 'rf'), F = this.F || (this.F = [0, 0, 0]); F[0] = F[1] = F[2] = 0; for (const [Q, w] of [[A, 1 - run], [B, run]]) { if (w < .002) continue; const m = Q.m, x = (ph - Math.floor(ph)) * 32, i = x | 0, f = x - i, p = (i % 32) * m, q = ((i + 1) % 32) * m, W = k => Q.lo[k] + Q.s[k] * (Q.b[p + k] + (Q.b[q + k] - Q.b[p + k]) * f), mi = (Q.lo[o] + Q.hi[o]) / 2; F[0] += w * (mi * .6 + (W(o) - mi) * Sl / Q.S); F[1] += w * Math.max(0, W(o + 1) - .014); F[2] += w * W(o + 2); } return F;
  },
  KOPF: { alt: 1, trau: 1, angst: 1, bauch: 1, lahm: 1 },
  /* Gehen und Rennen: Becken, Rumpf, Kopf und Arme */
  lauf(a, T, v, run, lw, ph, waffe, zomb) {
    const g = a.gg0 || this.gang(a), A = BEWD.gang[g], B = BEWD.gang.lauf; if (!B.b) this.auf(B); const R = this.nimm(A, ph * 32, this.A, 1), Q = run > .002 ? this.nimm(B, ph * 32, this.B, 1) : R, bank = a.bank * 1.1, lean = a.lean * 1.1; for (let k = 0; k < 19; k++) {
      const j = A.j[k]; if (j < 0) continue; const arm = k >= 11; let ma = A.mi[k], x = R[k], y = Q[k]; if (!arm) { /* Rumpf und Kopf bleiben ruhig, die Beine laufen (29.12.: „Flummi“) */ x = ma + (x - ma) * .70; y = B.mi[k] + (y - B.mi[k]) * .55; } if (A.k[k] === 'hx') { if (!this.KOPF[g]) x -= ma * .85; y -= B.mi[k] * .8; } else if (A.k[k] === 'ry' || A.k[k] === 'sy') { x -= ma; y -= B.mi[k]; } let z = x + (y - x) * run; if (arm && waffe) { /* der freie linke Arm schwingt ganz mit, der rechte führt die Waffe */ const z1 = T[j] + (z - (ma + (B.mi[k] - ma) * run)) * .38; z = A.k[k][0] === 'l' ? z1 + (z - z1) * Math.max(run, waffe - 1) : z1; } else if (arm && zomb && g !== 'zomb') z = T[j]; T[j] += (z - T[j]) * lw;
    } T[J.sz] += bank * lw; T[J.sx] += (lean + run * smooth(3.8, 6, v) * .13) * lw; T[J.hx] -= run * smooth(3.8, 6, v) * .09 * lw; T[J.rz] *= 1 - lw; T[J.rx] *= 1 - lw * .8;
  },
  RUHE: { normal: 'last', mann: 'last', locker: 'last', macho: 'stark', stark: 'last', alt: 'last', frau: 'last', trau: 'last', angst: 'schau' },
  /* Stehen, reden, arbeiten. art: Name der Schleife, arme/rumpf: Gewicht */
  spiel(T, o, t, arme, rumpf, bein, R) { R = this.nimm(o, t * o.f, R || this.A, 1); for (let k = 0; k < o.m; k++) { const j = o.j[k]; if (j < 0) continue; const w = k >= 20 ? bein : k >= 11 && k < 19 ? arme : rumpf; if (w) { let x = R[k]; if (o.k[k] === 'hx') x = (x - o.mi[k]) * .6 + .02; /* der Blick geht geradeaus, nicht zu Boden */ else if (o.k[k] === 'ry' || o.k[k] === 'hy') x -= o.mi[k]; T[j] += (x - T[j]) * w; } } },
  steh(a, T, act, c, dt) {
    const D = BEWD.steh, h = this.zahl(a), t = c + h * .37; let n = 0, arme = 1, rumpf = 1, bein = 0; let g = 0; const s = this.art(a); if (a.look.trunk) arme = .5;
    if (act === 'idle' || act === 'fold' || act === 'guard') { n = a.wund && a.hp > 0 ? 0 : s === 'zomb' ? 0 : this.RUHE[s] || s; if (act !== 'idle') { arme = 0; rumpf = .7; } else rumpf = arme = .85; }
    else if (act === 'schau') n = 'schau';
    else if (act === 'talk') { if (redet(a)) { /* Beim Reden bleiben die Hände ruhig. Zwei von drei Leuten setzen alle zehn bis fünfzehn Sekunden eine kleine Geste */ n = 'rede1'; if (!a.isP && h % 3) { const z = t % (10 + h % 6) - 1.5; g = .34 * smooth(0, .6, z) * (1 - smooth(1.7, 2.5, z)); } } else n = this.RUHE[s] || (D[s] ? s : 'last'); }
    if (!n || !D[n]) return 0; this.spiel(T, D[n], t, arme, rumpf, bein); if (a.alt1) { T[J.sx] += .14; T[J.hx] -= .10; } if (g > .01) this.spiel(T, D.rede2, t, g, g * .4, 0, this.C);
    if (a.gru) { a.gru.t += dt; const o = BEWD.ein[a.gru.k], u = a.gru.t, l = o.n / o.f, w = smooth(0, .3, u) * (1 - smooth(l - .45, l, u)); if (u >= l) a.gru = null; else { const R = this.nimm(o, u * o.f, this.C, 0); for (let k = 5; k < 19; k++) if (o.j[k] >= 0) T[o.j[k]] += (R[k] - T[o.j[k]]) * w; } } return 1;
  },
};
