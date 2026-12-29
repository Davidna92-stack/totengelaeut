'use strict';
/* Zuschauer: Kampf vor Zeugen (Logik-GDD, Abschnitt 9: „Wer zusieht, handelt. Weitersitzen gibt es nicht.“). Gemessen am 29.12.: 63 von 144 Leuten machten neben einem Kampf einfach weiter.
   Wachen und Kämpfer helfen (kunde.js), Wehrlose laufen vor Ungeheuern ins Haus (verhalten.js). Hier kommt der Rest:
   Zweikampf: alle stehen auf, treten zurück und bilden einen Kreis. Überfall durch einen Menschen: Wehrlose laufen fort, einer holt die Wache, die anderen stellen sich an die Wand. Wer nicht fortkann, steht auf und hält Abstand.
   Danach sagt einer etwas, dann geht jeder zurück an seine Arbeit. Läuft über Verhalten.gib (a.auf, art 'zusehen'). Lädt nach verhalten.js. */
const Zuschauer = {
  UM: 16, n: 0, rT: -99, hT: -99, dT: -99,
  RUF: {
    zank: ['Hört auf! Seid ihr denn alle verrückt?', 'Nicht hier! Hier wohnen Leute!', 'Holt doch einer die Wache!', 'Der blutet ja. Der blutet wirklich!', 'Ich habe nichts gesehen. Gar nichts.'],
    kreis: ['Macht Platz! Macht doch Platz!', 'Links! Er kommt von links!', 'Auf den Beinen bleiben!', 'Fünf Heller auf den Boten!', 'Das wird morgen wehtun.'],
    danach: ['Ist es vorbei?', 'Atmet er noch?', 'Und wer wischt das jetzt auf?', 'So. Und jetzt gehen alle wieder an die Arbeit.', 'Ich zittere. Schaut euch das an, ich zittere.']
  },
  FEST: { liegt: 1, haengt: 1, fessel: 1, pranger: 1, dead: 1, knock: 1, sleep: 1, stemmt: 1, totsitz: 1 },
  /* wer gerade wirklich gegen David kämpft. Kleines Getier zählt nur aus der Nähe */
  gegner() { const p = G.p; if (!p || p.hp <= 0) return []; return G.nah.filter(q => q !== p && q.hp > 0 && q.foe && q.zone === G.zone && !q.eig && !q.szene && !(q.m && q.m.peace) && (q.npc ? q.st !== 'knock' && q.act !== 'knock' : q.st === 'chase' || q.atk) && Math.hypot(q.x - p.x, q.z - p.z) < 20); },
  klein(q) { return !!q.mon && /ratte|krabbe|käfer|kaefer|huhn|assel|spinnling/i.test((q.m && q.m.n || '') + q.k); },
  geht(a) { const s = a.spot && a.spot.act; return a.npc && a !== G.p && a.zone === G.zone && a.hp > 0 && !a.foe && !a.helfer && !a.hilf && !a.szene && !a.statist && !a.leiche && a.st !== 'knock' && !this.FEST[a.act] && !this.FEST[s] && G.talk !== a && !a.npc.ghost && !(a.npc.zuschaut === 0); },
  /* freier Platz ein Stück vom Kampf weg. Wer sitzt, tritt zuerst hinter seine Bank */
  platz(a, q) {
    const w0 = Math.atan2(a.x - q.x, a.z - q.z), sitzt = Halt.gesessen && Halt.gesessen(a.act) || a.act === 'ground', L = []; if (sitzt) for (const r of [.80, 1.0]) for (const e of [Math.PI, Math.PI - .7, Math.PI + .7]) L.push([a.yaw + e, r]); for (const r of [2.4, 1.7, 1.1]) for (const e of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) L.push([w0 + e, r]);
    const frei = (x, z) => { const c = World.inside(x, a.y + .72, z, .27); return !c && !(G.zone === 'world' && Math.abs(World.ground(x, z, a.y + .7) - a.y) > .6); }, voll = (x, z) => G.nah.some(b => b !== a && b.npc && Math.hypot(b.x - x, b.z - z) < .62 || b !== a && b.auf && b.auf.art === 'zusehen' && Math.hypot(b.auf.x - x, b.auf.z - z) < .62);
    for (const [w, r] of L) { const x = a.x + Math.sin(w) * r, z = a.z + Math.cos(w) * r; if (!frei(x, z) || voll(x, z) || Math.hypot(x - G.p.x, z - G.p.z) < 1.7 || Math.hypot(x - q.x, z - q.z) < 1.7) continue; let ok = 1; for (let u = sitzt ? .8 : .35; u < 1; u += .25) if (World.inside(a.x + (x - a.x) * u, a.y + 1.05, a.z + (z - a.z) * u, .16)) { ok = 0; break; } if (ok) return [x, z]; } return null;
  },
  ruf(a, art, abst = 5) { const V = Verhalten, t = art === 'danach' ? 'dT' : 'rT'; if (!a || G.t - this[t] < abst || dist2(a, G.p) > 26 || !V.stimmeFrei()) return 0; this[t] = G.t; V.rT = G.t; const L = this.RUF[art]; a.barkT = Math.max(a.barkT || 0, G.t + 25); G.say(a, L[Klug.zahl(a.k + (G.day || 0)) % L.length], 2.4); return 1; },
  tick() {
    const V = Verhalten, K = this.gegner(), p = G.p, zwei = K.length && K.every(q => q.duel); this.n = 0;
    for (const a of G.nah) {
      const u = a.auf; if (u && u.art === 'zusehen') { if (!K.length) { if (u.ende === undefined) u.ende = G.t + 1.5 + (Bew.zahl(a) % 9) * .5; if (G.t > u.ende - 1.2) this.ruf(a, 'danach', 40); if (G.t > u.ende) V.fertig(a); } else { const q = this.naechster(a, K); u.ende = undefined; this.n++; u.yaw = Math.atan2(q.x - a.x, q.z - a.z); /* kommt der Kampf näher, weicht man noch einmal */ const d = Math.min(dist2(a, q), dist2(a, p)); if (u.da && d < 1.6 && G.t > (u.w2 || 0)) { u.w2 = G.t + 1.6; const z = this.platz(a, dist2(a, q) < dist2(a, p) ? q : p); if (z) { u.x = z[0]; u.z = z[1]; u.da = 0; a.path = null; } } } continue; }
      if (!K.length || u && u.art !== 'regen' && u.art !== 'leiche' || !this.geht(a)) continue; const q = this.naechster(a, K), d = Math.min(dist2(a, q), dist2(a, p)); if (d > (this.klein(q) ? 5 : a.spot && a.spot.in && a.arr ? 11 : this.UM) || Math.abs(a.y - q.y) > 3) continue; if (!this.merkt(a, q, d)) continue;
      /* Wehrlose vor Ungeheuern: verhalten.js. Vor Menschen laufen sie hier fort, außer beim Zweikampf */ const feig = V.feig(a) && V.frei(a) && !(a.spot && a.spot.in && a.arr); if (feig && q.mon && !(q.m && q.m.hum)) continue; if (u) V.fertig(a);
      if (!zwei && feig && d < 12) { V.fliehe(a, q); if (a.auf) { this.ruf(a, 'zank', 6); if (G.t - this.hT > 20) { this.hT = G.t; const w = V.naechsteWache(p); if (w && !w.auf && q.npc) V.gib(w, { art: 'wache', ziel: q, ab: 2.4, v: 4.4, act: 'guard', t: 9, T: 40, dann: b => V.ruf(b, 'da', 1) }); } continue; } }
      if (zwei && V.wache(a) && d > 6) { /* Wer Wache steht, lässt die Leute sich prügeln, aber er sieht hin */ V.gib(a, { art: 'zusehen', x: a.x, z: a.z, da: 1, act: 'fold', halt: 1, T: 150 }); a.auf.yaw = Math.atan2(q.x - a.x, q.z - a.z); continue; }
      const z = this.platz(a, q) || [a.x, a.z], mut = !V.feig(a); V.gib(a, { art: 'zusehen', x: z[0], z: z[1], v: 2.4, act: zwei ? (Bew.zahl(a) % 3 ? 'idle' : 'fold') : 'idle', tun: zwei || mut ? 0 : 'frier', halt: 1, T: 150 }); a.auf.yaw = Math.atan2(q.x - a.x, q.z - a.z); if (a.spot) a.spot.tunA = 0; this.n++; this.ruf(a, zwei ? 'kreis' : 'zank', zwei ? 4 : 6);
    }
  },
  naechster(a, K) { let b = K[0], bs = 1e9; for (const q of K) { const d = dist2(a, q); if (d < bs) { bs = d; b = q; } } return b; },
  /* Ein Augenblick, bis man es begreift. Durch eine Wand merkt man es nur, wenn es laut und nah ist */
  merkt(a, q, d) { if (a.zuT === undefined || G.t - a.zuT > 20) { a.zuT = G.t; a.zuW = .25 + (Bew.zahl(a) % 7) * .14 + d * .03; } if (G.t - a.zuT < a.zuW) return 0; if (a.zuS !== undefined && G.t - a.zuSt < 2) return a.zuS; let s = 1; const n = Math.ceil(d / .8); for (let i = 1; i < n; i++) { const u = i / n; if (World.inside(lerp(a.x, q.x, u), Math.max(a.y, q.y) + 1.5, lerp(a.z, q.z, u), 0)) { s = d < 6 ? 1 : 0; break; } } a.zuS = s; a.zuSt = G.t; return s; },
  /* alle Paare für die Stimmen */
  saetze() { const L = []; for (const k in NPC) { const a = { k, npc: NPC[k], look: NPC[k].look || {} }; if (NPC[k].ghost || NPC[k].still) continue; for (const art in this.RUF) { const R = this.RUF[art]; L.push([k, R[Klug.zahl(k + 1) % R.length]]); } void a; } return L; }
};
{ const t0 = Verhalten.tick; let u = 0; Verhalten.tick = function (dt) { t0.call(this, dt); if (!G.p || G.mode !== 'play' || typeof Szene !== 'undefined' && Szene.an) return; if ((u -= dt) > 0) return; u = .22; if (G.nah) Zuschauer.tick(); }; }
