# MuPi Rechenspaß · 1.0.0

Eine bunte Community-App zum Rechnen, Sortieren und Entdecken mit MuPi.
App-ID: `community.rechenspass`. Bedienbar mit Touchscreen oder Maus, auch in der Webansicht der Box.
Noch kein offizieller Katalogeintrag.

## Rechnen

- **Plus:** Zwei Bäume zeigen die Ausgangsmengen. Bei der richtigen Antwort wandern die Äpfel in den Ergebniskorb.
- **Minus:** Weggenommene Äpfel sind zunächst markiert. Nach der richtigen Antwort wandern sie in den Korb; das Ergebnis bleibt am Baum.
- **Mal:** Autos stehen auf getrennten Fahrspuren, Äpfel in übersichtlichen grünen Reihen. Der Tauschpfeil wechselt Reihen und Spalten, ohne das Ergebnis zu verändern.
- **Geteilt:** Autos gleichmäßig auf Straßen oder Äpfel in geflochtene Körbe verteilen. Erst bei vollständiger, gleichmäßiger Verteilung werden die Antworttasten freigegeben.

Je nach Einstellung werden Äpfel, Autos oder beide Motive verwendet. Im gemischten Modus zeigen die ersten Plus-/Minus-Aufgaben die Gartenansicht. Die Gartenanimation gehört zu den Apfelaufgaben.

Gegenstände lassen sich zum Mitzählen antippen. Beim Verteilen kann man ziehen oder erst einen Gegenstand und danach das Ziel antippen. Falsche Antworten geben Hilfe; die nächste Aufgabe startet erst über den Weiter-Pfeil.

## Sortieren

Vier Lernbereiche mit großen, plastisch gestalteten Zielzeichen:

- **Farben:** Autos zur passenden Farbe legen.
- **Formen:** Kreise, Dreiecke und gegebenenfalls Vierecke zuordnen.
- **Größen:** Gleichfarbige Äpfel nach klein/groß, optional klein/mittel/groß sortieren.
- **Mengen:** Kärtchen mit einem, zwei oder drei Gegenständen zu gleich vielen Punkten legen.

Innerhalb einer Aufgabe wird nur das jeweilige Lernmerkmal verändert. Jedes Ziel erhält ein bis drei Kärtchen. Farben, Formen und Punktmengen wechseln bei zwei Zielfeldern ihre Auswahl; Größenfelder bleiben aufsteigend geordnet. Im gemischten Mengenmodus wechseln Äpfel und Autos. Inhaltlich identische Aufgaben direkt hintereinander werden im selben Lernbereich vermieden, auch beim Zurückwechseln.

## Verwaltung und Sprache

In der MuPiBox-Administration **Community-Apps → MuPi Rechenspaß → App-Verwaltung öffnen**.

Eltern können alle acht Lernbereiche einzeln freischalten, den Zahlenraum **5, 10 oder 20**, das Motiv, die Anzeige der Gleichung, das Vorlesen sowie zwei oder drei Sortierziele wählen. Reiner Sortierbetrieb ist möglich. Einstellungen werden mit Vorschau und Bestätigung des gespeicherten Standes bearbeitet; konkurrierende Änderungen in der Verwaltung werden erkannt.

Die Lautsprechertaste liest die Aufgabe erneut vor, das Fragezeichen gibt Hilfe. Sprache verwendet die eingerichtete TTS-Funktion der Box und wird auch bei Bedienung in der Webansicht auf der Box ausgegeben. Ohne verfügbare TTS bleibt die App bedienbar.

## Bedienung und Unterbrechungen

Zurück führt über die öffentliche SDK zur Box. Bei Unterbrechungen pausiert die Bedienung. Animationen werden bei Aufgabenwechsel oder Pause bereinigt; bei reduzierter Bewegung erscheinen die Ergebnisse ohne Fluganimation. Die App verwendet keine Kamera, kein Mikrofon, keine privaten Core-APIs und keine externen Bilddienste.

Bestehende Einstellungen bleiben beim Update erhalten. Eine laufende Aufgabe und ihre Markierungen sind Sitzungszustand und werden nicht als dauerhafter Lernfortschritt gespeichert.

## Bilder und Größe

Alle Motive liegen lokal im Paket. Die Rasterbilder sind proportional verkleinert, ohne Beschnitt, Neuzeichnung oder Palettenreduzierung:

| Datei | Auflösung |
| --- | --- |
| App-Icon | 192 × 192 |
| Cover | 512 × 512 |
| Gartenhintergrund | 1279 × 720 |
| Bildbogen für Baum, Korb und Apfel | 1152 × 384 |

Sortierzeichen, Autos und Bedienelemente verwenden lokale SVG-Grafiken; Straßen entstehen aus CSS. Bildherkunft: [ARTWORK.md](ARTWORK.md). Lizenz: [LICENSE.txt](LICENSE.txt).

## Installation und Entwicklung

Das Paket **MuPi-Rechenspass-1.0.0.mupiapp** über den Datei-Upload für eigene Community-Apps installieren und die angezeigten Berechtigungen bestätigen. Nach einem Update bereits geöffnete App-Fenster schließen und neu starten.

Die Oberfläche unterstützt Querformat ab 480 × 320 Pixel; 800 × 480 ist die Hauptansicht. Modelltests und Browserprüfungen verwenden die ausgelieferten Skripte und eine simulierte öffentliche SDK. Ton und das reale Touch-Verhalten zusätzlich auf der Box prüfen.

```sh
python tools/mupiapp.py pack examples/mupi-rechenspass dist/MuPi-Rechenspass-1.0.0.mupiapp --exclude README.md --exclude ARTWORK.md
python tools/mupiapp.py validate dist/MuPi-Rechenspass-1.0.0.mupiapp
node --test tests/test_rechenspass.cjs
```
