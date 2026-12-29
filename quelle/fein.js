'use strict';
/* Feines Skelett: 72 statt 33 Knochen für alle, die nahe stehen. Jeder Finger hat drei Glieder und bewegt sich allein, der Daumen auch; dazu Schlüsselbeine, Verdrehung in Ober- und Unterarm, Zehen und Halsansatz.
   Nichts wird neu gebacken: Beim Ankleiden rechnet haut() die Gewichte jedes Punktes aus seiner Lage in der Ruhehaltung um, einmal je Kleid. reihen() bewegt die neuen Knochen, höchstens acht Leute bis 13 m; alle anderen bekommen die alten Werte kopiert.
   Knochen: 0 bis 32 wie bisher; 33 + Hand * 15 + Finger * 3 + Glied (Zeige-, Mittel-, Ring-, kleiner Finger, Daumen; links zuerst); 63/64 Schlüsselbein; 65/66 Drehung im Unterarm; 67/68 im Oberarm; 69/70 Zehen; 71 Halsansatz.
   Lädt nach haende.js und kleid.js. */
const Fein = {
  an: 1, N: 72, LEN: 864, WEIT: 13, ZAHL: 8, SCH: 63, UT: 65, OT: 67, ZE: 69, HB: 71,
  /* Fingerlinien im Raum des linken Handknochens (Finger nach unten, Daumen nach vorn, Handfläche nach -x): Grundgelenk, Mittelgelenk, Endgelenk, Spitze; beim Daumen Sattelgelenk zuerst */
  LINIE: {
    neu: [[[-.008, -.086, .030], [-.0155, -.124, .0365], [-.0225, -.146, .038], [-.031, -.168, .039]], [[-.0065, -.088, .008], [-.0125, -.131, .013], [-.024, -.157, .0145], [-.036, -.182, .016]], [[-.007, -.084, -.013], [-.0125, -.123, -.010], [-.0235, -.147, -.008], [-.034, -.168, -.007]], [[-.012, -.076, -.031], [-.0225, -.105, -.031], [-.030, -.122, -.030], [-.040, -.143, -.028]], [[-.010, -.024, .030], [-.028, -.050, .043], [-.0445, -.068, .0535], [-.060, -.092, .063]]],
    alt: [[[0, -.098, .024], [-.003, -.133, .029], [-.008, -.152, .0325], [-.016, -.177, .035]], [[.001, -.1015, 0], [-.001, -.140, -.003], [-.006, -.162, -.0055], [-.011, -.187, -.007]], [[.001, -.096, -.0205], [0, -.132, -.029], [-.004, -.152, -.033], [-.009, -.175, -.036]], [[-.002, -.085, -.0393], [-.009, -.112, -.050], [-.012, -.128, -.054], [-.014, -.145, -.056]], [[-.0147, -.0354, .0232], [-.0238, -.0543, .0419], [-.0388, -.0844, .0601], [-.049, -.1044, .0702]]],
  },

  /* ---------- Gewichte umrechnen ---------- */
  I8: new Int32Array(24), W8: new Float32Array(24),
  haut(b, bd, art = 'neu', von = 0) {
    const L = this.LINIE[art], sk = b.sk, v = b.v, n = v.length / 13, I = this.I8, W = this.W8, iH = [invA(bd[6]), invA(bd[9])], iU = [invA(bd[5]), invA(bd[8])], iO = [invA(bd[4]), invA(bd[7])], iF = [invA(bd[12]), invA(bd[15])], ly = bd[2][10]; let m = 0; const zu = (i, w) => { if (w < .003) return; for (let q = 0; q < m; q++) if (I[q] === i) { W[q] += w; return; } I[m] = i; W[m++] = w; }, p = [0, 0, 0], lage = (M, x, y, z) => { p[0] = M[0] * x + M[3] * y + M[6] * z + M[9]; p[1] = M[1] * x + M[4] * y + M[7] * z + M[10]; p[2] = M[2] * x + M[5] * y + M[8] * z + M[11]; };
    /* Richtung und Länge jedes Glieds */ const D = L.map(f => [0, 1, 2].map(g => { const d = [0, 1, 2].map(c => f[g + 1][c] - f[g][c]), l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l, l]; }));
    for (let i = von; i < n; i++) {
      const o = i * 8, x = v[i * 13], y = v[i * 13 + 1], z = v[i * 13 + 2]; let su = 0, w2 = 0, w3 = 0, anders = 0; m = 0; for (let j = 0; j < 4; j++) { const w = sk[o + 4 + j]; if (w > 0) { su += w; const q = sk[o + j]; if (q === 2) w2 += w; else if (q === 3) w3 += w; } }
      const ha = [0, 0], fi = [0, 0], da = [0, 0]; for (let j = 0; j < 4; j++) {
        const w = sk[o + 4 + j], q = sk[o + j]; if (!(w > 0)) continue; if (q === 6 || q === 9) { ha[q === 9 ? 1 : 0] += w; anders = 1; } else if (q > 26 && q < 33) { const k = q > 29 ? 1 : 0; (q === 29 || q === 32 ? da : fi)[k] += w; anders = 1; }
        else if (q === 5 || q === 8) { const k = q === 8 ? 1 : 0; lage(iU[k], x, y, z); const u = smooth(.30, .94, -p[1] / L_FA); zu(q, w * (1 - u)); zu(this.UT + k, w * u); anders = 1; }
        else if (q === 4 || q === 7) { const k = q === 7 ? 1 : 0; lage(iO[k], x, y, z); const u = 1 - smooth(.08, .60, -p[1] / L_UA); zu(q, w * (1 - u)); zu(this.OT + k, w * u); anders = 1; }
        else if (q === 2) { const u = smooth(.055, .155, Math.abs(x)) * smooth(ly + .09, ly + .20, y) * .9; if (u > .01) { zu(this.SCH + (x > 0 ? 0 : 1), w * u); anders = 1; } w2 -= w * u; }
        else if (q === 12 || q === 15) { const k = q === 15 ? 1 : 0; lage(iF[k], x, y, z); const u = smooth(.074, .116, p[2]); zu(q, w * (1 - u)); zu(this.ZE + k, w * u); if (u > .01) anders = 1; } else if (q !== 3) zu(q, w);
      }
      /* Hals: ein Knochen dazwischen, dann knickt er nicht an einer Stelle */ if (w3 > .02 && w2 > .02) { const s = w2 + w3, r = w3 / s; zu(2, s * Math.max(0, 1 - 2 * r)); zu(this.HB, s * (1 - Math.abs(2 * r - 1))); zu(3, s * Math.max(0, 2 * r - 1)); anders = 1; } else { zu(2, w2); zu(3, w3); }
      for (let k = 0; k < 2; k++) {
        const h = ha[k] + fi[k] + da[k]; if (!h) continue; lage(iH[k], x, y, z); const px = k ? -p[0] : p[0], py = p[1], pz = p[2]; let best = -1, bd2 = 9, bt = 0;
        /* nächster Finger: Abstand zur Linie; Daumenballen und Fingerbeeren wissen schon, wohin sie gehören */ for (let f = 0; f < 5; f++) { if (f === 4 ? fi[k] > .2 * h : da[k] > .2 * h) continue; for (let g = 0; g < 3; g++) { const c = L[f][g], d = D[f][g], t = (px - c[0]) * d[0] + (py - c[1]) * d[1] + (pz - c[2]) * d[2], u = clamp(t, g ? 0 : -.02, g === 2 ? d[3] + .02 : d[3]), e = Math.hypot(px - c[0] - d[0] * u, py - c[1] - d[1] * u, pz - c[2] - d[2] * u); if (e < bd2 - 1e-5) { bd2 = e; best = f; } } }
        /* starre Platten auf dem Handrücken bleiben bei der Hand */ if (best < 0 || fi[k] + da[k] < .02 * h) { zu(k ? 9 : 6, h); continue; } const f = best, C = L[f], E = D[f], l = g => { const a = E[Math.max(0, g - 1)], q = E[g], dx = a[0] + q[0], dy = a[1] + q[1], dz = a[2] + q[2], r = 1 / Math.hypot(dx, dy, dz); return ((px - C[g][0]) * dx + (py - C[g][1]) * dy + (pz - C[g][2]) * dz) * r; };
        const eng = f === 4 ? [.017, .010, .008] : [.012, .0075, .006], gut = (f === 4 ? da[k] : fi[k]) > .5 * h ? 1 : 1 - smooth(.017, .027, bd2), a1 = smooth(-eng[0], eng[0], l(0)) * gut, a2 = Math.min(a1, smooth(-eng[1], eng[1], l(1))), a3 = Math.min(a2, smooth(-eng[2], eng[2], l(2))), B = 33 + k * 15 + f * 3; zu(k ? 9 : 6, h * (1 - a1)); zu(B, h * (a1 - a2)); zu(B + 1, h * (a2 - a3)); zu(B + 2, h * a3);
      }
      if (!anders) continue; /* die vier stärksten bleiben, die Summe auch */ let g = 0; for (let j = 0; j < 4; j++) { let t = -1; for (let q = 0; q < m; q++) if (W[q] > 0 && (t < 0 || W[q] > W[t])) t = q; if (t < 0) { sk[o + j] = 0; sk[o + 4 + j] = 0; continue; } sk[o + j] = I[t]; sk[o + 4 + j] = W[t]; g += W[t]; W[t] = 0; } const r = su / (g || 1); for (let j = 0; j < 4; j++) sk[o + 4 + j] *= r;
    } return this.gelenke(bd, art);
  },
  /* Drehpunkte und Achsen im Ruheraum des Körpers: je Glied Mitte und Beugeachse, am Grundgelenk dazu die Spreizachse. Rechts gespiegelt */
  gelenke(bd, art) {
    const fest = bd === bindD || bd === bindH, key = fest ? art + (bd === bindD ? 'D' : 'H') : 'x', K = this.GK || (this.GK = {}); if (fest && K[key]) return K[key]; const kr = (a, b) => { const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; return c.map(q => q / l); }, G = new Float32Array(2 * 5 * 3 * 9);
    for (let k = 0; k < 2; k++) for (let f = 0; f < 5; f++) for (let g = 0; g < 3; g++) { const C = this.LINIE[art][f], a = C[Math.max(0, g - (g ? 1 : 0))], c = C[g], e = C[g + 1], d = [0, 1, 2].map(i => e[i] - (g ? a[i] : c[i])), l = Math.hypot(...d), n = d.map(q => q / l), beuge = kr(n, f === 4 ? [-.42, .10, -.90] : [-1, 0, 0]), spr = kr(n, f === 4 ? [.25, 0, 1] : [0, 0, 1]), H = bd[k ? 9 : 6], s = k ? -1 : 1, P = A.pt(H, s * c[0], c[1], c[2]), ax = q => [s < 0 ? q[0] : q[0], s < 0 ? -q[1] : q[1], s < 0 ? -q[2] : q[2]], w = q => [H[0] * q[0] + H[3] * q[1] + H[6] * q[2], H[1] * q[0] + H[4] * q[1] + H[7] * q[2], H[2] * q[0] + H[5] * q[1] + H[8] * q[2]]; G.set([...P, ...w(ax(beuge)), ...w(ax(spr))], ((k * 5 + f) * 3 + g) * 9); }
    const ks = bd === bindD ? [.030, .255, .020] : [.030, .262, .020]; return K[key] = { G, ks: [1, -1].map(s => A.pt(bd[2], s * ks[0], ks[1], ks[2])), arm: [4, 7].map(i => [bd[i][9], bd[i][10], bd[i][11], bd[i][3], bd[i][4], bd[i][5]]), unt: [5, 8].map(i => [bd[i][9], bd[i][10], bd[i][11], bd[i][3], bd[i][4], bd[i][5]]), zeh: [12, 15].map(i => A.pt(bd[i], 0, -.052, .095)) };
  },

  /* ---------- Haltungen der Finger: je Finger Grundgelenk, Mittelgelenk, Endgelenk, Spreizung ---------- */
  H: (() => {
    const h = (a, b, c, s, d) => { const o = new Float32Array(20); for (let f = 0; f < 4; f++) { o[f * 4] = a[f]; o[f * 4 + 1] = b[f]; o[f * 4 + 2] = c[f]; o[f * 4 + 3] = s[f]; } for (let i = 0; i < 4; i++) o[16 + i] = d[i]; return o; };
    return {
      locker: h([.14, .20, .27, .34], [.24, .32, .38, .42], [.12, .16, .18, .20], [.05, .01, -.02, -.05], [.06, .10, .12, .04]),
      halb: h([.50, .58, .64, .70], [.70, .78, .82, .84], [.34, .38, .40, .42], [.02, 0, 0, -.02], [.25, .25, .30, 0]),
      faust: h([1.28, 1.36, 1.38, 1.36], [1.62, 1.66, 1.66, 1.58], [.92, .95, .95, .90], [0, 0, 0, 0], [.62, .55, .75, -.10]),
      flach: h([.02, .02, .03, .05], [.03, .03, .04, .06], [.01, .01, .02, .03], [.02, 0, 0, -.02], [0, .02, .02, .06]),
      auf: h([.16, .20, .22, .24], [.30, .34, .36, .38], [.10, .12, .14, .16], [.09, .02, -.05, -.12], [.05, .10, .15, .22]),
      spreiz: h([-.16, -.14, -.14, -.16], [.10, .08, .10, .14], [.05, .04, .05, .08], [.22, .05, -.13, -.30], [-.10, -.05, .02, .50]),
      kralle: h([-.10, -.06, -.06, -.04], [.96, 1.02, 1.02, .96], [.62, .66, .66, .62], [.16, .04, -.09, -.20], [.10, .25, .55, .35]),
      zeig: h([-.02, 1.05, 1.15, 1.20], [.04, 1.45, 1.52, 1.46], [.02, .80, .85, .82], [0, 0, 0, 0], [.55, .45, .60, -.06]),
      schwoer: h([-.02, 0, 1.15, 1.22], [.04, .04, 1.50, 1.46], [.02, .02, .85, .82], [.03, -.03, 0, 0], [.62, .50, .65, -.10]),
      schlaff: h([.30, .36, .42, .48], [.46, .54, .60, .62], [.24, .28, .30, .32], [.03, 0, -.02, -.05], [.12, .18, .22, .02]),
      loeffel: h([.62, .85, 1.05, 1.15], [.95, 1.15, 1.30, 1.30], [.35, .55, .70, .70], [0, 0, 0, 0], [.50, .30, .35, -.05]),
    };
  })(),
  LAEN: [[.040, .024, .024], [.045, .029, .027], [.041, .027, .024], [.031, .019, .024]],
  /* Griff um einen runden Stab: Jedes Glied legt sich an, bis es den Gegenstand berührt. r: Halbmesser in Metern */
  GR: new Map(), griff(r) { const k = Math.round(r * 1000); let o = this.GR.get(k); if (o) return o; o = new Float32Array(20); const R = Math.max(.006, r) + .0085; for (let f = 0; f < 4; f++) { const [a, b, c] = this.LAEN[f]; o[f * 4] = Math.min(1.50, Math.atan(.018 / R) + Math.atan(a / 2 / R)) - .10 + f * .02; o[f * 4 + 1] = Math.min(1.72, Math.atan(a / 2 / R) + Math.atan(b / 2 / R)); o[f * 4 + 2] = Math.min(1.15, (Math.atan(b / 2 / R) + Math.atan(c / 2 / R)) * .85); } const t = clamp((.040 - r) / .030, 0, 1); o[16] = .30 + .34 * t; o[17] = .20 + .34 * t; o[18] = .25 + .45 * t; o[19] = .10 - .20 * t; this.GR.set(k, o); return o; },
  /* Welches Gerät ist wie dick? */
  DICK: { w: .0155, zwei: .0175, stab: .019, t: .0165, becher: .034, loeffel: .006, seil: .013, laterne: .007 },
  /* Grenzen echter Finger: Grundgelenk, Mittelgelenk, Endgelenk, Spreizung; Daumen eigene */
  LIM: [-.35, 1.57, -.06, 1.90, -.06, 1.38, -.34, .30], LID: [-.35, .90, -.30, .95, -.25, 1.30, -.30, .75],

  /* Ziel für beide Hände: gibt zwei Haltungen zurück. Wer eine Hand selbst bestimmen will, setzt a.handL oder a.handR auf einen Namen aus H oder auf einen Halbmesser in Metern */
  Z: [null, null], wahl(q) { return typeof q === 'number' ? this.griff(q) : q === 'zaehl' ? this.zaehl(G.t % 4.4) : this.H[q] || this.H.locker; },
  /* Finger zu den kleinen Gesten aus leben.js: [linke Hand, rechte Hand] */
  LGS: { zeig: [0, 'zeig'], kreuz: [0, 'schwoer'], kratz: [0, 'halb'], gaehn: ['flach', 0], reib: ['flach', 'flach'], streck: ['faust', 'faust'] },
  /* an den Fingern abzählen: erst der Daumen, dann der Zeigefinger und so weiter */
  ZP: new Float32Array(20), zaehl(t) { const o = this.ZP, n = Math.floor(t / .68) + 1; for (let f = 0; f < 5; f++) { const Q = t > 0 && n > (f === 4 ? 0 : f + 1) ? this.H.flach : this.H.faust; for (let g = 0; g < 4; g++) o[f * 4 + g] = Q[f * 4 + g]; } return o; },
  /* Wer wartet und die Hand abgelegt hat, trommelt ab und zu: Die Finger fallen der Reihe nach, der kleine zuerst */
  trommelt(c, k, f) { const z = (c + k * 7.7) % 19; if (z > 2.4) return 0; const u = (z * 2.9 + f * .19) % 1; return u < .5 ? -Math.sin(u * TAU) * .34 * smooth(0, .3, z) * (1 - smooth(2, 2.4, z)) : 0; },
  ziel(a, act) {
    const H = this.H, D = this.DICK, L = a.look, Z = this.Z; let l = H.locker, r = H.locker; const wa = a.drawn === 1 && a.weapon, lang = (a.wlen || 0) > 1.02;
    if (act === 'dead' || act === 'knock' || act === 'sleep' || a.leiche || a.hp <= 0) l = r = H.schlaff; else if (L.zomb) l = r = H.kralle;
    else if (wa) { r = this.griff(/^w_staff/.test(a.weapon) ? D.stab : lang ? D.zwei : D.w); const u = a.zg ?? 1; if (u < .30) r = H.halb; l = (lang || a.kst === 0) && a.zw2 > .5 ? this.griff(lang ? D.zwei : D.w) : act === 'fight' || a.atk || a.swing ? H.halb : H.locker; }
    else if (a.tool) { r = this.griff(D.t); if (act === 'work' || a.tool[0] === 't') l = this.griff(D.t); } else if (a.drawn === 2) { l = this.griff(.016); r = act === 'bow' ? H.loeffel : H.halb; }
    else if (Nachschwung.GREIF[act]) l = r = this.griff(D.seil); else if (act === 'gebet' || act === 'beten' || act === 'segnet') l = r = H.flach; else if (act === 'hammer' || act === 'hackt' || act === 'nagelt' || act === 'brew' || act === 'fegen') { r = this.griff(D.t); l = H.halb; } else if (act === 'loeffel') { r = H.loeffel; l = this.griff(.045); } else if (act === 'drink') { r = this.griff(D.becher); l = H.locker; }
    else if (act === 'punch' || act === 'punch2' || act === 'fight' || act === 'block') l = r = H.faust; else if (act === 'cast' || act === 'mage' || act === 'ruf' || act === 'wort') { r = act === 'mage' ? H.halb : H.spreiz; l = act === 'cast' ? H.kralle : H.halb; } else if (act === 'krampf' || act === 'sitzkrampf' || act === 'claw' || act === 'frisst') l = r = H.kralle;
    else if (act === 'run' || act === 'frun' || act === 'roll') l = r = H.halb; else if (act === 'fold') l = r = H.halb; else if (act === 'wurf' || act === 'jump' && (a.vy || 0) < -5.5) l = r = H.spreiz; else if ((act === 'sit' || act === 'ground') && a.szk > .4 && a.szq && a.szq.H) l = r = H.auf; else if (a.lgs) { const g = this.LGS[a.lgs.k]; if (a.lgs.k === 'zahl') l = this.zaehl(a.lgs.t - .55); else if (g) { if (g[0]) l = H[g[0]]; if (g[1]) r = H[g[1]]; } }
    const n = a.ns; if (n && n.sw > .35 && n.sa === 'knauf') l = this.griff(.021); else if (n && n.sw > .35 && n.sa) { const w = n.sa === 'guertel' ? H.auf : H.halb; if (n.sa !== 'guertel' || n.wes.bein > 0) l = w; if (n.sa !== 'guertel' || n.wes.bein < 0) r = w; } if (a.hitT > .12 && !wa && a.hp > 0) l = H.spreiz; if (a.handL !== undefined && a.handL !== null) l = this.wahl(a.handL); if (a.handR !== undefined && a.handR !== null) r = this.wahl(a.handR); Z[0] = l; Z[1] = r; return Z;
  },
  /* jeder Finger an seiner eigenen Feder: der kleine träge, der Zeigefinger flink. Schwung der Hand, Schwere und kleine Unruhe kommen dazu */
  FW: [17, 15.5, 14, 12.5, 15],
  finger(a, M, act, c, dt, S) {
    const h = a.fh || (a.fh = { q: new Float32Array(40), v: new Float32Array(40), ok: 0, n: Bew.zahl(a) }), Z = this.ziel(a, act), t = Math.min(dt, .1), red = a.speaking || a.isP && G.heroSpeaks && G.mode === 'talk' ? 1 : 0, ns = a.ns && a.ns.nah ? a.ns.d : null, tot = a.hp <= 0 || act === 'sleep';
    for (let k = 0; k < 2; k++) {
      const P = Z[k], m = M[k ? 9 : 6], s = k ? -1 : 1, fest = P === this.H.locker || P === this.H.auf || P === this.H.schlaff ? 0 : P === this.H.halb ? .5 : 1, frei = 1 - fest; /* Handfläche nach unten: Die Finger hängen; nach oben: sie legen sich zurück */ const sch = clamp(m[1] * s / S, -1, 1) * .26 * frei, zug = ns ? ns[Nachschwung.FI + k] : 0;
      for (let f = 0; f < 5; f++) {
        const w = this.FW[f] * (fest > .6 ? 1.25 : 1), C = Nachschwung.feder(w, .62, t), u = h.n + f * 2.1 + k * 5.3, zk = a.zuck ? this.zuckt(a.zuck, k, f) : P === this.H.auf && f < 4 && !tot && a.wes && a.wes.tromm ? this.trommelt(c + h.n, k, f) : 0, un = tot ? 0 : (red ? .16 : .045) * frei * (Math.sin(c * (red ? 2.1 : .47) + u) + Math.sin(c * (red ? 1.23 : .29) + u * 1.7)) * .5, an = f < 4 ? sch * (.7 + f * .12) + zug * (.8 + f * .15) + un + zk : (sch + zug) * .25 + un * .5, L = f < 4 ? this.LIM : this.LID;
        for (let g = 0; g < 4; g++) { const i = k * 20 + f * 4 + g, z = clamp(P[f * 4 + g] + (g === 3 ? 0 : an * (g === 0 ? .8 : g === 1 ? 1 : .5)), L[g * 2], L[g * 2 + 1]); if (!h.ok) { h.q[i] = z; h.v[i] = 0; continue; } const e = h.q[i] - z, v = h.v[i]; h.q[i] = clamp(z + C[0] * e + C[1] * v, L[g * 2], L[g * 2 + 1]); h.v[i] = C[2] * e + C[3] * v; }
      }
    } if (a.zuck && (a.zuck.t += dt) > 3.4) a.zuck = null; h.ok = 1; return h.q;
  },

  /* Erwachen: erst zuckt ein Finger, dann noch einer, dann schließt sich die Hand halb und öffnet sich wieder. a.zuck = { t: 0 } stößt es an */
  zuckt(z, k, f) { const t = z.t - k * .35, p = (a, b, w) => { const u = (t - a) / b; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * w : 0; }; return p(.15 + f * .06, .22, f === 0 ? .42 : f === 1 ? .18 : 0) + p(.75, .26, f === 1 ? .40 : f === 2 ? .30 : .08) + p(1.35 + f * .07, 1.5, .62); },
  /* ---------- Rechnen ---------- */
  T: new Float32Array(12), U: new Float32Array(12),
  dreh(o, cx, cy, cz, x, y, z, w) { const c = Math.cos(w), s = Math.sin(w), t = 1 - c; o[0] = t * x * x + c; o[1] = t * x * y - s * z; o[2] = t * x * z + s * y; o[4] = t * x * y + s * z; o[5] = t * y * y + c; o[6] = t * y * z - s * x; o[8] = t * x * z - s * y; o[9] = t * y * z + s * x; o[10] = t * z * z + c; o[3] = cx - (o[0] * cx + o[1] * cy + o[2] * cz); o[7] = cy - (o[4] * cx + o[5] * cy + o[6] * cz); o[11] = cz - (o[8] * cx + o[9] * cy + o[10] * cz); return o; },
  mal(R, a, B, O, o) { for (let r = 0; r < 12; r += 4) { const x = R[a + r], y = R[a + r + 1], z = R[a + r + 2], w = R[a + r + 3]; O[o + r] = x * B[0] + y * B[4] + z * B[8]; O[o + r + 1] = x * B[1] + y * B[5] + z * B[9]; O[o + r + 2] = x * B[2] + y * B[6] + z * B[10]; O[o + r + 3] = x * B[3] + y * B[7] + z * B[11] + w; } },
  /* ferne Leute: neue Knochen folgen den alten */
  grob(R) { const k = (n, v) => R.copyWithin(n * 12, v * 12, v * 12 + 12); for (let h = 0; h < 2; h++) { for (let f = 0; f < 4; f++) { const o = 33 + h * 15 + f * 3; k(o, 27 + h * 3); k(o + 1, 28 + h * 3); k(o + 2, 28 + h * 3); } const o = 45 + h * 15; k(o, h ? 9 : 6); k(o + 1, 29 + h * 3); k(o + 2, 29 + h * 3); k(this.SCH + h, 2); k(this.UT + h, h ? 8 : 5); k(this.OT + h, h ? 7 : 4); k(this.ZE + h, h ? 15 : 12); } this.hals(R); },
  hals(R) { const o = this.HB * 12; for (let i = 0; i < 12; i++) R[o + i] = (R[24 + i] + R[36 + i]) * .5; },
  /* die acht nächsten im letzten Bild geben die Grenze vor */
  L8: new Float32Array(8).fill(13), nr: -1, grenze: 13, dran(d) { if (this.nr !== G.dn) { this.nr = G.dn; this.grenze = Math.min(this.WEIT, this.L8[7] + .3); this.L8.fill(this.WEIT); } const L = this.L8; if (d < L[7]) { let i = 7; while (i > 0 && L[i - 1] > d) { L[i] = L[i - 1]; i--; } L[i] = d; } return d <= this.grenze; },
  reihen(a, R, M, K, S, act, c, dt) {
    const d = Math.hypot(a.x - G.cam.x, a.z - G.cam.z); if (!this.an || !this.dran(d) && !a.isP) { this.grob(R); if (a.fh) a.fh.ok = 0; return; } const T = this.T, q = this.finger(a, M, act, c, dt, S), Gg = K.G;
    for (let k = 0; k < 2; k++) {
      const hb = (k ? 9 : 6) * 12; for (let f = 0; f < 5; f++) { const j = (k * 5 + f) * 27, o = (33 + k * 15 + f * 3) * 12, i = k * 20 + f * 4; this.dreh(T, Gg[j], Gg[j + 1], Gg[j + 2], Gg[j + 6], Gg[j + 7], Gg[j + 8], q[i + 3]); this.mal(R, hb, T, R, o); for (let g = 0; g < 3; g++) { const e = j + g * 9; this.dreh(T, Gg[e], Gg[e + 1], Gg[e + 2], Gg[e + 3], Gg[e + 4], Gg[e + 5], q[i + g]); this.mal(R, g ? o + (g - 1) * 12 : o, T, R, o + g * 12); } }
      /* Unterarm: Die Drehung der Hand verteilt sich über die Länge */ const U = k ? 7 : 4, u = M[U + 1], h = M[U + 2], w = Math.atan2(-(h[0] * u[6] + h[1] * u[7] + h[2] * u[8]), h[0] * u[0] + h[1] * u[1] + h[2] * u[2]), e = K.unt[k]; this.dreh(T, e[0], e[1], e[2], e[3], e[4], e[5], clamp(w, -2.4, 2.4) * .55); this.mal(R, (U + 1) * 12, T, R, (this.UT + k) * 12);
      /* Oberarm: Oben an der Schulter dreht er kaum mit */ const v = this.eigendrehung(M[2], M[U]), g = K.arm[k]; this.dreh(T, g[0], g[1], g[2], g[3], g[4], g[5], -clamp(v, -2, 2) * .72); this.mal(R, U * 12, T, R, (this.OT + k) * 12);
      /* Schlüsselbein: hebt sich mit dem Arm und geht mit ihm nach vorn */ const b = a.sbK ? a.sbK[k] : 0, vr = a.sbV ? a.sbV[k] : 0, z = K.ks[k], s = k ? -1 : 1; this.dreh(T, z[0], z[1], z[2], 0, 0, 1, s * b); this.mal(R, 24, T, R, (this.SCH + k) * 12); if (Math.abs(vr) > .003) { this.dreh(T, z[0], z[1], z[2], 0, 1, 0, -s * vr); this.mal(R, (this.SCH + k) * 12, T, R, (this.SCH + k) * 12); }
      /* Zehen: bleiben flach, wenn die Ferse sich hebt */ const f0 = M[k ? 15 : 12], ne = Math.asin(clamp(f0[7] / S, -1, 1)), ze = K.zeh[k]; this.dreh(T, ze[0], ze[1], ze[2], 1, 0, 0, clamp(ne < 0 ? ne * .92 : 0, -.95, 0) * (a.gw ?? 1)); this.mal(R, (k ? 15 : 12) * 12, T, R, (this.ZE + k) * 12);
    } this.hals(R);
  },
  /* wie weit ist m um seine eigene Länge gedreht, verglichen mit der kürzesten Bewegung aus der hängenden Lage in der Brust b? */
  X: new Float32Array(12), eigendrehung(b, m) { const X = this.X; X.set(b); const l = 1 / Math.hypot(b[0], b[1], b[2]); Nachschwung.dreh(X, -b[3] * l, -b[4] * l, -b[5] * l, -m[3] * l, -m[4] * l, -m[5] * l); return Math.atan2(-(m[0] * X[6] + m[1] * X[7] + m[2] * X[8]), m[0] * X[0] + m[1] * X[1] + m[2] * X[2]); },
};
