'use strict';
/* Hilfen für Aufträge aus der Kurzschrift (questbau): Wächter, die einmal auslösen, Gegnergruppen, die nach dem Laden wieder da sind, und Leute, die zu Feinden werden. Lädt vor allen qst*.js und vor leute.js. */
window.QB = {
  W: [], lief: 0,
  /* W: [Merker, Bedingung, Wirkung]; Gegner geben in der Wirkung ihre Gruppe an */
  dazu(n, W) { for (const w of W) this.W.push(w); },
  G: {},
  gegner(id, art, x, z, n, f) { this.G[id] = { art, x, z, n, f }; if (F(id + '_tot')) return; G.actors = G.actors.filter(a => a.tag !== id); for (let i = 0; i < n; i++) { const w = i / n * TAU + .7, r = n > 1 ? 1.6 + n * .25 : 0, a = makeMon(art, x + Math.cos(w) * r, z + Math.sin(w) * r, id + '_' + i, id, zoneBei(x)); a.y = x > 500 ? World.ground(a.x, a.z, .6) : World.ground(a.x, a.z, World.height(a.x, a.z) + 1); G.actors.push(a); } },
  /* jemand wird im Gespräch zum Feind, auf Leben und Tod */
  feind(k) { const a = G.npc[k]; if (!a) return; if (G.talk) UI.closeTalk(); a.foe = 1; a.angry = 999; a.drawn = 1; a.st = 'chase'; a.kst = kstVon(G.lvlOf(a)); },
  /* Klänge aus der Bank (n_kette, n_atem …) kennt AU.play nicht */
  ton(n, v = .8) { if (typeof KLANG !== 'undefined' && KLANG.bank && KLANG.bank[n]) KLANG.spiel(n, v, { wet: .3 }); else AU.play(n, v); },
  /* Entscheidung ohne Gegenüber: ein Blatt mit Antworten, dahinter in Klammern, was David absehen kann. L: [Antwort, Folge, Wirkung]. Wer es zuklappt, bekommt es wieder angeboten; der Merker steht erst nach der Antwort. Im Trockenlauf entscheidet der Zufall. */
  gew: {}, zu: {}, probe: [], /* probe: [Bedingung, Anzahl, Sekunden]: was der Durchspieler wirklich ablaufen lassen muss */
  frei(id) { return (this.zu[id] || 0) < G.t && !G.fight && G.p.hp > 0; },
  wahl(id, t, text, L) {
    const los = i => { set(id); this.gew[id + '/' + i] = 1; L[i][2](); UI.dirty = 1; Content.plaene && Content.plaene(); }; if (GLX.TROCKEN) return los(Math.random() * L.length | 0);
    this.zu[id] = G.t + 6; UI.open(t); $('body').innerHTML = `<p class="blatt">${esc(text)}</p>` + L.map(([q, f], i) => `<button class="btn" data-w="${i}" style="display:block;width:100%;text-align:left;margin:0 0 8px">${esc(q)}${f ? `<small style="display:block;font-size:.84em;line-height:1.25;color:#b9a67c;margin-top:2px">${esc(f)}</small>` : ''}</button>`).join(''); if (text) VO.say('erz', null, text);
    $('body').onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; $('body').onclick = null; VO.stop(); UI.close(); los(+b.dataset.w); };
  },
  weg(k) { set('weg_' + k); Content.plaene && Content.plaene(); },
  tick(dt) {
    if ((this.lief += dt) < .5) return; this.lief = 0; if (G.mode !== 'play') return; const w3 = typeof Welt3 !== 'undefined' && Welt3.an(); /* in der dritten Welt beginnt nichts Altes mehr von selbst */
    for (const [id, ok, f] of this.W) if (!F(id) && (!w3 || /^w3/.test(id)) && ok()) { set(id); f(); }
    for (const id in this.G) if (F(id) && !F(id + '_tot') && !G.actors.some(a => a.tag === id && a.hp > 0)) { set(id + '_tot'); this.G[id].f(); }
  },
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p) QB.tick(dt); }; }
/* nach jedem Laden stehen offene Gegnergruppen wieder da; vorher waren sie weg und galten als besiegt */
{ const p0 = populate; populate = () => { p0(); for (const [id, , f] of QB.W) if (F(id) && !F(id + '_tot') && /QB\.gegner/.test(f)) f(); }; }
{ const i0 = Content.install; Content.install = () => { i0(); QB.G = {}; for (const [id, , f] of QB.W) if (F(id) && !F(id + '_tot') && /QB\.gegner/.test(f)) f(); }; }
