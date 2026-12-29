'use strict';
/* Gilden: Fürsprecher und ihre Stimmen, die Tafel im Auftrag, wer wo hinein darf, was eine Gildenrüstung bei anderen auslöst, Verkleidung, Preise, Grüße unter Kameraden, Wege zwischen draußen und Unterkunft, Wetten und Würfel.
   Texte der Aufträge stehen in quests/aufnahme*.txt, quests/gilde*.txt und quests/faehrhaus.txt, Szenen in gildenszenen.js, Räume in gildenraum.js.
   Merker: gi_v_PERSON (1 spricht für David, -1 dagegen, 2 verspricht es nur), gi_g_PERSON (warum), gi_alt_HAUS (alter Spielstand, darf ohne Stimmen eintreten), gi_tag (Tag des Eintritts).
   Lädt nach gildenraum.js, vor allen qst*.js. */
const QTAFEL = window.QTAFEL = {};
const Gilden = window.Gilden = (() => {
  const SPR = { wacht: ['osk', 'gp_gundolf', 'gp_jasper'], schilf: ['gs_schmalz', 'gs_hein', 'gs_soenke'], lampe: ['gm_pankraz', 'gm_radegund', 'gm_siegbert'] };
  const RUF = { osk: 'Osk', gp_gundolf: 'Gundolf', gp_jasper: 'Jasper', gs_schmalz: 'Schmalz', gs_hein: 'Knochen-Hein', gs_soenke: 'Sönke', gm_pankraz: 'Pankraz', gm_radegund: 'Radegund', gm_siegbert: 'Siegbert' };
  const TRAUT = { osk: 'Er traut Jasper nicht.', gp_gundolf: 'Er traut Osk nicht.', gp_jasper: 'Er traut Gundolf nicht.', gs_schmalz: 'Er traut Knochen-Hein nicht.', gs_hein: 'Er traut Sönke nicht.', gs_soenke: 'Er traut Schmalz nicht.', gm_pankraz: 'Er traut Radegund nicht.', gm_radegund: 'Sie traut Siegbert nicht.', gm_siegbert: 'Er traut Pankraz nicht.' };
  const WO = { osk: 'Übungshof hinter der Kaserne, abends drinnen', gp_gundolf: 'Unterkunft unter der Kaserne, am Schreibpult', gp_jasper: 'vormittags im Übungshof, nachmittags am Markt', gs_schmalz: 'Kochstelle im Lager', gs_hein: 'am Würfelfass im Lager', gs_soenke: 'im Lager, meistens laut', gm_pankraz: 'Küche im Schlafhaus des Klosters', gm_radegund: 'Schlafhaus, hinten beim Krankenbett', gm_siegbert: 'Schreibstube im Schlafhaus' };
  const st = k => G.flag['gi_v_' + k] || 0, zahl = g => SPR[g].filter(k => st(k) === 1).length;
  const stimme = (k, v, grund) => {
    const alt = st(k); G.flag['gi_v_' + k] = v; if (grund) G.flag['gi_g_' + k] = grund; UI.dirty = 1; if (alt === v) return;
    if (v === 1) { UI.toast(RUF[k] + ' spricht jetzt für dich'); AU.play('quest'); } else if (v < 0) { UI.toast(alt > 0 ? `Eine Stimme verloren: ${RUF[k]} ist jetzt gegen dich` : RUF[k] + ' ist jetzt gegen dich'); AU.play('locked'); }
  };
  const darf = g => zahl(g) >= 2 || !!G.flag['gi_alt_' + g];
  /* „Zwei sprechen für dich“, wenn eine davon nur versprochen ist */
  const schein = g => zahl(g) === 1 && SPR[g].some(k => st(k) === 2);
  for (const g in SPR) QTAFEL[g] = fertig => !G.flag['gi_an_' + g] && !SPR[g].some(st) || G.flag['gi_alt_' + g] ? '' : `<h4>Wer für mich spricht (${zahl(g)} von 3, zwei brauche ich)</h4><div class="tg">${SPR[g].map(k => { const v = st(k), w = G.flag['gi_g_' + k]; return `<p><strong>${esc(NPC[k].n)}</strong>: <span class="${v === 1 ? 'up' : v < 0 ? 'dn' : ''}">${v === 1 ? 'spricht für mich' : v < 0 ? 'ist gegen mich' : v === 2 ? 'sagt, er spricht für mich' : 'hat sich noch nicht entschieden'}</span>. ${w ? esc(w) + ' ' : ''}${fertig ? '' : esc(TRAUT[k]) + (v === 1 ? '' : ' Zu finden: ' + esc(WO[k]) + '.')}</p>`; }).join('')}</div>`;

  /* ---------- Wahl außerhalb eines Gesprächs: Titel, ein Satz, bis zu vier Wege ---------- */
  const wahl = (titel, text, L) => {
    if (GLX.TROCKEN && !Gilden.fenster) { const i = Gilden.nimm ? Gilden.nimm(titel, L, text) : Math.random() * L.length | 0; return L[i] && L[i][2](); }
    UI.open(titel); $('body').innerHTML = `<p class="note" style="font-size:18px">${esc(text)}</p>` + L.map((l, i) => `<div class="opt"><span>${l[3] ? '' : esc(l[0])}<small>${esc(l[1])}</small></span><div><button class="btn breit${i ? '' : ' pri'}" style="margin:0" data-gw="${i}">${l[3] || 'Das tue ich'}</button></div></div>`).join('');
    $('body').onclick = e => { const b = e.target.closest('[data-gw]'); if (!b) return; AU.play('ui'); UI.close(); L[+b.dataset.gw][2](); };
  };
  /* ein Tagebuchsatz in jeden dieser Aufträge, der gerade läuft */
  const notiz = (L, t) => { for (const q of L) if (offen(q)) G.note(q, t); };
  const nacht = () => G.time >= 21.5 || G.time < 5, tage = m => G.day - (G.flag[m] || 0);
  /* sieht mich hier gerade jemand? (wach, nah, freier Blick) */
  const zeuge = (r = 9, ausser = []) => { for (const k in G.npc) { const a = G.npc[k]; if (a.zone !== G.zone || ausser.includes(k) || a.hp <= 0 || /sleep|knock|dead|liegt/.test(a.act) || dist2(a, G.p) > r) continue; let frei = 1; for (let i = 1; i < 8; i++) if (World.inside(lerp(a.x, G.p.x, i / 8), a.y + 1.4, lerp(a.z, G.p.z, i / 8))) { frei = 0; break; } if (frei) return a; } return null; };

  /* weit genug weg, damit sich etwas ungesehen ändern darf */
  const fern = (x, z, r = 34) => !G.p || G.zone !== zoneBei(x) || Math.hypot(G.p.x - x, G.p.z - z) > r, fernVon = (k, r = 30) => { const a = G.npc[k]; return !a || a.zone !== G.zone || dist2(a, G.p) > r; };
  /* Der Anführer sucht David: Meldung jetzt, und Kameraden sagen es weiter, bis er dort war */
  const RUFSATZ = { wacht: ['Der Hauptmann sucht dich. Er hat so geschaut.', 'Du sollst zu Brandt. Sofort heißt bei ihm: vorhin.'], schilf: ['Korm will dich sprechen. Er hat ganz leise danach gefragt. Das ist nie gut.', 'He, der Reiher sucht dich.'], lampe: ['Magister Orlin fragt nach dir. Er hat sogar deinen Namen richtig gesagt.', 'Du sollst in die Halle kommen. Der Magister wartet, und er kann schlecht warten.'] };
  const ruft = (k, text, titel) => { G.flag.gi_ruf = k; G.flag.gi_ruft = G.day; UI.banner(titel || NPC[k].n, 'möchte dich sprechen'); UI.toast(text); AU.play('quest'); UI.dirty = 1; };

  /* ---------- Tracht: welches Haus sieht man mir an? Verkleidungen tragen tr statt g und schützen kaum ---------- */
  const tracht = () => { const a = G.p.eq.a && IT[G.p.eq.a]; return a ? a.tr || a.g || null : null; }, verkleidet = () => { const a = G.p.eq.a && IT[G.p.eq.a]; return a && a.tr || null; };
  Object.assign(IT, {
    gi_rock_wacht: { n: 'Fremder Wappenrock', t: 'a', v: 12, a: 8, i: 'armor', tr: 'wacht', L: col({ foto: 'pal1', fotoT: [.86, .84, .78], top: 0x35655c, skirt: 'tunic', skirtC: 0x2f5a52, sleeve: 0x8b8574, pants: 0x4a443a, boots: 0x3a2c20 }), x: 'Vom Wäscheseil. Er riecht nach Seife, und im Kragen steht ein fremder Name. Wer ihn trägt, geht als Knappe durch, solange keiner genau hinsieht. Schützt kaum.' },
    gi_rock_schilf: { n: 'Geliehenes Söldnerwams', t: 'a', v: 12, a: 8, i: 'armor', tr: 'schilf', L: col({ foto: 'soe1', fotoT: [.90, .86, .80], top: 0x6d6a42, topM: MAT.leather, sleeve: 0x8f8560, pants: 0x4b4634, boots: 0x42321f, skirt: 'tunic', skirtC: 0x5a5736 }), x: 'Von der Leine im Moor. Ein Ärmel ist noch nass. Damit hält man dich für einen Söldner, solange keiner genau hinsieht. Schützt kaum.' },
    gi_rock_lampe: { n: 'Löchrige Kutte', t: 'a', v: 12, a: 8, i: 'armor', tr: 'lampe', L: col({ foto: 'mag1', fotoT: [.86, .82, .76], top: 0x9a7440, skirt: 'robe', skirtC: 0x86632f, sleeve: 0x9a7440, pants: 0x4a4238, boots: 0x4a3626 }), x: 'Vom Haken im Klosterhof, mit sechs Brandlöchern. Damit hält man dich für einen Novizen, solange keiner genau hinsieht. Schützt kaum.' }
  });
  const ROCK = { wacht: 'gi_rock_wacht', schilf: 'gi_rock_schilf', lampe: 'gi_rock_lampe' };
  for (const [g, x, z, l] of [['wacht', 11.6, 66.6, 'Wappenrock von der Wäsche nehmen'], ['schilf', 175.6, 33.4, 'Wams von der Leine nehmen'], ['lampe', -107.4, -72.6, 'Kutte vom Haken nehmen']]) Content.dinge.push(['gi_d_' + g, l, x, z, 1.7, () => G.p.guild !== g && !has(ROCK[g]) && !F('gi_d_' + g + G.day) && G.p.lvl >= 4, () => { const w = zeuge(7); if (w) { sag(w, 'waesche'); UI.toast('Jemand sieht dir zu. Komm wieder, wenn keiner da ist.'); return; } set('gi_d_' + g + G.day); G.p.gest = { a: 'loot', t: .7 }; G.give(ROCK[g]); UI.toast('Zieh ihn an, und man hält dich für einen von ihnen. Bleib nie lange vor jemandem stehen.'); }]);

  /* ---------- Zutritt ---------- */
  const WEHR = { wacht: { schilf: 'Mit dem Söldnerwams kommst du hier nicht hinunter. Zieh es aus, dann ist es nur eine Treppe.', lampe: 'Mit offener Flamme auf der Brust lassen sie dich nicht zwischen das Stroh. Zieh die Robe aus.' }, lampe: { wacht: 'Der Bruder an der Tür schüttelt den Kopf: kein Eisen im Schlafhaus. Zieh die Rüstung aus.', schilf: 'Der Bruder an der Tür schüttelt den Kopf: keine Waffenröcke im Schlafhaus. Zieh die Rüstung aus.' } };
  const freund = g => SPR[g].some(k => st(k) === 1);
  /* warum man gerade nicht hineindarf; leer heißt: herein */
  const sperre = g => {
    if (!G.p || G.p.guild === g || verkleidet() === g) return ''; const t = tracht(), still = nacht() && !zeuge(9); if (t && t !== g && !still) return WEHR[g][t] || 'Hier kommst du so nicht hinein.';
    const tor = typeof Folgen !== 'undefined' ? Folgen.tor(g) : 0; if (tor < 0 && !still) return g === 'lampe' ? 'Der Bruder an der Tür sieht dich an und macht sie wieder zu. Schwester Ilse weiß, wie man das in Ordnung bringt.' : 'Für dich bleibt die Luke zu, hat Gundolf gesagt. Ritter Helge weiß, wie man das in Ordnung bringt.';
    return g === 'lampe' || tor > 0 || offen(g) || freund(g) || F('gi_ein_' + g) || still ? '' : 'Die Unterkunft ist nur für Paladine und für Leute, die es werden wollen. Nachts passt keiner auf, und wer den richtigen Rock trägt, wird nicht gefragt.';
  };
  const einlass = (g, f) => { const s = sperre(g); if (!s) return f(); AU.play('locked'); UI.toast(s); };
  const leise = g => { if (G.p.guild !== g && nacht() && verkleidet() !== g && !offen(g) && !freund(g)) UI.toast('Alles schläft. Du schleichst hinein.'); };
  Content.dinge.push(['gi_zu_wacht', 'Luke zur Unterkunft', 12.1, 120.1, 1.6, () => !!sperre('wacht'), () => einlass('wacht', () => { })], ['gi_zu_lampe', 'An die Tür des Schlafhauses klopfen', -104.9, -66, 1.9, () => !!sperre('lampe'), () => einlass('lampe', () => { })]);

  /* ---------- Verdacht: Wer verkleidet unter Leute geht, die ihren eigenen Rock kennen ---------- */
  let V = 0, warn = 0;
  const erwischt = a => {
    V = warn = 0; const g = verkleidet(), id = G.p.eq.a; sag(a, 'kragen');
    G.flag.gi_ertappt = (G.flag.gi_ertappt || 0) + 1; if (g === 'wacht') G.crime++; AU.play('alarm'); UI.fade(() => { G.take(id); const l = Math.min(G.p.gold, 25); if (l) G.gold(-l); const [x, z] = { wacht: [9, 103], schilf: [141.5, 31.4], lampe: [-109, -40] }[g]; G.zone = G.p.zone = 'world'; G.p.x = x; G.p.z = z; G.p.y = World.ground(x, z, World.height(x, z) + .5); G.p.vy = 0; G.cam.snap = 1; G.jump = 1; UI.toast(`Du bist aufgeflogen. Der Rock ist weg${l ? `, ${l} Gold auch` : ''}, und du stehst wieder draußen.`); });
  };
  const verdacht = dt => {
    const g = verkleidet(); if (!g || g === G.p.guild) { V = warn = 0; return; } const p = G.p; let sieht = null, s = 0;
    for (const a of G.nah) { if (!a.npc || a.npc.g !== g || a.zone !== G.zone || a.foe || /sleep|knock|liegt/.test(a.act)) continue; const d = dist2(a, p); if (d > 7.5 || Math.abs(angDiff(a.yaw + (a.lookY || 0), Math.atan2(p.x - a.x, p.z - a.z))) > 1.25) continue; const q = (1.5 - d * .16) * (nacht() ? .55 : 1) * (p.spd < 2.2 ? .8 : 1.2) * (st(a.k) ? 1.5 : 1); if (q > s) { s = q; sieht = a; } }
    if (!sieht) { V = Math.max(0, V - dt * .55); if (V < 1) warn = 0; return; } V += s * dt; if (V > 3.2 && !warn) { warn = 1; sag(sieht, 'verdacht'); UI.toast(`${sieht.n} mustert dich. Geh weiter, bevor er sicher ist.`); } if (V > 8) erwischt(sieht);
  };

  /* ---------- Fremde Rüstung im Lager der Söldner: Man wird vors Tor gesetzt ---------- */
  let L = 0, LW = 0;
  const lager = dt => {
    const p = G.p, t = tracht(), r = Math.hypot(p.x - 168, p.z - 28); if (t !== 'wacht' || verkleidet() || r > 19 || freund('schilf') || F('gi_ein_schilf') || G.fight) { L = Math.max(0, L - dt); if (!L) LW = 0; return; } L += dt; const w = zeuge(16); if (!w || w.npc.g !== 'schilf') return;
    if (L > 3 && LW < 1) { LW = 1; sag(w, 'blech0'); UI.toast('In dieser Rüstung bist du hier nicht willkommen. Leg sie ab oder beeil dich.'); } if (L > 24 && LW < 2) { LW = 2; sag(w, 'blech1'); }
    if (L > 42) { L = LW = 0; UI.fade(() => { const [x, z] = [140.5, 31.4]; p.x = x; p.z = z; p.y = World.ground(x, z, World.height(x, z) + .5); p.vy = 0; p.yaw = G.cam.yaw = -Math.PI / 2; G.cam.snap = 1; G.jump = 1; UI.toast('Vier Mann haben dich vors Lager getragen. Ohne Rüstung hätten sie dich nicht einmal bemerkt.'); }); }
  };

  /* ---------- Preise: Wer zu wem hält ---------- */
  const NEIGT = { wacht: -1, schilf: 1, lampe: 0 }, HANDEL = { gesa: NEIGT, ansel: NEIGT, hildger: NEIGT, marga: { wacht: 1, schilf: -1, lampe: 0 }, quendel: { wacht: 0, schilf: 1, lampe: -1 }, wendel: { wacht: 1, schilf: -1, lampe: 0 }, aldo: { wacht: 1, schilf: -1, lampe: 0 }, tilda: { wacht: 1, schilf: -1, lampe: 0 }, ragna: { wacht: 1, schilf: -1, lampe: 1 }, ilse: { wacht: 0, schilf: 1, lampe: -1 }, jette: { wacht: -1, schilf: 1, lampe: 0 }, isa: { wacht: -1, schilf: 1, lampe: -1 }, utz: { wacht: -1, schilf: -1, lampe: 1 }, thyra: { wacht: 0, schilf: -1, lampe: 1 }, viola: { wacht: 0, schilf: 1, lampe: -1 }, kilian2: { wacht: 1, schilf: -1, lampe: 0 } };
  const faktor = a => { const t = tracht(), h = a && HANDEL[a.k]; return (t && h && h[t] ? 1 + h[t] * .1 : 1) + (F('gi_zoll') && a && /^(gesa|ansel|hildger|marga|quendel)$/.test(a.k) ? .1 : 0); };
  { const p0 = G.preis; G.preis = (id, verkauf) => { const w = p0(id, verkauf), f = G.talk ? faktor(G.talk) : 1; return f === 1 ? w : Math.max(1, Math.round(w * (verkauf ? 2 - f : f))); }; }
  const amHandel = () => { const s0 = UI.shop; UI.shop = function (a, ...r) { const neu = this.gh !== a.k + tracht(); s0.call(this, a, ...r); const f = faktor(a); if (neu && f !== 1) { this.gh = a.k + tracht(); UI.toast(F('gi_zoll') && f > 1 && !tracht() ? 'Zöllner Marten hat den Marktzoll erhöht. Alles zehn Prozent teurer.' : f < 1 ? `${a.n} mag dein Haus. Alles zehn Prozent günstiger.` : `${a.n} mag dein Haus nicht. Alles zehn Prozent teurer.`); } }; };

  /* ---------- Sätze: Leute sehen, was man trägt. Unter Kameraden zählt der Rang ---------- */
  const SATZ = {
    stadt: { wacht: ['Guten Tag, Herr Paladin. Bei mir ist alles in Ordnung. Schon immer.', 'Endlich eine Streife. Mein Nachbar singt.', 'Wenn du Dieben die Finger brichst: Meine Katze war es nicht.', 'Ein neuer Rock. Der Letzte darin hatte kürzere Arme.', 'Wir zahlen euch. Ich wollte es nur einmal gesagt haben.'], schilf: ['Halt die Taschen zu, da kommt einer aus dem Moor.', 'Ich habe nichts, was sich zu stehlen lohnt. Sag es den anderen.', 'Söldner. Wer hat dich denn hereingelassen?', 'Mein Vetter schuldet euch Geld. Er wohnt nicht mehr hier.', 'Du riechst nach Schilf und Ärger.'], lampe: ['Segne mir schnell das Brot, Bruder. Es ist von gestern.', 'Ein Feuermagier. Stell dich bitte nicht neben das Heu.', 'Könnt ihr machen, dass das Boot weggeht? Nein? Dachte ich mir.', 'Mein Kamin zieht nicht. Du kennst dich doch aus.', 'Licht mit dir. So sagt man doch bei euch?'] },
    land: { wacht: ['Ein Paladin, hier draußen? Hast du dich verlaufen?', 'Wenn du schon da bist: Der Zaun ist auch kaputt.'], schilf: ['Söldner. Ich habe schon gegeben. Freiwillig war es nicht.', 'Bei mir gibt es nur Rüben. Nimm die Rüben.'], lampe: ['Bruder, regnet es morgen? Ihr wisst doch so etwas.', 'Kein Feuer beim Stroh, bitte.'] },
    moor: { wacht: ['Achtung, Blech. Redet über das Wetter.', 'Wer dich im Moor verliert, findet dich am Klappern.', 'Ein Paladin. Vorsicht, die Steuer ist nie weit.'], schilf: ['Einer von uns. Setz dich, der Boden ist fast trocken.', 'Sag Korm, die Reusen sind leer.'], lampe: ['Mach hier kein Feuer. Das Moor brennt länger als du.', 'Ein Magier. Kannst du Wasser weg?'] },
    kueste: { wacht: ['Noch einer mit Kreuz. Die Oberstadt ist voll davon.', 'Herr Paladin, der da hat gedrängelt.'], schilf: ['Rotte. Ich habe nichts gesehen, und es war sehr dunkel.', 'Söldner zahlen vorher.'], lampe: ['Vorsicht mit den Funken, das hier ist Tau.', 'Hochwürden? Hochbrennend? Wie sagt man da?'] },
    wacht: { schilf: ['Hände aus den Taschen, Söldner. Aus deinen und aus meinen.', 'Du bist hier Gast. Gäste gehen irgendwann.', 'Ich merke mir dein Gesicht. Und die Rückseite.'], lampe: ['Bruder. Bete schneller, heute Nacht war wieder etwas am Tor.', 'Keine Flammen innerhalb der Mauer. Auch keine kleinen.'] },
    schilf: { wacht: ['Klapper, klapper. Da kommt das Gesetz.', 'Verkaufst du das Blech, oder musst du es tragen?', 'Pass auf den Schlamm auf. Er nimmt Eisen zuerst.'], lampe: ['Kein Feuer an meinem Bart, Bruder.', 'Betest du für uns oder gegen uns?'] },
    lampe: { wacht: ['Eisen knarrt beim Beten. Zieh es vorher aus.', 'Leiser auftreten, Herr Ritter. Man meditiert.'], schilf: ['Der Opferstock ist leer. Ich sage es nur vorher.', 'Wasch dir die Füße. Das ist keine Höflichkeit, das ist eine Bitte.'] },
  };
  const RANG = {
    wacht: [['Der Neue. Schuhe putzen, dann stehen.', 'He, Knappe! Links ist die Hand mit dem Schild.', 'Mach dir nichts draus. Wir haben alle mal gefroren.'], ['Ritter David. Klingt immer noch komisch.', 'Platz da, der Ritter kommt.', 'Ich habe es immer gesagt. Gut, nicht laut.'], ['Haltung! Der Paladin.', 'Herr Paladin. Der Hof ist gefegt. Fast.', 'Wenn du vorbeigehst, stehen sogar die Hühner gerade.']],
    schilf: [['Na, Grünling, noch trocken?', 'Der Neue darf zuletzt essen. Ist Regel. Eben erfunden.', 'Schlaf nicht auf der linken Seite. Da kommt das Wasser zuerst.'], ['Setz dich, Söldner. Hier ist noch Platz.', 'Der da hat mehr erlebt, als er erzählt. Gut so.', 'Dich hätte ich gern hinter mir. Nicht zu nah.'], ['Hauptmann. Wir haben nichts angestellt. Noch nichts.', 'Ruhe, der Hauptmann denkt. Oder er schläft im Stehen.', 'Wenn du rufst, komme ich. Wenn du flüsterst, komme ich schneller.']],
    lampe: [['Novize, der Eimer steht dort. Man weiß nie.', 'Augenbrauen wachsen nach. Meistens.', 'Licht mit dir. Du musst jetzt dasselbe sagen.'], ['Bruder David. Du riechst schon nach Rauch, sehr schön.', 'Ein Feuermagier mehr. Ich hole den zweiten Eimer.', 'Licht mit dir, Bruder.'], ['Kreismeister. Der Boden ist noch heiß, wo du gestanden hast.', 'Licht mit Euch, Kreismeister. Verzeihung. Mit dir.', 'Ich habe die Kerzen gezählt. Sie sind alle von allein angegangen, als du kamst.']]
  };
  /* Wer darf rufen, und was? Aufgenommen wird je Person und Satz, darum hat jeder nur ein, zwei feste Sätze je Tracht, aus seinem Kürzel errechnet wie bei Klug.satz. RUFER2 sind die Gesprächigen */
  const RUFER = { stadt: 'hildger marga bruno ansel marten quendel nessa buerg1 buerg2 buerg4 gesa falko jobst yrsa tjark irmel kunz till c1 c2 c3 valentin kaethe frieda', land: 'wendel berta joss aldo grete ulf rasmus wiebke hinnerk ambros liese othmar veit bolle ole c4 c5', kueste: 'wido knud knud2 lotte ekkehard mathis doerte utz isa pfennig piet rabenau b1 b2 b5 b6 berit merle liv aurelio', moor: 'ragna brock swantje pitter' };
  const RUFER2 = 'marga marten gesa hildger irmel falko jobst buerg1 buerg2 buerg4 till kaethe rolf dagna osk hedda gp_burga gp_tile gp_ochs tilda schilf1 gs_schmalz gs_hein gs_soenke gs_iven gs_luett ilse albin gm_pankraz gm_eberlein gm_radegund'.split(' ');
  const WOHER = {}; for (const c in RUFER) for (const k of RUFER[c].split(' ')) WOHER[k] = c;
  const kz = (k, salz = 0) => { let h = 11 + salz * 7; for (const c of k) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
  const fest = (k, L, salz = 0) => { if (!L || !L.length) return []; const h = kz(k, salz), i = h % L.length, zwei = L.length > 1 && RUFER2.includes(k); return zwei ? [L[i], L[(i + 1 + (h >>> 9) % (L.length - 1)) % L.length]] : [L[i]]; };
  /* Anführer, Prüfer und Gefangene grüßen nicht im Vorbeigehen */ const KEINGRUSS = /^(isolde|korm|orlin|gp_sievert|gn_jelle2|gs_eike)$/;
  const HAUS = ['wacht', 'schilf', 'lampe'], ist = (k, g) => NPC[k] && NPC[k].g === g, eigene = g => Object.keys(NPC).filter(k => ist(k, g) && !NPC[k].still && !NPC[k].ghost);
  /* was dieser Mensch zu dieser Tracht sagt; art: sonst nichts, ruf, rang0..2, namenlos, kragen, verdacht, blech0, blech1 */
  const satzVon = (k, art, t) => {
    const g = NPC[k] && NPC[k].g, c = HAUS.includes(g) ? g : WOHER[k];
    if (art === 'namenlos') return g === 'lampe' ? fest(k, FREMDSATZ, 3) : []; if (/^(ruf|rang)/.test(art) && KEINGRUSS.test(k)) return []; if (art === 'ruf') return HAUS.includes(g) ? [RUFSATZ[g][kz(k, 4) % RUFSATZ[g].length]] : []; if (/^rang/.test(art)) return HAUS.includes(g) ? fest(k, RANG[g][+art[4]], 5 + +art[4]) : [];
    if (art === 'kragen') return HAUS.includes(g) ? [KRAGEN[g]] : []; if (art === 'verdacht') return HAUS.includes(g) ? [VERDACHT[kz(k, 9) % VERDACHT.length]] : []; if (/^blech/.test(art)) return g === 'schilf' ? [BLECH[+art[5]]] : []; if (art === 'waesche') return WAESCHER.includes(k) ? ['He! Das ist nicht deine Wäsche!'] : [];
    return c && SATZ[c] && SATZ[c][t] && c !== t ? fest(k, SATZ[c][t], HAUS.indexOf(t)) : [];
  };
  const sag = (a, art, t) => { const L = satzVon(a.k, art, t); if (!L.length) return 0; G.say(a, L[Math.random() * L.length | 0]); return 1; };
  const KRAGEN = { wacht: 'Moment. In dem Kragen steht mein Name!', schilf: 'Das ist mein Wams. Der Ärmel ist noch nass!', lampe: 'Das Loch da habe ich selbst hineingebrannt. Das ist meine Kutte!' }, VERDACHT = ['Dich habe ich hier noch nie gesehen.', 'Dreh dich mal um. Woher kenne ich den Rock?', 'Sag mal, wie heißt du noch gleich?'], BLECH = ['Seht mal. Da läuft ein Blecheimer durch unser Lager.', 'Noch einmal sage ich es nicht. Raus mit dem Blech.'], WAESCHER = ['irmel', 'gs_stine', 'gm_eberlein', 'gm_pankraz', 'schilf1', 'c3'];
  /* alles, was gesprochen wird und nicht als fester Text im Gespräch, in G.say oder s.sagt steht: [Kürzel, Satz], „>“ ist David */
  const saetze = () => {
    const R = [], dazu = (k, L) => { for (const s of L || []) R.push(s[0] === '>' ? ['held', s.slice(1)] : [k, s]); };
    for (const k in WOHER) if (NPC[k]) for (const t of HAUS) dazu(k, satzVon(k, 'satz', t));
    for (const g of HAUS) for (const k of eigene(g)) { for (const t of HAUS) dazu(k, satzVon(k, 'satz', t)); for (const a of ['ruf', 'rang0', 'rang1', 'rang2', 'namenlos', 'kragen', 'verdacht', 'blech0', 'blech1']) dazu(k, satzVon(k, a)); }
    for (const k of WAESCHER) if (NPC[k]) dazu(k, satzVon(k, 'waesche')); for (const k in ANREDE) for (const t in ANREDE[k]) dazu(k, ANREDE[k][t]); for (const k in FREMD) dazu(k, FREMD[k]);
    for (const n of ['szenensaetze', 'spielsaetze']) if (Gilden[n]) for (const [k, s] of Gilden[n]()) dazu(k, [s]); return R;
  };
  const kat = a => HAUS.includes(a.npc.g) ? a.npc.g : WOHER[a.k] || null;
  let su = 9; const zul = [];
  const rang3 = () => { const g = G.p.guild, r = rangVon(g); let n = -1; GEM[g].r.forEach((q, i) => { if (i <= r && !q[7]) n++; }); return n; };
  const reden = dt => {
    if ((su -= dt) > 0) return; su = 4; const p = G.p, t = tracht(); if (!t || G.fight || G.talk || Content.rede || VO.cur) return;
    const l = G.nah.filter(a => a.npc && a.arr && a.zone === G.zone && !a.foe && !a.npc.ghost && !a.npc.still && !/sleep|knock|liegt|dead/.test(a.act) && dist2(a, p) < 6.5 && !G.bark.some(b => b.a === a)); if (!l.length || Math.random() > .55) return; const a = pick(l), k = kat(a); if (!k) return;
    let P; if (F('gm_namenlos')) P = satzVon(a.k, 'namenlos'); else if (k === p.guild && t === k && !verkleidet()) P = satzVon(a.k, G.flag.gi_ruf && ist(G.flag.gi_ruf, k) && a.k !== G.flag.gi_ruf && Math.random() < .7 ? 'ruf' : 'rang' + clamp(rang3(), 0, 2)); else if (k !== t) P = satzVon(a.k, 'satz', t); if (!P || !P.length) return; const frei = P.filter(s => !zul.includes(s)); if (!frei.length) return; const s = pick(frei); zul.push(s); if (zul.length > 26) zul.shift(); G.say(a, s); a.barkT = G.t + 40; su = rnd(16, 30);
  };
  /* Eigene Anrede: Wer mich kennt, sagt beim ersten Gespräch in neuer Rüstung etwas dazu. Je Person und Haus einmal */
  const ANREDE = {
    berta: { wacht: ['Ein Paladin auf meinem Hof. Und ich habe dich in der Scheune schlafen lassen.', '>Es war ein gutes Bett.', 'Dann putz dir die Stiefel ab, Herr Knappe.'], schilf: ['Söldner. Ach, David. Ich hatte dich für ehrlich gehalten.', '>Das bin ich noch.', 'Dann bist du dort der Einzige. Pass auf dich auf.'], lampe: ['Eine Kutte! Dann kannst du mir ja sagen, ob die Rüben dieses Jahr etwas werden.', '>Eher nicht.', 'Das hätte mir auch ein Bauer sagen können.'] },
    marga: { wacht: ['Paladine trinken hier wie alle anderen. Sie tun nur danach so, als wäre es Wasser gewesen.'], schilf: ['Aus dem Moor also. Gut. Ihr zahlt wenigstens, auch wenn es selten euer Geld ist.'], lampe: ['Bruder David. Wenn du mir das Bier warm machst, fliegst du raus.'] },
    rolf: { schilf: ['Söldner. Ich muss dich durchlassen, und ich mag es nicht. Beides steht in meinem Dienst.'], lampe: ['Bruder. Wenn heute Nacht wieder etwas gegen das Tor atmet, darf ich dich dann holen?'], wacht: ['Den Rock kenne ich. Willkommen am Tor. Die Füße gewöhnen sich, die Knie nie.'] },
    dagna: { schilf: ['Die Söldner lassen dich also allein in die Stadt. Dann bist du ihr bester Mann oder der, den keiner vermisst.'], lampe: ['Licht mit dir, Bruder. Wir könnten hier eine Lampe mehr brauchen.'], wacht: ['Knappe David. Sieh an. Dann kannst du mich ja morgen früh ablösen.'] },
    marten: { wacht: ['Ein Paladin im Zollhaus. Meine Bücher sind in Ordnung. Welche wolltest du sehen?', '>Es gibt mehrere?', 'Nein.'], schilf: ['Söldner zahlen doppelten Zoll. Einmal fürs Hereinkommen und einmal, weil etwas fehlt, wenn sie gehen.'], lampe: ['Bruder. Das Kloster schuldet mir noch den Zoll auf vier Fässer Lampenöl.'] },
    wendel: { wacht: ['Der Junge, dem ich den Stiefel gelesen habe, trägt jetzt Eisen. Na. Halt den Kopf unten.'], schilf: ['Söldner also. Dann hast du das Loch in der Mauer gefunden. Ich habe nichts gesagt.'], lampe: ['Feuermagier! Dann mach mir doch das Feuer an, das Holz ist nass.'] },
    hildger: { wacht: ['Der Rock sitzt schief. Die Schnalle ist von mir, also liegt es an dir.'], schilf: ['Moorleute bringen mir ihr Eisen rostig und holen es rostig wieder ab.'], lampe: ['Ein Magier an meiner Esse. Finger weg vom Feuer, das ist mein eigenes.'] },
    nessa: { wacht: ['Ach, der Bub mit dem Dietrich trägt jetzt einen Wappenrock. Ich habe dich nie gesehen, Herr Paladin.'], schilf: ['Gut gewählt. Bei den Söldnern sind Schlösser nur Vorschläge.'], lampe: ['Setz dich zu mir, Bruder. Alte Knochen mögen alles, was warm ist.'] },
    quendel: { wacht: ['Paladine kaufen Heiltränke immer erst hinterher.'], schilf: ['Wenn Korm wieder Gift will: Es heißt bei mir Rattenmittel.'], lampe: ['Ein Kollege! Grüß Ilse. Und sag ihr nicht, was du hier riechst.'] },
    ragna: { wacht: ['Eisen im Moor. Das Moor mag Eisen, Kindchen. Es gibt nur nichts zurück.'], schilf: ['Einer von Korms Leuten. Dann kennst du den Weg. Bleib darauf.'], lampe: ['Feuer und Moor. Einer von euch beiden wird staunen.'] },
    aldo: { wacht: ['Du klapperst. Jetzt fange ich heute gar nichts mehr.'], schilf: ['Söldner sind mir lieber als Ritter. Die gehen wenigstens leise.'], lampe: ['Kein Funke in meinem Wald, Bruder. Nicht einer.'] },
    isolde: { schilf: ['Das Moor. Du hättest bei mir stehen können, und du hast dich für das Moor entschieden. Nun gut. Benimm dich in meiner Stadt.'], lampe: ['Ein Magier. Orlin bekommt immer die, die nachdenken. Mir bleiben die anderen.'] },
    osk: { schilf: ['Söldner. Der Hof ist trotzdem offen. Prügel sind neutral.'], lampe: ['In der Kutte willst du kämpfen? Heb wenigstens den Saum hoch.'] },
    hedda: { schilf: ['Ich sehe dich, Söldner. Ich sehe dich jetzt doppelt so oft.'], lampe: ['Bruder. Wenn du nachts etwas leuchten siehst, was nicht ihr seid, sag es mir.'] },
    korm: { wacht: ['Du trägst jetzt ihr Kreuz. Schade. Das Moor hätte dich behalten. Sag, was du willst, und geh, bevor es dunkel wird.'], lampe: ['Ein Magier. Ihr redet mit Feuer, ich rede mit Wasser. Reden wir also kurz.'] },
    tilda: { wacht: ['Ich verkaufe dir Pfeile. Aber wenn ich einen davon im Rücken finde, will ich ihn wiederhaben.'], lampe: ['Bruder, tritt einen Schritt vom Pech weg. Noch einen.'] },
    orlin: { wacht: ['Ein Paladin. Statistisch lebt ihr zwei Jahre länger als Söldner. Ihr merkt es nur nicht.'], schilf: ['Ein Söldner, der bis zu mir hinaufkommt. Zähl bitte die Kerzen, wenn du gehst. Ich habe sie auch gezählt.'] },
    ilse: { wacht: ['Leg das Schwert neben die Tür. Nicht auf den Kräutertisch.'], schilf: ['Die Tränke sind abgezählt. Du natürlich nicht gemeint. Doch, du.'] },
    albin: { wacht: ['Ist die Rüstung schwer? Ich darf nur Lampen tragen.'], schilf: ['Stimmt es, dass ihr im Stehen schlaft? Wie die Reiher?'] }
  };
  const anrede = a => { if (a.k === G.flag.gi_ruf) G.flag.gi_ruf = 0; const t = tracht(), l = t && ANREDE[a.k] && ANREDE[a.k][t], m = 'gi_ar_' + a.k + '_' + t; if (!l || G.flag[m] || !G.flag['m_' + a.k] || verkleidet()) return null; G.flag[m] = 1; return l; };
  /* ---------- Der verbrannte Name: Solange gm_namenlos gilt, kennt David im Tal niemand mehr ---------- */
  const FREMD = {
    gm_pankraz: ['Wer steht da in meiner Küche? RAUS! … Ach so. Hunger? Dann setz dich. Aber wer bist du?', '>David.', 'Nie gehört! Iss trotzdem!'],
    gm_radegund: ['Du bist verletzt? Nein? Warum trägst du eine von unseren Kutten?', '>Weil ich hier wohne.', 'Kopfverletzung also. Setz dich. Nicht da. Das ist das Bett von … von niemandem.'],
    gm_eberlein: ['Oh! Besuch! Ich lasse gleich etwas fallen, wenn ich mich aufrege. … Da. Entschuldigung. Wer seid Ihr?'],
    gm_notker: ['Ich … kenne dich nicht. … Aber das … geht uns hier allen so.'],
    ilse: ['Leise. Der Magister denkt. … Bist du ein Pilger? Pilger warten bitte draußen.'],
    fenn: ['Die Flamme mit dir, Fremder! Ich empfange hier die Neuen. Bist du ein Neuer?', '>Du kennst mich.', 'Das sagen sie alle. Hier ist mir jeder recht, der kurz mit mir stehen bleibt.'],
    marga: ['Was darf es sein, Fremder?', '>Ich bin es. David.', 'Freut mich. Bier kostet dasselbe, ob ich dich kenne oder nicht.']
  };
  const FREMDSATZ = ['Wer ist das denn?', 'Kennst du den? Ich nicht.', 'Ein Neuer. Er tut so, als wäre er von hier.', 'Der hat mich eben gegrüßt. Mit meinem Namen!'];
  const amNamen = () => {
    const w0 = UI.who, t1 = UI.topics; UI.who = function (a, me) { w0.call(this, a, me); if (me && F('gm_namenlos')) { $('tn').textContent = 'Niemand'; $('ts').textContent = ''; this.wk = null; } };
    UI.topics = function (a) { const n = a && a.npc; if (!F('gm_namenlos') || !n || n.g !== 'lampe' || a.k === 'gm_siegbert') return t1.call(this, a); const L = n.top; n.top = L.filter(x => /^gm_v_/.test(x.id || '')); try { return t1.call(this, a); } finally { n.top = L; } };
  };
  const amReden = () => { const t0 = UI.talk; UI.talk = function (a) { const S = G.flag.gi_stumm; if (S && S.k === a.k) { if (G.day < S.bis) { return UI.toast(`${a.n} redet gerade nicht mit dir. ${S.bis - G.day > 1 ? 'Übermorgen' : 'Morgen'} wieder.`); } delete G.flag.gi_stumm; } if (F('gm_namenlos') && FREMD[a.k] && a.act !== 'sleep') { t0.call(this, a); if (G.talk === a) this.lines(a, FREMD[a.k], () => this.topics(a)); return; } const k = a.npc && G.flag['m_' + a.k], schlaeft = a.act === 'sleep'; t0.call(this, a); if (!k || schlaeft || G.talk !== a) return; const l = anrede(a); if (l) this.lines(a, l, () => this.topics(a)); }; };

  /* ---------- Wege: Wer drinnen wohnt und draußen zu tun hat, geht durch die Tür ---------- */
  const zoneVon = s => s && !s[1] && s[2] > 500 ? zoneBei(s[2]) : 'world', TOR = { gi_quartier: { w: [Haeuser.O.kaserne[0], Haeuser.O.kaserne[1] - .4], i: [5903.6, 8] }, gi_schlafhaus: { w: [-105.8, -65.8], i: [5947.6, 8] } };
  const LEUTE = [];
  /* neue Leute anmelden: o = { g, wp, bow, alt, tool, still … } */
  const leute = P => { for (const k in P) { const n = NPC[k]; if (!n) { console.warn('Gilden: fehlt', k); continue; } Object.assign(n, P[k]); LEUTE.push(k); const fest = Object.getOwnPropertyDescriptor(n, 'zone'); if (!fest || !fest.get) Object.defineProperty(n, 'zone', { configurable: true, enumerable: true, get() { const z = zoneVon(slotOf(this)); return z === 'world' ? undefined : z; }, set() { } }); } };
  const setzUm = () => { for (const k of LEUTE) { const a = G.npc[k]; if (!a) continue; const n = a.npc, weg = n.off && n.off(), z = weg ? 'x' : n.zone || 'world'; if (a.zone === z) { a.tuer = null; continue; } const nah = a.zone === G.zone && !weg && a.zone !== 'x' && G.mode === 'play' && dist2(a, G.p) < 42; if (!nah || G.szene) { umziehen(a, z); continue; } const T0 = TOR[a.zone] || TOR[z]; if (!T0) { umziehen(a, z); continue; } const q = a.zone === 'world' ? T0.w : T0.i; if (!a.tuer) a.tuer = { t: 0, z }; a.tuer.t += .3; if (Math.hypot(a.x - q[0], a.z - q[1]) < 1.0 || a.tuer.t > 26) { umziehen(a, z, 1); continue; } if (!a.spot || a.spot.x !== q[0]) { a.spot = { x: q[0], z: q[1], y: a.zone === 'world' ? null : 0, act: 'idle', yaw: 0 }; a.arr = 0; a.path = null; } } };
  const umziehen = (a, z, tuer) => { const T0 = tuer && (TOR[z] || TOR[a.zone]), von = a.zone; a.zone = z; a.tuer = null; a.slot = null; a.path = null; if (z === 'x') return; const s = slotOf(a.npc), o = spotOf(s); a.slot = s; a.spot = o; a.st = 'routine'; if (T0 && z === G.zone) { const q = z === 'world' ? T0.w : T0.i; a.x = q[0]; a.z = q[1]; a.y = z === 'world' ? World.ground(q[0], q[1], World.height(...q) + .4) : 0; a.arr = 0; } else { a.x = o.x; a.z = o.z; a.y = o.y ?? (z === 'world' ? World.height(o.x, o.z) : 0); a.yaw = o.yaw; a.arr = 1; } void von; };
  { const pl = Content.plaene; Content.plaene = () => { const alt = {}; for (const k of LEUTE) if (G.npc[k]) alt[k] = G.npc[k].zone; pl(); for (const k in alt) G.npc[k].zone = alt[k]; setzUm(); }; }

  /* ---------- Eintritt ---------- */
  const start = () => { G.flag.gi_neu = 1; };
  const nachholen = () => { if (G.flag.gi_neu) return; for (const g in SPR) if (G.flag['ok_' + g] || G.p.guild === g) G.flag['gi_alt_' + g] = 1; if (G.p.guild) G.flag.gi_tag = G.flag.gi_tag ?? G.day - 2; G.flag.gi_neu = 1; };
  { const i0 = Content.install; Content.install = () => { i0(); amHandel(); amReden(); amNamen(); const r0 = G.restore, f0 = G.fresh; G.restore = s => { const r = r0(s); nachholen(); geber(); return r; }; G.fresh = (...a) => { const r = f0(...a); start(); geber(); return r; }; }; }
  /* Gildenaufträge stehen nur bei den eigenen Leuten unter „Angebote“ */
  const GEBER = {}, geber = () => { for (const g in GEBER) for (const [q, k] of GEBER[g]) if (QI[q]) QI[q][3] = G.p && G.p.guild === g ? k : null; };
  { const j0 = G.join; G.join = function (g) { const alt = G.p.look, hafen = G.p.z > 304; j0.call(G, g); G.flag.gi_tag = G.day; G.flag.gi_rein = 1; geber(); if (Gilden.eintritt) Gilden.eintritt(g, alt, hafen); }; }

  /* ---------- Takt ---------- */
  let u = 0, gG = 0; { const t0 = Content.tick; Content.tick = dt => { t0(dt); if (!G.p || G.mode !== 'play') return; u += dt; if (u < .3) return; const d = u; u = 0; /* ein Stand aus dem Hochland lädt nach und nach: dann hier nachholen */ if (!G.flag.gi_neu) nachholen(); if (gG !== G.p.guild) { gG = G.p.guild; geber(); } for (const k of ['gp_leiche', 'gs_leiche']) if (G.npc[k]) G.npc[k].stumm = 1; verdacht(d); if (G.zone === 'world') lager(d); reden(d); for (const f of Gilden.T) f(d); }; }
  return { saetze, satzVon, sag, SPR, RUF, WO, st, stimme, zahl, darf, schein, wahl, notiz, nacht, tage, zeuge, fern, fernVon, ruft, tracht, verkleidet, ROCK, einlass, sperre, leise, freund, faktor, HANDEL, SATZ, RANG, ANREDE, leute, LEUTE, umziehen, TOR, GEBER, geber, rang3, T: [], nachholen, get V() { return V; } };
})();
