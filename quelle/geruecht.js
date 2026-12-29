'use strict';
/* Gerücht: Wie schnell redet die Welt über etwas? (Davids Auftrag 29.12., 16:05; Logik-GDD, Abschnitt 3; Autor-und-Direktor-GDD, „Gerüchte nach Gewicht“)
   heftig: Mord, Brand, Ungeheuer. Drei Stationen am Tag, am nächsten Tag weiß es das ganze Lager. mittel: eine Station am Tag. klein: nur wer mit dem Betroffenen zusammensitzt. geheim: Keiner redet, denn es würde beide etwas kosten. Ein Geheimnis kommt nur ab und zu heraus, frühestens am dritten Tag, nie zwei in fünf Tagen; hat David selbst geplaudert, fast sicher.
   Geruecht.neu(id, gewicht, satz, person) · Geruecht.weiss(k, id) · Geruecht.raus(id) · Geruecht.verrat(id). Gespeichert in G.flag.grt { id: { w, s, o, d Tag, r Tag, an dem es herauskam, K { Person: [Tag, schon gesagt] } } }. Lädt nach gemuet.js. */
const Geruecht = {
  DAUER: { heftig: 14, mittel: 7, klein: 3, geheim: 1e9 }, WEIT: { heftig: 40, mittel: 15, klein: 6, geheim: 0 }, ZAHL: { heftig: [12, 8, 3], mittel: [4, 6, 1], klein: [1, 2, 1] },
  AN: ['Hast du es schon gehört? ', 'Weißt du, was sie erzählen? ', 'Alle reden davon. ', 'Ich weiß nicht, ob du es weißt. '],
  F() { return G.flag.grt || (G.flag.grt = {}); }, da(id) { return (G.flag.grt || {})[id]; }, weiss(k, id) { const g = this.da(id); return !!(g && g.K[k]); }, raus(id) { const g = this.da(id); return !!(g && g.r); }, tag: () => Math.floor(G.day + (G.time - 6) / 24),
  neu(id, w, s, o) { const F = this.F(); if (F[id]) return; if (!this.DAUER[w]) w = 'mittel'; const g = F[id] = { w, s: s || '', o: o || (G.talk && G.talk.k) || '', d: this.tag(), K: {} }, p = G.p, r = this.WEIT[w]; if (r) for (const k in G.npc) { const a = G.npc[k]; if (a.zone === G.zone && Math.hypot(a.x - p.x, a.z - p.z) < r && a.hp > 0 && a.act !== 'sleep' && !a.npc.ghost) g.K[k] = [this.tag(), 0]; } if (g.o && w !== 'geheim') g.K[g.o] = [this.tag(), 1]; },
  /* David hat es selbst jemandem erzählt */
  verrat(id, k) { const g = this.da(id); if (!g || g.r) return; g.v = 1; if (k) g.K[k] = [this.tag(), 1]; },
  heraus(id) { const g = this.da(id); if (!g || g.r) return; g.r = this.tag(); g.w = 'mittel'; g.d = this.tag(); G.flag['raus_' + id] = 1; this.F()._l = this.tag(); const a = G.npc[g.o]; if (a) g.K[g.o] = [this.tag(), 1]; },
  /* einmal am Tag, um sechs Uhr früh */
  wandern() {
    const F = this.F(), t = this.tag(); for (const id in F) { const g = F[id]; if (id[0] === '_') continue; if (g.w === 'geheim') { const alt = t - g.d; if (alt < 3 && !g.v || t - (F._l || -99) < 5 && !g.v) continue; const w = hash2(Klug.zahl(id), t); if (g.v ? w < .7 : alt < 25 && w < .05) this.heraus(id); continue; }
      if (t - g.d > this.DAUER[g.w]) continue; const [n, m, runden] = this.ZAHL[g.w]; for (let r = 0; r < runden; r++) { const K = Object.keys(g.K).filter(k => G.npc[k]); for (let i = 0; i < Math.min(n, K.length); i++) { const k = K[(hash2(Klug.zahl(id) + i * 13 + r * 5, t) * K.length) | 0]; if (!k || typeof Merk === 'undefined') continue; for (const j of Merk.beisammen(k, [[8, 12.5, 19.5], [12.5, 19.5, 8], [19.5, 8, 12.5]][r % 3]).slice(0, m)) if (!g.K[j]) g.K[j] = [t, 0]; } } }
  },
  /* ein Satz vorweg: nur wer es weiß, einmal je Person, und nur jeder Zweite redet überhaupt darüber */
  satz(a) { const F = G.flag.grt; if (!F || !G.flag['m_' + a.k]) return null; for (const id in F) { const g = F[id], q = g.K && g.K[a.k]; if (!q || q[1] || !g.s || g.o === a.k || g.w === 'geheim' || this.tag() - g.d > this.DAUER[g.w]) continue; q[1] = 1; if ((Klug.zahl(a.k + id) & 1) && g.w !== 'heftig') continue; return this.AN[Klug.zahl(a.k + id) % this.AN.length] + g.s; } return null; },
  tick() { if (!G.p || G.mode !== 'play' || !G.flag.grt) return; const t = this.tag(), F = G.flag.grt; if (F._t === undefined) F._t = t; if (t > F._t) { for (let n = Math.min(6, t - F._t); n > 0; n--) { F._t = t - n + 1; this.wandern(); } F._t = t; } else if (t < F._t) F._t = t; }
};
{
  let u = 0; const t0 = Content.tick; Content.tick = dt => { t0(dt); if ((u += dt) > 1) { u = 0; try { Karte.uhr(); Geruecht.tick(); } catch (e) { if (!Geruecht.weh) { Geruecht.weh = 1; console.warn('Gerücht', e); } } } };
  const g0 = Karte.gruss; Karte.gruss = function (a) { return g0.call(this, a) || Geruecht.satz(a); };
  /* Was ohnehin heftig ist, spricht sich von selbst schnell herum */
  if (typeof Merk !== 'undefined') { const m0 = Merk.tat; Merk.tat = function (a, o) { const nr = m0.call(this, a, o); if (a === 'mord' && o && o.o && G.npc[o.o]) Geruecht.neu('mord_' + o.o, 'heftig', `${Merk.kurz(G.npc[o.o].npc.n)} ist tot. Umgebracht.`, o.o); return nr; }; }
}
