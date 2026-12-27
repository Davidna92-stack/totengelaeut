'use strict';
/* Netz: holt Dateien und gibt nicht gleich auf. Auf dem Handy reißen Downloads ab, etwa beim Wechsel der App oder kurz nach einer neuen Fassung.
   Dann wird es mit wachsendem Abstand noch einmal versucht, statt auf schlechten Ersatz auszuweichen. Lädt als Erstes. */
const NETZ = {
  fehler: 0, lief: 0, warte: ms => new Promise(r => setTimeout(r, ms)),
  /* u Adresse, art: arrayBuffer, blob oder json, n Versuche, zeit Millisekunden je Versuch */
  async hol(u, art = 'arrayBuffer', n = 7, zeit = 40000) {
    let f; for (let i = 0; i < n; i++) {
      const ab = typeof AbortController === 'function' ? new AbortController() : null, uhr = setTimeout(() => { if (ab) ab.abort(); }, zeit);
      try { const r = await fetch(u + (i ? (u.includes('?') ? '&' : '?') + 'n=' + i : ''), ab ? { signal: ab.signal } : {}); if (!r.ok) throw Object.assign(Error(r.status + ' ' + u), { weg: r.status === 404 }); const d = await r[art](); clearTimeout(uhr); this.lief++; return d; }
      catch (e) { clearTimeout(uhr); f = e; this.fehler++; if (e.weg && i > 0) break; }
      if (i < n - 1) await this.warte(Math.min(12000, 450 * 2 ** i) * (.8 + Math.random() * .4));
    }
    throw f;
  },
};
