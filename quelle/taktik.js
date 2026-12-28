'use strict';
/* Taktik: Jede Art hat ihren eigenen Kopf. Wölfe heulen das Rudel herbei und beißen von hinten, Rotkappen stehlen und werfen Steine, Räuber gehen vor Pfeilen in Deckung und schneiden den Weg ab,
   Skelette kämpfen in Reihe, Trolle werfen Felsen. Alle merken sich, wie David kämpft. Ein Plan (a.pl) wird nach Nutzen gewählt und läuft, bis er erledigt ist; die Hiebe selbst bleiben in kampf.js.
   Lädt nach klug.js und epos.js. Der Mut (0 bis 1) hängt an der Nummer: Es gibt Draufgänger und Angsthasen. */
const Taktik = {
  H: { rolle: 0, fern: 0, vx: 0, vz: 0, x: 0, z: 0 },
  ART: { wolf: 'wolf', firnwolf: 'wolf', aschwolf: 'wolf', warg: 'wolf', wildhund: 'wolf', wegelagerin: 'wolf', graurueck: 'wolf', nachtzahn: 'wolf', kobold: 'kobold', schrat: 'kobold', ratte: 'ratte', hafenratte: 'ratte', troll: 'troll', grom: 'troll', malmer: 'troll', golem: 'golem', eisgolem: 'golem', glutgolem: 'golem', stollenwart: 'golem', rotbaer: 'baer', grubenbaer: 'baer', dornbaer: 'baer', echse: 'echse', echsenmutter: 'echse', schuppling: 'echse', spinne: 'spinne' },
  MUT: { wolf: .42, kobold: .26, ratte: .30, mensch: .46, baer: .85, echse: .60, keiler: .75, spinne: .70, tot: 9, skelett: 9, golem: 9, troll: .9, andre: .8 },
  art(a) { return a.gA || (a.gA = this.ART[a.k] || (a.m.look && a.m.look.bones ? 'skelett' : a.m.dead || a.m.look && a.m.look.zomb ? 'tot' : kart(a) === 'stoss' ? 'keiler' : a.m.hum && a.rig === 'human' ? 'mensch' : 'andre')); },
  mut(a) { if (a.mu === undefined) { const h = Klug.zahl(String(a.id)); a.mu = this.MUT[this.art(a)] + ((h >>> 4) % 100 / 100 - .5) * .5; } return a.mu; },
  fuehrt: a => a.look && a.look.foto === 'wolf4' && !a.m.boss,
  an: () => G.p.lvl >= 3 || G.opt.hart === 2,
  sagt(a, art) { if (a.m.hum && !a.npc) Klug.ruf(a, art); else if (KRUF.eigen[a.k] && this.art(a) === 'kobold') Klug.sag(a, pick(KRUF.eigen[a.k]), art); },
  /* Was David gerade tut und was er oft tut */
  tick(dt) {
    const p = G.p, H = this.H; if (!p || G.mode !== 'play' || H.t === G.t) return; H.t = G.t; const k = 1 - Math.exp(-dt * 5); if (Math.hypot(p.x - H.x, p.z - H.z) > 4) { H.vx = H.vz = 0; } else if (dt > 0) { H.vx = lerp(H.vx, (p.x - H.x) / dt, k); H.vz = lerp(H.vz, (p.z - H.z) / dt, k); } H.x = p.x; H.z = p.z;
    const r = p.roll > 0 ? 1 : 0; if (r && !H.r) H.rolle = Math.min(1, H.rolle + .22); H.r = r; const f = p.bow || p.casting ? 1 : 0; if (f && !H.f) H.fern = Math.min(1, H.fern + .3); H.f = f; const q = Math.exp(-dt / 40); H.rolle *= q; H.fern *= q; this.zielt = f;
  },
  /* Baum oder Fels zwischen sich und David */
  deckung(a) {
    const p = G.p, S = new Set(); let b = null, bs = 9; for (let i = 0; i < 9; i++) { const w = i * .785, r = i < 8 ? 4.5 : 0; for (const c of World.near(a.x + Math.sin(w) * r, a.z + Math.cos(w) * r)) { if (S.has(c) || !(c.r > .2 && c.r < 3.4) || c.off || c.thin || c.y1 !== undefined && c.y1 < a.y + 1.2) continue; S.add(c); const dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz) || 1, x = c.x + dx / l * (c.r + a.r + .35), z = c.z + dz / l * (c.r + a.r + .35), d = Math.hypot(x - a.x, z - a.z); if (l < 4 || d > bs || !begehbar(a.zone, x, z)) continue; bs = d; b = [x, z]; } } return b;
  },
  weit(a, l) { const p = G.p, w0 = Math.atan2(a.x - p.x, a.z - p.z); for (const s of [0, .5, -.5, 1, -1, 1.5, -1.5]) for (const r of [l, l * .6]) { const x = a.x + Math.sin(w0 + s) * r, z = a.z + Math.cos(w0 + s) * r; if (begehbar(a.zone, x, z)) return [x, z]; } return null; },
  neu(a, k, o) { a.pl = { k, t: 0, ...o }; a.dran = 0; a.path = null; return a.pl; },
  flieht(a, laut = 1) { const z = this.weit(a, 18); a.angstE = 1; if (!z) return 0; this.neu(a, 'flucht', { x: z[0], z: z[1], T: rnd(4.5, 7) }); a.atk = a.sturm = null; if (laut) { this.sagt(a, 'feig'); if (a.m.snd) AU.mon(a.m.snd, .7, 0, 'weh', a); } return 1; },
  /* Welcher Plan nützt gerade am meisten? */
  denk(a, d) {
    const p = G.p, H = this.H, art = this.art(a), kt = kart(a), l = G.lvlOf(a), n = RG.L.length, zug = imZug(a), klug = this.an(), menschlich = art === 'mensch', rudel = kt === 'rudel' || art === 'ratte'; let b = null, bs = .35; const pruef = (k, w, o) => { w += rnd(-.08, .08); if (w > bs) { bs = w; b = [k, o]; } };
    /* Angst: schwer verletzt und kein Held */
    if (!a.angstE && a.hp < a.hpMax * (art === 'kobold' || art === 'ratte' ? .45 : .28) && this.mut(a) < .45 && !a.m.big && d > .4) pruef('flucht', 1.1 - this.mut(a));
    /* Unerreichbar: Steine und Felsen */
    const fest = a.kd > platz(a) + 1.6 && ((a.klemmt || 0) > 1.4 || a.zone === 'world' && a.kd < 10 && p.y - World.height(p.x, p.z) > 1.3); if ((a.stT || 0) < G.t && a.kd < 17 && a.zone === G.zone) { if ((art === 'kobold' || menschlich && l < 14) && fest && sicht(a)) pruef('wurf', .85); if (art === 'troll' && a.kd > 6.5 && sicht(a)) pruef('wurf', fest ? 1 : .55); }
    /* Wer schon an der Reihe ist, aber noch weit weg, darf es sich anders überlegen */
    if (klug && (!zug || a.kd > 4.5 && !a.atk)) {
      if (this.zielt && a.kd > 6 && menschlich && l > 3 && (a.dkN || 0) < 3 && sicht(a)) { const c = this.deckung(a); if (c) pruef('deckung', .82, { x: c[0], z: c[1], T: rnd(2.4, 4) }); else pruef('haken', .6, { T: 1.6 }); }
      if ((this.zielt || H.fern > .6) && a.kd > 5.5 && (rudel || art === 'kobold')) pruef('haken', .62, { T: 1.8 });
      const v = Math.hypot(H.vx, H.vz), weg = v > 3 ? (H.vx * (p.x - a.x) + H.vz * (p.z - a.z)) / (v * (a.kd || 1)) : 0; if (weg > .3 && a.kd > 4.5 && a.kd < 20 && (rudel || menschlich && l > 4) && (n > 1 ? Klug.zahl(String(a.id)) % 2 : this.mut(a) > .4)) pruef('schneid', .74, { T: 3.2, s: Math.random() < .5 ? 1 : -1 });
      if (!zug && n > 1 && a.kd < 9 && (rudel || menschlich || art === 'kobold') && l > 1 && Math.abs(angDiff(a.kb, p.yaw + Math.PI)) > .7) { const einer = RG.L.some(q => q !== a && imZug(q)); pruef('flanke', .34 + (einer ? .22 : 0) + (p.swing ? .1 : 0) + (rudel ? .06 : 0), { T: 4.5 }); }
      /* Geheult wird erst, wenn es ernst wird: Wer einen einzelnen Wolf weglockt, hat ihn zunächst für sich */ if (art === 'wolf' && !a.heulT && G.t - (a.kampfT || G.t) > 6 && n < 3 && a.hp < a.hpMax * (this.fuehrt(a) ? .75 : .5) && a.kd > 2.6 && this.rudelnah(a).length) pruef('heulen', .8, { T: 1.7 });
    }
    return b;
  },
  rudelnah: a => G.nah.filter(q => q !== a && q.mon && q.hp > 0 && Taktik.ART[q.k] === 'wolf' && (q.st === 'idle' || q.st === 'sleep') && q.zone === a.zone && dist2(q, a) < 46).slice(0, 2),
  /* Läuft ein Plan? 1: erledigt diesen Schritt, 0: der übliche Kampf macht weiter */
  lenkt(a, dt, d) {
    if (!a.mon || a.npc || a.helfer || a.satz || a.sturm || a.stun > 0 || a.rueck > 0 || a.guard > 0 || a.trink > 0 || a.zl || a.m.peace || a.kd === undefined || G.p.hp <= 0) { a.pl = null; return 0; }
    const p = G.p, H = this.H, L = a.pl; if (!(G.t - a.kampfZ < 3)) a.kampfT = G.t; a.kampfZ = G.t; if (a.atk) { return 0; }
    /* kommt er vom Fleck? */ { const w = Math.hypot(a.x - (a.kx ?? a.x), a.z - (a.kz ?? a.z)); a.klemmt = a.kd > platz(a) + 1.6 && w < .35 * dt * a.m.sp ? (a.klemmt || 0) + dt : Math.max(0, (a.klemmt || 0) - dt * 2); a.kx = a.x; a.kz = a.z; }
    if (!L) { a.plT = (a.plT ?? rnd(.2, .6)) - dt; if (a.plT > 0) return 0; a.plT = rnd(.35, .6); if (a.m.boss && this.art(a) !== 'troll') return 0; const b = this.denk(a, d); if (!b) return 0; const [k, o] = b; if (k === 'flucht') return this.flieht(a); this.neu(a, k, o || {}); if (k === 'deckung') { a.dkN = (a.dkN || 0) + 1; this.sagt(a, 'bogen'); } return 1; }
    L.t += dt; a.cd = (a.cd || 0) - dt; const ende = () => { a.pl = null; a.path = null; return 0; }, m = a.m, zu = Math.atan2(p.x - a.x, p.z - a.z);
    if (L.k === 'flanke') {
      const B = p.yaw + Math.PI, f = angDiff(a.kw ?? a.kb, B); if (L.t > L.T || a.kd > 11 || a.dran > 0) return ende(); a.kw = (a.kw ?? a.kb) + clamp(f, -1.7 * dt, 1.7 * dt); const R = platz(a);
      if (Math.abs(angDiff(a.kb, B)) < .6 && a.kd < R + 1.2) { if (a.cd <= 0 && RG.L.filter(imZug).length <= marken(RG.L.length)) { a.dran = 2.6; a.lz = G.t; a.hinten = G.t; if (Math.random() < .5) this.sagt(a, 'hinten'); } return ende(); }
      schiebe(a, dt, R + .3, Math.min(m.sp * .8, 4.2)); a.dran = 0; gang(a); return 1;
    }
    if (L.k === 'schneid') { const v = Math.hypot(H.vx, H.vz); if (L.t > L.T || a.kd < 3.2 || v < 1.5) return ende(); const T = clamp(a.kd / m.sp, .5, 1.7), w = Math.atan2(H.vx, H.vz) + Math.PI / 2 * L.s; goTo(a, p.x + H.vx * T + Math.sin(w) * 1.8, p.z + H.vz * T + Math.cos(w) * 1.8, m.sp * 1.1, dt); a.dran = 0; gang(a); return 1; }
    if (L.k === 'haken') { if (L.t > L.T || a.kd < 3.4 || a.dran > 0) return ende(); const s = Math.sin(a.clock * 5 + (a.str || 1)) * 2.6, w = zu + Math.PI / 2; goTo(a, a.x + Math.sin(zu) * 3 + Math.sin(w) * s, a.z + Math.cos(zu) * 3 + Math.cos(w) * s, m.sp, dt); gang(a); return 1; }
    if (L.k === 'deckung') {
      if (L.t > L.T + 2 || a.kd < 3.4) return ende(); const w = Math.hypot(L.x - a.x, L.z - a.z); if (!L.da && w > .6 && L.t < 4) { goTo(a, L.x, L.z, m.sp * 1.05, dt); a.dran = 0; gang(a); return 1; }
      if (!L.da) { L.da = L.t; } a.spd = lerp(a.spd, 0, dt * 9); turn(a, zu, 6, dt); a.dran = 0; a.act = 'fight'; if (!this.zielt && L.t - L.da > .8 || L.t - L.da > L.T) return ende(); return 1;
    }
    if (L.k === 'flucht') {
      if (L.t > L.T || dist2(a, p) > 24) { a.pl = null; a.path = null; if (Math.random() < .5 && a.hp > a.hpMax * .12) { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * .12); return 0; } a.st = 'back'; a.aggro = 0; a.dran = 0; a.jagd = 0; return 1; }
      /* in die Enge getrieben: dann eben doch */ if (L.t > .7 && d < 1.6 && a.spd < 1.2) return ende(); if (Math.hypot(L.x - a.x, L.z - a.z) < 1.6) { const z = this.weit(a, 14); if (!z) return ende(); L.x = z[0]; L.z = z[1]; a.path = null; } goTo(a, L.x, L.z, m.sp * (this.art(a) === 'kobold' ? 1.3 : 1.12), dt); a.drawn = 0; a.dran = 0; a.act = a.rig === 'human' ? 'run' : 'run'; a.ph += 0; return 1;
    }
    if (L.k === 'wurf') {
      const fels = this.art(a) === 'troll', S = a.look.scale || 1; turn(a, zu, 6, dt); a.spd = lerp(a.spd, 0, dt * 9); a.dran = 0; a.act = a.rig === 'human' ? 'h0' : 's0'; const T = fels ? 1.5 : .95; a.at = clamp(L.t / T, 0, 1);
      if (!L.ab && a.at > .46) { L.ab = 1; const x = a.x + Math.sin(a.yaw) * .5 * S, y = a.y + (a.rig === 'human' ? 1.7 : .9) * S, z = a.z + Math.cos(a.yaw) * .5 * S, D = Math.hypot(p.x - x, p.z - z) || 1, v = fels ? 15 : 13, t = D / v, g = 11, zx = p.x + H.vx * t * .6 - x, zz = p.z + H.vz * t * .6 - z; G.shots.push({ x, y, z, vx: zx / t, vy: (p.y + 1 - y) / t + g * t / 2, vz: zz / t, k: 'stein', gr: fels ? .42 * Math.min(1.4, S / 2) : .11, g, d: m.at * (fels ? .8 : .5), own: a, life: 3.4 }); AU.play('evade', .7); if (fels) AU.play('slam', .4); if (Math.random() < .5) this.sagt(a, 'wurf'); }
      if (L.t > T) { a.stT = G.t + (fels ? rnd(5, 8) : rnd(2.2, 4)); return ende(); } return 1;
    }
    if (L.k === 'heulen') { a.spd = lerp(a.spd, 0, dt * 8); a.act = 'heul'; a.dran = 0; if (!L.laut && L.t > .25) { L.laut = 1; a.heulT = G.t; AU.mon(a.m.snd, 1, 0, 'ruf', a); } /* Wer ihn beim Heulen trifft, bringt ihn zum Schweigen: Dann kommt keiner */ if (L.t > L.T) { for (const q of this.rudelnah(a)) wake(q); return ende(); } return 1; }
    return ende();
  },
  /* Skelette: Schulter an Schulter vor ihm, statt zu kreisen */
  reihe() {
    const L = RG.L.filter(a => this.art(a) === 'skelett' && !a.m.boss && a.kd < 10); if (L.length < 3) return; let sx = 0, sz = 0; for (const a of L) { sx += Math.sin(a.kb); sz += Math.cos(a.kb); } const w = Math.atan2(sx, sz), n = L.length; L.sort((a, b) => a.id < b.id ? -1 : 1).forEach((a, i) => { if (!imZug(a)) a.kw = w + (i - (n - 1) / 2) * Math.min(.42, 2.2 / n); });
  },
  /* Rotkappe greift in die Tasche statt nur zu beißen */
  dieb(a, dmg) {
    const p = G.p; if (this.art(a) !== 'kobold' || a.beute || p.gold < 12 || Math.random() > .34 || a.hp <= 0) return; const g = clamp(Math.round(p.gold * rnd(.03, .08)), 3, 45); p.gold -= g; a.beute = g; UI.dirty = 1; UI.toast(`Die Rotkappe hat dir ${g} Gold gestohlen!`); AU.play('coin', .8); this.sagt(a, 'hinten'); setTimeout(() => { if (a.hp > 0 && a.st === 'chase') { a.angstE = 0; this.flieht(a, 0); if (a.pl) a.pl.T = 9; } }, 420);
  },
};
Object.assign(Klug.RUF, { bogen: ['In Deckung!', 'Er schießt! Runter!', 'Der hat einen Bogen! Versteckt euch!', 'Kopf runter!'], hinten: ['Hinter dir!', 'Hier bin ich, Freund.', 'Dreh dich ruhig um.', 'Überraschung!'], feig: ['Das ist es mir nicht wert!', 'Ich verschwinde hier!', 'Lasst mich in Ruhe!', 'Heute sterbe ich nicht!'], wurf: ['Komm da runter!', 'Fang!', 'Feigling! Komm her!', 'Da oben hilft dir keiner!'] });
KRUF.eigen.kobold = ['Gold! Gold! Alles meins!', 'Rote Mütze, frisches Blut!', 'Beiß ihm die Zehen ab!', 'Zu langsam, Langer!', 'Hihihi! Er sucht seine Finger!', 'Halt still! Meine Mütze ist schon ganz blass!'];
{ const r0 = window.ringen; window.ringen = (a, dt, d) => { if (Taktik.lenkt(a, dt, d)) return; r0(a, dt, d); const k = a.atk; if (k && k.kn !== undefined && !k.fi) { k.fi = 1; /* Wer ständig wegrollt, bekommt den Hieb einen Wimpernschlag später */ if (!a.m.big && !k.leap && !k.stampf && G.lvlOf(a) > 4 && a.rig === 'human' && Math.random() < Taktik.H.rolle * .6 && !(k.hl > 0)) k.hl = rnd(.22, .46); } }; }
{ const r1 = window.reigen; window.reigen = dt => { r1(dt); if (RG.L.length > 2) Taktik.reihe(); }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Taktik.tick(dt); }; }
{ const i0 = Content.install; Content.install = () => { i0(); const h0 = window.hurt, d0 = window.die;
  window.hurt = (t, dmg, src, o) => { const h = t.hp; const r = h0(t, dmg, src, o); if (t.isP && src && src.mon && t.hp < h && t.hp > 0) Taktik.dieb(src, h - t.hp); return r; };
  window.die = (t, src) => { const g = t.beute; d0(t, src); if (t.mon && t.st === 'dead') { if (g) { t.beute = 0; t.loot = t.loot || {}; t.loot.gold = (t.loot.gold || 0) + g; UI.toast('Dein gestohlenes Gold liegt bei ihr.'); }
    /* Fällt der Leitwolf, verlieren die anderen den Mut */ if (Taktik.fuehrt(t)) { let n = 0; for (const a of G.nah) if (a !== t && a.mon && a.hp > 0 && a.st === 'chase' && Taktik.art(a) === 'wolf' && !Taktik.fuehrt(a) && dist2(a, t) < 26 && Math.random() < .6 && Taktik.flieht(a, !n)) n++; if (n) UI.toast('Der Leitwolf ist tot. Das Rudel flieht.'); } } }; }; }
