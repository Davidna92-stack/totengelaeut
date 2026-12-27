'use strict';
/* Musik: eingespielte Stücke statt erzeugter Töne, je Gegend, Tageszeit und Gefahr.
   Es spielt nicht dauernd etwas. Nach jedem Stück kommt Stille, in der man den Wald hört. Im Kampf steigt eigene Musik ein und klingt danach aus.
   Alle Stücke sind gemeinfrei (CC0), siehe README. Lädt nach music.js und vor audio.js. */
const LIEDER = { klage: 161, fernweh: 232, ernte: 212, winter: 300, wind: 87, oednis: 158, barde: 157, platz: 104, schenke: 104, gelage: 128, nacht: 250, grauen: 320, labyrinth: 132, keller: 86, abgrund: 146, glutberg: 127, hoehle: 136, gruft: 37, gesang: 163, kloster: 71, kampf1: 72, kampf2: 142, kampf3: 186, kampf4: 96, herr1: 125, herr2: 76, herr3: 87, jagd: 90, ende: 44, see: 81, trauer: 60, hades: 14 };
const WOMUSIK = {
  title: [['klage', 'winter'], 3, 6], tal: [['fernweh', 'ernte', 'oednis'], 35, 80], sued: [['oednis', 'fernweh', 'winter'], 35, 80], kueste: [['see', 'fernweh', 'ernte'], 35, 80], pass: [['winter', 'oednis', 'wind'], 30, 70],
  nacht: [['wind', 'nacht', 'oednis'], 40, 90], stadt: [['barde', 'platz', 'ernte'], 25, 60], stadtnacht: [['wind', 'klage', 'nacht'], 40, 90], hafen: [['see', 'barde', 'platz'], 25, 60], schenke: [['schenke', 'gelage', 'platz'], 8, 20],
  dunkel: [['hoehle', 'grauen', 'abgrund'], 20, 50], moor: [['grauen', 'wind', 'hoehle'], 25, 60], gruft: [['gruft', 'hoehle', 'abgrund'], 12, 30], stollen: [['keller', 'labyrinth', 'hoehle'], 15, 40], grotte: [['hoehle', 'abgrund', 'grauen'], 15, 40], nest: [['grauen', 'hoehle'], 15, 40], glut: [['glutberg', 'labyrinth'], 12, 30], eis: [['oednis', 'hoehle'], 15, 40], prunk: [['labyrinth', 'abgrund'], 12, 30], kloster: [['gesang', 'kloster'], 15, 40], tot: [['ende'], 60, 60],
};
const ZMUSIK = { tavern: 'schenke', gasthaus: 'schenke', schenke3: 'schenke', crypt: 'gruft', ahnen: 'gruft', ebba: 'gruft', kerker: 'gruft', mine: 'stollen', stollen: 'stollen', salz: 'stollen', hort: 'stollen', kanal: 'grotte', leucht: 'grotte', grotte: 'grotte', netz: 'nest', wurzel: 'nest', raeuber: 'stollen', spiegel: 'prunk', halle: 'prunk', eis: 'eis', schmelze: 'glut', abbey: 'kloster' };
const KAMPFMUSIK = ['kampf1', 'kampf2', 'kampf3', 'kampf4', 'jagd'], HERRMUSIK = ['herr1', 'herr2', 'herr3'];
Object.assign(MUS, {
  V: new Map(), D: {}, zz: 0, zuletzt: {}, ort2: null, neu: 0, still: 0, pf: 'musik/',
  /* laden und entpacken; lange Stücke mit etwas geringerer Abtastrate, das spart Speicher */
  hol(n) {
    if (this.V.has(n)) { const p = this.V.get(n); this.V.delete(n); this.V.set(n, p); return p; }
    const p = (async () => { try { const r = await fetch(this.pf + n + '.mp3'); if (!r.ok) return null; const a = await r.arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = (LIEDER[n] || 0) > 100 && O ? new O(2, 1, 32000) : AU.c; return await new Promise((ok, no) => { const q = d.decodeAudioData(a, ok, no); if (q && q.then) q.then(ok, no); }); } catch (e) { return null; } })();
    this.V.set(n, p); p.then(b => { if (!b) this.V.delete(n); }); for (const k of [...this.V.keys()]) if (this.V.size > 4 && k !== n && !Object.values(this.D).some(z => z && z.n === k) && k !== this.kn) this.V.delete(k); return p;
  },
  async an(d, n, ein, laut, ab = 0, loop = 0) {
    const z = this.D[d] = { n, warte: 1, z: ++this.zz }, b = await this.hol(n), c = AU.c; if (this.D[d] !== z) return; z.warte = 0; if (!b || !c) { z.aus = 1; return; }
    const now = c.currentTime, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = !!loop; s.connect(g); g.connect(AU.mu); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(laut, now + ein); ab = ab % b.duration; s.start(now, ab); Object.assign(z, { s, g, t0: now - ab, laut, ende: loop ? Infinity : now + b.duration - ab });
  },
  weg(d, sek) { const z = this.D[d]; this.D[d] = null; if (!z || !z.s) return 0; const now = AU.c.currentTime; try { z.g.gain.cancelScheduledValues(now); z.g.gain.setTargetAtTime(0, now, sek / 3.5); z.s.stop(now + sek * 1.7); } catch (e) { } return now - z.t0; },
  laut(d, v, sek) { const z = this.D[d]; if (!z || !z.g || z.soll === v) return; z.soll = v; const now = AU.c.currentTime; z.g.gain.cancelScheduledValues(now); z.g.gain.setTargetAtTime(v, now, sek / 3.5); },
  waehle(k, L) { let q = L.filter(n => n !== this.zuletzt[k]); if (!q.length) q = L; const n = this.zuletzt[k] === undefined ? q[0] : q[Math.random() * q.length | 0]; this.zuletzt[k] = n; return n; },
  gegend(M) {
    if (M === 'title') return 'title'; const p = G.p; if (!p) return null; if (p.hp <= 0 || G.mode === 'dead') return 'tot'; if (G.zone !== 'world') return ZMUSIK[G.zone] || (World.dun[G.zone] ? 'gruft' : null); const D = k => P[k] ? Math.hypot(p.x - P[k][0], p.z - P[k][1]) : 999, n = G.time < 5.5 || G.time > 20.6;
    if (D('gloam') < 62) return 'dunkel'; if (D('reed') < 60 && n || G.flag.drain && D('lake') < 60) return 'moor'; if (D('hafen') < 46) return n ? 'stadtnacht' : 'hafen'; if (D('town') < 48 || D('farm') < 26 || D('mittel') < 40 || D('ober') < 33) return n ? 'stadtnacht' : 'stadt'; if (p.z > 680 && p.z < 830 && p.y > 9 || p.y > 38) return 'pass'; return n ? 'nacht' : p.z > 990 ? 'kueste' : p.z > 304 ? 'sued' : 'tal';
  },
  /* Lohnt der Kampf eigene Musik? Eine einzelne Ratte tut es nicht. */
  ernst() { const p = G.p; let n = 0, w = 0; for (const a of G.nah || G.actors) if (a.foe && a.hp > 0 && a.st === 'chase' && a.zone === G.zone) { n++; w += a.mon ? Math.max(.15, 1 + ((a.m.lvl || 4) - p.lvl) * .22) : 1.2; } return n > 2 || w >= .8; },
  tick(M) {
    const c = AU.c, now = c.currentTime; if (this.ctx !== c) { this.ctx = c; this.D = {}; this.still = now + .4; this.ort2 = null; this.kan = this.kaus = 0; if (!SMP.ready && !SMP.bank) SMP.build(c); }
    const herr = M === 'boss', gef = (herr || M === 'fight') && G.p && G.p.hp > 0; if (gef) { this.kan = this.kan || now; this.kaus = now; } else if (now - (this.kaus || 0) > 1.5) this.kan = 0;
    const K = this.D.k; if (!K && gef && now - this.kan > (herr ? .05 : .9) && (herr || this.ernst())) { let n = this.kn, ab = 0; if (herr) { n = this.waehle('herr', HERRMUSIK); } else if (this.kl && now - this.kl[2] < 45) { [n, ab] = this.kl; } else if (!n) n = this.waehle('kampf', KAMPFMUSIK); this.an('k', n, ab ? 1.2 : .25, herr ? 1.25 : 1.15, ab, 1); this.D.k.herr = herr; }
    else if (K && herr && !K.herr) { this.weg('k', 1.2); this.an('k', this.waehle('herr', HERRMUSIK), .4, 1.25, 0, 1); this.D.k.herr = 1; }
    else if (K && !gef && now - this.kaus > (K.herr ? 1.2 : 4.5)) { const t = this.weg('k', K.herr ? 5 : 4); this.kl = K.herr ? null : [K.n, t, now]; this.kn = K.herr ? this.kn : null; this.still = Math.max(this.still, now + 7); }
    const kampf = !!this.D.k; if (!this.kn && !kampf && now > 25) { this.kn = this.waehle('kampf', KAMPFMUSIK); this.hol(this.kn); }
    /* Ruhige Musik: wechselt erst, wenn man wirklich woanders ist */
    const w = this.gegend(M); if (w && w !== this.ort2) { if (w !== this.nw) { this.nw = w; this.nt = now; } if (now - this.nt > (this.ort2 === null || w === 'title' || w === 'tot' ? 0 : ZMUSIK[G.zone] || ZMUSIK[this.oz] ? .8 : 5)) { const alt = this.ort2, R = WOMUSIK[w][0], z = this.D.r; this.ort2 = w; if (!(z && R.includes(z.n))) { this.weg('r', w === 'tot' ? 1 : 4); this.still = now + (alt === null || w === 'tot' ? .3 : 3 + Math.random() * 4); } } } else this.nw = w; this.oz = G.zone;
    const z = this.D.r; if (z) { if (z.aus || z.s && now > z.ende - .05) { this.D.r = null; const q = WOMUSIK[this.ort2] || WOMUSIK.tal; this.still = now + (z.aus ? 20 : q[1] + Math.random() * (q[2] - q[1])); } else this.laut('r', kampf || gef && now - this.kan > .5 ? 0 : 1.15, kampf ? 1.4 : 5); }
    else if (this.ort2 && !kampf && now > this.still) { const q = WOMUSIK[this.ort2]; this.an('r', this.waehle(this.ort2, q[0]), this.ort2 === 'title' ? .3 : 2.5, 1.15); }
  },
  /* zweite Phase eines Herrn: die Musik legt zu */
  wut() { if (this.D.k && this.D.k.n !== 'herr3') { this.weg('k', 1); this.an('k', 'herr3', .3, 1.3, 0, 1); this.D.k.herr = 1; } },
  /* Wenn sein Name fällt: ein leises Motiv, das man immer wieder heraushört */
  async hades(v = .38) { const c = AU.c; if (!c || c.currentTime - (this.ht || -99) < 40) return; this.ht = c.currentTime; const b = await this.hol('hades'); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(AU.m); g.connect(AU.ms); s.start(); this.laut('r', .25, 1.5); },
});
