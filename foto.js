'use strict';
/* Fototexturen: gescannte Oberflächen (Poly Haven, CC0) ersetzen die errechneten Schichten für Boden, Fels, Mauern, Holz, Dach, Putz, Rinde, Stoff und Leder.
   Je Schicht drei Bilder: a Farbe um den Mittelwert, b Neigung und Höhe, c Rauheit und Verdeckung. Ohne Netz bleiben die errechneten Schichten. Lädt nach engine.js. */
const FOTO = {
  /* Farbmittel je Schicht: Die Farben der Welt sind darauf abgestimmt, das Foto liefert nur die Struktur. Vierter Wert: Zuschlag zur Rauheit */
  F: { 0: [.29, .29, .20, .2], 1: [.35, .30, .24, 0], 2: [.40, .38, .35, 0], 3: [.40, .39, .36, .05], 4: [.45, .43, .40, .12], 5: [.43, .39, .34, .05], 6: [.43, .39, .34, .22], 7: [.38, .35, .31, 0], 8: [.41, .39, .35, .04], 9: [.50, .48, .45, 0], 10: [.38, .35, .31, 0], 11: [.46, .46, .46, .22], 12: [.45, .43, .42, .02], 17: [.43, .39, .33, .36] },
  L: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 17], da: 0,
  async lade(sag) {
    const gl = GLX.gl; if (this.da || GLX.TROCKEN || !gl || location.protocol === 'file:' && !window.FOTOPFAD) return; const pf = window.FOTOPFAD || 'texturen/'; let n = 0;
    const bild = async u => { const r = await fetch(pf + u); if (!r.ok) throw Error(u); return David.bild(await r.blob()); }, holen = l => Promise.all(['a', 'b', 'c'].map(s => bild(`t${String(l).padStart(2, '0')}${s}.webp`))).then(B => { if (sag) sag(++n / this.L.length); return B; });
    const p = this.prog || (this.prog = this.bau(gl)), N = GLX.texN || 512, fb = gl.createFramebuffer(), T3 = gl.TEXTURE_2D_ARRAY, tex = q => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    /* drei Schichten zugleich laden, jede fertige sofort in die Texturfelder malen */
    const W = this.L.slice(), arbeiter = async () => { while (W.length) { const l = W.shift(); let B; try { B = await holen(l); } catch (e) { continue; } gl.activeTexture(gl.TEXTURE0); const t = B.map(tex); const F = this.F[l]; gl.useProgram(p.p); gl.bindVertexArray(GLX.empty); for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t[i]); } gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); for (const [z, k] of [[GLX.tA, 0], [GLX.tN, 1]]) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, z, 0, l); gl.uniform1i(p.k, k); gl.uniform4f(p.f, F[0] / .49, F[1] / .49, F[2] / .49, F[3]); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); t.forEach(x => gl.deleteTexture(x)); B.forEach(x => x.close && x.close()); this.da++; } };
    const zeit = new Promise(r => setTimeout(r, 25000)); await Promise.race([Promise.all([arbeiter(), arbeiter(), arbeiter()]), zeit]); gl.activeTexture(gl.TEXTURE0); if (this.da) for (const t of [GLX.tA, GLX.tN]) { gl.bindTexture(T3, t); gl.generateMipmap(T3); } gl.deleteFramebuffer(fb); gl.bindVertexArray(null);
  },
  bau(gl) {
    const p = gl.createProgram(), s = (t, q) => { const h = gl.createShader(t); gl.shaderSource(h, q); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error('Foto: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); };
    s(gl.VERTEX_SHADER, '#version 300 es\nout vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}');
    s(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D a,b,c;uniform int k;uniform vec4 f;void main(){vec4 B=texture(b,u);if(k==0)o=vec4(texture(a,u).rgb*f.rgb,B.b);else{vec4 C=texture(c,u);o=vec4(B.rg,min(C.r+f.a,.98),mix(1.,C.g,.85));}}');
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Foto: ' + gl.getProgramInfoLog(p)); gl.useProgram(p); ['a', 'b', 'c'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i)); return { p, k: gl.getUniformLocation(p, 'k'), f: gl.getUniformLocation(p, 'f') };
  },
};
