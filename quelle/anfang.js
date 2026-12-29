'use strict';
/* Anfang: die ersten fünf Minuten. Zwei Stimmen, ein Wurf, und David liegt zwischen elf Toten in einer Kalkgrube. Von oben fällt Kalk, und der brennt, wo es nass ist.
   Ablauf: Vorspann (Kutsche am Pass, Felssturz) → Szene 1 (Wurf) → Grube (aufstehen, ausweichen, Schaufelstiel) → Stollen (Stiefel anziehen, Ratte) → Szene 2 (Velten mit der Hacke, Entscheidung) → draußen (Lachen am Feuer, dann nicht mehr) → Wendel wie bisher.
   Beginnt nur über »Neues Spiel« (ui.js ruft Anfang.los() nach G.fresh()). G.fresh() selbst bleibt, wie es war, damit Titelbild und Proben weiterlaufen.
   Merker: anf (neuer Anfang), anf_weg (aus der Grube im Stollen), anf_stiel, anf_treff (Velten getroffen), anf_tot (David bleibt im Buch stehen, Velten lebt), anf_elf (gestrichen, Velten gibt den Mantel her),
   anf_schuh (Stiefel an; vorher barfuß), anf_frei (draußen), anf_still (das Lachen ist aus), anf_ende (ab hier läuft alles wie immer). Ein Spielstand ohne anf bekommt von dieser Datei nichts zu sehen.
   Lädt nach auftakt.js und vor leute.js. Szene (szene.js) und UI werden erst zur Laufzeit gebraucht. */
const Anfang = (() => {
  const ZO = 'anf_grube', X0 = 5300, X = v => X0 + v, D = Math.PI;
  const LANDE = [X(6.2), 8.3], STIEL = [X(8.5), 12.4], TOR = [X(28.4), 20], VEL = [X(25), 20], KREIS = i => [X(11.2 + i * 1.1), 21.15], FEU = [-192, 143], WEN = [-185.5, 171];
  const LAGE = [[3.6, 5.2, 1], [3.6, 6.8, 1], [3.6, 8.4, 1], [3.6, 10, 1], [3.6, 11.6, 1], [3.6, 13.1, 1], [8.8, 5.2, -1], [8.8, 6.7, -1], [8.8, 8.2, -1], [8.8, 9.6, -1], [8.8, 10.9, -1]]; // elf, wie in einer Kammer; der zwölfte Platz ist frei
  let AUS = null, COL = [], MUND = [-203, 111], M = {}, LO = null, LU = null, DF = null, bildK = '', punkt = null, Z = null;
  const neu = () => ({ t: 0, next: 6, last: [], heiss: [], brand: 0, tropf: 1, liegt: 0, auf: 0, los: 0, oben: null, geht: 0, w: 0, still: 0, zug: 0, titel: 0, ged: {}, lach: .3, kalt: 0, L: [] }); Z = neu();
  const an = () => !!(G.flag && F('anf') && !F('anf_ende')), barf = () => an() && !F('anf_schuh') && !F('anf_frei');
  QUEST.grube = { n: 'Läuft noch' }; QI.grube = [1, 1, 'Kalkgrube am Pass', null];
  /* Davids Gedanken, hörbar und lesbar; jeder nur einmal */
  const denkt = (k, s) => { if (Z.ged[k]) return; Z.ged[k] = 1; UI.toast(s); VO.say('held', null, s); };
  const WEITER = ['>Wo bin ich hier überhaupt?', 'Unter der Passstraße. Bis zur Stadt Karrow ist es noch eine Stunde zu Fuß. Draußen am Feuer sitzen die zwei, die dich hergebracht haben. Die haben dein Hemd und dein Gold.', '>Und wer hilft mir weiter?', 'Wendel, der Kesselflicker. Er lagert ein Stück hinter dem Feuer, an der Straße. Der redet mit jedem. Sogar mit Toten.'];

  /* ---------- Bausteine ---------- */
  /* Ein Haufen Kalk, aus dem unten zwei bloße Füße sehen */
  const haufen = (b, x, z, ry, i) => {
    const r = rng(40 + i * 7); b.push().at(x, 0, z, ry); b.mat(MAT.plaster, 0xcfcabd).ball(1, 12, 7, .40 + r() * .06, .24 + r() * .06, .92); b.push().at(.06, 0, -.55).ball(.5, 9, 6, .74, .62, .66).pop(); b.push().at(-.24, 0, .3).ball(.34, 8, 5, .8, .5, 1).pop();
    for (const s of [-1, 1]) { b.push().at(s * .10, .125, .96 + r() * .05, s * (.12 + r() * .25)); b.mat(MAT.skin, 0x8f897f).ball(.10, 8, 6, .46, 1.18, .42); for (let k = 0; k < 5; k++) b.push().at(s * (-.032 + k * .017), .108 - k * .011, .014).ball(k ? .0128 : .0195, 5, 4).pop(); b.pop(); } b.pop();
  };
  /* Derselbe Haufen am nächsten Tag: von innen aufgebrochen */
  const mulde = (b, x, z, ry) => { b.push().at(x, 0, z, ry); b.mat(MAT.plaster, 0xc2bdb0); for (const s of [-1, 1]) b.push().at(s * .44, 0, 0, s * .1).ball(.5, 8, 5, .32, .34, 1.7).pop(); b.push().at(0, 0, -.9).ball(.42, 8, 5, 1, .4, .4).pop(); b.pop(); BK.blut(b, x, z, .46, 0x211f1b, .066); };
  const spur = (b, x, z, x1, z1) => { const w = Math.hypot(x1 - x, z1 - z), n = Math.floor(w / .56), a = Math.atan2(x1 - x, z1 - z); b.mat(MAT.plaster, 0xbdb8ab); for (let i = 1; i < n; i++) { const s = i % 2 ? .1 : -.1, u = i / n; b.push().at(x + (x1 - x) * u + Math.cos(a) * s, .066, z + (z1 - z) * u - Math.sin(a) * s, a).ball(.07, 6, 3, .75, .07, 1.6).pop(); } };
  const paar = (b, x, z, ry, g, c) => { for (const s of [-1, 1]) { b.push().at(x + Math.cos(ry) * s * .095, .05, z - Math.sin(ry) * s * .095, ry); b.mat(MAT.leather, c).lathe([[.055 * g, 0], [.062 * g, .04], [.050 * g, .12], [.062 * g, .30 * g], [.056 * g, .30 * g], [.044 * g, .13]], 9, 1, 1.15); A.tr(b.m, 0, .035, .085); b.ball(.058 * g, 7, 5, .92, .62, 1.75).pop(); } };
  const laterne = (b, x, y, z) => { b.mat(MAT.metal, 0x2c2722).box(x, y, z, .17, .03, .17).box(x, y + .25, z, .17, .03, .17).box(x, y + .28, z, .07, .05, .07); for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(x + p * .07, y, z + q * .07, .016, .26, .016); };

  /* ---------- Die Grube ---------- */
  DUN[ZO] = {
    x: X0, tone: 0xa09a8c, mat: MAT.rock, jag: 1, fe: 0, friedlich: 1, hor: [.014, .016, .019], amb: [.085, .10, .125], hoch: 7, nebel: .045, name: 'Die Kalkgrube', lade: ['#8a867a', '#1c1b18'], map: [
      '###########',
      '#oo########',
      '#oo########',
      '#oo########',
      '##-########',
      '##------###',
      '###########'],
    zeichen: { '-': (b, x, z) => { b.mat(MAT.rock, 0x5a564e).box(x, 2.7, z, 4.1, 4.4, 4.1); } }, // niedriger Stollen unter der hohen Grube
    bau: d => {
      let b = new MB();
      /* Sims, vier Meter über dem Boden, dahinter der Gang, durch den sie gekommen sind */
      b.mat(MAT.rock, 0x6a655a).box(X(6), 3.3, 3.0, 8.4, .7, 2.0); b.mat(MAT.plaster, 0xc9c4b7).box(X(6), 3.98, 3.7, 7.6, .06, .5); b.mat(MAT.cloth, 0x07080a).box(X(7.6), 4.0, 2.86, 1.7, 2.1, .1); b.mat(MAT.wood, 0x4a3a2a).box(X(6.7), 4, 2.92, .16, 2.3, .2).box(X(8.5), 4, 2.92, .16, 2.3, .2).box(X(7.6), 6.2, 2.92, 2, .18, .22);
      laterne(b, X(4.7), 4.04, 3.5); laterne(b, X(25.5), .05, 21.0);
      /* Schüttkegel unter dem Sims: Darunter kann niemand stehen */
      b.mat(MAT.plaster, 0xd6d1c4); for (const [x, z, r] of [[3.6, 3.0, 1.5], [6.2, 2.9, 1.8], [8.6, 3.0, 1.4]]) b.push().at(X(x), 0, z).ball(r, 12, 7, 1.05, .62, .72).pop(); World.obb(X(6), 3.0, 8, 2.3, 0, 0, 2.4);
      for (const [x, z, r] of [[6.1, 6.2, .9], [5.4, 9.4, .7], [6.9, 10.6, .6], [6.4, 12.9, .8], [8.2, 15.6, .5], [9.5, 19.4, .5], [16, 19.2, .45], [22, 19.6, .5]]) BK.blut(b, X(x), z, r, 0xb8b3a6, .066);
      /* der freie zwölfte Platz: mit der Schaufel sauber abgestochen */
      b.mat(MAT.plaster, 0xc9c4b7); for (const s of [-1, 1]) b.box(X(8.75), .03, 12.6 + s * .48, 1.9, .07, .07); b.box(X(9.7), .03, 12.6, .07, .07, 1.0);
      for (const [x, z, s] of LAGE) World.obb(X(x), z, 1.8, .74, 0, 0, .25, { thin: 1 });
      /* zwölf Kreise aus Kalk an der Stollenwand, in elf davon ein Paar Stiefel, der Größe nach */
      const F0 = [0x4a3524, 0x3c2c20, 0x57422e, 0x2e2620, 0x4f3a2a, 0x3a3026]; for (let i = 0; i < 12; i++) { const [x, z] = KREIS(i); b.push().at(x, .045, z).mat(MAT.plaster, 0xd8d3c6).lathe([[.24, 0], [.24, .022], [.31, .022], [.31, 0]], 18).pop(); if (i < 11) paar(b, x, z, D, .86 + i * .022, F0[i * 5 % 6]); }
      /* Bretterverschlag am Ende, durch die Ritzen fällt Nacht */
      b.mat(MAT.wood, 0x43342a); for (let i = 0; i < 6; i++) b.box(X(29.75), 0, 18.5 + i * .6, .09, 2.75, .5); b.mat(MAT.wood, 0x372b22).box(X(29.66), .7, 20, .07, .14, 3.4).box(X(29.66), 1.9, 20, .07, .14, 3.4);
      BK.los(b, X(14), 12, 26, 80);
      const eins = (f, x, z, r) => { const q = new MB(); f(q); return commit(q, x, .5, z, r, { far: 60 }); };
      M = {
        voll: eins(q => LAGE.forEach(([x, z, s], i) => haufen(q, X(x), z, s * D / 2, i)), X(6), 9, 8),
        leer: eins(q => LAGE.forEach(([x, z, s], i) => { mulde(q, X(x), z, s * D / 2); const x1 = X(5.4 + i % 4 * .36); spur(q, X(x + s * 1.1), z, x1, 4.9); spur(q, x1, 4.9, x1, 4.1); }), X(6), 9, 8),
        stiel: eins(q => { q.mat(MAT.wood, 0x7a6248).beam(STIEL[0] - .5, .10, STIEL[1] - .1, STIEL[0] + .45, .12, STIEL[1] + .16, .045); q.mat(MAT.metal, 0x4a463e).box(STIEL[0] - .52, .06, STIEL[1] - .11, .1, .08, .09); }, STIEL[0], STIEL[1], 1),
        stiefel: eins(q => paar(q, ...KREIS(11), D, 1.1, 0x241c16), ...KREIS(11), 1)
      }; bildK = '';
      LO = { x: X(4.7), y: 4.16, z: 3.5, s: .13, col: 0, r: 13, k: .95 }; LU = { x: X(25.5), y: .17, z: 21.0, s: .13, col: 0, r: 9, k: .8, aus: 1e12 }; d.fires.push(LO, LU);
      World.lights.push({ x: X(8), y: 1.5, z: 15.6, r: 5, c: [.07, .10, .15] }, { x: X(7.6), y: 5.6, z: 4.4, r: 13, c: [.15, .19, .27] }, { x: X(28.8), y: 1.5, z: 20, r: 7, c: [.16, .22, .32] });
    }
  };
  DUNMON[ZO] = {}; DUNLOOT[ZO] = []; if (typeof GRUND !== 'undefined') GRUND[ZO] = [2, 3, 5];

  /* ---------- Der Stollenmund am Hang und das Feuer der beiden ---------- */
  /* Durch beide geht man einfach hindurch, siehe tore.js */
  const TA = { zone: 'world', geh: 1, x: MUND[0] + .75, z: MUND[1], l: 'Die Kalkgrube', ok: () => F('anf_frei') && !F('ker'), f: () => G.durch(ZO, X(26.6), 20, -D / 2) };
  TUEREN.push(TA, { zone: ZO, geh: 1, x: TOR[0], z: TOR[1], l: 'Hinaus', ok: () => F('anf_treff'), f: () => hinaus() });
  { const b0 = World.bauStadt; World.bauStadt = () => {
    b0(); const zm = MUND[1]; let xm = -203; for (let x = -192; x > -218; x -= .5) if (World.slope(x, zm) > .55) { xm = x; break; } MUND = [xm, zm]; TA.x = xm + .75; TA.z = zm; const y = World.height(xm + .6, zm), b = new MB(); b.push().at(xm, y, zm, D / 2);
    b.mat(MAT.rock, 0x6e685c); for (const s of [-1, 1]) b.box(s * 1.12, -1.4, -1.2, .55, 3.6, 2.9); b.box(0, 2.1, -1.3, 2.8, .5, 3.1).box(0, -1.4, -2.5, 2.7, 3.6, .4); b.mat(MAT.wood, 0x4a3828).box(-.84, -.8, .30, .2, 2.9, .2).box(.84, -.8, .30, .2, 2.9, .2).box(0, 1.98, .30, 2.0, .22, .24); b.mat(MAT.cloth, 0x060606).box(0, -.8, .02, 1.6, 2.95, .06); b.pop();
    AUS = commit(b, xm, y + 1, zm, 4, { far: .01 }); COL = [World.obb(xm - 1.2, zm, 3.1, 2.9, 0, y - 2, y + 2.7)]; COL[0].off = 1;
    DF = { x: FEU[0], y: World.height(...FEU) + .28, z: FEU[1], s: .7 };
  }; }
  /* Was gerade zu sehen ist: alter Spielstand nichts, neuer den Mund am Hang, volle oder leere Haufen, das zwölfte Paar */
  const bild = () => {
    const da = !!F('anf'), leer = da && G.day > 1, zw = leer && F('anf_elf') && !F('anf_tot'), k = [da, leer, zw, F('anf_stiel')].join(); if (AUS) { AUS.far = da ? 150 : .01; for (const c of COL) c.off = !da; } if (LU && !Szene.an) { LU.aus = F('anf_treff') && !NPC.velten.off() ? 0 : 1e12; if (F('anf_weg') && !Z.oben) LO.aus = 1e12; } const z = World.dun && World.dun[ZO]; if (!z || !M.voll || k === bildK) return; bildK = k;
    const alle = Object.values(M); z.statics = z.statics.filter(s => !alle.includes(s)); z.statics.push(leer ? M.leer : M.voll); if (!F('anf_stiel')) z.statics.push(M.stiel); if (zw) z.statics.push(M.stiefel);
  };
  const feuer = brennt => { if (!DF) return; const i = World.fires.indexOf(DF); if (brennt && i < 0) World.fires.push(DF); else if (!brennt && i >= 0) World.fires.splice(i, 1); };

  /* ---------- Dinge und Leute ---------- */
  Object.assign(IT, {
    anf_stiel: { ...IT.knueppel, n: 'Schaufelstiel', v: 1, d: 6, x: 'Abgebrochen an etwas Hartem. Es kleben noch Haare daran.' },
    anf_mantel: { ...IT.lumpen, n: 'Veltens Mantel', v: 6, a: 3, x: 'Steif vom Kalk. In der Tasche ein Stück Brot, zweimal abgebissen, von zwei verschiedenen Leuten.', L: { ...IT.lumpen.L, top: 0x8a8578, sleeve: 0x979286, skirtC: 0x7a7468 } }
  });
  window.PLANZU = (window.PLANZU || '') + ';velten ar3 km3 d w';
  const spaeter = () => F('anf_frei') && G.day > 1;
  Object.assign(NPC, {
    velten: {
      n: 'Velten vom Kalk', still: 1, hp: 70, at: 16, wp: 'hacke', zone: ZO, look: LK({ skin: SKIN[2], hair: 0xd2cdc0, beard: 0xd2cdc0, top: 0x8a8578, sleeve: 0x979286, skirt: 'tunic', skirtC: 0x7a7468, pants: 0x4a443a, boots: 0x3a3028 }),
      day: [[0, null, ...VEL, 'guard', -D / 2, 0]], alt: [[() => F('anf_elf') && !F('anf_tot'), [[0, null, X(25.9), 20.7, 'ground', -D / 2, 0]]], [() => spaeter(), [[0, null, X(25.6), 19.6, 'ground', -D / 2, 0]]]],
      off: () => !F('anf_da') || F('anf_elf') && !F('anf_tot') && G.day > 1, bark: ['Leg dich wieder hin.'],
      top: [
        t('Lass mich im Buch stehen. (Velten ist sicher. Für alle anderen bist du tot.)', ['>Dann lass mich im Buch stehen. Für dich bin ich tot.', 'Das ist anständig von dir, Junge. Das vergesse ich dir nicht. Hier, nimm mein Brot. Und grüß keinen, du bist ja tot.', ...WEITER], { id: 'drin', c: () => F('anf_treff') && !F('anf_tot') && G.day < 2, f: () => { set('anf_tot'); G.give('brot'); fertig1(); } }),
        t('Streich mich aus dem Buch. (Du bist frei. Velten fehlt ein Toter.)', ['>Streich mich aus. Ich bin niemandes Ware.', 'Wie du willst. Dann fehlt heute Nacht einer, und ich weiß, wen er dafür nimmt. Da, zieh meinen Mantel an. Ich brauche ihn nicht mehr.', ...WEITER], { id: 'streich', c: () => F('anf_treff') && !F('anf_tot') && !F('anf_elf'), f: () => { set('anf_elf'); if (!has('anf_mantel')) G.give('anf_mantel'); if (!G.p.eq.a) { G.p.eq.a = 'anf_mantel'; G.dress(); } AU.play('cloth'); fertig1(); } })
      ]
    }
  });
  const fertig1 = () => { G.done('grube', 'Velten deckt hier die Toten mit Kalk zu und schreibt sie in ein Buch. Vorher lässt er sie leer laufen, jeden in seinen eigenen Krug. Auf meinem steht: »Läuft noch.« ' + (F('anf_elf') ? 'Ich habe mich streichen lassen. Jetzt fehlt einer. Velten hat mir seinen Mantel geschenkt und gesagt, er brauche ihn nicht mehr.' : 'Ich stehe noch in seinem Buch, damit niemand nachfragt. Für die Leute bin ich jetzt tot, aber Velten ist sicher.'), 40); G.quest('hemd', 'Draußen am Feuer sitzen die zwei Kerle, die mir Hemd und Gold abgenommen haben. Ein Stück weiter an der Straße lagert Wendel, ein Kesselflicker. Er soll mir weiterhelfen.'); UI.closeTalk(); Content.plaene(); UI.dirty = 1; };
  /* Zwölf Stiefelplätze und leere Mulden: kein Satz mehr als nötig */
  Content.dinge.push(
    ['anf_stiel', 'Den Schaufelstiel nehmen', ...STIEL, 1.9, () => F('anf') && !F('anf_stiel'), () => { set('anf_stiel'); G.p.gest = { a: 'loot', t: .5 }; G.give('anf_stiel'); AU.play('pick'); bild(); }],
    ['anf_schuh', 'Stiefel anziehen', ...KREIS(5), 6.6, () => barf(), () => { set('anf_schuh'); G.p.gest = { a: 'loot', t: .9 }; AU.play('cloth'); G.dress(); bild(); UI.dirty = 1; denkt('schuh', 'Die passen. Dem hier nützen sie nichts mehr.'); G.quest('grube', 'Im Stollen standen die Stiefel der Toten, sauber aufgereiht. Ein Paar davon trage ich jetzt. Weiter hinten brennt ein Licht.'); }],
    ['anf_stiefel', 'Die Stiefel ansehen', ...KREIS(10), 1.6, () => F('anf_treff') && !barf(), () => UI.toast(spaeter() && F('anf_elf') && !F('anf_tot') ? 'So viele. Und das letzte Paar ist geputzt.' : 'Der Größe nach. Ein Paar trage ich. Ganz am Ende ist noch ein Kreis im Staub, leer. Er war für meine gedacht.')],
    ['anf_mulden', 'Die Mulden ansehen', X(6), 6.4, 1.8, () => spaeter(), () => UI.toast('Aufgebrochen, von innen. Nasse Spuren gehen zur Wand. Dort hören sie auf.')]
  );

  /* ---------- Szene 1: der Wurf ---------- */
  const SITZT = { pants: 0x3c342a, boots: 0x3a2e24, skin: 0xb0a698, hair: 0x4a3a28, beard: 0x4a3a28 };
  const DIEB = [() => Menschen.kleide(LK({ ...IT.lumpen.L, ...SITZT }), 'dieb1', {}), () => Menschen.kleide(LK({ ...SITZT, top: 0x5a4a3a, topM: MAT.leather, sleeve: 0x6a5c48, hair: 0x2a2018, scale: .96 }), 'dieb2', {})]; // der eine trägt schon Davids Hemd
  /* ---------- Vorspann: die Kutsche am Pass. Nacht, Regen, unten die Lichter von Karrow, zwei Stimmen ---------- */
  const PASS = [-221, 183], KU = { n: 'Kutscher' };
  const vorspann = () => { const p = G.p, y0 = World.height(...PASS); G.zone = p.zone = 'world'; G.time = 23.4; G.rain = .55; G.cloud = .55; p.x = PASS[0]; p.z = PASS[1]; G.jump = 1;
    Szene.spiele({ x: PASS[0], y: y0, z: PASS[1], ry: 0, zone: 'world' }, function* (s) {
      s.schwarz(1, .01); s.david({ x: 0, y: -40, z: 0, act: 'idle' }); const K = { x: PASS[0], z: PASS[1] }, k = s.gast('anf_kutscher', DIEB[1](), { x: 0, y: -40, z: 1, act: 'idle' }); k.k = 'anf_kutscher'; const fahrt = band('kutsche', .8);
      s.kamera({ von: [0, 9, 0], nach: [16, 5, -7], blick: [150, -46, -70], bis: [165, -52, -84], t: 46, wack: .05 }); yield s.warte(.6); s.schwarz(0, 2.6); yield s.warte(1.8);
      yield s.sagt(k, 'Siehst du die Lichter da unten? Das ist Karrow. Noch eine Stunde, dann hast du ein trockenes Bett.', KU); yield s.warte(.5);
      yield s.sagt('held', 'Ich bleibe nicht. Ich gebe nur einen Brief beim Zöllner ab, und morgen fahre ich wieder mit zurück.'); yield s.warte(.5);
      yield s.sagt(k, 'Drei Tage durch den Regen, für einen einzigen Brief? Was steht denn drin?', KU); yield s.warte(.4);
      yield s.sagt('held', 'Keine Ahnung, er ist versiegelt. Ich werde fürs Hinbringen bezahlt, nicht fürs Lesen.'); yield s.warte(.6);
      yield s.sagt(k, 'Dann sage ich dir etwas umsonst, Junge: Vor dir haben drei Boten diesen Brief abgelehnt.', KU); yield s.warte(.7);
      yield s.sagt('held', 'Und das sagst du mir erst jetzt?'); yield s.warte(.4);
      yield s.sagt(k, 'Weil es gleich Mitternacht ist. Und um Mitternacht will hier oben keiner auf der Straße sein.', KU); yield s.warte(.7);
      band('felssturz', 1); s.schuetteln(1.2); yield s.warte(.8); s.sagt(k, 'Der Berg kommt! Halt dich fest!', KU); s.schuetteln(2.2); yield s.warte(1.7); if (fahrt.stop) fahrt.stop(); s.schwarz(1, .06); s.ton('slam', 1); KLANG.ort('schlag', K, 1); s.untertitel(); yield s.warte(3);
    }, () => { band(); setz(); wurf(); }); };
  /* Ein langer Klang aus einer eigenen Datei; ohne Namen verstummen alle */
  const BAND = []; const band = (n, v = 1) => { if (!n) { for (const q of BAND.splice(0)) q.stop(); return; } const o = { aus: 0, stop() { o.aus = 1; const g = o.g; if (g) { g.gain.setTargetAtTime(0, AU.c.currentTime, .25); setTimeout(() => { try { o.s.stop(); } catch (e) { } }, 1200); } } }; BAND.push(o); if (!AU.c || GLX.TROCKEN) return o; NETZ.hol('klang/' + n + '.mp3').then(a => new Promise((ok, no) => { const p = AU.c.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); })).then(b => { if (o.aus) return; o.g = AU.out(v, .1); o.s = AU.c.createBufferSource(); o.s.buffer = b; o.s.connect(o.g); o.s.start(); }).catch(() => { }); return o; };
  const wurf = () => Szene.spiele({ x: X(6), y: 0, z: 8, ry: 0, zone: ZO }, function* (s) {
    s.schwarz(1, .01); const a = s.gast('anf_dieb1', DIEB[0](), { x: -.95, y: 4.04, z: -4.55, yaw: .15, act: 'idle' }), b = s.gast('anf_dieb2', DIEB[1](), { x: .85, y: 4.04, z: -4.5, yaw: -.15, act: 'idle' }); a.k = 'anf_dieb1'; b.k = 'anf_dieb2'; const W = { n: 'Stimme' };
    s.david({ x: 0, y: 4.1, z: -4.25, yaw: D / 2, act: 'liegt' }); s.kamera({ von: [1.35, .55, 2.9], nach: [1.0, .8, 1.6], blick: [0, 4.85, -4.6], t: 18 }); KLANG.ort('tropfen', { x: X(5), z: 7 }, .8); yield s.warte(.8);
    yield s.sagt(a, 'Hemd, Gold, Stiefel. Mehr hat er nicht dabei.', W); s.schwarz(0, 1.6); yield s.warte(1.2); s.schaut(b, [0, 0, -4.2]); s.tut(b, 'loot'); yield s.sagt(b, 'Du, der hier atmet noch.', W); s.tut(b, 'idle'); s.schaut(b, a); yield s.warte(.35);
    s.schaut(a, b); yield s.sagt(a, 'Ist mir gleich. Velten zahlt erst, wenn jeder Krug voll ist. Und einer ist noch leer.', W); yield s.warte(.4); yield s.sagt(b, 'Und wenn er da unten aufwacht?', W); yield s.warte(.3); s.schaut(a, [0, 0, -4.2]); yield s.sagt(a, 'Dann hat Velten ihn längst mit Kalk zugeschüttet. Los, wirf ihn zu den anderen.', W); yield s.warte(.5);
    s.tut(a, 'loot'); s.tut(b, 'loot'); s.kamera({ von: [1.25, .5, 2.6], blick: [0, 4.4, -4.4], bis: [.2, .2, .3], t: .85, wack: .03 }); s.held.act = 'faellt' in POSE ? 'faellt' : 'liegt'; let vy = .7; yield dt => { const h = s.held; vy -= 9.8 * dt; h.y += vy * dt; h.z = Math.min(LANDE[1], h.z + 4.7 * dt); h.x = lerp(X(6), LANDE[0], clamp((h.z - 3.75) / 4.5, 0, 1)); if (h.y > .02) return false; h.y = 0; return true; };
    a.speaking = 0; AU.play('thud'); KLANG.ort('schlag', G.p, 1); staub(LANDE[0], LANDE[1], 14); s.schuetteln(1); s.untertitel(); s.schwarz(1, .05); lache(.5); /* dieselbe Kehle wie später am Feuer */ yield s.warte(.45);
  }, weg => { liegen(); if (weg && !GLX.TROCKEN) frage(); });
  const liegen = () => { const p = G.p; p.x = LANDE[0]; p.z = LANDE[1]; p.y = 0; p.yaw = G.cam.yaw = D; G.cam.pitch = -.06; /* er sieht hinauf: Mann, Laterne, Kalk; der Stollen liegt hinter ihm */ p.vx = p.vz = 0; Z = neu(); Z.liegt = 1; G.cam.snap = 1; merke(); };
  /* Wer die Szene wegtippt, darf auch den ganzen Anfang überspringen */
  const frage = () => { const b = UI.bigK('tod'); G.mode = 'menu'; show('hud', 0); b.innerHTML = '<h1>Die Grube</h1><button class="btn pri" id="anja">Unten aufwachen</button><button class="btn" id="anne">Den Anfang überspringen</button>'; b.style.opacity = 1; show('big'); $('anja').onclick = () => { show('big', 0); show('hud'); G.mode = 'play'; }; $('anne').onclick = () => { show('big', 0); G.mode = 'play'; UI.fade(() => { show('hud'); ueberspringen(); }); }; };

  /* ---------- Szene 2: Leg dich wieder hin ---------- */
  const treffen = () => {
    if (F('anf_treff') || Szene.an) return; set('anf_da'); Content.plaene(); G.settle(true); LU.aus = 1e12;
    Szene.spiele({ x: X(22), y: 0, z: 20, ry: D / 2, zone: ZO }, function* (s) {
      const v = s.figur('velten', { x: 0, y: 0, z: 3, yaw: D, act: 'guard', zieh: 1 }); s.david({ x: 0, y: 0, z: -.1, yaw: 0, act: 'idle' }); s.kamera({ von: [.75, 1.72, -2.1], nach: [.7, 1.68, -1.7], blick: [0, 1.3, 3], t: 5 });
      yield s.warte(.7); LU.aus = 0; s.ton('schreck', .55); KLANG.ort('klirr', v, .5); s.schuetteln(.25); yield s.warte(.5);
      yield s.sagt('velten', 'Leg dich wieder hin.', { n: '' }); s.kamera({ von: [-.6, 1.62, 1.9], blick: [0, 1.5, -.1], t: 3 }); yield s.sagt('held', 'Ich bin nicht tot.');
      s.kamera({ von: [.5, 1.6, 1.25], nach: [.4, 1.6, 1.4], blick: [0, 1.52, 3], t: 6 }); yield s.sagt('velten', 'Das sagen sie alle. Mal sehen: Tote bluten nicht. Halt still.', { n: '' }); yield s.warte(.4);
      s.kamera({ von: [-1.5, 1.45, 1.35], blick: [0, 1.15, .95], t: 3, wack: .02 }); s.geht(v, 0, 1.35, 3.4); yield s.warte(.32); const h = s.hieb(v, 'h0', .7); yield s.warte(.30); s.tut(G.p, 'stagger'); s.blut([.1, 1.2, .2], 14, 1, [0, -1]); KLANG.ort('fleisch', G.p, .9); s.schuetteln(.6); s.fleck([.15, 0, .1], .22); G.p.bl = Math.max(G.p.bl || 0, .35); yield h; s.tut(G.p, 'idle'); s.schaut(v, G.p);
      s.kamera({ von: [-.75, 1.55, -.15], nach: [-.7, 1.55, 0], blick: [0, 1.45, 1.35], t: 6 }); yield s.warte(.7); yield s.sagt('velten', 'Rot. Verflucht, du lebst ja wirklich.', { n: '' }); s.geht(v, 0, 2.6, 1.2); yield s.warte(1.1); s.schaut(v, G.p);
      s.kamera({ von: [-.6, 1.62, 1.9], nach: [-.5, 1.62, 1.6], blick: [0, 1.5, -.1], t: 5 }); yield s.sagt('held', 'Wer bist du? Und was ist das hier?'); yield s.warte(.3);
      s.kamera({ von: [.62, 1.6, .7], nach: [.5, 1.6, 1.0], blick: [0, 1.5, 2.6], t: 12 }); yield s.sagt('velten', 'Velten. Ich lasse die Toten leer laufen und decke sie mit Kalk zu. Jeder hat seinen Krug. Deiner war gestern Abend voll. Und heute Morgen warst du es auch wieder.'); yield s.warte(.4);
      s.kamera({ von: [-.6, 1.62, 1.9], blick: [0, 1.5, -.1], t: 4 }); yield s.sagt('held', 'Wer bestellt sich denn Tote?'); yield s.warte(.4);
      s.kamera({ von: [.4, 1.56, 1.5], nach: [.32, 1.56, 1.7], blick: [0, 1.54, 2.6], t: 12 }); yield s.sagt('velten', 'Einer, der nur nachts kommt. Er zahlt gut, und er riecht an jedem Krug. Fehlt einer, dann nimmt er den Nächstbesten. Und hier unten steht nur noch einer.'); yield s.warte(.6);
    }, () => { const p = G.p, v = G.npc.velten; set('anf_treff'); LU.aus = 0; if (LO) LO.aus = 1e12; p.x = X(21.9); p.z = 20; p.y = 0; p.yaw = G.cam.yaw = D / 2; p.hp = Math.max(4, p.hp - 5); G.nT = -9; if (v && v.hp > 0) UI.talk(v); });
  };

  /* ---------- Unten ---------- */
  const staub = (x, z, n, y = .2) => { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.4, 1.8); G.part({ x, y: y + rnd(.2), z, vx: Math.cos(a) * v, vy: rnd(.2, 1.1), vz: Math.sin(a) * v, s: rnd(.12, .24), ds: .6, r: .27, g: .26, b: .235, o: .34, life: rnd(.6, 1.2), k: 1, soft: 1, rot: rnd(6) }); } };
  /* Eine Schaufel Kalk, vom Sims bis genau dorthin, wo er gerade liegt oder steht */
  const schaufel = () => { const p = G.p, o = Z.oben || { x: X(6.4), z: 3.4 }, q = { x: clamp(p.x + (p.vx || 0) * .4, X(3), X(9.4)), z: clamp(p.z + (p.vz || 0) * .4, 5, 13.4), t: .95 }; Z.last.push(q); KLANG.ort('s_kies', o, 1, { r: .72, weit: 60 }); for (let i = 0; i < 20; i++) { const T = rnd(.82, 1.05), x = o.x + rnd(-.2, .2), z = o.z + .5, y = 5; G.part({ x, y, z, vx: (q.x + rnd(-.45, .45) - x) / T, vy: (4.5 * T * T - y) / T, vz: (q.z + rnd(-.45, .45) - z) / T, s: rnd(.03, .09), r: .72, g: .70, b: .64, o: .9, life: T, gr: 9, k: 1 }); } };
  const aufschlag = q => {
    const p = G.p, d = Math.hypot(p.x - q.x, p.z - q.z); staub(q.x, q.z, 10); KLANG.ort('s_erde', q, 1, { r: .62, weit: 40 }); Z.heiss.push({ x: q.x, z: q.z, t: 6.5, d: 0 }); if (Z.heiss.length > 5) Z.heiss.shift();
    const m = A.id(); A.tr(m, q.x, .07, q.z); A.ry(m, rnd(TAU)); Blut.F.push({ mesh: Mesh['bl_f' + (Math.random() * 4 | 0)], m, x: q.x, z: q.z, s: .62, c: [.56, .54, .49], t: G.t, w: .1, alt: 90 }); if (Blut.F.length > Blut.MAXF) Blut.F.shift();
    if (d < 1.0 && !(Z.liegt && Z.t < 16)) hurt(p, 4, null, {});
  };
  const grube = dt => {
    const p = G.p; Z.t += dt; if ((Z.tropf -= dt) < 0) { Z.tropf = rnd(.6, 2.4); KLANG.ort('tropfen', { x: X(rnd(3, 9)), z: rnd(4, 13) }, .55, { weit: 40, r: rnd(.7, 1.1) }); }
    /* Kein Pfeil zum Ausgang, nur ein Luftzug */ if (Z.t > 8 && !F('anf_weg') && (Z.zug -= dt) < 0) { Z.zug = 5; KLANG.ort('n_boe', { x: X(8), z: 16 }, .8, { weit: 30, r: .8 }); }
    if (Z.liegt && Z.t > .9) denkt('kalk', 'Kalk. Ich liege zwischen Toten, und da oben schüttet uns einer zu.');
    if (Z.liegt) { /* Er liegt, bis man etwas tut */ if (Math.hypot(G.inp.mx, G.inp.mz) > .15 || p.roll > 0 || p.atk) { Z.liegt = 0; Z.auf = .75; Z.ruf = 1.1; KLANG.spiel('effort_m', .5); } p.act = 'liegt'; p.at = 0; p.x = LANDE[0]; p.z = LANDE[1]; p.vx = p.vz = 0; }
    else if (Z.auf > 0) { Z.auf -= dt; p.act = Z.auf > .35 ? 'kriech' : 'ground'; p.vx = p.vz = 0; }
    if (!F('anf_weg')) {
      if (!Z.oben) { oben(); LO.aus = 0; } if (Z.ruf && (Z.ruf -= dt) <= 0) { Z.ruf = 0; G.say(Z.oben, 'Ruhe da unten! Ich bin gleich fertig.', 3.2); } if ((Z.next -= dt) <= 0) { Z.next = 4.6; schaufel(); }
      if (p.z > 14.7) { set('anf_weg'); G.say(Z.oben, 'Nicht schon wieder.', 2.6); Z.geht = 2.2; p.hp = Math.max(p.hp, 24); merke(); }
    }
    for (const q of Z.last) if ((q.t -= dt) <= 0) aufschlag(q); Z.last = Z.last.filter(q => q.t > 0);
    let drin = 0; for (const h of Z.heiss) { h.t -= dt; if ((h.d -= dt) < 0) { h.d = .16; G.part({ x: h.x + rnd(-.45, .45), y: .1, z: h.z + rnd(-.45, .45), vx: rnd(-.1, .1), vy: rnd(.5, .9), vz: rnd(-.1, .1), s: .16, ds: .4, r: .5, g: .5, b: .5, o: .16, life: 1.3, k: 1, soft: 1, rot: rnd(6) }); } if (Math.hypot(p.x - h.x, p.z - h.z) < .85) drin = 1; } Z.heiss = Z.heiss.filter(h => h.t > 0);
    if (!Z.liegt && !F('anf_weg') && Z.t > 11) denkt('zug', 'Von da hinten kommt ein Luftzug. Dort muss es hinausgehen.');
    if (F('anf_weg') && barf() && p.z > 18.4 && p.x < X(20)) denkt('fuss', 'Meine Füße brennen vom Kalk. Da an der Wand stehen Stiefel.');
    if (drin && p.y < .4) { Z.brand += dt * (barf() ? 1.5 : .6); if (Z.brand > .95) { Z.brand = 0; hurt(p, 2, null, {}); KLANG.ort('n_boe', p, .3, { r: 1.7 }); } } else Z.brand = Math.max(0, Z.brand - dt);
    if (Z.geht > 0 && (Z.geht -= dt) <= 0) { G.actors = G.actors.filter(a => a !== Z.oben); Z.oben = null; LO.aus = 1e12; G.nT = -9; KLANG.ort('n_schritte', { x: X(7.6), z: 3 }, .7, { weit: 60 }); }
    /* Durch die Bretter hört man sie schon lachen */ if (!F('anf_frei') && (F('anf_tot') || F('anf_elf')) && (Z.lach -= dt) < 0) { Z.lach = rnd(1.6, 3.2); lache(clamp(.34 - (TOR[0] - p.x) * .02, .08, .34)); }
    if (F('anf_weg') && !F('anf_treff') && p.z > 17.6 && p.x > X(20.6) && !p.atk) treffen();
  };
  /* Der Mann auf dem Sims ist nur ein Umriss mit einer Hacke */
  const oben = () => { const a = makeMon('raeuber', X(6.4), 3.52, 'anf_oben', 'leiche', ZO); Object.assign(a, { n: '', k: 'velten', look: NPC.velten.look, hp: 0, st: 'weg', foe: 0, drawn: 1, weapon: IT.hacke.m, wlen: IT.hacke.l, loot: {}, y: 4.04, yaw: 0, act: 'work', bl: 0 }); a.eig = () => { a.act = 'work'; a.y = 4.04; a.yaw = 0; a.spd = 0; a.flash = 0; }; G.actors.push(a); G.nT = -9; Z.oben = a; };

  /* ---------- Draußen ---------- */
  const hinaus = () => {
    const p = G.p; if (!an() || F('anf_frei')) return G.durch('world', MUND[0] + 2.7, MUND[1], .9); if (Z.raus) return;
    if (!F('anf_tot') && !F('anf_elf')) { /* Ohne Antwort lässt er keinen vorbei. Liegt er am Boden, fehlt ihm morgen einer. */ const v = G.npc.velten; if (v && v.act !== 'knock' && v.hp > 0) { p.x -= 1.7; p.vx = p.vz = 0; return UI.talk(v); } set('anf_elf'); }
    Z.raus = 1; AU.play('gate'); UI.fade(draussenSein);
  };
  const draussenSein = () => { const p = G.p; set('anf_da'); set('anf_treff'); set('anf_weg'); set('anf_frei'); G.zone = p.zone = 'world'; p.x = MUND[0] + 2.7; p.z = MUND[1]; p.y = World.ground(p.x, p.z, World.height(p.x, p.z) + .5); p.vy = 0; p.vx = p.vz = 0; p.yaw = G.cam.yaw = .9; G.cam.pitch = .2; G.cam.snap = 1; G.jump = 1; G.shots.length = 0; G.nT = -9; if (G.day === 1) G.time = clamp(G.time, 3.3, 4.2); G.rain = .8; G.cloud = .95; Z = neu(); leute(); bild(); merke(); UI.dirty = 1; };
  /* aus dem Kerker (kerker.js) ins Freie: ab hier ist alles wie nach der Grube, nur ohne Velten */
  const frei = () => { draussenSein(); Content.plaene(); G.settle(true); };
  const lache = v => { const c = AU.c, L = KLANG.bank && (KLANG.bank.lachen || KLANG.bank.n_kichern); if (!c || !L || !L.length) return; try { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = (KLANG.bank.lachen ? 1 : .64) * rnd(.92, 1.1); f.type = 'lowpass'; f.frequency.value = 1100 + 2600 * v; f.connect(AU.out(v, .4)); s.connect(f); s.start(); Z.L = Z.L.slice(-3); Z.L.push(s); } catch (e) { } };
  /* Solange sie lachen, leben sie. Danach sind es die beiden aus auftakt.js */
  const diebe = lebt => { for (const a of G.actors) if (/^hemd_[ab]$/.test(a.id)) { if (lebt && !a.eig0 && a.eig) { a.eig0 = a.eig; a.tipp0 = a.tipp; a.n0 = a.n; a.tipp = null; a.n = ''; a.eig = () => { a.act = 'ground'; a.spd = 0; a.flash = 0; }; } else if (!lebt && a.eig0) { a.eig = a.eig0; a.tipp = a.tipp0; a.n = a.n0; a.eig0 = null; } } };
  const still = () => { set('anf_still'); Z.still = 6; for (const s of Z.L) try { s.stop(); } catch (e) { } Z.L = []; feuer(0); diebe(0); KLANG.ort('n_boe', { x: FEU[0], z: FEU[1] }, .5, { r: 1.5, weit: 60 }); G.time = Math.max(G.time, 4.4); G.nT = -9; };
  const draussen = dt => {
    const p = G.p, d = Math.hypot(p.x - FEU[0], p.z - FEU[1]);
    if (!F('anf_still')) { Z.w += dt; feuer(1); diebe(1); if ((Z.lach -= dt) < 0) { Z.lach = rnd(.9, 2.3); lache(clamp(1.15 - d / 42, .12, .9)); } if (Z.w > 2 && d < 16 || Z.w > 24) still(); }
    else if (Z.still > 0) { Z.still -= dt; G.silence = clamp(Z.still / 1.5, 0, 1) * .85; if (!Z.titel && Z.still < 3.6) { Z.titel = 1; UI.banner('Kapitel 1', 'Das stille Tal'); if (typeof MUS !== 'undefined' && MUS.hades) MUS.hades(.4); } }
    if (G.time < 6.4) { G.rain = Math.max(G.rain, .7); G.cloud = Math.max(G.cloud, .85); }
    /* Nass, nackt, November: Die Kälte nimmt, aber sie bringt ihn nicht ganz um */
    const warm = p.eq.a || Math.hypot(p.x + 183.8, p.z - 169.6) < 5 || !F('anf_still') && d < 4; if (!warm && p.hp > 5 && (Z.kalt += dt) > 5.5) { Z.kalt = 0; p.hp = Math.max(5, p.hp - 1); say3(p, 'Kälte'); }
    if (F('anf_still') && Z.still <= 0 && (F('m_wendel') || G.time > 7.5 || G.day > 1)) { set('anf_ende'); feuer(0); }
  };
  /* Zwischen Stollen, Feuer und Wendel ist in dieser Nacht kein Raubtier. Wer später lädt, trifft sie wieder. */
  const strecke = (x, z) => { let b = 1e9; const L = [MUND, FEU, WEN]; for (let i = 0; i < 2; i++) { const [a, c] = [L[i], L[i + 1]], u = clamp(((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2), 0, 1); b = Math.min(b, Math.hypot(x - a[0] - (c[0] - a[0]) * u, z - a[1] - (c[1] - a[1]) * u)); } return b; };
  const leute = () => {
    if (!F('anf')) return; if (!G.gone.anf_ratte && !F('anf_frei') && !G.actors.some(a => a.id === 'anf_ratte')) { const r = makeMon('ratte', X(9.6), 19.9, 'anf_ratte', 'ratte', ZO); r.hp = r.hpMax = 17; r.m = { ...r.m, at: 5 }; r.at0 = 5; /* halb verhungert */ G.actors.push(r); }
    if (an() && F('anf_frei')) G.actors = G.actors.filter(a => !(a.mon && a.foe && a.zone === 'world' && a.hp > 0 && !/^hemd_/.test(a.id) && strecke(a.x, a.z) < 18));
  };

  /* ---------- Beginn, Rückkehr, Überspringen ---------- */
  const merke = () => { try { punkt = clone(G.pack()); } catch (e) { punkt = null; } };
  const setz = () => { const p = G.p; set('anf'); p.inv = { brief: 1 }; p.eq.w = p.eq.a = p.eq.b = null; p.gold = 0; p.hp = 34; G.time = 1.4; G.day = 1; G.rain = 0; G.zone = p.zone = ZO; p.x = LANDE[0]; p.z = LANDE[1]; p.y = 0; p.yaw = G.cam.yaw = 0; G.dress(); G.cam.snap = 1; G.nT = -9; Z = neu(); leute(); bild(); UI.dirty = 1; };
  const los = () => { setz(); Z.los = 1; };
  const nochmal = () => { const s = punkt; if (s) G.restore(clone(s)); else { G.fresh(); setz(); } Z = neu(); if (G.zone === ZO && !F('anf_weg')) liegen(); G.mode = 'play'; };
  const ueberspringen = () => { if (!F('anf')) setz(); set('anf_stiel'); set('anf_tot'); G.flag.d_velten_drin = 1; if (!has('anf_stiel')) G.give('anf_stiel', 1, 1); if (!has('brot')) G.give('brot', 1, 1); G.p.hp = Math.max(24, G.p.hp); if (Szene.an) { Szene.an.ende = null; Szene.weg(); } draussenSein(); Content.plaene(); G.settle(true); };

  let u = 0; const tick = dt => {
    if (!G.p || !G.flag) return; if ((u += dt) > .7) { u = 0; bild(); } if (!an()) { if (Z.oben) Z = neu(); return; } if (Z.los && G.mode === 'play') { Z.los = 0; return void wurf(); /* der Vorspann kommt mit der gebauten Kutsche */ } if (G.mode !== 'play') return; if (G.zone === ZO) grube(dt); else if (G.zone === 'world' && F('anf_frei')) draussen(dt);
  };
  { const t0 = Content.tick; Content.tick = dt => { t0(dt); tick(dt); }; }
  { const p0 = populate; populate = () => { p0(); Z = neu(); if (DF) feuer(0); leute(); bild(); }; }
  { const i0 = Content.install; Content.install = () => {
    i0(); const f0 = G.fresh; G.fresh = (...a) => { punkt = null; const r = f0(...a); bild(); return r; };
    const d0 = UI.dead; UI.dead = function (src) {
      if (!an()) return d0.call(this, src); const b = this.bigK('tod'), j = Stand.juengster(); this.mleer(); b.innerHTML = `<h1>Du bist tot</h1><p>Jetzt stimmt die Zahl.</p>${FRIES}<button class="btn pri" id="anoch">Noch einmal</button>${j ? '<button class="btn" id="anlad">Letzten Spielstand laden</button>' : ''}<button class="btn" id="antit">Zum Titel</button>`; b.style.opacity = 1; show('big'); show('hud', 0); this.clr();
      const los1 = f => { show('big', 0); this.fade(() => { f(); show('hud'); }); }; $('anoch').onclick = () => los1(nochmal); if (j) $('anlad').onclick = () => los1(() => Stand.laden(j[0])); $('antit').onclick = () => { show('big', 0); titleScreen(); };
    };
  }; }

  /* ---------- Danach: Wendel, das Tor ---------- */
  { const w = NPC.wendel; let alt = w.hi;
    const NEU = ['Kalk im Haar und fremde Stiefel an den Füßen. Du kommst aus der Grube.', '>Zwei Kerle haben mich da hineingeworfen. Sie dachten, ich wäre tot.', 'Das haben sie nicht gedacht, das war ihnen nur egal. Für jeden Toten bekommen sie Geld. Setz dich ans Feuer, du zitterst ja.', '>Wir hatten einen Unfall mit der Kutsche. Da kam plötzlich der halbe Berg herunter.', 'Der kommt jede Nacht, seit Wochen, immer um Mitternacht. Dein Kutscher hat es nicht geschafft. Tut mir leid.', '>Ich muss nach Karrow. Ich habe einen Brief für den Zöllner.', 'Karrow ist die Stadt da unten am See. Hinunter kommst du. Nur zurück geht es nicht mehr: Oben am Pass steht eine Nebelwand. Wir nennen sie das Grau. Wer hineingeht, kommt nicht wieder heraus.', '>Dann sitze ich hier fest.', 'Wie wir alle. Ich heiße Wendel, ich flicke Kessel. Und du?', '>David.', 'Dann frag, David. Um diese Zeit bin ich der Einzige hier, der noch antwortet.'];
    const KER = ['Kein Hemd, fremde Stiefel und Stroh im Haar. Du kommst aus dem Keller unter der Straße.', '>Du weißt von dem Keller? Da sitzen Leute in Zellen!', 'Jeder hier weiß davon. Wer nachts am Pass verunglückt, landet dort unten, und am Morgen ist er weg. Setz dich ans Feuer, du zitterst ja.', '>Und niemand tut etwas dagegen?', 'Die Paladine sagen, da gibt es keinen Keller. Dann ist da auch keiner. So lebt es sich ruhiger.', '>Was ist mit meinem Kutscher?', 'Der hat es nicht geschafft. Tut mir leid. Der Berg kommt hier jede Nacht herunter, seit Wochen, immer um Mitternacht.', '>Ich muss nach Karrow. Ich habe einen Brief für den Zöllner.', 'Karrow ist die Stadt da unten am See. Hinunter kommst du. Nur zurück geht es nicht mehr: Oben am Pass steht eine Nebelwand. Wir nennen sie das Grau. Wer hineingeht, kommt nicht wieder heraus.', '>Dann sitze ich hier fest.', 'Wie wir alle. Ich heiße Wendel, ich flicke Kessel. Und du?', '>David.', 'Das kam aber spät.', '>Mein Kopf brummt noch. Der Name steht auch in meinem Hosenbund, eingenäht, gleich neben dem Brief.', 'Dann wird er wohl stimmen. Also frag, David. Um diese Zeit bin ich der Einzige hier, der noch antwortet.'];
    Object.defineProperty(w, 'hi', { configurable: true, enumerable: true, get: () => G.flag && F('anf') ? F('ker') ? KER : NEU : alt, set: v => { alt = v; } });
    const h0 = w.hiF; w.hiF = () => { if (!F('anf')) return h0(); const q0 = G.quest; G.quest = function (id, txt) { return id !== 'hemd' ? q0.call(G, id, txt) : G.quests.hemd ? 0 : q0.call(G, id, 'Zwei Kerle haben mir Hemd und Gold abgenommen und mich in die Kalkgrube geworfen. An ihrem Feuer bei den Bäumen haben sie noch gelacht. Dann wurden beide still, im selben Augenblick. Ich sollte dort nachsehen.'); }; try { h0(); } finally { G.quest = q0; } };
    w.top.push(t('Wo ist Velten?', ['>Wo ist Velten?', 'Weg. Seit der Nacht, in der du aus der Grube gekommen bist. Seine Stiefel stehen jetzt unten bei den anderen.'], { id: 'velten', c: () => spaeter() && F('anf_elf') && !F('anf_tot') }));
    NPC.dagna.top.push(t('Ich heiße David.', ['>Ich heiße David.', 'David? Der steht auf Veltens Totenliste, seit heute Nacht. Du bist tot.', '>Dann lass doch einfach einen Toten durch.', 'Das ginge. Aber Tote zahlen doppelt.'], { id: 'anf_liste', c: () => F('anf_tot') && F('anf_ende') && !F('pass') })); }

  return { los, setz, nochmal, ueberspringen, frage, an, bild, ZO, FEU, KREIS, get Z() { return Z; }, get mund() { return MUND; }, get teile() { return { AUS, COL, M, LO, LU, DF }; },
    barf, frei, band,
    /* was außerhalb der gewöhnlichen Gespräche gesagt wird, für die Aufnahme */
    SAETZE: [['anf_kutscher', 'Siehst du die Lichter da unten? Das ist Karrow. Noch eine Stunde, dann hast du ein trockenes Bett.'], ['anf_kutscher', 'Drei Tage durch den Regen, für einen einzigen Brief? Was steht denn drin?'], ['anf_kutscher', 'Dann sage ich dir etwas umsonst, Junge: Vor dir haben drei Boten diesen Brief abgelehnt.'], ['anf_kutscher', 'Weil es gleich Mitternacht ist. Und um Mitternacht will hier oben keiner auf der Straße sein.'], ['anf_kutscher', 'Der Berg kommt! Halt dich fest!'],
      ['anf_dieb1', 'Hemd, Gold, Stiefel. Mehr hat er nicht dabei.'], ['anf_dieb2', 'Du, der hier atmet noch.'], ['anf_dieb1', 'Ist mir gleich. Velten zahlt erst, wenn jeder Krug voll ist. Und einer ist noch leer.'], ['anf_dieb2', 'Und wenn er da unten aufwacht?'], ['anf_dieb1', 'Dann hat Velten ihn längst mit Kalk zugeschüttet. Los, wirf ihn zu den anderen.'],
      ['velten', 'Ruhe da unten! Ich bin gleich fertig.'], ['velten', 'Nicht schon wieder.'], ['held', 'Kalk. Ich liege zwischen Toten, und da oben schüttet uns einer zu.'], ['held', 'Von da hinten kommt ein Luftzug. Dort muss es hinausgehen.'], ['held', 'Meine Füße brennen vom Kalk. Da an der Wand stehen Stiefel.'], ['held', 'Die passen. Dem hier nützen sie nichts mehr.']] };
})();
/* barfuß, bis er die Stiefel eines Toten trägt; Hufschlag im Vorspann */
{ const d0 = G.dress; G.dress = function () { d0.call(this); const p = this.p; if (p && p.look && this.flag && Anfang.barf()) p.look = { ...p.look, barf: 1 }; }; }
