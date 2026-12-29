'use strict';
/* Aufträge: bis zu fünf zugleich verfolgen, jeder mit eigener Farbe auf Karte, Minikarte, Kompass und in der Liste.
   Die Liste ist nach dem geordnet, was man tun kann: verfolgt, Hauptgeschichte, jetzt machbar, noch zu schwer.
   In jeder Zeile steht der nächste Schritt, und der passt immer zum Ziel auf der Karte. Lädt nach ui.js. */
const SPUR = ['#f5a83c', '#6cc4ee', '#a9dd69', '#ee8fc4', '#cbb8ff'];
/* Wo eine Prüfung statt eines Eintrags das Ziel bestimmt, gehört ein eigener Satz dazu: Auftrag, Nummer der Regel, Satz */
const SCHRITT = {
  echo: ['Ich muss die Steine erst hören lernen. Schwester Ilse im Kloster bringt es mir bei.'],
  faust: ['Als Erster ist Kunz dran. Er wartet auf mich.', 'Als Nächster ist Ulf dran.', 'Jetzt fehlt nur noch Brock.'],
  lorenz: ['Ich habe Lorenz’ Medaillon gefunden. Marga im Letzten Heller muss es erfahren.'],
  schilf: ['Ich habe das Zollbuch. Korm im Schilfmoor wartet darauf.'], lampe: ['Alle drei Lampen brennen. Fenn will es hören.'],
};
/* Fortschritt zum Mitzählen: [was, wie viel, wie viel nötig] */
const QSTAND = {
  ratten: () => [['Ratten', G.count('ratte_feld'), 5]], raeuber: () => [['Deserteure', G.count('raeuber_lager'), 4]], pfeilq: () => [['Rotkappen', G.count('kobold') - (G.flag.fe0 || 0), 6]], erz: () => [['Kupfererz', G.p.inv.erz || 0, 3]],
  kraut: () => [['Lederkappen', G.p.inv.cap || 0, 3], ['Blauglöckchen', G.p.inv.blue || 0, 2]], lampe: () => [['Lampen', [3, 4, 7].filter(i => G.lamp[i]).length, 3]], moos: () => [['Blutmoos', G.p.inv.blutmoos || 0, 3]], mag1: () => [['Seiten', G.p.inv.keyseite || 0, 3]],
  echo: () => G.p.tal.echo ? [['Klangsteine', World.echoes.filter(e => G.echo[e.id]).length, World.echoes.length]] : [], faust: () => [['Siege', ['kunz_win', 'ulf_win', 'brock_win'].filter(k => G.flag[k]).length, 3]],
};
/* welche Zielregel gerade gilt */
Ziel.regel = q => { const Q = G.quests[q], R = Ziel.R[q]; if (!Q || Q.done || !R) return null; const s = Q.log[Q.log.length - 1] || ''; try { for (let i = 0; i < R.length; i++) { const m = R[i][0]; if (typeof m === 'function' ? m() : m.test(s)) return { i, m, z: R[i][1] }; } } catch (e) { } return null; };
Object.assign(UI, {
  /* verfolgte Aufträge, der erste führt: Er steht in der Anzeige und trägt das Wegzeichen */
  spuren() { const Q = G.quests, F = G.flag, geht = q => Q[q] && !Q[q].done; let L = (F.tr || (F.trk ? [F.trk] : [])).filter(geht); if (F.trk && geht(F.trk) && L[0] !== F.trk) L = [F.trk, ...L.filter(q => q !== F.trk)]; if (!L.length && !F.tr0) { const o = Object.keys(Q).filter(k => geht(k) && Q[k].log.length), h = o.filter(k => (QI[k] || [2])[0] === 0); const k = h[h.length - 1] || o[o.length - 1]; if (k) L = [k]; } return L.slice(0, 5); },
  track() { return this.spuren()[0] || null; },
  farbe(q) { const F = G.flag, C = F.trf || (F.trf = {}); if (C[q] === undefined) { const L = this.spuren(), b = L.filter(k => k !== q).map(k => C[k]); let i = 0; while (b.includes(i) && i < 4) i++; C[q] = i; } return SPUR[C[q]] || SPUR[0]; },
  /* aufnehmen, nach vorn holen oder loslassen */
  verfolge(q, wie) { const F = G.flag; let L = this.spuren(); const da = L.includes(q); if (wie === 'weg' || !wie && da) { L = L.filter(k => k !== q); if (F.trf) delete F.trf[q]; F.trk = L[0] || null; F.tr0 = L.length ? 0 : 1; } else { if (!da && L.length >= 5) { this.toast('Mehr als fünf Aufträge auf einmal gehen nicht. Lass erst einen los.'); return false; } if (!da) { L.push(q); if (F.trf) delete F.trf[q]; } F.tr0 = 0; if (wie === 'vorn' || L.length === 1) { L = [q, ...L.filter(k => k !== q)]; F.trk = q; } else if (!F.trk) F.trk = L[0]; } F.tr = L; for (const k of L) this.farbe(k); this.dirty = 1; this.wt = 0; return true; },
  weiterSpur() { const L = this.spuren(); if (L.length < 2) return false; G.flag.tr = [...L.slice(1), L[0]]; G.flag.trk = L[1]; this.dirty = 1; this.wt = 0; return true; },
  /* der nächste Schritt eines Auftrags: Satz, Fortschritt, Ort. Satz und Ziel kommen aus derselben Regel. */
  schritt(k) {
    const Q = G.quests[k]; if (!Q) return { t: '', f: '', o: '' }; const S = QS[k], n = S && !Q.done ? S.findIndex(s => !s[1]()) : -1, T = Q.log.filter(Boolean), r = Ziel.regel(k); let t = n >= 0 ? S[n][0] : '';
    if (!t && r && typeof r.m === 'function') { const e = (SCHRITT[k] || [])[r.i]; if (e) t = e; else if (typeof r.z === 'string' && G.npc[r.z] && !/^\(\) => !/.test(r.m.toString())) t = `Geschafft. Zurück zu ${G.npc[r.z].n}.`; }
    const f = Q.done || !QSTAND[k] ? '' : QSTAND[k]().filter(e => e[1] < e[2]).map(e => `${e[0]} ${Math.max(0, e[1])} von ${e[2]}`).join(', '); t = t || T[T.length - 1] || ''; return { t, n, f, o: this.wohin(k, t) };
  },
  /* Ort in Worten: wer oder was, welche Gegend, wie weit */
  wohin(k, ohne = '') { const v = Ziel.near(k); if (!v) return ''; const d = this.richtung(v), r = Ziel.raum(v[0], v[1]), g = r === 1 || r === 2 ? (gebiet(v[0], v[1]) || [''])[0] : (DUN[r] || {}).name || ''; return [v[2] && !ohne.includes(v[2]) ? 'bei ' + v[2] : '', g, d].filter(Boolean).join(', '); },
  t_log(done = 0) {
    this.lt = done; if (done === 3) return this.notizen(); const Q = G.quests, p = G.p, L5 = this.spuren(), info = k => QI[k] || [2, 1, 'Unterwegs', null], N = k => (QUEST[k] || { n: k }).n, akt = Object.keys(Q).filter(k => !Q[k].done), fert = Object.keys(Q).filter(k => Q[k].done), B = $('body'), D = $('det');
    const bekannt = k => { const g = info(k)[3], a = g && G.npc[g]; return a && G.flag['m_' + g] && a.zone !== 'x' && !(k === 'zunge1' || k === 'zunge2' || k === 'zunge3'); }, ang = Object.keys(QI).filter(k => !Q[k] && bekannt(k)), weit = k => { const z = Ziel.near(k); return z ? Math.hypot(z[0] - p.x, z[1] - p.z) : 9e3; };
    /* Raute links: antippen verfolgt oder lässt los. Der Rest der Zeile schlägt das Blatt auf. */
    const zeile = k => { const an = L5.includes(k), s = this.schritt(k); return `<div class="uz${QR[k] ? ' r' + QR[k] : ''}"><button class="qr${an ? ' an' : ''}" data-r="${k}" ${an ? `style="--zf:${this.farbe(k)}"` : ''} aria-label="${an ? 'Nicht mehr verfolgen' : 'Verfolgen'}"><i></i></button><button class="uq" data-o="${k}"><span class="z1"><b>${esc(N(k))}</b><span class="z2 zw">${esc(s.t)}</span><span class="z2 zo">${esc([s.f, s.o].filter(Boolean).join('. '))}</span></span>${this.stufe(info(k)[1])}</button></div>`; };
    const zeile2 = k => { const I = info(k), a = done === 1 && G.npc[I[3]], z = a && a.zone === 'world' && [a.x, a.z]; return `<button class="uq${QR[k] ? ' r' + QR[k] : ''}" data-o="${k}"><span class="z1"><b>${esc(a ? a.n : N(k))}</b><span class="z2">${esc(I[2])}${z ? ', ' + this.richtung(z) : ''}${Q[k] && Q[k].done === 2 ? ', aufgegeben' : ''}</span></span>${done === 2 ? '' : this.stufe(I[1])}</button>`; };
    const kopf = (n, l, z) => `<h3 class="ug">${n}<small>${z ?? l.length}</small></h3>`, teil = (n, l, z) => l.length ? kopf(n, l, z) + l.map(zeile).join('') : '', rest = akt.filter(k => !L5.includes(k)), nah = l => l.sort((a, b) => weit(a) - weit(b)), haupt = nah(rest.filter(k => info(k)[0] === 0)), geht = nah(rest.filter(k => info(k)[0] !== 0 && info(k)[1] <= p.lvl + 1)), schwer = rest.filter(k => info(k)[0] !== 0 && info(k)[1] > p.lvl + 1).sort((a, b) => info(a)[1] - info(b)[1] || weit(a) - weit(b));
    const O = [0, 10, 9, 8, 11, 12, 13, 14, 15, 1, 2, 3, 4, 5, 6, 7], gruppen = L => [...O, ...QG.keys()].filter((i, j, a) => a.indexOf(i) === j).map(i => { const l = L.filter(k => info(k)[0] === i).sort((a, b) => info(a)[1] - info(b)[1]); return l.length ? kopf(QG[i], l) + l.map(zeile2).join('') : ''; }).join('');
    const L = done === 1 ? ang : done ? fert : akt; if (this.zuS === undefined) this.zuS = 1; const auf = !this.zuS || !geht.length && !haupt.length && !L5.length;
    B.innerHTML = `<div class="leiste">${this.seg('d', [`Laufend ${akt.length}`, `Angebote ${ang.length}`, `Erledigt ${fert.length}`, 'Notizen'], done)}</div>` + (!L.length ? `<p class="leer">${done === 1 ? 'Gerade weißt du von niemandem, der noch Hilfe braucht. Lerne mehr Leute kennen.' : done ? 'Noch nichts erledigt.' : 'Zurzeit hast du nichts zu tun. Sprich mit den Leuten.'}</p>` : done === 1 ? `<p class="note">Diese Leute kennst du, und sie haben noch etwas auf dem Herzen.</p>${nah2(ang)}` : done ? gruppen(fert)
      : (L5.length ? '' : '<p class="note">Tippe links auf eine Raute, dann zeigen Karte und Kompass dir den Weg. Bis zu fünf Aufträge gehen zugleich.</p>') + teil('Du verfolgst', L5, `${L5.length} von 5`) + teil('Hauptgeschichte', haupt) + teil('Jetzt machbar', geht) + (schwer.length ? `<button class="mehr" data-s="1">${ic(auf ? 'zu' : 'eye')}<span>Noch zu schwer</span><small>${schwer.length}</small></button>${auf ? schwer.map(zeile).join('') : ''}` : ''));
    function nah2(l) { return l.sort((a, b) => info(a)[1] - info(b)[1]).map(zeile2).join(''); }
    const blatt = k => {
      for (const b of B.querySelectorAll('.uq')) b.classList.toggle('sel', b.dataset.o === k); this.neben(k); if (!k) return; const I = info(k), g = I[3] && NPC[I[3]], fuss = s => s ? `<div class="fuss">${s}</div>` : '';
      if (done === 1) { const a = G.npc[I[3]], w = a.zone === 'world'; D.innerHTML = `<h2>${esc(g.n)}</h2><p class="unt">${esc(I[2])}, empfohlen ab Stufe ${I[1]}</p><div class="jz"><small>Nächster Schritt</small><p>Sprich mit ${esc(g.n)}${w ? `, ${this.richtung([a.x, a.z])}` : ''}.</p></div>${fuss(w ? `<button class="btn pri" data-n="${I[3]}">Auf der Karte</button>` : '')}`; D.scrollTop = 0; return; }
      const T = Q[k].log.filter(Boolean), S = QS[k], s = this.schritt(k), an = L5.includes(k), alt = T.slice(0, !done && s.t === T[T.length - 1] ? -1 : undefined).reverse();
      D.innerHTML = `<h2>${esc(N(k))}</h2><p class="unt">${[esc(I[2]), 'Stufe ' + I[1], g ? 'von ' + esc(g.n) : ''].filter(Boolean).join(', ')}${QR[k] ? `. ${QR[k] === 4 ? 'Goldener' : 'Epischer'} Auftrag` : ''}</p>${done ? '' : `<div class="jz"><small>Nächster Schritt</small><p>${esc(s.t)}</p>${s.f || s.o ? `<p class="ort">${esc([s.f, s.o].filter(Boolean).join('. '))}</p>` : ''}</div>`}${typeof QTAFEL === 'object' && QTAFEL[k] ? QTAFEL[k](done) : ''}${S && !done ? `<ol>${S.map((q, i) => `<li class="${q[1]() ? 'ok' : i === s.n ? 'jetzt' : ''}">${esc(q[0])}</li>`).join('')}</ol>` : ''}${alt.length ? `<h4>${done ? Q[k].done === 2 ? 'Aufgegeben' : 'Wie es ausging' : 'Tagebuch'}</h4><div class="tg">${alt.map(q => `<p>${esc(q)}</p>`).join('')}</div>` : ''}${done ? '' : fuss(`<button class="btn${an ? '' : ' pri'}" data-v="${k}">${an ? 'Loslassen' : 'Verfolgen'}</button>${Ziel.near(k) ? `<button class="btn" data-w="${k}">Auf der Karte</button>` : ''}`)}`; D.scrollTop = 0;
    };
    const neu = () => { const y = B.scrollTop; this.t_log(0); B.scrollTop = y; };
    B.onclick = e => { const t = s => e.target.closest(s), d = t('[data-d]'), o = t('[data-o]'), r = t('[data-r]'), s = t('[data-s]'); if (!(d || o || r || s)) return; AU.play('ui'); if (d) { this.lo = null; B.scrollTop = 0; this.t_log(+d.dataset.d); } else if (r) { this.verfolge(r.dataset.r); neu(); } else if (s) { this.zuS = auf ? 1 : 0; neu(); } else blatt(this.lo = o.dataset.o); };
    D.onclick = e => { if (this.tab !== 'log' || this.lt === 3) return; const v = e.target.closest('[data-v]'), w = e.target.closest('[data-w]'), n = e.target.closest('[data-n]'); if (!(v || w || n)) return; AU.play('ui'); if (v) { this.lo = v.dataset.v; this.verfolge(this.lo); neu(); } else if (w) { if (!L5.includes(w.dataset.w)) this.verfolge(w.dataset.w); const z = Ziel.of(w.dataset.w).map(v => Ziel.aussen(v))[0]; z ? this.zeige(z[0], z[1]) : this.menu('map'); } else { const a = G.npc[n.dataset.n]; G.flag.mk = [Math.round(a.x), Math.round(a.z)]; this.zeige(a.x, a.z); } };
    blatt(L.includes(this.lo) ? this.lo : L.length ? !done && L5[0] || (B.querySelector('[data-o]') || { dataset: {} }).dataset.o : null);
  },
});
/* Kompass und Minikarte: neben dem führenden Auftrag auch die anderen verfolgten, in ihrer Farbe */
{ const w0 = UI.weg; UI.weg = function (dt, play) {
  const neu = (this.wt || 0) - dt <= 0; w0.call(this, dt, play); const p = G.p; if (neu) { const L = this.spuren(); this.wzn = L.slice(1).map(q => [Ziel.near(q), this.farbe(q)]).filter(e => e[0]); const f = L[0] ? this.farbe(L[0]) : SPUR[0]; if (this.wf1 !== f) { this.wf1 = f; this.cz.style.background = f; this.zm.firstChild.style.background = f; const s = this.E.mziel.querySelector('svg'); if (s) s.style.fill = f; } }
  const P = this.czn || (this.czn = Array.from({ length: 4 }, () => { const i = document.createElement('i'); i.className = 'cz3'; $('cmp').append(i); return i; })), W = this.wzn || []; for (let i = 0; i < 4; i++) { const e = W[i], m = P[i]; this.vis(m, !!e); if (!e) continue; const a = angDiff(G.cam.yaw, Math.atan2(e[0][0] - p.x, e[0][1] - p.z)), c = Math.round(clamp(-a * 4 / Math.PI * 42, -92, 92)); if (m._x !== c) { m._x = c; m.style.left = `calc(50% + ${c}px)`; } if (m._f !== e[1]) m.style.background = m._f = e[1]; }
}; }
