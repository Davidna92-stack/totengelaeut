'use strict';
/* Die Tafel am Kesslerhof: David isst mit zehn anderen, und man sieht es. Ersetzt den alten Knopf, der vor leeren Bänken nur eine Zeile zeigte.
   Beginnt nach „Ich esse mit“ oder „Danke, ich habe keinen Hunger“ bei Irmhild oder am Tisch selbst, zu jeder Stunde: Die Szene wird zum Abend.
   Merker wie bisher: kes_gegessen, kes_nein, kes_teller. Neu: kes_tisch (gesehen), kes_tisch_t (wann), kes_spaeter (der eine Satz danach).
   Wahl im Trockenlauf: Tisch.probe 0 oder 1, sonst wie im Gespräch gesagt. Lädt nach kessler.js und ui.js. */
const Tisch = { U: [], Z: [], W: [], gew: -1, probe: undefined, schale: 0, haut: 0 };
{
  const T = Tisch, D = Math.PI, HAUS = { x: Kessler.HOF[0], z: Kessler.HOF[1], ry: D }, jetzt = () => G.day * 24 + G.time, vorbei = () => fertig('kes_mahl') || F('kes_mahl2') || F('kes_gebet2'), laut = (k, x, z, v = 1) => { const q = toW(HAUS, x, z); try { KLANG.ort(k, { x: q[0], z: q[1] }, v, { wet: .3 }); } catch (e) { } };
  /* wer, Platz, Blick, Weg von der Tür dorthin. In dieser Reihenfolge kommen sie herein */
  const HINTEN = x => [[3.95, 2.9], [3.75, -1.75], [x, -2.28]], VORN = x => [[4, 2.7], [x, 1.3]];
  const SITZ = [['kes_gerold', -.4, -1.62, 0, HINTEN(-.4)], ['kes_ennlin', .8, -1.62, 0, HINTEN(.8)], ['kes_volprecht', -5.35, -.6, D / 2, [[4, 2.7], [-5.1, 1.35]]], ['kes_bartel', -4, .42, D, VORN(-4)], ['kes_g1', -4, -1.62, 0, HINTEN(-4)], ['kes_g2', -2.8, -1.62, 0, HINTEN(-2.8)], ['kes_g3', -1.6, -1.62, 0, HINTEN(-1.6)], ['kes_g4', -2.8, .42, D, VORN(-2.8)], ['kes_g5', -1.6, .42, D, VORN(-1.6)], ['kes_irmhild', -.4, .42, D]], DAV = [.8, .42];
  T.SITZ = SITZ; T.WAND = [1.4, 4.86];

  /* ---------- Haltungen ---------- */
  /* Hände auf dem Tisch. Der Kopf folgt U (0 bis 1) zu dem, was W sagt: So drehen sich zehn Köpfe zugleich und sonst nichts */
  for (let i = 0; i < SITZ.length; i++) { POSE['ti_s' + i] = (P, t) => { POSE.sit(P, t); const u = T.U[i] || 0, w = T.W[i] || 0; P[J.lx] = P[J.ax] = -.80; P[J.le] = P[J.ae] = -1.04; P[J.ay] = -.30; P[J.ly] = -.35; P[J.sx] = .17; P[J.hx] = .17 * (1 - u); P[J.hy] = w * .76 * u; P[J.sy] = w * .24 * u; }; AIR['ti_s' + i] = 1; }
  POSE.ti_david = (P, t) => { POSE.sit(P, t); P[J.ax] = -.92; P[J.ae] = -1.12; P[J.ay] = -.30; P[J.lx] = -.80; P[J.le] = -1.10; P[J.ly] = -.35; P[J.sx] = .20; P[J.hx] = .34 + Math.sin(t * 1.9) * .012; }; AIR.ti_david = 1;
  /* an der Wand: Rücken angelehnt, Kopf unten, die Hände vor sich, und sie hören nicht auf zu zittern */
  POSE.ti_wand = (P, t) => { const z = Math.sin(t * 31) * .020 + Math.sin(t * 47 + 1) * .013, a = Math.sin(t * 2.7); P[J.y] = -.055; P[J.rx] = -.07; P[J.gx] = -.24; P[J.gk] = .16; P[J.bx] = -.15; P[J.bk] = .20; P[J.gz] = .07; P[J.bz] = .09; P[J.sx] = .17 + a * .035; P[J.hx] = .40 - a * .03; P[J.lx] = -.66; P[J.ax] = -.62; P[J.le] = -1.42 + z; P[J.ae] = -1.36 - z; P[J.ly] = -.28; P[J.ay] = -.24; P[J.lz] = P[J.az] = .10; };

  /* ---------- Schüssel, Suppe und was darin schwimmt ---------- */
  const netze = () => {
    if (Mesh.ti_schale) return; const neu = f => { const b = new MB(); f(b); return b.build(); };
    Mesh.ti_schale = neu(b => b.mat(MAT.wood, 0x7a5a3c).lathe([[.02, 0], [.10, .002], [.146, .040], [.158, .076], [.150, .080], [.136, .046], [.09, .016], [.01, .013]], 26));
    Mesh.ti_suppe = neu(b => { const r = rng(9); b.mat(MAT.metal, 0x4e2010).lathe([[.144, .056], [.06, .0585], [.001, .0585]], 22); b.mat(MAT.metal, 0xb07c3c); for (let i = 0; i < 17; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .125, w = .003 + r() * .009; b.push().at(Math.cos(a) * d, .0590, Math.sin(a) * d).lathe([[w, 0], [.0005, .0006]], 9).pop(); } b.mat(MAT.skin, 0xc4a488); for (let i = 0; i < 7; i++) { const a = r() * TAU, d = .03 + r() * .09; b.push().at(Math.cos(a) * d, .053, Math.sin(a) * d, r() * 6).ball(.013 + r() * .009, 7, 5, 1.3, .7, 1).pop(); } });
    /* ein Stück Haut, gewölbt, darauf feine blaue Linien: ein Mast, ein Segel, ein Stück Rumpf, dann ist der Rand */
    Mesh.ti_haut = neu(b => { const h = (x, z) => .004 - (x * x * 3.2 + z * z * 5), rand = (i, j) => { const u = i / 6 * 2 - 1, v = j / 5 * 2 - 1, k = Math.sqrt(1 - Math.min(.55, u * u * v * v)), n = 1 + .10 * Math.sin(i * 2.3 + j * 1.7); return [u * .036 * k * n, 0, v * .029 * k * n]; }, P = (i, j) => { const q = rand(i, j); q[1] = h(q[0], q[2]); return q; }; for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]; b.mat(MAT.skin, i === 0 || j === 0 || i === 5 || j === 4 ? 0xa88468 : 0xcfae94).face(...q); b.mat(MAT.skin, 0xd8c2a4).face(...q.slice().reverse().map(p => [p[0], p[1] - .0022, p[2]])); }
      const L = (x0, z0, x1, z1, w = .0016) => b.mat(MAT.plain, 0x24466a).beam(x0, h(x0, z0) + .0010, z0, x1, h(x1, z1) + .0010, z1, w, .0007); L(0, .015, 0, -.019, .0020); L(0, .012, .0165, -.004); L(0, -.017, .0165, -.004); L(0, .010, -.012, -.003); L(0, -.013, -.012, -.003); L(-.024, .0155, .021, .0155, .0024); L(-.024, .0155, -.019, .0225); L(-.019, .0225, .004, .0245); L(0, -.019, .006, -.0215); });
  };
  { const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); if (!Szene.an || !T.schale) return; netze(); const q = toW(HAUS, DAV[0], -.22), y = World.houses.kes_haus.y + .16 + .812, e = smooth(0, 1, T.haut), t = Szene.an.t; stamp(Mesh.ti_schale, q[0], y, q[1], 0); stamp(Mesh.ti_suppe, q[0], y, q[1], t * .10); if (e > .02) { A.reset(TM); A.tr(TM, q[0] + .012, y + lerp(.034, .0635, e) + Math.sin(t * 1.4) * .0012, q[1] - .008); A.ry(TM, D + .35 + t * .05); A.rx(TM, lerp(D, .10, e)); GLX.put(Mesh.ti_haut, TM, 1, 1, 1, 0); }
      const p = G.p; if (p.M && (p.act === 'loeffel' || p.act === 'ti_david' && !T.liegt) && Mesh.hl_loeffel) { const m = A.id(); A.copy(m, p.M[9]); A.tr(m, .005, -.085, .035); A.rx(m, 1.25); GLX.put(Mesh.hl_loeffel, m, 1, 1, 1, 0); } }; }

  /* ---------- Zwei Antworten, mitten in der Szene ---------- */
  const wahl = (s, L) => {
    T.gew = -1; if (GLX.TROCKEN) { let t = 0; return dt => { if ((t += dt) < 1.5) return false; T.gew = T.probe ?? (T.art === 'iss' ? 0 : 1); return true; }; }
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:max(13%,calc(env(safe-area-inset-bottom) + 64px));transform:translateX(-50%);z-index:61;display:flex;flex-direction:column;gap:9px;width:min(86vw,460px);pointer-events:auto;font-family:Alegreya,Georgia,serif'; d.innerHTML = L.map(([q, f], i) => `<button class="btn" data-w="${i}" style="display:block;width:100%;text-align:left">${esc(q)}<small style="display:block;font-size:.84em;line-height:1.25;color:#b9a67c;margin-top:2px">${esc(f)}</small></button>`).join('');
    d.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b && T.gew < 0) { T.gew = +b.dataset.w; d.remove(); } }); document.body.append(d); s.beim = () => d.remove(); return () => T.gew >= 0;
  };

  /* ---------- Die Szene ---------- */
  T.spiele = art => {
    if (Szene.an || F('kes_tisch') || vorbei()) return 0; const p = G.p, yh = World.houses.kes_haus.y + .16, spaet = G.time >= 21.5; if (G.time < 19) G.time = 19; if (p.drawn) p.drawn = 0; Object.assign(T, { art, gew: -1, schale: 0, haut: 0, liegt: 0, sitzen: 0, gleich: 0, U: SITZ.map(() => 0), Z: SITZ.map(() => 0), W: SITZ.map(([, x, z, y]) => clamp(angDiff(y, Math.atan2(DAV[0] - x, DAV[1] - z)), -1.35, 1.35)) }); Content.plaene();
    return Szene.spiele({ x: HAUS.x, z: HAUS.z, y: yh, ry: D, zone: 'world' }, function* (s) {
      const feuer = (x, y, z, c, r) => { const q = toW(HAUS, x, z); G.flash(q[0], yh + y, q[1], c, r, 111); }; feuer(-1.2, 1.3, -.6, [1.0, .53, .21], 6.6); feuer(2.1, .9, -2.9, [.85, .40, .13], 4.6); s.licht(.30);
      const alle = SITZ.map(([k, x, z, y], i) => s.figur(k, i === 9 ? { x, z, y: 0, yaw: y, act: 'ti_s9' } : { x: 4.2, z: 5.7, y: 0, yaw: D, act: 'idle' })), ir = alle[9]; T.U[9] = T.Z[9] = 1; s.david({ x: DAV[0], z: DAV[1], y: 0, yaw: D, act: 'sit' });
      /* sie kommen einer nach dem anderen, und sie setzen sich */ let uhr = 0, tk = 0, lu = 0, loeffeln = 0, steigt = 0; const G9 = alle.slice(0, 9).map((a, i) => ({ a, i, t: 1.2 + i * .85, n: 0, da: a ? 0 : 1 })), sitz = g => { g.da = 1; T.sitzen++; const [, x, z, y] = SITZ[g.i]; s.figur(g.a, { x, z, y: 0, yaw: y, act: 'ti_s' + g.i }); laut('knarren', x, z, .6); };
      s.takt = dt => {
        for (let i = 0; i < 10; i++) T.U[i] += clamp(T.Z[i] - T.U[i], -dt / .42, dt / .42); if (steigt) T.haut = Math.min(1, T.haut + dt / 2.5);
        if (T.sitzen < 9) { const u0 = uhr; uhr += dt; if (u0 < 1.2 && uhr >= 1.2) s.ton('gate', .4); for (const g of G9) { if (g.da || uhr < g.t || g.a.szene.ziel) continue; const P = SITZ[g.i][4]; if (g.n < P.length) s.geht(g.a, ...P[g.n++], 1.65); else if (g.n++ === P.length) s.geht(g.a, SITZ[g.i][1], SITZ[g.i][2], 1.2); else sitz(g); } }
        /* zehn Löffel in genau demselben Augenblick; Davids eigener geht daneben, bis er weiterisst */ if (loeffeln) { tk += dt; const u = tk % 2.6 / 2.6; if (u < lu) s.ton('pick', .55); if (lu < .56 && u >= .56) s.ton('drink', .22); lu = u; for (const a of alle) if (a) a.clock = tk; p.clock = T.gleich ? tk : tk * .81 + 1.1; }
      };
      const essen = () => { tk = 0; lu = 0; loeffeln = 1; for (let i = 0; i < 10; i++) T.Z[i] = 0; for (const a of alle) if (a) { s.tut(a, 'loeffel'); a.clock = 0; } }, still = () => { loeffeln = 0; alle.forEach((a, i) => a && s.tut(a, 'ti_s' + i)); };

      /* 1. Es wird Abend. Sind sie vor der Bank schon an ihm vorbeigegangen (kessler2.js), sitzen sie bereits: zehn Köpfe, die ihn ansehen, und keiner hat angefangen */ const schon = F('kes_wartet'); s.schwarz(1, .01); s.ton('fire', .35); if (schon) for (const g of G9) if (g.a) { const [, x, z, y] = SITZ[g.i]; g.da = 1; T.sitzen++; s.figur(g.a, { x, z, y: 0, yaw: y, act: 'ti_s' + g.i }); T.U[g.i] = T.Z[g.i] = 1; } yield s.erz(schon ? 'Sie sitzen schon. Keiner hat angefangen.' : spaet ? 'Es ist spät. Sie haben gewartet.' : 'Es wird Abend.');
      if (schon) { s.kamera({ von: [3.1, 1.92, -2.5], nach: [2.2, 1.70, -2.0], blick: [-1.9, .92, -.2], t: 6 }); s.schwarz(0, 1.4); yield s.warte(3.4); for (let i = 0; i < 9; i++) T.Z[i] = 0; s.ton('pick', .3); T.Z[9] = 0; yield s.warte(1.2); } else {
      s.kamera({ von: [.10, 1.52, -1.12], nach: [.24, 1.45, -1.0], blick: [.95, 1.16, .9], t: 12 }); s.schwarz(0, 1.5); yield s.warte(9.2);
      s.kamera({ von: [3.3, 2.28, -2.95], nach: [2.7, 2.18, -2.85], blick: [-1.8, .86, -.1], t: 8 }); { let n = 0; yield dt => (n += dt) > 9 || T.sitzen >= 9; } for (const g of G9) if (!g.da) sitz(g); T.Z[9] = 0; yield s.warte(1.0); }
      /* 2. Ein Satz, und alle antworten */ for (const a of alle) if (a) s.tut(a, 'gebet'); s.kamera({ von: [-3.45, 1.40, -.42], nach: [-3.75, 1.36, -.48], blick: [-5.35, 1.16, -.6], t: 5 }); yield s.warte(.6); yield s.sagt('kes_volprecht', 'Wir danken dem, der bleibt.');
      s.kamera({ von: [.02, 1.48, -1.0], nach: [.16, 1.42, -.86], blick: [.62, 1.12, .40], t: 4 }); s.laut('moan', .2); yield s.sagt('kes_g1', 'Wir danken.', { n: 'Alle' }); yield s.warte(.4);
      /* 3. Zehn Löffel */ essen(); T.schale = 1; s.tut(p, art === 'iss' ? 'loeffel' : 'ti_david'); s.kamera({ von: [1.55, 1.34, -.26], nach: [-4.2, 1.34, -.26], blick: [1.0, 1.14, -1.6], bis: [-4.5, 1.14, -1.55], t: 8.4 }); yield s.warte(8.4);
      if (art === 'iss') { s.kamera({ von: [.22, 1.42, -.70], nach: [.32, 1.40, -.58], blick: [.8, 1.20, .34], t: 5 }); yield s.sagt('held', '… Das ist gut. Was ist das?'); s.kamera({ von: [.66, 1.38, -.48], nach: [.54, 1.36, -.40], blick: [-.4, 1.20, .34], t: 9 }); yield s.sagt('kes_irmhild', 'Familienrezept.'); yield s.sagt('held', 'Und das Fleisch?'); yield s.sagt('kes_irmhild', 'Familie.'); yield s.warte(.9); yield s.sagt('kes_irmhild', '… Familienrezept, sage ich doch. Iss auf.'); }
      /* 4. Davids Schüssel: Etwas dreht sich an die Oberfläche */ s.tut(p, 'ti_david'); s.kamera({ von: [.50, 1.25, -.04], nach: [.67, 1.11, -.11], blick: [.808, .868, -.224], t: 6 }); laut('tropfen', .8, -.2, .7); yield s.warte(1.0); steigt = 1; yield s.warte(4.4);
      /* 5. Das Kauen hört auf, bei allen zugleich */ still(); s.kamera({ von: [2.10, 1.52, -.18], nach: [1.88, 1.46, -.22], blick: [-2.5, 1.04, -.55], t: 6 }); yield s.warte(1.0); for (let i = 0; i < 10; i++) T.Z[i] = 1; yield s.warte(2.0);
      s.kamera({ von: [.48, 1.37, -.32], nach: [.38, 1.35, -.24], blick: [-.4, 1.20, .34], t: 5 }); yield s.sagt('kes_irmhild', 'Schmeckt es dir nicht, Junge?'); s.kamera({ von: [.06, 1.44, -.94], nach: [.20, 1.39, -.74], blick: [.8, 1.18, .34], t: 14 });
      yield wahl(s, [['Weiteressen', 'Du wirst satt. Satter, als gut für dich ist.'], ['Den Löffel hinlegen', 'Das hört hier keiner gern.']]);
      if (!T.gew) { /* sein Löffel fällt in ihren Takt */ T.gleich = 1; essen(); s.tut(p, 'loeffel'); if (art === 'iss') yield s.warte(3.4); else { yield s.warte(1.4); yield s.sagt('kes_irmhild', 'Braver Junge. Langsam, es ist heiß.'); } } else { T.liegt = 1; s.ton('pick', .8); s.tut(p, 'ti_david'); yield s.warte(1.8); s.kamera({ von: [.48, 1.37, -.32], nach: [.42, 1.35, -.26], blick: [-.4, 1.20, .34], t: 5 }); yield s.sagt('kes_irmhild', 'Wie du willst. Ich stelle dir den Teller warm.'); essen(); yield s.warte(.6); }
      /* 6. Unter den Dielen */ s.kamera({ von: [1.95, .40, -.20], nach: [1.62, .30, -.22], blick: [-1.6, .0, -.32], t: 6 }); yield s.warte(1.7); yield s.sagt('kes_gast', 'Satt?', { n: '', vol: .35 }); yield s.warte(.5); s.kamera({ von: [-.25, 1.36, -.40], nach: [-.60, 1.34, -.42], blick: [-1.3, 1.14, -1.6], t: 4 }); yield s.warte(2.7);
      /* 7. Draußen */ s.ton('gate', .6); yield s.schwarz(1, .22); loeffeln = 0; T.schale = 0; if (G.time < 20.25) G.time = 20.25; s.licht(undefined); feuer(3.0, 1.7, 5.7, [.95, .55, .25], 5); s.david({ x: T.WAND[0], z: T.WAND[1], yaw: 0, act: 'ti_wand' }); s.kamera({ von: [2.55, 1.40, 6.45], nach: [2.18, 1.36, 5.95], blick: [1.4, 1.20, 4.86], t: 13 }); yield s.warte(.5); s.schwarz(0, .9); laut('atem', 1.4, 5, 1); yield s.warte(1.6); laut('atem', 1.4, 5, 1); yield s.warte(1.0);
      for (const q of T.gew ? ['Das war Haut.', 'Kein Schwein trägt ein Schiff auf der Haut.', 'Und sie haben alle gewartet, ob ich schlucke.'] : ['Da war ein Schiff.', 'Ich habe trotzdem geschluckt.', 'Und ich will noch einen Teller.']) { yield s.sagt('held', q); yield s.warte(.55); } laut('atem', 1.4, 5, .8); yield s.warte(.6);
    }, () => {
      const ass = T.gew < 0 ? art === 'iss' : !T.gew; T.schale = 0; G.fl = (G.fl || []).filter(q => q.m !== 111); if (G.time < 20.25) G.time = 20.25; set('kes_tisch'); G.flag.kes_tisch_t = jetzt();
      if (!F('kes_teller')) (ass ? T.f1 : T.f0)(); else if (ass && !F('kes_gegessen')) { set('kes_gegessen'); delete G.flag.kes_nein; G.p.hp = G.p.hpMax; }
      const [x, z] = toW(HAUS, T.WAND[0], T.WAND[1] + .45); G.zone = p.zone = 'world'; Object.assign(p, { x, z, y: World.ground(x, z, World.height(x, z) + .6), vx: 0, vz: 0, act: 'idle' }); World.resolve(p, p.r, p.y); const t = toW(HAUS, 4.2, 4.4); G.cam.yaw = p.yaw = Math.atan2(t[0] - p.x, t[1] - p.z); Content.plaene(); G.settle(true);
    });
  };

  /* ---------- Gespräch und Knopf ---------- */
  { const top = NPC.kes_irmhild.top, iss = top.find(q => q.id === 'iss'), nein = top.find(q => q.id === 'nein'); T.f1 = iss.f; T.f0 = nein.f; iss.f = () => { G.after = () => T.spiele('iss'); }; nein.f = () => { G.after = () => T.spiele('nein'); }; iss.l = ['>Ich esse mit.', 'Braver Junge. Langsam, es ist heiß.']; nein.l = ['>Danke, ich habe keinen Hunger.', 'Doch. Den haben alle. Manche merken es nur später.']; }
  Content.dinge.push(['kes_tisch', 'Am Tisch Platz nehmen', ...toW(HAUS, 2.0, .7), 1.6, () => F('kes_da') && !F('kes_tisch') && !vorbei(), () => T.spiele('knopf')]);

  /* 8. Nach dem nächsten Schlaf oder einem halben Tag: ein Satz, wenn er gegessen hat */
  { const t0 = Content.tick; let u = 0, zuletzt = 0; Content.tick = dt => { t0(dt); if (!G.p || G.mode !== 'play' || Szene.an || G.fight || (u += dt) < .5) return; u = 0; const j = jetzt(), sprung = zuletzt && j - zuletzt > 2; zuletzt = j; if (!F('kes_tisch_t') || F('kes_spaeter') || !F('kes_gegessen') || vorbei() || !(sprung && j > G.flag.kes_tisch_t || j - G.flag.kes_tisch_t > 12)) return; set('kes_spaeter'); const p = G.p; G.say({ k: 'held', n: 'David', look: p.look, zone: G.zone, x: p.x, y: p.y, z: p.z }, 'Ich habe Hunger, und ich weiß genau, worauf.', 4); }; }
}

/* ================= Räucherkammer und Hackklotz ================= */
/* Vier Dinge kommen vom Bildhauer. Einhängen genügt: Kammer.NETZ.unterarm = Netz, oder eine Funktion TM => zeichnen. Fehlt eins, steht das gebaute da.
   Ursprung und Maß in Metern: haken: oben am Balken, hängt nach −y, trägt bei −.36. unterarm: oben am Schnitt, Hand nach −y, .56 lang, Handrücken mit dem kleinen Schiff nach +z.
   lache: flach auf y 0, Halbmesser 1. block: Fuß auf y 0, Oberseite .64, Durchmesser .80. */
const Kammer = {
  /* VORN: Drehung, bei der der Handrücken mit dem Schiff nach +z zeigt */ NETZ: { unterarm: null, haken: null, lache: null, block: null }, A: [], u: 0, tropf: 1, klirr: 0, VORN: 0,
  /* neun Haken in drei Reihen, wie sie immer hingen */
  stell() { /* Mit koerperteile.js hängen dort echte Arme an Ketten, dann bleibt hier nur ihr Eigenleben */ if (typeof Teile !== 'undefined') return; const [x, z] = Kessler.RAUCH, R = { x, z, ry: -Math.PI / 2 }, y = World.height(x, z) + .16; this.y = y; for (let i = 0; i < 9; i++) { const q = toW(R, -1.7 + (i % 3) * 1.35, -1.5 + (i / 3 | 0) * 1.3); this.A.push({ x: q[0], z: q[1], y: y + 2.64, ry: i * 1.7 % TAU, a: 0, b: 0, va: 0, vb: 0 }); } const bx = x - 5.4, bz = z - 1.4; this.B = [bx, World.height(bx, bz), bz]; },
  netze() {
    if (Mesh.ke_haken) return; const neu = f => { const b = new MB(); f(b); return b.build(); };
    Mesh.ke_haken = neu(b => { b.mat(MAT.metal, 0x4c4238); for (let i = 0; i < 5; i++) { b.push().at(0, -.022 - i * .040, 0, i % 2 ? Math.PI / 2 : 0); for (const q of [-1, 1]) b.box(q * .0115, -.024, 0, .007, .048, .009); for (const q of [-1, 1]) b.box(0, q * .021 - .004, 0, .026, .008, .009); b.pop(); } let q = [0, -.205, 0]; for (const n of [[0, -.285, 0], [.012, -.312, 0], [.018, -.335, 0], [.010, -.357, 0], [-.012, -.364, 0], [-.032, -.350, 0], [-.038, -.326, 0], [-.034, -.304, 0]]) { b.beam(...q, ...n, .012, .012); q = n; } });
    Mesh.ke_unterarm = neu(b => {
      A.rx(b.m, Math.PI); b.mat(MAT.skin, 0x4a120c).lathe([[.001, .006], [.030, .004], [.046, .009], [.0535, .020]], 18, 1, .88); b.mat(MAT.bone, 0xc9b996); for (const [x, z, r] of [[.016, .004, .0110], [-.015, -.004, .0085]]) b.push().at(x, -.012, z).lathe([[r, .024], [r, .004], [.001, 0]].reverse(), 9).pop();
      b.mat(MAT.skin, 0x54392e).lathe([[.0535, .018], [.0595, .050], [.0625, .095], [.0605, .150], [.0545, .215], [.0465, .280], [.0385, .340], [.0335, .390], [.0325, .420]], 20, 1, .86); b.mat(MAT.skin, 0x422c24); for (const [x, z] of [[.012, .024], [-.010, .025], [.002, .027]]) b.beam(x * .8, .28, z * 1.05, x, .43, z * .80, .006, .005);
      b.mat(MAT.cloth, 0xa08c64); for (const y of [.392, .402, .412]) b.push().at(0, y, 0).lathe([[.034, -.005], [.0385, 0], [.034, .005]], 14, 1, .88).pop(); b.beam(.036, .40, 0, .050, .452, .012, .005, .005).beam(.036, .40, 0, .058, .440, -.010, .005, .005);
      b.mat(MAT.skin, 0x48322a).push().at(0, .470, 0).ball(.050, 14, 10, .90, 1.15, .40).pop(); for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .0205, l = [.040, .045, .043, .034][f], k = .010 + Math.abs(f - 1.3) * .003; b.mat(MAT.skin, 0x48322a).push().at(x, .508, -.003).ball(.0112, 8, 6).pop(); const P = [[x, .506, 0], [x * 1.10, .506 + l, k], [x * 1.16, .506 + l * 1.62, k * 2.7], [x * 1.18, .506 + l * 2.02, k * 4.6]]; for (let i = 1; i < 4; i++) { b.beam(...P[i - 1], ...P[i], .0182 - i * .0014, .0170 - i * .0014); b.push().at(...P[i]).ball(.0088 - i * .0006, 7, 5).pop(); } b.mat(MAT.bone, 0x8a7a5e).box(P[3][0], P[3][1] - .008, P[3][2] - .0075, .010, .012, .003); }
      b.mat(MAT.skin, 0x48322a).beam(.034, .440, .002, .056, .486, .018, .021, .019).beam(.056, .486, .018, .054, .522, .034, .018, .016); b.push().at(.056, .486, .018).ball(.0105, 7, 5).pop();
      /* das kleine Schiff: Rumpf, Mast, zwei Segel. Dieselben Linien wie in der Schüssel */ const S = (x0, y0, x1, y1, w) => b.mat(MAT.plain, 0x1c2c40).beam(x0, .470 + y0, -.0214, x1, .470 + y1, -.0214, w, .0014); S(0, .011, 0, -.015, .0019); S(0, .009, .0125, -.003, .0014); S(0, -.013, .0125, -.003, .0014); S(0, .0075, -.009, -.002, .0014); S(0, -.010, -.009, -.002, .0014); S(-.018, .0118, .016, .0118, .0022); S(-.018, .0118, -.0145, .017, .0014); S(-.0145, .017, .010, .0175, .0014); S(.010, .0175, .016, .0118, .0014); });
    Mesh.ke_lache = neu(b => { BK.blut(b, 0, 0, 1, 0x2a0a06, .004); BK.blut(b, .18, -.12, .55, 0x3c0c08, .008); });
    Mesh.ke_block = neu(b => { b.mat(MAT.bark, 0x4a3826).lathe([[.44, 0], [.41, .08], [.395, .34], [.405, .60], [.392, .632]], 22); b.mat(MAT.wood, 0x7a563c).lathe([[.392, .632], [.30, .640], [.001, .640]], 22); const r = rng(8); b.mat(MAT.plain, 0x2c1810); for (let i = 0; i < 13; i++) { const a = r() * TAU, d = r() * .24, w = r() * 3.1, l = .05 + r() * .09, x = Math.cos(a) * d, z = Math.sin(a) * d; b.beam(x - Math.cos(w) * l, .6405, z - Math.sin(w) * l, x + Math.cos(w) * l, .6405, z + Math.sin(w) * l, .006, .003); } BK.blut(b, .06, .03, .30, 0x3a0a06, .643); BK.blut(b, .42, .30, .75, 0x34090a, .02); });
  },
  /* gebaut wird nur, was bleibt: ein Steinring mit Glut, die den Raum räuchert */
  bau() { this.A.length = 0; this.y = World.height(...Kessler.RAUCH) + .16; this.stell(); const R = { x: Kessler.RAUCH[0], z: Kessler.RAUCH[1], ry: -Math.PI / 2 }, [x, z] = toW(R, -.35, .45), y = this.y; let b = new MB(); b.push().at(x, y, z); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.mat(MAT.rock, i % 2 ? 0x4a443e : 0x565049).push().at(Math.cos(a) * .33, .05, Math.sin(a) * .33, a).ball(.095, 7, 5, 1.2, .75, .9).pop(); } b.mat(MAT.plain, 0x14100e).lathe([[.30, .02], [.001, .07]], 14); b.mat(MAT.glow, 0x9a2c0a); const r = rng(3); for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * .19; b.push().at(Math.cos(a) * d, .06, Math.sin(a) * d, r() * 6).box(0, 0, 0, .05, .02, .04, .7).pop(); } b.pop(); World.circ(x, z, .36, y - .5, y + .2, { thin: 1 }); World.fires.push({ x, y: y + .12, z, s: .10, r: 5.2, k: .42, still: 1 }); BK.los(b, x, z, 2, 40); this.glut = [x, y, z]; },
  tick(dt) {
    const p = G.p, [RX, RZ] = Kessler.RAUCH; if (G.zone !== 'world') return; const w = Math.hypot(p.x - RX, p.z - RZ); if (w > 15) return; const c = G.cam, cw = Math.atan2(c.tx - c.x, c.tz - c.z); this.klirr -= dt;
    if (typeof Teile !== 'undefined') for (const t of Teile.L) if (t.haengt && t.zone === 'world' && Math.hypot(t.x - RX, t.z - RZ) < 6 && Math.abs(angDiff(cw, Math.atan2(t.x - c.x, t.z - c.z))) > 1.15) t.ry += clamp(angDiff(t.ry, Math.atan2(p.x - t.x, p.z - t.z) + this.VORN), -1.3 * dt, 1.3 * dt);
    for (const a of this.A) {
      const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < .60 && p.spd > .4 && p.y < a.y) { const k = p.spd * dt * 3.4 / d; a.va += dx * k; a.vb += dz * k; if (this.klirr < 0) { this.klirr = .7; try { KLANG.ort('kette', a, .45, { wet: .3 }); } catch (e) { } } }
      const L = Math.min(dt, .05); a.va += (-13 * a.a - 1.1 * a.va) * L; a.vb += (-13 * a.b - 1.1 * a.vb) * L; a.a = clamp(a.a + a.va * L, -.75, .75); a.b = clamp(a.b + a.vb * L, -.75, .75);
      /* Solange David hinsieht, hängen sie still. Sieht er weg, dreht sich jedes kleine Schiff zu ihm */ if (Math.abs(angDiff(cw, Math.atan2(a.x - c.x, a.z - c.z))) > 1.15) a.ry += clamp(angDiff(a.ry, Math.atan2(-dx, -dz)), -1.3 * dt, 1.3 * dt);
    }
    if (w > 5) return; if (this.A.length && (this.tropf -= dt) < 0) { this.tropf = rnd(1.8, 3.4); const a = this.A[Math.random() * 9 | 0]; G.part({ x: a.x, y: a.y - .95, z: a.z, vx: 0, vy: 0, vz: 0, s: .014, r: .24, g: .01, b: .008, gr: 9, life: .6 }); try { KLANG.ort('tropfen', a, .5, { wet: .4 }); } catch (e) { } }
    if (this.glut && (this.u -= dt) < 0) { this.u = .22; G.part({ x: this.glut[0] + rnd(-.2, .2), y: this.glut[1] + .3, z: this.glut[2] + rnd(-.2, .2), vx: rnd(-.12, .12), vy: rnd(.35, .6), vz: rnd(-.12, .12), s: .22, ds: .20, r: .13, g: .115, b: .10, o: .20, life: rnd(3, 4.6), k: .25, soft: 1, rot: rnd(6) }); }
  },
  malen() {
    const c = G.cam, [RX, RZ] = Kessler.RAUCH, w = Math.hypot(c.x - RX, c.z - RZ); if (!this.A.length || G.zone !== 'world' || w > 60) return; this.netze(); const setz = n => { const q = this.NETZ[n] || Mesh['ke_' + n]; typeof q === 'function' ? q(TM) : GLX.put(q, TM, 1, 1, 1, 0); };
    A.reset(TM); A.tr(TM, ...this.B); setz('block'); if (w > 14) return; A.reset(TM); A.tr(TM, RX, this.y + .016, RZ); A.sc(TM, .9); setz('lache');
    for (const a of this.A) { A.reset(TM); A.tr(TM, a.x, a.y, a.z); A.rx(TM, -a.b); A.rz(TM, a.a); setz('haken'); A.tr(TM, 0, -.345, 0); A.ry(TM, a.ry); setz('unterarm'); }
  }
};
{ const s0 = World.bauStadt; World.bauStadt = () => { s0(); Kammer.bau(); }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p && G.mode !== 'title') Kammer.tick(dt); }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Kammer.malen(); }; }
