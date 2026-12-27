'use strict';
/* Rüstungen nach Bildern: Netz und Farben kommen aus Vorder- und Rückansicht einer gezeichneten Figur (bau/ruestung). Kopf, Hände und Füße bleiben die des Trägers.
   Ein Satz wird erst geladen, wenn ihn jemand in der Nähe trägt. Bis dahin sieht man die gebaute Kleidung. Lädt nach actors.js, david.js und netz.js. */
const KLEID = {
  Q: [], S: new Map(), nr: 1, warm: 0,
  /* was vom gebauten Körper bei jedem Satz anders ist: Stiefel, Handschuhe, Umhang. ohne: Teile, die der Satz schon mitbringt */
  A: { pal1: { boots: 0x33271b, glove: 0x2c241c }, pal2: { boots: 0x35312c, glove: 0x2b2927 }, pal3: { boots: 0x3a342b, glove: 0x322e28, um: 0x4e1016 }, soe1: { boots: 0x35281c, glove: 0x2c2118 }, soe2: { boots: 0x2e241a, glove: 0x271e17 }, soe3: { boots: 0x1f1a17, glove: 0x1c1816 }, mag1: { boots: 0x2c241d, glove: 0 }, mag2: { boots: 0x231c18, glove: 0 }, mag3: { boots: 0x2a1512, glove: 0 } },
  ohne: { paul: 0, cuir: 0, pelz: 0, skirt: 0, belt: 0, rune: 0, ep: 0, schal: 0, gurt: 0, binde: 0, krempel: 0, topM: undefined, armS: undefined },
  look(L) { const a = this.A[L.foto] || {}, o = { ...L, ...this.ohne, boots: hex(a.boots || 0x2c241d), glove: a.glove ? hex(a.glove) : 0, cape: a.um && L.cape ? hex(a.um) : 0, gold: undefined }; return o; },
  /* je Bild höchstens eine Figur neu ankleiden, damit nichts ruckt */
  tick() { this.vorab(); const L = this.Q.shift(); if (L && BODY.has(L)) { const m = BODY.get(L); BODY.delete(L); bodyMesh(L); GLX.frei(m); } }, KEEP: new Set([3, 6, 9, 12, 15, 19, 20, 21, 22, 23]), pf: 'texturen/',
  /* liefert den Satz, wenn er da ist, sonst null; stößt das Laden an */
  hol(n) {
    let s = this.S.get(n); if (s) { s.t = G.t || 0; return s.da ? s : null; } if (this.warm || GLX.TROCKEN || location.protocol === 'file:' && !window.KLEIDPFAD) return null;
    s = { n, da: 0, t: G.t || 0 }; this.S.set(n, s); const pf = window.KLEIDPFAD || this.pf, gl = GLX.gl; (async () => {
      const [d, a, b] = await Promise.all([NETZ.hol(`${pf}r_${n}.bin`), ...['a', 'b'].map(k => NETZ.hol(`${pf}r_${n}${k}.webp`, 'blob').then(q => createImageBitmap(q, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))]);
      const L = new DataView(d).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, L))); let o = 4 + L; const nimm = (T, l) => { const q = new T(d.slice(o, o + l * T.BYTES_PER_ELEMENT)); o += l * T.BYTES_PER_ELEMENT; o += (4 - o % 4) % 4; return q; };
      Object.assign(s, k, { P: nimm(Int16Array, k.n * 3), U: nimm(Uint16Array, k.n * 2), R: nimm(Uint16Array, k.n), K: nimm(Uint8Array, k.n), A: nimm(Uint8Array, k.n), B: nimm(Uint8Array, k.n * 4), W: nimm(Uint8Array, k.n * 4), I: nimm(Uint16Array, k.t * 3), N: k.nrm ? nimm(Int8Array, k.n * 3) : null });
      const tex = q => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + w], gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t; };
      s.a = tex(a); s.b = tex(b); a.close(); b.close(); s.da = 1; for (const [L2] of BODY) if (L2.foto === n) this.Q.push(L2); this.raeum(n);
    })().catch(e => { console.warn('Kleid', n, e); this.S.delete(n); }); return null;
  },
  /* jemand trägt noch die gebaute Kleidung: Satz laden, dann umziehen */
  wunsch(L) { if (this.warm || L.basis || L.fem || L.trunk || L.bones || L.ghost) return; const s = this.S.get(L.foto); if (!s) this.hol(L.foto); else if (s.da && !this.Q.includes(L)) this.Q.push(L); },
  /* einmal je Sekunde: wer bald zu sehen ist, wird schon jetzt eingekleidet */
  vorab() { if ((this.vt = (this.vt || 0) + 1) % 45 || !G.p || !G.actors) return; const p = G.p, W = new Map(); for (const a of G.actors) { const L = a.look; if (!L || !L.foto || a.zone !== G.zone) continue; const d = Math.max(Math.abs(a.x - p.x), Math.abs(a.z - p.z)); if (d > 90) continue; if (!(W.get(L.foto) <= d)) W.set(L.foto, d); if (!L.basis) { const m = BODY.get(L); if (m && !m.kleid) this.wunsch(L); } }
    /* die nächsten zwölf Sätze bleiben im Speicher, der Rest wartet */ [...W].sort((a, b) => a[1] - b[1]).slice(0, 12).forEach(([n]) => { const s = this.S.get(n); if (s) s.t = G.t || 0; else this.hol(n); }); },
  /* höchstens vierzehn Sätze zugleich: der am längsten ungenutzte geht */
  raeum(neu) { const L = [...this.S.values()].filter(s => s.da && s.n !== neu); if (L.length < 14) return; L.sort((a, b) => a.t - b.t); const s = L[0]; if ((G.t || 0) - s.t < 20) return; const gl = GLX.gl; gl.deleteTexture(s.a); gl.deleteTexture(s.b); this.S.delete(s.n); for (const [L2, m] of BODY) if (L2.foto === s.n) { BODY.delete(L2); if (!m.geteilt) GLX.frei(m); } for (const q of [s.vm, s.tm]) for (const k in q) GLX.frei(q[k]); },
  /* Vierbeiner nach Bildern (bau/figuren/tier.py): ein Netz je Satz, Gelenke und Maße stehen in der Kopfzeile. Stoff 27 ist Fell, 24 ein dünnes Blatt mit Ausschnitt, 25 glatt */
  tier(s, art, ft = [1, 1, 1]) {
    const tk = ft.join(), alt = (s.tm ||= {})[tk]; if (alt) return alt; const T = s.tier, b = new SB(), f = s.s / 32767, n = s.n, id = A.id(), rel = (p, x, y, z) => { const q = new Float32Array(p); A.tr(q, x, y, z); return q; };
    for (let i = 0; i < n; i++) { b.v.push(s.P[i * 3] * f, s.P[i * 3 + 1] * f, s.P[i * 3 + 2] * f, s.N[i * 3] / 127, s.N[i * 3 + 1] / 127, s.N[i * 3 + 2] / 127, 0, ft[0], ft[1], ft[2], [27, 24, 25][s.A[i]], s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); for (let k = 0; k < 4; k++) b.sk.push(s.B[i * 4 + k]); /* Summe der Gewichte ist hier die Länge des Fells */ for (let k = 0; k < 4; k++) b.sk.push(s.W[i * 4 + k] / 255); b.n++; }
    for (const i of s.I) b.i.push(i); const B = [rel(id, 0, T.H, T.z[0]), rel(id, 0, T.H, T.z[1]), rel(id, 0, T.H, T.z[2]), rel(id, 0, ...T.hals), rel(id, 0, ...T.ko), rel(id, 0, ...T.ki)];
    for (let i = 0; i < 4; i++) { const q = i % 2 ? -1 : 1, v = i < 2, l = v ? T.lf : T.lh, u = rel(id, q * (v ? T.fx : T.hx), T.H + (v ? T.fy : T.hy), v ? T.fz : T.hz); B.push(u, rel(u, 0, -l[0], 0), rel(u, 0, -l[0] - l[1], 0)); }
    const [ty, tz, tl] = T.schwanz; B.push(rel(id, 0, ty, tz), rel(id, 0, ty, tz - tl * .36), rel(id, 0, ty, tz - tl * .70)); const m = GLX.mesh(b.v, b.i, b.sk); m.nv = b.n; m.kleid = s; m.B = B; m.inv = B.map(invA); m.S = { ...QSPEC[art] || QSPEC.wolf, H: T.H, l: T.l, lf: T.lf, lh: T.lh, hf: T.hf, hh: T.hh, fx: T.fx, hx: T.hx, fy: T.fy, hy: T.hy, fur: T.fell, spines: 0 }; return s.tm[tk] = m;
  },
  /* L: Aussehen, basis: Netzbauer mit dem gebauten Körper; daraus bleiben Kopf, Hände, Füße und Umhang */
  netz(L, s, basis) {
    /* Ungeheuer bringen alles selbst mit, auch Kopf, Hände und Füße (s.voll) */
    const tk = s.voll && !basis ? (L.fotoT || [1, 1, 1]).join() : ''; if (tk && s.vm && s.vm[tk]) return s.vm[tk];
    basis = basis || { v: [], sk: [], i: [] }; const DV = !!basis.dv, M = DV ? bindD : bindH, b = new SB(), v = basis.v, sk = basis.sk, neu = new Int32Array(v.length / 13).fill(-1), dom = i => { let q = 0; for (let k = 1; k < 4; k++) if (sk[i * 8 + 4 + k] > sk[i * 8 + 4 + q]) q = k; return sk[i * 8 + q]; };
    const um = i => { if (L.cape) for (let k = 0; k < 4; k++) { const q = sk[i * 8 + k]; if (q > 15 && q < 19) return true; } return false; }; /* Umhang samt der Reihen, die noch an der Brust hängen */
    const gut = i => { const k = dom(i), y = v[i * 13 + 1]; return this.KEEP.has(k) || k > 23 || y > 1.545 || um(i); };
    const setz = i => { if (neu[i] < 0) { neu[i] = b.n++; const u1 = um(i), y = v[i * 13 + 1]; for (let k = 0; k < 13; k++) b.v.push(v[i * 13 + k] + (u1 && k === 2 ? -.030 - .045 * smooth(.95, 1.40, y) : 0)); /* der Umhang fällt über den Rückenpanzer */ for (let k = 0; k < 8; k++) b.sk.push(sk[i * 8 + k]); } return neu[i]; };
    for (let t = 0; t < basis.i.length; t += 3) { const [x, y, z] = [basis.i[t], basis.i[t + 1], basis.i[t + 2]]; if (gut(x) && gut(y) && gut(z)) b.i.push(setz(x), setz(y), setz(z)); }
    /* das Netz des Satzes in die Ruhelage dieses Skeletts bringen */
    const f = s.s / 32767, P = [], n = s.n; for (let i = 0; i < n; i++) P.push(A.pt(M[s.K[i]], s.P[i * 3] * f, s.P[i * 3 + 1] * f, s.P[i * 3 + 2] * f)); const N = new Map(), fest = s.N, key = p => `${Math.round(p[0] * 700)},${Math.round(p[1] * 700)},${Math.round(p[2] * 700)}`; if (!fest) for (let t = 0; t < s.I.length; t += 3) { const a = P[s.I[t]], c = P[s.I[t + 1]], d = P[s.I[t + 2]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const e of [a, c, d]) { const k = key(e); let m = N.get(k); if (!m) N.set(k, m = [0, 0, 0]); m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; } }
    const o = b.n, ft = L.fotoT || [1, 1, 1]; for (let i = 0; i < n; i++) {
      const p = P[i], q = fest ? [fest[i * 3], fest[i * 3 + 1], fest[i * 3 + 2]] : N.get(key(p)) || [0, 0, 1], l = Math.hypot(...q) || 1, y3 = s.R[i] / 10000; let W, B, sw = 0;
      if (y3) { /* Rock: oben am Becken, nach unten folgt er den Beinen und weht */ const q1 = clamp((.88 - y3) / .42, 0, .82), li = smooth(-.07, .07, p[0]), kn = clamp((.50 - y3) / .30, 0, .55); B = [0, 10, 13, li > .5 ? 11 : 14]; W = [1 - q1, q1 * li * (li > .5 ? 1 - kn : 1), q1 * (1 - li) * (li > .5 ? 1 : 1 - kn), q1 * Math.max(li, 1 - li) * kn]; sw = clamp((.86 - y3) / .7, 0, .8); }
      else { B = [0, 1, 2, 3].map(k => s.B[i * 4 + k]); W = [0, 1, 2, 3].map(k => s.W[i * 4 + k] / 255); }
      const g = W[0] + W[1] + W[2] + W[3] || 1; b.v.push(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, sw, ft[0], ft[1], ft[2], s.A[i] ? 25 : 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); b.sk.push(...B, ...W.map(x => x / g)); b.n++;
    }
    for (const i of s.I) b.i.push(o + i); const m = GLX.mesh(b.v, b.i, b.sk); m.nv = b.n; m.kleid = s; if (tk) { m.geteilt = 1; (s.vm ||= {})[tk] = m; } return m;
  },
};
