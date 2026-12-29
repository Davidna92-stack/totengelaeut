'use strict';
/* Herz: Was mit jemandem geschieht, macht etwas mit ihm (Autor-und-Direktor-GDD, Abschnitte 4 und 5). Die Idee stammt von GAMYGDALA (TU Delft, MIT): Jeder hat Ziele, ein Ereignis hilft oder schadet einem Ziel, daraus entsteht ein Gefühl, und es klingt ab. Hier eigener, kleiner Code für alle Leute.
   Herz.ART: Grundstimmung je Person (aus der Personenkartei in textneu.js, sonst aus dem Namen gelost). Herz.fuehlt(a, gefühl, stärke) legt ein Gefühl an, Laune und Gesicht richten sich danach. Rettung: Wer von Monstern bedroht war und durch David lebt, reagiert nach seiner Art, vergisst es nie und erzählt es weiter.
   Worte: LAGEN aus textneu.js. Gespeichert in G.flag.hz { Kürzel: [Tag, Zahl der Rettungen, was schon gesagt ist] }. Lädt nach regiezeile.js. */
const Herz = {
  ARTEN: ['mürrisch', 'heiter', 'sanft', 'stolz', 'ängstlich'], HALB: { angst: 14, erleichtert: 26, wut: 30, trauer: 60, freude: 24 },
  art(a) { const k = typeof KARTEI !== 'undefined' && KARTEI[a.k]; return k && k.g || this.ARTEN[Klug.zahl(a.k) % this.ARTEN.length]; },
  fuehlt(a, g, s) { const H = a.hz || (a.hz = {}); H[g] = [Math.min(5, this.ist(a, g) + s), G.t]; },
  ist(a, g) { const h = a.hz && a.hz[g]; return h ? h[0] * Math.pow(.5, Math.max(0, G.t - h[1]) / (this.HALB[g] || 20)) : 0; },
  staerkst(a) { let b = null, w = 1; for (const g in a.hz || {}) { const v = this.ist(a, g); if (v > w) { w = v; b = g; } } return b; },
  M(k) { const F = G.flag.hz || (G.flag.hz = {}); return k ? F[k] : F; }, dankbar(k) { const m = this.M()[k]; return m ? m[1] : 0; },
   worte(a, wann) { const L = typeof LAGEN !== 'undefined' && LAGEN.rettung || {}, S = (L[this.art(a)] || L.sanft || {})[wann]; return S && S.length ? S[(Klug.zahl(a.k) + (this.dankbar(a.k) || 0)) % S.length] : null; },
  frei(a) { return a && a.npc && a.hp > 0 && !a.szene && !a.foe && a.act !== 'sleep' && !a.statist && !(a.look && (a.look.ghost || a.look.zomb)) && !/^kes_/.test(a.k); },
  u: 0,
  /* Bedrohlich ist, wer gerade jagt oder zuschlägt; Gegner aus Fleisch und Blut zählen mit, ein Duell zwischen Bekannten nicht */
  drohend(q) { return q && q.foe && q.hp > 0 && q.zone === G.zone && !q.eig && !q.npc && !(q.m && q.m.peace) && (q.st === 'chase' || !!q.atk); },
  tick(dt) {
    if ((this.u -= dt) > 0 || !G.zone || GLX.TROCKEN && !this.probe) return; this.u = .5; const p = G.p, B = G.actors.filter(q => this.drohend(q) && Math.hypot(q.x - p.x, q.z - p.z) < 60);
    for (const a of G.nah) { if (!a.hzG && !this.frei(a)) continue; const w = B.filter(m => Math.hypot(m.x - a.x, m.z - a.z) < 9); if (w.length) { const g = a.hzG || (a.hzG = { wer: [], n: 0 }); for (const m of w) if (!g.wer.includes(m)) g.wer.push(m); g.t = G.t; g.n = Math.max(g.n, w.length); this.fuehlt(a, 'angst', .8); continue; }
      const g = a.hzG; if (!g || G.t - g.t < 1.2 || B.some(m => Math.hypot(m.x - a.x, m.z - a.z) < 15)) continue; a.hzG = null; if (this.frei(a) && g.wer.some(m => m.hp <= 0) && G.t - g.t < 25 && Math.hypot(a.x - p.x, a.z - p.z) < 30) this.gerettet(a, g.n); }
  },
  gerettet(a, n) {
    const F = this.M(), m = F[a.k] || (F[a.k] = [0, 0, 0]); this.fuehlt(a, 'erleichtert', 4); if (m[0] === G.day && m[1]) { m[1]++; return; } m[0] = G.day; m[1]++; m[2] = 0; if (typeof Merk !== 'undefined') try { Merk.tat('hilfe', { x: a.x, z: a.z, o: a.k }); } catch (e) { } this.wart = { a, n, t: G.t };
  },
  /* erst zu ihm hin, dann reden: Wer gerade noch um sein Leben gerannt ist, läuft dem entgegen, der ihn gerettet hat */
  dank(dt) {
    const w = this.wart; if (!w) return; const a = w.a, p = G.p; if (!this.frei(a) || G.t - w.t > 40) { if (w.eig) a.eig = null; this.wart = null; return; } if (G.mode !== 'play' || G.fight || p.drawn && G.t - w.t < 1) return; const L = w.n >= 3 && this.worte(a, 'umzingelt') || this.worte(a, 'sofort'); if (!L) { this.wart = null; return; }
    if (!w.eig) { w.eig = 1; if (a.auf && typeof Verhalten !== 'undefined' && Verhalten.fertig) try { Verhalten.fertig(a); } catch (e) { } a.eig = (_, d) => { const x = p.x - a.x, z = p.z - a.z, l = Math.hypot(x, z) || 1, v = l > 1.7 ? Math.min(3.4, l * 1.3) : 0; a.yaw += clamp(angDiff(a.yaw, Math.atan2(x, z)), -6 * d, 6 * d); if (v) { const nx = a.x + x / l * v * d, nz = a.z + z / l * v * d; if (!World.inside(nx, a.y + .8, nz, .3)) { a.x = nx; a.z = nz; } a.y = World.ground(a.x, a.z, a.y + .5); } a.spd = v; a.act = v > 2.2 ? 'run' : v > .2 ? 'walk' : 'idle'; }; }
    if (Math.hypot(a.x - p.x, a.z - p.z) < 2.1 && p.spd < 5) { a.eig = null; this.wart = null; this.rede(a, L); }
  },
  rede(a, L) { G.talk = a; G.mode = 'talk'; show('talk'); show('hud', 0); UI.clr && UI.clr(); G.focus = null; UI.lines(a, L, () => { UI.closeTalk(); G.save(); }); },
  /* am nächsten Tag und nach einer Woche kommt es noch einmal zur Sprache, einmal je Rettung */
  spaeter(a) { const m = this.M()[a.k]; if (!m || !m[1] || m[2] === 2) return null; const d = G.day - m[0], w = d >= 5 ? 'woche' : d >= 1 ? 'morgen' : null; if (!w || w === 'morgen' && m[2] >= 1) return null; const L = this.worte(a, w); if (!L) return null; m[2] = w === 'woche' ? 2 : 1; return L; }
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); try { Herz.tick(dt); Herz.dank(dt); } catch (e) { if (!Herz.weh) { Herz.weh = 1; console.warn('Herz', e); } } }; }
{ const w0 = Laune.wahl, Z = { angst: 'angst', erleichtert: 'muede', wut: 'zorn', trauer: 'muede', freude: 'froh' }; Laune.wahl = function (a) { const g = a.hz && Herz.staerkst(a); return g && Z[g] || w0.call(this, a); }; }
/* Wer ihm sein Leben verdankt, sagt es beim nächsten Gespräch zuerst */
{ const t0 = UI.topics; if (t0) UI.topics = function (a, ...r) { const L = a && a.k && Herz.spaeter(a); if (!L) return t0.call(this, a, ...r); this.lines(a, L, () => t0.call(this, a, ...r)); }; }
/* Dankbare Händler nehmen weniger */
if (typeof Merk !== 'undefined' && Merk.preis) { const p0 = Merk.preis; Merk.preis = function (a) { return p0.call(this, a) * (a && Herz.dankbar(a.k) ? .8 : 1); }; }
