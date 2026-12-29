'use strict';
/* Gestrichene Aufträge. Niemand bietet sie mehr an, kein Zeichen, kein Eintrag unter »Angebote«. Wer einen davon in einem alten Spielstand schon hat, spielt ihn ganz normal zu Ende.
   Bosse, Funde und Truhen bleiben in der Welt. Muss als Letztes laden, nach auftrag.js.
   LISTE: Kürzel → frage: diese Fragen stellt David nicht mehr [Person, Thema]. still: Wer den Fund trotzdem bringt, bekommt Dank und Lohn, aber ohne Auftrag und Erfahrung [Person, Thema, Ding].
   boss: dieser Auftragsgegner (QSPAWN) steht jetzt immer da. nur: gilt nur, solange das stimmt. Zurückholen: Zeile löschen. */
const Streichen = {
  LISTE: {
    pfeilq: { frage: [['till', 'fed']] },                                                                                     /* sechs Rotkappen für vierzig Pfeile */
    bruno: {},                                                                                                                /* die Wette am Kamin bleibt, sie ist nur kein Auftrag mehr */
    wurm: { frage: [['veikko', 'wurm']], still: [['veikko', 'wurm2', 'glasauge']], boss: ['wurm'] },                          /* wo sein Auge liegt, sagt Veikko schon bei der Begrüßung */
    kern: { frage: [['thyra', 'was']], still: [['thyra', 'kern', 'glutkern']] },                                              /* zu Brock schickt Thure David ohnehin, im »Fährlohn« */
    bestien: { frage: [['baldur', 'was']] },                                                                                  /* Trophäen nimmt Baldur weiter, samt Gold und Lernpunkten */
    grube: { nur: () => !F('anf') || !!F('anf_ende') },                                                                       /* die Kampfgrube der Rotte, hieß im Tagebuch falsch »Nummer zwölf«. Der alte Spielanfang darf das Kürzel behalten */
    stollenq: { nur: () => typeof HOCHLAND_ZU !== 'undefined' && !!HOCHLAND_ZU }                                               /* kommt von selbst zurück, sobald das Hochland offen ist */
  },
  /* Ihre Erfahrung, verteilt auf gute Aufträge derselben Gegend und Stufe. G.done zählt sie dazu */
  ZUSCHLAG: {
    faust: 90, schatz: 90, schmuggel: 90,                                                /* Karrow, Stufe 3: aus pfeilq 160 und bruno 110 */
    elster: 220, riese: 370, wurzelq: 450,                                               /* Südmark, Stufe 10 und 11: aus wurm 640, dazu 400 aus bestien */
    kopf: 300, muehle: 250, hirsch: 250, moos: 150, grabn: 150,                          /* Südmark und Jagd, Stufe 8 bis 10: 1100 aus bestien */
    eiq: 300, haus: 300, testament: 250, salzq: 250,                                     /* Süden und Brackhafen, Stufe 13 bis 15: aus kern 1100 */
    licht: 170, kater: 170, zoll: 160                                                    /* Brackhafen, Stufe 14 und 15: aus grube 500 */
  },
  weg(id) { const e = Object.prototype.hasOwnProperty.call(this.LISTE, id) && this.LISTE[id]; return !!e && (!e.nur || !!e.nur()); },
  /* gestrichen und auch in diesem Spielstand nie angenommen */
  aus(id) { return this.weg(id) && !G.quests[id]; },
  an() {
    const thema = (k, id) => ((NPC[k] || {}).top || []).find(t => t.id === id);
    for (const q in this.LISTE) {
      const e = this.LISTE[q];
      for (const [k, id] of e.frage || []) { const t = thema(k, id); if (!t) { console.warn('Streichen: Frage fehlt', q, k, id); continue; } const c = t.c; t.c = () => !this.weg(q) && (!c || !!c()); }
      for (const [k, id, ding] of e.still || []) { const t = thema(k, id); if (!t) { console.warn('Streichen: Übergabe fehlt', q, k, id); continue; } const c = t.c; t.c = () => !c || !!c() || this.aus(q) && has(ding); }
      for (const id of e.boss || []) for (const s of QSPAWN) if (s[0] === id) { const c = s[7]; s[7] = () => this.weg(q) || c(); }
      /* Questbuch: Unter »Angebote« steht, wessen Auftraggeber man kennt. Für Gestrichenes gibt es keinen, außer der Auftrag läuft noch */
      if (QI[q]) { const wer = QI[q][3]; Object.defineProperty(QI[q], 3, { configurable: true, enumerable: true, get: () => this.aus(q) ? null : wer }); }
    }
  }
};
{ const i0 = Content.install; Content.install = () => { i0(); Streichen.an(); }; }
{ const b0 = Zeichen.bauen; Zeichen.bauen = function () { b0.call(this); for (const [k, L] of [...this.K]) { const N = L.map(([t, Q]) => [t, Q.filter(q => !Streichen.weg(q))]).filter(([, Q]) => Q.length); if (N.length) this.K.set(k, N); else this.K.delete(k); } }; }
{ const q0 = G.quest; G.quest = function (id, ...r) { if (Streichen.aus(id)) return; return q0.call(this, id, ...r); }; }
{ const d0 = G.done; G.done = function (id, txt, xp) {
  /* die Kampfgrube fasst ihren Eintrag gleich danach noch einmal an: unsichtbar hinlegen, er wird weder gezeigt noch gespeichert */
  if (Streichen.aus(id)) { if (id === 'grube') Object.defineProperty(G.quests, id, { value: { log: [], done: 1, d: G.day }, configurable: true, writable: true, enumerable: false }); return; }
  return d0.call(this, id, txt, (xp || 0) + (Streichen.ZUSCHLAG[id] || 0)); }; }
