'use strict';
/* Der Hungerhirsch, nach Davids Bild vom 29.12.2026 (Satz qhirsch, gebaut mit bau/modell3d/glbein.py). Seltener Gegner bei Nacht im Wald.
   Er rührt sich nicht, solange man ihn ansieht. Sieht man weg, steht er näher. Feuer und Häuser meidet er: Wer dorthin läuft, ist sicher.
   Höchstens einer, frühestens jede dritte Nacht, nie in der ersten. Er kommt nach jedem Sieg stärker wieder, die großen Begegnungen folgen mit den Quests. Steht nie im Umkreis von 40 m um einen Platz, an dem Leute sind. Lädt nach kampf.js, arten.js und hohestadt.js. */
{
  MON.hungerhirsch = { n: 'Hungerhirsch', lvl: 9, rig: 'human', hp: 360, at: 58, ar: 10, sp: 6.3, xp: 320, si: 22, re: 2.1, rad: .42, dur: .9, pack: 0, swing: 'claw', look: { ...MON.schrat.look, armS: 1.2, headS: 1, scale: 1.3 }, loot: { geweih: 1, knochen: .8 }, snd: 'growl' };
  if (typeof ARTEN3 !== 'undefined') ARTEN3.hungerhirsch = [['qhirsch -', 1.38], ['qhirsch -', 1.46, [.92, .88, .86]], ['qhirsch -', 1.32, [1.04, .98, .94]]];
  const H = window.Hungerhirsch = { a: null, u: 0, CHANCE: .18,
    nacht: () => G.time > 21.2 || G.time < 4.7,
    wald(x, z) { const S = new Set(); for (let i = 0; i < 9; i++) { const r = i ? 11 : 0, w = i / 8 * TAU; for (const c of World.near(x + Math.cos(w) * r, z + Math.sin(w) * r) || []) if (c.tree) S.add(c); } return S.size; },
    hell(x, z, r) { for (const f of World.fires || []) if (!(f.aus > G.t) && Math.hypot(f.x - x, f.z - z) < r) return 1; return leuteNah(x, z, r) ? 1 : 0; },
    /* Steht er im Bild und nichts dazwischen? */
    sieht(a) { const c = G.cam, dx = a.x - c.x, dz = a.z - c.z, l = Math.hypot(dx, dz) || 1; return l < 75 && (dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / l > .60 && sicht(a); },
    komm() {
      const p = G.p; for (let i = 0; i < 26; i++) {
        const w = G.cam.yaw + (i % 2 ? 1 : -1) * rnd(.35, 1.25), r = rnd(30, 42), x = p.x + Math.sin(w) * r, z = p.z + Math.cos(w) * r; if (leuteNah(x, z, 40) || this.wald(x, z) < 3 || this.hell(x, z, 18)) continue;
        const h = World.height(x, z); if (h < (World.lakeY ?? -99) + .4 || World.inside(x, h + .9, z, .5) || Math.abs(h - p.y) > 9) continue;
        const a = makeMon('hungerhirsch', x, z, 'hh.' + G.day, 'hungerhirsch'), st = Math.min(6, G.flag.hh_tot || 0); /* nach jedem Sieg kommt er stärker wieder (David, 29.12.) */ if (st) { a.m = { ...a.m, at: Math.round(a.m.at * (1 + .16 * st)), ar: a.m.ar + 3 * st, sp: a.m.sp + .12 * st, xp: Math.round(a.m.xp * (1 + .35 * st)) }; a.at0 = a.m.at; a.ar = a.m.ar; a.hp = a.hpMax = Math.round(a.hpMax * (1 + .38 * st)); } a.y = h; a.yaw = Math.atan2(p.x - x, p.z - z); a.lauer = { t: 0, weg: 0, mal: 0, scheu: 0 }; G.actors.push(a); this.a = a; G.flag.hh_ab = G.day + 3; if (KLANG.ort) KLANG.ort('knarren', { x, z }, .5); return a;
      } return null;
    },
    fort(a) { G.actors = G.actors.filter(q => q !== a); if (this.a === a) this.a = null; },
    los(a) { a.lauer = null; a.hu = 1; wake(a); AU.mon(a.m.snd, 1.2); G.shake = Math.max(G.shake || 0, .22); },
    lauert(a, dt) {
      const p = G.p, L = a.lauer, d = dist2(a, p), s = this.sieht(a), y = Math.atan2(p.x - a.x, p.z - a.z); L.t += dt; a.clock += dt; a.flash = Math.max(0, (a.flash || 0) - dt * 5); a.hitT = Math.max(0, (a.hitT || 0) - dt); if (a.stun > 0) a.stun -= dt;
      const steh = () => { a.spd = lerp(a.spd, 0, 1 - Math.exp(-dt * 14)); a.act = 'idle'; a.path = null; boden(a, dt); };
      if (a.hp < a.hpMax && !L.flieht) return this.los(a); L.u = (L.u || 0) - dt; if (L.u <= 0) { L.u = .8; L.hell = this.hell(p.x, p.z, 12); }
      if (L.flieht || !this.nacht()) { if (!s && (d > 26 || L.t > 40)) return this.fort(a); goTo(a, a.x - Math.sin(y) * 12, a.z - Math.cos(y) * 12, 5.2, dt); a.act = 'run'; return boden(a, dt); }
      if (d > 95) return this.fort(a); if (L.hell) { L.scheu += dt; if (L.scheu > 16 && !s) return this.fort(a); if (d < 20) { L.flieht = 1; L.t = 0; } return steh(); }
      if (s) { if (L.weg > 5) { L.mal++; if (KLANG.ort) KLANG.ort('knarren', a, .35); } L.weg = 0; L.hin = (L.hin || 0) + dt; turn(a, y, 1.4, dt); if (d < 8 && L.hin > 1.3) return this.los(a); return steh(); }
      L.hin = 0; if (d > 6.2) { goTo(a, p.x, p.z, 3.4, dt); a.act = 'walk'; L.weg += a.spd * dt; return boden(a, dt); }
      L.dran = (L.dran || 0) + dt; turn(a, y, 3, dt); if (L.dran > 1.6) return this.los(a); steh();
    },
    tick(dt) {
      if (!G.p || G.mode !== 'play' || G.zone !== 'world') return; const a = this.a; if (a && a.st === 'dead') { G.flag.hh_ab = G.day + 6; G.flag.hh_tot = (G.flag.hh_tot || 0) + 1; this.a = null; } else if (a && !G.actors.includes(a)) this.a = null;
      this.u += dt; if (this.u < 4) return; this.u = 0; const p = G.p; if (this.a || !this.nacht() || G.day < 2 || (G.flag.hh_ab || 0) > G.day || p.hp <= 0 || G.talk || G.fight || typeof Szene !== 'undefined' && Szene.an) return; if (Math.random() > this.CHANCE || this.wald(p.x, p.z) < 5 || this.hell(p.x, p.z, 34)) return; this.komm();
    },
  };
  const m0 = window.mon; window.mon = (a, dt) => { if (a.k === 'hungerhirsch' && a.st !== 'dead') { if (a.lauer) return H.lauert(a, dt); if (a.st === 'chase' && (a.hu = (a.hu ?? 1) - dt) <= 0) { a.hu = 1; if (H.hell(G.p.x, G.p.z, 9)) { a.st = 'idle'; a.atk = null; a.lauer = { t: 0, weg: 0, mal: 0, scheu: 0, flieht: 1 }; return; } } } return m0(a, dt); };
  const t0 = Content.tick; Content.tick = dt => { t0(dt); H.tick(dt); };
}
