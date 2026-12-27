'use strict';
/* Leben: kleine Dinge, die eine Figur lebendig machen. Drehen (Kopf, Schultern, dann Füße), Treffer reißen den Körper dahin, wo sie sitzen, die Klinge wird nach dem Kampf abgewischt, wer friert, zittert,
   Leute kratzen sich, gähnen, spucken aus, zeigen und bekreuzigen sich, Rotkappen tanzen, Wölfe schütteln sich, Bären richten sich auf. Alles läuft über die vorhandenen Bewegungen. Lädt nach bewegung.js, kampf.js und wund.js. */
const Leben = {
  /* gedämpft einholen, stabil bei jeder Bildrate: gibt den neuen Wert, die Geschwindigkeit steht in o[k + 'v'] */
  folge(o, k, ziel, zeit, dt) { const w = 2 / zeit, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = o[k] - ziel, v = o[k + 'v'] || 0, t = (v + w * d) * dt; o[k + 'v'] = (v - w * t) * e; return o[k] = ziel + (d + t) * e; },
  /* Hüfte dreht später als der Blick. Rückgabe: wie weit der Oberkörper voraus ist */
  dreh(a, act, dt, hieb, loco) {
    if (!a.near || a.rd || a.kriech || act === 'dead' || act === 'knock' || act === 'roll' || act === 'h1' || act === 'sleep' || act === 'sit') { a.yd = a.yaw; a.ydv = 0; return 0; }
    if (a.yd === undefined || Math.abs(angDiff(a.yd, a.yaw)) > 2.2) { a.yd = a.yaw; a.ydv = 0; return 0; } const z = a.yd + angDiff(a.yd, a.yaw); this.folge(a, 'yd', z, hieb ? .06 : loco ? .12 : .26, Math.min(dt, .06)); return clamp(angDiff(a.yd, a.yaw), -1.05, 1.05);
  },
  /* Waffe an der Hüfte, Köcher und Haare schwingen nach */
  schwung(a, dt) { const z = clamp(-(a.ydv || 0) * .10 - (a.lean || 0) * 1.6, -.6, .6), h = Math.min(dt, .04); a.wsv = (a.wsv || 0) + ((z - (a.ws || 0)) * 95 - (a.wsv || 0) * 7) * h; a.ws = clamp((a.ws || 0) + a.wsv * h, -.7, .7); return a.ws; },
  GESTE: { kratz: 2.4, gaehn: 2.6, spuck: 1.5, zeig: 2.1, kreuz: 2.8, streck: 3.0, reib: 2.2 },
  /* Gesten als Kurven über den Armen. w: Ein- und Ausblenden */
  geste(a, T, dt) {
    const g = a.lgs, l = this.GESTE[g.k]; g.t += dt; const u = g.t / l, w = smooth(0, .16, u) * (1 - smooth(.80, 1, u)), t = g.t; if (u >= 1) { a.lgs = null; a.mund = 0; return; } const zu = (j, x, k = w) => { T[j] += (x - T[j]) * k; };
    if (g.k === 'kratz') { zu(J.ax, -2.55); zu(J.ae, -2.15 + Math.sin(t * 15) * .13); zu(J.az, .42); zu(J.hz, -.14); zu(J.hx, .12); }
    else if (g.k === 'gaehn') { zu(J.lx, -1.75); zu(J.le, -2.25); zu(J.ly, .35); zu(J.hx, -.30 * smooth(.15, .5, u)); a.mund = w; zu(J.sx, -.08); }
    else if (g.k === 'spuck') { const s = smooth(.35, .48, u) * (1 - smooth(.52, .7, u)); zu(J.hy, .75); zu(J.hx, -.12 + s * .35); if (!g.los && u > .44) { g.los = 1; const y = a.yaw + .75; for (let i = 0; i < 4; i++) G.part({ x: a.x + Math.sin(y) * .14, y: a.y + 1.58, z: a.z + Math.cos(y) * .14, vx: Math.sin(y) * rnd(1, 1.7), vy: rnd(.3, .8), vz: Math.cos(y) * rnd(1, 1.7), gr: 8, s: .014, r: .5, g: .5, b: .48, o: .8, life: .5 }); if (KLANG.ort) KLANG.ort('schluck', a, .3, { r: 1.7 }); } }
    else if (g.k === 'zeig') { zu(J.ax, -1.42); zu(J.ae, -.12); zu(J.az, .10); zu(J.sy, -.16); }
    else if (g.k === 'kreuz') { /* Stirn, Brust, linke Schulter, rechte Schulter */ const P = [[-2.05, -2.15, .10], [-1.10, -1.75, .05], [-1.45, -2.05, -.38], [-1.45, -2.20, .30], [-1.10, -1.75, .05]], x = clamp((u - .12) / .68 * 4, 0, 3.99), i = x | 0, f = smooth(.15, .85, x - i); for (const [j, k] of [[J.ax, 0], [J.ae, 1], [J.az, 2]]) zu(j, P[i][k] + (P[i + 1][k] - P[i][k]) * f); zu(J.hx, .28); }
    else if (g.k === 'streck') { zu(J.lx, -2.9); zu(J.ax, -2.9); zu(J.le, -.35); zu(J.ae, -.35); zu(J.lz, .30); zu(J.az, .30); zu(J.sx, -.16); zu(J.hx, -.24); }
    else if (g.k === 'reib') { zu(J.lx, -.95); zu(J.ax, -.95); zu(J.le, -1.55 + Math.sin(t * 9) * .10); zu(J.ae, -1.55 - Math.sin(t * 9) * .10); zu(J.lz, -.22); zu(J.az, -.22); zu(J.sx, .10); }
  },
  /* alles, was über der Grundbewegung liegt */
  dazu(a, T, act, c, dt, hieb) {
    /* Alte stehen gebeugt, aber nicht im rechten Winkel */ if (T[J.sx] > .24 && a.hp > 0 && !a.rd && !hieb && (act === 'idle' || act === 'walk') && a.npc) { const z = T[J.sx]; T[J.sx] = .24 + (z - .24) * .12; T[J.hx] = Math.min(Math.max(T[J.hx], T[J.hx] + (z - T[J.sx]) * .85), .16); }
    if (a.lgs && !hieb && a.hp > 0) this.geste(a, T, dt); const f = a.frost || 0;
    if (f > .05 && a.hp > 0) { T[J.sz] += Math.sin(c * 37) * .010 * f; T[J.hz] += Math.sin(c * 41 + 1) * .018 * f; T[J.sx] += .09 * f; if (act === 'idle' && !a.drawn && !a.lgs) { const w = f * .9; for (const [j, x] of [[J.lx, -.72], [J.le, -1.95], [J.ly, .85], [J.lz, .02], [J.ax, -.80], [J.ae, -1.88], [J.ay, .85], [J.az, .02]]) T[j] += (x - T[j]) * w; } }
    /* Gerippe rucken mit dem Kopf */ if (a.look.bones && a.near && a.hp > 0) { const q = Math.sin(c * .9 + Bew.zahl(a)); if (q > .90) { T[J.hz] += Math.sin(c * 31) * .22; T[J.hy] += .3; } }
    /* hart angehalten: der Oberkörper läuft noch einen halben Schritt weiter */ const v = a.v || 0; if (a.pv) { if ((a.vMax || 0) > 2.6 && v < 1) { a.pv[J.sx] += 2.4; a.pv[J.hx] -= 1.6; a.vMax = 0; } else a.vMax = Math.max(v, (a.vMax || 0) - dt * 5); }
  },
  /* Treffer: Richtung im Körper des Getroffenen → Beugen, Verdrehen, Neigen */
  stoss(t, src, k, hoch) { if (!t.pv || t.rig !== 'human') return; const q = angDiff(t.yaw, Math.atan2(src.x - t.x, src.z - t.z)), v = Math.cos(q), s = Math.sin(q); t.imp = [-v * k * (hoch ? 1.2 : .8), (s > 0 ? -1 : 1) * k * (.5 + Math.abs(s) * .7), -s * k * .8]; },
  kalt() { if (G.zone !== 'world') return /eis|frost/.test(G.zone) ? 1 : 0; const p = G.p, n = G.time > 21 || G.time < 6 ? .55 : 0, r = (G.rain || 0) > .3 ? .5 : 0, h = p.z > LAND2 ? .7 : 0; return Math.min(1, n + r + h); },
  tick(dt) {
    const p = G.p; if (!p || G.mode !== 'play') return; if ((this.t = (this.t || 0) - dt) < 0) { this.t = .5; const k = this.kalt(), a = p.eq.a && IT[p.eq.a], warm = !a ? 0 : (a.a || 0) < 7 ? .45 : 1; p.frost = lerp(p.frost || 0, clamp(k * 1.5 - warm, 0, 1), .25); this.k = k; }
    /* Atem steht in der kalten Luft */ if (this.k > .5) for (const a of [p, ...G.nah]) { if (a.rig && a.rig !== 'human' && a.rig !== 'quad' || a.hp <= 0 || !a.near || !a.M || a.m && a.m.dead || a.look && a.look.bones || a.act === 'dead') continue; a.atT = (a.atT ?? rnd(2.6)) - dt * (1 + (a.v || 0) * .3); if (a.atT > 0) continue; a.atT = rnd(2.1, 3.1); const quad = a.rig === 'quad', m = a.M[quad ? 4 : 3]; if (!m) continue; const S = a.look && a.look.scale || 1, q = A.pt(m, 0, quad ? -.02 : .06, quad ? .24 : .12); G.puff(q[0], q[1], q[2], 2, [.42, .44, .48], .14, { o: .10 * this.k, s: .05 * S, ds: .34, life: rnd(.9, 1.4), vx: Math.sin(a.yaw) * .35, vz: Math.cos(a.yaw) * .35, vy: .12 }); }
    /* nach dem Kampf die Klinge abwischen */ const kampf = !!G.fight; if (this.kampf && !kampf && G.t - (this.toeT || -99) < 14) this.wT = G.t + .9; this.kampf = kampf; if (this.wT && G.t > this.wT) { if (!kampf && p.drawn === 1 && p.spd < .4 && !p.gest && !p.swing && p.eq.w && IT[p.eq.w].i !== 'club' && !p.stich) { p.gest = { a: 'wisch', t: 2.2 }; p.wb = 0; AU.play('stecken', .35); } if (G.t > this.wT + 1.4 || p.gest) this.wT = 0; }
    /* Leute */ if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .7; const nacht = G.time > 21 || G.time < 5; for (const a of G.nah) { if (!a.npc || a.foe || a.lgs || a.speaking || a.npc.ghost || a.zone !== G.zone || !(a.act === 'idle' || a.act === 'fold' || a.act === 'guard') || a.v > .2 || dist2(a, p) > 15) continue; if ((a.lgT ?? (a.lgT = G.t + rnd(2, 14))) > G.t) continue; a.lgT = G.t + rnd(11, 26); const sieht = dist2(a, p) < 7 && Math.abs(angDiff(a.yaw, Math.atan2(p.x - a.x, p.z - a.z))) < 1, L = nacht ? ['reib', 'gaehn', 'kreuz', 'streck', 'kratz'] : ['kratz', 'streck', 'spuck', 'reib', 'gaehn']; const boese = sieht && ((p.bl || 0) > .4 || G.crime > 0); const k = boese ? pick(['zeig', 'kreuz', 'spuck']) : pick(L); if (k === 'spuck' && a.look.fem) continue; a.lgs = { k, t: 0 }; if (k === 'gaehn' && KLANG.ort) KLANG.ort('atem', a, .22, { r: a.look.fem ? 1.2 : .9 }); } }
  },
};
/* Klinge am Stoff abziehen: Der Griff bleibt ruhig, die linke Hand fährt vom Heft zur Spitze */
POSE.wisch = (T, t) => { const g = G.p.gest, u = g && g.a === 'wisch' ? 1 - g.t / 2.2 : .5, w = smooth(0, .18, u) * (1 - smooth(.84, 1, u)), z = smooth(.24, .42, u) * (1 - smooth(.42, .50, u)) + smooth(.54, .74, u) * (1 - smooth(.76, .84, u)); POSE.idle(T, t); T[J.ax] = lerp(T[J.ax], -.92, w); T[J.ae] = lerp(T[J.ae], -1.32, w); T[J.az] = lerp(T[J.az], .16, w); T[J.wx] = lerp(1.95, 1.62, w); T[J.wz] = lerp(0, 1.12, w); T[J.lx] = lerp(T[J.lx], -1.02 - z * .10, w); T[J.le] = lerp(T[J.le], -1.50 + z * .75, w); T[J.lz] = lerp(T[J.lz], -.30 + z * .72, w); T[J.ly] = lerp(0, .25, w); T[J.hx] = .30 * w; T[J.hy] = .10 * w; T[J.sx] = .07 * w; };
/* Rotkappe tanzt, wenn sie getroffen hat */
AIR.tanz = 1; POSE.tanz = (T, t) => { const s = Math.sin(t * 9.5), c = Math.abs(Math.cos(t * 9.5)); T[J.y] = c * .16 - .05; T[J.rz] = s * .10; T[J.sz] = -s * .22; T[J.sy] = s * .35; T[J.lx] = -2.7 + s * .3; T[J.ax] = -2.7 - s * .3; T[J.le] = -.6; T[J.ae] = -.6; T[J.lz] = .5; T[J.az] = .5; T[J.gx] = -Math.max(0, s) * 1.1; T[J.gk] = Math.max(0, s) * 1.5; T[J.bx] = -Math.max(0, -s) * 1.1; T[J.bk] = Math.max(0, -s) * 1.5; T[J.hz] = s * .25; };
{ const i0 = Content.install; Content.install = () => { i0(); const h0 = window.hurt, d0 = window.die;
  window.hurt = (t, dmg, src, o) => { const h = t.hp, r = h0(t, dmg, src, o); if (src && src !== t && src.x !== undefined && t.hp < h) { const u = clamp((h - t.hp) / Math.max(30, t.hpMax), .03, .5); Leben.stoss(t, src, 3.4 + u * 13 + (o && (o.heavy || o.crit) ? 2.5 : 0), (o && o.kopf) || Math.random() < .5); if (t.isP && src.mon && t.hp > 0 && Taktik.art(src) === 'kobold' && !src.pl && Math.random() < .4) { Taktik.neu(src, 'tanz', { T: 1.25 }); if (Stimme.laut) Stimme.laut(src, 'ruf', .8); } } return r; };
  window.die = (t, src) => { if (t.mon && src && src.isP) Leben.toeT = G.t; return d0(t, src); }; }; }
{ const l0 = Taktik.lenkt; Taktik.lenkt = function (a, dt, d) { const L = a.pl; if (L && L.k === 'tanz') { if (a.stun > 0 || a.atk || (L.t += dt) > L.T) { a.pl = null; return 0; } a.spd = 0; a.act = 'tanz'; a.dran = 0; a.cd = Math.max(a.cd || 0, .3); return 1; } return l0.call(this, a, dt, d); }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Leben.tick(dt); }; }
