'use strict';
/* Bilder, die Safari verdirbt. Fund und Lösung vom Lichtmeister, 28.12. Lädt direkt nach engine.js. Kommt später mit licht.js, dann entfällt diese Datei. */
const SAFARI = {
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
  }
};
{ const i0 = GLX.init; GLX.init = function (cv) { const r = i0.call(this, cv); if (r && !this.TROCKEN) SAFARI.pruef(); return r; }; }
