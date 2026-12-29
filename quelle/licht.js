'use strict';
/* Licht: Fackelschatten, Hausinneres, Kerzenfarbe, Augäpfel und die Bilder, die Safari verdirbt. Lädt direkt nach engine.js, wird in GLX.render aufgerufen.
   Fackelschatten: Die ein oder zwei wichtigsten ruhenden Lichter nah am Helden bekommen je sechs kleine Ansichten (512 Punkte). Mauern und Möbel werden darin nur einmal gezeichnet, eine Ansicht je Bild,
   danach kommen je Bild nur noch die Leute dazu. Wechselt das Licht, blendet der alte Schatten aus und der neue ein. Bei Tag im Freien ruht alles. */
const LICHT = {
  G: 512, NAH: .16, zahl: 2, takt: 1, S: [0, 1].map(i => ({ i, key: '', l: null, k: 0, seite: 0, idx: -1, M: null, A: 0, B: 0 })), alt: new Map(), n: 0, H: [], hz: 0,
  uk: new Float32Array(8), ha: new Float32Array(8), hb: new Float32Array(8), hc: new Float32Array(8), hn: 0,
  /* Das Auge gewöhnt sich an Kerzenlicht: Rot bleibt vorn, Grün und Blau rücken nach. Vorher war jedes Gesicht am Feuer Kupfer */
  farbe(c, held) { const o = this.fo || (this.fo = [0, 0, 0]), k = held ? .55 : 1, /* das unsichtbare Licht über dem Helden im Verlies: nur noch ein Hauch, sonst steht er platt da */ r = c[0] * k, g = c[1] * k, b = c[2] * k; if (r > g && g > b && r > .3) { o[0] = r * .92; o[1] = g + Math.max(0, r * .70 - g) * .82; o[2] = b + Math.max(0, r * .47 - b) * .82; } else { o[0] = r; o[1] = g; o[2] = b; } return o; },

  /* ---------- Gewöhnung ----------
     Das Auge stellt sich auf das Licht ein, das den Helden trifft: in dunklen Räumen wird es etwas empfindlicher, am Feuer etwas weniger, und starkes Orange verliert nach einem Augenblick seine Wucht.
     wb: Farbausgleich fürs ganze Bild, em: Faktor auf die Belichtung. Kleine Grenzen, langsam, damit nichts pumpt */
  wb: new Float32Array([1, 1, 1]), em: 1, hell: 0, dunkel: 0, /* dunkel: 0 bis 1, für Horrorstellen: So viel tiefer darf es werden */
  gewoehnung(f) {
    const p = f.pl, x = p[0], y = p[1] + 1.4, z = p[2], drin = this.drin && !f.indoor, k0 = f.indoor ? 1 : drin ? .42 : .9, s = f.indoor || drin ? 0 : .30, E = [0, 1, 2].map(i => (f.ambU[i] * .6 + f.ambD[i] * .4) * k0 + f.sunCol[i] * s); for (const l of f.lights) { if (f.indoor && l.x === x && l.z === z) continue; const q = Math.hypot(l.x - x, l.y - y, l.z - z), a = Math.max(0, 1 - q / l.r), c = this.farbe(l.c); if (a > 0) for (let i = 0; i < 3; i++) E[i] += c[i] * a * a * (1 + .8 / (1 + q * q)) * .55; }
    const h = this.h = Math.max(.02, E[0] * .3 + E[1] * .6 + E[2] * .1), innen = f.indoor || drin, nacht = f.night > .5, st = innen ? .46 : nacht ? .16 : .10, w = [Math.pow(E[1] / Math.max(E[0], .01), st), 1, Math.pow(E[1] / Math.max(E[2], .01), st)].map(v => clamp(v, .80, 1.30)), n = w[0] * .3 + w[1] * .6 + w[2] * .1;
    /* Belichtung: nach einem Sprung geschätzt, danach geregelt. Drinnen mit Licht 22 bis 30 % mittlere Helligkeit, ohne Lampe in der Nähe nur 13 bis 19; nachts draußen mindestens 16. Bei Tag bleibt sie, wie sie ist */
    const dt = clamp(f.t - (this.gt ?? f.t), 0, .1), g = f.jump || this.gt === undefined ? 1 : 1 - Math.exp(-dt * 1.3); this.gt = f.t; for (let i = 0; i < 3; i++) this.wb[i] += (w[i] / n - this.wb[i]) * g; const m = clamp((h - .07) / .22, 0, 1), mitte = (.155 + .105 * m * m * (3 - 2 * m)) * (1 - .5 * this.dunkel); this.band = innen ? [mitte - .035, mitte + .040, .72, 1.95] : nacht ? [.16 * (1 - .4 * this.dunkel), .31, .80, 1.35] : null;
    if (f.jump || this.gt === undefined || !this.hell && this.band) { this.em = innen ? clamp(Math.pow(.62 / h, .30), .86, 1.45) : nacht ? clamp(Math.pow(.30 / h, .14), .90, 1.15) : 1; this.hell = 0; } else if (!this.band) this.em += (1 - this.em) * g; else this.regeln(1 - Math.exp(-dt * 1.0));
  },
  regeln(k) { const [lo, hi, a, b] = this.band || [0, 1, 1, 1], h = this.hell; if (!h || !this.band) return; const q = h < lo ? lo / h : h > hi ? hi / h : 1; if (q !== 1) this.em += (clamp(this.em * Math.pow(q, 1.7), a, b) - this.em) * k; },
  /* misst alle acht Bilder; das Ergebnis wird erst abgeholt, wenn es fertig ist, niemand wartet darauf. sofort: für Prüfbilder */
  messen(T, f, sofort) {
    const gl = GLX.gl; if (this.mB === 0) return; if (!this.mT) { this.mT = GLX.target(8, 4, 0, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]); this.mA = new Uint8Array(128); this.mB = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.mB); gl.bufferData(gl.PIXEL_PACK_BUFFER, 128, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.mz = 0; }
    const wert = () => { let s = 0; for (let i = 0; i < 32; i++) s += this.mA[i * 4]; this.hell = s / 32 / 255 * .88; }; /* .88: die Farbtabellen dunkeln Mitteltöne ab, am fertigen Bild geeicht */
    if (this.mf && !sofort) { if (gl.getSyncParameter(this.mf, gl.SYNC_STATUS) !== gl.SIGNALED && ++this.mw < 60) return; const da = this.mw < 60; gl.deleteSync(this.mf); this.mf = null; if (!da) { this.mB = 0; return; } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.mB); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.mA); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); wert(); return; }
    if (!sofort && (!this.band || ++this.mz % 8)) return; const p = GLX.P.mass; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.mT.fb); gl.viewport(0, 0, 8, 4); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(GLX.empty); GLX.bind(0, T.sc.t); gl.uniform2f(p.u.uSk, GLX.sk, GLX.sk); gl.uniform1f(p.u.uEx, this.ex * this.em * 1.55); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (sofort) { gl.readPixels(0, 0, 8, 4, gl.RGBA, gl.UNSIGNED_BYTE, this.mA); gl.bindFramebuffer(gl.FRAMEBUFFER, null); wert(); return; } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.mB); gl.readPixels(0, 0, 8, 4, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.mf = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.mw = 0;
  },
  /* Regen macht schnell nass, trocken wird es erst in ein paar Minuten */
  nt: 0, nass(r, dt) { if (G.jump) this.nt = Math.max(r, this.nt * .5); this.nt = r > this.nt ? Math.min(r, this.nt + dt * .06) : Math.max(r, this.nt - dt * .0045); return G.zone === 'world' ? this.nt : r; },

  /* ---------- Fackelschatten ---------- */
  bau(gl) {
    const tex = roh => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, this.G * 3, this.G * 4); for (const [k, v] of [['MIN_FILTER', roh ? 'NEAREST' : 'LINEAR'], ['MAG_FILTER', roh ? 'NEAREST' : 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', roh ? 'NONE' : 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); f.__s = 'lichtschatten'; return [t, f]; };
    gl.activeTexture(gl.TEXTURE0); [this.tF, this.fF] = tex(); [this.tD, this.fD] = tex(); [this.tR, this.fR] = tex(1); gl.bindTexture(gl.TEXTURE_2D, GLX.tex);
    /* tF Festes, tD mit den Leuten (mit Vergleich, weiche Kante), tR dasselbe als nackte Tiefe (wie weit ist das Hindernis weg). Die Sonnenkarte liest Platz 7 über eine eigene Filterregel als nackte Tiefe; Platz 12 darf keine haben, dort liegen auch ferne Bäume (natur.js) */
    this.roh = gl.createSampler(); for (const [k, v] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'NONE']]) gl.samplerParameteri(this.roh, gl['TEXTURE_' + k], gl[v]); this.da = 1;
  },
  /* Texturfilter: Je kleiner gezeichnet wird, desto schärfere Verkleinerung (sonst wirkt nach dem Vergrößern alles weich); schräge Flächen je nach Luft mit 8, 4 oder 2 Proben */
  filter(gl, Q) { const T = GLX.T, dpr = Math.min(3, window.devicePixelRatio || 1); this.mb = clamp(Math.log2(T.w * (GLX.sk || 1) / Math.max(1, GLX.vw * dpr)) * .6, -.6, 0); const n = (Q.schraeg || 4); if (n === this.an2 && this.at2 === GLX.tA) return; this.an2 = n; this.at2 = GLX.tA; const an = gl.getExtension('EXT_texture_filter_anisotropic'), T3 = gl.TEXTURE_2D_ARRAY; if (!an) return; gl.activeTexture(gl.TEXTURE0 + 12); for (const [t, k] of [[GLX.tA, n], [GLX.tN, Math.min(4, n)]]) if (t) { gl.bindTexture(T3, t); gl.texParameterf(T3, an.TEXTURE_MAX_ANISOTROPY_EXT, k); } gl.bindTexture(T3, null); gl.activeTexture(gl.TEXTURE0); },
  /* Ansichten in der Reihenfolge des Zeichenprogramms: +x −x +y −y +z −z; F nach vorn, R nach rechts, U nach oben */
  SEITE: [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]],
  matrizen(s) {
    const { x, y, z, r } = s.l, n = s.nah = r > 13.5 ? .45 : s.l.house ? .30 : this.NAH, /* so nah am Licht wirft nichts Schatten: das eigene Laternengehäuse */ f = r * 1.05 + .5, A = (f + n) / (f - n), B = -2 * f * n / (f - n), K = .9004; s.A = A * .5 + .5; s.B = B * .5;
    s.M = this.SEITE.map(([F, R, U], i) => { const m = s.M ? s.M[i] : new Float32Array(16), p = q => -(q[0] * x + q[1] * y + q[2] * z); for (let c = 0; c < 3; c++) { m[c * 4] = K * R[c]; m[c * 4 + 1] = K * U[c]; m[c * 4 + 2] = A * F[c]; m[c * 4 + 3] = F[c]; } m[12] = K * p(R); m[13] = K * p(U); m[14] = A * p(F) + B; m[15] = p(F); return m; });
  },
  /* berührt die Kugel (x, y, z, r) diese Ansicht? */
  trifft(s, i, x, y, z, r) { const l = s.l, dx = x - l.x, dy = y - l.y, dz = z - l.z, [F, R, U] = this.SEITE[i], w = dx * F[0] + dy * F[1] + dz * F[2]; if (w + r <= s.nah || w - r > l.r) return false; const a = Math.abs(dx * R[0] + dy * R[1] + dz * R[2]), b = Math.abs(dx * U[0] + dy * U[1] + dz * U[2]), g = r * 1.495; return a - w * 1.1106 < g && b - w * 1.1106 < g; },
  fenster(gl, s, i) { const G = this.G; gl.viewport(i % 3 * G, ((i / 3 | 0) + s.i * 2) * G, G, G); },
  /* Festes: Mauern, Möbel, Stämme. Boden der Landschaft wirft keinen */
  fest(f, K, s, i, fb = this.fF) {
    const gl = GLX.gl, l = s.l, G = this.G; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); this.fenster(gl, s, i); gl.enable(gl.SCISSOR_TEST); gl.scissor(i % 3 * G, ((i / 3 | 0) + s.i * 2) * G, G, G); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); const p = GLX.P.depth; gl.useProgram(p.p); K.base(p.u, s.M[i]); K.consts();
    const nah = o => !o.noShadow && o.mesh.cat !== 'terr' && o.mesh.cat !== 'leaf' && o.mesh.cat !== 'grass' && (o.cx === undefined || Math.hypot(o.cx - l.x, o.cz - l.z) < l.r + o.cr && this.trifft(s, i, o.cx, o.cy ?? l.y, o.cz, o.cr + 1)); for (const o of f.statics) if (nah(o)) K.stat(o.mesh); for (const o of f.insts) if (nah(o)) K.inst(o.mesh, o.vao, o.count);
  },
  /* Bewegliches: Leute, Tiere, Türen, Waffen in der Hand */
  beweglich(f, K, s) {
    const gl = GLX.gl, l = s.l, G = this.G, y0 = s.i * 2 * G; /* Festes herüberkopieren; kann das Gerät keine Tiefe kopieren (einmal geprüft), bleiben Fackeln ohne Schatten */
    if (this.kopie === undefined) while (gl.getError()); if (this.kopie !== 0) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fD); gl.blitFramebuffer(0, y0, G * 3, y0 + G * 2, 0, y0, G * 3, y0 + G * 2, gl.DEPTH_BUFFER_BIT, gl.NEAREST); if (this.kopie === undefined) this.kopie = gl.getError() ? 0 : 1; } gl.bindFramebuffer(gl.FRAMEBUFFER, this.fD);
    const L = []; for (const b of GLX.skins) if (!(b.mesh.kleid && b.mesh.kleid.weg) && Math.hypot(b.cx - l.x, b.cy - l.y, b.cz - l.z) < l.r + b.cr) L.push(b); const D = []; for (const q of GLX.batches.values()) if (q.n && q.mesh.cat === 'main' && q.mesh.n * q.n < 15000 && q.mesh.r < 4) { let m = 0; for (let i = 0; i < q.n; i++) { const o = i * 16, x = q.d[o + 9], y = q.d[o + 10], z = q.d[o + 11], w = Math.hypot(x - l.x, y - l.y, z - l.z); if (w > l.r || w < .35) continue; for (let k = 0; k < 6; k++) if (this.trifft(s, k, x, y, z, q.mesh.r)) m |= 1 << k; } if (m) D.push([q, m]); }
    for (let i = 0; i < 6; i++) {
      let p = null; for (const b of L) { if (!this.trifft(s, i, b.cx, b.cy, b.cz, b.cr)) continue; if (!p) { this.fenster(gl, s, i); p = GLX.P.dskin; gl.useProgram(p.p); K.base(p.u, s.M[i]); K.cull({ two: 1 }); } K.bones(p, b); const m = b.mesh; gl.bindVertexArray(m.vao2 || m.vao); gl.drawElements(gl.TRIANGLES, m.vao2 ? m.n2 : m.n, m.type, 0); }
      let q0 = null; for (const [q, m] of D) if (m >> i & 1) { if (!q0) { this.fenster(gl, s, i); q0 = GLX.P.depth; gl.useProgram(q0.p); K.base(q0.u, s.M[i]); K.consts(); } K.inst(q.mesh, q.vao, q.n); }
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fD); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fR); gl.blitFramebuffer(0, y0, G * 3, y0 + G * 2, 0, y0, G * 3, y0 + G * 2, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  },
  karten(f, K) {
    const gl = GLX.gl; if (!this.da) this.bau(gl); this.haus(f); this.ex = f.exp || 1; this.gewoehnung(f); this.filter(gl, K.Q); this.n++; this.uk.fill(0); const zahl = this.kopie === 0 ? 0 : Math.min(2, this.zahl), sun = f.sunCol[0] + f.sunCol[1] + f.sunCol[2], an = zahl && (f.indoor || sun < 2.2 || this.drin), px = f.pl[0], py = f.pl[1], pz = f.pl[2], W = [], nl = Math.min(f.lights.length, K.Q.li, 8); if (f.jump) this.alt.clear();
    if (an) for (let i = 0; i < nl; i++) { const l = f.lights[i]; if (l.x === px && l.z === pz || l.r < 3) continue; const key = Math.round(l.x * 20) + ',' + Math.round(l.y * 20) + ',' + Math.round(l.z * 20), da = (this.alt.get(key) || 0) + 1; this.alt.set(key, da); if (da < 4 && !f.jump) continue; const d = Math.hypot(l.x - px, l.y - py - 1, l.z - pz); if (d > l.r + 7) continue; const s = this.S.find(s => s.key === key); W.push({ i, l, key, w: (l.c[0] * .3 + l.c[1] * .6 + l.c[2] * .1) * Math.min(1.2, l.r / 9) / (1 + d * d / 14) * (s && s.k > 0 ? 1.45 : 1) }); }
    if (this.alt.size > 60) this.alt.clear(); W.sort((a, b) => b.w - a.w); W.length = Math.min(W.length, zahl); const dt = clamp(f.t - (this.t0 || 0), 0, .1); this.t0 = f.t; let gez = 0;
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.3, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    for (const s of this.S) {
      const w = W.find(q => q.key === s.key); if (!w || s.i >= zahl) { s.k = f.jump ? 0 : s.k - dt * 5; if (s.k <= 0) { s.k = 0; s.key = ''; const n = W.find(q => !this.S.some(o => o.key === q.key)); if (n && s.i < zahl) { s.key = n.key; s.l = { x: n.l.x, y: n.l.y, z: n.l.z, r: n.l.r, house: n.l.house }; s.seite = 0; s.idx = n.i; this.matrizen(s); } } else if (s.key) { /* blendet noch aus: Platz des Lichts in der Liste neu suchen */ s.idx = f.lights.findIndex((l, i) => i < nl && Math.abs(l.x - s.l.x) + Math.abs(l.y - s.l.y) + Math.abs(l.z - s.l.z) < .06); if (s.idx < 0) { s.k = 0; s.key = ''; } } } else s.idx = w.i;
      if (!s.key || s.i >= zahl) continue; if (s.seite < 6) { const bis = f.jump ? 6 : s.seite + 1; for (; s.seite < bis; s.seite++) this.fest(f, K, s, s.seite); if (s.seite < 6) continue; s.k = f.jump ? 1 : 0; s.neu = 1; } if (w) s.k = Math.min(1, s.k + dt * 3.5);
      if (s.k <= 0) continue; if (s.neu || (this.n + s.i) % this.takt === 0) { this.beweglich(f, K, s); s.neu = 0; gez++; } this.uk.set([s.idx, s.k * .94, s.A, s.B], s.i * 4);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.CULL_FACE);
    GLX.bind(7, GLX.stex, gl.TEXTURE_2D_ARRAY); gl.bindSampler(7, this.roh); GLX.bind(8, this.tD); GLX.bind(12, this.tR); gl.activeTexture(gl.TEXTURE0);
  },
  /* ferne Sonnenschatten (130 m): Jedes Bild kommt ein Sechstel der Bäume und Häuser in eine zweite Karte, am Ende wird sie herübergereicht. NATUR.schatten zeichnet nur, wenn S.teil fehlt oder S.teil[0] null ist */
  ferne(f, F, schatten) {
    const gl = GLX.gl; if (!this.fW) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048); gl.bindTexture(gl.TEXTURE_2D, GLX.tex); this.fW = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fW); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); this.fW.__s = 'schatten2'; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fW); gl.viewport(0, 0, 2048, 2048); if (!F.k) gl.clear(gl.DEPTH_BUFFER_BIT); gl.polygonOffset(2.2, 4); const a = f.statics, b = f.insts; f.statics = F.st; f.insts = F.ins; F.C.teil = [F.k, 6]; schatten(F.C); f.statics = a; f.insts = b; if (++F.k < 6) return;
    F.C.teil = null; if (this.k2 === undefined) while (gl.getError()); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fW); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, GLX.sfb[2]); gl.blitFramebuffer(0, 0, 2048, 2048, 0, 0, 2048, 2048, gl.DEPTH_BUFFER_BIT, gl.NEAREST); if (this.k2 === undefined && (this.k2 = gl.getError() ? 0 : 1) === 0) { /* Gerät kopiert keine Tiefe: künftig wieder alles auf einmal */ this.kopie = 0; GLX.fern = null; return; } GLX.c1 = F.C; GLX.f1 = GLX.fr; GLX.fern = null;
  },
  /* nach dem Hauptbild: Einheiten wieder frei */
  los() { const gl = GLX.gl; gl.bindSampler(7, null); GLX.bind(8, null); GLX.bind(12, null); GLX.bind(7, null, gl.TEXTURE_2D_ARRAY); gl.activeTexture(gl.TEXTURE0); },
  werte(u, f, R) { const gl = GLX.gl; if (u.uSMk) gl.uniform1f(u.uSMk, (2 * R / 339) ** 2); if (u.uLk) gl.uniform4fv(u.uLk, this.uk); if (u.uMb) gl.uniform1f(u.uMb, this.mb || 0); if (u.uExp) gl.uniform1f(u.uExp, (f.exp || 1) * this.em); if (u.uHN) { gl.uniform1i(u.uHN, this.hn); if (this.hn) { gl.uniform4fv(u.uHA, this.ha); gl.uniform4fv(u.uHB, this.hb); gl.uniform4fv(u.uHC, this.hc); } } },

  /* ---------- Hausinneres: Drinnen kommt kein Himmel an, nur das Licht durch die Tür ---------- */
  haus(f) {
    if (f.indoor || typeof World === 'undefined' || !World.houses || !f.statics.length) { this.hn = 0; this.drin = 0; return; } const x = f.pl[0], z = f.pl[2]; if (f.jump || !this.hl || --this.hz < 0 || Math.abs(x - this.hx) + Math.abs(z - this.hzz) > 3) {
      this.hz = 20; this.hx = x; this.hzz = z; const L = []; for (const k in World.houses) { const h = World.houses[k]; if (!h || !h.w || !h.d) continue; const d = Math.hypot(h.x - x, h.z - z) - Math.max(h.w, h.d) / 2; if (d < 26) L.push([d, h]); } L.sort((a, b) => a[0] - b[0]); this.hl = L.slice(0, 2).map(q => q[1]);
      this.hn = this.hl.length; this.hl.forEach((h, i) => { const y = h.y ?? 0; this.ha.set([h.x, h.z, Math.cos(h.ry || 0), Math.sin(h.ry || 0)], i * 4); this.hb.set([h.w / 2, h.d / 2, y + .02, y + (h.h || 3.1) + .02], i * 4); this.hc.set([h.dx || 0, h.open ? 2.2 : .95, 0, 0], i * 4); });
    }
    this.drin = 0; for (let i = 0; i < this.hn; i++) { const h = this.hl[i], dx = x - h.x, dz = z - h.z, s = Math.sin(h.ry || 0), k = Math.cos(h.ry || 0); if (Math.abs(dx * k - dz * s) < h.w / 2 && Math.abs(dx * s + dz * k) < h.d / 2) this.drin = 1; }
  },

  /* ---------- Augäpfel: im Netz eigene kleine Kugeln neben der Nase. Sie bekommen eine Kennung, dann sind sie nass und haben einen Glanzpunkt ---------- */
  augenliste(s) {
    if (s.auge) return s.auge; const A = s.auge = [], n = s.n, I = s.I, P = s.P, g = s.s / 32767, par = new Int32Array(n), M = new Map(), f = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }; for (let i = 0; i < n; i++) { par[i] = i; const k = (P[i * 3] + 32768) * 4294967296 + (P[i * 3 + 1] + 32768) * 65536 + P[i * 3 + 2] + 32768, q = M.get(k); if (q === undefined) M.set(k, i); else par[i] = f(q); }
    for (let t = 0; t < I.length; t += 3) { const a = f(I[t]); par[f(I[t + 1])] = a; par[f(I[t + 2])] = f(a); } const T = new Map(); for (let i = 0; i < n; i++) { const w = f(i); let q = T.get(w); if (!q) T.set(w, q = [0, 9, 9, 9, -9, -9, -9]); q[0]++; for (let c = 0; c < 3; c++) { const v = P[i * 3 + c] * g + (c === 1 ? .92 : 0); if (v < q[1 + c]) q[1 + c] = v; if (v > q[4 + c]) q[4 + c] = v; } }
    const gut = new Set(); for (const [w, q] of T) if (q[0] >= 40 && q[0] <= 160 && Math.abs(Math.abs(q[1] + q[4]) / 2 - (s.ipd || .0625) / 2) < .006 && q[4] - q[1] < .042 && q[5] - q[2] < .042 && q[5] - q[2] > .014 && (q[2] + q[5]) / 2 > 1.58 && (q[2] + q[5]) / 2 < 1.70 && q[3] > .05) gut.add(w); if (gut.size) for (let i = 0; i < n; i++) if (gut.has(f(i))) A.push(i); return A;
  },
  augen(s, b) { for (const i of this.augenliste(s)) { b.v[i * 13 + 7] = 1; b.v[i * 13 + 8] = 0; b.v[i * 13 + 9] = .4; } },

  /* ---------- Hauthelligkeit: Alte Köpfe waren bis zu anderthalbmal so hell wie David, einzelne neue fast schwarz. h: mittlere Hautfarbe des Kopfsatzes ---------- */
  haut(h) { if (!h || !h.haut) return null; if (h.hf) return h.hf; const [r, g, b] = h.haut, l = r * .3 + g * .55 + b * .15, k = l > .22 ? Math.pow(.22 / l, .75) : l < .05 ? Math.pow(.05 / l, .7) : 1, /* Farbton zu drei Vierteln auf den gemeinsamen Hautton (R:G 1,76, G:B 1,50) */ x = clamp(Math.pow(1.76 / (r / Math.max(g, .001)), .75), .80, 1.2), y = clamp(Math.pow(1.50 / (g / Math.max(b, .001)), .75), .84, 1.2), f = [x, 1, 1 / y], n = l / Math.max(.001, r * f[0] * .3 + g * .55 + b * f[2] * .15); return h.hf = f.map(v => v * k * n); },

  /* ---------- Safari ----------
     Safari zeichnet createImageBitmap über einen Puffer, der Farben mit der Deckkraft malnimmt. In den Reliefbildern der Kleider steht in der Deckkraft aber, was Metall ist, also fast überall null:
     Farbe weg, Rauheit null, und Gesicht und Hemd glühten weiß (Davids Fund vom 28.12., der Wärter im Keller). Ein Bild von acht Punkten prüft das beim Start; wenn es so ist, gehen solche Bilder über <img>, das behält die Farben. */
  PB: 'UklGRmIAAABXRUJQVlA4WAoAAAAQAAAABwAABwAAQUxQSAwAAAABEAgk+UsPsEBEZG5WUDggMAAAABACAJ0BKggACAAAwBIloAJ0ugH4AfgAA8gA/uoq//3ZPJCJv+Mf/7g32Rc/9SAAAA==', weg: 0,
  alsBild(q) { return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(q), z = () => URL.revokeObjectURL(u); i.onload = () => { const f = () => { i.close = z; ok(i); }; i.decode ? i.decode().then(f, f) : f(); }; i.onerror = () => { z(); no(Error('Bild')); }; i.src = u; }); },
  /* bleibt die Farbe unter Deckkraft null erhalten? */
  haelt(gl, q) { const t = gl.createTexture(), f = gl.createFramebuffer(), p = new Uint8Array(4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(5, 5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.bindTexture(gl.TEXTURE_2D, GLX.tex); return Math.abs(p[0] - 199) < 24 && Math.abs(p[1] - 100) < 24 && Math.abs(p[2] - 220) < 24; },
  async pruef() {
    try { const gl = GLX.gl; if (!gl || GLX.TROCKEN || this.geprueft || typeof createImageBitmap !== 'function') return; this.geprueft = 1; const B = new Blob([Uint8Array.from(atob(this.PB), c => c.charCodeAt(0))], { type: 'image/webp' }), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, a = await createImageBitmap(B, o), gut = this.haelt(gl, a); a.close(); if (gut) return;
      this.weg = 1; const i = await this.alsBild(B); this.bildgut = this.haelt(gl, i); i.close(); if (!this.bildgut) return; /* auch so verloren: Das Zeichenprogramm nimmt dann glatten, matten Stoff an */
      const c0 = window.createImageBitmap.bind(window); window.createImageBitmap = (q, ...r) => { const w = r[r.length - 1]; return q instanceof Blob && r.length === 1 && w && w.premultiplyAlpha === 'none' && !w.resizeWidth ? this.alsBild(q).catch(() => c0(q, ...r)) : c0(q, ...r); };
    } catch (e) { console.warn('Bildprobe', e); }
  },

  /* ---------- Verdeckt: Wer hinter oder in einem Haus steht, wird weder bewegt noch gezeichnet. Vier Blicke auf Kopf, Füße und beide Schultern müssen an einer Wand enden; durch offene Türen sieht man hinein ---------- */
  hv: null, verdeckt(a, c) {
    if (G.zone !== 'world' || a.m && a.m.big) return false; const t = G.t || 0; if (a.vdT !== undefined && t >= a.vdT && t - a.vdT < .12) return a.vd; a.vdT = t; const p = G.p; if (!this.hv || Math.abs(p.x - this.vx) + Math.abs(p.z - this.vz) > 15) { this.vx = p.x; this.vz = p.z; this.hv = []; for (const k in World.houses) { const h = World.houses[k]; if (h && h.w && h.d && Math.abs(h.x - p.x) < 110 && Math.abs(h.z - p.z) < 110) this.hv.push([h, Math.sin(h.ry || 0), Math.cos(h.ry || 0)]); } }
    const dx = a.x - c.x, dz = a.z - c.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * .5, nz = dx / l * .5; let zu = 0; for (const [h, s, k] of this.hv) { const ax = a.x - h.x, az = a.z - h.z, cx = c.x - h.x, cz = c.z - h.z, R = Math.hypot(h.w, h.d) / 2; /* weit neben der Sichtlinie? */ if (Math.abs(ax * dz - az * dx) / l > R + .6) continue;
      for (const [q, y, bit] of [[0, a.y + 1.85, 1], [0, a.y + .25, 2], [1, a.y + 1.1, 4], [-1, a.y + 1.1, 8]]) if (!(zu & bit) && this.wand(h, (ax + nx * q) * k - (az + nz * q) * s, (ax + nx * q) * s + (az + nz * q) * k, cx * k - cz * s, cx * s + cz * k, y - h.y, c.y - h.y)) zu |= bit; if (zu === 15) break; } return a.vd = zu === 15;
  },
  /* trifft die Strecke vom Auge (cx, cz) zum Ziel (ax, az) im Haus eine geschlossene Wand? y über dem Boden des Hauses */
  wand(h, ax, az, cx, cz, ay, cy) {
    const W = h.w / 2, D = h.d / 2, H = h.h || 3.1, dx = ax - cx, dz = az - cz; let t0 = 0, t1 = 1, s0 = '', s1 = ''; for (const [o, d, r, n] of [[cx, dx, W, 'x'], [cz, dz, D, 'z']]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > r) return false; continue; } let a = (-r - o) / d, b = (r - o) / d, sa = n + '-', sb = n + '+'; if (a > b) { [a, b] = [b, a]; [sa, sb] = [sb, sa]; } if (a > t0) { t0 = a; s0 = sa; } if (b < t1) { t1 = b; s1 = sb; } if (t0 >= t1) return false; }
    const zu = (t, w) => { const y = cy + (ay - cy) * t; if (y < -.6 || y > H) return false; if (w !== 'z+') return true; if (h.open) return false; const x = cx + dx * t; return Math.abs(x - (h.dx || 0)) > (h.dw || 1.7) / 2 + .15 || y > 2.35; }; return !!s0 && zu(t0, s0) || !!s1 && zu(t1, s1);
  },
};
/* beim Start der Grafik: Bildprobe für Safari, Augen in den Kopfnetzen */
{ const i0 = GLX.init; GLX.init = function (cv) { const r = i0.call(this, cv); if (r && !this.TROCKEN) { if (typeof KLEID !== 'undefined' && !KLEID.lichtA) { KLEID.lichtA = 1; const m0 = KLEID.menschbau, b0 = KLEID.bild, k0 = KLEID.setzkopf, l0 = KLEID.leute, mal = (a, f) => f ? a.map((v, i) => v * f[i]) : a; KLEID.setzkopf = function (m, L, h, an) { const r = k0.call(this, m, L, h, an); m.hu = mal([...m.hu], LICHT.haut(h)); return r; }; KLEID.leute = function (L, s, h) { const m = l0.call(this, L, s, h); if (m.leib && m.leib.hu) m.leib = { ...m.leib, hu: mal([...m.leib.hu], LICHT.haut(h)) }; return m; }; KLEID.menschbau = function (s, ohne) { const q = m0.call(this, s, ohne); if (s.kopf) try { LICHT.augen(s, q.b); } catch (e) { console.warn('Augen', e); } return q; }; /* Reliefbilder gehen auf Safari immer in ganzer Größe über <img>, verkleinert verlören sie ihre Farben */ KLEID.bild = function (pf, n, k, klein) { return b0.call(this, pf, n, k, LICHT.weg && k === 'b' ? 0 : klein); }; } LICHT.pruef(); cv.addEventListener('webglcontextlost', () => { if (typeof TEMPO !== 'undefined') TEMPO.verloren(); }); if (typeof TEMPO !== 'undefined' && (TEMPO.verluste().length || TEMPO.kannFeld())) this.texN = 512; } return r; }; }
