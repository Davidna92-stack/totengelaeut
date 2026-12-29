'use strict';
/* Tage: Jeder Mensch mit Namen hat einen Tag: aufstehen, arbeiten, essen, jemanden treffen, abends unter Leute, nachts ins eigene Bett.
   Kurzschrift je Zeile »Kürzel: ab Platz/Haltung:Tun+trägt>Rundgang | …«. Plätze hängen an den Möbeln, nicht an Zahlen: Wird ein Haus umgeräumt, wandern die Leute mit.
     @x,z,Blick im Freien · haus(x,z,Blick) im Haus · bett:haus.Nr · bank:haus.Nr.Sitz · tresen:haus.0-3 davor · theke:haus dahinter · herd · esse · amboss · regal · rack · kiste · fass · tisch:haus.Nr.n/s/w/e · tuer:haus.-1/1 draußen neben der Tür
     zelt@x,z im Zelt · bei:kürzel(.-1/.1) jemandem gegenüber, eineinhalb Schritt entfernt · Name aus PL
   Tun ist eine Bewegung über der Haltung (bewegung2.js), +kiste trägt man auf dem Weg dorthin. Lädt vor ziel.js; Tage gelten, sobald die Welt steht (Content.install). */
const Tage = {
  PL: {
    br1: [-6, 88.1, 0], br2: [-6, 91.9, 3.14], br3: [-4.1, 90, -1.57], br4: [-7.9, 90, 1.57], b1a: [-3.82, 98.64, 3.24, 'sit'], b1b: [-2.98, 98.56, 3.24, 'sit'], b2a: [20.45, 103.79, -1.94, 'sit'], b2b: [20.75, 103.01, -1.94, 'sit'], b3a: [32.5, 103.62, 0, 'sit'], b3b: [33.5, 103.62, 0, 'sit'],
    st1v: [10, 87.2, 0], st1k: [10.6, 90.2, 3.14], st1l: [9.3, 90.2, 3.1], st2v: [-15.5, 101.4, 3.14], st2k: [-16, 98.4, 0], st2l: [-14.7, 98.4, .1], st3v: [25, 101.9, 3.14], st3k: [25.6, 98.9, 0], gesa: [-14, 85.6, 0, 'fold'], gesak: [-14.4, 88.6, 3.14],
    brett: [-16.75, 93.6, 3.74], kirch1: [-5.2, 123.9, 0], kirch2: [-6.6, 124, .1], kirch3: [-3.8, 123.9, -.1], opfer: [-19.6, 103, 0], zuber: [7.4, 66.2, 1.25], leine: [9.9, 68.9, -2.2],
    steg1: [12, 14, 3.14], steg2: [12.5, 20.5, 1.57], kessel: [178.6, 64.6, 3.14, 'brew'],
    mb1: [0, 967.9, 0], mb2: [-4.1, 972, 1.57], mb3: [4.1, 972, -1.57], mb4: [0, 976.1, 3.14], mb5: [2.9, 969.1, -.785], mb6: [-2.9, 969.1, .785], mb7: [2.9, 974.9, -2.356], ms1: [12.75, 979, -.54], ms1k: [14.1, 976.9, 2.6], ms2: [18.55, 960.6, -1.2], ms2k: [16.1, 961.5, 1.94], ms3: [-13.2, 970.9, 1.5], ms3k: [-10.7, 971.1, -1.64], ms4: [-7.6, 949.85, .5], ms4k: [-6.4, 952.1, 3.64],
    hs1: [-14.2, 1068.1, 3.3], hs1k: [-13.7, 1065.4, .1],
  },
  /* zusätzliche Betten: [x, z, Drehung, Farbe] im Haus */
  BETTEN: {
    houseA: [[-2.2, 1.25, 0, 0x5a4a34]], houseB: [[2, 2.15, 1.57, 0x6a4a5a], [-2.2, 1.25, 0, 0x4a4a52]], houseC: [[-2.4, 1.3, 0, 0x54504a]], houseD: [[-.95, -1.6, 0, 0x5a5236], [-2.4, 1.3, 0, 0x4c4a3a]], toll: [[-3.1, 1.6, 0, 0x4a4438]], smithy: [[3.5, 2, 0, 0x4a4038]],
    herberge: [[-3.4, 2.35, 1.57, 0x4a5a7a], [2.5, 2.35, 1.57, 0x4a5a7a], [-5.35, .7, 0, 0x5a4a44]], werk: [[-2.45, 2.15, 1.57, 0x8a6a4a]], barracks: [[-6.9, 2.5, 3.14, 0x35655c]], tower: [[-2.9, 3.7, .89, 0x8a6a30]],
    haus3: [[2.5, -1.7, 0, 0x4a3a34]], muellerh: [[-2.2, 1.3, 0, 0x6a5a44]], haus_m1: [[-2.5, 1.7, 1.57, 0x7a4a5a]], haus_m2: [[0, -1.4, 0, 0x4a5a6a], [-2.5, 1.9, 1.57, 0x3a3236]], haus_m3: [[-2, 1.5, 0, 0x6a5a5a]], kolleg: [[-2.3, 2.2, 0, 0x28406a], [2.3, 2.2, 0, 0x28406a]], kapelle2: [[-4, -1.8, 0, 0x8a2c2c]],
    zollhaus: [[-3.4, -1.7, 0, 0x5a6a5a]], schlafh: [[-4, 1.9, 1.57, 0x5a5a4a], [4, 1.9, 1.57, 0x4a4a4a]], anker: [[3.6, 3.2, 1.57, 0x5a4a44]], palast: [[5.9, -1.6, 0, 0x6a1c3a], [-6.2, 1.8, 0, 0x4a4438]],
  },
  /* Bänke im Freien, die bisher nur gemalt waren: [x, z, Drehung] */
  BAENKE: [[33, 103.62, 0], [-3.4, 98.6, .1], [20.6, 103.4, 1.2], [182, 66.4, .4], [88, 101.4, -.8]],

  TAG: `
  marga: 6 tuer:tavern.-1/idle:streck | 6.5 tuer:tavern.1/work:feg | 8 theke:tavern | 11 herd:tavern/brew | 12 theke:tavern | 15 bank:tavern.0.1/sit:ess | 16 regal:tavern.1/work:wisch | 17 theke:tavern | 1.5 bett:tavern.0
  tjark: 7 tuer:herberge.1/idle:streck | 7.5 br3/work:schoepf | 8.5 @-12.8,82,1.2/work+eimer | 10.5 tresen:tavern.3/work:wisch | 12 tavern(2.6,.9,-2.6)/idle+korb | 14.5 tisch:tavern.0.e/work:wisch | 17 tavern(-2.6,2.6,0)/idle+korb | 1 bett:herberge.3
  bruno: 8.5 tuer:houseD.-1/idle:streck | 9 @3,85.5,0/fold | 11.5 tavern(-6.4,-2.4,1.1)/fold | 14 tavern(-6.4,-2.4,1.1)/idle:trink | 16.5 tavern(2.8,3.5,-2.6)/guard | 21 tavern(-6.4,-2.4,1.1)/fold | 2 bett:houseD.0
  ansel: 6.5 tuer:trader.-1/idle:streck | 7 tuer:trader.1/work:feg | 8 theke:trader | 12.5 regal:trader.0/work | 13.5 theke:trader | 17 regal:trader.1/work:wisch | 18 theke:trader | 19.75 tresen:tavern.0/idle:trink | 23 bett:trader.0
  hildger: 6 tuer:smithy.-1/idle:streck | 6.5 esse:smithy.0/work | 7.5 amboss:smithy/hammer | 12 bank:tavern.0.0/sit:ess | 13 amboss:smithy/hammer | 16.5 rack:smithy/work:wetz | 18 amboss:smithy/hammer | 20 bank:tavern.0.0/sit:trink | 23 bett:smithy.0
  c3: 6.25 br2/work:schoepf | 7 esse:smithy.1/work+eimer | 9 @-22.6,98.8,-1/work+kiste | 12 bank:tavern.1.0/sit:ess | 13 @-23.6,85.6,1.2/work:feg | 15.5 kiste:smithy.0/work | 18 bei:falko.1/idle | 21 bett:smithy.1
  marten: 6.5 tuer:toll.1/idle:streck | 7 regal:toll.0/work | 8 theke:toll | 12 @-26,101,3.14/idle:trink | 13 theke:toll | 17 @-27.6,103.4,3.14/fold | 18 theke:toll | 20 tresen:tavern.1/idle:trink | 22 bett:toll.0
  valentin: 6.75 tuer:toll.-1/idle:streck | 7.5 @-4,105.4,2.6/idle:schreib | 10 b1a/sit:schreib | 12 bei:marten.1/idle:schreib | 13 b1a/sit:ess | 14 @-4,105.4,2.6/fold | 17 @-4,105.4,2.6/idle:schreib | 20 tresen:toll.2/idle:schreib | 22.5 bett:toll.1
  quendel: 6.5 tuer:alchemist.1/idle:streck | 7 tisch:alchemist.0.s/brew | 10.5 herd:alchemist/brew | 12.5 regal:alchemist.0/work | 14 tisch:alchemist.0.s/brew | 18 regal:alchemist.1/work | 19 @-9.6,107.6,3/idle | 20.5 tisch:alchemist.0.s/idle:schreib | 23 bett:alchemist.0
  nessa: 6.5 @11.5,103.5,-2.2/ground | 11 @.9,83.1,.4/ground | 14 bei:frieda.1/ground | 17 @11.5,103.5,-2.2/ground | 19 bei:quendel.-1/ground | 20.5 bett:herberge.7
  buerg1: 6.5 tuer:houseA.-1/idle:streck | 7 st1l/fold | 8.5 @36.8,89.6,-1.4/work:seil | 12 bei:buerg2.1/idle | 13 @36.8,89.6,-1.4/work:seil | 17 st1k/idle | 19 bank:tavern.0.1/sit:trink | 22.75 bett:houseA.0
  buerg2: 6.5 tuer:houseB.1/work:feg | 8 st2l/idle+korb | 9.5 br4/work:schoepf | 10.5 tisch:houseB.0.s/work:teig+eimer | 12 @-9,91.8,-2.4/idle | 13.5 b2a/sit:naeh | 16 gesak/idle | 18 bei:frieda.-1/idle | 20 tisch:houseB.0.s/work:teig | 22 bett:houseB.0
  buerg3: 5 steg1/idle:angel | 10 steg2/ground:netz | 12.5 st1k/idle+korb | 14 steg1/idle:angel | 18.5 bank:tavern.3.0/sit:trink | 22 bett:houseC.0
  buerg4: 6.25 tuer:houseC.1/idle:streck | 7 st3v/idle | 12.5 b2b/sit:ess | 13.5 st3v/idle | 17.5 kirch3/idle+korb | 19 tisch:houseC.0.s/work | 22 bett:houseC.1
  wache3: 8.5 @2,97.5,0/guard>2,97.5>-12,96.8 | 11.25 bank:barracks.0.0/sit:ess | 12.25 bei:rolf.-1/idle+korb | 13.25 @-20,95,1.57/guard | 17 @20,95,-1.57/guard>20,95>33,95.6 | 21 bei:ruben.1/idle:frier | 22.5 @0,92,3.14/guard | 2 bett:barracks.4
  rolf: 5.5 @-48.5,91.6,-1.57/guard | 9 @-48.7,92.4,-1.57/guard>-48.7,92.4>-48.7,97.4 | 12.25 @-48.5,91.6,-1.57/idle:ess | 13.25 @-48.5,91.6,-1.57/fold | 17 @-48.5,91.6,-1.57/guard | 22 @-48.5,91.6,-1.57/idle:frier
  dagna: 5.5 @48.5,98.4,1.57/guard | 9.5 @48.7,97.6,1.57/guard>48.7,97.6>48.7,92.8 | 12 @48.5,98.4,1.57/idle:ess | 13 @48.5,98.4,1.57/fold | 17.5 @48.5,98.4,1.57/guard | 23 @48.5,98.4,1.57/idle:frier
  isolde: 5.5 tuer:barracks.1/idle:streck | 6 barracks(4.5,1.6,0)/fold | 8 @9,107,3.14/fold | 10 barracks(4.5,1.6,0)/idle:schreib | 12.5 barracks(4.5,1.6,0)/idle:ess | 13.5 barracks(4.5,1.6,0)/fold | 16 bei:osk.1/fold | 18 barracks(4.5,1.6,0)/fold | 20.5 @9,107,3.14/guard | 23 bett:barracks.3
  osk: 6.5 @5.5,123.5,0/idle:streck | 7 @5.5,123.5,0/fold | 12.5 bank:barracks.1.1/sit:ess | 13.5 @5.5,123.5,0/fold | 18.5 rack:barracks.0/work:wetz | 20 tuer:barracks.-1/idle:trink | 22.5 bett:barracks.1
  gesa: 6.25 tuer:werk.-1/idle:streck | 7 gesa/fold | 12.5 b1b/sit:ess | 13.5 gesa/idle | 18.5 bei:falko.-1/idle:trink | 21 tisch:werk.0.s/work:naeh | 23 bett:werk.0
  falko: 9 tuer:herberge.-1/idle:streck | 9.5 @-8.4,103.6,2.6/idle | 13 @-1.6,81.5,.4/ground:ess | 14.5 @-8.4,103.6,2.6/idle | 17 tavern(-1.6,1.6,.3)/idle | 1 bett:herberge.0
  jobst: 6.5 tuer:werk.1/idle:streck | 7 @21.5,105.6,-2.4/ground:schreib | 11 @15,96.6,-1.57/idle>15,96.6>-9,97 | 13 bank:tavern.3.1/sit:ess | 14 bei:valentin.-1/idle | 15.5 @21.5,105.6,-2.4/ground:schreib | 19.5 tisch:werk.0.n/idle:schreib | 23 bett:werk.1
  yrsa: 7.75 tuer:herberge.1/idle:streck | 8.25 brett/fold | 9.5 @24.6,88.6,.3/fold | 13 bank:tavern.2.1/sit:ess | 14 @24.6,88.6,.3/work:wetz | 17 @24.6,88.6,.3/fold | 19 bank:tavern.2.1/sit:trink | .5 bett:herberge.1
  emmeram: 5.5 kirch1/gebet | 7.5 @-20.6,101.6,0/ground | 11.5 bei:falko.-1/idle | 12.75 br1/idle:wasch | 14 opfer/gebet | 15 @-20.6,101.6,0/ground | 19.5 kirch2/gebet | 21 bett:herberge.2
  hedda: 6.5 tuer:barracks.-1/idle:streck | 7 @-13.4,104,.4/guard | 10 @28,93,1.57/guard>28,93>15,92.4 | 12.5 bank:barracks.0.1/sit:ess | 13.5 @-9,120.5,0/guard | 16 @-30,97.6,-1.57/guard>-30,97.6>-18,97.4 | 19 bei:rolf.1/idle | 20 rack:barracks.1/work:wetz | 22 bett:barracks.0
  ruben: 8 bett:barracks.2 | 15 @35,98.4,-1.57/guard | 18 bank:barracks.0.0/sit:ess | 19 bei:dagna.1/idle | 20.5 @35,98.4,-1.57/guard | 23 @-16.5,93.6,1.57/guard>-16.5,93.6>-2,94.2>12,96.4 | 4 bei:rolf.1/idle:frier
  irmel: 5.75 br2/work:schoepf | 6.25 zuber/work:waesch+eimer | 10 leine/work:haeng+korb | 12.25 bei:buerg2.-1/idle | 13.5 zuber/work:waesch | 17 @25.2,116.8,2.6/work:haeng+korb | 19.5 tavern(-2.6,-.4,-1.6)/idle:trink | 22 bett:werk.2
  kunz: 6 @-34.4,88.2,2.2/idle:streck | 6.5 @-34.4,88.2,2.2/work | 10 @-35.4,84.9,.6/work:saeg | 12.5 @-33,91,1.2/idle:ess | 13.5 @-34.4,88.2,2.2/work | 17 @-33,91,1.2/fold | 18.5 bank:tavern.1.0/sit:trink | 23 bett:werk.3
  till: 6.5 tuer:houseD.1/idle:streck | 7 @19,73.5,.6/work:schnitz | 12 @21.2,71.6,.2/ground:ess | 13 @19,73.5,.6/work:schnitz | 17 @19,73.5,.6/fold | 20 bank:tavern.2.0/sit:trink | 23 bett:houseD.1
  c1: 6.25 tuer:houseD.-1/idle:streck | 7 @26,112.6,2.2/work | 10 @21,112,2/fold | 12.5 bank:tavern.1.1/sit:ess | 13.5 @21,112,2/idle+kiste | 16 @26,112.6,2.2/work | 19.5 bank:tavern.1.1/sit:trink | 22.75 bett:houseD.2
  c2: 7.25 tuer:houseB.-1/idle:streck | 8 @-14,78,1/fold | 10 bei:kaethe.1/idle+korb | 11 @-14,78,1/fold | 14 kirch3/gebet | 15.5 @-14,78,1/fold | 18 b2b/sit | 19.5 tisch:houseB.0.w/idle | 21.5 bett:houseB.2
  kaethe: 4 herd:herberge/work:teig | 6 @12.5,84.5,.4/idle+korb | 12.5 @12.5,84.5,.4/idle:ess | 13.5 @12.5,84.5,.4/fold | 18 opfer/idle | 19 tisch:herberge.0.s/work:teig | 20.5 bett:werk.4
  frieda: 6.5 tuer:houseB.-1/idle:streck | 7.25 b3b/sit | 12 b3b/sit:ess | 13 b3b/sit:naeh | 17 @34.4,101.4,3.14/idle | 18 b3b/sit | 20.5 tisch:houseB.0.e/idle | 21.5 bett:houseB.1
  corvin: 7.75 tuer:herberge.-1/fold | 8.25 @6,82.6,-.4/fold | 11 @6,82.6,-.4/idle:trink | 12.5 tresen:tavern.2/idle:trink | 14 @6,82.6,-.4/fold | 19 br2/fold | 20 tresen:tavern.3/idle:trink | 23.5 bett:herberge.6
  fenja: 6.5 tuer:houseA.1/idle:streck | 7.25 @-18,82,.8/fold | 12 @-18,82,.8/idle:ess | 13 brett/fold | 14.5 @-18,82,.8/work:wetz | 17 @-18,82,.8/fold | 20.5 @-17.2,95.2,2/fold | 23 bett:houseA.1
  kilian2: 8.25 tuer:herberge.-1/idle:streck | 9 @-7,104,1.2/idle | 11.5 tavern(2.2,1.9,2.6)/idle:trink | 14 @-7,104,1.2/idle | 16 bei:gesa.1/idle | 17.5 bank:tavern.3.1/sit:trink | 1.5 bett:herberge.5
  fh_tam: 6 @66,112,2.2/idle:streck | 7 @66,112,2.2/ground | 11 @64.6,110.4,1.2/idle | 14 @66,112,2.2/ground:ess | 16 @66,112,2.2/ground | 21 @66,112,2.2/sleep
  fh_sira: 6 @59.3,105.7,3.6/fold | 11 @59.3,105.7,3.6/idle | 16 @59.3,105.7,3.6/fold | 21 @59.3,105.7,3.6/idle:frier
  fh_ramek: 6 @54.6,105.8,1.2/fold | 10 @54.6,105.8,1.2/guard | 15 @54.6,105.8,1.2/idle | 20 @54.6,105.8,1.2/idle:frier

  berta: 5.5 tuer:farm.1/idle:streck | 6 herd:farm/brew | 7.5 @-114,128,1.2/fold | 11 @-108,121,2/work | 12.5 bank:farm.0.0/sit:ess | 13.5 @-114,128,1.2/fold | 17 @-108,121,2/work | 19 tisch:farm.0.n/work:teig | 20.5 bank:farm.0.0/sit:naeh | 22 bett:farm.0
  joss: 5.5 tuer:barn.1/idle:streck | 6 @-104,121,.5/work+sack | 10 @-111.6,132,.9/work:hack | 12.5 bank:farm.0.1/sit:ess | 13.5 @-128,139,3/work | 17 @-104,121,.5/work+sack | 19.5 @-109,129,.6/ground:trink | 23 bett:barn.0
  lisbeth: 5.5 @-115.4,121.6,1/work:streu | 8 tuer:farm.-1/work:feg | 10 @-121,124.8,2.6/work | 12.25 bei:veit.-1/idle+korb | 13.5 @-106.6,127.4,0/work | 17 @-115.4,121.6,1/work:streu | 19 regal:farm.0/work:wisch | 21 bett:farm.1
  veit: 5.5 tuer:barn.-1/idle:streck | 6 @-108.4,97.6,2.2/idle | 9 @-100.6,90.4,3.1/idle | 12 @-109.8,95.4,1.8/ground:ess | 14 @-96.6,98.8,3.6/idle | 17 bei:berta.1/idle | 18.25 @-108.4,97.6,2.2/idle | 20 bei:joss.1/ground:trink | 21.5 bett:barn.1
  c4: 6.5 @-152,128,.8/idle:streck | 7.25 @-152,128,.8/ground:flick | 12 @-152,128,.8/ground:ess | 13 @-150.4,126.4,.8/work | 17 @-152,128,.8/ground:flick | 20 @-152,128,.8/ground:trink | 22.5 @-153,129.6,.8/sleep
  wendel: 5.5 @-185.5,171,2.2/ground | 9.5 @-186.8,172,2.2/ground:flick | 12 @-185.5,171,2.2/ground:ess | 13.5 @-187,170.2,1.2/work | 18 @-185.5,171,2.2/ground | 22 @-185.5,171,2.2/ground:warm
  jannik: 6 @-151,151,-2.4/ground | 10 @-152.4,149.6,-2.4/idle | 14 @-151,151,-2.4/ground | 18 @-152.4,149.6,-2.4/idle | 21 @-151,151,-2.4/ground
  ole: 6 @-135.5,82.5,-2.2/idle:streck | 6.5 @-135.5,82.5,-2.2/fold | 10 @-137.4,80.6,-2.2/work:feg | 13 @-135.5,82.5,-2.2/ground:ess | 14.5 @-135.5,82.5,-2.2/fold | 19 @-137.4,80.6,-2.2/gebet | 20 @-135.5,82.5,-2.2/fold | 22.5 @-134,84.2,-2.2/sleep
  c5: 6 @-58,121,2/idle:streck | 7 @-56,118,2/work:hack | 12 @-58,121,1/ground:ess | 13.5 @-56,118,2/work:hack | 17.5 @-54.4,120.4,2/work+holz | 20 @-58,121,1/ground:warm | 22.5 @-59.4,122.4,1/sleep
  mila: 6.5 @-68,34,2.8/idle:streck | 7.5 @-68,34,2.8/ground | 11 @-69.4,35.2,2.2/idle | 14 @-68,34,2.8/ground:ess | 15.5 @-68,34,2.8/ground | 19 @-69.4,35.2,2.2/idle:frier | 22 @-68,34,2.8/ground

  grete: 5 tuer:dorn.1/idle:streck | 5.5 herd:dorn/brew | 7 @-70.4,162.6,0/work | 12 tisch:dorn.0.s/idle:ess | 13 @-66,171.4,3.1/fold | 14.5 @-62,160.4,1/work | 17 @-81.8,175.6,-1.57/work:haeng+korb | 19 tisch:dorn.0.s/work:teig | 22 bett:dorn.0
  ulf: 5 @-57.4,172.8,0/work | 9 @-78.6,175,-2.2/work:hack | 12 tisch:dorn.0.n/idle:ess | 13 @-75.4,168.4,2/work | 17 @-57.4,172.8,0/work | 19.5 @-65.4,173.8,2.6/ground:trink | 22 bett:dorn.1
  rasmus: 4.75 tuer:koehler.-1/idle:streck | 5.25 @1.4,-131.4,-2.2/work | 9 @-6.6,-138.4,.8/work | 12 @4.8,-135.4,-2.4/ground:ess | 13.5 @1.4,-131.4,-2.2/idle | 16 @-6.6,-138.4,.8/work | 19 @4.8,-135.4,-2.4/ground:warm | 21.5 bett:koehler.0
  bolle: 6 tuer:koehler.1/idle:streck | 6.5 @-4.4,-128.6,2.4/work | 9 @1.6,-129.5,0/work:hack | 12 @3.4,-138.2,.1/ground:ess | 13.5 @5.8,-130.8,.6/work+sack | 17 @1.4,-141.8,3.1/work+holz | 20 @2,-136,1.9/ground:trink | 22 bett:koehler.1
  wiebke: 5 tuer:wiebke.1/idle:streck | 5.5 @55.6,-128.6,-.6/fold | 10 @63.6,-130,2/work:schnitz | 13 @56.4,-130.4,1.1/ground:ess | 15 @53.2,-131.2,3.5/work | 18 @56.4,-130.4,1.1/ground:warm | 21 bett:wiebke.0
  aldo: 5.5 tuer:hunter.1/idle:streck | 6 @-57,-120.5,2.6/work | 10 @-54.6,-121.8,3.4/work | 13 @-60.2,-121.2,2/ground:ess | 15 @-57,-120.5,2.6/work:wetz | 18 @-57,-120.5,2.6/fold | 20 @-60.2,-121.2,2/ground:warm | 22 bett:hunter.0
  hinnerk: 4.75 tuer:steg.1/idle:streck | 5 @-19,-34,1.57/fold | 8 @-24,-34,1.57/work | 11 @-33.6,-36.4,.6/work:netz | 14 @-30.6,-36.4,-2.4/work | 17 @-32.4,-39.2,-1.2/ground:netz | 19.5 @-32.4,-39.2,-1.2/ground:ess | 21 bett:steg.0
  ambros: 6.5 tuer:grab.1/idle:streck | 7 @104.6,153.4,1.2/work | 12 tisch:grab.0.s/idle:ess | 13 @93.4,153.2,1.57/idle | 14.5 @96.4,157.4,-1.1/work:saeg | 16.5 @121,156,3/work | 19.5 herd:grab/brew | 21 tisch:grab.0.s/idle:trink | 22.5 bett:grab.0
  liese: 6.5 tuer:liese.1/idle:streck | 7 @59.4,176.8,2.4/work | 12 @64.4,178.6,-2.2/ground:ess | 14 @57.4,180.2,.3/work | 17 @60,178.4,3.1/fold | 20 @64.4,178.6,-2.2/ground:warm | 23 bett:liese.0
  egil: 8 tuer:egil.1/idle:streck | 8.5 @47.4,35.6,.3/fold | 12 @47.4,35.6,.3/idle:ess | 13 @49.4,33.6,-1.4/work | 15 @41,30.2,-2.2/work | 18 @47.4,35.6,.3/fold | 21 egil(0,.8,0)/idle:trink | 2 bett:egil.0

  korm: 6.5 tuer:reed.1/idle:streck | 7.5 @168,31.2,3.14/fold | 12 @166.2,29.4,2.2/ground:ess | 13 @168,31.2,3.14/fold | 16 tisch:reed.0.s/idle | 18 @168,31.2,3.14/fold | 20.5 @170.2,29.2,-2/ground:trink | 1 bett:reed.0
  tilda: 6.75 @176,34,-2.4/idle:streck | 7.5 @176,34,-2.4/fold | 12 @169.8,26.6,-.9/ground:ess | 13.5 @176,34,-2.4/work:schnitz | 16 tisch:reed.0.w/idle | 18 @176,34,-2.4/fold | 20.5 @166.4,26.2,.8/ground:trink | 23.5 zelt@178.7,35.2
  vik: 6 @146.8,32,-1.3/guard | 10 @147.2,31.4,-1.3/guard>147.2,31.4>147.4,27.2 | 13 @146.8,32,-1.3/idle:ess | 14 @146.8,32,-1.3/fold | 18 @146.8,32,-1.3/guard | 23 @146.8,32,-1.3/idle:frier
  schilf1: 6.5 @164.5,26,.9/idle:streck | 7.25 @164.5,26,.9/work:wetz | 12 @168,25.8,0/ground:ess | 14 @158,24,-1.4/guard>158,24>157,34 | 18 @164.5,26,.9/ground | 20.5 @168.4,30.2,3/ground:trink | 22.5 zelt@180,23.3
  ragna: 5.5 tuer:ragna.1/idle:streck | 6 kessel/brew | 10 @182.4,64.4,2.6/ground:naeh | 12 @182.4,64.4,2.6/ground:ess | 13.5 kessel/brew | 17.5 @182.4,64.4,2.6/ground | 20 tisch:ragna.0.s/brew | 23 bett:ragna.0
  brock: 5.5 tuer:brock.1/idle:streck | 6 @196.6,60.4,1.2/work | 10 @193,57.6,2.4/work+kiste | 13 @186.4,63.2,-2/ground:ess | 14.5 @179.4,55.8,3.6/work | 18 @186.4,63.2,-2/ground:trink | 20.5 brock(.8,.9,0)/idle | 22.5 bett:brock.0
  swantje: 5.75 tuer:swantje.1/idle:streck | 6.5 @188.6,58.2,-2.4/work:netz | 12 @184.4,64.2,3.1/ground:ess | 13.5 @181.4,54,2.6/work | 16.5 @184.4,64.2,3.1/ground:netz | 21 swantje(.8,.8,0)/idle | 23 bett:swantje.0
  pitter: 6.5 tuer:brock.-1/idle:streck | 7 @172.6,59.4,-1.4/fold | 11 @173.4,65.2,-1/work | 13 @183.2,59.8,.3/ground:ess | 14.5 @172.6,59.4,-1.4/fold | 19 @183.2,59.8,.3/ground:warm | 22 bett:brock.1

  orlin: 6.5 tower(0,-1.6,0)/mage0 | 10 tower(0,-4.1,3.14)/work:schreib | 12 tower(0,-1.6,0)/mage0 | 14 tower(-2.3,.9,-1.57)/idle:ess | 15 tower(0,-1.6,0)/mage0 | 19 bei:fenn.1/fold | 20 tower(0,-1.6,0)/mage0 | 23 tower(0,-4.1,3.14)/idle:schreib | 1.5 bett:tower.0
  ilse: 6 tower(-2.3,.4,-1.57)/brew | 9.5 @-121.2,-46.8,3.14/work+korb | 12.5 tower(2.2,-3.7,3.14)/work | 14 tower(-2.3,-.2,-1.57)/brew | 17 @-109.2,-69.6,3.14/work:schoepf | 18 tower(-2.3,.4,-1.57)/brew+eimer | 22 tower(4.3,1.4,0)/sleep
  fenn: 6 @-112,-54,.6/idle:streck | 6.75 @-112,-54,.6/fold | 11 @-118.6,-53.2,.9/work | 12.5 @-112,-54,.6/idle:ess | 13.5 @-112,-54,.6/fold | 18 @-111.4,-51.4,.8/work | 19 @-112,-54,.6/fold | 20 @-110.4,-78.4,-1.57/gebet | 21 tower(4.3,-1.4,0)/sleep
  albin: 6.5 tower(1.2,5,0)/work:feg | 8 @-113.6,-52.4,.8/idle | 12 tower(1.6,2.6,3.14)/idle:ess | 13 @-107,-74.6,1.57/work:hack | 16 @-107.4,-71.6,-1.57/work:schoepf | 17.5 @-108.6,-48.6,-2/idle+eimer | 21 tower(-4.4,-2.4,.5)/sleep
  othmar: 5.5 tuer:othmar.1/idle:streck | 6 @-167.4,-95.6,-2.4/mage0 | 10 @-170.4,-96.6,-2.8/idle:horch | 12 @-165.6,-93.6,1.9/ground:ess | 14 @-158.2,-96.8,3.3/work | 17 @-168.2,-96.8,-2.4/idle:horch | 20 tisch:othmar.0.s/idle:schreib | 22 bett:othmar.0
  lutz: 6 @-119.5,-136.5,-2/ground | 9 @-119.5,-136.5,-2/idle | 12 @-119.5,-136.5,-2/ground:ess | 14 @-119.5,-136.5,-2/ground | 18 @-119.5,-136.5,-2/idle:frier | 21 @-119.5,-136.5,-2/ground

  mechthild: 5 @27.4,325,3.1/guard | 9 @27,325.4,3.1/guard>27,325.4>21,325.2 | 12.5 @27.4,325,3.1/idle:ess | 13.5 @27.4,325,3.1/fold | 18 @27.4,325,3.1/guard | 23 @27.4,325,3.1/idle:frier
  jette: 5.5 tuer:wagen.-1/idle:streck | 6 herd:wagen/brew | 8 theke:wagen | 12 herd:wagen/brew | 13.5 theke:wagen | 15.5 bank:wagen.0.0/sit:ess | 16.5 tuer:wagen.1/work:feg | 17.5 theke:wagen | 23.5 bett:wagen.0
  odila: 6 tuer:heil.1/idle:streck | 6.5 tisch:heil.0.s/brew | 10 regal:heil.0/work | 12 @-3.8,353.8,1.57/idle:ess | 13 tisch:heil.0.s/brew | 17 herd:heil/brew | 20 regal:heil.1/work | 22 bett:heil.0
  veikko: 6.25 tuer:glasw.1/idle:streck | 7 amboss:glasw.n/blaest | 11 esse:glasw.0/work | 12.5 tuer:glasw.1/idle:ess | 13.5 amboss:glasw.n/blaest | 18 rack:glasw/work:wetz | 19.5 tresen:wagen.0/idle:trink | 21.5 bett:glasw.0
  konrad: 6.5 tuer:haus2.1/idle:streck | 7.5 @30.4,353.6,-1.4/fold | 12 tresen:wagen.1/idle:ess | 13 @30.4,353.6,-1.4/fold | 16 bei:mechthild.1/idle | 17.5 @30.4,353.6,-1.4/fold | 20 tisch:haus2.0.s/idle:schreib | 22 bett:haus2.0
  gernot: 5.75 tuer:haus_g.1/idle:streck | 6.25 bank:haus_g.0.0/sit:denk | 12.5 bank:haus_g.0.0/sit:ess | 13.5 bank:haus_g.0.0/sit:denk | 17.5 @31,362,3.14/idle | 18.5 bank:haus_g.0.0/sit:denk | 21 bett:haus_g.0
  lene: 5.25 herd:haus_g/brew | 7.5 tuer:haus_g.-1/work:feg | 9 @32.4,361.2,-2.3/work:schoepf | 10 herd:haus_g/brew+eimer | 13 @-57,652.6,2.6/ground | 18 herd:haus_g/brew | 20 bank:haus_g.0.1/sit:naeh | 22.5 bett:haus_g.1
  c6: 6.5 @2,349.4,1/idle:streck | 7.25 @6,352,0/fold | 12 @9.6,352.6,2.2/ground:ess | 14 @15.4,347.4,-2.8/idle | 16 @6,352,0/idle | 19 tresen:wagen.2/idle:trink | 22 @-1.4,344.4,1.9/sleep
  ansgar: 6.75 tuer:haus3.1/idle:streck | 8 @24.5,356.5,1.2/idle:schreib | 12 @24.5,356.5,1.2/idle:ess | 13 @24.5,356.5,1.2/fold | 17 @19.4,352.6,-1.2/fold | 19 bank:wagen.0.1/sit:trink | 22 bett:haus3.0
  nils: 7.25 tuer:haus3.-1/idle:streck | 8 bei:ansgar.-1/idle | 12 @34,358,-1.4/ground:ess | 13 @34,358,-1.4/fold | 15 @31,358,0/idle:horch | 17 @34,358,-1.4/fold | 20.5 bett:haus3.1
  rupert: 6 @6,362,2.6/idle:streck | 6.5 @6,362,2.6/fold | 9 @6,362,2.6/work:wetz | 12 bei:rufus.1/idle:ess | 13 @6,362,2.6/fold | 18 bei:rufus.1/idle | 20 tresen:wagen.3/idle:trink | 22.5 bett:haus3.2
  rufus: 6 @8,366,.4/ground | 9 @8,366,.4/idle | 12 @8,366,.4/ground:ess | 14 @8,366,.4/ground | 17 @8,366,.4/idle | 20 @8,366,.4/ground:warm | 23 @8,366,.4/ground
  finja: 7 tuer:wagen.1/idle:streck | 7.5 @8,340,2.2/fold | 12 @8,340,2.2/idle:ess | 13 @16,348.4,-2.6/idle | 14.5 @8,340,2.2/work:wetz | 17.5 @8,340,2.2/fold | 19.5 bank:wagen.1.0/sit:trink | 23.5 bett:wagen.1
  hanne: 6 tuer:muellerh.1/idle:streck | 6.5 @-120.6,380.4,.4/idle | 10 @-130.8,376.6,3.4/work:feg | 12.5 tisch:muellerh.0.s/idle:ess | 13.5 @-120.6,380.4,.4/idle | 18 tisch:muellerh.0.s/work:teig | 20.5 @-120.6,380.4,.4/idle:frier | 23 bett:muellerh.0
  arno: 5 @-138.6,366.2,1.2/ground | 9 @-137.5,364.6,2.4/work | 13 @-138.6,366.2,1.2/ground:ess | 14.5 @-137.5,364.6,2.4/idle | 19 @-137.5,364.6,2.4/work+sack
  c7: 6.5 tuer:muellerh.-1/idle:streck | 7 @-118,377,1/work+sack | 12.5 tisch:muellerh.0.n/idle:ess | 13.5 @-118,377,1/work | 17 @-115.4,376,1.6/idle | 18.5 @-121,376.4,.4/ground:trink | 21.5 bett:muellerh.1
  runhild: 4.75 tuer:jagd2.1/idle:streck | 5.25 @92.4,446.6,2.2/work | 9 @90.4,441.4,2.2/fold | 12 @90.4,441.4,2.2/ground:ess | 13.5 @92.4,446.6,2.2/work:wetz | 17.5 @90.4,441.4,2.2/fold | 19 @90.4,441.4,2.2/ground:warm | 21 bett:jagd2.0
  edo: 6 @197,471,-2/ground | 12 @197,471,-2/ground:ess | 14 @197,471,-2/ground:warm | 18 @197,471,-2/ground | 22 @197,471,-2/sleep
  sigrun: 7 @68.5,441.5,.7/idle:streck | 7.75 @68.5,441.5,.7/fold | 11 @66.6,443.4,-2.4/work | 13 @68.5,441.5,.7/ground:ess | 14.5 @68.5,441.5,.7/fold | 18.5 @68.5,441.5,.7/idle:frier | 21 @67.2,440.2,.7/sleep
  ilvar: 6 @-8,432,2.6/idle:streck | 6.75 @-8,432,2.6/work | 12 @-9.4,433.6,1.6/ground:ess | 13.5 @-8,432,2.6/work | 18.5 @-8,432,2.6/idle:schreib | 20.5 @-9.4,433.6,1.6/ground:warm | 22.5 @-10.4,435,1.6/sleep
  hunk: 6 @-22,553,-2.4/idle:streck | 7 @-22,553,-2.4/idle | 12 @-22,553,-2.4/ground:ess | 14 @-22,553,-2.4/idle | 19 @-22,553,-2.4/ground | 23 @-22,553,-2.4/sleep
  elsterin: 7.5 @185,561.4,-2.6/idle:streck | 8 @185,561.4,-2.6/fold | 12 @185,561.4,-2.6/ground:ess | 13.5 @185,561.4,-2.6/fold | 18 @185,561.4,-2.6/ground:trink | 21 @185,561.4,-2.6/fold | 23.5 zelt@191.1,555.3
  trude: 5.5 @154,526.5,2.2/idle:streck | 6.25 @154,526.5,2.2/ground | 10 @155.6,524.8,2.4/work | 13 @154,526.5,2.2/ground:ess | 14 @154,526.5,2.2/ground:flick | 18 @154,526.5,2.2/idle:horch | 20 @154,526.5,2.2/ground | 23 @152.8,528,2.2/sleep
  thyra: 5.5 @-10,581.5,-.9/idle:streck | 6.25 @-10,581.5,-.9/fold | 9 @-8.4,583,.6/work:wetz | 12 @-10,581.5,-.9/idle:ess | 13 @-10,581.5,-.9/fold | 18 @-8.4,583,.6/work:hack | 20.5 @-10,581.5,-.9/ground:trink | 23 @-11.4,580.2,-.9/sleep
  orm: 6 @-100,636,-2.2/idle:streck | 7 @-100,636,-2.2/ground | 11 @-101.6,634.6,-2.2/idle | 13 @-100,636,-2.2/ground:ess | 15 @-101.6,634.6,-2.2/work:wetz | 18 @-100,636,-2.2/ground:warm | 23 @-98.6,637.4,-2.2/sleep
  baldur: 7.25 @53.4,502.4,2.4/idle:streck | 8 @53.4,502.4,2.4/fold | 12 @56.5,499.9,-2.1/ground:ess | 13.5 @53.4,502.4,2.4/work:wetz | 16.5 @53.4,502.4,2.4/fold | 20 @56.5,499.9,-2.1/ground:trink | 23 zelt@51.7,495.9
  falk: 5.75 @61.8,499.8,-1.6/idle:streck | 6.5 @61.8,499.8,-1.6/fold | 12.25 @53.5,500.2,2.25/ground:ess | 13.5 @61.8,499.8,-1.6/work:schnitz | 17 @61.8,499.8,-1.6/fold | 20 @53.5,500.2,2.25/ground:trink | 22.5 zelt@59.1,496.9
  c8: 6 @102.4,586.2,2.6/idle:streck | 6.5 @102.4,586.2,2.6/fold | 11 @102.4,586.2,2.6/guard>102.4,586.2>104.4,582.6 | 13 @102.6,584.2,2/ground:ess | 14.5 @102.4,586.2,2.6/fold | 20 @102.6,584.2,2/ground:warm | 22.5 @101.6,582.8,2/sleep
  hakon: 5 @76.5,802.5,-1.4/guard | 9 @76.5,802.5,-1.4/fold | 13 @76.5,802.5,-1.4/idle:ess | 14 @76.5,802.5,-1.4/fold | 18 @76.5,802.5,-1.4/guard | 22 @76.5,802.5,-1.4/idle:frier

  wido: 5 @42.6,960.6,1.6/guard | 9 @42.8,961.4,1.6/guard>42.8,961.4>42.8,970 | 12.5 @42.6,960.6,1.6/idle:ess | 13.5 @42.6,960.6,1.6/fold | 18 @42.6,960.6,1.6/guard | 23 @42.6,960.6,1.6/idle:frier
  alma: 5 @4.2,903,0/guard | 10 @4.2,903,0/fold | 13 @4.2,903,0/idle:ess | 14 @4.2,903,0/guard | 20 @4.2,903,0/idle:frier
  berengar: 5.5 tuer:kapelle2.1/gebet | 6.25 @11.6,945,-.6/fold | 11 tuer:kapelle2.-1/guard | 13 tisch:kapelle2.0.s/idle:ess | 14 @11.6,945,-.6/fold | 19 rack:kapelle2/work:wetz | 20 @11.6,945,-.6/fold | 22 bett:kapelle2.0
  aurelio: 6.75 tuer:kapelle2.-1/idle:streck | 8 @-13.5,979,.9/fold | 12 mb2/idle:ess | 13 @-13.5,979,.9/fold | 17 @-13.5,979,.9/idle | 20 bank:anker.1.0/sit:trink | 23.5 bett:kapelle2.2
  selene: 6.5 tuer:kolleg.1/idle:streck | 7 kolleg(0,-1.4,0)/mage0 | 11 regal:kolleg.1/work:schreib | 12.5 kolleg(0,-1.4,0)/mage0 | 18 regal:kolleg.2/work:schreib | 19 kolleg(0,-1.4,0)/mage0 | 23 bett:kolleg.0
  b11: 7.5 tuer:kolleg.-1/idle:streck | 8.25 @-24,974.6,.8/mage0 | 12.5 bei:selene.1/idle:ess | 13.5 @-24,974.6,.8/mage0 | 18 herd:kolleg/brew | 20 tisch:kolleg.0.s/idle:schreib | 22 bett:kolleg.1
  silvan: 7 tuer:kolleg.1/idle:streck | 8 @-12,954.5,.8/idle:schreib | 11 ms4/idle:schreib | 12.5 @-12,954.5,.8/idle:ess | 13.5 @-12,954.5,.8/fold | 18 @-12,954.5,.8/idle:schreib | 20 tisch:kolleg.0.n/idle:schreib | 22 bett:kolleg.2
  anselmt: 6.5 tuer:kolleg.-1/idle | 7.25 @18,958.5,-1.6/fold | 12 mb3/idle:ess | 13 @18,958.5,-1.6/fold | 17 bei:silvan.1/idle | 18 @18,958.5,-1.6/fold | 20 @20.6,964.6,1.2/idle | 22 bett:kolleg.3
  kasimir: 8 tuer:haus_m2.1/idle:streck | 8.75 @-5.5,972,2.4/fold | 12.5 bei:leonore.-1/idle:ess | 14 @-5.5,972,2.4/fold | 17.5 bei:leonore.-1/idle | 20 bank:anker.1.1/sit:trink | 23.5 bett:haus_m2.3
  leonore: 8.25 tuer:haus_m3.1/idle:streck | 9 @5.5,979.5,-2.8/fold | 12.5 @5.5,979.5,-2.8/idle:ess | 14 @5.5,979.5,-2.8/fold | 20 haus_m3(.7,1.4,-2.36)/idle | 21.5 bett:haus_m3.1
  trine: 6.25 tuer:haus_m3.-1/work:feg | 7.5 mb1/work:schoepf | 8.5 @-16,966,1.2/fold | 12 @-16,966,1.2/idle+korb | 14 @-16,966,1.2/fold | 19.5 haus_m3(1.6,1.5,2.6)/work:wisch | 21 bett:haus_m3.2
  femke: 7 @-10,982,-2.4/idle:streck | 7.75 @-10,982,-2.4/fold | 12 mb4/idle:ess | 13 @-10,982,-2.4/work:wetz | 16 @-10,982,-2.4/fold | 20 @-10,982,-2.4/ground:trink | 23 @-11.4,983.6,-2.4/sleep
  liv: 8.5 tuer:haus_m1.-1/idle:streck | 9.25 @20.5,953,-.7/fold | 12.5 @20.5,953,-.7/ground:ess | 13.5 @20.5,953,-.7/fold | 17 @20.5,953,-.7/idle:streck | 18 @20.5,953,-.7/fold | 21.5 bett:haus_m1.2
  utz: 6 tuer:schmiede3.1/idle:streck | 7 amboss:schmiede3/hammer | 11 esse:schmiede3.0/work | 12.5 tuer:schmiede3.1/idle:ess | 13.5 amboss:schmiede3/hammer | 18 rack:schmiede3/work:wetz | 18.75 @18.4,984.4,-.6/fold | 21 bett:schmiede3.0
  isa: 6.5 tuer:haus_m2.1/idle:streck | 7.25 @12.4,976.4,-2.6/idle | 12 mb5/idle:wasch | 12.5 @12.4,976.4,-2.6/idle:ess | 13.5 @12.4,976.4,-2.6/idle | 19 bei:utz.1/idle | 20 tisch:haus_m2.0.s/work:teig | 21 bett:haus_m2.0
  pfennig: 7.5 tuer:haus_m2.-1/idle:streck | 8.25 @-14,958,.8/fold | 12 @-14,958,.8/idle:ess | 13 @-14,958,.8/idle:schreib | 15 @-24.4,960.4,-1.4/idle | 16.5 @-14,958,.8/fold | 20 bank:anker.0.1/sit:trink | 22.5 bett:haus_m2.1
  c14: 7.25 tuer:haus_m2.1/idle:streck | 8 @-22,951,.6/fold | 12 mb6/idle:wasch | 13 @-22,951,.6/ground:ess | 14 @-22,951,.6/mage0 | 17 bei:aurelio.1/idle | 18 @-22,951,.6/fold | 20.5 bett:haus_m2.2
  piet: 6 haus_grau(2,-1.6,-.6)/ground | 11 haus_grau(1.2,.4,1)/idle | 14 haus_grau(2,-1.6,-.6)/ground:ess | 16 haus_grau(2,-1.6,-.6)/ground | 20 haus_grau(1.2,.4,1)/idle:horch
  b4: 4 tuer:haus_m1.1/idle:streck | 4.5 ms2/work:teig | 8 ms2/idle+korb | 12.5 mb1/idle:ess | 13.5 ms2/idle | 17 ms2k/work:feg | 19 tisch:haus_m1.0.s/idle | 20 bett:haus_m1.0
  b5: 7 tuer:haus_m1.1/idle:streck | 8 @-6,976,2.4/idle:schreib | 12 @-6,976,2.4/idle:ess | 13 @-6,976,2.4/idle:schreib | 17 @-6,976,2.4/fold | 19 tisch:haus_m1.0.n/idle:schreib | 21.5 bett:haus_m1.1
  b6: 7.5 tuer:haus_m3.1/idle:streck | 8.25 @6,954,-.6/idle | 11 ms2k/idle+korb | 12.5 haus_m3(-.4,1.2,.4)/idle:ess | 14 @6,954,-.6/idle | 16.5 @-8,962,1.6/idle | 19 bei:c14.1/idle | 20 haus_m3(-.4,.3,.785)/idle | 21 bett:haus_m3.0
  b12: 7 @2.6,1012,1.2/idle:streck | 7.5 @2.6,1012,1.2/ground | 12 mb7/ground:ess | 13.5 @2.6,1012,1.2/ground | 19 @-11.8,1056.2,.5/ground | 23 bett:schlafh.6

  theodora: 6.75 palast(0,-2.2,0)/idle:streck | 7.5 palast(0,-2.2,0)/idle | 11 tisch:palast.0.s/idle:schreib | 13 tisch:palast.1.s/idle:ess | 14 palast(0,-2.2,0)/fold | 17 palast(0,2.6,0)/fold | 18.5 palast(0,-2.2,0)/idle | 23 bett:palast.0
  c11: 7.25 @9,868,2.4/idle:streck | 8 @9,868,2.4/fold | 11 @9,868,2.4/idle:schreib | 12.5 @9,868,2.4/idle:ess | 13.5 @9,868,2.4/fold | 17 @9,868,2.4/idle:schreib | 20 @12,872,1/fold | 22 bett:palast.1
  rabenau: 7.5 tuer:villa.1/idle:streck | 8 @-13.6,866,1/idle | 12 villa(1.4,1.4,2.4)/idle:ess | 13.5 @-13.6,866,1/idle | 16 bei:b7.1/idle | 17.5 @-13.6,866,1/idle | 21 bett:villa.0
  b7: 8.5 tuer:villa.-1/idle:streck | 9.25 @10.8,865.6,-2/fold | 12.5 villa(-1.2,1.8,-2.6)/idle:ess | 14 @10.8,865.6,-2/fold | 18.5 bei:b8.1/idle | 20 villa(-1.2,1.8,-2.6)/idle:trink | 21.5 bett:villa.2
  b8: 9.5 @-16.4,863.4,1.57/idle:streck | 10.25 @-8,848,.8/idle | 13 @-8,848,.8/ground:ess | 14.5 @-8,848,.8/idle>-8,848>4,848.6 | 18.5 @-8,848,.8/idle | 20.5 bett:villa.1

  ekkehard: 6.5 tuer:zollhaus.1/idle:streck | 7 theke:zollhaus | 11 regal:zollhaus.0/work | 12 bei:b3.1/idle:schreib | 13 theke:zollhaus | 17 regal:zollhaus.1/work | 18 theke:zollhaus | 21 bett:zollhaus.0
  mathis: 5.5 tuer:waschhaus.1/idle:streck | 6 @-14,1068.6,.2/idle+korb | 12 @-14,1068.6,.2/idle:ess | 13 @-14,1068.6,.2/idle | 17.5 @-14,1068.6,.2/work:wisch | 19 tresen:anker.0/idle:trink | 21 bett:waschhaus.0
  doerte: 6 tuer:anker.-1/idle:streck | 6.5 tuer:anker.1/work:feg | 7.5 theke:anker | 11 herd:anker/brew | 12.5 theke:anker | 15 bank:anker.0.0/sit:ess | 16 theke:anker | 2 bett:anker.0
  b1: 6 tuer:schlafh.1/idle:streck | 6.5 @8,1072,2/work+kiste | 10 @26.4,1078.6,1.9/work+kiste | 12.5 @8.4,1070.6,1/ground:ess | 13.5 @8,1072,2/work+sack | 19 tresen:anker.1/idle:trink | 0 bett:schlafh.0
  b2: 6.25 tuer:schlafh.-1/idle:streck | 7 @22,1066,2.4/ground:netz | 12 bei:mathis.1/idle | 13 @22,1066,2.4/ground:ess | 14 @22,1066,2.4/ground:netz | 18 @20.4,1070,1/work:haeng | 20 bett:schlafh.1
  b3: 6.75 tuer:schlafh.1/idle:streck | 7.25 @-24,1076,-2/work:naeh | 12 @-24,1076,-2/idle:ess | 13 @-24,1076,-2/work:naeh | 17 @-22.6,1077.6,.8/work:seil | 19 tresen:anker.2/idle:trink | 21.5 bett:schlafh.2
  c10: 4.5 @-12,1088,3.1/idle:angel | 9 @-12,1086.4,1.4/ground:netz | 12 bei:knud.1/idle:ess | 13 @-12,1088,3.1/idle:angel | 18 @-12,1086.4,1.4/work+korb | 20 tresen:anker.3/idle:trink | 0 bett:schlafh.3
  c12: 7.25 @24.6,1056.4,-1/idle:streck | 8 @26,1048,-2/fold | 11 bei:wachb.-1/idle | 12.5 @26,1048,-2/ground:ess | 14 @4.6,1058.6,.4/idle | 16.5 @26,1048,-2/fold | 21 bett:schlafh.4
  wachb: 5 @-4.6,1036,3.1/guard | 9 @-4.6,1036,3.1/guard>-4.6,1036>3.4,1037 | 11 @-4.6,1036,3.1/fold | 13 @-4.6,1036,3.1/idle:ess | 14 @-4.6,1036,3.1/fold | 19 @-4.6,1036,3.1/guard | 23 @-4.6,1036,3.1/idle:frier
  ahrens: 7 @7.4,1047,1.57/idle:streck | 7.75 @7.4,1047,1.57/fold | 12 @7.4,1047,1.57/idle:trink | 14 @7.4,1047,1.57/fold | 17 @3.2,1054.8,.2/idle | 18.5 @7.4,1047,1.57/fold | 23 bett:schlafh.5
  viola: 6.5 tuer:zollhaus.-1/idle:streck | 7.25 @22,1040,-2.2/fold | 10 @22,1040,-2.2/work:teig | 12 @22,1040,-2.2/idle:ess | 13 @22,1040,-2.2/fold | 17 @22,1040,-2.2/work:teig | 19.5 @22,1040,-2.2/fold | 22 bett:zollhaus.1
  knud: 5 @4.4,1091.6,3/idle:streck | 5.75 @4.4,1091.6,3/fold | 9 @3,1093.4,1.4/work:seil | 12 @4.4,1091.6,3/idle:ess | 13 @4.4,1091.6,3/fold | 18 @4.4,1091.6,3/ground:trink | 22.5 @4.4,1091.6,3/fold
  knud2: 5 @56.4,1357.4,.4/idle:streck | 6 @56.4,1357.4,.4/fold | 11 @56.4,1357.4,.4/idle:angel | 14 @56.4,1357.4,.4/idle:ess | 15 @56.4,1357.4,.4/fold | 20 @56.4,1357.4,.4/ground:warm
  rainald: 6 @84.6,1093,-1.8/ground | 10 @84.6,1093,-1.8/fold | 13 @84.6,1093,-1.8/ground:ess | 15 @84.6,1093,-1.8/work:wetz | 18 @84.6,1093,-1.8/ground:warm | 23 @84.6,1093,-1.8/ground
  lotte: 6 @72,1093.4,-1.8/idle:streck | 6.75 @72,1093.4,-1.8/idle | 10 @73.2,1101.4,1.2/work:feg | 12 @72,1093.4,-1.8/idle:ess | 13 @72,1093.4,-1.8/idle | 18 @72,1093.4,-1.8/fold | 22 @76,1102.6,0/guard
  quint: 6 waschhaus(0,-.6,0)/ground | 11 waschhaus(0,-.6,0)/idle | 14 waschhaus(0,-.6,0)/ground | 18 waschhaus(0,-.6,0)/gebet | 20 waschhaus(0,-.6,0)/ground
  severa2: 7 bank:anker.0.0/sit:schreib | 12 bank:anker.0.0/sit:ess | 13 bank:anker.0.0/sit:schreib | 15 tisch:anker.0.w/idle | 16 bank:anker.0.0/sit:schreib | 20 bank:anker.0.0/sit:trink | 23 bett:anker.1
  merle: 6 @98.5,1089.5,.7/idle:streck | 6.75 @98.5,1089.5,.7/fold | 12 @98.5,1089.5,.7/ground:ess | 13.5 @98.5,1089.5,.7/work:seil | 16 @98.5,1089.5,.7/fold | 20 @98.5,1089.5,.7/ground:warm | 23 @97,1088,.7/sleep
  berit: 5.5 @145.5,1021.5,.6/idle:streck | 6 @145.5,1021.5,.6/fold | 10 @144,1022.8,2/work+sack | 12.5 @145.5,1021.5,.6/idle:ess | 13.5 @145.5,1021.5,.6/fold | 19 @145.5,1021.5,.6/idle:schreib | 21 @145.5,1021.5,.6/ground:trink | 23 @147,1020.2,.6/sleep
  kaspar: 7 @160,884,2.8/idle:streck | 7.75 @160,884,2.8/fold | 11 @161.6,885.4,1/work | 13 @160,884,2.8/ground:ess | 14.5 @160,884,2.8/fold | 19 @160,884,2.8/ground | 23 @158.6,885.4,2.8/sleep
  c9: 6.5 @139,878,1/idle:streck | 7 @139,878,1/work:grab | 12 @141,881,2.4/ground:ess | 13.5 @139,878,1/work:grab | 18 @139,878,1/fold | 20.5 @141,881,2.4/ground:trink | 22.5 @142.4,882.4,2.4/sleep
  sunna: 5.5 @95.5,901.5,0/gebet | 7 @95.5,901.5,0/mage0 | 12 @91.6,899.4,.8/ground:ess | 13.5 @95.5,901.5,0/mage0 | 18 @91.6,899.4,.8/ground | 20.5 @95.5,901.5,0/gebet | 21.5 zelt@97.1,896.9
  gunnar: 5.5 tuer:rotthaus.1/idle:streck | 6 @-134,886,.3/fold | 12 @-137.4,893.6,.2/ground:ess | 13 @-134,886,.3/fold | 16 @-129.4,896.2,2.4/fold | 18 @-134,886,.3/fold | 20.5 @-137.4,893.6,.2/ground:trink | 23 bett:rotthaus.0
  bodo: 6 @-127,897,2.2/idle:streck | 7 @-127,897,2.2/work | 12 @-134.6,896.4,-1.6/ground:ess | 13 @-127,897,2.2/idle | 17 @-127,897,2.2/idle:streck | 18 @-127,897,2.2/idle | 20 @-134.6,896.4,-1.6/ground:trink | 23 bett:rotthaus.2
  b9: 6.25 tuer:rotthaus.-1/idle:streck | 6.75 @-142,896,1.2/fold | 12 @-139.6,895,1.2/ground:ess | 13 @-142,896,1.2/work:wetz | 17 @-142,896,1.2/fold | 20 @-139.6,895,1.2/ground:trink | 22 bett:rotthaus.1
  b10: 6.5 @-138,902,-1/idle:streck | 7.25 @-138,902,-1/ground:flick | 12 @-138.6,898.4,2.6/ground:ess | 13 @-138,902,-1/work | 17 @-138,902,-1/ground | 20 @-138.6,898.4,2.6/ground:trink | 22 bett:rotthaus.3
  c13: 6.5 @-143,889,1/idle:streck | 7 @-140,886,1/fold | 12 @-135.8,898.4,-2.6/ground:ess | 13 @-140,886,1/fold | 16 bei:gunnar.-1/idle | 18 @-140,886,1/fold | 20 @-135.8,898.4,-2.6/ground:trink | 22.5 zelt@-146.9,895.7

  severa: 6 @2441,29,0/idle | 10 @2441,29,0/ground:schreib | 14 @2441,29,0/ground:ess | 16 @2441,29,0/ground | 21 @2441,29,0/ground:frier
  grau: 6 @1632,8,0/fold | 11 @1632,8,0/idle:schreib | 15 @1632,8,0/fold | 20 @1632,8,0/idle
  merrin: 0 @1228,6,0/mage0 | 6 @1228,6,0/gebet | 12 @1228,6,0/idle | 18 @1228,6,0/mage0
  henning: 6 @-65,128.5,.9/ground:ess | 10 @-65,128.5,.9/idle:horch | 15 @-65,128.5,.9/ground | 20 @-65,128.5,.9/ground:warm
  kes_gerold: 6 @-101.9,185.6,0/hackt | 11 @-101.9,185.6,0/work:wetz | 14 @-101.9,185.6,0/hackt | 18 kes_haus(-4.6,-2.4,.9)/guard
  kes_ennlin: 7 @7.2,88.6,0/idle+korb | 12.5 @7.2,88.6,0/fold | 15 @7.2,88.6,0/idle | 18 kes_haus(.8,.42,3.14)/loeffel | 22 kes_haus(.8,.42,3.14)/gebet
  kes_volprecht: 6 @-118.5,177.6,2.4/idle | 11 @-118.5,177.6,2.4/gebet | 13 @-118.5,177.6,2.4/idle | 18 kes_haus(-5.35,-.6,1.57)/gebet
  kes_bartel: 6 @-108.6,171.4,-.8/work:feg | 12 @-108.6,171.4,-.8/idle:ess | 13.5 @-108.6,171.4,-.8/work | 18 kes_haus(-4,.42,3.14)/loeffel | 22 kes_haus(-4,.42,3.14)/gebet
  kes_jost: 6 @-57.6,99.4,2.8/idle | 12 @-57.6,99.4,2.8/ground:ess | 14 @-57.6,99.4,2.8/idle | 21 @-57.6,99.4,2.8/ground
  kes_harder: 6 @-144.4,43.9,-1.2/work | 12 @-144.4,43.9,-1.2/idle:ess | 14 @-144.4,43.9,-1.2/work | 20 kes_huette(.4,1.5,3.14)/idle
  kes_marthe: 5 kes_huette(-1.9,.2,.9)/ground | 10 kes_huette(-1.9,.2,.9)/idle | 15 kes_huette(-1.9,.2,.9)/ground | 20 kes_huette(-1.9,.2,.9)/ground:frier
  kes_g1: 6 @-125,166,.4/work | 12 @-125,166,.4/idle | 14 @-125,166,.4/work | 18 kes_haus(-4,-1.62,0)/loeffel | 22 kes_haus(-4,-1.62,0)/gebet
  kes_g2: 6 @-100,175,-1.2/idle | 11 @-100,175,-1.2/ground | 15 @-100,175,-1.2/idle | 18 kes_haus(-2.8,-1.62,0)/loeffel | 22 kes_haus(-2.8,-1.62,0)/gebet
  kes_g3: 6 @-129,175,1.1/idle | 12 @-129,175,1.1/ground | 15 @-129,175,1.1/idle | 18 kes_haus(-1.6,-1.62,0)/loeffel | 22 kes_haus(-1.6,-1.62,0)/gebet
  kes_g4: 6 @-122,163,-.6/work | 11 @-122,163,-.6/idle | 14 @-122,163,-.6/work:hack | 18 kes_haus(-2.8,.42,3.14)/loeffel | 22 kes_haus(-2.8,.42,3.14)/gebet
  kes_g5: 6 @-127,164,2.2/work | 13 @-127,164,2.2/idle:frier | 15 @-127,164,2.2/work | 18 kes_haus(-1.6,.42,3.14)/loeffel | 22 kes_haus(-1.6,.42,3.14)/gebet
  su_hanne: 0 x(0,0,0)/idle | 7 @-7.4,101.6,.6/work | 10.9 @5.7,96.9,1.57/sit:ess | 14.1 @-7.4,101.6,.6/work | 17.5 @-7.4,101.6,.6/idle:frier | 18.2 @-7.4,101.6,.6/work | 20 x(0,0,0)/idle
  su_enno: 5.5 @33.6,100.6,3.6/ground:frier | 8 @33.6,100.6,3.6/ground | 10.8 @5.7,95.3,1.57/sit:ess | 14.2 @33.6,100.6,3.6/ground | 17.5 @33.6,100.6,3.6/ground:ess | 19 @33.6,100.6,3.6/ground:frier | 22.5 @33.6,100.6,3.6/ground
  we_quitt: 6 @-9.4,81.6,.5/idle:streck | 7 @-9.4,81.6,.5/idle:schreib | 11.5 @-9.4,81.6,.5/idle:ess | 12.3 @-9.4,81.6,.5/idle | 15.5 @-9.4,81.6,.5/idle:schreib | 18 @-9.4,81.6,.5/idle | 20 tavern(-7,2.4,2.2)/idle:trink | 22.5 tavern(-7,2.4,2.2)/fold
  we_ludger: 6.5 @17,428,2.8/idle:streck | 7.2 @17,428,2.8/idle | 12 @17,428,2.8/idle:ess | 13 @17,428,2.8/idle | 17.5 @17,428,2.8/idle:trink | 20 @16.2,429.4,2.4/ground:warm | 23 @16.2,429.4,2.4/ground
  fs_gebhard: 6 @-44.6,375.2,.3/idle:streck | 7 @-44.6,375.2,.3/idle | 12 @-44.6,375.2,.3/idle:ess | 13 @-44.6,375.2,.3/idle | 17 @-44.6,375.2,.3/idle:trink | 19 fs_haus(.6,.4,3.14)/sit:ess | 21 fs_haus(.6,.4,3.14)/sit:denk
  hk_clemens: 6 @72.1,87.3,-.55/sit | 8 @72.1,87.3,-.55/sit:denk | 10 @72.1,87.3,-.55/sit | 12 @72.1,87.3,-.55/sit:ess | 13.5 @72.1,87.3,-.55/sit | 18 @72.1,87.3,-.55/sit:trink | 21 @74.3,89.6,-1/ground:frier | 23.5 @74.3,89.6,-1/ground
  bv_wolters: 6 @-104.6,138.6,1/idle:streck | 7 @-104.6,138.6,1/nagelt | 12 @-104.6,138.6,1/idle:ess | 13 @-104.6,138.6,1/nagelt | 18 @-104.6,138.6,1/idle | 20 @-104.6,138.6,1/ground:trink | 22 @-104.6,138.6,1/ground
  bv_hauke: 5 @48.4,8.4,2.5/work | 8 @48.4,8.4,2.5/work:seil | 11.5 @48.4,8.4,2.5/idle:ess | 12.5 @48.4,8.4,2.5/work:netz | 16 @48.4,8.4,2.5/work | 20 @47.4,10.2,1.2/ground:ess | 21.5 @47.4,10.2,1.2/ground:trink | 23 @47.4,10.2,1.2/ground
  bv_harm: 5 @55.4,10.6,-2.2/work | 9 @55.4,10.6,-2.2/work:netz | 12 @55.4,10.6,-2.2/idle:ess | 13 @55.4,10.6,-2.2/work | 17 @55.4,10.6,-2.2/work:seil | 20 @49.4,11.2,-1.4/ground:trink | 22 @49.4,11.2,-1.4/ground
  bv_niemand: 6 @24,372,2.9/ground:frier | 8 @24,372,2.9/ground | 12.5 @24,372,2.9/ground:ess | 13.5 @24,372,2.9/ground | 18.5 @24,372,2.9/ground:frier | 21 @24.6,372.6,1.2/liegt
  bv_saeumig: 7 @-14.8,947.9,.8/idle:streck | 7.7 @-14.8,947.9,.8/fold | 10 @-14.8,947.9,.8/idle:schreib | 12 @-14.8,947.9,.8/idle:ess | 13 @-14.8,947.9,.8/fold | 16 @-14.8,947.9,.8/idle:schreib | 18 @-14.8,947.9,.8/fold | 20.5 haus_m1(.9,-.3,1.6)/idle:trink | 23 haus_m1(.9,-.3,1.6)/idle
  hu_behrend: 5 @-8.4,21.9,3.14/sit | 7 @-8.4,21.9,3.14/sit:naeh | 11.5 @-8.4,21.9,3.14/sit:ess | 12.5 @-8.4,21.9,3.14/sit | 16 @-8.4,21.9,3.14/sit:naeh | 19 @-8.4,21.9,3.14/sit:trink | 21 @-8.4,21.9,3.14/sit:denk | 23 x(0,0,0)/idle
  hu_ubbo: 6 herberge(3.1,-.9,-.5)/idle:streck | 7 herberge(3.1,-.9,-.5)/idle | 10 @-.2,65.6,0/fold | 12.5 @-.2,65.6,0/idle:ess | 13.3 @-.2,65.6,0/fold | 16.5 herberge(3.1,-.9,-.5)/idle | 20 herberge(3.1,-.9,-.5)/idle:trink | 23 herberge(3.1,-.9,-.5)/idle
  hu_kolk: 6 @19,310,2.9/idle:streck | 7 @19,310,2.9/idle | 11.5 @19,310,2.9/idle:ess | 12.5 @19,310,2.9/work:seil | 16 @19,310,2.9/idle | 19 @19,310,2.9/idle:trink | 21 @17.4,311.6,2.6/ground
  `,
  /* andere Tage nach einem Ereignis: Kürzel.Nummer in NPC.alt */
  ALT: `
  lutz.0: 7.5 tuer:herberge.1/idle:streck | 8.25 @-17.4,97.2,.8/idle | 11.5 br1/idle | 12.25 @15.4,90.8,-.4/idle:ess | 14 st2k/idle | 16 @-17.4,97.2,.8/idle | 18 tavern(-6.3,2.7,1.9)/idle:trink | 23 bett:herberge.4
  henning.0: 6 tuer:houseC.-1/idle:streck | 6.75 @14.6,85.8,-1.6/work+sack | 12.5 @14.6,85.8,-1.6/idle:ess | 13.5 @14.6,85.8,-1.6/work | 19 @16.6,87.4,.6/idle | 20.5 tisch:houseC.0.w/idle:trink | 22.5 bett:houseC.2
  tjark.0: 7 @13.4,93.2,.4/ground | 12 @13.4,93.2,.4/ground:ess | 14 @13.4,93.2,.4/ground | 21 barracks(.9,-3,0)/ground:frier
  veltin.0: 6.5 @2.6,121.4,2.4/idle:streck | 8 @2.6,121.4,2.4/fold | 12 @2.6,121.4,2.4/idle:ess | 13.5 @2.6,121.4,2.4/work:wetz | 18 @2.6,121.4,2.4/fold | 21 barracks(1.4,2.9,3.1)/ground:trink
  velten.1: 6 @5325.6,19.6,-1.57/ground | 10 @5325.6,19.6,-1.57/work | 14 @5325.6,19.6,-1.57/ground:ess | 18 @5325.6,19.6,-1.57/idle | 22 @5325.6,19.6,-1.57/ground
  nils.0: 7.25 tuer:haus3.-1/idle:streck | 8 bei:ansgar.-1/idle | 12 @32.6,361.6,-2.4/ground:ess | 13 @32.6,361.6,-2.4/fold | 17 @32.6,361.6,-2.4/ground:schreib | 20.5 bett:haus3.1
  rupert.0: 6.5 @20.4,1052.6,-2.6/idle:streck | 7.25 @20.4,1052.6,-2.6/fold | 12 @20.4,1052.6,-2.6/idle:ess | 13 @20.4,1052.6,-2.6/fold | 19 @20.4,1052.6,-2.6/idle:trink | 23 @22.4,1054.4,-2.6/sleep
  rufus.0: 6 @13,352.8,-2.4/idle:streck | 7 @13,352.8,1.8/fold | 10 @13,352.8,1.8/work+holz | 12 @12.4,349.2,-.7/ground:ess | 13.5 @13,352.8,1.8/fold | 19.5 @12.4,349.2,-.7/ground:trink | 22.5 @13.8,347.6,-.7/sleep
  edo.0: 7 tuer:jagd2.-1/idle:streck | 7.75 @95,440,-.6/idle | 12 @93.4,438.6,-.8/ground:ess | 13.5 @95,440,-.6/work:schnitz | 18 @93.4,438.6,-.8/ground:warm | 20.5 bett:jagd2.1
  elsterin.0: 7 tuer:haus2.-1/idle:streck | 8 @29.6,346.6,-2/fold | 12 @29.6,346.6,-2/idle:ess | 13.5 @29.6,346.6,-2/fold | 19.5 @29.6,346.6,-2/idle:trink | 22 bett:haus2.1
  rainald.0: 6.5 @15,948.6,-.8/guard | 12 @15,948.6,-.8/idle:ess | 13 @15,948.6,-.8/guard | 18.5 tisch:kapelle2.0.n/idle | 20 @15,948.6,-.8/guard | 22.5 bett:kapelle2.1
  piet.0: 6 @18,1084,2/ground | 10 @18,1084,2/idle:angel | 14 @18,1084,2/ground:ess | 16 @18,1084,2/idle:angel | 21 @18,1084,2/ground:trink
  `,
};
Object.assign(Tage, {
  /* Punkt u, v neben einem Möbel f = [Art, x, z, Drehung …], in Hauskoordinaten */
  neben(f, u, v) { const r = f[3] || 0, c = Math.cos(r), s = Math.sin(r); return [f[1] + u * c + v * s, f[2] - u * s + v * c]; },
  moebel(h, art, i) { const L = ((World.houses[h] || {}).furn || []).filter(f => f[0] === art); return L[i] || L[0]; },
  rund: v => Math.round(v * 100) / 100,
  /* Platz in Worten → [Haus, x, z, Haltung, Blick, Höhe] */
  platz(s, h, k) {
    const P = this.PL[s], PI = Math.PI, n = t => t.split(',').map(Number); let m; if (P) return [null, P[0], P[1], P[3] || 'idle', P[2]]; if (s[0] === '@') { const q = n(s.slice(1)); return [null, q[0], q[1], 'idle', q[2]]; }
    if (m = /^zelt@([-\d.]+),([-\d.]+)$/.exec(s)) return this.zelt(+m[1], +m[2]); if (m = /^(\w+)\((.*)\)$/.exec(s)) { const q = n(m[2]); return [m[1], q[0], q[1], 'idle', q[2]]; }
    if (!(m = /^(\w+):(\w+)(?:\.([-\w]+))?(?:\.(\w+))?$/.exec(s))) throw Error('Tage: Platz? ' + s); const [, art, H, a, b] = m, i = +a || 0;
    if (art === 'bei') { const p = this.zeile(H, h); if (!p) throw Error('Tage: bei wem? ' + s); const w = p[5] + i * .5, y = 1.38; return [p[1], p[2] + Math.sin(w) * y, p[3] + Math.cos(w) * y, 'idle', w + PI]; }
    const o = World.houses[H]; if (!o) throw Error('Tage: Haus? ' + s); if (art === 'tuer') { const q = toW(o, (o.dx || 0) + i * 1.4, o.d / 2 + (/ragna|brock|swantje/.test(H) ? 1.7 : 1.2)); return [null, q[0], q[1], 'idle', o.ry]; }
    const f = this.moebel(H, { bett: 'bed', bank: 'bench', tresen: 'counter', theke: 'counter', herd: 'hearth', esse: 'forge', amboss: 'anvil', regal: 'shelf', rack: 'rack', kiste: 'crate', fass: 'barrel', tisch: 'table' }[art], i); if (!f) throw Error('Tage: Möbel? ' + s); const r = f[3] || 0, da = (u, v, act, w) => [H, ...this.neben(f, u, v), act, w];
    if (art === 'bett') return [H, f[1], f[2], 'sleep', r]; if (art === 'tresen') { const w = (f[4] || 3) + .1; return da((i - 1.5) * w / 4, 1, 'idle', r + PI); } if (art === 'theke') return da(i * .9, -.98, 'idle', r); if (art === 'herd') return da(0, 1.02, 'brew', r + PI); if (art === 'esse') return da(i ? .5 : -.5, 1.22, 'work', r + PI); if (art === 'amboss') return a === 'n' ? da(0, -.72, 'hammer', r) : da(0, .8, 'hammer', r + PI); if (art === 'regal' || art === 'rack') return da(0, .82, 'work', r + PI);
    if (art === 'bank') { const t = ((o.furn || []).filter(q => q[0] === 'table').sort((p, q) => Math.hypot(p[1] - f[1], p[2] - f[2]) - Math.hypot(q[1] - f[1], q[2] - f[2])))[0], z = t && Math.hypot(t[1] - f[1], t[2] - f[2]) < 1.8 ? [t[1] - f[1], t[2] - f[2]] : [-f[1], -f[2]], v = z[0] * Math.sin(r) + z[1] * Math.cos(r) >= 0 ? r : r + PI; return da(b === '1' ? .46 : -.46, 0, 'sit', v); }
    if (art === 'kiste' || art === 'fass') { const l = Math.hypot(f[1], f[2]) || 1, x = -f[1] / l, z = -f[2] / l, d = art === 'fass' ? .95 : 1.1; return [H, f[1] + x * d, f[2] + z * d, 'work', Math.atan2(-x, -z)]; }
    const t = b || 's'; return t === 'n' ? da(0, -1, 'work', r) : t === 's' ? da(0, 1, 'work', r + PI) : t === 'w' ? da(-1.45, 0, 'work', r + PI / 2) : da(1.45, 0, 'work', r - PI / 2);
  },
  /* Zelt: Matte liegt neben der Mitte, die Lage steht in den Seitenwänden */
  zelt(x, z) { let q = null, d = 9; for (const b of World.beds) if (b.tent && Math.hypot(b.x - x, b.z - z) < d) { d = Math.hypot(b.x - x, b.z - z); q = b; } if (!q) throw Error('Tage: Zelt? ' + x + ',' + z); this.matte(q); return [null, q.mx, q.mz, 'sleep', q.ry, World.height(q.mx, q.mz) + .12]; },
  matte(q) { if (q.ry !== undefined) return q; const w = World.near(q.x, q.z).find(c => Math.abs(c.hx - .35) < .02 && Math.abs(c.hz - 1.85) < .02 && Math.hypot(c.x - q.x, c.z - q.z) < 1.8); q.ry = w ? Math.atan2(w.s, w.c) : 0; const o = { x: 0, z: 0, ry: q.ry }, a = toW(o, .3, .1), m = toW(o, .6, -.2); q.mx = q.x - a[0] + m[0]; q.mz = q.z - a[1] + m[1]; const c = { x: q.x - a[0], z: q.z - a[1], ry: q.ry }; q.t2 = [toW(c, -.2, 1.3), toW(c, -.1, 3.1)]; return q; },
  /* eine Zeile des Tages: »7.5 platz/haltung:tun+trägt>x,z>x,z« */
  lies(s, k) {
    const m = /^([\d.]+)\s+(.+?)(?:\/([a-z]+\d?)(?::(\w+))?)?(?:\+(\w+))?(?:>(.*))?$/.exec(s.trim()); if (!m) throw Error('Tage: ' + k + ' ' + s); const h = +m[1], p = this.platz(m[2], h, k), R = this.rund; return [h, p[0], R(p[1]), R(p[2]), m[3] || p[3], R(p[4]), p[5], m[4] || 0, m[5] || 0, m[6] ? m[6].split('>').map(q => q.split(',').map(Number)) : 0];
  },
  text(Q) { const T = {}; for (const z of Q.split('\n')) { const m = /^\s*(\w+(?:\.\d)?):\s*(.+)$/.exec(z); if (m) T[m[1]] = m[2].split('|').map(s => s.trim()); } return T; },
  /* Abschnitt von k zur Stunde h, für »bei:« */
  zeile(k, h) { const L = this.T[k]; if (!L) return null; let b = null, bh = -1, l = null, lh = -1; for (const s of L) { const a = parseFloat(s); if (a <= h && a > bh) { bh = a; b = s; } if (a > lh) { lh = a; l = s; } } const s = b || l; return / bei:/.test(s) ? null : this.lies(s, k); },
  einrichten() {
    /* Leute aus den Drehbüchern bringen ihren Tag selbst mit */ if (!this.zu) { this.zu = 1; this.TAG += window.TAGZU || ''; this.ALT += window.ALTZU || ''; }
    this.T = this.text(this.TAG); this.fehler = []; for (const k in this.T) { if (!NPC[k]) { this.fehler.push(k + ' fehlt'); continue; } try { const d = this.T[k].map(s => this.lies(s, k)); if (NPC[k].alt && NPC[k].day0) NPC[k].day0 = d; NPC[k].day = d; } catch (e) { this.fehler.push(k + ': ' + e.message); } }
    const A2 = this.text(this.ALT); for (const q in A2) { const [k, i] = q.split('.'), a = NPC[k] && NPC[k].alt && NPC[k].alt[+i]; if (!a) { this.fehler.push(q + ' fehlt'); continue; } try { a[1] = A2[q].map(s => this.lies(s, k)); } catch (e) { this.fehler.push(q + ': ' + e.message); } }
    if (this.fehler.length) console.warn('Tage', this.fehler.join(' · '));
  },
  /* Rundgang: Wer Wache geht, wartet ein paar Atemzüge und geht zum nächsten Punkt */
  tick(dt) {
    if ((this.tT = (this.tT || 0) - dt) > 0) return; this.tT = .5; if (G.mode !== 'play') return; for (const a of G.nah) { if (!a.npc || !a.arr) continue; const s = a.spot; if (!s || !s.rund || a.rede || a.foe || a.angst || a.speaking) { a.rdT = 0; continue; } if (!a.rdT) { a.rdT = G.t + rnd(5, 12); continue; } if (a.rdT > G.t) continue; a.rdT = 0; if (s.yawG === undefined) s.yawG = s.yaw; const o = [s.x, s.z]; s.ri = (s.ri + 1) % s.rund.length; [s.x, s.z] = s.rund[s.ri]; s.yaw = s.ri ? Math.atan2(s.x - o[0], s.z - o[1]) : s.yawG; a.arr = 0; a.path = null; }
  },
  /* Betten, die fehlten, Bänke zum Anfassen und Matten, durch die man nicht mehr läuft */
  bauen() {
    for (const h in this.BETTEN) { const o = h === 'tower' ? { x: P.tower[0], z: P.tower[1], ry: 0, y: World.height(...P.tower), turm: 1 } : World.houses[h]; if (!o) continue; const b = new MB(); b.push().at(o.x, o.y, o.z, o.ry); if (!o.furn) o.furn = []; for (const [x, z, r, c] of this.BETTEN[h]) { const f = ['bed', x, z, r, c]; o.furn.push(f); furn(b, o, f, o.y); } b.pop(); commit(b, o.x, o.y + 1, o.z, 9, { far: 70 }); if (o.turm) this.turm = o.furn; }
    for (const [x, z, r] of this.BAENKE) { const y = World.height(x, z); World.obb(x, z, 1.7, .36, r, y - .3, y + .47, { thin: 1 }); }
    for (const q of World.beds) if (q.tent) { this.matte(q); const y = World.height(q.mx, q.mz); q.c = World.obb(q.mx, q.mz, .8, 1.9, q.ry, y - .5, y + .72); }
  },
});
{ const m0 = Tage.moebel; Tage.moebel = function (h, art, i) { return h === 'tower' && art === 'bed' ? (this.turm || [])[i] : m0.call(this, h, art, i); };
  const p0 = Tage.platz; Tage.platz = function (s, h, k) { const m = /^bett:tower\.(\d)$/.exec(s); if (m) { const f = this.turm[+m[1]]; return ['tower', f[1], f[2], 'sleep', f[3]]; } return p0.call(this, s, h, k); };
  const b0 = World.bauStadt; World.bauStadt = () => { b0(); Tage.bauen(); }; const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p && G.npc) Tage.tick(dt); }; const i0 = Content.install; Content.install = () => { i0(); Tage.einrichten(); };
  /* Was über die Haltung hinausgeht, hängt am Platz: tun, trägt, Rundgang */
  const s0 = G.settle; G.settle = force => { s0(force); for (const k in G.npc) { const a = G.npc[k], s = a.spot, r = a.slot; if (!s || s.r === r) continue; s.r = r; s.tun = r[7] || 0; s.last = r[8] || 0; s.rund = r[9] || 0; s.ri = 0; if (s.act === 'sleep' && r[1] === 'tower' && s.y !== null) { s.y += .16; if (force) a.y = s.y; } } };
  /* Wege im Haus: Das Raster ist zu grob für Stuben. Wer im Haus aufsteht, geht erst zur Tür, dann hinaus; wer hinein will, durch die Tür ans Ziel. So läuft niemand mehr durch die Wand. Steht der Anfang oder das Ziel in einem Möbel, gilt der nächste freie Fleck im selben Raum */
  const w0 = World.path, zu = (x, z) => World.nav[Math.floor(z + 256) * 512 + Math.floor(x + 256)], frei = (x, z) => { if (!zu(x, z)) return null; const y = World.ground(x, z, World.height(x, z) + .6) + 1.45, L = []; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = Math.floor(x) + .5 + i, Z = Math.floor(z) + .5 + j; if (!zu(X, Z)) L.push([Math.hypot(X - x, Z - z), X, Z]); } L.sort((a, b) => a[0] - b[0]); for (const [d, X, Z] of L) { let ok = 1; for (let t = .15; t <= d && ok; t += .25) if (World.inside(x + (X - x) * t / d, y, z + (Z - z) * t / d, .05)) ok = 0; if (ok) return [X, Z]; } return null; };
  Tage.tuerIn = (x, z) => { const T = P.tower; for (const q of World.beds) if (q.t2 && Math.abs(q.mx - x) < 1 && Math.abs(q.mz - z) < 1) return q.t2; if (Math.hypot(x - T[0], z - T[1]) < 6.2) return [[T[0] + 1.1, T[1] + 4.9], [T[0] + 1.8, T[1] + 7.9]]; for (const k in World.houses) { const o = World.houses[k]; if (!o.w || Math.abs(o.x - x) > 9 || Math.abs(o.z - z) > 9) continue; const c = Math.cos(o.ry), s = Math.sin(o.ry), u = c * (x - o.x) - s * (z - o.z), v = s * (x - o.x) + c * (z - o.z); if (Math.abs(u) < o.w / 2 && Math.abs(v) < o.d / 2) return o.t2 || (o.t2 = [toW(o, o.dx || 0, o.d / 2 - .8), toW(o, o.dx || 0, o.d / 2 + 1.1), o]); } return null; };
  const weg = (x0, z0, x1, z1, max) => { const a = frei(x0, z0), b = frei(x1, z1); return w0(a ? a[0] : x0, a ? a[1] : z0, b ? b[0] : x1, b ? b[1] : z1, max); };
  World.path = (x0, z0, x1, z1, max) => {
    if (z0 > 3790 || x0 > 256) return w0(x0, z0, x1, z1, max); const A = Tage.tuerIn(x0, z0), B = Tage.tuerIn(x1, z1), g = (p, q) => weg(p[0], p[1], q[0], q[1], 500) || [p, q]; if (!A && !B) return weg(x0, z0, x1, z1, max); if (A && B && A[0][0] === B[0][0] && A[0][1] === B[0][1]) return g([x0, z0], [x1, z1]);
    const m = weg(...(A ? A[1] : [x0, z0]), ...(B ? B[1] : [x1, z1]), max); if (!m) return null; return [...(A ? [...g([x0, z0], A[0]), A[0], A[1]] : []), ...m, ...(B ? [B[1], B[0], ...g(B[0], [x1, z1])] : [])];
  };
}
