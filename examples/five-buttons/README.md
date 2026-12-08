# Phoniebox-Emulator

Eine Touch-Frontplatte im Stil einer klassischen Musikbox: drei plastische
Tasten oben, zwei mittig darunter. Die App steuert den vorhandenen MuPiBox-Player
und startet keine eigene Musik. Für einen 5-Zoll-Touchscreen gedacht; auch mit
Maus und Tastatur bedienbar, im Quer- und Hochformat.

| Position | Standardfarbe | Funktion |
| --- | --- | --- |
| Oben links | Grün | Vorheriger Titel |
| Oben Mitte | Gelb | Play / Pause |
| Oben rechts | Rot | Nächster Titel |
| Unten links | Blau | Leiser |
| Unten rechts | Weiß | Lauter |

Die Voreinstellung zeigt keine Symbole, damit die Frontplatte möglichst wie
die echten Tasten aussieht. Die sichtbare Zurück-Taste links oben verlässt die
App. Das Verlassen oder Pausieren dieser Fernbedienung stoppt den Box-Player
nicht. Beim Öffnen der App wird keine Musik gestartet.

## 0.1.0-beta.2: Vorschau in der Verwaltung

Alle Verwaltungsdateien liegen direkt im Adminordner. Die Vorschau und die
Felder für Farbe, Form und Funktion benötigen keine Zugriffe auf Dateien
außerhalb dieses Ordners. Vorhandene Einstellungen bleiben erhalten.

## Einrichtung

Das `.mupiapp`-Paket in der MuPiBox-App-Verwaltung hochladen und `storage`
sowie `playback-control` freigeben. Die Box muss die dokumentierten Methoden
`config.get`, `playback.transport` und optional `playback.control` sowie
eigene Adminseiten unterstützen (öffentliche SDK-Revision 1.2 als Grundlage).
Fehlende Rechte oder Funktionen werden sichtbar gemeldet, nicht umgangen.

Bei der installierten App **App-Verwaltung öffnen** wählen. Die Vorschau
zeigt Änderungen an, ohne den Player zu bedienen. Für jede Taste können
Farbe, Form (rund, abgerundet, eckig) und Funktion gewählt werden. Weitere
Funktionen: Stopp oder ohne Funktion. Symbole sind optional zuschaltbar,
auch die Farbe der Hintergrundplatte ist anpassbar.

**Änderungen speichern**, anschließend die Touch-App schließen und neu
öffnen. Auch beim Fortsetzen nach einer Laufzeitpause wird die Konfiguration
neu gelesen. „Standardbelegung laden“ ändert zunächst nur den Entwurf und
muss ebenfalls gespeichert werden. Parallel geänderte Einstellungen werden
nicht still überschrieben. Fehlgeschlagene Speichervorgänge behalten den
Entwurf; die Adminseite benutzt keine zusätzlichen Anmeldedaten.

Alternativ stehen die gleichen Werte im deklarativen Einstellungsformular
der App bereit. Farben dort als `#RRGGBB` eingeben; ungültige Werte werden in
der Anzeige durch die zugehörigen Standardwerte ersetzt.

## Grenzen und Verhalten

- Die Wirkung von Vor/Zurück hängt von der aktiven Quelle und Warteschlange
  der Box ab. Die App wählt keine Hörspiele aus und greift nicht auf Dateien zu.
- Lauter/Leiser verwenden die Host-Schritte und die bestehenden Lautstärke-
  und Elternschutzgrenzen. Stopp ist nicht bei jeder Quelle verfügbar.
- Jeder Klick sendet höchstens einen Befehl. Während eines laufenden Befehls
  werden weitere Klicks nicht vorgemerkt. Halten wiederholt keine Befehle.
- Browser-Vorschauen ohne Host zeigen das Design und melden beim Antippen,
  dass Player-Steuerung nur auf der Box verfügbar ist. Keine vorgetäuschte
  Wiedergabe oder Lautstärkeänderung.
- Alle Dateien, Symbole und selbst gezeichneten Grafiken sind im Paket.
  Keine externen Dienste, keine GPIO-/Datei-/Netzwerkrechte.

## Entwicklung

```sh
node --test tests/test_five_buttons.cjs
python3 tools/mupiapp.py pack examples/five-buttons dist/Phoniebox-Emulator-0.1.0-beta.2.mupiapp --exclude README.md
python3 tools/mupiapp.py validate dist/Phoniebox-Emulator-0.1.0-beta.2.mupiapp
```

Version 0.1.0-beta.2 ist ein erster Teststand. Automatisierte SDK- und
Browserprüfungen ersetzen keinen Test von Touchscreen und Audio auf der Box.
Quelltext und die selbst gezeichnete Fünf-Tasten-Grafik: MIT, siehe LICENSE.txt.
