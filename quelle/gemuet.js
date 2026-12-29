'use strict';
/* Gemüt: Was David fühlt (Davids Auftrag 29.12., 15:54; Autor-und-Direktor-GDD, „Davids Gemüt“). Gespräche und Taten ändern es, die Zeit nimmt es wieder. Man sieht es an Haltung und Gesicht, und Gespräche können danach fragen: Gemuet.ist('wut') >= 3.
   Sechs Gefühle, je 0 bis 5: Angst, Wut, Trauer, Schuld, Hoffnung, Kälte. Halbwertszeit in Tagen. Gespeichert in G.flag.gmt { Gefühl: [Stärke, Zeitpunkt] }. Lädt nach karte.js. */
const Gemuet = {
  HALB: { angst: .35, wut: .5, trauer: 3, schuld: 8, hoffnung: 2, kaelte: 12 },
  /* so heißt es im Drehbuch → so fühlt es sich in David an, mit Gewicht */
  AUS: { schock: ['angst', 1], angst: ['angst', .9], erschrocken: ['angst', .7], ekel: ['angst', .4], schmerz: ['angst', .4], wut: ['wut', .9], trauer: ['trauer', .9], scham: ['schuld', .7], schuld: ['schuld', .9], erleichtert: ['hoffnung', .7], freude: ['hoffnung', .7], zuneigung: ['hoffnung', .6], stolz: ['hoffnung', .4], misstrauen: ['kaelte', .3] },
  SAGT: { angst: ['David ist unruhig', 'David hat Angst'], wut: ['David ist gereizt', 'David ist wütend'], trauer: ['David ist bedrückt', 'David trauert'], schuld: ['David macht sich Vorwürfe', 'Die Schuld lässt David nicht los'], hoffnung: ['David atmet auf', 'David schöpft Hoffnung'], kaelte: ['David wird stiller', 'David lässt nichts mehr an sich heran'] },
  F() { return G.flag.gmt || (G.flag.gmt = {}); }, jetzt: () => G.day + G.time / 24,
  ist(k) { const v = (G.flag.gmt || {})[k]; return v ? v[0] * Math.pow(.5, Math.max(0, this.jetzt() - v[1]) / this.HALB[k]) : 0; },
  setz(k, n) { this.F()[k] = [clamp(n, 0, 5), this.jetzt()]; }, plus(k, n) { if (!this.HALB[k]) return; this.setz(k, this.ist(k) + n); },
  staerkste(ab = 1.5) { let b = null, w = ab; for (const k in G.flag.gmt || {}) { const v = this.ist(k); if (v >= w) { w = v; b = k; } } return b; },
  wort() { const k = this.staerkste(); return k ? this.SAGT[k][this.ist(k) >= 3 ? 1 : 0] : 'David ist ruhig'; },
  /* Ein Satz, den David selbst sagt, zeigt, was in ihm ist: Es steigt bis dorthin, aber es summiert sich nicht. Hoffnung nimmt der Angst etwas weg */
  satz(g, n) { const q = this.AUS[g]; if (!q) return; const v = n * q[1]; if (v > this.ist(q[0])) this.setz(q[0], v); if (q[0] === 'hoffnung') for (const k of ['angst', 'wut']) if (this.ist(k) > .3) this.setz(k, this.ist(k) * .75); },
  haltung() { const k = this.staerkste(2.4); return k ? { angst: 'angst', wut: 'zorn', trauer: 'muede', schuld: 'muede', hoffnung: 'froh', kaelte: 'stolz' }[k] : null; }
};
{
  const a0 = Regie.an; Regie.an = function (a, t) { const r = a0.call(this, a, t); if (r && a && a.isP) Gemuet.satz(r[0], r[1]); return r; };
  const w0 = Laune.wahl; Laune.wahl = function (a) { const r = w0.call(this, a); return r || !a || !a.isP || a.drawn || G.fight || G.mode === 'cut' ? r : Gemuet.haltung(); };
  /* Taten: Rettung und erfüllte Aufträge geben Hoffnung, ein Mord Schuld und Kälte */
  const g0 = Herz.gerettet; Herz.gerettet = function (a, n) { g0.call(this, a, n); Gemuet.plus('hoffnung', 1.5); Gemuet.plus('schuld', -.7); Gemuet.plus('kaelte', -.6); };
  const d0 = G.done; G.done = function (id) { const neu = !(G.quests[id] && G.quests[id].done), r = d0.apply(this, arguments); if (neu) Gemuet.plus('hoffnung', .6); return r; };
  if (typeof Merk !== 'undefined') { const m0 = Merk.tat; Merk.tat = function (a, o) { if (a === 'mord') { Gemuet.plus('schuld', 2.5); Gemuet.plus('kaelte', 1.2); } else if (a === 'angriff') Gemuet.plus('schuld', 1); else if (a === 'dieb') Gemuet.plus('schuld', .5); return m0.call(this, a, o); }; }
  /* Schlaf nimmt der Angst und der Wut die Spitze */
  if (G.sleepTo) { const s0 = G.sleepTo; G.sleepTo = function () { for (const k of ['angst', 'wut']) if (Gemuet.ist(k) > .2) Gemuet.setz(k, Gemuet.ist(k) * .5); return s0.apply(this, arguments); }; }
  /* Hat ein Gespräch etwas in ihm verändert, steht es danach einmal da */
  const t0 = UI.talk; UI.talk = function (a) { Gemuet.vor = [Gemuet.staerkste(), Gemuet.staerkste() ? Gemuet.ist(Gemuet.staerkste()) >= 3 : 0]; return t0.apply(this, arguments); };
  const c0 = UI.closeTalk; UI.closeTalk = function () { const r = c0.apply(this, arguments), v = Gemuet.vor; if (v) { Gemuet.vor = null; const k = Gemuet.staerkste(); if (k && (k !== v[0] || (Gemuet.ist(k) >= 3) != v[1]) && G.mode === 'play') UI.toast(Gemuet.wort()); } return r; };
}
/* Gilde: Wer weiß, was David geworden ist? Die eigenen Leute sofort, wer seine Rüstung sieht, und nach ein paar Tagen spricht es sich herum. Jeder hat eine Einstellung dazu (KARTEI[k].gi = { wacht, schilf, lampe }, −2 bis 2) */
Object.assign(Karte, {
  gilde(k) { const g = G.p.guild, a = G.npc[k]; if (!g || !a) return null; const m = this.da(k); if (a.npc.g === g || m && m[7] === g) return g; const e = G.p.eq.a && IT[G.p.eq.a]; if (e && e.g === g && a.zone === G.zone && Math.hypot(a.x - G.p.x, a.z - G.p.z) < 14) { this.M(k)[7] = g; return g; } const t = G.flag.gilde_tag; return t && typeof Merk !== 'undefined' && G.day - t >= (Merk.lager(a.x, a.z) === 'karrow' ? 3 : 6) ? g : null; },
  neigung(k) { const g = this.gilde(k), q = g && this.von(k).gi; return q && q[g] || 0; },
  gildengruss(a) { const k = a.k, n = this.neigung(k), g = n && this.gilde(k), m = this.M(k); if (!n || m[8] === g) return null; m[8] = g; const L = typeof LAGEN !== 'undefined' && LAGEN.gilde && LAGEN.gilde[g], S = L && L[n > 0 ? 'mag' : 'hasst']; if (!S || a.npc.g === g) return null; const T = S[Herz.art(a)] || S.alle || []; return T.length ? T[Klug.zahl(k) % T.length] : null; }
});
{
  const n0 = Karte.nah; Karte.nah = function (k) { const v = n0.call(this, k), q = v > 0 && this.neigung(k); return q ? clamp(v + (q >= 2 ? 1 : q <= -2 ? -1 : 0), 1, 4) : v; };
  const g0 = Karte.gruss; Karte.gruss = function (a) { return G.flag['m_' + a.k] && this.gildengruss(a) || g0.call(this, a); };
  if (typeof Merk !== 'undefined') { const p0 = Merk.preis; Merk.preis = function (a) { const q = a ? Karte.neigung(a.k) : 0; return p0.call(this, a) * (1 - q * .08); }; }
  const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p && G.p.guild && !G.flag.gilde_tag) G.flag.gilde_tag = G.day; };
}
