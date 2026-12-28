'use strict';
/* Alles ist fest: hält beim Gehen von jedem sichtbaren Ding ab, das beim Bauen kein Hindernis bekommen hat. Die Liste (festliste.js) misst bau/proben/fest.js am fertigen Netz aus (Befehl festbau).
   Eigenes feines Raster (2 m), damit Blicke, Kamera und Pfeile nichts davon merken und das Gehen nichts kostet. Lädt nach world.js und hochland.js. */
const Fest = {
  n: 0, G: new Map(), W: 2,
  lies() { if (this.L) return this.L; const D = typeof FESTLISTE === 'undefined' ? null : FESTLISTE; if (!D) return this.L = []; const by = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); return u.buffer; }, p = new Float32Array(by(D.p)), k = new Int16Array(by(D.k)), L = []; for (let i = 0; i < p.length / 2; i++) L.push({ x: p[i * 2], z: p[i * 2 + 1], hx: k[i * 4] / 100, hz: k[i * 4 + 1] / 100, y0: k[i * 4 + 2] / 20 - .4, y1: k[i * 4 + 2] / 20 + k[i * 4 + 3] / 100 }); return this.L = L; },
  /* land 0: Karrow, Südmark, Küste und alle Verliese; 1: das Hochland, wenn es gebaut wird */
  setz(land) {
    const R = 1.2, w = this.W; for (const c of this.lies()) { if ((c.x < 500 && c.z > LAND2 - 8 ? 1 : 0) !== land) continue; const h = c.hz || c.hx; for (let i = Math.floor((c.x - c.hx - R) / w); i <= Math.floor((c.x + c.hx + R) / w); i++) for (let j = Math.floor((c.z - h - R) / w); j <= Math.floor((c.z + h + R) / w); j++) { const k = i * 8192 + j; let a = this.G.get(k); if (!a) this.G.set(k, a = []); a.push(c); } this.n++; }
  },
  /* Wege der Leute führen um diese Dinge herum */
  wege(land) { for (const c of this.lies()) { if (c.x > 500 || (c.z > LAND2 - 8 ? 1 : 0) !== land) continue; const h = c.hz || c.hx; for (let j = Math.floor(c.z - h - .3 + 256); j <= c.z + h + .3 + 256; j++) for (let i = Math.floor(c.x - c.hx - .3 + 256); i <= c.x + c.hx + .3 + 256; i++) { const x = i - 255.5, z = j - 255.5; if (i < 0 || i > 511 || j < 0 || j > 4095) continue; if (Math.abs(x - c.x) < c.hx + .3 && Math.abs(z - c.z) < h + .3) World.nav[j * 512 + i] = 1; } } },
  /* Kreis r an der Stelle p aus allem herausschieben */
  raus(p, r, y) {
    const L = this.G.get(Math.floor(p.x / this.W) * 8192 + Math.floor(p.z / this.W)); if (!L) return false; let hit = false; for (const c of L) {
      if (y + 1.5 < c.y0 || y + .5 > c.y1) continue; const dx = p.x - c.x, dz = p.z - c.z; if (!c.hz) { const d = Math.hypot(dx, dz), m = c.hx + r; if (d < m) { if (d > .001) { p.x = c.x + dx * m / d; p.z = c.z + dz * m / d; } else p.x = c.x + m; hit = true; } continue; }
      const qx = clamp(dx, -c.hx, c.hx), qz = clamp(dz, -c.hz, c.hz), ox = dx - qx, oz = dz - qz, d = Math.hypot(ox, oz); if (d >= r) continue; hit = true; if (d > 1e-4) { p.x = c.x + qx + ox / d * r; p.z = c.z + qz + oz / d * r; } else if (c.hx - Math.abs(dx) < c.hz - Math.abs(dz)) p.x = c.x + Math.sign(dx || 1) * (c.hx + r); else p.z = c.z + Math.sign(dz || 1) * (c.hz + r);
    } return hit;
  }
};
{ const n0 = World.buildNav, r0 = World.resolve; World.buildNav = (a = 0, b = 2048) => { const l = a >= 2048 ? 1 : 0, q = n0(a, b); Fest.setz(l); Fest.wege(l); return q; };
  /* erst Wände, dann Dinge, dann noch einmal Wände: So schiebt nichts durch eine Mauer */ World.resolve = (p, r, y) => { const a = r0(p, r, y); if (!Fest.n || !Fest.raus(p, r, y)) return a; r0(p, r, y); return true; }; }
