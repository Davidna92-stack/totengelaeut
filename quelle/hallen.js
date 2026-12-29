'use strict';
/* Die Hallen: Rahmen der letzten Welt (Land 2, hochland.js). Hinein nur über Hallen.betreten(), hinaus gar nicht. Lädt nach streichen.js und vor hallenherren.js und den Gebieten (qstha1.js bis qstha10.js).

   SCHNITTSTELLE, auf die sich Gebiete und Kämpfe verlassen
     Hallen.N[n]            { n, name, wer, herr (Kürzel in MON: ha1_herr bis ha10_herr), stueck, ding (ha_stueck1 …), ort: [x, z], tor: [x, z] zum nächsten Gebiet, stufe }
     Hallen.gebiet()        1 bis 10, oder 0 außerhalb. Verliese: DUN.kuerzel.ha = n eintragen, dann zählt es zum Gebiet
     Hallen.offen(n)        darf David dorthin?      Hallen.drin()  ist er in den Hallen?
     Hallen.kampf(n)        stellt den Herrn an seinen Ort und beginnt. Gibt die Figur zurück. Mit .kampfOrt[n] = { x, z, zone } kämpft er woanders
     Hallen.sieg(n, 't'|'g')  alles danach: Merker, Lager, Tor, Tagebuch, Speichern. Stirbt der Herr im Kampf, ruft der Rahmen das von selbst
     Hallen.gibZurueck(n)   hat David das Stück (has('ha_stueck' + n)), endet es ohne Kampf
     Hallen.lager           Kürzel der Leute am Südtor (hal_…).   Hallen.dazu(n, kuerzel) holt jemanden aus Gebiet n dorthin.   Hallen.imLager(kuerzel)
     Hallen.zoll(n, 'e'|'f'|'l', wer)  Blutzoll am Tor von Gebiet n bezahlt: eigenes, der Feinde, eines Freundes
     Hallen.wenn.betreten / gebiet / sieg / zoll .push(f)   f läuft danach: gebiet(n), sieg(n, wie), zoll(n, art, wer)
   MERKER: ha_da betreten · ha_h1 bis ha_h10 = 't' getötet, 'g' zurückgegeben · ha_z1 bis ha_z9 = 'e', 'f', 'l' · ha_zf1 bis ha_zf9 = wer gegeben hat */
const Hallen = {
  N: [null,
    { name: 'Vorland', wer: 'Tilo, der Wache', stueck: 'Schlaf', ding: 'Ein Kinderlied', ort: [-92, 1950], tor: [-9, 2030] },
    { name: 'Hohenwacht', wer: 'Frau Aurelie', w: 1, stueck: 'Gesicht', ding: 'Aurelies Gesicht', ort: [84, 2122], tor: [-122, 2212] },
    { name: 'Hohler Wald', wer: 'Ritter Falk', stueck: 'Schatten', ding: 'Falks Schatten', ort: [-140, 2340], tor: [-6, 2212] },
    { name: 'Königsfelder', wer: 'König Harlan', stueck: 'Herz', ding: 'Harlans Herz', ort: [120, 2292], tor: [-20, 2444] },
    { name: 'Klosterberg', wer: 'Chormeister Valerian', stueck: 'Stimme', ding: 'Valerians Stimme', ort: [-150, 2502], tor: [-7, 2441] },
    { name: 'Blutmoor', wer: 'Herzogin Violenta', w: 1, stueck: 'Blut', ding: 'Violentas Blut', ort: [172, 2622], tor: [27, 2650] },
    { name: 'Der Stieg', wer: 'Lotse Enno', stueck: 'Atem', ding: 'Ennos Atem', ort: [32, 2772], tor: [55, 2892] },
    { name: 'Eisenrode', wer: 'Der Koloss Barnabas', stueck: 'Hände', ding: 'Barnabas\u2019 Hände', ort: [60, 3032], tor: [44, 3066] },
    { name: 'Frostmark', wer: 'Archivar Leander', stueck: 'Erinnerung', ding: 'Leanders Erinnerung', ort: [122, 3262], tor: [2, 3440] },
    { name: 'Die Stumme Krone', wer: 'Der Namenlose', stueck: 'Name', ding: 'Ein Name', ort: [0, 3640], tor: [0, 3662] }
  ].map((h, n) => h && { n, herr: `ha${n}_herr`, stufe: 21 + n, ...h }),
  wenn: { betreten: [], gebiet: [], sieg: [], zoll: [] }, kampfOrt: {}, LAGER: [-17, 1888],
  ruf(w, ...a) { for (const f of this.wenn[w]) try { f(...a); } catch (e) { console.error('Hallen.wenn.' + w, e); } },

  /* ---------- Wo ist David? ---------- */
  von(x, z) { return z <= LAND2 ? 0 : z <= 2030 ? 1 : z <= 2212 ? 2 : z <= 2432 && x <= -46 ? 3 : z <= 2440 || z < 2449.8 && x > -20 && x < -12.2 ? 4 : /* der Hof vor dem vierten Tor */ z <= 2650 ? x <= -20 ? 5 : 6 : z <= 2892 ? 7 : z <= 3066 ? 8 : z <= 3440 ? 9 : 10; },
  gebiet() { const p = G.p; return !p || !F('ha_da') ? 0 : G.zone === 'world' ? this.von(p.x, p.z) : (DUN[G.zone] || {}).ha || 0; },
  drin() { return !!F('ha_da') && landVon() === 2; },
  offen(n) { return n >= 1 && n <= 10 && !!F('ha_da') && (n === 1 || !!G.flag['ha_z' + (n - 1)]); },
  fertig(n) { return G.flag['ha_h' + n] || ''; },
  /* wie viele Herren getötet, wie viele Stücke zurückgegeben */
  zahl(w) { let s = 0; for (let n = 1; n <= 10; n++) if (w ? this.fertig(n) === w : this.fertig(n)) s++; return s; },

  /* ---------- Hinein ---------- */
  betreten(dann) {
    const neu = !F('ha_da'); set('ha_da');
    if (neu) { G.flag.ha_tag = G.day; G.quest('ha_weg', 'Das Boot ist fort, das Tor ist zu. Ich bin in den Hallen. Am Südtor brennt ein Feuer, und die Leute daran wissen, dass sie tot sind. Zehn Herren stehen zwischen mir und dem, der mich hierhaben will.'); }
    Content.plaene(); G.reise(0, 1868, 0, () => { if (neu) this.ruf('betreten'); UI.place('Die Hallen'); dann && dann(); });
  },

  /* ---------- Der Herr eines Gebiets ---------- */
  figur(n) { return G.actors.find(a => a.id === 'ha.h' + n && a.hp > 0) || null; },
  kampf(n) {
    const h = this.N[n]; if (!h || this.fertig(n)) return null; let a = this.figur(n);
    if (!a) { const o = this.kampfOrt[n] || {}, id = 'ha.h' + n; delete G.gone[id]; a = makeMon(h.herr, o.x ?? h.ort[0], o.z ?? h.ort[1], id, h.herr, o.zone || 'world'); if (a.zone === 'world') a.y = World.ground(a.x, a.z, World.height(a.x, a.z) + .6); G.actors.push(a); }
    a.yaw = Math.atan2(G.p.x - a.x, G.p.z - a.z); a.st = 'chase'; a.aggro = 1; a.drawn = a.weapon ? 1 : 0; return a;
  },
  sieg(n, wie = 't') {
    const h = this.N[n], k = 'ha_h' + n; if (!h || G.flag[k]) return false; G.flag[k] = wie === 'g' ? 'g' : 't';
    if (wie === 'g') { const a = this.figur(n); if (a) { a.zone = 'x'; G.gone[a.id] = a.k; G.actors = G.actors.filter(q => q !== a); G.focus = null; } }
    const er = h.w ? 'sie' : 'er'; G.note('ha_weg', (wie === 'g' ? `${h.wer} hat zurück, was ${er} verkauft hat: ${h.stueck}. Einen Augenblick lang war ${er} wieder ein Mensch. Dann durfte ${er} sterben.` : `${h.wer} ist besiegt. Was ${er} verkauft hatte, hat jetzt Hades: ${h.stueck}.`) + (n < 10 ? ' Das Tor zum nächsten Gebiet wartet auf seinen Zoll.' : ''));
    this.wachsen(n); this.ruf('sieg', n, G.flag[k]); Content.plaene(); G.save(); return true;
  },
  hatStueck(n) { return has('ha_stueck' + n); },
  gibZurueck(n) { if (this.fertig(n) || !this.hatStueck(n)) return false; G.take('ha_stueck' + n); return this.sieg(n, 'g'); },

  /* ---------- Blutzoll: e eigenes, f das der Feinde, l das eines Freundes ---------- */
  bereit(n) { return n >= 1 && n <= 9 && !!this.fertig(n) && !G.flag['ha_z' + n]; },
  zoll(n, art, wer) { if (!this.bereit(n) || !'efl'.includes(art)) return false; G.flag['ha_z' + n] = art; if (wer) G.flag['ha_zf' + n] = wer; this.ruf('zoll', n, art, wer); G.save(); return true; },

  /* ---------- Lager am Südtor ---------- */
  lager: ['hal_kampf', 'hal_bogen', 'hal_magie', 'hal_schmied', 'hal_handel', 'hal_heil', 'hal_f1', 'hal_f2', 'hal_f3'],
  imLager(k) { return this.lager.includes(k) || !!(G.flag.ha_dazu && G.flag.ha_dazu[k]); },
  leute() { return [...this.lager, ...Object.keys(G.flag.ha_dazu || {})]; },
  platz(i) { const w = i * 2.4 + .7, r = 6.5 + (i % 3) * 1.9; return [this.LAGER[0] + Math.sin(w) * r, this.LAGER[1] + Math.cos(w) * r, w + Math.PI]; },
  dazu(n, k) { const D = G.flag.ha_dazu || (G.flag.ha_dazu = {}); if (!NPC[k] || D[k]) return false; D[k] = { n, i: Object.keys(D).length }; this.einziehen(); Content.plaene(); return true; },
  /* wer ins Lager gehört, bekommt dort seinen Platz. Läuft nach dem Holen und nach jedem Laden */
  einziehen() { for (const k in G.flag.ha_dazu || {}) { const N = NPC[k]; if (!N || N.haLager) continue; N.haLager = 1; const [x, z, w] = this.platz(G.flag.ha_dazu[k].i), P = [[7, null, x, z, ['idle', 'fold', 'work'][G.flag.ha_dazu[k].i % 3], w], [20, null, x, z, 'ground', w]]; (N.alt = N.alt || []).unshift([() => !!(G.flag.ha_dazu && G.flag.ha_dazu[k]), P]); const o = N.off; if (o) N.off = () => !(G.flag.ha_dazu && G.flag.ha_dazu[k]) && o(); } },
  wachsen() { G.flag.ha_heer = this.zahl(); }, /* hallenwelt.js baut das Lager danach aus: 3, 6 und 9 Herren */

  /* ---------- Der gemalte Himmel: steht still, ist nie schwarz. Farben je Gebiet, dazwischen fließen sie ineinander ---------- */
  himmel: {
    F: [null,
      { zen: [.22, .25, .33], hor: [.74, .62, .48], sonne: [2.7, 2.2, 1.6], riss: [1.0, .62, .30], fog: .0044 }, { zen: [.27, .23, .31], hor: [.80, .64, .62], sonne: [2.7, 2.1, 1.8], riss: [1.0, .66, .52], fog: .0044 },
      { zen: [.36, .39, .40], hor: [.68, .72, .70], sonne: [.9, .92, .88], riss: [.95, .85, .62], fog: .0062 }, { zen: [.29, .19, .15], hor: [.90, .52, .30], sonne: [2.9, 1.7, 1.0], riss: [1.0, .45, .18], fog: .0052 },
      { zen: [.25, .21, .35], hor: [.78, .68, .60], sonne: [2.6, 2.2, 1.7], riss: [1.0, .78, .40], fog: .0046 }, { zen: [.27, .10, .10], hor: [.80, .36, .28], sonne: [2.4, 1.3, 1.0], riss: [1.0, .30, .16], fog: .0060 },
      { zen: [.16, .26, .42], hor: [.82, .86, .90], sonne: [2.9, 2.8, 2.6], riss: [1.0, .86, .60], fog: .0050 }, { zen: [.22, .16, .14], hor: [.88, .50, .25], sonne: [2.7, 1.6, .9], riss: [1.0, .42, .10], fog: .0056 },
      { zen: [.14, .26, .36], hor: [.72, .85, .92], sonne: [2.4, 2.6, 2.8], riss: [.90, .84, .66], fog: .0054 }, { zen: [.24, .20, .28], hor: [.84, .76, .74], sonne: [2.6, 2.2, 2.1], riss: [1.0, .70, .56], fog: .0046 }],
    j: null, an() { return G.zone === 'world' && !!G.p && G.p.z > LAND2 && !!F('ha_da'); },
    tick(dt) { if (!this.an()) { this.j = null; return; } const Z = this.F[Hallen.gebiet() || 1]; /* nach einem Sprung (Tor, Laden) gleich das richtige Licht, sonst blendet der Schnee sechs Sekunden lang */ if (this.lz !== undefined && Math.abs(G.p.z - this.lz) > 60) this.j = null; this.lz = G.p.z; const j = this.j; if (!j) { this.j = { zen: [...Z.zen], hor: [...Z.hor], sonne: [...Z.sonne], riss: [...Z.riss], fog: Z.fog }; return; } const k = 1 - Math.exp(-dt * .5); for (const q of ['zen', 'hor', 'sonne', 'riss']) for (let i = 0; i < 3; i++) j[q][i] += (Z[q][i] - j[q][i]) * k; j.fog += (Z.fog - j.fog) * k; },
    setz(o) { const j = this.j; if (!j) return o; o.zen = [...j.zen]; o.hor = [...j.hor]; o.sunCol = [...j.sonne]; o.ambU = j.zen.map((v, i) => .20 + v * .5 + j.hor[i] * .18); o.ambD = j.hor.map(v => .07 + v * .16); const l = Math.hypot(.42, .62, .48); o.sunDir = [.42 / l, .62 / l, .48 / l]; o.night = 0; o.nightK = 0; o.mist = .25; o.exp = 1; o.fog = j.fog * (o.fog > .02 ? 2 : 1); o.lut = ['day', 'dusk', .35]; return o; }
  }
};
{ const s0 = skyAt; skyAt = function () { const o = s0(); return Hallen.himmel.an() ? Hallen.himmel.setz(o) : o; }; }

/* ---------- Tagebuch, Stücke, Kartenstufen ---------- */
Object.assign(QUEST, { ha_weg: { n: 'Die Hallen', main: 1 } }); QI.ha_weg = [0, 22, 'Die Hallen', null]; if (typeof QR === 'object') QR.ha_weg = 4;
for (let n = 1; n <= 10; n++) { const h = Hallen.N[n]; h.dingN = h.ding; h.ding = 'ha_stueck' + n; if (!IT[h.ding]) IT[h.ding] = { n: h.dingN, t: 'q', v: 0, i: ['scroll', 'face', 'eye', 'stone', 'bell', 'potion', 'potion', 'claw', 'book', 'scroll'][n - 1], c: '#d8b48a', x: `Das hat ${h.wer} verkauft: ${h.stueck}.` }; }
for (const g of GEBIET) { const n = { 'Vorland': 1, 'Hohenwacht und Umland': 2, 'Hohler Wald': 3, 'Königsfelder': 4, 'Klosterberg': 5, 'Blutmoor': 6, 'Der Stieg': 7, 'Eisenrode': 8, 'Frostmark': 9, 'Die Stumme Krone': 10 }[g[0]]; if (n) { g[1] = 21 + n; g[2] = 22 + n; } }

/* ---------- Die zehn Herren: Platzhalter, bis hallenherren.js echte Körper und Angriffe bringt ---------- */
for (let n = 1; n <= 10; n++) { const h = Hallen.N[n]; if (!MON[h.herr]) MON[h.herr] = { n: h.wer, lvl: h.stufe + 1, rig: 'human', hp: 2300 + n * 190, at: 134 + n * 5, ar: 48 + n * 3, sp: 4.3, xp: 1300 + n * 160, si: 22, re: 2.9, rad: .55, dur: 1.05, wp: 'zweih', hum: 1, boss: 1, land: 2, platzhalter: 1, look: LK({ skin: SKIN[n % 3], hair: 0x2a2420, top: [0x5a5464, 0x6a3a4a, 0xb8b4a8, 0x5a2a1c, 0x3a3450, 0x6a1c1c, 0x4a4236, 0x3c2c22, 0x8a8468, 0x5c5a58][n - 1], topM: MAT.leather, skirt: 'tunic', skirtC: 0x2a2224, scale: n === 8 || n === 10 ? 1.45 : 1.12 }), loot: {}, gold: 0, snd: 'roar' }; }

/* ---------- Die Leute am Südtor: Tote, die es begriffen haben ---------- */
FLATS.push([-17, 1888, 13, 9.3, 12]);
{ const [X, Z] = Hallen.LAGER, wo = (x, z, act, w, nacht = 'ground') => [[7, null, X + x, Z + z, act, w], [20, null, X + x * .55, Z + z * .55, nacht, w]], mensch = (n, look, day, o) => ({ n, hp: 220, at: 60, land: 2, off: () => !F('ha_da'), look: LK(look), day, bark: [], hi: [], top: [], ...o });
  Object.assign(NPC, {
    hal_kampf: mensch('Fechtmeister Ortwin', { skin: SKIN[1], hair: 0x8a867e, beard: 0x8a867e, top: 0x4a4038, topM: MAT.leather, skirt: 'tunic', skirtC: 0x3a3028, paul: 0x7a766e }, wo(-8.5, -4, 'fold', .9), { wp: 'zweih', hi: ['Du atmest noch. Das hört man hier von weitem.', '>Und du?', 'Schon lange nicht mehr.'], top: [t('Zeig mir, wie man hier kämpft.', ['>Zeig mir, wie man hier kämpft.', 'Härter. Wer schon tot ist, hat keine Angst um seine Finger.'], { id: 'teach', k: 1, teach: ['str', 'mel', 'zwei'], lim: { str: 200, mel: 100, zwei: 100 } })] }),
    hal_bogen: mensch('Schütze Gero', { skin: SKIN[0], hair: 0x5a4028, top: 0x4c5638, sleeve: 0x8a8468, pants: 0x3a3428 }, wo(9, 6.5, 'fold', -2.4), { hi: ['Leise. Die Raben zählen die Schritte.'], top: [t('Bring mir das Schießen bei.', ['>Bring mir das Schießen bei.', 'Halt die Luft an. Das kann ich dir besser zeigen als jeder andere.'], { id: 'teach', k: 1, teach: ['bow', 'dex'], lim: { bow: 100, dex: 200 } })] }),
    hal_magie: mensch('Magistra Walburga', { fem: 1, skin: SKIN[2], hair: 0xb8b0a4, top: 0x5a2c24, sleeve: 0x4a241e, skirt: 'long', skirtC: 0x4a241e }, wo(-7.5, 7.5, 'gebet', 2.2), { hi: ['Du bist warm. Komm nicht zu nah, sonst gewöhne ich mich daran.'], top: [t('Lehr mich deine Magie.', ['>Lehr mich deine Magie.', 'Feuer brennt hier anders. Es wird nicht heiß, es wird neugierig.'], { id: 'teach', k: 1, teach: ['mpMax'], lim: { mpMax: 400 } })] }),
    hal_schmied: mensch('Schmied Kuno', { skin: SKIN[2], hair: 0x2c2018, beard: 0x2c2018, top: 0x4a3a30, topM: MAT.leather, skirt: 'apron', skirtC: 0x2c2420, armS: 1.18 }, wo(5.5, -8.5, 'hammer', -.6), { hi: ['Der Amboss klingt hier nicht. Hör mal. Nichts.'], top: [t('Zeig mir, was du hast.', ['>Zeig mir, was du hast.', 'Alles gebraucht. Die Vorbesitzer beschweren sich nicht mehr.'], { id: 'shop', k: 1, shop: 1 })], shop: { gold: 900, it: { stahl: 4, pfeil: 120 } } }),
    hal_handel: mensch('Krämerin Notburga', { fem: 1, skin: SKIN[1], hair: 0x6a3a20, top: 0x6a5438, skirt: 'long', skirtC: 0x3c3428 }, wo(10, -3, 'fold', -1.4), { hi: ['Gold nehme ich. Frag mich nicht, wofür. Alte Gewohnheit.'], top: [t('Was verkaufst du?', ['>Was verkaufst du?', 'Was die Leute in den Taschen hatten, als sie ankamen.'], { id: 'shop', k: 1, shop: 1 })], shop: { gold: 1400, it: { heil2: 8, mana2: 8, pfeil: 160 } } }),
    hal_heil: mensch('Feldscherin Hiltrud', { fem: 1, skin: SKIN[0], hair: 0xa89880, top: 0x8a8474, skirt: 'long', skirtC: 0x5a5448 }, wo(0, 10.5, 'brew', 3.1), { hi: ['Setz dich. Endlich einer, bei dem Verbinden noch hilft.'], top: [t('Flick mich zusammen.', ['>Flick mich zusammen.', 'Halt still. Ich hatte lange keinen mehr, der zuckt.'], { id: 'heil', k: 1, f: () => { G.p.hp = G.p.hpMax; G.p.mp = G.p.mpMax; AU.play('heal'); } })] }),
    hal_f1: mensch('Fuhrmann Reinmar', { skin: SKIN[1], hair: 0x4a4038, beard: 0x4a4038, top: 0x5a4a34, pants: 0x3a3026 }, wo(-2.1, .9, 'ground', 1.9), { hi: ['Setz dich ans Feuer. Es wärmt nicht, aber man sitzt nicht allein.'] }),
    hal_f2: mensch('Köchin Luitgard', { fem: 1, skin: SKIN[2], hair: 0x3a2418, top: 0x6a4a3a, skirt: 'long', skirtC: 0x4a3428 }, wo(1.9, 1.3, 'ground', -2.2), { hi: ['Ich koche jeden Abend. Keiner isst. Ich koche trotzdem.'] }),
    hal_f3: mensch('Totengräber Wilke', { skin: SKIN[0], hair: 0x9a948a, top: 0x3a3834, pants: 0x2c2a26 }, wo(.2, -2.3, 'ground', .1), { hi: ['Ich habe vierhundert Leute eingegraben. Hier stehen sie alle und grüßen.'] })
  }); }

/* ---------- Läuft mit ---------- */
{ const i0 = Content.install; Content.install = () => { i0(); Hallen.eingerichtet = 1; }; }
{ const p0 = populate; populate = () => { Hallen.einziehen(); p0(); }; }
{ const t0 = Content.tick; let u = 0, g0 = 0; Content.tick = dt => { t0(dt); Hallen.himmel.tick(dt); if (!G.p || !F('ha_da') || (u += dt) < .3) return; u = 0;
  for (let n = 1; n <= 10; n++) if (!G.flag['ha_h' + n] && (G.kills[Hallen.N[n].herr] || 0) > 0 && !Hallen.figur(n)) Hallen.sieg(n, 't');
  const g = Hallen.gebiet(); if (g !== g0) { g0 = g; if (g) Hallen.ruf('gebiet', g); } }; }
