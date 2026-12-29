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
/* Echte 3D-Körper aus dem Atelier für alle Menschenähnlichen (28.12.): [Körper Kopf, Größe, Stoffton, Hautton]. Gibt es für eine Art mindestens einen davon, gilt nur diese Liste, sonst die alten Bildkörper oben */
const ARTEN3 = {
  raeuber: [['qrau1 rs01', 1], ['qrau2 rs02', 1.02], ['qrau1 rs24', 1, [.80, .82, .74]], ['qrau2 rs05', .98, [.96, .86, .74]], ['qdie rs13', 1.01], ['qjae2 rs19', 1.04, [.86, .84, .80]], ['qrau1 rs09', .96, [.84, .72, .62]]],
  wegelagerer: [['qrau2 rs13', 1], ['qrau1 rs11', 1.01, [.88, .76, .66]], ['qjae1 rs08', 1.03, [.84, .80, .74]], ['qrau2 rs03', 1.02, [.80, .76, .74]], ['qdie rs06', 1]],
  pluenderer: [['qrau1 rs10', 1.04, [.74, .72, .70]], ['qrau2 rs22', 1, [.72, .70, .74]], ['qsoe1 rs04', 1.02, [.86, .84, .80]], ['qdie rs23', .98]],
  pirat: [['qhaf rs17', 1], ['qfis2 rs13', 1, [.74, .86, .96]], ['qhaf rs12', 1.02, [.82, .80, .86]], ['qrau1 rs14', 1.03, [.92, .74, .66]], ['qfis1 rs21', .98, [.80, .86, .92]]],
  elsterling: [['qrau2 rs18', 1, [.56, .56, .62]], ['qdie rs15', .97, [.56, .56, .62]], ['qrau1 rs16', 1, [.50, .50, .56]]],
  klinge: [['qrau2 rs18', 1, [.42, .42, .48]], ['qrau2 rs02', 1, [.42, .42, .48]]],
  fluechtling: [['qbet rs09', 1], ['qbet rs05', 1.01, [.86, .84, .78]], ['qpil rs02', 1, [.80, .78, .72]]],
  corvinm: [['qdie rs19', 1, [.80, .84, .78]], ['qrau1 rs05', 1, [.70, .74, .70]]],
  kerkerknecht: [['qhen1 rs01', 1.05], ['qhen1 rs05', 1.10, [.86, .82, .82]], ['qhen1 rs11', 1, [.92, .80, .72]]], kerkermeister: [['qhen1 rs20', 1.02, [.90, .82, .80]]],
  kobold: [['qrot1 rk01', 1], ['qrot2 rk03', 1.04], ['qrot3 rk02', 1], ['qrot1 rk04', .95, [.86, .80, .70]], ['qrot3 rk05', .93, [.90, .86, .78]], ['qrot2 rk02', 1.01, [.80, .76, .72]], ['qrot3 rk04', 1.03, [.74, .70, .66]]],
  toter: [['qunt1 ru01', 1], ['qunt2 ru02', 1.02], ['qunt2 ru03', .98], ['qunt1 ru05', 1, [.86, .84, .74]], ['qunt3 ru04', 1.04], ['qunt1 ru06', .94], ['qunt2 ru07', .93]],
  namenloser: [['qunt1 ru03', 1, [.74, .70, .66], [.86, .82, .80]], ['qunt2 ru01', 1.05, [.70, .66, .62], [.82, .78, .76]], ['qunt1 ru04', .98, [.66, .62, .60], [.80, .74, .72]]],
  moorleiche: [['qunt2 ru03', 1.02, [.62, .66, .44], [.70, .78, .52]], ['qunt1 ru05', 1.04, [.56, .60, .40], [.62, .68, .46]], ['qunt2 ru07', .96, [.60, .62, .44], [.66, .70, .50]]],
  salzleiche: [['qunt1 ru06', 1, [1.35, 1.35, 1.32], [1.5, 1.5, 1.46]], ['qunt2 ru02', 1.05, [1.25, 1.28, 1.30], [1.4, 1.42, 1.44]], ['qunt1 ru03', .96, [1.30, 1.24, 1.14], [1.45, 1.40, 1.30]]],
  seegaenger: [['qunt2 ru02', 1.04, [.62, .84, .82], [.70, .92, .90]], ['qfis1 ru05', 1, [.56, .74, .76], [.68, .90, .90]], ['qhaf ru04', 1.05, [.58, .76, .80], [.70, .92, .92]]],
  taucher: [['qunt2 ru01', 1, [.50, .60, .74], [.62, .78, .90]], ['qhaf ru03', 1, [.52, .64, .78], [.62, .78, .90]]],
  verglueht: [['qunt2 rq04', 1, [.42, .32, .28], [.60, .50, .46]], ['qunt3 rq04', 1.02, [.50, .36, .30], [.60, .50, .46]]],
  goldleiche: [['qunt1 ru04', 1, [1.15, .80, .34], [1.2, .84, .40]], ['qunt3 ru01', 1.02, [1.5, 1.02, .40], [1.2, .84, .40]]],
  gerippe: [['qske1 rq01', 1], ['qske2 rq02', 1.02], ['qske1 rq03', .97], ['qske2 rq01', 1.04, [.82, .78, .70]], ['qske1 rq02', 1]],
  waechter: [['qvfue rq01', 1.02], ['qvfue rq03', 1, [.78, .80, .86]], ['qske2 rq03', 1.04]],
  grabwache: [['qvfue rq03', 1, [.90, .80, .66]], ['qske2 rq01', 1.02], ['qunt3 rq02', .98, [.76, .66, .56]]],
  knochenmagier: [['qske3 rq07', 1], ['qske3 rq02', 1.04, [.74, .80, .92]], ['qkul rq01', .98, [.80, .74, .78]]],
  stillsoldat: [['qpal1 ru04', 1, [.62, .66, .66], [.80, .90, .88]], ['qpal2 rq02', 1.02, [.62, .68, .68]], ['qunt3 ru02', 1, [.70, .78, .76], [.80, .90, .88]]],
  knochenvogt: [['qvfue rq06', 1]], huegelkoenig: [['qvfue rq06', 1, [.96, .86, .62]]], marschall: [['qpal7 rq02', 1, [.50, .54, .64]]], prior: [['qkul rq07', 1, [.86, .80, .74]]],
  frostritter: [['qvfue rq05', 1, [.70, .86, 1]], ['qpal6 rq05', 1, [.40, .50, .62]]], frostfuerst: [['qvfue rq08', 1, [.54, .80, 1]]],
  goldwache: [['qvfue rq01', 1, [1.7, 1.2, .46]], ['qpal4 rq03', .98, [1.5, 1.05, .42]]], goldkoenig: [['qvfue rq06', 1, [1.8, 1.25, .45]]],
  kultist: [['qkul rs01', 1], ['qkul rm02', 1.04, [.80, .74, .84]], ['qkul rs02', 1.02, [.86, .80, .92]], ['qkul rt02', .96]],
  aschehexer: [['qkul rs12', 1, [1.35, .66, .44]], ['qkul rs07', 1, [1.2, .55, .42]]],
  schlachter: [['qrot2 rm01', 1.16, [.92, .84, .80]]], stehender: [['qkul rm03', 1.06, [.36, .34, .38]]], glockenknecht: [['qkul rm03', 1, [.50, .44, .42]]],
  ignaz: [['qkul rs12', 1, [1.3, .50, .36]]], pfandleiher: [['qsch rs17', 1, [.80, .76, .86]]], glockner: [['qkul rm03', 1, [.46, .40, .38]]],
  /* Tiere aus dem Atelier (bau/atelier/tiere.py) */
  wolf: [['ztwolf1', 1], ['ztwolf3', .98], ['ztwolf1', 1.05, [.86, .84, .82]], ['ztwolf4', .97], ['ztwolf1', .95, [.92, .84, .74]]], wildhund: [['ztwolf3', 1], ['ztwolf3', 1.06, [.72, .68, .66]], ['ztwolf3', .95, [1, .90, .78]]],
  firnwolf: [['ztwolfw', 1], ['ztwolfw', 1.05, [.90, .94, 1]]], graurueck: [['ztwolf4', 1]], nachtzahn: [['ztwolf2', 1]], ringwolf: [['ztwolf1', 1, [.62, .68, .78]]], aschwolf: [['ztwolf1', 1, [.66, .58, .52]], ['ztwolf2', 1, [.90, .80, .76]]],
  warg: [['ztwolf2', 1], ['ztwolf2', 1.06, [.90, .80, .76]]], wegelagerin: [['ztwolf3', 1, [.92, .86, .78]], ['ztwolf1', 1, [.90, .84, .74]]],
  ratte: [['ztrat1', 1], ['ztrat1', 1.12, [.80, .72, .66]], ['ztrat1', .90, [.62, .62, .66]], ['ztrat1', 1.02, [1, .92, .82]]], hafenratte: [['ztrat1', 1, [.70, .72, .70]], ['ztrat1', 1.10, [.58, .54, .52]], ['ztrat1', .95, [.90, .80, .72]]],
  keiler: [['ztkei1', 1], ['ztkei2', 1.02], ['ztkei1', .94, [.86, .82, .78]], ['ztkei2', 1.05, [.94, .86, .80]]], schlammkeiler: [['ztkei2', 1, [.88, .80, .68]], ['ztkei1', 1, [.80, .74, .64]], ['ztkei2', 1.04, [.78, .72, .62]]], mutter: [['ztkei4', 1]], rostzahn: [['ztkei1', 1, [1, .82, .70]]],
  rotbaer: [['ztbaer1', 1], ['ztbaer1', 1.06, [.90, .84, .80]], ['ztbaer1', .95, [.96, .94, .90]]], grubenbaer: [['ztbaer1', 1, [.58, .58, .60]], ['ztbaer1', 1.05, [.66, .58, .54]]], dornbaer: [['ztbaer2', 1], ['ztbaer2', 1.05, [.88, .94, .82]]],
  luchs: [['ztluchs', 1], ['ztluchs', 1.04, [.90, .88, .92]], ['ztluchs', .97, [.96, .92, .86]]],
  hirsch: [['zthirsch', 1], ['zthirsch', 1.04, [.92, .88, .84]], ['zthirsch', .96, [1, .94, .88]]], reh: [['ztreh', 1], ['ztreh', .94, [1, .94, .88]], ['ztreh', 1.05, [.90, .86, .84]]],
  schaf: [['ztschaf', 1], ['ztschaf', .94, [.94, .92, .88]], ['ztschaf', 1.05, [.88, .86, .84]], ['ztschaf', .98, [.60, .56, .54]], ['ztschaf', 1.02, [1, .97, .92]]], hund: [['zthund', 1], ['zthund', 1.05, [.80, .74, .70]], ['zthund', .92, [1, .92, .82]]],
  /* Krabbler (krabbler.js) */ lauerer: [['zckrab1', 1], ['zckrab1', 1.08, [.86, .92, .84]], ['zckrab1', .94, [1.08, 1.02, .90]]], kriecher: [['zckrab1', 1, [1.34, .86, .72]], ['zckrab1', 1.07, [1.18, .82, .72]]], dornkriecher: [['zckrab2', 1], ['zckrab2', 1.08, [1.10, .90, .76]]], wurzelmutter: [['zckrab2', 1, [.92, .84, .72]]], scherenmutter: [['zckrab3', 1]], krabbe: [['zckrab4', 1], ['zckrab4', .92, [1.06, 1.02, .92]], ['zckrab4', 1.07, [.84, .84, .92]]],
  spinne: [['zcspin1', 1], ['zcspin1', .90, [.84, .82, .86]], ['zcspin1', 1.08, [1.16, 1.02, .90]]], netzmutter: [['zcspin2', 1]], steinkriecher: [['zcass1', 1], ['zcass1', 1.06, [.90, .94, .86]]], assel: [['zcass2', 1], ['zcass2', .92, [1, .92, .86]]], glaskaefer: [['zckaef1', 1], ['zckaef1', 1.07, [.92, 1, 1.06]]], grubenwurm: [['zckaef2', 1]],
  altdrache: [['ztdrache', 1]], lindwurm: [['ztdrache', 1, [1.12, .78, .66]]], nachtjaegerin: [['zthundn', 1.06]], weisshirsch: [['zthirschw', 1]],
  /* Echsen, Moostier */ echse: [['ztech1', 1], ['ztech1', 1.08, [.84, .92, .80]], ['ztech1', .92, [1.10, 1.02, .86]]], echsenmutter: [['ztech1', 1.04, [.78, .80, .74]]], schuppling: [['ztech2', 1], ['ztech2', .90, [1.12, .92, .80]], ['ztech2', 1.09, [.80, .78, .84]]], mooshorn: [['ztmoos', 1], ['ztmoos', 1.07, [.88, .90, .84]]],
  /* Riesen nach Davids Bildern (bau/atelier/vierblick.py), der Kopf gehört zum Körper */
  troll: [['qtroll -', 1], ['qtroll -', 1.06, [.86, .94, .80]], ['qtroll -', .95, [.94, .86, .80]]], grom: [['qtroll -', 1, [.80, .84, .92]]], malmer: [['qtroll -', 1, [.90, .94, .74]]],
  golem: [['qstein -', 1], ['qstein -', 1.05, [.84, .92, .80]], ['qstein -', .96, [.92, .86, .80]]], stollenwart: [['qstein -', 1, [.66, .60, .54]]], eisgolem: [['qeisg -', 1], ['qeisg -', 1.05, [.88, .94, 1]]], glutgolem: [['qglut -', 1], ['qglut -', 1.05, [.90, .84, .80]]], glutknecht: [['qglut -', 1]],
  ratmann: [['qratm -', 1], ['qratm -', .95, [.84, .80, .78]]], genaehter: [['qriese -', 1]], schrat: [['qschrat -', 1.65], ['qschrat -', 1.72, [.86, .92, .84]]],
  klage: [['qunt1 ru07', 1, [1.15, 1.15, 1.18], [1.10, 1.15, 1.20]]],
  /* Dämonen der letzten Welt nach Davids Bildern (bau/atelier/daemonbau.py), der Kopf gehört zum Körper */
  hornteufel: [['qdaem1 -', 1], ['qdaem1 -', 1.07, [.84, .78, .78]], ['qdaem1 -', .93, [1.08, .94, .88]]], lavaschinder: [['qdaem2 -', 1], ['qdaem2 -', 1.05, [.86, .86, .90]]],
  bauchmaul: [['qdaem3 -', 1], ['qdaem3 -', 1.06, [.90, .84, .86]], ['qdaem3 -', .95, [.92, .96, .88]]], kettenbuesser: [['qdaem4 -', 1], ['qdaem4 -', 1.04, [.86, .88, .84]], ['qdaem4 -', .96, [.96, .88, .84]]],
};
const LEIT3 = { keiler: ['ztkei2', 1.12, [.92, .88, .84]], wolf: ['ztwolf4', 1.12], firnwolf: ['ztwolfw', 1.14, [.94, .97, 1]], aschwolf: ['ztwolf4', 1.10, [.60, .52, .48]], warg: ['ztwolf2', 1.12, [.62, .62, .64]], kobold: ['qrot4 rk06', 1.14], raeuber: ['qjae2 rs22', 1.08, [.80, .76, .70]], pirat: ['qhaf rs20', 1.10], gerippe: ['qvfue rq03', 1.04, [.84, .84, .80]] };
{
  const zahl = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; return h >>> 0; };
  const viele = g => { const q = /^(\d+)\.(\d+)$/.exec(g), s = q && (SPAWN[q[1]] || [])[+q[2]]; return s ? s[3] : 1; };
  const LK2 = new Map();
  /* Farbtöne sanfter, sonst wirkt alles eingefärbt. Gold und ganz Dunkles bleiben, wie sie sind */
  const ton = t => { if (!t) return [1, 1, 1]; const m = (t[0] + t[1] + t[2]) / 3; return Math.min(...t) < .45 ? t : t.map(x => Math.round((m + (x - m) * .6) * 100) / 100); };
  /* 3D geht vor: Sobald mindestens ein Paar aus Körper und Kopf da ist, zählt nur noch diese Liste */
  const LI = new Map(), da3 = v => { const [a, b] = v[0].split(' '); return KLEID.hat(a) && (!b || b === '-' || KLEID.hat('k' + b)); }, liste = k => { if (!LI.has(k)) { const q = (ARTEN3[k] || []).filter(da3); LI.set(k, q.length ? q : ARTEN[k]); } return LI.get(k); };
  const anziehen = (L, v) => { const [a, b] = v[0].split(' '); L.foto = a; if (b) { L.mensch = 1; L.kopfb = b === '-' ? 0 : 'k' + b; L.ton = v[2] || 0; L.haar = 0; L.fahl = v[3] || 0; L.trunk = 0; if (b[0] === 'r' && b[1] === 'k') L.kopfs = 1.12; delete L.fotoT; } else L.fotoT = ton(v[2]); return L; };
  window.ARTLISTE = liste;
  /* k: Art, m: Werte, id: Nummer → eigenes Aussehen dieses einen Gegners */
  window.artLook = (k, m, id) => {
    const L0 = m.look; if (!L0 || m.peace && !liste(k)) return L0; const s = k + '|' + id + '|' + (L0.scale || 1); let L = LK2.get(s); if (L) return L;
    const A = liste(k), h = zahl(id), q = /^(.+)\.(\d+)$/.exec(id || ''), j = q ? +q[2] : 0, chef = /, (Leittier|Hauptmann)$/.test(m.n || ''); let v = A ? A[(q ? zahl(q[1]) + j : h) % A.length] : null;
    if (A && (LEITTIER[k] || LEIT3[k]) && !m.boss && (chef || j === 0 && q && viele(q[1]) >= 3)) v = LEIT3[k] && da3(LEIT3[k]) ? LEIT3[k] : A === ARTEN[k] && LEITTIER[k] ? LEITTIER[k] : v;
    const gr = m.boss || L0.foto && !A ? 1 : .93 + (h % 997) / 997 * .15; L = { ...L0, basis: L0.basis || L0, scale: (L0.scale || 1) * (chef ? .97 : gr) * (v && !chef ? v[1] : 1) }; /* Leittiere und Hauptleute sind schon größer */
    if (v) anziehen(L, v); else if (Array.isArray(L0.col) && m.rig !== 'quad' && !m.boss) { const f = .80 + (h % 89) / 89 * .36; L.col = L0.col.map(x => Math.min(1, x * f)); }
    if (LK2.size > 3000) LK2.clear(); LK2.set(s, L); return L;
  };
  const i0 = Content.install; Content.install = () => { i0();
    /* auch wer das Aussehen der Art direkt nimmt, bekommt das neue */
    for (const k of new Set([...Object.keys(ARTEN), ...Object.keys(ARTEN3)])) if (MON[k] && liste(k)) { const L0 = MON[k].look, v = liste(k)[0]; if (!L0.basis) MON[k].look = anziehen({ ...L0, basis: L0 }, v); }
    const m0 = window.makeMon; window.makeMon = (k, x, z, id, tag, zone = 'world') => { const a = m0(k, x, z, id, tag, zone); if (a && a.m && (!a.m.tame || ARTEN3[a.k] && liste(a.k))) a.look = window.artLook(a.k, a.m, id); return a; }; };
}
