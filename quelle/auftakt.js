'use strict';
/* Auftakt: Der Held wacht ohne Hemd auf. Die beiden, die es ihm genommen haben, sitzen nicht weit weg an einem kalten Feuer.
   Ihr Lohn liegt ihnen unter der Zunge. Wer später noch einmal hinsieht, findet nur noch ihre Stiefel.
   Lädt nach wund.js und vor ziel.js. */
{
  const FX = -192, FZ = 143, SITZ = [['hemd_a', -193.35, 142.25, 1.05], ['hemd_b', -190.75, 142.05, -.92]], HAUT = 0xa89c8c;
  const HOSE = { pants: 0x3c342a, boots: HAUT, skin: 0xb0a698 };
  /* der Dieb ohne Hemd: Hosen und bloßer Oberkörper aus einem Bildsatz, sein Kopf bleibt derselbe */
  const NACKT = () => { const L = LK({ ...OHNE }); return { ...L, basis: L, mensch: 1, foto: 'henker', kopfb: 'kxd', haar: Menschen.HAAR.d, fahl: Menschen.TOD }; };
  const MIT = { ...IT.lumpen.L, ...HOSE, hair: 0x4a3a28, beard: 0x4a3a28 }, OHNE = { ...HOSE, top: HAUT, sleeve: HAUT, topM: MAT.skin, hair: 0x4a3a28, beard: 0x4a3a28 }, ZWEI = { ...HOSE, top: 0x5a4a3a, topM: MAT.leather, sleeve: 0x6a5c48, hair: 0x2a2018, scale: .96 };
  IT.obolus = { n: 'Schwarzer Tropfen', t: 'q', v: 0, i: 'coin', c: '#5a5664', x: 'Blut, hart wie Glas. Er wird in der Hand nicht warm.' };
  QUEST.hemd = { n: 'Das letzte Hemd' }; QI.hemd = [2, 1, 'An der Passstraße', 'wendel'];

  /* zusammengesunken im Sitzen: der eine vornüber, der andere mit dem Gesicht zum Himmel */
  AIR.totsitz = 1; POSE.totsitz = (T, t, ph, at) => { T[J.y] = -.77; T[J.gx] = -2.22; T[J.gk] = 2.04; T[J.bx] = -1.52; T[J.bk] = .10; T[J.gz] = .20; T[J.bz] = .26; T[J.lx] = -.34; T[J.le] = -.30; T[J.lz] = .16; T[J.ax] = -.46; T[J.ae] = -.42; T[J.az] = .20; T[J.sx] = .50; T[J.hx] = .62; T[J.hz] = .20; if (at) { T[J.sx] = .02; T[J.hx] = -.60; T[J.hz] = -.14; T[J.lx] = .34; T[J.ax] = .30; T[J.le] = -.10; T[J.ae] = -.10; T[J.lz] = .40; T[J.az] = .38; } };

  { const b0 = World.bauStadt; World.bauStadt = () => { b0(); const H = World.height, b = new MB(), y = H(FX, FZ); BK.blut(b, FX, FZ, .62, 0x1a1816); BK.blut(b, FX + .2, FZ - .1, .36, 0x4a4642);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = FX + Math.cos(a) * .72, z = FZ + Math.sin(a) * .72; b.push().at(x, H(x, z) + .02, z, a * 2.3).mat(MAT.rock, i % 2 ? 0x6e685e : 0x7c766a).ball(.17 + (i % 3) * .025, 7, 5, 1.1, .8, .95).pop(); }
    b.mat(MAT.bark, 0x1e1a16); for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4; b.beam(FX + Math.cos(a) * .5, y + .06, FZ + Math.sin(a) * .5, FX - Math.cos(a) * .2, y + .20 + i * .02, FZ - Math.sin(a) * .2, .055); }
    /* zwei Paar Stiefel, ordentlich nebeneinander */
    for (const [x0, z0, ry] of [[-192.85, 144.15, 2.7], [-191.55, 144.25, 3.0]]) for (const s of [-1, 1]) { const c = Math.cos(ry), q = Math.sin(ry), x = x0 + c * s * .10, z = z0 - q * s * .10; b.push().at(x, H(x, z) + .005, z, ry).mat(MAT.leather, 0x4a3524).lathe([[.055, 0], [.062, .04], [.050, .12], [.062, .30], [.056, .30], [.044, .13]], 9, 1, 1.15).pop(); b.push().at(x, H(x, z) + .005, z, ry); A.tr(b.m, 0, .035, .085); b.ball(.058, 7, 5, .92, .62, 1.75).pop(); }
    commit(b, FX, y + .4, FZ, 4, { far: 70 }); }; }

  const kippen = a => { a.eig = null; a.st = 'dead'; a.act = 'dead'; a.dt = 0; a.dkT = 0; a.dv = 1; KLANG.ort(KLANG.echt ? 'schlag' : 'stoss', a, .5, { r: .8 }); };
  const hemd = a => { a.tipp = null; set('hemd1'); G.p.gest = { a: 'loot', t: 1 }; kippen(a); a.look = NACKT(); G.give('lumpen'); G.gold(12); AU.play('pick'); G.note('hemd', 'Mein Hemd habe ich wieder, und mein Gold auch, auf die Münze genau. Die beiden Diebe sitzen tot am kalten Feuer. Ich finde keine Wunde. Nur ihre Stiefel haben sie ausgezogen und ordentlich danebengestellt. Dem anderen steht der Mund offen, und darin ist etwas Schwarzes. Das sehe ich mir an.'); };
  const muenze = a => { a.tipp = null; set('hemd2'); G.p.gest = { a: 'loot', t: .8 }; G.give('obolus', 2); if (typeof MUS !== 'undefined' && MUS.hades) MUS.hades(.45); G.done('hemd', 'Beiden Dieben lag ein schwarzer Tropfen unter der Zunge. Blut, hart wie Glas, und er wird in der Hand nicht warm. Mehr Blut war in keinem von beiden. Vielleicht weiß Wendel, was das bedeutet.', 25); UI.lies('Unter der Zunge', 'Ein Tropfen. Schwarz, eiskalt, hart wie Glas. Das ist Blut. Der andere hat auch einen. Mehr ist in den beiden nicht mehr drin. Sie sind so leicht wie ihre Hemden.'); };
  const tote = () => {
    if (!F('auft') || F('hemdweg')) return; SITZ.forEach(([id, x, z, yaw], i) => {
      const a = makeMon('raeuber', x, z, id, 'leiche'), liegt = !i && F('hemd1'); Object.assign(a, { n: 'Toter Dieb', k: 'leiche', look: liegt ? NACKT() : Menschen.kleide(LK({ ...(i ? ZWEI : MIT) }), i ? 'dieb2' : 'dieb1', { fahl: 1 }), yaw, hp: 0, st: liegt ? 'dead' : 'weg', act: liegt ? 'dead' : 'totsitz', at: i, dt: 99, dkT: 9, dv: 1, foe: 0, drawn: 0, weapon: null, hideW: 1, loot: {}, bl: 0, mund: i ? .9 : .2, clock: 1.2 });
      if (!liegt) { a.eig = () => { a.act = 'totsitz'; a.at = i; a.spd = 0; a.clock = 1.2; a.flash = 0; }; if (!i) a.tipp = { l: 'Das ist mein Hemd', f: () => hemd(a) }; else if (!F('hemd2')) a.tipp = { l: 'Ihm in den Mund sehen', f: () => muenze(a) }; } G.actors.push(a);
    });
  };
  { const p0 = populate; populate = () => { p0(); tote(); }; }
  { const i0 = Content.install; Content.install = () => { i0(); const f0 = G.fresh; G.fresh = (...a) => { const r = f0(...a); G.flag.auft = 1; G.actors = G.actors.filter(a => !/^hemd_/.test(a.id)); tote(); return r; }; }; }
  { const z0 = World.K.ziele; World.K.ziele = () => { z0(); Ziel.R.hemd = [[/./, () => F('hemd1') ? [[SITZ[1][1], SITZ[1][2]]] : [[SITZ[0][1], SITZ[0][2]]]]]; }; }
  /* Wer weit genug weg ist und nicht hinsieht, bei dem stehen sie auf */
  { const t0 = Content.tick; let u = 0; Content.tick = dt => { t0(dt); if ((u += dt) < 1.5) return; u = 0; if (!G.p || G.mode !== 'play' || !F('hemd2') || F('hemdweg') || G.zone === 'world' && Math.hypot(G.p.x - FX, G.p.z - FZ) < 52) return; set('hemdweg'); G.actors = G.actors.filter(a => !/^hemd_/.test(a.id)); G.nT = -9; }; }

  NPC.wendel.top.push(
    t('Ich habe die beiden Diebe gefunden.', ['>Ich habe die beiden Diebe gefunden.', 'Und dein Hemd?', '>Das habe ich wieder. Aber die zwei sitzen tot an ihrem Feuer. Keine Wunde, kein Blut. Nur jeder einen schwarzen Tropfen unter der Zunge.', 'Dann hat sie einer ausgetrunken und den Rest dagelassen. Wirf die Tropfen in den See, dort, wo er tief ist. Und sag mir nicht, ob sie in der Hand warm werden.', '>Werden sie nicht.', 'Ich habe gesagt, sag es mir nicht.'], { id: 'hemd', c: () => F('hemd2') }),
    t('Wo sind die beiden Toten hin?', ['>Wo sind die beiden Toten hin?', 'Das frage ich dich. Ich bin mit dem Spaten hinübergegangen, um sie zu begraben. Das Feuer war noch da. Ihre Stiefel standen daneben, ordentlich, wie vor einer Kammertür. Und zwei Spuren gingen von dort weg, barfuß.', '>Wohin?', 'Hinunter zum Wasser. Im gleichen Schritt, David. Wie Soldaten.'], { id: 'hemd3', c: () => F('hemdweg') && F('d_wendel_hemd'), f: () => { if (typeof MUS !== 'undefined' && MUS.hades) MUS.hades(.35); if (G.quests.hades && !G.quests.hades.done) G.note('hades', 'Die beiden toten Diebe vom Pass sind aufgestanden und barfuß zum Wasser gegangen. Im gleichen Schritt.'); } }));
}
