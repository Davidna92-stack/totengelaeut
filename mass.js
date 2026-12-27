'use strict';
/* Fassung 14: das rechte Maß. Erfahrung, Gold, Ausrüstung und Ränge sind aufeinander abgestimmt, damit man in keinem Gebiet zu früh zu stark oder zu reich ist.
   Lädt nach allen Inhalten und vor der Oberfläche. Die Erfahrungskurve selbst steht in game.js (xpFor), die Beutewerte in beute.js. */

/* ---------- Rüstungen ---------- */
/* Gildenrüstungen haben feste Werte je Rang, alles andere wird oberhalb von zwanzig gestaucht. Vorher machte der zweite Rang gegen das ganze Tal unverwundbar. */
{ const R = { wacht: [18, 35, 43, 51, 60], schilf: [17, 33, 41, 49, 58], lampe: [15, 31, 39, 47, 56], pal: [50, 53, 58, 64, 71], mag: [43, 46, 51, 57, 64], soe: [48, 51, 56, 62, 69] }, fest = {}; for (const g in R) R[g].forEach((a, i) => fest[g + (i + 1)] = a);
  for (const k in IT) { const it = IT[k]; if (it.t !== 'a' || it.gen || it.hoch) continue; it.a = fest[k] || (it.a > 20 ? Math.round(20 + (it.a - 20) * .64) : it.a); } }

/* ---------- Feste Stücke ---------- */
/* Jede Waffe und Rüstung mit eigenem Namen ist für eine bestimmte Stufe gedacht, und die richtet sich nach ihrem Fundort. Die Zahl ist diese Stufe.
   Vorher lagen im ersten Tal Stücke für Stufe 16 bis 19. */
/* Regel: Gutes darf man finden, das Beste einer Zeit gibt es nur bei den Gilden, über die Ränge. */
const STUECK = { nagel: 2, kurz: 2.6, axt: 4, saebel: 4.8, saufeder: 5.2, koenigsdorn: 5.6, wolfszahn: 5.8, flegel: 5.6, wachschwert: 5.8, sense: 5.8, kolben: 6.4, flammenz: 7, ohneland: 8, klinge: 8.4, bartaxt: 8.8, khammer: 8.8, hellebarde: 9.3, zweih: 9.8, wurmspeer: 10.8, elfnamen: 11.2, elsterd: 11.4, glasklinge: 11.8, riesenk: 11.8, bidenh: 12.2, henker: 13, glocke: 13.5, glutaxt: 14.2, schuldschwert: 14.2, doppelaxt: 14.6, anker: 16.2, frostdorn: 16.8, tidenklinge: 16.8, almut1: 17.6, almut2: 17.6, ghammer: 18.8, koenigsgold: 19.6,
  jagdbogen: 5.4, jagdbogen8: 6, lbogen: 7.4, hbogen: 8.8, hornbogen: 10.4, rotbogen: 12, sturmbogen: 15.4, almutb: 17.6, leder: 4.2, banditenr: 4.8, kroete: 4.9, pelz: 7, ohneplatte: 8, kette_r: 8.6, schuppen: 11.6,
  /* Gilden: je Rang etwa drei Stufen über dem, was man zur selben Zeit findet */
  wacht1: 5.2, schilf1: 5.1, lampe1: 4.5, schilf3: 12.8, lampe3: 12.2, rw_w1: 6.8, rs_w1: 6.8, rl_w1: 6.8, rw_w3: 13.6, rs_b3: 13.6, rl_w3: 13.4, rw_w5: 20.6, rs_w5: 20.6, rs_b5: 20.6, rl_w5: 20.4, eidklinge: 17, kreisstab: 16.8, rottaxt: 17, rp_w4: 19.8, rm_w4: 19.6, ro_w4: 19.8, rp_w5: 23, rm_w5: 23, ro_w5: 23 };
const stufeVon = id => { const it = IT[id]; if (!it) return 0; if (STUECK[id]) return STUECK[id]; if (it.lv) return it.lv; return it.t === 'w' ? ((it.two ? it.d / 1.2 : it.d) - 10) / 3.6 : it.t === 'b' ? (it.d - 9) / 3.4 : it.t === 'a' ? (it.a - 7) / 2.75 : 0; };
for (const k in STUECK) { const it = IT[k], L = STUECK[k]; if (!it) continue; const selten = (it.rar || 0) >= 3 || (it.v || 0) > 1000; if (it.t === 'a') it.a = Math.round(7 + 2.75 * L); else { const q = clamp(it.s / it.d, .45, .95); it.d = Math.round((it.t === 'b' ? 9 + 3.4 * L : (10 + 3.6 * L) * (it.two ? 1.2 : 1) * (it.mg ? .84 : 1)) * (selten ? 1.05 : 1)); it.s = Math.max(0, Math.round(it.d * q)); } it.v = Math.round((L * L * 4 + 50) * (selten ? 1.7 : 1.1)); }
/* Was gewöhnlich zu haben ist, von schwach nach stark. Zu gute Stücke in Läden, Truhen und Taschen werden gegen das Passende getauscht. */
const LEITER = { w1: ['kurz', 'axt', 'saebel', 'wachschwert', 'kolben', 'klinge', 'bartaxt'], w2: ['saufeder', 'flegel', 'khammer', 'hellebarde', 'zweih', 'bidenh', 'henker', 'doppelaxt'], b: ['bogen', 'lbogen', 'hornbogen', 'rotbogen', 'sturmbogen'], a: ['leder', 'kette_r', 'schuppen'] };
const passendZu = (id, max) => { const it = IT[id]; if (!it || !'wba'.includes(it.t) || stufeVon(id) <= max) return id; const L = LEITER[it.t === 'w' ? (it.two ? 'w2' : 'w1') : it.t]; let b = L[0]; for (const k of L) if (stufeVon(k) <= max) b = k; return stufeVon(b) <= max ? b : null; };
{ const i0 = Content.install; Content.install = () => { i0(); const tausch = (o, max) => { for (const id of Object.keys(o)) { const n = passendZu(id, max); if (n === id) continue; const q = o[id]; delete o[id]; if (n) o[n] = Math.max(o[n] || 0, q); } };
  /* Läden: im Tal nur Einfaches, in der Südmark Gutes, an der Küste das Beste. Im ersten Akt noch eine Stufe weniger. */
  for (const k in NPC) { const s = NPC[k].shop; if (!s || !s.it) continue; const o = spotOf(NPC[k].day[0]); if (o.z > LAND2) continue; const r = Stufen.rahmen(o.x, o.z, zoneBei(o.x)); if (!r) continue; const max = o.z < 304 ? 8.8 : o.z < 836 ? 12.2 : 15.4; for (const c of ['it', 'c2', 'c3']) if (s[c]) for (const id of Object.keys(s[c])) if (IT[id] && 'wba'.includes(IT[id].t) && stufeVon(id) > (c === 'it' && o.z < 304 ? 5.5 : max)) { if (c === 'it' && stufeVon(id) <= max) (s.c2 = s.c2 || {})[id] = s.it[id]; delete s[c][id]; } }
  { const a = NPC.ansel; if (a && a.shop) a.shop.it.leder = 1; }
  for (const c of CHESTS) if (c[0] === null) tausch(c[4], Stufen.rahmen(c[1], c[2])[1] + 1.6 + ((c[5] || 0) > 3 ? .8 : 0)); for (const z in DUNLOOT) if (GRUND[z] && DUN[z] && DUN[z].land !== 2) for (const o of DUNLOOT[z]) tausch(o, GRUND[z][2] + 1.6);
  for (const k in MON) { const m = MON[k]; if (!m.loot || m.land === 2) continue; let hi = 0; for (const c in SPAWN) for (const s of SPAWN[c]) if (s[0] === k) hi = Math.max(hi, Stufen.rahmen(s[1], s[2])[1]); for (const z in DUNMON) if (GRUND[z] && Object.values(DUNMON[z]).includes(k)) hi = Math.max(hi, GRUND[z][2]); for (const q of QSPAWN) if (q[1] === k) hi = Math.max(hi, (Stufen.rahmen(q[2], q[3], zoneBei(q[2])) || [0, 0])[1]); if (hi) tausch(m.loot, hi + 2.4); } }; }

/* ---------- Ränge ---------- */
/* Jeder Rang braucht Stufe, Tat und Akt. Der Eid selbst verlangt Stufe fünf. */
const RANGMASS = { gilde: [[5, 1], [9, 2], [12, 2], [15, 3], [18, 3]], orden: [[14, 2], [15, 2], [17, 3], [19, 3], [21, 3]] };
for (const g in GEM) GEM[g].r.forEach((r, i) => { const [lv, akt] = RANGMASS[istO(g) ? 'orden' : 'gilde'][i], tat = r[2]; r[1] = lv; if (akt > 1 && i) { r[2] = () => G.ch >= akt && tat(); r[3] = `${r[3]}, ab Kapitel ${akt}`; } });
for (const [g, k, s] of [['wacht', 'isolde', 'Noch nicht. Der Eid wiegt mehr als du. Komm wieder, wenn dich kein Keiler mehr umwirft.'], ['schilf', 'korm', 'Das Moor nimmt jeden. Es gibt nur nicht jeden wieder her. Werde erst schwerer zu verschlucken.'], ['lampe', 'orlin', 'Von zehn Novizen unter Stufe fünf leben nach einem Jahr noch drei. Ich habe genug Kerzen für Novizen angezündet. Werde stärker.']]) { const T = NPC[k] && NPC[k].top.find(x => x.id === 'join'); if (!T) continue; const c0 = T.c; T.c = () => c0() && G.p.lvl >= 5; NPC[k].top.unshift(t('Ich will dazugehören.', ['>Ich will dazugehören.', s], { id: 'join0', k: 1, c: () => c0() && G.p.lvl < 5, f: () => UI.toast('Aufnahme ab Stufe 5') })); }

/* ---------- Gold ---------- */
/* Verkauf bringt wenig, Einkauf kostet. Gute Stücke werden mit ihrem Wert überproportional teurer. */
G.preis = (id, verkauf) => { const it = IT[id], v = it.v || 0; if (verkauf) return Math.max(1, Math.round(v * ({ t: .22, w: .07, b: .07, a: .07, r: .08 }[it.t] ?? .15))); const f = 'wba'.includes(it.t) ? v < 150 ? 1.5 : v < 600 ? 2.2 : 2.6 : it.t === 'r' ? 2.4 : it.i === 'potion' ? 2 : 1.3; return Math.max(1, Math.round(v * f * (1 - rabatt() / 100))); };
/* Eine Lektion beim Lehrer: fünf Punkte. Je weiter man ist, desto teurer: 60 am Anfang, 250 um dreißig, 500 um fünfzig, 1000 um siebzig. */
G.lehrgeld = v => Math.round((30 + v * 1.6 + v * v * .14) / 5) * 5;
for (const k in TALENT) if (TALENT[k][2]) TALENT[k][2] = Math.round(TALENT[k][2] * 2.2 / 10) * 10;
/* Truhen: ein gutes Drittel weniger Münzen, wird beim ersten Öffnen verrechnet */
{ const t0 = Beute.truhe; Beute.truhe = function (c, items) { if (items.gold && !c.own && !c.hoch) items.gold = Math.max(3, Math.round(items.gold * .4)); return t0.call(this, c, items); }; }

/* Auftragslohn: gut die Hälfte, außer jemand nennt die Summe laut. Dann bleibt sie, wie sie gesagt wird. */
{ const zahl = /hundert|zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig|tausend|\b\d{2,}\b/i, i0 = Content.install; Content.install = () => { i0(); if (G.lohnk) return; G.lohnk = 1; const g0 = G.gold; G.gold = function (n) { return g0.call(G, n > 40 && G.lohnk !== 1 ? Math.round(n * G.lohnk / 5) * 5 : n); };
  for (const k in NPC) for (const t of NPC[k].top || []) { const f = t.f; if (!f || !/G\.gold\(/.test(String(f))) continue; let tx = ''; try { tx = String(typeof t.l === 'function' ? t.l : (t.l || []).join(' ')) + String(t.t || ''); } catch (e) { } if (zahl.test(tx)) continue; t.halb = 1; t.f = (...a) => { G.lohnk = .55; try { return f(...a); } finally { G.lohnk = 1; } }; Object.defineProperty(t.f, 'toString', { value: () => String(f) }); } }; }

/* ---------- Alte Spielstände ---------- */
/* Die Stufe bleibt, der Fortschritt innerhalb der Stufe auch. Nur der Weg zur nächsten ist jetzt länger. */
{ const i0 = Content.install; Content.install = () => { i0(); const r0 = G.restore, f0 = G.fresh; G.fresh = (...a) => { const r = f0(...a); G.flag.mass = G.flag.ep16 = 1; return r; }; G.restore = s => { const x0 = s.p.xp, m0 = s.flag && s.flag.mass, e0 = s.flag && s.flag.ep16, r = r0(s), p = G.p; if (!e0) { /* alter Stand: gleicher Fortschritt innerhalb der Stufe, nur auf der neuen Kurve */ const alt = m0 ? xpF15 : xpAlt, a = p.lvl > 1 ? alt(p.lvl - 1) : 0, b = alt(p.lvl), u = xpFor(p.lvl - 1), o = xpFor(p.lvl); p.xp = Math.round(u + clamp((x0 - a) / (b - a || 1), 0, .98) * (o - u)); if (G.flag.grab) G.flag.grab.xp = Math.round((G.flag.grab.xp || 0) * (o - u) / (b - a || 1)); } G.flag.mass = G.flag.ep16 = 1; return r; }; }; }
