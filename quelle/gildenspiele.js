'use strict';
/* Nebensachen im Lager. Paladine: Dienstplan und Übungskampf mit Wette. Söldner: Schwindeln mit zwei Würfeln und der Wettlauf gegen Lütt. Magier: Nachtwache vor der Aschekammer.
   Gespräche dazu stehen in quests/lager*.txt. Alles geht höchstens einmal am Tag und bringt wenig Gold. Lädt nach gildenszenen.js, vor den qst*.js. */
{
  const heute = m => G.flag[m] === G.day, tat = m => { G.flag[m] = G.day; }, jeder = L => L[Math.random() * L.length | 0], wach = k => { const a = G.npc[k]; return !!a && a.hp > 0 && Gilden.da(k) && !/sleep|knock|liegt/.test(a.act); };
  /* wer am Dienstplan aufpasst, und Lütts Zurufe beim Laufen */ const HUETER = ['rolf', 'osk', 'hedda', 'gp_gundolf', 'gp_ochs', 'isolde'], HEILIG = 'Finger weg vom Dienstplan. Der ist heilig, sagt der Hauptmann.', LUETT = ['Eins … zwei …', 'Abkürz… uff!', 'Warte! Das ist unfair, du hast längere Beine!', 'Hahaha! Ich hab gewonnen! Gleich!'], HEMD = 'Meine Hemden!';
  /* nur eine Antwort: lesen und weiter */
  const lies = (titel, text, f = () => { }) => GLX.TROCKEN && !Gilden.fenster ? f() : Gilden.wahl(titel, text, [['Weiter', '', f, 'Weiter']]);

  /* ---------- Der Dienstplan: n Nachtwache am Osttor, k Küche, g Latrine ---------- */
  const DIENST = {
    gp_gebolf: { n: 'Gebolf ist am Tor wieder umgefallen. Diesmal haben sie ihn liegen lassen, bis er von selbst weiterging.', k: 'Gebolf sitzt am Herd und hat den Mantel offen, zum ersten Mal seit dem Frühjahr.', g: 'Gebolf steht seit gestern bis zu den Knien in der Latrine und kommt nicht mehr heraus.' },
    gp_ochs: { n: 'Ochs hat am Tor jeden hereingelassen, der bitte gesagt hat.', k: 'Ochs hat beim Abtrocknen wieder vier Schüsseln zerdrückt. Er hat um jede geweint.', g: 'Ochs hat die Latrine fertig gegraben. Es hat ihm nur keiner gesagt, dass er aufhören darf.' },
    gp_tile: { n: 'Tile schläft am Tor keine Minute. Er wettet, wer als Nächster hereinkommt.', k: 'Tile hat um die Rüben gewürfelt. Heute gibt es keine Rüben.', g: 'Tile hat einen Löffel tief gegraben und Wetten auf die Tiefe angenommen.' }
  };
  const ABC = { n: 'gp_gebolf', k: 'gp_ochs', g: 'gp_tile' }, GUT = { n: 'gp_tile', k: 'gp_gebolf', g: 'gp_ochs' }, WER = { gp_gebolf: ['Den alten Gebolf', 'Er friert immer, auch am Feuer'], gp_ochs: ['Rekrut Ochs', 'Stark wie ein Pferd, glaubt jedem alles'], gp_tile: ['Knappe Tile', 'Sieht alles, wettet auf alles'] };
  /* wer gerade welchen Dienst hat; 0, wenn der gewöhnliche Tag gilt */
  const dienst = k => { if (!F('gp_d_an') || F('gp_d_nein')) return 0; const D = G.flag.gp_dp || ABC; for (const d of 'nkg') if (D[d] === k) return d; return 0; };
  const planGut = () => { const D = G.flag.gp_dp; return !!D && 'nkg'.split('').every(d => D[d] === GUT[d]); };
  const planen = () => {
    if (!F('gp_d_darf')) { const w = Gilden.zeuge(8); if (w) { AU.play('locked'); if (HUETER.includes(w.k)) G.say(w, HEILIG); return UI.toast('Jemand sieht dir zu. Frag Hauptmann Brandt um Erlaubnis, oder komm wieder, wenn keiner da ist.'); } }
    const L = Object.keys(DIENST); Gilden.wahl('Dienstplan', 'Drei Leute, drei Dienste. Wer steht nachts am Osttor?', L.map(n => [WER[n][0], WER[n][1], () => { const R = L.filter(q => q !== n); Gilden.wahl('Dienstplan', 'Und wer hilft Burga in der Küche? Wer übrig bleibt, gräbt die Latrine.', R.map(k => [WER[k][0], WER[k][1], () => { const g = R.find(q => q !== k); G.flag.gp_dp = { n, k, g }; G.flag.gp_d_tag = G.day; G.p.gest = { a: 'loot', t: .7 }; AU.play('cloth'); G.note('gp_dienst', `Ich habe den Dienstplan geändert. ${NPC[n].n} steht jetzt nachts am Osttor, ${NPC[k].n} hilft in der Küche, und ${NPC[g].n} gräbt die Latrine. Morgen frage ich Köchin Burga in der Unterkunft, ob das eine gute Idee war.`); Content.plaene(); }])); }]));
  };

  /* ---------- Übungskampf mit Wette ---------- */
  const HOF = [['gp_jasper', 8, 12, 'Dann gegen Jasper. Nicht ins Gesicht. Er gibt mir jede Woche etwas, damit ich das vorher sage.'], ['gp_ochs', 14, 18, 'Dann gegen Ochs. Er entschuldigt sich nach jedem Schlag. Verlass dich nicht darauf, die Schläge kommen trotzdem.'], ['osk', 7, 18, 'Dann gegen Osk. Das ist kein Kampf, das ist Unterricht. Ich setze nicht auf dich, nimm es nicht persönlich.']];
  const gegner = () => { const t = G.npc.gp_tile, L = HOF.filter(([k, a, b]) => wach(k) && G.time >= a && G.time < b && G.npc[k].zone === 'world' && t && dist2(G.npc[k], t) < 45); return L.length ? L[G.day % L.length] : null; };
  const wette = () => {
    const H = gegner(); if (!H) return; const k = H[0], n = NPC[k].n, p = G.p, los = (auf, e) => { delete G.flag[k + '_win']; delete G.flag[k + '_lost']; G.flag.gp_wl = { k, auf, e, gold: p.gold, t: 0 }; tat('gp_wt'); G.duel(k); };
    const L = []; if (p.gold >= 10) L.push(['Zehn Gold auf mich', 'Gewinnst du, sind es zwanzig', () => los(1, 10)]); if (p.gold >= 20 && (G.flag.gp_ww || 0) < 2) L.push([`Zwanzig Gold auf ${n}`, 'Du gehst absichtlich zu Boden. Zweimal glaubt dir das keiner', () => los(-1, 20)]); L.push(['Kein Gold', 'Nur kämpfen, stumpfe Klingen', () => los(0, 0)]);
    Gilden.wahl('Tiles Becher', `Tile hält dir den Becher hin. Dein Gegner heute: ${n}. Wer zuerst liegt, hat verloren.`, L);
  };
  Gilden.T.push(dt => {
    const w = G.flag.gp_wl; if (!w) return; const p = G.p, a = G.npc[w.k], win = F(w.k + '_win'), lost = F(w.k + '_lost'); w.t += dt;
    if (!win && !lost) { if (!a || !a.duel && w.t > 3 || dist2(a, p) > 60) { delete G.flag.gp_wl; if (a) { a.duel = a.foe = 0; a.st = 'routine'; } UI.toast('Der Kampf ist aus. Tile behält den Becher und nennt es Unentschieden.'); if (w.e && w.auf > 0) G.gold(-Math.min(p.gold, w.e)); } return; }
    delete G.flag.gp_wl; delete G.flag[w.k + '_win']; delete G.flag[w.k + '_lost']; if (lost) p.gold = w.gold; UI.dirty = 1;
    if (win) { G.flag.gp_ws = (G.flag.gp_ws || 0) + 1; if (w.auf > 0) { G.gold(10); UI.toast('Tile zählt dir zwanzig Gold in die Hand. Er zählt sehr langsam.'); } else if (w.auf < 0) { G.gold(-Math.min(p.gold, 20)); UI.toast('Gewonnen, und zwanzig Gold sind weg. Tile hat Tränen in den Augen vor Glück.'); } else UI.toast('Gewonnen. Tile hätte gern gesehen, dass du auf dich setzt.'); return; }
    if (w.auf < 0) { G.flag.gp_ww = (G.flag.gp_ww || 0) + 1; G.gold(20); UI.toast(G.flag.gp_ww > 1 ? 'Du liegst, und der Hof ist still. Waffenmeister Osk hat sich die Stelle angesehen, über die du gestolpert bist. Noch einmal glaubt dir das keiner.' : 'Du liegst, der Hof lacht, und Tile schiebt dir vierzig Gold unter den Arm.'); } else { if (w.auf > 0) G.gold(-Math.min(p.gold, 10)); UI.toast('Du liegst. Tile gibt dir deinen Beutel zurück' + (w.auf > 0 ? '. Zehn Gold behält er.' : '. Es ist noch alles darin, sagt er zweimal.')); }
  });

  /* ---------- Schwindeln: zwei Würfel unter dem Becher. Jeder verrät sich anders, wenn er lügt ---------- */
  const Z = ['', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'], PASCH = ['', 'Zwei Einsen', 'Zwei Zweien', 'Zwei Dreien', 'Zwei Vieren', 'Zwei Fünfen', 'Zwei Sechsen'];
  const rang = q => q[0] === q[1] ? 100 + q[0] : q[0] * 10 + q[1], wort = q => q[0] === q[1] ? PASCH[q[0]] : `${Z[q[0]]} und ${Z[q[1]].toLowerCase()}`, wurf = () => { const a = 1 + (Math.random() * 6 | 0), b = 1 + (Math.random() * 6 | 0); return a > b ? [a, b] : [b, a]; };
  const ALLE = []; for (let a = 1; a < 7; a++) for (let b = 1; b <= a; b++) ALLE.push([a, b]); ALLE.sort((p, q) => rang(p) - rang(q)); const ueber = r => ALLE.filter(q => rang(q) > r);
  const SPIELER = {
    gs_hein: { n: 'Hein', hebt: .38, ja: ['Er reibt sich dabei die Augenklappe.'], nein: ['Er schiebt dir den Becher hin.', 'Er sieht aufs Wasser hinaus.', 'Er gähnt.'] },
    gs_iven: { n: 'Iven', hebt: .32, ja: ['Hinter ihm schüttelt sein Bruder Tade den Kopf.'], nein: ['Hinter ihm kaut sein Bruder Tade an einem Halm.', 'Hinter ihm sieht sein Bruder Tade in die Luft.', 'Er schnieft.'] },
    gs_luett: { n: 'Lütt', hebt: .22, ja: ['»Ehrlich!«, sagt er noch.'], nein: ['Er grinst.', 'Er hält den Becher mit beiden Händen fest.', 'Er wippt mit den Füßen.'] },
    gs_schmalz: { n: 'Schmalz', hebt: .30, ja: ['Er flüstert es fast.'], nein: ['Er brüllt es.', 'Er brüllt es, und am Feuer fällt etwas um.', 'Er brüllt es bis zum Westrand.'] }
  };
  const schwindeln = k => {
    const S = SPIELER[k]; if (!S || G.p.gold < 10) return; tat('gs_dt_' + k); G.gold(-10); let ich = 0, er = 0, r = 0, ertappt = 0, vor = 'Zehn Gold liegen auf dem Fass. Wer zuerst zwei Runden hat, gewinnt.';
    const punkt = (mir, text) => { mir ? ich++ : er++; vor = text; if (ich > 1 || er > 1) return ende(); runde(); };
    const ende = () => {
      if (ich > 1) { G.gold(20); G.flag['gs_dw_' + k] = 1; AU.play('coin'); const n = Object.keys(SPIELER).filter(q => F('gs_dw_' + q)).length; if (n >= 3 && !has('gs_becher') && !F('gs_becher0')) { set('gs_becher0'); G.give('gs_becher'); } lies('Schwindeln', `${vor} Du hast gewonnen. ${S.n} schiebt dir zwanzig Gold hin.`); }
      else lies('Schwindeln', `${vor} ${S.n} hat gewonnen und streicht deine zehn Gold ein.`);
    };
    const runde = () => {
      r++; const w = wurf(), hoch = ueber(rang(w)), lug = hoch.length && (rang(w) < 43 || Math.random() < .42), sagt = lug ? hoch[Math.min(hoch.length - 1, Math.random() * Math.min(11, hoch.length) | 0)] : w, zeigt = lug && Math.random() < .88 ? jeder(S.ja) : jeder(S.nein), loch = has('gs_becher') ? ` Durch das Loch im Becher siehst du: ${wort(w).toLowerCase()}.` : '';
      Gilden.wahl('Schwindeln', `${vor} ${S.n} schüttelt, sieht unter den Becher und sagt: »${wort(sagt)}.« ${zeigt}${loch}`, [
        ['Becher hoch!', 'Du glaubst ihm nicht', () => punkt(lug, lug ? `Unter dem Becher liegen ${wort(w).toLowerCase()}. Geschwindelt, die Runde geht an dich.` : `Unter dem Becher liegen wirklich ${wort(w).toLowerCase()}. Die Runde geht an ${S.n}.`)],
        ['Ich glaube dir', `Dann musst du mehr haben als »${wort(sagt)}«, oder so tun`, () => {
          const m = wurf(), H = ueber(rang(sagt)); if (!H.length) return punkt(0, `Zwei Sechsen kann keiner schlagen. Die Runde geht an ${S.n}.`);
          const sage = q => { const luge = rang(q) !== rang(m), p = S.hebt + (rang(q) > 100 ? .24 : rang(q) > 62 ? .10 : 0) + ertappt * .16; if (Math.random() < p) { if (luge) ertappt++; return punkt(!luge, luge ? `${S.n} hebt deinen Becher hoch. ${wort(m)}, liest er laut vor. Die Runde geht an ihn.` : `${S.n} hebt deinen Becher hoch und findet genau das, was du gesagt hast. Die Runde geht an dich.`); } punkt(1, `${S.n} glaubt dir und schiebt den Becher weg. Die Runde geht an dich.`); };
          const O = []; if (rang(m) > rang(sagt)) O.push([`»${wort(m)}.«`, 'Die Wahrheit', () => sage(m)]); const knapp = H.find(q => rang(q) !== rang(m)), pasch = H.filter(q => rang(q) > 100 && rang(q) !== rang(m) && q !== knapp); if (knapp) O.push([`»${wort(knapp)}.«`, 'Geschwindelt, gerade hoch genug', () => sage(knapp)]); if (pasch.length) { const q = jeder(pasch); O.push([`»${wort(q)}.«`, 'Dreist geschwindelt', () => sage(q)]); }
          Gilden.wahl('Schwindeln', `Du schüttelst und siehst nach: ${wort(m).toLowerCase()}. ${S.n} sieht dich an. Du brauchst mehr als »${wort(sagt)}«.`, O);
        }]
      ]);
    };
    runde();
  };

  /* ---------- Wettlauf gegen Lütt: sechs Posten rund um das Lager ---------- */
  const Lauf = {
    an: 0, P: [[147, 26, 'Westrand'], [160, 15, 'Nordgraben'], [182, 19, 'Kasse unter dem Reiherpfahl'], [174, 37, 'Wäscheleine'], [160, 41, 'Kochstelle'], [162, 30, 'Feuer in der Mitte']], S: [162, 30], bahn: null,
    ziel() { return this.an ? this.P[this.i] : null; },
    strecke() { const L = [[...this.S]], M = []; let a = this.S; for (const b of this.P) { const w = World.path(a[0], a[1], b[0], b[1]) || []; for (const q of w.slice(1, -1)) L.push(q); L.push([b[0], b[1]]); M.push(L.length - 1); a = b; } const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); this.bahn = { L, D, M: M.map(i => D[i]), G: D[D.length - 1] }; },
    los() {
      const a = G.npc.gs_luett, p = G.p; if (!a || this.an) return; this.strecke(); UI.fade(() => {
        G.zone = p.zone = 'world'; p.x = this.S[0] + .2; p.z = this.S[1] + 1.0; p.y = World.ground(p.x, p.z, World.height(p.x, p.z) + .5); p.vy = 0; p.yaw = G.cam.yaw = Math.atan2(this.P[0][0] - p.x, this.P[0][1] - p.z); G.cam.snap = 1; G.jump = 1; a.zone = 'world'; a.x = this.S[0]; a.z = this.S[1] - .4; a.yaw = p.yaw;
        Object.assign(this, { an: 1, i: 0, s: 0, t: -2.6, v: 0, fall: 0, kurz: 0, sag: 0, z: 0 }); AU.play('quest'); G.say(a, LUETT[0]); UI.toast('Erster Posten: Westrand. Lauf dem Licht nach.');
      });
    },
    ende(w) { const a = G.npc.gs_luett; this.an = 0; if (a) { a.act = 'idle'; a.spd = 0; a.path = null; a.arr = 0; a.st = 'routine'; } G.flag.gs_l_aus = w; set('gs_l_gel'); UI.dirty = 1; if (!w) return; AU.play(w === 1 ? 'done' : 'quest'); UI.banner(w === 1 ? 'Gewonnen' : 'Lütt war schneller', 'Lütt ringt nach Luft und will etwas sagen'); },
    tick(dt) {
      if (!this.an) return; const a = G.npc.gs_luett, p = G.p, B = this.bahn; if (!a || G.fight || G.zone !== 'world' || G.szene || p.hp <= 0 || this.t > 120 || Math.hypot(p.x - 164, p.z - 28) > 48) { this.ende(0); return UI.toast('Der Wettlauf ist aus. Sprich Lütt an, dann geht es von vorn los.'); }
      this.t += dt; const q = this.P[this.i], d = Math.hypot(p.x - q[0], p.z - q[1]);
      /* Licht über dem nächsten Posten */ this.z -= dt; if (this.z < 0) { this.z = .06; const y = World.ground(q[0], q[1], World.height(q[0], q[1]) + .5); G.part({ x: q[0] + rnd(-.25, .25), y: y + rnd(.1, 2.6), z: q[1] + rnd(-.25, .25), vx: 0, vy: 1.5, vz: 0, s: .07, r: 2.2, g: 1.3, b: .35, life: 1.1, soft: 1 }); }
      if (this.t > 0 && d < 2.9) { this.i++; if (this.i >= this.P.length) return this.ende(1); AU.play('pick'); UI.toast(`Nächster Posten: ${this.P[this.i][2]}`); }
      const ziel = this.P[this.i], meins = B.M[this.i] - Math.hypot(p.x - ziel[0], p.z - ziel[1]), vorn = meins - this.s; let v = 0;
      if (this.t > -.7) { v = clamp(4.75 + vorn * .055, 4.1, 5.45); if (this.fall > 0) { this.fall -= dt; v = 0; } }
      /* Wer zurückliegt, kürzt ab: quer durch die Wäsche */ if (!this.kurz && vorn > 5 && this.s > B.M[2] + 8 && this.s < B.M[3] - 3) { this.kurz = 1; this.fall = 2.6; G.say(a, LUETT[1]); AU.play('fall'); const s = G.npc.gs_stine; if (s && s.zone === 'world') setTimeout(() => G.say(s, HEMD), 900); }
      if (!this.sag && this.i === 4) { this.sag = 1; G.say(a, LUETT[vorn > 0 ? 2 : 3]); }
      this.s = Math.min(B.G, this.s + v * dt); let i = 1; while (i < B.D.length - 1 && B.D[i] < this.s) i++; const u = (this.s - B.D[i - 1]) / Math.max(.01, B.D[i] - B.D[i - 1]), x = lerp(B.L[i - 1][0], B.L[i][0], u), z = lerp(B.L[i - 1][1], B.L[i][1], u);
      a.x = x; a.z = z; a.y = World.ground(x, z, World.height(x, z) + .5); a.zone = 'world'; a.spd = v; a.vx = a.vz = 0; if (v > 0) { const y = Math.atan2(B.L[i][0] - B.L[i - 1][0], B.L[i][1] - B.L[i - 1][1]); a.yaw += clamp(angDiff(a.yaw, y), -9 * dt, 9 * dt) || 0; a.ph = (a.ph || 0) + v * dt * 2; } a.act = this.fall > 0 ? 'knock' : v > 0 ? 'run' : 'idle'; a.path = null; a.arr = 1;
      if (this.s >= B.G - .3) this.ende(2);
    }
  };
  { const t0 = Content.tick; Content.tick = dt => { t0(dt); if (Lauf.an && G.p && G.mode === 'play') Lauf.tick(dt); }; }
  { const f0 = G.fresh, r0 = G.restore; if (f0) G.fresh = (...a) => { Lauf.an = 0; return f0(...a); }; if (r0) G.restore = (...a) => { Lauf.an = 0; return r0(...a); }; }

  /* ---------- Nachtwache vor der Aschekammer: Wer spricht da, und von wo? ---------- */
  const FLAMME = [
    '»David? Ich bin es, Pankraz! Mach auf, die Suppe brennt an!« Das kommt aus der Kammer. Unter der Tür wird es heller.',
    '»Junge, geh schlafen. Ich löse dich ab.« So redet Magister Orlin. Der Türgriff vor dir ist auf einmal warm.',
    'Hinter der Kammertür weint jemand, ganz leise. Dann hört es auf und wartet, ob du etwas sagst.',
    '»Wie heißt du noch mal?«, fragt es freundlich. »Nur den Vornamen.« Der Spalt unter der Kammertür leuchtet.',
    'Deine eigene Stimme sagt: »Ich sitze hier drinnen. Wer sitzt da draußen?« Es riecht nach heißem Wachs.',
    '»Legst du noch ein Scheit nach? Mir ist so kalt.« Eine alte Frau. Vor der Kammertür flimmert die Luft.',
    '»Hilfe! Ich bin es, Eberlein! Ich bin in die Kammer gefallen!« Er entschuldigt sich nicht. Unter der Tür wird es hell.',
    'Jemand zählt hinter der Tür bis drei, macht eine Pause und fängt von vorn an. Bei jeder Drei wird es heller.'
  ], ECHT = [
    ['»Entschuldigung? Ich bin’s, Eberlein. Ich habe mich ausgesperrt.« Das kommt von vorn, von der Haustür. Es riecht nach Regen, und vor dir bleibt es dunkel.', 'Du machst die Haustür auf. Eberlein tropft. »Entschuldigung«, sagt er zur Tür.', 'Am Morgen sitzt Eberlein vor der Haustür, nass bis auf die Haut. »Schon gut«, sagt er. »Du hast alles richtig gemacht.«'],
    ['Etwas kratzt vorn an der Haustür und hustet. Von dort zieht es kalt herein. Die Kammer bleibt dunkel und still.', 'Es ist Bruder Notker. Er wollte rufen, aber es ging nicht. Er drückt dir lange die Hand.', 'Am Morgen findet Pankraz Bruder Notker im Holzstapel. Er hat die ganze Nacht gekratzt und kein Wort herausgebracht.'],
    ['»Es brennt!«, ruft jemand von den Betten her. Es riecht nach angesengter Wolle, und die Kammer bleibt dunkel.', 'Schwester Radegund ist mit der Pfeife eingeschlafen. Du kippst einen Eimer über sie. Sie sagt drei Wörter, die man im Kloster nicht sagt.', 'Schwester Radegunds Decke hat am Morgen ein Loch in Tellergröße. Sie sagt, sie habe gerufen. Zweimal.'],
    ['An der Haustür klopft es dreimal, höflich und nass. Eine Stimme sagt: »Entschuldigung, ist hier noch die Tür von gestern?« Die Kammer bleibt dunkel.', 'Schon wieder Eberlein. Er hat den Mond angesehen und dabei die Tür verloren.', 'Am Morgen sitzt Eberlein vor der Haustür und hat Reif im Haar. »Ich wollte nicht stören«, sagt er.']
  ];
  const wache = () => {
    tat('gm_wt'); const E = ECHT.slice(), Fl = FLAMME.slice(), nimm = L => L.splice(Math.random() * L.length | 0, 1)[0], P = [[0], [0], [1]]; if (Math.random() < .5) P.push([1]); else P.push([0]); P.sort(() => Math.random() - .5); let i = 0, gut = 0, vor = 'Du setzt dich auf den Hocker vor der Kammertür. Alle schlafen. Drinnen knistert es.'; const spaet = [];
    const ende = verbrannt => {
      const n = gut >= P.length && !verbrannt; if (n) G.flag.gm_wn = (G.flag.gm_wn || 0) + 1; const z = G.flag.gm_wn || 0; G.sleepTo(6); G.xp(n ? 60 : 25); if (n && z <= 3) { G.p.mpMax += 2; G.p.mp = G.p.mpMax; }
      lies('Nachtwache', `${vor} ${spaet.join(' ')} ${verbrannt ? 'Es wird hell. An deinem Ärmel ist ein neues Brandloch, genau in der Form einer Hand.' : n ? z === 3 ? 'Es wird hell. Ganz zuletzt sagt die Flamme, sehr müde: »Du bist langweilig.« Eberlein findet, das sei ein Lob.' : 'Es wird hell. Eberlein bringt dir einen Becher warme Milch und fragt, ob sie etwas gesagt hat.' : 'Es wird hell.'}`);
    };
    const weiter = () => {
      if (i >= P.length) return ende(0); const echt = P[i++][0], q = echt ? nimm(E) : nimm(Fl), text = echt ? q[0] : F('gm_w_name') && Math.random() < .5 && !/David/.test(q) ? q + ' Dann sagt es deinen Namen.' : q;
      Gilden.wahl('Nachtwache', `${vor} … ${text}`, [
        ['Still sitzen bleiben', 'Du antwortest nicht und machst nicht auf', () => { if (echt) { spaet.push(q[2]); vor = 'Du bleibst sitzen. Nach einer Weile ist es still.'; } else { gut++; vor = 'Du bleibst sitzen. Drinnen seufzt etwas, und es wird wieder dunkel.'; } weiter(); }],
        echt ? ['Aufstehen und nachsehen', 'Du gehst dahin, wo die Stimme herkommt', () => { gut++; vor = q[1]; weiter(); }] : ['Antworten', 'Vielleicht braucht wirklich jemand Hilfe', () => { set('gm_w_name'); G.p.hp = Math.max(1, G.p.hp - 20); AU.play('fire'); vor = 'Du machst den Mund auf, und im selben Augenblick greift etwas Heißes unter der Tür hervor nach deinem Ärmel. Eberlein kippt aus dem Nichts einen Eimer Wasser über dich.'; ende(1); }]
      ].sort(() => Math.random() - .5));
    };
    weiter();
  };
  Gilden.spielsaetze = () => { const R = HUETER.map(k => [k, HEILIG]); for (const s of LUETT) R.push(['gs_luett', s]); R.push(['gs_stine', HEMD]); for (const n in DIENST) for (const d in DIENST[n]) R.push(['gp_burga', DIENST[n][d]]); for (const q of HOF) R.push(['gp_tile', q[3]]); return R; };
  Object.assign(Gilden, { heute, tat, wach, lies, dienst, planGut, planen, DIENST, HOF, gegner, wette, SPIELER, schwindeln, Lauf, wache });
}
