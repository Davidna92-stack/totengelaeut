'use strict';
/* Der Weg in die Hallen. Nach dem Ende unter dem See liegt am Alten Steg ein Boot auf trockenem Grund. Der Fährmann sagt jedem, dass keiner zurückkommt.
   „Bin ich bereit?“ zeigt, was in der alten Welt noch offen ist, legt den Spielstand »Vor der Überfahrt« an (eigener Platz, wird nie überschrieben), dann kommt die Überfahrt als Szene.
   Alles, was zählt, steht im Ende der Szene: Es läuft auch, wenn man sie überspringt. Lädt nach hallen.js. */
const Fahrt = Hallen.fahrt = {
  /* Steg: vom Ufer am Alten Steg zur Mitte des Sees. d = Meter ab P.steg */
  U: (() => { const dx = P.lake[0] - P.steg[0], dz = P.lake[1] - P.steg[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })(), OBEN: 1.0, VON: 15.4, BIS: 20.2,
  ort(d, q = 0) { const [a, b] = this.U; return [P.steg[0] + a * d + b * q, P.steg[1] + b * d - a * q]; }, get ry() { return Math.atan2(this.U[0], this.U[1]); },
  bereit() { return !!(G.quests.main && G.quests.main.done === 1) && !F('ha_da'); },
  kahn: null, H: null,

  /* ---------- Nach dem Ende ---------- */
  ruf() { if (G.quests.ha_boot || F('ha_da')) return; G.quest('ha_boot', 'Am Alten Steg am See liegt ein Boot, und einer steht dabei, der auf mich wartet. Wenn ich einsteige, komme ich wohl nicht zurück. Was ich in Karrow, in Aschfurt oder in Brackhafen noch vorhabe, muss ich vorher tun.'); UI.toast('Das Boot wartet. Bin ich bereit?'); VO.say('held', null, 'Das Boot wartet. Bin ich bereit?'); },

  /* ---------- Bin ich bereit? ---------- */
  offen() { return Object.keys(G.quests).filter(q => !G.quests[q].done && !/^ha/.test(q) && q !== 'fo_buch' && QUEST[q]).sort((a, b) => ((QI[a] || [0, 1])[1]) - ((QI[b] || [0, 1])[1])); },
  angebote() { return new Set(Object.keys(QI).filter(q => { const g = QI[q][3], a = g && G.npc[g]; return !G.quests[q] && a && G.flag['m_' + g] && a.zone !== 'x' && !/^ha/.test(q); }).map(q => QI[q][3])).size; },
  frage() {
    const L = this.offen(), n = this.angebote(), s = G.p.lvl, satz = (t, k = '') => `<p class="${k}">${t}</p>`; UI.open('Bin ich bereit?'); VO.say('held', null, 'Bin ich bereit?');
    $('body').innerHTML = satz(L.length ? 'Das hier habe ich angefangen und nicht zu Ende gebracht:' : 'Hier ist nichts mehr offen. Was ich angefangen habe, ist erledigt.') + L.slice(0, 14).map(q => UI.row({ i: 'scroll', n: esc(QUEST[q].n), s: esc((QI[q] || [])[2] || ''), dis: 1 })).join('') + (L.length > 14 ? satz(`Und noch ${L.length - 14} andere Sachen.`, 'note') : '')
      + (n ? satz(n === 1 ? 'Einer hat noch etwas auf dem Herzen. Ich habe ihn nie gefragt.' : `${n} Leute haben noch etwas auf dem Herzen. Ich habe sie nie gefragt.`) : '')
      + satz(s >= 22 ? `Ich bin Stufe ${s}. Das sollte reichen.` : s >= 18 ? `Ich bin Stufe ${s}. Drüben wird das knapp.` : `Ich bin Stufe ${s}. Drüben überlebe ich so keinen Tag.`)
      + satz('Zurück komme ich nicht. Karrow, Aschfurt und Brackhafen bleiben, wie sie jetzt sind. Wer dort noch auf mich wartet, wartet umsonst.')
      + satz('Vorher wird ein eigener Spielstand angelegt: »Vor der Überfahrt«. Er bleibt für immer.', 'note') + '<div class="two"><button class="btn" id="hanein">Noch nicht</button><button class="btn pri" id="haja">Ich bin bereit (kein Weg zurück)</button></div>';
    $('hanein').onclick = () => { AU.play('ui'); UI.close(); }; let zweimal = 0;
    $('haja').onclick = () => { const f = zweimal ? '' : Stand.vorFahrt(); if (f) { zweimal = 1; $('haja').textContent = 'Trotzdem einsteigen'; return UI.toast(f); } AU.play('ui'); UI.close(); this.los(); };
  },

  /* ---------- Die Überfahrt ---------- */
  los() { if (!this.bereit() || Szene.an) return; const p = G.p; if (typeof Pferd !== 'undefined' && Pferd.ab) try { Pferd.ab(); } catch (e) { } this.vorTag = G.time; G.time = 23; const [x, z] = this.ort(this.BIS - .5), me = this; this.H = null;
    const ok = Szene.spiele({ x, z, y: this.OBEN, ry: this.ry, zone: 'world' }, function* (s) { yield* me.ablauf(s); }, () => this.an()); if (!ok) this.an(); },
  an() { World.lakeY = G.flag.drain ? -12 : 0; this.kahn = this.H = this.ruhig = null; G.time = 8.2; if (G.quests.ha_boot && !G.quests.ha_boot.done) { G.quests.ha_boot.done = 1; G.quests.ha_boot.log.push('Zwei Schnitte. Einer für hin, einer für zurück. Den zweiten hat der Fährmann behalten.'); } set('ha_schnitt'); G.lamp[Hoch.L0] = 1;
    Hallen.betreten(() => { AU.play('gate'); AU.play('slam', .8); G.shake = .3; UI.toast('Hinter dir fällt das Tor zu. Von innen hat es keinen Griff.', 6); setTimeout(() => UI.chapter('Die Hallen', 'Hier wird keiner älter'), GLX.TROCKEN ? 0 : 2600); }); },
  *ablauf(s) {
    const p = G.p, f = 'ha_faehr', F1 = s.figur(f, { x: 0, y: 0, z: .55, yaw: Math.PI }), me = this, W = this.kahn = this.kahnRuhe(); s.david({ x: 0, y: 0, z: -.75, yaw: 0 }); let wasser = -12, ziel = -12, fahrt = 0, v = 0;
    /* läuft mit: Wasser steigt, der Kahn schwimmt auf und nimmt beide mit */
    s.takt = dt => { wasser += clamp(ziel - wasser, -dt * 1.9, dt * 1.9); if (F('drain') || ziel > -12) World.lakeY = Math.max(wasser, G.flag.drain ? -12 : 0); const w = World.lakeY, k = smooth(-4.2, -.6, w); W.y = Math.max(W.y0, w - .06 + Math.sin(s.t * 1.1) * .03); W.rx = lerp(W.rx0, Math.sin(s.t * .8) * .012, k); W.rz = Math.sin(s.t * .7) * .018 * k; if (fahrt) { v = Math.min(1.9, v + dt * .5); W.d += v * dt; [W.x, W.z] = me.ort(W.d); for (const [a, q, l] of [[p, .35, 0], [F1, -1.75, 0]]) { const [x, z] = me.ort(W.d + q, l), o = a === p ? s.held : a; o.x = x; o.z = z; if (a === p) s.held.y = W.y + .20; else { a.y = a.szene.y = W.y + .24; } } } if (me.H) me.H.t += dt; };
    s.kamera({ von: [2.3, 1.75, -.9], nach: [1.8, 1.6, -.5], blick: [0, 1.2, -.05], t: 7 }); s.schwarz(0, .9); yield s.warte(1.1);
    yield s.sagt(f, 'Arm her.'); s.tut(p, 'greif'); s.tut(F1, 'greif'); s.kamera({ von: [.95, 1.42, -.35], nach: [.8, 1.34, -.28], blick: [0, 1.02, -.12], t: 5 }); yield s.warte(.9); s.ton('swing2', .5); s.ton('hit', .5); s.blut([.02, 1.0, -.2], 16, .8, [0, 1]); s.blutig(p, .35); s.schuetteln(.1);
    yield s.sagt(f, 'Der ist für hin.'); s.fleck([.05, 0, -.1], .22, .6); s.fleck([-.12, 0, .12], .14, .8); yield s.warte(.5);
    s.ton('rumble'); s.schuetteln(.25); ziel = 0; this.haendeAus(); s.kamera({ von: [5.2, 2.6, -2.6], nach: [4.2, 2.2, -1.4], blick: [0, -1.8, 4.2], bis: [0, .2, 3.6], t: 7.5 }); yield s.sagt('held', 'Das Wasser kommt zurück.'); yield s.sagt(f, 'Das ist kein Wasser. Das ist, was die anderen bezahlt haben.'); yield s.warte(1.2);
    s.kamera({ von: [-.95, 1.45, -.3], nach: [-.75, 1.38, -.2], blick: [0, 1.04, -.1], t: 6 }); yield s.warte(.5); s.ton('swing2', .5); s.ton('hit', .4); s.blut([.02, 1.0, -.2], 14, .7, [0, 1]); s.blutig(p, .6); yield s.sagt(f, 'Und der ist für zurück. Den hebe ich auf.'); yield s.sagt('held', 'Für wen?'); yield s.sagt(f, 'Für den, der ihn für dich gibt.'); 
    s.tut(p, 'idle'); s.tut(F1, 'idle'); yield () => World.lakeY > -.4; s.schwarz(1, .6); yield s.warte(.7); fahrt = 1; s.held.yaw = me.ry; F1.szene.yaw = me.ry; W.yaw = me.ry; s.kamera({ an: W, von: [2.6, 1.6, 3.0], nach: [1.9, 1.5, 2.2], blick: [0, 1.25, -.5], t: 8 }); s.schwarz(0, .9); yield s.warte(1.6);
    s.kamera({ an: W, von: [-.9, 1.9, -.4], nach: [-.6, 1.6, .5], blick: [2.6, .05, 3.6], bis: [2.9, .1, 2.4], t: 7 }); yield s.sagt('held', 'Da sind Hände im Wasser.'); yield s.sagt(f, 'Alle mit der Fläche nach oben. Sie betteln.'); yield s.sagt('held', 'Worum?'); yield s.sagt(f, 'Dass einer für sie bezahlt.');
    if (this.H) this.H.dreht = this.H.t; s.kamera({ an: W, von: [.2, 1.5, .9], nach: [.5, 1.2, 1.1], blick: [1.45, .1, 1.5], t: 6 }); yield s.warte(1.7); for (let i = 0; i < 3; i++) { s.ton('thud', .7); s.schuetteln(.05); yield s.warte(.38); } yield s.sagt('held', 'Die da hat sich umgedreht. Sie klopft.'); yield s.sagt(f, 'Dann kennt sie dich.'); yield s.warte(.8);
    s.kamera({ an: W, von: [0, 2.0, -3.3], nach: [0, 1.8, -2.6], blick: [0, 1.3, 7], t: 7 }); yield s.sagt(f, 'Da vorn ist das Tor. Es geht nur nach innen auf.'); s.schwarz(1, 1.2); yield s.warte(1.5);
  },
  kahnRuhe() { const d = this.BIS + 3.1, [x, z] = this.ort(d), h = World.height(x, z), [xa, za] = this.ort(d - 1.8), [xb, zb] = this.ort(d + 1.8), rx = Math.atan2(World.height(xa, za) - World.height(xb, zb), 3.6), y = Math.max(h + .12, World.lakeY - .06), w = World.lakeY > h; return { d, x, z, y, y0: h + .12, yaw: this.ry, rx: w ? 0 : rx, rx0: rx, rz: 0 }; },
  /* Hände: links und rechts der Fahrt, eine nah am Rand, die sich umdreht */
  haendeAus() { const r = rng(91), L = []; for (let i = 0; i < 84; i++) { const d = this.BIS + 5 + i * .52 + r() * .6, q = (i % 2 ? 1 : -1) * (1.35 + r() * r() * 7); L.push([...this.ort(d, q), r() * TAU, .92 + r() * .3, r() * 9]); } this.H = { L, t: 0, dreht: 0 }; },
  malen() {
    if (G.zone !== 'world' || !G.p || Hallen.drin()) return; const bereit = this.bereit(); if (!bereit && !this.kahn) return; const c = G.cam, W = this.kahn || (this.ruhig ||= this.kahnRuhe()); if (Math.hypot(c.x - W.x, c.z - W.z) > 120) return; if (!this.kahn) { const w = World.lakeY; if (this.rw !== w) { this.rw = w; this.ruhig = this.kahnRuhe(); } }
    const m = this.m || (this.m = A.id()); A.reset(m); A.tr(m, W.x, W.y, W.z); A.ry(m, W.yaw); A.rx(m, W.rx); A.rz(m, W.rz); GLX.put(Mesh.ha_kahn, m, 1, 1, 1);
    const H = this.H; if (!H || World.lakeY < -1.2) return; const hoch = smooth(-1.2, 0, World.lakeY); H.L.forEach(([x, z, w, s, ph], i) => { if (Math.hypot(x - c.x, z - c.z) > 38) return; A.reset(m); A.tr(m, x, World.lakeY - .30 + hoch * .26 + Math.sin(H.t * .9 + ph) * .035, z); A.ry(m, w + Math.sin(H.t * .4 + ph) * .12); A.sc(m, s, s, s); GLX.put(Mesh.ha_hand, m, 1, 1, 1); });
    if (H.dreht) { /* die eine: dreht sich um und klopft an die Bordwand */ const t = H.t - H.dreht, k = smooth(.2, 1.5, t), kl = t > 1.6 && t < 2.9 ? Math.max(0, Math.sin((t - 1.6) * 16)) * .05 : 0; A.reset(m); A.tr(m, W.x, World.lakeY, W.z); A.ry(m, W.yaw); A.tr(m, 1.02 - kl, .10 + k * .08, 1.5); A.ry(m, -Math.PI / 2); A.rz(m, Math.PI * k); A.sc(m, 1.1, 1.1, 1.1); GLX.put(Mesh.ha_hand, m, 1, 1, 1); }
  },
  netze() {
    { /* der Kahn: lang, flach, schwarz vor Alter, an den Planken Netze */ const b = new MB(), R = [], N = 18; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, w = .78 * Math.pow(1 - Math.pow(Math.abs(t), 3.2), .6) + .05, h = .46 + Math.pow(Math.abs(t), 4) * .46, q = []; for (let k = 0; k <= 10; k++) { const u = k / 10 * 2 - 1; q.push([u * w, .02 + Math.pow(Math.abs(u), 3.4) * h, t * 2.75]); } R.push(q); }
      b.mat(MAT.wood, 0x1d1512); for (let i = 0; i < N; i++) for (let k = 0; k < 10; k++) { const p = [R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i + 1][k]]; b.face(...p).face(...p.slice().reverse().map(v => [v[0] * .94, v[1] + .03, v[2] * .99])); } b.smooth();
      for (const q of [-1.1, .9]) b.push().at(0, .30, q).box(0, 0, 0, 1.36, .05, .30).pop(); for (const s of [-1, 1]) for (let i = 1; i < N; i++) b.beam(R[i][s < 0 ? 0 : 10][0], R[i][s < 0 ? 0 : 10][1], R[i][0][2], R[i + 1 > N ? N : i + 1][s < 0 ? 0 : 10][0], R[i + 1 > N ? N : i + 1][s < 0 ? 0 : 10][1], R[i + 1 > N ? N : i + 1][0][2], .05); 
      b.mat(MAT.wood, 0x2a1f18); b.push().at(.34, .2, -2.0); A.rx(b.m, -.10); A.rz(b.m, -.07); b.cyl(.026, .020, 3.6, 8).pop(); /* Stange */ b.mat(MAT.cloth, 0x3a2622); for (let i = 0; i < 9; i++) { const x = .80 - (i % 3) * .02, z = -1.6 + i * .28; b.beam(x, .56, z, x + .05, .16, z + .20, .014).beam(x, .56, z + .20, x + .05, .16, z, .014); }
      b.mat(MAT.metal, 0x2a2420).beam(0, .86, 2.6, 0, 1.52, 2.42, .035); b.push().at(0, 1.38, 2.5).ball(.085, 10, 7).pop(); b.mat(MAT.glow, 0xc8402a).push().at(0, 1.38, 2.5).ball(.05, 8, 6).pop(); Mesh.ha_kahn = b.build(); }
    { /* eine Hand, Fläche nach oben: Unterarm aus dem Wasser, Ballen, vier Finger, Daumen; weiche Formen, Nägel */ const b = new MB(), H = [.62, .56, .52]; const glied = (x, y, z, ry, rx, r0, r1, l) => { b.push().at(x, y, z, ry); A.rx(b.m, rx); b.limb(r0, r1, l, 8); b.pop(); };
      b.mat(MAT.skin ?? MAT.plain, H); b.push().at(0, .02, -.03); b.limb(.030, .044, .42, 10); b.pop(); b.push().at(0, .030, .030).ball(.050, 12, 8, .92, .42, 1.12).pop(); b.push().at(.026, .040, -.004).ball(.024, 9, 6, 1, .7, 1.3).pop();
      const L = [[-.033, .078, -.16], [-.012, .090, -.05], [.010, .086, .05], [.031, .068, .17]]; for (const [x, l, w] of L) { const v = -Math.PI / 2 - .10; glied(x, .032, .074, w, v, .0112, .0100, l * .46); const z1 = .074 + Math.cos(w) * l * .50, x1 = x + Math.sin(w) * l * .50; glied(x1, .037, z1, w, v - .26, .0100, .0088, l * .34); glied(x1 + Math.sin(w) * l * .36, .048, z1 + Math.cos(w) * l * .34, w, v - .55, .0088, .0070, l * .24); }
      glied(.040, .036, .004, 1.0, -Math.PI / 2 - .25, .0135, .0115, .040); glied(.074, .046, .026, .62, -Math.PI / 2 - .30, .0115, .0088, .032); b.bumpy(.004, 34); b.smooth(); this.vh = b.v; Mesh.ha_hand = b.build(); }
  },
  /* der Steg selbst: alte Bohlen, zwei fehlen */
  bauen() {
    const O = this.OBEN, ry = this.ry, b = new MB(), [mx, mz] = this.ort((this.VON + this.BIS) / 2), L = this.BIS - this.VON, r = rng(17); b.push().at(mx, 0, mz, ry); b.mat(MAT.wood, 0x4a3c30); for (let i = 0; i < Math.round(L / .263); i++) { if (i === 7 || i === 13) continue; const z = -L / 2 + .13 + i * .263; b.push().at((r() - .5) * .07, O - .055, z, (r() - .5) * .05).box(0, 0, 0, 1.86 + r() * .1, .055, .235, .985).pop(); } b.mat(MAT.wood, 0x3a2e26); for (const s of [-1, 1]) b.box(s * .72, O - .20, 0, .13, .15, L);
    for (const s of [-1, 1]) for (const q of [-L / 2 + .3, 0, L / 2 - .12]) { const [x, z] = this.ort((this.VON + this.BIS) / 2 + q, s * .84), h = World.height(x, z); b.push().at(s * -.84, h - .5, q).cyl(.088, .078, O - h + (q > 1 ? 1.35 : .72), 10).pop(); World.circ(x, z, .10, h - 1, O + (q > 1 ? .85 : .22)); } b.pop(); commit(b, mx, O, mz, 6, { far: 150 }); World.obb(mx, mz, 1.9, L, ry, O - 1.4, O - .1, { top: O });
  }
};

/* ---------- Der Fährmann ---------- */
{ const [x, z] = Fahrt.ort(Fahrt.BIS - .45); NPC.ha_faehr = { n: 'Der Fährmann', hp: 900, at: 90, off: () => !Fahrt.bereit(), look: LK({ skin: 0x4a2a24, hair: 0, top: 0x2c1512, topM: MAT.cloth, sleeve: 0x241210, skirt: 'long', skirtC: 0x1e100e, hat: 'hood', hatC: 0x1e100e, auge: 0xcfc6b8, scale: 1.16, armS: .82 }), day: [[0, null, x, z, 'idle', Fahrt.ry + Math.PI, Fahrt.OBEN]], bark: ['Einer noch.', 'Es zieht. Das sind die Türen drüben.'],
    hi: ['Du bist spät.', '>Ich wusste nicht, dass ich verabredet bin.', 'Das weiß keiner. Kommen tun sie trotzdem alle.', '>Dein Boot liegt auf dem Trockenen.', 'Das Wasser kommt, wenn bezahlt ist.'], top: [
      t('Wohin fährst du?', ['>Wohin fährst du?', 'In die Hallen. Dort leben die, die ich geholt habe.', '>Leben?', 'So nennen sie es. Sie pflügen, sie backen, sie streiten sich. Frag sie nur nicht, wie alt sie sind.'], { id: 'wohin' }),
      t('Kommt man von dort zurück?', ['>Kommt man von dort zurück?', 'Nein.', '>Nie?', 'Ich sage es jedem, und jeder fragt zweimal. Wer einsteigt, sieht Karrow nicht wieder. Was du hier nicht zu Ende bringst, bleibt liegen.'], { id: 'zurueck' }),
      t('Was kostet die Fahrt?', ['>Was kostet die Fahrt? Den Fährlohn habe ich schon bezahlt. Zwei schwarze Tropfen.', 'Das war altes Blut, hart wie Glas. Für den See hat es gereicht.', '>Und hier?', 'Hier muss es laufen. Zwei Schnitte, einen für hin, einen für zurück.', '>Wozu einen für zurück, wenn keiner zurückkommt?', 'Den hebe ich auf. Für den, der ihn für dich gibt. Gemeldet hat sich noch keiner.'], { id: 'preis' }),
      t('Bring mich hinüber. (Du siehst erst, was hier noch offen ist)', ['>Bring mich hinüber.', 'Frag dich erst selbst. Ich habe Zeit.'], { id: 'los', k: 1, f: () => { G.after = () => Fahrt.frage(); } })] }; }
Object.assign(QUEST, { ha_boot: { n: 'Bin ich bereit?', main: 1 } }); QI.ha_boot = [0, 22, 'Alter Steg am See', 'ha_faehr']; if (typeof QR === 'object') QR.ha_boot = 3;
{ const z0 = World.K.ziele; World.K.ziele = () => { z0(); Object.assign(Ziel.R, { ha_boot: [[/./, 'ha_faehr']], ha_weg: [[() => !Hallen.drin(), () => []], [/./, () => { for (let n = 1; n <= 10; n++) { if (!Hallen.offen(n)) return []; if (!Hallen.fertig(n)) return Hallen.gebiet() === n ? [] : n > 1 ? Hallen.N[n - 1].tor : Hallen.LAGER; if (n < 10 && Hallen.bereit(n)) return Hallen.N[n].tor; } return []; }]] }); }; }

/* ---------- Eigener Spielstand davor: elfter Platz, nur wenn es ihn gibt, und niemand überschreibt ihn ---------- */
{ Object.defineProperty(Stand, 'N', { configurable: true, get() { return 10 + (this.holen('faehre') ? 1 : 0); } }); Stand.plaetze = function () { const L = Array.from({ length: 10 }, (_, i) => this.platz(i)); if (this.holen('faehre')) L.push('faehre'); return L; };
  const s0 = Stand.speichern; Stand.speichern = function (k) { return k === 'faehre' && !this.fahrtAn ? 'Dieser Spielstand bleibt, wie er ist' : s0.call(this, k); };
  Stand.vorFahrt = function () { const w = this.wo; this.wo = () => 'Vor der Überfahrt'; this.fahrtAn = 1; try { return this.speichern('faehre'); } finally { this.wo = w; this.fahrtAn = 0; } }; }

/* ---------- Ankunft: Namen, Ladebild, das Tor bleibt zu, Weglampen kosten einen Tropfen und führen weiter ---------- */
if (HOCHLAND_ZU) { ORTE.ankunft[0] = 'Südtor'; Hoch.lampen[0][0] = 'Südtor'; for (const q of TUEREN) if (q.zone === 'world' && q.z === 1858) q.ok = () => false; const N = 'Die Hallen', T = ['Hier wird gesät und geerntet. Es wächst nur nichts.', 'Keiner hier weiß, wie alt er ist. Frag lieber nicht.', 'Der Himmel ist gemalt. An manchen Stellen löst er sich.', 'Wer sich an seinen Tod erinnert, geht zum Feuer am Südtor.'];
  const l0 = UI.laden; UI.laden = function (n, gen, dann, w) { const h = n === 'Das Hochland', r = l0.call(this, h ? N : n, gen, dann, h ? ['#7c2f20', '#1c100e'] : w); if (h) $('wt').textContent = pick(T); return r; }; const w0 = UI.world; UI.world = function (z, f, n, ...r) { return w0.call(this, z, f, n === 'Das Hochland' ? N : n, ...r); }; }
Content.dinge.push(['ha_zu', 'Am Tor rütteln', 0, 1859.2, 2.3, () => F('ha_da'), () => { AU.play('locked'); UI.toast('Von innen hat es keinen Griff. Jemand hat mit den Fingernägeln nachgesehen.'); }]);
{ const u0 = G.useLamp; G.useLamp = l => { if (!Hallen.drin() || G.lamp[l.id]) return u0(l); if (!Hallen.offen(Hallen.von(l.x, l.z))) return UI.toast('Die Flamme will nicht.'); const p = G.p; G.lamp[l.id] = 1; p.hp = Math.max(1, p.hp - p.hpMax * .04); Blut.spritz(p.x, p.y + 1.1, p.z, rnd(-1, 1), rnd(-1, 1), 5, [.30, .012, .010], .5); AU.play('fire'); G.burst(l.x, l.y + 2.9, l.z, 30, [1, .35, .15], 2.4); UI.banner('Weglampe entzündet', l.name); UI.toast('Sie brennt nicht mit Öl. Sie hat einen Tropfen von dir genommen.'); G.save(); }; }
{ const t0 = UI.travel; UI.travel = function (l) { t0.call(this, l); if (!Hallen.drin()) return; const L = Hallen.wege(l); if (!L.length) return; $('body').insertAdjacentHTML('beforeend', '<p class="note">Die Flammen kennen sich. Du kannst zu einer anderen gehen, die schon brennt.</p>' + L.map(q => UI.row({ a: `data-hl="${q.id}"`, i: 'flame', n: esc(q.name), s: Hallen.N[Hallen.von(q.x, q.z)].name })).join('')); $('body').onclick = e => { const b = e.target.closest('[data-hl]'); if (!b) return; AU.play('fire', .6); const q = World.lamps[+b.dataset.hl]; UI.close(); G.reise(q.x + 1.4, q.z + 1.4, 0); }; }; }
/* Weglampen, zu denen David von l aus gehen kann: brennen und in einem offenen Gebiet */
Hallen.wege = l => World.lamps.filter(q => q.id >= Hoch.L0 && q.z > LAND2 && G.lamp[q.id] && q !== l && Hallen.offen(Hallen.von(q.x, q.z)));

/* ---------- Läuft mit ---------- */
{ const m0 = Content.meshes; Content.meshes = () => { m0(); Fahrt.netze(); }; const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); if (G.mode !== 'title') Fahrt.malen(); }; const b0 = World.bauStadt; World.bauStadt = () => { b0(); Fahrt.bauen(); };
  const t0 = Content.tick; let u = 0; Content.tick = dt => { t0(dt); if (!G.p || (u += dt) < 1) return; u = 0; if (G.mode === 'play' && G.zone === 'world' && !G.fight && Fahrt.bereit() && !G.quests.ha_boot) Fahrt.ruf(); }; }
