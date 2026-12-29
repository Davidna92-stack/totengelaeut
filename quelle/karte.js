'use strict';
/* Karte: Jeder hat eine Grundkarte und mehrere Lagekarten, lernt David kennen, öffnet sich oder macht zu (Autor-und-Direktor-GDD, Abschnitte 5 bis 8; Logik-GDD, Abschnitte 3 bis 7). Ein System für alle, die Karten selbst liegen in textneu.js (KARTEI, gebaut aus bau/autor/kartei).
   KARTEI[k] = { g Grundstimmung, h Haltung −2 bis 2, r { Tür: [Grüße] }, z [Satz beim Zumachen, Weg zurück], L [[Name, Bedingung, Stimmung, Haltung, [Grüße]]] }.
   Türen: 0 fremd, 1 gehört, 2 bekannt, 3 vertraut, 4 Freund. Gehörtes öffnet höchstens Tür 1, Vertrauen gibt es nur für Selbsterlebtes. Wer für einen Auftrag gebraucht wird, macht nie ganz zu.
   Gespeichert in G.flag.nk { Person: [Punkte, letzter Tag, Gesprächstage, zu bis Tag, Gruß-Tag, Lage, Lage bis Tag] }. Lädt nach herz.js. */
const Karte = {
  AB: [0, 0, 2, 5, 9], LEER: {},
  F() { return G.flag.nk || (G.flag.nk = {}); }, M(k) { const F = this.F(); return F[k] || (F[k] = [0, 0, 0, 0, 0, 0, 0]); }, da(k) { return (G.flag.nk || this.LEER)[k]; },
  von(k) { return typeof KARTEI !== 'undefined' && KARTEI[k] || this.LEER; },
  gehoert(k) { return typeof Merk !== 'undefined' && !!Merk.zettel(k, 1); },
  weiss(k, art, v = 1) { const M = G.flag.mz, q = M && M.Z[k]; if (q) for (const nr in q) { const t = M.T[nr]; if (t && t.a === art && q[nr][0] >= v && !Merk.alt(t)) return true; } return false; },
  nah(k) { const m = this.da(k), kennt = G.flag['m_' + k]; let s = (m ? m[0] : 0) + (this.von(k).h || 0) * .5, n = 0; if (kennt || m && m[0] > 0) { n = 1; while (n < 4 && s >= this.AB[n + 1]) n++; } else if (this.gehoert(k)) n = 1; const b = typeof Merk !== 'undefined' && Merk.zettel(k); if (b && b.offen) n = Math.min(n, b.v === 2 ? 1 : 2); return n; },
  tage(k) { const m = this.da(k); return m ? m[2] : 0; },
  name: a => (typeof Merk !== 'undefined' ? Merk.kurz(a.npc.n || a.n) : a.n),
  melde(k, vor) { const a = G.npc[k], n = this.nah(k); if (!a || n === vor) return; const s = this.name(a); if (n > vor && n > 1) UI.toast([0, 0, `${s} kennt dich jetzt`, `${s} vertraut dir`, `Auf ${s} kannst du zählen`][n]); else if (n < vor && vor > 1) UI.toast(`${s} ist dir gegenüber vorsichtiger geworden`); },
  plus(k, n) { const v = this.nah(k), m = this.M(k); m[0] = clamp(m[0] + n, -6, 14); this.melde(k, v); },
  /* Jemand stellt David vor: Der Name kommt mit, auch der gute oder schlechte Ruf des Vermittlers */
  vor(k, von) { G.flag['vg_' + k] = von; const m = this.M(k); m[0] = Math.max(m[0], 1); }, durch(k, von) { return G.flag['vg_' + k] === von || !von && !!G.flag['vg_' + k]; },
  schliess(k, tage, satz) { const m = this.M(k); m[3] = G.day + (+tage || 1); m[0] = Math.min(m[0], 1); if (satz) G.flag['zu_' + k] = satz; const a = G.npc[k]; if (a) { UI.toast(`${this.name(a)} will nicht mehr mit dir reden`); } }, auf(k) { const m = this.M(k); m[3] = 0; delete G.flag['zu_' + k]; },
  zu(a) { const m = this.da(a.k); if (!m || !m[3] || G.day >= m[3]) return null; if (typeof Merk !== 'undefined' && Merk.braucht(a)) return null; return G.flag['zu_' + a.k] || (this.von(a.k).z || [])[0] || 'Nicht heute. Komm wieder, wenn du weißt, was du mir sagen willst.'; },
  /* Lagekarten: die erste, die gilt. „gesetzt“ kommt aus einem Gespräch und läuft nach Tagen ab */
  setz(k, name, tage) { const m = this.M(k); m[5] = name; m[6] = G.day + (+tage || 1); }, gesetzt(k, name) { const m = this.da(k); return !!m && m[5] === name && G.day < m[6]; },
  lage(k) { const L = this.von(k).L; if (L) for (const l of L) { try { if (this.gesetzt(k, l[0]) || l[1] && l[1]()) return l; } catch (e) { } } return null; }, ist(k, name) { const l = this.lage(k); return !!l && l[0] === name; },
  stimmung(k) { const l = this.lage(k); return l && l[2] || this.von(k).g || null; },
  /* Gruß: einmal am Tag, nicht am Tag des ersten Treffens. Erst die Lage, dann die Tür */
  gruss(a) { const k = a.k, m = this.M(k); if (!G.flag['m_' + k] || m[4] === G.day) return null; const neu = !m[1] || m[1] === G.day; m[4] = G.day; const l = this.lage(k); if (l && l[4] && l[4].length) return l[4][(Klug.zahl(k) + G.day) % l[4].length]; if (neu) return null; const R = this.von(k).r; if (!R) return null; for (let n = this.nah(k); n > 0; n--) if (R[n] && R[n].length) return R[n][(Klug.zahl(k) + G.day) % R[n].length]; return null; },
  /* Ein Gespräch an einem neuen Tag: Man kennt sich ein wenig besser, aber Plaudern allein macht niemanden zum Freund */
  tag(k) { const m = this.M(k); if (m[1] === G.day) return; m[1] = G.day; m[2]++; if (m[2] > 1 && m[0] < 4) this.plus(k, m[2] < 5 ? 1 : .5); }
};
{
  /* erst zu, dann Gruß, dann Themen */
  /* Neue Lage, neuer Tag: Plan unter einer Lagekarte geht vor allen anderen Plänen */
  Karte.plaene = () => { if (Karte.pl) return; Karte.pl = 1; if (typeof KARTEI !== 'undefined') for (const k in KARTEI) if (KARTEI[k].P && NPC[k]) { const n = NPC[k], misch = (N, von, bis) => { const T = n.day0 || n.day, drin = h => von < bis ? h >= von && h < bis : h >= von || h < bis; let e = null, g = null; for (const s of T) { if (s[0] <= bis && (!e || s[0] > e[0])) e = s; if (!g || s[0] > g[0]) g = s; } return [...T.filter(s => !drin(s[0]) && s[0] !== bis), ...N, [bis, ...(e || g).slice(1)]]; }; n.alt = [...KARTEI[k].P.map(([c, d, von, bis]) => { const P = von === undefined ? d : []; return [() => { if (!P.length) P.push(...misch(d, von, bis)); try { return !!c(); } catch (e) { return false; } }, P]; }), ...(n.alt || [])]; } };
  /* erst nach Content.install: tage.js zählt die Einträge in NPC.alt ab */
  const i0 = Content.install; Content.install = function () { const r = i0.apply(this, arguments); Karte.plaene(); return r; };
  /* Wie viele Tage ist es her, dass ein Merker gesetzt oder ein Auftrag fertig wurde? Nur für die, nach denen ein Text fragt (SEIT in textneu.js). In alten Spielständen: lange her */
  Karte.uhr = () => { if (!G.flag || !G.quests || typeof SEIT === 'undefined') return; const alt = !G.flag.sei, S = G.flag.sei || (G.flag.sei = {}); for (const q of SEIT) if (S[q] === undefined && (G.flag[q] || G.quests[q] && G.quests[q].done)) S[q] = alt ? -99 : G.day; };
  Karte.seit = q => { Karte.uhr(); const S = G.flag.sei; return S && S[q] !== undefined ? G.day - S[q] : -1; };
  const t0 = UI.talk; UI.talk = function (a) { if (a && a.npc && a.act !== 'sleep' && G.mode !== 'menu') { const sw = G.flag.schw, s = sw && a.npc.g === sw[0] && G.day < sw[1] ? sw[2] : G.flag['m_' + a.k] && Karte.zu(a); if (s) { G.talk = a; G.mode = 'talk'; show('talk'); show('hud', 0); this.clr(); G.focus = null; this.lines(a, [s], () => { this.closeTalk(); a.lookY = 0; }); return; } a.kgG = Karte.gruss(a); if (G.flag['m_' + a.k]) Karte.tag(a.k); else Karte.M(a.k)[1] = G.day; } return t0.apply(this, arguments); };
  /* NUR im Drehbuch: Solange die Bedingung gilt, hat er nur die genannten Gespräche */ const n0 = UI.topics; UI.topics = function (a) { const q = a && a.npc && a.npc.nur && a.npc.nur.find(([, c]) => { try { return c(); } catch (e) { return 0; } }); if (!q) return n0.apply(this, arguments); const alt = a.npc.top; a.npc.top = alt.filter(t => q[0].includes(t.id)); try { return n0.apply(this, arguments); } finally { a.npc.top = alt; } };
  const p0 = UI.topics; UI.topics = function (a) { const s = a && a.kgG; if (s && G.talk === a) { a.kgG = null; return this.lines(a, [s], () => p0.call(this, a)); } return p0.apply(this, arguments); };
  /* Wem David geholfen hat, der macht eine Tür weiter auf; eine Rettung öffnet zwei */
  const d0 = G.done; G.done = function (id) { const a = G.talk, neu = !(G.quests[id] && G.quests[id].done), r = d0.apply(this, arguments); if (neu && a && a.npc) Karte.plus(a.k, 3); return r; };
  const g0 = Herz.gerettet; Herz.gerettet = function (a, n) { const v = Herz.dankbar(a.k); g0.call(this, a, n); if (Herz.dankbar(a.k) > v) Karte.plus(a.k, v ? 1 : 5); };
  const h0 = Herz.art; Herz.art = function (a) { return Karte.stimmung(a.k) || h0.call(this, a); };
  /* Die Grundstimmung sieht man auch im Stehen */
  const Z = { 'ängstlich': 'angst', stolz: 'stolz', kalt: 'stolz', heiter: 'froh', bitter: 'muede', krank: 'wund', feindlich: null, 'mürrisch': null, sanft: null }, z0 = Laune.zug; Laune.zug = function (a) { const g = a.k && Karte.stimmung(a.k); return g && Z[g] !== undefined ? a.ns && a.ns.wes && a.ns.wes.alt ? 'alt' : Z[g] : z0.call(this, a); };
}
