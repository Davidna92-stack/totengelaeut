'use strict';
/* Stimme: Jede Gegnerart hat ihre eigene Kehle (entdecken, angreifen, verletzt, sterben, warten), jeder Gegenstand und jede Rüstung klingt nach sich selbst, und die Welt lebt: Raben, Eulen, Frösche, Böen,
   ferne Schreie, Ketten und Schritte im Verlies. Große klingen tiefer als kleine. Lädt nach geraeusch.js, taktik.js und content.js. Aufnahmen: bau/klang */
const Stimme = {
  ART: { wolf: 'wolf', firnwolf: 'wolf', aschwolf: 'wolf', warg: 'wolf', wildhund: 'wolf', wegelagerin: 'wolf', graurueck: 'wolf', nachtzahn: 'wolf', ringwolf: 'wolf', nachtjaegerin: 'wolf', luchs: 'luchs', keiler: 'keiler', schlammkeiler: 'keiler', mutter: 'keiler', rostzahn: 'keiler', mooshorn: 'keiler', rotbaer: 'baer', grubenbaer: 'baer', dornbaer: 'baer', ratte: 'ratte', hafenratte: 'ratte',
    echse: 'echse', echsenmutter: 'echse', schuppling: 'echse', kobold: 'kobold', schrat: 'kobold', toter: 'ertr', seegaenger: 'ertr', taucher: 'ertr', tiefenherr: 'ertr', moorleiche: 'moor', verglueht: 'moor', salzleiche: 'salz', salzkoenig: 'salz', goldleiche: 'salz', namenloser: 'ghul', kokon: 'ghul', scherbe: 'eis',
    kord: 'ork', jorg: 'ork', volkmar: 'ork', rott: 'ork', kerkermeister: 'ork', kerkerknecht: 'ork', schmelzherr: 'ork', roterritter: 'ork', schlachter: 'ork', kes_gerold2: 'ork', ignaz: 'daemon', feuerquint: 'daemon', theodoram: 'daemon', pfandleiher: 'daemon', elsterm: 'daemon', diebeskoenig: 'daemon', aschehexer: 'magier', corvinb: 'kult', corvinm: 'kult', klage: 'eis', frostgeist: 'eis', glasgeist: 'eis', glutgeist: 'glut', irrlicht: 'ein', totenlicht: 'ein', kes_hungrig: 'ghul', gerippe: 'skelett', waechter: 'skelett', grabwache: 'skelett', stillsoldat: 'skelett', frostritter: 'skelett', knochenvogt: 'skelett', huegelkoenig: 'skelett', marschall: 'skelett', ritterohne: 'skelett', frostfuerst: 'skelett', goldwache: 'skelett', goldkoenig: 'skelett', knochenmagier: 'magier', prior: 'magier', troll: 'troll', grom: 'troll', malmer: 'troll', humboldm: 'troll', golem: 'stein', stollenwart: 'stein', eisgolem: 'eis', glutgolem: 'glut', glutknecht: 'glut',
    spinne: 'spinne', netzmutter: 'spinne', lauerer: 'panzer', kriecher: 'panzer', assel: 'panzer', steinkriecher: 'panzer', scherenmutter: 'panzer', glaskaefer: 'panzer', krabbe: 'panzer', dornkriecher: 'panzer', wurzelmutter: 'wurzel', grubenwurm: 'panzer', ratmann: 'ratmann', mahr: 'mahr', haeutling: 'haeutling', kultist: 'kult', aasvogel: 'vogel', wurzelritter: 'wurzel', genaehter: 'naht', stehender: 'ein', glockner: 'ein', glockenknecht: 'ein', lindwurm: 'drache', altdrache: 'drache',
    hungerhirsch: 'daemon', hornteufel: 'daemon', lavaschinder: 'glut', kettenbuesser: 'kult', bauchmaul: 'ghul', mimik: 'ghul', ha5_saenger: 'kult', ha1_herr: 'ork', ha5_herr: 'kult', w3_pein: 'kult', ha_maske: 'eis', ha_schatten: 'eis' },
  wer: null, da: 0, letzt: null, zuletzt: {},
  /* beide Streifen holen, sobald die übrigen Geräusche da sind. Tiefere Abtastrate: Kehlen brauchen keine Höhen über 11 kHz, das spart Speicher */
  async lade() {
    if (this.da || this.laedt || !KLANG.echt || !KLANG.bank || typeof KLANGTAB2 === 'undefined') return; this.laedt = 1; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, B = KLANG.bank;
    try { for (const [n, T, r] of [['wesen2.mp3', KLANGTAB2.w, 32000], ['welt1.mp3', KLANGTAB2.g, 32000]]) {
      const a = await NETZ.hol('klang/' + n); let q; try { q = new O(1, 1, r); } catch (e) { q = new O(1, 1, 44100); } const b = await new Promise((ok, no) => { const p = q.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); }), d = b.getChannelData(0), f = b.sampleRate / 44100, vor = Math.round(2600 * f);
      for (const k in T) B[k] = T[k].map(([s, l]) => { let o = Math.max(0, Math.round(s * f) - vor), e = Math.min(d.length - o, Math.round(l * f) + vor * 2), m = 0; for (let i = 0; i < e; i++) m = Math.max(m, Math.abs(d[o + i])); let i = 0; while (i < e - 1 && Math.abs(d[o + i]) < m * .02) i++; i = Math.max(0, i - 40); o += i; e = Math.max(1, Math.min(e - i, Math.round(l * f))); const c = AU.c.createBuffer(1, e, b.sampleRate); c.getChannelData(0).set(d.subarray(o, o + e)); return c; }); await new Promise(r => setTimeout(r, 30));
    } this.da = 1; } catch (e) { console.warn('Stimmen', e); if (!(this.fehl > 3)) { this.fehl = (this.fehl || 0) + 1; NETZ.warte(15000).then(() => { this.laedt = 0; }); return; } } this.laedt = 0;
  },
  von(a) { return a && a.mon && this.ART[a.k]; },
  /* Ereignis eines Gegners: da, an, weh, tot, leer, ruf */
  laut(a, ev, v = 1) {
    const art = this.von(a), B = KLANG.bank; if (!art || !B || !AU.c) return 0; let k = art + '_' + ev; if (!B[k]) k = art + '_da'; if (!B[k]) return 0; const t = AU.c.currentTime, G2 = this.zuletzt; if (ev !== 'tot' && ev !== 'ruf' && t - (a.stT0 || -9) < (ev === 'weh' ? .28 : .5)) return 1; /* nicht alle zugleich */ if (ev !== 'tot' && ev !== 'ruf' && t - (G2[k] || -9) < .16) return 1; G2[k] = t; a.stT0 = t;
    const b = MON[a.k] && MON[a.k].look.scale || 1, S = a.look && a.look.scale || 1, h = (Klug.zahl(String(a.id)) >>> 6) % 100 / 100, r = Math.pow(b / S, .45) * (.94 + h * .12) * ({ wildhund: 1.18, warg: .86, graurueck: .80, nachtzahn: .72, mutter: .78, rostzahn: .84, echsenmutter: .74, hafenratte: .84, malmer: .84, grom: .90, assel: 1.4, scherenmutter: .62, grubenwurm: .5, netzmutter: .66, schuppling: 1.12 }[a.k] || 1), weit = { ruf: 95, da: 44, tot: 40, an: 30, weh: 30, leer: 20 }[ev] || 30;
    KLANG.ort(k, a, { ruf: 1.15, da: .95, tot: 1, an: .85, weh: .9, leer: .55 }[ev] * v, { r, w: .07, weit, wet: G.zone === 'world' ? ev === 'ruf' ? .6 : .14 : .42 }); return 1;
  },
  /* ---------- Gegenstände ---------- */
  stoff(id) {
    const i = IT[id]; if (!i) return 'd_ding'; if (i.kl) return i.kl; const n = i.n || '', W = L => L.find(([r]) => r.test(n)); let k = null;
    if (i.t === 'w') k = /dag|short|sichel|wzahn/.test(i.m) ? 'w_dolch' : /axe|axt|pick|rott|hellebarde|glut|sense/.test(i.m) ? 'w_axt' : /club|nail|mace|hammer|flegel|gabel/.test(i.m) ? 'w_keule' : /staff|kreis/.test(i.m) ? 'w_stab' : 'w_schwert'; else if (i.t === 'b') k = 'w_bogen';
    else if (i.t === 'a') k = /Hemd|Kluft|Rock|Kutte|Robe|robe|Mantel|Kleid|Ölzeug|rock$/.test(n) && !/Ketten/.test(n) ? 'r_stoff' : /Kette|Schuppen|Söldner|Reuse/.test(n) ? 'r_kette' : /arnisch|latte|panzer|Panzer|Rüstung|rüstung/.test(n) && (i.a || 0) > 24 ? 'r_platte' : 'r_leder';
    else { const q = W([[/Dietrich/, 'd_dietrich'], [/schlüssel|Schlüssel/, 'd_schluessel'], [/Brief|Zettel|Seite|Karte|Liste|Bürgschaft|brief/, 'd_brief'], [/buch|Buch|Spruchrolle/, 'd_buch'], [/Fell|fell|Pelz|Wolle|wolle|haut|Borsten|borsten/, 'd_fell'], [/ahn$|Zahn|Zähne|Knochen|Hauer|hauer|Geweih|geweih|chere|Kralle|Horn/, 'd_zahn'], [/erz|Stahl|stahl|Bronze|Eisen/, 'd_erz'], [/quarz|Stein|stein|Glas|glas|Scherbe/, 'd_stein'], [/Pfeil|Rad|rad$|Kiste|Fässchen/, 'd_holz'], [/pilz|kappe$/, 'd_pilz'], [/Trank|trank|Phiole|phiole|Schnaps|schnaps|trunk/, 'd_flasche']]); k = q ? q[1] : { r: 'd_ring', h: 'd_kraut', f: /bier|met$|Rum|rum$|Wein/.test(n) ? 'd_flasche' : 'd_ding', p: 'd_flasche', s: 'd_buch' }[i.t] || 'd_ding'; }
    return i.kl = k;
  },
  schluck(id) { const i = IT[id], n = i && i.n || ''; if (!i) return null; return i.t === 'p' ? 'd_trank' : /bier|met$|rum$|Wein/.test(n) ? 'd_bier' : i.t === 'h' ? /pilz|kappe$/.test(n) ? 'd_pilz' : 'd_kraut' : /leisch|aal$|fisch$|Speck/.test(n) ? 'd_fleisch' : /Eintopf/.test(n) ? 'd_bier' : /Apfel|Beere/.test(n) ? 'd_apfel' : 'd_brot'; },
  spiel(k, v = .7, o = {}) { if (!this.da || !KLANG.bank[k]) return 0; const t = AU.c.currentTime; if (t - (this.zuletzt[k] || -9) < .09) return 1; this.zuletzt[k] = t; KLANG.spiel(k, v, { w: .06, wet: G.zone === 'world' ? .08 : .3, ...o }); return 1; },
  /* ---------- Welt ---------- */
  um(dt) {
    const p = G.p; if (!this.da || !p || G.mode !== 'play' && G.mode !== 'talk') return; if ((this.uT = (this.uT ?? 4) - dt) > 0) return; const w = G.zone === 'world', nacht = G.time > 21.3 || G.time < 5.2, akt = Math.max(1, G.ch || 1), L = [], add = (k, g, v, o) => L.push([k, g, v, o]);
    if (w) { let baum = 0; for (const c of World.near(p.x, p.z)) if (c.tree) baum++; const stadt = Math.max(0, 1 - Math.hypot(p.x, p.z - 95) / 52, 1 - Math.hypot(p.x, p.z - 966) / 54), nass = waterAt(p.x, p.z) > World.height(p.x, p.z) - 2.2; let ort = ''; try { ort = String(gebiet(p.x, p.z)[0]); } catch (e) { } const moor = /oor|umpf|chilf/.test(ort);
      if (stadt > .15) { if (!nacht) { add('n_hammer', 1.2, .30); add('n_hund', .5, .24); } else { add('n_hund', 1, .30); add('n_tuer', .5, .22); } }
      if (baum > 1) { add('n_ast', 1.4, .34); if (!nacht) add('n_rabe', 1, .30); else add('n_eule', 1.6, .34); } else if (stadt < .1) { add('n_boe', 1.5, .42); add('n_rabe', nacht ? .2 : .8, .26); }
      if (moor) { add('n_frosch', 1.8, .24); add('n_fliege', 1.2, .16); } if (nass) add('n_platsch', .8, .26); if (nacht) { add('n_schrei', .10 + akt * .10, .30); if (akt > 1) add('n_kichern', .05 * akt, .22); if (akt > 1 && (this.nameT || 0) !== G.day) add('n_name', .06 * akt, .30); }
    } else if (World.dun[G.zone]) { const fromm = /kloster|abbey|ebba|kirche|kapelle/.test(G.zone); add('n_kette', 1, .34); add('n_stein', 1.2, .34); add('n_tuer', .7, .30); add('n_schritte', .5 + akt * .06, .28); add('n_atem', .25 + akt * .08, .26); add('n_chor', fromm ? 1.2 : .15, .22); if (akt > 1) { add('n_kichern', .10 * akt, .22); if ((this.nameT || 0) !== G.day) add('n_name', .05 * akt, .3); } }
    this.uT = rnd(7, 17) * (w ? 1 : 1.1); if (!L.length || G.fight) return; let s = 0; for (const q of L) s += q[1]; let r = Math.random() * s; for (const [k, g, v] of L) if ((r -= g) <= 0) { if (k === this.uL && Math.random() < .7) return; this.uL = k; if (k === 'n_name') this.nameT = G.day; this.spiel(k, v * rnd(.7, 1.1), { pan: rnd(-.85, .85), r: rnd(.92, 1.08), wet: .35 }); return; }
  },
};
{
  const mon0 = AU.mon; AU.mon = function (k, v = 1, dying, ev, a) { a = a || Stimme.wer; if (Stimme.da && a && Stimme.von(a) && (!a.m || !k || a.m.snd === k || ev)) { if (Stimme.laut(a, ev || (dying ? 'tot' : v >= .75 || v === .5 ? 'da' : v >= .55 ? 'an' : 'leer'), dying ? 1 : clamp(.6 + v * .45, .5, 1.1))) return; } return mon0.call(this, k, v, dying); };
  /* Türen, Truhen, Aufträge und alles, was man isst, trinkt und anzieht */
  const ERSATZ = { tuer: ['t_holz', .75], gate: ['t_eisen', .8], chest: ['t_truhe', .8], quest: ['u_auftrag', .85], done: ['u_fertig', .85] };
  const p0 = AU.play; AU.play = function (n, v = 1) { if (Stimme.da && this.c) { const t = this.c.currentTime, l = Stimme.letzt; if ((n === 'eat' || n === 'drink') && l && t - l.t < .5) { const k = Stimme.schluck(l.id); if (k && Stimme.spiel(k, .85 * v)) return; } if ((n === 'cloth' || n === 'draw' || n === 'pick') && t - (Stimme.dingT || -9) < .15) return; const e = ERSATZ[n]; if (e && Stimme.spiel(e[0], e[1] * v)) return; } return p0.call(this, n, v); };
  const jetzt = () => AU.c ? AU.c.currentTime : 0;
  const i0 = Content.install; Content.install = () => { i0();
    const g0 = G.give, e0 = G.equip, t0 = G.take, m0 = window.mon, h0 = window.hurt, d0 = window.die;
    G.give = function (id, n, leise) { if (!leise && id !== 'gold' && IT[id] && G.mode !== 'title' && Stimme.spiel(Stimme.stoff(id), .55)) Stimme.dingT = jetzt(); return g0.apply(this, arguments); };
    G.take = function (id) { Stimme.letzt = { id, t: jetzt() }; return t0.apply(this, arguments); };
    G.equip = function (id) { const p = G.p, a = JSON.stringify(p.eq), r = e0.apply(this, arguments); if (JSON.stringify(p.eq) !== a && Stimme.spiel(Stimme.stoff(id), .8)) Stimme.dingT = jetzt(); return r; };
    window.mon = (a, dt) => { Stimme.wer = a; try { return m0(a, dt); } finally { Stimme.wer = null; } };
    window.die = (t, src) => { const w = Stimme.wer; Stimme.wer = t && t.mon ? t : w; try { return d0(t, src); } finally { Stimme.wer = w; } };
    window.hurt = (t, dmg, src, o) => { const h = t.hp, r = h0(t, dmg, src, o); if (t.mon && t.hp > 0 && t.hp < h - t.hpMax * .02 && Math.random() < .75) Stimme.laut(t, 'weh', clamp(.6 + (h - t.hp) / t.hpMax * 2, .6, 1.1)); return r; }; };
  const c0 = Content.tick; let lT = 0; Content.tick = dt => { c0(dt); if ((lT -= dt) < 0) { lT = 1; Stimme.lade(); } Stimme.um(dt); };
}
