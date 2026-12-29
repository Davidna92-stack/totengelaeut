'use strict';
/* Kampf. Drei Regeln tragen ihn:
   1. Der Reigen: Nur wer an der Reihe ist, greift an. Alle anderen halten Abstand, kreisen und lauern. Niemand klebt am Helden.
   2. Jede Art kämpft anders: Keiler stürmen, Rudel springen, Krieger parieren und weichen aus, Panzer schützen die Stirn, Tote stehen wieder auf.
   3. Der Held schlägt dorthin, wohin der Daumen zeigt, und sein Können sieht man ihm an.
   Lädt nach game.js. Die Hauptschleife ruft reigen(), mon() und abstand() auf, person() ruft ringen() auf. */

/* ---------- Rufe im Kampf ---------- */
const KRUF = {
  droh: ['Na komm schon!', 'Gleich liegst du da!', 'Der gehört mir!', 'Zu langsam, Bürschchen!', 'Deine Stiefel gehören gleich mir!', 'War das schon alles?'],
  viele: ['Kreist ihn ein!', 'Lasst ihn nicht vorbei!', 'Von hinten! Geht von hinten ran!'],
  gnade: ['Halt! Genug! Ich geb auf!', 'Nicht! Nimm das Gold, nimm alles!', 'Ich hab genug. Lass mich leben!', 'Warte! Meine Mutter wartet mit dem Essen!'],
  dank: ['Das vergess ich dir nicht. Ehrlich nicht.', 'Du siehst mich hier nie wieder.'],
  verrat: ['Dummkopf!', 'Nie den Rücken zudrehen, Junge!'],
  trank: ['Moment … so. Weiter geht es.', 'Einen Schluck noch, dann bist du dran.'],
  eigen: {
    jorg: ['Brandt hat mir das Gesicht zerschnitten. Das gebe ich jetzt an dich weiter.', 'Steh still, dann geht es schnell.'],
    volkmar: ['Man nahm mir mein Land. Ich nehme dir die zwei Ellen, auf denen du stehst.', 'Kämpf, oder knie!'],
    ignaz: ['Asche zu Asche. Du bist schon halb so weit.', 'Das Feuer kennt deinen Namen.'],
    elsterm: ['Hübsche Klinge. Ich nehme sie nachher mit.', 'Du triffst nur meinen Schatten.'],
    pfandleiher: ['Jeder Hieb wird notiert.', 'Du stehst mit deinem Leben in der Kreide.'],
    rott: ['Ich habe Stürme überlebt, die größer waren als du!', 'An den Haken mit ihm!'],
    kerkermeister: ['Bei mir hat noch jeder gesessen.', 'Zelle neun ist frei.'],
    theodoram: ['Ich halte eine ganze Stadt zusammen. Was hast du je gehalten?', 'Knie, und ich mache es kurz.'],
    roterritter: ['Endlich einer, der nicht wegläuft.', 'Rot steht dir. Warte es ab.'],
    diebeskoenig: ['Deine Taschen sind schon meine. Jetzt hole ich den Rest.', 'Könige sterben nicht an Leuten wie dir.'],
    fluechtling: ['Warum? Wir wollten nur rein!', 'Hör doch zu, du Narr!', 'Ich will gar nicht kämpfen!'],
    corvinb: ['Halt still, das kostet uns beide nur Zeit.', 'Ich wollte doch nur Ruhe!'],
    spiegelich: ['Ich weiß, was du als Nächstes tust.', 'Du warst immer der Langsamere von uns beiden.']
  }
};

/* ---------- Kampfarten ---------- */
const PLATZ = { mensch: 3, rudel: 3.8, stoss: 6, panzer: 3.1, tot: 2.4, wand: 4.6, fern: 8.5 }, KREIS = { mensch: .22, rudel: .38, stoss: .20, panzer: .10, tot: 0, wand: 0, fern: .10 };
const STOSS = { keiler: 1, mutter: 1, schlammkeiler: 1, rostzahn: 1, mooshorn: 1 };
const kart = a => { const m = a.m; return m.kart || (m.kart = a.npc ? 'mensch' : m.magic || a.rig === 'wisp' ? 'fern' : m.big ? 'wand' : STOSS[a.k] ? 'stoss' : a.rig === 'quad' || a.k === 'spinne' ? 'rudel' : a.rig === 'crawl' ? 'panzer' : a.look && a.look.zomb ? 'tot' : 'mensch'); };
/* Wartender Abstand, von Mitte zu Mitte */
const platz = a => { const k = kart(a); return (k === 'fern' ? PLATZ.fern : Math.max(PLATZ[k], (a.m.re || 2) + (k === 'tot' ? .5 : .8))) + a.r + (a.reihe || 0) * 1.4; };
const marken = n => Math.max(1, Math.min([1, n < 4 ? 1 : 2, 3][G.opt.hart ?? 1] + (n > 6 ? 1 : 0), G.p.lvl < 3 ? 1 : 9));
const freiSicht = (x0, y0, z0, x1, y1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .9); for (let i = 1; i < n; i++) { const k = i / n; if (World.inside(lerp(x0, x1, k), lerp(y0, y1, k) + .8, lerp(z0, z1, k))) return 0; } return 1; };
const sicht = a => { if (G.t < (a.siT || 0) && G.t > (a.siT || 0) - 1) return a.si; const p = meint(a); a.siT = G.t + .28; return a.si = freiSicht(a.x, a.y, a.z, p.x, p.y, p.z); };

/* Wen meint dieser Gegner? Den Helden oder einen Verbündeten, der noch steht. */
const meint = a => { const z = a.zl; if (!z) return G.p; if (z.hp > 0 && z.act !== 'knock' && z.zone === a.zone && z.helfer) return z; a.zl = null; return G.p; };

/* ---------- Der Reigen ---------- */
const RG = { L: [], H: [], t: 0, ruf: 0 };
const imZug = a => a.dran > 0 || !!a.atk || !!a.sturm;
function reigen(dt) {
  const p = G.p, L = RG.L, N = G.nah; L.length = 0; let an = 0, fern = 0; { const H = RG.H; H.length = 0; for (let i = 0; i < N.length; i++) { const a = N[i]; if (a.helfer && a.hp > 0 && a.act !== 'knock' && a.zone === G.zone) H.push(a); } }
  for (let i = 0; i < N.length; i++) { const a = N[i]; if (a === p) continue; if (!(a.hp > 0) || a.zone !== G.zone || a.act === 'knock' || !(a.mon ? a.st === 'chase' : a.foe)) { a.dran = 0; continue; } if (RG.H.length && G.t > (a.zlT || 0)) { a.zlT = G.t + rnd(2, 4); let b = null, bs = dist2(a, p) + rnd(3); for (const h of RG.H) { const q = dist2(a, h) + rnd(4); if (q < bs) { bs = q; b = h; } } if (!a.atk && !a.sturm) a.zl = b; } if (a.zl && meint(a) !== p) { a.kd = dist2(a, a.zl); a.kw = undefined; a.reihe = 0; a.dran = a.stun > 0 || a.rueck > 0 ? 0 : a.dran > 0 ? a.dran - dt : (a.cd || 0) <= 0 ? 4 : 0; continue; } const d = dist2(a, p); if (d > 18) { a.dran = 0; continue; }
    a.kd = d; a.kb = Math.atan2(a.x - p.x, a.z - p.z); if (a.kw === undefined || Math.abs(angDiff(a.kw, a.kb)) > 1.3) a.kw = a.kb; if (a.dran > 0) { a.dran -= dt; if (a.stun > 0 || a.rueck > 0) a.dran = 0; } if (imZug(a)) kart(a) === 'fern' ? fern++ : an++; L.push(a); }
  const n = L.length; if (!n) return; RG.t -= dt; RG.ruf -= dt;
  if (RG.t <= 0) { const nah = an < marken(n), weit = fern < (G.opt.hart === 2 ? 2 : 1); if (nah || weit) { let b = null, bs = 1e9; for (const a of L) { if (imZug(a) || a.stun > 0 || a.rueck > 0 || a.guard > 0 || a.trink > 0 || (a.cd || 0) > 0 || !(kart(a) === 'fern' ? weit : nah)) continue;
      const h = Math.abs(angDiff(p.yaw, a.kb)), s = a.kd * .8 + (h > 2 ? 1.6 : 0) - Math.min(7, G.t - (a.lz || -9)) * .4 + rnd(.9) - (a.m.boss ? 3 : 0); if (s < bs) { bs = s; b = a; } }
    if (b) { b.dran = 4; b.lz = G.t; RG.t = rnd(.42, 1) * [1.7, 1, .7][G.opt.hart ?? 1] * (p.lvl < 3 ? 1.8 : p.lvl < 5 ? 1.3 : 1) * (n > 1 ? 1.7 : 1); } } }
  // Plätze rund um den Helden: Wer wartet, macht dem anderen Platz
  const lk = n > 1 ? Math.min(1.2, TAU / n * .9) : 0, k = Math.min(1, dt * 3.5);
  for (let i = 0; i < n; i++) { const a = L[i], fa = imZug(a); a.reihe = n > 5 && i % 2 ? 1 : 0; if (!fa) { a.str = a.str || (Math.random() < .5 ? 1 : -1); a.kw += a.str * KREIS[kart(a)] * dt; if (Math.random() < dt * .2) a.str = -a.str; }
    for (let j = i + 1; j < n; j++) { const b = L[j], q = angDiff(a.kw, b.kw), f = Math.abs(q); if (f >= lk) continue; const s = (lk - f) * .5 * k * (q < 0 ? -1 : 1), fb = imZug(b); if (!fa) a.kw -= s * (fb ? 2 : 1); if (!fb) b.kw += s * (fa ? 2 : 1); } }
}
/* Abstand halten und seitlich zum eigenen Platz ziehen, Blick immer auf den Helden */
function schiebe(a, dt, R, v) {
  const p = meint(a), D = dist2(a, p) || .01, b = Math.atan2(a.x - p.x, a.z - p.z), er = R - D, et = angDiff(b, a.kw ?? b), tot = kart(a) === 'tot';
  let vr = Math.abs(er) < .3 || tot && er > 0 && D > a.r + 1.5 ? 0 : clamp(er * 2.2, -v, v), vt = tot || Math.abs(et) * D < .3 ? 0 : clamp(et * D * 1.4, -v, v); const l = Math.hypot(vr, vt), k = l > v ? v / l : 1; vr *= k; vt *= k;
  const s = Math.sin(b), c = Math.cos(b), r = l ? move(a, s * vr + c * vt, c * vr - s * vt, dt) : 0; a.spd = lerp(a.spd, r, 1 - Math.exp(-dt * 9)); turn(a, b + Math.PI, a.m.big ? 2.6 : 7, dt);
  if (l * k > .8 && r < l * k * .3) { a.fe = (a.fe || 0) + dt; if (a.fe > .35) { a.fe = 0; a.str = -(a.str || 1); a.kw = b + a.str * .5; } } else a.fe = 0;
}
/* Niemand steht im anderen. Den Helden schieben nur Riesen, alle anderen weichen ihm aus. */
function abstand(dt) {
  const p = G.p, Nn = G.nah, N = G.dicht || (G.dicht = []); N.length = 0; for (let i = 0; i < Nn.length; i++) { const a = Nn[i]; if (a.zone === G.zone && a.hp > 0 && a.act !== 'knock' && a.st !== 'liegt' && dist2(a, p) < 14 && !(a.npc && a.npc.ghost)) N.push(a); }
  const steht = a => a.npc && a.arr && !a.foe || a.m && a.m.big, feind = a => a.helfer || a.foe && (a.mon || a.npc), fliegt = a => a.sturm || a.atk && a.atk.leap, w = Math.min(1, dt * 6);
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = (a.r + b.r) * .92; if (d > m + .8 || Math.abs(a.y - b.y) > 2) continue;
    const held = a.isP || b.isP, zug = fliegt(a) || fliegt(b) ? 0 : held ? (feind(a.isP ? b : a) ? .38 : 0) : feind(a) && feind(b) ? .7 : 0, k = (Math.max(0, m - d) + clamp(m + zug - d, 0, zug) * w) / d; if (k <= 0) continue;
    let fa = steht(a) ? 0 : 1, fb = steht(b) ? 0 : 1; if (a.isP && fb) fa = 0; if (b.isP && fa) fb = 0; if (!fa && !fb) continue; if (fa && fb) fa = fb = .5; if (fa) { a.x -= dx * k * fa; a.z -= dz * k * fa; World.resolve(a, a.isP ? .36 : a.r, a.y); } if (fb) { b.x += dx * k * fb; b.z += dz * k * fb; World.resolve(b, b.isP ? .36 : b.r, b.y); } }
}

/* ---------- Entscheidungen ---------- */
const gang = a => { const v = a.spd; a.act = a.hitT > 0 && a.rig === 'human' && !a.m.big ? 'hit' : a.look && a.look.zomb ? v > .3 ? 'zomb' : 'zidle' : v > 2.6 ? a.drawn ? 'frun' : 'run' : v > .35 ? 'walk' : a.rig === 'human' ? a.weapon || a.npc ? 'fight' : 'idle' : a.rig === 'quad' ? 'droh' : 'idle'; };
const rufe = (a, art, k = 1) => { if (RG.ruf > 0 && k < 2 || !a.m.hum || a.npc) return; const e = KRUF.eigen[a.k]; if (e ? art !== 'droh' && art !== 'viele' : a.m.boss) return; RG.ruf = rnd(6, 12); G.say(a, pick(e || KRUF[art])); };
function angriffWahl(a) {
  const m = a.m, hv = !m.magic && !a.npc && Math.random() < (m.big ? .45 : (m.lvl || 4) > 5 ? .24 : .12);
  a.atk = { t: 0, a: m.swing || (m.magic ? 'claw' : a.rig === 'human' && !a.weapon && a.npc ? pick(['punch', 'punch2']) : a.weapon && (a.wlen || 0) > 1.02 ? pick(hv ? ['t2'] : ['t0', 't1']) : pick(hv ? ['h0', 's2'] : ['s0', 's1', 's3'])), hit: 0, unb: hv ? 1 : 0 };
  if ((m.ring || a.ph2 && a.rig === 'human' && !m.magic) && Math.random() < .28 + (a.hp < a.hpMax * .5 ? .2 : 0)) a.atk = { t: 0, a: 'slam', hit: 0, ring: 1 }; if (m.snd && Math.random() < .5) AU.mon(m.snd, .6);
}
function ringen(a, dt, d) { // d: Abstand vom Ziel bis zum Rand des Gegners
  const p = meint(a), m = a.m, ar = kart(a), zu = Math.atan2(p.x - a.x, p.z - a.z), mensch = ar === 'mensch'; if (a.kd === undefined) a.kd = d + a.r; a.cd = (a.cd || 0) - dt;
  if (a.sturm) return ansturm(a, dt, d, zu); if (a.atk) return monAtk(a, dt, d);
  if (a.trink > 0) { a.trink -= dt; a.act = 'drink'; a.spd *= .8; turn(a, zu, 5, dt); if (a.trink <= 0) { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * .35); AU.play('heal', .6); G.burst(a.x, a.y + 1, a.z, 18, [1.2, .25, .2], 1.2, { gr: -1 }); say3(a, 'Geheilt'); } return; }
  if (mensch && a.weapon && p.swing && p.swing !== a.sawS && d < 3.6) { // sieht den Hieb kommen: Deckung oder Satz zurück
    a.sawS = p.swing; const l = G.lvlOf(a), r = Math.random(); if (r < Math.min(.30, .06 + l * .016) * (p.swing.wk || p.swing.fin ? .4 : 1)) { a.guard = .5; a.dran = 0; } else if (r > 1 - Math.min(.26, .03 + l * .015) && !(a.dran > 0)) { a.rueck = a.hopp = .36; AU.play('evade', .5); }
  }
  if (a.guard > 0) { a.act = 'block'; a.spd *= .8; turn(a, zu, 8, dt); return; }
  if (a.rip) { a.rip = 0; if (d < m.re) { angriffWahl(a); a.atk.t = .14; a.dran = 2; return; } }
  if (a.rueck > 0) { a.rueck -= dt; schiebe(a, dt, platz(a) + .6, a.hopp ? 7.5 : ar === 'rudel' ? 5.5 : 3.6); if (a.hopp) { a.act = 'dash'; a.at = clamp(1 - a.rueck / a.hopp, 0, 1); if (a.rueck <= 0) a.hopp = 0; } else gang(a); return; }
  const an = Math.abs(angDiff(a.yaw, zu)), hoch = Math.abs(p.y - a.y), R = platz(a);
  if (ar === 'fern') { a.bl = (a.bl || 0) - dt; const s = sicht(a); if (d < 3.4 && a.bl <= 0 && (m.hum || (m.lvl || 0) > 9) && versetzen(a)) { a.bl = rnd(6, 9); return; } if (a.dran > 0 && a.cd <= 0 && s && d < m.re && an < .6 && hoch < 5) return angriffWahl(a); if (!s || a.kd > Math.max(R + 3, m.re)) goTo(a, p.x, p.z, m.sp, dt); else schiebe(a, dt, Math.min(R, m.re * .8), d < 5 ? 3.4 : 2.2); rufe(a, 'droh', Math.random() < dt * .2 ? 1 : (RG.ruf = Math.max(RG.ruf, .01), 1)); return gang(a); }
  if (ar === 'wand') { a.hint = an > 1.7 && d < m.re * .75 ? (a.hint || 0) + dt : 0; if (a.hint > .7 && a.cd < .8) { a.hint = 0; a.atk = { t: .10, a: 'slam', hit: 0, stampf: 1, unb: 1 }; if (m.snd) AU.mon(m.snd, .9); return; } } // wer sich hinter einen Riesen stellt, bekommt den Fuß zu spüren
  if (a.dran > 0 || ar === 'wand') {
    if (a.cd <= 0 && ar === 'stoss' && d > 2.8 && d < 13 && an < .3 && hoch < 2 && sicht(a)) { a.sturm = { t: 0, ph: 0, y: zu, w: 0, L: d + 4.5 }; a.dran = 6; return; }
    if (a.cd <= 0 && ar === 'rudel' && d > 1.4 && d < m.re + 1.9 && an < .32 && hoch < 1.8) { a.atk = { t: 0, a: a.rig === 'human' && m.swing || 's0', hit: 0, leap: 1, unb: 0 }; if (m.snd) AU.mon(m.snd, .8); return; }
    if (ar === 'wand' && d < m.re * .42 && a.cd > .2) { a.kw = undefined; schiebe(a, dt, m.re * .7 + a.r, 2.2); return gang(a); }
    if (d < m.re * .82 && hoch < 2.6) { turn(a, zu, m.big ? 3 : 7, dt); a.spd = lerp(a.spd, 0, dt * 9); if (a.cd <= 0 && an < .6) return angriffWahl(a); } else goTo(a, p.x, p.z, m.sp * (a.hp < a.hpMax * .4 && m.ring ? 1.25 : 1), dt);
    return gang(a);
  }
  // nicht an der Reihe
  if (mensch && m.hum && !a.npc && !m.boss && !a.getr && (m.lvl || 0) > 5 && a.hp < a.hpMax * .38 && d > 2.2 && Math.random() < dt * .8) { a.getr = 1; a.trink = 1.3; AU.play('drink', .7); rufe(a, 'trank', 2); return; }
  if (a.kd > R + 2.6 || !sicht(a)) goTo(a, p.x, p.z, m.sp, dt); else { schiebe(a, dt, R, a.kd < R - .9 ? Math.min(m.sp, 3.9) : ar === 'rudel' ? 2.7 : ar === 'tot' ? 1.2 : 1.9); if (RG.ruf <= 0 && Math.random() < dt * .3) rufe(a, RG.L.length > 2 && Math.random() < .5 ? 'viele' : 'droh'); else if (ar === 'rudel' && m.snd && Math.random() < dt * .16) AU.mon(m.snd, .4); }
  gang(a);
}
/* Keiler und Hornvieh: scharren, stürmen, auslaufen. Wer ausweicht, trifft die offene Flanke. Wer sie gegen einen Baum laufen lässt, noch besser. */
function ansturm(a, dt, d, zu) {
  const p = meint(a), m = a.m, s = a.sturm, S = a.look.scale || 1; s.t += dt;
  if (s.ph === 0) { turn(a, zu, 3.4, dt); a.spd = lerp(a.spd, 0, dt * 8); a.act = 's0'; a.at = .28 + Math.sin(s.t * 16) * .03; if (!s.sig) { s.sig = 1; const h = a.y + .8 * S; G.star(a.x, h, a.z, [3.6, .35, .2], 1.1, .34); G.flash(a.x, h, a.z, [2.6, .3, .15], 7, .35); AU.play('warn'); if (m.snd) AU.mon(m.snd, .9); } if (Math.random() < dt * 12) G.puff(a.x + Math.sin(a.yaw) * .5 * S, a.y + .1, a.z + Math.cos(a.yaw) * .5 * S, 2, [.24, .19, .13], 1.1, { o: .4 }); if (s.t > .85) { s.ph = 1; s.t = 0; s.y = a.yaw; if (m.snd) AU.mon(m.snd, 1); } return; }
  if (s.ph === 1) {
    const v = m.boss ? 10 : 11; if (!s.hit) s.y += clamp(angDiff(s.y, zu), -.75 * dt, .75 * dt) * (d > 1.6 ? 1 : 0); a.yaw = s.y; const wand = s.t > .1 && (World.inside(a.x + Math.sin(s.y) * (a.r + .5), a.y + .7, a.z + Math.cos(s.y) * (a.r + .5), .05) || a.zone === 'world' && World.near(a.x + Math.sin(s.y) * (a.r + .4), a.z + Math.cos(s.y) * (a.r + .4)).some(c => c.tree && Math.hypot(a.x + Math.sin(s.y) * (a.r + .4) - c.x, a.z + Math.cos(s.y) * (a.r + .4) - c.z) < c.r + .15));
    const r = wand ? 0 : move(a, Math.sin(s.y) * v, Math.cos(s.y) * v, dt); a.spd = lerp(a.spd, r, 1 - Math.exp(-dt * 14)); a.act = 'run'; s.w += r * dt; if (Math.random() < dt * 22) G.puff(a.x, a.y + .12, a.z, 1, [.24, .20, .14], .9, { o: .35, s: .2, ds: .7 });
    if (!s.hit && d < .8 && Math.abs(angDiff(a.yaw, zu)) < 1 && Math.abs(p.y - a.y) < 1.5 && !(p.isP && (s.over || (s.over = drunter(a))))) { s.hit = 1; s.L = s.w + 2.4; const h = p.hp; hurt(p, m.at * 1.3, a, { unb: 1 }); if (p.hp < h && p.hp > 0) { p.stag = Math.max(p.stag || 0, .55); p.fw = [Math.sin(s.y) * 8, Math.cos(s.y) * 8, .28]; G.shake = Math.max(G.shake, .32); } }
    if (s.t > .15 && r < v * .3) { a.sturm = null; a.dran = 0; a.cd = 1.4; a.stun = a.open = m.boss ? 1.8 : 2.3; a.pz = 0; G.shake = Math.max(G.shake, .2); AU.play('slam'); G.puff(a.x + Math.sin(a.yaw) * a.r, a.y + .5, a.z + Math.cos(a.yaw) * a.r, 10, [.25, .2, .14], 1.6, { o: .5, s: .3 }); G.star(a.x, a.y + S, a.z, [3, 2.2, 1], .9, .18); say3(a, 'Festgerannt!'); return; }
    if (s.w > s.L) { s.ph = 2; s.t = 0; if (!s.hit) a.open = 1.25; } return;
  }
  const v = Math.max(0, 6 - s.t * 9); if (v > .2) move(a, Math.sin(a.yaw) * v, Math.cos(a.yaw) * v, dt); a.spd = v; a.act = v > 2.6 ? 'run' : v > .4 ? 'walk' : 'idle'; if (s.t > (s.hit ? .7 : 1.15)) { a.sturm = null; a.dran = 0; a.cd = rnd(.9, 1.9); a.kw = undefined; }
}
/* Zauberkundige verschwinden, wenn man ihnen zu nahe kommt */
const begehbar = (zone, x, z) => { if (zone === 'world') { if (World.nav[Math.floor(z + 256) * 512 + Math.floor(x + 256)]) return false; const h = World.height(x, z); return Math.abs(h - G.p.y) < 3 && waterAt(x, z) < h + .4 && !World.inside(x, h + .8, z, .4); } const d = World.dun[zone], c = d && (d.map[Math.round(z / 4)] || '')[Math.round((x - d.x) / 4)]; return !!c && c !== '#' && c !== '+' && c !== 'L' && !World.inside(x, .8, z, .5); };
function versetzen(a) {
  const p = meint(a), rauch = () => { const c = a.look && a.look.col || [.35, .3, .5]; G.puff(a.x, a.y + 1, a.z, 12, c.map(v => v * .5), 1.3, { o: .5, s: .35, ds: .9 }); G.ring(a.x, a.y + .9, a.z, c.map(v => v * 1.6), .2, 6, .3); G.flash(a.x, a.y + 1.2, a.z, c.map(v => v * 3), 7, .25); };
  for (let i = 0; i < 18; i++) { const w = rnd(TAU), r = rnd(6.2, 9.4), x = p.x + Math.sin(w) * r, z = p.z + Math.cos(w) * r; if (!begehbar(a.zone, x, z)) continue; const y = a.zone === 'world' ? World.ground(x, z, World.height(x, z) + .4) : 0; if (!freiSicht(x, y, z, p.x, p.y, p.z)) continue; rauch(); a.x = a.lx0 = x; a.z = a.lz0 = z; a.y = y; a.vx = a.vz = 0; a.yaw = w + Math.PI; a.kw = a.kb = w; a.cd = .5; a.siT = 0; AU.play('evade'); rauch(); return 1; } return 0;
}
/* Bisse, Scheren und kleine Rammstöße gehen unter dem Sprung hindurch */
const drunter = a => { const p = G.p; if (!(p.air && p.y - a.y > .42) || a.rig === 'human' || a.rig === 'wisp' || a.rig === 'vogel' || a.m.big || a.m.magic) return false; p.edge = Math.max(p.edge || 0, 1.2); AU.play('evade'); G.star(p.x, p.y + .3, p.z, [.5, 1.2, 1.1], .7, .18); say3(p, 'Übersprungen'); return true; };
/* Ein laufender Angriff */
function monAtk(a, dt, d) {
  const p = meint(a), m = a.m, k = a.atk, mensch = a.rig === 'human', S = a.look && a.look.scale || 1, zu = Math.atan2(p.x - a.x, p.z - a.z);
  if (k.kn === undefined) { const l = G.lvlOf(a), r = Math.random(); k.kn = m.big || m.magic || k.sp || k.leap ? 0 : l >= 12 ? r < .30 ? 2 : r < .62 ? 1 : 0 : l >= 5 ? r < .34 ? 1 : 0 : 0; k.hl = l >= 8 && !k.kette && !k.stampf && Math.random() < .26 ? rnd(.22, .55) : 0; }
  if (k.hl > 0 && k.t > .33) { k.hl -= dt; turn(a, zu, m.big ? 1.6 : 4, dt); } else { /* Langsam ausholen, schnell zuschlagen, danach braucht die Waffe ihre Zeit: So kann man es lesen */ const v = k.kette ? 1 : k.t < .34 ? .76 : k.t < .56 ? 1.5 : k.t < .80 ? (m.big || k.a === 'slam' ? .50 : k.kn > 0 ? 1.1 : .78) : 1; k.t += dt * v * (a.ph2 ? 1.16 : 1) / (m.dur * (k.unb ? 1.22 : 1) * (k.stampf ? .75 : 1)); }
  if (!k.sig && k.t > .10) { k.sig = 1; const h = a.y + (mensch ? 1.75 : .8) * S, q = a.tip || [a.x, h, a.z]; G.star(q[0], q[1], q[2], k.unb ? [3.6, .35, .2] : [1.5, 1.3, 1.0], k.unb ? .9 : .26, k.unb ? .34 : .16); if (k.unb) { AU.play('warn'); G.flash(q[0], q[1], q[2], [2.6, .3, .15], 7, .35); } }
  a.act = mensch ? k.a : 's0'; a.at = clamp(k.t, 0, 1); if (k.t < .42 && !k.stampf) turn(a, zu, m.big ? 1.6 : 4, dt); a.spd = lerp(a.spd, 0, dt * 8);
  if (a.rig === 'quad' && k.t > .32 && k.t < .58 && d > .6) { const v = k.leap ? 15 : 5; move(a, Math.sin(a.yaw) * v, Math.cos(a.yaw) * v, dt); } else if ((a.k === 'spinne' || mensch) && k.leap && k.t > .32 && k.t < .58 && d > .6) move(a, Math.sin(a.yaw) * 15, Math.cos(a.yaw) * 15, dt); else if (mensch && !m.magic && !k.stampf && k.t > .22 && k.t < .5 && d > Math.max(.95, m.re * .55)) { const v = m.big ? 3 : 4.2; move(a, Math.sin(a.yaw) * v, Math.cos(a.yaw) * v, dt); }
  const hp = m.swing === 'slam' || k.a === 'slam' ? .56 : .5;
  if (k.sp && k.t > .36 && k.t < .86) { k.sT = (k.sT || 0) - dt; if (k.sT <= 0) { k.sT = .09; const x = a.x + Math.sin(a.yaw) * S * .75, y = a.y + S * .72, z = a.z + Math.cos(a.yaw) * S * .75, q = Math.hypot(p.x - x, p.z - z) || 1, v = 15, w = Math.atan2(p.x - x, p.z - z) + rnd(-.13, .13); G.shots.push({ x, y, z, vx: Math.sin(w) * v, vy: (p.y + .9 - y) / q * v, vz: Math.cos(w) * v, k: 'glut', d: m.at * .34, own: a, life: 1.5 }); AU.play('fire', .7); } }
  if (!k.hit && k.t > hp) { k.hit = 1; if (k.sp) { }
    else if (k.stampf) { G.shake = .34; AU.play('slam'); G.ring(a.x, a.y + .2, a.z, [.5, .42, .3], .5, 9, .4); G.puff(a.x, a.y + .15, a.z, 14, [.26, .22, .16], 2.4, { o: .5, s: .4, ds: 1 }); if (d < 2.4 && !p.air) { const h = p.hp; hurt(p, m.at * .6, a, { unb: 1 }); if (p.hp < h && p.hp > 0) p.fw = [-Math.sin(zu + Math.PI) * 7, -Math.cos(zu + Math.PI) * 7, .25]; } }
    else if (m.magic && a.ph2) { for (let i = -1; i < 2; i++) { const w = zu + i * .22; G.shots.push({ x: a.x, y: a.y + 1.3, z: a.z, vx: Math.sin(w) * 12, vy: 0, vz: Math.cos(w) * 12, k: 'wisp', d: m.at * .8, own: a, life: 2 }); } AU.play('fire'); }
    else if (m.magic) { const x = a.x, y = a.y + 1.3, z = a.z, q = Math.hypot(p.x - x, p.z - z), v = 11; G.shots.push({ x, y, z, vx: (p.x - x) / q * v, vy: (p.y + 1.1 - y) / q * v, vz: (p.z - z) / q * v, k: 'wisp', d: m.at, own: a, life: 2 }); AU.play('fire'); }
    else { AU.play('swing'); if (k.a === 'slam') { G.shake = .3; AU.play('slam'); const x = a.x + Math.sin(a.yaw) * 2.2, z = a.z + Math.cos(a.yaw) * 2.2; G.burst(x, a.y + .2, z, 26, [.32, .28, .22], 4, { o: .7, k: 1, s: .3, ds: .6, gr: 2 }); }
      if (k.ring) { if (a.k === 'glockner') AU.bell(1); else AU.play('slam'); for (let i = 0; i < 60; i++) { const q = i / 60 * TAU; G.part({ x: a.x, y: a.y + .5, z: a.z, vx: Math.cos(q) * 13, vy: 0, vz: Math.sin(q) * 13, s: .35, ds: .7, r: .25, g: 1, b: .8, life: .75, k: 1 }); } if (d < 9 && !p.air) hurt(p, m.at * .7, a, { magic: 1 }); }
      else if (d < m.re && Math.abs(p.y - a.y) < 2.6 && Math.abs(angDiff(a.yaw, zu)) < (m.big ? .8 : .95) && !(p.isP && !k.leap && drunter(a))) hurt(p, m.at * (k.unb ? 1.35 : 1), a, { unb: k.unb }); } }
  if (a.atk !== k) return; // pariert oder geklirrt
  if (k.kn > 0 && k.t > .78 && d < m.re + 1.4) { a.atk = { t: .14, a: mensch && !m.swing ? (a.wlen || 0) > 1.02 ? pick(['t0', 't1', 't2']) : a.weapon ? pick(['s0', 's1', 's2', 's3']) : k.a : k.a, hit: 0, unb: 0, kn: k.kn - 1, hl: k.kn === 1 && Math.random() < .4 ? .3 : 0, kette: 1, sig: 1 }; AU.play('swing', .4); return; }
  if (k.t >= 1) { a.atk = null; a.dran = 0; const allein = RG.L.length < 2; a.cd = rnd(.45, m.big ? 1.5 : 1.35) * (m.boss ? .8 : 1) * (allein ? .7 : 1); a.str = Math.random() < .5 ? 1 : -1; const ar = kart(a); if (ar !== 'wand' && ar !== 'fern' && ar !== 'tot' && (!m.boss || Math.random() < .5) && (!allein || Math.random() < .55)) { a.rueck = rnd(.5, .95); if (ar === 'mensch' && G.lvlOf(a) > 7 && Math.random() < .35) a.rueck = a.hopp = .4; } }
}
/* Zwei Klingen treffen sich: Funken, beide taumeln auseinander */
function klirren(a) {
  const p = G.p, x = (a.x + p.x) / 2, z = (a.z + p.z) / 2, y = p.y + 1.35, w = Math.atan2(a.x - p.x, a.z - p.z); AU.play('parry'); AU.play('clang'); G.burst(x, y, z, 46, [2.6, 1.9, .8], 6.5, { s: .03, gr: 9, life: .6 }); G.star(x, y, z, [3.6, 3, 1.8], 1.2, .18); G.ring(x, y, z, [1.4, 1.1, .6], .1, 8, .24); G.flash(x, y, z, [4, 3, 1.5], 10, .24); G.slow = Math.max(G.slow || 0, .16); G.shake = .2; UI.vib(20); say3(a, 'Klingen kreuzen');
  a.atk = null; a.dran = 0; a.cd = .4; a.stun = .34; a.hitT = .3; a.fw = [Math.sin(w) * 6, Math.cos(w) * 6, .2]; p.fw = [-Math.sin(w) * 4.5, -Math.cos(w) * 4.5, .18];
}

/* ---------- Aufgeben, Verrat, Wiederkehr ---------- */
/* Der letzte Mann einer Bande wirft manchmal die Waffe weg */
function gnade(t) {
  const m = t.m; if (!t.mon || !m.hum || m.boss || t.nt || t.gn !== undefined || t.hp > t.hpMax * .24 || t.st !== 'chase') return; for (const b of RG.L) if (b !== t && b.mon && b.m.hum && b.hp > 0) return; t.gn = 0; if (Math.random() > .55) return;
  t.gn = 1; t.st = 'gnade'; t.foe = t.drawn = 0; t.hideW = 1; t.atk = null; t.guard = t.stun = t.open = t.rueck = t.dran = 0; t.gT = G.t; t.falsch = Math.random() < .25; if (G.focus === t) { G.focus = null; G.locked = 0; } AU.play('clang', .5); RG.ruf = 0; rufe(t, 'gnade', 2);
}
function flehen(a, dt, d) {
  const p = G.p; a.spd = 0; if (a.frei > 0) { a.frei -= dt; const y = Math.atan2(a.x - p.x, a.z - p.z); goTo(a, a.x + Math.sin(y) * 9, a.z + Math.cos(y) * 9, 5, dt); gang(a); a.act = a.spd > 2.6 ? 'run' : 'walk'; if (a.frei <= 0 || d > 34) { a.weg = 1; const i = G.actors.indexOf(a); if (i >= 0) { G.actors = G.actors.filter(b => b !== a); } } return boden(a, dt); }
  a.act = 'gnade'; const zu = Math.atan2(p.x - a.x, p.z - a.z); turn(a, zu, 3, dt); boden(a, dt);
  if (a.falsch && G.t - a.gT > 2.2 && d < 6 && Math.abs(angDiff(p.yaw, zu + Math.PI)) > 1.8) { a.falsch = 0; a.st = 'chase'; a.foe = a.drawn = 1; a.hideW = 0; a.hp = Math.max(a.hp, a.hpMax * .3); a.dran = 5; a.cd = 0; RG.ruf = 0; rufe(a, 'verrat', 2); say3(a, 'Verrat!'); AU.play('warn'); return; }
  if (d > 30) { G.gone[a.id] = a.k; G.actors = G.actors.filter(b => b !== a); }
}
G.verschonen = a => {
  if (a.st !== 'gnade' || a.frei) return; const m = a.m, n = Math.round((m.gold || 14) * rnd(.7, 1.1)); a.falsch = 0; a.frei = 9; G.gone[a.id] = a.k; G.kills[a.tag] = (G.kills[a.tag] || 0) + 1; const d = G.lvlOf(a) - G.p.lvl; G.gold(n); G.xp(Math.max(1, Math.round((m.xp || 0) * xpAnteil(d) * 1.2))); G.flag.milde = (G.flag.milde || 0) + 1; RG.ruf = 0; rufe(a, 'dank', 2);
};
/* Tote ohne Herrn setzen sich gelegentlich wieder zusammen. Ein schwerer Schlag, Feuer oder ein Tritt nach dem Liegenden macht Schluss damit. */
function wiederAuf(t, src, o) {
  const m = t.m; if (!t.mon || !m.dead || m.boss || m.big || t.rig !== 'human' || t.wauf || o.heavy || o.magic || o.crit || !src || !src.isP || G.p.lvl < 3 || Math.random() > .28) return false;
  t.wauf = 1; t.hp = 1; t.st = 'liegt'; t.lt = rnd(2.8, 4.2); t.act = 'dead'; t.dv = pick([0, 2, 3]); t.atk = null; t.guard = t.stun = t.open = t.dran = t.rueck = 0; AU.play('fall'); return true;
}
function liegen(a, dt) { a.lt -= dt; a.act = 'dead'; a.spd = 0; a.guard = 0; if (a.lt < 1.1 && !a.lw2) { a.lw2 = 1; say3(a, 'Steht wieder auf!'); AU.mon(a.m.snd, .5); } if (a.lt < 1.1 && Math.random() < dt * 14) a.imp = [rnd(-3, 3), rnd(-3, 3), rnd(-2, 2)]; if (a.lt <= 0) { a.st = 'chase'; a.foe = 1; a.hp = Math.round(a.hpMax * .4); a.cd = .8; a.act = 'zidle'; a.dkT = 0; AU.mon(a.m.snd, 1); G.ring(a.x, a.y + .3, a.z, [.4, 1.2, 1], .3, 6, .4); G.burst(a.x, a.y + .4, a.z, 22, [.3, .9, .7], 2, { gr: -1 }); } boden(a, dt); }
const boden = (a, dt) => { const g = World.ground(a.x, a.z, a.y); a.y = lerp(a.y, g, 1 - Math.exp(-dt * 12)); if (a.zone === 'world') { const w = waterAt(a.x, a.z); if (w - g > 1.1) a.y = Math.max(a.y, w - (a.m && a.m.dead ? 1.1 : .55)); } };
/* Rückstoß: [vx, vz, Dauer] klingt gleichmäßig aus */
const stossWeg = (a, dt) => { const f = a.fw; if (!f) return; const t = Math.min(dt, f[2]), k = clamp(f[2] / .25, .2, 1); move(a, f[0] * k, f[1] * k, t); f[2] -= dt; if (f[2] <= 0) a.fw = null; };

/* ---------- Wahrnehmung ---------- */
/* Gegner sehen nach vorn, hinter sich hören sie nur, und durch Wände gar nicht. Wer den Helden schon mit einem anderen kämpfen sieht, schaut zu,
   solange man ihm nicht zu nahe kommt. So lässt sich aus jeder Gruppe ein einzelner weglocken. */
const merkt = (a, leise) => {
  const p = G.p, m = a.m; if (m.blind) return p.spd > 2.6 || p.swing ? 17 : p.spd > .5 ? tal('schl') ? 2.6 : 6 : 1.4; let r = m.si * (m.boss ? .85 : .62) * leise * (a.st === 'sleep' ? .35 : 1); if (a.st !== 'alert') { const w = Math.abs(angDiff(a.yaw, Math.atan2(p.x - a.x, p.z - a.z))); r *= w > 2 ? .5 : w > 1.25 ? .75 : 1; } return r;
};
const andrer = a => { if (a.m.boss) return 0; for (const b of RG.L) if (b !== a && b.kd < 15 && !(a.rudel && b.rudel === a.rudel)) return 1; return 0; };
/* ---------- Kreaturen ---------- */
function mon(a, dt) {
  if (a.helfer) return helfer(a, dt); const p = G.p, m = a.m, d = dist2(a, p) - a.r; a.clock += dt; a.flash = Math.max(0, (a.flash || 0) - dt * 5); a.hitT = Math.max(0, (a.hitT || 0) - dt);
  if (a.st === 'dead') { a.dt += dt; a.act = 'dead'; a.spd = 0; return; } if (a.fw) stossWeg(a, dt);
  if (a.st === 'liegt') return liegen(a, dt); if (a.st === 'gnade') return flehen(a, dt, d);
  if (a.frozen > 0) { a.frozen -= dt; a.clock -= dt; if (Math.random() < .3) G.part({ x: a.x + rnd(-.5, .5), y: a.y + rnd(1.5), z: a.z + rnd(-.5, .5), vx: 0, vy: .2, vz: 0, s: .08, r: .5, g: .9, b: 1.4, life: .5 }); }
  if (G.t - (a.pzT || -9) > 1.6) a.pz = Math.max(0, (a.pz || 0) - dt * 14); /* Wer nachsetzt, hält die Haltung unten; wer sich Zeit lässt, fängt von vorn an */ a.open = Math.max(0, (a.open || 0) - dt); a.guard = Math.max(0, (a.guard || 0) - dt);
  if (a.stun > 0) { a.stun -= dt; a.spd *= .8; a.sturm = null; if (a.rig === 'human' && !a.frozen) a.act = a.open > 0 ? 'stagger' : 'hit'; else if (a.rig === 'quad') a.act = 'idle'; return boden(a, dt); } if (m.peace) return tame(a, dt, d);
  const night = G.time > 21 || G.time < 5.5, pd = p.hp > 0 && G.zone === a.zone ? d : 999, quiet = (p.spd < 2.2 ? tal('schl') ? .3 : .6 : 1) * Werte.leise(), zomb = m.look.zomb, voll = m.si * (m.boss ? .85 : .62) * quiet, nah = Math.max(2.6, voll * .55), sieht = merkt(a, quiet), zu = pd < 40 && andrer(a);
  if (a.st === 'idle' || a.st === 'sleep') {
    a.wait -= dt; a.drawn = a.weapon && !m.hum ? 1 : 0; const sl = night && !m.dead && a.zone === 'world' && !m.pack;
    if (sl) { a.st = 'sleep'; a.spd = 0; a.act = m.rig === 'human' ? 'ground' : 'sleep'; }
    else { if (a.st === 'sleep') a.st = 'idle'; if (a.wait > 0) { a.spd = lerp(a.spd, 0, dt * 6); a.act = m.rig === 'quad' && a.eat ? 'eat' : zomb ? 'zidle' : 'idle'; } else { if (!a.go) { const r = rnd(TAU), q = rnd(2, m.boss ? 4 : 7); a.go = [a.hx + Math.cos(r) * q, a.hz + Math.sin(r) * q]; a.gt = 6; } a.gt -= dt; goTo(a, a.go[0], a.go[1], 1.2, dt); a.act = zomb ? 'zomb' : 'walk'; if (Math.hypot(a.x - a.go[0], a.z - a.go[1]) < .8 || a.gt < 0) { a.go = null; a.wait = rnd(2, 7); a.eat = Math.random() < .5; } } }
    if (pd < (zu ? Math.min(sieht, 4.2) : sieht) && Math.abs(p.y - a.y) < 9 && (pd < 2.5 || sicht(a))) { a.st = 'alert'; a.al = 0; AU.mon(m.snd, .5); }
  }
  else if (a.st === 'alert') { // Drohen: Wer jetzt zurückweicht, wird in Ruhe gelassen
    a.al += dt; a.spd *= .8; turn(a, Math.atan2(p.x - a.x, p.z - a.z), 5, dt); a.drawn = a.weapon ? 1 : 0; a.act = zomb ? 'zidle' : m.rig === 'human' && a.weapon ? 'fight' : m.rig === 'quad' ? 'droh' : 'idle'; if (m.rig === 'quad' && a.al > 1.1 && !a.kn2) { a.kn2 = 1; AU.mon(m.snd, .8); }
    if (m.hum && a.al > .2 && !a.warn) { a.warn = 1; G.say(a, a.k === 'jorg' ? 'Brandt schickt mir einen Botenjungen? Dann nimm ihm das hier mit zurück!' : pick(['Halt! Hier kommst du nicht weiter.', 'Falscher Weg, Bürschchen.', 'Noch ein Schritt, und du bleibst für immer hier.'])); } if (zu) a.al = Math.min(a.al, 1.6); if (zu ? pd < Math.min(nah, 3.4) : pd < nah || a.al > (m.rig === 'quad' ? 3.2 : 2.6) && pd < voll * 1.1) { a.kn2 = 0; wake(a); AU.mon(m.snd, .8); } else if (pd > voll * 1.35 + (zu ? 3 : 0)) { a.kn2 = 0; a.st = 'idle'; a.wait = rnd(1, 3); }
  }
  else if (a.st === 'chase') {
    if (m.boss && !a.ph2 && a.hp < a.hpMax * .5 && a.hp > 0) { a.sturm = null; G.phase2(a); return; }
    if (m.speit && !a.atk && d > 6 && d < 22 && (a.cd || 0) <= 0 && Math.random() < dt * 1.3) { a.atk = { t: 0, a: 's0', hit: 0, sp: 1, unb: 1 }; AU.mon(m.snd, 1); return; }
    const hd = Math.hypot(a.x - a.hx, a.z - a.hz); a.jagd = pd > (kart(a) === 'fern' ? Math.max(11, m.re + 3) : 11) ? (a.jagd || 0) + dt : 0; if (pd > 38 || (hd > 48 && !m.boss) || a.jagd > (m.boss ? 14 : 8) && !a.weg1 && !a.nt || p.hp <= 0) { a.jagd = 0; a.st = 'back'; a.path = null; a.atk = a.sturm = null; a.dran = 0; return; }
    { const z = meint(a); ringen(a, dt, z === p ? d : dist2(a, z) - a.r); }
  } else if (a.st === 'back') { goTo(a, a.hx, a.hz, m.sp * .6, dt); a.act = 'walk'; a.hp = Math.min(a.hpMax, a.hp + dt * a.hpMax * .08); if (Math.hypot(a.x - a.hx, a.z - a.hz) < 2) { a.st = 'idle'; a.path = null; a.warn = 0; } else if (pd < nah * .8 && !zu && sicht(a)) wake(a); }
  a.ph += a.spd * dt * (m.rig === 'quad' ? 2.5 / (m.look.scale || 1) : 1.8 / Math.sqrt(m.look.scale || 1)); boden(a, dt); if (m.rig === 'wisp' && G.t % .1 < dt) G.part({ x: a.x, y: a.y + 1.3, z: a.z, vx: rnd(-.3, .3), vy: rnd(-.2, .4), vz: rnd(-.3, .3), s: .3, r: .18, g: .5, b: .42, life: .8 });
}

/* ---------- Verbündete ---------- */
/* a.helfer = 1. Sie suchen sich den nächsten Feind, schlagen im eigenen Takt und kehren sonst auf ihren Posten [x, z] oder zum Helden zurück. Fallen sie, stehen sie nach einer Weile wieder auf. */
function helfer(a, dt) {
  const p = G.p; a.clock += dt; a.flash = Math.max(0, (a.flash || 0) - dt * 5); a.hitT = Math.max(0, (a.hitT || 0) - dt); a.at = 0; a.tool = null; a.hideW = 0; a.foe = 0; if (a.fw) stossWeg(a, dt);
  if (a.st === 'knock' || a.act === 'knock') { a.kt = (a.kt || 14) - dt; if (a.wachT !== undefined && !(a.kt < a.wachT - G.t + .5)) a.kt = Math.max(0, a.wachT - G.t); a.act = a.kt < 1.1 && a.near && a.st === 'knock' ? 'gnade0' : 'knock'; a.spd = 0; if (a.kt <= 0) { a.hp = Math.round(a.hpMax * .6); a.st = 'routine'; a.act = 'idle'; a.kt = 0; } return boden(a, dt); }
  if (a.stun > 0) { a.stun -= dt; a.act = 'hit'; return boden(a, dt); } a.zw = (a.zw || 0) - dt; if (a.zw <= 0 || a.zf && !(a.zf.hp > 0 && a.zf.st === 'chase')) { a.zw = .5; let b = null, bs = 15; for (const q of G.nah) if (q.mon && q.foe && q.hp > 0 && q.st === 'chase' && q.zone === a.zone) { const d = dist2(q, a) - (q.zl === a ? 4 : 0); if (d < bs) { bs = d; b = q; } } if (!a.hk) a.zf = b; }
  const z = a.zf; if (z) { const d = dist2(a, z) - (z.r || .4), zu = Math.atan2(z.x - a.x, z.z - a.z), k = a.hk; a.drawn = a.weapon ? 1 : 0;
    if (k) { k.t += dt / (a.m.dur || .85); a.act = k.a; a.at = clamp(k.t, 0, 1); if (k.t < .42) turn(a, zu, 6, dt); a.spd = lerp(a.spd, 0, dt * 8); if (k.t > .22 && k.t < .5 && d > .9) move(a, Math.sin(a.yaw) * 4, Math.cos(a.yaw) * 4, dt); if (!k.hit && k.t > .5) { k.hit = 1; AU.play('swing', .35); if (d < 2.3 && z.hp > 0 && Math.abs(angDiff(a.yaw, zu)) < 1) { hurt(z, (a.at0 || 30) * rnd(.8, 1.2), a, {}); if (!(z.m && z.m.big)) z.fw = [Math.sin(zu) * 2, Math.cos(zu) * 2, .15]; } } if (k.t >= 1) { a.hk = null; a.cd = rnd(.6, 1.6); } }
    else { a.cd = (a.cd || 0) - dt; if (d > 1.75) { goTo(a, z.x, z.z, 4.9, dt); a.act = a.spd > 2.6 ? 'frun' : 'walk'; } else { turn(a, zu, 7, dt); a.spd = lerp(a.spd, 0, dt * 8); a.act = 'fight'; if (a.cd <= 0) { a.hk = { t: 0, a: !a.weapon ? pick(['punch', 'punch2']) : (a.wlen || 0) > 1.02 ? pick(['t0', 't1', 't2']) : pick(['s0', 's1', 's3']), hit: 0 }; if (Math.random() < .3) AU.voc('effort', a.look.fem, .2); } } }
  } else { a.hk = null; const o = a.posten || [p.x, p.z], d = Math.hypot(a.x - o[0], a.z - o[1]), R = a.posten ? .8 : 3.6; if (d > R || a.lauf && d > R * .7) { a.lauf = 1; goTo(a, o[0], o[1], d > 6 ? 4.8 : 2.2, dt); a.act = a.spd > 2.6 ? 'frun' : 'walk'; } else { a.lauf = 0; a.spd *= .8; a.act = a.drawn && a.weapon ? 'fight' : 'idle'; if (a.blick !== undefined) turn(a, a.blick, 4, dt); } }
  a.ph += a.spd * dt * 1.8; boden(a, dt);
}

/* ---------- Der Held ---------- */
/* Hieb nach Richtung: l und r schlagen dorthin und gehen einen Schritt mit, v sticht oder spaltet, z schneidet und springt zurück, leer ist die gewohnte Folge */
const richtung = () => { const p = G.p; if (Math.hypot(G.inp.mx, G.inp.mz) < .4) return ''; const f = G.focus, b = f && dist2(f, p) < 7 ? Math.atan2(f.x - p.x, f.z - p.z) : G.cam.yaw, q = angDiff(b, moveYaw()), w = Math.abs(q); return w < .8 ? 'v' : w > 2.3 ? 'z' : q > 0 ? 'l' : 'r'; };
/* Schlagfolge nach Können (Einhand oder Zweihand): So viele Hiebe sitzen hintereinander. Ab Kämpfer ist der letzte ein Abschluss, der jede Deckung bricht, ab Meister steckt ein Drehhieb darin. */
const folge = kn => kn < 20 ? 2 : kn < 30 ? 3 : kn < 45 ? 4 : kn < 60 ? 5 : kn < 75 ? 6 : kn < 90 ? 7 : 8;
const FOLGT = [[20, 'drei Hiebe hintereinander'], [30, 'vier Hiebe, der letzte bricht jede Deckung'], [45, 'fünf Hiebe'], [60, 'sechs Hiebe, darin ein Drehhieb'], [75, 'sieben Hiebe'], [90, 'acht Hiebe, der letzte ist ein Sprunghieb']];
function startSwing(i, n, heavy, good) {
  const p = G.p, w = p.eq.w && IT[p.eq.w], two = w && w.two, L = CHAIN(w); if (G.opt.al !== 0) hiebziel(); const f0 = G.focus; let ri = heavy ? '' : richtung();
  const foes = heavy ? G.nah.filter(a => a.foe && a.hp > 0 && a.zone === G.zone && dist2(a, p) < 4).length : 0, lauf = !heavy && !n && w && p.spd > 4.3 && (!ri || ri === 'v') ? 1 : 0;
  const kn = two ? p.zwei : p.mel, fin = !heavy && w && kn >= 30 && n === folge(kn) - 1 ? 1 : 0, dreh = !heavy && !fin && w && kn >= 60 && n === 3 ? 1 : 0; if (fin || dreh) ri = '';
  const nm = heavy ? (!w ? 'punch' : foes > 1 || (n > 1 && !two) ? 'h1' : 'h0') : fin ? kn >= 90 ? 'h0' : kn >= 60 ? 'h1' : two ? 't2' : 's2' : dreh ? 'h1' : !w ? L[i % 2] : lauf ? two ? 't2' : 's2' : ri === 'l' ? two ? 't0' : 's0' : ri === 'r' || ri === 'z' ? two ? 't1' : 's1' : ri === 'v' ? two ? 't2' : i % 2 ? 's2' : 's3' : L[i % L.length];
  const wk = n > 0 && (ri === 'l' && p.lri === 'r' || ri === 'r' && p.lri === 'l') ? 1 : 0; p.lri = ri; p.wkn = wk ? (p.wkn || 0) + 1 : 0; if (p.wkn >= 3 && kn >= 30) { p.wkn = 0; p.edge = Math.max(p.edge || 0, 1.3); say3(p, 'Klingentanz'); }
  p.swing = { a: nm, i, n, t: 0, ri, wk, lauf, fin, dreh, kf: fin ? kn >= 90 ? 1.9 : 1.55 : dreh ? .9 : lauf ? 1.3 : ri === 'z' ? .85 : nm === 's2' || nm === 't2' ? 1.14 : wk ? 1.1 : 1, dur: SWING[nm].dur * (kn < 20 ? 1.18 : kn < 30 ? 1.12 : 1.08) * (wk ? .86 : 1) * (fin ? .84 : dreh ? .72 : 1) * (heavy && tal('wucht') ? .85 : 1) / (1 + kn / 260), hit: 0, heavy, good, kn, seen: new Set() };
  const f = G.focus; if (f && dist2(f, p) < 7) p.yaw += clamp(angDiff(p.yaw, Math.atan2(f.x - p.x, f.z - p.z)), -1.6, 1.6); else if (Math.hypot(G.inp.mx, G.inp.mz) > .3) p.yaw = moveYaw(); setTimeout(() => AU.play(two || heavy || fin ? 'swing2' : 'swing'), p.swing.dur * 300); if (heavy || fin || lauf || n > 0 && Math.random() < .6 || Math.random() < .4) AU.voc('effort', 0, heavy || lauf || fin ? .42 : .20 + Math.min(n, 4) * .04);
}
/* Bewegung im Hieb zusätzlich zum Vorstoß: seitlicher Schritt oder Satz zurück */
const hiebSchritt = (s, h, yaw, v) => { if (s.ri === 'l' || s.ri === 'r') { if (s.t > .10 && s.t < h + .06) { const q = (s.ri === 'l' ? 1 : -1) * 2.7; v[0] += Math.cos(yaw) * q; v[1] -= Math.sin(yaw) * q; } } else if (s.ri === 'z' && s.t > h + .02) { const q = s.t < h + .36 ? 6.4 : 1; v[0] = -Math.sin(yaw) * q; v[1] = -Math.cos(yaw) * q; } };
/* Könnensstufe: 0 Anfänger (beide Hände am Griff), 1 Kämpfer, 2 Meister. Gegner richten sich nach ihrer Stufe. */
const kstVon = l => l < 5 ? 0 : l < 12 ? 1 : 2;

/* ---------- Lernen ---------- */
/* Lehrer rufen das über die Oberfläche: Mana steigt je Lektion um zehn, alles andere um fünf. Neue Schlagfolgen werden angesagt. */
G.lektion = f => { const p = G.p, v0 = p[f]; p[f] += f === 'mpMax' ? 10 : 5; if (f === 'mpMax') p.mp += 10; if (f === 'mel' || f === 'zwei') for (const [ab, was] of FOLGT) if (v0 < ab && p[f] >= ab) UI.banner(f === 'mel' ? 'Einhand' : 'Zweihand', was); if (f === 'bowS' && [30, 60, 90].some(q => v0 < q && p[f] >= q)) UI.banner('Bogen', 'Du spannst schneller'); };
/* Was das Können gerade bringt, in einem Satz für Lehrer und Heldenseite */
G.koennen = f => { const v = G.p[f]; if (f === 'bowS') return `${(1.35 / (1.4 + v * .026)).toFixed(1).replace('.', ',')} Sekunden je Schuss`; const n = FOLGT.find(q => v < q[0]); return `${folge(v)} Hiebe${v >= 30 ? ' mit Abschluss' : ''}${n ? `, ab ${n[0]}: ${n[1]}` : ''}`; };
{ const i0 = Content.install; Content.install = () => { i0(); const r0 = G.restore, f0 = G.fresh; G.fresh = (...a) => { const r = f0(...a); G.flag.f14 = 1; return r; }; G.restore = s => { const r = r0(s); if (!G.flag.f14) { G.flag.f14 = 1; for (const c in ZIRKEL) if (G.p.tal[c]) G.p.mpMax += ZIRKEL[c] - 10; } return r; }; }; }

/* ---------- Essen im Gehen ---------- */
/* Ein Tipp nimmt die Speise, die zur Wunde passt: die kleinste, die reicht, sonst die größte. Rohes Fleisch und Kräuter bleiben im Beutel. Sie heilt langsam, ein Treffer unterbricht sie. */
const ESSBAR = id => { const it = IT[id]; return it && it.t === 'f' && it.hp > 0 && id !== 'roh'; };
G.speisen = () => { const v = G.p.inv; let n = 0; for (const id in v) if (v[id] > 0 && ESSBAR(id)) n += v[id]; return n; };
G.quickEat = () => { const p = G.p; if (G.mode !== 'play' || p.hp <= 0 || p.swim) return; if (p.swing || p.roll > 0 || p.shoot || p.casting) return merke('quickEat'); const L = Object.keys(p.inv).filter(id => p.inv[id] > 0 && ESSBAR(id)).sort((a, b) => IT[a].hp - IT[b].hp); if (!L.length) { AU.play('locked'); return UI.toast('Nichts Essbares im Beutel. Händler und Wirte verkaufen etwas.'); } const fehlt = p.hpMax - p.hp - (p.heal || 0); if (fehlt <= 0) return UI.toast(p.heal > 0 ? 'Du kaust noch' : 'Du bist nicht verletzt'); const id = L.find(i => IT[i].hp >= fehlt) || L[L.length - 1]; G.use(id); UI.dirty = 1; say3(p, IT[id].n); };
