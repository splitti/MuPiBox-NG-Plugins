# MuPiBox-NG-Plugins – Entwicklungsstatus

Automatisch aus öffentlichen GitHub-Daten erzeugt. Ein Testrelease ist keine Stable-Freigabe. Fehlende oder veraltete Bewertungen werden ausdrücklich markiert.

**Offene Issues: 6 · Offene PRs: 3**

## Offene Vorgänge

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#160](https://github.com/splitti/MuPiBox-NG-Plugins/issues/160) | &#91;Feature&#93; Eigene Aufnahmen und Sprachausgabe in gekoppelten App-Webansichten auf dem Tablet abspielen | Feature | In Umsetzung | Maintainer | Der erste Schritt für eigene Aufnahmen wurde in MuPiBox-NG PR #153 gemergt. Wiedergabe auf einem gekoppelten Tablet und die Unterstützung in den betroffenen Apps prüfen. Sprachausgabe bleibt separat. | – | – |
| [#156](https://github.com/splitti/MuPiBox-NG-Plugins/issues/156) | Sitzung abgelaufen. App neu öffnen | Bug | Anwender bestätigt | Maintainer | Die neue Meldung nach App-Update ist für den Anwender in NG 1.1.3-test.2 verständlich. Freigabe offen. Die Meldung benennt das Update nicht als Ursache. | – | 1.1.3-test.2 |
| [#154](https://github.com/splitti/MuPiBox-NG-Plugins/issues/154) | &#91;Feature&#93; SDK Funktion zur Abfrage des app Status | Feature | Entscheidung nötig | Maintainer | Aktiv/Inaktiv für die eigene App genügt. Host- und SDK-Vertrag sowie erlaubte Aufrufkontexte vor Umsetzung festlegen. | – | – |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | Im Testrelease | Maintainer / Anwender | Host und SDK unterstützen eigene Aufnahmen ab NG 1.1.3-test.2. Plugin-PR #161 ergänzt Bücherkiste und Wochenplan. Offizielle Katalogfreigabe und Nachtest am Gerät offen. | [#155](https://github.com/splitti/MuPiBox-NG-Plugins/pull/155), [#161](https://github.com/splitti/MuPiBox-NG-Plugins/pull/161) | 1.1.3-test.2 |
| [#106](https://github.com/splitti/MuPiBox-NG-Plugins/issues/106) | MuPi Run: 1:1 Qt-Quick-Port und reproduzierbarer Web-vs-Native-Benchmark | Technik | Blockiert | Entwicklung | Isolierte native Laufzeit/Host-SDK und fairen Gerätevergleich abschließen. | [#107](https://github.com/splitti/MuPiBox-NG-Plugins/pull/107) | – |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Bugs

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#156](https://github.com/splitti/MuPiBox-NG-Plugins/issues/156) | Sitzung abgelaufen. App neu öffnen | Bug | Anwender bestätigt | Maintainer | Die neue Meldung nach App-Update ist für den Anwender in NG 1.1.3-test.2 verständlich. Freigabe offen. Die Meldung benennt das Update nicht als Ursache. | – | 1.1.3-test.2 |

## Feature Requests

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#160](https://github.com/splitti/MuPiBox-NG-Plugins/issues/160) | &#91;Feature&#93; Eigene Aufnahmen und Sprachausgabe in gekoppelten App-Webansichten auf dem Tablet abspielen | Feature | In Umsetzung | Maintainer | Der erste Schritt für eigene Aufnahmen wurde in MuPiBox-NG PR #153 gemergt. Wiedergabe auf einem gekoppelten Tablet und die Unterstützung in den betroffenen Apps prüfen. Sprachausgabe bleibt separat. | – | – |
| [#154](https://github.com/splitti/MuPiBox-NG-Plugins/issues/154) | &#91;Feature&#93; SDK Funktion zur Abfrage des app Status | Feature | Entscheidung nötig | Maintainer | Aktiv/Inaktiv für die eigene App genügt. Host- und SDK-Vertrag sowie erlaubte Aufrufkontexte vor Umsetzung festlegen. | – | – |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | Im Testrelease | Maintainer / Anwender | Host und SDK unterstützen eigene Aufnahmen ab NG 1.1.3-test.2. Plugin-PR #161 ergänzt Bücherkiste und Wochenplan. Offizielle Katalogfreigabe und Nachtest am Gerät offen. | [#155](https://github.com/splitti/MuPiBox-NG-Plugins/pull/155), [#161](https://github.com/splitti/MuPiBox-NG-Plugins/pull/161) | 1.1.3-test.2 |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Offene Pull Requests

| PR | Thema | Status | Wartet auf | Nächster Schritt | Zuordnung |
| --- | --- | --- | --- | --- | --- |
| [#161](https://github.com/splitti/MuPiBox-NG-Plugins/pull/161) | Release nine community apps with menu/store categories and recording support | PR – Review | Maintainer | Sieben CI-Prüfungen erfolgreich. Maintainer-Review, Geräteprüfung von Aufnahme und Wiedergabe und Freigabe für den offiziellen Katalog offen. | Mit Issue verknüpft |
| [#158](https://github.com/splitti/MuPiBox-NG-Plugins/pull/158) | Keep Blob reads of the Bücherkiste browser test in memory | PR – Entwurf | Maintainer | PR und Tests prüfen; keine automatische Freigabe | Eigenständiger PR / Zuordnung prüfen |
| [#135](https://github.com/splitti/MuPiBox-NG-Plugins/pull/135) | feat: add Audiobookshelf sync and on-demand offline cache plugin | Änderungen verlangt | Entwicklung / Beitragender | Security-Review: Host-Provider-Architektur statt externer systemd-/IPC-Lösung prüfen. Nicht unverändert mergen. | Eigenständiger PR / Zuordnung prüfen |

## Zuletzt geschlossene Issues (max. 20)

Geschlossen bedeutet nicht automatisch veröffentlicht oder praktisch abgenommen.

| Issue | Thema | Schließgrund | Datum |
| --- | --- | --- | --- |
| [#149](https://github.com/splitti/MuPiBox-NG-Plugins/issues/149) | Zuordnung der Apps zu kategorien | completed | 2026-12-24 |
| [#148](https://github.com/splitti/MuPiBox-NG-Plugins/issues/148) | Touch screen startet ohne ersichtlichen grund beim langen drücken auf die touch oberfläche neu. | completed | 2026-12-24 |
| [#138](https://github.com/splitti/MuPiBox-NG-Plugins/issues/138) | Admin-SDK: lokale/NAS-Hörspiele für Bücherkiste und Adventskalender auswählen | completed | 2026-12-17 |
| [#145](https://github.com/splitti/MuPiBox-NG-Plugins/issues/145) | MuPi Weather – child-friendly three-day forecast | completed | 2026-12-15 |
