'use strict';
/* Haltung: Arme und Waffe gehören zusammen. Wohin die Klinge zeigt und wo die Hand sitzt, bestimmt hier ein Zielpunkt vor dem Körper; Schulter, Ellbogen und Handgelenk folgen.
   Dazu Ziehen und Wegstecken (die Hand greift wirklich an den Griff), Rolle, Sprung und Landung nach Aufnahmen. Lädt nach bewegung.js, bewdaten2.js und leben.js. */
const Halt = {
  /* ik() legt die Vorderseite des Glieds auf den Knick. Beim Knie stimmt das, beim Ellbogen liegt sie gegenüber: sonst wäre der Arm in sich verdreht */
  wende(M, U) { for (const q of [U, U + 1]) { const m = M[q]; m[0] = -m[0]; m[1] = -m[1]; m[2] = -m[2]; m[6] = -m[6]; m[7] = -m[7]; m[8] = -m[8]; } },
  /* Hand an Punkt G (Mitte der Faust), Waffe zeigt nach D. s: 1 links, -1 rechts. Gibt den Winkel der Waffe in der Hand zurück */
  griff(M, U, S, G, D, s, pole) {
    const B = M[2], cx = [B[0] / S, B[1] / S, B[2] / S], cz = [B[6] / S, B[7] / S, B[8] / S], H0 = [M[U][9], M[U][10], M[U][11]], q = [G[0] - H0[0], G[1] - H0[1], G[2] - H0[2]], quer = -s * (q[0] * cx[0] + q[1] * cx[1] + q[2] * cx[2]) / S, k = smooth(.06, .42, quer), v = smooth(.15, .50, (q[0] * cz[0] + q[1] * cz[1] + q[2] * cz[2]) / S), H = [0, 1, 2].map(i => H0[i] + (cx[i] * -s * .030 * k + cz[i] * (.045 * k + .014 * v)) * S);
    let E = [M[U + 1][9], M[U + 1][10], M[U + 1][11]]; for (let i = 0; i < 2; i++) { const f = [E[0] - G[0], E[1] - G[1], E[2] - G[2]], l = Math.hypot(...f) || 1, t = [G[0] + f[0] / l * .078 * S, G[1] + f[1] / l * .078 * S, G[2] + f[2] / l * .078 * S]; ik(M[U], M[U + 1], H, t, pole, L_UA * S, L_FA * S, S); E = [M[U + 1][9], M[U + 1][10], M[U + 1][11]]; }
    this.wende(M, U); const f = M[U + 1], Y = [f[3] / S, f[4] / S, f[5] / S], X = [f[0] / S, f[1] / S, f[2] / S]; let N = [Y[1] * D[2] - Y[2] * D[1], Y[2] * D[0] - Y[0] * D[2], Y[0] * D[1] - Y[1] * D[0]]; const l = Math.hypot(...N); if (l < .12) N = X; else N = N.map(v => v / l);
    const ta = Math.atan2((X[1] * N[2] - X[2] * N[1]) * Y[0] + (X[2] * N[0] - X[0] * N[2]) * Y[1] + (X[0] * N[1] - X[1] * N[0]) * Y[2], X[0] * N[0] + X[1] * N[1] + X[2] * N[2]), h = M[U + 2]; A.copy(h, f); A.tr(h, 0, -L_FA, 0); A.ry(h, ta); A.ry(f, ta * .55); A.ry(M[U], ta * .12);
    const ph = Math.acos(clamp(Y[0] * D[0] + Y[1] * D[1] + Y[2] * D[2], -1, 1)), wx = clamp(ph, 1.25, 2.45); A.rx(h, clamp(ph - wx, -.75, .75)); return wx;
  },
  /* Platz der weggesteckten Waffe: Großes auf dem Rücken mit dem Griff über der rechten Schulter, sonst links an der Hüfte */
  ablage(a, M, L, big, sch, ws) {
    const m = new Float32Array(big ? M[2] : M[0]); if (big) { const up = (a.wlen || 0) > 1.4; A.tr(m, up ? .10 : -.11, up ? .10 : .31, -.185); A.rz(m, up ? .42 : -2.65); A.rx(m, up ? -.05 : .06); A.tr(m, 0, up ? -.35 : -.10, 0); return m; }
    const rock = L.skirt === 'robe' ? .055 : L.skirt ? .040 : L.weste || L.cuir ? .018 : 0, lang = Math.max(0, (a.wlen || .7) - .62), breit = L.mensch ? .035 : 0; A.tr(m, (.172 + rock + breit) * (L.trunk ? 1.3 : 1) * (L.fem ? .92 : 1), .088 + lang * .10, .012 + lang * .12); A.rz(m, .13 + rock * 1.4 - lang * .12); A.rx(m, 3.40 + lang * .85 + Math.sin((a.gp || 0) * TAU) * .10 * (a.lw || 0) + ws * .7); A.rz(m, ws * .5); if (sch) { A.ry(m, Math.PI / 2); A.tr(m, 0, -.085, 0); } return m;
  },
  /* Grundhaltungen im Raum der Brust: Faust x y z, Klinge x y z. 0 Anfänger (beide Hände), 1 Kämpfer, 2 Meister, 3 Zweihand; 4 im Lauf: Arm gestreckt nach hinten, die Klinge zieht nach; 5 Großes im Lauf: liegt auf der rechten Schulter; 6 im Gehen ohne Gegner: tief vor dem Bein; 7 Großes im Gehen: ebenso über der Schulter */
  ST: [[-.045, -.10, .37, -.20, .93, .30], [-.20, -.08, .33, .05, .86, .50], [-.23, -.15, .29, .14, .64, .75], [-.055, -.09, .37, -.30, .90, .30], [-.340, -.455, -.150, -.18, -.40, -.90], [-.115, -.205, .215, -.20, .64, -.74], [-.300, -.470, .100, -.10, -.42, .90], [-.125, -.215, .200, -.18, .72, -.67]],
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ein: v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; },
  FREI: { fight: 1, walk: 1, run: 1, frun: 1, idle: 1, talk: 1, jump: 1, dash: 1, mage: 0 },
  /* Gibt die Lage der Waffe in der Hand zurück, oder null, solange sie noch steckt */
  waffe(a, M, P, S, o) {
    const { act, sw, dt, big, L, run, lw, ph, c, ws } = o, h = Math.min(dt, .05), an = a.drawn === 1; if (a.zg === undefined || G.t - (a.zgT || -9) > .6) a.zg = an ? 1 : 0; a.zgT = G.t; if (sw || act === 'roll') a.zg = an ? 1 : 0; else a.zg = an ? Math.min(1, a.zg + h / .44) : Math.max(0, a.zg - h / .58); const u = a.zg; if (u <= 0) { a.fuw = 0; return null; }
    const B = M[2], K = M[0], C = (x, y, z) => A.pt(B, x, y, z), R = (m, x, y, z) => this.ein([m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z]), frei = this.FREI[act] && !sw ? 1 : 0; a.fuw = lerp(a.fuw || 0, frei, 1 - Math.exp(-h * (frei ? 9 : 24)));
    /* nur wer bewegliche Finger hat, greift mit beiden Händen zu */ const fin = L.mensch || L.david, k = big ? 3 : clamp(a.kst ?? 1, fin ? 0 : 1, 2), s = this.ST[k], z = this.ST[big ? 5 : 4], q = this.ST[big ? 7 : 6], r = clamp(run * lw, 0, 1), sn = Math.sin(ph * TAU), at = Math.sin(c * 1.9) * .006; /* locker: unterwegs, aber niemand greift an */ a.lok = lerp(a.lok || 0, lw > .4 && !sw && !(a.isP ? G.fight || G.focus && G.focus.foe : a.foe || a.st === 'chase') ? 1 : 0, 1 - Math.exp(-h * 4)); const lo = a.lok * (1 - r), bo = (big ? 0 : 1) * (4 * r * (1 - r) + 2.2 * lo * (1 - lo)) * .9, w = i => { const v = s[i] + (q[i] - s[i]) * lo; return v + (z[i] - v) * r; }, G0 = C(w(0) - bo * .06, w(1) + at + lw * sn * .012 + r * Math.abs(sn) * .02, w(2) + r * sn * (big ? .015 : .085) + lo * sn * .05), D0 = R(B, w(3) + Math.sin(c * 1.1) * .03 - bo, w(4) + r * sn * .05, w(5)); let g = G0, d = D0, wA = a.fuw;
    if (u < 1) {
      const m = this.ablage(a, M, L, big, !big && Mesh['s' + a.weapon], ws), gs = [m[9], m[10], m[11]], ds = this.ein([m[3], m[4], m[5]]), hinten = big && (a.wlen || 0) <= 1.4, pB = hinten ? C(-.27, .50, .03) : A.pt(K, -.06, .34, .38), dB = hinten ? R(B, .10, -.50, -.86) : R(K, .52, -.52, -.62), dI = hinten ? R(B, -.10, .95, -.20) : R(B, .30, .05, .95);
      if (u < .36) { g = gs; d = ds; wA = smooth(0, .30, u); } else if (u < .68) { const t = smooth(.36, .68, u); g = this.mix(gs, pB, t); d = this.ein(this.mix(ds, dB, t)); wA = 1; } else { const t = smooth(.68, 1, u), e = 1 - t; g = this.mix(pB, G0, t); d = this.ein([0, 1, 2].map(i => dB[i] * e * e + dI[i] * 2 * t * e + D0[i] * t * t)); wA = 1; }
    }
    const m = new Float32Array(M[9]); A.tr(m, .004, -.078, .008); A.rx(m, P[J.wx]); A.rz(m, P[J.wz]); if (wA > .01) {
      const g0 = [m[9], m[10], m[11]], d0 = this.ein([m[3], m[4], m[5]]), oben = u < .68 && big, wx = this.griff(M, 7, S, this.mix(g0, g, wA), this.ein(this.mix(d0, d, wA)), -1, R(B, -.55, oben ? .55 : -.80, -.25)); A.copy(m, M[9]); A.tr(m, .004, -.078, .008); A.rx(m, wx); }
    /* zweite Hand am Griff */ if ((big || k === 0) && u > .75) { const w2 = (sw ? 1 : (1 - r) * (1 - smooth(.15, .6, a.lok || 0))) * smooth(.78, 1, u); a.zw2 = lerp(a.zw2 ?? w2, w2, 1 - Math.exp(-h * 14)); if (a.zw2 > .02) { const t = A.pt(m, 0, a.weapon === 'w_staff' ? -.28 : -.165, 0), p0 = A.pt(M[6], 0, -.078, 0), D = this.ein([m[3], m[4], m[5]]), q = this.mix(p0, t, a.zw2), H = M[4], l = Math.hypot(q[0] - H[9], q[1] - H[10], q[2] - H[11]) / S; if (l < .74) this.griff(M, 4, S, q, D, 1, R(B, .62, -.74, -.12)); } } else a.zw2 = 0;
    return u > .36 ? m : null;
  },
  /* Oberkörper dreht beim Ziehen mit */
  zug(a, T) { const u = a.zg; if (!(u > 0 && u < 1)) return; const w = Math.sin(clamp(u / .8, 0, 1) * Math.PI); T[J.sy] += .30 * w; T[J.sx] += .10 * w; T[J.hx] += .08 * w; T[J.hy] += .18 * w; },
  /* Rolle: der ganze Körper nach der Aufnahme eines Menschen, der hechtet, über die Schulter abrollt und im Laufen aufsteht */
  R: new Float32Array(40),
  rolle(a, T, u) { const o = BEWD2.rolle; if (!o.b) Bew.auf(o); const R = Bew.nimm(o, clamp(u, 0, 1) * (o.n - 1), this.R, 0), z = a.rol || (a.rol = {}); T.fill(0); for (let k = 0; k < o.m; k++) { const j = o.j[k]; if (j >= 0) T[j] = R[k]; else z[o.k[k]] = R[k]; } const e = smooth(0, .10, u), f = smooth(.88, 1, u); z.ne = z.ne * e + (TAU + .12 - z.ne) * f; z.rr *= e * (1 - f); z.tw *= e * (1 - f); z.py = lerp(.86, z.py, e); z.py = lerp(z.py, .88, f); T[J.wx] = 1.6; const h = smooth(.04, .16, u) * (1 - smooth(.42, .56, u)); if (h > 0) { T[J.sx] += .42 * h; T[J.hx] += .45 * h; T[J.gx] -= .30 * h; T[J.bx] -= .95 * h; T[J.gk] += .75 * h; T[J.bk] += .45 * h; T[J.le] -= .30 * h; T[J.ae] -= .30 * h; z.py -= .20 * h; } },
  /* Weg der Rolle über die Zeit, damit die Füße beim Aufstehen nicht rutschen */
  rollTempo: u => u < .36 ? 1.42 : u < .66 ? .92 : .56,
  SP: [['lx', 'ax'], ['lz', 'az'], ['le', 'ae'], ['ly', 'ay'], ['gx', 'bx'], ['gz', 'bz'], ['gk', 'bk']], NEG: ['ry', 'sy', 'sz', 'hy', 'hz', 'pz'],
  spiegel(T) { for (const [a, b] of this.SP) { const q = T[J[a]]; T[J[a]] = T[J[b]]; T[J[b]] = q; } for (const k of this.NEG) T[J[k]] = -T[J[k]]; },
  Q: new Float32Array(JN),
  bild(o, x, sei) { if (!o.b) Bew.auf(o); const R = Bew.nimm(o, x, this.R, 0), Q = this.Q; Q.fill(0); for (let k = 0; k < o.m; k++) if (o.j[k] >= 0) Q[o.j[k]] = R[k]; if (sei < 0) this.spiegel(Q); return Q; },
  /* Faustkampf nach Aufnahmen eines Boxers: Deckung mit Fußarbeit, je drei verschiedene Schläge rechts und links */
  deck(a, T, c) { const o = BEWD2.deck; if (!o.b) Bew.auf(o); const R = Bew.nimm(o, c * 13 + Bew.zahl(a) * 7, this.R, 1); for (let k = 0; k < o.m; k++) if (o.j[k] >= 0) T[o.j[k]] = R[k]; },
  faust(a, T, act, u) { const L = act === 'punch2' ? BEWD2.faustl : BEWD2.faustr; if (!(u >= a.fsU)) a.fsN = (a.fsN ?? Bew.zahl(a)) + (Math.random() < .7 ? 1 : 2); a.fsU = u >= .97 ? undefined : u; const o = L[a.fsN % L.length]; if (!o.b) Bew.auf(o); const R = Bew.nimm(o, u < .43 ? u / .43 * 14 : 14 + (u - .43) / .57 * 18, this.R, 0); for (let k = 0; k < o.m; k++) if (o.j[k] >= 0) T[o.j[k]] = R[k];
    /* die Federung der Arme schluckt etwas Weg, deshalb streckt sich der Schlag früher und ganz */ const w = smooth(.28, .38, u) * (1 - smooth(.46, .60, u)), e = act === 'punch2' ? J.le : J.ae; T[e] += (-.10 - T[e]) * w * .8; T[J.sy] *= 1 + .25 * w; },
  FAUST: { punch: 1, punch2: 1 },
  /* Ausweichschritt: abstoßen, beide Füße in der Luft, tief landen. Die Haltung hängt davon ab, wohin es geht */
  schritt(a, T, u, c) {
    if (a.drawn === 1 && !a.weapon) this.deck(a, T, c); else POSE.fight(T, 0); const yr = a.yd ?? a.yaw, v = Math.hypot(a.vx || 0, a.vz || 0) || 1, s = ((a.vx || 0) * Math.cos(yr) - (a.vz || 0) * Math.sin(yr)) / v, f = ((a.vx || 0) * Math.sin(yr) + (a.vz || 0) * Math.cos(yr)) / v, S = Math.abs(s), B = Math.max(0, -f), lad = smooth(0, .08, u) * (1 - smooth(.12, .28, u)), fl = smooth(.10, .24, u) * (1 - smooth(.50, .66, u)), la = smooth(.52, .68, u) * (1 - smooth(.78, 1, u)), [p, q] = s > 0 ? ['g', 'b'] : ['b', 'g'], z = (j, w) => { T[J[j]] += w; };
    z('y', -.09 * lad + .05 * fl - .15 * la); z('rz', -s * (.24 * lad + .15 * fl - .10 * la)); z('sz', s * (.10 * fl)); z('sx', .10 * lad + .14 * fl + .16 * la + B * .12 * fl); z('rx', B * .10 * fl); z('hx', -.10 * (fl + la));
    z(p + 'z', S * (.08 * lad + .48 * fl + .26 * la)); z(p + 'x', -S * .22 * fl); z(p + 'k', S * .22 * fl + .32 * la); z(q + 'z', S * (.40 * lad + .22 * fl * (1 - smooth(.30, .48, u)))); z(q + 'x', -S * .30 * fl); z(q + 'k', S * .70 * fl + .40 * la);
    z('gx', -B * .28 * fl); z('gk', B * (.16 * lad + .50 * fl + .10 * la)); z('bx', B * (.24 * lad + .10 * fl + .18 * la)); z('bk', B * (.46 * fl + .10 * la)); if (!a.drawn) { z('lz', .34 * fl); z('az', .34 * fl); }
  },
  luft: u => smooth(.08, .20, u) * (1 - smooth(.52, .66, u)),
  /* Sprung: Aufnahme eines Laufsprungs oder eines Sprungs aus dem Stand; der Takt kommt aus der Fallgeschwindigkeit */
  flug(a, T) {
    let s = a.spr; if (!s || G.t - s.t > .25) { const lauf = (a.v || 0) > 2.2 || (a.spd || 0) > 2.2; s = a.spr = { o: lauf ? BEWD2.sprung : BEWD2.hopser, v0: Math.max(3, a.vy > 1 ? a.vy : 5.4), sei: ((a.gp || 0) % 1 + 1) % 1 < .5 ? 1 : -1, fall: !(a.vy > 1) }; } s.t = G.t; s.vy = a.vy || 0; const u = s.fall ? .52 + clamp(-s.vy / 13, 0, .36) : clamp((s.v0 - s.vy) / (2 * s.v0), 0, 1); const Q = this.bild(s.o, Math.min(u, .97) * (s.o.f - 1), s.sei), t = G.t, w = smooth(-6, -11, s.vy);
    for (let i = 0; i < JN; i++) T[i] = Q[i]; T[J.y] = 0; if (w > 0) { /* langer Fall: die Arme rudern */ T[J.lz] += w * (.7 + Math.sin(t * 11) * .25); T[J.az] += w * (.7 + Math.cos(t * 11) * .25); T[J.lx] -= w * .4; T[J.ax] -= w * .4; } if (a.drawn === 1 && a.weapon) T[J.wx] = 1.7;
  },
  /* Landung: die Beine federn, die Arme schwingen nach. Im Lauf nur kurz */
  landung(a, T, dt, act, sw) {
    const s = a.spr; if (!s || a.air || act === 'jump' || act === 'roll') return; if (s.l === undefined) { s.l = 0; s.k = clamp(-(s.vy || 0) / 6.5, .35, 1.25); if (a.near && s.k > .5 && a.isP) G.puff && G.zone === 'world' && G.puff(a.x, a.y + .06, a.z, 4, [.22, .19, .13], .7, { o: .22 }); } s.l += Math.min(dt, .05); const lauf = smooth(1, 3.5, a.v || 0), D = lerp(.46, .26, lauf); if (s.l > D || sw) { a.spr = null; return; } const u = s.l / D, Q = this.bild(s.o, s.o.f - 1 + u * (s.o.n - s.o.f), s.sei), w = smooth(0, .10, u) * (1 - smooth(.45, 1, u)) * lerp(1, .55, lauf) * Math.min(1, s.k);
    T[J.y] += (Math.min(0, Q[J.y]) * 1.35 * s.k - .02) * w; const ob = a.drawn ? 0 : 1; for (const k of ['sx', 'hx']) T[J[k]] += (Q[J[k]] - T[J[k]]) * w; if (ob) for (const k of ['lx', 'lz', 'le', 'ax', 'az', 'ae']) T[J[k]] += (Q[J[k]] - T[J[k]]) * w * .8; if (lauf < .3) for (const k of ['gx', 'gk', 'bx', 'bk', 'gz', 'bz']) T[J[k]] += (Q[J[k]] - T[J[k]]) * w;
  }
};
