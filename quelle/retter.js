'use strict';
/* Retter: Keine Quest bleibt an einem unterbrochenen Gespräch hängen (Davids Beschwerde vom 29.12., 21:12: Berta hatte ein goldenes Fragezeichen, aber kein Gespräch mehr und keinen Lohn).
   Eine Frage gilt seitdem erst als gestellt, wenn ihre Wirkung eingetreten ist (ui.js). Für alte Spielstände gilt: Ist eine Frage verbraucht, ihre Bedingung aber noch wahr und keine einzige ihrer Wirkungen da, dann kommt sie zurück.
   Lädt nach textneu.js und allen Quests. */
const Retter = {
  FEST: [[/RT\.lohn\(/, 'ratten_ok'], [/RT\.brand\(/, 'rt_brand'], [/RT\.nest\(/, 'rt_nest']],
  quelle(k, t) { const a = typeof ALTW !== 'undefined' && ALTW[k + '.' + t.id]; return String(t.f || '') + (a && a !== t.f ? String(a) : ''); },
  /* Wirkungen einer Frage: [eingetreten?, …] */
  spuren(k, t) {
    const T = this.quelle(k, t), L = []; if (!T) return L; for (const m of T.matchAll(/G\.done\(\s*['"`](\w+)/g)) L.push(!!(G.quests[m[1]] && G.quests[m[1]].done)); for (const m of T.matchAll(/G\.quest\(\s*['"`](\w+)/g)) L.push(!!G.quests[m[1]]); for (const m of T.matchAll(/(?:^|[^\w.])set\(\s*['"`](\w+)/g)) L.push(!!G.flag[m[1]]); for (const m of T.matchAll(/G\.flag\.(\w+)\s*=\s*1\b/g)) L.push(!!G.flag[m[1]]); for (const [r, f] of this.FEST) if (r.test(T)) L.push(!!G.flag[f]); return L;
  },
  /* verlorene Fragen dieser Person zurückgeben */
  heile(k) { const n = NPC[k]; let z = 0; if (!n || !n.top || !G.flag) return 0; for (const t of n.top) { const id = 'd_' + k + '_' + t.id; if (!G.flag[id] || t.k || !t.f) continue; try { if (t.c && !t.c()) continue; } catch (e) { continue; } /* Ein Duell ohne Sieger (Spiel mittendrin geschlossen) darf man noch einmal fordern */ const D = /G\.duel\(\s*['"`](\w+)/.exec(this.quelle(k, t)); if (D && !G.flag[D[1] + '_win'] && !G.flag[D[1] + '_lost'] && !(G.npc[D[1]] && G.npc[D[1]].foe)) { delete G.flag[id]; z++; continue; } const L = this.spuren(k, t); if (L.length && !L.some(q => q)) { delete G.flag[id]; z++; } } return z; },
  /* Läuft eine Quest, muss es weitergehen: Hat die Person ein goldenes Fragezeichen, muss sie auch etwas zu sagen haben */
  fragen(k) { const n = NPC[k], L = []; for (const t of n && n.top || []) { if (G.flag['d_' + k + '_' + t.id] && !t.k) continue; try { if (!t.c || t.c()) L.push(t); } catch (e) { } } return L; }
};
{ const t0 = UI.talk; UI.talk = function (a) { if (a && a.k) try { Retter.heile(a.k); } catch (e) { console.warn('Retter', e); } return t0.apply(this, arguments); }; }
/* Der Rat ist gegeben, aber der Brand kam nie: Berta fängt noch einmal an, sobald David bei ihr steht (Spiel mitten in der Szene geschlossen) */
{ const c0 = Content.tick; let u = 2; Content.tick = dt => { c0(dt); if ((u -= dt) > 0) return; u = 2; if (typeof RT === 'undefined' || !RT.brand || G.mode !== 'play' || G.fight || typeof Szene !== 'undefined' && Szene.an) return; if (F('rt_a') && !F('rt_brand') && !UI.offen) { const b = G.npc.berta; if (b && b.zone === G.zone && dist2(b, G.p) < 9) RT.brand(); } }; }
/* Gespeichert wird nie mitten in einer Szene oder einem Gespräch, sondern gleich danach: Sonst fehlt nach dem Neuladen die Hälfte */
{ const s0 = G.save; G.save = (slot = 'auto') => { if (slot === 'auto' && (typeof Szene !== 'undefined' && Szene.an || UI.offen)) { Retter.spaeter = 1; return true; } Retter.spaeter = 0; return s0(slot); }; const c0 = Content.tick; let u = 1; Content.tick = dt => { c0(dt); if (!Retter.spaeter || (u -= dt) > 0) return; u = 1; if (G.mode === 'play' && !(typeof Szene !== 'undefined' && Szene.an) && !UI.offen) G.save(); }; }
