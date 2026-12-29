'use strict';
/* Gildenhandel: Mit dem Rang bekommt man die bessere Ausrüstung nicht mehr geschenkt, man darf sie kaufen (Davids Auftrag 29.12., 17:27).
   Das Kleid zur Aufnahme gibt es weiter umsonst. Je Haus ein Händler im Lager und einer in Brackhafen. Er zeigt alles bis zum eigenen Rang, das Nächste sieht man grau, damit man weiß, worauf man spart.
   Lädt nach rang.js, kunde.js und ui.js. */
const Gildenhandel = {
  WER: { wacht: ['osk', 'alma'], schilf: ['tilda', 'c13'], lampe: ['ilse', 'b11'] }, an: 0,
  /* Preis der Rüstung je Stufe, für alle Häuser gleich; Waffen und Schmuck anteilig. Feinschliff im Balance-Blatt */
  STUFE: [0, 500, 1050, 1600, 2250, 2800, 3600], stufe(id) { for (const g in GEM) for (let i = 0; i < GEM[g].r.length; i++) if (GEM[g].r[i][4].includes(id)) return i; return 0; },
  preis(id) { const t = IT[id].t; return Math.max(5, Math.round(this.STUFE[this.stufe(id)] * (t === 'a' ? 1 : t === 'r' ? .45 : .55) / 5) * 5); },
  wer(g) { return NPC[this.WER[g][G.p && G.p.z > 304 ? 1 : 0]] || NPC[this.WER[g][0]]; },
  /* [Stück, Stufe, offen, hat er schon] */
  ware(g) { const r = rangVon(g), O = []; GEM[g].r.forEach((R, i) => { if (i) for (const id of R[4]) if (IT[id]) O.push([id, i, i <= r, has(id)]); }); const naechste = O.find(q => !q[2]); return O.filter(q => q[2] || naechste && q[1] === naechste[1]); },
  neu(g) { return this.ware(g).filter(q => q[2] && !q[3]).length; },
  kauf(g, id) { const p = G.p, q = this.ware(g).find(w => w[0] === id), c = this.preis(id); if (!q || !q[2] || q[3] || p.gold < c) return 0; p.gold -= c; G.give(id); const it = IT[id], e = p.eq; if (it.t === 'a' && (!e.a || IT[e.a].a < it.a)) G.equip(id); if ((it.t === 'w' || it.t === 'b') && (it.t === 'b' ? p.dex : p.str) >= it.s && (!e[it.t] || IT[e[it.t]].d < it.d)) G.equip(id); return 1; },
  laden(a) {
    const g = G.p.guild, p = G.p, W = this.ware(g), me = this; UI.open(a.n, { gold: 1 }); let st = -1; $('body').innerHTML = `<p class="note">${esc(GEM[g].n)}, Rang ${esc(rangName())}. Was grau ist, bekommst du erst später.</p><div class="li">` + W.map(([id, i, offen, hab]) => { const c = me.preis(id), h = i !== st ? `<h3>${esc(stufName(g, st = i))}</h3>` : ''; return h + UI.row({ a: `data-i="${id}"`, dis: !offen || hab || p.gold < c, it: IT[id], n: esc(IT[id].n), s: UI.small(id, 1), r: hab ? 'Hast du' : c + ' Gold' }); }).join('') + '</div>';
    const y = UI.sy2 || 0; UI.sy2 = 0; $('body').scrollTop = y; $('body').onclick = e => { const t = e.target.closest('button'); if (!t || t.disabled || !t.dataset.i) return; if (me.kauf(g, t.dataset.i)) { AU.play('coin'); UI.sy2 = $('body').scrollTop; me.laden(a); } }; }
};
{ /* Gespräche: dieselbe Frage bei jedem, die Antwort ist seine */
  const F1 = { osk: ['Was gibt die Rüstkammer her?', 'Schau hin. Anfassen erst, wenn du bezahlt hast.'], alma: ['Was gibt die Rüstkammer her?', 'Alles gezählt, alles geputzt. Zerkratz mir nichts.'], tilda: ['Hast du auch etwas nur für unsere Leute?', 'Unter dem Tisch. Und frag nicht, wer das vorher anhatte.'], c13: ['Hast du auch etwas nur für unsere Leute?', 'Hab ich. Der Letzte darin ist im Bett gestorben. Ehrlich.'], ilse: ['Habt Ihr etwas für meinen Rang?', 'Gewaschen, geflickt, gesegnet. In dieser Reihenfolge.'], b11: ['Habt Ihr etwas für meinen Rang?', 'Ja. Bitte nicht im Haus anzünden. Das hatten wir schon.'] };
  for (const g in Gildenhandel.WER) for (const k of Gildenhandel.WER[g]) if (NPC[k]) { const [q, s] = F1[k]; dazu(k, t(q, ['>' + q, s], { id: 'gildenladen', k: 1, c: () => G.p.guild === g && rangVon(g) > 0, f: () => { Gildenhandel.an = 1; }, shop: 1 })); }
  const s0 = UI.shop; UI.shop = function (a, sell) { return Gildenhandel.an && a && a.npc && G.p.guild && Gildenhandel.WER[G.p.guild].includes(a.k) ? Gildenhandel.laden(a) : s0.apply(this, arguments); };
  /* Nach der Beförderung einmal sagen, wo es jetzt etwas Besseres gibt */
  const c0 = Content.tick; Content.tick = dt => { c0(dt); if (G.p && G.flag.gh_neu && G.mode === 'play' && !G.after && !Szene.an && G.p.guild) { delete G.flag.gh_neu; if (Gildenhandel.neu(G.p.guild)) UI.toast(`${Gildenhandel.wer(G.p.guild).n} verkauft dir jetzt bessere Ausrüstung.`, 6); } };
  const t0 = UI.topics; UI.topics = function () { Gildenhandel.an = 0; return t0.apply(this, arguments); };
}
