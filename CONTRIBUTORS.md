# Community-Beiträge / Community contributions

Dieses Verzeichnis dokumentiert freiwillige Beiträge aus der MuPiBox-NG-Community. Die Zuordnung erfolgt anhand des öffentlichen GitHub-Nutzernamens und des zugehörigen Pull Requests, nicht anhand privater Kontaktdaten.

| Eingereicht | GitHub-Benutzer | Beitrag | Pull Request | Version |
| --- | --- | --- | --- | --- |
| 2026-12-09 | [@Striker62](https://github.com/Striker62) | **Bücherkiste und Wie lange noch?**: Admin-Hörspielauswahl mit stabilen Titelreferenzen; persönliche Türchenbilder, automatischer Hörspielstart und offene Türchen | [#143](https://github.com/splitti/MuPiBox-NG-Plugins/pull/143) | Bücherkiste 1.2.0-beta.16 / Countdown 1.2.0-beta.6 |
| 2026-11-29 | [@Striker62](https://github.com/Striker62) | **Wie lange noch?**: Kinder-Countdown mit Verwaltung, Zahlen/Uhr/Fingern, Ereignis-GIFs, Vorlagen und TTS; auf eigener Box erprobt | [#136](https://github.com/splitti/MuPiBox-NG-Plugins/pull/136) | 1.0.0 → 1.1.0 |
| 2026-11-06 | [@Striker62](https://github.com/Striker62) | **FotoSpaß**: USB-Kamera, Countdown, Malen/Accessoires, lokale Foto-Speicherung und Galerie mit Einzelbild-Löschung | [#4](https://github.com/splitti/MuPiBox-NG-Plugins/pull/4) | 0.4.2 |
| 2026-11-08 | [@Striker62](https://github.com/Striker62) | **Bücherkiste**: interaktives Kinderbücherregal, Bilderbuch-Reader und Erweiterung um eigene Bücher (inkl. SMB-Unterstützung) | [#8](https://github.com/splitti/MuPiBox-NG-Plugins/pull/8), [#12](https://github.com/splitti/MuPiBox-NG-Plugins/pull/12) | 0.2.19 → 0.2.25 |
| 2026-11-16 | [@splitti](https://github.com/splitti) | **Community Suite**: acht einheitliche MuPi-Cover (Mühlenmeister, Reversi, Rhythm, Würfelrennen, Dame-Duell, Hnefatafl, BeatBox, Soundquiz), mit OpenAI-Bildgenerierung erstellt | [#27](https://github.com/splitti/MuPiBox-NG-Plugins/pull/27) | 0.1.2 / 0.2.1 / Hnefatafl 0.1.1 |

| 2026-11-16 | [@splitti](https://github.com/splitti) | **Cover-Korrekturen**: eigenes Würfelrennen-Rennmotiv und weiße Unterkanten bei Schach, Kreuz & Kreis und 4er-Reihe entfernt | [#29](https://github.com/splitti/MuPiBox-NG-Plugins/pull/29) | Würfelrennen 0.2.2 / Schach 0.1.3 / Kreuz & Kreis 0.2.6 / 4er-Reihe 0.1.5 |

| 2026-11-19 | [@splitti](https://github.com/splitti) | **MuPi Run**: phasenabhängige Aktionssprites, Waldstrecke, goldene Noten und lokale Audio-Plätze | [#72](https://github.com/splitti/MuPiBox-NG-Plugins/pull/72) | 0.8.0 |

| 2026-12-09 | [@Striker62](https://github.com/Striker62) | **Phoniebox-Emulator**: fünf konfigurierbare Touch-Tasten mit Adminvorschau und optionalem Album-Favoriten | [#142](https://github.com/splitti/MuPiBox-NG-Plugins/pull/142), [#144](https://github.com/splitti/MuPiBox-NG-Plugins/pull/144) | 0.1.0-beta.2 → 0.2.0-beta.4 |

## Sicherheit und Aufnahme

Der Quellcode aus PR [#4](https://github.com/splitti/MuPiBox-NG-Plugins/pull/4) wurde am 06.11.2026 statisch auf verdächtige Netzwerkzugriffe, eingebettete Ressourcen und Host-API-Aufrufe geprüft. Es fanden sich keine unbeabsichtigten Internet-Datenübertragungen im eingereichten Code. Benötigte Host-Berechtigungen: `camera` und `photo-save` (keine `network`-Berechtigung). Nach der Aufnahme wurde die lokale SDK-Kopie an das öffentliche Haupt-SDK mit strenger Foto-ID-Prüfung angeglichen.

**Grenzen:** Es handelt sich um eine statische Codeprüfung, keine Garantie für Fehlerfreiheit oder einen unabhängigen Kamera-Hardwaretest. Der vom Erstbeitragenden ausgelöste ursprüngliche CI-Lauf erforderte eine Workflow-Freigabe (`action_required`). Die Aufnahme ins Repository ist keine automatische Freigabe für den offiziellen App-Katalog; dafür sind Paketvalidierung und ein geprüftes GitHub-Release mit korrektem SHA-256 erforderlich.

Beiträge unterliegen den Regeln von [CONTRIBUTING.md](CONTRIBUTING.md) und den Lizenzbedingungen dieses Repositories.
