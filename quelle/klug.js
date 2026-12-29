'use strict';
/* Klug: Gegner suchen, horchen, finden ihre Toten, holen Hilfe und lesen, was der Held tut. Leute sprechen ihn auf das an, was sie sehen.
   Lädt nach auftakt.js. Zustände für mon: 'suche' (a.su) und 'hilfe' (a.hi). */
const Klug = {
  RUF: {
    weg: ['Wo ist er hin?', 'Eben war er noch da.', 'Komm raus. Ich tue dir nichts. Ehrlich.', 'Er kann nicht weit sein.'], da: ['Da ist er!', 'Hab ich dich.', 'Da drüben!', 'Schlechtes Versteck, Freund.'], auf: ['Er ist weg. Verdammt.', 'Soll er laufen. Den finden die Wölfe.', 'Er ist mir entwischt. Zurück auf den Posten.', 'Da ist nichts. Das war nur der Wind.'],
    tot: ['Da liegt einer von uns!', 'Er ist noch warm. Der Mörder kann nicht weit sein.', 'Wer war das?', 'Nein. Den hat jemand umgebracht.'], hilfe: ['Hilfe! Hierher!', 'Allein schaffe ich den nicht!', 'Zu mir! Schnell!'], horch: ['Was war das?', 'Ist da jemand?', 'Hast du das gehört?'], trink: ['Nichts da! Du trinkst nichts!', 'Glaubst du, ich warte, bis du ausgetrunken hast?', 'Jetzt! Er trinkt!'], kopf: ['Der Anführer ist tot!', 'Er ist gefallen. Lauft!', 'Ohne ihn mache ich das nicht.'],
  },
  SATZ: {
    nackt: ['Zieh dir etwas an. Hier wohnen Leute.', 'Wer hat dich denn ausgezogen?', 'Frierst du nicht?', 'Schöne Muskeln. Und jetzt ein Hemd, bitte.', 'Das letzte Hemd verspielt? Kenne ich.', 'So lässt dich hier keiner rein. Na ja. Fast keiner.'],
    blut: ['Das ist nicht alles deins, oder?', 'Du tropfst mir Blut vor die Füße.', 'Wasch dich, bevor du hier etwas anfasst.', 'Ich frage lieber nicht, wessen Blut das ist.', 'Bleib weg von mir. Du riechst nach Eisen.', 'Wessen Blut ist es diesmal?'],
    krank: ['Setz dich hin, bevor du umfällst.', 'Du siehst aus wie der, den sie gestern begraben haben.', 'Iss etwas. Oder stirb woanders.', 'Lass das nähen. Sofort.', 'Bei der Flamme, du kannst kaum stehen.'],
    nacht: ['Um diese Zeit ist nur unterwegs, wer etwas sucht. Oder gesucht wird.', 'Geh schlafen. Nachts riecht hier jemand an den Türen.', 'Hast du das auch gehört?', 'Bleib im Licht.', 'Nachts mache ich die Tür nicht auf. Auch dir nicht.'],
    sieg: ['Du warst das da draußen? Allein?', 'Die Leute reden über dich. Zum ersten Mal klingt es freundlich.', 'Ich habe gehört, du hast gewonnen. Ich glaube es erst, wenn ich die Leiche sehe.', 'Heute schlafen ein paar Leute besser. Deinetwegen.', 'Einer weniger. Wie viele sind es noch?'],
    ruestung: ['Neue Rüstung? Vor Kurzem hattest du nicht einmal ein Hemd.', 'Das steht dir. Hoffentlich hält es auch.', 'So angezogen grüßen dich plötzlich alle, was?', 'Teures Stück. Wem hast du das abgenommen?', 'Kaum wiederzuerkennen.'],
    dieb: ['Finger weg von meinen Sachen.', 'Ich zähle meine Löffel, wenn du gehst.', 'Man hört so einiges über deine Hände.', 'Dich behalte ich im Auge.', 'Dieb! Hier weiß jeder, was du gestohlen hast.'],
    waffe: ['Steck das weg.', 'Nimm die Klinge runter. Langsam.', 'Hier wird nicht gekämpft.', 'Willst du damit jemanden beeindrucken?', 'Ganz ruhig. Ich habe dir nichts getan.'],
    hades: ['Du bist der, der überall nach diesem Namen fragt.', 'Frag mich nicht. Ich weiß nichts. Von niemandem.', 'Seit du fragst, schläft hier keiner mehr gut.', 'Lass es ruhen. Bitte.', 'Er hört zu, sagen sie. Also sei still.'],
  },
  GESTE: { sieg: 'gruss', nacht: 'achsel', krank: 'achsel', ruestung: 'gruss' },
  zahl(k) { let h = 11; for (const c of k) h = h * 31 + c.charCodeAt(0) >>> 0; return h; },
  /* fester Satz je Figur, damit jede ihren eigenen hat und die Stimme dazu aufgenommen ist */
  satz(k, art) { const L = this.SATZ[art]; return L[(this.zahl(k) + art.length * 3) % L.length]; },
  rufe(k, art) { if (MON[k] && MON[k].nurEigen) return KRUF.eigen[k]; const L = this.RUF[art], h = this.zahl(k) + art.length; return [L[h % L.length], L[(h + 1) % L.length]]; },
  /* Wer spricht den Helden worauf an? */
  redet: k => { const N = NPC[k]; return N && N.bark && !N.ghost && !N.land && !N.still; }, tal: k => { const d = NPC[k].day && NPC[k].day[0], z = d && (d[1] ? 0 : d[3]); return !d || z < 235; },
  sag(a, s, art) { if ((a.klT || 0) > G.t) return; a.klT = G.t + (art === 'da' ? 3 : 7); G.say(a, s); },
  ruf(a, art) { if (a.m && a.m.hum && !a.npc) this.sag(a, pick(this.rufe(a.k, art)), art); },
  lage(a) {
    const p = G.p, F2 = G.flag; if (p.drawn === 1 && dist2(a, p) < 4.5) return 'waffe'; if (p.hp < p.hpMax * .35) return 'krank'; if ((p.bl || 0) > .35 && stufeB()) return 'blut'; if (!p.eq.a && this.tal(a.k)) return 'nackt'; if (typeof Merk !== 'undefined' && (a.mzR = Merk.ruf(a))) return 'merk'; if (F2.ruhm && G.day - F2.ruhm < 2) return 'sieg'; if ((F2.hd || []).length >= 6 && Math.random() < .35) return 'hades'; if (F2.neuA && G.day - F2.neuA < 2) return 'ruestung'; if ((G.time > 22 || G.time < 4.5) && a.zone === 'world') return 'nacht'; return null;
  },
  leute(dt) {
    if ((this.lt = (this.lt || 0) - dt) > 0) return; this.lt = 1.1; const p = G.p; if (G.fight || VO.cur || G.bark.length || Math.random() < .35) return; let b = null, d = 5.5; for (const a of G.nah) if (a.npc && !a.foe && a.zone === G.zone && a.act !== 'sleep' && a.act !== 'knock' && this.redet(a.k) && dist2(a, p) < d && Math.abs(angDiff(a.yaw, Math.atan2(p.x - a.x, p.z - a.z))) < 1.9) { d = dist2(a, p); b = a; } if (!b) return;
    const art = this.lage(b); if (!art) return; const K = G.flag.kl || (G.flag.kl = {}), M = K[b.k] || (K[b.k] = {}); if (M[art] === G.day || (b.klT || 0) > G.t || M.t && G.day === M.d && G.t - M.t < 70 && G.t > M.t) return; M[art] = G.day; M.d = G.day; M.t = Math.round(G.t); b.klT = G.t + 12; b.barkT = G.t + 25; G.say(b, art === 'merk' ? b.mzR : this.satz(b.k, art)); if (typeof Bew !== 'undefined' && this.GESTE[art] && Math.random() < .7) b.gru = { k: this.GESTE[art], t: 0 };
  },

  /* ---------- Gegner ---------- */
  mensch: a => a.m && a.m.hum && !a.npc && a.rig === 'human',
  kann: a => a.mon && a.hp > 0 && !a.m.boss && !a.m.peace && !a.m.dead && !a.m.magic && a.rig !== 'wisp' && !a.weg1 && !a.nt && !a.helfer && !a.eig,
  suchen(a, x, z, wie) { a.st = 'suche'; a.su = { x, z, t: 0, ph: 0, n: 0, wie }; a.atk = a.sturm = null; a.dran = 0; a.path = null; a.jagd = 0; },
  suche(a, dt) {
    const p = G.p, m = a.m, s = a.su, d = dist2(a, p) - a.r; s.t += dt; a.clock += dt; a.flash = Math.max(0, (a.flash || 0) - dt * 5); a.hitT = Math.max(0, (a.hitT || 0) - dt); if (a.fw) stossWeg(a, dt); if (a.stun > 0) { a.stun -= dt; a.spd *= .8; if (a.rig === 'human') a.act = 'hit'; return boden(a, dt); }
    const laut = p.spd > 2.6 ? 1 : 0, sieht = merkt(a, laut ? 1.35 : tal('schl') ? .4 : .8); if (p.hp > 0 && G.zone === a.zone && d < Math.max(a.m.blind ? 1.4 : 3, sieht) && sicht(a) && !andrer(a)) { a.su = null; wake(a); this.ruf(a, 'da'); if (m.snd) AU.mon(m.snd, .8); return; }
    if (laut && d < 9 && G.zone === a.zone && s.ph !== 0 && G.t - (s.h || -9) > 3) { s.h = G.t; s.x = p.x + rnd(-1.5, 1.5); s.z = p.z + rnd(-1.5, 1.5); s.ph = 0; s.t = Math.min(s.t, 9); a.path = null; }
    const eilig = s.wie === 'tot' ? .55 : .8;
    if (s.ph === 0) { goTo(a, s.x, s.z, m.sp * eilig, dt); a.act = a.spd > 2.6 ? a.drawn ? 'frun' : 'run' : a.spd > .3 ? 'walk' : 'idle'; if (Math.hypot(a.x - s.x, a.z - s.z) < (s.wie === 'tot' ? 1.3 : 1.5) || s.t > 9 && !s.n || s.w > 7) { s.ph = 1; s.w = 0; s.y = a.yaw; if (s.wie === 'tot' && !s.n) this.ruf(a, 'tot'); } s.w = (s.w || 0) + dt; }
    else { s.w = (s.w || 0) + dt; a.spd = lerp(a.spd, 0, dt * 7); a.act = s.wie === 'tot' && !s.n && s.w < 1.7 && a.rig === 'human' ? 'loot' : a.rig === 'quad' ? s.w % 1.6 < .8 ? 'eat' : 'idle' : a.drawn && a.weapon ? 'fight' : 'schau'; turn(a, s.y + Math.sin(s.w * 1.7) * 1.25, 3, dt);
      if (s.w > (s.n ? 1.9 : 2.8)) { s.n++; s.w = 0; if (s.n > 3 || s.t > 17) { a.su = null; a.st = 'back'; a.path = null; a.warn = 0; this.ruf(a, 'auf'); return; } for (let i = 0; i < 10; i++) { const w = rnd(TAU), r = rnd(4, 8), x = s.x + Math.sin(w) * r, z = s.z + Math.cos(w) * r; if (begehbar(a.zone, x, z)) { s.x = x; s.z = z; s.ph = 0; break; } } } }
    a.ph += a.spd * dt * 1.8; boden(a, dt);
  },
  /* Zum nächsten Freund laufen und mit ihm zurückkommen */
  hilfe(a, dt) {
    const h = a.hi, b = h.b; h.t += dt; a.clock += dt; a.hitT = Math.max(0, (a.hitT || 0) - dt); if (a.fw) stossWeg(a, dt); if (a.stun > 0) { a.stun -= dt; a.act = 'hit'; return boden(a, dt); } if (!b || b.hp <= 0 || h.t > 11) { a.hi = null; wake(a); return; }
    goTo(a, b.x, b.z, a.m.sp * 1.06, dt); a.drawn = 0; a.act = a.spd > 2.2 ? 'run' : 'walk'; if (dist2(a, b) < 3.2) { a.hi = null; this.ruf(a, 'hilfe'); for (const q of [a, b]) wake(q); } a.ph += a.spd * dt * 1.8; boden(a, dt);
  },
  vor(a, dt) { // vor der eigentlichen Entscheidung
    const p = G.p; if (!this.kann(a) || G.zone !== a.zone || p.hp <= 0) return 0; const M = this.mensch(a);
    if (a.st === 'chase') {
      a.kgT = (a.kgT || 0) - dt; if (a.kgT <= 0) { a.kgT = .3; if (sicht(a)) { a.seh = G.t; a.zx = p.x; a.zz = p.z; } }
      if (a.seh === undefined) { a.seh = G.t; a.zx = p.x; a.zz = p.z; } if (G.t - a.seh > (M ? 1.8 : 2.6) && dist2(a, p) > 6 && !a.atk && !a.sturm && !(a.look && a.look.zomb)) { a.seh = undefined; this.suchen(a, a.zx, a.zz, 'weg'); this.ruf(a, 'weg'); return 1; }
      const d = dist2(a, p) - a.r;
      /* trinken und essen im Kampf ist eine Einladung */
      if (this.trinkt > 0 && d < 7.5 && (M || a.m.pack)) { a.cd = Math.min(a.cd || 0, .05); a.dran = Math.max(a.dran || 0, 1.8); a.guard = 0; if (M && !a.trR) { a.trR = 1; this.ruf(a, 'trink'); } }
      /* immer derselbe Hieb: beim vierten Mal steht er nicht mehr da */
      if (M && this.gleich >= 3 && p.swing && p.swing !== a.sawS && d < 3.4 && a.m.lvl > 2) { a.sawS = p.swing; if (Math.random() < .55) { a.rueck = a.hopp = .36; a.dran = 0; AU.play('evade', .5); this.gleich = 1; } }
      /* schwer verwundet und Freunde in der Nähe: einmal Hilfe holen */
      if (M && a.hiE === undefined && a.hp < a.hpMax * .32 && !a.atk) { a.hiE = Math.random() < .45 ? 1 : 0; if (a.hiE) { let b = null, w = 34; for (const q of G.nah) if (q !== a && this.mensch(q) && q.hp > 0 && (q.st === 'idle' || q.st === 'suche') && dist2(q, a) < w && dist2(q, a) > 7) { w = dist2(q, a); b = q; } if (b) { a.hi = { b, t: 0 }; a.st = 'hilfe'; a.atk = null; a.dran = 0; a.path = null; this.ruf(a, 'hilfe'); return 1; } } }
      return 0;
    }
    if (a.st === 'idle' && (M || a.m.pack)) { // Tote finden, Schritte hören
      a.kgT = (a.kgT || rnd(0, .8)) - dt; if (a.kgT > 0) return 0; a.kgT = .8; const L = a.gef || (a.gef = {}); for (const q of G.nah) if (q !== a && q.mon && q.hp <= 0 && !q.leiche && !L[q.id] && (q.k === a.k || M && q.m && q.m.hum) && dist2(q, a) < (M ? 13 : 9) && freiSicht(a.x, a.y, a.z, q.x, q.y + .3, q.z)) { L[q.id] = 1; if (G.nah.some(b => b !== a && b.su && b.su.wie === 'tot' && dist2(b, q) < 14)) continue; this.suchen(a, q.x, q.z, 'tot'); a.drawn = a.weapon ? 1 : 0; this.ruf(a, 'tot'); return 1; }
      if (p.spd > 3.4 && dist2(a, p) < Math.min(11, a.m.si * .62) && !andrer(a) && Math.random() < .25 && (a.hoT || 0) < G.t) { a.hoT = G.t + 25; this.suchen(a, p.x + rnd(-2, 2), p.z + rnd(-2, 2), 'horch'); this.ruf(a, 'horch'); return 1; }
    }
    return 0;
  },
  tick(dt) {
    const p = G.p; if (!p || G.mode !== 'play') return; const tr = p.gest && p.gest.a === 'drink' || p.act === 'drink'; this.trinkt = tr ? .5 : Math.max(0, (this.trinkt || 0) - dt); if (!tr && this.trinkt <= 0) for (const a of G.nah) a.trR = 0;
    if (p.swing && p.swing !== this.lS) { const a = p.swing.a || p.swing.act || p.act, t = G.t - (this.lT || -9); this.gleich = a === this.lA && t < 2.2 ? (this.gleich || 0) + 1 : 1; this.lA = a; this.lT = G.t; this.lS = p.swing; }
    if (p.eq.a !== this.eA) { if (this.eA !== undefined && p.eq.a && IT[p.eq.a].a >= 18 && !(G.flag.anA || {})[p.eq.a]) { (G.flag.anA = G.flag.anA || {})[p.eq.a] = 1; G.flag.neuA = G.day; } this.eA = p.eq.a; } this.leute(dt);
  },
  /* Fällt der Anführer, verlieren die anderen den Mut */
  fiel(t) { if (!t.mon || !t.m || !t.m.boss) return; G.flag.ruhm = G.day; if (!t.m.hum) return; let n = 0; for (const a of G.nah) if (a !== t && this.mensch(a) && a.hp > 0 && a.st === 'chase' && dist2(a, t) < 18 && Math.random() < .45) { a.st = 'gnade'; a.gn = 1; a.atk = null; a.dran = 0; if (!n++) this.ruf(a, 'kopf'); } },
};
POSE.schau = (T, t) => POSE.idle(T, t);
{ const i0 = Content.install; Content.install = () => { i0(); const mo = window.mon, st = window.die; window.mon = (a, dt) => { if (a.hp > 0) { if (a.st === 'suche' && a.su) return Klug.suche(a, dt); if (a.st === 'hilfe' && a.hi) return Klug.hilfe(a, dt); if (Klug.vor(a, dt)) return; } return mo(a, dt); }; window.die = (t, src) => { st(t, src); if (src && src.isP) Klug.fiel(t); }; }; }
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); Klug.tick(dt); }; }
