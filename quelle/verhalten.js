'use strict';
/* Verhalten: Was Leute tun, wenn etwas geschieht. Vor Ungeheuern laufen Wehrlose ins nächste Haus und rufen, Wachen und Kämpfer kommen. Bei Regen geht man unters Dach oder schneller, Händler decken die Ware zu.
   Liegt ein Toter da, bleibt einer stehen, ein anderer holt die Wache, und später ist der Tote fort. Wer mit blanker Waffe herumläuft, sieht Leute zurückweichen. Nachts tragen sie Laternen.
   Alles läuft über eine Aufgabe je Person (a.auf): hingehen, etwas tun, zurück in den Tag. Es ruft immer nur einer. Lädt nach gerede.js. */
const Verhalten = {
  uhr: 0, rT: -99, nass: 0, rk: 0, lt: null, wf: { t: 0, bis: -99 }, dach: {},
  /* wer nie wegläuft: Gefangene, Geister, Leute mitten in ihrer Geschichte */
  BLEIBT: { lutz: 1, severa: 1, edo: 1, rufus: 1, quint: 1, jannik: 1, hunk: 1, grau: 1, theodora: 1, henning: 1, arno: 1, piet: 1, wendel: 1, elsterin: 1, sigrun: 1, orm: 1, corvin: 1, veltin: 1, bruno: 1 },
  RUF: {
    hilfe: ['Hilfe! Wache!', 'Lauft! Lauft ins Haus!', 'Da kommt etwas! Türen zu!', 'Zu Hilfe! Es ist in der Stadt!', 'Rein mit euch, schnell!', 'Wache! Hierher, um Himmels willen!'],
    vorbei: ['Ist es weg?', 'Atmet es noch? Dann bleibe ich drin.', 'Mir zittern die Knie. Beide.', 'Ich gehe da erst wieder raus, wenn einer vorgeht.', 'Hat es jemanden erwischt?'],
    tot: ['Da liegt einer. Der steht nicht wieder auf.', 'Bei der Flamme. Der ist ja noch warm.', 'Kennt den jemand? Nein? Dann war er nie hier.', 'Gestern hat der noch gegrüßt. Glaube ich.', 'Nicht anfassen. Wer ihn anfasst, muss ihn tragen.'],
    tier: ['Was ist das für ein Vieh?', 'So etwas kommt sonst nicht bis hierher.', 'Ist das tot, oder wartet es nur?', 'Das hat Zähne für zwei.'],
    bote: ['Wache! Da liegt ein Toter!', 'Schnell, da drüben liegt einer!', 'Wache! Kommt, es ist schon wieder passiert!'],
    da: ['Geht weiter. Hier gibt es nichts zu sehen. Na ja, fast nichts.', 'Wer hat etwas gesehen? Keiner. Wie immer.', 'Ich lasse ihn holen. Fasst nichts an.', 'Schon wieder einer. Ich brauche mehr Leute oder weniger Tote.'],
    blank: ['Wache! Hier läuft einer mit blanker Waffe herum!', 'Wache! Der da hat die Klinge gezogen!'],
    weg: ['Klinge weg. Ich sage das nur einmal freundlich.', 'Steck das ein, Bote. Hier wird gehandelt, nicht gehauen.', 'Waffe runter. Die Leute erschrecken sich.'],
    gut: ['Geht doch.', 'Danke. Und jetzt lächeln, sonst glaubt dir das keiner.', 'So ist es besser für uns beide.'],
    letzte: ['Das war kein Vorschlag. Weg damit, oder wir reden in der Wachstube weiter.', 'Ich stehe hier, bis du es einsteckst. Ich habe die ganze Schicht Zeit.'],
    regen: ['Schnell, die Ware!', 'Schon wieder Regen. Wer bestellt denn so etwas?', 'Unters Dach, bevor es durchgeht!', 'Die Plane! Wo ist die Plane?'],
  },
  /* fester Satz je Person, damit jede Stimme nur wenige davon braucht */
  /* von den Wehrlosen ruft nur jeder Dritte, die anderen laufen stumm: weniger Durcheinander, weniger Aufnahmen */
  redet(a) { return !this.feig(a) || Klug.zahl(a.k) % 3 === 0; },
  satz(a, art) { const L = this.RUF[art], h = Klug.zahl(a.k); return L[h % L.length]; },
  /* alle Paare aus Person und Satz, für die Stimmen (tts/zeilen.js) */
  saetze() { const L = []; for (const k in NPC) { const a = { k, npc: NPC[k], look: NPC[k].look || {} }; for (const art of !this.redet(a) ? [] : this.feig(a) ? ['hilfe', 'vorbei', 'tot', 'bote', 'blank', 'regen'] : this.wache(a) ? ['da', 'weg', 'gut', 'letzte'] : []) L.push([k, this.satz(a, art)]); } return L; },
  stimmeFrei() { return !Gerede.an && !G.bark.length && !Gerede.spricht() && G.t - this.rT > 2.2; },
  ruf(a, art, muss) { if (!this.redet(a) || !muss && !this.stimmeFrei() || G.t - (this.saT || -99) < 1.7 && G.t >= (this.saT || 0)) return 0; if (dist2(a, G.p) > 32) return 0; if (Gerede.an) Gerede.ende(12); this.rT = G.t; a.barkT = Math.max(a.barkT || 0, G.t + 30); a.klT = G.t + 10; G.say(a, this.satz(a, art), 2.6); return 1; },

  frei(a) { return !a.stumm && a.npc && a.zone === G.zone && !a.foe && !a.helfer && !a.hilf && !a.szene && !a.statist && a.hp > 0 && a.st !== 'knock' && a.act !== 'knock' && a.act !== 'dead' && G.talk !== a && !a.npc.ghost && !a.npc.still && !STARR[a.spot && a.spot.act] && !(a.k === 'emmeram' && F('pi_los') && !F('pi_da')) && !(a.k === 'jannik'); },
  wach(a) { return a.act !== 'sleep' && !(a.spot && a.spot.act === 'sleep' && a.arr); },
  feig(a) { if (a.fe === undefined) a.fe = !this.BLEIBT[a.k] && !/^(kes_|fh_|ker_)/.test(a.k) && !Kunde.kaempfer(a) && !a.npc.wp && (a.look.scale || 1) < 1.5 ? 1 : 0; return a.fe; },
  wache(a) { return Kunde.kaempfer(a) && !this.BLEIBT[a.k]; },

  /* ---------- Aufgaben ---------- */
  gib(a, u) { if (a.rede && Gerede.an) Gerede.ende(10); a.auf = Object.assign({ v: 1.7, act: 'idle', t: 5, T: 60, da: 0, spot: a.spot }, u); a.path = null; a.pc = 0; a.needPath = 1; a.ghostT = 0; a.stk = 0; return a.auf; },
  fertig(a) { const u = a.auf; if (!u) return; a.auf = null; a.angst = 0; a.arr = 0; a.path = null; a.ghostT = 0; a.lookY = 0; if (u.dachH) { const D = this.dach[u.dachH]; if (D) D.delete(u.dachI); } },
  fuehre(a, dt) {
    const u = a.auf, p = G.p; a.clock += dt; a.flash = Math.max(0, (a.flash || 0) - dt * 5); a.hitT = Math.max(0, (a.hitT || 0) - dt); a.at = 0; a.tool = null; a.hideW = 0; if (G.talk === a) { turn(a, Math.atan2(p.x - a.x, p.z - a.z), 5, dt); a.lookY = lerp(a.lookY || 0, 0, 1 - Math.exp(-dt * 7)); a.spd = 0; a.act = a.speaking ? 'talk' : 'idle'; return; }
    u.T -= dt; if (u.T <= 0) return this.fertig(a); const fern = dist2(a, p) > 95 || G.zone !== a.zone;
    if (u.rueck) { /* rückwärts, das Gesicht zum Helden */ const w = Math.atan2(p.x - a.x, p.z - a.z), d = dist2(a, p); turn(a, w, 6, dt); if (d < 3.5 && u.weg > 0 && p.drawn) { u.weg -= dt; const r = move(a, -Math.sin(w) * 1.25, -Math.cos(w) * 1.25, dt); a.spd = lerp(a.spd, r, dt * 8); a.act = 'walk'; a.ph += a.spd * dt * 2.4; } else { a.spd = 0; a.act = 'idle'; u.t -= dt; if (u.t <= 0 || !p.drawn && u.t < 2) return this.fertig(a); } a.y = lerp(a.y, World.ground(a.x, a.z, a.y), 1 - Math.exp(-dt * 12)); return; }
    if (u.ziel) { const z = u.ziel, r = u.ab || 1.7; if (u.zx === undefined || Math.hypot(z.x - u.zx, z.z - u.zz) > 1.4) { const w = Math.atan2(a.x - z.x, a.z - z.z) + (u.seite || 0); u.x = z.x + Math.sin(w) * r; u.z = z.z + Math.cos(w) * r; u.zx = z.x; u.zz = z.z; if (u.da) { u.da = 0; a.path = null; } } }
    const d = Math.hypot(a.x - u.x, a.z - u.z); if (!u.da && d > .5) { if (fern) { a.x = u.x; a.z = u.z; } else { a.needPath = 1; goTo(a, u.x, u.z, d < 1.5 ? Math.min(u.v, 1.8) : u.v, dt); } a.act = a.spd > 2.5 ? 'run' : 'walk'; a.ph += a.spd * dt * 2.4; a.y = lerp(a.y, World.ground(a.x, a.z, a.y), 1 - Math.exp(-dt * 12)); return; }
    if (!u.da) { u.da = 1; a.ghostT = 0; a.path = null; if (u.dann) u.dann(a, u); if (a.auf !== u) return; } a.spd = lerp(a.spd, 0, dt * 9); a.act = u.act; const w = u.ziel ? Math.atan2(u.ziel.x - a.x, u.ziel.z - a.z) : u.yaw; if (w !== undefined) turn(a, w, 5, dt); a.y = lerp(a.y, World.ground(a.x, a.z, a.y), 1 - Math.exp(-dt * 12)); if (!u.halt) { u.t -= dt; if (u.t <= 0) { if (u.los) { const f = u.los; u.los = null; f(a, u); if (a.auf === u && u.t > 0) return; } if (a.auf === u) this.fertig(a); } }
  },

  /* ---------- Flucht ---------- */
  bestien() { return G.nah.filter(q => q.mon && q.foe && q.hp > 0 && (q.st === 'chase' || q.atk) && !(q.m && q.m.peace) && !q.eig); },
  /* nächstes Haus, dessen Tür nicht hinter dem Ungeheuer liegt. Drinnen stellt man sich nebeneinander */
  haus(a, q) { let b = null, bs = 48; for (const k in World.houses) { const o = World.houses[k]; if (!o.w || Math.abs(o.x - a.x) > 48 || Math.abs(o.z - a.z) > 48) continue; const t = toW(o, o.dx || 0, o.d / 2 + 1), d = Math.hypot(a.x - t[0], a.z - t[1]), e = q ? Math.hypot(q.x - t[0], q.z - t[1]) : 99, s = d + (e < d * .8 ? 26 : 0) + (e < 7 ? 20 : 0); if (s < bs) { bs = s; b = [k, o]; } } return b; },
  STEH: [[0, .5], [1, .1], [-1, .1], [.5, 1.3], [-.6, 1.3], [1.8, .8], [-1.8, .8], [0, -.6], [2.4, 0], [-2.4, 0], [1.2, -.9], [-1.2, -.9]],
  drin(k, o) { const da = G.nah.filter(b => b.npc && Math.abs(b.x - o.x) < 9 && Math.abs(b.z - o.z) < 9).concat(G.nah.filter(b => b.auf && b.auf.haus === k).map(b => ({ x: b.auf.x, z: b.auf.z }))); for (const [u, v] of this.STEH) { if (Math.abs(u) > o.w / 2 - .6 || Math.abs(v) > o.d / 2 - .6) continue; const q = toW(o, u, v); if (World.inside(q[0], o.y + .7, q[1], .28) || da.some(b => Math.hypot(b.x - q[0], b.z - q[1]) < .75)) continue; return q; } return toW(o, rnd(-1, 1), rnd(0, 1)); },
  fliehe(a, q) {
    const h = !(a.spot && a.spot.in && a.arr) && this.haus(a, q); a.angst = 1; if (a.spot && a.spot.in && a.arr) { this.gib(a, { art: 'flucht', x: a.x, z: a.z, da: 1, halt: 1, act: 'idle', tun: 'frier', T: 70 }); a.auf.ruhe = G.t; return; }
    if (h) { const [k, o] = h, z = this.drin(k, o); this.gib(a, { art: 'flucht', haus: k, x: z[0], z: z[1], yaw: o.ry + rnd(-.4, .4), v: rnd(3.5, 4.2), act: 'idle', tun: 'frier', halt: 1, T: 80 }); }
    else { const w0 = Math.atan2(a.x - q.x, a.z - q.z); let z = null; for (const e of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const x = a.x + Math.sin(w0 + e) * 17, y = a.z + Math.cos(w0 + e) * 17; if (begehbar('world', x, y)) { z = [x, y]; break; } } if (!z) { a.angst = 0; return; } this.gib(a, { art: 'flucht', x: z[0], z: z[1], v: rnd(3.5, 4.2), act: 'idle', tun: 'frier', halt: 1, T: 45 }); }
    a.auf.ruhe = G.t; if (a.spot) a.spot.tunA = 0;
  },
  /* Wer Waffen trägt und den Ruf hört, kommt; der Kampf selbst läuft über Kunde.hilfe */
  hole(q, weit = 46) { let n = 0; for (const a of G.nah) { if (n > 2 || !a.npc || a.auf && a.auf.art !== 'regen' || !this.frei(a) || !this.wach(a) || !this.wache(a) || dist2(a, q) > weit || /sit|ground/.test(a.act) && dist2(a, q) > 26) continue; n++; if (dist2(a, q) < 26 && q.mon) { a.hilf = a.helfer = 1; a.posten = [a.x, a.z]; a.blick = a.yaw; a.zf = q; a.hk = null; a.zw = 1; a.fertig = a.schlug = a.seit = 0; a.path = null; if (a.auf) this.fertig(a); if (a.weapon) { a.drawn = 1; AU.at('draw', a, .5); } } else if (q.mon) this.gib(a, { art: 'wache', x: q.x, z: q.z, v: 4.6, act: 'guard', t: 6, T: 30 }); } return n; },
  gefahr() {
    const B = G.zone === 'world' ? this.bestien() : [], p = G.p; for (const a of G.nah) { const u = a.auf; if (!a.npc) continue; if (u && u.art === 'flucht') { const na = B.some(q => dist2(q, a) < 25 || u.haus && Math.hypot(q.x - u.x, q.z - u.z) < 25); if (na) u.ruhe = G.t; else if (G.t - u.ruhe > 6 + (Bew.zahl(a) % 7)) { this.fertig(a); if (dist2(a, p) < 12 && G.t - (this.vT || -99) > 14) { this.vT = G.t; this.ruf(a, 'vorbei'); } } continue; }
      if (!B.length || !this.feig(a) || !this.frei(a) || !this.wach(a) || u && u.art !== 'regen') continue; const q = B.find(q => dist2(q, a) < (q.m && q.m.big ? 23 : 15) && (dist2(q, a) < 6 || !(a.spot && a.spot.in))); if (!q) continue; if (u) this.fertig(a); this.fliehe(a, q); if (a.auf && G.t - (this.hT || -99) > 5 && this.ruf(a, 'hilfe', G.t - (this.hT || -99) > 12)) this.hT = G.t; if (a.auf && G.t - (this.hoT || -99) > 5) { this.hoT = G.t; this.hole(q); } }
  },

  /* ---------- Regen ---------- */
  STAND: [[-14, 87, 0, 3], [10, 88.5, 0, 2.7], [-15.5, 100, Math.PI, 2.7], [25, 100.5, Math.PI, 2.7], [18.6, 101.4, Math.PI + .1, 2.7], [-10.6, 86.2, .12, 2.7], [13.4, 978, 2.6, 3], [17.4, 961, -1.2, 3], [-12, 971, 1.5, 3], [-7, 951, .5, 3], [-14, 1066.8, 3.3, 3]],
  amStand(a) { const s = a.spot; return s && this.STAND.some(q => Math.hypot(q[0] - s.x, q[1] - s.z) < 2.3); },
  traufe(a) { let b = null, bs = 26; for (const k in World.houses) { const o = World.houses[k]; if (!o.w || Math.abs(o.x - a.x) > 30 || Math.abs(o.z - a.z) > 30) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < bs) { const D = this.dach[k] || (this.dach[k] = new Set()); for (let i = 0; i < 8; i++) { if (D.has(i)) continue; const s = i % 2 ? -1 : 1, x = (o.dx || 0) + s * (1.55 + (i >> 1) * .85); if (Math.abs(x) > o.w / 2 - .25) continue; const q = toW(o, x, o.d / 2 + .5), y = World.height(q[0], q[1]); if (World.inside(q[0], y + .9, q[1], .18) || Math.abs(y - o.y) > 1.2 || G.nah.some(e => e.npc && e !== a && Math.hypot(e.x - q[0], e.z - q[1]) < .7)) continue; bs = d; b = [q[0], q[1], o.ry, k, i]; break; } } } return b; },
  regen() {
    const n = this.nass; if (!n && G.rain > .38 && G.zone === 'world') this.nass = 1; else if (n && (G.rain < .16 || G.zone !== 'world')) this.nass = 0; for (const a of G.nah) { if (!a.npc) continue; const u = a.auf; if (u && u.art === 'regen') { if (!this.nass) { if (u.trock === undefined) u.trock = G.t + rnd(1, 9); if (G.t > u.trock) this.fertig(a); } else if (a.spot !== u.spot) { u.spot = a.spot; if (a.spot && (a.spot.in || a.spot.act === 'sleep')) this.fertig(a); } continue; }
      a.nass = this.nass && !(a.spot && a.spot.in && a.arr) ? 1 : 0; if (!this.nass || u || !this.feig(a) || !this.frei(a) || !this.wach(a) || !a.arr || !a.spot || a.spot.in) continue; if (a.regG === undefined || a.regT !== G.day) { a.regT = G.day; a.regG = Bew.zahl(a) % 10 < 7 ? 1 : 0; a.regW = G.t + rnd(.5, 7); } if (this.amStand(a)) { if (!n && G.t - (this.reT || -99) > 40 && dist2(a, G.p) < 14 && this.ruf(a, 'regen')) this.reT = G.t; continue; } if (!a.regG || G.t < a.regW) continue;
      const z = this.traufe(a); if (!z) { a.regG = 0; continue; } this.dach[z[3]].add(z[4]); this.gib(a, { art: 'regen', x: z[0], z: z[1], yaw: z[2] + rnd(-.3, .3), v: 2.9, act: Bew.zahl(a) % 2 ? 'fold' : 'idle', tun: Bew.zahl(a) % 3 ? 0 : 'frier', halt: 1, T: 1e9, dachH: z[3], dachI: z[4] }); if (G.t - (this.reT || -99) > 40 && dist2(a, G.p) < 14 && this.ruf(a, 'regen')) this.reT = G.t; }
  },

  /* ---------- Ein Toter ---------- */
  leiche() {
    const p = G.p; let L = this.lt; if (L) {
      const c = L.c; L.alt = G.t - L.t0; if (!G.actors.includes(c) || L.alt > 240 || G.zone !== 'world') { for (const a of [L.g, L.b, L.w]) if (a && a.auf && a.auf.art === 'leiche') this.fertig(a); this.lt = null; return; }
      if (L.ph === 1 && G.t > L.n) { /* einer läuft los */ L.ph = 2; const w = this.naechsteWache(c); if (w) { L.w = w; const da = a => a !== L.g && this.feig(a); L.b = this.wahl(c, 30, a => da(a) && this.redet(a)) || this.wahl(c, 30, da) || L.g; const komm = () => { if (!L.w || L.kam) return; L.kam = 1; this.gib(L.w, { art: 'leiche', ziel: c, ab: 1.6, seite: .9, v: 3.4, act: 'guard', t: 20, T: 80, dann: () => { L.ph = 3; L.n = G.t + 1.2; } }); }; this.gib(L.b, { art: 'leiche', ziel: w, ab: 1.5, v: 3.6, act: 'talk', t: 2.6, T: 40, dann: a => { this.ruf(a, 'bote', 1); a.speaking = 1; }, los: a => { a.speaking = 0; komm(); } }); } else L.ph = 4, L.weg = G.t + 25; }
      if (L.ph === 3 && G.t > L.n) { this.ruf(L.w, 'da'); L.ph = 4; L.weg = G.t + 16; }
      if (L.ph === 4 && G.t > L.weg) { /* fortgetragen wird er, wenn David nicht hinsieht und nichts mehr zu holen ist */ const d = dist2(c, p), sieht = d < 30 && Math.abs(angDiff(G.cam.yaw, Math.atan2(c.x - p.x, c.z - p.z))) < 1.15, voll = c.loot && Object.keys(c.loot).length; if (d > 34 && (!voll || L.alt > 150) || d > 7 && !sieht && !voll) { c.weg1 = 1; const i = G.actors.indexOf(c); if (i >= 0) G.actors.splice(i, 1); if (G.focus === c) G.focus = null; this.lt = null; this.ltT = G.t + 40; } } return;
    }
    if (G.zone !== 'world' || G.fight || G.t < (this.ltT || 0)) return; for (const c of G.nah) { if (!c.mon || c.hp > 0 || c.st !== 'dead' || c.gesehen || c.leiche || (c.dt || 0) < 3 || c.m && (c.m.tame || c.m.peace)) continue; const ok = a => !this.wache(a) || dist2(a, c) < 8, g = this.wahl(c, 19, a => ok(a) && this.redet(a)) || this.wahl(c, 19, ok); if (!g) continue; c.gesehen = 1; const tier = !(c.m && c.m.hum); this.lt = { c, g, ph: 0, t0: G.t, n: 0 }; const L2 = this.lt; this.gib(g, { art: 'leiche', ziel: c, ab: 1.7, v: 1.9, act: 'idle', t: rnd(22, 34), T: 90, dann: a => { this.ruf(a, tier ? 'tier' : 'tot'); if (L2.ph < 1) { L2.ph = 1; L2.n = G.t + (tier ? 9 : 4); } } }); break; }
  },
  wahl(c, r, ok) { let b = null, bs = r; for (const a of G.nah) { if (!a.npc || a.auf || !this.frei(a) || !this.wach(a) || this.BLEIBT[a.k] || a.rede || !a.spot || a.spot.act === 'sleep' || (a.k in { marga: 1, theodora: 1 }) || !ok(a)) continue; const d = dist2(a, c) + (a.spot.in ? 9 : 0); if (d < bs) { bs = d; b = a; } } return b; },
  naechsteWache(c) { return this.wahl(c, 62, a => this.wache(a)); },

  /* ---------- Blanke Waffe ---------- */
  waffe(dt) {
    const p = G.p, W = this.wf, an = p.drawn && !G.fight && G.zone === 'world' && p.hp > 0 && !G.nah.some(q => q.mon && q.foe && q.hp > 0 && (q.st === 'chase' || q.st === 'alert') && dist2(q, p) < 30); let n = 0, z = null; if (an) for (const a of G.nah) {
      if (!a.npc || !this.frei(a) || !this.wach(a) || /^(kes_|fh_|ker_)/.test(a.k) || this.BLEIBT[a.k]) continue; const d = dist2(a, p); if (d > 9) continue; const sieht = Math.abs(angDiff(a.yaw, Math.atan2(p.x - a.x, p.z - a.z))) < 1.7 || d < 2.4; if (!sieht) continue; n++; if (this.feig(a)) z = z || a; if (d < 2.9 && this.feig(a) && !a.auf && a.arr && !/sit|ground|sleep/.test(a.act) && Math.abs(angDiff(p.yaw, Math.atan2(a.x - p.x, a.z - p.z))) < 1.1) { a.wfT = (a.wfT || 0) + dt; if (a.wfT > .7) { a.wfT = 0; this.gib(a, { art: 'zurueck', rueck: 1, weg: 1.5, t: 4.5, T: 9, act: 'idle' }); if (this.stimmeFrei()) { this.rT = G.t; a.klT = G.t + 12; { const s = Klug.satz(a.k, 'waffe'); G.say(a, s); }; } } } else a.wfT = 0; }
    if (W.w) { const w = W.w, u = w.auf; if (!u || u.art !== 'blank') { W.w = null; W.bis = G.t + 70; return; } if (u.da) { if (!p.drawn) { if (W.ph < 9) { W.ph = 9; this.ruf(w, 'gut', 1); u.t = Math.min(u.t, 2.2); u.halt = 0; } } else if (W.ph === 0) { W.ph = 1; W.n = G.t + 9; this.ruf(w, 'weg', 1); } else if (W.ph === 1 && G.t > W.n) { W.ph = 2; this.ruf(w, 'letzte', 1); w.drawn = w.weapon ? 1 : 0; } } return; }
    W.t = an && n ? W.t + dt : Math.max(0, W.t - dt * 2); if (W.t > 7 && G.t > W.bis) { W.t = 0; W.bis = G.t + 90; const w = this.wahl(p, 48, a => this.wache(a)); if (!w) return; if (z && !z.auf) this.ruf(z, 'blank', 1); W.ph = 0; W.w = w; this.gib(w, { art: 'blank', ziel: p, ab: 2.3, v: 3.2, act: 'guard', t: 26, T: 60 }); }
  },

  /* ---------- Laternen ---------- */
  laternen() {
    const n = G.zone === 'world' && (G.time > 20.2 || G.time < 5.6), c = G.cam, L = []; for (const a of G.nah) { if (!a.npc) continue; const s = a.spot, geht = !a.arr || a.auf && !a.auf.da; a.lat = n && !a.foe && !a.helfer && !a.drawn && a.hp > 0 && !a.npc.still && !a.npc.ghost && s && !a.last && (geht && !(s.in && a.arr) || !s.in && (s.act === 'guard' || s.act === 'idle' && !s.tun)) && (this.wache(a) || Bew.zahl(a) % 10 < 7) && a.act !== 'sleep' && !(a.auf && a.auf.art === 'flucht') ? 1 : 0; if (a.lat && a.near !== undefined) L.push([Math.hypot(a.x - c.x, a.z - c.z), a]); }
    L.sort((a, b) => a[0] - b[0]); if (!this.li) { this.li = [0, 1].map(() => ({ x: 1e5, y: 0, z: 1e5, r: 7.5, c: [2.1, 1.25, .5], lamp: 1 })); World.lights.push(...this.li); } this.li.forEach((l, i) => { l.an = L[i] && L[i][0] < 26 ? L[i][1] : null; if (!l.an) l.x = l.z = 1e5; });
  },
  /* Die Laterne hängt an der linken Hand, so wie der Arm gerade schwingt */
  laternenbild() {
    if (!(G.time > 20 || G.time < 5.8) && G.zone === 'world') return; const c = G.cam, m = this.lm || (this.lm = A.id()); for (const a of G.nah) {
      if (!a.lat || !a.near || !a.M || a.hp <= 0 || a.zone !== G.zone || Math.hypot(a.x - c.x, a.z - c.z) > 26) continue; if (!Mesh.laterne_h) this.laternenbau(); const S = a.look.scale || 1, P = A.pt(a.M[6], 0, -.080, 0), s = Math.sin((a.gp || 0) * TAU) * (a.lw || 0), n = Bew.zahl(a); A.reset(m); A.tr(m, P[0], P[1], P[2]); A.ry(m, a.yd ?? a.yaw); A.rx(m, -s * .16 + Math.sin(G.t * 1.7 + n) * .03); A.rz(m, Math.sin(G.t * 1.3 + n) * .04); A.sc(m, S); GLX.put(Mesh.laterne_h, m); GLX.put(Mesh.laterne_l, m, 1, 1, 1);
    }
  },
  laternenbau() {
    let b = new MB(); b.mat(MAT.metal, 0x3c3a36); for (let i = 0; i < 6; i++) { const p = Math.PI * i / 6, q = Math.PI * (i + 1) / 6; b.beam(Math.cos(p) * .036, -.052 + Math.sin(p) * .036, 0, Math.cos(q) * .036, -.052 + Math.sin(q) * .036, 0, .008); }
    b.lathe([[1e-3, -.100], [.066, -.100], [.074, -.098], [.030, -.060], [.012, -.045]], 8).cyl(.066, .062, .014, 8, -.262); for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + i * Math.PI / 2; b.beam(Math.cos(w) * .056, -.25, Math.sin(w) * .056, Math.cos(w) * .056, -.095, Math.sin(w) * .056, .009); } b.mat(MAT.bone, 0xe8dcb8).cyl(.017, .017, .05, 8, -.248); Mesh.laterne_h = b.build();
    b = new MB(); b.mat(MAT.glow, [1, .62, .26]).push().at(0, -.170, 0).ball(.019, 7, 6, 1, 1.75, 1).pop(); Mesh.laterne_l = b.build();
  },
  lichter() { if (this.li) for (const l of this.li) if (l.an) { const a = l.an, w = a.yaw + 1.1; l.x = a.x + Math.sin(w) * .42; l.z = a.z + Math.cos(w) * .42; l.y = a.y + .62; } },

  tick(dt) {
    if (!G.p || G.mode === 'title') return; const z = this.nass ? 1 : 0; this.rk += (z - this.rk) * Math.min(1, dt * .8); this.lichter(); if (G.mode !== 'play' || typeof Szene !== 'undefined' && Szene.an) return; this.uhr -= dt; if (this.uhr > 0) return; this.uhr = .12; const st = .48; this.nr = ((this.nr || 0) + 1) % 4; /* reihum, damit nie alles in ein Bild fällt */
    if (this.nr === 0) this.gefahr(); else if (this.nr === 1) { this.regen(); this.laternen(); } else if (this.nr === 2) this.leiche(); else this.waffe(st);
    if (Gerede.an) for (const a of G.nah) if (a.npc && (a.barkT || 0) < G.t + 5) a.barkT = G.t + rnd(5, 14);
  },
  /* Plane über der Ware: zieht sich beim ersten Regen darüber */
  plane() { if (this.rk < .02) return; const c = G.cam, m = this.pm || (this.pm = A.id()); if (!Mesh.plane) this.naehen(); for (const [x, z, ry] of this.STAND) { if (Math.hypot(x - c.x, z - c.z) > 48) continue; const y = World.height(x, z), k = smooth(0, 1, this.rk); A.reset(m); A.tr(m, x, y + .80, z); A.ry(m, ry); A.tr(m, 0, 0, -.62 * (1 - k)); A.sc(m, 1, .9 + .1 * k, Math.max(.04, k)); GLX.put(Mesh.plane, m, .44, .40, .30); } },
  naehen() { const b = new MB(), NX = 14, NZ = 8, P = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, v = j / NZ * 2 - 1, r = Math.max(Math.abs(u), Math.abs(v)), h = .20 + (vnoise(u * 3 + 7, v * 3.4 + 2) - .3) * .20, kante = smooth(.80, 1, r); P.push([u * 1.56, h * (1 - kante) - .16 * kante + Math.sin(u * 17 + v * 5) * .012, v * .70]); } b.mat(MAT.cloth, 0xffffff); const g = (i, j) => P[clamp(j, 0, NZ) * (NX + 1) + clamp(i, 0, NX)], id = P.map((p, n) => { const i = n % (NX + 1), j = n / (NX + 1) | 0, a = g(i + 1, j), c = g(i - 1, j), d = g(i, j + 1), e = g(i, j - 1), N = nrm(crs([d[0] - e[0], d[1] - e[1], d[2] - e[2]], [a[0] - c[0], a[1] - c[1], a[2] - c[2]])); return b.vert(p[0], p[1], p[2], N[0], N[1], N[2], [1, 1, 1], 0); }); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, c = a + NX + 1; b.i.push(id[a], id[c], id[a + 1], id[a + 1], id[c], id[c + 1]); } Mesh.plane = b.build(); },
};
/* Blut abwaschen: an jedem Brunnen */
{ const wasch = () => { const p = G.p; p.bl = p.wb = 0; p.gest = { a: 'loot', t: 1 }; KLANG.spiel('s_wasser', .6, { r: .85 }); setTimeout(() => KLANG.spiel('s_wasser', .4, { r: 1.1 }), 420); G.burst(p.x + Math.sin(p.yaw) * .7, p.y + .9, p.z + Math.cos(p.yaw) * .7, 14, [.5, .6, .7], 1.4); G.toast('Das Wasser wird rot. Du siehst wieder aus wie ein Bote.'); }; [[-6, 90], [-109.2, -71.6], [0, 972]].forEach(([x, z], i) => Content.dinge.push(['wasch' + i, 'Blut abwaschen', x, z, i === 2 ? 4.2 : 2.6, () => (G.p.bl || 0) > .14 && !G.fight, wasch])); }
/* Es redet immer nur einer: Ein beiläufiger Satz fällt weg, solange ein anderer spricht. Was zu einem Auftrag gehört, geht vor */
{ const g0 = G.say; G.say = (a, s, t) => { const n = a && a.npc; if (n && (a.stumm || a.leiche)) return; if (n && a !== G.talk) { const frei = !(G.bark.some(b => b.a !== a) || Gerede.spricht() || Gerede.an && a !== Gerede.an.a && a !== Gerede.an.b); if (!frei && ((n.bark || []).includes(s) || (BARK[n.g] || BARK.x).includes(s))) { a.barkT = G.t + rnd(7, 16); return; } /* wer ruft, wenn es ernst ist, schneidet das Geplauder ab */ for (const b of G.bark) if (b.a !== a && b.a.npc) b.t = Math.min(b.t, .3); } Verhalten.saT = G.t; return g0(a, s, t); }; }
{ const i0 = Content.install; Content.install = () => { i0(); const p0 = window.person, g0 = window.goTo;
    window.person = person = (a, dt) => { if (a.auf) { if (a.foe || a.st === 'knock' || a.szene || a.helfer) Verhalten.fertig(a); else return Verhalten.fuehre(a, dt); } p0(a, dt); };
    /* bei Regen und nachts geht man schneller nach Hause */
    window.goTo = goTo = (a, x, z, sp, dt) => g0(a, x, z, sp === 1.55 && a.npc ? sp * (a.nass ? 1.45 : 1) * (a.tempo || 1) : sp, dt);
  }; const t0 = Content.tick; Content.tick = dt => { t0(dt); Verhalten.tick(dt); }; const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); if (G.zone === 'world') { Verhalten.plane(); Verhalten.laternenbild(); } };
  const st = G.settle; G.settle = f => { if (f) for (const k in G.npc) { const a = G.npc[k]; if (a.auf) { a.auf = null; a.angst = 0; } } if (f) { Verhalten.lt = null; Verhalten.dach = {}; Verhalten.wf.w = null; } st(f); }; }
