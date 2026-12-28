'use strict';
/* Kunde: was der Held weiß und wer ihm beisteht.
   1. Die Karte ist grau, bis man da war. Von Höhen sieht man weiter.
   2. Verzeichnis in der Karte und Notizen im Auftragsbuch: Lehrer, Gilden, Händler, Verliese, sobald man sie kennt.
   3. Händler und Lehrer geben mehr her, je weiter man ist (Stufe und Akt).
   4. Wachen und Gildenleute greifen ein, wenn der Held verfolgt wird, und gehen danach zurück auf ihren Posten.
   Lädt nach meister.js und vor ui.js. */
const Kunde = {
  B: new Uint8Array(1024), F: {}, neu: 1, schreib: 0, u: 0,
  /* Felder zu 16 m: 32 Spalten ab x = -256, 256 Zeilen ab z = -256 */
  feld(x, z) { const a = Math.floor((x + 256) / 16), c = Math.floor((z + 256) / 16); return a < 0 || c < 0 || a > 31 || c > 255 ? -1 : c * 32 + a; },
  da(x, z) { const i = this.feld(x, z); return i >= 0 && !!(this.B[i >> 3] & 1 << (i & 7)); },
  lade() { this.B = new Uint8Array(1024); const s = G.flag.kk; if (s) try { const t = atob(s); for (let i = 0; i < t.length && i < 1024; i++) this.B[i] = t.charCodeAt(i); } catch (e) { } this.F = {}; this.neu = 1; },
  sichere() { this.schreib = 0; let s = ''; for (let i = 0; i < 1024; i++) s += String.fromCharCode(this.B[i]); G.flag.kk = btoa(s); },
  entdecke(x, z, r) { let n = 0; const q = Math.ceil(r / 16); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const X = (Math.floor((x + 256) / 16) + i + .5) * 16 - 256, Z = (Math.floor((z + 256) / 16) + j + .5) * 16 - 256; if (Math.hypot(X - x, Z - z) > r) continue; const k = this.feld(X, Z); if (k >= 0 && !(this.B[k >> 3] & 1 << (k & 7))) { this.B[k >> 3] |= 1 << (k & 7); n++; } } if (n) { this.neu = 1; this.F = {}; this.schreib = 1; } return n; },
  /* Wie viel einer Umgebung ist bekannt? */
  umgebung(x, z, r = 40) { let n = 0; for (let a = -r; a <= r; a += 16) for (let b = -r; b <= r; b += 16) if (this.da(x + a, z + b)) n++; return n; },
  /* Alte Spielstände: Wo man nachweislich war, ist die Karte schon hell */
  nachtrag() { for (const [k, , x, z] of UI.orte()) if (G.known[k]) this.entdecke(x, z, 78); for (const l of World.lamps) if (G.lamp[l.id] && (l.id > 2 || G.p.lvl > 2)) this.entdecke(l.x, l.z, 62); for (const k in G.npc) { const a = G.npc[k]; if (G.flag['m_' + k] && a.zone === 'world') this.entdecke(a.x, a.z, 44); } for (const q of World.portals) if (G.known[q.zone] || G.flag['ges_' + q.zone]) this.entdecke(q.x, q.z, 44); if (G.known.town) this.entdecke(0, 95, 70); },
  tick(dt) { if (!G.p || G.zone !== 'world' || G.mode !== 'play' || (this.u -= dt) > 0) return; this.u = .5; const p = G.p; this.entdecke(p.x, p.z, 36 + clamp((p.y - 10) * 1.3, 0, 44)); if (this.schreib) this.sichere(); },
  /* Graues Papier über allem Unbekannten, mit ausgefransten Rändern: ein Bildpunkt je 4 m */
  nebel(l) {
    if (this.F[l]) return this.F[l]; const [x0, z0, x1, z1] = l === 2 ? Hoch.rect : World.rect, w = Math.round((x1 - x0) / 4), h = Math.round((z1 - z0) / 4), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h), d = im.data, B = this.B, bit = (a, b) => a < 0 || b < 0 || a > 31 || b > 255 ? 0 : B[(b * 32 + a) >> 3] >> ((b * 32 + a) & 7) & 1;
    for (let j = 0, o = 0; j < h; j++) { const z = z0 + (j + .5) * 4, gz = (z + 256) / 16 - .5, J = Math.floor(gz), v = gz - J; for (let i = 0; i < w; i++, o += 4) { const x = x0 + (i + .5) * 4, gx = (x + 256) / 16 - .5, I = Math.floor(gx), u = gx - I, q = lerp(lerp(bit(I, J), bit(I + 1, J), u), lerp(bit(I, J + 1), bit(I + 1, J + 1), u), v) + vnoise(x * .09, z * .09) * .16 + vnoise(x * .27, z * .27) * .07, a = 1 - smooth(.28, .60, q), g = 118 + vnoise(x * .021, z * .021) * 13 + vnoise(x * .11 + 9, z * .11) * 7 - ((i + j) % 7 === 0 ? 7 : 0) - (a < .98 ? 26 * a : 0); /* unbeschriebenes Pergament statt grauer Wolke */ d[o] = g * 1.27; d[o + 1] = g * 1.10; d[o + 2] = g * .80; d[o + 3] = 252 * a; } }
    c.putImageData(im, 0, 0); return this.F[l] = cv;
  },
  male(c, x, y, w, h, l) { c.drawImage(this.nebel(l), x, y, w, h); },

  /* ---------- Verzeichnis ---------- */
  FACH: { str: 'Stärke', dex: 'Geschick', mel: 'Einhand', zwei: 'Zweihand', bow: 'Bogen', mpMax: 'Mana' },
  /* Unterricht nach Fächern und Berufen: kurz fürs Kartenzeichen, lang mit der Grenze des Lehrers */
  GRUPPE: [['Stärke', 'str'], ['Geschick', 'dex'], ['Einhand', 'mel'], ['Zweihand', 'zwei'], ['Bogen', 'bow'], ['Mana', 'mpMax'], ['Magie', 'c1', 'c2', 'c3'], ['Schmieden', 'smith', 'smith2'], ['Alchemie', 'alch', 'alch2'], ['Jagd', 'skin', 'beute'], ['Schlösser', 'lock'], ['Kniffe', 'ausd', 'schl', 'akro', 'meuch', 'ripo', 'wucht', 'pfund', 'scharf', 'zaeh', 'todes', 'sparsam', 'echo']],
  BIS: { smith: 'bis Geselle', smith2: 'bis Meister', alch: 'bis Geselle', alch2: 'bis Meister', c1: 'bis erster Kreis', c2: 'bis zweiter Kreis', c3: 'bis dritter Kreis', skin: 'Tiere ausnehmen', lock: 'Truhen öffnen' },
  WERT: { bow: 'bowS' },
  lehre(n) {
    const T = n.top.filter(t => t.teach); if (!T.length) return null; const p = G.p, J = T.filter(t => { try { return !t.c || t.c(); } catch (e) { return 0; } }), lim = {};
    for (const t of J.length ? J : T) { let l = {}; try { l = (typeof t.lim === 'function' ? t.lim() : t.lim) || {}; } catch (e) { } for (const k of t.teach) lim[k] = Math.max(lim[k] || 0, this.FACH[k] ? l[k] || 30 : 1); }
    const g = []; for (const [n1, ...K] of this.GRUPPE) { const h = K.filter(k => lim[k]); if (!h.length) continue; const z = h[h.length - 1], w = this.FACH[z], aus = w ? (p[this.WERT[z] || z] || 0) >= lim[z] : h.every(k => p.tal[k]); g.push({ n: n1, k: h, aus, s: w ? `bis ${lim[z]}` : n1 === 'Kniffe' ? h.map(k => (TALENT[k] || [k])[0]).join(', ') : this.BIS[z] || '' }); }
    return { zu: !J.length, f: Object.keys(lim), lim, g, t: J[0] || T[0], kurz: g.map(q => q.n), lang: (J.length ? 'Lehrt ' : 'Lehrt dich noch nicht: ') + g.map(q => (q.n === 'Kniffe' ? q.s : q.n + (q.s ? ' ' + q.s : '')) + (q.aus ? ' (ausgelernt)' : '')).join(', ') };
  },
  kennt(k) { return !!(G.flag['m_' + k] || G.flag['h_' + k]); },
  lehrer(fach) { const o = []; for (const k in G.npc) { const a = G.npc[k]; if (!this.kennt(k) || a.zone === 'x') continue; const L = this.lehre(a.npc); if (!L || fach && !L.kurz.includes(fach)) continue; o.push({ art: 'book', k, a, n: a.n, x: a.x, z: a.z, zone: a.zone, zu: L.zu, f: L.f, lim: L.lim, g: L.g, t: L.t, s: L.lang }); } return this.ordne(o); },
  /* Fächer, für die man überhaupt schon jemanden kennt */
  faecher() { const s = new Set(this.lehrer().flatMap(e => e.g.map(q => q.n))); return this.GRUPPE.map(q => q[0]).filter(n => s.has(n)); },
  haendler() { const o = []; for (const k in G.npc) { const a = G.npc[k]; if (!a.npc.shop || !this.kennt(k) || a.zone === 'x') continue; const W = this.ware(a); o.push({ art: 'coin', k, a, n: a.n, x: a.x, z: a.z, zone: a.zone, s: W.arten.join(', ') + (W.ab ? `. Mehr ab Stufe ${W.ab}` : '') }); } return this.ordne(o); },
  gilden() { const o = []; for (const g in GEM) { const D = GEM[g], a = G.npc[D.chef]; if (!a || !(this.kennt(D.chef) || G.flag['hg_' + g])) continue; const r = typeof rangVon === 'function' ? rangVon(g) : -1; o.push({ art: 'armor', k: D.chef, g, a, n: D.n, x: a.x, z: a.z, zone: a.zone, s: r >= 0 ? `Dein Rang: ${D.r[r][0]}` : `Anführer: ${a.n}` }); } return o; },
  verliese() { return World.portals.filter(q => (G.known[q.zone] || G.flag['ges_' + q.zone]) && DUN[q.zone]).map(q => { const g = GRUND[q.zone]; return { art: 'exit', k: q.zone, n: DUN[q.zone].name, x: q.x, z: q.z, zone: 'world', s: g ? `Stufe ${g[0]} bis ${g[2]}` : '' }; }).sort((a, b) => a.s.localeCompare(b.s, 'de', { numeric: true })); },
  ordne(o) { const p = G.p; return o.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); },
  LISTEN: [['Lehrer', 'lehrer'], ['Gilden', 'gilden'], ['Händler', 'haendler'], ['Verliese', 'verliese']],
  etwas() { return this.LISTEN.some(([, f]) => this[f]().length); },
  wo(e) { return e.zone !== 'world' ? (DUN[e.zone] || {}).name || 'drinnen' : this.da(e.x, e.z) ? UI.richtung([e.x, e.z]) : 'Gegend noch unbekannt'; },

  /* ---------- Handel nach Fortschritt ---------- */
  WARE: { heil2: 8, mana2: 8, flink: 4, eiche: 12, geist: 12, quick: 7, marrow: 9, r_bann: 10, r_schlag: 8, r_funken: 5, r_wacht: 3, r_reiher: 6, n_zahn: 6, stahl: 2 },
  ab(id) { const it = IT[id]; return !it ? 1 : 'wba'.includes(it.t) && it.i !== 'arrow' ? Math.max(1, Math.ceil(stufeVon(id) - 2)) : this.WARE[id] || 1; },
  frei(id) { return this.ab(id) <= G.p.lvl; },
  grenzwert(a) { const s = spotOf(a.npc.day ? slotOf(a.npc) : [0]); const z = a.zone === 'world' ? a.z : s.z; return z < 304 ? 8.8 : z < 836 ? 12.2 : z < LAND2 ? 15.4 : 40; },
  ware(a) { const st = a.stock; const L = st ? Object.keys(st.it).filter(i => IT[i] && st.it[i] > 0) : [], da = L.filter(i => this.frei(i)), sp = L.filter(i => !this.frei(i)), arten = [...new Set(da.map(i => BAG[bagOf(IT[i])][1]))]; return { da, sp, arten: arten.length ? arten : ['gerade nichts'], ab: sp.length ? Math.min(...sp.map(i => this.ab(i))) : 0 }; },
  /* Wer Waffen führt, bekommt mit dem Ruf des Helden bessere herein; Tränke und Pfeile werden alle zwei Stufen aufgefüllt */
  nachschub(a) { const st = a.stock, d = a.npc.shop; if (!st || !d) return; const l = st.l || (st.l = {}), alle = Object.keys({ ...d.it, ...d.c2, ...d.c3 }).filter(i => IT[i]), max = this.grenzwert(a); for (const [t, f] of [['w1', i => IT[i].t === 'w' && !IT[i].two], ['w2', i => IT[i].t === 'w' && IT[i].two], ['b', i => IT[i].t === 'b'], ['a', i => IT[i].t === 'a']]) { if (!alle.some(f)) continue; for (const k of LEITER[t]) if (IT[k] && !l[k] && stufeVon(k) <= max && this.frei(k)) { l[k] = 1; if (!(st.it[k] > 0) && !has(k)) st.it[k] = 1; } }
    if (st.st === undefined) st.st = G.p.lvl; while (G.p.lvl >= st.st + 2) { st.st += 2; st.gold = Math.max(st.gold, Math.round((d.gold || 100) * (.6 + .1 * st.st))); for (const i of alle) if (!'wbar'.includes(IT[i].t) || IT[i].i === 'arrow') { const n = (d.it[i] || 0) || (d.c2 && G.ch > 1 && d.c2[i]) || (d.c3 && G.ch > 2 && d.c3[i]) || 0; if (n) st.it[i] = Math.max(st.it[i] || 0, Math.ceil(n * .7)); } } },

  /* ---------- Unterricht nach Fortschritt ---------- */
  /* Was man auf dieser Stufe überhaupt schon begreifen kann. Kein Lehrer kommt darüber hinaus. */
  /* Wer keiner Gilde angehört, bleibt Anfänger: mehr als diese Werte lehrt ihn niemand */
  OHNE: { mel: 30, zwei: 30, bow: 30, mpMax: 60 }, fremd(k, v) { return !member() && this.OHNE[k] !== undefined && v > this.OHNE[k]; },
  grenze(k, l = G.p.lvl) { const g = this.stufengrenze(k, l); return l === G.p.lvl && !member() && this.OHNE[k] ? Math.min(g, this.OHNE[k]) : g; },
  stufengrenze(k, l) { const a = Math.max(0, G.ch - 1), r5 = x => Math.floor(x / 5) * 5; return k === 'mpMax' ? Math.floor((30 + 10 * l + 15 * a) / 10) * 10 : k === 'str' || k === 'dex' ? r5(18 + 4.4 * l + 6 * a) : r5(16 + 3.4 * l + 6 * a); },
  stufeFuer(k, v) { for (let l = G.p.lvl; l < 60; l++) if (this.grenze(k, l) >= v) return l; return 60; },
  TSTUFE: { smith: 3, smith2: 9, alch: 2, alch2: 9, ripo: 6, pfund: 8, wucht: 6, todes: 10, ausd: 3, zaeh: 9, c1: 3, c2: 8, c3: 13, meuch: 5, scharf: 6, akro: 4, beute: 3, sparsam: 6, schl: 2, echo: 5 },

  /* ---------- Beistand ---------- */
  kaempfer(a) { const n = a.npc; return !!(n && n.wp && (n.at || 0) >= 26 && (n.g || /wach|wächter|söldner|ritter|paladin|miliz|torh|soldat|hauptmann|rottmeister|großmeister|vogt|orden/i.test(n.n))); },
  verfolger() { const p = G.p; return G.nah.filter(q => q.mon && q.foe && q.hp > 0 && q.st === 'chase' && q.zone === G.zone && !(q.m && q.m.peace) && dist2(q, p) < 17); },
  RUFE: ['Hinter mich!', 'Lauf weiter, den nehme ich!', 'Waffen raus, wir haben Besuch!', 'Finger weg von ihm!', 'Den hole ich mir!'], DANACH: ['Weg ist er. Pass besser auf dich auf.', 'Bring sie das nächste Mal nicht mit.', 'Zurück auf den Posten.', 'Das war meine gute Tat für heute.'],
  hilfe(dt) {
    this.hu = (this.hu || 0) - dt; if (this.hu > 0 || !G.nah || G.mode !== 'play') return; this.hu = .35; const p = G.p, V = p.hp > 0 ? this.verfolger() : [];
    for (const a of G.nah) { if (!a.npc || a === p) continue; if (a.hilf) { const o = a.posten, weit = Math.hypot(a.x - o[0], a.z - o[1]), ziel = a.zf && a.zf.hp > 0 && a.zf.st === 'chase'; if (weit > 30 || !ziel && !V.some(q => dist2(q, a) < 16)) { a.zf = null; a.hk = null; a.zw = 1.2; if (!a.fertig) { a.fertig = 1; if (a.schlug && dist2(a, p) < 18 && G.t - (this.rt || -99) > 5) { this.rt = G.t; G.say(a, pick(this.DANACH)); } } if (!a.seit) a.seit = G.t; if (weit < 1.4 || a.st === 'knock' || G.t - a.seit > 9) this.entlasse(a); /* den Rest des Weges kennt der Tagesablauf */ } else a.fertig = a.seit = 0; continue; }
      if (!V.length || a.helfer || a.foe || a.zone !== G.zone || a.st === 'knock' || a.hp <= 0 || /sleep|ground|knock|dead/.test(a.act) || !this.kaempfer(a) || dist2(a, p) > 25) continue; const q = V.find(q => dist2(q, a) < 18); if (!q) continue;
      a.hilf = a.helfer = 1; a.posten = [a.x, a.z]; a.blick = a.yaw; a.zf = q; a.hk = null; a.zw = 1; a.fertig = a.schlug = a.seit = 0; a.path = null; if (a.weapon) { a.drawn = 1; AU.at('draw', a, .5); } if (G.t - (this.rt || -99) > 4) { this.rt = G.t; G.say(a, pick(this.RUFE)); } }
  },
  entlasse(a) { a.hilf = a.helfer = 0; a.zf = a.hk = null; a.drawn = 0; a.st = 'routine'; a.arr = 0; a.path = null; a.foe = 0; a.spd = 0; delete a.posten; delete a.blick; },
  /* Erfahrung gibt es nur für das, was man selbst geleistet hat: Wer die Wache kämpfen lässt, lernt nichts dabei */
  verdienst(t, src) { if (!src || !src.hilf) return 1; const q = (t.hs || 0) / Math.max(1, t.hpMax); return q >= .4 ? 1 : q >= .12 ? .4 : 0; }
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Kunde.tick(dt); Kunde.hilfe(dt); }; }
{ const h0 = window.hurt; window.hurt = (t, dmg, src, o) => { const v = t.hp; if (src && src.hilf) src.schlug = 1; const r = h0(t, dmg, src, o); if (t.mon && src && src === G.p) t.hs = (t.hs || 0) + Math.max(0, v - Math.max(0, t.hp)); return r; }; }
{ const i0 = Content.install; Content.install = () => { i0(); const r0 = G.restore, f0 = G.fresh; G.restore = s => { const r = r0(s); Kunde.lade(); if (!G.flag.kk) { Kunde.nachtrag(); Kunde.sichere(); } return r; }; G.fresh = (...a) => { const r = f0(...a); Kunde.lade(); return r; }; }; }
