'use strict';
/* Hilfen für Aufträge aus der Kurzschrift (questbau): Wächter, die einmal auslösen, Gegnergruppen, die nach dem Laden wieder da sind, und Leute, die zu Feinden werden. Lädt vor allen qst*.js und vor leute.js. */
window.QB = {
  W: [], lief: 0,
  /* W: [Merker, Bedingung, Wirkung]; Gegner geben in der Wirkung ihre Gruppe an */
  dazu(n, W) { for (const w of W) this.W.push(w); },
  G: {},
  gegner(id, art, x, z, n, f) { this.G[id] = { art, x, z, n, f }; if (F(id + '_tot')) return; G.actors = G.actors.filter(a => a.tag !== id); for (let i = 0; i < n; i++) { const w = i / n * TAU + .7, r = n > 1 ? 1.6 + n * .25 : 0, a = makeMon(art, x + Math.cos(w) * r, z + Math.sin(w) * r, id + '_' + i, id); a.y = World.ground(a.x, a.z, World.height(a.x, a.z) + 1); G.actors.push(a); } },
  /* jemand wird im Gespräch zum Feind, auf Leben und Tod */
  feind(k) { const a = G.npc[k]; if (!a) return; if (G.talk) UI.closeTalk(); a.foe = 1; a.angry = 999; a.drawn = 1; a.st = 'chase'; a.kst = kstVon(G.lvlOf(a)); },
  weg(k) { set('weg_' + k); Content.plaene && Content.plaene(); },
  tick(dt) {
    if ((this.lief += dt) < .5) return; this.lief = 0; if (G.mode !== 'play') return;
    for (const [id, ok, f] of this.W) if (!F(id) && ok()) { set(id); f(); }
    for (const id in this.G) if (F(id) && !F(id + '_tot') && !G.actors.some(a => a.tag === id && a.hp > 0)) { set(id + '_tot'); this.G[id].f(); }
  },
};
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p) QB.tick(dt); }; }
/* nach dem Laden stehen offene Gegnergruppen wieder da */
{ const i0 = Content.install; Content.install = () => { i0(); QB.G = {}; for (const [id, , f] of QB.W) if (F(id) && !F(id + '_tot') && /QB\.gegner/.test(f)) f(); }; }
