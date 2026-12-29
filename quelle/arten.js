'use strict';
/* Arten: kein Gegner gleicht dem anderen. Jede Art hat mehrere Bildkörper (kleid.js, gebaut mit bau/figuren aus den Bildern des Spielers), dazu eigene Größe und eigenen Farbton.
   Wer wie aussieht, hängt nur an seiner Nummer und bleibt darum nach dem Laden gleich. In einer Gruppe bekommt jeder ein anderes Gesicht, der Erste eines Rudels ab drei Tieren ist der Leitwolf.
   L.basis ist das gebaute Aussehen: Das trägt er, bis sein Satz geladen ist. Lädt nach bestien.js. Eintrag: [Satz, Größe, Farbton bis 1] */
const ARTEN = {
  kobold: [['rk5', 1], ['rk6', 1.06], ['rk7', 1], ['rk8', 1.04], ['rk5', .90, [.80, .84, .72]], ['rk7', 1.08, [.86, .72, .62]], ['rk6', .94, [.78, .80, .84]], ['rk8', .92, [.92, .78, .70]]],
  toter: [['ertr', 1], ['moor', .98, [.72, .88, .86]], ['ertr', 1.04, [.78, .90, .74]], ['ghul', 1, [.82, .92, .88]], ['ertr', .95, [.92, .80, .74]]],
  namenloser: [['ghul', 1], ['moor', 1, [.86, .82, .80]], ['ghul', 1.06, [.78, .70, .66]], ['ertr', .98, [.80, .74, .70]]],
  moorleiche: [['moor', 1], ['moor', 1.06, [.78, .90, .66]], ['ertr', 1, [.62, .60, .42]]],
  salzleiche: [['salz', 1], ['salz', 1.05, [.88, .92, 1]], ['salz', .95, [.94, .84, .74]]],
  seegaenger: [['ertr', 1.04, [.62, .84, .82]], ['moor', 1, [.60, .86, .90]], ['ertr', 1.08, [.52, .70, .80]]],
  taucher: [['ertr', 1, [.50, .60, .74]], ['ghul', 1, [.56, .68, .80]]],
  verglueht: [['moor', 1, [1, .56, .42]], ['ghul', 1, [.92, .46, .36]]],
  goldleiche: [['salz', 1, [1, .74, .30]], ['ghul', 1.02, [1, .78, .34]]],
  glutknecht: [['glut', 1.0]],
  salzkoenig: [['salz', 1]], tiefenherr: [['ertr', 1, [.60, .78, .82]]],
  gerippe: [['skl', 1], ['grbw', .98], ['skl', 1.04, [.82, .74, .62]], ['skl', .95, [.86, .94, .84]]],
  waechter: [['grbw', 1], ['kvog', .98, [.78, .80, .86]], ['grbw', 1.04, [.70, .74, .80]]],
  grabwache: [['grbw', 1, [.90, .80, .66]], ['skl', 1.02], ['grbw', .96, [.70, .62, .52]]],
  knochenmagier: [['kmag', 1], ['kmag', 1.05, [.74, .80, .92]], ['kmag', .96, [.92, .74, .70]]],
  stillsoldat: [['skl', 1, [.74, .84, .80]], ['grbw', 1, [.70, .80, .78]]],
  knochenvogt: [['kvog', 1]], huegelkoenig: [['kvog', 1, [.92, .84, .66]]], marschall: [['kvog', 1, [.62, .66, .76]]], ritterohne: [['grbw', 1, [.56, .56, .62]]], prior: [['kmag', 1, [.92, .84, .78]]],
  frostritter: [['grbw', 1, [.62, .84, 1]], ['kvog', 1, [.60, .82, 1]]], frostfuerst: [['kvog', 1, [.54, .80, 1]]],
  goldwache: [['grbw', 1, [1, .74, .30]], ['kvog', .96, [1, .72, .28]]], goldkoenig: [['kvog', 1, [1, .74, .26]]],
  raeuber: [['rb1', 1], ['rb2', 1.02], ['rb4', 1], ['rb1', 1.05, [.78, .80, .72]], ['rb3', .98, [.92, .84, .76]]],
  wegelagerer: [['rb2', 1], ['rb3', 1], ['rb1', 1, [.88, .76, .66]], ['rb4', 1.02, [.80, .76, .74]]],
  pluenderer: [['rb3', 1], ['rb4', .98], ['rb1', .96, [.72, .70, .70]]],
  pirat: [['rb4', 1], ['rb1', 1, [.70, .82, .92]], ['rb2', 1.02, [.74, .82, .92]], ['rb4', 1.05, [.86, .66, .58]]],
  elsterling: [['rb3', 1, [.56, .56, .62]], ['rb1', .97, [.52, .52, .58]]],
  klinge: [['rb3', 1, [.42, .42, .48]]],
  fluechtling: [['rb1', 1, [.88, .88, .84]], ['rb2', 1, [.82, .80, .76]]],
  corvinm: [['rb3', 1, [.80, .84, .78]], ['rb1', 1, [.70, .74, .70]]],
  troll: [['troll', 1], ['troll', 1.06, [.80, .92, .70]], ['troll', .94, [.88, .76, .68]]], grom: [['troll', 1, [.74, .80, .90]]], malmer: [['troll', 1, [.86, .92, .64]]],
  golem: [['stein', 1], ['stein', 1.05, [.78, .88, .72]], ['stein', .96, [.86, .78, .70]]], stollenwart: [['stein', 1, [.60, .54, .48]]], eisgolem: [['eisg', 1], ['eisg', 1.05, [.80, .90, 1]]], glutgolem: [['glut', 1], ['glut', 1.05, [.84, .76, .72]]],
  wolf: [['wolf1', 1], ['wolf3', .98], ['wolf2', 1.03], ['wolf1', .95, [.80, .70, .58]], ['wolf3', 1.02, [.76, .78, .84]], ['wolf1', 1.05, [.66, .68, .74]]],
  wildhund: [['wolf3', 1], ['wolf1', .96, [.80, .64, .46]], ['wolf3', 1.06, [.62, .56, .52]]],
  firnwolf: [['wolfw', 1], ['wolf4', .98], ['wolfw', 1.05, [.84, .90, .98]]],
  graurueck: [['wolf4', 1]], nachtzahn: [['wolf2', 1]], ringwolf: [['wolf1', 1, [.62, .68, .78]]],
  aschwolf: [['wolf1', 1, [.62, .52, .46]], ['wolf2', 1.03], ['wolf3', 1, [.66, .54, .48]]],
  warg: [['wolf2', 1], ['wolf4', 1, [.42, .42, .46]], ['wolf2', 1.06, [.86, .70, .64]]],
  wegelagerin: [['wolf3', 1, [.88, .82, .74]], ['wolf1', 1, [.86, .78, .66]]],
  keiler: [['kei1', 1], ['kei2', 1.02], ['kei3', 1], ['kei1', .94, [.74, .68, .62]], ['kei2', 1.06, [.90, .74, .62]]],
  schlammkeiler: [['kei2', 1, [.84, .74, .58]], ['kei3', 1.02, [.74, .66, .54]], ['kei1', 1, [.66, .60, .48]]],
  mutter: [['kei4', 1]], rostzahn: [['kei3', 1, [1, .76, .62]]], mooshorn: [['moos', 1, [.76, .92, .58]], ['moos', 1.05, [.62, .80, .56]]],
  rotbaer: [['baer1', 1], ['baer1', 1.06, [.84, .74, .68]], ['baer1', .95, [.92, .90, .86]]], grubenbaer: [['baer1', 1, [.46, .46, .48]], ['baer1', 1.05, [.56, .46, .40]]], dornbaer: [['baer2', 1], ['baer2', 1.05, [.82, .92, .70]]],
  ratte: [['rat1', 1], ['rat1', 1.12, [.70, .60, .52]], ['rat1', .90, [.54, .54, .58]], ['rat1', 1.02, [.92, .84, .74]]], hafenratte: [['rat1', 1, [.66, .70, .66]], ['rat1', 1.10, [.52, .48, .46]], ['rat1', .95, [.84, .74, .66]]],
  echse: [['ech1', 1], ['ech1', 1.08, [.74, .90, .62]], ['ech1', .94, [.92, .80, .66]]], echsenmutter: [['ech1', 1, [.80, .86, .70]]], schuppling: [['ech1', 1.35, [1, .50, .38]], ['ech1', 1.42, [.80, .42, .36]]],
  haeutling: [['haut', 1], ['gehaut', 1.02], ['gehaut', .97, [.92, .78, .74]]], schlachter: [['metzger', 1]], kerkerknecht: [['henker', 1], ['henker', 1.05, [.82, .80, .80]], ['henker', .96, [.90, .76, .68]]], kerkermeister: [['henker', 1, [.86, .78, .76]]], klage: [['tofrau', 1]],
};
/* Leittier: zottiger, größer, mit Mähne */
const LEITTIER = { wolf: ['wolf4', 1.12], firnwolf: ['wolf4', 1.10, [.92, .96, 1]], aschwolf: ['wolf4', 1.10, [.58, .50, .46]], warg: ['wolf4', 1.08, [.36, .36, .40]], keiler: ['kei3', 1.12, [.86, .80, .74]], kobold: ['rk8', 1.14], raeuber: ['rb2', 1.08], pirat: ['rb4', 1.10], gerippe: ['kvog', 1.04, [.84, .84, .80]] };
{
  const zahl = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; return h >>> 0; };
  const viele = g => { const q = /^(\d+)\.(\d+)$/.exec(g), s = q && (SPAWN[q[1]] || [])[+q[2]]; return s ? s[3] : 1; };
  const LK2 = new Map();
  /* Farbtöne sanfter, sonst wirkt alles eingefärbt. Gold und ganz Dunkles bleiben, wie sie sind */
  const ton = t => { if (!t) return [1, 1, 1]; const m = (t[0] + t[1] + t[2]) / 3; return Math.min(...t) < .45 ? t : t.map(x => Math.round((m + (x - m) * .6) * 100) / 100); };
  /* k: Art, m: Werte, id: Nummer → eigenes Aussehen dieses einen Gegners */
  window.artLook = (k, m, id) => {
    const L0 = m.look; if (!L0 || m.peace && !ARTEN[k]) return L0; const s = k + '|' + id + '|' + (L0.scale || 1); let L = LK2.get(s); if (L) return L;
    const A = ARTEN[k], h = zahl(id), q = /^(.+)\.(\d+)$/.exec(id || ''), j = q ? +q[2] : 0, chef = /, (Leittier|Hauptmann)$/.test(m.n || ''); let v = A ? A[(q ? zahl(q[1]) + j : h) % A.length] : null;
    if (A && LEITTIER[k] && !m.boss && (chef || j === 0 && q && viele(q[1]) >= 3)) v = LEITTIER[k];
    const gr = m.boss || L0.foto && !A ? 1 : .93 + (h % 997) / 997 * .15; L = { ...L0, basis: L0.basis || L0, scale: (L0.scale || 1) * (chef ? .97 : gr) * (v && !chef ? v[1] : 1) }; /* Leittiere und Hauptleute sind schon größer */
    if (v) { L.foto = v[0]; L.fotoT = ton(v[2]); } else if (Array.isArray(L0.col) && m.rig !== 'quad' && !m.boss) { const f = .80 + (h % 89) / 89 * .36; L.col = L0.col.map(x => Math.min(1, x * f)); }
    if (LK2.size > 3000) LK2.clear(); LK2.set(s, L); return L;
  };
  const i0 = Content.install; Content.install = () => { i0();
    /* auch wer das Aussehen der Art direkt nimmt, bekommt das neue */
    for (const k in ARTEN) if (MON[k]) { const L0 = MON[k].look, v = ARTEN[k][0]; if (!L0.basis) MON[k].look = { ...L0, basis: L0, foto: v[0], fotoT: ton(v[2]) }; }
    const m0 = window.makeMon; window.makeMon = (k, x, z, id, tag, zone = 'world') => { const a = m0(k, x, z, id, tag, zone); if (a && a.m && !a.m.tame) a.look = window.artLook(a.k, a.m, id); return a; }; };
}
