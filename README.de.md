# YouTube Plus

<!-- yp:readme -->
<p align="center">

<img src="https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/site/src/assets/favicon.svg" width="72" height="72" alt="YouTube Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-nemoking1210.github.io-1f6feb?style=for-the-badge&labelColor=0d1117)](https://nemoking1210.github.io/youtube-plus/)
[![Userscript installieren](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)
[![Lizenz: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-0.69.0-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

[English](https://github.com/NemoKing1210/youtube-plus/blob/main/README.md) · [Русский](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ru.md) · [中文](https://github.com/NemoKing1210/youtube-plus/blob/main/README.zh.md) · [Español](https://github.com/NemoKing1210/youtube-plus/blob/main/README.es.md) · [Português](https://github.com/NemoKing1210/youtube-plus/blob/main/README.pt.md) · **Deutsch** · [Français](https://github.com/NemoKing1210/youtube-plus/blob/main/README.fr.md) · [日本語](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ja.md)

</p>
<!-- /yp:readme -->

Ein Userscript für [YouTube](https://www.youtube.com), das die Oberfläche von
Ballast befreit und einige Player-Verbesserungen hinzufügt — konfiguriert in
einem Einstellungsfenster, das rechts andockt und jede Änderung sofort auf der
Seite zeigt.

> **Status:** `0.69.0`. Aufgeräumte Oberfläche mit Live-Vorschau und einer
> Seitenminiatur pro Gruppe, Raster und Videokarten, Darstellung, die YouTube
> selbst neu einfärbt, Player-Werkzeuge und Tastenkürzel, automatisches
> Shorts-Scrollen, Dislike-Schätzungen, ein Kommentarfenster mit Spamfilter und
> Übersetzung, acht Oberflächensprachen und ein Diagnoseprotokoll mit
> Breadcrumbs, das nur die Sitzung überdauert.

> Die `@updateURL` / `@downloadURL` des Skripts zeigen auf GitHub `main` — die
> Raw-Installations-URL unten ist immer der neueste Build.

## Schnellinstallation

1. Installiere einen Userscript-Manager ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) oder
   [ScriptCat](https://scriptcat.org/) empfohlen).
2. Installiere über GitHub (Raw-URL unten).

**Installations-URL (GitHub — neueste):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js
```

[![Installieren](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)

### Installation über URL (Dashboard)

| Manager | Weg |
|---------|-----|
| Tampermonkey | Dashboard → **Dienstprogramme** → **Von URL installieren** |
| Violentmonkey | Dashboard → **+** → **Von URL installieren** |
| ScriptCat | **Von URL installieren** mit der Raw-URL |

### Manuelle Installation

1. Öffne das gebaute [`youtube-plus.user.js`](https://github.com/NemoKing1210/youtube-plus/blob/main/youtube-plus.user.js) in diesem Repository (oder führe nach dem Klonen `npm run build` aus).
2. Kopiere den gesamten Dateiinhalt.
3. Erstelle in deinem Userscript-Manager ein neues Skript und füge den Code ein.
4. Speichere und aktiviere das Skript.

Öffne die Einstellungen über das **YouTube Plus**-Zahnrad in der Kopfzeile, über
die **YouTube Plus**-Zeile im linken YouTube-Menü, über den Menübefehl des
Userscript-Managers oder mit `Ctrl+M`.

## Updates

Unterstützte Userscript-Manager aktualisieren das Skript über seine
`@updateURL` / `@downloadURL`-Metadaten automatisch aus der Raw-Datei auf GitHub
— es muss nichts neu installiert werden. Jede Version und ihr Datum stehen in
[CHANGELOG.md](CHANGELOG.md), und der Tab **Updates** in den Einstellungen listet
die Höhepunkte jeder Version.

Release-Schritte für Maintainer: siehe [AGENTS.md § Releases](AGENTS.md#releases).

## Screenshots

Das echte Userscript auf echten YouTube-Seiten.

![Einstellungsfenster mit geöffneter Oberflächen-Seite](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/settings-panel.png)

**Einstellungen** — eine angedockte Leiste für jede Option, die jede Änderung beim Bearbeiten auf der Seite vorführt.

| | |
|---|---|
| ![Eine Videoseite, neu eingefärbt in einem grünen Darstellungs-Theme](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/watch-page.png)<br>**Videoseite** — Darstellung färbt YouTube selbst in deinem Theme, deiner Akzentfarbe und deinem Hintergrund neu ein; hier läuft die ganze Seite in einem grünen Theme | ![Ein Kanalraster mit Gesehen-Abzeichen und Ansehdaten](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/cards.png)<br>**Videokarten** — deine eigenen Rasterspalten und ein Häkchen-Abzeichen mit Ansehdatum auf jedem abgeschlossenen Video |
| ![Kommentarfenster mit Suche, Filtern und Zeitstempeln](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/comments.png)<br>**Kommentare** — lade bis zu 1.000 Kommentare und suche, filtere, springe per Zeitstempel und übersetze direkt dort | ![Die Dislike-Zahl und Bewertungsleiste unter einem Video](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/dislikes.png)<br>**Dislikes** — eine optionale Schätzung von Return YouTube Dislike neben der Like-Zahl mit einem Verhältnis-Balken |

## Funktionen

### Benachrichtigungen

Wähle unter **Allgemein → Benachrichtigungen** links, mittig oder rechts entlang
der oberen oder unteren Kante. Der Standard ist **Unten mittig**. Jede
Benachrichtigung hat ein Status-Symbol, einen Titel, eine Nachricht und eine
Schließen-Schaltfläche. Setze die Dauer auf `0`, damit Benachrichtigungen
sichtbar bleiben, bis du sie schließt. Animationen folgen der Systemeinstellung
für reduzierte Bewegung.

### Oberfläche

Öffne eine Gruppe unter **Einstellungen → Oberfläche**, um zu wählen, welche
Elemente ausgeblendet werden. Änderungen werden beim Bearbeiten auf der Seite
vorausgeschaut; **Speichern** behält sie, **Abbrechen** stellt die gespeicherten
Einstellungen wieder her.

- **Kopfzeile**: die obere Leiste auf jeder Seite. Blende die Menü-Schaltfläche,
  das YouTube-Logo, den Ländercode, das Suchfeld, die Sprachsuche, die
  KI-Assistenten-Schaltfläche, Erstellen, Benachrichtigungen oder dein Profilbild
  aus. Die linke Seite, der Suchbereich und die rechte Seite haben je einen
  Hauptschalter, der den ganzen Block ausblendet.
- **Seitenleiste**: das Menü in seiner echten Reihenfolge — **Oben im Menü**
  (Start, Shorts, Abos), **Du** (Verlauf, Playlists, Später ansehen, Gelikte
  Videos, Downloads), **Entdecken**, **Mehr von YouTube** (YouTube Premium,
  YouTube Music, YouTube Kids, Store) und **Fußzeile**. Jede Gruppe hat einen
  Hauptschalter, der den ganzen Block ausblendet, und jeder Eintrag behält seinen
  eigenen. Die YouTube-Plus-Zeile im Menü hat ihren eigenen Schalter.
- **Start**: Shorts-Regale und Shorts-Karten (standardmäßig aus; diese Regel ist
  global, blendet also auch Shorts-Ergebnisse in der Suche aus), Posts, Live,
  Anstehendes, angesehene Videos, Mixes und die Filter-Chips.
- **Abos**: das Regal „Am relevantesten“ (experimentell), angesehene Videos,
  Live, Anstehendes und Mixes.
- **Suche**: Regale, angesehene Videos, Live- und anstehende Ergebnisse.
- **Videoseite**: ähnliche Videos, Kommentare, Live-Chat, Artikel und Produkte,
  das Playlist-Fenster, Beschreibung, Aktionen, Transkript, Vorschläge am
  Videoende, Info-Karten und das Pausen-Overlay.
- **Spalten auf Videoseiten**: Die zweite Spalte (Empfehlungen, Chat,
  Playlist) steht vor dem Player und den Kommentaren. Standardmäßig aus.
- **Schnellumschalter auf der Videoseite** (optional): Schaltflächen neben den
  „Gefällt mir“-Schaltflächen oder unter dem Videotitel, die Kommentare und die
  Vorschlagsspalte ohne Einstellungen ein- oder ausblenden. Standardmäßig aus.
- **Ausgeblendetes nicht laden**: Solange ein Bereich ausgeblendet ist, wird
  auch YouTubes Fortsetzungsmarker versteckt, sodass Scrollen nicht die nächste
  Seite anfordert. Auf der Videoseite gemessen: Beide Bereiche auszublenden
  entfernte alle `/next`-Anfragen; die erste Vorschlagsseite steckt im
  Wiedergabedokument und lässt sich nicht einsparen.
- **Kanalseite**: den Shorts-Tab (experimentell), Posts, den Trailer sowie Live-
  oder anstehende Einträge.

Bewege den Mauszeiger über einen Schalter, um seine Wirkung zu isolieren: Die
Regel wird aufgehoben und ihre Ziele auf der Seite umrandet. Mit der Live-Vorschau
ist jede Änderung sofort sichtbar. Jede Gruppe öffnet außerdem mit einer
Miniatur des Seitenteils, den sie verändert: Von einer aktiven Regel
ausgeblendete Elemente erscheinen geisterhaft, und das Überfahren eines
Schalters umrandet sie im Beispiel. Die Miniatur bleibt oben in ihrer Gruppe
haften, während ihre Schalter scrollen, und einklappbare Gruppen öffnen und
schließen animiert; das Öffnen einer Gruppe schließt die offene, und die
ausgeklappte Gruppe ist mit einer Akzentkontur markiert, während ihr Hintergrund
gleich bleibt (reduzierte Bewegung schaltet die Animation ab). Jede
Ausblenderegel trägt eine einzeilige Beschreibung, und jede Seitenleisten-Gruppe
lässt sich auf einmal oder Eintrag für Eintrag ausblenden.

#### Layout

- **Spalten pro Seite** für Start, Abos und Kanal: `auto` oder feste 1–8
  Spalten. `auto` wählt 1–8 Spalten anhand der verfügbaren Breite und folgt
  Fenstergrößenänderungen. Stelle die Spaltenzahl in der Gruppe jeder Seite ein.
- **Miniaturbreite** für den `auto`-Modus (160–640 px, Standard 320 px), den
  Raster-**Abstand** (0–64 px) und den **Elementabstand** (0–32 px). `auto` passt
  die Karten an die Zielbreite an, statt sie über die ganze Zeile zu strecken.

Nutze **Oberfläche → Layout** für das gemeinsame Raster. Das Layout hat einen
eigenen Schalter, unabhängig vom Schalter für das Ausblenden von Elementen.

#### Videokarten

Nutze **Oberfläche → Videokarte** für das Aussehen jeder Videokarte, wo immer sie
erscheint (Start, Suche, Abos, die Seitenleiste der Videoseite). Die Sektion hat
einen eigenen Schalter und funktioniert daher mit ein- oder ausgeschaltetem
Raster:

- **Kanal-Avatare ausblenden**, die **Metadaten** zu Aufrufen/Datum ausblenden
  oder **vollständige Titel** statt gekürzter anzeigen.
- **Hover-Vorschau**: **Erlauben** lässt YouTubes Vorschau unverändert,
  **Stumm abspielen** behält die bewegte Vorschau, macht sie aber lautlos (der
  Hauptplayer wird nie berührt), und **Ausblenden** entfernt sie, während das
  Vorschaubild klickbar bleibt.
- **Vorschaubild-Dekor** (eigene Gruppe): die **„…“-Schaltfläche** ausblenden, die
  **Hover-Schaltflächen** (Später ansehen, Zur Warteschlange hinzufügen)
  ausblenden, **eckige Ecken**, jedes **Vorschaubild um 0–20 px verwischen** und
  **animierte Vorschaubilder** durch ihr Standbild ersetzen (experimentell —
  YouTube tauscht die Quelle an Ort und Stelle, und der Schalter reagiert auf
  diesen Austausch).
- **Angesehene Videos**: YouTubes Fortsetzen-Marker (ein teilweise
  angesehenes Video) erhält ein **Häkchen-Abzeichen**, ein **abgedunkeltes**
  Vorschaubild, eine **ausgeblendete** Karte, eine **schwarzweiße** Karte, ein
  **unscharfes** Vorschaubild mit eigenem Radius (1–24 px), oder die Karte wird
  **zu einem beschrifteten Streifen zusammengeklappt** oder ganz
  **ausgeblendet**. Abdunkeln und Ausblenden nutzen eine Stärke von 15 % bis
  90 %; Hover und Tastaturfokus stellen die Karte wieder her, einschließlich
  Unschärfe und Streifen. Ausblenden nutzt `display: none`, daher bleibt im
  Start-Raster der zusammengeklappte Platz leer; der Streifen ist die empfohlene
  Option für einen aufgeräumteren Feed. Nicht angesehene Videos werden nie
  markiert, weil YouTube kein zuverlässiges „vollständig angesehen“-Merkmal
  bereitstellt.
- **Abgeschlossene Videos merken** (optional): YouTube markiert nur ein Video,
  das du zur Hälfte verlassen hast, sodass ein zu Ende angesehenes Video nie
  markiert wird. Damit hält das Skript eine Liste abgeschlossener Videos auf
  diesem Gerät — geschrieben, wenn ein Video endet oder 90 % erreicht — und die
  gleichen Abzeichen-/Abdunkel-/Ausblend-/Schwarzweiß-/Unschärfe-/Zusammenklapp-/
  Ausblende-Stile sowie die Regeln **Angesehene ausblenden** gelten auch dafür.
  **Ansehzeitpunkt anzeigen** fügt das gespeicherte Datum dem Vorschaubild
  hinzu. Der Tab **Cache** zeigt, wie viele Videos gemerkt sind, und löscht den
  Verlauf; Einträge verfallen nach 180 Tagen, die Liste ist auf 5000 IDs
  begrenzt und bleibt auf diesem Gerät (sie ist nicht Teil eines
  Einstellungs-Backups).
- **Gesehen manuell markieren** (optional): eine Häkchen-Schaltfläche auf
  Karten und Playlist-Zeilen markiert ein Video als gesehen oder ungesehen,
  ohne es abzuspielen. Sie schreibt denselben lokalen Verlauf, sodass die
  Gesehen-Stile, die Regel **Gesehene ausblenden** und der Playlist-Filter
  sofort reagieren; sie funktioniert auch ohne **Fertige Videos merken** und
  fehlt bei Anzeigen, Shorts und Livestreams.

Der Block öffnet mit einer Miniatur, die deinen Änderungen folgt, und das
Überfahren eines Schalters umrandet im Beispiel den Teil, den er verändert.

#### Darstellung

**Einstellungen → Darstellung** gestaltet YouTube Plus selbst und färbt YouTube
selbst mit derselben Palette neu ein — für die Website gibt es keinen separaten
Schalter. Die Sektion hat einen eigenen Schalter und öffnet mit einer
Live-Miniatur eines Einstellungsfensters:

- **Theme**: **Auto** folgt YouTubes hellem oder dunklem Theme, oder die
  Skript-Oberfläche wird auf **Hell** oder **Dunkel** festgelegt.
- **Akzentfarbe**: neun Voreinstellungen — Rot, Orange, Gelb, Grün, Türkis,
  Blau, Violett, Rosa und Schiefer — oder jede Farbe über die Farbauswahl oder
  einen Hex-Wert. Der Akzent steuert Schaltflächen, Felder, die
  Einstellungs-Seitenleiste, Dropdown-Menüs, Schalter und Hervorhebungen, und
  Bedienelemente erhalten seine weichen Tönungen und Ränder statt einer flachen
  Fläche; die Suchpille der Kopfzeile nimmt ihn als einen Umriss auf, und beim
  Fokussieren hellt sich der Rand mit einem weichen Ring auf. Der Standard behält
  YouTubes Rot.
- **Hintergrund**: die Fläche des Themes behalten, mit dem Akzent **einfärben**
  oder eine **eigene** Farbe wählen.
- **Schrift**: der Standardstapel, die System-UI-Schrift, ein Serif- oder
  Monospace-Stapel oder eine eigene Font-Family. **Auch auf YouTube verwenden**
  wendet sie auf die Seite an und erscheint, sobald eine andere als die
  Standardschrift gewählt ist.
- **Effekte**: **Glas** verwischt Fenster, Benachrichtigungen und Dialoge hinter
  einer durchscheinenden Fläche; **Bewegung reduzieren** entfernt die
  Skript-Animationen und das weiche Scrollen.
- **Nacht**: dimmt die ganze Seite (0–80 %) und fügt einen warmen
  **Blaulicht-Filter** hinzu (0–80 %). Beides sind klickdurchlässige Overlays,
  sodass Kopfzeile, Player und Fenster weiter funktionieren; wende sie immer an,
  **wenn die Seite dunkel ist**, oder **nach Zeitplan** zwischen zwei Zeiten (ein
  Fenster wie 22:00 bis 07:00 läuft über Mitternacht). Das Overlay wird jede
  Minute und bei der Rückkehr zum Tab erneut geprüft, und der Schalter schaltet
  es ganz ab.

Mit aktivierter Darstellung folgen YouTubes eigene Flächen, Texte, Symbole und
Call-to-Action-Farben dem gewählten Theme, Akzent und Hintergrund, und sein Menü,
Dropdowns, Schaltflächen und Felder erhalten Akzenttönungen. Das Ausschalten der
Sektion stellt YouTube wie zuvor wieder her.

Text, Ränder und Bedienelemente werden aus der tatsächlichen Fläche abgeleitet,
sodass ein eigener heller Hintergrund lesbar bleibt und native Bedienelemente
seinem Farbschema folgen. Jede Option hat eine einzeilige Beschreibung, und das
Überfahren hebt den Teil der Miniatur hervor, den sie verändert.

### Feed

Sortiert die bereits geladenen Karten auf Startseite, Abos und dem Videos-Tab
eines Kanals — längste, kürzeste oder meistgesehene zuerst — über die Auswahl
über dem Raster oder unter **Einstellungen → Oberfläche → Feed**. Anzeigen,
angeheftete Karten und neue Stapel bleiben an ihrem Platz; es wird nichts
geladen, und die YouTube-Reihenfolge kehrt beim Ausschalten sofort zurück.

Filter über demselben Raster blenden Shorts, Live- und anstehende Karten,
Karten in einem gewählten Längenbereich oder Karten ohne Längenabzeichen aus
oder dunkeln sie ab; sie gelten auch für Suchergebnisse.

Die Feed-Werkzeuge sind standardmäßig aus: Aktiviere **Feed-Werkzeuge** unter
**Einstellungen → Oberfläche → Feed**, um Sortierung und Filter zu nutzen.

### Playlists

Eine Filterleiste über jeder Playlist — auch „Später ansehen“ — und über der
Warteschlange der Wiedergabeseite grenzt die bereits geladenen Einträge nach
Titel, Gesehen-Status und Länge ein und zeigt „N von M sichtbar“. Teilweise
gesehene Videos gelten als ungesehen; nur die 90-%-Marke oder der lokale
Verlauf gelten als fertig. Nichts wird umsortiert, entfernt oder
zurückgeschrieben; Mixes bekommen keine Leiste.

Die Leiste kann außerdem die Anzahl der geladenen Einträge und die Gesamtdauer
anzeigen; eine optionale Schaltfläche entfernt fertige Einträge nach einer
Bestätigung mit genauer Anzahl über das YouTube-Menü.

Eine optionale Mehrfachauswahl fügt jeder Zeile ein Kästchen und eine feste
Leiste mit Anzahl, Gesamtdauer, Aufheben, Umkehren, Entfernen und Zur
Warteschlange hinzufügen hinzu. Shift+Klick wählt einen Bereich, Leertaste
schaltet das fokussierte Kästchen um, Escape hebt die Auswahl auf. Beide
Aktionen klicken nacheinander den eigenen YouTube-Menüeintrag jeder Zeile an;
Entfernen wird mit der Anzahl bestätigt, und Navigation, eine Einstellungsänderung
oder eine fehlgeschlagene Zeile stoppen den Lauf und melden das Teilergebnis.
Mixes bekommen keine Kästchen.

### Playlist-Ordner

Ordner in der linken Leiste gruppieren Ihre Playlists, ohne sie zu verändern:
Erstellen, benennen und löschen Sie Ordner unter **Einstellungen → Gruppen** und
wählen Sie dann für jede Playlist, die die Leiste oder die Playlist-Seite zeigt,
einen Ordner. Ein Ordner öffnet sich als normale Links, merkt sich den
eingeklappten Zustand und erscheint auch mit nur einer Playlist. Ein optionaler
Schalter markiert die nativen Leistenzeilen, die zu einem Ordner gehören, und
blendet sie per CSS aus, sodass die Zeilen auf der Seite bleiben; eine Playlist,
die YouTube nicht mehr liefert, heißt **Nicht verfügbar**, bis Sie sie entfernen.

### Kanäle

Auf **youtube.com/feed/channels** exportiert eine Leiste über der Liste die
abonnierten Kanäle — Name, Handle, URL, Kanal-ID und Abonnentenzahl — als CSV-
oder JSON-Datei. **Exportieren** klickt YouTubes eigene Fortsetzung, bis die
Liste vollständig ist, zeigt die geladene Anzahl und einen Stopp-Knopf und endet
beim gewählten Limit (100–5000, Standard 5000) unter
**Einstellungen → Backup**. Die Datei wird lokal geschrieben; nichts wird
hochgeladen und kein Abonnement geändert.

**Kanalaktivität** (standardmäßig aus) markiert jede Karte anhand des
öffentlichen RSS-Feeds als **aktiv**, **inaktiv** oder **unbekannt** und filtert
die Liste nach diesem Status. Die Schwelle liegt standardmäßig bei 180 Tagen.
**Inaktive abbestellen** wirkt nur auf inaktive Kanäle mit bekannter ID,
bestätigt die Anzahl und klickt das Menü jeder Karte; Kanäle mit unbekannter
Aktivität bleiben unberührt. Die Anfragen sind anonym und enthalten nur
öffentliche Kanal-IDs oder Handles.

**Benachrichtigungen bei neuen Uploads** (standardmäßig aus) prüfen die gewählten
Kanäle alle 15–120 Minuten, solange ein YouTube-Tab offen und sichtbar ist,
merken sich das neueste Video jedes Kanals und zeigen eine Desktop-Benachrichtigung
pro neuem Upload. Die erste Prüfung merkt sich nur die aktuellen Videos, Ruhezeiten
unterdrücken die Meldung ohne den Zustand zu verlieren, und das Limit pro Prüfung
hebt den Rest für später auf. Das ergänzt die Berechtigung `GM_notification`;
ohne sie erscheint die Meldung als Hinweis auf der Seite. Die Anfragen sind
dieselben anonymen RSS-Aufrufe.

### Abonnement-Gruppen

**Einstellungen → Gruppen** ordnet abonnierte Kanäle in benannte, farbige
Gruppen; ein Kanal kann in mehreren sein. Auf
**youtube.com/feed/subscriptions** lässt ein Selektor über dem Feed nur die
Karten der gewählten Gruppe übrig, zeigt die sichtbare Anzahl und meldet, wenn
die Gruppe keine geladenen Uploads hat; **Alle** stellt den Feed wieder her. Ein
Raster-Knopf auf jeder Karte öffnet dieselben Gruppen, sodass ein Kanal ohne
Seitenwechsel zugeordnet werden kann. Gruppen bleiben auf diesem Gerät, wandern
in die Einstellungssicherung und verlassen sie nie.

**Gruppen-Feed** (standardmäßig aus) lädt die neuesten öffentlichen Uploads der
Kanäle einer Gruppe über YouTubes RSS unter **Einstellungen → Organisieren**, eine
Gruppe nach der anderen. Ein Klick ist nötig, Anfragen sind anonym und enthalten
nur öffentliche Kanal-IDs oder -Namen, und Ergebnisse werden für die eingestellte
Zeit zwischengespeichert. RSS liefert die letzten 15 Uploads pro Kanal und keine
Aufrufzahlen.

### Player

- **Bevorzugte Qualität** bis 4320p (8K), begrenzt auf das, was YouTube anbietet;
  einmal angewendet, einmal geprüft, höchstens einmal wiederholt
- **Lautstärke**: eine optionale Ziel-Lautstärke. Mit aktiviertem **Lautstärke
  merken** wird die zuletzt manuell gesetzte Lautstärke wiederhergestellt; bis
  dahin (und immer bei ausgeschaltetem Merken) gilt der konfigurierte Wert
- **Aktuelles Video wiederholen**
- **Standardgeschwindigkeit** (0,25×–2×), angewendet beim Start eines Videos
- **Position merken** (optional): setzt dort fort, wo du aufgehört hast, 10 bis
  15 s vor dem Ende
- **Bild-in-Bild-Schaltfläche** in den Player-Steuerungen
- **Screenshot-Schaltfläche**: erfasst das aktuelle Bild als PNG, benannt nach
  dem Video und der Position (`youtube-<id>-0105.png`). Speichere es als Datei
  oder kopiere es in die Zwischenablage; es wird nichts hochgeladen. Die
  Aufnahme ist lokal, daher zeigt ein Bild, das der Browser nicht lesen will
  (eine Werbung, ein Stream von anderer Herkunft), eine Benachrichtigung und
  lässt den Player weiterlaufen
- **Zusätzliche Player-Schaltflächen**: 10 Sekunden zurück oder vor, die
  Geschwindigkeit um 0,25× schrittweise ändern, den Link an der aktuellen
  Sekunde oder nur die Video-ID kopieren und — standardmäßig aus — das
  Transkript kopieren (Shift-Klick lädt dieselbe TXT herunter, die das
  Comment-Kit exportiert). Jede Schaltfläche hat ihren eigenen Schalter.
  **Statistiken für Interessierte** ist experimentell und standardmäßig aus: Sie
  öffnet YouTubes eigenen Menüeintrag, wenn der Player einen hat, und versteckt
  sich, wenn nicht
- **Bildfilter**: Voreinstellungen (**Lebendig**, **Kino**, **Warm**, **Kühl**)
  oder **Eigene** mit Reglern für Helligkeit, Kontrast, Sättigung und Farbton.
  Der Filter erreicht nur das abspielende Video, sodass Vorschaubilder,
  Hover-Vorschauen, Untertitel und Steuerungen ihre eigenen Farben behalten und
  eine Werbung nie eingefärbt wird
- **Kinomodus bei jedem Video** (optional): öffnet jedes Video genau einmal im
  Kinomodus. Wenn du den Kinomodus selbst verlässt, wird das für dieses Video
  respektiert
- **Kino-Abdunklung** (optional): blendet die ähnlichen Videos und Kommentare um
  den Player herum ab, optional nur während der Wiedergabe. Vollbild gewinnt
  immer, und Seiten außer der Videoseite werden nie abgedunkelt
- **Fensterfüllende Schaltfläche**: streckt den Player über das Browserfenster,
  ohne Browser-Vollbild. Drücke sie erneut, verlasse die Seite oder gehe ins
  Vollbild, und das normale Layout kehrt zurück
- **Tastenkürzel**: Binde jede Player-Aktion — Wiedergabe/Pause, Spulen,
  Geschwindigkeit, Lautstärke, vorheriges/nächstes Video, Vollbild, Kino, PiP,
  Wiederholen, Untertitel, Gefällt mir/Gefällt mir nicht, Kopieren des Links oder
  der Video-ID und Screenshots — an deine eigenen Tasten. Die mitgelieferten
  Standards behalten `Alt+P` für PiP und `[` / `]` für die Geschwindigkeit; alles
  andere startet ungebunden, damit kein natives YouTube-Kürzel übernommen wird.
  Klicke ein Feld an und drücke eine Taste zum Binden, Backspace zum Lösen, und
  nutze **Auf Standard zurücksetzen**, um zur mitgelieferten Belegung
  zurückzukehren. Ein geteilter Akkord wird unter der Liste gemeldet, und
  Ctrl/⌘-Kombinationen gehören dem Browser, daher werden sie abgelehnt, statt
  stillschweigend nichts zu tun.

Die Geschwindigkeit wird einmal pro Video angewendet: Eine manuell gewählte
Geschwindigkeit wird bis zum nächsten Video nicht überschrieben. Der Tab Player
öffnet mit einem Live-Beispiel des Players, das den gewählten Werten folgt; jede
Option hat eine einzeilige Beschreibung, und das Überfahren hebt den Teil des
Beispiels hervor, den sie verändert.

### Shorts

Aktiviere die Funktion unter **Einstellungen → Oberfläche → Shorts**, um
automatisch zum nächsten Short zu wechseln.
**Automatisches Scrollen** pausiert einen beendeten Short und zeigt einen roten
Countdown-Ring um die Wiederholen-Schaltfläche. Drücke die Schaltfläche, um neu
zu starten, oder warte auf den nächsten Short.
**Lange Videos überspringen** wechselt weiter, wenn der aktuelle Short die
konfigurierte Dauer überschreitet. Beide Schalter teilen sich eine Verzögerung
von 0 bis 10 Sekunden, Standard 5 Sekunden. Eine Verzögerung von 0 wechselt
sofort. Die Funktion startet deaktiviert.

### Dislikes

Aktiviere **Dislikes** in den Einstellungen, um Schätzungen von [Return YouTube
Dislike](https://returnyoutubedislike.com) auf Videoseiten und bei Shorts
anzuzeigen. Du kannst ein Zahlenformat wählen und den Verhältnis-Balken und den
Tooltip auf Videoseiten anpassen.
Bei Shorts erscheint die Schätzung unter dem nativen Dislike-Bedienelement. Fehlt
dieses Bedienelement, nehmen ein schreibgeschütztes Symbol und eine Zählung ihren
eigenen Platz unter „Gefällt mir“ ein und erben das Aussehen der benachbarten
Shorts-Steuerungen.
Die Funktion startet deaktiviert. Wenn sie aktiviert ist, sendet sie die ID des
aktuellen Videos an `returnyoutubedislikeapi.com` und speichert die Ergebnisse für
die aktuelle Sitzung im Cache.
Der Tab Dislikes öffnet mit einem Live-Beispiel der Bewertungszeile und des
Tooltips; jede Option hat eine einzeilige Beschreibung, und das Überfahren hebt
den Teil hervor, den sie verändert.

### Kommentare

Aktiviere **Kommentare** in den Einstellungen und öffne dann das Fenster über die
Schaltfläche neben YouTubes Kommentar-Sortiersteuerung, wenn die Kopfzeile
verfügbar ist.
Nutze **Suche**, um geladene Kommentare zu filtern und zu sortieren. **Ergebnisse pro Seite** legt unter **Einstellungen → Kommentare** fest, wie viele Zeilen Suche, Zeitleiste und Transkript gleichzeitig zeigen; 0 (Standard) zeigt die ganze Liste auf einer Seite. Das Suchfeld findet sowohl den Kommentartext als auch den Autorennamen. Auf einer
Videoseite gruppiert **Zeitleiste** Kommentare nach Zeitstempel. Wähle einen
Zeitstempel, um dorthin zu springen, oder nutze **Automatisches Scrollen**, um
der Wiedergabe zu folgen. Manuelles Scrollen oder Blättern pausiert das Folgen,
bis du das automatische Scrollen wieder einschaltest. Standardmäßig öffnet sich
ein Kommentar der Zeitleiste, wenn die Wiedergabe seinen Zeitstempel erreicht.
Wähle **Kommentar anzeigen**, um ihn früher aufzudecken, oder schalte dieses
Verhalten in **Einstellungen → Kommentare** aus. Die Suche legt **Filter** und
**Aktionen** unter das Suchfeld. Filter, Aktionen, Herunterladen und die
Drei-Punkte-Schaltfläche öffnen Menüs über der Liste. Suche und Zeitleiste zeigen
den YouTube-Avatar des Autors, wenn verfügbar. Kommentare mit einem angehängten Bild oder GIF zeigen eine Miniatur unter dem
Text; wähle sie, um das Bild in voller Größe zu öffnen. Zeitstempel im Kommentar sind hervorgehoben und anklickbar: Wähle einen, um im Player dorthin zu springen, oder halte ihn gedrückt, um ab dort bis zum Loslassen eine Vorschau anzusehen.
Nutze die Antwortenzahl unter einem Kommentar, um seinen Thread aufzuklappen und
weitere Antworten zu laden. Während Antworten laden, zeigt der Thread eine
schimmernde Platzhalterzeile pro noch unterwegs befindlicher Antwort (bis zu
acht), und sobald ein Thread vollständig geladen ist, entspricht die Zahl den
tatsächlich angezeigten Antworten.
Die Kopfzeile zeigt die Zahl der geladenen Kommentare und bietet
Aktualisieren- und Einstellungs-Steuerungen. **Mehr laden** fragt YouTube nach
weiteren Kommentaren. **Einstellungen → Kommentare → Kommentarquelle** legt fest,
woher die Kommentare kommen: **Automatisch** nutzt die Kommentar-API von YouTube
und weicht auf die Liste der Seite aus, wenn sie fehlschlägt; **Liste der Seite**
scrollt und liest die Seite wie bisher; **YouTube-API** nutzt immer die API.

Das Fenster folgt standardmäßig der Player-Höhe. Ziehe seinen Griff oder wähle
eine Höhe unter **Einstellungen → Kommentare**. Doppelklicke den Griff oder
drücke Enter, während er fokussiert ist, um zur automatischen Größe
zurückzukehren. Die Anheft-Schaltfläche unten rechts verriegelt das Fenster auf
die Player-Höhe und versteckt den Größenänderungsgriff; löse die Anheftung, um
das bisherige Höhenverhalten wiederherzustellen. Der angeheftete Zustand wird
gemerkt. Dieselben Einstellungen lassen dich den Öffnungs-Tab und **Standardmäßig
öffnen** wählen, was bei einer Neuinstallation an ist. Das Schließen des Fensters
schaltet diese Option aus, das Öffnen schaltet sie wieder an, und die Wahl wird
gemerkt.
Das Kommentarfenster hat ein eigenes **Design**: **Wie YouTube** folgt der Seite, während **Hell** oder **Dunkel** Fenster, Player-Karten und Seekbar-Vorschauen neu färbt, auch wenn YouTube das andere Design nutzt. **Escape** schließt das Fenster.
Das Fenster und sein Öffner bleiben außerhalb des Vollbilds, auch beim
Fenster-Vollbild mit F11, und kehren zurück, wenn das Vollbild endet.

Beim Öffnen lädt das Fenster Kommentare in Stapeln, bis es 1.000 erreicht oder
YouTube nichts mehr bietet. Das Laden hält Seite und Fenster an Ort und Stelle.
Während ein Stapel unterwegs ist, zeigt die Liste schimmernde Platzhalterzeilen;
neue Kommentare blenden ein, und bereits sichtbare Zeilen behalten ihren Platz,
statt neu gerendert zu werden.
Du kannst das Laden im Fenster stoppen und das Ziel in den Einstellungen ändern.
Setze es auf 0 für manuelles Laden. Das Fenster behält seinen offenen oder
geschlossenen Zustand, wenn du zu einem anderen Video wechselst und die Seite
neu lädst. Die Kommentare-Schaltfläche ist ein Öffner der Videoseite;
Kanalseiten zeigen sie nie, und Live-Streams halten sowohl Schaltfläche als auch
Fenster von der Seite fern, weil ihre Diskussion im Chat lebt.

Unter **Einstellungen → Kommentare → Kommentare im Player** schaltest du
automatische Kommentar-Karten ein oder aus oder stellst ihre Position,
Anzeigedauer, Höchstzahl, Deckkraft und Animation ein. Karten erscheinen, wenn die
Wiedergabe den Zeitstempel eines Kommentars erreicht, und zeigen den Avatar des
Autors und die YouTube-Like-Zahl. Standardmäßig können bis zu zwei Karten oben
rechts erscheinen, jede für fünf Sekunden Videozeit. Ein Schalter steuert die
Karten sowohl im Fenster als auch im Vollbild; **Karten im Vollbild ausblenden**
schaltet sie nur dort aus und ist standardmäßig aus. Die Deckkraft gilt, während
du nicht auf die Karten zeigst; das Überfahren oder Fokussieren einer Karte macht
sie vollständig deckend. **Karten beim Überfahren behalten** lässt eine Karte auf
dem Bildschirm, während Zeiger oder Tastaturfokus auf ihr ruhen, auch nachdem
ihre Zeit vorbei ist, damit du fertig lesen kannst. **Mindest-Likes für Karten**
blendet Kommentar-Karten unterhalb der gewählten Like-Zahl nur im Player-Overlay
aus; 0 behält jeden Kommentar. **Kommentare pro Zeitmarke** begrenzt, wie viele Kommentare mit derselben
Zeitmarke in der Zeitleiste, den Player-Karten und den Leisten-Vorschauen
erscheinen; **Reihenfolge innerhalb einer Zeitmarke** legt ihre Reihenfolge fest.
Standardmäßig bleiben zwei Kommentare, die beliebtesten zuerst; 0 zeigt alle.

**Beliebte Likes hervorheben** tönt die Like-Zahl eines Kommentars mit der
Akzentfarbe im Verhältnis zu seiner Beliebtheit unter den geladenen Kommentaren,
sodass die beliebtesten Kommentare auf einen Blick auffallen. Der Akzent
erscheint in den Suchergebnissen, der Zeitleiste, den Antwortzeilen, der
Vorschau der Fortschrittsleiste und den Player-Karten.

Jede Steuerung im Tab Kommentare trägt eine einzeilige Beschreibung ihrer Wirkung.
Eine Live-Vorschau oben im Tab zeigt das Fenster und die Player-Karten so, wie
sie aussehen werden; das Überfahren oder Fokussieren einer Einstellung hebt den
Teil der Vorschau hervor, den sie verändert, und die Vorschau folgt jedem Wert,
während du ihn bearbeitest.

Die Heatmap der Fortschrittsleiste ist optional. Ihre Marker sitzen auf der
Fortschrittsleiste des Videos. **Maximale Marker auf der Fortschrittsleiste**
begrenzt, wie viele erscheinen, und verschmilzt nahe Kommentare in die übrigen
Marker; 0 passt sie an die Breite der Leiste an. Fahre über einen Marker oder
fokussiere ihn mit der Tastatur, um die Kommentare vorzuschauen. Wähle ihn, um zu
seinem ersten Zeitstempel zu springen.
Der Tab **Transkript** arbeitet mit Inhalten, die YouTube auf der Seite geladen
hat.
Exportiere verfügbare Ergebnisse als CSV, JSON oder TXT. Importiere CSV als UTF-8
mit Komma-Trennzeichen in Excel oder LibreOffice.

Die Funktion Kommentare startet deaktiviert. Sie verarbeitet Inhalte lokal und
hält einen optionalen kurzlebigen Kommentar-Cache. Die Antworten-Steuerungen
nutzen YouTubes eigene Pagination. YouTube entscheidet, welche Transkripte und
Kommentare dem Fenster zur Verfügung stehen.

### Kommentarfilter

Aktiviere **Kommentarfilter** in den Einstellungen, um Kommentare auszublenden,
zu verwischen oder zu markieren, die nach Spam aussehen. Die Funktion startet
deaktiviert, und nichts wird ausgeblendet, bis du sie einschaltest.

Eingebaute Regeln bewerten den Anzeigenamen des Kommentators — domänenähnliche
Nicknames, transliterierte Spamwörter, Zahlensuffixe und ähnliche Signale — und
optional den Kommentartext. Jede Regel hat ein Gewicht und einen eigenen Schalter.
Die Gewichte passender Regeln addieren sich, und ein Kommentar wird erst ab dem
**Filter-Schwellenwert** (standardmäßig 4) gefiltert, sodass eine einzelne
passende Regel mit niedrigem Gewicht — etwa ein Nickname mit drei Unterstrichen —
nie einen normalen Nutzer ausblendet. Textregeln sind standardmäßig aus.

Füge eigene Regeln unter **Eigene Regeln** hinzu: Übereinstimmung mit Autor, Text
oder beidem, per Teilstring, ganzem Wort, exaktem Wert oder regulärem Ausdruck,
mit optionalem Namen und Gewicht. Ungültige, leere und zu komplexe Muster werden
inline markiert und nie ausgeführt. Autoren in **Erlaubte Autoren**, einer pro
Zeile, werden nie gefiltert, egal wie hoch die Punktzahl ist; die Übereinstimmung
ignoriert Groß-/Kleinschreibung, zusätzliche Leerzeichen und ein führendes `@`.

Eine Aktion gilt für beide Oberflächen. **Ausblenden** entfernt den Kommentar und
bietet **Anzeigen**, dazu einen Schalter **Gefilterte anzeigen** und eine
Gefiltert-Zahl im Fenster.
**Verwischen** lässt den Kommentar an Ort und Stelle und zeigt ihn beim
Überfahren oder Tastaturfokus.
**Markieren** behält ihn mit einem Prozent-Abzeichen auf YouTube und einem Chip
im Fenster. Jede gefilterte Zeile im Fenster bietet **Autor erlauben**, und ein
ausgeblendeter nativer Kommentar bietet **Diesen Autor erlauben**; eine Erlaubnis,
die bei geöffneten Einstellungen erteilt wird, bleibt beim Speichern erhalten. Der
Videoinhaber und verifizierte Autoren sind standardmäßig ausgenommen, und
**Punktzahl-Abzeichen anzeigen** fügt den Prozentsatz auch den nativen Ausblenden-
und Verwischen-Hinweisen hinzu; der Punktzahl-Chip einer Fensterzeile wird immer
angezeigt.

**Regel ausprobieren** bewertet die Entwurfseinstellungen, während du einen
Autorennamen und Kommentartext eingibst, mit einer Option, den Autor als
Kanaleigentümer oder verifiziert zu behandeln. Es zeigt die Punktzahl, den
Schwellenwert, jede passende Regel mit ihrem Gewicht und jede Ausnahme, und es
funktioniert auch bei ausgeschaltetem Filter.

Der Filter gilt für YouTubes eigenen Kommentarbereich, einschließlich der
Kommentare zu Kanal-Posts, sowie innerhalb der Suche und Zeitleiste des
Kommentarfenters; jede Oberfläche hat ihren eigenen Schalter. Ein ausgeblendeter
Elternkommentar nimmt seine Antworten mit, und gefilterte Antworten unter einem
sichtbaren Elternkommentar werden im Thread gezählt. Die Filterung des Fensters
geschieht beim Rendern, daher gelten Regeländerungen für bereits geladene
Kommentare und schreiben nie den lokalen Cache um.

### Übersetzung

Aktiviere **Übersetzung** in den Einstellungen, um eine **Übersetzen**-Schaltfläche
auf der Videobeschreibung, auf YouTubes Kommentaren und auf Zeilen im
Kommentarfenster zu erhalten. Auf YouTube sitzt die Schaltfläche oben rechts an
einem Kommentar, neben seinem Drei-Punkte-Menü, und unter der Beschreibung neben
YouTubes eigenen Steuerungen; im Kommentarfenster zeigt jede Zeile sie am rechten
Ende, neben dem Menü der Zeile. YouTubes Übersetzungssteuerung ist ausgeblendet,
solange unsere verfügbar ist. Die Funktion startet aktiviert und nutzt Google
Translate, das kein Konto und keinen Schlüssel braucht.

Ein Klick zeigt die Übersetzung unter dem Originaltext. Drücke die Schaltfläche
erneut, um sie zu verstecken, nutze das Kopier-Symbol, um das Ergebnis zu
kopieren, oder **Erneut versuchen**, wenn der Anbieter fehlschlägt. Wähle
**Statt des Originals** unter **Übersetzung anzeigen**, um den Quelltext
auszublenden, während die Übersetzung offen ist — er wird nur ausgeblendet, nie
entfernt, und kehrt zurück, wenn du die Übersetzung schließt. Mit **Wann
übersetzen → Automatisch** werden sichtbare Kommentare und die Beschreibung ohne
Klick übersetzt, zwei Anfragen gleichzeitig, und eine fehlgeschlagene automatische
Anfrage wird nach einer Minute wiederholt.

**Übersetzen nach** folgt standardmäßig der Oberflächensprache und gilt für jede
Oberfläche. **Nur diese Sprachen übersetzen** und **Diese Sprachen niemals
übersetzen** überspringen Arbeit anhand der vom Anbieter erkannten Sprache; ein
Kommentar, der bereits in der Zielsprache ist, bleibt wie er ist und erhält keine
Übersetzung. Ein Kommentar in einer übersprungenen Sprache zeigt einen kurzen
Hinweis statt einer Übersetzung. **Fehlermeldungen ausblenden** hält
Anbieterfehler still; die Übersetzen-Schaltfläche bleibt für einen neuen Versuch
verfügbar.

Übersetzungen werden standardmäßig 24 Stunden lang zwischengespeichert, sodass
die Rückkehr zu einem Video oder das Zurückscrollen zu einem Kommentar sofort
geht. Der Tab **Cache** zeigt, wie viel Platz der Übersetzungs-Cache neben dem
Verlauf angesehener Videos belegt, und löscht einen von beiden allein oder beide
zusammen; 0 Stunden schaltet den Cache aus. Google Translate wird ohne Schlüssel
genutzt; DeepL, Microsoft Translator, OpenAI, Yandex Translate und ein
selbstgehostetes LibreTranslate sind mit eigenen Zugangsdaten verfügbar, die in
diesem Browser bleiben. Text wird nur dann an den gewählten Anbieter gesendet,
wenn du übersetzt oder der automatische Modus läuft; Einstellungen, der Cache und
die Sprachfilter bleiben lokal.

### Eigene CSS-Selektoren

Füge im Tab Oberfläche eigene CSS-Selektoren hinzu, um zusätzliche Elemente
auszublenden. Jeder Eintrag wird zu `selector { display: none !important }` im
generierten Stylesheet. Damit ein eingefügter Selektor nicht aus dieser Regel
ausbricht, ist die Eingabe auf 300 Zeichen und 50 Einträge begrenzt; Selektoren
mit `{`, `}`, `;`, `@`, einem Zeilenumbruch, einem Backslash oder einem
CSS-Kommentartrennzeichen (`/*`, `*/`) werden abgelehnt, ebenso leere und
doppelte Einträge.

### Protokoll

Der Tab **Protokoll** in den Einstellungen ist ein Diagnosejournal nur für die
aktuelle Sitzung: Aufzeichnungsstufen von **Aus** bis **Debug** (Standard
**Warnungen**), eine Live-Liste mit Filtern nach Stufe und Bereich, Suche,
Pause, Zähler pro Stufe, aufklappbare Details und Stack, Kopieren des
Gefilterten oder des ganzen Protokolls, Download als Text oder JSON und Leeren.
Der Puffer hält standardmäßig 1000 Einträge (100–5000), überlebt kein Neuladen
und verlässt diesen Browser nicht: Anfragekörper, Header, Cookies,
Kommentartexte und Autorennamen werden nicht aufgezeichnet. Breadcrumbs decken
Start, Navigation, Einstellungsänderungen, Feature-Start, HTTP-Anfragen, Theme
und UI-Aktionen ab, und jeder Eintrag trägt einen Bereich (`core`, `interface`,
`http`, `commentKit`, …) sowie bei Fehlern den Code `YP-####`.

## Einstellungen

Vom Userscript-Manager (GM-Speicher) unter `yp_settings_v1`
gespeichert; jede Option unten lebt im Feature-Schema, ein alter
Einstellungs-Blob wird beim Laden migriert und normalisiert.

- Öffne die Einstellungen über das Zahnrad in der Kopfzeile, über die
  **YouTube Plus**-Zeile im erweiterten Menü, über das Menü des
  Userscript-Managers oder mit `Ctrl+M`. Zahnrad, Menüzeile und Kürzel schalten
  das Fenster um.
- Das Fenster dockt rechts an und schiebt die Seite zur Seite, statt sie zu
  bedecken, sodass jede Änderung beim Bearbeiten sichtbar ist. Die Seite scrollt
  weiter und bleibt nutzbar; das Fenster ist nicht modal.
- Jede Änderung wird sofort auf der Seite vorausgeschaut. **Speichern** sichert
  und schließt; **Abbrechen**, die Schließen-Schaltfläche, `Escape`, das Zahnrad,
  die Menüzeile und `Ctrl+M` stellen die gespeicherten Einstellungen wieder her.
  **Zurücksetzen** schaut die Standards vor, ohne sie zu speichern.
- Ziehe die linke Kante des Fensters oder fokussiere es und nutze
  Links/Rechts/Pos1/Ende, um es zwischen 340 und 800 px zu skalieren. Es öffnet
  mit 640 px, und die Breite wird über Sitzungen hinweg gemerkt. Unter 400 px
  klappt die Tab-Leiste zu Symbolen zusammen. In einem Fenster in
  Telefonbreite (unter 720 px) füllt das Fenster die volle Breite, und die
  gemerkte Breite kehrt zurück, sobald das Fenster wieder wächst.
- Das Fenster öffnet auf dem zuletzt verwendeten Tab, auch nach einem Neuladen.
  Das Öffnen aus dem Kommentarfenster springt trotzdem direkt zum Tab
  Kommentare.
- Passend zu YouTube in hellem und dunklem Theme gestaltet, mit vertikaler
  Tab-Leiste und gleitendem aktivem Marker. Navigiere Tabs mit den Pfeiltasten
  oder fokussiere die Suche mit `/`. Jede Einstellungszeile leuchtet beim
  Überfahren mit einem weichen Akzent-Schleier auf, auf jedem Tab.
- Durchsuche alle Einstellungen und Kartenbeschreibungen, einschließlich noch
  nicht geöffneter Tabs; ein leeres Ergebnis zeigt einen Hinweis und ein
  **Suche löschen** mit einem Klick
- Der Tab Allgemein öffnet mit einem Live-Beispiel des Einstellungseintrags, dem
  `Ctrl+M`-Hinweis und einer Benachrichtigung in der gewählten Ecke. Er zeigt
  auch die entwürflich gewählte Sprache, damit du die Oberflächensprache vor dem
  Speichern siehst.
- **Kanäle → Start-Tab** öffnet einen Kanallink auf dem gewählten Tab — Videos,
  Shorts, Playlists, Live, Community oder Info — statt auf YouTubes Start. Jede
  Kanalwurzel funktioniert (`/@handle`, `/channel/ID`, `/c/name`, `/user/name`,
  einschließlich eines abschließenden `/featured`), und Query und Hash bleiben
  erhalten. Die Weiterleitung nutzt `replace`, sodass Zurück nicht durch sie
  zurückspringt; Tabs, Live-Seiten, Videos und Suche bleiben unberührt.
  **Standard** behält YouTubes Verhalten.
- Der Tab Darstellung gestaltet das Fenster und die ganze Seite: Theme, Akzent,
  Hintergrund, Schrift und Effekte, beim Bearbeiten auf einer Miniatur
  vorausgeschaut.
- Der Tab Übersetzung stellt den Anbieter, die Zielsprache, manuelle oder
  automatische Übersetzung, wo das Ergebnis erscheint und welche Oberflächen eine
  Schaltfläche erhalten ein; er schaut außerdem einen übersetzten Kommentar vor.
- Der Tab Cache sammelt, was das Skript auf diesem Gerät behält: Der
  Übersetzungs-Cache und der Verlauf angesehener Videos teilen sich eine
  Anzeige, mit einer Farbe und einem Wert für jede Entität, und können
  konfiguriert, einzeln oder zusammen gelöscht werden.
- Tab Sicherung: eine Zusammenfassung dessen, was eine Kopie enthält, die
  **gespeicherten** Einstellungen als JSON herunterladen oder kopieren — nie den
  vorausgeschauten Entwurf — dann aus einer abgelegten Datei oder eingefügtem
  Text wiederherstellen, der vor jeder Anwendung validiert wird; ein geschützter
  Reset stellt alle Standards wieder her
- Der Tab Protokoll ist ein Diagnoseprotokoll nur für die Sitzung: Wähle die
  Aufzeichnungsstufe, verfolge die Live-Liste mit Filtern nach Stufe und Bereich
  und Suche, öffne einen Eintrag für Details und Stack, kopiere die gefilterte
  Ansicht oder das ganze Protokoll, lade es als Text oder JSON herunter und
  leere es. Der Puffer hält 1000 Einträge und ist nach einem Neuladen leer.
- Tab Updates: die Höhepunkte jeder Version, die neueste zuerst, mit dem vollen
  Changelog einen Klick entfernt. Ein Punkt am Tab markiert eine Version, die du
  noch nicht geöffnet hast
- Tab Info: eine geführte Einführung — Version, Autor- und Repository-Links, die
  sechs Funktionsbereiche, Lizenz, Oberflächensprachen, ein Datenschutzhinweis
  und das vollständige Changelog
- Englisch, Russisch, Chinesisch, Spanisch, Portugiesisch, Deutsch, Französisch
  und Japanisch

## Entwicklung

```bash
npm install
npm test             # node:test-Unit-Tests
npm run build        # Produktions-Bundle → dist/ + ins Repository-Wurzelverzeichnis kopiert
npm run ci           # i18n-Prüfung + Build + Artefaktprüfung
```

Architektur und Funktionsrezepte: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Entwicklungsschleife und Selektorprüfung:
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Mitwirken

Beiträge sind willkommen. Lies [CONTRIBUTING.md](CONTRIBUTING.md) für Setup,
Konventionen und die Pull-Request-Checkliste; der Aufgaben-Backlog steht in
[TODO.md](TODO.md).

## Sicherheit

Melde Sicherheitslücken privat — siehe [SECURITY.md](SECURITY.md). Eröffne kein
öffentliches Issue für ein Sicherheitsproblem.

## Weitere Plus-Skripte

Derselbe Ansatz – ein Einstellungsfenster, dasselbe Aussehen – für andere Websites.

| Skript | Was es macht | Installieren |
| --- | --- | --- |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Übersetzung und ein Einstellungsfenster für Steam Store und Community. | [Installieren](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Übersetzung, Medien-Download und Oberflächen-Aufräumen für X. | [Installieren](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | Ein Einstellungsfenster und eine Vollbild-Galerie für Bilder in gerendertem Markdown. | [Installieren](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | Externe Filmwertungen und Oberflächen-Verbesserungen. | [Installieren](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Zusätzliche Spielinformationen und eine reichere Oberfläche. | [Installieren](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## Lizenz

[MIT](LICENSE).

Ein unabhängiges Projekt, nicht mit YouTube oder Google verbunden.
