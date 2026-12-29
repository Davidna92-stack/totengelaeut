'use strict';
/* Wahl: Der Spieler entscheidet mitten im Gespräch, wie David redet (Davids Grundsatz vom 29.12., 17:08: David hat keinen festen Charakter).
   In den Zeilen eines Gesprächs steht ein Ding { w: [{ s: Ton, t: Satz, l: [Antwort …], f, c }] }. Danach geht es mit dem Rest weiter. Jede Wahl wird gemerkt: je Person der letzte Ton, insgesamt, wie David meistens redet.
   Wer oft genug gleich redet, bekommt einen Ruf: ton_herz, ton_hart, ton_feige, ton_falsch, ton_still wandern als Gerücht. Und jeder Mensch respektiert etwas anderes (17:10): KARTEI[k].m und .v sagen, welche Töne ihm gefallen und welche er verachtet, sonst gilt die Vorgabe seiner Sprecherart (ARTVON aus textneu.js). Das öffnet oder schließt von selbst seine Tür, und Lagekarten mit mir:hart:2 gehen auf.
   Gespeichert in G.flag.wt { n: { Ton: Zahl }, k: { Person: [letzter Ton, { Art: Zahl }] } }. Lädt nach geruecht.js. */
const Wahl = {
  /* Ton → [Beschriftung, Art] */
  TON: { neutral: ['', ''], freundlich: ['freundlich', 'herz'], ehrlich: ['ehrlich', 'herz'], 'mitfühlend': ['mitfühlend', 'herz'], witzig: ['witzig', 'herz'], frech: ['frech', 'hart'], derb: ['derb', 'hart'], drohend: ['drohend', 'hart'], kalt: ['kalt', 'hart'], 'ängstlich': ['ängstlich', 'feige'], 'lüge': ['gelogen', 'falsch'], schweigen: ['', 'still'] },
  RUF: { herz: 'Der Bote redet mit jedem freundlich, sogar mit den Bettlern.', hart: 'Der Bote hat ein loses Maul. Der beleidigt jeden, der ihm in den Weg kommt.', feige: 'Der Bote zittert schon, wenn man ihn nur ansieht.', falsch: 'Dem Boten darf man kein Wort glauben. Der lügt, sobald er den Mund aufmacht.', still: 'Der Bote redet kaum ein Wort. Er sieht einen nur an.' },
  F() { const w = G.flag.wt || (G.flag.wt = {}); w.n ||= {}; w.k ||= {}; return w; },
  art(t) { return (this.TON[t] || ['', ''])[1]; },
  /* wie oft hat David so geredet? Ton oder Art */
  zahl(t) { const n = this.F().n; let s = 0; for (const q in n) if (q === t || this.art(q) === t) s += n[q]; return s; },
  /* wie hat er zuletzt mit dieser Person geredet? */
  mir(k, t, n) { const q = this.F().k[k]; if (!q) return false; if (n) return (this.TON[t] ? q[2] && q[2][t] || 0 : q[1][t] || 0) >= n; return q[0] === t || this.art(q[0]) === t; },
  /* Was gefällt so einem? [respektiert, verachtet], Töne oder Arten */
  VOR: { soldat: ['hart witzig', 'feige herz'], dieb: ['frech witzig falsch', 'feige drohend'], bauer: ['ehrlich witzig', 'falsch drohend'], handwerk: ['ehrlich still', 'falsch derb'], wirt: ['witzig freundlich', 'drohend derb'], arm: ['herz', 'hart'], amt: ['freundlich neutral', 'derb frech drohend'], ritter: ['ehrlich kalt', 'feige falsch derb'], magier: ['still ehrlich', 'derb frech'], gelehrt: ['ehrlich witzig', 'falsch derb'], alt: ['herz', 'hart falsch'], kind: ['witzig freundlich', 'hart'], tot: ['still kalt', 'witzig falsch'] },
  mag(k) { const c = typeof KARTEI !== 'undefined' && KARTEI[k] || {}, v = this.VOR[typeof ARTVON !== 'undefined' && ARTVON[k]] || ['', '']; return [(c.m || v[0]).split(' '), (c.v || v[1]).split(' ')]; },
  /* +1 er respektiert das, −1 er verachtet es, 0 ist ihm gleich */
  wirkt(k, t) { const [m, v] = this.mag(k), a = this.art(t), hat = L => L.includes(t) ? 2 : a && L.includes(a) ? 1 : 0, x = hat(m), y = hat(v); return x > y ? 1 : y > x ? -1 : 0; },
  merk(k, t) { const F = this.F(); F.n[t] = (F.n[t] || 0) + 1; { const q = Array.isArray(F.k[k]) ? F.k[k] : [t, {}, {}], b = this.art(t); q[0] = t; if (b) q[1][b] = (q[1][b] || 0) + 1; q[2] ||= {}; q[2][t] = (q[2][t] || 0) + 1; F.k[k] = q; /* der Ton allein macht nie einen Freund und nie einen Feind: nur zwischen −2 und 5 Punkten */ const w = this.wirkt(k, t), P = typeof Karte !== 'undefined' ? Karte.M(k)[0] : 0; if (w > 0 && P < 5 || w < 0 && P > -2) if (typeof Karte !== 'undefined') Karte.plus(k, w); } let alle = 0; for (const q in F.n) if (this.art(q)) alle += F.n[q]; const a = this.art(t); if (a && alle >= 8 && this.zahl(a) >= alle * .55 && typeof Geruecht !== 'undefined') Geruecht.neu('ton_' + a, 'mittel', this.RUF[a], k); },
  /* die Antworten zeigen. Der letzte Satz des anderen bleibt darüber stehen */
  zeig(a, W, dann) {
    if (G.talk !== a) return; clearTimeout(UI.at); UI.adv = null; const o = $('opts'), born = performance.now(); o.innerHTML = ''; o.scrollTop = 0; a.speaking = 0; G.heroSpeaks = 0; UI.who(a); $('talk').classList.add('wahl');
    const L = W.w.filter(q => { try { return !q.c || q.c(); } catch (e) { return false; } }), mehr = o.onscroll = () => UI.cl($('talk'), 'tiefer', o.scrollHeight - o.scrollTop - o.clientHeight > 8);
    for (const q of L) { const b = document.createElement('button'), s = document.createElement('span'), n = (this.TON[q.s] || [''])[0]; s.textContent = q.t || q.z || 'Schweigen'; if (!q.t) b.className = 'still'; if (n) { const z = document.createElement('small'); z.className = 'ton'; z.textContent = n; s.append(z); } b.append(s); b.dataset.ton = q.s; b.onclick = e => { e && e.stopPropagation(); if (!window.TEST && performance.now() - born < 350) return; AU.play('ui'); o.innerHTML = ''; $('talk').classList.remove('wahl'); if (UI.offen) UI.offen.w--; this.merk(a.k, q.s); dann(q); }; o.append(b); } mehr();
  },
  /* alle Sätze einer Liste, auch die in den Antworten (für Vertonung und Prüfung) */
  alle(L) { const O = []; for (const s of L || []) if (typeof s === 'string') O.push(s); else if (s && s.w) for (const q of s.w) { if (q.t) O.push('>' + q.t); O.push(...this.alle(q.l)); } return O; }
};
{
  const l0 = UI.lines; UI.lines = function (a, L, done) {
    const i = L.findIndex(s => s && typeof s === 'object'); if (i < 0) return l0.call(this, a, L, done);
    const rest = L.slice(i + 1), weiter = () => { if (G.talk !== a) return; if (G.after || G.mode !== 'talk') return this.closeTalk(); rest.length ? this.lines(a, rest, done) : done(); };
    /* Gewählt ist gewählt: Bricht das Gespräch während der Reaktion ab, tritt die Wirkung der Antwort beim Schließen trotzdem ein (ui.js, closeTalk) */ const wahl = () => Wahl.zeig(a, L[i], q => { const O = UI.offen; if (O) { O.q = q.f || null; if (q.f && String(q.f).includes('delete G.flag[' + JSON.stringify(O.id))) O.noch = 1; /* „= nochmal“ unter einer Antwort: Die Frage bleibt offen, auch wenn sie erst am Ende als gestellt gilt */ } this.lines(a, [...(q.t ? ['>' + q.t] : ['*held schau 1.1']), ...(q.l || [])], () => { if (O) O.q = null; if (q.f) q.f(); weiter(); }); });
    if (i) l0.call(this, a, L.slice(0, i), wahl); else wahl();
  };
  const c0 = UI.closeTalk; UI.closeTalk = function () { $('talk').classList.remove('wahl'); return c0.apply(this, arguments); };
}
/* Aussehen: der Ton steht klein und golden unter der Antwort, Schweigen ist blass */
try { const s = document.createElement('style'); s.textContent = '#opts .ton{display:block;margin-top:1px;font-size:13px;line-height:1.15;font-style:italic;color:#cfa759;opacity:.92}#opts button.still>span{color:#a99f8b;font-style:italic}#talk.wahl #tt{min-height:0;margin-bottom:4px}#talk.wahl #tt::after{display:none}'; document.head.appendChild(s); } catch (e) { }
