'use strict';
/* Bestien: acht Ungeheuer nach dem Bild des Spielers. Ihre Körper sind fertige Sätze (kleid.js, gebaut mit bau/bestien), hier stehen Werte, Plätze und Eigenheiten.
   Rattenmann: fällt er, fällt er auseinander. Blinder Mahr: sieht nichts, hört jeden Schritt. Häutling: schnell und wund. Hirschkultist: Magier, meist beim Ritual. Knochenvogel: stürmt.
   Verwurzelter Ritter: steht wie eine Statue im Wald. Der Genähte: vier Arme. Eintreiber: bewegt sich nur, wenn man wegsieht (Ablauf in ereignis.js).
   Lädt nach schrecken.js und vor mass.js. Listen nur hinten verlängern, die Plätze stehen in Spielständen. */
{
  const B = { skin: 0x5a4c40, hair: 0, top: 0x2a2620, sleeve: 0x2a2620, skirt: 'robe', skirtC: 0x24201c, pants: 0x1e1a16, boots: 0x1a1612, hat: 'hood', hatC: 0x1e1a16 };
  const N = {
    ratmann: { n: 'Rattenmann', lvl: 6, rig: 'human', hp: 175, at: 44, ar: 8, sp: 2.9, xp: 150, si: 12, re: 1.95, rad: .5, dur: 1.15, swing: 'claw', platzt: 1, look: { ...B, foto: 'rat', zomb: 1, scale: 1.08 }, loot: { fell: .6, gold: 0 }, snd: 'squeak' },
    mahr: { n: 'Blinder Mahr', lvl: 9, rig: 'human', hp: 185, at: 58, ar: 8, sp: 5.2, xp: 205, si: 16, re: 2.1, rad: .42, dur: .82, swing: 'claw', blind: 1, kart: 'rudel', look: { ...B, foto: 'mahr', scale: 1.08 }, loot: { mana: .25 }, snd: 'moan' },
    haeutling: { n: 'Häutling', lvl: 11, rig: 'human', hp: 225, at: 72, ar: 6, sp: 5.9, xp: 270, si: 16, re: 2.05, rad: .42, dur: .70, swing: 'claw', kart: 'rudel', look: { ...B, foto: 'haut', scale: 1.06 }, loot: { heil: .25 }, snd: 'growl' },
    kultist: { n: 'Hirschkultist', lvl: 9, rig: 'human', hp: 150, at: 52, ar: 10, sp: 3.6, xp: 205, si: 15, re: 10, rad: .4, dur: 1.3, magic: 1, swing: 'cast', look: { ...B, foto: 'kult', scale: 1.05 }, loot: { mana: .45, r_glut: .12, obolus: .35 }, snd: 'moan' },
    aasvogel: { n: 'Knochenvogel', lvl: 13, rig: 'human', hp: 330, at: 86, ar: 14, sp: 5, xp: 370, si: 17, re: 2.5, rad: .6, dur: .95, swing: 'claw', dead: 1, kart: 'stoss', schrei: 1, look: { ...B, foto: 'vogel', scale: 1.3 }, loot: { knochen: .8 }, snd: 'caw' },
    wurzelritter: { n: 'Verwurzelter Ritter', lvl: 13, rig: 'human', hp: 410, at: 94, ar: 46, sp: 3.6, xp: 400, si: 7.5, re: 2.6, rad: .5, dur: 1.05, wp: 'zweih', dead: 1, lauer: 1, look: { ...B, foto: 'ritter', scale: 1.12 }, loot: { stahl: .4, heil2: .25 }, snd: 'rattle' },
    /* Dämonen der letzten Welt (Land 2) nach Davids Bildern. Körper: bau/atelier/daemonbau.py, Zuteilung in arten.js. Plätze vergeben die Gebiete */
    hornteufel: { n: 'Hornteufel', lvl: 25, rig: 'human', hp: 350, at: 106, ar: 20, sp: 5.7, xp: 340, si: 17, re: 2.0, rad: .40, dur: .74, land: 2, swing: 'claw', kart: 'rudel', look: { ...B, foto: 'qdaem1', mensch: 1, kopfb: 0, scale: .73 }, loot: { heil2: .15 }, snd: 'growl' },
    kettenbuesser: { n: 'Kettenbüßer', lvl: 26, rig: 'human', hp: 580, at: 126, ar: 32, sp: 4.3, xp: 450, si: 12, re: 2.3, rad: .42, dur: .95, land: 2, swing: 'claw', dead: 1, kauert: 1, look: { ...B, foto: 'qdaem4', mensch: 1, kopfb: 0, scale: 1.03 }, loot: { stahl: .3, heil2: .2 }, snd: 'rattle' },
    bauchmaul: { n: 'Bauchmaul', lvl: 27, rig: 'human', hp: 760, at: 148, ar: 24, sp: 4.4, xp: 540, si: 15, re: 2.35, rad: .55, dur: 1.0, land: 2, swing: 'claw', kart: 'stoss', look: { ...B, foto: 'qdaem3', mensch: 1, kopfb: 0, zomb: 1, scale: 1.11 }, loot: { heil2: .3 }, snd: 'moan' },
    lavaschinder: { n: 'Lavaschinder', lvl: 29, rig: 'human', hp: 2000, at: 175, ar: 60, sp: 3.0, xp: 1450, si: 15, re: 3.7, rad: 1, dur: 1.45, big: 1, land: 2, swing: 'slam', look: { ...B, foto: 'qdaem2', mensch: 1, kopfb: 0, scale: 1.34 }, loot: { stahl: .5, heil2: .5 }, snd: 'roar' },
    genaehter: { n: 'Der Genähte', lvl: 15, rig: 'human', hp: 1080, at: 118, ar: 22, sp: 3.3, xp: 720, si: 14, re: 3.6, rad: 1, dur: 1.35, big: 1, swing: 'slam', look: { ...B, foto: 'riese', scale: 1.6 }, loot: { heil2: .7, obolus: 1 }, snd: 'roar' },
  };
  for (const k in N) { N[k].look = LK(N[k].look); delete N[k].loot.gold; MON[k] = { ...N[k], key: k }; }
  /* Der Stehende der Nacht bekommt sein wahres Gesicht */
  if (MON.stehender) { Object.assign(MON.stehender, { n: 'Eintreiber', loot: { obolus: 1 } }); MON.stehender.look = LK({ ...B, foto: 'ein', scale: 1.12 }); }

  SPAWN[1].push(
    ['ratmann', 178, 150, 1, 0], ['ratmann', 156, -178, 1, 0], ['ratmann', 30, -122, 1, 0],
    ['mahr', -156, 522, 1, 0], ['mahr', -22, 494, 1, 0], ['mahr', 28, 444, 1, 0], ['mahr', -200, 452, 1, 0], ['mahr', 200, 430, 1, 0],
    ['haeutling', -82, 618, 1, 0], ['haeutling', -18, 644, 1, 0],
    ['aasvogel', -182, 798, 1, 0], ['aasvogel', 138, 788, 1, 0], ['aasvogel', 172, 812, 1, 0],
    ['wurzelritter', -202, 888, 1, 0], ['wurzelritter', -102, 906, 1, 0], ['wurzelritter', 134, 978, 1, 0], ['wurzelritter', 140, 324, 1, 0],
    ['genaehter', -194, 1108, 1, 0], ['genaehter', 202, 1036, 1, 0], ['genaehter', -142, 938, 1, 0]);

  /* In den Verliesen treten sie an die Stelle einzelner Gewöhnlicher: [wer weicht, wer kommt, jeder wievielte] */
  const TAUSCH = { kanal: [['hafenratte', 'ratmann', 3]], wurzel: [['gerippe', 'mahr', 2]], spiegel: [['scherbe', 'mahr', 5]], pfand: [['namenloser', 'haeutling', 3]], kerker: [['namenloser', 'haeutling', 2], ['kerkerknecht', 'genaehter', 5]], ebba: [['gerippe', 'aasvogel', 3]], abbey: [['toter', 'wurzelritter', 4]] };
  const wer = (k, id, zone) => { const T = TAUSCH[zone]; if (!T || !id) return k; const m = /^(\w+)\.(\d+)$/.exec(id); if (!m || m[1] !== zone) return k; for (const [a, b, n] of T) if (k === a) { let q = 0; const S = World.dun[zone].spawns, M = DUNMON[zone]; for (let i = 0; i < +m[2]; i++) if (M[S[i].k] === a) q++; return q % n === n - 1 ? b : k; } return k; };

  /* ---------- Ritualplatz im Rotwald ---------- */
  const RIT = [118, 360], R3 = [0, 1, 2].map(i => { const w = .5 + i / 3 * TAU; return [RIT[0] + Math.sin(w) * 3.3, RIT[1] + Math.cos(w) * 3.3]; });
  R3.forEach(([x, z], i) => QSPAWN.push(['rit' + i, 'kultist', x, z, 1, 0, 'kultist', () => 1])); QSPAWN.push(['kos', 'kultist', 158, 840, 1, 0, 'kultist', () => G.ch > 1]);
  KAHL.push([RIT[0], RIT[1], 7]);
  { const b0 = World.bauStadt; World.bauStadt = () => { b0(); const H = World.height, [x, z] = RIT, b = new MB(), y = H(x, z);
    BK.altar(b, x, z, .3, 0x5a5650, 0x2a0a0a); BK.blut(b, x, z, 1.1); BK.blut(b, x + .9, z + 1.1, .5); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU, X = x + Math.sin(w) * 5.2, Z = z + Math.cos(w) * 5.2, Y = H(X, Z); b.mat(MAT.bark, 0x3a2c22).beam(X, Y - .3, Z, X + Math.sin(w) * .25, Y + 2.3, Z + Math.cos(w) * .25, .055, .04); b.mat(MAT.bone, 0xb8ab8c); for (const s of [-1, 1]) { let px = X, py = Y + 2.25, pz = Z; const cx = Math.cos(w) * s, cz = -Math.sin(w) * s; for (const [a, h] of [[.16, .06], [.34, .20], [.42, .44]]) { const qx = X + cx * a, qz = Z + cz * a, qy = Y + 2.25 + h; b.beam(px, py, pz, qx, qy, qz, .018, .012); if (h > .1) b.beam(qx, qy, qz, qx + cx * .05 + Math.sin(w) * .1, qy + .2, qz + cz * .05 + Math.cos(w) * .1, .012, .004); [px, py, pz] = [qx, qy, qz]; } } if (i % 2) BK.schaedelhaufen(b, X + .5, Z, 5); World.circ(X, Z, .16, Y - 1, Y + 2.3, { thin: 1 }); }
    b.mat(MAT.cloth, 0x5a1a16); for (let i = 0; i < 12; i++) { const w = i / 12 * TAU, v = (i + 1) / 12 * TAU, r = 2.35, X = x + Math.sin(w) * r, Z = z + Math.cos(w) * r, U = x + Math.sin(v) * r, V = z + Math.cos(v) * r; b.beam(X, H(X, Z) + .03, Z, U, H(U, V) + .03, V, .035, .035); }
    commit(b, x, y + 1.4, z, 9, { far: 170 }); World.obb(x, z, 1.7, .9, .3, y - 1, y + 1.05); BK.licht(x, y + 1.7, z, 8, [1.5, .5, .2]); }; }

  /* ---------- Eigenheiten ---------- */
  const zerfall = t => { const n = 3; G.burst(t.x, t.y + .9, t.z, 34, [.34, .05, .04], 2.1, {}); AU.mon('squeak', 1); for (let i = 0; i < n; i++) { const w = i / n * TAU + rnd(1), x = t.x + Math.sin(w) * .8, z = t.z + Math.cos(w) * .8, r = makeMon('ratte', x, z, `${t.id}.r${i}`, 'schwarm', t.zone); r.m = { ...r.m, xp: 3, loot: {} }; r.y = t.y; r.yaw = w; r.kurz = 1; G.actors.push(r); wake(r); r.cd = .5 + i * .35; } };
  { const i0 = Content.install; Content.install = () => { i0();
    const d0 = window.die, m0 = window.makeMon; window.makeMon = (k, x, z, id, tag, zone = 'world') => { const q = zone === 'world' ? k : wer(k, id, zone); return m0(q, x, z, id, q === k ? tag : q, zone); };
    window.die = (t, src) => { const lebte = t.hp > 0 || t.st !== 'dead'; d0(t, src); if (lebte && t.mon && !t.helfer && t.m.platzt && t.st === 'dead') zerfall(t); }; }; }
  const hinweis = (f, s) => { if (!G.flag[f]) { G.flag[f] = 1; UI.toast(s); } };
  { const t0 = Content.tick; Content.tick = dt => { t0(dt); const p = G.p; if (!p || G.mode !== 'play') return;
    for (const a of G.nah) { const m = a.m; if (!m || !a.mon || a.hp <= 0 || a.zone !== G.zone) continue;
      if (m.blind) { const d = dist2(a, p); if (d < 26 && a.st !== 'idle') hinweis('mahrT', 'Er sieht nichts. Er hört jeden Schritt.'); if (a.st === 'chase' && !a.atk && p.spd < .5 && !p.swing && d > 2.7) { a.taub = (a.taub || 0) + dt; if (a.taub > 1.5) { a.taub = 0; const w = Math.atan2(p.x - a.x, p.z - a.z) + pick([-1, 1]) * rnd(.5, 1); Klug.suchen(a, a.x + Math.sin(w) * (d + 2), a.z + Math.cos(w) * (d + 2), 'horch'); AU.mon('moan', .5); } } else a.taub = 0; }
      else if (m.lauer) { if (a.st === 'idle' || a.st === 'sleep') { a.st = 'idle'; a.wait = 9; a.go = null; a.spd = 0; a.act = 'idle'; a.clock -= dt; a.auf = 0; if (p.hp > 0 && dist2(a, p) - a.r < 5.2 && Math.abs(p.y - a.y) < 4 && !andrer(a)) wake(a); } else if (!a.auf) { a.auf = 1; AU.mon('rattle', 1); AU.play('slam', .5); G.puff(a.x, a.y + .2, a.z, 16, [.18, .14, .09], 1.5, { o: .6, s: .35 }); if (a.st === 'alert') wake(a); G.shake = Math.max(G.shake || 0, .18); } }
      else if (m.kauert) { /* Kettenbüßer: kniet, bis jemand nah kommt, dann richtet er sich klirrend auf */ if (a.st === 'idle' || a.st === 'sleep') { a.st = 'idle'; a.wait = 9; a.go = null; a.spd = 0; a.act = 'beten'; a.auf = 0; if (p.hp > 0 && dist2(a, p) - a.r < 7 && Math.abs(p.y - a.y) < 4 && !andrer(a)) wake(a); } else if (!a.auf) { a.auf = 1; AU.mon('rattle', 1); if (a.st === 'alert') wake(a); } }
      else if (m.schrei && a.st === 'chase' && !a.schr) { a.schr = 1; AU.mon('caw', 1); AU.mon('roar', .45); if (dist2(a, p) < 18) G.shake = Math.max(G.shake || 0, .22); }
      else if (a.k === 'kultist' && a.st === 'idle' && Math.hypot(a.hx - RIT[0], a.hz - RIT[1]) < 5) { a.wait = 9; a.go = null; a.spd = 0; a.act = 'beten'; a.yaw = Math.atan2(RIT[0] - a.x, RIT[1] - a.z); } } }; }
  KRUF.eigen.kultist = ['Er nimmt dich Stück für Stück.', 'Knie nieder. Es tut nur einmal weh.', 'Dein Blut gehört schon jemandem.', 'Der Fluss hat keinen Grund. Du wirst es sehen.'];
  KRUF.eigen.stehender = ['Bezahlt ist bezahlt.', 'Dein Name steht auf der Liste.', 'Wir holen nur, was uns gehört.'];
}
