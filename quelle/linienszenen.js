'use strict';
/* Zwischenszenen der fünf Linien. Jede steht für eine große Wendung. Ruhig erzählt: nach jedem wichtigen Satz eine Pause, nie zwei neue Dinge in einem Atemzug.
   Was zählt, steht im letzten Teil (ende) und gilt auch, wenn der Spieler die Szene überspringt. Lädt nach linienorte.js und vor den qst-Dateien. */
const LS = {};
{
  const D = Math.PI, am = (x, z, ry = 0) => ({ x, z, y: World.height(x, z), ry, zone: 'world' }), im = k => { const h = World.houses[k]; return { x: h.x, z: h.z, y: h.y + .16, ry: h.ry || 0, zone: 'world' }; }, zu = (x, z, a, b) => Math.atan2(a - x, b - z), aus = k => G.npc[k] ? G.npc[k].look : G.npc.marga.look;
  /* David nach der Szene hinstellen */
  const setz = (zone, x, z, yaw, y) => { const p = G.p; G.zone = p.zone = zone; p.x = x; p.z = z; p.y = y ?? (zone === 'world' ? World.ground(x, z, World.height(x, z) + .5) : 0); p.vx = p.vz = 0; p.yaw = G.cam.yaw = yaw; G.cam.snap = 1; G.jump = 1; G.nT = -9; };
  const weiter = () => { Content.plaene(); G.settle(true); };
  /* wer nicht zur Szene gehört, steht solange nicht im Bild */
  const leer = (s, r) => { for (const k in G.npc) { const a = G.npc[k]; if (a.zone === s.zone && !a.szene && Math.hypot(a.x - s.ort.x, a.z - s.ort.z) < r) { s.figur(a, { x: 0, z: 0, y: 0 }); a.zone = 'x'; } } };
  /* zwei Szenen hintereinander, ohne dass dazwischen das Spiel aufblitzt */
  const dunkel = () => { const E = Szene.E; if (E) { E.sw.style.transitionDuration = '0s'; E.sw.style.opacity = 1; } };

  /* ================= Der Hund ================= */
  /* Herberge von Karrow, abends: Der Hund geht von Fuß zu Fuß, bis alle sieben an der Reihe waren */
  LS.ofen = () => Linien.szene(im('herberge'), function* (s) {
    const p = G.p, o = (x, z) => zu(x, z, 4.6, -2.3); s.figur('hu_klaas', { x: 4.55, z: -.72, y: 0, yaw: o(4.55, -.72), act: 'ground' }); s.figur('hu_rikarda', { x: 3.62, z: -.88, y: 0, yaw: o(3.62, -.88), act: 'ground' }); s.figur('hu_ubbo', { x: 2.05, z: .55, y: 0, yaw: o(2.05, .55) });
    for (const [k, x] of [['buerg1', 3.35], ['buerg4', 4.5]]) { s.ding('ln_hocker', { x, z: 1.72 }); s.gast('Gast ' + k, aus(k), { x, z: 1.72, y: 0, yaw: D, act: 'sit' }); }
    s.gast('Gast 3', aus('buerg2'), { x: -1.3, z: -1.7, y: 0, act: 'sleep' }); s.gast('Gast 4', aus('buerg3'), { x: .6, z: -1.7, y: 0, act: 'sleep' }); leer(s, 7.5);
    s.licht3(2.4, 2.4, 1.2, [.40, .47, .56], 8, 70); s.david({ x: .1, z: 2.1, y: 0, yaw: D - .5 }); s.hund({ x: -.95, z: 2.0, y: 0, yaw: D });
    s.kamera({ von: [-5.3, 2.1, 2.3], nach: [-4.5, 1.95, 2.0], blick: [2.2, .8, -1.1], t: 7 }); s.ton('fire', .4); s.nah('n_boe', .25); yield s.warte(1.4); yield s.hundGeht(-1.3, -.35, 1.3, 'idle');
    s.hund({ x: -1.3, y: .50, z: -.80, yaw: 1.57, act: 'ground' }); s.kamera({ von: [-3.0, 1.35, .75], nach: [-2.7, 1.25, .5], blick: [-1.3, .62, -.9], t: 4 }); s.nah('n_atem', .35); yield s.warte(2.2);
    s.hund({ x: .6, y: .50, z: -.80, yaw: 1.57, act: 'ground' }); s.kamera({ von: [-1.1, 1.35, .75], nach: [-.8, 1.25, .5], blick: [.6, .62, -.9], t: 4 }); s.nah('n_atem', .35); yield s.warte(2.0);
    s.hund({ x: 4.1, y: 0, z: -1.60, yaw: 1.57, act: 'ground' }); s.kamera({ von: [5.75, 1.0, -1.62], nach: [5.60, .95, -1.55], blick: [3.95, .62, -.95], t: 9 }); yield s.warte(.8);
    yield s.sagt('hu_klaas', 'Endlich warme Füße.'); yield s.pause(.6);
    yield s.sagt('hu_rikarda', 'Meine auch. Wie zu Hause.'); yield s.pause(.6);
    s.david({ x: 1.0, z: 1.2, y: 0, yaw: o(1.0, 1.2) }); s.gross(p, { d: 1.2, t: 8 }); s.stille(.8);
    yield s.sagt('held', 'Bei Behrend hat er das auch gemacht. Am nächsten Morgen war Behrend tot.'); yield s.pause(.9);
    s.david({ x: .55, z: 1.0, y: 0, yaw: o(.55, 1.0) }); s.musik('grauen', .5, 2); s.hund({ x: 3.95, y: 0, z: -.15, yaw: .1 }); s.kamera({ von: [-.75, 2.15, 2.35], nach: [-.25, 2.0, 2.0], blick: [3.7, .5, -.1], t: 9 }); yield s.hundGeht(3.92, 1.05, .8, 'ground'); s.nah('herz', .6);
    yield s.sagt('held', 'Und jetzt geht er zu allen sieben.'); yield s.pause(.5);
    s.david({ x: .2, z: 1.0, y: 0, yaw: o(.2, 1.0) }); s.hund({ x: 2.38, y: 0, z: .18, yaw: .84, act: 'ground' }); s.kamera({ von: [3.05, .50, -.68], nach: [2.95, .85, -.60], blick: [2.2, .28, .22], bis: [2.08, 1.48, .50], t: 4.5 }); yield s.warte(1.5);
    yield s.sagt('hu_ubbo', 'Komisch. Auf einmal habe ich auch ganz warme Füße.'); s.stille(1); yield s.pause(.9);
    s.kamera({ von: [2.7, 1.45, .35], nach: [2.95, 1.40, .10], blick: [4.55, .9, -2.4], bis: [4.55, 2.1, -2.6], t: 5 }); yield s.sagt('held', 'Ich muss sie hier herausbringen. Oder ich finde heraus, was sie umbringt.'); yield s.pause(.8);
  }, () => { set('hu_gez'); G.note('hu_sieben', 'Der Hund hat sich nacheinander allen sieben Leuten in der Herberge auf die Füße gelegt, zuletzt auch dem Wirt Ubbo. Bei Behrend hat er das auch gemacht, und am nächsten Morgen war Behrend tot. Also sterben hier heute Nacht sieben Menschen. Entweder ich hole sie alle aus dem Haus, oder ich finde heraus, was sie umbringt.'); weiter(); });

  /* Ende vom Kai, Brackhafen, nachts: Der Hund bellt zum ersten Mal, und zwei Köpfe antworten */
  LS.wasser = () => { const H = Linien.hund; Linien.szene({ x: 0, z: 1113, y: 1.5, ry: 0, zone: 'world' }, function* (s) {
    const p = G.p, bell = (x, z, r, v = 1, weit = 170) => s.horch('bark', [x, .8, z], v, { r, wet: .7, weit }), lampe = () => { G.fl = []; s.licht3(-1.05, .55, 2.0, [1.30, .72, .30], 7, 120); }; s.ding('ln_laterne', { x: -1.15, z: 2.1 }); lampe(); s.david({ x: -.35, z: 1.4, y: 0 }); const a = s.hund({ x: .85, z: 1.5, y: 0 }); leer(s, 9);
    s.kamera({ von: [5.0, 1.1, 9.8], nach: [4.1, 1.05, 8.4], blick: [0, .85, 1.6], t: 7 }); s.nah('s_wasser', .3); yield s.warte(1.3); bell(-30, 62, .52); yield s.warte(.9); bell(26, 69, .46); yield s.warte(1.1);
    yield s.sagt('held', 'Da sind sie wieder. Und da draußen ist kein Land.'); yield s.pause(.5);
    s.kamera({ von: [3.4, .9, 5.6], nach: [2.7, .85, 5.3], blick: [.6, .55, 3.2], t: 4 }); yield s.hundGeht(.55, 3.45, 1.2, 'idle'); yield s.warte(.5);
    s.kamera({ von: [1.75, .75, 4.75], nach: [1.6, .75, 4.6], blick: [.5, .72, 3.7], t: 4 }); yield s.warte(.5); bell(.5, 3.6, .86, 1, 60); s.schuetteln(.25); yield s.warte(.55); bell(.5, 3.6, .84, 1, 60); yield s.warte(.8);
    yield s.sagt('held', 'Er hat noch nie gebellt.'); s.stille(.9); yield s.pause(1.4);
    const R = H.riesen = H.RIESEN.map(q => q.slice()); s.neben(3.2, u => R.forEach((q, i) => { q[1] = H.RIESEN[i][1] - 6 * (1 - smooth(0, 1, u)); })); lampe(); s.licht3(0, 6.5, 5.5, [.34, .50, .78], 17, 60);
    s.kamera({ von: [-1.9, 2.2, -2.8], nach: [-1.5, 1.95, -1.9], blick: [.2, 2.1, 11], t: 7 }); s.musik('abgrund', .7, .6); s.nah('rumble', .8); s.nah('n_platsch', .9); s.schuetteln(.3); yield s.warte(2.6); H.heult = 1; bell(-5, 11, .40, 1, 120); yield s.warte(1.0); bell(5.5, 12, .36, 1, 120); yield s.warte(1.5); H.heult = 0;
    s.kamera({ von: [.6, 3.6, 17.5], nach: [.5, 3.2, 16.2], blick: [.1, .9, 2.4], t: 5 }); yield s.warte(2.4); s.musikAus(4);
    s.hund({ x: .55, z: 3.3, y: 0, yaw: D + .25 }); a.blickAn = p; s.david({ x: -.35, z: 1.4, y: 0, yaw: .42 }); s.kamera({ von: [.05, 1.05, 1.55], nach: [.22, .95, 1.95], blick: [.52, .66, 3.2], t: 9 }); yield s.pause(.9);
    yield s.sagt('held', 'Du hast nie mich angesehen. Du hast immer auf das aufgepasst, was hinter mir geht.'); yield s.pause(.9);
    s.gross(p, { d: 1.25, seit: -.35, h: 1.35, t: 7 }); yield s.sagt('held', 'Und jetzt siehst du mich an. Du willst wissen, ob du gehen darfst.'); yield s.pause(.9);
  }, () => { H.heult = 0; set('hu_gebellt'); G.note('hu_antwort', 'Mein Hund hat zum ersten Mal gebellt. Da sind vor dem Kai zwei riesige Köpfe aus dem Wasser gekommen, die beiden anderen Köpfe des Wächters. Sie wollen ihn zurückhaben. Er geht aber nicht von allein, er wartet auf mein Wort. Ich muss es hier am Ende vom Kai entscheiden.'); weiter(); }); };

  /* Der Wächterstein südlich von Aschfurt: Zuerst sieht man den Schatten, dann den Stein, dann begreift es David */
  LS.stein = () => { const [sx, sz] = LO.STEIN, t0 = G.time; Linien.szene({ x: sx, z: sz, y: World.height(sx, sz), ry: -.6, zone: 'world' }, function* (s) {
    const p = G.p; G.time = 15.6; G.rain = 0; G.cloud = Math.min(G.cloud || 0, .15); leer(s, 14); s.david({ x: 1.5, z: 5.2, yaw: D + .25 }); s.hund({ x: .1, z: 4.4, yaw: D });
    s.kamera({ von: [5.2, 2.1, 7.6], nach: [4.3, 1.9, 6.8], blick: [-.1, 1.6, .6], t: 6 }); s.nah('n_boe', .3); yield s.warte(1.0); yield s.hundGeht(.35, 3.0, 1.0, 'idle'); s.hund({ x: .35, z: 3.0, yaw: D - .25 }); yield s.warte(.5);
    s.kamera({ von: [-1.5, 3.35, 3.2], nach: [.9, 3.45, 3.2], blick: [-.55, 3.05, .8], bis: [.55, 2.75, .7], t: 5.5 }); s.stille(.7); yield s.warte(1.4); yield s.sagt('held', 'Drei Hälse. Aber nur zwei Köpfe.'); yield s.pause(1.0);
    s.kamera({ von: [1.75, 1.75, 4.35], nach: [1.5, 1.6, 4.05], blick: [.35, .78, 2.75], t: 6 }); yield s.sagt('held', 'Und seine Narbe ist genau dort, wo der Stein abgeschnitten ist.'); yield s.pause(.9);
    s.kamera({ von: [2.4, 2.5, 4.6], nach: [2.2, 2.3, 4.3], blick: [.2, .1, 3.0], t: 5 }); s.stille(1); s.nah('herz', .6); yield s.warte(2.6);
    s.gross(p, { d: 1.15, seit: .3, t: 8 }); yield s.sagt('held', 'Du bist kein ganzer Hund.'); yield s.pause(.9); s.musik('abgrund', .45, 1.5); yield s.sagt('held', 'Du bist der dritte Kopf.'); yield s.pause(1.2);
  }, () => { G.time = t0; G.note('hu_hals', 'Der Wächterstein zeigt einen Hund mit drei Hälsen, aber nur zwei Köpfen. Mein Hund hat ringsum eine Narbe am Hals, und sein Schatten hat drei Köpfe. Er ist also gar kein ganzer Hund. Er ist der dritte Kopf von diesem Wächter, und er ist weggelaufen. Kolk wartet nördlich von Aschfurt auf meine Antwort.'); weiter(); }); };

  /* ================= Briefe von morgen ================= */
  /* Auf dem See, kurz nach neun: Das Boot kippt ohne Wind. Unten ist ein Platz frei, aber nicht für ihn */
  LS.see = () => {
    const p = G.p, a0 = p.eq.a; p.eq.a = 'bv_rot'; G.dress();
    const ende = () => { p.eq.a = a0; G.dress(); set('bv_neun'); set('bv_ertrunken'); if (G.time < 10.1) G.time = 10.1; setz('world', 49.6, 8.6, 1.9); G.note('bv_jacke', 'Kurz nach neun ist das Boot umgekippt, ohne Wind und ohne Wellen. Unter Wasser stand ein altes Boot voller Leute, nur ein Platz war noch frei. Eine Stimme hat gesagt: Für den ist schon bezahlt, den dürfen wir nicht behalten. Dann lag ich wieder am Ufer. Hauke und Harm stehen gleich neben mir. Ich rede mit ihnen.'); weiter(); };
    const tief = () => { Linien.szene({ x: 5596, z: 10, y: 0, ry: 0, zone: 'ln_tief' }, function* (s) {
      G.fl = []; s.licht3(0, 5.6, .5, [.34, .92, 1.0], 17, 60); s.licht3(3.2, 2.7, 1.6, [.30, .66, .70], 9, 60); s.licht3(-2.6, 2.9, -1.2, [.24, .60, .62], 8, 60); const L = [], K = ['buerg1', 'buerg2', 'buerg3', 'buerg4', 'veit', 'kunz', 'jobst', 'ulf', 'c2', 'osk', 'bruno']; let n = 0; for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { if (i === 3 && q === 1) continue; L.push(s.gast('Ertrunkener ' + n, { ...aus(K[n]), fotoT: [.42, .58, .62] }, { x: -4.4 + i * 1.75, y: .10, z: q * .58, yaw: D / 2, act: 'sit' })); n++; }
      s.david({ x: .85, y: 6.4, z: .60, yaw: D / 2, act: 'schwebt' }); let sinkt = 1; s.neben(10, u => { if (sinkt) s.held.y = 6.4 - smooth(0, 1, u) * 5.1; });
      s.kamera({ von: [-3.6, 5.0, 6.0], nach: [-2.8, 4.2, 5.2], blick: [.4, 1.3, 0], t: 7 }); s.stille(.7); s.musik('abgrund', .55, 1.5); s.nah('herz', .7); s.schwarz(0, 1.8); yield s.warte(4.4);
      s.kamera({ von: [7.0, 1.85, .55], nach: [6.1, 1.7, .40], blick: [2.2, 1.25, 0], t: 6 }); s.nah('herz', .7); yield s.warte(2.8);
      /* Davids Blick: sechs Gesichter, die ihn ansehen */
      sinkt = 0; s.held.y = -6; s.kamera({ von: [1.35, 1.75, .45], nach: [.75, 1.62, .35], blick: [-3.4, 1.22, 0], t: 8 }); yield s.warte(1.0); yield s.sagt('bv_stimme', 'Für den ist schon bezahlt.', { n: '' }); yield s.pause(1.0);
      s.nah('n_stein', .45); for (const g of L) s.schaut(g, [-30, 0, 0]); yield s.sagt('bv_stimme', 'Den dürfen wir nicht behalten.', { n: '' }); yield s.pause(.7);
      s.held.yaw = 0; s.neben(2.8, u => { s.held.y = 1.5 + u * u * 6.5; }); s.kamera({ von: [1.9, .75, 2.5], nach: [1.7, .7, 2.3], blick: p, hoch: 1.5, t: 3 }); s.nah('s_wasser', .8); yield s.warte(1.5); yield s.schwarz(1, 1.1); s.nah('n_platsch', .7); yield s.warte(.6);
    }, ende); dunkel(); };
    Linien.szene({ x: 40, z: -24, y: 0, ry: 0, zone: 'world' }, function* (s) {
      const b = s.ding('ln_boot', { x: 0, y: -.16, z: 0, ry: 1.25 }); s.david({ x: 0, y: -.13, z: 0, yaw: 1.25, act: 'klammert' }); let kippt = 0; s.neben(60, () => { if (!kippt) { b.rx = Math.sin(s.t * 1.1) * .025; b.rz = Math.sin(s.t * .8 + 1) * .03; } });
      s.kamera({ von: [-7.6, 1.5, 1.5], nach: [-5.9, 1.3, 1.3], blick: [0, .78, 0], t: 6 }); s.nah('s_wasser', .3); yield s.warte(1.6); yield s.sagt('held', 'Kein Wind. Keine einzige Welle.'); yield s.pause(.7);
      s.gross(p, { d: 1.30, seit: .5, auf: 1.02, h: 1.1, t: 5 }); yield s.sagt('held', 'Kurz nach neun.'); s.stille(1); yield s.pause(1.6);
      kippt = 1; s.kamera({ von: [-2.5, .62, 2.1], blick: [0, .45, 0], t: 2 }); s.nah('knarren', .6); s.neben(1.0, u => { b.rz = u * u * 1.75; b.y = -.16 - u * .30; s.held.y = -.13 - u * u * 1.5; }); yield s.warte(.55); s.nah('n_platsch', 1); s.nah('s_wasser', 1); s.schuetteln(.5); { const q = s.w(0, .1, .4); G.burst && G.burst(q[0], q[1], q[2], 26, [.62, .74, .76], 3.2, { s: .07, gr: 9, life: .8 }); } yield s.warte(.32); yield s.schwarz(1, .1); yield s.warte(.9);
    }, weg => weg ? ende() : tief());
  };

  /* Aschfurt, an der Mauer: Ein Wort hat zwei Bedeutungen */
  LS.satz = () => Linien.szene(am(24, 372), function* (s) {
    const p = G.p; s.figur('bv_niemand', { x: 0, z: 0, yaw: 2.9, act: 'totsitz' }); const an = s.figur('ansgar', { x: -1.25, z: -1.75, yaw: .62, act: 'buch' }); s.ding('ln_buch', { x: -1.25 + Math.sin(.62) * .36, y: 1.12, z: -1.75 + Math.cos(.62) * .36, ry: .62 + D, rx: -.5 }); s.david({ x: .95, z: -1.95, yaw: -.46 }); s.hund({ x: 2.0, z: -1.7, yaw: -.6 }); leer(s, 7);
    const n = 9; for (let i = 0; i < n; i++) s.ding('ln_gold', { x: .32 + (i * 37 % 11) * .034, y: .012 + (i % 3) * .005, z: -.42 - (i * 23 % 7) * .04 });
    s.kamera({ von: [3.3, 1.75, -4.3], nach: [2.6, 1.6, -3.6], blick: [-.15, .72, -.6], t: 6 }); s.musik('trauer', .5, 2); yield s.warte(2.6);
    s.kamera({ von: [1.45, .72, -1.55], nach: [1.25, .68, -1.4], blick: [.25, .28, -.30], bis: [.05, .80, -.05], t: 6 }); yield s.pause(.6); yield s.sagt('ansgar', 'Achtunddreißig Gold liegen neben ihm. Vierzig hätte er für seinen Namen gebraucht.'); yield s.pause(.8);
    s.gross(an, { d: 1.25, seit: -.35, t: 7 }); yield s.sagt('ansgar', 'Ich habe in das Totenbuch geschrieben: Niemand ist gestorben.'); s.musikAus(1.5); yield s.pause(.6);
    s.gross(p, { d: 1.2, t: 4 }); yield s.sagt('held', 'Niemand?'); yield s.pause(.5);
    s.gross(an, { d: 1.15, seit: -.3, t: 8 }); yield s.sagt('ansgar', 'So hat er doch geheißen. Am Anfang vom Satz schreibt man jedes Wort groß. Da sieht man den Unterschied nicht.'); s.stille(.9); yield s.pause(1.0);
    s.gross(p, { d: .95, seit: .25, t: 9 }); yield s.sagt('held', 'Ich habe das Wort in den Brief geschrieben. Ich dachte, es heißt: keiner.'); yield s.pause(1.1);
    s.kamera({ von: [.6, 2.3, -3.2], nach: [.6, 4.6, -5.4], blick: [0, .6, 0], t: 5 }); s.nah('blatt', .6); yield s.warte(2.4);
  }, () => { G.done('bv_niemand', 'Der Bettler Niemand ist tot. Ich hatte in den Brief geschrieben: »Niemand stirbt morgen in Aschfurt«, und gemeint habe ich: keiner. Aber ein Mann in Aschfurt hieß so, und den hat es getroffen. Diese Briefe nehmen jedes Wort genau. Beim nächsten überlege ich vorher, was ein Wort noch heißen kann.', 320); weiter(); });

  /* Säumigs Stube in Brackhafen, nachts: Zwischen zwei Augenblicken fehlt eine Stunde */
  LS.kerze = () => Linien.szene(im('haus_m1'), function* (s) {
    const p = G.p, sa = s.figur('bv_saeumig', { x: .75, z: .02, y: 0, yaw: .1, act: 'sit' }); s.ding('ln_hocker', { x: .75, z: .02 }); s.ding('ln_hocker', { x: 1.25, z: 1.82 }); s.david({ x: 1.25, z: 1.82, y: 0, yaw: D + .15, act: 'sit' }); leer(s, 6); s.hund({ x: 2.6, z: 1.9, y: 0, yaw: -2.0, act: 'ground' });
    s.ding('ln_mehl', { x: -1.3, y: .006, z: 1.1, sc: [1.5, 1, 1.4] }); s.ding('ln_mehl', { x: .1, y: .008, z: 2.1, ry: 1.3, sc: [1.4, 1, .8] });
    const K = [1.62, .80, .92], k = s.ding('ln_kerze4', { x: K[0], y: K[1], z: K[2] }), fl = s.ding('ln_flamme', { x: K[0], y: K[1] + .375, z: K[2], mat: MAT.glow, c: [1, .8, .5] }); s.licht3(K[0], K[1] + .6, K[2], [1.15, .84, .54], 6, 120); s.licht3(.4, 2.3, 1.6, [.28, .33, .42], 7, 120); s.neben(200, () => { fl.sc = [1, 1 + Math.sin(s.t * 13) * .08, 1]; });
    s.kamera({ von: [-2.9, 1.9, 2.3], nach: [-2.2, 1.7, 2.1], blick: [1.1, .85, .8], t: 8 }); const b1 = s.ding('ln_bogen', { x: 1.30, y: .818, z: 1.10, ry: .25 }), b2 = s.ding('ln_bogen', { x: 1.02, y: .820, z: 1.16, ry: -.2 }); yield s.warte(1.2); yield s.sagt('bv_saeumig', 'Zwei leere Bogen liegen auf dem Tisch. Und die Kerze hat noch vier Ringe.'); yield s.pause(.6);
    s.kamera({ von: [2.25, 1.42, 1.95], nach: [2.08, 1.34, 1.75], blick: [1.38, .90, .98], t: 4 }); s.stille(.8); yield s.warte(2.6);
    /* derselbe Blick, eine Stunde später */
    k.mesh = 'ln_kerze3'; fl.y = K[1] + .29; b2.weg = 1; b1.mesh = 'ln_brief'; const T = [[.75, 2.05], [.25, 2.0], [-.2, 2.25], [-.1, 2.75], [.18, 2.85], [.42, 2.4], [.85, 2.35]]; T.forEach(([x, z], i) => { const q = T[i + 1] || [1.2, 2.0], r = Math.atan2(q[0] - x, q[1] - z); for (const u of [0, .5]) { const X = x + (q[0] - x) * u, Z = z + (q[1] - z) * u, S = u ? .09 : -.09; s.ding('ln_tritt', { x: X + Math.cos(r) * S, y: .016, z: Z - Math.sin(r) * S, ry: r }); } });
    s.nah('glas', .25); s.nah('n_name', .3); s.kamera({ von: [2.25, 1.42, 1.95], nach: [2.08, 1.34, 1.75], blick: [1.38, .90, .98], t: 4 }); yield s.warte(1.9);
    s.gross(p, { d: 1.15, seit: .35, auf: 1.17, t: 5 }); yield s.sagt('held', 'Die Kerze ist kürzer.'); yield s.pause(.6);
    s.gross(sa, { d: 1.2, seit: -.35, auf: 1.17, t: 7 }); yield s.sagt('bv_saeumig', 'Es fehlt eine ganze Stunde. Und keiner von uns hat geschlafen!'); yield s.pause(.7);
    s.kamera({ von: [1.35, 2.15, 2.75], nach: [-.35, 2.0, 1.7], blick: [.9, 0, 2.05], bis: [.0, 0, 2.55], t: 5 }); s.nah('n_schritte', .35); yield s.warte(1.3); yield s.sagt('bv_saeumig', 'Sieh auf den Boden. Die Spuren fangen an deinem Stuhl an.'); yield s.pause(.7);
    s.david({ x: 1.35, z: 2.2, y: 0, yaw: D + .5, act: 'haende' }); for (const [a, b, c, r] of [[.012, -.085, .012, .012], [-.004, -.105, .016, .010], [.020, -.112, .006, .008], [.004, -.060, .022, .009]]) s.ding('ln_tinte', { M: () => p.M && p.M[9], x: a, y: b, z: c, sc: r / .01 }); s.kamera({ von: [.62, 1.72, 1.52], nach: [.70, 1.66, 1.60], blick: [1.22, 1.22, 2.02], t: 8 }); s.musik('see', .5, 2); yield s.sagt('held', 'An meinen Fingern ist Tinte. Ich schreibe die Briefe selbst.'); yield s.pause(.9);
    s.gross(sa, { d: 1.1, seit: -.3, auf: 1.17, t: 11 }); yield s.sagt('bv_saeumig', 'Aber hier liegt nur ein Brief, und es fehlen zwei Bogen.'); s.stille(1); yield s.pause(1.0);
    s.kamera({ von: [-1.5, 1.25, 1.1], nach: [-.9, 1.1, 1.45], blick: [.1, .75, 2.9], t: 9 }); yield s.sagt('bv_saeumig', 'Den zweiten hast du zur Tür hinausgetragen. Wem hast du ihn gebracht?'); yield s.pause(.8); yield s.sagt('held', 'Ich weiß es nicht.'); yield s.pause(1.2);
  }, () => { set('bv_kerze'); G.time = (G.time + 1) % 24; G.note('bv_tot', 'Zwischen zwei Augenblicken hat uns beiden eine ganze Stunde gefehlt. An meinen Fingern war Tinte, ich schreibe die Briefe also selbst. Und ich schreibe nicht einen, sondern zwei. Einen lasse ich liegen. Den zweiten trage ich zur Tür hinaus, das sieht man an den Spuren im Mehl. Wem ich ihn bringe, weiß ich nicht. Jetzt will Säumig wissen, was mit den Briefen geschehen soll.'); weiter(); });

  /* ================= Der Henker zählt mit ================= */
  /* Der Bierkeller: das beste Fass seit Jahren */
  LS.fass = () => Linien.szene({ x: 5408.24, z: 3.6, y: 0, ry: 0, zone: 'ln_bier' }, function* (s) {
    const p = G.p, d = s.ding('ln_fassdeckel', { x: 0, y: 1.44, z: 0, sc: 1.1 }), t = s.gast('Der Tote im Fass', { ...aus('buerg3'), fotoT: [.62, .70, .66] }, { x: 0, y: -.27, z: -.03, yaw: 0, act: 'fasstot' }); s.david({ x: .1, z: 1.05, y: 0, yaw: D, act: 'work' }); s.licht3(1.2, 2.2, 1.5, [1.0, .88, .74], 6, 90);
    s.kamera({ von: [2.7, 1.9, 2.5], nach: [2.3, 1.85, 2.2], blick: [0, 1.15, .2], t: 5 }); s.nah('tropfen', .5); yield s.warte(.7); s.nah('knarren', .7); yield s.warte(1.0); s.nah('s_holz', .8); yield s.warte(.9); s.tut(p, 'idle'); s.stille(1);
    s.kamera({ von: [.55, 2.55, 1.15], nach: [.30, 2.35, .85], blick: [0, 1.38, -.02], t: 7 }); s.nah('truhe', .6); s.neben(1.7, u => { const e = smooth(0, 1, u); d.x = -e * .80; d.y = 1.44 + Math.sin(e * D) * .10; d.rz = e * .5; }); yield s.warte(2.6);
    s.nah('herz', .8); s.musik('keller', .55, 2.5); yield s.warte(1.6); s.david({ x: .1, z: 1.05, y: 0, yaw: D });
    s.gross(p, { d: 1.0, seit: .35, t: 9 }); yield s.sagt('held', 'Jemand hat ihm die Haare gekämmt. Und die Hände hat er ihm gefaltet.'); yield s.pause(.9);
    d.x = -.72; d.y = 1.02; d.z = .55; d.rz = 0; d.rx = 1.15; s.kamera({ von: [-.35, 1.75, 1.55], nach: [-.45, 1.62, 1.35], blick: [-.72, 1.08, .62], t: 5 }); yield s.pause(.5); yield s.sagt('held', 'Im Deckel steht etwas eingeschnitten: Verschont von David.'); yield s.pause(1.0);
    s.gross(p, { d: 1.05, seit: -.3, t: 9 }); yield s.sagt('held', 'Er liegt seit einer Woche da drin. Und alle haben davon getrunken.'); yield s.pause(1.0); yield s.sagt('held', 'Ich auch.'); yield s.pause(.9);
    s.kamera({ von: [-1.6, 2.3, 3.0], nach: [-.6, 2.0, 3.3], blick: [.4, 1.1, .4], bis: [3.9, .9, 4.0], t: 5 }); s.nah('tropfen', .6); yield s.warte(3.6); void t;
  }, () => { set('hk_fassauf'); G.note('hk_fass', 'Im Bierfass liegt ein Toter, seit etwa einer Woche. Jemand hat ihm die Hände gefaltet und die Haare gekämmt. In den Deckel ist geschnitten: »Verschont von David«. Ich habe von diesem Bier getrunken. Hinten im Keller stehen noch zwei Fässer mit den gleichen Kerben. Ich muss Marga in der Taverne sagen, was in ihrem Bier liegt, und sie fragen, woher die Fässer sind.'); weiter(); });

  /* Unter der Wache: Wer hier fragt, war von Anfang an nicht klar */
  LS.stuhl = () => Linien.szene({ x: 5448, z: 5.4, y: 0, ry: 0, zone: 'ln_wache' }, function* (s) {
    const p = G.p, r = s.figur('hk_stille', { x: 0, z: .06, y: 0, yaw: 0, act: 'fessel' }), w = s.figur('hk_winzig', { x: 4.3, z: 1.0, y: 0, yaw: -D / 2, act: 'sit' }); r.n = 'Der Gefangene'; s.licht3(.3, 2.7, 2.4, [.52, .57, .64], 8, 90); s.david({ x: .1, z: 3.0, y: 0, yaw: D });
    s.kamera({ von: [.95, 1.75, 4.15], nach: [.75, 1.7, 3.8], blick: [0, 1.05, 0], t: 6 }); yield s.warte(.9); s.stille(.8); yield s.sagt('hk_stille', 'Danke, das genügt.', { n: 'Der Gefangene' }); yield s.pause(.9);
    s.gross(r, { d: 1.25, seit: -.3, auf: 1.12, t: 6 }); yield s.sagt('hk_stille', 'Haben Sie alles mitgeschrieben, Winzig?', { n: 'Der Gefangene' }); yield s.pause(.5);
    s.kamera({ von: [2.6, 1.4, 1.9], nach: [2.8, 1.35, 1.75], blick: [4.3, 1.12, 1.0], t: 4 }); yield s.sagt('hk_winzig', 'Jede Frage, Herr Rat.'); yield s.pause(.5);
    s.kamera({ von: [1.15, .55, 1.5], nach: [1.0, .65, 1.4], blick: [0, .65, .1], bis: [0, 1.50, .35], t: 3.2 }); s.nah('n_kette', .8); yield s.warte(.8); s.nah('schloss', .7); r.n = 'Rat Stille'; s.figur(r, { x: 0, z: .55, y: 0, yaw: 0, act: 'idle' }); yield s.warte(1.7);
    s.gross(r, { d: 1.35, seit: .35, t: 9 }); yield s.sagt('hk_stille', 'Ich heiße Stille und bin Untersuchungsrichter aus Brackhafen.', { n: 'Rat Stille' }); yield s.pause(.9);
    s.gross(p, { d: 1.15, seit: .3, t: 4 }); yield s.warte(1.3);
    s.gross(r, { d: 1.1, seit: .3, t: 9 }); yield s.sagt('hk_stille', 'Wer antwortet, kann lügen. Wer fragt, verrät, was er schon weiß.', { n: 'Rat Stille' }); yield s.pause(1.0);
    s.figur(r, { x: -.35, z: 3.1, y: 0, yaw: D, act: 'idle' }); s.david({ x: .55, z: .95, y: 0, yaw: D }); s.kamera({ von: [-4.7, 2.75, 3.6], nach: [-4.2, 2.6, 3.3], blick: [.2, .75, 1.2], t: 8 }); s.musik('labyrinth', .45, 2); yield s.sagt('hk_stille', 'Setzen Sie sich, Herr Bote. Der Stuhl ist noch warm.', { n: 'Rat Stille' }); s.david({ x: 0, z: .06, y: 0, yaw: 0, act: 'fessel' }); s.nah('n_kette', .7); yield s.pause(1.0);
    s.gross(p, { d: 1.35, seit: -.4, auf: 1.12, t: 6 }); yield s.warte(1.1);
    s.kamera({ von: [.55, 1.05, .55], nach: [.45, 1.05, .65], blick: [-.35, 1.5, 3.1], t: 8 }); yield s.sagt('hk_stille', 'Jemand tötet die Leute, die Sie am Leben lassen. Was wissen Sie darüber?', { n: 'Rat Stille' }); yield s.pause(.6); void w;
  }, () => { set('hk_kippt'); G.note('hk_stuhl', 'Der Gefangene ist gar kein Gefangener. Er heißt Rat Stille und ist Untersuchungsrichter aus Brackhafen. Er hat sich von mir befragen lassen, weil meine Fragen verraten, was ich weiß. Jetzt sitze ich auf dem Stuhl, und er fragt. Ich muss ihm antworten.'); setz('ln_wache', 5448, 6.15, 0); weiter(); G.after = () => { const a = G.npc.hk_stille; if (a && a.zone === G.zone) UI.talk(a); }; });

  /* Die Zelle: Einer kommt mitten in der Nacht ans Gitter und ist sehr höflich */
  LS.gitter = () => Linien.szene({ x: 5460, z: 6, y: 0, ry: 0, zone: 'ln_wache' }, function* (s) {
    const p = G.p; s.licht3(.2, 2.2, 1.6, [.40, .42, .46], 7, 90); s.david({ x: -.55, z: 2.5, y: 0, yaw: 0 }); const l = s.figur('hk_lenz', { x: .75, z: 1.9, y: 0, yaw: -.2 }), c = s.figur('hk_clemens', { x: .3, z: 8.0, y: 0, yaw: D }); leer(s, 12);
    s.kamera({ von: [1.35, 1.9, -2.7], nach: [1.0, 1.8, -1.9], blick: [0, 1.25, 5], t: 8 }); s.stille(.6); s.nah('n_schritte', .6); yield s.geht(c, .05, 5.35, 1.15); s.tut(c, 'idle'); yield s.pause(.5);
    s.kamera({ von: [.55, 1.62, 3.2], nach: [.45, 1.6, 3.4], blick: [.05, 1.5, 5.35], t: 9 }); yield s.sagt('hk_clemens', 'Guten Abend, Lenz. Du lebst ja noch. Das tut mir leid, sonst arbeite ich sorgfältiger.'); yield s.pause(.7);
    s.gross(p, { d: 1.05, seit: -.35, t: 5 }); yield s.sagt('held', 'Warum tust du das, Clemens?'); yield s.pause(.6);
    s.kamera({ von: [.22, 1.6, 3.55], nach: [.19, 1.58, 3.92], blick: [.05, 1.52, 5.35], t: 16 }); yield s.sagt('hk_clemens', 'Eines Tages stehst du vor einem Richter, David. Er sitzt bei den Toten, und Lebende lässt er nicht hinein.'); yield s.pause(.9);
    s.musik('gruft', .5, 2); yield s.sagt('hk_clemens', 'Darum schicke ich dir deine Zeugen schon einmal voraus.'); yield s.pause(1.0);
    s.gross(l, { d: 1.1, seit: .35, t: 5 }); yield s.sagt('hk_clemens', 'Steig bitte wieder in das Fass, Lenz.'); yield s.pause(.6);
    s.david({ x: -.1, z: 2.95, y: 0, yaw: .02 }); s.gross(p, { d: 1.0, seit: .3, t: 6 }); s.stille(1); yield s.sagt('held', 'Nein. Für mich stirbt keiner mehr.'); yield s.pause(1.0);
    s.kamera({ von: [.45, 1.6, 3.5], nach: [.40, 1.55, 3.7], blick: [.05, 1.45, 5.35], t: 11 }); yield s.sagt('hk_clemens', 'Schade. Er wäre ein so guter Zeuge gewesen.'); yield s.pause(.6); s.nah('n_kette', .5); s.nah('muenze', .5); yield s.sagt('hk_clemens', 'Hier ist der Schlüssel. Wem ich helfen will, den sperre ich nicht ein.'); yield s.pause(.6);
    s.kamera({ von: [1.35, 1.9, -2.7], nach: [1.5, 2.0, -3.0], blick: [0, 1.25, 5], t: 6 }); s.nah('n_schritte', .5); s.geht(c, .4, 9.4, 1.0); yield s.warte(2.4);
  }, () => { set('hk_gitter'); G.note('hk_zelle', 'Der alte Henker Clemens war am Gitter. Er tötet die Leute, die ich verschone. Er glaubt, dass ich eines Tages vor dem Gericht der Toten stehe und dort Zeugen brauche, und Lebende lässt man da nicht hinein. Er ist fortgegangen und hat uns den Schlüssel dagelassen. Ich muss mit Lenz entscheiden: Entweder wir fliehen sofort, oder wir warten auf Rat Stille, und Lenz sagt für mich aus.'); weiter(); });

  /* ================= Die Frau ohne Schatten ================= */
  /* Hinter Gebhards Wand: ein Zimmer voller gemalter Türen */
  LS.tueren = () => Linien.szene({ x: 5554, z: 4, y: 0, ry: 0, zone: 'ln_zimmer' }, function* (s) {
    const p = G.p, staub = n => { const q = s.w(0, .9, 1.9); for (let i = 0; i < n; i++) G.puff && G.puff(q[0], q[1] - .6, q[2], 3, [.20, .17, .13], 1, { o: .10, s: .10 }); }; s.schwarz(1, 0); s.david({ x: .1, z: 4.2, y: 0, yaw: D }); const g = s.figur('fs_gebhard', { x: -.55, z: 6.0, y: 0, yaw: D });
    s.kamera({ von: [-1.45, 1.75, -1.35], nach: [-1.25, 1.65, -1.0], blick: [.15, 1.2, 2.2], t: 8 }); s.nah('n_stein', .9); yield s.warte(.8); s.nah('n_stein', 1); yield s.warte(.8); s.nah('n_stein', 1); s.nah('s_stein', .9); staub(3); s.licht3(.2, 1.7, 2.9, [1.7, 1.02, .50], 8, 90); s.schwarz(0, 1.2); yield s.warte(.9); s.stille(.9); yield s.geht(p, .35, 1.0, 1.1); yield s.warte(.6);
    s.david({ x: .3, z: 3.2, y: 0, yaw: D }); s.kamera({ von: [.45, 1.62, 1.25], nach: [.15, 1.6, .9], blick: [-1.9, 1.15, 1.2], bis: [1.7, 1.15, -1.7], t: 7.5 }); yield s.warte(2.6); yield s.sagt('held', 'Lauter Türen. Sie sind alle nur mit Ruß gemalt.'); yield s.pause(1.0);
    s.kamera({ von: [.75, 1.25, .75], nach: [.35, 1.12, .35], blick: [-.5, .82, -.72], t: 6 }); s.musik('grauen', .5, 3); yield s.warte(3.0);
    s.figur(g, { x: .15, z: 2.75, y: 0, yaw: D }); s.david({ x: .75, z: .7, y: 0, yaw: -.3 }); s.kamera({ von: [-.28, 1.56, 1.42], nach: [-.22, 1.56, 1.58], blick: [.15, 1.50, 2.75], t: 9 }); yield s.sagt('fs_gebhard', 'Weggehen wollte sie! Mir läuft keiner weg. Such dir eine Tür, habe ich gesagt.'); yield s.pause(1.0);
    s.gross(p, { d: 1.05, seit: -.3, t: 6 }); yield s.sagt('held', 'Du hast sie lebendig eingemauert.'); yield s.pause(.7);
    s.kamera({ von: [-.20, 1.56, 1.62], nach: [-.18, 1.56, 1.70], blick: [.15, 1.50, 2.75], t: 4 }); yield s.sagt('fs_gebhard', 'Das ist dreißig Jahre her! Was geht dich das an?'); s.stille(1); yield s.pause(.9);
    s.david({ x: .75, z: .7, y: 0, yaw: zu(.75, .7, -.5, -.7) }); s.gross(p, { d: 1.0, seit: .35, t: 9 }); yield s.sagt('held', 'Dann ist Adelheid seit dreißig Jahren tot. Und ich habe ihr eine Türangel und eine Schwelle gebracht.'); yield s.pause(1.1);
    s.david({ x: -1.3, z: 1.4, y: 0, yaw: D / 2 }); s.kamera({ von: [-.6, 1.45, .75], nach: [.55, 1.35, .60], blick: [1.95, 1.1, .75], t: 5 }); s.nah('knarren', .7); yield s.warte(1.6); s.nah('n_boe', .4); yield s.warte(2.0);
  }, () => { set('fs_offen'); const w = LO.WAND, h = World.houses.fs_haus; setz('world', w[0] + .5, w[1], -D / 2, h.y + .16); G.note('fs_zimmer', 'Hinter der Wand ist ein Zimmer ohne Tür. Auf einem Stuhl sitzt das Skelett von Adelheid. Gebhard hat seine Frau vor dreißig Jahren lebendig eingemauert, weil sie ihn verlassen wollte. Sie hat Dutzende Türen an die Wände gemalt, und die letzte steht einen Spalt offen. Die Frau, die mittags vor dem Haus steht, ist also seit dreißig Jahren tot. Ich muss entscheiden, was mit Gebhard geschieht.'); weiter(); });

  /* Der Strand westlich vom Hafen: eine Tür ohne Haus */
  LS.tuer = () => Linien.szene({ x: LO.TUER[0], z: LO.TUER[1], y: LO.TY, ry: LO.TR, zone: 'world' }, function* (s) {
    const p = G.p, gibt = F('fs_gibt'); s.david({ x: -.75, z: 1.9, yaw: D - .25 }); const a = s.figur('fs_adelheid', { x: .62, z: 1.55, yaw: D + .2 }); leer(s, 9); LO.auf = 0;
    s.kamera({ von: [5.6, 1.9, 8.6], nach: [4.5, 1.7, 7.2], blick: [0, 1.0, .4], t: 7 }); s.musik('fernweh', .5, 2); s.nah('s_wasser', .25); yield s.warte(2.6); yield s.sagt('held', 'Hier ist dein Schlüssel.'); yield s.pause(.5);
    s.gross(a, { d: 1.2, seit: -.35, auf: 1.50, t: 8 }); yield s.sagt('fs_adelheid', 'Danke. Du hast ihn die ganze Zeit getragen und nie gefragt, wofür er ist.'); yield s.pause(.7);
    s.figur(a, { x: .30, z: .72, yaw: D }); s.kamera({ von: [1.55, 1.35, 1.75], nach: [1.35, 1.3, 1.5], blick: [.30, 1.10, .1], t: 5 }); s.nah('schloss', .9); yield s.warte(1.1); if (!F('fs_neu')) { s.nah('knarren', .8); } s.neben(3.2, u => { LO.auf = smooth(0, 1, u); }); s.licht3(0, 1.3, .5, [.95, .62, .32], 6, 60); yield s.warte(2.6);
    s.figur(a, { x: .15, z: .62, yaw: .15 }); s.gross(a, { d: 1.35, seit: .35, auf: 1.50, t: 7 }); if (F('fs_neu')) yield s.sagt('fs_adelheid', 'Sie macht gar kein Geräusch. Daran muss ich mich erst gewöhnen.'); else yield s.sagt('fs_adelheid', 'Hörst du? Sie quietscht noch. Zweimal lang und einmal kurz.'); yield s.pause(.9);
    s.kamera({ von: [-1.75, 1.7, 3.0], nach: [-1.45, 1.62, 2.6], blick: [.15, 1.35, .62], t: 12 }); yield s.sagt('fs_adelheid', 'Wenn du einmal an einem Ort bist, aus dem keiner zurückkommt, dann klopf dreimal an die Wand.'); yield s.pause(.8); yield s.sagt('fs_adelheid', 'Ich mache dir auf.'); yield s.pause(.9);
    s.schaut(a, [.1, 0, -4]); yield s.warte(.6); s.kamera({ von: [-2.6, 1.5, 3.6], nach: [-2.2, 1.45, 3.2], blick: [.05, 1.1, 0], t: 6 }); yield s.geht(a, .02, -.10, .7); a.zone = 'x'; s.stille(.8); s.musikAus(2.5); yield s.warte(.5); s.neben(1.4, u => { LO.auf = 1 - smooth(0, 1, u); }); yield s.warte(1.5); s.nah('tuer', .7); yield s.warte(.6);
    if (gibt) { set('fs_ohne'); s.kamera({ von: [-2.4, 2.5, 4.0], nach: [-2.8, 2.9, 4.6], blick: [-.55, .45, 1.5], t: 7 }); yield s.warte(1.0); yield s.sagt('held', 'Mein Schatten ist bei ihr geblieben. Mir ist kalt.'); yield s.pause(1.1); }
    else { s.schuetteln(.2); s.nah('knarren', .9); yield s.warte(.7); yield s.schwarz(1, .12); s.nah('n_stein', .9); s.ton('slam', .7); LO.Z.rahmen.far = .01; G.nT = -9; LO.zu1 = 1; yield s.warte(.8); s.kamera({ von: [-3.4, 1.9, 4.6], nach: [-3.9, 2.1, 5.4], blick: [-.3, .7, .8], t: 7 }); yield s.schwarz(0, .8); yield s.sagt('held', 'Die Tür ist fort. Hoffentlich war Adelheid schnell genug.'); yield s.pause(1.1); }
  }, () => { const gibt = F('fs_gibt'); LO.auf = 0; LO.zu1 = 0; set(gibt ? 'fs_ohne' : 'fs_tuer_zu'); set('fs_fort'); if (has('fs_schluessel')) G.take('fs_schluessel'); if (gibt) G.done('fs_tuer', 'Adelheid ist durch ihre Tür gegangen, nach dreißig Jahren. Mein Schatten hält die Tür fest, darum werfe ich jetzt keinen mehr. Sie hat mir etwas versprochen: Wenn ich einmal an einem Ort bin, aus dem keiner zurückkommt, soll ich dreimal an die Wand klopfen. Dann macht sie mir auf.', 1300); else G.done('fs_tuer', 'Adelheid ist durch ihre Tür gegangen, nach dreißig Jahren. Gleich danach ist die Tür umgefallen und war fort, denn ich habe meinen Schatten behalten. Ob sie rechtzeitig angekommen ist, weiß ich nicht. Sie hat gesagt, sie macht mir auf, wenn ich einmal irgendwo festsitze und dreimal klopfe. Hoffentlich findet sie dann noch eine Tür.', 1150); weiter(); });

  /* ================= Die Wette ================= */
  /* Die Alte Waage um Mitternacht */
  LS.kiste = () => Linien.szene(F('we_sued') ? am(...LO.KISTE2) : am(-92, 15.4), function* (s) {
    const p = G.p; leer(s, 14); s.david({ x: -1.9, z: 3.6, yaw: 2.6 }); s.hund({ x: -.9, z: 4.3, yaw: 2.6 });
    s.kamera({ von: [-6.8, 2.6, 7.2], nach: [-5.4, 2.2, 5.8], blick: [0, .9, 0], t: 7 }); s.stille(.5); s.nah('n_boe', .4); s.nah('knarren', .4); yield s.geht(p, -.45, 1.25, 1.2); yield s.pause(.5);
    s.kamera({ von: [.15, 2.5, 1.15], nach: [.05, 2.15, .8], blick: [0, .3, 0], t: 7 }); yield s.warte(1.4); yield s.sagt('held', 'Eine offene Kiste. Und im Stroh ist mein Umriss.'); s.stille(1); yield s.pause(1.0);
    const o = s.figur('we_ohm', { x: 1.5, z: 3.3, yaw: zu(1.5, 3.3, -.45, 1.25) }), f = s.figur('we_fiete', { x: -.2, z: 3.9, yaw: zu(-.2, 3.9, -.45, 1.25) }); s.ding('ln_laterne', { x: .75, z: 3.0 }); s.licht3(.75, .6, 2.9, [1.25, .68, .28], 7, 60); s.kamera({ von: [-2.5, 1.55, 1.15], nach: [-2.3, 1.55, 1.25], blick: [.35, 1.35, 3.0], t: 12 }); s.horch('bark', [-.9, .6, 4.3], .8, { r: .8, weit: 60 }); yield s.warte(.7);
    yield s.sagt('we_ohm', 'Er passt.'); yield s.pause(.7); s.david({ x: -.45, z: 1.25, yaw: .3 });
    s.gross(f, { d: 1.35, seit: .35, t: 8 }); yield s.sagt('we_fiete', 'Klar passt der. Ich habe ihn dreimal gemessen, als er geschlafen hat. Schnarcht wie ein Schwein.'); yield s.pause(.7);
    s.gross(p, { d: 1.1, seit: .3, t: 4 }); yield s.warte(.6); s.nah('n_atem', .8); s.nah('stoss', .8); yield s.schwarz(1, .16); yield s.warte(1.3);
    /* aus der Kiste gesehen: Der Deckel kommt */
    s.david({ x: 0, y: -3, z: 0 }); s.hund(null); s.figur(o, { x: -.85, z: .25, yaw: D / 2, act: 'work' }); s.figur(f, { x: .85, z: .5, yaw: -D / 2, act: 'work' }); const d = s.ding('ln_deckel', { x: 1.3, y: .72, z: 0, ry: D / 2 }); s.licht3(-.2, 2.3, 1.3, [1.0, .56, .24], 6, 60); s.kamera({ von: [-.72, .46, 0], blick: [.05, 1.9, .04], t: 9, wack: .02 }); s.linse(.12); s.schwarz(0, 1.2); yield s.warte(1.7);
    s.nah('knarren', .7); s.neben(2.0, u => { d.x = 1.3 * (1 - smooth(0, 1, u)); }); yield s.warte(2.2); for (let i = 0; i < 2; i++) { s.nah('t_holz', 1); s.schuetteln(.15); yield s.warte(.55); } yield s.sagt('we_ohm', 'Nicht so fest! Der Kunde will ihn ohne einen Kratzer.'); s.nah('t_holz', .5); yield s.schwarz(1, .5); s.nah('knarren', .6); yield s.warte(1.4);
  }, () => Linien.lager());

  /* Sorges Buch */
  LS.donnerstag = () => Linien.szene({ x: 5661.6, z: 9.4, y: 0, ry: 0, zone: 'ln_lager' }, function* (s) {
    const p = G.p; s.licht3(-1.6, 2.6, 1.4, [.42, .47, .54], 7, 90); s.david({ x: -1.0, z: -.1, y: 0, yaw: D / 2 }); const so = s.figur('we_sorge', { x: -4.6, z: 3.4, y: 0, yaw: 2.2 });
    s.kamera({ von: [-1.85, 1.95, 1.15], nach: [-1.45, 1.80, 1.05], blick: [.05, .80, .05], t: 8 }); s.nah('blatt', .7); yield s.warte(1.0); yield s.sagt('held', 'Der Bote. Unverletzt aufbewahren bis Donnerstag, sechs Uhr.'); yield s.pause(.9);
    s.kamera({ von: [-.55, 1.45, .30], nach: [-.45, 1.38, .20], blick: [.08, .84, -.02], t: 5 }); s.stille(1); yield s.sagt('held', 'Danach töten.'); yield s.pause(1.2);
    s.figur(so, { x: -2.9, z: 1.15, y: 0, yaw: zu(-2.9, 1.15, -1.0, -.1) }); s.david({ x: -1.0, z: -.1, y: 0, yaw: zu(-1.0, -.1, -2.9, 1.15) }); s.gross(p, { d: 1.1, seit: -.3, t: 8 }); yield s.sagt('held', 'Du pflegst mich, damit mich am Donnerstag einer umbringen kann.'); yield s.pause(.8);
    s.gross(so, { d: 1.25, seit: .3, t: 6 }); yield s.sagt('we_sorge', 'Ich doch nicht! Ich gehe dann immer spazieren.'); yield s.pause(1.0); s.musik('keller', .45, 2); yield s.sagt('we_sorge', 'Und jetzt zieh bitte die Socken hoch. Du erkältest dich sonst.'); yield s.pause(.7);
    s.licht3(-17.6, 2.2, .4, [1.0, .62, .32], 5, 30); s.kamera({ von: [-16.2, 1.75, .9], nach: [-17.3, 1.7, .3], blick: [-19.4, 1.68, .1], t: 5 }); yield s.warte(3.2);
  }, () => { set('we_do'); G.note('we_lager', 'In Sorges Buch steht: »Der Bote, unverletzt aufbewahren bis Donnerstag, sechs Uhr. Danach töten.« Ein Kunde hat auf diesen Donnerstag gewettet und will sichergehen. An der Wand hängen schon die Schilder von anderen. Ich muss vorher hinaus, und zwar mit meinen Sachen aus dem Schrank. Dafür muss Sorge weg. Vor Kratzern hat er mehr Angst als vor allem anderen.'); weiter(); });

  /* Als leere Kiste hinaus */
  LS.leer = () => Linien.szene({ x: 5660.6, z: 18.4, y: 0, ry: 0, zone: 'ln_lager' }, function* (s) {
    const zwei = F('we_n2'), p = G.p; void p; s.david({ x: 0, y: -3, z: 0 }); s.hund(null); s.ding('ln_leer', { x: .50, y: 1.402, z: 2.25 }); s.ding('ln_leer', { x: -.20, y: .36, z: 2.892, rx: D / 2 }); const o = s.figur('we_ohm', { x: -3.2, z: -.6, y: 0, yaw: 1.3 }), f = s.figur('we_fiete', { x: -3.6, z: .6, y: 0, yaw: 1.4 });
    s.licht3(1.2, 2.6, 2.6, [1.0, .62, .32], 7, 60); s.kamera({ von: [2.3, 2.15, 3.2], nach: [2.0, 2.0, 3.0], blick: [-.2, 1.1, .3], t: 9 }); s.stille(.6); s.nah('n_schritte', .6); s.geht(o, .85, .42, 1.5); yield s.geht(f, -.55, .62, 1.5); s.figur(f, { x: -.55, z: .62, y: 0, yaw: .55, act: 'talk' }); s.figur(o, { x: .85, z: .42, y: 0, yaw: -.1, act: 'work' }); s.nah('knarren', .7); yield s.pause(.7);
    yield s.sagt('we_ohm', 'Die ist aber schwer für eine leere Kiste.'); yield s.pause(.5); yield s.sagt('we_fiete', 'Da steht »Leer« drauf, du Ochse.'); yield s.pause(.6);
    /* von innen: ein Spalt, darüber ein Gesicht */
    G.fl = []; s.licht3(-2.9, 1.15, 2.1, [1.3, .76, .36], 4, 60); s.ding('ln_spalt', { x: -3.2, y: .64, z: 1.6 }); s.figur(f, { x: -3.2, y: 0, z: .95, yaw: 0, act: 'neigt' }); s.figur(o, { x: -1.7, z: .7, y: 0, yaw: -1.0 }); s.kamera({ von: [-3.2, .42, 1.66], nach: [-3.195, .425, 1.62], blick: [-3.2, 1.5, 1.42], t: 9, wack: .008 }); s.linse(.1); s.nah('herz', .7); yield s.warte(1.0); s.nah('s_holz', .6); yield s.warte(.6);
    if (zwei) { yield s.sagt('we_neun', 'Ist hier drin etwas Spitzes?', { vol: .5 }); yield s.pause(.4); yield s.sagt('held', 'Still.', { vol: .5 }); yield s.pause(.6); }
    yield s.sagt('we_ohm', 'Jetzt klappert sie auch noch.'); yield s.pause(1.0); yield s.sagt('we_fiete', 'Dann klappert eben das Leere. Heb an!'); yield s.pause(1.1);
    s.nah('n_kette', .8); s.neben(3, u => { s.kam && (s.kam.wack = .012 + u * .05); }); s.nah('tor', .7); yield s.warte(1.6); yield s.schwarz(1, .9); s.nah('n_boe', .5); yield s.warte(.9); s.nah('stoss', .9); s.schuetteln(.4); yield s.warte(.9);
  }, () => { const zwei = F('we_n2'); if (zwei) set('we_neunfrei'); Linien.frei(zwei ? 'Ich bin aus Sorges Lager entkommen, in einer Kiste, auf der »Leer« stand. Nummer neun, der Herr Sanftleben, hat in der zweiten Kiste gesessen und ist auch frei. Die Packer haben uns selbst hinausgetragen. Alle meine Sachen habe ich wieder. Wer hat das bestellt? Das muss der Buchmacher Quitt wissen. Er ist inzwischen nach Brackhafen gezogen.' : 'Ich bin aus Sorges Lager entkommen, in einer Kiste, auf der »Leer« stand. Die Packer haben mich selbst hinausgetragen. Alle meine Sachen habe ich wieder. Nummer neun sitzt noch dort und wartet auf seinen Tag. Wer hat das bestellt? Das muss der Buchmacher Quitt wissen. Er ist inzwischen nach Brackhafen gezogen.', zwei ? 820 : 700); });

  /* Durch die Ladeluke */
  LS.luke = () => Linien.szene({ x: 5661.1, z: 20.2, y: 0, ry: 0, zone: 'ln_lager' }, function* (s) {
    const p = G.p; s.licht3(-1.2, 3.2, -1.4, [.44, .48, .54], 8, 90); s.david({ x: 0, y: 1.32, z: 0, yaw: 2.4 }); s.hund({ x: -1.9, z: -1.3, y: 0, yaw: .9 }); const so = s.figur('we_sorge', { x: -5.2, z: -3.6, y: 0, yaw: .95 });
    s.kamera({ von: [-4.6, 1.55, .35], nach: [-4.1, 1.55, .25], blick: [-.75, 1.75, -1.0], t: 8 }); s.nah('s_holz', .7); s.geht(so, -1.7, -2.2, 3.0); yield s.warte(1.0); yield s.sagt('we_sorge', 'Komm herunter! Nein, bleib oben! Nein, komm herunter!'); yield s.pause(.6);
    s.gross(p, { d: 1.2, seit: -.35, t: 6 }); yield s.sagt('held', 'Was liegt draußen unter der Luke?'); yield s.pause(.6);
    s.schaut(so, [0, 0, 0]); s.gross(so, { d: 1.25, seit: .3, h: 1.75, t: 9 }); yield s.sagt('we_sorge', 'Wollsäcke. Ich habe lauter Wollsäcke hinlegen lassen, falls einmal einer hinausfällt.'); yield s.pause(.8);
    s.gross(p, { d: 1.15, seit: .3, t: 5 }); yield s.sagt('held', 'Danke, Meister Sorge.'); yield s.pause(.5);
    s.kamera({ von: [-2.2, 1.7, -2.6], blick: [1.6, 2.0, .3], t: 3 }); s.nah('tor', .8); s.neben(.9, u => { s.held.x = 5661.1 + u * 2.6; s.held.z = 20.2 + u * .4; s.held.y = 1.32 + Math.sin(u * D * .8) * .5; }); s.tut(p, 'jump'); yield s.warte(.75); yield s.schwarz(1, .12); s.nah('n_boe', .7); yield s.warte(.5); s.nah('stoss', .9); s.schuetteln(.4); yield s.warte(.7);
    yield s.sagt('we_sorge', 'Hat er sich wehgetan? Sagt mir bitte, ob er sich wehgetan hat!'); yield s.warte(.7);
  }, () => Linien.frei('Ich bin aus Sorges Lager entkommen, mit einem Sprung durch die Ladeluke. Unten lagen lauter Wollsäcke, die Sorge selbst dorthin gelegt hat, damit sich keiner wehtut. Alle meine Sachen habe ich wieder. Nummer neun sitzt noch dort und wartet auf seinen Tag. Wer hat das bestellt? Das muss der Buchmacher Quitt wissen. Er ist inzwischen nach Brackhafen gezogen.', 640));

  /* Aschfurt: ein sehr schlechter Toter */
  LS.spiegel = () => Linien.szene(am(17, 428), function* (s) {
    const p = G.p; s.david({ x: 0, z: 0, yaw: 0, act: 'liegt' }); const l = s.figur('we_ludger', { x: .95, z: .35, yaw: zu(.95, .35, 0, -.4), act: 'gnade0' }); leer(s, 9); const q = s.figur('we_quitt', { x: -4.6, z: 3.4, yaw: 2.2 }); s.hund({ x: 1.7, z: -1.2, yaw: -1.0 });
    s.kamera({ von: [4.4, 2.0, 4.6], nach: [3.8, 1.8, 4.0], blick: [0, .5, 0], t: 8 }); yield s.warte(.8); yield s.sagt('we_ludger', 'Hilfe! Der Bote ist tot! Und zwar heute!'); yield s.pause(.7); yield s.geht(q, -1.0, -1.1, 1.3); s.schaut(q, [0, 0, -1.1]);
    s.kamera({ von: [-2.4, 1.5, 1.6], nach: [-2.2, 1.45, 1.4], blick: [-.6, 1.1, -.4], t: 7 }); yield s.sagt('we_quitt', 'Heute ist Ihr Tag, Herr Ludger. Wie passend.'); yield s.pause(.7);
    /* Davids Blick: ein Spiegel kommt näher */
    s.figur(q, { x: -.62, z: -1.30, yaw: 1.75, act: 'beugt' }); s.david({ x: 0, y: -3, z: 0 }); const m = s.ding('ln_spiegel', { x: -.02, y: .95, z: -1.36, rx: D - .15 }); s.neben(2.4, u => { m.y = .95 - smooth(0, 1, u) * .24; m.x = -.10 + smooth(0, 1, u) * .06; }); s.kamera({ von: [.12, .22, -1.62], blick: [-.24, 1.05, -1.36], t: 9, wack: .004 }); s.linse(.16); s.stille(.8); yield s.warte(2.0);
    yield s.sagt('we_quitt', 'Sie atmen wie ein Ochse, Herr Bote.', { vol: .6 }); yield s.pause(1.0); yield s.sagt('we_quitt', 'Aber die Frau ist wirklich krank. Ich habe nachgesehen.', { vol: .6 }); yield s.pause(.9);
    m.weg = 1; s.david({ x: 0, z: 0, yaw: 0, act: 'liegt' }); s.figur(q, { x: -1.0, z: -1.1, yaw: 1.3 }); s.kamera({ von: [-3.0, 1.6, 2.4], nach: [-2.7, 1.55, 2.1], blick: [-.1, .85, -.6], t: 9 }); yield s.sagt('we_quitt', 'Kein Zweifel, er ist tot. Ich zahle.'); yield s.pause(.6); s.nah('muenze', .7); yield s.sagt('we_quitt', 'Bleiben Sie bitte liegen, bis ich um die Ecke bin.', { vol: .6 }); yield s.pause(.6); s.schaut(q, [-6, 0, 4]); yield s.warte(.5); yield s.geht(q, -3.4, 2.2, 1.3);
  }, () => { G.note('we_bitte', 'Ich habe mich tot gestellt, und Quitt hat mir einen Spiegel vor den Mund gehalten. Er hat gemerkt, dass ich lebe, und trotzdem bezahlt, weil Ludgers Frau wirklich krank ist. Morgen komme ich noch einmal hierher und frage Ludger, wie es ihr geht.'); weiter(); });

  /* Der Anker in Brackhafen: David hört seiner eigenen Totenwache zu */
  LS.sarg = () => { const q = LO.SARG; Linien.szene({ x: q[0], y: q[1], z: q[2], ry: q[3], zone: 'world' }, function* (s) {
    const p = G.p, K = []; void p; if (G.time < 22 && G.time > 4) G.time = 22; leer(s, 9); s.david({ x: 0, y: .56, z: .86, yaw: 0, act: 'liegt' }); s.hund({ x: -1.7, z: .6, y: 0, yaw: 1.4, act: 'ground' }); s.figur('we_quitt', { x: .98, z: -.35, y: 0, yaw: -D / 2 });
    for (const [x, z] of [[-.50, 1.42], [.50, 1.42], [0, 1.62]]) { s.ding('ln_hocker', { x, z }); const k = s.ding('ln_kerze3', { x, y: .475, z }), f = s.ding('ln_flamme', { x, y: .765, z, mat: MAT.glow, c: [1, .8, .5] }); K.push([k, f]); } s.licht3(0, 1.5, 1.3, [1.15, .80, .50], 6, 120);
    s.kamera({ von: [2.2, 2.15, 1.9], nach: [1.9, 2.0, 1.6], blick: [0, .75, -.1], t: 8 }); yield s.warte(.9); yield s.sagt('we_quitt', 'Nicht lachen, nicht niesen. Und wenn jemand weint, dann freuen Sie sich bitte leise.'); yield s.pause(.7);
    /* ab hier aus dem Sarg gesehen */
    yield s.schwarz(1, .5); s.figur('we_quitt', { x: 3.6, z: -2.6, y: 0, yaw: -.6 }); s.licht(.55); const POV = b => { s.kamera({ von: [0, .94, -.86], blick: b, t: 9, wack: .004 }); s.linse(.04); }, wache = (k, x) => s.figur(k, { x, z: -.05, y: 0, yaw: x > 0 ? -D / 2 - .25 : D / 2 + .25, act: 'neigt' }); wache('doerte', .74); POV([.34, 1.44, -.12]); s.musik('trauer', .4, 2); yield s.schwarz(0, .9);
    yield s.sagt('doerte', 'So jung. Und seine Zeche hat er immer bezahlt.'); yield s.pause(.9); yield s.schwarz(1, .35); G.npc.doerte.zone = 'x';
    wache('berengar', -.78); POV([-.36, 1.48, -.12]); yield s.schwarz(0, .5); yield s.sagt('berengar', 'Verzeih mir, Junge. Auf dich hätte ich nicht wetten dürfen.'); yield s.pause(.9); yield s.schwarz(1, .35); G.npc.berengar.zone = 'x';
    wache('gunnar', .78); POV([.36, 1.48, -.12]); yield s.schwarz(0, .5); yield s.sagt('gunnar', 'Zwei Tage zu früh. … Er war trotzdem ein guter Mann.'); yield s.pause(.9); G.npc.gunnar.zone = 'x'; s.musikAus(2);
    /* der Letzte: Die Kerzen gehen aus, eine nach der anderen */
    s.kamera({ von: [0, 1.02, -.90], blick: [0, .92, 1.5], t: 9, wack: .004 }); s.stille(1); yield s.warte(1.2); for (let i = 0; i < 3; i++) { K[i][1].weg = 1; s.nah('n_atem', .5); G.fl = []; if (i < 2) s.licht3(0, 1.5, 1.3, [1.15 - i * .5, .80 - i * .34, .50 - i * .20], 6, 120); s.licht(.36 - i * .17); yield s.warte(1.0); }
    /* kein Gesicht, nur ein schwarzer Umriss, der sich herunterbeugt */
    s.ding('ln_schatten', { x: -.75, y: -.10, z: .35, ry: 2.587, rx: .18, sc: 1.06 }); s.nah('herz', .8); POV([-.40, 1.54, -.02]); yield s.warte(1.6); const arm = s.ding('ln_sarm', { x: -.44, y: 1.31, z: .24, ry: 2.596, rx: 2.13, sc: [1.25, .05, 1.25] }); s.neben(1.1, u => { arm.sc = [1.25, .05 + smooth(0, 1, u) * 1.17, 1.25]; }); yield s.warte(1.0); s.nah('muenze', .8); s.ding('ln_heller', { x: -.04, y: .83, z: -.42, sc: 1.5 }); yield s.warte(.4); s.neben(.8, u => { arm.sc = [1.25, 1.22 - smooth(0, 1, u) * 1.1, 1.25]; if (u >= 1) arm.weg = 1; }); yield s.warte(.7);
    yield s.sagt('we_nie', 'Ich erhöhe.', { n: 'Eine kalte Stimme' }); yield s.pause(1.3); yield s.schwarz(1, 1.0); yield s.warte(.5);
  }, () => { G.licht = undefined; set('we_sarg'); G.note('we_tot', 'Ich habe im Sarg gelegen, und alle haben mich für tot gehalten: Dörte, Berengar und Gunnar. Dann sind die Kerzen ausgegangen, und ein Letzter ist gekommen. Er hat mir einen schwarzen Heller auf die Brust gelegt und gesagt: »Ich erhöhe.« Er hat also genau gewusst, dass ich lebe. Ich frage Quitt, wer das war. Er ist noch hier im »Anker«.'); if (G.time > 12 && G.time < 23) G.time = 23; setz('world', q[0] + Math.cos(q[3]) * 1.3, q[2] - Math.sin(q[3]) * 1.3, q[3] - D / 2, q[1]); weiter(); }); };
}
