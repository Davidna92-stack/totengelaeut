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
  tick() { this.vorab(); const L = this.Q.shift(); if (L && BODY.has(L)) { const m = BODY.get(L); BODY.delete(L); bodyMesh(L); if (!m.geteilt) GLX.frei(m); } }, KEEP: new Set([3, 6, 9, 12, 15, 19, 20, 21, 22, 23]), pf: 'texturen/',
  /* liefert den Satz, wenn er da ist, sonst null; stößt das Laden an */
  hol(n, klein) {
    let s = this.S.get(n); if (s) { s.t = G.t || 0; return s.da ? s : null; } if (this.warm || GLX.TROCKEN || location.protocol === 'file:' && !window.KLEIDPFAD || (this.fehl[n] || 0) > (G.t || 0)) return null;
    s = { name: n, da: 0, t: G.t || 0, kl: klein ? 1 : 0 }; this.S.set(n, s); const pf = window.KLEIDPFAD || this.pf, gl = GLX.gl; (async () => {
      const [d, a, b] = await Promise.all([NETZ.hol(`${pf}r_${n}.bin`), ...['a', 'b'].map(k => this.bild(pf, n, k, klein))]);
      const L = new DataView(d).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, L))); let o = 4 + L; const nimm = (T, l) => { const q = new T(d.slice(o, o + l * T.BYTES_PER_ELEMENT)); o += l * T.BYTES_PER_ELEMENT; o += (4 - o % 4) % 4; return q; };
      Object.assign(s, k, { P: nimm(Int16Array, k.n * 3), U: nimm(Uint16Array, k.n * 2), R: nimm(Uint16Array, k.n), K: nimm(Uint8Array, k.n), A: nimm(Uint8Array, k.n), B: nimm(Uint8Array, k.n * 4), W: nimm(Uint8Array, k.n * 4), I: nimm(Uint16Array, k.t * 3), N: k.nrm ? nimm(Int8Array, k.n * 3) : null, I2: k.t2 ? nimm(Uint16Array, k.t2 * 3) : null });
      /* n und t der Datei sind Punkte und Dreiecke: Der Name steht deshalb in name, die Zeit wird hier neu gesetzt */ s.name = n; s.t = G.t || 0; s.a = this.tex(a); s.b = this.tex(b); a.close(); b.close(); s.da = 1; for (const [L2] of BODY) if (L2.foto === n && !L2.basis || L2.kopfb === n && !L2.basis) this.Q.push(L2); this.raeum(n);
    })().catch(e => { console.warn('Kleid', n, e); this.S.delete(n); this.fehl[n] = (G.t || 0) + 45; }); return null;
  },
  fehl: {}, LG: 90,
  /* Leute in der Ferne tragen Bilder in halber Größe, erst in der Nähe kommen die scharfen */
  bild(pf, n, k, klein) { return NETZ.hol(`${pf}r_${n}${k}.webp`, 'blob').then(async q => { const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (!klein) return createImageBitmap(q, o); const w = (n[0] === 'k' ? 512 : 512) / (k === 'a' ? 1 : 2); return createImageBitmap(q, { ...o, resizeWidth: w, resizeHeight: n[0] === 'k' ? w / 2 : w, resizeQuality: 'medium' }).catch(() => createImageBitmap(q, o)); }); },
  wz: 0, wechsel(s, klein) {
    if (s.lw || !s.da || s.weg || !!s.kl === !!klein || this.wz > 1 || performance.now() < (s.lz || 0)) return; s.lw = 1; this.wz++; const pf = window.KLEIDPFAD || this.pf, gl = GLX.gl;
    /* erst ist das Neue ganz fertig, dann geht das Alte; zwischen beiden Bildern eine kleine Pause, damit nichts ruckt */
    Promise.all(['a', 'b'].map(k => this.bild(pf, s.name, k, klein))).then(async ([a, b]) => { const na = this.tex(a); a.close(); await NETZ.warte(35); const nb = this.tex(b); b.close(); if (s.weg) { gl.deleteTexture(na); gl.deleteTexture(nb); return; } const oa = s.a, ob = s.b; s.a = na; s.b = nb; s.kl = klein ? 1 : 0; gl.deleteTexture(oa); gl.deleteTexture(ob); })
      .catch(() => { s.lz = performance.now() + 20000; }).then(() => { s.lw = 0; this.wz--; });
  },
  mb: s => (s.kopf ? 3.5 : 7) * (s.kl ? .25 : 1),
  /* unterwegs, aber noch nicht da: so lange zeichnet man in der Ferne lieber niemanden als erst jemand anderen */
  wartet(L) { const w = n => { if (!n) return 0; const s = this.S.get(n); return s ? !s.da : !((this.fehl[n] || 0) > (G.t || 0)); }; return !this.warm && !GLX.TROCKEN && location.protocol !== 'file:' && (w(L.foto) || w(L.kopfb)); },
  tex(q) { const gl = GLX.gl; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, q); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + w], gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t; },
  /* jemand trägt noch die gebaute Kleidung: Satz laden, dann umziehen */
  wunsch(L) { if (this.warm || L.basis || L.fem && !L.kopfb || L.trunk || L.bones || L.ghost) return; if (L.kopfb) this.hol(L.kopfb); const s = this.S.get(L.foto); if (!s) this.hol(L.foto); else if (s.da && !this.Q.includes(L)) this.Q.push(L); },
  /* einmal je Sekunde: wer bald zu sehen ist, wird schon jetzt eingekleidet */
  vorab() {
    if ((this.vt = (this.vt || 0) + 1) % 30 || !G.p || !G.actors) return; const p = G.p, W = new Map(), leute = new Set(), t = G.t || 0; for (const a of G.actors) { const L = a.look; if (!L || !L.foto || a.zone !== G.zone) continue; const d = Math.max(Math.abs(a.x - p.x), Math.abs(a.z - p.z)); if (d > this.LG) continue; for (const n of [L.foto, L.kopfb]) if (n) { if (!(W.get(n) <= d)) W.set(n, d); if (L.mensch || n === L.kopfb) leute.add(n); else leute.delete(n); } if (!L.basis) { const m = BODY.get(L); if (m && (!m.kleid || L.kopfb && !m.zu)) this.wunsch(L); } }
    /* die nächsten zuerst, höchstens vier zugleich unterwegs */ let offen = 0, kl = 0; for (const s of this.S.values()) { if (!s.da) offen++; kl += s.da ? this.mb(s) : 0; } for (const [n, d] of [...W].sort((a, b) => a[1] - b[1])) { const s = this.S.get(n), m = leute.has(n); if (s) { s.t = t; if (d < 18) s.tf = t; if (m && s.kl && d < 14 && kl < 175) this.wechsel(s, 0); } else if (offen < 4 && !((this.fehl[n] || 0) > t)) { offen++; this.hol(n, m && d > 14); } }
    /* wer lange fern war, gibt die scharfen Bilder zurück */ if (kl > 110) for (const s of this.S.values()) if (s.da && !s.kl && !s.lw && (s.kopf || s.an) && t - (s.tf || 0) > (kl > 150 ? 6 : 25)) { this.wechsel(s, 1); break; }
    /* in ruhigen Augenblicken alle übrigen Leute in kleiner Fassung vorholen, dann taucht niemand mehr verspätet auf */ if (!offen && !G.fight && G.mode === 'play' && kl < 140 && typeof Menschen !== 'undefined') { const n = Menschen.vorrat(); if (n) this.hol(n, 1); }
  },
  /* Speicher: höchstens etwa 190 MB Bilder, der am längsten ungenutzte Satz geht */
  raeum(neu) { const alter = s => s.t > (G.t || 0) + 1 ? 999 : (G.t || 0) - s.t, da = [...this.S.values()].filter(s => s.da); let g = da.reduce((q, s) => q + this.mb(s), 0); da.sort((a, b) => alter(b) - alter(a)); for (const s of da) { if (g <= 190) return; if (s.name === neu || alter(s) < 20) continue; g -= this.mb(s); this.fort(s); } },
  /* einen Satz ganz freigeben: Bilder, Netze und jeder, der ihn trägt. Wer ihn wieder braucht, wird beim nächsten Zeichnen neu eingekleidet */
  fort(s) { const gl = GLX.gl; s.weg = 1; gl.deleteTexture(s.a); gl.deleteTexture(s.b); if (this.S.get(s.name) === s) this.S.delete(s.name); for (const [L2, m] of BODY) if (m.kleid === s || m.zu && m.zu.kleid === s) { BODY.delete(L2); if (!m.geteilt) GLX.frei(m); } for (const q of [s.vm, s.tm]) for (const k in q) GLX.frei(q[k]); s.vm = s.tm = null; },
  /* Leute nach Bildern: ein Netz je Satz für alle, die ihn tragen. ohne: der Körper ohne seinen gemalten Kopf. Farben von Stoff, Haut und Haar kommen erst beim Zeichnen dazu (pers) */
  mensch(s, ohne) {
    const k = ohne ? 'leib' : 'ganz', alt = (s.vm ||= {})[k]; if (alt) return alt; const b = new SB(), f = s.s / 32767, n = s.n, weg = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = s.P[i * 3] * f, y = s.P[i * 3 + 1] * f + .92, z = s.P[i * 3 + 2] * f, y3 = s.R[i] / 10000, q = s.A[i]; let W, B, sw = 0; if (ohne && (y > 1.503 || y > 1.475 && Math.abs(x) < .066)) weg[i] = 1;
      if (y3) { const q1 = clamp((.88 - y3) / .60, 0, .50), li = smooth(-.12, .12, x), kn = 0; B = [0, 10, 13, li > .5 ? 11 : 14]; W = [1 - q1, q1 * li * (li > .5 ? 1 - kn : 1), q1 * (1 - li) * (li > .5 ? 1 : 1 - kn), q1 * Math.max(li, 1 - li) * kn]; sw = clamp((.86 - y3) / .7, 0, .8); }
      else { B = [0, 1, 2, 3].map(j => s.B[i * 4 + j]); W = [0, 1, 2, 3].map(j => s.W[i * 4 + j] / 255); }
      const g = W[0] + W[1] + W[2] + W[3] || 1, l = Math.hypot(s.N[i * 3], s.N[i * 3 + 1], s.N[i * 3 + 2]) || 1; b.v.push(x, y, z, s.N[i * 3] / l, s.N[i * 3 + 1] / l, s.N[i * 3 + 2] / l, sw, 1, q & 6 ? 0 : 1, q & 2 ? 0 : 1, q & 1 ? 25 : 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); b.sk.push(...B, ...W.map(w => w / g)); b.n++;
    }
    const sieb = I => { const o = []; for (let t = 0; t < I.length; t += 3) if (!(weg[I[t]] && weg[I[t + 1]] && weg[I[t + 2]])) o.push(I[t], I[t + 1], I[t + 2]); return o; }; b.i = sieb(s.I); const fern = s.I2 ? sieb(s.I2) : undefined; let za = null; if (s.an) { za = Haende.arme(b); b.i = Haende.ersetze(b, b.i, za); } const m = GLX.mesh(b.v, b.i, b.sk, fern); m.nv = b.n; if (za) { m.inv = za.inv; m.sch = za.sch; m.hB = za.B; } m.kleid = s; m.geteilt = 1; return s.vm[k] = m;
  },
  /* Kopfsatz h auf einen Körper setzen: an = Verschiebung und Größe, ges = Kiefer- und Lidmaße an ihrem neuen Ort */
  setzkopf(m, L, h, an) {
    const sc = (an[3] ? 1 + .35 * (an[3] / h.ipd - 1) : 1) * (L.kopfs || 1), o = [an[0], an[4] - h.kinn * sc, an[5] || 0]; m.zu = this.mensch(h, 0); m.an = [...o, sc]; m.ges = [h.ges[0] * sc + o[1], h.ges[1] * sc + o[2], h.ges[2] * sc]; const lk = L.hautk || 1; m.ha = L.haar || EINS3; m.hu = L.fahl ? L.fahl.map(q => q * lk) : [lk, lk, lk];
  },
  leute(L, s, h) {
    const m = Object.create(this.mensch(s, h ? 1 : 0)); m.geteilt = 1; m.kleid = s; m.ton = L.ton || EINS3; m.hu = EINS3; m.ha = EINS3; if (h) { this.setzkopf(m, L, h, s.an || [0, 1.66, .1, .072, 1.53]); if (s.haut && h.haut) { m.leib = { ton: m.ton, ha: EINS3, hu: L.fahl ? hauton(h.haut, s.haut).map((q, i) => q * L.fahl[i]) : hauton(h.haut, s.haut) }; } } else m.ges = s.ges; return m;
  },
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
    const kb = L.kopfb && (this.S.get(L.kopfb) || 0).da, um = i => { if (L.cape) for (let k = 0; k < 4; k++) { const q = sk[i * 8 + k]; if (q > 15 && q < 19) return true; } return false; }; /* Umhang samt der Reihen, die noch an der Brust hängen */
    const gut = i => { const k = dom(i), y = v[i * 13 + 1]; if (kb && !(i >= basis.hutab) && (k === 3 && y > 1.47 || y > 1.50 && k < 4 || y > 1.475 && k < 4 && Math.abs(v[i * 13]) < .066)) return false; return this.KEEP.has(k) || k > 23 || y > 1.545 || um(i); };
    const setz = i => { if (neu[i] < 0) { neu[i] = b.n++; const u1 = um(i), y = v[i * 13 + 1]; for (let k = 0; k < 13; k++) b.v.push(v[i * 13 + k] + (u1 && k === 2 ? -.030 - .045 * smooth(.95, 1.40, y) : 0)); /* der Umhang fällt über den Rückenpanzer */ for (let k = 0; k < 8; k++) b.sk.push(sk[i * 8 + k]); } return neu[i]; };
    for (let t = 0; t < basis.i.length; t += 3) { const [x, y, z] = [basis.i[t], basis.i[t + 1], basis.i[t + 2]]; if (gut(x) && gut(y) && gut(z)) b.i.push(setz(x), setz(y), setz(z)); }
    /* das Netz des Satzes in die Ruhelage dieses Skeletts bringen */
    const f = s.s / 32767, P = [], n = s.n; for (let i = 0; i < n; i++) P.push(A.pt(M[s.K[i]], s.P[i * 3] * f, s.P[i * 3 + 1] * f, s.P[i * 3 + 2] * f)); const N = new Map(), fest = s.N, key = p => `${Math.round(p[0] * 700)},${Math.round(p[1] * 700)},${Math.round(p[2] * 700)}`; if (!fest) for (let t = 0; t < s.I.length; t += 3) { const a = P[s.I[t]], c = P[s.I[t + 1]], d = P[s.I[t + 2]], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const e of [a, c, d]) { const k = key(e); let m = N.get(k); if (!m) N.set(k, m = [0, 0, 0]); m[0] += q[0]; m[1] += q[1]; m[2] += q[2]; } }
    const o = b.n, ft = L.fotoT || [1, 1, 1]; for (let i = 0; i < n; i++) {
      const p = P[i], q = fest ? [fest[i * 3], fest[i * 3 + 1], fest[i * 3 + 2]] : N.get(key(p)) || [0, 0, 1], l = Math.hypot(...q) || 1, y3 = s.R[i] / 10000; let W, B, sw = 0;
      if (y3) { /* Rock: oben am Becken, nach unten folgt er den Beinen und weht */ const q1 = clamp((.88 - y3) / .42, 0, .82), li = smooth(-.07, .07, p[0]), kn = clamp((.50 - y3) / .30, 0, .55); B = [0, 10, 13, li > .5 ? 11 : 14]; W = [1 - q1, q1 * li * (li > .5 ? 1 - kn : 1), q1 * (1 - li) * (li > .5 ? 1 : 1 - kn), q1 * Math.max(li, 1 - li) * kn]; sw = clamp((.86 - y3) / .7, 0, .8); }
      else { B = [0, 1, 2, 3].map(k => s.B[i * 4 + k]); W = [0, 1, 2, 3].map(k => s.W[i * 4 + k] / 255); }
      const g = W[0] + W[1] + W[2] + W[3] || 1; b.v.push(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, sw, ft[0], ft[1], ft[2], s.A[i] & 1 ? 25 : 24, s.U[i * 2] / 655.35, s.U[i * 2 + 1] / 655.35); b.sk.push(...B, ...W.map(x => x / g)); b.n++;
    }
    for (const i of s.I) b.i.push(o + i); const m = GLX.mesh(b.v, b.i, b.sk, tk && s.I2 ? Array.from(s.I2) : undefined); m.nv = b.n; m.kleid = s; if (tk) { m.geteilt = 1; (s.vm ||= {})[tk] = m; } return m;
  },
};
