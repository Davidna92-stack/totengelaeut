'use strict';
/* Ortsbezug: Ein Gespräch über einen Stuhl, eine Tür oder einen Herd gibt es nur dort (Davids Fund, 28.12.: Irmhild kam zu ihm in die Stadt und sagte „Setz dich. Nein, nicht da. Da sitzt mein Mann.“).
   AM: Person/Gespräch → [Ort, was sie sagt, solange sie woanders ist]. Ort: Haus aus World.houses oder [x, z, Umkreis]. Ohne zweiten Teil ist die Frage woanders einfach nicht da.
   OK: angesehen, der Satz stimmt überall. Die Probe ortsbezug.js meldet jedes neue Gespräch, das hier fehlt. Lädt nach allen Leuten und Aufträgen. */
const Ortsbezug = {
  AM: {
    'kes_irmhild/da': ['kes_haus', 'Hier doch nicht, Junge. Zu Hause, am Tisch. Geh ruhig vor, ich laufe nicht mehr so schnell.'], 'kes_irmhild/iss': ['kes_haus'], 'kes_irmhild/nein': ['kes_haus'], 'kes_irmhild/wo': ['kes_haus'],
    'isolde/gp_b_brandt': ['barracks', 'Nicht auf der Straße. In der Wache, wenn die Tür zu ist.'], 'marten/liste': ['toll', 'Nicht hier draußen! Im Zollhaus. Und dreh dich vorher um, ob dir einer folgt.'],
    'kilian2/hund52': ['tavern', 'Frag mich das drinnen, in der Schenke. Draußen sieht man zu viel und merkt zu wenig.'], 'su_milde/suppe6': [[8, 96, 10]],
    'gp_gebolf/gn_g_gut': [[5911, 4, 30], 'Nicht hier draußen. Unten, bei den Betten. Da kann ich dir das zeigen.'], 'gm_pankraz/gm_a_sag': [[5951, 4, 16], 'Nicht zwischen den Rüben! Komm in die Küche!'],
    'hildger/ez_horn1': ['smithy', 'Nicht hier. In der Schmiede. Da redet keiner dazwischen.'], 'hildger/klein55': ['smithy', 'Nicht hier. Bring ihn in die Schmiede.'],
  },
  OK: ['wendel/ja_w', 'berta/hund46', 'isolde/gp_m_still', 'quendel/teach', 'nessa/teach', 'lutz/nimm', 'b7/rumor', 'ansgar/briefe191', 'ansgar/briefe194', 'ansgar/briefe199', 'hk_clemens/henker362', 'gm_radegund/heil'],
  fehlt: [],
  da(k, am) { const a = G.npc && G.npc[k]; if (!a) return false; if (typeof am === 'string') { const h = World.houses[am]; if (!h) return true; const dx = a.x - h.x, dz = a.z - h.z, s = Math.sin(h.ry || 0), c = Math.cos(h.ry || 0); return Math.abs(dx * c - dz * s) < h.w / 2 + .5 && Math.abs(dx * s + dz * c) < h.d / 2 + .5; } return Math.hypot(a.x - am[0], a.z - am[1]) < am[2]; },
  los() {
    if (this.an) return; this.an = 1; for (const q in this.AM) { const [k, id] = q.split('/'), n = NPC[k], x = n && n.top && n.top.find(t => t.id === id); if (!x) { this.fehlt.push(q); continue; } const [ort, sagt] = this.AM[q], c0 = x.c; x.am = ort; x.c = () => (!c0 || c0()) && this.da(k, ort);
      if (sagt) n.top.push({ ...x, id: id + '_wo', k: 1, f: undefined, am: undefined, ortok: 1, c: () => (!c0 || c0()) && !(G.flag['d_' + k + '_' + id]) && !this.da(k, ort), l: ['>Können wir reden?', sagt], q: 'Können wir reden?' }); }
    for (const q of this.OK) { const [k, id] = q.split('/'), x = NPC[k] && (NPC[k].top || []).find(t => t.id === id); if (x) x.ortok = 1; else this.fehlt.push(q); }
  },
};
{ const i0 = Content.install; Content.install = () => { const r = i0(); Ortsbezug.los(); return r; }; }
