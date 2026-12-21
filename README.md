# MuPiBox-NG-Plugins – Entwicklungsstatus

Automatisch aus öffentlichen GitHub-Daten erzeugt. Ein Testrelease ist keine Stable-Freigabe. Fehlende oder veraltete Bewertungen werden ausdrücklich markiert.

**Offene Issues: 7 · Offene PRs: 6**

## Offene Vorgänge

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#156](https://github.com/splitti/MuPiBox-NG-Plugins/issues/156) | Sitzung abgelaufen. App neu öffnen | Bug | PR – Entwurf | Maintainer | Anwender meldet den Hinweis direkt nach einem App-Update. NG #106 präzisiert den Text. CI grün. Review und Touchscreen-Prüfung offen. | – | – |
| [#154](https://github.com/splitti/MuPiBox-NG-Plugins/issues/154) | &#91;Feature&#93; SDK Funktion zur Abfrage des app Status | Feature | Entscheidung nötig | Maintainer | Aktiv/Inaktiv für die eigene App genügt. Host- und SDK-Vertrag sowie erlaubte Aufrufkontexte vor Umsetzung festlegen. | – | – |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | PR – Entwurf | Maintainer | Wiedergabe eigener Aufnahmen in NG #105 und SDK #155. Codeprüfungen grün. CLA, Review und Gerätetest offen. | [#155](https://github.com/splitti/MuPiBox-NG-Plugins/pull/155) | – |
| [#149](https://github.com/splitti/MuPiBox-NG-Plugins/issues/149) | Zuordnung der Apps zu kategorien | Bug | PR – Entwurf | Maintainer | SDK-Entwurf #151 und kompatible Metadaten im Host-Entwurf NG #97 prüfen. Anzeige auf der Box abnehmen. | [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | – |
| [#148](https://github.com/splitti/MuPiBox-NG-Plugins/issues/148) | Touch screen startet ohne ersichtlichen grund beim langen drücken auf die touch oberfläche neu. | Bug | Gemergt | Maintainer | Fix in NG #74. Test-Backport #75 und Sammelentwurf NG #93 enthalten die Änderung. Review, Geräteabnahme und Testveröffentlichung offen. | – | – |
| [#106](https://github.com/splitti/MuPiBox-NG-Plugins/issues/106) | MuPi Run: 1:1 Qt-Quick-Port und reproduzierbarer Web-vs-Native-Benchmark | Technik | Blockiert | Entwicklung | Isolierte native Laufzeit/Host-SDK und fairen Gerätevergleich abschließen. | [#107](https://github.com/splitti/MuPiBox-NG-Plugins/pull/107) | – |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Bugs

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#156](https://github.com/splitti/MuPiBox-NG-Plugins/issues/156) | Sitzung abgelaufen. App neu öffnen | Bug | PR – Entwurf | Maintainer | Anwender meldet den Hinweis direkt nach einem App-Update. NG #106 präzisiert den Text. CI grün. Review und Touchscreen-Prüfung offen. | – | – |
| [#149](https://github.com/splitti/MuPiBox-NG-Plugins/issues/149) | Zuordnung der Apps zu kategorien | Bug | PR – Entwurf | Maintainer | SDK-Entwurf #151 und kompatible Metadaten im Host-Entwurf NG #97 prüfen. Anzeige auf der Box abnehmen. | [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | – |
| [#148](https://github.com/splitti/MuPiBox-NG-Plugins/issues/148) | Touch screen startet ohne ersichtlichen grund beim langen drücken auf die touch oberfläche neu. | Bug | Gemergt | Maintainer | Fix in NG #74. Test-Backport #75 und Sammelentwurf NG #93 enthalten die Änderung. Review, Geräteabnahme und Testveröffentlichung offen. | – | – |

## Feature Requests

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#154](https://github.com/splitti/MuPiBox-NG-Plugins/issues/154) | &#91;Feature&#93; SDK Funktion zur Abfrage des app Status | Feature | Entscheidung nötig | Maintainer | Aktiv/Inaktiv für die eigene App genügt. Host- und SDK-Vertrag sowie erlaubte Aufrufkontexte vor Umsetzung festlegen. | – | – |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | PR – Entwurf | Maintainer | Wiedergabe eigener Aufnahmen in NG #105 und SDK #155. Codeprüfungen grün. CLA, Review und Gerätetest offen. | [#155](https://github.com/splitti/MuPiBox-NG-Plugins/pull/155) | – |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Offene Pull Requests

| PR | Thema | Status | Wartet auf | Nächster Schritt | Zuordnung |
| --- | --- | --- | --- | --- | --- |
| [#157](https://github.com/splitti/MuPiBox-NG-Plugins/pull/157) | Draw the piano only when something changes | PR – Entwurf | Maintainer | SDK-/App-CI grün. Vor dem Merge Sicherheits-/Lizenzcheck und Messung auf einem Raspberry Pi durchführen; Merge würde 0.1.4 automatisch in den Katalog veröffentlichen. Kein manueller Release. | Eigenständiger PR / Zuordnung prüfen |
| [#155](https://github.com/splitti/MuPiBox-NG-Plugins/pull/155) | Add playback of own recordings to the public SDK | PR – Entwurf | Maintainer | SDK für Wiedergabe eigener Aufnahmen. Abhängig von #152 und NG #105. SDK-CI grün. Review und Gerätetest offen. | Mit Issue verknüpft |
| [#153](https://github.com/splitti/MuPiBox-NG-Plugins/pull/153) | Test the cover memory fallback and repeated taps | PR – Entwurf | Maintainer | Regressionstests für Cover-Fallback und wiederholtes Antippen. SDK-CI grün. Review offen. | Eigenständiger PR / Zuordnung prüfen |
| [#152](https://github.com/splitti/MuPiBox-NG-Plugins/pull/152) | Add the timer interface to the public SDK | PR – Entwurf | Maintainer | Timer-Vertrag, SDK und Packager abgeglichen. CI grün. Anwender bestätigt alle drei Ablauf-Szenarien in NG #30. Maintainer-Review offen. | Eigenständiger PR / Zuordnung prüfen |
| [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | Support optional store categories in plugin manifests | PR – Entwurf | Maintainer | SDK- und Beispiel-CI grün. Draft prüfen und öffentliche Feed-Kompatibilität mit älteren NG-Hosts klären. | Mit Issue verknüpft |
| [#135](https://github.com/splitti/MuPiBox-NG-Plugins/pull/135) | feat: add Audiobookshelf sync and on-demand offline cache plugin | Änderungen verlangt | Entwicklung / Beitragender | Security-Review: Host-Provider-Architektur statt externer systemd-/IPC-Lösung prüfen. Nicht unverändert mergen. | Eigenständiger PR / Zuordnung prüfen |

## Zuletzt geschlossene Issues (max. 20)

Geschlossen bedeutet nicht automatisch veröffentlicht oder praktisch abgenommen.

| Issue | Thema | Schließgrund | Datum |
| --- | --- | --- | --- |
| [#138](https://github.com/splitti/MuPiBox-NG-Plugins/issues/138) | Admin-SDK: lokale/NAS-Hörspiele für Bücherkiste und Adventskalender auswählen | completed | 2026-12-17 |
| [#145](https://github.com/splitti/MuPiBox-NG-Plugins/issues/145) | MuPi Weather – child-friendly three-day forecast | completed | 2026-12-15 |
