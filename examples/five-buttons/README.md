# Phoniebox-Emulator

## Version 0.2.0

Aktualisierte Hauptmenü- und Katalogzuordnung im Manifest.


## 0.2.0-beta.5: Touch-Zoom gesperrt

Die feste Tastenfläche lässt sich nicht mehr per Zwei-Finger-Geste oder
Doppeltippen mit anschließendem Halten vergrößern. Die Sperre gilt auch
für freie Flächen und den Zurück-Pfeil. Textauswahl und Browser-Kontextmenü
bei langem Drücken sind deaktiviert. Normales Antippen und Tastaturbedienung
bleiben erhalten. Die Web-Verwaltung bleibt unverändert.

## 0.2.0-beta.4: Audio-Ausgabegerät prüfen

Meldet die Box beim Albumstart `playback unavailable`, weist die App darauf
hin, das ausgewählte Audio-Ausgabegerät und dessen Verbindung zu prüfen.
Der Fehlertext der Box bleibt sichtbar.


## 0.2.0-beta.3: genaue Fehlermeldung beim Albumstart

Bei einem abgewiesenen Albumstart zeigt die App den HTTP-Status und den
Fehlertext der Box. Sie behauptet nicht mehr pauschal, das Album sei geändert
oder entfernt. Die Referenzprüfung bleibt aktiv; kein ungeschützter Rückfall.
Die Ursache eines konkreten Browser-Fehlers muss mit dieser Boxmeldung
und dem Vergleich am Touchscreen eingegrenzt werden.


## 0.2.0-beta.2: optionaler Album-Favorit

Behebt `adminSettings: undeclared setting "favoriteAlbum"`: Album-Kennung,
Anzeigenamen und Titelrevision werden jetzt ausschließlich in deklarierten
Einstellungsfeldern gespeichert. Das Ein-/Ausblenden und die Album-Zuordnung
können zusammen gespeichert werden. Bestehende Tastenbelegungen bleiben erhalten.

In der **App-Verwaltung** unter **Optionaler Album-Favorit** ein Album
zuordnen, die zusätzliche Taste einblenden und **Änderungen speichern**.
Die Suche zeigt indizierte lokale und NAS-Alben/Hörspielordner der Box.
Nach erneutem Öffnen der App sitzt die zusätzliche Taste mit Stern unten
in der Mitte. Farbe und Form sind separat einstellbar. Ohne diese Option
bleibt die bisherige Anordnung mit fünf Tasten bestehen.

Die Taste **Favoriten abspielen** startet das gewählte Album von vorne.
Sie verändert keine globalen Favoriten der Box. Gespeichert wird eine
app-eigene Albumreferenz mit stabiler Kennung und Revision des ersten Titels,
keine Audiodatei oder Dateiadresse. Bei geänderten/entfernten Titeln muss das
Album erneut zugeordnet werden. Ausblenden erhält die Zuordnung; **Zuordnung
entfernen** entfernt nur den Verweis. Die Adminvorschau startet keine Musik.
Nach dem Start funktionieren Play/Pause, Vor/Zurück und Lautstärke wie gewohnt.
Verlassen der Fernbedienung stoppt das Album nicht.

Für die Album-Auswahl wird **NG 1.0.7-alpha.1 oder neuer** mit der neuen
Admin-Bibliotheks-Schnittstelle benötigt. Beim Update **Admin-Bibliothek lesen**
(`admin.library.read`) und **media-library-control** separat freigeben.
Die vorhandenen Rechte und Tasten bleiben erhalten. Die Album-Auswahl erfolgt
in der eigenen Adminseite; die allgemeinen Einstellungsfelder bieten nur
Ein-/Ausblenden, Form und Farbe an.

Testpaket zur Geräteabnahme, noch kein neuer Pull Request und kein Katalog-Update.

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
  der Box ab. Die optionale Stern-Taste startet das zugeordnete Album. Die App greift nicht direkt auf Dateien zu.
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
python3 tools/mupiapp.py pack examples/five-buttons dist/Phoniebox-Emulator-0.2.0-beta.4.mupiapp --exclude README.md
python3 tools/mupiapp.py validate dist/Phoniebox-Emulator-0.2.0-beta.4.mupiapp
```

Version 0.2.0-beta.4 wurde vom Beitragenden auf seiner Box erprobt. Automatisierte SDK- und
Browserprüfungen ersetzen keinen Test von Touchscreen und Audio auf der Box.
Quelltext und die selbst gezeichnete Fünf-Tasten-Grafik: MIT, siehe LICENSE.txt.
