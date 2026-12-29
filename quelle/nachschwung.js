'use strict';
/* Nachschwung: die Physik über der Bewegung. Arme und Hände hängen, haben Gewicht und kommen später an als der Körper: Beim Losgehen bleiben sie zurück, beim Anhalten pendeln sie aus, beim Drehen ziehen sie nach,
   bei der Landung sacken Hüfte und Arme durch. Dazu Rumpf und Kopf an weichen Federn, Hände weichen Hüfte, Rock, Wand und Möbeln aus, Sprung, Landung und Rolle.
   Wie es rechnet: Zu jedem Gelenkpunkt (Ellbogen, Handgelenk, Knöchel der Hand, Kopf) gibt es eine Abweichung q und ihre Geschwindigkeit v in der Welt. Ändert die Brust ihre Geschwindigkeit, bekommt der Punkt den Stoß entgegengesetzt.
   Die Feder zieht ihn zurück zur Aufnahme; sie wird je Bild genau gelöst (nicht in Schritten), deshalb gibt es weder Zittern noch Ausreißer, egal wie lang ein Bild dauert.
   Rechnet nur bei Leuten bis 18 m. Lädt nach haltung.js, bewegung.js und leben.js. */
const Nachschwung = {
  an: 1, WEIT: 18, NORM: { zo: .085, zu: .03, zh: -.05, sb: .27, hb: null },
  /* Platz im Feld: 0 Brust im letzten Bild, dann je Punkt q v f (f: letzte Geschwindigkeit der Brust an diesem Punkt) */
  PL: [12, 21, 30], PR: [39, 48, 57], KO: 66, HY: 75, NI: 77, RO: 79, NU: 81, HG: 83, HI: 85, FI: 91, VO: 95, FU: 100, ANZ: 116,
  neu(a) { return a.ns = { d: new Float32Array(this.ANZ), c: a.clock || 0, ok: 0, nah: 0, kl: 0, kr: 0, wl: 9, wr: 9, zl: .36, zr: .36, hl: 0, hr: 0, hm: this.NORM, dt: 0, air: 0 }; },

  /* ---------- Maß des Kleides: einmal je Satz. Wie weit steht der Rumpf dort, wo Ellbogen, Handgelenk und Hand hängen? ---------- */
  mass(m, DV) {
    const s = m && m.kleid; if (!s || !s.eig || !s.P) return this.NORM; const key = DV ? 'hmD' : 'hm'; if (s[key]) return s[key];
    const n = s.n, f = s.s / 32767, H = 24, y0 = .40, Q = 44, Z = new Uint16Array(H * Q), C = new Uint16Array(H), hv = new Float32Array(H).fill(.06), hr = new Float32Array(H).fill(-.06), R = [new Uint16Array(30), new Uint16Array(30), new Uint16Array(30)], RC = [0, 0, 0]; let sb = 0;
    for (let i = 0; i < n; i++) {
      const x = s.P[i * 3] * f, y = s.P[i * 3 + 1] * f + .92, z = s.P[i * 3 + 2] * f; let arm = 0, weg = 0, o = 0, u = 0, h = 0; for (let j = 0; j < 4; j++) { const b = s.B[i * 4 + j], w = s.W[i * 4 + j]; if (!w) continue; if (b === 4 || b === 7) o += w; else if (b === 5 || b === 8) u += w; else if (b === 6 || b === 9 || b > 26) h += w; else if (b === 3 || b > 15) weg += w; } arm = o + u + h; if (weg > 40) continue;
      if (arm < 30) { const q = (y - y0) / .05 | 0; if (y < y0 || q >= H) continue; if (Math.abs(z) < .14) { Z[q * Q + Math.min(Q - 1, Math.abs(x) * 100 | 0)]++; C[q]++; } if (Math.abs(x) < .20) { if (z > hv[q]) hv[q] = z; if (z < hr[q]) hr[q] = z; } continue; }
      /* Innenseite von Ärmel, Armschiene und Handschuh, gemessen von der Achse des Knochens */
      const g = o > 150 ? 0 : u > 150 ? 1 : h > 150 ? 2 : -1; if (g < 0) continue; const U = (x > 0 ? 4 : 7) + g, I = invH[U], px = I[0] * x + I[3] * y + I[6] * z + I[9], py = I[1] * x + I[4] * y + I[7] * z + I[10], ein = x > 0 ? -px : px; if (g === 0) sb = Math.max(sb, -ein); if (ein < 0 || (g === 0 ? py > -.13 : g === 1 ? py > -.05 : 0)) continue; R[g][Math.min(29, ein * 100 | 0)]++; RC[g]++;
    }
    const an = (F, o, l, c, p) => { if (c < 6) return 0; let q = c * p; for (let i = l - 1; i >= 0; i--) if ((q -= F[o + i]) <= 0) return (i + .6) * .01; return 0; }, hb = new Float32Array(H); for (let q = 0; q < H; q++) hb[q] = an(Z, q * Q, Q, C[q], .10) || (q ? hb[q - 1] : .15); const B = y => { const t = clamp((y - y0) / .05 - .5, 0, H - 1.01), i = t | 0; return hb[i] + (hb[i + 1] - hb[i]) * (t - i); }, r = R.map((F, i) => Math.min([.076, .064, .040][i], an(F, 0, 30, RC[i], .10) || [.055, .042, .030][i]));
    const xs = DV ? SCHX : .176, ys = .92 + .26 + (DV ? SCHY : .243), zo = Math.asin(clamp((Math.max(B(1.20), B(1.13)) + r[0] - .040 - xs) / L_UA, .045, .50)), xe = xs + L_UA * Math.sin(zo), ye = ys - L_UA * Math.cos(zo), zu = Math.asin(clamp((Math.max(B(ye - .22), B(ye - .14)) + r[1] - .022 - xe) / L_FA, -.10, .22)), xw = xe + L_FA * Math.sin(zu), yw = ye - L_FA * Math.cos(zu), zh = clamp(Math.asin(clamp((B(yw - .10) + r[2] + .002 - xw) / .10, -.5, .5)), zu - .20, zu + .08);
    return s[key] = { zo, zu, zh, sb: xs + clamp(sb, .06, .18), hb, hv, hr, r };
  },

  /* ---------- Vor der Federung: lockere Arme ---------- */
  /* wie locker sind die Arme in dieser Haltung? */
  LOCKER: { idle: 1, talk: 1, walk: 1, run: 1, frun: 1, schau: .9, guard: .6, steh: 1, zuegel: 0 },
  gebiet: (x, z, e) => smooth(-1.30, -.90, e) * smooth(-1.05, -.62, x) * (1 - smooth(.45, .80, Math.abs(z))),
  vor(a, T, act, sw, lw, run) {
    if (!this.an) { if (a.ns) a.ns.nah = 0; return; } const n = a.ns || this.neu(a), L = a.look, DV = L.david && David.da; n.hm = this.mass(bodyMesh(L), DV); n.nah = Math.hypot(a.x - G.cam.x, a.z - G.cam.z) < this.WEIT ? 1 : 0; let l = sw || a.hp <= 0 || L.zomb ? 0 : this.LOCKER[act] || 0, r = l; const wa = a.drawn === 1 && a.weapon;
    if (wa) { r = 0; l *= a.lok || 0; } else if (a.drawn > 1) l = r = 0; if (a.tool) r = 0; if (a.wund) l = 0; if (a.szk > .02) { const q = 1 - a.szk; l *= q; r *= q; }
    const hm = n.hm, nick = T[J.rx] + T[J.sx], neig = T[J.rz] + T[J.sz], g = lw * (1 - run); n.kl = l * this.gebiet(T[J.lx], T[J.lz], T[J.le]); n.kr = r * this.gebiet(T[J.ax], T[J.az], T[J.ae]);
    for (let i = 0; i < 2; i++) {
      const X = i ? J.ax : J.lx, Z = i ? J.az : J.lz, E = i ? J.ae : J.le, Y = i ? J.ay : J.ly, k = i ? n.kr : n.kl, fr = i ? r : l, s = i ? 1 : -1;
      /* im Lauf: Hände auf Höhe der Hüfte statt vor der Brust */ const la = fr * lw * run; if (la > .01) { T[E] += (-1.22 + (T[E] + 1.75) * .9 - T[E]) * la; T[X] += (.06 + (T[X] - .19) * 1.05 - T[X]) * la; T[Z] = Math.max(T[Z], hm.zo + .02); }
      if (k < .01) continue; const x0 = T[X], e0 = T[E];
      T[E] += (lerp(-.10 + e0 * .26, -.13 + e0 * .42, g) - e0) * k; T[X] += (lerp(.05 - nick * .85 + x0 * .4, .03 - nick * .4 + x0 * .92, g) - x0) * k; T[Z] += (Math.max(hm.zo + (T[Z] - .05) * .35, neig * s * .8) - T[Z]) * k; T[Y] += (lerp(-.10, .02, g) + (T[Y] - .10) * .35 - T[Y]) * k;
    }
    /* Federkraft: locker im Stehen, straffer im Lauf und im Kampf, lose in der Luft */
    const lose = a.air ? 1 : 0, kampf = act === 'fight' || sw || act === 'block' ? 1 : 0; for (let i = 0; i < 2; i++) { const k = i ? n.kr : n.kl, w = lose ? 6.5 : lerp(lerp(17, 8.2, k), 13, lw * run * (k < .3 ? 1 : 0)) + (kampf && !(i && wa) ? -4 : 0), z = lose ? .34 : lerp(.62, .34, k); if (i) { n.wr += (w - n.wr) * .25; n.zr = z; n.hr += ((lose ? .5 : k * lerp(1, .72, g)) - n.hr) * .15; } else { n.wl += (w - n.wl) * .25; n.zl = z; n.hl += ((lose ? .5 : k * lerp(1, .72, g)) - n.hl) * .15; } }
    n.st = wa ? 0 : 1; n.kampf = kampf; return n;
  },

  /* genaue Lösung der gedämpften Feder über die Zeit t: C = [qq, qv, vq, vv] */
  C: new Float32Array(4),
  feder(w, z, t, C = this.C) { const e = Math.exp(-z * w * t), d = w * Math.sqrt(Math.max(1e-4, 1 - z * z)), c = Math.cos(d * t), s = Math.sin(d * t) / d; C[0] = e * (c + z * w * s); C[1] = e * s; C[2] = -w * w * e * s; C[3] = e * (c - z * w * s); return C; },
  eins(d, i, C) { const q = d[i], v = d[i + 1]; d[i] = C[0] * q + C[1] * v; d[i + 1] = C[2] * q + C[3] * v; },

  /* ---------- Rumpf, Hüfte und Knie: gibt die Winkel mit Nachfedern zurück, die Pose selbst bleibt unberührt ---------- */
  Z: new Float32Array(JN),
  zeige(a, P, act, S, rolt) {
    const Z = this.Z, n = a.ns; Z.set(P); if (!n || !n.nah || a.rd) return Z; const d = n.d, V = this.VO; let t = (a.clock || 0) - n.c; n.neu = !(t >= 0 && t < .6) || !n.ok || Math.hypot(a.x - n.x, a.z - n.z) > 1.6 ? 1 : 0; if (n.neu) { d.fill(0, 12); d[V] = a.vx || 0; d[V + 1] = a.vz || 0; t = 0; n.y = a.y; } t = Math.min(t, .125); n.dt = t; n.c = a.clock || 0; n.x = a.x; n.z = a.z;
    if (t > 1e-4) {
      const s = Math.sin(a.yaw), c = Math.cos(a.yaw), dx = (a.vx || 0) - d[V], dz = (a.vz || 0) - d[V + 1], vor = clamp(dx * s + dz * c, -2.5, 2.5), quer = clamp(dx * c - dz * s, -2.5, 2.5); d[V] = a.vx || 0; d[V + 1] = a.vz || 0; const vy = clamp((a.y - n.y) / t, -16, 8), dy = clamp(vy - d[V + 2], -16, 16); n.y = a.y; d[V + 2] = vy;
      d[this.NI + 1] -= vor * .42; d[this.RO + 1] += quer * .40; const HY = this.HY; if (n.air && !a.air) { /* Landung: Die Füße stehen, die Hüfte fällt weiter, der Oberkörper nickt nach */ const v = Math.min(13, Math.max(1.2, -(n.vy0 || 0))), lf = smooth(1.2, 4.5, a.v || 0); d[HY + 1] -= v * lerp(.44, .30, lf); d[this.NI + 1] += v * lerp(.34, .20, lf); } else if (!a.air) d[HY + 1] -= clamp(dy, -1.2, 1.2) * .22;
      if (a.air) n.vy0 = Math.min(vy, a.vy || 0); n.air = a.air ? 1 : 0; this.eins(d, HY, this.feder(12.5, .60, t)); d[HY] = clamp(d[HY], -.44, .05); this.eins(d, this.NI, this.feder(10.5, .72, t)); this.eins(d, this.RO, this.C); d[this.NI] = clamp(d[this.NI], -.30, .45); d[this.RO] = clamp(d[this.RO], -.28, .28);
    }
    /* Ausholen zum Sprung */ if (a.hop0 > 0) { const k = 1 - a.hop0 / a.hopT, w = a.hopT > .06 ? .19 : .09; d[this.HY] = Math.min(d[this.HY], -w * smooth(-.1, .9, k)); d[this.HY + 1] = 0; } if (rolt || act === 'sleep') return Z; const y = d[this.HY], b = d[this.NI], r = d[this.RO], tief = Math.max(0, -y); Z[J.y] += y; Z[J.sx] += b + tief * 1.15; Z[J.hx] -= b * .45 + tief * .75; Z[J.tz] -= tief * .20; Z[J.sz] += r; Z[J.hz] -= r * .4; return Z;
  },

  /* ---------- Füße: Wer auftritt, steht. Der Fuß bleibt auf seinem Fleck, bis die Ferse sich hebt; der Rest verliert sich im Schwung ---------- */
  halte(a, k, F, h, lw, S) {
    const n = a.ns; if (!n || !n.nah) return; const d = n.d, o = this.FU + k * 7; if (n.neu) d.fill(0, o, o + 7); /* aufgesetzt ist er, wenn er unten ist und nicht mehr nach vorn schießt */ const u = F[0] - d[o + 5], w = F[2] - d[o + 6], v = Math.sqrt(u * u + w * w) / Math.max(1e-3, n.dt) / S; d[o + 5] = F[0]; d[o + 6] = F[2]; if (h < .018 && lw > .6 && (d[o + 4] || v < 2.2 || h < .005)) { if (!d[o + 4]) { d[o + 4] = 1; d[o] = F[0] + d[o + 2]; d[o + 1] = F[2] + d[o + 3]; } let x = d[o] - F[0], z = d[o + 1] - F[2]; const l = Math.sqrt(x * x + z * z), g = .15 * S; if (l > g) { x *= g / l; z *= g / l; d[o] = F[0] + x; d[o + 1] = F[2] + z; } d[o + 2] = x; d[o + 3] = z; } else { const e = Math.exp(-n.dt * 14); d[o + 4] = 0; d[o + 2] *= e; d[o + 3] *= e; } F[0] += d[o + 2]; F[2] += d[o + 3];
  },

  /* ---------- Arme, Hände und Kopf ---------- */
  /* dreht die Achsen von m so, dass die Einheitsrichtung a auf b fällt */
  dreh(m, ax, ay, az, bx, by, bz) { const c = ax * bx + ay * by + az * bz; if (c > .9999995 || c < -.96) return; const kx = ay * bz - az * by, ky = az * bx - ax * bz, kz = ax * by - ay * bx, f = 1 / (1 + c); for (let q = 0; q < 9; q += 3) { const x = m[q], y = m[q + 1], z = m[q + 2], d = (kx * x + ky * y + kz * z) * f; m[q] = x * c + ky * z - kz * y + kx * d; m[q + 1] = y * c + kz * x - kx * z + ky * d; m[q + 2] = z * c + kx * y - ky * x + kz * d; } },
  B: new Float32Array(12), p: new Float32Array(9), t: new Float32Array(9),
  /* Stoß der Brust auf den Punkt x y z (Welt): Unterschied der Geschwindigkeit gegen das letzte Bild */
  stoss(d, o, x, y, z, t, kf, g) { const B = this.B; for (let k = 0; k < 3; k++) { const v = clamp(((k ? k > 1 ? z : y : x) - (B[k] * x + B[3 + k] * y + B[6 + k] * z + B[9 + k])) / t, -14, 14), f = d[o + 6 + k], n = f + (v - f) * kf; d[o + 6 + k] = n; if (g) d[o + 3 + k] -= clamp(n - f + (k === 1 ? this.gr * t : 0), -3.2, 3.2) * g; } }, gr: 0,
  arme(a, M, S, act, lw, run) {
    const n = a.ns; if (!n || !n.nah || a.rd) return; const d = n.d, m2 = M[2], t = n.dt, neu = n.neu || !n.ok, B = this.B, rolt = act === 'roll', hm = n.hm;
    /* B = Brust alt mal Brust jetzt umgekehrt: wo war dieser Punkt der Brust im letzten Bild? */
    if (!neu && t > 1e-4) { const e = 1 / (S * S); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) B[j * 3 + i] = (d[i] * m2[j] + d[3 + i] * m2[3 + j] + d[6 + i] * m2[6 + j]) * e; for (let i = 0; i < 3; i++) B[9 + i] = d[9 + i] - (B[i] * m2[9] + B[3 + i] * m2[10] + B[6 + i] * m2[11]); }
    this.schultern(a, M, S);
    const rechne = !neu && t > 1e-4, erst = n.ok !== 2, kf = erst || rolt ? 1 : 1 - Math.exp(-t * 34), gk = erst || rolt ? 0 : 1, cx = m2[0] / S, cy = m2[1] / S, cz = m2[2] / S; for (let i = 0; i < 12; i++) d[i] = m2[i]; if (neu) d.fill(0, 12, 75); n.ok = rechne ? 2 : neu ? 1 : n.ok;
    /* im freien Fall ziehen sich Körper und Arme nicht gegenseitig */ this.gr = a.air ? 15 : 0; const l1 = L_UA * S, l2 = L_FA * S, l3 = .095 * S, p = this.p, q = this.t, NU = this.NU, k10 = 1 - Math.exp(-t * 9), uhr = a.clock || 0;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, U = i ? 7 : 4, O = i ? this.PR : this.PL, k = i ? n.kr : n.kl, hg = i ? n.hr : n.hl, w = i ? n.wr : n.wl, z = i ? n.zr : n.zl, mo = M[U], mu = M[U + 1], mh = M[U + 2], sx = mo[9], sy = mo[10], sz = mo[11]; if (i && !n.st) { d.fill(0, O[0], O[0] + 27); continue; }
      /* Ziel: Der Unterarm hängt senkrecht, auch wenn der Oberarm am dicken Kleid absteht (NU), die Hand folgt der Schwere (HG) */
      const lz = this.Z[i ? J.az : J.lz]; d[NU + i] += (k * (hm.zu - lz) - d[NU + i]) * (neu ? 1 : k10); const nu = d[NU + i]; let fx = -mu[3] / S, fy = -mu[4] / S, fz = -mu[5] / S; if (Math.abs(nu) > .002) { fx += cx * s * nu; fy += cy * s * nu; fz += cz * s * nu; const l = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= l; fy *= l; fz *= l; }
      let hx = -mh[3] / S, hy = -mh[4] / S, hz = -mh[5] / S; if (hg > .01) { const zh = (hm.zh - hm.zu) * k, g = .62 * hg; hx = fx * (1 - g) + cx * s * (zh + nu * 0); hy = fy * (1 - g) - g + cy * s * zh; hz = fz * (1 - g) + cz * s * zh; const l = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz); hx *= l; hy *= l; hz *= l; /* höchstens 52 Grad gegen den Unterarm */ const c = hx * fx + hy * fy + hz * fz; if (c < .62) { const u = Math.sqrt((1 - .3844) / Math.max(1e-4, 1 - c * c)); hx = fx * (.62 - c * u) + hx * u; hy = fy * (.62 - c * u) + hy * u; hz = fz * (.62 - c * u) + hz * u; } }
      q[0] = mu[9]; q[1] = mu[10]; q[2] = mu[11]; q[3] = q[0] + fx * l2; q[4] = q[1] + fy * l2; q[5] = q[2] + fz * l2; q[6] = q[3] + hx * l3; q[7] = q[4] + hy * l3; q[8] = q[5] + hz * l3;
      if (rechne) { for (let j = 0; j < 3; j++) { const o = O[j], C = this.feder(w * (j === 0 ? 1.25 : j === 1 ? 1 : 1.12), z, t); this.stoss(d, o, q[j * 3], q[j * 3 + 1], q[j * 3 + 2], t, kf, gk * (j === 0 ? .62 : j === 1 ? .80 : .66)); const gr = [.16, .30, .38][j] * S; let l = 0; for (let c = 0; c < 3; c++) { const x = d[o + c], v = d[o + 3 + c]; d[o + c] = C[0] * x + C[1] * v; d[o + 3 + c] = C[2] * x + C[3] * v; l += d[o + c] * d[o + c]; } if (l > gr * gr) { l = gr / Math.sqrt(l); for (let c = 0; c < 3; c++) { d[o + c] *= l; d[o + 3 + c] *= .6; } } } }
      for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) p[j * 3 + c] = q[j * 3 + c] + d[O[j] + c];
      this.laenge(p, 0, sx, sy, sz, l1); this.laenge(p, 3, p[0], p[1], p[2], l2); this.scharnier(p, mo, q, sx, sy, sz, l2, S); this.weiche(a, n, M, p, s, i, S, k, t); this.laenge(p, 3, p[0], p[1], p[2], l2); this.laenge(p, 6, p[3], p[4], p[5], l3);
      /* was Knochenlänge und Hüfte weggenommen haben, darf die Feder nicht behalten */ for (let j = 0; j < 9; j++) { const o = O[j / 3 | 0] + j % 3, x = p[j] - q[j], u = x - d[o]; d[o] = x; if (rechne && u * d[o + 3] < 0) d[o + 3] *= Math.abs(u) > .004 ? .55 : .9; }
      /* zurück in Knochen: nur die Richtung ändert sich, Verdrehung bleibt */
      this.dreh(mo, (q[0] - sx) / l1, (q[1] - sy) / l1, (q[2] - sz) / l1, (p[0] - sx) / l1, (p[1] - sy) / l1, (p[2] - sz) / l1); mu[9] = p[0]; mu[10] = p[1]; mu[11] = p[2]; this.dreh(mu, -mu[3] / S, -mu[4] / S, -mu[5] / S, (p[3] - p[0]) / l2, (p[4] - p[1]) / l2, (p[5] - p[2]) / l2); mh[9] = p[3]; mh[10] = p[4]; mh[11] = p[5]; this.dreh(mh, -mh[3] / S, -mh[4] / S, -mh[5] / S, (p[6] - p[3]) / l3, (p[7] - p[4]) / l3, (p[8] - p[5]) / l3);
      /* Finger: schlagen nach, wenn die Hand schwingt */ const pk = ((d[O[2]] - d[O[1]]) * mh[0] + (d[O[2] + 1] - d[O[1] + 1]) * mh[1] + (d[O[2] + 2] - d[O[1] + 2]) * mh[2]) / (S * S); d[this.FI + i] += (clamp(pk * s * 3.2, -.35, .45) - d[this.FI + i]) * (1 - Math.exp(-t * 16));
    }
    /* Kopf: sitzt auf dem Hals wie auf einer Feder */
    if (rechne) { const h = M[3], o = this.KO, l = .13 * S, x = h[9] + h[3] * .13, y = h[10] + h[4] * .13, z = h[11] + h[5] * .13; this.stoss(d, o, x, y, z, t, kf, gk * (a.hitT > 0 ? .45 : .14)); /* Der Kopf bleibt beim Gehen und Laufen ruhig, nur ein Treffer reißt ihn herum (28.12.: Mit 14 und .50 schwang er im Takt der Schritte wie ein Flummi) */ const C = this.feder(a.hitT > 0 ? 12 : 26, a.hitT > 0 ? .55 : 1, t); let r = 0; for (let c = 0; c < 3; c++) { const u = d[o + c], v = d[o + 3 + c]; d[o + c] = C[0] * u + C[1] * v; d[o + 3 + c] = C[2] * u + C[3] * v; r += d[o + c] * d[o + c]; } const gk2 = (a.hitT > 0 ? .040 : .010) * S; if (r > gk2 * gk2) { r = gk2 / Math.sqrt(r); for (let c = 0; c < 6; c++) d[o + c] *= r; } p[0] = x + d[o]; p[1] = y + d[o + 1]; p[2] = z + d[o + 2]; this.laenge(p, 0, h[9], h[10], h[11], l); this.dreh(h, h[3] / S, h[4] / S, h[5] / S, (p[0] - h[9]) / l, (p[1] - h[10]) / l, (p[2] - h[11]) / l); }
  },
  /* Schlüsselbein: Wer den Arm hebt, hebt die Schulter mit, wer nach vorn greift, schiebt sie vor. Das Schultergelenk wandert, der ganze Arm mit ihm */
  schultern(a, M, S) {
    const c = M[2], K = a.sbK || (a.sbK = [0, 0]), V = a.sbV || (a.sbV = [0, 0]), e = 1 / (S * S); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, U = i ? 7 : 4, m = M[U], hoch = -(m[3] * c[3] + m[4] * c[4] + m[5] * c[5]) * e, vorn = -(m[3] * c[6] + m[4] * c[7] + m[5] * c[8]) * e, b = K[i] = .46 * smooth(-.45, .95, hoch) + Math.sin((a.clock || 0) * 1.7) * .010, v = V[i] = clamp(vorn, -.5, 1) * .24 * (1 - .4 * smooth(.2, 1, hoch)), x = -s * (1 - Math.cos(b)) * .146 - s * Math.abs(v) * .010, y = Math.sin(b) * .146, z = Math.sin(v) * .146; for (let q = 0; q < 3; q++) { const d = c[q] * x + c[3 + q] * y + c[6 + q] * z; m[9 + q] += d; M[U + 1][9 + q] += d; M[U + 2][9 + q] += d; } }
  },
  laenge(p, o, x, y, z, l) { const a = p[o] - x, b = p[o + 1] - y, c = p[o + 2] - z, k = l / Math.max(1e-5, Math.sqrt(a * a + b * b + c * c)); p[o] = x + a * k; p[o + 1] = y + b * k; p[o + 2] = z + c * k; },
  /* der Ellbogen beugt nur nach vorn und knickt nie über die Streckung */
  scharnier(p, mo, q, sx, sy, sz, l2, S) { const X = this.X; X.set(mo); const l1 = L_UA * S; this.dreh(X, (q[0] - sx) / l1, (q[1] - sy) / l1, (q[2] - sz) / l1, (p[0] - sx) / l1, (p[1] - sy) / l1, (p[2] - sz) / l1); const f = ((p[3] - p[0]) * X[6] + (p[4] - p[1]) * X[7] + (p[5] - p[2]) * X[8]) / S, g = .035 * l2; if (f < g) { const e = (g - f) / S; p[3] += X[6] * e; p[4] += X[7] * e; p[5] += X[8] * e; this.laenge(p, 3, p[0], p[1], p[2], l2); } },
  X: new Float32Array(12),
  /* Hände weichen aus: erst dem eigenen Körper (Hüfte, Rock, Schenkel nach dem Maß des Kleides), dann Wand und Möbeln */
  weiche(a, n, M, p, s, i, S, k, t) {
    const hm = n.hm, m0 = M[0], d = n.d; if (hm.hb && k > .05) { const T0 = i ? 13 : 10, th = M[T0], e = 1 / (S * S); for (let j = 3; j < 9; j += 3) { const x = p[j] - m0[9], y = p[j + 1] - m0[10], z = p[j + 2] - m0[11], lx = (x * m0[0] + y * m0[1] + z * m0[2]) * e, ly = (x * m0[3] + y * m0[4] + z * m0[5]) * e, lz = (x * m0[6] + y * m0[7] + z * m0[8]) * e, q = clamp((ly + .52) / .05 - .5, 0, 22.9), u = q | 0, hb = hm.hb[u] + (hm.hb[u + 1] - hm.hb[u]) * (q - u), r = j === 3 ? hm.r[1] * .55 : .020, v = clamp(-ly - .02, 0, .42), zs = -(th[3] * m0[6] + th[4] * m0[7] + th[5] * m0[8]) * e * v, tz = Math.max(.07, (hm.hv[u] - hm.hr[u]) / 2) + .03, w = (lz - zs - (hm.hv[u] + hm.hr[u]) * .4) / tz; if (w > -1 && w < 1) { const g = (hb + r) * Math.sqrt(1 - w * w * .8), f = lx * s; if (f < g) { const h = (g - f) * s * Math.min(1, k * 1.4); p[j] += m0[0] * h; p[j + 1] += m0[1] * h; p[j + 2] += m0[2] * h; } } } }
    /* feste Dinge: ein Blick je Bild und Seite, reihum */
    const H = this.HI + i * 3; if (((n.hi = (n.hi || 0) + 1) & 1) && a.zone === G.zone && World.grid) { let zx = 0, zz = 0; const x = p[6] + (p[6] - p[3]) * .5, y = p[7], z = p[8] + (p[8] - p[5]) * .5, c = World.inside(x, y, z, .045); if (c && !(c.top !== undefined && c.top < a.y + .35)) { this.raus(c, x, z, a.x, a.z, .05); zx = this.r[0] - d[H]; zz = this.r[1] - d[H + 1]; const l = Math.hypot(zx + d[H], zz + d[H + 1]); if (l > .5 * S) { zx = zz = 0; } } n['hx' + i] = c ? clamp(zx + d[H], -.5, .5) : 0; n['hz' + i] = c ? clamp(zz + d[H + 1], -.5, .5) : 0; }
    const f = 1 - Math.exp(-t * 14); d[H] += ((n['hx' + i] || 0) - d[H]) * f; d[H + 1] += ((n['hz' + i] || 0) - d[H + 1]) * f; const X = d[H], Z = d[H + 1]; if (Math.abs(X) + Math.abs(Z) > .002) { p[0] += X * .35; p[2] += Z * .35; p[3] += X * .9; p[5] += Z * .9; p[6] += X; p[8] += Z; this.laenge(p, 0, M[i ? 7 : 4][9], M[i ? 7 : 4][10], M[i ? 7 : 4][11], L_UA * S); }
  },
  /* kürzester Weg aus einem festen Ding heraus, und zwar zu der Seite, auf der der Körper steht */
  r: [0, 0], raus(c, x, z, ax, az, pad) {
    const r = this.r; if (c.r) { const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz) || 1e-3, g = c.r + pad - l; r[0] = dx / l * g; r[1] = dz / l * g; return r; }
    const f = (x, z, o) => { const dx = x - c.x, dz = z - c.z; o[0] = dx * c.c - dz * c.s; o[1] = dx * c.s + dz * c.c; }, h = this.lo, b = this.lk; f(x, z, h); f(ax, az, b); const ux = Math.abs(b[0]) - c.hx, uz = Math.abs(b[1]) - c.hz; let gx = 0, gz = 0; if (ux > uz) gx = Math.sign(b[0] || 1) * (c.hx + pad) - h[0]; else gz = Math.sign(b[1] || 1) * (c.hz + pad) - h[1]; r[0] = gx * c.c + gz * c.s; r[1] = -gx * c.s + gz * c.c; return r;
  }, lo: [0, 0], lk: [0, 0],
};
/* ---------- Sprung, Landung und Rolle ----------
   Schlüsselhaltungen wie bei den Hieben (Zeit von 0 bis 1, Gelenkwinkel), weich verbunden. g ist das linke, b das rechte Bein; gespiegelt wird nach dem Fuß, der gerade vorn ist. */
{
  const H = Nachschwung, fertig = L => { L.js = [...new Set(L.flatMap(q => Object.keys(q[1])))].map(n => [n, J[n]]); return L; };
  /* aus dem Stand: strecken, Knie anziehen, Beine zum Boden */
  H.SPR = fertig([[0, { gx: .10, gk: .06, bx: .14, bk: .08, sx: .10, hx: -.10, lx: -.25, lz: .22, le: -.55, ax: -.25, az: .22, ae: -.55 }], [.22, { gx: -.22, gk: .42, bx: -.02, bk: .40, sx: .14, hx: -.06, lx: -.62, lz: .34, le: -.80, ax: -.58, az: .36, ae: -.78 }], [.50, { gx: -.56, gk: .92, bx: -.30, bk: .84, sx: .20, hx: 0, lx: -.50, lz: .52, le: -.72, ax: -.44, az: .54, ae: -.70 }], [.76, { gx: -.46, gk: .52, bx: -.34, bk: .52, sx: .20, hx: .08, lx: -.22, lz: .58, le: -.52, ax: -.18, az: .58, ae: -.52 }], [1, { gx: -.32, gk: .30, bx: -.24, bk: .30, sx: .18, hx: .10, lx: -.02, lz: .40, le: -.40, ax: 0, az: .40, ae: -.40 }]]);
  /* aus dem Lauf: ein Bein greift weit nach vorn, das andere zieht nach, die Arme gegengleich */
  H.SPL = fertig([[0, { gx: -.92, gk: 1.10, bx: .52, bk: .16, sx: .22, sy: -.16, hx: -.12, lx: .48, lz: .18, le: -.90, ax: -.72, az: .16, ae: -1.10 }], [.30, { gx: -1.12, gk: .92, bx: .58, bk: .62, sx: .24, sy: -.14, hx: -.10, lx: .36, lz: .42, le: -.80, ax: -.66, az: .36, ae: -.95 }], [.62, { gx: -1.00, gk: .52, bx: .44, bk: .98, sx: .24, sy: -.06, hx: -.06, lx: .12, lz: .52, le: -.62, ax: -.38, az: .46, ae: -.74 }], [1, { gx: -.58, gk: .24, bx: .16, bk: 1.12, sx: .22, sy: .04, hx: 0, lx: -.08, lz: .34, le: -.58, ax: 0, az: .32, ae: -.62 }]]);
  Halt.flug = function (a, T) {
    let s = a.spr; if (!s || G.t - s.t > .25) s = a.spr = { l: undefined, lauf: (a.v || 0) > 2.2 || (a.spd || 0) > 2.2, v0: Math.max(3, a.vy > 1 ? a.vy : 5.4), sei: ((a.gp || 0) % 1 + 1) % 1 < .5 ? 1 : -1, fall: !(a.vy > 1) }; s.t = G.t; s.vy = a.vy || 0;
    const u = s.fall ? .50 + clamp(-s.vy / 13, 0, .42) : clamp((s.v0 - s.vy) / (2 * s.v0), 0, .995), Q = this.Q, w = smooth(-6.5, -11, s.vy), t = a.clock || 0; Q.fill(0); swingPose(Q, s.lauf ? H.SPL : H.SPR, u); if (s.sei < 0) this.spiegel(Q); for (let i = 0; i < JN; i++) T[i] = Q[i]; T[J.gz] = .07; T[J.bz] = .08;
    if (w > 0) { /* langer Fall: Die Arme rudern, die Beine suchen den Boden */ T[J.lz] += w * (.55 + Math.sin(t * 9) * .22); T[J.az] += w * (.55 + Math.cos(t * 9) * .22); T[J.lx] -= w * .35; T[J.ax] -= w * .35; T[J.gx] += Math.sin(t * 7) * .22 * w; T[J.bx] -= Math.sin(t * 7) * .22 * w; } if (a.drawn === 1 && a.weapon) T[J.wx] = 1.7;
    /* Fußspitzen: beim Abdruck lang, vor dem Aufsetzen angezogen */ a.zeh = lerp(.62, -.10, smooth(.10, .72, u));
  };
  /* Landung: Hüfte und Knie federn in Nachschwung.zeige; hier stehen die Füße sofort fest und der Laufschritt geht mit dem vorderen Fuß weiter */
  Halt.landung = function (a, T, dt, act, sw) {
    const s = a.spr; if (!s || a.air || act === 'jump' || act === 'roll') return; a.zeh = 0; if (s.l === undefined) { s.l = 0; s.k = clamp(-(s.vy || 0) / 6.5, .35, 1.6); a.gw = Math.max(a.gw || 0, .85); if (s.lauf && (a.v || 0) > 1.5) { a.gp = Math.floor(a.gp || 0) + (s.sei > 0 ? .02 : .52); a.lw = Math.max(a.lw || 0, .7); } if (s.k > .5 && a.isP && G.puff && G.zone === 'world') G.puff(a.x, a.y + .06, a.z, 4, [.22, .19, .13], .7, { o: .22 }); }
    s.l += Math.min(dt, .05); const lauf = smooth(1, 3.5, a.v || 0), D = lerp(.50, .26, lauf) * (.8 + s.k * .3); if (s.l > D || sw) { a.spr = null; return; } const u = s.l / D, w = smooth(0, .12, u) * (1 - smooth(.40, 1, u)) * (1 - lauf) * Math.min(1, s.k); if (w <= 0) return;
    /* im Stand: Füße etwas breiter, Arme nach unten und leicht nach vorn, dann auspendeln */ T[J.gz] += .09 * w; T[J.bz] += .09 * w; T[J.gx] -= .10 * w; T[J.bx] += .04 * w; if (!a.drawn) { T[J.lx] -= .22 * w; T[J.ax] -= .22 * w; T[J.lz] += .10 * w; T[J.az] += .10 * w; }
  };
  /* Rolle über die rechte Schulter: abtauchen, Hände und Schulter, runder Rücken mit angezogenen Knien und Armen am Körper, auf den linken Fuß, weiterlaufen.
     ne: Drehung nach vorn, rr: über die Schulter geneigt, tw: um die eigene Achse, ho: Flug über dem Boden */
  H.ROL = [[0, { sx: .30, hx: .05, gx: -.80, gk: 1.00, bx: .30, bk: .40, lx: -.50, lz: .15, le: -.90, ax: -.60, az: .15, ae: -.90, y: -.06 }, { ne: .10, rr: 0, tw: 0, ho: 0 }],
    [.13, { sx: .72, sy: .30, hx: .45, gx: -1.30, gk: 1.30, bx: .30, bk: .50, lx: -1.55, lz: .05, le: -.60, ax: -1.55, az: -.15, ae: -.55, y: -.10 }, { ne: .95, rr: -.10, tw: -.18, ho: .03 }],
    [.25, { sx: .98, sy: .42, hx: .80, hz: .18, gx: -1.25, gk: 1.10, bx: .05, bk: .75, lx: -1.80, lz: .10, le: -.95, ax: -1.70, az: -.25, ae: -1.10, y: 0 }, { ne: 1.95, rr: -.30, tw: -.42, ho: .02 }],
    [.36, { sx: 1.08, sy: .34, hx: .92, hz: .22, gx: -1.85, gk: 1.80, bx: -1.35, bk: 1.60, lx: -1.15, lz: .02, le: -1.75, ax: -1.05, az: .02, ae: -1.85, y: 0 }, { ne: 3.00, rr: -.38, tw: -.46, ho: 0 }],
    [.47, { sx: 1.05, sy: .10, hx: .88, hz: .08, gx: -2.20, gk: 2.25, bx: -2.05, bk: 2.20, lx: -.86, lz: .04, le: -1.38, ax: -.86, az: .04, ae: -1.42, y: 0 }, { ne: 4.10, rr: -.18, tw: -.24, ho: 0 }],
    [.57, { sx: 1.10, sy: 0, hx: .55, gx: -2.12, gk: 2.30, bx: -1.98, bk: 2.25, lx: -.80, lz: .10, le: -1.00, ax: -.82, az: .10, ae: -1.05, y: -.20 }, { ne: 5.12, rr: 0, tw: 0, ho: 0 }],
    [.67, { sx: 1.18, hx: .02, gx: -1.90, gk: 2.25, bx: -1.72, bk: 2.25, lx: -.72, lz: .16, le: -.62, ax: -.66, az: .16, ae: -.68, y: -.50 }, { ne: 5.98, rr: 0, tw: 0, ho: 0 }],
    [.78, { sx: .92, hx: -.28, gx: -1.55, gk: 1.95, bx: -1.20, bk: 2.00, lx: -.42, lz: .14, le: -.66, ax: -.62, az: .14, ae: -.80, y: -.40 }, { ne: TAU, rr: 0, tw: 0, ho: 0 }],
    [.89, { sx: .58, hx: -.26, gx: -1.05, gk: 1.40, bx: -.70, bk: 1.40, lx: -.12, lz: .12, le: -.86, ax: -.56, az: .12, ae: -.98, y: -.22 }, { ne: TAU, rr: 0, tw: 0, ho: 0 }],
    [1, { sx: .30, hx: -.16, gx: -.45, gk: .70, bx: -.20, bk: .70, lx: .10, lz: .12, le: -1.00, ax: -.40, az: .12, ae: -1.05, y: -.08 }, { ne: TAU, rr: 0, tw: 0, ho: 0 }]];
  fertig(H.ROL); const R2 = H.ROL.map(q => [q[0], q[2]]); R2.js = ['ne', 'rr', 'tw', 'ho'].map((k, i) => [k, i]); const W4 = new Float32Array(4);
  Halt.rolle = function (a, T, u) {
    const z = a.rol || (a.rol = {}); u = clamp(u, 0, 1); if (!(u >= (z.u ?? 2))) { z.P = z.P || new Float32Array(JN); if (a.pose) z.P.set(a.pose); else z.P.fill(0); z.h0 = a.hipO || 0; } z.u = u >= .985 ? undefined : u; T.fill(0); swingPose(T, H.ROL, u); W4.fill(0); swingPose(W4, R2, u); z.ne = W4[0]; z.rr = W4[1]; z.tw = W4[2]; z.ho = W4[3]; z.py = .92; z.b = 1 - smooth(.58, .70, u);
    /* aus der laufenden Bewegung heraus */ const k = smooth(0, .15, u); if (k < 1) { for (let i = 0; i < JN; i++) T[i] = lerp(z.P[i], T[i], k); z.ne *= k; } T[J.wx] = 1.6; /* die Beine übernehmen den Laufschritt erst aus der Hocke heraus */ if (a.lw > (z.g = smooth(.74, 1, u))) a.lw = z.g; T[J.gz] = T[J.bz] = .06;
  };
  /* Tempo der Rolle über die Zeit: kein Ruck beim Abtauchen, langsamer auf dem Rücken, am Ende das Lauftempo */
  Halt.rollTempo = u => 1.018 * lerp(lerp(.92, 1.34, smooth(0, .20, u)), lerp(.86, .80, smooth(.6, 1, u)), smooth(.28, .62, u));
  /* Rollende liegen immer genau auf dem Boden: tiefster Punkt des Körpers über alle Knochen */
  H.AUF = [[3, 0, .14, -.01, .100], [2, 0, .26, -.055, .060], [2, 0, .10, -.055, .085], [1, 0, .02, -.045, .090], [0, 0, 0, -.035, .105], [4, 0, 0, 0, .070], [7, 0, 0, 0, .070], [5, 0, 0, 0, .050], [8, 0, 0, 0, .050], [6, 0, -.06, 0, .030], [9, 0, -.06, 0, .030], [11, 0, 0, 0, .062], [14, 0, 0, 0, .062], [12, 0, 0, -.03, .072], [15, 0, 0, -.03, .072], [12, 0, -.03, .13, .040], [15, 0, -.03, .13, .040]];
  H.boden = function (a, M, S) { const z = a.rol; if (!z || !(z.b > 0)) return; let tief = 1e9; /* war 9: Wo das Land höher als neun Meter liegt, flog David bei jeder Rolle durch die Luft (28.12.) */ for (const [i, x, y, w, r] of this.AUF) { const m = M[i], h = m[1] * x + m[4] * y + m[7] * w + m[10] - r * S; if (h < tief) tief = h; } const d = (a.y + z.ho * S - tief) * z.b * smooth(0, .12, z.u ?? 1); for (const m of M) m[10] += d; };
}
