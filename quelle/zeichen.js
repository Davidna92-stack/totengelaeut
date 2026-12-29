'use strict';
/* Zeichen über den Köpfen: goldenes Ausrufezeichen, wer einen neuen Auftrag hat; silbernes Fragezeichen, wer in einem laufenden Auftrag als Nächstes gebraucht wird.
   Welche Themen einen Auftrag vergeben, steht im Gesprächscode selbst. Abschaltbar über G.opt.zeichen = 0. Lädt nach allen Inhalten. */
const Zeichen = {
  K: null, u: 0,
  bauen() { this.K = new Map(); for (const k in NPC) { const L = []; for (const t of NPC[k].top || []) { if (!t.f && typeof t.l !== 'function') continue; const q = [...(String(t.f || '') + (typeof t.l === 'function' ? String(t.l) : '')).matchAll(/G\.quest\(\s*['"`]([a-z0-9_]+)['"`]/g)].map(m => m[1]); if (t.start) q.push(...[].concat(t.start)); if (q.length) L.push([t, [...new Set(q)]]); } if (L.length) this.K.set(k, L); } },
  /* hat diese Person gerade etwas zu vergeben? */
  neu(k) { for (const [t, Q] of this.K.get(k) || []) { if (Q.every(q => G.quests[q]) || G.flag['d_' + k + '_' + t.id] && !t.k) continue; try { if (!t.c || t.c()) return Q; } catch (e) { } } return null; },
  /* wer ist in laufenden Aufträgen als Nächstes dran? */
  dran() { const S = new Set(); for (const q in G.quests) if (!G.quests[q].done) { let L; try { L = Ziel.of(q); } catch (e) { continue; } for (const z of L) S.add(Math.round(z[0] * 50) + ',' + Math.round(z[1] * 50)); } return S; },
  tick(dt) { if ((this.u -= dt) > 0) return; this.u = .7; if (!this.K) this.bauen(); const an = (G.opt.zeichen ?? 1) && G.mode !== 'title', S = an ? this.dran() : null, p = G.p; for (const k in G.npc) { const a = G.npc[k]; a.zei = 0; if (!an || a.zone !== G.zone || a.hp <= 0 || a.foe || a.act === 'sleep' || a.act === 'dead' || Math.abs(a.x - p.x) > 70 || Math.abs(a.z - p.z) > 70) continue; const Q = this.neu(k); a.zei = Q ? 1 : S.has(Math.round(a.x * 50) + ',' + Math.round(a.z * 50)) ? 2 : 0; a.zq = Q; } if (an) this.wenige(); },
  /* Nie überrumpeln (Davids Regel vom 28.12.): höchstens drei neue Zeichen zugleich, mit vielen offenen Aufträgen weniger. Zuerst die Hauptgeschichte, dann was zur Stufe passt, dann das Nächste.
     Wer gerade etwas angenommen hat, bekommt eine Weile Ruhe. Alle anderen haben ihren Auftrag trotzdem, man findet ihn im Gespräch */
  wahl: new Set(), ruhe: 0, alt: -1, HOECHST: 3,
  wenige() {
    const p = G.p, O = Object.values(G.quests).filter(q => q && !q.done).length; if (this.alt >= 0 && O > this.alt) this.ruhe = G.t + 80; this.alt = O; const N = []; for (const k in G.npc) { const a = G.npc[k]; if (a.zei !== 1) continue; let haupt = 0, st = 9; for (const q of a.zq || []) { const i = typeof QI !== 'undefined' && QI[q]; if (i && i[0] === 0) haupt = 1; if (i && i[1] > 0) st = Math.min(st, Math.abs(i[1] - p.lvl)); } N.push([k, a, haupt, (haupt ? -100 : 0) + st * 3 + Math.hypot(a.x - p.x, a.z - p.z) * .12 - (this.wahl.has(k) ? 14 : 0)]); }
    const max = O >= 6 ? 1 : O >= 3 ? 2 : this.HOECHST; N.sort((a, b) => a[3] - b[3]); this.wahl.clear(); let n = 0; for (const [k, a, haupt] of N) { if (n < max && (haupt || G.t >= this.ruhe)) { n++; this.wahl.add(k); } else a.zei = 0; }
  },
  /* dunkler Rand: dieselbe Form etwas größer und mit nach innen gedrehten Flächen, so bleibt nur der Saum sichtbar */
  rand(b, w) { const V = b.v, n = b.n, I = b.i.slice(), Q = 12 + (V.length / n - 12), P = new Map(), key = i => (V[i * Q] * 2e3 | 0) + ',' + (V[i * Q + 1] * 2e3 | 0) + ',' + (V[i * Q + 2] * 2e3 | 0); for (let i = 0; i < n; i++) { const k = key(i), e = P.get(k) || [0, 0, 0]; e[0] += V[i * Q + 3]; e[1] += V[i * Q + 4]; e[2] += V[i * Q + 5]; P.set(k, e); }
    b.mat(MAT.leather, 0x120a05); for (let i = 0; i < n; i++) { const e = P.get(key(i)), l = Math.hypot(...e) || 1, x = e[0] / l, y = e[1] / l, z = e[2] / l; b.vert(V[i * Q] + x * w, V[i * Q + 1] + y * w, V[i * Q + 2] + z * w, -x, -y, -z); } for (let i = 0; i < I.length; i += 3) b.i.push(n + I[i], n + I[i + 2], n + I[i + 1]); return b; },
  modelle() { { const b = new MB(); b.mat(MAT.glow, 0xffb224).lathe([[.001, .19], [.034, .20], [.046, .26], [.086, .54], [.088, .60], [.060, .65], [.001, .665]], 10).lathe([[.001, -.012], [.040, .002], [.060, .05], [.040, .098], [.001, .112]], 10); Mesh.z_neu = this.rand(b, .020).build(); }
    { const b = new MB(), R = .135, P = []; b.mat(MAT.glow, 0x9cc4dc); for (let i = 0; i <= 9; i++) { const a = Math.PI * (1.02 - i / 9 * 1.36); P.push([Math.cos(a) * R, .50 + Math.sin(a) * R]); } P.push([.02, .31], [0, .20]); for (let i = 1; i < P.length; i++) b.beam(P[i - 1][0], P[i - 1][1], 0, P[i][0], P[i][1], 0, .072); b.lathe([[.001, -.01], [.038, .002], [.056, .048], [.038, .094], [.001, .106]], 10); Mesh.z_dran = this.rand(b, .018).build(); } },
  malen() { if (G.mode === 'cut') return; const c = G.cam; for (const a of G.leute) { if (!a.zei || G.talk === a) continue; const d = Math.hypot(a.x - c.x, a.z - c.z); if (d > 60) continue; const S = a.look.scale || 1, sitzt = a.act === 'sit' || a.act === 'sit0' || a.act === 'ground' ? .62 : 0, s = (.78 + Math.min(.9, d * .024)) * (a.zei === 1 ? 1 : .86); A.reset(TM); A.tr(TM, a.x, a.y + 2.02 * S - sitzt + Math.sin(G.t * 2.3 + a.x) * .045, a.z); A.ry(TM, Math.atan2(c.x - a.x, c.z - a.z)); A.sc(TM, s); GLX.put(a.zei === 1 ? Mesh.z_neu : Mesh.z_dran, TM, .3, .3, .3); } }
};
{ const m0 = Content.meshes; Content.meshes = () => { m0(); Zeichen.modelle(); }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); if (G.mode !== 'title') Zeichen.malen(); }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.npc) Zeichen.tick(dt); }; }
