# Hades

Ein 3D-Rollenspiel für Handy und Computer. Reine Webseite, kein Bauschritt nötig.

## Online stellen

GitHub Pages: Settings → Pages → »Deploy from a branch« → `main`, Ordner `/ (root)`. Die Adresse ist dann `https://<name>.github.io/totengelaeut/`.
Alternativ auf vercel.com das Repository importieren und ohne weitere Angaben auf »Deploy« tippen.

## Vollbild auf dem iPhone

Die neue Adresse in Safari öffnen, auf Teilen tippen, dann »Zum Home-Bildschirm«. »Als Web-App öffnen« eingeschaltet lassen.
Das Spiel startet danach über das Symbol ohne Browserleisten.

## Spielstand mitnehmen

Im alten Spiel: Menü → Spiel → »Spielstand mitnehmen« → Kopieren. Im neuen Spiel dort auf Einfügen tippen.
Auf dieser Seite liegt der Spielstand nur im Browser des Geräts.

## Stimmen

Künstlich erzeugt mit Supertonic 3 von Supertone (Modelllizenz OpenRAIL-M), danach in Tonhöhe, Klang und Raum bearbeitet. Es spricht kein echter Mensch.

## Musik

Alle Stücke sind gemeinfrei (CC0) und stammen von OpenGameArt: RandomMind (Exploration, Harvest Season, Bard's Tale, Old Tower Inn, King's Feast, Battle, Defeat, Lament for a Warrior's Soul), The Oracle (Frost in the Northern Winter), A_Thor (Mysterious Winds), Tsorthan Grove (Lamentation of the Frozen Wastes), Tozan (Medieval 5), Spring Spring (Within the abandoned castle, War theme), SubspaceAudio / Juhani Junkala (Horror Atmosphere), MintoDog (Great Labyrinth), Bobjt (Castle cellar), Umplix (Ambience of a fallen age, Cathedral), congusbongus (Ancient Caverns), christislord (Chant), Cethiel (Laments of the War), skrjablin (The Final Battle), cesisco (Fantasy Choir), nene (Fall of Nightmares), Emma_MA (Determined Pursuit), KiluaBoy (Through Fire Through Sea), Frenchyboy (Tragic Death), Zodik (Deep Choir). Schnitt, Lautstärke und Übergänge wurden angepasst.

## Geräusche

Gemeinfreie Aufnahmen (CC0) von OpenGameArt, geschnitten und gemischt. Einzelne Geräusche werden im Spiel berechnet.

## Oberflächen

Gemeinfreie Fotoscans (CC0) von Poly Haven (polyhaven.com), verkleinert und angepasst.

## Figuren

Davids Körper beruht auf MakeHuman (CC0). Sein Gesicht (`davidnetz.js`, `texturen/r_david_g1.webp`) ist mit Zustimmung des Spielers aus dessen eigenen Fotos errechnet; die Fotos selbst liegen nicht hier.

## Bewegungen

Aufgenommen von Menschen: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), entstanden mit Förderung der NSF (EIA-0196217), frei verwendbar; BVH-Fassung von Bruce Hahne. Für das Spiel gekürzt und umgerechnet.

## Aufbau
Das Spiel wird als eine einzige Datei ausgeliefert (`spiel-….js`, erzeugt aus dem Quelltext). So startet es vollständig oder gar nicht, nie mit fehlenden Teilen. Der lesbare Quelltext liegt in `quelle/`. Die einzelnen Dateien im Hauptordner gehören noch zu Fassung 19.1 und bleiben nur für Geräte liegen, die deren Seite im Vorrat haben.

## Weitere Quellen ab Fassung 19.3
- Rüstungen der drei Gilden und acht Ungeheuer (`texturen/r_*`, `texturen/ding_c1.webp`): nach Bildvorlagen, die der Spieler selbst mit einem Bildgenerator erstellt hat; keine Gesichter echter Menschen
- Waffenmodelle nach Fotos: Poly Haven, CC0 (antique_estoc, ornate_medieval_dagger, ornate_medieval_mace, ornate_war_hammer, wooden_handle_saber, machete, fish_knife, wooden_axe, wooden_axe_02, wooden_axe_03, picke_dirty_01), vereinfacht und umgeformt
- Stahl und Kettengeflecht: ambientCG, CC0 (Metal024, Chainmail004)
- Schriften Alegreya und Grenze Gotisch: SIL Open Font License 1.1, Lizenztexte in `schrift/`
- Bilder der Gegenstände: eigene Aufnahmen aus den Modellen des Spiels

## Neu ab Fassung 20.1
- Körper der Gegner (`texturen/r_*`: Wölfe, Keiler, Bären, Ratte, Echse, Rotkappen, Tote, Skelette, Räuber, Riesen), Bilder der Alltagsdinge (`texturen/ding_d1.webp`) und der Holzschnitt der Kapitel (`texturen/akt_boot1.webp`): nach Bildvorlagen, die der Spieler mit einem KI-Bildgenerator erstellt hat; keine echten Menschen
- Stimmen der Gegner und Klänge für Gegenstände und Welt (`klang/wesen1.mp3`, `klang/welt1.mp3`): geschichtet aus gemeinfreien Aufnahmen (CC0, OpenGameArt), künstlichen Kehllauten (Supertonic 3) und berechneten Klängen
- Das Kampfverhalten wählt Ziele nach ihrem Nutzen; die Idee dieses Musters stammt aus freien Spielbibliotheken wie Yuka (MIT), der Quelltext ist eigener

## Neu ab Fassung 20.2
- Hände aller Leute (`haende.js`): Netz abgeleitet von der freien Grundfigur aus MakeHuman (CC0), Haut aus dem Bild der jeweiligen Figur
- Köpfe aller Leute (`texturen/r_k*`): Netz abgeleitet von der freien Grundfigur aus MakeHuman (CC0), Gesichter, Haut und Haare nach Bildern, die der Spieler mit einem Bildgenerator erstellt hat; keine echten Menschen. Einige Köpfe sind aus zweien davon gemischt
- Körper und Kleidung der Leute (`texturen/r_st*`, `r_la*`, `r_fr*`, `r_ar*`, `r_rei*`, `r_ha*`, `r_an*`), Rüstungen der Paladine (`r_pw*`), Blut, Feuer und Magie (`texturen/fleck1.webp`, `texturen/fx1.webp`), Bildränder und Nachtgesichter (`texturen/rand*`, `texturen/nacht*`): nach Bildvorlagen derselben Herkunft
- Beim Bau benutzt, nicht mitgeliefert: Gesichtspunkte mit MediaPipe Face Landmark (Google, Apache License 2.0), Bildschärfung mit Real-ESRGAN (Xintao Wang, BSD 3-Clause)

## Neu ab Fassung 20.4
- Stimmen der Ungeheuer und Herren (`klang/wesen2.mp3`): echte Aufnahmen von Schauspielern aus gemeinfreien Sammlungen (CC0, OpenGameArt: Zombies Sound Pack, Goblins Sound Pack, Demon Lord, Orc Commander, Monsters or Beasts, Big scary troll sounds, Ghost and Lich Voice Pack, Voice Effects Zombie Skeleton Monster), geschichtet mit den bisherigen Lauten
- Gesprochene Sätze der Herren: künstliche Stimmen (Supertonic 3), beim Bau mit kNN-VC (MIT) und WavLM (Microsoft) auf die Klangfarbe derselben gemeinfreien Aufnahmen umgelegt; die Werkzeuge werden nicht mitgeliefert
- Pestmaske, Gildenwaffen, Bogen, Köcher und Helme: eigene Netze, im Spiel berechnet
- Beim Prüfen benutzt, nicht mitgeliefert: webgl-lint (Gregg Tavares, MIT)

## Neu ab Fassung 20.5
- Köpfe der Leute (`texturen/r_kr*`): abgewandelt aus der Microsoft Rocketbox Avatar Library (MIT, Text in `LIZENZEN.md`); jedes Gesicht ist verändert, keine echten Menschen
- Kleider und Rüstungen (`texturen/r_q*`): eigene 3D-Schnitte über der freien Grundfigur von MakeHuman (CC0), Stoffe berechnet und nach ambientCG und Poly Haven (CC0); einzelne Zierteile aus freien Scans von Poly Haven (CC0)
- Oberfläche (`texturen/u_*`): eigene Beschläge, berechnet mit Oberflächen von ambientCG (CC0): Metal046B, Metal047B, Metal048C, Leather033B, Leather014
- Beim Bau benutzt, nicht mitgeliefert: astcenc (Arm, Apache License 2.0)

## Neu ab Fassung 20.6
- Zugpferde (`texturen/r_zt*`): Kopf nach dem freien Scan »horse_head« von Poly Haven (CC0), Rumpf, Beine, Fell und Geschirr eigene Formen, eigene Bewegungen
- Hände mit einzeln beweglichen Fingern, fallende Körper und Nachschwung der Arme (`fein.js`, `sturz.js`, `nachschwung.js`): eigene Berechnungen
