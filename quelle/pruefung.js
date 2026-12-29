'use strict';
/* Prüfung: ein Kampf, den man verlieren darf und bei dem keiner stirbt (Aufnahme in die Häuser, Davids Auftrag 29.12., 17:21).
   Pruefung.los('pk_hof', { wer: ['osk'], faust: 0, auf: 3 }) · im Drehbuch: = prüfung pk_hof osk 3 [faust]
   Mehrere Gegner kommen nacheinander, ohne Pause. Gewonnen hat, wer jeden einmal zu Boden bringt oder oft genug wieder aufsteht. Wer liegt, muss sich hochkämpfen: jedes Mal kostet es mehr.
   Keine Tränke. Weglaufen heißt verlieren. Danach steht id_gut (dazu id_zaeh, wenn er nur stur war) oder id_weg im Spielstand, id_n zählt die Versuche. Lädt nach game.js. */
const Pruefung = {
  an: null, RAUS: 24,
  los(id, o) {
    const p = G.p, L = o.wer.map(k => G.npc[k]).filter(a => a && a.hp > 0); if (this.an || !L.length || !p) return 0; if (G.talk) UI.closeTalk(); G.flag[id + '_n'] = (G.flag[id + '_n'] || 0) + 1; delete G.flag[id + '_weg'];
    if (GLX.TROCKEN && !this.echt) { this.an = { id, o, L }; this.ende((G.flag[id + '_n'] + id.length) % 3 !== 0, 0); return 1; }
    this.an = { id, o, L, i: -1, auf: 0, x: p.x, z: p.z, w: p.eq.w, siege: L.map(a => G.flag[a.k + '_win']), wa: L.map(a => a.weapon) }; if (o.faust && p.eq.w) { p.eq.w = null; p.drawn = 0; G.dress && G.dress(); } p.hp = p.hpMax; this.naechster(); return 1; },
  naechster() { const s = this.an, a = s.L[++s.i]; if (!a) return this.ende(1, 0); if (s.o.faust) a.weapon = null; a.hp = a.hpMax; a.foe = 1; a.duel = 1; a.drawn = s.o.faust ? 0 : 1; a.st = 'chase'; a.kst = typeof kstVon === 'function' ? kstVon(G.lvlOf(a)) : a.kst; const J = a.npc.pruef || s.o.worte; G.say(a, J ? J[s.i % J.length] : s.i ? 'Jetzt ich.' : 'Komm her.'); },
  /* David liegt. Aufstehen: tippen, jedes Mal öfter, und die Zeit läuft */
  unten() {
    const s = this.an, p = G.p, n = [4, 9, 15, 22][Math.min(3, s.auf)], T = 7; p.hp = 1; p.act = 'knock'; p.atk = null; p.swing = null; for (const a of s.L) { a.st = 'routine'; a.foe = 0; } G.mode = 'cut'; s.t = T; s.k = 0; s.soll = n; AU.play('fall'); UI.vib && UI.vib(60);
    let e = this.E; if (!e) { e = this.E = document.createElement('button'); e.id = 'aufstehen'; e.style.cssText = 'position:fixed;inset:0;z-index:70;border:0;background:radial-gradient(ellipse at center,rgba(20,0,0,.15),rgba(10,0,0,.78));color:#ecdcc0;font:600 clamp(20px,5.4vh,34px) Alegreya,Georgia,serif;text-align:center;text-shadow:0 2px 8px #000'; document.body.append(e); }
    e.onclick = null; e.onpointerdown = ev => { ev.preventDefault(); ev.stopPropagation(); s.k++; AU.play('hit', .25); G.shake = .12; UI.vib && UI.vib(12); this.mal(); if (s.k >= s.soll) this.hoch(); }; e.style.display = 'block'; this.mal(); G.cut = dt => { s.t -= dt; this.mal(); if (s.t <= 0) { G.cut = null; e.style.display = 'none'; this.ende(0, 0); } }; },
  mal() { const s = this.an, e = this.E; if (!s || !e) return; const v = Math.min(1, s.k / s.soll), z = Math.max(0, s.t / 7); e.innerHTML = `Steh auf!<div style="width:min(56%,420px);height:10px;margin:18px auto 0;border:1px solid #8a7350;background:rgba(0,0,0,.5)"><div style="height:100%;width:${v * 100}%;background:#b8863a"></div></div><div style="width:min(56%,420px);height:3px;margin:8px auto 0;background:rgba(160,30,20,${.35 + .5 * (1 - z)})"><div style="height:100%;width:${z * 100}%;background:#c8452e"></div></div><small style="display:block;margin-top:14px;font-size:.62em;opacity:.85">Tippe, so schnell du kannst</small>`; },
  hoch() { const s = this.an, p = G.p; G.cut = null; this.E.style.display = 'none'; G.mode = 'play'; s.auf++; p.act = 'idle'; p.hp = Math.round(p.hpMax * .4); p.inv0 = .8; if (s.auf >= (s.o.auf || 99)) return this.ende(1, 1); const a = s.L[s.i]; a.foe = 1; a.duel = 1; a.st = 'chase'; a.hp = Math.min(a.hpMax, a.hp + a.hpMax * .08); G.say(a, ['Du kannst liegen bleiben.', 'Bleib unten, verdammt!', 'Hast du immer noch nicht genug?'][Math.min(2, s.auf - 1)]); },
  ende(gut, zaeh) {
    const s = this.an, p = G.p; this.an = null; G.cut = null; if (this.E) this.E.style.display = 'none'; if (G.mode === 'cut') G.mode = 'play'; if (s.wa) { s.L.forEach((a, i) => { a.foe = a.duel = a.drawn = 0; a.weapon = s.wa[i]; if (!s.siege[i]) delete G.flag[a.k + '_win']; if (a.act === 'knock' || a.st === 'knock') a.kt = Math.min(a.kt || 0, 3); else { a.st = 'routine'; a.arr = 0; } a.hp = Math.max(a.hp, Math.round(a.hpMax * .5)); }); p.hp = Math.max(p.hp, Math.round(p.hpMax * .3)); p.act = 'idle'; if (s.w && !p.eq.w) { p.eq.w = s.w; G.dress && G.dress(); } }
    if (gut) { set(s.id + '_gut'); if (zaeh) set(s.id + '_zaeh'); AU.bell && AU.bell(1); } else { set(s.id + '_weg'); } G.crime = 0; UI.dirty = 1; Content.plaene && Content.plaene(); },
  tick() { const s = this.an; if (!s || !s.wa || G.mode !== 'play') return; const p = G.p, a = s.L[s.i]; if (Math.hypot(p.x - s.x, p.z - s.z) > this.RAUS) { UI.toast('Du bist weggelaufen.'); return this.ende(0, 0); } if (a.act === 'knock' || a.st === 'knock' || a.hp <= 0) this.naechster(); }
};
{
  const d0 = window.die; window.die = die = function (t, src) { if (Pruefung.an && Pruefung.an.wa && t.isP) return Pruefung.unten(); return d0.apply(this, arguments); };
  const u0 = G.use; G.use = function (id) { if (Pruefung.an && IT[id] && (/^(heil|mana)/.test(id) || IT[id].i === 'potion')) return UI.toast('Keine Tränke. So lautet die Regel.'); return u0.apply(this, arguments); };
  const c0 = Content.tick; Content.tick = dt => { c0(dt); Pruefung.tick(); };
}
/* Tod durch ein Gespräch: Er ist weg, seine offenen Quests verfallen, und das Tagebuch sagt es (Davids Regel 29.12., 17:27) */
const Verlust = {
  tod(k, satz) { const a = G.npc[k]; if (!a || G.flag['tot_' + k]) return; set('tot_' + k); if (G.talk === a) G.after = null; for (const q in QI) if ((QI[q] || [])[3] === k && !(QUEST[q] || {}).main && !(G.quests[q] && G.quests[q].done)) { if (!G.quests[q]) G.quests[q] = { log: [], done: 0 }; G.quests[q].done = 2; G.quests[q].log.push(satz || `${a.n} ist tot. Darum kann ihn niemand mehr bitten.`); } UI.dirty = 1; Content.plaene && Content.plaene(); }
};
for (const k in NPC) { const n = NPC[k], o0 = Object.getOwnPropertyDescriptor(n, 'off'); if (o0 && !('value' in o0)) continue; const f = n.off; n.off = () => !!G.flag['tot_' + k] || !!(f && f()); }
/* Während einer Szene stellt niemand die Leute um, auch nicht die Gilden, die ihre Pläne später eingehängt haben (29.12.: Gebolf stand mitten in der Szene plötzlich wieder in der Unterkunft, und die Szene wartete für immer auf ihn). Muss deshalb als Letztes geladen werden */
{ const p0 = Content.plaene; Content.plaene = function () { return typeof Szene !== 'undefined' && Szene.an ? 0 : p0.apply(this, arguments); }; }
