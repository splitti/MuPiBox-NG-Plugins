# Community-App-Veröffentlichung: neun Apps

## Abgleich und Umfang

Basis ist der aktuelle öffentliche Plugin-Hauptzweig `54b6709e14587612d606423d0cb6ae32c16610a3`. Unser eigener Hauptstand und alle neun aktuellen App-Stände wurden zuvor gesichert. Der Release-Branch übernimmt gezielt die App-Quellen und ihre Tests; unveröffentlichte Änderungen anderer Apps und private Core-Quellen sind nicht enthalten. Die SDK-Dateien entsprechen dem öffentlichen SDK.

## Versionen und Zuordnungen

| App | Version | Hauptmenü | App-Katalog |
| --- | --- | --- | --- |
| Bücherkiste | 1.2.0 | Lernen | Musik & Audio |
| Phoniebox-Emulator | 0.2.0 | Werkzeuge | Musik & Audio |
| FotoSpaß | 1.3.1 | Kreativ | Kreativ |
| Wie lange noch? | 1.2.0 | Werkzeuge | Alltag & Information |
| MuPi-Wochenplan | 1.3.0 | Werkzeuge | Alltag & Information |
| MuPi-Escape | 0.1.0 | Lernen | Lernen |
| MuPi Party | 1.0.0 | Spiele | Spiele |
| MuPi Rechenspaß | 1.0.0 | Lernen | Lernen |
| MuPi Mathe-Mission | 0.1.0 | Lernen | Lernen |

Hauptmenü (`category`) und Kataloggruppe (`storeCategory`) stehen getrennt im Manifest. Bereits vom Besitzer gesetzte Hauptmenü-Zuordnungen werden nicht migriert. Der ältere Feed behält sein bisheriges Schema; neue Kataloggruppen werden nicht als unbekannte Felder in `apps.json` eingeschleust.

## Veröffentlichung und Kompatibilität

Alle neun Apps werden als validierte `.mupiapp`-Dateien gebaut. Acht Apps werden in den bestehenden kompatiblen Veröffentlichungsplan aufgenommen. MuPi-Wochenplan bleibt dort vorerst ausgenommen: Seine verpflichtende `timers`-Berechtigung benötigt NG 1.1.3-test.2 oder neuer; Stable 1.1.1 kennt diese Berechtigung nicht. Das Paket wird separat bereitgestellt. Vor einer automatischen Aufnahme des Wochenplans muss der Host-Maintainer einen für ältere Leser kompatiblen Katalogweg bestätigen. Timer werden weder entfernt noch durch eine vorgetäuschte Browserfunktion ersetzt.

Der offizielle Katalog und die offiziellen Release-Assets entstehen erst nach Maintainer-Review, Merge nach `main` und erfolgreichem Veröffentlichungsworkflow. Bestehende veröffentlichte Assets und Prüfsummen werden nicht überschrieben.

## Konkrete Änderungen

- Bücherkiste: Wiedergabe zugeordneter eigener Seiten- und Cover-Aufnahmen über die öffentliche Host-Schnittstelle; Stoppen bei Seitenwechsel und Verlassen; bestehende Hörspiel-Steuerung bleibt erhalten.
- Wochenplan: Wochenübersicht, Kalender, Stundenplan, Uhrzeiten, Vorlauf und Erinnerungen; eigene Nachrichten je Magnet mit Aufnahme, Anhören, Zuordnen und Speichern.
- Phoniebox-Emulator: Touch-Zoom und Browser-Langdruckgesten auf der gesamten Kinderansicht gesperrt.
- MuPi-Escape, MuPi Party, MuPi Rechenspaß und MuPi Mathe-Mission: Übernahme der zuvor erprobten Stände mit optimierten Bildern und eigener Web-Verwaltung.
- Alle neun Apps erhalten die vereinbarten Hauptmenü- und Katalogzuordnungen.

## Bild- und Audioherkunft

Der öffentliche Wochenplan enthält nur die selbst erzeugten Trikot-Magnete, keine offiziellen Vereins- oder Verbandslogos. Magnet-IDs, Vereinsnamen und geplante Termine bleiben kompatibel. Die bisherige Fassung mit Logos bleibt im eigenen Git gesichert. Generierte Originalbilder und Audio-Dateien sowie vorhandene Lizenzhinweise der Apps bleiben erhalten. Es wurden für diese Veröffentlichung keine neuen Musikdateien erzeugt.

## Offene Aufnahme-Praxistests

Die Aufnahmeverwaltung und Wiedergabe sind implementiert und automatisiert geprüft. Der Gerätetest mit angeschlossenem Mikrofon und hörbarer Ausgabe auf der Box steht für Bücherkiste und Wochenplan noch aus. Bitte die Aufnahme-Funktion entsprechend als noch nicht praktisch abgenommen behandeln. Neue Aufnahme-Freigaben werden ausdrücklich bestätigt. Für die eigene Aufnahme-Wiedergabe ist NG 1.1.3-test.2 oder neuer erforderlich.

## Prüfungen

- 262 appbezogene Node-Tests des endgültigen öffentlichen Stands erfolgreich.
- Vollständige Python-Prüfung: 131 Tests erfolgreich, 32 umgebungs-/gerätebedingte Überspringungen auf Windows. Der Symlink-Sicherheitstest läuft auf Linux weiterhin vollständig.
- Wochenplan-Browserprüfung: Schubladen und alle 98 Magnete auf 800×480 und 480×320 erfolgreich.
- Alle neun Release-Pakete gebaut und validiert, jeweils unter 25 MB; genaue Größen und SHA-256-Digests in `dist/community-release/packages.json`.
- Mathe-Mission: Laufzeit 800×480, Antwortauswahl 480×320 und Verwaltung 1000×800 erfolgreich. Aufnahmeverwaltung und zwei aufeinanderfolgende Erinnerungsnachrichten im Browser erfolgreich.
