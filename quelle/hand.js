'use strict';
/* Hände, die etwas tun (Logik-GDD, Abschnitt 8: „Keine Handlung ohne Bewegung“). Gemessen am 29.12.: Bei 87 Übergaben im Gespräch bewegte keiner die Hand, 40 Knöpfe wirkten, ohne dass man etwas sah.
   Knöpfe: Hand.WAS ordnet dem Wort auf dem Knopf eine Bewegung zu (klopfen, aufschließen, stemmen, lesen, füllen, hinlegen, streicheln). Erst bewegt sich David, dann geschieht es.
   Gespräch: Gibt oder nimmt jemand etwas, strecken beide die Hand aus, und das Ding wandert hinüber. Steht „(Du …)“ in der Antwort, tut David es auch. Lädt nach allen Leuten und Aufträgen, vor ortsbezug.js. */
const Hand = {
  an: null, gang: null, warte: null,
  /* Wort auf dem Knopf → [Bewegung, Dauer, Augenblick, in dem es wirkt] */
  WAS: [
    [/ausfüllen|unterschreib|eintragen/i, 'h_liest', 1.3, .7], [/klopf/i, 'h_klopft', 1.7, 1.25], [/(falltür|luke|deckel|riegel).*(auf|hoch|öffn|heb|drück)|hochstemmen|aufstemmen|^Luke (zu|in|nach)/i, 'h_stemmt', 1.5, .95],
    [/streich(el|le)/i, 'h_streicht', 1.9, .8], [/füllen|gieß|schütten|einschenken/i, 'h_giesst', 1.7, 1.1], [/rütteln/i, 'h_ruettelt', 1.4, .7],
    [/öffnen|aufschließen|aufsperren|schloss|verriegeln|käfig auf/i, 'h_schliesst', 1.2, .75],
    [/\blesen|aufschlagen|nachlesen|tafel|schild ansehen|chronik|verzeichnis|dienstplan/i, 'h_liest', 1.3, .7],
    [/schlägst zu|ohrfeig|fausthieb/i, 'h_schlaegt', 1.0, .45], [/aufheben|hochheben/i, 'loot', .9, .5], [/stiefel aus|stellen|hinlegen|ablegen|zusammenlegen|niederlegen|verbrennen|anzünden|hineinlegen/i, 'h_legt', 1.3, .75], [/nach .* greifen|losknoten|abnehmen|vom haken/i, 'h_greift', 1.2, .7]
  ],
  finde(l) { if (/horch|lausch|späh|ansehen|betrachten|zusehen|warten/i.test(l) && !/schild ansehen|tafel ansehen/i.test(l)) return null; for (const q of this.WAS) if (q[0].test(l)) return q; return null; },
  /* David allein: a.gest im Spiel, sonst im Gespräch über an */
  spiel(a, T) { const p = G.p; if (G.mode === 'talk') this.an = { a, t: 0, T, wer: [p] }; else p.gest = { a, t: T, T }; if (a === 'h_klopft') for (const s of [.18, .52, .86]) setTimeout(() => { try { KLANG.spiel('d_holz', .75, { r: 1.15 + Math.random() * .1 }); } catch (e) { } }, s * 1000); },
  u() { const p = G.p, g = p && p.gest; return this.an ? this.an.t / this.an.T : g && String(g.a).startsWith('h_') ? 1 - g.t / g.T : .5; },
  /* Übergabe: geber und nehmer strecken die rechte Hand aus, das Ding wechselt in der Mitte */
  gib(von, zu, id) { if (GLX.TROCKEN && !this.probe || !von || !zu || this.gang && this.gang.id === id && this.gang.t < .4) return; this.an = { a: 'h_reicht', t: 0, T: 1.55, wer: [von, zu] }; this.gang = { von, zu, id, t: 0, T: 1.55, m: this.netz(id) }; try { AU.play('cloth', .5); } catch (e) { } },
  netz(id) { if (id === 'gold') return 'hd_beutel'; const i = IT[id] || {}, s = (i.i || '') + ' ' + (i.n || ''); return /scroll|brief|zettel|schein|liste|karte/i.test(s) ? 'hd_brief' : /book|buch/i.test(s) ? 'hd_buch' : /potion|trank|flasche|fläschchen|tropfen/i.test(s) ? 'hd_flasche' : i.t === 'f' || /food|brot|suppe/i.test(s) ? 'hd_brot' : i.t === 'w' || i.t === 'b' || i.t === 'a' ? 'hd_buendel' : 'hd_beutel'; },
  partner() { return G.mode === 'talk' && G.talk && !G.talk.mon && G.talk.hp > 0 ? G.talk : null; },
  tick(dt) { const h = this.an; if (h && (h.t += dt) >= h.T || h && G.mode !== 'talk') this.an = null; const g = this.gang; if (g && ((g.t += dt) >= g.T || G.mode !== 'talk')) this.gang = null; const w = this.warte; if (w) { const p = G.p; if (G.mode !== 'play' || p.hp <= 0 || G.fight && w.f0 !== G.fight || !p.gest) { this.warte = null; if (G.mode === 'play' && p.hp > 0 && !G.fight) w.f(); } else if ((w.t -= dt) <= 0) { this.warte = null; if (!w.ok || w.ok()) w.f(); } } },
  /* nach G.step: Haltung setzen, solange die Bewegung läuft */
  setze() { const h = this.an; if (!h || G.mode !== 'talk') return; for (const a of h.wer) { if (!a || a.hp <= 0 || STARR[a.act] || /^(liegt|haengt|fessel|sleep|pranger)$/.test(a.act)) continue; a.act = Halt.gesessen && Halt.gesessen(a.act) ? 'h_reicht_s' : h.a; } },
  zeichne() { const g = this.gang; if (!g || !Mesh[g.m]) return; const u = g.t / g.T; if (u < .06 || u > .90) return; const H = a => { const M = a.M && a.M[9]; return M ? A.pt(M, 0, -.095, .030) : [a.x + Math.sin(a.yaw) * .5, a.y + 1.1, a.z + Math.cos(a.yaw) * .5]; }, x = H(g.von), z = H(g.zu), k = smooth(.42, .60, u), m = this.m || (this.m = A.id()); A.reset(m); A.tr(m, lerp(x[0], z[0], k), lerp(x[1], z[1], k) + Math.sin(k * Math.PI) * .05, lerp(x[2], z[2], k)); A.ry(m, g.von.yaw + .4); GLX.put(Mesh[g.m], m); }
};
{
  const ein = (u, a = .26, b = .74) => smooth(0, a, u) * (1 - smooth(b, 1, u)), L = (T, k, v, w) => { T[J[k]] = lerp(T[J[k]], v, w); };
  const reicht = (T, w) => { L(T, 'ax', -1.02, w); L(T, 'ae', -.46, w); L(T, 'az', .04, w); T[J.sx] += .09 * w; T[J.hx] += .10 * w; };
  POSE.h_reicht = (T, t) => { POSE.idle(T, t); reicht(T, ein(Hand.u())); };
  POSE.h_reicht_s = (T, t) => { POSE.sit(T, t); reicht(T, ein(Hand.u())); };
  /* Faust von hinten nach vorn, der Körper dreht mit */ POSE.h_schlaegt = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .12, .82), v = smooth(.24, .44, u), z = smooth(.0, .22, u) * (1 - v); T[J.sy] += (z * .55 - v * .50) * w; L(T, 'ax', -1.05 - v * .42 + z * .55, w); L(T, 'ae', -1.95 + v * 1.62, w); L(T, 'lx', -.72, w); L(T, 'le', -1.70, w); T[J.sx] += v * .16 * w; T[J.gx] -= .18 * w; T[J.bx] += .14 * w; };
  POSE.h_klopft = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .16, .80), k = Math.max(0, Math.sin((u - .06) * Math.PI * 2 * 5)); L(T, 'ax', -1.42, w); L(T, 'ae', -1.30 + k * .42, w); L(T, 'az', .06, w); T[J.sx] += .06 * w; };
  POSE.h_stemmt = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .30, .82), k = smooth(.35, .62, u); for (const s of ['ax', 'lx']) L(T, s, -2.55 - k * .22, w); for (const s of ['ae', 'le']) L(T, s, -.75 + k * .55, w); for (const s of ['az', 'lz']) L(T, s, .14, w); T[J.hx] -= .42 * w; T[J.sx] -= .08 * w; T[J.y] -= .05 * w * (1 - k); };
  POSE.h_schliesst = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .22, .78), k = Math.sin(u * 15) * .09; L(T, 'ax', -.74, w); L(T, 'ae', -1.02 + k, w); L(T, 'ay', -.36 + k * 1.6, w); L(T, 'lx', -.66, w); L(T, 'le', -1.12, w); L(T, 'ly', -.34, w); T[J.sx] += .16 * w; T[J.hx] += .30 * w; };
  POSE.h_ruettelt = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .20, .84), k = Math.sin(u * 30) * .10; for (const s of ['ax', 'lx']) L(T, s, -1.28, w); for (const s of ['ae', 'le']) L(T, s, -.50 + k, w); T[J.sx] += (.10 + k * .6) * w; };
  POSE.h_liest = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .22, .82); L(T, 'ax', -1.18, w); L(T, 'ae', -.78, w); L(T, 'az', lerp(-.12, .26, u), w); T[J.sx] += .15 * w; T[J.hx] += .12 * w; T[J.hy] += lerp(.16, -.20, u) * w; };
  POSE.h_legt = (T, t) => { POSE.idle(T, t); const w = ein(Hand.u(), .34, .66); for (const s of ['ax', 'lx']) L(T, s, -.88, w); for (const s of ['ae', 'le']) L(T, s, -.52, w); for (const s of ['ay', 'ly']) L(T, s, -.18, w); T[J.sx] += .40 * w; T[J.hx] += .16 * w; T[J.y] -= .07 * w; T[J.gx] -= .20 * w; T[J.bx] -= .20 * w; T[J.gk] += .34 * w; T[J.bk] += .34 * w; };
  POSE.h_greift = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .36, .62); L(T, 'ax', -1.55, w); L(T, 'ae', -.22, w); L(T, 'az', .02, w); T[J.sx] += .12 * w; T[J.sy] += .16 * w; };
  POSE.h_giesst = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .24, .80), k = smooth(.30, .55, u); L(T, 'ax', -.98, w); L(T, 'ae', -1.10, w); L(T, 'ay', lerp(0, -.70, k), w); L(T, 'lx', -.82, w); L(T, 'le', -1.05, w); L(T, 'ly', -.30, w); T[J.hx] += .34 * w; T[J.sx] += .10 * w; };
  POSE.h_streicht = (T, t) => { POSE.idle(T, t); const u = Hand.u(), w = ein(u, .22, .80), k = Math.sin(u * 13); T[J.sx] += .46 * w; T[J.hx] += .10 * w; T[J.y] -= .10 * w; T[J.gx] -= .28 * w; T[J.bx] -= .28 * w; T[J.gk] += .48 * w; T[J.bk] += .48 * w; L(T, 'ax', -.98 + k * .16, w); L(T, 'ae', -.34, w); };
  if (typeof AIR !== 'undefined') for (const k of ['h_reicht_s']) AIR[k] = 1;
  { const m0 = Content.meshes; Content.meshes = () => { m0(); const mb = (n, f) => { const b = new MB(); f(b); Mesh[n] = b.build(); };
    mb('hd_beutel', b => { b.mat(MAT.leather, 0x6a4a2e).lathe([[.001, -.040], [.030, -.036], [.043, -.012], [.036, .014], [.016, .026], [.022, .040], [.001, .038]], 14); b.mat(MAT.leather, 0x2e2018).lathe([[.017, .022], [.0195, .026], [.017, .030]], 12); });
    mb('hd_brief', b => { b.mat(MAT.cloth, 0xd8c9a2).box(0, -.002, 0, .125, .006, .085); b.mat(MAT.plain, 0x7a1a14).push().at(0, .005, 0).ball(.013, 9, 5, 1, .4, 1).pop(); });
    mb('hd_brot', b => { b.push().at(0, 0, 0, .4).mat(MAT.plain, 0x9a6a38).ball(.058, 14, 9, 1.45, .72, .95).pop(); });
    mb('hd_flasche', b => { b.mat(MAT.glass || MAT.metal, 0x7a2c28).lathe([[.001, -.052], [.026, -.050], [.030, -.020], [.024, .010], [.010, .026], [.010, .044], [.013, .048], [.001, .050]], 14); b.mat(MAT.wood, 0x8a6a48).cyl(.009, .008, .018, 8, .046); });
    mb('hd_buch', b => { b.mat(MAT.leather, 0x4e3424).box(0, -.020, 0, .120, .040, .165); b.mat(MAT.bone, 0xd8ceb0).box(.005, -.014, 0, .114, .028, .157); });
    mb('hd_buendel', b => { b.mat(MAT.cloth, 0x6e6450).beam(-.16, 0, 0, .16, .01, 0, .062, .05); b.mat(MAT.leather, 0x3a2a1c).beam(-.07, .026, -.034, -.07, .026, .034, .012).beam(.07, .028, -.034, .07, .028, .034, .012); });
  }; }
  { const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Hand.zeichne(); }; }
  /* geben und nehmen im Gespräch */
  { const g0 = G.give; G.give = function (id, n, quiet) { const a = Hand.partner(); if (a && !quiet) Hand.gib(a, G.p, id); return g0.apply(this, arguments); }; const t0 = G.take; G.take = function (id, n) { const a = Hand.partner(); if (a) Hand.gib(G.p, a, id); return t0.apply(this, arguments); }; const o0 = G.gold; if (typeof o0 === 'function') G.gold = function (n) { const a = Hand.partner(); if (a && n) n > 0 ? Hand.gib(a, G.p, 'gold') : Hand.gib(G.p, a, 'gold'); return o0.apply(this, arguments); }; }
  /* „(Du klopfst …)“ hinter einer Antwort: David tut es wirklich */
  { const l0 = UI.lines; UI.lines = function (a, L, f) { const q = Hand.frage; Hand.frage = null; if (q && !GLX.TROCKEN) { const w = Hand.finde(q); if (w) Hand.spiel(w[1], w[2]); } return l0.apply(this, arguments); }; const t0 = UI.topics; UI.topics = function (a) { const r = t0.apply(this, arguments); for (const b of document.querySelectorAll ? $('opts').querySelectorAll('button') : []) { const s = b.querySelector && b.querySelector('small.fo'), k = b.onclick; if (s && k && /^Du /.test(s.textContent)) b.onclick = function (e) { Hand.frage = s.textContent; return k.call(this, e); }; } return r; }; }
  /* der Knopf: erst die Bewegung, dann die Wirkung */
  { const i0 = G.interact; G.interact = () => { const n = G.near; if (G.mode !== 'play' || !n || Hand.warte) return Hand.warte ? undefined : i0(); let l = ''; try { l = String(typeof n.l === 'function' ? n.l() : n.l || ''); } catch (e) { } const w = !n.a && Hand.finde(l), p = G.p; if (!w || GLX.TROCKEN && !Hand.probe || p.swim || p.air || G.fight) return i0(); if (p.drawn) { p.drawn = 0; UI.dirty = 1; } if (typeof n.x === 'number') p.yaw = Math.atan2(n.x - p.x, n.z - p.z); Hand.spiel(w[1], w[2]); const vor = p.gest; Hand.warte = { t: w[3], f0: G.fight, ok: n.ok, f: () => { n.f(); if (p.gest && p.gest !== vor && p.gest.a === 'loot') p.gest = vor && vor.t > 0 ? vor : null; } }; }; }
  { const s0 = G.step; G.step = dt => { s0(dt); Hand.tick(dt); Hand.setze(); }; }
}
