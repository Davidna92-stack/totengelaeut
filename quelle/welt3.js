'use strict';
/* Die dritte Welt: der Rahmen. Die alte Karte (Land 1), zwanzig Jahre später. David hat gewonnen, deshalb kann niemand mehr sterben.
   Für die anderen (Weltbauer: welt3bild.js, Autor: quests/w3.txt und qstw3.js), alles hier drin:
     Welt3.an()                     sind wir in der dritten Welt? (Merker w3_da)
     Welt3.betreten(danach)         Schluss der Hallen: eigener Spielstand „Vor der Rückkehr“, alte Leute und alte Aufträge weg, Ankunft an der Grube
     NPC[k].w3 = 1                  nur wer das hat, ist hier zu sehen. Alle anderen Leute bekommen die Zone 'x'
     Aufträge heißen w3_…           Alte Aufträge können hier nicht mehr beginnen. Ein fremdes Kürzel erlaubt Welt3.auftraege.add('kuerzel')
     Gegner                         Welt3.gegner.push([Art, x, z, Anzahl, Streuung, Marke, Bedingung]) oder QSPAWN mit einem Kürzel, das mit w3 beginnt. Stufe 31 bis 34 kommt von selbst
     MON[k].endlich = 1             diese Art bleibt beim ersten Mal liegen (Anführer, über die das Buch entscheidet)
     Welt3.feuer.push([x, z, Größe, Höhe])  oder { haus: 'farm', s: 1.2, h: 3 }, brennt in der Nähe mit Flammen und Licht
     Welt3.rauch.push([x, z, Größe])        oder { haus: 'farm', s: 1 }, Rauchsäule, die man weit sieht
     Welt3.verliese.add('kuerzel')  dieses Verlies ist offen, alle anderen sind verschüttet
     Welt3.dinge.add('kuerzel')     dieses alte Ding bleibt benutzbar (Betten, Truhen, Herde, Kräuter bleiben immer)
     Welt3.spiele(ort, f, ende)     Szenen hier so starten, Szene.spiele von alten Bausteinen ist gesperrt
     Welt3.wenn.{betreten, gefallen, steht, bestohlen, ende}.push(f)
     Welt3.vorWahl()                eigener Spielstand „Vor dem leeren Stuhl“, kurz vor der letzten Wahl rufen
     Welt3.ende(art, wer)           art 'david', 'freund', 'feind' oder 'niemand', wer = Kürzel oder Name dessen, der sitzt: Schlussbild texturen/w3_<art>.webp, Abspann, danach Weiterspielen oder Titelbild
   Nichts stirbt: Gefallene stehen nach 25 Sekunden mit halbem Leben auf, zweimal. Beim dritten Mal bleiben sie liegen und reden nur noch. Beute und Erfahrung gibt es einmal.
   Lädt nach hallenlager.js und vor ortsbezug.js. */
const Welt3 = {
  START: [-190, 173.4], RAST: [-184, 167], leute: new Set(), auftraege: new Set(), verliese: new Set(), dinge: new Set(), gegner: [], feuer: [], rauch: [], himmelK: { zen: [.50, .27, .20], hor: [.92, .46, .24], sonne: [1.45, .82, .52], fog: .0062 },
  wenn: { betreten: [], gefallen: [], steht: [], bestohlen: [], ende: [] }, frei: 0, L: [], brennt: [],
  an: () => !!(G.flag && G.flag.w3_da),
  ruf(k, ...a) { for (const f of this.wenn[k]) try { f(...a); } catch (e) { console.warn('Welt3', k, e); } },

  /* ---------- Ankunft ---------- */
  betreten(danach) {
    if (this.an() || !G.p) return false; this.sichern('welt3', 'Vor der Rückkehr');
    const los = () => {
      const p = G.p, A = G.flag.w3_alt = []; set('w3_da'); G.flag.w3_f = {}; for (const q in G.quests) if (!G.quests[q].done) { A.push(q); G.quests[q].done = 2; G.quests[q].log.push('Zwanzig Jahre sind vergangen. Darauf wartet keiner mehr.'); }
      G.lamp = {}; G.flag.rast = undefined; G.flag.grab = null; G.crime = 0; G.fight = 0; G.focus = null; G.locked = 0; G.shots = []; G.time = 9.5; G.day++; G.rain = 0; p.hp = p.hpMax; p.drawn = 0; G.zone = p.zone = 'world'; [p.x, p.z] = this.START;
      populate(); G.quest('w3_weg', 'Ich bin wieder da, wo alles angefangen hat. Die Grube ist dieselbe. Der Himmel nicht. Es riecht nach Rauch, und irgendwo schreit einer, seit ich zuhöre, ohne Luft zu holen.');
      if (this.an()) G.save(); this.ruf('betreten'); danach && danach();
    };
    G.reise(...this.START, 2.1, los); return true;
  },

  /* ---------- Eigene Spielstände: niemand überschreibt sie ---------- */
  PLATZ: { faehre: 1, welt3: 1, w3wahl: 1 },
  sichern(k, name) { const w = Stand.wo; Stand.wo = () => name; Stand.w3an = 1; try { return Stand.speichern(k); } finally { Stand.wo = w; Stand.w3an = 0; } },
  vorWahl() { return this.sichern('w3wahl', 'Vor dem leeren Stuhl'); },

  /* ---------- Wer darf hier sein ---------- */
  meins: k => /(^|\.)w3/.test(String(k)),
  darf(a) { return !!(a.isP || a.szene || a.w3 || (a.npc ? a.npc.w3 || this.leute.has(a.k) : this.meins(a.id) || a.m && a.m.w3)); },
  fegen() { let n = 0; for (const a of G.actors) { if (a.npc && a.zone === 'x' || this.darf(a)) continue; if (a.npc) { a.zone = 'x'; a.foe = 0; } else n = 1; if (G.focus === a) { G.focus = null; G.locked = 0; } } if (n) G.actors = G.actors.filter(a => a.npc || this.darf(a)); },

  /* ---------- Gegner. Fehlt eine Liste, stehen sie dort, wo früher auch jemand stand ---------- */
  ARTEN: ['w3_pluend', 'w3_pein', 'w3_vamp'],
  liste() { if (this.LI) return this.LI; const L = []; let i = 0; for (const c of [1, 2, 3]) (SPAWN[c] || []).forEach(([k, x, z, n], j) => { const m = MON[k]; if (!m || m.peace || m.boss || z > LAND2 || i++ % 2) return; { let da = Math.min(n, 3); for (const q of L) if (Math.hypot(q[1] - x, q[2] - z) < 48) da += q[3]; if (da > 10) return; } /* nie mehr als zehn auf einem Fleck */ L.push([m.hum ? this.ARTEN[(i >> 1) % 3] : k, x, z, Math.min(n, 3), 3.5, 0, 0, [c, j]]); }); return this.LI = L; },
  stellen() {
    const f = G.flag.w3_f || (G.flag.w3_f = {}); [...this.liste(), ...this.gegner].forEach(([k, x, z, n = 1, s = 3, tag, wenn, q], i) => { if (!MON[k] || wenn && !wenn()) return; const r = rng(i * 131 + 7); for (let j = 0; j < n; j++) {
      const id = `w3.${k}.${Math.round(x)}.${Math.round(z)}.${j}`; if (G.actors.some(a => a.id === id)) continue; let o = q && G.standort(q[0], q[1], j) || null; if (!o) { const w = r() * TAU, d = n > 1 ? s * (.35 + r() * .65) : 0; o = this.platz(x + Math.cos(w) * d, z + Math.sin(w) * d); }
      { const schlecht = q => World.inside(q[0], World.height(q[0], q[1]) + .9, q[1], .3) || World.height(q[0], q[1]) < .5; if (schlecht(o)) o = this.platz(o[0], o[1]); if (schlecht(o)) continue; }
      const a = makeMon(k, o[0], o[1], id, tag || k); a.y = World.ground(a.x, a.z, World.height(a.x, a.z) + .6); if (f[id]) this.leer(a); if (f[id] > 2) { a.hp = 0; a.st = a.act = 'dead'; a.dt = 9; a.w3l = 1; } G.actors.push(a); } });
  },
  /* freier Fleck in der Nähe: kein Haus, kein Hang, kein Wasser, keiner, der schon da steht */
  platz(x, z, weg = []) { const gut = (a, b) => !World.nav[Math.floor(b + 256) * 512 + Math.floor(a + 256)] && World.height(a, b) > .9 && World.slope(a, b) < .34 && !World.inside(a, World.height(a, b) + .9, b, .45) && !weg.some(q => Math.hypot(q[0] - a, q[1] - b) < 1.7); for (let r = 0; r < 14; r += .7) for (let i = 0; i < (r ? 14 : 1); i++) { const w = i / 14 * TAU + r, a = x + Math.sin(w) * r, b = z + Math.cos(w) * r; if (gut(a, b)) return [a, b]; } return [x, z]; },

  /* ---------- Nichts stirbt ---------- */
  leer(a) { a.m = { ...a.m, xp: 0, gold: 0, loot: {}, skin: null }; a.w3leer = 1; },
  gefallen(t) {
    if (!this.an() || !t || !t.mon || t.m.endlich || t.helfer) return; const f = G.flag.w3_f || (G.flag.w3_f = {}), n = f[t.id] = Math.min(3, (f[t.id] || 0) + 1); if (n > 1) t.loot = {}; else this.leer(t); delete G.gone[t.id]; t.w3l = n > 2 ? 1 : 0; t.w3t = G.t + 25; t.w3n = n; this.ruf('gefallen', t, n);
    if (n > 2) this.sag(t, this.LIEGT);
  },
  STEHT: ['Schon wieder.', 'Das hat wehgetan. Gut so.', 'Zwanzig Jahre, und keiner trifft richtig.', 'Lass mich kurz etwas zurückstecken.', 'Noch mal? Von mir aus.', 'Ich hatte gehofft, du kannst es.', 'Moment. Der Kiefer.', 'Du warst nah dran. Wirklich.'],
  LIEGT: ['Ich bleibe jetzt liegen. Der Himmel ist schön von hier.', 'Hau ruhig. Es hilft nicht.', 'Kannst du mir die Fliege vom Auge nehmen?', 'Sag meiner Frau, es wird später.', 'Mir ist nicht kalt. Das ist das Schlimme.', 'Tritt nicht auf den Darm. Das ist meiner.', 'Ich zähle die Krähen. Es fehlt nie eine.', 'Geh ruhig. Ich laufe nicht weg.', 'Weißt du noch, wie Schlafen ging?', 'Wenn du einen findest, der es kann, schick ihn her.'],
  sag(a, L) { let s; do s = pick(L); while (L.length > 1 && s === this.zul); this.zul = s; G.say(a, s, 4); },
  auf(a) {
    const erst = !F('w3_erster'); if (erst && (G.fight || G.mode !== 'play' && dist2(a, G.p) < 30)) { a.w3t = G.t + 2; return; } a.w3t = 0; a.loot = null; a.strahl = 0; a.drawn = 0; a.atk = null; a.w3l = 0;
    if (erst) { set('w3_erster'); return this.erster(a); } a.st = 'liegt'; a.lt = 1.6; a.hp = 1;
  },
  steht(a, ruhe) { a.hp = Math.max(1, Math.round(a.hpMax * .5)); a.stun = a.guard = a.open = 0; a.wund = null; if (ruhe) { a.m = { ...a.m, peace: 1 }; a.st = 'idle'; a.act = 'idle'; a.foe = 0; a.aggro = 0; a.w3ruhe = 1; } else { a.st = 'chase'; a.foe = 1; a.cd = 1.4; a.act = 'idle'; if (dist2(a, G.p) < 16) this.sag(a, this.STEHT); } this.ruf('steht', a, a.w3n); },
  liegt(a, dt) { a.lt -= dt; a.act = 'dead'; a.spd = 0; if (a.lt < 1.1 && Math.random() < dt * 12) a.imp = [rnd(-3, 3), rnd(-3, 3), rnd(-2, 2)]; if (a.lt <= 0) { AU.play('cloth', .6); G.burst(a.x, a.y + .3, a.z, 12, [.20, .16, .13], 1.1, { gr: -.3 }); this.steht(a); } a.y = lerp(a.y, World.ground(a.x, a.z, a.y), 1 - Math.exp(-dt * 12)); },
  /* der Allererste entschuldigt sich. Keiner erklärt es, David sagt nur, was er sieht */
  erster(a) {
    const nach = () => { this.steht(a, 1); G.note('w3_weg', `${a.n} war tot. Ich habe es gesehen. Danach ist er aufgestanden und hat sich entschuldigt.`); }; if (dist2(a, G.p) > 18 || Szene.an) return nach(); const p = G.p, y = Math.atan2(p.x - a.x, p.z - a.z);
    if (!this.spiele({ x: a.x, y: a.y, z: a.z, ry: y, zone: G.zone }, function* (s) {
      s.figur(a, { x: 0, z: 0, yaw: 0, act: 'dead' }); s.david({ x: .3, z: 2.7, yaw: Math.PI, act: 'idle' }); s.kamera({ von: [1.7, .8, 2.0], nach: [1.3, .7, 1.6], blick: [0, .3, 0], t: 6 }); yield s.warte(1.6); s.ton('cloth', .5); a.imp = [2, 1, 1]; yield s.warte(1.0); s.ton('snap', .5); a.hp = 1; s.tut(a, 'ground'); yield s.warte(1.5);
      s.kamera({ von: [.9, 1.5, 1.7], nach: [.7, 1.45, 1.5], blick: [0, .8, 0], t: 8 }); yield s.sagt(a, 'Entschuldige. Habe ich dich erschreckt?'); yield s.sagt('held', 'Du warst tot.'); s.tut(a, 'idle'); s.ton('cloth', .5); yield s.warte(.8);
      s.kamera({ von: [-1.0, 1.6, 2.1], nach: [-.8, 1.6, 1.9], blick: [0, 1.4, 0], t: 9 }); yield s.sagt(a, 'Ja. Das geht vorbei.'); yield s.sagt(a, 'Du bist nicht von hier, oder?'); yield s.warte(.5);
    }, nach)) nach();
  },

  /* ---------- David fällt: Er wacht am letzten Ort auf, und jemand war an seinen Taschen ---------- */
  bestohlen() {
    const p = G.p, L = Object.keys(p.inv).filter(k => { const i = IT[k]; return i && p.inv[k] > 0 && 'mphft'.includes(i.t) && (i.v || 0) <= 60 && !/key|^x_|^w3|^ha_/.test(k); }), k = L.length ? pick(L) : null; let was = null;
    if (k) { G.take(k, 1); was = IT[k].n; } else if (p.gold > 0) { const g = Math.min(p.gold, 5 + (p.gold * .02 | 0)); p.gold -= g; was = g + ' Gold'; } if (!was) return null;
    const W = [`Jemand war an deinen Taschen. ${was} fehlt. Er hat dich zugedeckt.`, `${was} fehlt. Im Staub steht „Entschuldigung“, mit dem Finger geschrieben.`, `Es fehlt: ${was}. Dafür liegt da ein Zahn. Es ist nicht deiner.`]; G.flag.w3_dieb = (G.flag.w3_dieb || 0) + 1; UI.dirty = 1; setTimeout(() => UI.toast(W[(G.flag.w3_dieb - 1) % W.length]), GLX.TROCKEN ? 0 : 3200); this.ruf('bestohlen', k || 'gold'); return k || 'gold';
  },

  /* ---------- Feuer und Rauch: nur die nächsten, damit das Bild flüssig bleibt ---------- */
  ort(q) { if (Array.isArray(q)) return { x: q[0], z: q[1], s: q[2] || 1, h: q[3] || 0 }; const h = World.houses[q.haus]; return h ? { x: h.x + (q.x || 0), z: h.z + (q.z || 0), s: q.s || 1, h: q.h ?? 2.8 } : null; },
  brand() {
    const p = G.p, an = this.an() && landVon() === 1, W = an && G.zone === 'world', nah = (L, r, n) => W ? L.map(q => this.ort(q)).filter(Boolean).map(o => (o.d = Math.hypot(o.x - p.x, o.z - p.z), o)).filter(o => o.d < r).sort((a, b) => a.d - b.d).slice(0, n) : [];
    const S = nah(this.feuer, 95, 9), key = o => o.x + ',' + o.z, da = new Map(this.brennt.map(f => [key(f), f])), neu = []; for (const o of S) { const f = da.get(key(o)); if (f) { neu.push(f); da.delete(key(o)); } else { const n = { x: o.x, y: World.height(o.x, o.z) + o.h + .2, z: o.z, s: o.s, w3: 1 }; World.fires.push(n); neu.push(n); } }
    for (const f of da.values()) { const i = World.fires.indexOf(f); if (i >= 0) World.fires.splice(i, 1); } this.brennt = neu; this.saeulen = nah(this.rauch, 330, 6);
  },
  qualm(dt) { const S = this.saeulen; if (!S || !S.length || G.zone !== 'world') return; for (const o of S) { o.t = (o.t ?? rnd(.8)) - dt; if (o.t > 0) continue; o.t = o.d > 150 ? 1.1 : .75; const y = World.height(o.x, o.z) + (o.h || 0), s = o.s; G.part({ x: o.x + rnd(-1, 1) * s, y: y + rnd(0, 1.5), z: o.z + rnd(-1, 1) * s, vx: rnd(.5, 1.1), vy: rnd(2.4, 3.4), vz: rnd(-.3, .3), s: rnd(1.6, 2.4) * s, ds: 1.1 * s, r: .085, g: .068, b: .060, o: .42, life: rnd(9, 12), k: 1, soft: 1 }); } },
  asche(dt) { if (G.zone !== 'world' || (this.aT = (this.aT || 0) - dt) > 0) return; this.aT = .16; const p = G.p, w = rnd(TAU), r = rnd(1.5, 11); G.part({ x: p.x + Math.sin(w) * r, y: p.y + rnd(2.5, 5), z: p.z + Math.cos(w) * r, vx: rnd(.1, .5), vy: rnd(-.55, -.3), vz: rnd(-.2, .2), s: rnd(.018, .04), r: .34, g: .31, b: .29, o: .8, life: 7, k: 1 }); },

  /* ---------- Szenen ---------- */
  spiele(ort, f, ende) { this.frei++; try { return Szene.spiele(ort, f, ende); } finally { this.frei--; } },

  /* ---------- Rastplatz an der Grube: Händler, Schmied, Lehrer und ein Bett ---------- */
  rastplatz() {
    if (this.stellen0) return this.stellen0; const [X, Z] = this.RAST, L = [], p = (x, z) => { const q = this.platz(X + x, Z + z, L); L.push(q); return q; }, S = this.stellen0 = { sarg: p(1.2, 4.6), feuer: p(0, 0), w3_kuni: p(3.4, 1.4), w3_otto: p(-3.6, 1.8), w3_hilm: p(-1.2, -4.0), w3_gesi: p(3.2, -2.8) }; const zu = q => Math.atan2(S.feuer[0] - q[0], S.feuer[1] - q[1]);
    const T = { w3_kuni: 'idle', w3_otto: 'hammer', w3_hilm: 'work', w3_gesi: 'work' }; for (const k in T) { const q = S[k], n = NPC[k]; n.day = n.day0 = [[0, null, q[0], q[1], 'ground', zu(q)], [6, null, q[0], q[1], T[k], zu(q)], [21, null, q[0], q[1], 'ground', zu(q)]]; } this.feuer.push([...S.feuer, .8, .05]); return S;
  },
  sarg() { const S = this.stellen0; if (!S || Mesh.w3_sarg) return; const b = new MB(), h = .5; for (const z of [-.62, .62]) { b.mat(MAT.wood, 0x5a4026).box(0, 0, z, .72, .07, .08); for (const x of [-.3, .3]) b.box(x, 0, z, .07, h - .03, .07); b.box(0, h - .08, z, .72, .07, .08); } const U = [[-.24, -.98], [.24, -.98], [.36, -.42], [.22, 1.0], [-.22, 1.0], [-.36, -.42]]; b.mat(MAT.wood, 0x6d5030).box(0, h, 0, .50, .04, 1.94); for (let i = 0; i < 6; i++) { const a = U[i], c = U[(i + 1) % 6]; b.beam(a[0], h + .19, a[1], c[0], h + .19, c[1], .034, .36); } b.mat(MAT.cloth, 0xb6a68a).box(0, h + .04, .05, .44, .10, 1.7).box(0, h + .13, -.74, .36, .09, .28); b.mat(MAT.cloth, 0x6a4a42).box(0, h + .13, .36, .46, .05, 1.0); Mesh.w3_sarg = b.build(); },

  /* ---------- aus Merkern und Tagebuch wird der Abspann ---------- */
  war(q, re) { const Q = G.quests[q]; return !!(Q && Q.done === 1 && (!re || Q.log.some(s => re.test(s)))); },
};

/* ---------- Abspann: [Bedingung, Satz, wenn wieder gestorben wird, Satz, wenn nichts aufhört]. *Name* steht in Gold. Ohne dritten Satz gilt der erste immer; 0 heißt: dann weglassen ---------- */
Welt3.SAETZE = () => { const w = (q, re) => Welt3.war(q, re), A = G.flag.w3_ende, H = Hallen.N, B = Object.keys(G.flag.ha_blass || {}).filter(k => NPC[k]), L = [
  [1, A === 'david' ? '*Jette* ging als Erste. Sie hatte die Schürze noch um.' : '*Jette* ist in Zimmer drei eingeschlafen. Die Suppe stand noch warm.', '*Jette* ist müde. Sie kocht trotzdem jeden Abend für zwei.'],
  [1, w('lorenz') ? '*Marga* saß zuletzt selbst auf dem Stuhl ihres Bruders. Der Teller war leer gegessen.' : '*Marga* stellte bis zuletzt jeden Abend einen Teller hin. Am letzten Morgen war er leer gegessen.', '*Marga* stellt noch immer jeden Abend einen Teller hin. Er wird jeden Abend kalt.'],
  [1, F('kr_klapper') ? '*Quendel* verschlief seinen eigenen Tod. Die Klapper am Fenster blieb still.' : '*Quendel* verschlief seinen eigenen Tod.', '*Quendel* verkauft eine Nacht Schlaf für einen Finger. Die Schlange reicht bis zum Tor.'],
  [1, F('kl_haengt') || F('ez_haengt') ? '*Hildger* legte den Hammer hin. Unten im Stollen wurde es im selben Moment still.' : '*Hildger* legte den Hammer hin. Er sagte, er höre die Vögel.', '*Hildger* schmiedet Nägel. Keiner fragt mehr, wofür so viele.'],
  [1, w('frost') ? '*Hakon* hat sich in die Sonne gelegt. Er sagte, es sei warm.' : '*Hakon* stand am Pass, bis das Eis ihn losließ.', '*Hakon* steht noch am Pass. Seit es taut, riecht er sich selbst.'],
  [1, w('luchs', /in den Wald gegangen/) ? 'Vor *Aldos* Hütte lag jeden Winter ein Hase. Im letzten Winter lagen zwei da.' : '*Aldo* hat den Bogen an die Wand gehängt. Der Hund liegt darunter.', '*Aldo* jagt nicht mehr. Was er trifft, sieht ihn danach an.'],
  [1, '*Hauptmann Brandt* hat seine Toten doch noch gezählt. Er kam bis zu seinem eigenen Namen.', '*Hauptmann Brandt* lässt jeden Morgen antreten. Es fehlt nie einer.'],
  [1, '*Korm* ging ins Moor, als alle schliefen. Das Moor verrät keinen.', '*Korm* sitzt im Moor und wartet auf jemanden, der es kann.'],
  [1, F('gm_d_taus') ? '*Orlin* starb über seiner Kiste. Von jedem lag etwas darin, auch dein Schnürsenkel.' : '*Orlin* starb über seinem Buch. Die letzte Seite hat er freigelassen.', '*Orlin* vergisst jeden Tag einen Namen. Seinen eigenen hat er schon hinter sich.'],
  [F('br_gut'), '*Nils* ist heute Lehrer. Unten im Brunnen rechnet jemand mit.'],
  [F('br_zu'), 'Der Deckel auf dem Brunnen ist fort. *Nils* sagt, er war es nicht.'],
  [1, '*Berta* liegt neben Grete. Der Bach läuft genau dazwischen.', '*Berta* streitet mit Grete noch immer um den Bach. Er ist längst trocken.'],
  [1, F('pi_segen') ? '*Emmeram* liegt neben seinem Großvater in der Dornenkapelle. Es war noch Platz.' : F('pi_fort') ? '*Emmeram* trug die Asche bis ans Meer. Dort hat er die Hände aufgemacht.' : '*Emmeram* hat seinen Großvater nach Hause gebracht.'],
  [1, '*Jobst* hat den Marktplatz ein letztes Mal vermessen. Diesmal stimmte es.', '*Jobst* zeichnet den Friedhof neu. Die meisten Gräber sind von innen offen.'],
  [F('gb_verrat'), 'Der Spaten von *Liese* steht noch an der alten Mauer. Keiner hat ihn angefasst.'],
  [!F('gb_verrat'), '*Liese* hatte im ersten Winter mehr zu tun als ihr Vater in vierzig Jahren. Sie hat jeden gewaschen.', '*Liese* gräbt keine Gräber mehr zu. Sie hilft den Leuten heraus.'],
  [F('gb_isolde') || F('gb_erpr'), '*Ambros* fand man in einem Grab, das er zweimal verkauft hatte.', '*Ambros* musste jedem, den er verkauft hatte, das Geld zurückgeben. Persönlich.'],
  [1, '*Lutz* hat den letzten Brief selbst ausgetragen. Er war an ihn.', '*Lutz* trägt noch Briefe aus. Seine Zehen hat er in der Posttasche.'],
  [w('fluch', /gestanden/), '*Brock* geht im Frühjahr an die Weide und sagt, was er damals gesagt hat. Es singt keiner mehr.'],
  [w('kiste', /freigelassen/), '*Ragna* hat dem Licht ihrer Schwester nachgesehen, bis es ein Stern war.'],
  [w('schmuggel'), '*Egil* verkaufte zuletzt leere Fässchen. Keiner hat es gemerkt.'],
  [1, '*Meinhard* ließ das Tor von Aschfurt offen stehen und ging hinein.', '*Meinhard* hütet das Tor von Aschfurt. Dahinter steht kein Haus mehr.'],
  [F('mu_frei'), '*Arno* mahlt wieder vorwärts. Abends stellt er zwei Becher hin.'],
  [w('schach'), '*Gernot* hat die letzte Partie gewonnen. Er wusste, dass man ihn ließ, und bedankte sich.'],
  [1, w('riese', /achtes Rad/) ? '*Humbold* ist am Meer angekommen. Der Wagen war ihm zu klein, er hat ihn getragen.' : 'Auf der Wiese steht noch der Wagen von *Humbold*. Sieben Räder. In einem wohnt ein Igel.'],
  [w('hirsch', /Der Hirsch lebt/), '*Runolf* sieht den weißen Hirsch jeden Herbst. Er zählt es nicht als Jagd.'],
  [1, F('li_weg') ? 'Im Leuchtturm brennt wieder Licht. Niemand hat *Lotte* die Treppe hinaufgehen sehen.' : '*Lotte* ließ das Licht brennen, bis ihr Sohn es gesehen hat.', F('li_weg') ? 'Im Leuchtturm brennt wieder Licht. Niemand hat *Lotte* die Treppe hinaufgehen sehen.' : '*Lotte* lässt das Licht brennen. Das Schiff liegt seit Jahren vor dem Riff und kommt nicht an.'],
  [1, F('pi2_weg') ? 'Der alte *Piet* schlief zuletzt wieder in seiner Wand. Das Haus gehörte da schon dem Regen.' : 'Der alte *Piet* hustet nicht mehr. Den Käufern fehlt es.', 'Der alte *Piet* hustet noch in der Wand. Das Haus darum ist abgebrannt.'],
  [F('th_haft'), '*Theodor* hat auf der Kerkerinsel vierhundert Freilassungen unterschrieben. Seine eigene kam zuletzt.'],
  [1, '*Selene* hat das Kolleg abgeschlossen und den Schlüssel ins Hafenbecken geworfen.', '*Selene* schreibt auf, wer noch da ist. Es sind alle.'],
  [1, '*Berengar* trank zum Schluss aus dem hölzernen Kelch. Er hat Brot dazu verteilt.', '*Berengar* betet nicht mehr um das ewige Leben.'],
  [w('mag2', /Selene lässt ihn/), '*Quint* ist ausgebrannt. Im Hafenviertel blieb das Wasser noch drei Tage warm.', '*Quint* brennt noch. Er sagt, es tut nur beim Einatmen weh.'],
  [1, F('zw_w') || w('zwilling', /wieder zu Hause/) ? '*Käthe* backt mittwochs zwei Roggenbrote. Henning zahlt den vollen Preis.' : '*Käthe* backt mittwochs ein Roggenbrot zu viel. Abends ist es fort.'],
  [F('he_frei'), '*Rupert* hat seine Tochter gefunden. Sie hat ihm die Tür aufgemacht. Mehr wollte er nicht.'],
  [F('te_auf') || F('te_still'), '*Frau Holm* hat ihre zweite Beerdigung verpasst. Sie saß beim Tee.', '*Frau Holm* wartet auf ihre zweite Beerdigung. Der Tee ist kalt.'],
  [F('st_weg'), 'Am Tisch von *Kapitän Ahrens* stehen sechs Stühle. Keiner rückt sie mehr zurecht.'],
  [F('st_sitz'), '*Kapitän Ahrens* sitzt an seinem Tisch. Das zweite Glas ist immer eingeschenkt.'],
  [w('fs_zimmer'), '*Adelheid* hat jetzt eine Tür. Sie lässt sie offen stehen, auch nachts.'],
  [w('hk_bank', /begräbt die acht/), '*Clemens* hat acht Steine gesetzt. Für dich hat er einen freigelassen.'],
  [w('hk_bank', /weggeschickt/), '*Clemens* schickt jedes Jahr ein Stück Holz. Es ist keine Kerbe darin.'],
  [w('hu_antwort', /behalten/) || w('hu_hals'), A === 'david' ? '*Der graue Hund* hat sich auf deine Füße gelegt. Er hatte wieder recht.' : '*Der graue Hund* geht noch immer links.'],
  [w('we_bitte', /gesund/) && !w('we_bitte', /weiß nicht mehr/), '*Marit* hat Ludger um einen Tag überlebt. Sie hatten darauf gewettet.', '*Marit* und Ludger wetten nicht mehr. Es gewinnt ja keiner.'],
  [w('bv_tot'), '*Säumig* hat den letzten Brief gebracht. Er war leer. Du hast ihn trotzdem gelesen.'],
  [F('gm_a_sagt'), '*Pankraz* kocht wieder. Vor dem Essen sagt er den Namen Adalbert.'],
  [F('gp_m_name'), '*Gundolf* zählt in Brackhafen Säcke. Es fehlt nie einer.'],
  [w('gs_lauf'), '*Lütt* ist Bote geworden. Er rennt noch immer, als käme einer hinterher.'],
  [w('gs_strick', /Eike aus dem|gegen Eike/), '*Stine* strickt nur noch Socken. Es läuft niemand mehr danach ins Moor.'],
  ...B.slice(0, 2).map((k, i) => [1, i ? `*${NPC[k].n}* hat dir Blut gegeben und nie gefragt, wofür.` : `*${NPC[k].n}* hat am Tor für dich geblutet. Die Narbe tat nur bei Regen weh.`]),
  ...[['Tilo', 'schläft. Jemand singt ihm das Lied, das er vergessen hatte.', 'hat die Augen zu. Nach all den Jahren am Tor.'], ['Aurelie', 'hat ihr Gesicht wieder. Es ist älter geworden, und sie mag es.', 'hat ein Grab ohne Bild. Das Gesicht hast du nie jemandem gezeigt.'], ['Falk', 'wirft wieder einen Schatten. Er geht ihm noch aus dem Weg.', 'liegt still. Sein Schatten läuft allein durch den Wald und sucht die Füße.'], ['König Harlan', 'hat wieder ein Herz. Es hat ihm alles auf einmal gezeigt.', 'hat einen leeren Thron hinterlassen. Er ist noch warm.'], ['Valerian', 'hat seine Stimme wieder. Er hat nur einmal gesungen, sehr leise.', 'schweigt. Die Kehlen in seinem Chor singen ohne ihn weiter.'], ['Violenta', 'blutet, wenn sie sich schneidet. Sie hat darüber gelacht.', 'liegt unter dem Moor. Dort wächst jetzt Klee.'], ['Enno', 'atmet. Die ersten drei Tage hat er nichts anderes getan.', 'fehlt am Stieg. Der Wind dort klingt, als hole jemand Luft.'], ['Barnabas', 'hat seine Hände wieder. Er hat als Erstes eine Tür gebaut.', 'ist fort. Seine Hände bauen eine Treppe, keiner weiß, wohin.'], ['Leander', 'weiß wieder alles. Er hat jeden Namen laut gelesen, auch deinen.', 'hat ein Archiv hinterlassen, in dem es Seiten schneit.'], ['Der Namenlose', 'hat einen Namen. Er sagt ihn keinem, so gern hat er ihn.', 'bekam einen Stein. Es steht nichts darauf.']].map(([n, g, t], i) => [Hallen.fertig(i + 1) && [Hallen.fertig(i + 1), 'h'], `*${n}* ${Hallen.fertig(i + 1) === 'g' ? g : t}`]).filter(q => q[0]).slice(0, 5),
  [1, '*Wendel* flickt Kessel am Pass. Für den ersten nimmt er noch immer nichts.'],
  [1, F('nessa') ? '*Nessa* hat alle Münzen zurückgegeben. An deiner klebte noch ihr Daumen.' : '*Nessa* saß am Tor, bis das Tor weg war.'],
  [F('ker_raus'), '*Kilian* gab dir zum Abschied die Hand. Der Ring fehlte dir erst am Abend.'],
  [1, F('ch_brand') ? 'An *Valentin* erinnert sich keiner. Das Buch fehlt ja.' : '*Valentin* schrieb den letzten Satz und legte die Feder hin. Der Satz war kurz.', F('ch_brand') ? 0 : '*Valentin* schreibt jeden Abend denselben Satz: Niemand ist gestorben.'],
  [1, { david: '*David* sagt jedem seinen Namen. Dann hält er die Hand hin.', freund: '*David* wohnt in Zimmer drei. Er schläft bis mittags.', feind: '*David* schläft mit dem Schwert unter dem Kissen.', niemand: '*David* sitzt auf der Bank. Er hat Zeit.' }[A] || '*David* geht weiter.', { niemand: '*David* sitzt auf der Bank. Er hat Zeit.' }[A]],
]; const nie = A === 'niemand', M = L.filter(q => q[0]).map(q => [q[0] === 1, nie && q[2] !== undefined ? q[2] : q[1]]).filter(q => q[1]); while (M.length > 40) { let i = -1; for (let j = 0; j < M.length; j++) if (!M[j][0]) i = j; M.splice(i < 0 ? M.length - 2 : i, 1); } return M.map(q => q[1]); };

/* ---------- Die vier Enden: Schlussbild, Abspann, dann weiterspielen oder Titelbild ---------- */
Object.assign(Welt3, {
  ENDE: { david: ['Er kommt selbst', 'Es wird wieder gestorben. Er kommt zu jedem einzeln, und er setzt sich vorher hin.'], freund: ['Der Platz ist besetzt', '{wer} sitzt jetzt dort und fragt jeden nach seinem Namen. Auch dich.'], feind: ['Einer musste', '{wer} sitzt jetzt dort. Es wird wieder gestorben. Gerecht ist es nicht.'], niemand: ['Die Bank vor dem Wagen', 'Der Stuhl bleibt leer. Zwei sitzen auf einer Bank, hinter ihnen brennt der Horizont, und nichts hört auf.'] },
  ende(art, wer = '') {
    const E = this.ENDE[art]; if (!E || !this.an() || this.laeuft) return false; const n = NPC[wer] ? NPC[wer].n : wer || 'Einer von ihnen', satz = E[1].replace('{wer}', n); G.flag.w3_ende = art; G.flag.w3_sitzt = wer; { const q = G.quests.w3_weg; if (q && !q.done) { q.done = 1; q.log.push(satz); } } this.laeuft = 1; this.ruf('ende', art, wer); const L = this.SAETZE(); this.letzte = { art, wer, satz, L };
    if (GLX.TROCKEN) { this.laeuft = 0; return true; } G.mode = 'cut'; show('hud', 0); UI.clr(); if (Szene.an) Szene.weg(); this.schau(art, E[0], satz, () => this.abspann(L, () => this.wahl(art))); return true;
  },
  stil() { if (document.getElementById('w3st')) return; const s = document.createElement('style'); s.id = 'w3st'; s.textContent = '#w3e{position:fixed;inset:0;z-index:75;background:#120c09;color:#e9dfc8;font-family:Alegreya,Georgia,serif;overflow:hidden;opacity:0;transition:opacity 1.4s linear}#w3e.da{opacity:1}#w3e .bi{position:absolute;inset:0;background:linear-gradient(#5a2a1c,#b0603a 46%,#3a2018 47%,#1b110d);background-size:cover;background-position:center}#w3e .bi i{position:absolute;inset:0;background:linear-gradient(transparent 52%,rgba(12,8,6,.88))}#w3e .un{position:absolute;left:10%;right:10%;bottom:max(7%,env(safe-area-inset-bottom));text-align:center;text-shadow:0 1px 4px #000}#w3e h1{font-weight:500;font-size:clamp(24px,5.2vh,42px);margin:0 0 .35em;color:#e6bd72}#w3e p{font-size:clamp(16px,2.6vh + 5px,24px);line-height:1.4;margin:0 auto;max-width:34em}#w3e .ro{position:absolute;left:8%;right:8%;top:100%;text-align:center;will-change:transform}#w3e .ro p{margin:0 auto 2.1em}#w3e b{font-weight:500;color:#e0b060}#w3e .zu{position:absolute;top:max(10px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));padding:10px 16px;font:inherit;font-size:15px;color:#c9bda5;background:rgba(0,0,0,.4);border:0;border-radius:3px;opacity:0;transition:opacity .3s}#w3e .zu.zg{opacity:1}#w3e .kn{display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:1.2em}#w3e .kn button{font:inherit;font-size:clamp(16px,2.6vh,20px);color:#efe4cc;background:rgba(40,26,18,.86);border:1px solid #8a6a3c;border-radius:4px;padding:12px 26px;min-width:min(78%,340px);min-height:44px}'; document.head.appendChild(s); },
  tafel(html) { this.stil(); let e = document.getElementById('w3e'); if (!e) { e = document.createElement('div'); e.id = 'w3e'; document.body.appendChild(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('da'))); } e.innerHTML = html; e.onclick = null; return e; },
  weg() { const e = document.getElementById('w3e'); if (e) e.remove(); this.laeuft = 0; },
  musik(n) { try { if (window.MUS && MUS.an && AU.c) { MUS.laut('r', 0, 1); MUS.an('gi', n, 1.2, 1.2); } } catch (e) { } },
  bildHtml: art => `<div class="bi" style="background-image:url(texturen/w3_${art}.webp),linear-gradient(#5a2a1c,#b0603a 46%,#3a2018 47%,#1b110d)"><i></i></div>`,
  schau(art, titel, satz, dann) { this.musik('fernweh'); const e = this.tafel(this.bildHtml(art) + `<div class="un"><h1>${titel}</h1><p>${esc(satz)}</p></div>`); let t = 0; const los = () => { if (t) return; t = 1; clearTimeout(z); dann(); }, z = setTimeout(los, 11000); setTimeout(() => { e.onclick = los; }, 1800); try { VO.say('erz', null, satz); } catch (q) { } },
  abspann(L, dann) {
    const e = this.tafel(`<div class="ro"><h1>Hades</h1><p>Was aus ihnen wurde</p>${L.map(s => `<p>${esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>')}</p>`).join('')}<h1>Danke, dass du gegangen bist.</h1></div><button class="zu">Überspringen</button>`), r = e.querySelector('.ro'), k = e.querySelector('.zu'); let t0 = 0, aus = 0, w = 0; const H = innerHeight, weit = H + r.offsetHeight, v = Math.max(26, H / 15), fertig = () => { if (aus) return; aus = 1; clearTimeout(w); dann(); };
    const bild = t => { if (aus) return; t0 = t0 || t; const y = (t - t0) / 1000 * v; r.style.transform = `translate3d(0,${-y}px,0)`; if (y > weit) return fertig(); requestAnimationFrame(bild); }; requestAnimationFrame(bild); e.onclick = q => { if (q.target === k && k.classList.contains('zg')) return fertig(); k.classList.add('zg'); clearTimeout(w); w = setTimeout(() => k.classList.remove('zg'), 3500); };
  },
  wahl(art) {
    const da = !!Stand.holen('w3wahl'), e = this.tafel(this.bildHtml(art) + `<div class="un"><h1>${this.ENDE[art][0]}</h1><div class="kn"><button data-w="w">Weiterspielen (${da ? 'Du stehst wieder vor dem leeren Stuhl' : 'Du bleibst, wo du bist'})</button><button data-w="t">Zum Titelbild</button></div></div>`);
    e.onclick = q => { const b = q.target.closest('[data-w]'); if (!b) return; AU.play('ui'); this.weg(); if (b.dataset.w === 't') return titleScreen(); if (da) Stand.laden('w3wahl'); show('hud'); G.mode = 'play'; G.cam.snap = 1; };
  },
});

/* ---------- Tagebuch, Gegner, Leute ---------- */
Object.assign(QUEST, { w3_weg: { n: 'Zwanzig Jahre', main: 1 } }); QI.w3_weg = [0, 31, 'Die Grube', null]; if (typeof QR === 'object') QR.w3_weg = 4;
Object.assign(MON, { w3_pluend: { ...MON.pluenderer, n: 'Plünderer', w3: 1 }, w3_pein: { ...MON.kultist, n: 'Peiniger', w3: 1 }, w3_vamp: { ...MON.wegelagerer, n: 'Becherträger', w3: 1 } });
/* David kann noch sterben. Alle anderen nicht mehr, und sie beneiden ihn */
Welt3.RUFE = { droh: ['Der blutet richtig! Seht euch das an!', 'Du kannst noch sterben? Zeig mal!', 'Gib mir deine Stiefel. Meine Füße sind ab.', 'Halt still, ich will sehen, wie es geht!', 'Zwanzig Jahre warte ich auf so einen!'], viele: ['Langsam! Wir haben alle was davon!', 'Nicht gleich kaputt machen!', 'Von hinten! Da sieht man es am besten!'], gnade: ['Mach weiter. Bitte. Vielleicht klappt es.', 'Fester! Du hast ja noch Kraft!', 'Nicht aufhören. Ich war fast weg.'], dank: ['Schade. Trotzdem danke.', 'Du warst nah dran.'], verrat: ['Hab ich dir doch gesagt: Es geht nicht!', 'Und jetzt du!'] };
Object.assign(NPC, {
  w3_kuni: { n: 'Sargmacher Kunibert', w3: 1, hp: 160, at: 20, look: LK({ skin: SKIN[1], hair: 0x8a8578, beard: 0x8a8578, top: 0x4a4038, sleeve: 0x8d8068, pants: 0x3a332c, belt: 0x5a4028 }), day: [[0, null, -186, 168, 'idle', 0]], bark: ['Eiche. Hält länger als du. Früher hielt sie länger als jeder.', 'Einmal Probeliegen kostet nichts.'],
    hi: ['Du schwitzt ja.', '>Ist das selten?', 'Ich habe seit Jahren keinen mehr schwitzen sehen. Komm näher. Willst du einen Sarg?'],
    top: [t('Zeig mir, was du hast.', ['>Zeig mir, was du hast.'], { id: 'shop', k: 1, shop: 1 }), t('Wozu Särge, wenn keiner stirbt?', ['>Wozu Särge, wenn keiner stirbt?', 'Zum Hinlegen. Die Leute wollen wenigstens so tun.', 'Der da ist frei. Der Vorbesitzer ist wieder aufgestanden und hat reklamiert.'], { id: 'sarg' }), t('Was ist hier passiert?', ['>Was ist hier passiert?', 'Einer hat gewonnen.', '>Wer?', 'Weiß keiner. Irgendein Bote. Ich würde ihm gern die Hand geben. Und sie dann behalten.'], { id: 'was' })],
    shop: { gold: 4000, it: { heil2: 16, mana2: 16, pfeil: 220, flink: 4, brot: 8, eintopf: 4, dietrich: 10, r_heil: 4, r_schlag: 3 } } },
  w3_otto: { n: 'Nagelschmied Ottokar', w3: 1, hp: 220, at: 40, look: LK({ skin: SKIN[2], hair: 0x3a2c22, beard: 0x3a2c22, top: 0x5a4a3c, cuir: 0x4a3524, pants: 0x3a322a, belt: 0x4a3524 }), day: [[0, null, -186, 168, 'hammer', 0]], bark: ['Regen. Ich spüre es im Nagel.', 'Halt mal fest. Nein, den Finger, nicht das Eisen.'],
    hi: ['Schau nicht so auf den Nagel.', '>Tut er weh?', 'Nur bei Regen. Zieh ihn nicht raus. Der hält mir den Deckel zu.'],
    top: [t('Hast du Stahl?', ['>Hast du Stahl?'], { id: 'shop', k: 1, shop: 1 }), t('Zeig mir dein Handwerk.', ['>Zeig mir dein Handwerk.', 'Schlag, bis es singt. Und lass die Daumen dran, die wachsen nicht nach.'], { id: 'teach', k: 1, teach: ['smith', 'smith2'], lim: {} }), t('Wie lange hämmerst du schon?', ['>Wie lange hämmerst du schon?', 'Seit der Nacht, in der es aufgehört hat. Ich hatte ein Hufeisen im Feuer. Der Gaul steht noch da hinten.', '>Welcher Gaul?', 'Der halbe.'], { id: 'gaul' })],
    shop: { gold: 2400, it: { stahl: 10, erz: 6, pfeil: 160 } } },
  w3_hilm: { n: 'Fechtmeister Hilmar', w3: 1, hp: 420, at: 90, look: LK({ skin: SKIN[0], hair: 0x9a8f80, beard: 0x9a8f80, top: 0x3c4450, cuir: 0x55432f, pants: 0x2e2c2a, belt: 0x5a4028 }), day: [[0, null, -186, 168, 'work', 0]], bark: ['Noch mal. Von vorn. Wir haben ja Zeit.', 'Der rechte ist heute wieder besser als ich.'],
    hi: ['Mein rechter Arm liegt da drüben im Gras. Er übt noch.', '>Stört dich das nicht?', 'Er war immer der Fleißigere von uns.'],
    top: [t('Bring mir etwas bei.', ['>Bring mir etwas bei.', 'Zeig mir erst, wie du stehst. Ja. So stand ich auch, als ich noch zwei hatte.'], { id: 'teach', k: 1, teach: ['str', 'dex', 'mel', 'zwei', 'bow', 'ausd', 'ripo', 'wucht', 'zaeh', 'todes', 'scharf', 'akro'], lim: { str: 200, dex: 180, mel: 100, zwei: 100, bow: 100 } }), t('Wie kämpft man gegen einen, der nicht stirbt?', ['>Wie kämpft man gegen einen, der nicht stirbt?', 'Man legt ihn dreimal hin. Danach hat er meistens keine Lust mehr.', 'Und bleib nicht stehen. Wer stehen bleibt, kämpft ewig.'], { id: 'wie' })] },
  w3_gesi: { n: 'Schwester Gesine', w3: 1, hp: 140, at: 16, look: LK({ fem: 1, skin: SKIN[1], hair: 0x6a6058, hairS: 'bun', top: 0x7a7264, skirt: 'robe', skirtC: 0x6a6256, sleeve: 0xb0a488, belt: 0x5a4a38 }), day: [[0, null, -186, 168, 'work', 0]], bark: ['Halt still. Das ist nur der Rest.', 'Ich habe seit neun Jahren niemanden verloren. Das ist kein Lob.'],
    hi: ['Zeig her. Ach. Bei dir wächst es ja noch zu.', '>Und bei den anderen?', 'Die anderen halten nur.'],
    top: [t('Lehr mich zaubern und brauen.', ['>Lehr mich zaubern und brauen.', 'Beides fängt mit Geduld an. Davon haben wir hier genug.'], { id: 'teach', k: 1, teach: ['mpMax', 'sparsam', 'c1', 'c2', 'c3', 'alch', 'alch2'], lim: { mpMax: 380 } }), t('Kannst du mich verbinden?', ['>Kannst du mich verbinden?', 'Setz dich. Endlich mal einer, bei dem es etwas nützt.'], { id: 'heil', k: 1, f: () => { const p = G.p; p.hp = p.hpMax; UI.dirty = 1; AU.play('heal'); } }), t('Wohin bringst du die Verletzten?', ['>Wohin bringst du die Verletzten?', 'Nirgendwohin. Sie gehen ja nicht weg.', '>Und wo liegen sie?', 'Weiter unten an der Straße stehen Zelte. Ich war neun Jahre dort. Dann habe ich angefangen, die Leute zu sortieren. Da bin ich gegangen.'], { id: 'zelte' })] },
});
for (const k in NPC) if (NPC[k].w3 && !NPC[k].off) NPC[k].off = () => !Welt3.an();

/* ---------- Die alte Welt ruht: Leute, Gegner, Aufträge, Szenen, Verliese ---------- */
for (const k in NPC) { const n = NPC[k]; if (n.w3 || !n.off) continue; const d = Object.getOwnPropertyDescriptor(n, 'off'); if (!d || !d.writable) continue; const o = n.off; n.off = () => (Welt3.an() && !Welt3.leute.has(k)) || !!o(); }
for (const q of QSPAWN) if (!Welt3.meins(q[0])) { const c = q[7]; q[7] = () => !Welt3.an() && (c ? c() : 1); }
{ const s0 = G.spawnChapter; G.spawnChapter = n => { if (!Welt3.an()) s0(n); }; }
{ const s0 = Stufen.soll; Stufen.soll = function (m, x, z, zone) { if (!Welt3.an() || !m || m.peace || m.tame) return s0.call(this, m, x, z, zone); return 31 + Math.abs(Math.round(x * 7 + z * 3)) % 3 + (m.boss ? 1 : 0); }; }
{ const ok = k => !Welt3.an() || Welt3.meins(k) || Welt3.auftraege.has(k); for (const f of ['quest', 'note', 'done']) { const q0 = G[f]; G[f] = function (k, ...a) { if (ok(k)) return q0.call(G, k, ...a); }; } }
{ const s0 = Szene.spiele; Szene.spiele = function (ort, f, ende) { return Welt3.an() && !Welt3.frei && !(ort && ort.w3) ? 0 : s0.call(this, ort, f, ende); }; }
Welt3.szene = function (ort, f, ende) { this.frei++; try { return Linien.szene(ort, f, ende); } finally { this.frei--; } };
Welt3.offen = zone => zone === 'world' || Welt3.meins(zone) || Welt3.verliese.has(zone);
{ const zu = () => { AU.play('locked'); UI.toast(['Der Eingang ist verschüttet. Dahinter klopft noch jemand.', 'Steine bis unter die Decke. Eine Hand schaut heraus. Sie winkt.', 'Hier geht es nicht mehr hinein. Von innen ruft einer, man soll ihn liegen lassen.'][Welt3.zuN = ((Welt3.zuN ?? -1) + 1) % 3]); }, g0 = G.goto, d0 = G.durch; G.goto = (zone, von) => Welt3.an() && !Welt3.offen(zone) ? zu() : g0(zone, von); G.durch = (zone, ...a) => Welt3.an() && !Welt3.offen(zone) ? zu() : d0(zone, ...a); }
{ const f0 = Beute.fallen; Beute.fallen = t => { const r = f0.call(Beute, t); Welt3.gefallen(t); return r; }; }
{ const l0 = liegen; liegen = (a, dt) => a.w3n && Welt3.an() ? Welt3.liegt(a, dt) : l0(a, dt); }
{ const e0 = G.erwachen; G.erwachen = () => { e0(); if (Welt3.an()) Welt3.bestohlen(); }; }

/* ---------- Himmel: rostrot, hell genug, auch nachts nie schwarz ---------- */
Welt3.himmel = function (o) { const j = this.himmelK, n = o.nightK || 0, k = 1 - n * .45; o.zen = j.zen.map(v => v * k); o.hor = j.hor.map(v => v * (1 - n * .35)); if (!n) o.sunCol = j.sonne.map((v, i) => v * (.35 + .65 * clamp((o.sunCol ? Math.max(...o.sunCol) : 1), 0, 1)) + (i ? 0 : .05)); o.ambU = o.zen.map((v, i) => .17 + v * .42 + o.hor[i] * .16); o.ambD = o.hor.map(v => .07 + v * .15); o.fog = Math.max(o.fog || 0, j.fog); o.lut = ['dusk', 'day', .35]; return o; };
{ const s0 = skyAt; skyAt = function () { const o = s0(); return Welt3.an() && G.zone === 'world' && landVon() === 1 ? Welt3.himmel(o) : o; }; }

/* ---------- Eigene Spielstände ---------- */
{ const X = ['welt3', 'w3wahl'], da = () => X.filter(k => Stand.holen(k)), N = Object.getOwnPropertyDescriptor(Stand, 'N'), n0 = N && N.get ? N.get : () => N ? N.value : 10, p0 = Stand.plaetze, s0 = Stand.speichern; Object.defineProperty(Stand, 'N', { configurable: true, get() { return n0.call(Stand) + da().length; } }); Stand.plaetze = function () { return [...p0.call(this), ...da()]; }; Stand.speichern = function (k) { return X.includes(k) && !this.w3an ? 'Dieser Spielstand bleibt, wie er ist' : s0.call(this, k); }; }

/* ---------- Einhängen ---------- */
Content.dinge.push(['w3_sarg', 'Im Sarg schlafen', -184, 172, 2.0, () => Welt3.an(), () => G.sleepTo(7)]);
{ const b0 = buildThings; buildThings = () => { const an = Welt3.an(); if (an) { const S = Welt3.rastplatz(), d = Content.dinge.find(q => q[0] === 'w3_sarg'); [d[2], d[3]] = S.sarg; } b0(); if (an) G.things = G.things.filter(t => !t.con || Welt3.meins(t.con) || Welt3.dinge.has(t.con)); }; }
Welt3.zuhoeren = a => G.things.push({ con: 'w3_liegt', x: a.x, y: a.y + .5, z: a.z, r: 1.9, zone: a.zone, l: () => 'Zuhören: ' + a.n, ok: () => a.w3l && a.st === 'dead' && !(a.loot && Object.keys(a.loot).length), f: () => Welt3.sag(a, Welt3.LIEGT) });
Welt3.wenn.gefallen.push((a, n) => { if (n > 2) Welt3.zuhoeren(a); });
{ const K0 = {}; for (const k in Welt3.RUFE) K0[k] = KRUF[k]; const p0 = populate; populate = () => { const W = Welt3, an = W.an(); W.saeulen = []; W.laeuft = 0; for (const k in W.RUFE) KRUF[k] = an ? W.RUFE[k] : K0[k]; if (an) W.rastplatz(); p0(); if (an) { W.stellen(); W.fegen(); G.settle(true); for (const a of G.actors) if (a.w3l) W.zuhoeren(a); if (W.sargC) W.sargC.off = false; else { const [x, z] = W.stellen0.sarg, y = World.height(x, z); World.add(W.sargC = { x, z, hx: .4, hz: 1, c: 1, s: 0, y0: y - .5, y1: y + .8, top: 1 }); } } else if (W.sargC) W.sargC.off = true; W.brand(); }; }
{ const t0 = Content.tick; let u = 0; Content.tick = dt => { t0(dt); const W = Welt3; if (!G.p || !G.npc) return; if (!W.an()) { if (W.brennt.length) W.brand(); return; } if (G.mode === 'title') return; W.fegen(); W.qualm(dt); W.asche(dt); if ((u -= dt) > 0) return; u = .8; W.brand(); for (const a of [...G.actors]) { if (a.w3t && G.t >= a.w3t && a.st === 'dead' && !a.w3l) W.auf(a); else if (a.w3l && a.st === 'dead' && a.zone === G.zone && dist2(a, G.p) < 5.5 && Math.random() < .07) W.sag(a, W.LIEGT); } }; }
{ const z0 = Content.zeichnen, m = A.id(); Content.zeichnen = (...a) => { z0 && z0(...a); const W = Welt3; if (!W.an() || G.zone !== 'world' || !W.stellen0 || GLX.TROCKEN) return; const [x, z] = W.stellen0.sarg; if (Math.hypot(x - G.cam.x, z - G.cam.z) > 90) return; W.sarg(); A.reset(m); A.tr(m, x, World.height(x, z), z); GLX.put(Mesh.w3_sarg, m); }; }
