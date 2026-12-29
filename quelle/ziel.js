'use strict';
/* Wohin als Nächstes? Zu jedem Auftrag die Stelle in der Welt, für Karte, Kompass und Wegzeichen.
   Jede Regel: [Muster im letzten Eintrag oder Prüfung, Ziel]. Ziel ist ein Name (Figur), eine Stelle [x, z] oder eine Funktion. */
const Ziel = (() => {
  const tier = (...k) => () => G.actors.filter(a => a.mon && k.includes(a.k) && a.hp > 0 && a.st !== 'dead' && a.zone === 'world').map(a => [a.x, a.z]), offen1 = (...L) => () => { for (const f of L) { const r = loes(f); if (r.length) return r; } return []; };
  const ding = (...id) => () => (G.things || []).filter(t => !t.dead && t.con && id.some(i => t.con.startsWith(i)) && (!t.ok || t.ok())).map(t => [t.x, t.z]);
  const loes = z => { if (!z) return []; if (typeof z === 'function') z = z(); if (!z) return []; if (typeof z === 'string') { const a = G.npc[z]; return a && a.hp > 0 ? [[a.x, a.z, a.n]] : []; } if (typeof z[0] === 'number') return [z]; return z.flatMap(loes); };
  const O = { tor: [-46, 95], zollh: [-29, 109] };
  const R = {
    main: [[() => !G.flag.pass, O.tor], [/Kloster weiß mehr/, () => member() ? 'orlin' : ['isolde', 'korm', 'orlin']], [/gehöre jetzt|Äbtissin|Zurück zu Magister/, 'orlin'], [/fehlen drei Seiten/, () => ['zunge1', 'zunge2', 'zunge3'].filter(q => G.quests[q] && !G.quests[q].done).map(q => loes(R[q][R[q].length - 1][1])).flat()], [/leeren Sees|Grund des/, () => { const q = World.portals.find(q => q.zone === 'abbey'); return [q.x, q.z]; }], [/./, 'orlin']],
    brief: [[/./, () => G.flag.pass ? 'marten' : O.tor]], tor: [[/Berta bürgt/, O.tor], [/Gitter/, () => [World.drain.x, World.drain.z]], [/./, 'berta']],
    ratten: [[() => G.count('ratte_feld') >= 5, 'berta'], [/./, offen1(() => G.actors.filter(a => a.tag === 'ratte_feld' && a.hp > 0).map(a => [a.x, a.z]), [-122, 152])]],
    wacht: [[/habe den Hauer/, 'isolde'], [/./, offen1(tier('mutter'), 'isolde')]], raeuber: [[() => G.count('raeuber_lager') >= 4, 'isolde'], [/./, P.bandit]],
    erz: [[() => has('erz', 3), 'hildger'], [/./, () => G.picks.filter(q => q.k === 'erz' && !q.dead).map(q => [q.x, q.z])]], lorenz: [[() => has('medaillon'), 'marga'], [/./, [92, -150]]], bruno: [[/./, 'bruno']],
    kraut: [[() => has('cap', 3) && has('blue', 2), 'quendel'], [/./, () => { const p = G.p, n = k => World.herbs.filter(h => h.k === k && !G.taken['h' + h.id]).sort((a, b) => dist2(a, p) - dist2(b, p)).slice(0, 2).map(h => [h.x, h.z]); return [...(has('cap', 3) ? [] : n('cap')), ...(has('blue', 2) ? [] : n('blue'))]; }]],
    echo: [[() => !G.p.tal.echo, 'ilse'], [/./, () => World.echoes.filter(e => !G.echo[e.id]).map(e => [e.x, e.z])]],
    lampe: [[() => G.lamp[3] && G.lamp[4] && G.lamp[7], 'fenn'], [/./, () => World.lamps.filter(l => [3, 4, 7].includes(l.id) && !G.lamp[l.id]).map(l => [l.x, l.z])]],
    schilf: [[() => has('zollbuch'), 'korm'], [/./, O.zollh]], luchs: [[() => G.count('luchs_1') >= 1, 'aldo'], [/./, offen1(tier('luchs'), P.gloam)]],
    zunge1: [[/./, () => [P.mine[0], P.mine[1]]]], zunge2: [[/./, () => { const q = World.portals.find(q => q.zone === 'crypt'); return [q.x, q.z]; }]], zunge3: [[/./, offen1(tier('malmer'), P.ridge)]],
    kiste: [[/kann sie an der Weglampe/, () => [[104, 146], ...loes('ragna')]], [/./, 'ragna']],
    opfer: [[/sollte mir den Opferstock/, offen1(ding('opfer'), O.zollh)], [/grüner Faden\. Händ|Schloss am Opfer/, ['gesa', 'nessa', 'tjark']], [/Nessa hörte/, ['gesa', 'tjark']], [/stammt von einem|bezahlt, an denen/, 'ruben'], [/gestanden/, ['hedda', 'ruben']], [/./, 'hedda']],
    klang: [[/lag eine Stimmgabel|Othmar möchte/, 'othmar'], [/weiß nur, dass/, () => ['falko', P.circle]], [/./, P.circle]],
    schatz: [[/Windmühle lag/, offen1(ding('sz'), [6, 31])], [/Steg südlich|dritte Teil/, offen1(ding('sz'), P.circle)], [/Kasse des/, 'jobst'], [/./, offen1(ding('sz'), [-90, 113])]],
    kopf: [[/./, () => { const l = G.actors.filter(a => a.mon && ['volkmar', 'rostzahn', 'scherenmutter'].includes(a.k) && a.hp > 0 && a.st !== 'dead').map(a => [a.x, a.z]); return l.length ? l : 'yrsa'; }]],
    pilger: [[/trägt die Asche|haben die Dornen/, 'emmeram'], [/./, P.kapelle]], faust: [[() => !G.flag.d_tjark_faust && !G.flag.bruno_ok, 'bruno'], [() => !G.flag.d_tjark_faust, 'tjark'], [() => !G.flag.kunz_win, 'kunz'], [() => !G.flag.ulf_win, 'ulf'], [() => !G.flag.brock_win, 'brock'], [/./, 'tjark']],
    schmuggel: [[/alle drei|eingekochtes/, ['egil', 'hinnerk']], [/./, offen1(ding('sm'), 'egil')]],
    grenze: [[/Berta streitet/, 'veit'], [/Schäfer Veit hat/, ['berta', 'grete']], [/Grete will|wirklich versetzt/, 'berta'], [/./, offen1(ding('stein'), [-84, 140])]],
    meiler: [[/ist tot/, ['rasmus', 'ilse', 'quendel']], [/Werk von/, P.asche], [/./, offen1(tier('assel'), P.koehler)]],
    bote: [[/ist frei|ist offen/, 'lutz'], [/./, P.habicht]], wolf: [[/Alle drei|aus der Kuhle/, 'wiebke'], [/wurde von Wigands/, offen1(tier('graurueck'), ding('koeder'), [32, -152])], [/./, offen1(ding('wf'), P.koehler)]],
    graeber: [[/Vorarbeiter|Ring mit|Ambros hat bezahlt/, 'liese'], [/Hinter den/, ['isolde', 'ambros']], [/./, P.grave]],
    fluch: [[/Jorun vor dreißig|Brautkranz/, 'brock'], [/Brock geht/, 'ragna'], [/./, P.weide]]
  };
  return {
    R, loes, of(q) {
      const Q = G.quests[q]; if (!Q || Q.done || !R[q]) return []; const s = Q.log[Q.log.length - 1] || ''; try { for (const [m, z] of R[q]) if (typeof m === 'function' ? m() : m.test(s)) { const l = loes(z); return l.map(v => [v[0], v[1], v[2]]); } } catch (e) { if (!Ziel.err) { Ziel.err = 1; console.warn('Ziel', q, e); } } return [];
    },
    /* Räume: 1 und 2 für die beiden Länder, sonst der Name des Verlieses */
    raum: (x, z) => { const k = zoneBei(x); return k === 'world' ? z > LAND2 ? 2 : 1 : k; },
    /* alle Übergänge: [von, x, z, nach, x2, z2] */
    kanten() { const L = []; for (const q of World.portals) { const d = World.dun[q.zone], r = this.raum(q.x, q.z); L.push([r, q.x, q.z, q.zone, 0, 0]); if (d && d.enter) L.push([q.zone, d.enter.x, d.enter.z + 1.2, r, q.x, q.z]); } for (const t of TUEREN) if (!t.ok || t.ok()) L.push([this.raum(t.x, t.z), t.x, t.z, t.nach === undefined ? 2 : this.raum(t.x2, t.z2), t.x2 || 0, t.z2 || 0]); return L; },
    /* erster Schritt vom Raum a zum Raum b, und der letzte */
    suche(a, b) { if (a === b) return null; const K = this.kanten(), von = new Map([[a, null]]), Q = [a]; while (Q.length) { const r = Q.shift(); if (r === b) break; for (const k of K) if (k[0] === r && !von.has(k[3])) { von.set(k[3], k); Q.push(k[3]); } } if (!von.get(b)) return null; const l = []; for (let k = von.get(b); k; k = von.get(k[0])) l.unshift(k); return l; },
    /* wohin der Held jetzt gehen muss, um zu dieser Stelle zu kommen */
    weg(v) { const h = G.zone === 'world' ? G.p.z > LAND2 ? 2 : 1 : G.zone, l = this.suche(h, this.raum(v[0], v[1])); return l ? [l[0][1], l[0][2], v[2]] : v; },
    /* dieselbe Stelle auf der Karte der Oberwelt */
    aussen(v) { const r = this.raum(v[0], v[1]); if (r === 1 || r === 2) return v; let b = null; for (const o of [1, 2]) { const l = this.suche(r, o); if (l && (!b || l.length < b.length)) b = l; } if (!b) return v; const k = b[b.length - 1]; return [k[4], k[5], v[2]]; },
    near(q) { const p = G.p, l = this.of(q).map(v => this.weg(v)); return l.length ? l.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0] : null; }
  };
})();
