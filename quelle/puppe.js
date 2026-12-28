'use strict';
/* Der Held im Menü: ein Fenster, hinter dem das Spiel ihn in einer dunklen Nische zeichnet, mit allem, was er gerade trägt. Wischen dreht ihn. Lädt nach ui.js. */
const Puppe = {
  an: 0, dreh: -.42, ziel: -.42, neu: 0, wahl: null,
  nische() {
    if (this.m) return this.m; const b = new MB(); b.mat(MAT.rock, 0x4a4540);
    /* halbrunde Wand hinter ihm, Boden, zwei Sockel mit Kerzen */ const n = 18, R = 1.75, s = b.n; for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) { const a = Math.PI * (.06 + .88 * i / n), y = -.05 + j * .55, w = 1 + Math.sin(i * 1.7 + j) * .012; b.vert(Math.cos(a) * R * w, y, -Math.sin(a) * R * .9 * w, -Math.cos(a), 0, Math.sin(a), null, undefined, i * .30, y, 0); } for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const a = s + j * (n + 1) + i; b.i.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    b.mat(MAT.cobble, 0x5a544c).cyl(1.05, 1.0, .06, 30, -.06); b.mat(MAT.rock, 0x3a3632).cyl(2.4, 2.4, .02, 24, -.09); for (const x of [-.98, .98]) { b.push().at(x, 0, -.72); b.mat(MAT.rock, 0x55504a).cyl(.16, .13, .82, 10, -.08); for (const [q, z, h] of [[0, 0, .17], [.07, .05, .10], [-.06, .06, .07]]) { b.mat(MAT.plain, 0xe8dcc0).push().at(q, .74, z).cyl(.022, .020, h, 8).pop(); b.mat(MAT.glow, 0xffc060).push().at(q, .74 + h + .022, z).ball(.012, 7, 6, 1, 2.1, 1).pop(); } b.pop(); }
    return this.m = b.build();
  },
  bild(dt) {
    const f = $('pup'), p = G.p; if (!f || !p) return; const r = f.getBoundingClientRect(), W = GLX.vw || innerWidth, H = GLX.vh || innerHeight; if (r.width < 40 || r.height < 40) return; this.dreh = lerp(this.dreh, this.ziel, 1 - Math.exp(-dt * 9));
    const c = G.cam, alt = { ...c }, o = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, act: p.act, drawn: p.drawn, spd: p.spd, v: p.v, near: p.near, atk: p.atk, zone: p.zone, lean: p.lean, bank: p.bank, hitT: p.hitT, flash: p.flash }, m = G.mode;
    Object.assign(p, { yaw: this.dreh, act: 'idle', spd: 0, v: 0, near: true, atk: null, lean: 0, bank: 0, hitT: 0, flash: 0, drawn: 0 }); p.clock = (p.clock || 0) + dt;
    /* Kamera so legen, dass er mitten im Fenster steht und vom Scheitel bis zu den Stiefeln hineinpasst */
    const fov = W / H < 1 ? 1.16 : .92, ty = Math.tan(fov / 2), tx = ty * W / H, D = 1.06 / (ty * r.height / H), nx = (r.left + r.width / 2) / W * 2 - 1, ny = 1 - (r.top + r.height / 2) / H * 2, F = [0, 0, -1], Rx = [1, 0, 0], cy = p.y + .97, ox = -nx * tx * D, oy = -ny * ty * D;
    c.x = p.x - F[0] * D + Rx[0] * ox; c.z = p.z - F[2] * D + Rx[2] * ox; c.y = cy + oy + .04; c.tx = c.x + F[0] * 4; c.tz = c.z + F[2] * 4; c.ty = c.y - .02;
    try {
      const M = A.id(); A.tr(M, p.x, p.y, p.z); GLX.put(this.nische(), M); DRAW[p.rig || 'human'](p, dt); const k = .92 + Math.sin(G.t0 = (G.t0 || 0) + dt * 9) * .05 + Math.sin(G.t0 * 1.7) * .04, L = [[-1.4, 2.3, 2.1, 7, [1.75, 1.5, 1.2]], [1.9, 1.9, .4, 5, [.55, .78, 1.2]], [0, 2.5, -1.1, 3.2, [1.0, 1.1, 1.35]], [-1.0, 1.12, -.55, 3.0, [2.9 * k, 1.5 * k, .55 * k]], [1.0, 1.12, -.55, 3.0, [2.9 * k, 1.5 * k, .55 * k]]].map(([x, y, z, r, q]) => ({ x: p.x + x, y: p.y + y, z: p.z + z, r, c: q }));
      GLX.render({ jump: this.neu ? 1 : 0, cam: c, t: G.t, pl: [p.x, p.y, p.z], lights: L, parts: [], cloud: 0, size: SIZE, wet: 0, outl: 0, hull: 0, fov: 1, dof: null, zen: [.02, .02, .022], hor: [.03, .028, .026], sunCol: [0, 0, 0], sunDir: [0, 1, 0], moonDir: [0, 1, 0], night: 0, ambU: [.16, .155, .16], ambD: [.08, .07, .06], fog: .0, exp: 1.12, lut: ['crypt', 'crypt', 0], statics: [], insts: [], grass: null, water: [], indoor: 1 }); this.neu = 0;
    } finally { Object.assign(p, o); Object.assign(c, alt); if (alt.r === undefined) c.r = undefined; G.mode = m; G.jump = 1; }
  },
  /* Fenster mit den Plätzen am Körper; w: angelegtes Stück antippen zeigt es */
  html(slot) { const S = L => `<div class="ps">${L.map(slot).join('')}</div>`; return `${S([['w', 'Waffe', 'sword', 0], ['b', 'Bogen', 'bow', 0], ['s', 'Zauber', 'flame', 4]])}<div class="pd" aria-label="Zum Drehen wischen"></div>${S([['a', 'Rüstung', 'armor', 1], ['r', 'Ring', 'ring', 2], ['n', 'Kette', 'ring', 2]])}`; },
  zeigen(on) { if (on && !this.an && G.p) { G.p.pose = null; G.p.pv = null; G.p.lw = 0; this.dreh = this.ziel = -.42; } this.an = !!on; this.neu = 1; this.wahl = null; $('sheet').classList.toggle('mit', this.an); if (!on) $('pup').innerHTML = ''; },
};
if ($('det') && $('det').before) { const p = document.createElement('div'); p.id = 'pup'; $('det').before(p); let x = null, q0 = 0; p.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x = e.clientX; q0 = Puppe.ziel; try { p.setPointerCapture(e.pointerId); } catch (f) { } }); p.addEventListener('pointermove', e => { if (x !== null) Puppe.ziel = q0 + (e.clientX - x) * .011; }); for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, () => { x = null; }); }
