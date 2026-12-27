'use strict';
/* Spielstände: zehn Plätze von Hand, wie früher. Nichts speichert von selbst, nichts wird ohne Frage überschrieben.
   Jeder Stand trägt ein kleines Bild, den Ort, Tag, Stufe und die Uhrzeit. Er wird erst neben den alten geschrieben und zurückgelesen, dann ersetzt er ihn. Eine zweite Kopie liegt in der Datenbank des Geräts.
   »pause« ist kein Spielstand: Das iPhone beendet Web-Apps im Hintergrund gern. Dann weiß das Spiel, wo es stand. Mit dem nächsten Speichern, Laden oder Tod ist das vergessen.
   Alle früheren Aufrufe von G.save() ohne Platz tun nichts mehr. Lädt nach ziel.js und vor ui.js. */
const Stand = {
  N: 10, zweit: {}, seit: 0, bildAn: 0,
  platz: i => i ? 'hand' + (i + 1) : 'hand', plaetze() { return Array.from({ length: this.N }, (_, i) => this.platz(i)); },
  holen(k) { let a = null; try { a = JSON.parse(localStorage.getItem(KEY + '.' + k)); } catch (e) { } const b = this.zweit[k]; if (b && (!a || b.when > a.when + 1500)) a = b; return a && a.v === 1 ? a : null; },
  liste() { return this.plaetze().map(k => [k, this.holen(k)]); },
  juengster() { return this.liste().filter(q => q[1]).sort((a, b) => b[1].when - a[1].when)[0] || null; },
  /* Speichern geht überall, nur nicht im Kampf, im Fallen und nicht als Toter */
  geht() { const p = G.p; return !p || p.hp <= 0 ? 'Jetzt nicht' : G.fight ? 'Nicht im Kampf' : p.air ? 'Nicht im Sprung' : ''; },
  schreib(k, s) { const q = KEY + '.' + k, j = JSON.stringify(s); let ok = false; const setz = () => { localStorage.setItem(q + '.neu', j); if (localStorage.getItem(q + '.neu') !== j) throw new Error('anders'); localStorage.setItem(q, j); localStorage.removeItem(q + '.neu'); return true; }; try { ok = setz(); } catch (e) { try { localStorage.removeItem(q + '.neu'); localStorage.removeItem(KEY + '.auto'); localStorage.setItem(q, j); ok = true; } catch (e2) { } } this.zweit[k] = s; this.kopie(k, j); if (k === 'hand' && G.cloudSave) G.cloudSave(k, s); return ok; },
  weg(k) { try { localStorage.removeItem(KEY + '.' + k); } catch (e) { } delete this.zweit[k]; this.auf().then(d => d.transaction('stand', 'readwrite').objectStore('stand').delete(k)).catch(() => { }); },
  auf() { return this.dbp || (this.dbp = new Promise((ok, no) => { const r = indexedDB.open('hades', 1); r.onupgradeneeded = () => r.result.createObjectStore('stand'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  async kopie(k, j) { try { const d = await this.auf(); d.transaction('stand', 'readwrite').objectStore('stand').put(j, k); this.fest = 1; } catch (e) { } },
  /* beim Start: zweite Kopien lesen und den alten Autosave einmalig als Spielstand übernehmen */
  async hol() { try { const d = await this.auf(); await new Promise(ok => { const r = d.transaction('stand').objectStore('stand').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); try { const s = JSON.parse(c.value); if (s && s.v === 1) this.zweit[c.key] = s; } catch (e) { } c.continue(); }; r.onerror = () => ok(); }); } catch (e) { } this.uebernimm(); },
  uebernimm() { const a = this.holen('auto'); if (!a) return; const L = this.liste(), j = L.filter(q => q[1]).sort((x, y) => y[1].when - x[1].when)[0]; if (!j || j[1].when < a.when - 1500) { const frei = L.find(q => !q[1]) || L[L.length - 1]; a.alt = 1; if (!this.schreib(frei[0], a)) return; } try { localStorage.removeItem(KEY + '.auto'); } catch (e) { } this.weg('auto'); },
  /* Wo ist der Held gerade? */
  wo() { const z = G.zone; if (z !== 'world') return DUN[z] ? DUN[z].name || DUN[z].n : 'Unterwegs'; const p = G.p; let b = null, d = 30; for (const l of World.lamps) { const q = Math.hypot(l.x - p.x, l.z - p.z); if (q < d && l.name) { d = q; b = l.name; } } if (b) return b; try { return String(G.ort && G.ort() || gebiet(p.x, p.z)[0]); } catch (e) { return 'Das Tal'; } },
  /* kleines Bild vom letzten gezeichneten Bild der Welt */
  knips() { try { const c = document.createElement('canvas'), q = $('gl'), W = 176, H = 99, v = q.width / q.height, sw = v > W / H ? q.height * W / H : q.width, sh = sw * H / W; c.width = W; c.height = H; draw(0); c.getContext('2d').drawImage(q, (q.width - sw) / 2, (q.height - sh) / 2, sw, sh, 0, 0, W, H); return c.toDataURL('image/jpeg', .62); } catch (e) { return ''; } },
  speichern(k) { const f = this.geht(); if (f) return f; const s = G.pack(); s.ort = this.wo(); s.bild = this.knips(); s.ges = Math.round((G.flag.ges || 0)); if (!this.schreib(k, s)) return 'Speichern ging nicht. Der Speicher des Geräts ist voll.'; this.seit = 0; this.erinnert = 0; this.weg('pause'); this.zeige(); return ''; },
  /* Spielstand als Text: zum Aufheben in den Notizen oder für ein anderes Gerät */
  code(k) { const s = k ? this.holen(k) : G.pack(); if (!s) return ''; const o = { ...s }; delete o.bild; return 'TG1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); },
  /* und zurück: legt ihn auf einen freien Platz. Gibt [Platz, Fehler] */
  ausCode(t) { const s = G.unpack(String(t || '')); if (!s) return [0, 'Das ist kein gültiger Code. Kopiere ihn noch einmal vollständig.']; const f = this.liste().find(q => !q[1]); if (!f) return [0, 'Alle Plätze sind belegt. Lösche erst einen Spielstand.']; s.when = Date.now(); return this.schreib(f[0], s) ? [f[0], ''] : [0, 'Der Speicher des Geräts ist voll.']; },
  laden(k) { const s = this.holen(k); if (!s) return false; this.weg('pause'); this.seit = 0; G.restore(s); return true; },
  /* die App geht in den Hintergrund: merken, wo er steht */
  pause() { if (!G.p || G.p.hp <= 0 || G.mode === 'title' || G.mode === 'dead') return; const s = G.pack(); s.pause = 1; s.ort = this.wo(); this.schreib('pause', s); },
  fortsetzen() { const p = this.holen('pause'), j = this.juengster(); if (p && (!j || p.when > j[1].when)) return ['pause', p]; return j; },
  zeige() { const e = $('mzs'); if (!e) return; e.className = ''; void e.offsetWidth; e.className = 'mzan'; },
  /* Wer lange nicht gespeichert hat, wird einmal erinnert, und nur in einem ruhigen Augenblick */
  tick(dt) { if (G.mode !== 'play') return; G.flag.ges = (G.flag.ges || 0) + dt; this.seit += dt; if (this.seit > 1200 && this.seit - (this.erinnert || 0) > 900 && !G.fight && !G.near) { this.erinnert = this.seit; UI.toast(`Du hast seit ${Math.round(this.seit / 60)} Minuten nicht gespeichert`); } },
  /* Entscheidung, die eine spätere Reise anders treffen kann: Jemand merkt es */
  tat(id, wert) { G.flag['tat_' + id] = wert; let T = {}; try { T = JSON.parse(localStorage.getItem('totengelaeut.taten')) || {}; } catch (e) { } const q = T[id], anders = q !== undefined && q !== wert; if (anders) G.anders = 5; T[id] = wert; try { localStorage.setItem('totengelaeut.taten', JSON.stringify(T)); } catch (e) { } return anders; },
  start() { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { } return this.hol(); }
};
G.save = slot => slot && slot !== 'auto' ? !Stand.speichern(slot) : true;
G.read = slot => Stand.holen(slot);
{ const t0 = Content.tick; Content.tick = dt => { t0(dt); if (!G.p) return; Stand.tick(dt); if (G.anders > 0 && G.mode === 'play' && !G.fight && (G.anders -= dt) <= 0) { G.anders = 0; UI.toast('Dicht hinter dir: »Diesmal also so.«'); VO.say('stehender', null, 'Diesmal also so.', null, .9); G.shake = .08; } }; }
{ const d0 = window.die; window.die = (t, src) => { d0(t, src); if (t.isP && t.hp <= 0) Stand.weg('pause'); }; }
