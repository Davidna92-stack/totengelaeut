'use strict';
/* abgang: Niemand löst sich vor Davids Augen in Luft auf, und niemand steht plötzlich da (Messung vom 29.12.: 16 Stellen).
   Nimmt die Geschichte jemanden aus der Welt (npc.off), dreht er sich um und geht: heim, sonst zur nächsten Haustür, sonst die Straße entlang, in jedem Fall weg von David. Weg ist er erst, wenn ihn keiner mehr sieht.
   Wer nicht gehen kann (liegt, hängt, schläft), bleibt, bis David wegsieht. Kommt jemand neu dazu, kommt er von einer Tür oder Straße her gelaufen.
   Sofort geht es nur im schwarzen Bild, in Szenen, nach einer Reise, bei Geistern und Toten und wenn an derselben Stelle ein anderer Körper erscheint (Gegner, Leiche).
   Wird jemand abgeführt, holt ihn eine Wache. Lädt nach verhalten.js, hand.js und vor ortsbezug.js. */
const Abgang = {
  L: {}, dunkel: 0, hell: -9, wahl: null, n: 0,
  /* sieht David ihn gerade? */
  bild(a) {
    const p = G.p, c = G.cam, d = dist2(a, p); if (a.zone !== G.zone || d > 75) return 0; if (d < 2.2) return 1;
    const dx = a.x - c.x, dz = a.z - c.z, l = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / l < .40) return 0; return freiSicht(a.x, a.y, a.z, p.x, p.y, p.z) ? 1 : 0;
  },
  sofort(a, neu) {
    const p = G.p; if (this.dunkel || !p || G.t < this.hell && G.t > this.hell - 2 || G.mode !== 'play' && G.mode !== 'talk' || typeof Szene !== 'undefined' && Szene.an) return 1;
    if (a.zone !== G.zone || dist2(a, p) > 48 || a.hp <= 0 || a.st === 'knock' || a.act === 'knock' || a.act === 'dead' || a.npc.ghost || a.szene || a.foe || a.helfer) return 1;
    return G.actors.some(b => b !== a && b !== p && b.zone === a.zone && Math.hypot(b.x - a.x, b.z - a.z) < 1.4 && (b.mon || b.st === 'dead' || neu.has(b))) ? 1 : 0;
  },
  starr(a) { const s = a.spot; return a.act === 'sleep' || s && a.arr && (s.act === 'liegt' || s.act === 'haengt' || s.act === 'sleep' || s.act === 'fessel') ? 1 : 0; },
  /* Haustüren und Straßenpunkte in der Nähe, die besten zuerst. weg: 1 fort von David, 0 her zu ihm */
  orte(x0, z0, a, weit = 60, nah = 4) {
    const p = G.p, K = [], w0 = Math.atan2(p.x - x0, p.z - z0), an = (x, z) => Math.abs(angDiff(w0, Math.atan2(x - x0, z - z0))), S = [...(a.npc.day0 || []), ...(Array.isArray(a.npc.day) ? a.npc.day : [])];
    for (const k in World.houses) { const o = World.houses[k]; if (!o.w || Math.abs(o.x - x0) > weit + 8 || Math.abs(o.z - z0) > weit + 8 || this.imHaus(k, x0, z0)) continue; const t = toW(o, o.dx || 0, o.d / 2 + 1), d = Math.hypot(t[0] - x0, t[1] - z0); if (d < nah || d > weit || Math.hypot(p.x - t[0], p.z - t[1]) < 4) continue; const heim = S.some(s => s && s.includes && s.includes(k)); K.push([d + (an(t[0], t[1]) < .7 ? 26 : 0) - (heim ? 45 : 0), { x: t[0], z: t[1], haus: k }]); }
    ROADS.forEach((r, i) => r.p.forEach((q, j) => { const d = Math.hypot(q[0] - x0, q[1] - z0); if (d < Math.max(14, nah) || d > weit + 12 || !begehbar('world', q[0], q[1])) return; K.push([d * 1.25 + 9 + (an(q[0], q[1]) < .9 ? 34 : 0), { x: q[0], z: q[1], weg: [i, j] }]); }));
    return K.sort((q, r) => q[0] - r[0]).map(q => q[1]);
  },
  imHaus(k, x, z) { const o = World.houses[k], c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), dx = x - o.x, dz = z - o.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < o.w / 2 + .3 && Math.abs(v) < o.d / 2 + .3; },
  /* im Verlies: Felder von hier aus abgehen, das fernste nehmen, das David nicht sieht */
  verlies(a) {
    const d = World.dun[a.zone]; if (!d || !d.map) return null; const i0 = Math.round((a.x - d.x) / 4), j0 = Math.round(a.z / 4), W = new Map([[i0 + ',' + j0, 0]]), Q = [[i0, j0, 0]], p = G.p; let b = null, bs = -1;
    while (Q.length) { const [i, j, n] = Q.shift(); if (n > 9) continue; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + u) + ',' + (j + v), x = d.x + (i + u) * 4, z = (j + v) * 4; if (W.has(k) || !begehbar(a.zone, x, z)) continue; W.set(k, n + 1); Q.push([i + u, j + v, n + 1]); const e = Math.hypot(x - p.x, z - p.z), s = e + n * 2 + (freiSicht(x, 0, z, p.x, p.y, p.z) ? 0 : 14); if (e > 5 && s > bs) { bs = s; b = { x, z }; } } }
    return b;
  },
  ziel(a, u) {
    if (a.zone !== 'world') return this.verlies(a);
    if (u && u.z && u.z.weg) { /* weiter dieselbe Straße hinunter */ const [i, j] = u.z.weg, r = ROADS[i].p, p = G.p, L = [j + 1, j - 1].filter(q => r[q] && begehbar('world', r[q][0], r[q][1])).sort((q, s) => Math.hypot(r[s][0] - p.x, r[s][1] - p.z) - Math.hypot(r[q][0] - p.x, r[q][1] - p.z)); if (L.length) return { x: r[L[0]][0], z: r[L[0]][1], weg: [i, L[0]] }; }
    if (u && u.z && u.z.haus && !u.z.drin) { const o = World.houses[u.z.haus], q = Verhalten.drin(u.z.haus, o); return { x: q[0], z: q[1], haus: u.z.haus, drin: 1 }; }
    const K = this.orte(a.x, a.z, a); if (K.length) return K[0];
    const p = G.p, w0 = Math.atan2(a.x - p.x, a.z - p.z); for (const r of [26, 18, 12]) for (const e of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9]) { const x = a.x + Math.sin(w0 + e) * r, z = a.z + Math.cos(w0 + e) * r; if (begehbar('world', x, z)) return { x, z }; } return null;
  },
  los(a, u) {
    const z = this.ziel(a, u); if (!z) { u.art = 'bleibt'; return; } u.z = z; this.n++;
    Verhalten.gib(a, { art: 'abgang', x: z.x, z: z.z, v: u.v, act: 'idle', halt: 1, T: 170, dann: () => { if (u.z.drin) { u.art = 'bleibt'; return; } if ((u.k = (u.k || 0) + 1) < 9) { a.auf = null; } } });
    if (u.haft && !u.wache) { const w = Verhalten.naechsteWache(a); if (w) { u.wache = w; Verhalten.gib(w, { art: 'geleit', ziel: a, ab: 1.3, seite: .8, v: Math.max(3, u.v), act: 'guard', halt: 1, T: 150 }); Verhalten.ruf(w, 'da', 1); } }
  },
  beginn(a, nach) {
    const w = this.wahl && G.t - this.wahl.t < 60 && G.t >= this.wahl.t ? this.wahl.s : '', haft = /verhaft|abgeholt|abgeführt|Richter|zum Vogt|Kerker|du mitkommst|kommst mit/i.test(w) ? 1 : 0;
    const u = this.L[a.k] = { a, nach, t: 0, un: 0, stumm: a.stumm, haft, v: haft ? 1.5 : /verschwinde|lauf|hau ab/i.test(w) ? 3.2 : 1.7, art: this.starr(a) ? 'bleibt' : 'geht' }; a.stumm = 1; return u;
  },
  weg(k, nach) { const u = this.L[k]; delete this.L[k]; const a = u.a; a.stumm = u.stumm; if (u.nirgends && a.spot && a.spot.weg) { a.x = a.spot.x; a.z = a.spot.z; } if (a.auf && a.auf.art === 'abgang') a.auf = null; a.arr = u.nirgends && a.spot && a.spot.weg ? 1 : 0; a.path = null; if (!u.nirgends) a.zone = nach || u.nach; if (u.wache && u.wache.auf && u.wache.auf.art === 'geleit') Verhalten.fertig(u.wache); },
  tick(dt) {
    if (typeof Szene !== 'undefined' && Szene.an) this.hell = G.t + .6;
    for (const k in this.L) {
      const u = this.L[k], a = u.a; if (G.npc[k] !== a) { delete this.L[k]; continue; } if (u.nirgends && !(a.spot && a.spot.weg)) { /* er wird doch noch gebraucht */ a.stumm = u.stumm; if (a.auf && a.auf.art === 'abgang') Verhalten.fertig(a); delete this.L[k]; continue; } if (a.zone !== G.zone || a.hp <= 0) { this.weg(k); continue; } if (G.talk === a) continue;
      u.t += dt; const d = dist2(a, G.p), h = u.z && u.z.haus && u.z.drin && this.imHaus(u.z.haus, a.x, a.z) && !this.imHaus(u.z.haus, G.p.x, G.p.z), s = h && d > 8 ? 0 : this.bild(a); u.un = s ? 0 : u.un + dt; if (u.un > .9 && (d > 7 || u.t > 14) || d > 66 || u.t > 160) { this.weg(k); continue; }
      if (u.art === 'geht' && !a.auf && G.mode !== 'cut') this.los(a, u);
    }
    for (const a of this.K) if (a.arr || a.zone !== G.zone) { a.kommt = 0; this.K.delete(a); }
  },
  /* Jemand kommt dazu: von einer Tür oder Straße her, die David gerade nicht sieht */
  K: new Set(),
  auftritt(a) {
    const s = a.spot, p = G.p; if (!s || a.zone !== 'world' || G.mode !== 'play' || STARR[s.act] || s.act === 'sleep' || s.act === 'haengt' || s.in) return 0; if (!this.bild({ zone: a.zone, x: s.x, y: s.y ?? World.height(s.x, s.z), z: s.z })) return 0;
    for (const q of this.orte(s.x, s.z, a, 46, 9)) { const y = World.height(q.x, q.z); if (Math.hypot(q.x - p.x, q.z - p.z) < 10 || this.bild({ zone: 'world', x: q.x, y, z: q.z })) continue; a.x = q.x; a.z = q.z; a.y = World.ground(q.x, q.z, y + .6); a.arr = 0; a.path = null; a.kommt = 1; this.K.add(a); return 1; } return 0;
  },
  /* Plan „nirgends“ (Haus x): Wer dort hinsoll, geht erst sichtbar fort; wer von dort kommt, kommt gelaufen */
  nirgends() {
    for (const a of G.nah) if (a.npc && a.spot && a.spot.weg && !a.arr && !this.L[a.k] && a.zone === G.zone && a.z > -3000) { if (this.sofort(a, this.LEER)) { a.x = a.spot.x; a.z = a.spot.z; a.arr = 1; } else this.beginn(a, a.zone).nirgends = 1; }
  },
  LEER: new Set(),
  her() { if (!G.p || G.mode !== 'play') return; for (const k in G.npc) { const a = G.npc[k]; if (!a.arr && a.z < -3000 && a.spot && !a.spot.weg && a.zone === G.zone && dist2({ x: a.spot.x, z: a.spot.z }, G.p) < 60 && !(this.dunkel || G.t < this.hell && G.t > this.hell - 2 || typeof Szene !== 'undefined' && Szene.an) && !this.auftritt(a)) { a.x = a.spot.x; a.z = a.spot.z; a.arr = 1; } } },
  da(a) { if (!a || !a.kommt || !a.spot) return; const s = a.spot; if (dist2(a, G.p) > 4) { a.x = s.x; a.z = s.z; a.y = s.y ?? World.height(s.x, s.z); a.yaw = s.yaw; a.arr = 1; } a.kommt = 0; this.K.delete(a); }
};
{
  const p0 = Content.plaene; Content.plaene = function () {
    const vor = {}; for (const k in G.npc) { const a = G.npc[k]; if (a.npc.off) vor[k] = a.zone; } const r = p0.apply(this, arguments), neu = new Set(), fort = []; if (!G.p) return r;
    for (const k in vor) { const a = G.npc[k]; if (!a) continue; const u = Abgang.L[k]; if (u) { if (a.zone === vor[k]) { a.stumm = u.stumm; if (a.auf && a.auf.art === 'abgang') Verhalten.fertig(a); delete Abgang.L[k]; } else { u.nach = a.zone; a.zone = vor[k]; } continue; } if (a.zone === vor[k]) continue; if (a.zone === G.zone && a.hp > 0) neu.add(a); else if (vor[k] === G.zone) fort.push([a, a.zone]); }
    for (const [a, z] of fort) { a.zone = G.zone; if (Abgang.sofort(a, neu)) { a.zone = z; a.fort = 1; } else Abgang.beginn(a, z); }
    Abgang.nirgends(); for (const a of neu) if (!Abgang.sofort(a, neu) && !fort.some(([b]) => b.spot && a.spot && Math.hypot(b.x - a.spot.x, b.z - a.spot.z) < 2.5)) Abgang.auftritt(a);
    return r;
  };
  const s0 = G.settle; G.settle = f => { if (f) { for (const k in Abgang.L) if (G.npc[k] === Abgang.L[k].a) Abgang.weg(k); else delete Abgang.L[k]; Abgang.K.clear(); } s0(f); if (!f) Abgang.her(); };
  const f0 = UI.fade; UI.fade = function (f, hold) { return f0.call(this, () => { Abgang.dunkel = 1; try { return f(); } finally { Abgang.dunkel = 0; if (G.t !== undefined) Abgang.hell = G.t + .9; } }, hold); };
  for (const n of ['durch', 'reise']) { const r0 = G[n]; if (typeof r0 === 'function') G[n] = function () { Abgang.hell = G.t + .9; return r0.apply(this, arguments); }; }
  const l0 = UI.lines; UI.lines = function (a, L, f) { if (Array.isArray(L)) for (const s of L) if (typeof s === 'string' && s[0] === '>') { Abgang.wahl = { t: G.t, s }; break; } return l0.apply(this, arguments); };
  const t0 = UI.talk; UI.talk = function (a) { Abgang.da(a); return t0.apply(this, arguments); };
  const e0 = G.step; G.step = dt => { e0(dt); if (G.p && (G.mode === 'play' || G.mode === 'talk' || G.mode === 'cut')) Abgang.tick(dt); };
}
