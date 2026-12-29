'use strict';
/* Zwischenszenen im Spiel selbst: dieselben Figuren, derselbe Ort, eigene Kamera, Stimmen und Untertitel. Jede Szene ist ein Ablauf (function*), jeder Schritt wartet auf den vorigen.
   Szene.spiele({ x, z, y, ry, zone }, function* (s) { … }, ende). Ortsangaben in der Szene sind örtlich: x nach rechts, z nach vorn vom Ursprung aus, gedreht um ry.
   Alles, was für die Geschichte zählt, gehört in ende(): Es läuft auch, wenn der Spieler die Szene überspringt. Lädt nach kloster.js, vor allen Modulen mit Szenen. */
/* Wer in einer Szene hingestellt wird, hat seine Haltung sofort: Niemand steht erst in der Bank und setzt sich dann (29.12., Spieltest Kesslerhof) */
const sofort = (a, act) => { a.szk = /sit|ground|loeffel|gebet|stuhl|ti_s|fessel|totsitz/.test(act || '') ? 1 : 0; a.pose = null; a.pv = null; a.ns = null; };
const Szene = {
  an: null, E: null,
  oberfl() {
    if (this.E || GLX.TROCKEN) return this.E; const st = document.createElement('style'); st.textContent = '#sz{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:Alegreya,Georgia,serif}#sz .szs{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .5s linear}#sz .szt{position:absolute;left:12%;right:12%;bottom:max(2.2%,env(safe-area-inset-bottom));min-height:9%;text-align:center;color:#e9dfc8;font-size:clamp(15px,2.35vh + 6px,22px);line-height:1.28;text-shadow:0 1px 3px #000,0 0 8px #000;opacity:0;transition:opacity .16s}#sz .szt b{font-weight:500;color:#d9a441;margin-right:.45em}#sz .szt b::after{content:":"}#sz .szt.zg{opacity:1}#sz .szw{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));padding:9px 14px;color:#b9ad95;font-size:14px;pointer-events:auto;opacity:.0;transition:opacity .3s;background:rgba(0,0,0,.35);border-radius:3px}#sz .szw.zg{opacity:.9}';
    document.head.appendChild(st); const e = document.createElement('div'); e.id = 'sz'; e.className = 'hid'; e.innerHTML = '<div class="szs"></div><div class="szt"></div><div class="szw">Überspringen</div>'; document.body.appendChild(e); const w = e.querySelector('.szw'); const E = this.E = { e, sw: e.querySelector('.szs'), tx: e.querySelector('.szt'), w };
    /* erst antippen zeigt den Knopf, dann erst überspringt er: niemand bricht aus Versehen ab */
    addEventListener('pointerdown', ev => { if (!this.an) return; if (ev.target === w && w.classList.contains('zg')) { this.weg(); return; } w.classList.add('zg'); clearTimeout(this.wT); this.wT = setTimeout(() => w.classList.remove('zg'), 3500); }, true); return E;
  },
  /* Untertitel in Häppchen von höchstens zwei Zeilen: erst nach Sätzen, ein sehr langer Satz auch am Komma (29.12.: drei Zeilen standen im Bild) */
  teile(t, L = 96) { t = String(t ?? ''); if (t.length <= L) return [t]; const S = (t.match(/[^.!?…]*[.!?…]+[«“"')]*\s*|[^.!?…]+$/g) || [t]).flatMap(q => q.length <= L * 1.25 ? [q] : q.match(/[^,;:]+[,;:]?\s*/g) || [q]), o = []; for (const q of S) { const l = o.length - 1; if (l >= 0 && (o[l] + q).trim().length <= L) o[l] += q; else o.push(q); } return o.map(q => q.trim()).filter(q => q); },
  spiele(ort, f, ende) {
    if (this.an) return 0; const p = G.p, c = G.cam, me = this, sn = Math.sin(ort.ry || 0), cs = Math.cos(ort.ry || 0), zone = ort.zone || G.zone;
    const s = this.an = { ort, zone, t: 0, neu: [], alt: [], kam: null, held: { act: 'idle' }, ende, cam0: { yaw: c.yaw, pitch: c.pitch }, slow0: G.slow };
    const w = s.w = (x, y, z) => [ort.x + x * cs + z * sn, (ort.y || 0) + y, ort.z - x * sn + z * cs], dreh = a => a + (ort.ry || 0);
    const stell = (a, o) => { const [x, y, z] = w(o.x || 0, o.y || 0, o.z || 0), weit = a.zone !== zone || Math.hypot(a.x - x, a.z - z) > .6; a.x = x; a.z = z; a.y = zone === 'world' && o.y === undefined ? World.ground(x, z, World.height(x, z) + .5) : y; a.yaw = a.yd = dreh(o.yaw || 0); a.vx = a.vz = 0; a.spd = 0; a.zone = zone; a.szene = { act: o.act || 'idle', y: a.y, yaw: a.yaw }; a.act = ACT[a.szene.act] || a.szene.act; a.foe = 0; a.drawn = o.zieh || 0; a.at = 0; a.clock = a.clock || rnd(20); if (weit) sofort(a, o.act); return a; };
    Object.assign(s, {
      figur(k, o) { const a = typeof k === 'string' ? G.npc[k] : k; if (!a) return null; if (!a.szene) s.alt.push([a, { x: a.x, y: a.y, z: a.z, yaw: a.yaw, zone: a.zone, st: a.st, act: a.act, foe: a.foe, drawn: a.drawn, hideW: a.hideW, bl: a.bl || 0 }]); if (!G.actors.includes(a)) G.actors.push(a); return stell(a, o); },
      /* Statist nur für diese Szene */
      gast(k, look, o) { const a = { id: 'sz_' + k, k: 'sz_' + k, n: k, rig: 'human', r: .3, look, hp: 50, hpMax: 50, zone, st: 'szene', clock: rnd(40), ph: 0, m: { sp: 4, re: 2, dur: 1, hum: 1 }, weapon: o.wp ? IT[o.wp].m : null, wlen: o.wp ? IT[o.wp].l : 0, npc: { n: k, day: [] }, statist: 1 }; s.neu.push(a); G.actors.push(a); return stell(a, o); },
      david(o) { const [x, y, z] = w(o.x, o.y || 0, o.z); Object.assign(s.held, { x, z, y: zone === 'world' && o.y === undefined ? World.ground(x, z, World.height(x, z) + .5) : y, yaw: dreh(o.yaw || 0), act: o.act || 'idle' }); sofort(p, o.act); },
      tut(a, act) { if (a === p) s.held.act = act; else { a.szene.act = act; a.at = 0; } },
      schaut(a, b) { const q = Array.isArray(b) ? w(...b) : [b.x, 0, b.z]; const y = Math.atan2(q[0] - a.x, q[2] - a.z); if (a === p) s.held.yaw = y; else a.szene.yaw = y; },
      geht(a, x, z, v = 1.25) { const q = w(x, 0, z), t = { x: q[0], z: q[2], v }; if (a === p) s.held.ziel = t; else a.szene.ziel = t; return () => a === p ? !s.held.ziel : !a.szene.ziel; },
      /* Hieb oder andere einmalige Bewegung */
      hieb(a, act, dauer = 1) { const z = a.szene; z.act = act; a.at = 0; z.dauer = dauer; return () => !z.dauer; },
      /* Kamera: von/nach örtlich, blick/bis Punkt oder Figur, t Sekunden */
      kamera(k) { /* an: die Kamera fährt mit diesem Ding mit, Angaben dann in seinem Raum */ const P = q => q && (Array.isArray(q) && !k.an ? w(...q) : q); s.kam = { von: P(k.von), nach: P(k.nach) || P(k.von), blick: P(k.blick), bis: P(k.bis) || P(k.blick), hoch: k.hoch ?? 1.5, an: k.an, t: 0, T: k.t || 4, wack: k.wack ?? .012 }; G.jump = 1; }, /* Brennweite in Millimetern: 35 der Ort, 50 die Handlung, 85 das Gesicht, 0 wie im Spiel */ brennweite(mm) { G.fovK = mm ? 2 * Math.atan(12 / mm) / .92 - 1 : 0; },
      warte: n => { let t = 0; return dt => (t += dt) >= n; },
      sagt(k, text, o = {}) {
        const held = k === 'held', a = held ? p : typeof k === 'string' ? G.npc[k] : k, key = held ? 'held' : a ? a.k : k, look = a && a.look; let fertig = 0, t = 0; const n = Math.max(1.5, 1 + text.length * .062), nam = o.n ?? (held ? 'David' : a && a.n || ''), P = me.teile(text); let pi = 0, pt = 0, pz = 0; s.untertitel(nam, P[0]); if (a) a.speaking = 1;
        const zu = () => { fertig = 1; if (a) a.speaking = 0; }; let ton = false; try { ton = VO.say(key, look, text, ok => { if (ok !== false) zu(); }, o.vol ?? 1); } catch (e) { } if (typeof Miene !== 'undefined' && a) Miene.setze(a, text);
        let nach = 0; /* nach jedem Satz ein Atemzug Ruhe, damit man mitkommt */ return dt => { t += dt; pt += dt; /* Langes steht Satz für Satz da, nie mehr als zwei Zeilen */ if (pi < P.length - 1 && (fertig ? pt > 1.1 : t > pz + .35 + P[pi].length * .062)) { pz += P[pi].length * .062; pt = 0; s.untertitel(nam, P[++pi]); } if (fertig && !(pi < P.length - 1) && (P.length === 1 || pt > 1)) nach += dt; if (fertig && t > .4 && nach > (o.nach ?? .28) || t > (ton === false || ton === undefined ? n : n * 2.6 + 3)) { if (a) a.speaking = 0; s.untertitel(); return true; } return false; };
      },
      erz(text) { let t = 0, i = 0, z = 0; const P = me.teile(text); s.untertitel('', P[0]); return dt => { t += dt; if (t - z <= (i ? 1.0 : 1.6) + P[i].length * .06) return false; if (i < P.length - 1) { z = t; s.untertitel('', P[++i]); return false; } s.untertitel(); return true; }; },
      untertitel(n, x) { const E = me.oberfl(); if (!E) return; E.tx.classList.toggle('zg', !!x); if (x) E.tx.innerHTML = (n ? `<b>${n}</b>` : '') + x; },
      schwarz(an, t = .5) { const E = me.oberfl(); if (E) { E.sw.style.transitionDuration = t + 's'; E.sw.style.opacity = an ? 1 : 0; } return s.warte(t + .05); },
      ton: (n, v = 1) => AU.play(n, v), laut: (n, v = 1) => AU.mon(n, v),
      blut(q, n = 10, v = 1, dir) { const [x, y, z] = Array.isArray(q) ? w(...q) : [q.x, q.y + (q.sz || 1.2), q.z]; Blut.spritz(x, y, z, dir ? dir[0] * cs + dir[1] * sn : rnd(-1, 1), dir ? -dir[0] * sn + dir[1] * cs : rnd(-1, 1), n, [.30, .012, .010], v); for (let i = 0; i < 3; i++) Blut.spaeter.push([G.t + rnd(.3, .6), x + rnd(-.5, .5), z + rnd(-.5, .5), rnd(.12, .34), [.22, .010, .008], y - 1]); },
      /* Lache genau an diesem Punkt, auch auf Tisch und Bank (y ist die Höhe der Fläche); g in Metern */
      fleck(q, g = .2, wachs = .25) { if (!stufeB()) return; const [x, y, z] = w(...q), m = A.id(); A.tr(m, x, y + .006, z); A.ry(m, rnd(TAU)); Blut.F.push({ mesh: Mesh['bl_f' + (Math.random() * 4 | 0)], m, x, z, s: g, c: [.20, .009, .007], t: G.t, w: wachs, alt: 200 }); if (Blut.F.length > Blut.MAXF) Blut.F.shift(); },
      blutig: (a, v = .5) => { a.bl = v; },
      ab: (a, name) => { if (a.M) Grauen.ab(a, name, .6, p); },
      licht: v => { G.licht = v; }, schuetteln: v => { G.shake = Math.max(G.shake || 0, v); }
    });
    if (G.mode === 'talk') UI.closeTalk(); VO.stop(); G.mode = 'cut'; G.fight = 0; p.vx = p.vz = 0; if (p.drawn) p.drawn = 0; Object.assign(s.held, { x: p.x, z: p.z, y: p.y, yaw: p.yaw }); s.gen = f(s); G.cut = dt => this.schritt(dt); UI.letterbox && UI.letterbox(1); const E = this.oberfl(); if (E) { E.e.classList.remove('hid'); E.w.classList.remove('zg'); E.sw.style.transitionDuration = '0s'; E.sw.style.opacity = 0; } return 1;
  },
  schritt(dt) {
    const s = this.an; if (!s) return; s.t += dt; const p = G.p, c = G.cam, h = s.held; if (s.takt && !s.fertig) s.takt(dt);
    for (let n = 0; n < 40 && !s.fertig; n++) { if (s.halt) { if (!s.halt(dt)) break; s.halt = null; } let r; try { r = s.gen.next(); } catch (e) { console.error('Szene', e); s.fertig = 1; break; } if (r.done) { s.fertig = 1; break; } s.halt = typeof r.value === 'function' ? r.value : null; if (s.halt) { dt = 0; break; } }
    if (h.ziel) { const dx = h.ziel.x - h.x, dz = h.ziel.z - h.z, d = Math.hypot(dx, dz), v = Math.min(d, h.ziel.v * dt); if (d < .06) { h.ziel = null; p.spd = 0; h.act = h.nach || 'idle'; } else { h.x += dx / d * v; h.z += dz / d * v; h.yaw = Math.atan2(dx, dz); p.spd = h.ziel.v; h.act = 'walk'; p.vx = dx / d * h.ziel.v; p.vz = dz / d * h.ziel.v; } } else { p.vx = p.vz = 0; p.spd = 0; }
    p.x = h.x; p.z = h.z; p.y = h.y; p.yaw += clamp(angDiff(p.yaw, h.yaw), -5 * dt, 5 * dt) || 0; p.act = h.act; p.zone = s.zone; /* In einer Szene fällt niemand: Auf dem Karren galt David als in der Luft und landete alle paar Sekunden neu (28.12.) */ p.vy = 0; p.air = 0; p.hop0 = 0; p.spr = null; if (p.ns) p.ns.air = 0;
    const k = s.kam; if (k) { k.t += dt; const u = clamp(k.t / k.T, 0, 1), e = u * u * (3 - 2 * u), q = (a, b, i) => { const A = Array.isArray(a) ? a[i] : [a.x, a.y + k.hoch, a.z][i], B = Array.isArray(b) ? b[i] : [b.x, b.y + k.hoch, b.z][i]; return A + (B - A) * e; }, W = k.wack; c.x = q(k.von, k.nach, 0) + Math.sin(s.t * .9) * W; c.y = q(k.von, k.nach, 1) + Math.sin(s.t * 1.3 + 1) * W; c.z = q(k.von, k.nach, 2) + Math.cos(s.t * .8) * W; c.tx = q(k.blick, k.bis, 0) + Math.sin(s.t * .7 + 2) * W; c.ty = q(k.blick, k.bis, 1) + Math.sin(s.t * 1.1) * W; c.tz = q(k.blick, k.bis, 2); if (k.an) { const o = k.an, C = Math.cos(o.yaw), S = Math.sin(o.yaw), um = (x, z) => [o.x + x * C + z * S, o.z - x * S + z * C]; [c.x, c.z] = um(c.x, c.z); [c.tx, c.tz] = um(c.tx, c.tz); c.y += o.y; c.ty += o.y; } if (G.shake) { c.x += rnd(-1, 1) * G.shake * .06; c.y += rnd(-1, 1) * G.shake * .06; } }
    if (s.fertig) this.schluss();
  },
  /* Figuren der Szene bewegen sich nur, wie es der Ablauf will */
  figur(a, dt) {
    const z = a.szene; a.clock = (a.clock || 0) + dt; if (z.tot) { a.act = 'dead'; a.dt = (a.dt || 0) + dt; return; } if (z.ziel) { const dx = z.ziel.x - a.x, dz = z.ziel.z - a.z, d = Math.hypot(dx, dz), v = Math.min(d, z.ziel.v * dt); if (d < .06) { z.ziel = null; a.vx = a.vz = 0; a.spd = 0; } else { a.x += dx / d * v; a.z += dz / d * v; a.vx = dx / d * z.ziel.v; a.vz = dz / d * z.ziel.v; a.spd = z.ziel.v; z.yaw = Math.atan2(dx, dz); a.ph = (a.ph || 0) + a.spd * dt * 2; } a.act = z.ziel ? z.ziel.v > 2.6 ? 'run' : 'walk' : ACT[z.act] || z.act; } else { a.vx = a.vz = 0; a.spd = 0; a.act = ACT[z.act] || z.act; }
    if (z.dauer) { a.at += dt / z.dauer; if (a.at >= 1) { a.at = 0; z.dauer = 0; z.act = z.nach || 'idle'; } } a.yaw += clamp(angDiff(a.yaw, z.yaw), -4 * dt, 4 * dt) || 0; if (z.y !== undefined) a.y = z.y; if (a.flash) a.flash = Math.max(0, a.flash - dt * 4);
  },
  weg() { const s = this.an; if (!s) return; s.fertig = 1; s.uebersprungen = 1; this.schluss(); },
  schluss() {
    const s = this.an; if (!s) return; this.an = null; if (s.beim) s.beim(); VO.stop(); G.cut = null; G.mode = 'play'; G.p.speaking = 0; for (const a of s.neu) { const i = G.actors.indexOf(a); if (i >= 0 && !a.bleibt) G.actors.splice(i, 1); } for (const [a, o] of s.alt) { Object.assign(a, o); a.szene = null; a.speaking = 0; a.at = 0; } const E = this.E; if (E) { E.tx.classList.remove('zg'); E.w.classList.remove('zg'); E.sw.style.transitionDuration = '.6s'; E.sw.style.opacity = 0; setTimeout(() => { if (!this.an) E.e.classList.add('hid'); }, 700); }
    { const p = G.p; p.szk = 0; p.szq = null; p.szH = null; p.szR = 0; p.pose = null; p.pv = null; p.ns = null; p.act = 'idle'; } UI.letterbox && UI.letterbox(0); G.cam.snap = 1; G.jump = 1; G.shake = 0; G.licht = undefined; Content.plaene(); if (s.ende) s.ende(!!s.uebersprungen);
  }
};
{ const pl = Content.plaene; Content.plaene = () => Szene.an ? 0 : pl(); } /* während einer Szene bleibt jeder, wo ihn der Ablauf hinstellt */
{ const p0 = window.person || person; window.person = person = function (a, dt) { return a.szene ? Szene.figur(a, dt) : a.statist ? undefined : p0(a, dt); }; }

/* ---------- Haltungen, die es nur in Szenen gibt ---------- */
/* auf der Bank, die Arme hinter dem Rücken an die Lehne gebunden; er zerrt daran */
POSE.fessel = (T, t) => { POSE.sit(T, t); const z = Math.max(0, Math.sin(t * .9)) * Math.sin(t * 13) * .05; T[J.sx] = -.02 + z; T[J.lx] = .62; T[J.ax] = .62; T[J.le] = -1.15; T[J.ae] = -1.15; T[J.lz] = -.16; T[J.az] = -.16; T[J.ly] = -.5; T[J.ay] = .5; T[J.hx] = .06 + Math.sin(t * .6) * .10; T[J.hy] = Math.sin(t * .47) * .30 + z * 2; };
/* am Tisch, Löffel in der Hand */
POSE.loeffel = (T, t) => { POSE.sit(T, t); const u = (t % 2.6) / 2.6, h = smooth(.10, .40, u) * (1 - smooth(.55, .85, u)); T[J.ax] = -.95 - h * .55; T[J.ae] = -1.05 - h * 1.10; T[J.ay] = -.30 - h * .12; T[J.lx] = -.85; T[J.le] = -1.2; T[J.ly] = -.35; T[J.sx] = .20 + h * .06; T[J.hx] = .18 + h * .08; };
/* Hände gefaltet vor der Brust, Kopf gesenkt; im Sitzen und im Stehen */
POSE.gebet = (T, t) => { POSE.sit(T, t); T[J.lx] = T[J.ax] = -1.0; T[J.le] = T[J.ae] = -1.55; T[J.ly] = -.62; T[J.ay] = .62; T[J.lz] = T[J.az] = -.10; T[J.hx] = .42; T[J.sx] = .16 + Math.sin(t * 1.1) * .01; };
POSE.predigt = (T, t) => { POSE.idle(T, t); const u = Math.sin(t * .8) * .08; T[J.lx] = T[J.ax] = -1.05 + u; T[J.le] = T[J.ae] = -.85; T[J.lz] = .22; T[J.az] = .22; T[J.ly] = -.25; T[J.ay] = .25; T[J.hx] = -.14 + u; T[J.hy] = Math.sin(t * .37) * .22; };
/* hängt mit den Armen an Ketten */
/* stehend, die Hände vor der Brust gefaltet */
POSE.segnet = (T, t) => { POSE.idle(T, t); T[J.lx] = T[J.ax] = -.78 + Math.sin(t * .8) * .03; T[J.le] = T[J.ae] = -1.55; T[J.ly] = -.62; T[J.ay] = .62; T[J.lz] = T[J.az] = -.06; T[J.hx] = -.10 + Math.sin(t * .5) * .06; T[J.hy] = Math.sin(t * .37) * .24; };
POSE.haengt = (T, t) => { POSE.idle(T, t); T[J.lx] = T[J.ax] = -2.75; T[J.lz] = T[J.az] = .42; T[J.le] = T[J.ae] = -.18; T[J.hx] = .55 + Math.sin(t * .7) * .05; T[J.hz] = .18; T[J.gx] = -.10; T[J.bx] = .06; T[J.gk] = .30; T[J.bk] = .42; T[J.y] = -.06; T[J.sx] = .05 + Math.sin(t * 1.2) * .02; };
/* kniet über einem Toten und reißt Bissen heraus */
POSE.frisst = (T, t) => { POSE.idle(T, t); const u = Math.sin(t * 5.2), v = Math.sin(t * 2.3); T[J.y] = -.44; T[J.gx] = -1.35; T[J.gk] = 1.95; T[J.bx] = -.10; T[J.bk] = 1.75; T[J.sx] = .82 + u * .08; T[J.lx] = -1.15 + u * .22; T[J.ax] = -1.15 - u * .22; T[J.le] = -.75; T[J.ae] = -.75; T[J.hx] = .10 + u * .16; T[J.hz] = v * .22; T[J.sy] = v * .10; };
/* der Hunger fährt in den Körper */
POSE.krampf = (T, t) => { POSE.idle(T, t); const u = Math.sin(t * 27) * .10, v = Math.sin(t * 19 + 1) * .12, w = Math.sin(t * 3.1); T[J.sx] = .30 + w * .22 + u; T[J.sz] = v; T[J.hx] = -.35 - w * .30 + v; T[J.hz] = u * 2; T[J.lx] = -.60 + v; T[J.ax] = -.60 - v; T[J.le] = -2.0 + u; T[J.ae] = -2.0 - u; T[J.gk] = .30; T[J.bk] = .26; T[J.gx] = -.16; T[J.bx] = -.12; T[J.y] = -.03; };
POSE.sitzkrampf = (T, t) => { POSE.krampf(T, t); Halt.sagt = 1; T[J.y] = -.335; T[J.gx] = T[J.bx] = -1.33; T[J.gk] = T[J.bk] = 1.33; };
/* steht in der Tür und hält sie zu, beide Arme an den Pfosten */
POSE.sperrt = (T, t) => { POSE.idle(T, t); const u = Math.sin(t * 11) * .03, v = Math.sin(t * 2.7) * .05; T[J.lz] = 1.22 + v; T[J.az] = 1.22 - v; T[J.lx] = T[J.ax] = -.32; T[J.le] = T[J.ae] = -.34; T[J.sx] = .16 + u; T[J.sz] = v; T[J.hx] = .10 - v; T[J.hy] = Math.sin(t * 1.9) * .2; T[J.gx] = -.34; T[J.gk] = .34; T[J.bx] = .30; T[J.bk] = .22; T[J.y] = -.05; };
/* liegt auf dem Rücken, Hände auf der Brust */
POSE.liegt = (T, t) => { T.fill(0); const at = Math.sin(t * 1.1), z = Math.max(0, Math.sin(t * .31) - .82) * 5; T[J.rx] = -1.54; T[J.y] = .13; T[J.sx] = .06 + at * .016; T[J.hx] = .22 + z * .10; T[J.hy] = Math.sin(t * .23) * .35; T[J.hz] = z * .06; T[J.lx] = -.16; T[J.le] = -.30; T[J.lz] = .16; T[J.ax] = -.12 - z * .25; T[J.ae] = -.42 - z * .35; T[J.az] = .18; T[J.gz] = T[J.bz] = .07; T[J.gk] = .10; T[J.bk] = .16 + z * .10; };
for (const k of ['fessel', 'loeffel', 'gebet', 'sitzkrampf', 'liegt', 'frisst']) AIR[k] = 1;
/* Was jemand beim Essen in der Hand hält; auch außerhalb von Szenen, wenn er am Tisch sitzt und löffelt */
{ const m0 = Content.meshes; Content.meshes = () => { m0(); const b = new MB(); b.mat(MAT.wood, 0x9a7a54).beam(0, -.075, 0, 0, .085, .004, .0075, .0055); b.push().at(0, .108, .006).ball(.021, 9, 6, .82, 1.25, .42).pop(); b.mat(MAT.plain, 0x5a1a10).push().at(0, .108, .013).ball(.015, 8, 5, .82, 1.2, .30).pop(); Mesh.hl_loeffel = b.build(); }; }
{ const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); const c = G.cam; for (const a of G.nah) { if (!a.M || a.zone !== G.zone) continue; const k = a.szene && a.szene.hand || (a.act === 'loeffel' ? 'hl_loeffel' : 0); if (!k || !Mesh[k] || Math.hypot(a.x - c.x, a.z - c.z) > 16) continue; const S = a.look.scale || 1, m = A.id(), h = a.M[9]; A.copy(m, h); A.tr(m, .005, -.085, .035); A.rx(m, 1.25); GLX.put(Mesh[k], m, 1, 1, 1, 0, 0); void S; } }; }

/* ---------- Der Vorhang ---------- */
/* Eine Szene geht erst auf, wenn jeder darin seinen echten Körper trägt (höchstens 6 s im Dunkeln). Am 29.12. stand Tante Geske als alte, gemalte Figur mit offenem Mund vor der Bank, weil ihr Bildsatz noch unterwegs war */
if (typeof KLEID !== 'undefined') { const s0 = Szene.schritt; Szene.schritt = function (dt) {
  const s = this.an; if (!s || s.offen || s.fertig || GLX.TROCKEN) return s0.call(this, dt);
  if (!s.vor) { s0.call(this, dt); if (this.an !== s || s.fertig) return; s.vor = performance.now(); }
  let ok = 1; for (const a of [G.p, ...G.actors]) if ((a.szene || a === G.p) && a.look && a.look.foto && !KLEID.bereit([a.look.foto, a.look.kopfb])) ok = 0; const E = this.oberfl();
  if (ok || performance.now() - s.vor > (KLEID.bereit([G.p.look.foto]) ? 6000 : 12000)) { s.offen = 1; if (s.zu0 !== undefined && E) { E.sw.style.transitionDuration = '.5s'; E.sw.style.opacity = s.zu0; } return; }
  if (s.zu0 === undefined && E) { s.zu0 = E.sw.style.opacity || 0; E.sw.style.transitionDuration = '0s'; E.sw.style.opacity = 1; }
}; }
