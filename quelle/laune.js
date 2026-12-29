'use strict';
/* Laune: Grundhaltung nach Gefühl, Gangart nach Alter und Laune, für alle Leute auf einmal (Animations-GDD, Abschnitt 1). Niemand wird einzeln eingetragen.
   Woher: was jemand über David weiß (merkzettel.js), Wetter und Kälte, Uhrzeit, Wunden, Schenke, Stand und Alter, dazu bei jedem Vierten ein eigener Zug (schüchtern, stolz, müde, froh).
   Die Laune legt sich weich über Stehen, Reden und Gehen und lässt alle anderen Bewegungen in Ruhe. Flummi-Schutz: Kein Kopf dreht oder nickt schneller, als ein Mensch es im Alltag tut.
   Laune.zeige = 'angst' erzwingt eine Laune zum Ansehen. Lädt nach merkzettel.js. */
const Laune = {
  an: 1, zeige: null, NAMEN: ['angst', 'zorn', 'stolz', 'muede', 'frier', 'froh', 'wund', 'alt', 'zech'],
  /* s Rumpf vor, h Kopf (plus: gesenkt), a Arme vor, u Unterarm beugen, z Arme ab vom Leib, k Knie weich, b breiter Stand, y tiefer, q Schultern hoch */
  ART: {
    angst: { s: .11, h: .11, a: -.05, u: -.22, z: -.04, k: .07, b: -.02, y: -.010, q: .5 }, zorn: { s: .05, h: -.04, a: -.03, u: -.16, z: .07, k: .02, b: .05, y: 0, q: .15 }, stolz: { s: -.07, h: -.05, a: .03, u: .02, z: .05, k: 0, b: .035, y: .004, q: 0 },
    muede: { s: .13, h: .15, a: -.02, u: .06, z: -.02, k: .07, b: 0, y: -.014, q: 0 }, frier: { s: .10, h: .10, a: 0, u: 0, z: 0, k: .05, b: -.03, y: -.008, q: .7, fold: 1 }, froh: { s: -.03, h: -.04, a: 0, u: -.05, z: .02, k: 0, b: .01, y: .004, q: 0 },
    wund: { s: .16, h: .08, a: 0, u: 0, z: 0, k: .10, b: 0, y: -.020, q: .2, hand: 1 }, alt: { s: .10, h: -.03, a: -.05, u: -.14, z: .01, k: .13, b: .015, y: -.022, q: 0 }, zech: { s: .03, h: .06, a: 0, u: 0, z: .04, k: .06, b: .06, y: -.010, q: 0 }
  },
  F: new Float32Array(JN), ARM: [J.lx, J.ly, J.lz, J.le, J.ax, J.ay, J.az, J.ae],
  TAT: { idle: 1, talk: .75, walk: 1, schau: .8, guard: .35 },
  /* eigener Zug: bei jedem Vierten, sonst nichts */
  zug(a) { if (a.lnZ !== undefined) return a.lnZ; const h = Klug.zahl(a.k || a.id || 'x') % 100, w = a.ns && a.ns.wes; return a.lnZ = w && w.alt ? 'alt' : /^q(pal|hae|mag)/.test(a.look && a.look.foto || '') ? h < 45 ? 'stolz' : null : h < 8 ? 'angst' : h < 14 ? 'stolz' : h < 21 ? 'muede' : h < 27 ? 'froh' : null; },
  wahl(a) {
    if (this.zeige) return this.zeige; if (a.isP) return a.hp < a.hpMax * .28 && !a.drawn && !G.fight ? 'wund' : null; const n = a.npc; if (!n || a.foe || a.szene) return null;
    if (a.hp > 0 && a.hp < a.hpMax * .4) return 'wund'; const s = typeof Merk !== 'undefined' ? Merk.stimmung(a) : null, nah = Math.hypot(a.x - G.p.x, a.z - G.p.z) < 9; if (nah && (s === 'angst' || s === 'zorn')) return s;
    const drau = a.zone === 'world' && !(a.spot && a.spot.in && a.arr); if (drau && (G.rain > .35 || G.time > 22.5 || G.time < 5) && (Klug.zahl(a.k) & 3) < 2 && !/^q(pal|soe|pel|win)/.test(a.look.foto || '')) return 'frier';
    if (/trink|sauf/.test(a.spot && a.spot.act || '') && (G.time > 20.5 || G.time < 3)) return 'zech'; if ((G.time > 21 || G.time < 6) && (Klug.zahl(a.k) & 7) < 5) return 'muede'; if (nah && s === 'froh' && a.speaking) return 'froh'; return this.zug(a);
  },
  leg(a, T, act, lw, run) {
    const c = a.clock || 0, S = a.ln || (a.ln = { c, u: -9, m: null, w: {}, hy: undefined }), dt = clamp(c - S.c, 0, .1); S.c = c; if (c - S.u > .7 || c < S.u) { S.u = c; S.m = this.wahl(a); }
    const f = (this.TAT[act] || 0) * (1 - (run || 0)) * (a.tool || a.wund || a.hold ? .4 : 1), W = S.w, e = 1 - Math.exp(-dt * 2.2); let summe = 0;
    for (const m of this.NAMEN) { const z = S.m === m ? f : 0; let w = W[m] || 0; if (!z && w < .004) { W[m] = 0; continue; } w += (z - w) * e; W[m] = w; summe += w; const q = this.ART[m], arm = a.drawn || a.lgs || act === 'guard' ? 0 : act === 'talk' ? w * .45 : w; T[J.sx] += q.s * w; T[J.hx] += (q.h - q.s * .55) * w; T[J.gk] += q.k * w; T[J.bk] += q.k * w; T[J.gx] -= q.k * .5 * w; T[J.bx] -= q.k * .5 * w; T[J.gz] += q.b * w; T[J.bz] += q.b * w; T[J.y] += q.y * w; if (a.ns && q.q) a.ns.sch = Math.max(a.ns.sch || 0, 0);
      if (arm && (q.a || q.u)) { for (const [X, E, Z] of [[J.lx, J.le, J.lz], [J.ax, J.ae, J.az]]) { T[X] += q.a * arm; T[E] += q.u * arm; T[Z] += q.z * arm; } }
      if (q.fold && arm && !a.speaking) { /* Arme eng um den Leib */ const F = this.F; F.fill(0); POSE.fold(F, c); for (const i of this.ARM) T[i] += (F[i] - T[i]) * Math.min(1, arm * (lw > .1 ? .85 : 1)); }
      if (m === 'frier') { const z = Math.sin(c * 41) * .010 + Math.sin(c * 33.7) * .008; T[J.sz] += z * w; T[J.hz] -= z * w; }
      else if (m === 'zech') { const u = Math.sin(c * .83 + S.m.length) + Math.sin(c * 1.31) * .5; T[J.rz] += u * .035 * w; T[J.sz] += Math.sin(c * .83 + 1.1) * .055 * w; T[J.hz] += Math.sin(c * .61) * .09 * w; }
      else if (m === 'angst') { T[J.hy] += Math.sin(c * .9) * .16 * smooth(.1, .8, Math.sin(c * .37)) * w; }
      else if (q.hand) { /* eine Hand auf der Wunde, das Bein darunter tritt kürzer */ T[J.ax] += (-.30 - T[J.ax]) * arm * .9; T[J.ae] += (-1.55 - T[J.ae]) * arm * .9; T[J.az] += (-.06 - T[J.az]) * arm * .9; T[J.ay] += (-.55 - T[J.ay]) * arm * .8; if (lw > .1) { const s = Math.max(0, -T[J.bx]); T[J.bx] += s * .35 * w; T[J.y] -= .018 * w * Math.max(0, Math.sin((a.ph || 0))); T[J.sz] += .045 * w; } }
    }
    if (W.froh > .02 && lw > .1) { T[J.lx] *= 1 + .22 * W.froh; T[J.ax] *= 1 + .22 * W.froh; T[J.y] += Math.abs(Math.sin(a.ph || 0)) * .010 * W.froh; } if (W.muede > .02 && lw > .1) { T[J.lx] *= 1 - .35 * W.muede; T[J.ax] *= 1 - .35 * W.muede; }
    /* Flummi-Schutz: höchstens 2,4 rad je Sekunde beim Drehen, 1,7 beim Nicken und Neigen */
    if (act === 'idle' || act === 'talk' || act === 'walk' || act === 'schau') { for (const [k, i, v] of [['hy', J.hy, 2.4], ['hx', J.hx, 1.7], ['hz', J.hz, 1.7]]) { const z = T[i], q = S[k]; if (q === undefined || dt <= 0 || dt > .09) { S[k] = z; continue; } T[i] = S[k] = q + clamp(z - q, -v * dt, v * dt); } } else S.hy = S.hx = S.hz = undefined;
    S.summe = summe;
  }
};
{ const v0 = Nachschwung.vor; Nachschwung.vor = function (a, T, act, sw, lw, run) { if (Laune.an && !sw && a.hp > 0 && a.look && !a.look.zomb && (a.npc || a.isP) && (!GLX.TROCKEN || Laune.zeige)) { const n = a.ns; if (!n || n.nah !== 0) Laune.leg(a, T, act, lw, run); } return v0.call(this, a, T, act, sw, lw, run); }; }
/* Wer Angst hat, hält die Hände vor dem Bauch fest */
{ const r0 = Nachschwung.ruhe; Nachschwung.ruhe = function (a, n, w, act, l, lw) { if (Laune.an && a.ln && a.ln.m === 'angst' && act === 'idle' && lw < .05 && l > .8 && !a.speaking && !a.szene) { if (n.sa !== 'vorn' && n.sw > .01) { n.sw = Math.max(0, n.sw - n.dt0 / .55); return n.sa; } n.sa = 'vorn'; n.sw = clamp((n.sw || 0) + n.dt0 / 1.1, 0, 1); return 'vorn'; } return r0.call(this, a, n, w, act, l, lw); }; }
