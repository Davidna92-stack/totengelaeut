'use strict';
/* Verwundete: Wer schwer getroffen ist, hinkt, hält sich den Bauch und röchelt. Manche Tote kriechen weiter, wenn die Beine nicht mehr tragen.
   Dazu ferne Schreie in der Nacht und in den Verliesen. Lädt nach grauen.js und nach kampf.js. */
const Wund = {
  /* langsamer werden, ohne die Werte der ganzen Art zu ändern */
  lahm(a, k) { a.m = { ...a.m, sp: a.m.sp * k }; },
  treffer(a) {
    if (!a.mon || a.hp <= 0 || !a.m || a.m.boss || a.m.big) return; const h = a.hp / a.hpMax, mensch = a.rig === 'human', zomb = a.look && a.look.zomb;
    if (!a.wund && h < .36) { a.wund = 1; a.roe = rnd(.4, 1.2); this.lahm(a, mensch ? .74 : .82); }
    if (zomb && !a.kriech && h < .34 && a.kr0 === undefined) { a.kr0 = Math.random(); if (a.kr0 < .5) { a.kriech = 1; a.atk = null; a.stun = Math.max(a.stun || 0, .9); this.lahm(a, .52); KLANG.ort(KLANG.echt ? 'knochen' : 'stoss', a, .9, { r: .8 }); if (typeof Blut !== 'undefined') G.burst(a.x, a.y + .4, a.z, 16, [.16, .03, .03], 2.2, { gr: 6 }); } }
  },
  tick(dt) {
    if (G.mode !== 'play' || !G.nah) return; for (const a of G.nah) { if (!a.wund || a.hp <= 0 || a.st === 'dead') continue; a.roe -= dt; if (a.roe > 0) continue; const z = a.look && a.look.zomb, d = dist2(a, G.p); a.roe = z ? rnd(2.6, 5) : rnd(3.2, 6.5); if (d > 20 || a.rig !== 'human') continue; if (z) KLANG.ort('moan', a, .5, { r: rnd(.7, .85), wet: .3 }); else KLANG.ort(Math.random() < .6 && KLANG.echt ? 'hurt_m' : 'atem', a, .34, { r: rnd(.72, .84), wet: .2 }); }
  },
};
{ const h0 = window.hurt; window.hurt = (t, dmg, src, o) => { if (src && src.x !== undefined && src !== t) { const dx = t.x - src.x, dz = t.z - src.z, l = Math.hypot(dx, dz) || 1; /* Wer stirbt, sackt dort zusammen, wo er steht. Nur ein Wuchthieb wirft ihn noch einen Schritt zurück (vorher flog jeder zwei Meter aus seinem Blut, 28.12.) */ t.sto = [dx / l, dz / l, (o && o.heavy ? 1.7 : .8) + Math.min(.6, dmg / (t.hpMax || 100) * .6)]; } const r = h0(t, dmg, src, o); Wund.treffer(t); return r; }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Wund.tick(dt); }; }
/* Ein Schrei, weit weg. Und dann nichts mehr. */
if (typeof Schreck !== 'undefined') Schreck.arten.schrei = { wo: 'nacht dun', w: 1, los: () => { const q = Schreck.hinten(52, 2.6); KLANG.ort(KLANG.bank && KLANG.bank.schrei ? 'schrei' : 'heulen', q, .55, { weit: 96, wet: 1.3, r: rnd(.70, .88) }); return null; } };
/* Kriechen: bäuchlings, abwechselnd mit den Armen ziehend, die Beine schleifen nach */
POSE.kriech = (T, t, ph) => { const s = Math.sin(ph || t * 2.6), c = Math.cos(ph || t * 2.6); T[J.lx] = -2.55 + s * .55; T[J.ax] = -2.55 - s * .55; T[J.le] = -.75 + Math.max(0, c) * -.55; T[J.ae] = -.75 + Math.max(0, -c) * -.55; T[J.lz] = .42; T[J.az] = .42; T[J.sx] = -.30; T[J.sz] = s * .16; T[J.sy] = s * .12; T[J.hx] = -.78 + Math.sin(t * 3.1) * .08; T[J.hy] = s * .2; T[J.gx] = .10 + c * .05; T[J.bx] = .06 - c * .05; T[J.gk] = .10; T[J.bk] = .28; T[J.gz] = .14; T[J.bz] = .22; };
