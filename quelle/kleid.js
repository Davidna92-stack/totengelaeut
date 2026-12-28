'use strict';
/* Rüstungen nach Bildern: Netz und Farben kommen aus Vorder- und Rückansicht einer gezeichneten Figur (bau/ruestung). Kopf, Hände und Füße bleiben die des Trägers.
   Ein Satz wird erst geladen, wenn ihn jemand in der Nähe trägt. Bis dahin sieht man die gebaute Kleidung. Lädt nach actors.js, david.js und netz.js. */
/* Hände und Hals an das Gesicht angleichen: Helligkeit ganz, Farbstich nur zu einem Teil */
const hauton = (a, b) => { const l = q => q[0] * .3 + q[1] * .55 + q[2] * .15, v = clamp(l(a) / l(b), .62, 1.45); return a.map((c, i) => v * Math.pow(clamp(c / b[i] / v, .7, 1.4), .45)); };
const KLEID = {
  Q: [], S: new Map(), nr: 1, warm: 0,
  /* was vom gebauten Körper bei jedem Satz anders ist: Stiefel, Handschuhe, Umhang. ohne: Teile, die der Satz schon mitbringt */
  A: { pal1: { boots: 0x33271b, glove: 0x2c241c }, pal2: { boots: 0x35312c, glove: 0x2b2927 }, pal3: { boots: 0x3a342b, glove: 0x322e28, um: 0x4e1016 }, soe1: { boots: 0x35281c, glove: 0x2c2118 }, soe2: { boots: 0x2e241a, glove: 0x271e17 }, soe3: { boots: 0x1f1a17, glove: 0x1c1816 }, mag1: { boots: 0x2c241d, glove: 0 }, mag2: { boots: 0x231c18, glove: 0 }, mag3: { boots: 0x2a1512, glove: 0 } },
  ohne: { paul: 0, cuir: 0, pelz: 0, skirt: 0, belt: 0, rune: 0, ep: 0, schal: 0, gurt: 0, binde: 0, krempel: 0, topM: undefined, armS: undefined },
  look(L) { const a = this.A[L.foto] || {}, o = { ...L, ...this.ohne, boots: hex(a.boots || 0x2c241d), glove: a.glove ? hex(a.glove) : 0, cape: a.um && L.cape ? hex(a.um) : 0, gold: undefined }; return o; },
  /* je Bild höchstens eine Figur neu ankleiden, damit nichts ruckt */
  tick() { this.vorab(); this.feintick(); const L = this.Q.shift(); if (L && BODY.has(L)) { const m = BODY.get(L); BODY.delete(L); bodyMesh(L); if (!m.geteilt) GLX.frei(m); } }, KEEP: new Set([3, 6, 9, 12, 15, 19, 20, 21, 22, 23]), pf: 'texturen/',
  /* liefert den Satz, wenn er da ist, sonst null; stößt das Laden an */
  hol(n, klein) {
    let s = this.S.get(n); if (s) { s.t = G.t || 0; return s.da ? s : null; } if (this.warm || GLX.TROCKEN || location.protocol === 'file:' && !window.KLEIDPFAD || (this.fehl[n] || 0) > (G.t || 0)) return null;
    s = { name: n, da: 0, t: G.t || 0, kl: klein ? 1 : 0 }; this.S.set(n, s); const pf = window.KLEIDPFAD || this.pf, gl = GLX.gl; (async () => {
      /* neue Sätze (echte Modelle) gibt es verdichtet: ein Zehntel Speicher, kein Auspacken, volle Schärfe auch in der Ferne */ const as = this.NEU.test(n) && this.kannAstc(); if (as) { s.as = 1; s.kl = 0; }
      const [d, a, b] = await Promise.all([NETZ.hol(`${pf}r_${this.datei(n)}.bin`), ...(as ? [NETZ.hol(`${pf}r_${this.datei(n)}.az`).then(q => new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())] : ['a', 'b'].map(k => this.bild(pf, n, k, klein)))]);
      const L = new DataView(d).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, L))); let o = 4 + L; const nimm = (T, l) => { const q = new T(d.slice(o, o + l * T.BYTES_PER_ELEMENT)); o += l * T.BYTES_PER_ELEMENT; o += (4 - o % 4) % 4; return q; };
      Object.assign(s, k, { P: nimm(Int16Array, k.n * 3), U: nimm(Uint16Array, k.n * 2), R: nimm(Uint16Array, k.n), K: nimm(Uint8Array, k.n), A: nimm(Uint8Array, k.n), B: nimm(Uint8Array, k.n * 4), W: nimm(Uint8Array, k.n * 4), I: nimm(Uint16Array, k.t * 3), N: k.nrm ? nimm(Int8Array, k.n * 3) : null, I2: k.t2 ? nimm(Uint16Array, k.t2 * 3) : null });
      /* n und t der Datei sind Punkte und Dreiecke: Der Name steht deshalb in name, die Zeit wird hier neu gesetzt */ s.name = n; s.t = G.t || 0; if (as) { [s.a, s.b] = this.texAstc(a); } else { s.a = this.tex(a); s.b = this.tex(b); a.close(); b.close(); } s.da = 1; for (const [L2] of BODY) if (L2.foto === n && !L2.basis || L2.kopfb === n && !L2.basis) this.Q.push(L2); this.raeum(n);
    })().catch(e => { console.warn('Kleid', n, e); this.S.delete(n); this.fehl[n] = (G.t || 0) + 45; }); return null;
  },
  /* Sind alle diese Sätze da? Stößt das Laden an, für Szenen und den Titel */
  bereit(L) { let ok = 1; for (const n of L) if (n && this.hat(n) && !this.hol(n)) ok = 0; return ok; },
  fehl: {}, LG: 90, NEU: /^(kr(?!ei\d)|q)/, DA: null, VN: {},
  /* gibt es diesen Satz aus dem Atelier schon? Alte Sätze gelten immer als da; die Liste steht in kleidstand.js */
  hat(n) { return !n || !this.NEU.test(n) || !!(this.DA && this.DA.has(n)); },
  datei(n) { const v = this.VN[n]; return v ? n + '_' + v : n; },
  kannAstc() { if (this.kA === undefined) this.kA = !!(GLX.gl && !GLX.TROCKEN && window.DecompressionStream && GLX.gl.getExtension('WEBGL_compressed_texture_astc')); if (this.weich === undefined && GLX.gl && !GLX.TROCKEN) { /* Rechnet das Gerät ohne Grafikkarte, liegen verdichtete Bilder ausgepackt im Speicher: dann zwölfmal so viel zählen */ const d = GLX.gl.getExtension('WEBGL_debug_renderer_info'); this.weich = /swiftshader|llvmpipe|software/i.test(String(GLX.gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : GLX.gl.RENDERER))) ? 1 : 0; } return this.kA; },
  /* Inhalt siehe bau/atelier/astc.py: Kopfzeile, dann alle Verkleinerungen von Farbe und Relief hintereinander */
  texAstc(d) {
    const gl = GLX.gl, L = new DataView(d).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, L))); let o = 4 + L; return k.map(q => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, t); q.m.forEach(([w, h, n], i) => { gl.compressedTexImage2D(gl.TEXTURE_2D, i, q.f, w, h, 0, new Uint8Array(d, o, n)); o += n; }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, q.m.length - 1); this.art(t); return t; });
  },
  art(t) { const gl = GLX.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + w], gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); },
  /* Leute in der Ferne tragen Bilder in halber Größe, erst in der Nähe kommen die scharfen */
  bild(pf, n, k, klein) { return NETZ.hol(`${pf}r_${this.datei(n)}${k}.webp`, 'blob').then(async q => { const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (!klein) return createImageBitmap(q, o); const w = (n[0] === 'k' ? 512 : 512) / (k === 'a' ? 1 : 2); return createImageBitmap(q, { ...o, resizeWidth: w, resizeHeight: n[0] === 'k' ? w / 2 : w, resizeQuality: 'medium' }).catch(() => createImageBitmap(q, o)); }); },
  wz: 0, wechsel(s, klein) {
    if (s.as || s.lw || !s.da || s.weg || !!s.kl === !!klein || this.wz > 1 || performance.now() < (s.lz || 0)) return; s.lw = 1; this.wz++; const pf = window.KLEIDPFAD || this.pf, gl = GLX.gl;
    /* erst ist das Neue ganz fertig, dann geht das Alte; zwischen beiden Bildern eine kleine Pause, damit nichts ruckt */
    Promise.all(['a', 'b'].map(k => this.bild(pf, s.name, k, klein))).then(async ([a, b]) => { const na = this.tex(a); a.close(); await NETZ.warte(35); const nb = this.tex(b); b.close(); if (s.weg) { gl.deleteTexture(na); gl.deleteTexture(nb); return; } const oa = s.a, ob = s.b; s.a = na; s.b = nb; s.kl = klein ? 1 : 0; gl.deleteTexture(oa); gl.deleteTexture(ob); })
      .catch(() => { s.lz = performance.now() + 20000; }).then(() => { s.lw = 0; this.wz--; });
  },
  mb: s => s.as ? (s.kopf ? 1.7 : 3.6) * (KLEID.weich ? 12 : 1) : (s.kopf ? s.rb ? 14 : 3.5 : 7) * (s.kl ? .25 : 1),
  /* unterwegs, aber noch nicht da: so lange zeichnet man in der Ferne lieber niemanden als erst jemand anderen */
  wartet(L) { const w = n => { if (!n) return 0; const s = this.S.get(n); return s ? !s.da : !((this.fehl[n] || 0) > (G.t || 0)); }; return !this.warm && !GLX.TROCKEN && location.protocol !== 'file:' && (w(L.foto) || w(L.kopfb)); },
  tex(q) { const gl = GLX.gl; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + w], gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t; },
  /* jemand trägt noch die gebaute Kleidung: Satz laden, dann umziehen */
  wunsch(L) { if (this.warm || L.basis || L.fem && !L.kopfb || L.trunk || L.bones || L.ghost) return; if (L.kopfb) this.hol(L.kopfb); const s = this.S.get(L.foto); if (!s) this.hol(L.foto); else if (s.da && !this.Q.includes(L)) this.Q.push(L); },
  /* einmal je Sekunde: wer bald zu sehen ist, wird schon jetzt eingekleidet */
  vorab() {
    if ((this.vt = (this.vt || 0) + 1) % 30 || !G.p || !G.actors) return; const p = G.p, W = new Map(), leute = new Set(), t = G.t || 0; for (const a of G.actors) { const L = a.look; if (!L || !L.foto || a.zone !== G.zone) continue; const d = Math.max(Math.abs(a.x - p.x), Math.abs(a.z - p.z)); if (d > (this.weich ? 32 : this.LG)) continue; for (const n of [L.foto, L.kopfb]) if (n) { if (!(W.get(n) <= d)) W.set(n, d); if (L.mensch || n === L.kopfb) leute.add(n); else leute.delete(n); } if (!L.basis) { const m = BODY.get(L); if (m && (!m.kleid || L.kopfb && !m.zu)) this.wunsch(L); } }
    /* die nächsten zuerst, höchstens vier zugleich unterwegs */ let offen = 0, kl = 0; for (const s of this.S.values()) { if (!s.da) offen++; kl += s.da ? this.mb(s) : 0; } for (const [n, d] of [...W].sort((a, b) => a[1] - b[1])) { const s = this.S.get(n), m = leute.has(n); if (s) { s.t = t; if (d < 18) s.tf = t; if (m && s.kl && d < 14 && kl < 175) this.wechsel(s, 0); } else if (offen < 4 && !((this.fehl[n] || 0) > t)) { offen++; this.hol(n, m && d > 14); } }
    /* wer lange fern war, gibt die scharfen Bilder zurück */ if (kl > 110) for (const s of this.S.values()) if (s.da && !s.kl && !s.lw && (s.kopf || s.an) && t - (s.tf || 0) > (kl > 150 ? 6 : 25)) { this.wechsel(s, 1); break; }
    /* feine Netze gehen wieder, wenn lange niemand mehr nah war */ for (const s of this.S.values()) if (s.vm && t - (s.tf || 0) > 40) for (const k in s.vm) if (k[0] === 'f' && k.includes('_')) { GLX.frei(s.vm[k]); delete s.vm[k]; }
    /* in ruhigen Augenblicken alle übrigen Leute in kleiner Fassung vorholen, dann taucht niemand mehr verspätet auf */ if (!offen && !G.fight && G.mode === 'play' && kl < 140 && typeof Menschen !== 'undefined') { const n = Menschen.vorrat(); if (n) this.hol(n, 1); }
  },
  /* Speicher: höchstens etwa 190 MB Bilder, der am längsten ungenutzte Satz geht */
  raeum(neu) { const alter = s => s.t > (G.t || 0) + 1 ? 999 : (G.t || 0) - s.t, da = [...this.S.values()].filter(s => s.da); let g = da.reduce((q, s) => q + this.mb(s), 0); da.sort((a, b) => alter(b) - alter(a)); for (const s of da) { if (g <= (this.weich ? 330 : 190)) return; if (s.name === neu || alter(s) < 20) continue; g -= this.mb(s); this.fort(s); } },
  /* einen Satz ganz freigeben: Bilder, Netze und jeder, der ihn trägt. Wer ihn wieder braucht, wird beim nächsten Zeichnen neu eingekleidet */
  fort(s) { const gl = GLX.gl; s.weg = 1; gl.deleteTexture(s.a); gl.deleteTexture(s.b); if (this.S.get(s.name) === s) this.S.delete(s.name); for (const [L2, m] of BODY) if (m.kleid === s || m.zu && m.zu.kleid === s) { BODY.delete(L2); if (!m.geteilt) GLX.frei(m); } for (const q of [s.vm, s.tm]) for (const k in q) GLX.frei(q[k]); s.vm = s.tm = null; },
  /* Leute nach Bildern: ein Netz je Satz für alle, die ihn tragen. ohne: der Körper ohne seinen gemalten Kopf. Farben von Stoff, Haut und Haar kommen erst beim Zeichnen dazu (pers) */
  mensch(s, ohne) {
    /* Sätze aus dem Atelier bringen Hände, Schuhe und Kragen selbst mit und passen genau auf das Skelett */
    if (s.eig) { const v = s.vm ||= {}; if (v.ganz) return v.ganz; const { b, fern } = this.menschbau(s, 0), m = GLX.mesh(b.v, b.i, b.sk, fern); m.nv = b.n; Haende.auf(); m.hB = Haende.B; m.kleid = s; m.geteilt = 1; return v.ganz = m; }
    const k = ohne ? 'leib' : 'ganz', alt = (s.vm ||= {})[k]; if (alt) return alt; const { b, fern, za } = this.menschbau(s, ohne), m = GLX.mesh(b.v, b.i, b.sk, fern); m.nv = b.n; if (za) { m.inv = za.inv; m.sch = za.sch; m.hB = za.B; } m.kleid = s; m.fk = 'f_' + k; m.fb = () => this.menschbau(s, ohne).b; m.geteilt = 1; return s.vm[k] = m;
  },
  menschbau(s, ohne) {
    const b = new SB(), f = s.s / 32767, n = s.n, weg = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = s.P[i * 3] * f, y = s.P[i * 3 + 1] * f + .92, z = s.P[i * 3 + 2] * f, y3 = s.R[i] / 10000, q = s.A[i]; let W, B, sw = 0; if (ohne && (y > 1.503 || y > 1.475 && Math.abs(x) < .066)) weg[i] = 1;
      if (y3) { const q1 = clamp((.88 - y3) / .60, 0, .50), li = smooth(-.12, .12, x), kn = 0; B = [0, 10, 13, li > .5 ? 11 : 14]; W = [1 - q1, q1 * li * (li > .5 ? 1 - kn : 1), q1 * (1 - li) * (li > .5 ? 1 : 1 - kn), q1 * Math.max(li, 1 - li) * kn]; sw = clamp((.86 - y3) / .7, 0, .8); }
      else { B = [0, 1, 2, 3].map(j => s.B[i * 4 + j]); W = [0, 1, 2, 3].map(j => s.W[i * 4 + j] / 255); }
      const g = W[0] + W[1] + W[2] + W[3] || 1, l0 = Math.hypot(s.N[i * 3], s.N[i * 3 + 1], s.N[i * 3 + 2]), l = l0 || 1; b.v.push(x, y, z, s.N[i * 3] / l, l0 ? s.N[i * 3 + 1] / l : 1, s.N[i * 3 + 2] / l, sw, 1, q & 6 ? 0 : 1, q & 2 ? 0 : 1, q & 1 ? 25 : 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); b.sk.push(...B, ...W.map(w => w / g)); b.n++;
    }
    if (s.eig) { b.i = Array.from(s.I); b.n0 = b.n; return { b, fern: s.I2 ? Array.from(s.I2) : undefined, za: null }; }
    this.glatt(b); const n0 = b.n; const sieb = I => { const o = []; for (let t = 0; t < I.length; t += 3) if (!(weg[I[t]] && weg[I[t + 1]] && weg[I[t + 2]])) o.push(I[t], I[t + 1], I[t + 2]); return o; }; b.i = sieb(s.I); const fern = s.I2 ? sieb(s.I2) : undefined; let za = null; if (s.an) { za = Haende.arme(b); b.i = Haende.ersetze(b, b.i, za); } b.n0 = n0; return { b, fern, za };
  },
  /* Nähte glätten: Punkte am selben Ort bekommen dieselbe Richtung, dann läuft das Licht rund über die Naht. Zeigen sie voneinander weg, berühren sich nur zwei Lagen: Die bleiben getrennt */
  glatt(b) {
    const v = b.v, n = v.length / 13, M = new Map(), hart = b.hart = new Uint8Array(n); for (let i = 0; i < n; i++) { const k = i * 13, q = ((Math.round(v[k] * 4000) + 8192) * 16384 + Math.round(v[k + 1] * 4000) + 2048) * 16384 + Math.round(v[k + 2] * 4000) + 8192, L = M.get(q); if (L) L.push(i); else M.set(q, [i]); }
    for (const L of M.values()) if (L.length > 1) { const G = []; for (const i of L) { const k = i * 13 + 3; let g = G.find(g => g.x * v[k] + g.y * v[k + 1] + g.z * v[k + 2] > -.45 * Math.hypot(g.x, g.y, g.z)); if (!g) G.push(g = { x: 0, y: 0, z: 0, l: [] }); g.x += v[k]; g.y += v[k + 1]; g.z += v[k + 2]; g.l.push(i); } for (const g of G) { const l = Math.hypot(g.x, g.y, g.z); if (l > .05) for (const i of g.l) { const k = i * 13 + 3; v[k] = g.x / l; v[k + 1] = g.y / l; v[k + 2] = g.z / l; } } if (G.length > 1) for (const i of L) hart[i] = 1; }
  },
  /* Aus der Nähe wird jedes Dreieck in vier geteilt und die neuen Punkte legen sich auf die gewölbte Fläche: Schultern, Arme und Köpfe haben keine Ecken mehr */
  feiner(m) { const s = m.kleid; if (!s || s.weg || !m.fk) return null; const V = s.vm ||= {}; if (V[m.fk]) return V[m.fk]; const f = this.teile(m.fb()), q = GLX.mesh(f.v, f.i, f.sk); q.geteilt = 1; return V[m.fk] = q; },
  /* ab und zu eine Figur in der Nähe verfeinern, die nächste zuerst; der Rest bleibt, wie er ist */
  ft: 0, feintick() { if (++this.ft % 5 || GLX.TROCKEN || !G.nah) return; const c = G.cam; let b = null, w = 1e9; for (const a of G.nah) { const r = a.rec; if (!r || !r.b || a.zone !== G.zone) continue; const d = Math.hypot(a.x - c.x, a.z - c.z) / Math.max(1, r.b.cr / 1.7); if (d > 8 || d > w) continue; for (const o of [r.b, r.b2]) if (o && o.mesh.fk && o.mesh.n && !o.mesh.kleid.weg && !(o.mesh.kleid.vm && o.mesh.kleid.vm[o.mesh.fk])) { b = o.mesh; w = d; break; } } if (b) this.feiner(b); },
  teile(b, ab = 0) {
    const v = b.v, sk = b.sk, n = v.length / 13, n0 = b.n0 || n, hart = b.hart, K = new Map(), V = v.slice(), S = sk.slice(), J = [], I = b.i, idx = [0, 0, 0, 0, 0, 0, 0, 0], gew = [0, 0, 0, 0, 0, 0, 0, 0]; let z = n;
    const mitte = (a, c) => {
      if (a > c) { const t = a; a = c; c = t; } const k = a * 65536 + c; let q = K.get(k); if (q !== undefined) return q; q = z++; K.set(k, q); const A = a * 13, C = c * 13; let x = (v[A] + v[C]) / 2, y = (v[A + 1] + v[C + 1]) / 2, w = (v[A + 2] + v[C + 2]) / 2, nx = v[A + 3] + v[C + 3], ny = v[A + 4] + v[C + 4], nz = v[A + 5] + v[C + 5]; const l = Math.hypot(nx, ny, nz) || 1;
      if (!hart[a] && !hart[c] && l > .7) { const pa = (x - v[A]) * v[A + 3] + (y - v[A + 1]) * v[A + 4] + (w - v[A + 2]) * v[A + 5], pc = (x - v[C]) * v[C + 3] + (y - v[C + 1]) * v[C + 4] + (w - v[C + 2]) * v[C + 5]; let dx = -.28 * (pa * v[A + 3] + pc * v[C + 3]), dy = -.28 * (pa * v[A + 4] + pc * v[C + 4]), dz = -.28 * (pa * v[A + 5] + pc * v[C + 5]); const d = Math.hypot(dx, dy, dz), g = .16 * Math.hypot(v[A] - v[C], v[A + 1] - v[C + 1], v[A + 2] - v[C + 2]), f = d > g ? g / d : 1; x += dx * f; y += dy * f; w += dz * f; }
      V.push(x, y, w, nx / l, ny / l, nz / l, (v[A + 6] + v[C + 6]) / 2, /* Kennung für Haut, Haar und Stoff nicht mischen */ Math.min(v[A + 7], v[C + 7]), Math.min(v[A + 8], v[C + 8]), Math.min(v[A + 9], v[C + 9]), v[A + 10], (v[A + 11] + v[C + 11]) / 2, (v[A + 12] + v[C + 12]) / 2);
      /* Gelenke beider Punkte zusammenlegen, die vier stärksten bleiben */ let m = 0; for (const o of [a * 8, c * 8]) for (let j = 0; j < 4; j++) { const g = sk[o + 4 + j]; if (!(g > .001)) continue; const h = sk[o + j]; let t = 0; while (t < m && idx[t] !== h) t++; if (t === m) { idx[m] = h; gew[m++] = g / 2; } else gew[t] += g / 2; } let su = 0; const o = S.length; for (let j = 0; j < 4; j++) { let t = -1; for (let i = 0; i < m; i++) if (gew[i] > 0 && (t < 0 || gew[i] > gew[t])) t = i; if (t < 0) { S.push(S[o] || 0); gew[7] = 0; } else { S.push(idx[t]); su += gew[t]; } W4[j] = t < 0 ? 0 : gew[t]; if (t >= 0) gew[t] = 0; } /* die Summe bleibt erhalten, bei Tieren steckt darin die Länge des Fells */ let g2 = 0; for (let j = 4; j < 8; j++) g2 += (sk[a * 8 + j] + sk[c * 8 + j]) / 2; for (let j = 0; j < 4; j++) S.push(W4[j] / (su || 1) * g2); return q;
    }, W4 = [0, 0, 0, 0];
    for (let t = 0; t < I.length; t += 3) { const a = I[t], c = I[t + 1], d = I[t + 2]; if (a >= n0 && c >= n0 && d >= n0 || a < ab) { J.push(a, c, d); continue; } const e = mitte(a, c), f = mitte(c, d), g = mitte(d, a); J.push(a, e, g, e, c, f, g, f, d, e, f, g); } return { v: V, sk: S, i: J };
  },

  /* Kopfsatz h auf einen Körper setzen: an = Verschiebung und Größe, ges = Kiefer- und Lidmaße an ihrem neuen Ort */
  setzkopf(m, L, h, an) {
    const sc = (an[3] ? 1 + .35 * (an[3] / h.ipd - 1) : 1) * (L.kopfs || 1), o = [an[0], an[4] - h.kinn * sc, an[5] || 0]; m.zu = this.mensch(h, 0); m.an = [...o, sc]; m.ges = [h.ges[0] * sc + o[1], h.ges[1] * sc + o[2], h.ges[2] * sc]; const lk = L.hautk || 1; m.ha = L.haar || EINS3; m.hu = L.fahl ? L.fahl.map(q => q * lk) : [lk, lk, lk];
  },
  leute(L, s, h) {
    const m = Object.create(this.mensch(s, h ? 1 : 0)); m.geteilt = 1; m.kleid = s; m.ton = L.ton || EINS3; m.hu = EINS3; m.ha = EINS3; if (h) { this.setzkopf(m, L, h, s.an || [0, 1.66, .1, .072, 1.53]); if (s.haut && h.haut) { m.leib = { ton: m.ton, ha: EINS3, hu: L.fahl ? hauton(h.haut, s.haut).map((q, i) => q * L.fahl[i]) : hauton(h.haut, s.haut) }; } } else m.ges = s.ges; return m;
  },
  /* Vierbeiner nach Bildern (bau/figuren/tier.py): ein Netz je Satz, Gelenke und Maße stehen in der Kopfzeile. Stoff 27 ist Fell, 24 ein dünnes Blatt mit Ausschnitt, 25 glatt */
  tier(s, art, ft = [1, 1, 1], roh) {
    const tk = ft.join(), alt = (s.tm ||= {})[tk]; if (alt && !roh) return alt; const T = s.tier, b = new SB(), f = s.s / 32767, n = s.n, id = A.id(), rel = (p, x, y, z) => { const q = new Float32Array(p); A.tr(q, x, y, z); return q; };
    for (let i = 0; i < n; i++) { b.v.push(s.P[i * 3] * f, s.P[i * 3 + 1] * f, s.P[i * 3 + 2] * f, s.N[i * 3] / 127, s.N[i * 3 + 1] / 127, s.N[i * 3 + 2] / 127, 0, ft[0], ft[1], ft[2], [27, 24, 25][s.A[i]], s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); for (let k = 0; k < 4; k++) b.sk.push(s.B[i * 4 + k]); /* Summe der Gewichte ist hier die Länge des Fells */ for (let k = 0; k < 4; k++) b.sk.push(s.W[i * 4 + k] / 255); b.n++; }
    for (const i of s.I) b.i.push(i); this.glatt(b); if (roh) return b; const B = [rel(id, 0, T.H, T.z[0]), rel(id, 0, T.H, T.z[1]), rel(id, 0, T.H, T.z[2]), rel(id, 0, ...T.hals), rel(id, 0, ...T.ko), rel(id, 0, ...T.ki)];
    for (let i = 0; i < 4; i++) { const q = i % 2 ? -1 : 1, v = i < 2, l = v ? T.lf : T.lh, u = rel(id, q * (v ? T.fx : T.hx), T.H + (v ? T.fy : T.hy), v ? T.fz : T.hz); B.push(u, rel(u, 0, -l[0], 0), rel(u, 0, -l[0] - l[1], 0)); }
    const [ty, tz, tl] = T.schwanz; B.push(rel(id, 0, ty, tz), rel(id, 0, ty, tz - tl * .36), rel(id, 0, ty, tz - tl * .70)); const m = GLX.mesh(b.v, b.i, b.sk); m.nv = b.n; m.kleid = s; m.B = B; m.inv = B.map(invA); m.S = { ...QSPEC[art] || QSPEC.wolf, H: T.H, l: T.l, lf: T.lf, lh: T.lh, hf: T.hf, hh: T.hh, fx: T.fx, hx: T.hx, fy: T.fy, hy: T.hy, fur: T.fell, spines: 0 }; m.fk = 'ft_' + tk; m.fb = () => this.tier(s, art, ft, 1); return s.tm[tk] = m;
  },
  /* L: Aussehen, basis: Netzbauer mit dem gebauten Körper; daraus bleiben Kopf, Hände, Füße und Umhang */
  netz(L, s, basis, roh) {
    /* Ungeheuer bringen alles selbst mit, auch Kopf, Hände und Füße (s.voll) */
    const tk = s.voll && !basis ? (L.fotoT || [1, 1, 1]).join() : ''; if (tk && !roh && s.vm && s.vm[tk]) return s.vm[tk];
    basis = basis || { v: [], sk: [], i: [] }; const DV = !!basis.dv, M = DV ? bindD : bindH, b = new SB(), v = basis.v, sk = basis.sk, neu = new Int32Array(v.length / 13).fill(-1), dom = i => { let q = 0; for (let k = 1; k < 4; k++) if (sk[i * 8 + 4 + k] > sk[i * 8 + 4 + q]) q = k; return sk[i * 8 + q]; };
    const kb = L.kopfb && (this.S.get(L.kopfb) || 0).da, um = i => { if (L.cape) for (let k = 0; k < 4; k++) { const q = sk[i * 8 + k]; if (q > 15 && q < 19) return true; } return false; }; /* Umhang samt der Reihen, die noch an der Brust hängen */
    /* Atelier-Sätze am Helden: nur sein Kopf bleibt; Arme, Hände und Beine bringt das Kleid mit, an seine Haut angeglichen */ const eig = s.eig;
    const gut = i => { const k = dom(i), y = v[i * 13 + 1]; if (eig) return k === 3 || k > 18 && k < 27 || y > 1.545 && k < 4; if (kb && !(i >= basis.hutab) && (k === 3 && y > 1.47 || y > 1.50 && k < 4 || y > 1.475 && k < 4 && Math.abs(v[i * 13]) < .066)) return false; return this.KEEP.has(k) || k > 23 || y > 1.545 || um(i); };
    const setz = i => { if (neu[i] < 0) { neu[i] = b.n++; const u1 = um(i), y = v[i * 13 + 1]; for (let k = 0; k < 13; k++) b.v.push(v[i * 13 + k] + (u1 && k === 2 ? -.030 - .045 * smooth(.95, 1.40, y) : 0)); /* der Umhang fällt über den Rückenpanzer */ for (let k = 0; k < 8; k++) b.sk.push(sk[i * 8 + k]); } return neu[i]; };
    for (let t = 0; t < basis.i.length; t += 3) { const [x, y, z] = [basis.i[t], basis.i[t + 1], basis.i[t + 2]]; if (gut(x) && gut(y) && gut(z)) b.i.push(setz(x), setz(y), setz(z)); }
    /* das Netz des Satzes in die Ruhelage dieses Skeletts bringen */
    const f = s.s / 32767, P = [], n = s.n; for (let i = 0; i < n; i++) P.push(A.pt(M[s.K[i]], s.P[i * 3] * f, s.P[i * 3 + 1] * f, s.P[i * 3 + 2] * f)); const N = new Map(), fest = s.N, key = p => `${Math.round(p[0] * 700)},${Math.round(p[1] * 700)},${Math.round(p[2] * 700)}`; if (!fest) for (let t = 0; t < s.I.length; t += 3) { const a = P[s.I[t]], c = P[s.I[t + 1]], d = P[s.I[t + 2]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const e of [a, c, d]) { const k = key(e); let m = N.get(k); if (!m) N.set(k, m = [0, 0, 0]); m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; } }
    const o = b.n, ft0 = L.fotoT || [1, 1, 1], fh = eig && DV ? hauton([.372, .202, .130], s.haut || [.345, .19, .145]).map(Math.sqrt) : ft0; let ft = ft0; for (let i = 0; i < n; i++) {
      let p = P[i]; const q = fest ? [fest[i * 3], fest[i * 3 + 1] || (fest[i * 3] || fest[i * 3 + 2] ? 0 : 1), fest[i * 3 + 2]] : N.get(key(p)) || [0, 0, 1], l = Math.hypot(...q) || 1, y3 = s.R[i] / 10000; let W, B, sw = 0;
      if (y3) { /* Rock: oben am Becken, nach unten folgt er den Beinen und weht */ const q1 = clamp((.88 - y3) / .42, 0, .82), li = smooth(-.07, .07, p[0]), kn = clamp((.50 - y3) / .30, 0, .55); B = [0, 10, 13, li > .5 ? 11 : 14]; W = [1 - q1, q1 * li * (li > .5 ? 1 - kn : 1), q1 * (1 - li) * (li > .5 ? 1 : 1 - kn), q1 * Math.max(li, 1 - li) * kn]; sw = clamp((.86 - y3) / .7, 0, .8); }
      else { B = [0, 1, 2, 3].map(k => s.B[i * 4 + k]); W = [0, 1, 2, 3].map(k => s.W[i * 4 + k] / 255); }
      if (eig && DV) { /* Ruhelage der Leute in Davids breitere Schultern umrechnen */ const e = [0, 0, 0]; let gs = 0; for (let k = 0; k < 4; k++) if (W[k]) { const h = B[k] > 29 ? 9 : B[k] > 26 ? 6 : B[k], u = A.pt(invH[h], p[0], p[1], p[2]), w = A.pt(bindD[h], ...u); for (let c = 0; c < 3; c++) e[c] += w[c] * W[k]; gs += W[k]; } p = e.map(c => c / (gs || 1)); }
      const g = W[0] + W[1] + W[2] + W[3] || 1; ft = s.A[i] & 2 ? fh : ft0; b.v.push(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, sw, ft[0], ft[1], ft[2], s.A[i] & 1 ? 25 : 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); b.sk.push(...B, ...W.map(x => x / g)); b.n++;
    }
    if (eig) { for (let t = 0; t < s.I.length; t += 3) { const x = s.I[t]; b.i.push(o + x, o + s.I[t + 1], o + s.I[t + 2]); } const m = GLX.mesh(b.v, b.i, b.sk); m.nv = b.v.length / 13; m.kleid = s; Haende.auf(); m.hB = Haende.gelenke(M); return m; }
    for (const i of s.I) b.i.push(o + i); this.glatt(b); if (roh) return b; /* der Held steht immer vor der Kamera: seine Rüstung ist gleich fein */ const e = DV && !GLX.TROCKEN ? this.teile(b, o) : b, m = GLX.mesh(e.v, e.i, e.sk, tk && s.I2 ? Array.from(s.I2) : undefined); m.nv = e.v.length / 13; m.kleid = s; if (tk) { m.geteilt = 1; m.fk = 'f_' + tk; m.fb = () => this.netz(L, s, null, 1); (s.vm ||= {})[tk] = m; } return m;
  },
};
