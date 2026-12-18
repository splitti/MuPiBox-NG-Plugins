# MuPiBox-NG-Plugins – Entwicklungsstatus

Automatisch aus öffentlichen GitHub-Daten erzeugt. Ein Testrelease ist keine Stable-Freigabe. Fehlende oder veraltete Bewertungen werden ausdrücklich markiert.

**Offene Issues: 5 · Offene PRs: 2**

## Offene Vorgänge

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | Entscheidung nötig | Maintainer | NG-Host-Schnittstelle für freigegebene eigene Aufnahmen festlegen. Audio-Fokus, Ende-Ereignis, Formate und Timerstart aus NG #30 abdecken. | – | – |
| [#149](https://github.com/splitti/MuPiBox-NG-Plugins/issues/149) | Zuordnung der Apps zu kategorien | Bug | PR – Entwurf | Maintainer | SDK-Fix #151 prüfen. Für offizielle Katalogmetadaten kompatiblen Feed oder Host-Umstieg festlegen. | [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | – |
| [#148](https://github.com/splitti/MuPiBox-NG-Plugins/issues/148) | Touch screen startet ohne ersichtlichen grund beim langen drücken auf die touch oberfläche neu. | Bug | Gemergt | Maintainer | Fix in NG PR #74; Test-Backport NG PR #75 wartet auf Merge und Abnahme. Nach bestätigter Testveröffentlichung Nachtestschritte melden. | – | – |
| [#106](https://github.com/splitti/MuPiBox-NG-Plugins/issues/106) | MuPi Run: 1:1 Qt-Quick-Port und reproduzierbarer Web-vs-Native-Benchmark | Technik | Blockiert | Entwicklung | Isolierte native Laufzeit/Host-SDK und fairen Gerätevergleich abschließen. | [#107](https://github.com/splitti/MuPiBox-NG-Plugins/pull/107) | – |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Bugs

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#149](https://github.com/splitti/MuPiBox-NG-Plugins/issues/149) | Zuordnung der Apps zu kategorien | Bug | PR – Entwurf | Maintainer | SDK-Fix #151 prüfen. Für offizielle Katalogmetadaten kompatiblen Feed oder Host-Umstieg festlegen. | [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | – |
| [#148](https://github.com/splitti/MuPiBox-NG-Plugins/issues/148) | Touch screen startet ohne ersichtlichen grund beim langen drücken auf die touch oberfläche neu. | Bug | Gemergt | Maintainer | Fix in NG PR #74; Test-Backport NG PR #75 wartet auf Merge und Abnahme. Nach bestätigter Testveröffentlichung Nachtestschritte melden. | – | – |

## Feature Requests

| Issue | Thema | Typ | Status | Wartet auf | Nächster Schritt | PR | Bestätigte Testversion |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#150](https://github.com/splitti/MuPiBox-NG-Plugins/issues/150) | &#91;Feature&#93;  SDK-Wiedergabe eigener Sprachaufnahmen für Bücherkiste und Wochenplan | Feature | Entscheidung nötig | Maintainer | NG-Host-Schnittstelle für freigegebene eigene Aufnahmen festlegen. Audio-Fokus, Ende-Ereignis, Formate und Timerstart aus NG #30 abdecken. | – | – |
| [#34](https://github.com/splitti/MuPiBox-NG-Plugins/issues/34) | Bücherkiste: Auto-Vorlesen und erweitertes TTS-SDK (abhängig von NG #96) | Feature | Praxistest offen | Maintainer | Vorlesen auf echtem Raspberry Pi mit Audio/UI abnehmen. | [#35](https://github.com/splitti/MuPiBox-NG-Plugins/pull/35) | Bücherkiste 0.2.30 / NG alpha.59 |

## Offene Pull Requests

| PR | Thema | Status | Wartet auf | Nächster Schritt | Zuordnung |
| --- | --- | --- | --- | --- | --- |
| [#151](https://github.com/splitti/MuPiBox-NG-Plugins/pull/151) | Support optional store categories in plugin manifests | PR – Entwurf | Maintainer | Manifest-Schema und Packager mit neuer Katalogkategorie prüfen. Öffentliche Feed-Kompatibilität mit älteren NG-Hosts klären. | Mit Issue verknüpft |
| [#135](https://github.com/splitti/MuPiBox-NG-Plugins/pull/135) | feat: add Audiobookshelf sync and on-demand offline cache plugin | Änderungen verlangt | Entwicklung / Beitragender | Security-Review: Host-Provider-Architektur statt externer systemd-/IPC-Lösung prüfen. Nicht unverändert mergen. | Eigenständiger PR / Zuordnung prüfen |

## Zuletzt geschlossene Issues (max. 20)

Geschlossen bedeutet nicht automatisch veröffentlicht oder praktisch abgenommen.

| Issue | Thema | Schließgrund | Datum |
| --- | --- | --- | --- |
| [#138](https://github.com/splitti/MuPiBox-NG-Plugins/issues/138) | Admin-SDK: lokale/NAS-Hörspiele für Bücherkiste und Adventskalender auswählen | completed | 2026-12-17 |
| [#145](https://github.com/splitti/MuPiBox-NG-Plugins/issues/145) | MuPi Weather – child-friendly three-day forecast | completed | 2026-12-15 |
