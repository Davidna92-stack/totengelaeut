'use strict';
/* Szenen der Gilden: der Rat mit den drei Fürsprechern und der Eid, die Antwort der beiden anderen Häuser, jeder Aufstieg vor Kameraden, die Nacht am Fährhaus.
   Nichts davon trägt die Geschichte: Merker, Rüstung und Rang stehen schon vorher fest, Überspringen ändert nichts. Lädt nach gilden.js. */
{
  const D = Math.PI, still = () => GLX.TROCKEN && !Gilden.immer;
  /* auf ein Knie, Kopf gesenkt */
  POSE.knie = (T, t) => { POSE.idle(T, t); T[J.y] = -.43; T[J.gx] = -1.36; T[J.gk] = 1.92; T[J.bx] = -.08; T[J.bk] = 1.72; T[J.sx] = .16 + Math.sin(t * 1.1) * .012; T[J.hx] = .42; T[J.lx] = -.86; T[J.le] = -.82; T[J.ax] = -.24; T[J.ae] = -.42; }; AIR.knie = 1;
  /* Faust auf die Brust */
  POSE.gruss = (T, t) => { POSE.idle(T, t); T[J.ax] = -.66; T[J.ae] = -2.0; T[J.ay] = -.62; T[J.az] = -.10; T[J.sx] = -.03; T[J.hx] = -.05; T[J.lx] = -.04; T[J.le] = -.10; };
  /* lacht, den Kopf im Nacken */
  POSE.lacht = (T, t) => { POSE.idle(T, t); const u = Math.abs(Math.sin(t * 7)) * .05; T[J.hx] = -.24 + u; T[J.sx] = -.06 + u * .6; T[J.lx] = T[J.ax] = -.42; T[J.le] = T[J.ae] = -1.5; T[J.ly] = -.5; T[J.ay] = .5; };

  const da = k => { const n = NPC[k], a = G.npc[k]; return !!(n && a && a.hp > 0 && !(n.off && n.off())); };
  /* Bühne: x zeigt von David zum Anführer. David steht bei 1.2, der Anführer bei 3.6 */
  const vor = k => { const a = G.npc[k], s = a.spot || spotOf(slotOf(a.npc)), w = s.yaw || 0, ry = Math.atan2(Math.cos(w), -Math.sin(w)); return { zone: 'world', x: s.x - 3.6 * Math.cos(ry), z: s.z + 3.6 * Math.sin(ry), y: s.y ?? World.ground(s.x, s.z, World.height(s.x, s.z) + .5), ry }; };
  const BUEHNE = { wacht: () => ({ zone: 'gi_quartier', x: 5910.2, z: 8, y: 0, ry: 0 }), schilf: () => ({ zone: 'world', x: 161.4, z: 28.4, y: World.height(161.4, 28.4), ry: 0, zeit: 20.1, glut: 1 }), lampe: () => ({ zone: 'world', x: -120, z: -60.1, y: World.houses.tower.y, ry: D / 2, glut: 1 }) };
  const REIHE = [[2.3, -1.75], [2.3, 1.75], [.5, -2.0], [.5, 2.0], [-1.0, -1.9], [-1.0, 1.9]];

  const los = (B, lauf, ende) => {
    const p = G.p, w0 = { zone: G.zone, x: p.x, y: p.y, z: p.z, yaw: p.yaw, cy: G.cam.yaw, t: G.time, r: G.rain };
    const zurueck = () => { G.zone = p.zone = w0.zone; Object.assign(p, { x: w0.x, y: w0.y, z: w0.z, yaw: w0.yaw, vy: 0 }); G.time = w0.t; G.rain = w0.r; G.cam.yaw = w0.cy; G.cam.snap = 1; G.jump = 1; G.nT = -9; G.dress(); if (window.MUS && MUS.weg && MUS.D && MUS.D.gi) MUS.weg('gi', 3); };
    G.zone = p.zone = B.zone; if (B.zeit !== undefined) G.time = B.zeit; G.rain = 0; p.x = B.x; p.z = B.z; p.y = B.y; G.nT = -9; G.jump = 1;
    const ok = Szene.spiele({ x: B.x, y: B.y, z: B.z, ry: B.ry, zone: B.zone }, function* (s) { if (B.glut) { let u = 0; s.takt = dt => { u -= dt; if (u > 0) return; u = .07; const f = 1 + Math.sin(G.t * 9) * .08 + Math.sin(G.t * 23) * .05, [x, y, z] = s.w(1.9, 2.5, .2); G.flash(x, y, z, [1.15 * f, .74 * f, .40 * f], 9, .12); }; } yield* lauf(s); }, () => { zurueck(); if (ende) ende(); });
    if (!ok) { zurueck(); if (ende) ende(); }
  };
  const musik = n => { try { if (window.MUS && MUS.an && AU.c) { MUS.laut('r', 0, 1); MUS.an('gi', n, 1.2, 1.2); } } catch (e) { } };
  /* Leute aufstellen: der Anführer vorn, die anderen in zwei Reihen, alle schauen zur Mitte */
  const stell = (s, chef, L) => { const P = {}, o = (k, x, z, yaw, act) => { P[k] = { x, z, yaw }; return s.figur(k, { x, z, yaw, act }); }; o(chef, 3.6, 0, -D / 2, 'idle'); L.filter(k => k !== chef && da(k)).slice(0, 6).forEach((k, i) => { const [x, z] = REIHE[i]; o(k, x, z, Math.atan2(1.5 - x, -z), i % 3 === 1 ? 'fold' : 'idle'); }); return P; };
  /* Nahaufnahme von vorn, leicht seitlich */
  const nah = (s, P, k, seite = .5, d = 1.45, t = 7) => { const q = P[k], a = G.npc[k], S = a && a.look && a.look.scale || 1, h = 1.56 * S, y = w => [q.x + Math.sin(q.yaw + w) * d, h + .04, q.z + Math.cos(q.yaw + w) * d]; s.kamera({ von: y(seite), nach: y(seite * .72), blick: a, hoch: h - .04, t }); };
  const reden = function* (s, P, k, text, o = {}) { if (k === 'held') { s.kamera({ von: [2.75, 1.60, o.seite ?? .62], nach: [2.55, 1.60, (o.seite ?? .62) * .8], blick: [1.2, o.h ?? 1.55, 0], t: 7 }); } else { nah(s, P, k, o.seite ?? (P[k].z > 0 ? -.45 : .45), o.d ?? 1.45); s.tut(G.npc[k], o.act || 'talk'); } yield s.sagt(k, text); if (k !== 'held') s.tut(G.npc[k], o.nach || 'idle'); yield s.warte(.2); };

  /* ---------- Der Rat ---------- */
  const RAT = {
    osk: ['Er fällt hin und steht wieder auf. Mehr kann ich keinem beibringen. Ich spreche für ihn.', 'Ich spreche gegen ihn. Und er weiß, warum.', 'Ich habe ihn noch nicht hinfallen sehen. Von mir hört ihr nichts.'],
    gp_gundolf: ['Erstens: Er hört zu. Zweitens: Er kann zählen. Ich spreche für ihn.', 'Ich habe ihn auf der Liste. Auf der falschen. Ich spreche gegen ihn.', 'Ich habe keine Unterlagen über ihn. Also habe ich auch keine Meinung.'],
    gp_jasper: ['Ich spreche für ihn. … Mit Freuden. … Sehr gern sogar.', 'David? Ich kenne ihn kaum. Aber er hat etwas Verschlagenes um die Augen.', 'Ich möchte mich da lieber nicht festlegen, meine Freunde.'],
    gs_schmalz: ['Er isst auf! Er isst IMMER auf! Ich spreche für ihn!', 'Nein! Und ich habe geweint deswegen! Schreibt das auf!', 'Er war noch nie bei mir am Kessel! Wie soll ich da etwas wissen?'],
    gs_hein: ['Er merkt, wenn man ihn betrügt, und bleibt trotzdem sitzen. So einen findet man selten. Ich bin dafür.', 'Der redet zu laut und zur falschen Zeit. Ich bin dagegen.', 'Mit dem habe ich noch nicht gespielt. Fragt mich morgen.'],
    gs_soenke: ['Er ist … mein Bruder. Ja. Ich bin dafür. Ist das jetzt erledigt?', 'Bruder hin oder her: Den habe ich nachts mit einem Sack gesehen!', 'Wer? Ach, der. Netter Kerl. Glaube ich.'],
    gm_pankraz: ['Ich spreche für ihn! Hört ihr mich auch hinten?', 'Ich spreche gegen ihn! Und die Suppe auch!', 'Ich weiß nichts über ihn! Außer dass er zu dünn ist!'],
    gm_radegund: ['Er bleibt sitzen, wenn andere hinausgehen. Mehr muss ich nicht wissen.', 'Gegen ihn. Und wasch dir die Hände, Junge.', 'Der war noch nie krank bei mir. Das ist verdächtig oder ein Zufall.'],
    gm_siegbert: ['Ich spreche für ihn. Ich habe es sogar aufgeschrieben. Er weiß, warum.', 'Er konnte nicht einmal seinen Namen auswendig. Er musste im Stiefel nachsehen.', 'Er steht mir oft im Licht. Darüber hinaus enthalte ich mich.']
  };
  const RUFT = { wacht: ['Das ist David. Er will den Eid leisten. Wer spricht für ihn?', 'Zwei. Das reicht. Knie dich hin.', 'Drei. Das hat es hier seit Jahren nicht gegeben. Knie dich hin.'], schilf: ['Mal herhören. Der hier will einen Platz am Feuer. Wer schläft neben ihm?', 'Zwei. Das genügt.', 'Alle drei? Auch Sönke? Dann ist entweder er gut oder ihr seid krank.'], lampe: ['Dieser Mann möchte Novize werden. Wer spricht für ihn? Bitte einer nach dem anderen.', 'Zwei von drei. Statistisch ist das eine Mehrheit.', 'Drei von drei. Das ist statistisch ein Fehler. Ich nehme ihn trotzdem.'] };
  const KURZ = { wacht: ['>Ich will den Eid leisten.', 'Dann komm mit hinunter. Das ganze Haus soll es hören.'], schilf: ['>Ich will den Platz am Feuer.', 'Alle herkommen! Und Sönke, nimm die Hand aus seiner Tasche.'], lampe: ['>Nehmt mich als Novizen auf.', 'Dann rufe ich die anderen. Statistisch fehlt immer einer.'] };
  const CHEF = { wacht: 'isolde', schilf: 'korm', lampe: 'orlin' }, LEUTE = { wacht: ['osk', 'gp_gundolf', 'gp_jasper', 'gp_ochs', 'gp_tile', 'gp_burga', 'hedda'], schilf: ['gs_schmalz', 'gs_hein', 'gs_soenke', 'gs_iven', 'gs_luett', 'gs_tade', 'tilda', 'gs_stine'], lampe: ['gm_pankraz', 'gm_radegund', 'gm_siegbert', 'ilse', 'gm_eberlein', 'albin', 'gm_notker'] };
  const EID = {}; for (const g in CHEF) { const q = NPC[CHEF[g]].top.find(x => x.id === 'join'); if (q) { EID[g] = q.l; q.l = () => still() || G.flag['gi_alt_' + g] ? EID[g] : KURZ[g]; } }
  /* Die Rüstung wechselt im Dunkeln */
  const wechsel = function* (s, alt, neu) { s.schwarz(1, .28); yield s.warte(.34); G.p.look = neu; s.ton('cloth'); s.tut(G.p, 'knie'); s.schwarz(0, .5); yield s.warte(.5); };
  const rat = (g, alt) => los(BUEHNE[g](), function* (s) {
    const p = G.p, neu = p.look, chef = CHEF[g], P = stell(s, chef, LEUTE[g]), S = Gilden.SPR[g].filter(da); if (alt) p.look = alt; s.schwarz(1, .01); s.david({ x: -2.6, z: 0, yaw: D / 2, act: 'idle' }); s.kamera({ von: [-3.6, 1.95, 1.0], nach: [-1.6, 1.75, .75], blick: [3.2, 1.25, 0], t: 8 }); s.schwarz(0, 1.2); s.geht(p, 1.2, 0, 1.15); yield s.warte(2.2);
    /* Wer die drei Proben hinter sich hat, steht hier nicht mehr allein (Drehbuch 100) */ if (g === 'wacht' && G.quests.gp_proben && G.quests.gp_proben.done) yield* reden(s, P, chef, 'Hinter dir stehen Osk, Ochs und Gebolf. Alle drei haben gefragt, ob sie dürfen.', { seite: .4 });
    if (g === 'schilf' && G.quests.gs_proben && G.quests.gs_proben.done) yield* reden(s, P, chef, 'Setz dich. Der Lange hat schon gerückt.', { seite: .4 });
    yield* reden(s, P, chef, RUFT[g][0], { seite: .4 });
    for (const k of S) { const v = Gilden.st(k); yield* reden(s, P, k, RAT[k][v === 1 ? 0 : v < 0 ? 1 : 2], { act: v === 1 ? 'talk' : 'fold' }); }
    const n = Gilden.zahl(g); yield* reden(s, P, chef, RUFT[g][n > 2 ? 2 : 1], { seite: -.4 }); musik(g === 'lampe' ? 'gesang' : g === 'schilf' ? 'barde' : 'fernweh');
    s.kamera({ von: [3.0, 1.7, 1.15], nach: [2.7, 1.45, .95], blick: [1.2, 1.05, 0], t: 9 }); yield* wechsel(s, alt, neu);
    for (const z of EID[g].slice(1)) { if (z[0] === '>') { s.kamera({ von: [2.6, 1.25, .7], nach: [2.45, 1.25, .55], blick: [1.2, 1.10, 0], t: 6 }); yield s.sagt('held', z.slice(1)); } else yield* reden(s, P, chef, z, { seite: .35 }); }
    s.tut(p, 'idle'); for (const k in P) if (k !== chef) s.tut(G.npc[k], g === 'wacht' ? 'gruss' : 'lacht'); s.ton('level'); s.kamera({ von: [2.9, .95, .85], nach: [2.5, 1.25, .65], blick: [1.2, 1.35, 0], t: 6 }); yield s.warte(2.6); s.schwarz(1, .7); yield s.warte(.8);
  }, () => antwort(g));

  /* ---------- Zur selben Stunde bei den anderen ---------- */
  const ANTWORT = {
    wacht: { schilf: ['korm', 'David geht also zu den Blecheimern. Schade. Sein Platz am Feuer bleibt heute trocken.'], lampe: ['orlin', 'Er ist zu den Paladinen gegangen. Dort wird er mehr frieren und besser bewacht. Beides ist messbar.'] },
    schilf: { wacht: ['isolde', 'Zu den Söldnern? … Streicht ihn von der Liste. Und zählt die Löffel nach, alle.'], lampe: ['orlin', 'Zu den Söldnern. Dann zähle ich ab heute die Kerzen wieder zweimal.'] },
    lampe: { wacht: ['isolde', 'Ein Magier. Orlin bekommt die, die nachdenken, und mir bleiben die, die gefragt haben, ob es wehtut.'], schilf: ['korm', 'Zu den Betbrüdern. Na gut. Dann weiß ich, wen ich frage, wenn mir das nächste Mal kalt ist.'] }
  };
  const ORT = { isolde: () => ({ x: 9.4, z: 114.8, y: World.houses.barracks.y + .16, yaw: 0, act: 'fold' }), korm: () => ({ x: 168, z: 31.3, y: World.height(168, 31.3), yaw: D, act: 'fold' }), orlin: () => ({ x: -120, z: -63.6, y: World.houses.tower.y, yaw: 0, act: 'idle' }) };
  const WO3 = { isolde: 'Zur selben Stunde, in der Kaserne von Karrow', korm: 'Zur selben Stunde, im Moor', orlin: 'Zur selben Stunde, im Kloster' };
  const antwort = g => los({ zone: 'world', x: 0, z: 0, y: 0, ry: 0, zeit: 20.3 }, function* (s) {
    s.schwarz(1, .01); let u = 0, L = null; s.takt = dt => { u -= dt; if (u > 0 || !L) return; u = .07; const f = 1 + Math.sin(G.t * 9) * .08; G.flash(L[0], L[1], L[2], [1.0 * f, .66 * f, .38 * f], 7, .12); };
    for (const h of ['wacht', 'schilf', 'lampe']) { const q = ANTWORT[g][h]; if (!q || !da(q[0])) continue; const o = ORT[q[0]](), a = s.figur(q[0], o), sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), v = (d, e) => [o.x + sn * d + cs * e, o.y + 1.58, o.z + cs * d - sn * e]; s.david({ x: o.x - sn * 2.2, z: o.z - cs * 2.2, y: o.y - 30, yaw: 0 }); L = [o.x + sn * 1.2 + cs * .9, o.y + 2.1, o.z + cs * 1.2 - sn * .9]; yield s.warte(.25); s.kamera({ von: v(2.1, .8), nach: v(1.7, .55), blick: a, hoch: 1.5, t: 9 }); s.schwarz(0, .5); s.untertitel('', WO3[q[0]]); yield s.warte(1.7); s.tut(a, 'talk'); yield s.sagt(q[0], q[1]); s.tut(a, o.act); yield s.warte(.7); s.schwarz(1, .5); yield s.warte(.6); }
  });
  Gilden.eintritt = (g, alt, hafen) => {
    if (G.quests[g] && !G.quests[g].done) G.done(g, { wacht: 'Ich habe den Eid geleistet und bin jetzt Knappe bei den Paladinen. In der Unterkunft unter der Kaserne in Karrow steht ein Bett für mich.', schilf: 'Ich habe einen Platz am Feuer und bin jetzt Grünling bei den Söldnern im Moor. Regel eins: Das Moor verrät keinen.', lampe: 'Magister Orlin hat mich als Novizen aufgenommen. Im Schlafhaus des Klosters steht ein Bett für mich.' }[g], 120);
    if (still() || hafen || G.flag['gi_alt_' + g]) return; G.after = () => rat(g, alt);
  };

  /* ---------- Aufstieg: erst reden Meister und David im Gespräch, dann sieht das ganze Haus zu ----------
     je Stufe: [Leute, Sätze [wer, Satz, Haltung]]; ganze Ränge (2 und 4) mit Kniefall und Musik, die anderen kurz */
  const FEIER = {
    wacht: [null,
      [['gp_ochs', 'osk', 'gp_tile'], [['gp_ochs', 'Der Harnisch passt dir. Mir passt nie einer.'], ['held', 'Er ist schwer.'], ['osk', 'Das Gewicht bist du. Der Harnisch macht es nur lauter.'], ['isolde', 'Morgen um sechs ist Appell. In dem Ding hört man wenigstens, ob du kommst.']]],
      [['osk', 'gp_ochs', 'gp_tile', 'gp_gundolf', 'gp_burga', 'hedda'], [['isolde', 'Männer, das ist Ritter David. Wer ihn grüßt, der grüßt ihn richtig.'], ['osk', 'Haltung! Ochs, das ist keine Haltung, das ist ein Sack Mehl!'], ['gp_ochs', 'Ich bin gerührt.'], ['gp_tile', 'Drei zu eins, dass er gleich über seinen Umhang stolpert.'], ['held', 'Setz lieber auf Ochs.']]],
      [['gp_burga', 'osk', 'gp_gebolf'], [['gp_burga', 'Geweiht ist der Harnisch? Dann kleckere gefälligst nicht.'], ['osk', 'Er steht dir besser als dem, der vor dir drin war. Der hat gewackelt.'], ['held', 'Ist er gefallen?'], ['osk', 'Nein. Er hat Angst bekommen und macht jetzt Käse. Sehr guten.']]],
      [['alma', 'rainald', 'wachb', 'ekkehard'], [['berengar', 'Vierzig Ritter haben heute ihre Stiefel geputzt. Für dich, Junge. Genieß es, morgen sind sie wieder dreckig.'], ['alma', 'Paladin David. Der Orden grüßt.'], ['held', 'Und was mache ich jetzt?'], ['berengar', 'Dasselbe wie gestern. Nur schauen ab heute alle zu.']]],
      [['alma', 'rainald'], [['alma', 'Er hat Groms Horn als Türstopper bekommen. Seitdem schläft der Großkomtur wieder durch.'], ['berengar', 'Das habe ich gehört, Almar.'], ['alma', 'Wir haben Euch auch gehört, Herr Großkomtur. Jede Nacht, bis in den Hof.'], ['held', 'Was mache ich mit dem Horn, wenn er aufwacht?'], ['berengar', 'Weglaufen. Das ist ein Befehl.']]],
      [['alma', 'rainald', 'wachb'], [['berengar', 'Ab heute darfst du sitzen, wenn alle anderen stehen. Tu es nicht. Man kommt so schlecht wieder hoch.'], ['alma', 'Rüstung des Großkomturs. Und ich habe gesagt, der Neue hält keinen Winter durch.'], ['held', 'Welcher Winter war das?']]]],
    schilf: [null,
      [['gs_luett', 'gs_schmalz', 'gs_iven'], [['gs_luett', 'Kriege ich deinen alten?'], ['korm', 'Nein, Lütt.'], ['gs_luett', 'Und wenn er stirbt?'], ['held', 'Das habe ich nicht vor.'], ['gs_schmalz', 'Das hat der Vorige auch gesagt! In demselben Wams! Iss lieber erst einmal etwas!']]],
      [['gs_schmalz', 'gs_luett', 'gs_iven', 'gs_tade', 'gs_hein', 'gs_stine'], [['korm', 'Rutscht zusammen. Der hier sitzt ab heute innen.'], ['gs_schmalz', 'Er bekommt das große Stück! Ich habe es schon markiert! Mit dem Daumen!'], ['gs_iven', 'Wir prügeln uns heute ihm zu Ehren.'], ['gs_tade', 'Du fängst an.'], ['held', 'Ich nehme das kleine Stück.'], ['gs_schmalz', 'NEIN!']]],
      [['gs_stine', 'gs_luett', 'gs_tade'], [['gs_stine', 'Wasser läuft daran ab, sagt er. Zieh trotzdem trockene Socken an.'], ['korm', 'Sie hat recht. Sie hat meistens recht.'], ['gs_luett', 'Kriege ich diesmal den alten?'], ['korm', 'Ja, Lütt.'], ['gs_luett', 'Wirklich? … Er geht mir bis zu den Knien! Ich ziehe ihn nie wieder aus!']]],
      [['bodo', 'b9', 'b10', 'mathis'], [['gunnar', 'Ruhe! Das ist euer neuer Hauptmann. Wer ihn umbringt, bekommt seinen Sold trotzdem nicht.'], ['bodo', 'Bodo mag ihn.'], ['b10', 'Ich hebe zwei Finger. Mehr habe ich nicht.'], ['held', 'Das reicht mir.']]],
      [['bodo', 'b9'], [['b9', 'Wer an Grom vorbeikommt, der kommt auch an meiner Frau vorbei. Ich lade dich ein. Bitte.'], ['bodo', 'Bodo kommt mit.'], ['held', 'Kocht sie denn gut?'], ['b9', 'Nein. Darum lade ich ja immer Leute ein.']]],
      [['bodo', 'b9', 'b10'], [['gunnar', 'Lindwurmjäger! Ich habe es auf den Schild malen lassen. Zwei Fehler sind drin, und keiner traut sich, es dem Maler zu sagen.'], ['b9', 'Der Maler ist seine Mutter.'], ['held', 'Dann ist es richtig geschrieben.']]]],
    lampe: [null,
      [['gm_eberlein', 'gm_pankraz', 'albin'], [['gm_eberlein', 'Darf ich die alte Kutte tragen? … Ich habe sie schon fallen lassen. Entschuldigung.'], ['orlin', 'Das ist Stoff, Eberlein. Stoff kann nicht zerbrechen. Bei dir bin ich mir nicht sicher.'], ['held', 'Riecht die Robe immer so nach Speck?'], ['gm_pankraz', 'Ich habe sie am Herd GETROCKNET! Du darfst dich ruhig bedanken!']]],
      [['gm_pankraz', 'ilse', 'gm_radegund', 'gm_eberlein', 'albin', 'gm_notker'], [['orlin', 'Löscht bitte alle Kerzen. Alle. … Und jetzt du.'], ['@licht'], ['gm_pankraz', 'Der Herd brennt auch! Der war seit gestern aus!'], ['ilse', 'Meine Haarnadel ebenfalls. Glückwunsch, Bruder David.'], ['held', 'Ich wollte nur die eine.']]],
      [['gm_radegund', 'ilse', 'gm_eberlein'], [['gm_radegund', 'Wenn du brennst, roll dich. Wenn die Robe brennt, lass sie. Die kann das.'], ['ilse', 'Er meint es gut mit dir. Er hat sie selbst gebügelt.'], ['orlin', 'Statistisch verbrennt jede dritte Robe beim Bügeln. Zwei habe ich schon hinter mir.'], ['held', 'Dann stehe ich lieber nicht zu nah am Herd.']]],
      [['b11', 'c14', 'quint'], [['selene', 'Das Kolleg erhebt sich. … Ich sagte: erhebt sich, Philibert.'], ['b11', 'Ich stehe schon, Meisterin. Ich bin nur so groß.'], ['c14', 'Kreismeister! Darf man Euch anfassen, oder brennt das?'], ['held', 'Beides.']]],
      [['b11', 'c14'], [['c14', 'Er darf jetzt Leute durchfallen lassen? Ich habe gestern sehr viel gelernt. Fast.'], ['selene', 'Fast ist kein Fach, Alwin.'], ['c14', 'Dann lerne ich eben den Rest auch noch. Wie viel ist denn der Rest?'], ['held', 'Fast alles.']]],
      [['b11', 'c14'], [['selene', 'Der Stab hat eben etwas gesagt. … Er ist anderer Meinung. Herzlichen Glückwunsch.'], ['b11', 'Mir hat er noch nie widersprochen.'], ['selene', 'Mit dir redet er ja auch nicht, Philibert.']]]]
  };
  const feier = (g, i, alt) => {
    const D3 = GEM[g], chef = i > 3 ? D3.chef2 : D3.chef, [L, Z] = FEIER[g][i], gross = !D3.r[i][7], B = i > 3 ? { ...vor(chef), glut: G.time > 19 || G.time < 6 ? 1 : 0 } : BUEHNE[g](); const Lx = L.filter(da);
    los(B, function* (s) {
      const p = G.p, neu = p.look, P = stell(s, chef, Lx); if (alt) p.look = alt; s.schwarz(1, .01); s.david({ x: gross ? -1.8 : 1.2, z: 0, yaw: D / 2, act: 'idle' }); musik(gross ? g === 'lampe' ? 'gesang' : g === 'schilf' ? 'gelage' : 'fernweh' : 'platz');
      if (gross) { s.kamera({ von: [-3.3, 2.0, 1.2], nach: [-1.4, 1.7, .9], blick: [3.2, 1.2, 0], t: 6 }); s.schwarz(0, .9); s.geht(p, 1.2, 0, 1.3); yield s.warte(2.7); s.kamera({ von: [3.0, 1.75, 1.2], nach: [2.6, 1.35, .95], blick: [1.2, 1.0, 0], t: 6 }); s.tut(p, 'knie'); yield s.warte(1.1); yield* wechsel(s, alt, neu); yield s.warte(.9); s.tut(p, 'idle'); s.ton('level'); for (const k of Lx) if (P[k]) s.tut(G.npc[k], g === 'wacht' ? 'gruss' : 'idle'); s.kamera({ von: [2.95, .85, .95], nach: [2.5, 1.2, .7], blick: [1.2, 1.3, 0], t: 5 }); yield s.warte(2.2); }
      else { p.look = neu; s.kamera({ von: [2.95, 1.0, .95], nach: [2.55, 1.35, .7], blick: [1.2, 1.3, 0], t: 6 }); s.schwarz(0, .7); yield s.warte(2.3); }
      for (const [k, text] of Z) { if (k === '@licht') { s.licht(.10); s.kamera({ von: [2.9, 1.5, .5], nach: [2.4, 1.5, .4], blick: [1.2, 1.4, 0], t: 6 }); yield s.warte(1.4); s.tut(p, 'mage'); s.ton('fire'); const [x, y, z] = s.w(1.55, 1.6, 0); G.burst(x, y, z, 40, [1.5, .7, .2], 2.2, { life: .9 }); G.flash(x, y, z, [3, 1.7, .6], 12, 1.4); s.licht(undefined); yield s.warte(1.5); s.tut(p, 'idle'); continue; } if (k !== 'held' && !P[k]) continue; yield* reden(s, P, k, text); }
      s.kamera({ von: [2.7, 1.45, .9], nach: [2.2, 1.5, .55], blick: [1.2, 1.45, 0], t: 5 }); if (gross) for (const k of Lx) if (P[k]) s.tut(G.npc[k], g === 'wacht' ? 'gruss' : 'lacht'); yield s.warte(gross ? 2.4 : 1.5); s.schwarz(1, .6); yield s.warte(.7);
    });
  };
  Gilden.aufstieg = (g, i, alt) => { set('gi_rang' + i); if (still() || !FEIER[g] || !FEIER[g][i]) return; G.after = () => feier(g, i, alt); };
  /* ---------- Siegbert hält Davids Zettel in die Kerze ---------- */
  Gilden.vergessen = () => { if (still()) return; los({ zone: 'gi_schlafhaus', x: 5972.4, y: 0, z: 5.2, ry: 0 }, function* (s) {
    const p = G.p, g = s.figur('gm_siegbert', { x: .2, z: -.55, yaw: .25, act: 'idle' }), e = da('gm_eberlein') ? s.figur('gm_eberlein', { x: -3.4, z: 2.6, yaw: 1.9, act: 'idle' }) : null; s.schwarz(1, .01); s.david({ x: .5, z: 1.5, yaw: D + .2, act: 'idle' });
    s.kamera({ von: [1.75, 1.6, .75], nach: [1.35, 1.55, .35], blick: g, hoch: 1.45, t: 7 }); s.schwarz(0, .5); s.tut(g, 'talk'); yield s.sagt('gm_siegbert', 'Schau genau hin. Man sieht es nur einmal.'); s.tut(g, 'mage'); s.ton('fire');
    const [x, y, z] = s.w(.62, 1.22, -.95); G.burst(x, y, z, 26, [1.6, .8, .25], 1.2, { life: .9, s: .04 }); G.flash(x, y, z, [2.4, 1.3, .5], 7, 1.6); yield s.warte(1.2);
    s.kamera({ von: [-.7, 1.62, .2], nach: [-.35, 1.6, .55], blick: [.5, 1.52, 1.5], t: 6 }); G.slow = .5; s.licht(.35); s.laut('chime', .5); yield s.warte(1.6); G.slow = 0; s.licht(undefined); yield s.sagt('held', 'Was hast du … Siegbert?');
    s.schwarz(1, .6); yield s.warte(.8); g.szene.y = -40; s.schwarz(0, .6);
    if (e) { s.geht(e, -1.0, 1.7, 1.3); s.kamera({ von: [1.3, 1.6, 2.3], nach: [1.0, 1.6, 2.1], blick: [-1.0, 1.45, 1.7], t: 8 }); yield s.warte(1.6); s.tut(e, 'talk'); yield s.sagt('gm_eberlein', 'Entschuldigung, kann ich Euch helfen? … Warum tragt Ihr eine Kutte von uns?'); yield s.sagt('held', 'Eberlein. Ich bin es. David.'); yield s.sagt('gm_eberlein', 'David? … Schöner Name. Von dem habe ich noch nie gehört.'); }
    s.schwarz(1, .6); yield s.warte(.7);
  }); };
  /* ---------- Es klopft an der Tür, die es nicht mehr gibt ---------- */
  Gilden.klopfen = () => { if (still()) return; for (let i = 0; i < 9; i++) setTimeout(() => { if (G.mode === 'title') return; AU.play(i % 3 ? 'thud' : 'slam', .8); G.shake = .12; }, 500 + i * 330); setTimeout(() => G.mode === 'play' && UI.toast('Draußen, vom See her, kommen nasse Schritte.'), 2600); };
  /* ---------- Sie lassen los ---------- */
  Gilden.loslassen = () => { if (still()) return; const [X, Z] = Haeuser.O.faehre; los({ zone: 'world', x: X, z: Z, y: World.height(X, Z), ry: 0, zeit: Math.max(G.time, 22) > 23.9 ? .4 : G.time > 4.6 && G.time < 21 ? 22.6 : G.time }, function* (s) {
    const A1 = s.figur('gn_arnulf', { x: -.75, z: 1.95, yaw: 0, act: 'stemmt' }), R1 = s.figur('gn_rickmer', { x: .05, z: 2.0, yaw: 0, act: 'stemmt' }), L1 = s.figur('gn_lambert', { x: .8, z: 1.95, yaw: 0, act: 'stemmt' }), P = { gn_arnulf: { x: -.75, z: 1.95, yaw: D * .8 }, gn_rickmer: { x: .05, z: 2.0, yaw: D }, gn_lambert: { x: .8, z: 1.95, yaw: -D * .8 } };
    let u = 0, gl = .5; const W = new Map(); Haeuser.auf = 0;
    /* das Boot wartet draußen */ const B = window.Nachtboot; if (B) { const s0 = B.ende - 5, [bx, bz] = B.ort(s0), [cx, cz] = B.ort(B.ende - 3); B.an = { s: s0, t: 9, g: null, ges: 1, v: .2, x: bx, z: bz, w: 0, yaw: Math.atan2(cx - bx, cz - bz) }; }
    s.beim = () => { Haeuser.auf = null; if (B) B.an = null; };
    s.takt = dt => { for (const [a, L] of W) { a.szene.y = World.ground(a.x, a.z, World.height(a.x, a.z) + .5); if (!a.szene.ziel && L.length && (L[0][2] -= dt) <= 0) { const q = L.shift(); s.geht(a, q[0], q[1], .95); } } u -= dt; if (u > 0) return; u = .07; const f = 1 + Math.sin(G.t * 7) * .1, [x, y, z] = s.w(.2, 1.5, .4); G.flash(x, y, z, [.62 * f * gl * 1.6, .70 * f * gl * 1.6, .95 * f * gl * 1.6], 9, .12); if (Math.random() < .5) { const q = pick([A1, R1, L1]); G.part({ x: q.x + rnd(-.2, .2), y: q.y + rnd(.6, 1.6), z: q.z + rnd(-.1, .1), vx: rnd(-.08, .08), vy: .35, vz: .1, s: .03, r: 1.6, g: .55, b: .15, life: 1.3, soft: 1 }); } };
    s.schwarz(1, .01); s.david({ x: -2.0, z: .2, yaw: .75, act: 'idle' }); s.kamera({ von: [2.6, 1.9, -1.4], nach: [2.1, 1.75, -.7], blick: [0, 1.25, 2.0], t: 9 }); s.schwarz(0, 1.2); yield s.warte(2.0);
    s.schaut(A1, [.8, 0, .4]); s.tut(A1, 'idle'); nah(s, P, 'gn_arnulf', .5); yield s.sagt('gn_arnulf', 'Also sind alle draußen.'); s.tut(R1, 'idle'); s.schaut(R1, [0, 0, .2]); nah(s, P, 'gn_rickmer', .4); yield s.sagt('gn_rickmer', 'Und wir sind drinnen.'); s.tut(L1, 'idle'); s.schaut(L1, [-.8, 0, .4]); nah(s, P, 'gn_lambert', -.5); yield s.sagt('gn_lambert', 'Wir sind zu dritt. Das ist statistisch kein schlechter Abend.');
    s.kamera({ von: [-1.9, 1.7, .1], nach: [-1.6, 1.65, .4], blick: [.1, 1.4, 1.9], t: 7 }); yield s.sagt('gn_arnulf', 'Auf drei?'); yield s.sagt('gn_rickmer', 'Bei drei oder nach drei?'); yield s.sagt('gn_arnulf', 'Halt den Mund, Rickmer.'); yield s.warte(.5);
    Haeuser.auf = 1; if (Haeuser.FC) Haeuser.FC.off = 1; s.ton('gate'); s.schuetteln(.4); musik('gesang'); gl = .95; s.kamera({ von: [.9, 1.75, -1.7], nach: [.7, 1.7, -.6], blick: [-2.2, 1.35, 7], t: 9 }); yield s.warte(1.0); yield s.sagt('gn_rickmer', 'Da ist ja gar nichts. Nur Wasser.'); yield s.sagt('gn_lambert', 'Und ein Boot. Seht ihr? Es wartet.');
    for (const [a, x, q] of [[A1, -.45, 0], [R1, .1, 1.1], [L1, .55, 2.3]]) W.set(a, [[0, 2.7, q], [0, 4.0, 0], [x, 7.6 - q * .5, 0]]); yield s.warte(4.6); s.kamera({ von: [-2.6, 1.5, 1.0], nach: [-2.4, 1.55, 1.4], blick: [-2.0, 1.55, .2], t: 6 }); yield s.warte(1.8); yield s.sagt('held', 'Gute Reise.'); s.schwarz(1, 1.2); yield s.warte(1.3);
  }); };
  /* ---------- Nachts im Schlafsaal: David liegt im leeren Bett, und der Dieb kommt auf Socken ---------- */
  Gilden.nachtdieb = () => still() ? entdeckt() : los({ zone: 'gi_schlafhaus', x: 5964, y: 0, z: 6, ry: 0, zeit: 1.4 }, function* (s) {
    const B = { x: 1.05, z: -2.75 }, o = s.figur('orlin', { x: -9.0, z: 2.1, yaw: 1.57, act: 'idle' }); let an = 1, u = 0; s.licht(.55);
    s.takt = dt => { u -= dt; if (u > 0 || !an) return; u = .07; const f = 1 + Math.sin(G.t * 9) * .08; G.flash(o.x + Math.sin(o.yaw) * .4, 1.3, o.z + Math.cos(o.yaw) * .4, [1.25 * f, .82 * f, .42 * f], 5.5, .12); };
    s.schwarz(1, .01); s.david({ x: B.x, y: .52, z: B.z, yaw: 0, act: 'liegt' }); s.kamera({ von: [4.4, 1.75, 3.0], nach: [3.7, 1.65, 2.5], blick: [-5, 1.1, 1.2], bis: [-3, 1.1, .6], t: 8 }); s.schwarz(0, 1.2); s.ton('gate', .3); yield s.warte(1.0); s.geht(o, -1.3, 2.0, 1.6); yield s.warte(5.0);
    s.kamera({ von: [.9, 1.15, 1.6], nach: [.6, 1.1, 1.2], blick: [-1.2, 1.0, -.6], t: 9 }); yield s.geht(o, -1.15, -.55, 1.2); s.schaut(o, [-1.15, 0, -2]); s.tut(o, 'loot'); yield s.sagt('orlin', 'Nur den linken. Entschuldige, mein Junge. Du merkst es ja nicht.'); s.ton('cloth'); yield s.warte(.3);
    yield s.geht(o, 1.05, -.45, 1.0); s.schaut(o, [1.05, 0, -2]); s.tut(o, 'loot'); s.ton('chest'); yield s.warte(.9); s.kamera({ von: [2.5, 1.35, -.9], nach: [2.3, 1.3, -1.0], blick: [1.05, .95, -1.6], t: 6 }); yield s.sagt('held', 'Magister?'); s.ton('schreck', .5); s.tut(o, 'idle'); yield s.warte(.5);
    s.david({ x: 2.05, z: -1.9, yaw: -.75, act: 'idle' }); s.schaut(o, [2.05, 0, -1.9]); s.licht(.75); s.kamera({ von: [2.9, 1.72, -2.9], nach: [2.7, 1.68, -2.75], blick: o, hoch: 1.5, t: 8 }); yield s.sagt('orlin', '… David. Du liegst in diesem Bett.'); yield s.sagt('held', 'Und Ihr habt den Schuh von Eberlein in der Hand.'); s.tut(o, 'talk'); yield s.sagt('orlin', 'Ja. Das ist statistisch schwer zu erklären.');
    s.kamera({ von: [.1, 1.7, -1.6], nach: [.35, 1.66, -1.5], blick: [2.05, 1.55, -1.9], t: 7 }); yield s.warte(.3); yield s.sagt('held', '»Eberlein. Stolpert. Entschuldigt sich bei Stühlen.« Das habt Ihr aufgeschrieben?');
    s.kamera({ von: [2.6, 1.68, -2.6], nach: [2.2, 1.62, -2.1], blick: o, hoch: 1.52, t: 14 }); yield s.sagt('orlin', 'Von jedem ein Stück und ein Zettel. Wenn wieder ein Name verbrennt, steht hier wenigstens ein Schuh, und ich weiß, dass einer fehlt.'); yield s.warte(.4);
    yield s.sagt('orlin', F('gm_a_sagt') ? 'Adalbert hatte ich schon vergessen. Er hat in diesem Bett geschlafen. Das passiert mir kein zweites Mal.' : 'Einen habe ich schon vergessen. Ich weiß nicht, wen. Ich merke nur, dass ich an diesem Bett immer leiser gehe.'); s.tut(o, 'idle');
    yield s.sagt('held', 'Und der leere Zettel?'); yield s.sagt('orlin', 'Der ist für dich. Ich bin nur noch nicht dazu gekommen. Du schläfst mit den Stiefeln an.'); an = 0; s.schwarz(1, 1.0); yield s.warte(1.1);
  }, entdeckt);
  const entdeckt = () => { set('gm_d_weiss'); G.note('gm_dieb', 'Magister Orlin ist der Dieb. Er hat Angst, dass wieder ein Name verbrennt und er einen von uns vergisst. Darum hebt er von jedem ein Stück auf, in der Kiste vor dem leeren Bett. Entweder sage ich Schwester Radegund die Wahrheit, oder ich erzähle ihr etwas anderes. Oder ich lege nachts heimlich alles zurück.'); };
  /* für die Stimmen: alles, was reden() und die Zeremonien aus Listen holen */
  Gilden.szenensaetze = () => {
    const R = [], dazu = (k, L) => { for (const s of L || []) R.push([k, s]); }; for (const g in CHEF) { dazu(CHEF[g], RUFT[g]); dazu(CHEF[g], EID[g]); dazu(CHEF[g], KURZ[g]); for (const h in ANTWORT[g]) R.push(ANTWORT[g][h]); for (const q of FEIER[g]) if (q) for (const [k, s] of q[1]) if (s) R.push([k, s]); } for (const k in RAT) dazu(k, RAT[k]);
    dazu('orlin', ['Adalbert hatte ich schon vergessen. Er hat in diesem Bett geschlafen. Das passiert mir kein zweites Mal.', 'Einen habe ich schon vergessen. Ich weiß nicht, wen. Ich merke nur, dass ich an diesem Bett immer leiser gehe.']); return R;
  };
  Object.assign(Gilden, { rat, feier, antwort, FEIER, RAT, EID, los, stell, nah, spricht: reden, da });
}
