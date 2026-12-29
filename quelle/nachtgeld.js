'use strict';
/* Nachtgeld: Der Schein für Karrow gilt sieben Tage. Danach kostet jede Nacht in der Stadt fünf Gold, außer man gehört zu einem Haus (Vorspiel, bau/autor/AKTE_PLAN.md; Rolf sagt es am Westtor).
   Wer dreimal nicht zahlt, wacht vor dem Tor auf. Gespeichert: G.flag.nz_t erster Tag mit Schein, G.flag.nz_s offene Nächte. Lädt nach merkzettel.js. */
const Nachtgeld = {
  TAGE: 7, GELD: 5, VOR: [-60, 90.5],
  stadt() { const p = G.p; return (G.zone || 'world') === 'world' && p.x > -52 && p.x < 52 && p.z > 60 && p.z < 140; },
  faellig() { return !!(G.flag.pass && !G.p.guild && G.flag.nz_t !== undefined && G.day - G.flag.nz_t >= this.TAGE); },
  nacht(tage) {
    if (!this.faellig() || !this.stadt()) return; const p = G.p, c = this.GELD * Math.max(1, tage); if (p.gold >= c) { p.gold -= c; G.flag.nz_s = 0; UI.dirty = 1; return UI.toast(`${c} Gold Nachtgeld. Wer zu einem Haus gehört, schläft umsonst.`, 5); }
    const n = G.flag.nz_s = (G.flag.nz_s || 0) + 1; if (n < 3) return UI.toast(`Dir fehlt das Nachtgeld. Die Wache schreibt es auf, zum ${n === 1 ? 'ersten' : 'zweiten'} Mal.`, 5);
    G.flag.nz_s = 0; [p.x, p.z] = this.VOR; p.y = World.height(p.x, p.z) + .1; G.settle(true); UI.toast('Du wachst vor dem Westtor auf. Dreimal nicht bezahlt, steht auf dem Zettel an deiner Jacke.', 7); },
  /* Gezahlt wird erst, wenn die Nacht wirklich herum ist: Die Blende zum Schlafen läuft über Zeit */
  tick() { if (!G.p) return; if (G.flag.pass && G.flag.nz_t === undefined) G.flag.nz_t = G.day; const s = this.schlaf; if (s && G.mode === 'play' && (G.day !== s.d || Math.abs(G.time - s.t) > .4)) { this.schlaf = null; const n = G.day - s.d; if (n > 0 || s.t < 5 && G.time >= 5) this.nacht(n); } }
};
{ const s0 = G.sleepTo; G.sleepTo = function () { Nachtgeld.schlaf = { d: G.day, t: G.time }; return s0.apply(this, arguments); }; const c0 = Content.tick; Content.tick = dt => { c0(dt); Nachtgeld.tick(); }; }
