'use strict';
/* Tempowächter: hält das Spiel flüssig, ohne dass man es sieht. Lädt nach ui.js und ersetzt dort pace().
   D = Dichte (0 alles da, 1 sparsam: Gras und Weitsicht, Feinheit ferner Leute, Filter schräger Flächen, zweites Fackellicht, Teilchen, Fell), A = Auflösung (0,70 bis 1, stufenlos, ohne neue Speicherflächen).
   Reihenfolge: erst D bis 0,6, das sieht niemand. Dann A bis 0,80. Dann der Rest von D, zuletzt A bis 0,70. Im Gespräch bleibt A über 0,92, damit Gesichter scharf sind. Verdeckung und Schatten unter den Füßen sinken nie.
   Gemessen wird dreierlei: Abstand der Bilder, Rechenzeit des Spiels, Zeit der Grafikkarte (ein Zaun nach jedem sechsten Bild). Zu langsam: nach drei verpassten Bildern sofort herunter.
   Wieder hinauf erst nach ruhigen Sekunden in kleinen Schritten, in umgekehrter Reihenfolge; ging ein Schritt schief, bleibt er eine Weile gesperrt und die Pause verdoppelt sich. Vor Kämpfen gegen viele wird vorher Luft geschaffen. */
const TEMPO = {
  A: .9, D: .2, js: 5, gpu: 0, n: 0, m: 0, su: 0, hak: 0, ruhe: 0, wart: 1.6, sperre: 0, letzt: null, druck: 0, dz: 0, blind: 0, dreissig: 0, ab: null, Q: {}, W: [], log: [], gn: 0, fz: 0, fg: 0, aus: () => G.opt.tw === 0,
  /* Auflösung und Dichte, wie sie gerade gelten, samt Vorsorge für Gruppen */
  get aNun() { return this.aus() ? .9 : Math.round(Math.max(G.mode === 'talk' ? .92 : .7, Math.min(this.A, 1 - .10 * this.druck)) * 50) / 50; }, get dNun() { return this.aus() ? 0 : Math.max(this.D, this.druck * .6); },
  /* Güte für dieses Bild: Kopie der gewählten Stufe mit den feinen Abzügen */
  guete(L) {
    const q = Object.assign(this.Q, L), d = this.dNun; q.gr = L.gr * (1 - .42 * d); q.f = L.f * (1 - .26 * d); q.tree = L.tree * (1 - .45 * d); q.li = Math.max(2, L.li - Math.round(d * 2.4)); q.fur = L.fur ? Math.max(3, Math.round(L.fur * (1 - .55 * d))) : 0; q.sh = L.sh + (d > .55 ? 1 : 0); q.teile = Math.round(1400 * (1 - .6 * d)); q.leute = 13 - 5 * d; q.schraeg = L.li < 4 ? 2 : d < .3 ? 8 : d < .8 ? 4 : 2; 
    LICHT.zahl = L.li < 4 ? 0 : d > .5 ? 1 : 2; LICHT.takt = d > .35 ? 2 : 1; return q;
  },
  /* einmal je Bild aus der Schleife, raw in Sekunden */
  takt(raw) {
    const T = (this.dreissig ? 1 / 30 : FPS.tgt) * 1000, r = raw * 1000; FPS.a = lerp(FPS.a, Math.min(raw, FPS.tgt * 2.5), .07); if (!this.g0 && G.mode === 'play' && performance.now() > 9000) { this.g0 = 1; this.grenzen(); this.felder(); } if (this.aus() || !G.p) return; if (r > T * 4.5) { if (++this.hak < 4) return; } else this.hak = 0; /* einzelne Haken beim Nachladen sagen nichts über die Bildlast */
    this.js += ((loop.ms || 5) - this.js) * .12; this.vorsorge(raw); if (this.blind > 0) { this.blind--; return; } this.n++; this.su += Math.min(r, T * 3); if (r > T * 1.42) this.m++;
    if (this.m >= 3 || this.n >= 15) this.urteil(T);
  },
  urteil(T) {
    const mit = this.su / this.n, m = this.m, n = this.n, jetzt = performance.now() / 1000; this.n = this.m = this.su = 0;
    /* Zeigt das Gerät nur dreißig Bilder (Stromsparmodus), bringt weniger Grafik nichts */
    if (this.dreissig) { if (mit < 26) this.dreissig = 0; else if (mit < 36) return; }
    if (m >= 3) {
      if (!this.ab) { this.ab = { A: this.A, D: this.D, mit, t: jetzt }; this.gn = 0; } const e = clamp(mit / T - 1, .05, 1), cpu = this.js > T * .52; if (this.letzt && jetzt - this.letzt.t < 3.5) { this.sperre = { A: this.letzt.A, D: this.letzt.D, bis: jetzt + this.wart * 12 }; this.wart = Math.min(45, this.wart * 2); this.letzt = null; }
      /* erst das Unsichtbare; bei grobem Rückstand gleich beides */ const v = .08 + .30 * e; if (cpu) { if (this.D < 1) this.D = Math.min(1, this.D + v); else this.A = Math.max(.7, this.A - .03); }
      else if (this.D < .6) { this.D = Math.min(.6, this.D + v); if (e > .3) this.A = Math.max(.8, this.A - .10 * e); } else if (this.A > .8) this.A = Math.max(.8, this.A - .03 - .10 * e); else if (this.D < 1) this.D = Math.min(1, this.D + v); else this.A = Math.max(.7, this.A - .03);
      this.ruhe = jetzt; this.blind = 5; this.merk('herunter', mit);
      /* erst glauben, wenn vier Senkungen nichts gebracht haben und die Karte nachweislich früh fertig ist */ this.ab.z = (this.ab.z || 0) + (mit > 30 && mit < 36 ? 1 : -9); if (this.ab.z >= 4 && (this.gn > 5 && this.gpu < 11.5 && this.js < 10.5 || this.A <= .72 && this.D >= .95)) { this.dreissig = 1; this.A = this.ab.A; this.D = this.ab.D; this.ab = null; if (!FPS.sp && this.js < 11) { FPS.sp = 1; UI.toast('Dein iPhone zeigt gerade nur 30 Bilder. Ist der Stromsparmodus an?'); } } return;
    }
    if (m >= 2) { this.ruhe = Math.max(this.ruhe, jetzt - this.wart * .5); return; } this.ab = null; if (this.sperre && jetzt > this.sperre.bis) { this.sperre = 0; this.wart = Math.max(1.6, this.wart * .6); }
    if (jetzt - this.ruhe < this.wart || this.druck > .15 || this.gpu > T * .70 || this.js > T * .62) return; const max = this.sperre ? this.sperre.A : 1, min = this.sperre ? this.sperre.D : 0;
    /* hinauf in umgekehrter Reihenfolge */ const st = () => { this.letzt = { A: this.A, D: this.D, t: jetzt }; this.ruhe = jetzt - this.wart * .55; }, hA = z => { if (this.A >= Math.min(z, max) - .001) return 0; st(); this.A = Math.min(z, max, this.A + .02); return 1; }, hD = z => { if (this.D <= Math.max(z, min) + .001) return 0; st(); this.D = Math.max(z, min, this.D - .05); return 1; }; hA(.8) || hD(.6) || hA(1) || hD(0);
  },
  /* Viele Gegner in der Nähe oder viele Leute im Bild: vorher Luft schaffen, nicht erst, wenn es ruckelt */
  vorsorge(dt) {
    if (++this.dz % 8 === 0) { let g = 0; const p = G.p; for (const a of G.nah || []) if (a.foe && a.hp > 0 && a.zone === G.zone && (a.aggro || a.st === 'chase') && Math.abs(a.x - p.x) + Math.abs(a.z - p.z) < 26) g++; this.ziel = Math.max(clamp((g - 2) / 6, 0, 1), clamp(((GLX.figuren || 0) - 9) / 14, 0, .8)); }
    const z = this.ziel || 0; this.druck = z > this.druck ? Math.min(z, this.druck + dt * .9) : Math.max(z, this.druck - dt * .12);
  },
  merk(was, mit) { this.log.push([Math.round(G.t), was, +mit.toFixed(1), +this.A.toFixed(2), +this.D.toFixed(2)]); if (this.log.length > 40) this.log.shift(); },
  /* Wie lange rechnet die Grafikkarte? Ein Zaun hinter dem letzten Zeichenbefehl, dann nachsehen, wann sie dort ankommt */
  zaun() {
    if (this.aus() || this.fg || ++this.fz % 6 || GLX.TROCKEN) return; const gl = GLX.gl; let s; try { s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { return; } if (!s) return; this.fg = 1; const t = performance.now(); let k = 0;
    const frag = () => { let da = 0; try { da = gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED; } catch (e) { k = 99; } if (da || ++k > 16) { gl.deleteSync(s); this.fg = 0; if (da) { const g = performance.now() - t; this.gpu += (g - this.gpu) * (this.gpu ? .2 : 1); this.gn++; } } else setTimeout(frag, 2); }; setTimeout(frag, 4);
  },

  /* ---------- Bilder in Häppchen: höchstens ein großes je Bildwechsel, im Kampf nur jedes dritte Mal ---------- */
  dran() { return new Promise(ok => { this.W.push(ok); if (!this.uhr) this.uhr = setTimeout(() => { this.uhr = 0; const w = this.W.splice(0); for (const f of w) f(); }, 400); }); },
  bild() { this.schicht(); if (!this.W.length || G.fight && (this.wz = (this.wz || 0) + 1) % 3) return; if (this.uhr) { clearTimeout(this.uhr); this.uhr = 0; } this.W.shift()(); if (this.W.length) this.uhr = setTimeout(() => { this.uhr = 0; const w = this.W.splice(0); for (const f of w) f(); }, 400); },

  /* ---------- Arbeit in Häppchen: Netze neuer Leute entstehen in Scheiben, je Bild höchstens zweieinhalb Millisekunden (im Kampf eine) ---------- */
  J: [], ju: 0, arbeit(g) { return new Promise((ok, no) => { this.J.push({ g, ok, no }); this.wecke(); }); },
  /* läuft gerade kein Bild (Laden, Menü), geht es mit der Uhr weiter */
  wecke() { if (!this.ju) this.ju = setTimeout(() => { this.ju = 0; this.schub(12); if (this.J.length) this.wecke(); }, 120); },
  schub(ms) { const t = performance.now(); do { const j = this.J[0]; if (!j) return; try { const r = j.g.next(); if (r.done) { this.J.shift(); j.ok(r.value); } } catch (e) { this.J.shift(); j.no(e); } } while (performance.now() - t < ms); },
  schicht() { if (!this.J.length) return; if (this.ju) { clearTimeout(this.ju); this.ju = 0; } this.schub(G.fight ? 1 : 2.5); if (this.J.length) this.wecke(); },
  /* Netz eines Kopfs oder Atelierkleids: dieselben Werte wie KLEID.menschbau und GLX.mesh, aber gleich im fertigen Speicher */
  *netz(s) {
    const n = s.n, P = s.P, g = s.s / 32767, N = new Float32Array(n * 3), ab = new ArrayBuffer(n * 36), F = new Float32Array(ab), S = new Int16Array(ab), B = new Uint8Array(ab); let r = 0;
    for (let i = 0; i < n; i++) { const o = i * 3, x = s.N[o], y = s.N[o + 1], z = s.N[o + 2], l = Math.hypot(x, y, z); N[o] = l ? x / l : 0; N[o + 1] = l ? y / l : 1; N[o + 2] = l ? z / l : 0; if ((i & 1023) === 1023) yield; }
    if (!s.eig) { /* Nähte glätten wie KLEID.glatt: Punkte am selben Ort teilen sich die Richtung, außer sie zeigen voneinander weg */
      const M = new Map(), nx = new Int32Array(n).fill(-1), tl = new Int32Array(n), K = []; for (let i = 0; i < n; i++) { const o = i * 3, k = ((Math.round(P[o] * g * 4000) + 8192) * 16384 + Math.round((P[o + 1] * g + .92) * 4000) + 2048) * 16384 + Math.round(P[o + 2] * g * 4000) + 8192, a = M.get(k); if (a === undefined) M.set(k, i); else { if (nx[a] < 0) { K.push(a); tl[a] = a; } nx[tl[a]] = i; tl[a] = i; } if ((i & 1023) === 1023) yield; }
      let z = 0; for (const a of K) { const G2 = []; for (let i = a; i >= 0; i = nx[i]) { const o = i * 3; let q = G2.find(q => q.x * N[o] + q.y * N[o + 1] + q.z * N[o + 2] > -.45 * Math.hypot(q.x, q.y, q.z)); if (!q) G2.push(q = { x: 0, y: 0, z: 0, l: [] }); q.x += N[o]; q.y += N[o + 1]; q.z += N[o + 2]; q.l.push(i); } for (const q of G2) { const l = Math.hypot(q.x, q.y, q.z); if (l > .05) for (const i of q.l) { N[i * 3] = q.x / l; N[i * 3 + 1] = q.y / l; N[i * 3 + 2] = q.z / l; } } if (++z % 300 === 0) yield; }
    }
    const auge = new Uint8Array(n); if (s.kopf) for (const i of LICHT.augenliste(s)) auge[i] = 1; yield;
    for (let i = 0; i < n; i++) {
      const o = i * 3, q = i * 36, x = P[o] * g, y = P[o + 1] * g + .92, z = P[o + 2] * g, y3 = s.R[i] / 10000, k = s.A[i]; let sw = 0; F[q / 4] = x; F[q / 4 + 1] = y; F[q / 4 + 2] = z; r = Math.max(r, x * x + y * y + z * z); for (let c = 0; c < 3; c++) S[q / 2 + 6 + c] = N[o + c] * 32767;
      if (y3) { const a = clamp((.88 - y3) / .60, 0, .50), li = smooth(-.12, .12, x); B[q + 28] = 0; B[q + 29] = 10; B[q + 30] = 13; B[q + 31] = li > .5 ? 11 : 14; B[q + 32] = Math.round((1 - a) * 255); B[q + 33] = Math.round(a * li * 255); B[q + 34] = Math.round(a * (1 - li) * 255); sw = clamp((.86 - y3) / .7, 0, .8); }
      else { const e = i * 4, h = (s.W[e] + s.W[e + 1] + s.W[e + 2] + s.W[e + 3]) || 255; for (let c = 0; c < 4; c++) { B[q + 28 + c] = s.B[e + c]; B[q + 32 + c] = Math.round(s.W[e + c] / h * 255); } }
      S[q / 2 + 9] = sw * 32767; B[q + 20] = 255; B[q + 21] = auge[i] || k & 6 ? 0 : 255; B[q + 22] = auge[i] ? 102 : k & 2 ? 0 : 255; B[q + 23] = k & 1 ? 25 : 24; S[q / 2 + 12] = Math.min(32767, s.U[i * 2] / 655.35 * 256); S[q / 2 + 13] = Math.min(32767, s.U[i * 2 + 1] / 655.35 * 256); if ((i & 511) === 511) yield;
    }
    const gl = GLX.gl, buf = (t, d) => { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }, m = { vb: buf(gl.ARRAY_BUFFER, ab), ib: buf(gl.ELEMENT_ARRAY_BUFFER, s.I), n: s.I.length, type: gl.UNSIGNED_SHORT, r: Math.sqrt(r), st: 36, two: 0, sk: true, cat: 'main' }; m.vao = GLX.vao(m, null); if (s.I2) { m.ib2 = buf(gl.ELEMENT_ARRAY_BUFFER, s.I2); m.n2 = s.I2.length; m.vao2 = GLX.vao({ ...m, ib: m.ib2 }, null); }
    m.nv = n; m.kleid = s; m.geteilt = 1; if (s.eig) { Haende.auf(); m.hB = Haende.B; } else if (s.I.length < 15000) { m.fk = 'f_ganz'; m.fb = () => KLEID.menschbau(s, 0).b; } return m;
  },
  /* vor dem Anziehen: Netz fertig machen. Geht etwas schief, baut KLEID es später wie früher am Stück */
  async vorbau(s) { if (GLX.TROCKEN || !(s.eig || s.kopf) || s.an && !s.eig || !s.N || s.n > 65535) return; try { const m = await this.arbeit(this.netz(s)); (s.vm ||= {}).ganz ||= m; } catch (e) { console.warn('Netz', s.name, e); } },
  /* ---------- Die Grafik geht verloren (Safari braucht den Speicher selbst) ----------
     Stand sichern und neu laden, höchstens zweimal in zehn Minuten; danach startet das Spiel mit kleineren Bildern. Im Hintergrund wartet es, bis man zurückkommt */
  verluste() { try { return JSON.parse(localStorage.getItem('hades.grafik') || '[]').filter(q => Date.now() - q < 6e5); } catch (e) { return []; } },
  verloren() {
    if (this.weg) return; this.weg = 1; try { if (G.p && G.mode !== 'title') Stand.pause(); } catch (e) { console.warn(e); } const L = this.verluste(); L.push(Date.now()); try { localStorage.setItem('hades.grafik', JSON.stringify(L)); } catch (e) { return; } if (L.length > 2) return;
    setTimeout(() => UI.toast('Dein Stand ist gesichert. Gleich geht es weiter.'), 300); const los = () => location.reload(); if (document.hidden) document.addEventListener('visibilitychange', () => { if (!document.hidden) los(); }); else setTimeout(los, 2200);
  },
  /* Speicher: auf dem Handy bekommen die Kleider weniger, bis die Flächenbilder verdichtet sind */
  grenzen() { const h = (window.devicePixelRatio || 1) >= 3; KLEID.max = this.verluste().length ? 110 : !h || this.fd === 3 ? 190 : 140; },

  /* ---------- Flächenbilder verdichtet ----------
     Holz, Stein, Erde und so weiter liegen unverdichtet als zwei Felder zu 22 Schichten auf der Karte, das sind 245 MB. Die verdichtete Fassung (werk/felder.py, ASTC) braucht 33 MB und liest sich schneller.
     Sie kommt nach dem Start im Hintergrund, eine Verkleinerung je Häppchen, und ersetzt dann die erste. Bis dahin sind die Felder nur halb so groß angelegt, das spart schon beim Laden */
  FELD: '', /* Name der Datei, sobald sie in texturen liegt; leer: alles bleibt, wie foto.js es anlegt */ async felder() {
    if (this.fd || !this.kannFeld()) return; this.fd = 1;
    try { const q = await NETZ.hol('texturen/' + this.FELD), d = await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), L = new DataView(d).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, L))); await this.arbeit(this.feldbau(d, 4 + L, k)); } catch (e) { this.fd = 2; console.warn('Felder', e); }
  },
  kannFeld() { return !GLX.TROCKEN && !!GLX.gl && location.protocol !== 'file:' && typeof KLEID !== 'undefined' && KLEID.kannAstc() && this.FELD && !window.OHNEFELD; },
  *feldbau(d, o, k) {
    const gl = GLX.gl, T3 = gl.TEXTURE_2D_ARRAY, neu = [], an = gl.getExtension('EXT_texture_filter_anisotropic'); while (gl.getError());
    for (const q of k) { const t = gl.createTexture(); neu.push(t); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(T3, t); gl.texStorage3D(T3, q.m.length, q.f, q.m[0][0], q.m[0][1], q.n); gl.texParameteri(T3, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T3, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (an) gl.texParameterf(T3, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      for (let l = 0; l < q.n; l++) for (let m = 0; m < q.m.length; m++) { const [w, h, n] = q.m[m]; gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(T3, t); gl.compressedTexSubImage3D(T3, m, 0, 0, l, w, h, 1, q.f, new Uint8Array(d, o, n)); o += n; if (m < 2 || m === q.m.length - 1) { gl.bindTexture(T3, null); gl.activeTexture(gl.TEXTURE0); yield; } } }
    const f = gl.getError(); if (f) { for (const t of neu) gl.deleteTexture(t); throw Error('Karte nimmt die Felder nicht: ' + f); } const alt = [GLX.tA, GLX.tN]; GLX.tA = neu[0]; GLX.tN = neu[1]; for (const t of alt) gl.deleteTexture(t); gl.activeTexture(gl.TEXTURE0); this.fd = 3; this.grenzen();
  },
  *fein(m) { const b = m.fb(); yield; const f = yield* KLEID.teilen(b); yield; return GLX.mesh(f.v, f.i, f.sk); },
};
/* einhängen: vor jedem Bild ein Häppchen, danach der Zaun */
pace = raw => TEMPO.takt(raw);
{ const r0 = GLX.render; GLX.render = function (f) { TEMPO.bild(); const r = r0.call(this, f); TEMPO.zaun(); return r; }; }
/* feine Köpfe in der Nähe: ebenfalls in Scheiben, bis dahin sieht man den einfachen */
if (typeof KLEID !== 'undefined') KLEID.feiner = function (m) { const s = m.kleid; if (!s || s.weg || !m.fk) return null; const V = s.vm ||= {}; if (V[m.fk]) return V[m.fk]; if (s.fj) return null; s.fj = 1; TEMPO.arbeit(TEMPO.fein(m)).then(q => { s.fj = 0; if (s.weg) { GLX.frei(q); return; } q.geteilt = 1; V[m.fk] = q; }).catch(e => { s.fj = 0; m.fk = 0; console.warn('Feinnetz', e); }); return null; };
