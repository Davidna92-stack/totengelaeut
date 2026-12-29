'use strict';
/* David: der Held nach echtem Vorbild. Netz, Hautbild und Relief stehen in davidnetz.js.
   Hier werden sie entpackt und in den Körperbau eingehängt. Lädt nach davidnetz.js und vor actors.js. */
const David = {
  da: 0,
  bytes(s) { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; },
  async lade() {
    if (this.da || GLX.TROCKEN || typeof DAVID_DATEN === 'undefined') return; const D = DAVID_DATEN, n = D.n; let p = 0; const roh = this.bytes(D.netz), nimm = (T, k) => { const l = k * T.BYTES_PER_ELEMENT, a = new T(roh.slice(p, p + l).buffer); p += l; return a; };
    this.P = nimm(Int16Array, n * 3); this.I = nimm(Uint16Array, D.i); this.G = nimm(Uint16Array, D.g); this.U = nimm(Uint16Array, n * 2); this.N = nimm(Int8Array, n * 3); this.M = nimm(Uint8Array, n); this.B = nimm(Uint8Array, n * 4); this.W = nimm(Uint8Array, n * 4); this.C = nimm(Uint8Array, n * 3); this.T = D.teile; this.GT = D.grob; this.auge = D.auge;
    const spaet = new Promise((ok, no) => setTimeout(() => no(Error('Hautbild zu langsam')), 12000)); this.bilder = await Promise.race([Promise.all([D.bild, D.relief].map(s => this.bild(new Blob([this.bytes(s)], { type: 'image/webp' })))), spaet]); D.netz = D.bild = D.relief = ''; this.da = 1; this.hoch();
  },
  bild(b) { const alt = () => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; }); return typeof createImageBitmap === 'function' ? createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(alt) : alt(); },
  /* Bilder auf die Grafikkarte; nach einem Verlust des Zeichenbereichs noch einmal */
  hoch() { const gl = GLX.gl; if (!this.da || !gl) return; const t = (q, f) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, f, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return x; }; GLX.david = t(this.bilder[0], gl.SRGB8_ALPHA8); GLX.relief = t(this.bilder[1], gl.RGBA8); gl.activeTexture(gl.TEXTURE0);
    /* das scharfe Gesicht kommt nach, sobald es geladen ist; bis dahin gilt das Bild aus dem Netz */
    if (!GLX.gesicht && !GLX.TROCKEN && location.protocol !== 'file:') NETZ.hol('texturen/r_david_g2.webp', 'blob').then(q => createImageBitmap(q, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(b => { GLX.gesicht = t(b, gl.SRGB8_ALPHA8); gl.activeTexture(gl.TEXTURE0); b.close(); }).catch(e => console.warn('Gesicht', e)); },
  /* Teile des Netzes an einen Körper im Bau anhängen. nur(x, y, z): welche Ecken bleiben; ein Dreieck braucht alle drei. */
  an(b, teile, nur) {
    const { P, N, U, M, B, W, C } = this, neu = new Map(); const e = i => { let j = neu.get(i); if (j !== undefined) return j; j = b.n++; neu.set(i, j); b.v.push(P[i * 3] / 16000, P[i * 3 + 1] / 16000, P[i * 3 + 2] / 16000, N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127, 0, C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255, M[i], ...(M[i] === 17 ? [0, 0] : [U[i * 2] / 655.35, U[i * 2 + 1] / 655.35])); b.sk.push(B[i * 4], B[i * 4 + 1], B[i * 4 + 2], B[i * 4 + 3], W[i * 4] / 255, W[i * 4 + 1] / 255, W[i * 4 + 2] / 255, W[i * 4 + 3] / 255); return j; };
    const ok = i => !nur || nur(P[i * 3] / 16000, P[i * 3 + 1] / 16000, P[i * 3 + 2] / 16000), drei = (L, a, z, o) => { for (let i = a; i < z; i += 3) if (ok(L[i]) && ok(L[i + 1]) && ok(L[i + 2])) o.push(e(L[i]), e(L[i + 1]), e(L[i + 2])); };
    for (const t of teile) { const i0 = b.i.length, l = []; drei(this.I, ...this.T[t], b.i); if (this.GT[t]) { drei(this.G, ...this.GT[t], l); b.gr.push([i0, b.i.length, l]); } else if (t === 'bart') b.gr.push([i0, b.i.length, []]); }
    return b;
  },
};
