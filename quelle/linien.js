'use strict';
/* Linien: gemeinsame Technik der fünf Geschichten, die sich durch das ganze Spiel ziehen (quests/hund, briefe, henker, frau, wette).
   Der Hund an Davids linker Seite, der Schatten, der zu spät kommt, die Frau ohne Schatten, Davids Sachen in fremder Verwahrung, das Kerbholz mit echten Zahlen und Hilfen für ruhige Zwischenszenen.
   Orte und Räume stehen in linienorte.js. Lädt nach questhilf.js und vor allen qst*.js. */
const Linien = {
  /* ---------- Davids Sachen in fremder Verwahrung ---------- */
  /* Alles, was er bei sich hat, liegt im Merker k und damit in jedem Spielstand. holen() gibt es vollständig zurück und lässt, was inzwischen dazukam. */
  ablegen(k) {
    const p = G.p; if (G.flag[k]) return; for (const s of ['r', 'n']) if (p.eq[s] && IT[p.eq[s]]) Content.schmuck(p.eq[s], 0); G.flag[k] = { inv: { ...p.inv }, eq: { ...p.eq }, gold: p.gold };
    p.inv = {}; for (const s in p.eq) p.eq[s] = null; p.gold = 0; p.drawn = 0; p.bow = null; G.dress(); UI.dirty = 1;
  },
  holen(k) {
    const p = G.p, s = G.flag[k]; if (!s || typeof s !== 'object') return false; delete G.flag[k]; for (const i in s.inv) if (IT[i]) p.inv[i] = (p.inv[i] || 0) + s.inv[i]; p.gold += s.gold || 0;
    for (const q in s.eq) { const id = s.eq[q]; if (!id || p.eq[q] && p.eq[q] !== id) continue; p.eq[q] = id; if ((q === 'r' || q === 'n') && IT[id]) Content.schmuck(id, 1); } G.dress(); UI.dirty = 1; return true;
  },

  /* ---------- Das Kerbholz: echte Zahlen aus dem Spiel ---------- */
  tote() { let n = 0; for (const k in G.kills) if (MON[k] && MON[k].hum && !MON[k].dead && !/^kes_hung|gerippe|leiche/.test(k)) n += G.kills[k]; return n; },
  milde() { return (G.flag.milde || 0) + ['hk_frei', 'fh_frei', 'ker_kil', 'gi_wahr', 'hu_gerettet', 'bv_getauft', 'bv_name', 'bv_ertrunken', 'hk_warn', 'fs_befreit'].filter(k => G.flag[k]).length; },
  holz() {
    const K = n => n ? Array.from({ length: Math.ceil(n / 5) }, (_, i) => '|'.repeat(Math.min(5, n - i * 5))).join(' ') : 'keine Kerbe', a = this.tote(), b = this.milde(), z = (n, e, m) => n === 1 ? '1 ' + e : n + ' ' + m;
    UI.lies('Das Kerbholz', `Auf der linken Seite stehen die Menschen, die du getötet hast: ${z(a, 'Kerbe', 'Kerben')}. ${K(a)}   Auf der rechten Seite stehen die, die du verschont oder gerettet hast: ${z(b, 'Kerbe', 'Kerben')}. ${K(b)}   Clemens hat keine einzige vergessen.`);
  },

  /* ---------- Szenen: Ruhe, Musik, Klänge am Ort ---------- */
  /* wie Szene.spiele, dazu: s.pause(t), s.musik(Stück, laut, ein), s.stille(v), s.horch(Klang, [x,y,z], laut, o), s.hund({x,z,yaw,act}); am Ende ist alles wieder, wie es war */
  szene(ort, f, ende) {
    if (Szene.an) return 0; const me = this; me.hund.sz = null; me.dinge = []; const r = Szene.spiele(ort, function* (s) {
      G.zone = G.p.zone = s.zone; G.nT = -9; let kanal = 0;
      Object.assign(s, {
        pause: (t = .7) => s.warte(t),
        musik(n, laut = .8, ein = 1.5) { kanal = 1; if (typeof MUS !== 'undefined' && AU.c && MUS.an) MUS.an('ln', n, ein, laut, 0, 0); },
        musikAus(t = 2) { if (typeof MUS !== 'undefined' && AU.c && MUS.D && MUS.D.ln) MUS.weg('ln', t); },
        stille(v = .85) { G.silence = v; me.still = 1; },
        horch(k, q, v = .8, o = {}) { const a = Array.isArray(q) ? (w => ({ x: w[0], z: w[2] }))(s.w(...q)) : q; if (typeof KLANG !== 'undefined' && KLANG.bank && KLANG.bank[k]) KLANG.ort(k, a, v, { weit: 40, ...o }); else if (AU.c) AU.play(k, v * .6); },
        nah(k, v = .8, o = {}) { QB.ton(k, v); void o; },
        hund(o) { if (!o) { me.hund.sz = 'weg'; return; } const [x, y, z] = s.w(o.x, o.y || 0, o.z), h = me.hund.da(); Object.assign(h, { x, z, y: s.zone === 'world' && o.y === undefined ? World.ground(x, z, World.height(x, z) + .5) : y, yaw: (o.yaw || 0) + (ort.ry || 0), act: o.act || 'idle', zone: s.zone }); h.lx0 = undefined; me.hund.sz = { act: o.act || 'idle' }; return h; },
        hundGeht(x, z, v = 1.3, act = 'ground') { const q = s.w(x, 0, z), h = me.hund.da(); me.hund.sz = { x: q[0], z: q[2], v, act }; return () => !me.hund.sz || me.hund.sz.x === undefined; },
        licht3(x, y, z, c = [1.05, .55, .22], r = 6, t = 90) { const q = s.w(x, y, z); G.flash(q[0], q[1], q[2], c, r, t); },
        /* einzelnes Ding, das nur in dieser Szene steht und sich bewegen lässt */
        ding(mesh, o = {}) { const d = { mesh, x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0, sc: 1, c: [1, 1, 1], mat: 0, w: s.w, ry0: ort.ry || 0, ...o }; me.dinge.push(d); return d; },
        /* läuft nebenher: f(0 bis 1) über t Sekunden */
        neben(t, f) { L.push([0, t, f]); f(0); },
        ueber(t, f) { let u = 0; f(0); return dt => { u += dt; f(Math.min(1, u / t)); return u >= t; }; },
        /* Gesicht groß: d Meter davor, seit nach rechts, auf = Höhe der Augen, h = Höhe der Kamera, ran = Rest der Strecke am Ende */
        gross(a, o = {}) { const b = a === G.p ? s.held : a, yw = a === G.p ? s.held.yaw : a.szene.yaw, d = o.d ?? 1.15, q = o.seit ?? .32, k = o.ran ?? .90, H = o.auf ?? 1.56, P = u => ({ x: b.x + (Math.sin(yw) * d + Math.cos(yw) * q) * u, y: b.y + H + ((o.h ?? H + .02) - H) * u, z: b.z + (Math.cos(yw) * d - Math.sin(yw) * q) * u }); s.kamera({ von: P(1), nach: P(k), blick: { x: b.x, y: b.y + H - .03, z: b.z }, hoch: 0, t: o.t || 6, wack: .006 }); s.linse(o.linse ?? -.22); },
        linse(v = 0) { G.fovK = v; }
      });
      const L = []; s.takt = dt => { if (typeof Schreck !== 'undefined') Schreck.hauch = 3; /* keine Atemwolke vor dem Gesicht */ for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q[0] += dt; q[2](Math.min(1, q[0] / q[1])); if (q[0] >= q[1]) L.splice(i, 1); } }; const k0 = s.kamera; s.kamera = k => { G.fovK = 0; k0(k); };
      yield* f(s);
    }, weg => { G.silence = 0; me.still = 0; if (typeof MUS !== 'undefined' && AU.c && MUS.D && MUS.D.ln) MUS.weg('ln', 2.5); G.fl = []; G.fovK = 0; me.dinge = []; me.hund.sz = null; me.hund.da().blickAn = null; me.hund.riesen = null; me.hund.nach(1); if (ende) ende(weg); });
    if (!r && ende) ende(1); return r;
  },

  dinge: [],
  dingeMalen() { const m = this.dm || (this.dm = A.id()); for (const d of this.dinge) { const M = typeof d.mesh === 'string' ? Mesh[d.mesh] : d.mesh; if (!M || d.weg) continue; const k = d.sc; if (d.M) { /* haftet an einem Glied */ const B = d.M(); if (!B) continue; A.copy(m, B); A.tr(m, d.x, d.y, d.z); } else { const q = d.w(d.x, d.y, d.z); A.reset(m); A.tr(m, q[0], q[1], q[2]); A.ry(m, d.ry + d.ry0); } if (d.rx) A.rx(m, d.rx); if (d.rz) A.rz(m, d.rz); if (Array.isArray(k)) A.sc(m, k[0], k[1], k[2]); else if (k !== 1) A.sc(m, k, k, k); GLX.put(M, m, d.c[0], d.c[1], d.c[2], d.mat); } },

  /* ---------- Der Hund, den nur David sieht ---------- */
  /* Kein Gegner, kein Hindernis, kein Ziel. Er geht links. Stehen in P Bedingungen, geht er dorthin und legt sich hin. Den Kopf dreht er immer zu dem, der hinter David steht. */
  hund: {
    a: null, sz: null, P: [], u: 0,
    da() { if (this.a) return this.a; const L0 = MON.wolf.look; return this.a = { k: 'ln_hund', id: 'ln_hund', n: 'Hund', rig: 'quad', r: .4, look: { ...L0, basis: L0.basis || L0, foto: L0.foto || 'wolf1', fotoT: [.66, .70, .78], scale: 1.06, dick: undefined }, hp: 1, hpMax: 1, m: { sp: 6 }, st: 'idle', act: 'idle', at: 0, ph: 0, clock: rnd(20), spd: 0, vx: 0, vz: 0, yaw: 0, x: 0, y: 0, z: 0, zone: 'x', lookY: 0 }; },
    /* wohin er jetzt gehört: null = nicht da, {x,z,act,yaw} = fester Platz, sonst an Davids linke Seite */
    wo() { if (F('hu_fort') || F('hu_verkauft') && !F('hu_zurueck')) return null; const da = F('hu_da'); for (const [ok, q, frueh] of this.P) if ((da || frueh) && ok()) return typeof q === 'function' ? q() : q; return da ? 'links' : null; },
    platz() { const p = G.p, l = 1.15, v = p.spd > .6 ? -.35 : .10; return [p.x + Math.cos(p.yaw) * l + Math.sin(p.yaw) * v, p.z - Math.sin(p.yaw) * l + Math.cos(p.yaw) * v]; },
    boden(x, z, y) { return G.zone === 'world' ? World.ground(x, z, y + .6) : 0; },
    nach(sofort) { const h = this.da(), w = this.wo(), p = G.p; if (!w || !p) { h.zone = 'x'; return; } const z = w === 'links' ? this.platz() : [w.x, w.z], zo = w === 'links' ? G.zone : w.zone || 'world'; if (zo !== G.zone) { h.zone = 'x'; return; } if (sofort || h.zone !== zo) { h.zone = zo; h.x = z[0]; h.z = z[1]; h.y = w.y ?? this.boden(h.x, h.z, p.y); h.yaw = w === 'links' ? p.yaw : w.yaw || 0; h.lx0 = undefined; } },
    tick(dt) {
      const p = G.p; if (!p || !G.npc) return; const h = this.da(), s = this.sz; h.clock += dt; if (s === 'weg') { h.zone = 'x'; return; }
      let ziel = null, tempo = 1.4, act = 'idle', yaw = h.yaw;
      if (s) { if (s.x !== undefined) { ziel = [s.x, s.z]; tempo = s.v; } else { h.act = s.act; h.spd = 0; this.blick(h, dt); return; } }
      else { if (Szene.an) { return; } const w = this.wo(); if (!w) { h.zone = 'x'; return; } const zo = w === 'links' ? G.zone : w.zone || 'world'; if (zo !== G.zone) { h.zone = 'x'; return; } const q = w === 'links' ? this.platz() : [w.x, w.z], d = Math.hypot(h.x - q[0], h.z - q[1]); if (h.zone !== zo || d > (w === 'links' ? 16 : 45)) { this.nach(1); return; } ziel = q; act = w === 'links' ? 'idle' : w.act || 'ground'; yaw = w === 'links' ? p.yaw : w.yaw ?? h.yaw; tempo = w === 'links' ? Math.max(1.3, p.spd * 1.12 + d * 1.6) : 2.2; if (w.y !== undefined) h.ny = w.y; else h.ny = undefined; }
      const dx = ziel[0] - h.x, dz = ziel[1] - h.z, d = Math.hypot(dx, dz), nah = act === 'idle' ? .16 : .07; if (d > nah && !(act === 'idle' && h.spd < .1 && d < .55)) { const v = Math.min(tempo, d * 3.2 + .25), k = Math.min(1, v * dt / d); h.x += dx * k; h.z += dz * k; h.spd = v; h.act = v > 2.7 ? 'run' : 'walk'; h.yaw += clamp(angDiff(h.yaw, d > .35 ? Math.atan2(dx, dz) : yaw), -6 * dt, 6 * dt) || 0; } else { h.spd = 0; h.act = act; h.yaw += clamp(angDiff(h.yaw, yaw), -3 * dt, 3 * dt) || 0; if (s && s.x !== undefined) { this.sz = { act: s.act }; } }
      if (h.ny !== undefined && h.spd < .1) h.y = h.ny; else h.y = this.boden(h.x, h.z, h.y); this.blick(h, dt);
    },
    /* Er sieht nie David an. Er sieht zu dem, der hinter ihm steht. */
    blick(h, dt) { if (h.act === 'ground') { h.lookY = lerp(h.lookY || 0, 0, Math.min(1, dt * 3)); return; } const c = G.cam, q = h.blickAn || (F('hu_gebellt') && offen('hu_antwort') ? G.p : null); if (q) { h.lookY = lerp(h.lookY || 0, clamp(angDiff(h.yaw, Math.atan2(q.x - h.x, q.z - h.z)), -1.5, 1.5), Math.min(1, dt * 3)); return; } h.lookY = lerp(h.lookY || 0, clamp(angDiff(h.yaw, Math.atan2(c.x - h.x, c.z - h.z)), -1.5, 1.5), Math.min(1, dt * 2.4)); },
    /* Die beiden anderen Köpfe des Wächters: draußen vor dem Kai von Brackhafen, groß wie ein Haus. Liste [x, y, z, yaw] */
    RIESEN: [[-5.0, -3.5, 1124, 2.63], [5.4, -3.8, 1125.5, -2.67]], riesen: null, heult: 0, ra: [],
    riesenMalen() { const L = this.riesen || (G.zone === 'world' && F('hu_gebellt') && offen('hu_antwort') && Math.hypot(G.cam.x, G.cam.z - 1113) < 70 ? this.RIESEN : null); if (!L) return; const h0 = this.da(); L.forEach((q, i) => { const a = this.ra[i] || (this.ra[i] = { ...h0, id: 'ln_riese' + i, k: 'ln_riese' + i, M: null, rows: null, look: { ...h0.look, scale: 7.2, fotoT: [.30, .32, .36] }, clock: 7 + i * 5 }); a.x = q[0]; a.y = q[1] + Math.sin(G.t * .5 + i * 2) * .10; a.z = q[2]; a.yaw = q[3]; a.act = this.heult ? 'heul' : 'idle'; a.spd = 0; a.zone = G.zone; const dt = clamp(G.t - (a.mt ?? G.t), 0, .1); a.mt = G.t; a.clock += dt; const p = G.p; a.lookY = clamp(angDiff(a.yaw, Math.atan2(p.x - a.x, p.z - a.z)), -.8, .8); DRAW.quad(a, dt); if (a.M && a.M[4] && Mesh.ln_auge) for (const u of [-1, 1]) { const m = A.copy(this.am || (this.am = A.id()), a.M[4]); A.tr(m, u * .040, .062, .098); GLX.put(Mesh.ln_auge, m, 1, .72, .36, MAT.glow, 0); } }); },
    malen() {
      this.riesenMalen(); const h = this.a; if (!h || h.zone !== G.zone || Math.hypot(h.x - G.cam.x, h.z - G.cam.z) > 60) return; const dt = clamp(G.t - (h.mt ?? G.t), 0, .1); h.mt = G.t; DRAW.quad(h, dt); if (h.M && Mesh.ln_naht && Math.hypot(h.x - G.cam.x, h.z - G.cam.z) < 18) { const m = A.copy(this.m || (this.m = A.id()), h.M[3]); A.tr(m, 0, .035, .075); A.rx(m, -.62); GLX.put(Mesh.ln_naht, m, 1, 1, 1, 0, 0); }
      /* Sein Schatten hat mehr Köpfe als er */
      if (G.zone === 'world' && GLX.schS && !F('hu_fort')) { const S = GLX.skins; GLX.skins = GLX.schS; for (const w of [-1, 1]) { const k = this['k' + w] || (this['k' + w] = { M: null, rows: null }), M0 = h.M, r0 = h.rows, sp = {}; for (const f of ['lookY', 'gp', 'lx0', 'lz0', 'vx', 'vz', 'lean', 'bank', 'v', 'vf', 'vs', 'lyaw', 'hd', 'lw']) sp[f] = h[f]; h.M = k.M; h.rows = k.rows; h.lookY = clamp(h.lookY, -.5, .5) + w * 2.1; h.near = false; try { DRAW.quad(h, 0); } catch (e) { } k.M = h.M; k.rows = h.rows; h.M = M0; h.rows = r0; Object.assign(h, sp); } GLX.skins = S; }
    }
  },

  /* ---------- Schatten ---------- */
  /* Adelheid wirft keinen. Davids Schatten kommt nach jedem Gefallen ein wenig später; hat er ihn hergegeben, ist er fort. */
  spaet() { return F('fs_ohne') ? -1 : F('fs_tuer_zu') ? 0 : F('fs_klopf') ? .55 : F('fs_schwelle_da') ? .28 : F('fs_angel_da') ? .10 : 0; },
  ring: [], rn: 0,
  davidSchatten(n0) {
    const v = this.spaet(); if (!v) { this.rn = 0; return; } const S = GLX.skins, p = G.p; for (let i = n0; i < S.length; i++) S[i].noShadow = 1; if (v < 0 || G.zone !== 'world' || !GLX.schS || S.length <= n0) return;
    const o = S[n0], R = this.ring, i = this.ri = ((this.ri || 0) + 1) % 90, q = R[i] || (R[i] = { rows: new Float32Array(o.rows.length), t: 0 }); if (q.rows.length !== o.rows.length) q.rows = new Float32Array(o.rows.length); q.rows.set(o.rows); if (o.rows.B) q.rows.B = o.rows.B; q.t = G.t; q.cx = o.cx; q.cy = o.cy; q.cz = o.cz; q.cr = o.cr; q.mesh = o.mesh; q.fx = o.fx; this.rn = Math.min(90, this.rn + 1);
    let b = null; for (let k = 0; k < this.rn; k++) { const e = R[(i - k + 90) % 90]; if (!e || e.mesh !== o.mesh) break; b = e; if (G.t - e.t >= v || G.t < e.t) break; } if (b) GLX.schS.push({ mesh: b.mesh, rows: b.rows, cx: b.cx, cy: b.cy, cz: b.cz, cr: b.cr, fx: b.fx, flash: 0 }); void p;
  },

  /* ---------- Kleines ---------- */
  nah(x, z, r, zone = 'world') { return G.zone === zone && Math.hypot(G.p.x - x, G.p.z - z) < r; },
  ruhig() { return G.mode === 'play' && !G.fight && G.p.spd < .4 && !G.p.air && !Szene.an && G.p.hp > 0; },
  im(x0, x1, z0, z1) { return G.zone === 'world' && G.p.x > x0 && G.p.x < x1 && G.p.z > z0 && G.p.z < z1; },
  tal() { return G.zone === 'world' && G.p.z < 232; },
  tage(k, n = 1) { return G.day >= (G.flag[k] || 0) + n; },
  merk(k) { G.flag[k] = G.day; },
  /* Takt: nie zwei neue Stationen am selben Tag. Nach jeder Gefangenschaft (Merker haft_d, setzt jeder, der David einsperrt) fünf Tage Ruhe. */
  frisch() { return G.day > (G.flag.ln_tag ?? -1); },
  haftfrei() { return G.flag.haft_d === undefined || G.day >= G.flag.haft_d + 5; },
  /* Brücke zu „Verschleppt“: Wer die rote Jacke hinter sich hat, bekommt vorher einen Brief von morgen. Aufrufen, sobald die Nachtwache zugesagt ist. */
  warnbrief() { if (!fertig('bv_jacke') || F('bv_ende') || F('vs_gewarnt')) return false; set('vs_gewarnt'); G.after = () => UI.lies('Ein Brief von morgen', '»David, hier schreibt David. Heute Nacht sitzt ihr zu zweit am Meilenstein. Achte auf die Becher, einer bleibt voll. Bedank dich nicht.«'); return true; },
  /* es klopft dreimal von unten; niemand sagt etwas dazu */
  klopf([x, z], n = 3) { for (let i = 0; i < n; i++) setTimeout(() => { if (typeof KLANG !== 'undefined' && KLANG.ort && G.zone === 'world') KLANG.ort('stoss', { x, z }, .75, { r: .82, weit: 26, wet: .25 }); }, 1900 + i * 520); },
  /* steht David mittags draußen neben dieser Person? */
  mittag(k) { const a = G.npc[k]; return G.time > 10 && G.time < 15 && G.zone === 'world' && G.mode === 'play' && !G.fight && (G.rain || 0) < .3 && a && a.zone === 'world' && Math.hypot(a.x - G.p.x, a.z - G.p.z) < 6; }
};
{ const q0 = G.quest; G.quest = function (id, ...r) { if (/^(hu|bv|hk|fs|we)_/.test(id) && !G.quests[id]) G.flag.ln_tag = G.day; return q0.call(G, id, ...r); }; }
/* Was am Kai entschieden wurde, wirkt weiter: Ist der Hund beim Wächter, bellt es ein einziges Mal dreistimmig, wenn David fast stirbt, und alle Gegner weichen vier Sekunden */
Linien.beistand = () => { const p = G.p; if (!F('hu_fort') || F('hu_half') || !G.fight || p.hp <= 0 || p.hp > p.hpMax * .16) return; set('hu_half'); for (const [i, r] of [.52, .44, .36].entries()) setTimeout(() => KLANG.ort && KLANG.ort('bark', { x: p.x + (i - 1) * 9, z: p.z + 12 }, 1, { r, weit: 90, wet: .6 }), i * 120); G.shake = Math.max(G.shake || 0, .8); for (const a of G.actors) if (a !== p && a.foe && a.hp > 0 && a.zone === G.zone && Math.hypot(a.x - p.x, a.z - p.z) < 16) { a.stun = Math.max(a.stun || 0, 4); a.act = 'stagger'; } UI.toast('Aus dem Nichts bellt es, dreistimmig. Für einen Augenblick weicht alles zurück.'); };
/* Wer seinen Schatten hergegeben hat, dem gehen die Hofhunde aus dem Weg */
Linien.scheu = () => { if (!F('fs_ohne') || G.zone !== 'world') return; const p = G.p; for (const a of G.actors) if (a.k === 'hund' && a.hp > 0 && a.zone === 'world' && Math.hypot(a.x - p.x, a.z - p.z) < 7) { const w = Math.atan2(a.x - p.x, a.z - p.z); a.go = [a.x + Math.sin(w) * 7, a.z + Math.cos(w) * 7]; a.wait = 0; } };
/* ---------- Haltungen ---------- */
/* am Pranger: tief gebückt, Kopf und Hände durch das Brett */
POSE.pranger = (T, t) => { const u = Math.sin(t * .7) * .02, r = Math.max(0, Math.sin(t * .31)) * Math.sin(t * 3.1) * .06; T[J.y] = -.05; T[J.gx] = T[J.bx] = -.20; T[J.gk] = T[J.bk] = .36; T[J.gz] = T[J.bz] = .10; T[J.sx] = 1.02 + u; T[J.hx] = -.80 + r; T[J.hy] = Math.sin(t * .43) * .22; T[J.lx] = T[J.ax] = -1.62; T[J.le] = T[J.ae] = -1.98; T[J.lz] = T[J.az] = .46; };
/* sieht seine eigenen Hände an */
POSE.haende = (T, t) => { POSE.idle(T, t); const u = Math.sin(t * .9) * .03; T[J.lx] = T[J.ax] = -.86 + u; T[J.le] = T[J.ae] = -1.24; T[J.ly] = -.30; T[J.ay] = .30; T[J.hx] = .50; T[J.sx] = .10; };
/* sitzt und hält sich mit beiden Händen fest */
POSE.klammert = (T, t) => { POSE.sit(T, t); const u = Math.sin(t * 7) * .008; T[J.lx] = T[J.ax] = .10; T[J.le] = T[J.ae] = -.35; T[J.lz] = T[J.az] = .34; T[J.sx] = .14 + u; T[J.hx] = .10 + Math.sin(t * .8) * .05; };
/* hält ein offenes Buch vor sich */
POSE.buch = (T, t) => { POSE.idle(T, t); T[J.lx] = T[J.ax] = -.42 + Math.sin(t * .7) * .015; T[J.le] = T[J.ae] = -1.22; T[J.ly] = -.42; T[J.ay] = .42; T[J.hx] = .34 + Math.sin(t * .5) * .05; };
/* treibt unter Wasser */
POSE.schwebt = (T, t) => { T.fill(0); const u = Math.sin(t * .9), v = Math.sin(t * .7 + 1); T[J.sx] = -.18 + u * .04; T[J.hx] = -.22 + v * .05; T[J.lx] = -2.35 + u * .16; T[J.ax] = -.55 + v * .16; T[J.lz] = .42 + v * .10; T[J.az] = .34 + u * .08; T[J.le] = -.55; T[J.ae] = -.75; T[J.gx] = .22 + u * .10; T[J.bx] = -.12 + v * .12; T[J.gk] = .55; T[J.bk] = .40; };
/* steht tot im Fass: Hände gefaltet, Kopf leicht zurück, Augen zu */
POSE.fasstot = (T, t) => { T.fill(0); T[J.lx] = T[J.ax] = -1.18; T[J.le] = T[J.ae] = -2.10; T[J.ly] = -.55; T[J.ay] = .55; T[J.hx] = -.42; T[J.hz] = .06; };
/* steht und beugt sich über etwas */
POSE.neigt = (T, t) => { POSE.idle(T, t); T[J.sx] = .46 + Math.sin(t * .8) * .02; T[J.hx] = .36; T[J.lx] = T[J.ax] = -.42; T[J.le] = T[J.ae] = -.55; };
/* kniet auf einem Knie und beugt sich vor, rechte Hand voraus */
POSE.beugt = (T, t) => { T.fill(0); T[J.y] = -.44; T[J.gx] = -1.42; T[J.gk] = 1.56; T[J.bx] = .12; T[J.bk] = 1.72; T[J.gz] = .14; T[J.bz] = .12; T[J.sx] = .50 + Math.sin(t * .9) * .015; T[J.hx] = .34; T[J.ax] = -1.05; T[J.ae] = -.62; T[J.az] = .06; T[J.lx] = -.62; T[J.le] = -.55; T[J.lz] = .10; };
if (typeof AIR !== 'undefined') AIR.klammert = AIR.schwebt = AIR.fasstot = AIR.beugt = 1; if (typeof STARR !== 'undefined') STARR.pranger = 1.24;
/* Der Hund zieht seine Naht um den Hals */
{ const m0 = Content.meshes; Content.meshes = () => { m0(); const b = new MB(); b.mat(MAT.skin, 0x8a4a44); const R = []; for (let i = 0; i <= 6; i++) { const u = i / 6 * TAU, a = []; for (let k = 0; k <= 18; k++) { const t = k / 18 * TAU, r = .118 + Math.cos(u) * .010 + (k % 2) * .002; a.push([Math.cos(t) * r * .82, Math.sin(u) * .009, Math.sin(t) * r]); } R.push(a); } for (let i = 0; i < 6; i++) for (let k = 0; k < 18; k++) b.face(R[i][k], R[i + 1][k], R[i + 1][k + 1], R[i][k + 1]); Mesh.ln_naht = b.build(); }; }
{ const t0 = Content.tick; let u = 0; Content.tick = dt => { t0(dt); if (G.p && G.mode === 'play') { Linien.beistand(); if ((u -= dt) < 0) { u = 1.2; Linien.scheu(); } } try { Linien.hund.tick(dt); } catch (e) { if (!Linien.hf) { Linien.hf = 1; console.warn('Hund', e); } } }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { GLX.schS = []; z0(); Linien.hund.malen(); if (Linien.dinge.length) Linien.dingeMalen(); }; }
{ const h0 = DRAW.human; DRAW.human = (a, dt) => { if (!a.isP && !(a.look && a.look.ohneS)) return h0(a, dt); const n = GLX.skins ? GLX.skins.length : 0; h0(a, dt); if (!GLX.skins) return; if (a.isP) Linien.davidSchatten(n); else for (let i = n; i < GLX.skins.length; i++) GLX.skins[i].noShadow = 1; }; }
