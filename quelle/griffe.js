'use strict';
/* Griffe: kleine Handgriffe in Zwischenszenen, die der Spieler wirklich selbst macht (29.12.: das kleine Ding mit dem Meister, die Tür mit den drei Riegeln).
   Im Drehbuch: griff id art zahl | Hinweis · danach gilt id_gut oder id_weg, also: wenn id_gut … sonst … ende
   takt n    Ring und Kreis: tippen, wenn sie sich treffen, n Mal (Riemen festziehen, Nagel einschlagen). Zweimal daneben ist erlaubt
   halt n    den Finger auflegen und n Sekunden nicht rühren (stillstehen, die Luft anhalten)
   wisch n   n Mal schnell über den Schirm wischen (Kerze auspusten, Blut abwischen, eine Hand wegschlagen)
   druck n   n Mal tippen, bevor die Zeit um ist (etwas aufstemmen, jemanden hochziehen)
   riegel n  drei Riegel, die von draußen aufgedrückt werden: n Sekunden lang wieder zuschieben, immer schneller
   Lädt nach szenenbau.js. */
const Griffe = {
  WORT: { takt: 'Tippe, wenn sich die Ringe treffen.', halt: 'Leg einen Finger auf. Nicht bewegen.', wisch: 'Wisch schnell über den Schirm.', druck: 'Tippe, so schnell du kannst.', riegel: 'Tippe auf jeden Riegel, der aufgeht.' },
  *los(s, id, art, n, wort) {
    let r = null; s.eile = 0; delete G.flag[id + '_gut']; delete G.flag[id + '_weg'];
    if (GLX.TROCKEN) { r = Math.random() < .7 ? 1 : 0; yield s.warte(.2); } else { const E = Szene.oberfl(), d = document.createElement('div'); d.className = 'szg ' + art; E.e.append(d); E.e.classList.add('fragt'); s.fragt = d; const h = document.createElement('p'); h.textContent = wort || this.WORT[art]; const o = this[art](d, n, v => { if (r === null) r = v; }); d.append(h); const ab = q => q.stopPropagation(); d.addEventListener('pointerdown', ab); yield dt => { if (r === null) o(Math.min(dt, .1)); return r !== null; }; d.classList.add(r ? 'gut' : 'weg'); AU.play(r ? 'ui' : 'thud', r ? .6 : .8); UI.vib && UI.vib(r ? 15 : 60); yield s.warte(.45); d.remove(); s.fragt = null; E.e.classList.remove('fragt'); }
    set(id + (r ? '_gut' : '_weg')); return r;
  },
  el(d, k, st) { const e = document.createElement('div'); e.className = k; if (st) e.style.cssText = st; d.append(e); return e; },
  /* zwei Ringe */
  takt(d, n, zu) {
    const Z = this.el(d, 'gz'), R = this.el(d, 'gr'), P = this.el(d, 'gp'); let t = 0, T = 1.5, tr = 0, da = 0, warte = .5; const mal = () => { P.textContent = '●'.repeat(tr) + '○'.repeat(Math.max(0, n - tr)); }; mal();
    const neu = () => { t = 0; T = Math.max(.85, 1.5 - tr * .14); warte = .35; }; const w = () => 2.6 - 2.4 * t / T;
    d.onpointerdown = e => { e.preventDefault(); if (warte > 0) return; const g = Math.abs(w() - 1); if (g < .24) { tr++; AU.play('cloth', .8); UI.vib && UI.vib(18); R.classList.add('tr'); setTimeout(() => R.classList.remove('tr'), 160); mal(); if (tr >= n) return zu(1); } else { da++; AU.play('hit', .2); if (da > 2) return zu(0); } neu(); };
    return dt => { if (warte > 0) { warte -= dt; R.style.opacity = 0; return; } t += dt; R.style.opacity = 1; R.style.transform = `translate(-50%,-50%) scale(${Math.max(.05, w())})`; if (t > T) { da++; if (da > 2) return zu(0); neu(); } }; },
  /* nicht bewegen */
  halt(d, n, zu) {
    const Z = this.el(d, 'gz'), B = this.el(d, 'gb'); let t = 0, w = 0, an = 0, x = 0, y = 0, st = 2.5; d.onpointerdown = e => { e.preventDefault(); an = 1; x = e.clientX; y = e.clientY; Z.classList.add('gzan'); try { d.setPointerCapture(e.pointerId); } catch (q) { } }; d.onpointermove = e => { if (an && Math.hypot(e.clientX - x, e.clientY - y) > 16) zu(0); }; d.onpointerup = d.onpointercancel = () => { if (an) zu(0); };
    return dt => { if (!an) { w += dt; if (w > 9) zu(0); return; } t += dt; B.style.width = Math.min(100, t / n * 100) + '%'; /* etwas will ihn stören: ein Zucken im Bild, eine Welle, eine Mücke */ if (t > st && t < n - .6) { st = t + 1.6 + Math.random() * 1.8; G.shake = Math.max(G.shake || 0, .25); UI.vib && UI.vib(25); Z.classList.add('zuck'); setTimeout(() => Z.classList.remove('zuck'), 260); } if (t >= n) zu(1); }; },
  /* wischen */
  wisch(d, n, zu) {
    const P = this.el(d, 'gp'); let k = 0, w = 0, a = null; const mal = () => { P.textContent = '●'.repeat(k) + '○'.repeat(Math.max(0, n - k)); }; if (n > 1) mal(); d.onpointerdown = e => { e.preventDefault(); a = [e.clientX, e.clientY, performance.now()]; };
    d.onpointermove = e => { if (!a) return; if (performance.now() - a[2] > 600) { a = [e.clientX, e.clientY, performance.now()]; return; } if (Math.hypot(e.clientX - a[0], e.clientY - a[1]) > Math.min(150, innerWidth * .16)) { a = null; k++; AU.play('swing2', .6); if (n > 1) mal(); if (k >= n) zu(1); } }; d.onpointerup = () => { a = null; };
    return dt => { w += dt; if (w > 7 + n * 1.5) zu(0); }; },
  /* schnell tippen */
  druck(d, n, zu) {
    const B = this.el(d, 'gb'); let k = 0, t = 0; const T = 2.2 + n * .21; d.onpointerdown = e => { e.preventDefault(); k++; G.shake = Math.max(G.shake || 0, .12); AU.play('hit', .22); UI.vib && UI.vib(12); B.style.width = Math.min(100, k / n * 100) + '%'; if (k >= n) zu(1); };
    return dt => { t += dt; k = Math.max(0, k - dt * .6); B.style.width = Math.min(100, k / n * 100) + '%'; if (t > T) zu(0); }; },
  /* drei Riegel. Drei Fäuste schlagen gegen die Tür, erst langsam, dann alle zugleich */
  riegel(d, n, zu) {
    const G3 = this.el(d, 'g3'), Q = [0, 1, 2].map(i => { const e = this.el(G3, 'gl'), b = this.el(e, 'gs'); const o = { e, b, x: .08 }; e.onpointerdown = q => { q.preventDefault(); q.stopPropagation(); o.x = Math.max(0, o.x - .36); AU.play('gate', .35); UI.vib && UI.vib(14); }; return o; }), B = this.el(d, 'gb klein'); let t = 0, st = .6;
    return dt => { t += dt; B.style.width = Math.min(100, t / n * 100) + '%'; const u = t / n; if (t > st) { st = t + Math.max(.34, 1.15 - u * .85) * (.75 + Math.random() * .5); const o = Q[Math.random() * 3 | 0]; o.x += .22 + u * .13; G.shake = Math.max(G.shake || 0, .22 + u * .3); AU.play('thud', .5 + u * .4); o.e.classList.add('zuck'); setTimeout(() => o.e.classList.remove('zuck'), 200); } for (const o of Q) { o.x += dt * (.012 + u * .03); o.b.style.transform = `translateX(${Math.min(1, o.x) * 78}%)`; o.e.classList.toggle('not', o.x > .62); if (o.x >= 1) return zu(0); } if (t >= n) zu(1); }; }
};
if (!GLX.TROCKEN && typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = '#sz .szg{position:absolute;inset:0;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}#sz .szg p{position:absolute;left:10%;right:10%;bottom:max(20px,env(safe-area-inset-bottom));margin:0;text-align:center;color:#e9dfc8;font-size:clamp(15px,2.35vh + 6px,21px);text-shadow:0 1px 3px #000,0 0 8px #000}#sz .gz,#sz .gr{position:absolute;left:50%;top:50%;width:112px;height:112px;margin:0;border-radius:50%;transform:translate(-50%,-50%)}#sz .gz{border:3px solid rgba(217,164,65,.9);background:rgba(10,8,6,.35);box-shadow:0 0 18px rgba(0,0,0,.6)}#sz .gr{border:4px solid #efe6d0;pointer-events:none}#sz .gr.tr{border-color:#d9a441}#sz .gz.gzan{background:rgba(217,164,65,.22)}#sz .gz.zuck,#sz .gl.zuck{animation:gzuck .2s linear}#sz .gp{position:absolute;left:0;right:0;top:calc(50% + 78px);text-align:center;color:#d9a441;letter-spacing:.35em;font-size:17px;text-shadow:0 1px 3px #000}#sz .gb{position:absolute;left:0;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 44px);height:7px;width:0;background:#b8863a;left:22%;max-width:56%}#sz .g3{position:absolute;left:50%;top:50%;transform:translate(-50%,-54%);width:min(460px,62%);display:flex;flex-direction:column;gap:16px}#sz .gl{position:relative;height:58px;border-radius:4px;background:linear-gradient(#2a2119,#17110c);border:1px solid #5b4830;overflow:hidden}#sz .gs{position:absolute;left:2%;top:19px;width:96%;height:20px;border-radius:3px;background:linear-gradient(#8f887c,#4c4740 55%,#6d675d);box-shadow:0 2px 5px #000}#sz .gl.not{border-color:#c03a28;box-shadow:0 0 14px rgba(190,40,25,.55) inset}#sz .szg.gut .gz{background:rgba(217,164,65,.5)}#sz .szg.weg{background:rgba(70,0,0,.28)}@keyframes gzuck{0%,100%{margin-left:0}30%{margin-left:-7px}70%{margin-left:7px}}'; document.head.appendChild(st); }
