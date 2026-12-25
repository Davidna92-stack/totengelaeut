'use strict';
/* Fassung 14: das rechte Maß. Erfahrung, Gold, Ausrüstung und Ränge sind aufeinander abgestimmt, damit man in keinem Gebiet zu früh zu stark oder zu reich ist.
   Lädt nach allen Inhalten und vor der Oberfläche. Die Erfahrungskurve selbst steht in game.js (xpFor), die Beutewerte in beute.js. */

/* ---------- Rüstungen ---------- */
/* Gildenrüstungen haben feste Werte je Rang, alles andere wird oberhalb von zwanzig gestaucht. Vorher machte der zweite Rang gegen das ganze Tal unverwundbar. */
{ const R = { wacht: [27, 37, 48, 58, 68], schilf: [25, 35, 45, 55, 65], lampe: [22, 33, 43, 53, 63], pal: [54, 60, 66, 72, 80], mag: [46, 53, 59, 65, 73], soe: [52, 58, 64, 70, 78] }, fest = {}; for (const g in R) R[g].forEach((a, i) => fest[g + (i + 1)] = a);
  for (const k in IT) { const it = IT[k]; if (it.t !== 'a' || it.gen || it.hoch) continue; it.a = fest[k] || (it.a > 20 ? Math.round(20 + (it.a - 20) * .64) : it.a); } }

/* ---------- Ränge ---------- */
/* Jeder Rang braucht Stufe, Tat und Akt. Der Eid selbst verlangt Stufe fünf. */
const RANGMASS = { gilde: [[5, 1], [9, 2], [12, 2], [15, 3], [18, 3]], orden: [[14, 2], [15, 2], [17, 3], [19, 3], [21, 3]] };
for (const g in GEM) GEM[g].r.forEach((r, i) => { const [lv, akt] = RANGMASS[istO(g) ? 'orden' : 'gilde'][i], tat = r[2]; r[1] = lv; if (akt > 1 && i) { r[2] = () => G.ch >= akt && tat(); r[3] = `${r[3]}, ab Kapitel ${akt}`; } });
for (const [g, k, s] of [['wacht', 'isolde', 'Noch nicht. Der Eid wiegt mehr als du. Komm wieder, wenn dich kein Keiler mehr umwirft.'], ['schilf', 'korm', 'Das Moor nimmt jeden. Es gibt nur nicht jeden wieder her. Werde erst schwerer zu verschlucken.'], ['lampe', 'orlin', 'Von zehn Novizen unter Stufe fünf leben nach einem Jahr noch drei. Ich habe genug Kerzen für Novizen angezündet. Werde stärker.']]) { const T = NPC[k] && NPC[k].top.find(x => x.id === 'join'); if (!T) continue; const c0 = T.c; T.c = () => c0() && G.p.lvl >= 5; NPC[k].top.unshift(t('Ich will dazugehören.', ['>Ich will dazugehören.', s], { id: 'join0', k: 1, c: () => c0() && G.p.lvl < 5, f: () => UI.toast('Aufnahme ab Stufe 5') })); }

/* ---------- Gold ---------- */
/* Verkauf bringt wenig, Einkauf kostet. Gute Stücke werden mit ihrem Wert überproportional teurer. */
G.preis = (id, verkauf) => { const it = IT[id], v = it.v || 0; if (verkauf) return Math.max(1, Math.round(v * ({ t: .34, w: .10, b: .10, a: .10, r: .12 }[it.t] ?? .22))); const f = 'wba'.includes(it.t) ? v < 150 ? 1.25 : v < 600 ? 1.55 : 1.9 : it.t === 'r' ? 1.9 : it.i === 'potion' ? 1.6 : 1.2; return Math.max(1, Math.round(v * f * (1 - rabatt() / 100))); };
/* Eine Lektion beim Lehrer: fünf Punkte. Je weiter man ist, desto teurer. */
G.lehrgeld = v => 15 * lpk(v) + v;
for (const k in TALENT) if (TALENT[k][2]) TALENT[k][2] = Math.round(TALENT[k][2] * 1.4 / 10) * 10;
/* Truhen: ein gutes Drittel weniger Münzen, wird beim ersten Öffnen verrechnet */
{ const t0 = Beute.truhe; Beute.truhe = function (c, items) { if (items.gold && !c.own && !c.hoch) items.gold = Math.max(3, Math.round(items.gold * .6)); return t0.call(this, c, items); }; }

/* ---------- Alte Spielstände ---------- */
/* Die Stufe bleibt, der Fortschritt innerhalb der Stufe auch. Nur der Weg zur nächsten ist jetzt länger. */
{ const i0 = Content.install; Content.install = () => { i0(); const r0 = G.restore, f0 = G.fresh; G.fresh = (...a) => { const r = f0(...a); G.flag.mass = 1; return r; }; G.restore = s => { const r = r0(s), p = G.p; if (!G.flag.mass) { G.flag.mass = 1; const a = xpAlt(p.lvl - 1), b = xpAlt(p.lvl), u = xpFor(p.lvl - 1), o = xpFor(p.lvl); p.xp = Math.round(u + clamp((p.xp - a) / (b - a || 1), 0, .98) * (o - u)); if (G.flag.grab) G.flag.grab.xp = Math.round((G.flag.grab.xp || 0) * (o - u) / (b - a || 1)); } return r; }; }; }
