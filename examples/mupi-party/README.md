# MuPi Party · 1.0.0

Version 1.0.0 · eigenständig installierbare Community-App; noch kein offizieller Katalogeintrag.
ID `community.mupi-party`. Offline-Spiele, eigene Motive und zwei Originalmelodien.

## Drei Spiele

- **Stopptanz:** Musik läuft für zufällige Zeitspannen, dann wird pausiert.
  Niemand scheidet aus. Der Bildschirm-Buzzer kann den Wechsel ebenfalls auslösen.
  Wahlweise mitgelieferte Partymelodie oder ein in der Verwaltung gewählter
  indizierter lokaler/NAS-Titel der Box. Bibliotheksstart verwendet gespeicherte
  Track-ID und Revision; Pause/Fortsetzen prüfen zuvor Warteschlangensitzung und
  Titel. Bei geändertem Titel wird das Spiel mit Hinweis unterbrochen.
- **Bilderraten:** 3×3 oder 4×4 Felder auf einem quadratischen, ausgefüllten
  Bildfeld. Ein Bild wird passend zugeschnitten, ohne freie seitliche Kacheln.
  Buzzern hält das Aufdecken an. Spielleitung bestätigt, deckt weiter auf oder
  löst auf. Eigene Bilder lassen sich dazumischen oder ausschließlich verwenden.
- **Was fehlt?:** Drei, vier oder sechs Bilder auf begrenzten Karten merken.
  Nach kurzer Verdeckung fehlt eines. Buzzern und benennen; die Spielleitung
  bestätigt oder lässt dieselben Bilder nochmals merken. Keine Spracherkennung.

## Spielwechsel und Sprache

Ein Spielwechsel leert sofort die vorige Spielfläche. Bei aktiver Sprachregel
erscheint die neue Einführung mit **Direkt spielen** zum Überspringen. Kürzere
Ansagen werden mit `tts.prepare` vorbereitet, sofern verfügbar. Die Dauer der
Erzeugung hängt von der TTS-Konfiguration der Box ab; sofortige Sprachausgabe
kann die App nicht garantieren. Automatische Ansagen sind bei neuen Installationen
ausgeschaltet und in der Verwaltung einschaltbar. Bestehende Einstellungen bleiben
erhalten. Die Notentaste fordert die Regeln ausdrücklich an, auch ohne automatische
Ansagen. Abgebrochene/übersprungene Ansagen starten keine alte Spielrunde nach.

## Box-Musik und Grenzen

In der Verwaltung **Stopptanz · Lied von der Box → Lied auswählen**, Ordner und
Titel auswählen, danach speichern und die App neu öffnen. Zusätzliche Rechte
`media-library-control`, `playback`, `playback-control` und Admin `library.read`
müssen freigegeben sein. Die öffentliche Bibliothekswiedergabe startet ab dem
Titel; folgende Titel können weiterlaufen. Spotify ist hier keine Auswahlquelle.

Bei mitgelieferter Musik verwendet die App nur ihre eigene Audio-Stimme.
Bei Box-Musik steuert sie während des Stopptanz-Spiels den globalen Player nach
Statusprüfung. Prüfung und Player-Befehl sind in der öffentlichen SDK nicht
atomar; ein gleichzeitig gestarteter fremder Titel ist nicht vollständig absicherbar.
Beim bewussten Verlassen über Zurück oder Zur Spielauswahl wird das Stopptanz-Lied
nach derselben Prüfung pausiert, auch wenn der Start noch aussteht. Ein bereits
geänderter Titel bleibt unangetastet. Lifecycle-Pause und Fehlerbereinigung steuern
den globalen Player weiterhin nicht automatisch. Bei einer fehlgeschlagenen Prüfung
wird ein Hinweis angezeigt; gegebenenfalls bewusst am Drehregler pausieren.
Wiederaufnahme erfolgt ausdrücklich über **Weiterspielen**; ein Box-Lied beginnt
dabei erneut. Fehler wegen fehlendem Ausgabegerät weisen auf dessen Verbindung hin.

## Eigene Ratebilder

Verwaltung: **Bilderraten · Eigene Bilder**. JPEG, PNG oder WebP bis 8 MiB werden
signaturgeprüft, auf maximal 1280 Pixel und 2 MiB begrenzt und als JPEG gespeichert.
Bis zwölf eigene Bilder. Titel sind die Lösung für die Spielleitung. Lange Titel
mit vielen Sonderzeichen können zur Einhaltung der SDK-Grenzen gekürzt werden.
**Nur meine eigenen Bilder verwenden** setzt mindestens ein Bild voraus.

Dateien: `CommunityApps/community.mupi-party/images/`. Jeder Upload legt eine
neue Datei an. Erst **Änderungen speichern** übernimmt die Zuordnungen mit
Revisionsprüfung. Entfernen löst die Zuordnung; hochgeladene Dateien werden nicht
ungefragt gelöscht. Ein verworfener Entwurf kann daher Bilddateien zurücklassen.

## Bedienung und Hardware

Touch-Buzzer, Leertaste/Enter oder weitergeleitete A-/Start-Controller-Ereignisse.
Back/Escape führt zur Auswahl und danach zur Box. Während einer Pause stehen
Timer still; Rätselfortschritt bleibt erhalten. Der Drehregler wird nicht direkt
gelesen. Erst wenn der Host den Druck als Eingabe weitergibt, kann er als Buzzer
dienen. Bluetooth-ESP-Buzzer und konkrete Drehregler-Anbindung sind ungetestet.

Keine privaten Core-APIs, kein Netzwerk und keine Mikrofonaufnahme. Eigene Bilder
verwenden ausschließlich `shared-assets` und den Admin-Ordner `images`.

## Gestaltung und Tests

Neuer Party-Hintergrund mit MuPi, Luftballons und Konfetti: `assets/party-background.png`.
Icon/Cover: `assets/cover.png`. Mit dem integrierten Bildwerkzeug erzeugt;
Referenz und Prompts in ARTWORK.md. Originale SVG-Motive und synthetisierte Melodien,
Lizenz siehe LICENSE.txt.

`node --test tests/mupi-party.test.cjs` prüft Regeln, Einstellungen, Audio-Rennen
und Bibliothekssitzungen. `python -X utf8 tools/test_mupi_party_browser.py` prüft
800×480 und 480×320, langsame/übersprungene TTS, Kartenmaße und Admin-Speicherung
mit simuliertem SDK. Echte Audio-/Touch-/Bibliotheks-Abnahme auf der Box bleibt nötig.
Die Originalmelodien sind als lokale WAV-Dateien unter `assets/audio/` enthalten.

Paket: `python tools/mupiapp.py pack examples/mupi-party dist/MuPi-Party-1.0.0.mupiapp --exclude README.md --exclude ARTWORK.md`.

Die enthaltenen Rasterbilder sind platzsparend verkleinert: Cover 512 × 512 Pixel, Hintergrund maximal 1280 × 720 Pixel. Motive und Bildausschnitte bleiben erhalten. Die Spielmotive sind weiterhin skalierbare SVG-Bilder.
