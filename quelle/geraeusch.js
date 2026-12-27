'use strict';
/* Echte Geräusche: Klingen, Treffer, Knochen, Schritte, Tiere, Türen und Wetter aus freien Aufnahmen (CC0, siehe README).
   klang/kurz.flac und klang/lang.mp3 enthalten alles hintereinander, klangtab.js sagt, was wo liegt. Dazu acht Dauerklänge.
   Fehlt das Netz beim ersten Start, springt die Klangwerkstatt (klang.js) ein. Lädt nach audio.js. */
{
  const start0 = KLANG.start, RECHNE = ['deer', 'cluck', 'huschen', 'eule', 'heulen', 'roar_m', 'roar_w'], SCHLEIFEN = ['wind', 'feuer', 'regen', 'see', 'bach', 'grille', 'hoehle', 'menge'], sr = 44100;
  Object.assign(KLANG, {
    echt: 0, eb: null,
    start(c) {
      if (this.bank) return; if (this.eb) { this.bank = this.eb; this.L = {}; this.ready = this.natur = this.echt = 1; return; }
      if (location.protocol === 'file:' || typeof fetch !== 'function') return start0.call(this, c); /* Berechnet wird nur, wenn das Gerät die Aufnahmen nicht versteht. Hakt bloß das Netz, wird weiter versucht */ this.bank = {}; const los = () => this.hole(c).catch(e => { console.warn('Geräusche', e); if (!e.taub) return NETZ.warte(12000).then(los); this.bank = this.eb = null; this.echt = 0; start0.call(this, c); }); los();
    },
    async hole(c) {
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, aus = async n => { let f; for (let i = 0; i < 3; i++) { const a = await NETZ.hol('klang/' + n + (i ? '?neu=' + i : '')); try { return await new Promise((ok, no) => { const q = new O(1, 1, sr).decodeAudioData(a, ok, no); if (q && q.then) q.then(ok, no); }); } catch (e) { f = e; } } throw Object.assign(Error('nicht lesbar: ' + n + ' ' + f), { taub: 1 }); };
      const B = {}, teile = (T, b, vor) => { const d = b.getChannelData(0), f = b.sampleRate / sr; for (const k in T) B[k] = T[k].map(([s, n]) => { let a = Math.max(0, Math.round(s * f) - vor), l = Math.min(d.length - a, Math.round(n * f) + vor * 2); if (vor) { /* mp3 beginnt etwas später: auf den ersten hörbaren Wert vorrücken */ let m = 0; for (let i = 0; i < l; i++) m = Math.max(m, Math.abs(d[a + i])); let i = 0; while (i < l - 1 && Math.abs(d[a + i]) < m * .02) i++; i = Math.max(0, i - 60); a += i; l = Math.min(l - i, Math.round(n * f)); } const q = c.createBuffer(1, Math.max(1, l), b.sampleRate); q.getChannelData(0).set(d.subarray(a, a + l)); return q; }); };
      teile(KLANGTAB.k, await aus('kurz.flac'), 0); B.effort_w = B.hurt_w.slice(2, 5); B.die_w = B.hurt_w.slice(3); this.bank = this.eb = B; this.ready = this.echt = 1;
      teile(KLANGTAB.l, await aus('lang.mp3'), 3000);
      for (const k of SCHLEIFEN) try { const d = (await aus(k + '.mp3')).getChannelData(0), s = this.schleife(d.subarray(3000, d.length - 3000), k === 'bach' ? .6 : 1.3), q = c.createBuffer(1, s.length, sr); q.getChannelData(0).set(s); B[k] = [q]; if (k === 'wind') this.natur = 1; } catch (e) { }
      this.natur = 1; try { const w = new Worker('klang.js?nur=' + RECHNE.join()); w.onmessage = e => { const q = e.data; if (q.k && !(SCHLEIFEN.includes(q.k))) this.nimm(AU.c || c, q.k, q.D); if (q.natur) w.terminate(); }; w.onerror = () => w.terminate(); w.postMessage(1); } catch (e) { }
    },
  });
  /* welche Aufnahme zu welchem Ereignis gehört: [Aufnahme, Lautstärke, { r Tonhöhe, wet Hall, at Versatz }] */
  const SPIELT = {
    swing: [['hieb', .50]], swing2: [['hieb2', .62]], hit: [['fleisch', .80], ['schnitt', .34, { at: .01 }]], hitbone: [['knochen', .72], ['fleisch', .34]], thud: [['stoss', .55, { r: 1.12, wet: .25 }]], slam: [['stoss', .95, { r: .84, wet: .4 }], ['fels', .4, { at: .04, wet: .4 }]], boom: [['feuerball', .8, { r: .7, wet: .5 }], ['stoss', .8, { r: .7, wet: .5 }]],
    loose: [['pfeil', .62], ['vorbei', .16, { at: .05 }]], thunk: [['einschlag', .6]], bow: [['spannen', .42]], fall: [['stoss', .34, { r: 1.3 }], ['leder', .5]], evade: [['leder', .55, { r: 1.1 }], ['s_gras', .3, { at: .06 }]], parry: [['klirr', .78, { r: 1.06, wet: .35 }], ['schild', .3]], clang: [['klirr', .58, { wet: .25 }]], draw: [['ziehen', .72]], stecken: [['stecken', .6]], cloth: [['leder', .5]], stachel: [['hieb', .5, { r: 1.35 }], ['klirr', .16, { r: 1.5 }]],
    fire: [['feuerball', .55]], rumble: [['rumble', .85, { wet: .5 }]], heal: [['zauber', .30, { r: 1.25, wet: .6 }]], coin: [['muenze', .5]], chest: [['truhe', .75]], locked: [['schloss', .6, { r: .9 }]], pin: [['schloss', .5, { r: 1.25 }]], lock: [['schloss', .55]], snap: [['splitter', .5, { r: 1.3 }]], break: [['splitter', .6], ['glas', .22]], gate: [['tor', .75, { wet: .45 }]], tuer: [['tuer', .6]],
    drink: [['korken', .45], ['schluck', .62, { at: .26 }], ['schluck', .55, { at: .72 }]], eat: [['biss', .55], ['biss', .45, { at: .42 }]], pick: [['griff', .5]], amboss: [['amboss', .5, { wet: .2 }]], blatt: [['blatt', .4]], death: [['schlag', .5, { r: .8, wet: .5 }]], schreck: [['schlag', .8, { wet: .4 }]], ui: [['griff', .10, { r: 1.7, wet: 0 }]],
  };
  const play0 = AU.play; AU.play = function (n, v = 1) { const K = KLANG.echt && this.c && SPIELT[n]; if (!K || !KLANG.bank[K[0][0]]) return play0.call(this, n, v); if (v < .02) return; const t = this.c.currentTime; if (this.last[n] && t - this.last[n] < .035) return; this.last[n] = t; for (const [k, g, o] of K) KLANG.spiel(k, g * v, o); };
  /* Schritte nach Boden, dazu Leder oder Kettenglieder je nach Rüstung */
  const step0 = AU.step; AU.step = function (k, run) {
    if (!KLANG.echt || !this.c) return step0.call(this, k, run); const v = run ? .34 : .19, ar = G.p && G.p.eq.a && IT[G.p.eq.a] ? IT[G.p.eq.a].a : 0, art = { stone: 's_stein', wood: 's_holz', water: 's_wasser', dirt: Math.random() < .3 ? 's_kies' : 's_erde' }[k] || 's_gras';
    KLANG.spiel(art, v * ({ s_stein: 1, s_holz: 1.1, s_wasser: 1.2, s_kies: .8, s_erde: 1 }[art] || .8), { w: .16, wet: k === 'stone' ? .22 : .06, r: run ? 1.05 : .95 }); if (ar >= 40) KLANG.spiel('kette', v * .34 * Math.min(1.6, ar / 60), { at: .03, w: .2 }); else if (Math.random() < (run ? .30 : .12)) KLANG.spiel('leder', v * .30, { at: .04, w: .2 });
  };
  /* Umgebung: Höhlenluft und Tropfen, Stimmengewirr am Markt, der Schmied, Donner im Regen */
  const tick0 = AU.tick; let dT = 0, tT = 0, nr = 0; AU.tick = function () {
    tick0.call(this); const c = this.c; if (!KLANG.echt || !c || c.state !== 'running') return; const now = c.currentTime, p = G.p, w = G.zone === 'world'; if (nr !== this.nr) { nr = this.nr; dT = tT = 0; } const spiel = G.mode === 'play' || G.mode === 'talk', tief = !w && !!World.dun[G.zone], tag = G.time > 7 && G.time < 19.5, r = Math.random; if (!p) return;
    KLANG.dauer('hoehle', spiel && tief ? .34 : 0); const m = w && tag && !(G.rain > .4) ? Math.max(0, 1 - Math.hypot(p.x, p.z - 95) / 44, 1 - Math.hypot(p.x, p.z - 966) / 46) : !w && /tavern|gasthaus|schenke/.test(G.zone) ? 1.1 : 0; KLANG.dauer('menge', spiel ? .10 * m : 0);
    if (!spiel) return; if (tief && now > tT) { tT = now + 1.2 + r() * 5; KLANG.spiel('tropfen', .10 + r() * .16, { r: .8 + r() * .5, wet: 1, pan: r() * 1.8 - .9 }); }
    if (w && (G.rain || 0) > .45) { if (!dT) dT = now + 6 + r() * 14; if (now > dT) { dT = now + 16 + r() * 40; KLANG.spiel('donner', .30 + r() * .4, { r: .85 + r() * .25, wet: .3, lp: 1200 + r() * 5000 }); } } else dT = 0;
  };
}
