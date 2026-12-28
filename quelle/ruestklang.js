'use strict';
/* Man hört, was David trägt: Platte klirrt bei jedem Schritt, Kette rasselt, Leder knarrt, Tuch raschelt. Welche Art es ist, steht im Kleid selbst (klang im Satz aus dem Atelier). Bewusst leise, unter dem Schritt. */
const Ruestklang = {
  T: { platte: ['kette', .115, .84], metall: ['kette', .115, .84], kette: ['kette', .13, 1.04], schuppe: ['kette', .10, 1.12], leder: ['leder', .10, 1], fell: ['leder', .075, .86], stoff: ['r_stoff', .035, 1.25], feder: ['r_stoff', .05, 1.4], knochen: ['leder', .08, 1.3] },
  art() { const p = G.p, i = p && p.eq && p.eq.a && IT[p.eq.a], s = i && i.L && i.L.foto && KLEID.S.get(i.L.foto); return s && s.klang || ''; },
  n: 0,
  tritt() {
    const p = G.p; if (!KLANG.bank || p.sneak || G.mode !== 'play' && G.mode !== 'cut') return; const k = this.T[this.art()]; if (!k || Math.random() < .12) return; const run = p.spd > 3; this.n++;
    KLANG.spiel(k[0], k[1] * (run ? 1.45 : 1) * (.8 + Math.random() * .4), { r: k[2] * (run ? 1.05 : 1), w: .12, wet: G.zone === 'world' ? .06 : .26 });
    if (this.art() === 'platte' && this.n % 3 === 0) KLANG.spiel('klirr', .035 * (run ? 1.5 : 1), { r: .62, w: .15, lp: 5200, at: .04 });
  },
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); const p = G.p; if (p && p.stepS && !p.stepS.rk) { const s0 = p.stepS, f = () => { s0(); Ruestklang.tritt(); }; f.rk = 1; f.bl = s0.bl; p.stepS = f; } }; }
