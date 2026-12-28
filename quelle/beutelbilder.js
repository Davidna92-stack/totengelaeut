'use strict';
/* Von bau/atelier/beutelbilder.py geschrieben: jede Rüstung zeigt im Beutel das Modell, das man trägt */
{ DINGE.m.c = [8, 5]; DINGE.nrc = '2'; const S = 'qpal1 qpal2 qpal3 qpal4 qpal5 qpal6 qpal7 qpal8 qsoe1 qsoe2 qsoe3 qsoe4 qsoe5 qsoe6 qsoe7 qsoe8 qmag1 qmag2 qmag3 qmag4 qmag5 qmag6 qmag7 qmag8 qdav0 qbot qbau1 qjae1 qjae2 qdie qpil qfis1 qkoe qwac qkut qsmi'.split(' '); for (const k in IT) { const i = IT[k].L ? S.indexOf(IT[k].L.foto) : -1; if (i >= 0) DINGE.P[k] = ['c', i % 8, i / 8 | 0]; } }
