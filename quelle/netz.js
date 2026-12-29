'use strict';
/* Netz: holt Dateien und gibt nicht gleich auf. Auf dem Handy reißen Downloads ab, etwa beim Wechsel der App oder kurz nach einer neuen Fassung.
   Dann wird es mit wachsendem Abstand noch einmal versucht, statt auf schlechten Ersatz auszuweichen. Lädt als Erstes. */
/* Zweite Seite: GitHub erlaubt je Seite 1 GB. Köpfe und neue Stimmen liegen deshalb auf ../hades-ton/ (gleiche Adresse, also auch im Vorrat des Geräts). Fehlt dort etwas, wird der alte Platz gefragt. [Anfang des Pfads, Ort drüben] */
const LAGER = [['texturen/r_kr', '../hades-ton/t/r_kr']];
const NETZ = {
  fehler: 0, lief: 0, warte: ms => new Promise(r => setTimeout(r, ms)),
  /* u Adresse, art: arrayBuffer, blob oder json, n Versuche, zeit Millisekunden je Versuch */
  async hol(u, art = 'arrayBuffer', n = 7, zeit = 40000) {
    let f, U = u; { const w = LAGER.find(q => u.startsWith(q[0])); if (w) U = w[1] + u.slice(w[0].length); } for (let i = 0; i < n; i++) {
      const ab = typeof AbortController === 'function' ? new AbortController() : null, uhr = setTimeout(() => { if (ab) ab.abort(); }, zeit);
      try { const r = await fetch(U + (i ? (U.includes('?') ? '&' : '?') + 'n=' + i : ''), ab ? { signal: ab.signal } : {}); if (!r.ok) throw Object.assign(Error(r.status + ' ' + U), { weg: r.status === 404 }); const d = await r[art](); clearTimeout(uhr); this.lief++; return d; }
      catch (e) { clearTimeout(uhr); f = e; if (e.weg && U !== u) { U = u; continue; } this.fehler++; if (e.weg && i > 0) break; }
      if (i < n - 1) await this.warte(Math.min(12000, 450 * 2 ** i) * (.8 + Math.random() * .4));
    }
    throw f;
  },
};
