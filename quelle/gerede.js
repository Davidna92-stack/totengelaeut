'use strict';
/* Gerede: Wer zusammensteht, redet miteinander, und David hört mit. Kurze Gespräche zu zweit, je nach Ort, Wetter, Stunde und danach, was David getan hat.
   Eintrag: [erster, zweiter, [Sätze abwechselnd], Bedingung]. Bedingung: 'regen', 'nacht', 'tag' oder eine Prüfung. Es redet immer nur einer; wer weggeht, hört das Ende nicht. Lädt nach tage.js. */
const Gerede = {
  an: null, pause: 8, uhr: 0,
  L: [
    /* ---------- Karrow ---------- */
    ['till', 'buerg3', ['Wenn Marga »Till« ruft, stehen wir beide auf.', 'Deshalb bleibe ich sitzen. Dann bekomme ich dein Bier und du meine Rechnung.', 'Ich habe mich schon gewundert.']],
    ['c3', 'hildger', ['Meister, was ist, wenn der Hammer mich nicht mag?', 'Dann merkst du es am Daumen.', '… Er mag mich nicht.']],
    ['valentin', 'marten', ['Ich schreibe gerade über dich, Marten.', 'Was denn?', 'Dass du mittags eine Stunde nichts tust.', 'Das ist mein Beruf. Schreib es groß.']],
    ['isolde', 'hedda', ['Wie viele Diebe hast du diese Woche gefasst, Helge?', 'Einen. Es war ein Huhn.', 'Und?', 'Es schweigt.']],
    ['gesa', 'falko', ['Dein Mantel hat mehr Löcher als deine Lieder, Falko.', 'Durch die Löcher kommt die Stimmung herein.', 'Durch die Löcher kommt der Winter herein.']],
    ['nessa', 'frieda', ['Neben dir sitzt ja immer noch keiner, Frieda.', 'Er kommt gleich.', 'Das sagst du seit dem Herbst.', 'Dann ist er ja fast da.']],
    ['buerg2', 'irmel', ['Irmel, wem gehört das Hemd mit den drei Löchern?', 'Dem Vorbesitzer.', 'Und wo ist der?', 'Den hat Ambros. Ich habe nur das Hemd.']],
    ['kunz', 'c1', ['Du fährst also keine Särge mehr, Gisbert?', 'Im letzten hat es geklopft.', 'Vielleicht war das nur das Holz.', 'Das Holz kannte meinen Namen.'], 'nacht'],
    ['buerg1', 'hildger', ['Ein Seil ist wie eine Ehe, Hildger. Es hält, solange keiner daran zieht.', 'Was?', 'Ich habe Prost gesagt!', 'Ach so. Prost.']],
    ['quendel', 'nessa', ['Trink das, Nessa. Es hilft gegen die Blindheit.', 'Und wenn es nicht hilft?', 'Dann siehst du wenigstens nicht, was es kostet.']],
    ['rolf', 'wache3', ['Was ist das für eine Suppe, Dietz?', 'Marga sagt, man soll nicht fragen.', 'Und? Hast du gefragt?', 'Ja. Ich esse heute nichts.']],
    ['ruben', 'dagna', ['Ruhig heute, Dankmar?', 'Zu ruhig. Sogar die Frösche haben aufgehört.', 'Seit wann denn?', 'Seit draußen jemand ans Tor geklopft hat. Von unten.'], 'nacht'],
    ['c2', 'kaethe', ['Dein Mann ist doch auch tot, Käthe.', 'Am Montag habe ich ihn begraben. Am Mittwoch hat er Brot gekauft.', 'Meiner schreibt nicht einmal.', 'Sei froh, Almut.'], () => !F('zw_heim')],
    ['jobst', 'valentin', ['Schreib auf: Das Tal ist heute vier Schritte schmaler.', 'Gestern waren es drei.', 'Genau das sollst du aufschreiben!', 'Ich schreibe auf, dass du zählst.']],
    ['yrsa', 'bruno', ['Auf deinen Kopf sind zehn Gold ausgesetzt, Bruno.', 'Von wem?', 'Von Marga. Du sollst den Stuhl ersetzen.']],
    ['tjark', 'marga', ['Marga, die Suppe bewegt sich.', 'Dann rühr um.', 'Ich habe umgerührt. Jetzt sieht sie mich an.']],
    ['corvin', 'marga', ['Frau Wirtin, einen Wacholder für jeden, der hustet!', 'Hier hustet keiner, Doktor.', 'Noch nicht. Ich kann warten.'], () => !F('gi_sieg')],
    ['kaethe', 'emmeram', ['Betet Ihr auch für andere, Emmeram?', 'Für wen denn?', 'Für einen Toten, der bei mir Brot kauft.', 'Dann bete ich lieber für Euch.'], () => !F('zw_heim')],
    ['c3', 'falko', ['Schreibst du mir ein Lied, Falko?', 'Was hast du denn erlebt?', 'Ich habe heute einen Eimer getragen.', 'Das wird eine Ballade.']],
    ['kilian2', 'gesa', ['Darf ich den Ring einmal anfassen?', 'Mit den Augen, Kilian.', 'Die Augen fassen an, und die Finger sehen zu. Versprochen.']],
    ['hedda', 'rolf', ['Hat heute jemand etwas Verdächtiges getan, Rolf?', 'Einer hat Danke gesagt.', 'Wohin ist er gegangen?']],
    /* Wetter, Nacht und Taten */
    ['valentin', 'marten', ['Es regnet, Marten.', 'Ich weiß. Eine Abgabe auf Regen gibt es noch nicht.', 'Noch nicht. Das schreibe ich auf.'], 'regen'],
    ['irmel', 'buerg2', ['Jetzt regnet es mir in die saubere Wäsche.', 'Dann ist sie doppelt sauber.', 'Du hast nicht gesehen, was hier vom Himmel fällt.'], 'regen'],
    ['wache3', 'ruben', ['Hörst du das?', 'Nein.', 'Eben. Vorhin war da noch eine Grille.'], 'nacht'],
    ['tjark', 'kunz', ['Hast du gehört? Der Bote hat Lutz aus dem Käfig geholt.', 'Welchen Lutz?', 'Den, den keiner vermisst hat.', 'Ach, den. War der weg?'], () => F('lutz_frei')],
    ['ansel', 'gesa', ['Zähl deine Ringe, Gesa. Der Bote geht um.', 'Ich zähle sie, seit er mich angelächelt hat.'], () => G.crime > 0],
    ['buerg2', 'buerg1', ['Hast du gehört, was der Bote da draußen erschlagen hat?', 'Alle reden davon. Gesehen hat es keiner.', 'Dann war es groß.'], () => F('ruhm') && G.day - F('ruhm') < 3],
    ['isolde', 'osk', ['Was taugt der Bote, Osk?', 'Er fällt gut. Und er steht wieder auf.', 'Dann behalten wir ihn.'], () => G.p.guild === 'wacht'],
    ['isolde', 'osk', ['Was hältst du von dem Boten, Osk?', 'Er hält sein Schwert wie einen Suppenlöffel.', 'Ich habe Leute mit einem Löffel sterben sehen.', 'Eben, Hauptmann. Andere Leute.'], () => G.p.guild !== 'wacht'],
    /* ---------- Höfe, Wald und See ---------- */
    ['berta', 'joss', ['Joss, wer hat den Speck gegessen?', 'Die Ratten.', 'Mit einem Messer?', 'Das sind die gefährlichen.']],
    ['lisbeth', 'veit', ['Wie viele Schafe hast du heute, Veit?', 'Zwanzig.', 'Gestern waren es neunzehn.', 'Ich weiß. Ich traue mich nicht nachzusehen, welches neu ist.']],
    ['veit', 'joss', ['Fehlt dir Pim, Joss?', 'Er schuldet mir noch zwei Kupferstücke.', 'Das war nicht meine Frage.', 'Doch. Ich sehe jeden Abend nach, ob sie auf der Schwelle liegen.'], () => !F('joss_pim') && !F('rt_grab') && !F('rt_brand')],
    ['berta', 'veit', ['Warum stehen die Schafe alle in einer Ecke?', 'Sie mögen die andere nicht mehr.', 'Seit wann?', 'Seit dort nachts einer steht und auch keiner von uns ist.']],
    ['joss', 'berta', ['Berta, es regnet in die Scheune.', 'Dann stell einen Eimer hin.', 'Der Eimer ist voll.', 'Dann trink aus und stell ihn wieder hin.'], 'regen'],
    ['grete', 'ulf', ['Der Zaun steht schief, Ulf.', 'Nein. Der Hof steht schief.', 'Seit wann denn?', 'Seit der Grenzstein läuft.']],
    ['rasmus', 'bolle', ['Bolle, was habe ich über den Meiler gesagt?', 'Nicht anfassen.', 'Und was machst du da?', 'Ich zeige ihm, dass ich es verstanden habe.']],
    /* ---------- Moor und Kloster ---------- */
    ['tilda', 'korm', ['Der Neue fragt zu viel, Korm.', 'Dann lebt er noch.', 'Und wenn er aufhört zu fragen?', 'Dann holst du einen anderen Neuen.']],
    ['ragna', 'brock', ['Du gehst nachts wieder hinaus, Brock.', 'Nur bis zur Tür.', 'Und wer stand dann im Torf, in deinen Stiefeln?', '… Deshalb bleibe ich ja drin.']],
    ['swantje', 'pitter', ['Pitter, sag doch auch einmal etwas.', 'Mhm.', 'Siehst du. Das war doch schön.']],
    ['ilse', 'albin', ['Albin, wo ist die dritte Lampe?', 'Welche dritte Lampe?', 'Gute Antwort. Merk sie dir für den Magister.']],
    ['orlin', 'fenn', ['Wie viele Neue stehen draußen, Fenn?', 'Keiner, Magister.', 'Es hat sich wohl herumgesprochen.', 'Dass wir Leute aufnehmen?', 'Dass du sie begrüßt.']],
    /* ---------- Aschfurt ---------- */
    ['lene', 'gernot', ['Herr Gernot, die Suppe wird kalt.', 'Die Suppe ist nicht am Zug.']],
    ['rupert', 'rufus', ['Sitzt du bequem, Rufus?', 'Es geht. Und dein Beil?', 'Ist scharf. Leider.', 'Dann haben wir beide einen schlechten Tag.'], () => !F('he_frei') && !fertig('henkerq')],
    ['ansgar', 'nils', ['Nils, was ist sieben mal acht?', 'Viel.', 'Genauer, bitte.', 'Zu viel für heute.']],
    ['konrad', 'mechthild', ['Wer war heute am Tor, Meinhard?', 'Einer, der seinen Namen nicht wusste.', 'Und was hast du aufgeschrieben?', 'Noch einer.']],
    ['veikko', 'jette', ['Jette, wer wohnt eigentlich in Zimmer drei?', 'Keiner.', 'Und für wen ist dann die Suppe da?', 'Für den, der morgens den leeren Teller vor die Tür stellt.'], 'nacht'],
    ['c7', 'hanne', ['Frau Hanne, die Mühle läuft wieder falsch herum.', 'Dann ist er fleißig.', 'Das Mehl schmeckt aber auch falsch herum.'], () => !F('mu_frei')],
    ['baldur', 'falk', ['Heute Nacht war einer am Lager, Falk. Groß, und mit Flügeln!', 'Das war mein Mantel an der Leine.', 'Er hat gefaucht!', 'Das warst du, Baldur. Du schnarchst.']],
    /* ---------- Brackhafen ---------- */
    ['leonore', 'kasimir', ['Du lachst, Kasimir.', 'Das ist der Schmerz.', 'Dann leide leiser. Der Notar schaut herüber.']],
    ['leonore', 'trine', ['Trine, hat jemand nach mir gefragt?', 'Der Notar und die Schneiderin. Beide wollen dasselbe.', 'Mir ihr Beileid aussprechen?', 'Euer Geld.']],
    ['selene', 'b11', ['Philibert, was hat eben geknallt?', 'Ein Gedanke.', 'Dann denk bitte draußen.']],
    ['isa', 'utz', ['Was kostet der kleine Dolch, Utz?', 'Kommt darauf an. Soll er drohen oder arbeiten?', 'Er soll meinen Vermieter beeindrucken.', 'Dann nimm den großen.']],
    ['c14', 'aurelio', ['Meister Aurelio, lehrt Ihr mich das Fechten?', 'Zeig mir deine Haltung.', 'So?', 'Bleib beim Zaubern, Junge. Da sieht man es nicht sofort.']],
    ['aurelio', 'kasimir', ['Ihr sitzt da wie einer, der etwas verbirgt.', 'Ich trage Trauer.', 'Unter der Trauer klirrt es.']],
    ['rabenau', 'b7', ['Haben Sie Admiral gesehen, Herr Ratsherr?', 'Gnädigste, das ist ein Kater.', 'Er hat mehr Fische verhaftet als Ihre ganze Hafenwache!']],
    ['doerte', 'b1', ['Auf deinem Zettel stehen drei Bier und ein Stuhl, Enno.', 'Den Stuhl habe ich nicht getrunken.', 'Du hast ihn geworfen.', 'Dann zahlt der, der ihn gefangen hat.']],
    ['mathis', 'b2', ['Wiebs, dein Netz hat ein Loch.', 'Das Loch war zuerst da. Ich habe nur das Netz darum gemacht.']],
    ['knud', 'c10', ['Warum fährst du nachts nicht mehr hinaus, Tammo?', 'Weil unter dem Boot einer mitrudert.', 'Dann bist du wenigstens schneller da.']],
    ['ekkehard', 'b3', ['Was ist in der Kiste, Henk?', 'Segeltuch.', 'Schwarzes?', 'Nachts ist jedes Segeltuch schwarz, Herr Zöllner.']],
    ['c12', 'wachb', ['Was bewachst du da, Ole?', 'Nichts. Weitergehen.', 'Für zwei Gold sehe ich es auch nicht.']],
    /* ---------- Freie Rotte ---------- */
    ['bodo', 'b10', ['Zweifinger, hau Bodo eine runter.', 'Warum denn?', 'Bodo denkt zu viel.', 'Das hat noch keiner über dich gesagt.']],
    ['gunnar', 'c13', ['Warum hinkst du, Brun?', 'Ich habe mit Bodo geübt.', 'Und wie geht es Bodo?', 'Er fragt, wann wir anfangen.']],
  ],
  saetze() { return this.L.flatMap(([a, b, l]) => l.map((s, i) => [i % 2 ? b : a, s])); },
  REIN: { idle: 1, fold: 1, guard: 1, talk: 1 },
  wach(a) { return a && !a.stumm && a.spot && a.zone === G.zone && a.arr && !a.foe && a.hp > 0 && !a.szene && !a.helfer && !a.angst && a.act !== 'sleep' && a.act !== 'knock' && a.act !== 'dead' && a.spot.act !== 'sleep' && G.talk !== a; },
  nah(a, b) { const d = dist2(a, b), s = a.spot, t = b.spot; return d < 4.6 || s.in && t.in && a.slot[1] === b.slot[1] && d < 8; },
  passt(c) { if (!c) return !(G.rain > .3) || Math.random() < .5; if (typeof c === 'function') { try { return !!c(); } catch (e) { return false; } } const n = G.time > 18.5 || G.time < 6; return c === 'regen' ? G.rain > .3 : c === 'nacht' ? n : c === 'tag' ? !n : true; },
  spricht: () => !!(typeof VO !== 'undefined' && (VO.cur || VO.src)),
  /* wer steht gerade beisammen und hat heute noch nichts gesagt? Bedingtes zuerst, dann was David noch nie gehört hat */
  waehle() {
    const p = G.p, S = G.flag.ger || (G.flag.ger = {}); let b = null, bw = -1; for (let i = 0; i < this.L.length; i++) { const [x, y, l, c] = this.L[i], a = G.npc[x], q = G.npc[y]; if (!a || !q || dist2(a, p) > 10.5 || Math.abs(a.y - p.y) > 3.5 || !this.wach(a) || !this.wach(q) || !this.nah(a, q)) continue; const id = x + '.' + y + '.' + l[0].length, z = S[id]; if (z && G.day - z < 2) continue; if (!this.passt(c)) continue; const w = (c ? 4 : 0) + (z ? 0 : 3) + Math.random() * 2; if (w > bw) { bw = w; b = { a, b: q, l, id }; } } return b;
  },
  beginne(r) { this.an = { ...r, i: 0, t: 0, warte: 0 }; G.flag.ger[r.id] = G.day; Content.rede = { a: r.a, b: r.b, l: [], i: 0, t: 1e9 }; for (const [x, y] of [[r.a, r.b], [r.b, r.a]]) { x.barkT = Math.max(x.barkT || 0, G.t + 40); x.klT = G.t + 12; const s = x.spot; if (this.REIN[s.act] && !s.tun || s.tun && s.act === 'idle') { s.yaw0 = s.yaw; s.yaw = Math.atan2(y.x - x.x, y.z - x.z); } x.rede = 1; } },
  ende(ruhe) { const r = this.an; if (!r) return; this.an = null; if (Content.rede && Content.rede.t > 1e8) Content.rede = null; Content.pause = Math.max(Content.pause || 0, 9); this.pause = ruhe ?? rnd(16, 34); for (const a of [r.a, r.b]) { a.rede = 0; if (G.talk !== a) a.speaking = 0; if (a.spot && a.spot.yaw0 !== undefined) { a.spot.yaw = a.spot.yaw0; delete a.spot.yaw0; } } },
  tick(dt) {
    if (Content.gespraeche.length) { for (const g of Content.gespraeche) this.L.push(g); Content.gespraeche.length = 0; }
    const p = G.p, r = this.an; if (r) {
      if (G.mode !== 'play' || G.fight || dist2(r.a, p) > 17 || !this.wach(r.a) || !this.wach(r.b)) return this.ende(6); r.t -= dt; r.warte -= dt; if (r.t > 0 || r.warte > 0 && this.spricht()) return; const s = r.l[r.i]; if (!s) return this.ende(); const w = r.i % 2 ? r.b : r.a, h = r.i % 2 ? r.a : r.b; w.speaking = 1; h.speaking = 0; G.say(w, s); r.t = 1.15 + s.length * .052; r.warte = r.t + 7; r.i++; return;
    }
    if (G.mode !== 'play' || G.fight || (this.pause -= dt) > 0) return; this.pause = 1.7; if (Content.rede || G.bark.length || this.spricht() || p.hp <= 0) return; const b = this.waehle(); if (b) this.beginne(b);
  },
};
{ const i0 = Content.install; Content.install = () => { i0(); const p0 = window.person;
    /* Während des Gesprächs: einander ansehen, wer spricht, bewegt die Hände */
    window.person = person = (a, dt) => { p0(a, dt); if (!a.rede || !Gerede.an || !a.arr || G.talk === a) return; const b = Gerede.an.a === a ? Gerede.an.b : Gerede.an.a, w = Math.atan2(b.x - a.x, b.z - a.z); if (a.act === 'sit' || a.act === 'ground' || a.act === 'work' || a.act === 'brew') { a.lookY = clamp(angDiff(a.yaw, w), -1.05, 1.05); } else if (Gerede.REIN[a.act]) { a.lookY = clamp(angDiff(a.yaw, w), -1, 1); a.act = 'talk'; } };
  }; const t0 = Content.tick; Content.tick = dt => { t0(dt); if (G.p && G.npc && G.mode !== 'title') Gerede.tick(dt); }; }
