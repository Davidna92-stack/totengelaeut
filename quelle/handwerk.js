'use strict';
/* handwerk: Jeder schlägt mit dem Werkzeug seines Berufs (Logik-GDD 7; Davids Fund: Der Metzger schlägt auf einen Amboss). HW steht in game.js, hier kommen die übrigen Handwerke dazu.
   hackt: Metzger mit Hackbeil am Klotz, die linke Hand hält das Fleisch. nagelt: Hammer auf Holz, ohne Funken. blaest: Glasbläser mit der Pfeife vor dem Mund, am Ende hängt die Glut. Lädt nach game.js und haltung.js. */
{
  const wer = a => a && a.k ? [...a.k].reduce((n, c) => n + c.charCodeAt(0), 0) % 7 * .31 : 0;
  Object.assign(HW, {
    hackt: { tool: 'hw_beil', klang: () => ['hitbone', .42], fun: [7, [.24, .010, .008], .8], blut: 1, h: .78 },
    nagelt: { tool: 'w_hammer', klang: () => ['thud', .5], fun: [3, [.42, .32, .20], 1.1], h: .95 },
    blaest: { tool: 0 }
  });
  POSE.hackt = (T, t) => { POSE.idle(T, t); const k = (t * 1.1) % 1, s = k < .52 ? smooth(.04, .52, k) : 1 - smooth(.56, .70, k), n = smooth(.70, .74, k) * (1 - smooth(.74, .95, k)); T[J.sx] = .30 - s * .10 + n * .05; T[J.sy] = -.12 + s * .16; T[J.ax] = -.92 - s * 1.35; T[J.ae] = -.78 - s * .72; T[J.az] = .10 + s * .10; T[J.wx] = 1.5; T[J.lx] = -.86; T[J.le] = -.46; T[J.ly] = -.30; T[J.lz] = .04; T[J.gx] = -.22; T[J.bx] = .20; T[J.gk] = .16; T[J.hx] = .34 - s * .06; T[J.y] = -.02; };
  POSE.nagelt = POSE.hammer;
  /* Pfeife mit beiden Händen vor dem Mund; er bläst, setzt ab, dreht */
  POSE.blaest = (T, t) => { POSE.idle(T, t); const u = (t % 6.5) / 6.5, b = smooth(0, .12, u) * (1 - smooth(.62, .74, u)), d = Math.sin(t * 5) * .05 * b; T[J.sx] = .10 + b * .10; T[J.hx] = .10 + b * .14; T[J.ax] = -1.42 + (1 - b) * .34; T[J.ae] = -1.62 + (1 - b) * .20; T[J.ay] = .42 + d; T[J.lx] = -1.10 + (1 - b) * .30; T[J.le] = -.70; T[J.ly] = -.40 - d; T[J.gx] = -.12; T[J.bx] = .14; T[J.y] = -.012; };
  const m0 = Content.meshes; Content.meshes = () => {
    m0(); let b = new MB(); /* Hackbeil: breites Blatt, Griff in der Hand */ b.mat(MAT.wood, 0x4a3222).box(0, -.07, 0, .026, .15, .034); b.mat(MAT.metal, 0x8e8a84).box(0, .10, .035, .006, .19, .115); b.mat(MAT.metal, 0xc9c4ba).box(0, .10, .094, .0025, .19, .008); b.mat(MAT.plain, 0x3a0a08).box(.0034, .12, .070, .0008, .13, .046).box(-.0034, .08, .076, .0008, .10, .034); Mesh.hw_beil = b.build();
    b = new MB(); /* Glasmacherpfeife: eisernes Rohr, vorn der glühende Tropfen; Ursprung am Mund, zeigt nach −y und +z */ b.mat(MAT.metal, 0x5a544c).beam(0, 0, 0, 0, -.62, .74, .018, .018); b.mat(MAT.wood, 0x5a3f28).beam(0, -.12, .143, 0, -.24, .286, .030, .030); b.mat(MAT.glow, [1, .46, .14]).push().at(0, -.665, .795).ball(.062, 12, 9, 1, 1.15, 1).pop(); Mesh.hw_pfeife = b.build();
  };
  /* die Pfeife hängt am Kopf, nicht an der Hand: So bleibt das Mundstück am Mund */
  const z0 = Content.zeichnen; Content.zeichnen = () => { z0(); const c = G.cam; for (const a of G.nah) { if (a.act !== 'blaest' || !a.M || a.zone !== G.zone || Math.hypot(a.x - c.x, a.z - c.z) > 30) continue; const m = A.id(); A.copy(m, a.M[3]); A.tr(m, 0, .055, .118); GLX.put(Mesh.hw_pfeife, m, 1, 1, 1); } };
  void wer;
}
