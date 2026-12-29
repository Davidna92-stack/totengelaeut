'use strict';
/* Momente: gemeinsame Technik der neu erzählten Nebenaufträge (quests/frost, erz, luchs, kraut und lorenz).
   Ankommen: Ein Auftrag beginnt nur, wenn David ruhig ist, nichts kämpft und seit drei Spielstunden (drei Minuten) keine Szene lief: Momente.ruhe().
   Alte Fassungen: Wer einen Auftrag schon offen hat, spielt ihn zu Ende, wie er war (Momente.alt, Momente.schritte). Der Merker KÜRZEL_neu trennt beide.
   Dazu: Bauteile, die nur unter einer Bedingung zu sehen sind, Tiere, die nur eine Geschichte lang leben, Atemwolken und Musik, die genau auf den Schlag einsetzt.
   Lädt nach linienszenen.js und vor allen qst-Dateien. */
const Momente = window.Momente = {
  fehlt: [], neu: [], /* neu: was beim Laden zurückgesetzt wird */
  jetzt() { return G.day * 24 + G.time; },
  ruhe(h = 3) { const p = G.p; return G.mode === 'play' && !G.fight && !Szene.an && !G.talk && !(G.nah || []).some(a => a.duel || a.btf || (a.st === 'knock' && Math.hypot(a.x - p.x, a.z - p.z) < 14)) && p.hp > 0 && !p.air && p.act !== 'sleep' && this.jetzt() - (G.flag.mo_t ?? -99) >= h; },
  nah(x, z, r, zone = 'world') { return G.zone === zone && Math.hypot(G.p.x - x, G.p.z - z) < r; },
  offen() { return Object.values(G.quests).filter(q => q && !q.done).length; },
  merk(k) { G.flag[k] = G.day || 1; },
  seit(k) { return G.flag[k] ? G.day - G.flag[k] : -1; },
  /* wie viele Spielstunden sind seit merkStd(k) vergangen? */
  merkStd(k) { G.flag[k] = this.jetzt(); }, std(k) { return G.flag[k] === undefined ? -1 : this.jetzt() - G.flag[k]; },

  /* ---------- alte und neue Fassung nebeneinander ---------- */
  alt(q, L, wann) { /* wann: eigene Bedingung für die alte Fassung */ const ok = wann || (() => !!G.quests[q] && !F(q + '_neu')); for (const [k, id] of L) { const x = NPC[k] && NPC[k].top.find(t => t.id === id); if (!x) { this.fehlt.push(k + '/' + id); continue; } const c0 = x.c, f0 = x.f; x.c = () => ok() && (!c0 || c0()); /* hinter einem Aufruf, damit die Regie die alte Fassung nicht mitzählt */ if (f0) x.f = () => f0(); } },
  schritte(q) { const N = QS[q]; Object.defineProperty(QS, q, { configurable: true, enumerable: true, get: () => !G.quests || !G.quests[q] || F(q + '_neu') ? N : undefined }); },
  /* alte Zielregeln gelten nur für die alte Fassung; die Schritte der neuen bringen ihr Ziel selbst mit */
  /* das alte Mitzählen („Kupfererz 1 von 3“) hört auf, sobald abgegeben ist */ Z: {}, zaehler(q, ok) { this.Z[q] = ok; },

  /* ---------- Bauteile unter einer Bedingung: steht(Prüfung, b => …, x, z, Umkreis, { weit, hart: [[x, z, b, t, h]] }) ---------- */
  D: [], steht(ok, bau, x, z, r = 3, o = {}) { const b = new MB(), y = World.height(x, z) + (o.hoch || 0); b.push().at(x, y, z, o.ry || 0); bau(b); b.pop(); const s = commit(b, x, y + 1, z, r, { far: o.weit || 150 }), c = (o.hart || []).map(q => { const w = o.ry || 0, C = Math.cos(w), S = Math.sin(w); return World.obb(x + q[0] * C + q[1] * S, z - q[0] * S + q[1] * C, q[2], q[3], w, y - 1, y + (q[4] || 1), q[5] ? { ho: q[5] } : undefined); }); this.D.push({ ok, s, c, r, an: null }); return s; },
  zeig() { if (!G.flag || !G.p) return; for (const d of this.D) { let a = false; try { a = !!d.ok(); } catch (e) { } if (a === d.an) continue; d.an = a; d.s.cr = a ? d.r : -1000; /* so fällt es sicher aus dem Bild, auch wenn die Kamera davorsteht */ for (const c of d.c) if (c) c.off = !a; } },

  /* ---------- Tiere für eine Geschichte: kein Gegner, kein Hindernis. tu: 'idle', 'ground' (liegt), geh([x, z], Tempo, danach) ---------- */
  T: {},
  tier(id, art, o = {}) {
    if (this.T[id]) return this.T[id]; const M = MON[art], me = { id, ok: o.ok || (() => true), ziel: null, danach: 'idle', a: { k: art, id: 'mo_' + id, n: o.n || '', rig: 'quad', r: .4, look: { ...M.look, basis: M.look.basis || M.look, ...(o.look || {}) }, hp: 1, hpMax: 1, m: { sp: 6 }, st: 'idle', act: 'idle', at: 0, ph: 0, clock: rnd(20), spd: 0, vx: 0, vz: 0, yaw: 0, x: 0, y: 0, z: 0, zone: 'x', lookY: 0 } };
    me.hin = (x, z, yaw = 0, act = 'idle', y) => { const a = me.a; a.x = x; a.z = z; a.y = y ?? World.ground(x, z, World.height(x, z) + .4); me.fest = y; a.yaw = yaw; a.act = act; a.spd = 0; a.zone = G.zone; a.lx0 = undefined; me.ziel = me.L = null; me.sl = me.yd = undefined; me.auf = null; return me; }; /* langsam umdrehen */ me.dreh = y => { me.yd = y; return me; };
    me.fort = () => { me.a.zone = 'x'; me.ziel = me.L = null; return me; }; me.da = () => me.a.zone === G.zone; /* weite Wege gehen um Bäume und Steine herum */ me.geh = (z, v = 1.4, danach = 'idle') => { me.v = v; me.danach = danach; me.fest = undefined; me.sl = me.yd = undefined; me.L = null; const a = me.a; if (a.zone === 'world' && Math.hypot(z[0] - a.x, z[1] - a.z) > 5 && World.path) try { const P = World.path(a.x, a.z, z[0], z[1], 6000); if (P && P.length > 1) me.L = P.map(q => Array.isArray(q) ? q : [q.x, q.z]).slice(1); } catch (e) { } if (me.L) me.L.push(z); me.ziel = me.L ? me.L.shift() : z; return () => !me.ziel; };
    me.blick = q => { me.auf = q; return me; }; return this.T[id] = me;
  },
  tiere(dt) { for (const id in this.T) { const m = this.T[id], a = m.a; if (a.zone !== G.zone) continue; a.clock += dt; if (m.ziel) { const dx = m.ziel[0] - a.x, dz = m.ziel[1] - a.z, d = Math.hypot(dx, dz), v = m.L && m.L.length ? m.v : Math.min(m.v, d * 3 + .3); if (m.L && m.L.length && d < .7) m.ziel = m.L.shift(); else if (d < .12) { m.ziel = null; a.spd = 0; a.vx = a.vz = 0; a.act = m.danach; } else { const k = Math.min(1, v * dt / d); a.x += dx * k; a.z += dz * k; a.vx = dx / d * v; a.vz = dz / d * v; a.spd = v; a.act = v > 2.7 ? 'run' : 'walk'; a.yaw += clamp(angDiff(a.yaw, Math.atan2(dx, dz)), -7 * dt, 7 * dt) || 0; } } else { a.spd = 0; if (m.yd !== undefined) a.yaw += clamp(angDiff(a.yaw, m.yd), -2.2 * dt, 2.2 * dt) || 0; } if (m.fest === undefined) a.y = World.ground(a.x, a.z, a.y + .6); else a.y = m.fest; if (m.sl !== undefined) a.sl = m.sl; /* halb liegend: 0 steht, 1 liegt */ const q = m.auf === 'david' ? G.p : m.auf; a.lookY = lerp(a.lookY || 0, q ? clamp(angDiff(a.yaw, Math.atan2(q.x - a.x, q.z - a.z)), -1.4, 1.4) : Math.sin(a.clock * .5) * .2, Math.min(1, dt * 2.5)); } },
  tierMalen() { for (const id in this.T) { const a = this.T[id].a; if (a.zone !== G.zone || Math.hypot(a.x - G.cam.x, a.z - G.cam.z) > 90) continue; const dt = clamp(G.t - (a.mt ?? G.t), 0, .1); a.mt = G.t; DRAW.quad(a, dt); } },

  /* ---------- Tag: von P[0][0] bis zur Stunde bis steht jemand woanders, sonst lebt er weiter wie immer. tagMit('hildger', () => Bedingung, [[20.5, null, x, z, 'idle', Blick]], 4.5) ---------- */
  tagMit(k, wann, P, bis) {
    const n = NPC[k]; if (!n) { this.fehlt.push(k); return; } let z = null, von0 = null; const a = P[0][0], drin = t => a < bis ? t >= a && t < bis : t >= a || t < bis, e = [() => { try { return !!wann(); } catch (x) { return false; } }, null];
    Object.defineProperty(e, 1, { enumerable: true, get() { const d = n.day0 || n.day; if (z && von0 === d) return z; von0 = d; let l = d[d.length - 1]; for (const q of d) if (q[0] <= bis) l = q; const R = d.filter(q => !drin(q[0])); if (!R.some(q => q[0] === bis)) R.push([bis, ...l.slice(1)]); return z = R.concat(P).sort((x, y) => x[0] - y[0]); } }); this.TM.push([k, e]);
  }, TM: [], /* erst nach Content.install einsetzen: tage.js zählt die Einträge in NPC.alt ab */ tage0() { for (const [k, e] of this.TM.splice(0)) (NPC[k].alt = NPC[k].alt || []).unshift(e); },
  /* Kamera am Hang: k([x, Höhe über dem Boden dort, z], nach, blick, Sekunden, { bis, linse }) */
  hang(s) { const h = q => { const w = s.w(q[0], 0, q[2]); return [q[0], q[1] + World.height(w[0], w[2]) - (s.ort.y || 0), q[2]]; }; return (von, nach, blick, t = 5, o = {}) => { s.kamera({ von: h(von), nach: h(nach), blick: h(blick), bis: h(o.bis || blick), t }); if (o.linse) s.linse(o.linse); }; },
  /* wer nicht zur Szene gehört, steht solange nicht im Bild (hinten kommt er wieder) */
  leer(s, r) { for (const a of G.actors) if (a !== G.p && a.zone === s.zone && !a.szene && Math.hypot(a.x - s.ort.x, a.z - s.ort.z) < r) { s.figur(a, { x: 0, z: 0, y: 0 }); a.zone = 'x'; } },

  /* ---------- Schrift aus Strichen: schrift(b, 'TEXT', x, y, z, Höhe, Strichstärke) steht mittig um x auf der Fläche z und sieht nach vorn (+z) ---------- */
  ABC: { A: '00 51 a0,24 84', B: '00 0a 7a 98 65 05,65 93 71 00', C: 'a8 7a 3a 08 02 30 70 a2', D: '00 0a 6a a7 a3 60 00', E: 'a0 00 0a aa,05 75', F: '00 0a aa,05 75', G: 'a8 7a 3a 08 02 30 80 a2 a5 65', H: '00 0a,a0 aa,05 a5', I: '50 5a', K: '00 0a,9a 04,26 a0', L: '0a 00 80', M: '00 0a 54 aa a0', N: '00 0a a0 aa', O: '30 02 08 3a 7a a8 a2 70 30', P: '00 0a 7a 98 65 05', R: '00 0a 7a 98 65 05,45 a0', S: '98 6a 2a 08 26 84 a2 80 30 01', T: '0a aa,5a 50', U: '0a 02 20 80 a2 aa', V: '0a 50 aa', W: '0a 20 57 80 aa', Z: '0a aa 00 a0', Ö: '30 02 07 28 88 a7 a2 70 30,2a 3a,7a 8a', Ü: '0a 02 20 80 a2 aa,2c 3c,7c 8c', Ä: '00 58 a0,24 84,2a 3a,7a 8a', '&': 'a0 27 48 6a 88 13 21 50 a4', '.': '40 50 51 41 40', ',': '51 30', ':': '42 52,47 57', '0': '30 02 08 3a 7a a8 a2 70 30', '1': '28 5a 50', '2': '08 3a 7a a8 a6 00 a0', '4': '70 7a 03 a3', '5': 'aa 0a 06 66 a4 a2 70 20 01', '6': '98 6a 3a 08 02 30 70 a2 a4 66 26 04', '9': '12 40 70 a2 a8 7a 3a 08 06 34 74 a6', '7': '0a aa 30', '8': '35 18 3a 7a 98 75 35 02 30 70 a2 75', '3': '09 3a 7a 98 65 35,65 a3 70 30 01' },
  schrift(b, text, x, y, z, h, d = .014) {
    const w = h * .52, l = h * .20, q = c => c === ' ' ? w * .7 : c === 'I' || c === '.' || c === ',' || c === ':' ? w * .42 : w, T = [...text]; let u = x - T.reduce((s, c) => s + q(c) + l, -l) / 2; const v = c => (c === 'a' ? 10 : c === 'c' ? 12 : +c) / 10;
    for (const c of T) { const S = this.ABC[c], g = q(c), eng = g < w && c !== ' '; if (S) for (const zug of S.split(',')) { const P = zug.trim().split(' ').map(k => k === '51' && c === 'A' ? [.5, 1] : k === '51' ? [.5, .1] : [v(k[0]), v(k[1])]); for (let i = 1; i < P.length; i++) { const X = p => u + (eng ? (p[0] - .5) * w + g / 2 : p[0] * w); b.beam(X(P[i - 1]), y + P[i - 1][1] * h, z, X(P[i]), y + P[i][1] * h, z, d, d * .5); } } u += g + l; }
  },

  /* ---------- Atem in der Kälte: eine kleine Wolke vor dem Mund ---------- */
  atem(a, stark = 1) { const l = (.26 + (G.dayK ?? 1) * .30) * stark, w = a.isP ? a.yaw : a.szene ? a.szene.yaw ?? a.yaw : a.yaw, H = (a.act === 'sit' ? 1.12 : 1.55) * (a.look && a.look.scale || 1), x = a.x + Math.sin(w) * .24, z = a.z + Math.cos(w) * .24; for (let i = 0; i < 3; i++) G.part({ x, y: a.y + H, z, vx: Math.sin(w) * rnd(.30, .55), vy: rnd(.02, .08), vz: Math.cos(w) * rnd(.30, .55), s: rnd(.020, .032), ds: .15, r: l, g: l, b: l * 1.04, o: .07 * stark, life: rnd(.6, .95), k: 1, soft: 1, rot: rnd(6) }); },

  /* ---------- Musik auf den Schlag: laden, solange noch geredet wird, dann ab der ersten Note ---------- */
  lade(n) { if (typeof MUS !== 'undefined' && MUS.hol && AU.c) MUS.hol(n); },
  musik(n, laut = .8, ab = 0, ein = .04) { if (typeof MUS === 'undefined' || !AU.c || !MUS.an) return; if (MUS.D && MUS.D.r) MUS.weg('r', .8); MUS.still = AU.c.currentTime + 90; MUS.an('mo', n, ein, laut, ab, 0); this.mz = G.t; },
  musikAus(t = 5) { if (typeof MUS !== 'undefined' && MUS.D && MUS.D.mo) MUS.weg('mo', t); this.mz = 0; },
  /* Klang an einem Ort; was der Vorrat nicht kennt, bleibt still */
  ton(n, x, z, v = .8, o = {}) { if (typeof KLANG !== 'undefined' && KLANG.bank && KLANG.bank[n] && KLANG.ort) KLANG.ort(n, { x, z }, v, { weit: 40, ...o }); },

  /* Ansehen beim Folgen-System der Gilden, sobald es da ist */
  folge(w) { if (typeof Folgen !== 'undefined' && Folgen.wirkt) try { Folgen.wirkt(w); } catch (e) { } },
  /* ein neuer Gegenstand zeigt im Beutel das Bild eines alten */
  bild: {}, bilder() { if (typeof DINGE !== 'undefined' && DINGE.P) for (const k in this.bild) if (!DINGE.P[k] && DINGE.P[this.bild[k]]) DINGE.P[k] = DINGE.P[this.bild[k]]; },
  /* ---------- Uhr ---------- */
  U: [], uhr(f) { this.U.push(f); }, u: 0,
  tick(dt) { if (!G.p || !G.flag) return; this.tiere(dt); if ((this.u += dt) < .4) return; const s = this.u; this.u = 0; this.zeig(); if (this.mz && G.t - this.mz > 75 && !Szene.an) this.musikAus(8); if (G.mode === 'play' || G.mode === 'talk') for (const f of this.U) f(s); }
};
{ const s0 = Szene.schluss; Szene.schluss = function () { const da = this.an; const r = s0.call(this); if (da && G.flag) G.flag.mo_t = Momente.jetzt(); return r; }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); try { Momente.tick(dt); } catch (e) { if (!Momente.f1) { Momente.f1 = 1; console.warn('Momente', e); } } }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); Momente.tierMalen(); }; }
{ const p0 = populate; populate = () => { Momente.tage0(); Momente.bilder(); for (const f of Momente.neu) f(); p0(); for (const k in Momente.T) Momente.T[k].fort(); Momente.zeig(); }; }
{ const i0 = Content.install; Content.install = () => { i0(); if (typeof QSTAND !== 'undefined') for (const q in Momente.Z) { const f = QSTAND[q], ok = Momente.Z[q]; if (f) QSTAND[q] = () => ok() ? [] : f(); } }; }
