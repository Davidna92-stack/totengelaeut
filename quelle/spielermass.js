'use strict';
/* Davids Maß (29.12.2026). Alle Kleider und Rüstungen sind auf die schmale Schneiderpuppe genäht (Oberarm 30 cm, Brust 97 cm). David misst 1,85 m, 105 kg und 48 cm Oberarm.
   Nur für ihn wird ein Satz beim Anziehen geweitet; Leute, die denselben Satz tragen, behalten ihn, wie er ist. Das Bild (Farbe, Relief) bleibt unberührt.
   Verfahren: Je Knochen gibt es eine Tafel mit Querschnitten entlang des Knochens, erst Puppe, dann David (gerechnet von h_koerper/masstafel.py aus den Netzen). Jede Ecke wird in ihrem
   Querschnitt vom alten auf den neuen Umriss nach außen geschoben. Was auf dem Körper lag, liegt wieder darauf; die Dicke des Stoffes oder Blechs bleibt fast ganz (Feld ENG).
   Gemischt wird nach den Knochengewichten der Ecke, deshalb reißt nichts. Kopf, Hals, Hände und Füße bleiben. Lädt vor kleid.js. */
const SPIELERMASS = {
  an: 1,
  /* wie viel der Luft über der Haut nach dem Weiten bleibt (1 = alles), und auf wie viele Meter das wirkt: Schulterstücke und Schöße weiter außen behalten ihre Form */
  ENG: { R: .80, A: .62, L: .78 }, WEIT: .040,
  /* Zentimeter. R: Höhe 0 bis 1,50 m in Schritten von 3 cm (halbe Breite, Mitte z, halbe Tiefe; unter 0,85 m der Umriss beider Beine, für Kutten und Röcke). A: ab 5 cm unter dem Schultergelenk alle 3 cm (Mitte quer, Mitte tief, halb quer, halb tief). L: ab 5 cm Höhe alle 4 cm (Mitte x, Mitte z, halb x, halb z) */
  R: '13,1.8,7.3,13.7,1.8,7.7 13,1.8,7.3,13.7,1.8,7.8 13,1.5,6.9,13.8,1.5,7.4 12.9,0.6,5.6,13.7,0.6,6.1 12.9,-0.1,4.6,13.9,-0.1,5.2 13.1,-0.7,4.1,14.2,-0.6,4.8 13.5,-1,4,14.7,-1,4.7 14.1,-1.3,4.2,15.3,-1.3,4.9 14.7,-1.6,4.5,16,-1.6,5.3 15.2,-1.9,4.9,16.6,-1.9,5.7 15.5,-2.2,5.3,17.1,-2.1,6.2 15.8,-2.4,5.6,17.4,-2.3,6.6 15.7,-2.4,5.8,17.4,-2.3,6.8 15.4,-2.1,5.9,17.2,-2.1,6.9 15,-1.7,5.9,16.9,-1.6,7 14.6,-1.2,5.9,16.6,-1.1,7.1 14.2,-0.5,6,16.6,-0.5,7.2 14,0.2,6.1,16.7,-0,7.5 13.9,0.8,6.3,16.9,0.4,7.8 14,1.3,6.6,17.4,0.8,8.3 14.3,1.8,7.2,18,1.2,8.9 14.7,2.2,7.6,18.5,1.5,9.5 15.1,2.6,8,19.1,1.7,10 15.4,2.9,8.2,19.6,1.9,10.4 15.7,3.1,8.2,20,1.9,10.6 15.8,3.2,8.3,20.3,1.9,10.8 15.9,3.2,8.4,20.6,1.8,11 15.9,3.1,8.4,20.7,1.7,11.1 15.6,2.8,9.1,20.4,1.2,12 15.3,2.7,9.6,20.4,0.5,13.1 15.3,3,10.1,20.2,-0.1,13.5 15.4,3.7,10.4,19.8,-0.7,13.6 15.3,4.4,10.3,19.2,-0.9,13.3 15.1,5,9.9,18.4,-0.7,12.9 14.8,5.4,9.5,17.8,0.1,12.7 14.4,5.5,9.2,17.6,1,12.6 14.1,5.4,9.1,17.6,1.5,12.5 13.7,5.2,9.2,17.4,1.5,12.7 13.5,5,9.4,17.1,1.3,13 13.6,4.8,9.8,17.1,1,13.3 14.3,4.5,10.2,17.6,0.7,13.6 15.5,4.3,10.7,18.6,0.3,13.8 16.6,4.2,11.1,19.7,-0.1,13.9 17.3,4.3,11.5,20.2,-0.4,14 17.3,4.2,11.7,20.1,-0.6,14.1 17.2,3.9,11.4,19.9,-1.1,13.9 17.4,3.3,10.5,19.9,-1.7,13.2 17.6,2.6,9,19.5,-2,11.7 17.6,2.4,7.2,18.6,-1.3,9.3 17.3,2.4,6.2,17.7,0.3,7.4 17.3,2.4,6.2,17.3,2.4,6.2',
  A: '0.7,0.6,4.6,6.4,3.1,-1.8,6,10.3 0.2,-0.2,4.7,5.5,3.1,-2.4,5.9,9.3 -0.3,-0.4,4.7,5,3,-2.7,5.9,8.3 -0.4,-0.2,4.6,4.9,3,-2.7,6,7.9 -0.4,0.2,4.5,4.9,2.9,-2.5,6.1,7.8 -0.3,0.6,4.3,4.7,2.5,-2.1,6.1,7.3 -0.3,0.8,4.1,4.2,2.1,-1.6,5.9,6.6 -0.3,0.9,4,3.8,1.7,-1.2,5.6,6 -0.3,0.7,4,3.7,1.4,-0.6,5.4,5.8 -0.3,0.4,3.9,3.7,1.1,-0.3,5.4,5.7 -0.3,0.2,3.7,3.6,0.9,-0.2,5.3,5.6 -0.3,-0,3.3,3.3,0.7,-0.2,5.1,5.3 -0.2,-0.1,2.9,3.1,0.5,-0.2,4.7,4.9 -0,-0.1,2.5,2.8,0.3,-0.3,3.9,4.3 0.1,-0,2.2,2.6,0.2,-0.2,2.7,3.3 0.2,0.1,2,2.5,0.2,0.1,2,2.6',
  L: '9.8,1.8,3.3,7.3,9.8,1.8,3.3,7.3 9.9,0.6,3,5.6,9.9,0.6,3,5.6 10.1,-0.4,2.8,4.3,10.3,-0.5,3,4.5 10.3,-0.9,3.1,3.9,10.6,-1,3.4,4.3 10.3,-1.3,3.7,4.2,10.9,-1.4,4.3,4.7 10.4,-1.7,4.5,4.7,11.2,-1.8,5.3,5.5 10.4,-2.1,5.1,5.2,11.3,-2,6,6.1 10.4,-2.4,5.4,5.6,11.2,-2,6.2,6.4 10.3,-2.4,5.3,5.9,11,-1.6,6,6.3 10,-1.9,5.1,5.9,10.9,-0.9,6,6.4 9.5,-1.2,5.1,5.9,10.6,-0.3,6.2,6.7 8.8,-0.3,5.3,6,10.2,0.2,6.6,7.1 8.3,0.6,5.7,6.2,10,0.5,7.1,7.6 7.9,1.3,6.1,6.6,10,0.7,7.6,8.3 7.7,1.9,6.7,7.3,10.2,0.8,8.2,9 7.6,2.5,7.3,7.9,10.4,1,8.9,9.5 7.7,2.9,7.8,8.2,10.7,1.3,9.5,9.9 7.7,3.1,8,8.3,10.9,1.5,9.8,10.1 7.7,3.2,8.1,8.3,10.9,1.8,9.9,10.1 7.7,3.1,8.2,8.4,10.9,1.9,10,10.2',
  /* Tafeln einmal in feine Raster umrechnen: je 2 mm acht Werte in Metern: Mitte alt (2), 1/halb alt (2), Mitte neu (2), 1/halb neu (2) */
  raster() {
    if (this.F) return this.F; const lies = (t, von, schritt, bis, k3) => { const Z = t.split(' ').map(z => z.split(',').map(v => v / 100)), n = Math.round(bis * 500) + 1, o = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const q = Math.min(Math.max((i / 500 - von) / schritt, 0), Z.length - 1), a = Math.min(q | 0, Z.length - 2), f = q - a, A = Z[a], B = Z[a + 1], w = j => A[j] + (B[j] - A[j]) * f, k = i * 8; if (k3) { o[k + 1] = w(1); o[k + 2] = 1 / w(0); o[k + 3] = 1 / w(2); o[k + 5] = w(4); o[k + 6] = 1 / w(3); o[k + 7] = 1 / w(5); } else for (let j = 0; j < 8; j++) o[k + j] = j & 2 ? 1 / w(j) : w(j); } return o; };
    return this.F = { R: lies(this.R, 0, .03, 1.50, 1), A: lies(this.A, .05, .03, .54), L: lies(this.L, .05, .04, .92) };
  },
  /* Der Satz für David: {P, N}. P im selben Format wie in der Datei, wird am Satz gemerkt (60 bis 160 kB, verschwindet mit ihm) */
  fuer(s) { if (!this.gilt(s)) return s; if (!s.dm) for (const _ of this.schritte(s, 1e9)); return s.dm || s; },
  gilt(s) { return this.an && s && s.eig && s.P && !s.koerper && s.name !== 'qdavn'; },
  /* dasselbe in Scheiben, damit beim Laden kein Bild hängt. Die erste ist klein (da ist der Code noch kalt), jede weitere größer, höchstens 2400 Ecken */
  *schritte(s, st = 400) {
    if (!this.gilt(s) || s.dm) return;
    const { R, A, L } = this.raster(), n = s.n, P = s.P, B = s.B, W = s.W, K = s.R, f = s.s / 32767, g = 1 / f, Q = new Int16Array(P), N = s.N ? new Int8Array(s.N) : null, D = this.WEIT, eR = (1 - this.ENG.R) * D, eA = (1 - this.ENG.A) * D, eL = (1 - this.ENG.L) * D, S = Math.sin(.42), C = Math.cos(.42), SX = .176, SY = 1.423;
    const grenz = v => v > 32767 ? 32767 : v < -32768 ? -32768 : Math.round(v); let halt = st, u0 = 0, v0 = 0; const wurzel = Math.sqrt;      /* Ergebnis der Verschiebung im Querschnitt */
    const quer = (T, m, q, u, v, e) => {
      const o = (q > 0 ? q < m ? q * 500 + .5 | 0 : m * 500 | 0 : 0) << 3, x = u - T[o], y = v - T[o + 1], a = x * T[o + 2], b = y * T[o + 3], c = x * T[o + 6], d = y * T[o + 7], r0 = wurzel(a * a + b * b); let F = 1;
      if (r0 > 1e-4) { F = r0 / wurzel(c * c + d * d); if (r0 > 1) { const r = wurzel(x * x + y * y), g0 = 1 / r0, l = r * (1 - g0); F = F * g0 + (1 - g0) * (1 - e / (l + D)); } }      /* außerhalb der Haut: neuer Umriss + Abstand, der Abstand wird bis WEIT etwas enger */
      u0 = T[o + 4] + x * F - u; v0 = T[o + 5] + y * F - v;
    }, mR = 1.50, mA = .54, mL = .92;
    for (let i = 0; i < n; i++) {
      if (i === halt) { yield i; if (s.dm || s.weg) return; st = Math.min(st * 1.7, 2400) | 0; halt = i + st; }
      const i3 = i * 3, i4 = i * 4, x = P[i3] * f, y = P[i3 + 1] * f + .92, z = P[i3 + 2] * f; let r = 0, a = 0, a2 = 0, l = 0, l2 = 0, su = 0;
      if (K[i]) r = su = 1; else for (let j = 0; j < 4; j++) { const w = W[i4 + j]; if (!w) continue; const b = B[i4 + j]; su += w; if (b < 3) r += w; else if (b < 4) ; else if (b < 7 || b > 26 && b < 30) a += w; else if (b < 10 || b > 29) a2 += w; else if (b < 13) l += w; else if (b < 16) l2 += w; }
      if (!su) continue; const k = 1 / su; let dx = 0, dy = 0, dz = 0, ny = 0;
      if (r) { quer(R, mR, y, x, z, eR); const q = r * k; dx += u0 * q; dz += v0 * q; if (N && (y > 1.34 || y > .82 && y < 1.03)) { const a0 = u0, b0 = v0; quer(R, mR, y + .016, x, z, eR); ny += ((u0 - a0) * N[i3] + (v0 - b0) * N[i3 + 2]) * q * 62.5; } }
      if (a || a2) for (let t = 0; t < 2; t++) { const w = (t ? a2 : a) * k; if (!w) continue; const sg = t ? -1 : 1, X = x * sg - SX, Y = y - SY, u = X * S - Y * C, q = X * C + Y * S; quer(A, mA, u, q, z, eA); dx += u0 * C * sg * w; dy += u0 * S * w; dz += v0 * w; }
      if (l || l2) for (let t = 0; t < 2; t++) { const w = (t ? l2 : l) * k; if (!w) continue; const sg = t ? -1 : 1; quer(L, mL, y, x * sg, z, eL); dx += u0 * sg * w; dz += v0 * w; }
      Q[i3] = grenz((x + dx) * g); Q[i3 + 1] = grenz((y + dy - .92) * g); Q[i3 + 2] = grenz((z + dz) * g);
      if (ny) { const a0 = N[i3], b0 = N[i3 + 1] - ny, c0 = N[i3 + 2], h = 127 / (Math.sqrt(a0 * a0 + b0 * b0 + c0 * c0) || 1); N[i3] = a0 * h; N[i3 + 1] = b0 * h; N[i3 + 2] = c0 * h; }
    }
    s.dm = { P: Q, N };
  },
};
if (typeof window !== 'undefined') window.SPIELERMASS = SPIELERMASS;
