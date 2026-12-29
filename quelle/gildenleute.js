'use strict';
/* Gildenleute: In jedem Haus leben zwanzig Leute (Davids Auftrag 29.12., 17:27).
   Wer hier steht, heißt nur »Paladin«, »Söldner« oder »Magier«: Er hat einen Tag, arbeitet, geht Streife, grüßt zurück und erzählt, was er gehört hat. Kein Gespräch, keine Quest.
   Kleid und Kopf kommen aus dem Vorrat der Statisten (leute.js), es kostet keine neue Datei. Der Tag steht in der Kurzschrift von tage.js. Lädt nach leute.js und tage.js.
   Zeile: Kürzel Kleid Kopf Größe | Tag */
const Gildenleute = {
  HAUS: { gp: { g: 'wacht', n: 'Paladin', hp: 160, at: 52, wp: 'wachschwert', L: 'wacht1' }, gs: { g: 'schilf', n: 'Söldner', hp: 140, at: 48, wp: 'nagel', L: 'schilf1' }, gm: { g: 'lampe', n: 'Magier', hp: 100, at: 34, wp: 'stab', L: 'lampe1' } },
  L: `
  gl_gp1 qpal2 rs05 1.02 | 6.5 @-3,110,.4/idle:streck | 7.5 @-3,107,3.1/guard>-3,107>-11,97>-17,88>-5,85 | 12 @0,128,.3/ground:ess | 13.5 @-5,94,1.6/guard>-5,94>10,85>19,88>18,98 | 18 @3,134,2.4/ground:trink | 21.5 x(0,0,0)
  gl_gp2 qpal2 rs11 .99 | 6.5 @-4.4,111.4,.4/idle:streck | 7.5 @-4.4,108.2,3.1/guard>-4.4,108.2>-12.4,98.2>-18.4,89.2>-6.4,86.2 | 12 @1.6,129.2,-2.4/ground:ess | 13.5 @-6.4,95.2,1.6/guard>-6.4,95.2>8.6,86.2>17.6,89.2>16.6,99.2 | 18 @4.6,132.6,-1/ground:trink | 21.5 x(0,0,0)
  gl_gp3 qpal1 rs19 .97 | 6.5 @0,113,2.2/work:feg | 9.5 @3,131,.2/work:wetz | 12.5 @6,131,-2/ground:ess | 14 @12,119,-1.6/work:feg | 17 @12,125,-1.4/idle:trink | 21 x(0,0,0)
  gl_gp4 qpal1 rs08 1 | 7 @15,131,-1.5/work+kiste | 9 @9,125,-2.8/guard | 12.5 @9,134,-2.6/ground:ess | 14 @9,125,-2.8/guard | 18.5 @6,134,1.2/ground:warm | 22 x(0,0,0)
  gl_gp5 qpal3 rs14 1.04 | 8 @-14,121,1.7/guard>-14,121>-20,109>-26,97 | 12.5 @-17,115,1.2/ground:ess | 14 @-26,118,1.6/guard>-26,118>-17,106 | 19 @-8,97,1.2/idle:trink | 22 x(0,0,0)
  gl_gp6 qpal2 rs02 1.01 | 6 x(0,0,0) | 20 @28,88,-1.2/guard>28,88>28,79>16,85 | 1 @25,97,-1.4/idle:frier
  gl_gp7 qpal2 rs22 1.03 | 6 x(0,0,0) | 20.5 @-20,88,.8/guard>-20,88>-26,76>-14,70>-5,76 | 2 @-23,94,1.4/idle:frier
  gl_gp8 qpal3 rs07 1 | 7 @34,91,-1.5/guard | 12 @31,100,-2.6/ground:ess | 13.5 @34,91,-1.5/guard>34,91>31,115>25,109 | 19 @16,103,-2.2/idle:trink | 21.5 x(0,0,0)
  gl_gp9 qpal2 rs12 1.02 | 7 @7,945,-1.5/guard | 12.5 @10,951,.4/ground:ess | 14 @7,945,-1.5/guard>7,945>-2,942>1,930 | 20 @10,954,2/ground:trink | 22.5 x(0,0,0)
  gl_gp10 qpal3 rs03 1.05 | 7 @19,927,.2/guard>19,927>7,924>-2,930 | 12.5 @11.4,952.6,-2.4/ground:ess | 14 @19,948,-2.2/guard | 20 @11.4,955,-2/ground:trink | 22.5 x(0,0,0)
  gl_gp11 qpal4 rs24 1.04 | 7.5 @22,942,-1.6/guard | 12 @25,948,-1.8/idle:ess | 13 @22,942,-1.6/guard | 18 @16,951,-2.8/work:wetz | 21 x(0,0,0)
  gl_gp12 qpal3 rs21 1 | 6 x(0,0,0) | 19.5 @1,927,.2/guard>1,927>10,924>22,930 | 2 @4,942,2/idle:frier
  gl_gs1 qsoe1 rs04 1.03 | 8 @161,33,1/ground:trink | 10 @155,27,-1.5/guard>155,27>155,33 | 13 @164,30,1.2/ground:ess | 15 @158,30,-1.5/guard | 19 @170,33,-2.6/ground:trink | 23.5 x(0,0,0)
  gl_gs2 qsoe2 rs09 1 | 9 @161,24,1.2/ground:trink | 13 @164,39,3/work:hack | 16 @161,24,1.2/ground | 21 @172.6,34.4,-2.3/ground:warm | 1 x(0,0,0)
  gl_gs3 qsoe1 rs17 .98 | 9 @162.5,24.6,-1.9/ground | 13 @167,21,.4/work:wetz | 16 @162.5,24.6,-1.9/ground:trink | 21 @169,35.4,2.4/ground:trink | 1 x(0,0,0)
  gl_gs4 qsoe3 rs15 1.06 | 7 @176,21,-.6/work:hack | 11 @176,24,-1.6/ground:ess | 13 @179,18,.6/work+holz | 17 @176,24,-1.6/idle:trink | 22 x(0,0,0)
  gl_gs5 qsoe4 rs06 1.01 | 8 @179,27,-1.4/work:wetz | 12 @182,30,-1.8/ground:ess | 14 @179,27,-1.4/fold | 17.5 @170,21,.4/idle:trink | 23 x(0,0,0)
  gl_gs6 qsoe2 rs23 1.02 | 10.5 @173,39,-2.8/ground:warm | 14 @170,39,3/work:flick | 18 @173,39,-2.8/ground:trink | 2 x(0,0,0)
  gl_gs7 qsoe3 rs10 1.07 | 6.5 x(0,0,0) | 19.5 @152,27,-1.5/guard>152,27>152,42>161,45 | 3 @155,24,-1.4/idle:frier
  gl_gs8 qsoe1 rs16 .96 | 7.5 @185,18,-1.8/work+eimer | 11.5 @182,27,-1.7/ground:ess | 13.5 @179,39,-2.4/work:hack | 18 @176,39,-2.8/ground:trink | 22.5 x(0,0,0)
  gl_gs9 qsoe2 rs18 1.04 | 9 x(0,0,0) | 13 @-8,85,1/idle:trink | 16 @-8,88,1.4/fold | 19 @-5,85,.6/idle:trink | 1.5 x(0,0,0)
  gl_gs10 qsoe3 rs01 1.05 | 7.5 @-146,890,1.2/ground:trink | 10 @-149,887,1.4/guard | 13 @-143,893,2/ground:ess | 15 @-149,887,1.4/guard>-149,887>-149,899 | 20 @-131,893,-1.8/ground:trink | 0.5 x(0,0,0)
  gl_gs11 qsoe4 rs20 1 | 8 @-131,884,-1.2/work:wetz | 12 @-128,890,-1.6/ground:ess | 14 @-128,884,-1.4/work:hack | 19 @-129.6,891.8,-2/ground:trink | 23.5 x(0,0,0)
  gl_gs12 qsoe7 rs05 1.08 | 7 @-125,896,-1.6/guard | 12.5 @-128,899,-1.8/idle:ess | 13.5 @-125,896,-1.6/guard>-125,896>-125,887 | 21 @-131,899,-2.4/ground:warm | 0.5 x(0,0,0)
  gl_gm1 qmag1 rs02 .99 | 5.5 @-111,-62,3.1/gebet | 7.5 @-108,-65,-1.2/work:feg | 12 @-108,-56,-1.8/ground:ess | 13.5 @-105,-53,-1.4/work+holz | 18 @-111,-62,3.1/gebet | 20 @-111,-59,2.8/idle | 21.5 x(0,0,0)
  gl_gm2 qmag2 rs14 1.02 | 5.5 @-109.4,-60.2,3.1/gebet | 7.5 @-126,-53,1.8/buch | 12 @-123,-50,2.2/ground:ess | 14 @-126,-56,1.4/buch | 18 @-109.4,-60.2,3.1/gebet | 20 @-114,-56,1.2/idle | 22 x(0,0,0)
  gl_gm3 qmag2 rs22 1 | 6 @-109,-62,3.1/gebet | 8 @-132,-65,.8/work:grab | 12 @-129,-59,1/ground:ess | 13.5 @-132,-68,.8/work:streu | 18 @-109,-62,3.1/gebet | 20.5 x(0,0,0)
  gl_gm4 qmag1 rs19 .97 | 7 @-126,-71,.4/work+eimer | 10 @-117,-71,.2/work:feg | 12 @-120,-65,1.6/ground:ess | 13.5 @-123,-71,.4/work:wasch | 17 @-118.4,-65.6,-.5/idle | 21 x(0,0,0)
  gl_gm5 qmag3 rs07 1.03 | 8 @-120,-59,.8/fold | 11 @-117,-50,2.4/buch | 13 @-114,-47,2.6/idle:ess | 14 @-117,-50,2.4/buch | 18.5 @-120,-59,.8/idle:denk | 22 x(0,0,0)
  gl_gm6 qmag1 rs11 1 | 6 x(0,0,0) | 19 @-105,-50,-2.2/guard>-105,-50>-117,-47>-126,-50 | 1 @-108,-53,-1.6/idle:horch
  gl_gm7 qmag2 rs04 1.01 | 9 x(0,0,0) | 10 @-8,118,2.8/idle | 12.5 @-5,112,2.4/ground:ess | 14 @-2,94,1.4/idle:denk | 18 x(0,0,0)
  gl_gm8 qmag5 rs24 1.02 | 8 @-26,971,1.57/mage0 | 12 @-29,968,1/ground:ess | 13.5 @-26,971,1.57/mage0 | 17 @-17,968,-1.4/buch | 21 x(0,0,0)
  gl_gm9 qmag5 rs12 .99 | 8 @-20,971,-1.57/mage0 | 12 @-27.6,969.6,-2.4/ground:ess | 13.5 @-20,971,-1.57/fold | 17 @-17,965,-.6/buch | 21 x(0,0,0)
  gl_gm10 qmag6 rs03 1.04 | 8.5 @-11,974,-1.6/buch | 12 @-14,980,-2/idle:ess | 13.5 @-11,974,-1.6/idle:schreib | 19 @-14,977,-1.8/idle:denk | 22.5 x(0,0,0)
  gl_gm11 qmag2 rs15 1 | 7 @-32,974,1.4/work:feg | 11 @-35,968,1.2/work+kiste | 13 @-32,977,1.6/ground:ess | 15 @-29,977,1.4/buch | 20 x(0,0,0)
  `,
  /* Grüße. Zuerst, wer David für sie ist: b eigener Bruder, o hoher Rang, f Fremder oder anderes Haus, x übler Ruf. n nachts, r Regen */
  W: {
    wacht: { f: ['Weitergehen.', 'Hallo. Halt den Weg frei.', 'Morgen. Ärger machst du hier keinen, klar?', 'Was willst du? Der Hauptmann sitzt drinnen.'], b: ['Grüß dich, Bruder.', 'Steh gerade. Brandt guckt schon wieder.', 'Na? Auch keine trockenen Socken mehr?', 'Bruder.'], o: ['Herr! Alles ruhig, Herr.', 'Haltung! … Guten Tag, Herr.', 'Zu Befehl.'], x: ['Dich behalte ich im Auge, Freundchen.', 'Verpiss dich, bevor ich den Dienstweg vergesse.'], n: ['Wer da? … Ach, du. Geh schlafen.', 'Nachts laufen nur Diebe herum. Und ich Trottel.'], r: ['Rost. Morgen wieder nur Rost.'] },
    schilf: { f: ['Was glotzt du?', 'Tag. Haste Schnaps?', 'Verlaufen, Kleiner?', 'Moin. Fass hier nichts an.'], b: ['Na, du Sack. Lebst ja noch.', 'Setz dich. Aber nicht neben mich, ich hab Läuse.', 'Moin, Bruder.', 'Heute schon wen verprügelt?'], o: ['Chef.', 'Hauptmann! Ich war das nicht.', 'Moin, Chef. Alle noch dran.'], x: ['Du bist das. Behalt die Hände, wo ich sie sehe.', 'Einen Schritt näher, und du frisst Dreck.'], n: ['Leise, verdammt. Da drin schläft Korm.', 'Hörst du das auch? Da platscht was. Schon die ganze Nacht.'], r: ['Scheißregen. Mir schwimmt das Zelt weg.'] },
    lampe: { f: ['Licht mit dir, Fremder.', 'Leise. Drinnen beten sie.', 'Tritt nicht in die Asche.', 'Guten Tag. Zum Magister geht es dort hinein.'], b: ['Bruder. Warst du heute schon am Feuer?', 'Licht mit dir.', 'Deine Robe qualmt. Ganz unten, links.', 'Hast du auch so schlecht geträumt?'], o: ['Meister.', 'Das Feuer ist ruhig, Meister.', 'Verzeiht, Meister. Ich wollte gerade weiterfegen.'], x: ['Das Feuer zuckt, wenn du vorbeigehst. Ich habe es gesehen.', 'Geh. Bitte. Geh einfach.'], n: ['Pst. Hörst du? Einer betet noch. Aber es ist keiner mehr drin.', 'Das Licht darf nicht ausgehen. Nicht heute.'], r: ['Regen ist gut. Dann brennt nur, was brennen soll.'] }
  },
  art(a) { const p = G.p, g = a.npc.g, W = this.W[g], e = p.guild === g, ruf = G.flag['fo_' + g] || 0; if (!e && ruf < -35) return W.x; if ((G.time > 21.5 || G.time < 5) && Klug.zahl(a.k + G.day) % 2) return W.n; if (G.rain > .3 && Klug.zahl(a.k + G.day) % 3 === 0) return W.r; return e ? (p.rank || 0) >= 2 ? W.o : W.b : W.f; },
  /* Antippen: Er dreht sich um, nickt und sagt einen Satz. Ab und zu erzählt er, was er gehört hat */
  gruss(a) {
    const s = a.spot, p = G.p; if (a.act === 'sleep') return; /* Statisten einer Quest schreien nur, was ihnen gerade geschieht (Davids Wunsch 29.12., 17:48) */ if (a.npc.stumm === 2) { const J = a.npc.ruf; if (J && J.length) G.say(a, J[(a.gln = (a.gln || 0) + 1) % J.length]); return; } const n = a.gln = (a.gln || 0) + 1, w = Math.atan2(p.x - a.x, p.z - a.z); if (s && s.yaw0 === undefined && /^(idle|fold|guard)$/.test(s.act)) { s.yaw0 = s.yaw; s.yaw = w; } a.glT = G.t + 3.4; a.lookY = clamp(angDiff(a.yaw, w), -1, 1);
    const R = this.art(a), q = n % 3 === 0 && typeof Geruecht !== 'undefined' && Geruecht.satz ? Geruecht.satz(a) : 0; G.say(a, q || R[(Klug.zahl(a.k) + G.day + n) % R.length]); },
  tick() { for (const a of G.nah) if (a.glT && a.glT < G.t) { a.glT = 0; const s = a.spot; if (s && s.yaw0 !== undefined && !a.rede) { s.yaw = s.yaw0; delete s.yaw0; } } },
  setz() {
    let tag = ''; for (const z of this.L.split('\n')) { const m = /^\s*gl_(g[psm])(\d+) (\w+) (\w+) ([\d.]+) \| (.+)$/.exec(z); if (!m) continue; const k = 'gl_' + m[1] + m[2], H = this.HAUS[m[1]], h = Klug.zahl(k); Menschen.ENG[k] = `${m[3]} ${m[4]} o ${'odobgrow'[h % 8]}`;
      const L = LK({ ...(IT[H.L].L || {}), skin: SKIN[h % SKIN.length], scale: +m[5] }); delete L.foto; NPC[k] = { n: H.n, g: H.g, hp: H.hp, at: H.at, wp: H.wp, stumm: 1, look: { ...Menschen.kleide(L, k), scale: +m[5] }, day: [[0, 'x', 0, 0, 'idle', 0]], hi: [], top: [] }; tag += `${k}: ${m[6]}\n`; }
    Tage.TAG += '\n' + tag; }
};
Gildenleute.setz();
{ const t0 = UI.talk; UI.talk = function (a) { if (a && a.npc && a.npc.stumm) return Gildenleute.gruss(a); return t0.apply(this, arguments); };
  const c0 = Content.tick; Content.tick = dt => { c0(dt); if (G.p && G.nah && G.mode === 'play') Gildenleute.tick(); }; }
