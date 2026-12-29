'use strict';
/* Startwort: Statt eines langen Spielstand-Codes tippt man unter »Spielstände« ein Wort ein und steht kurz vor einer Quest, mit passender Figur. Eigene Spielstände bleiben unberührt, der neue Stand legt sich in den ersten freien Platz.
   KESSLER (Anfang), KESSLER 2 (der erste Abend), KESSLER 3 (die zweite Nacht), KESSLER 4 (danach). Lädt nach laune.js und kessler2.js. */
const Startwort = {
  KAP: [
    ['Von Anfang an', 'Karrow, vormittags. Drei Leute haben dir vom Kesslerhof erzählt. Jetzt fehlt der Hausierer Jost.', () => { Startwort.basis(6, 10.4); const a = G.npc.marga; Startwort.hin(-8.5, 84, 2.4); void a; }],
    ['Der erste Abend', 'Vor dem Hof, am späten Nachmittag. Irmhild hat dich zum Essen eingeladen.', () => { Startwort.basis(6, 16.6); Startwort.auftrag('kes_kessel', 'Der Hausierer Jost ist nicht vom Kesslerhof zurückgekommen. Irmhild sagt, ich soll am Abend wiederkommen, wenn alle am Tisch sitzen. Vor dem Haus steht eine Bank.'); set('kes_da'); Startwort.hin(...toW(Kessler.HAUS, 1.5, 11), 0, toW(Kessler.HAUS, -1.2, 5)); }],
    ['Die zweite Nacht', 'Marthe hat dir geraten, nachts das Haushaltsbuch in der Räucherkammer zu lesen.', () => { Startwort.basis(8, 22.2); Startwort.bis('nacht'); Startwort.hin(Kessler.RAUCH[0] - 8, Kessler.RAUCH[1] - 6, 0, Kessler.RAUCH); }],
    ['Danach', 'Zwei Tage, nachdem alles vorbei ist.', () => { Startwort.basis(12, 9.5); Startwort.bis('danach'); Startwort.hin(...toW(Kessler.HAUS, 1.5, 12), 0, toW(Kessler.HAUS, 0, 0)); }]
  ],
  auftrag(id, s) { G.quests[id] = { log: [s], d: G.day }; G.flag['q_' + id] = 1; }, fertig(id, s) { G.quests[id] = { log: [s], done: 1, d: G.day }; G.flag['q_' + id] = 1; },
  basis(tag, zeit) {
    G.fresh(); G.mode = 'play'; begin(); G.mode = 'play'; const p = G.p, f = G.flag; for (const k of ['fr_an', 'ez_an', 'lu_an', 'kr_an', 'lo_an', 'anf', 'anf_da', 'anf_ende', 'anf_stiel', 'anf_tot', 'ker', 'ker_raus', 'ker_ko', 'ker_strick', 'ker_zelle', 'ker_schl', 'ker_kil', 'anf_schuh', 'tipx', 'main_x']) f[k] = 1; f.ln_tag = 999; for (const q of ['ratten', 'brief', 'opfer']) this.fertig(q, 'Erledigt.');
    G.day = tag; G.time = zeit; G.rain = 0; G.cloud = .3; Object.assign(p, { lvl: 6, str: 34, dex: 26, hpMax: 170, hp: 170, mpMax: 40, mp: 40, lp: 0 }); G.zone = p.zone = 'world'; p.inv = {}; for (const [k, n] of [['kurz', 1], ['leder', 1], ['heil', 6], ['brot', 4], ['dietrich', 3], ['bogen', 1], ['pfeil', 25]]) if (IT[k]) G.give(k, n, 1); try { G.equip('kurz'); G.equip('leder'); G.equip('bogen'); } catch (e) { } G.gold(60, 1);
    for (const k of ['kes_h1', 'kes_h2', 'kes_h4', 'kes_ruf']) f[k] = 1; f.kes_rt = 3; f.m_marga = 1; G.dress && G.dress(); Content.plaene(); G.settle(true);
  },
  bis(wo) {
    const f = G.flag, an = (...L) => { for (const k of L) f[k] = 1; }; an('kes_da', 'kes_teller', 'kes_tisch', 'kes_wartet', 'kes_gegessen', 'kes_spaeter', 'kes_k1', 'kes_k2', 'kes_m', 'kes_marthe', 'kes_frage', 'kes_antw', 'kes_rauch', 'm_kes_irmhild', 'm_kes_harder', 'm_kes_marthe'); f.kes_tisch_t = (G.day - 2) * 24;
    this.fertig('kes_kessel', 'Irmhild schickt mich zu Josts Karren im Dämmerholz.'); this.fertig('kes_karren', 'Der Köhler ist unschuldig. Er versteckt Marthe, die vom Hof entkommen ist.'); if (wo === 'nacht') { this.auftrag('kes_tafel', 'In der Räucherkammer des Kesslerhofs hängt Irmhilds Haushaltsbuch. Ich soll nachts hingehen, wenn alle am Tisch sitzen.'); return; }
    this.fertig('kes_tafel', 'Das Haushaltsbuch nennt vierunddreißig Gäste. Der letzte Eintrag bin ich.'); this.fertig('kes_gebet', 'Sie haben mich an den Tisch gebunden. Ennlin hat mich losgeschnitten und in den Keller geschickt.'); an('kes_b', 'kes_gebet2', 'kes_unten', 'kes_falltuer', 'kes_schlag'); if (wo === 'keller') { an('kes_riegel'); this.auftrag('kes_gast', 'Ich liege im Keller unter dem Hof. Die Leiter ist weg, und Irmhild sitzt auf der Klappe. Ennlin sagt, hier unten liegt einer, der seit acht Jahren gefragt werden will.'); return; }
    an('kes_gefallen', 'kes_kt', 'kes_g1f', 'kes_g2f', 'kes_klopf', 'kes_messerwarm', 'kes_sohn', 'kes_oben', 'kes_mahl2'); this.fertig('kes_gast', 'Der Gast ist Leonhard Kessler.'); this.fertig('kes_mahl', 'Der Kesslerhof ist still.'); f.kes_ende = G.day - 2;
  },
  hin(x, z, yaw = 0, zu) { const p = G.p; G.zone = p.zone = 'world'; Object.assign(p, { x, z, y: World.ground(x, z, World.height(x, z) + .6), vx: 0, vz: 0, act: 'idle' }); World.resolve && World.resolve(p, p.r, p.y); p.yaw = zu ? Math.atan2(zu[0] - x, zu[1] - z) : yaw; G.cam.yaw = p.yaw; G.cam.snap = 1; G.jump = 1; G.nT = -9; Content.plaene(); G.settle(true); if (Kessler.stand) Kessler.stand(); G.save(); },
  WORT: { kessler: 'KAP', kesslers: 'KAP', kesslerhof: 'KAP' },
  stand(t) { const w = /^\s*([a-zäöü]+)[\s.]*(\d?)\s*$/i.exec(t || ''), K = w && this[this.WORT[w[1].toLowerCase()]]; if (!K) return null; const k = K[clamp((+w[2] || 1) - 1, 0, K.length - 1)], s0 = G.save, q0 = G.quest; G.save = () => false; try { if (Szene.an) Szene.weg(); k[2](); G.mode = 'play'; const s = JSON.parse(JSON.stringify(G.pack())); s.when = Date.now(); return s; } finally { G.save = s0; G.quest = q0; } }
};
{ const u0 = G.unpack; G.unpack = t => Startwort.stand(t) || u0(t); }
