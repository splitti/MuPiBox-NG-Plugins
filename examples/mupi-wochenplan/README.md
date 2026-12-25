# MuPi-Wochenplan

Eine digitale Magnettafel für Kinder: Pro Wochentag eine farbige Spalte, dazu eine Schublade mit Bildmagneten. Kinder stellen ihre Woche per Touch oder Maus selbst zusammen.

**Version: 1.3.0** · eigenständig installierbare Community-App.

## Eigene Sprachnachrichten für Erinnerungen

Ab 1.3.0-beta.3, mit **MuPiBox NG 1.1.3-test.2 oder neuer**:
In der Web-Verwaltung einen Magneten wählen und unter
**Eigene Nachricht für Erinnerungen** ein Box- oder Browser-Mikrofon suchen.
Aufnehmen, stoppen, anhören, **Nachricht übernehmen** und **Alles speichern**.
Browser-Aufnahmen erfordern HTTPS oder localhost; über HTTP ein Mikrofon
an der Box verwenden. Die Aufnahmefreigabe muss bestätigt sein.

**Termin-Erinnerungen auf der Box aktivieren** und
**Erinnerung mit Ton oder eigener Sprachnachricht** einschalten. Beim
jeweiligen Termin die Erinnerung aktivieren und den Wochenplan auf der Box
zum Abgleichen öffnen. Für alle Erinnerungen mit diesem Magneten wird
seine Nachricht statt des kurzen Tons abgespielt, auch im Kalender.
Ohne eigene Nachricht bleibt der kurze Ton. Ton und Nachrichten sind
standardmäßig ausgeschaltet. Auf älteren Boxen oder bei einem Startfehler
wird der kurze Ton verwendet und ein Hinweis angezeigt.

**Alles klar**, **Nachricht stoppen**, App-Verlassen und Standby stoppen
die Nachricht. Gleichzeitige Erinnerungen werden nacheinander angezeigt
und abgespielt: die nächste nach **Alles klar**. Es ertönt kein zusätzlicher
Beep zur Nachricht. Die beiden Timer-Slots bleiben unverändert.

Die Dateien liegen app-eigen unter `aufnahmen/` (Ogg oder WebM).
**Zuordnung entfernen** löscht keine Datei und beeinflusst keine anderen
Magnete. Maximal zwei Minuten pro neuer Aufnahme. Eine Browser-Ansicht
kann Aufnahmen verwalten; die Erinnerungen werden auf der Box abgespielt.

## Wochenansicht und Bearbeiten

Die App startet mit der großen Wochenübersicht **ohne Magnet-Schubladen**. Tage lassen sich vergrößern und Magnete vorlesen; der Plan kann dabei nicht versehentlich verändert werden.

Durch **Doppeltippen auf die Tafel** werden die Schubladen und Änderungsfunktionen eingeblendet. Die obere Titelleiste entfällt; sichtbar bleibt ein kleiner Zurück-Pfeil. Die eingeblendete Taste **Fertig** (Haken) beendet das Bearbeiten und zeigt wieder die reine Übersicht. Änderungen werden bereits während des Bearbeitens gespeichert. Doppeltippen ist eine einfache Umschaltung, kein Passwortschutz. Am PC funktioniert auch ein Doppelklick; die Taste F2 schaltet den Modus ebenfalls um. Bei jedem neuen App-Start ist zunächst wieder die Wochenansicht aktiv.

## Auf der Tafel

- Sieben Spalten von Montag bis Sonntag. Der heutige Tag wird hervorgehoben.
- 98 bunte, plastisch gestaltete Bildmagnete im Stil des MuPi-Covers, in sechs Kategorien: Alltag, Familie, Termine, Freizeit, besondere Tage und Schulfächer.
- Magnete ziehen und ablegen oder einen Magneten antippen und danach auf einen Tag tippen. Ein Magnet kann mehrfach verwendet werden.
- Bereits gesetzte Magnete auf andere Tage verschieben, mit den Pfeiltasten im Auswahlbereich umsortieren oder zurücklegen.
- Bis zu zwölf Magnete je Tag. Die Spalten lassen sich bei Bedarf scrollen.
- Den Tagesnamen antippen, um den Tag groß anzusehen. Im Bearbeitungsmenü öffnet die Sonne den heutigen Tag und das Raster die gesamte Woche. Der Zurück-Pfeil führt aus der Tagesansicht ebenfalls zur Woche.
- Beim Anlegen eines Magneten kann eine Uhrzeit eingegeben oder **Ohne Uhrzeit** gewählt werden. Abbrechen legt keinen Magneten an. Uhrzeiten erscheinen gut lesbar in der Tagesansicht; die Wochenübersicht bleibt ohne Zeitbeschriftungen.
- Im Bearbeitungsmodus öffnet **Doppeltippen oder Doppelklick auf eine eingeplante Kachel** die Uhrzeiteingabe. Dort kann die Uhrzeit nachgetragen, geändert oder entfernt werden.
- Magnete werden von früh nach spät angezeigt. Einträge ohne Uhrzeit folgen danach, gleiche Uhrzeiten behalten ihre relative Reihenfolge. Das gilt auch für vorhandene Pläne und die Vorlesereihenfolge. Optionale Erinnerungen werden über die freigegebene Timerfunktion der Box ausgelöst.
- Automatisches Vorlesen ist standardmäßig ausgeschaltet. Es kann in der Web-Verwaltung oder über die Lautsprechertaste aktiviert werden. Eine zusätzliche Taste dient zum Vorlesen des ausgewählten Tages bzw. des heutigen Tages.
- Änderungen werden auf der Box gespeichert und können über den gebogenen Pfeil rückgängig gemacht werden (bis zu 20 Schritte während der laufenden Sitzung).

Die Woche wiederholt sich wie bei einer echten Magnettafel. Es gibt keinen automatischen Wochenwechsel, kein selbsttätiges Leeren und keine Punkte oder Belohnungen. Die App startet ohne Sprachansage.

## Web-Verwaltung

In der MuPiBox-Administration **Community-Apps → MuPi-Wochenplan → App-Verwaltung öffnen**.

Unter **Magnete** stehen Überschrift, Vorlesen, Beschriftungen, Kategorien, Verfügbarkeit und Namen zur Verfügung. Bis zu 24 eigene Magnete können ergänzt werden. PNG, JPEG oder WebP mit höchstens 2 MB und 4 Megapixeln können als eigene Magnetbilder hochgeladen werden.

Unter **Wochenvorlage** lässt sich eine typische Woche mit Magneten und optionalen Uhrzeiten vorbereiten. Eine Beispielwoche kann in den Entwurf geladen werden. Nach **Alles speichern** übernimmt die normale App-Anzeige die Einstellungen automatisch. Eine geänderte Wochenvorlage muss weiterhin ausdrücklich im Spiel geladen werden.

Die Vorlage wird beim ersten Start verwendet. Spätere Vorlagenänderungen überschreiben den Kinderplan nicht automatisch. Im Spiel kann die Vorlage bewusst über das Menü geladen werden; vor dem Ersetzen erscheint eine Bestätigung. Auch das Leeren einer Woche wird bestätigt und bleibt rückgängig machbar.

Ausgeschaltete Magnete verschwinden aus der Schublade, bleiben aber auf bereits geplanten Tagen erhalten. Eigene Bilddateien werden beim Austauschen oder Ausblenden nicht automatisch gelöscht. Bei Speicherfehlern bleibt der Entwurf erhalten; konkurrierende Änderungen in der Web-Verwaltung werden über eine Revision erkannt.

## Speicher und eigene Bilder

App-ID: `community.mupi-wochenplan`. Der gemeinsame Kinderplan der Box liegt im eigenen SDK-Speicher unter `week-plan-v1`; getrennte Kinderprofile und eine Planhistorie über mehrere Wochen sind nicht enthalten.

Eigene Bilder liegen ausschließlich unter `CommunityApps/community.mupi-wochenplan/magnete/`. Die Web-Verwaltung schreibt neue, eindeutige Dateinamen und überschreibt vorhandene Dateien nicht. Keine externen Bild-URLs, keine Unterordner außerhalb dieses App-Bereichs. Ohne Zugriff auf ein eigenes Bild bleibt ein Ersatzsymbol sichtbar. Für den ersten Test ist kein eigener Inhalt erforderlich.

Spielrechte: `storage`, `audio`, `shared-assets`. Verwaltungsrechte: `settings.read`, `settings.write`, `files.read`, `files.write`, begrenzt auf `magnete`. Die App verwendet keine Kamera, kein Mikrofon, keine Musikplayer-Steuerung und keine privaten Core-APIs. Die TTS-Stimme der Box muss für Sprachansagen eingerichtet sein; ohne Ton bleibt die Tafel bedienbar.

Bei einer Unterbrechung pausiert die Bedienung. Fortsetzen erfolgt über **Weitermachen**. Bei einem Speicherfehler bleibt der aktuelle Plan sichtbar und kann erneut gespeichert werden. Die App meldet fehlgeschlagenes Laden, statt einen unbekannten gespeicherten Plan automatisch zu ersetzen.

## Installation

Das `.mupiapp`-Paket über **Community-Apps → eigenes Plugin testen → App-Paket auswählen** installieren und die angezeigten App- und Verwaltungsrechte freigeben. Alle mitgelieferten Magnete und das Cover sind lokal im Paket enthalten. Herkunft: [ARTWORK.md](ARTWORK.md), Code-Lizenz: [LICENSE.txt](LICENSE.txt).

## Entwicklung

Die Oberfläche ist für Querformat ab 480 × 320 ausgelegt; 800 × 480 ist die Hauptansicht. Tests unter `tests/test_wochenplan*` prüfen die Datenlogik und den tatsächlichen UI-Code mit einer simulierten öffentlichen SDK. Reale TTS, Touch-Runner und Bildfreigaben müssen auf der Box geprüft werden.

```sh
python tools/mupiapp.py pack examples/mupi-wochenplan dist/MuPi-Wochenplan-1.0.0.mupiapp --exclude README.md --exclude ARTWORK.md
python tools/mupiapp.py validate dist/MuPi-Wochenplan-1.0.0.mupiapp
```


Sprachausgabe in der Webansicht wird über die Box ausgegeben. Deshalb ist die Voreinstellung aus. Die bewusste Vorlesetaste funktioniert weiterhin. Eine zuvor ausdrücklich gespeicherte Vorlese-Einstellung bleibt erhalten; gegebenenfalls in der Web-Verwaltung einmal ausschalten und speichern.


Die mitgelieferten Magnetbilder sind Teil des App-Pakets und funktionieren auch in der Webansicht ohne Zugriff auf lokale Nutzerdaten. Vorhandene Pläne, Bezeichnungen und eigene Bilder bleiben beim Update erhalten.


Zum späteren Ändern der Uhrzeit im Bearbeitungsmodus einen gesetzten Magneten antippen und die Uhr-Taste wählen. Beim Verschieben auf einen anderen Tag bleibt seine Uhrzeit erhalten. Die Pfeiltasten sortieren nur Einträge ohne Uhrzeit; Termine mit Uhrzeit bleiben chronologisch eingeordnet.

## Automatische Aktualisierung

In der normalen Anzeige prüft die App alle fünf Sekunden auf gespeicherte Änderungen des Plans und der Einstellungen. Wochen- oder Tagesansicht bleibt dabei erhalten, ohne automatische Sprachansage. Während Bearbeiten, offenen Dialogen, Speichern, Pause oder ausgeblendeter App erfolgt keine Übernahme. Bei vorübergehenden Verbindungsfehlern bleibt der sichtbare Plan erhalten; die nächste Prüfung versucht es erneut. Gleichzeitiges Bearbeiten auf mehreren Geräten wird nicht zusammengeführt; bitte jeweils nur an einem Gerät bearbeiten.

## Enthaltene zusätzliche Motive

28 zusätzliche Motive im bisherigen Stil: Kochen, Einkaufen, Hände waschen, Pflanzen gießen, Müll entsorgen, Großeltern besuchen, Geschwisterzeit, Babysitter, Mama bei der Arbeit, Papa bei der Arbeit, Kinderarzt, Logopädie, Ergotherapie, Musikunterricht, Kinderturnen, Zoo, Bücherei, Kino, Wandern, Reiten, Übernachten, Ostern, Karneval, Halloween, Nikolaus, Ferien, Spazieren gehen, Restaurant. Die vorhandenen 35 Motive und ihre Kennungen bleiben unverändert. Der zusätzliche Bildbogen enthält sieben Spalten und vier Reihen bei 896 × 512 Pixeln.

## Eigene Magnete löschen

In der Web-Verwaltung einen eigenen Magneten auswählen und **Eigenen Magneten löschen** bestätigen, danach **Alles speichern**. Der Magnet entfällt aus der Auswahl und der Wochenvorlage; bei der nächsten Aktualisierung wird er auch auf eingeplanten Tagen nicht mehr angezeigt. Hochgeladene Bilddateien bleiben erhalten. Eingebaute Motive können über **In der Magnet-Schublade zeigen** ausgeblendet werden. Mindestens ein Magnet muss eingeschaltet bleiben.


## Termin-Erinnerungen · Testversion 1.1.0-beta.1

In der Web-Verwaltung können Eltern **Termin-Erinnerungen auf der Box** und getrennt davon den **kurzen Erinnerungston** einschalten. Beides ist zunächst aus; automatisches Vorlesen bleibt davon unabhängig. Die neue Berechtigung `timers` muss bei Installation/Update ausdrücklich freigegeben werden. Ab beta.3 wird die unveränderte offizielle SDK-Datei des Entwurfs PR #152 verwendet. Der Entwurf ist noch nicht gemerged; keine Katalogveröffentlichung.

Beim Anlegen oder Ändern der Uhrzeit eines Magneten **An diesen Termin erinnern** markieren. Auch Einträge der Wochenvorlage haben einen Erinnerungsschalter. Ohne Uhrzeit wird keine Erinnerung gesetzt. Bereits gespeicherte Magnete bleiben erhalten und bekommen nicht nachträglich automatisch einen Alarm. In der Tages- und Wochenansicht zeigt ein kleines Uhrsymbol die markierten Einträge. Zur Fälligkeit öffnet sich die App mit Magnet, Name und Uhrzeit; **Alles klar** schließt den Hinweis. Ein kurzer Ton erfolgt ausschließlich bei eingeschalteter Ton-Einstellung. Keine automatische Sprachausgabe.

Der Plan ist eine wiederkehrende Woche: Montag 08:00 bedeutet die nächste lokale Montags-Uhrzeit. Es ist kein datierter Einzeltermin. Die App rechnet die nächste Uhrzeit in die derzeit unterstützte Wartezeit um. Bei der Berechnung werden lokale Zeitumstellungen berücksichtigt; in der Frühlingslücke wird eine nicht existierende Uhrzeit nach vorne verschoben, bei doppelter Herbst-Uhrzeit die erste gewählt. Bereits gesetzte Countdown-Timer sind kein vollwertiger zeitzonenbewusster Kalender: Ändert sich die Zeitzone/Systemzeit, den Wochenplan erneut prüfen und abgleichen.

### Zwei vorgemerkte Erinnerungen

- Nur die nächsten **zwei** markierten Termine werden in den Core übernommen. Im Bearbeitungsmenü steht unter „Erinnerungen“ die tatsächliche Vormerkung; der Schalter am Magneten allein bestätigt noch keine Core-Planung.
- Weitere Termine rücken beim Öffnen, nach erfolgreich gespeicherten Änderungen und nach einem zugestellten Alarm nach. Es gibt keinen eigenen Hintergrunddienst und kein zusätzliches Timer-Polling.
- Mehr als zwei gleichzeitig fällige Erinnerungen können mit der aktuellen Schnittstelle **nicht vollständig zugesichert** werden. Lange Ausfallzeiten können auch spätere, noch nicht vorgemerkte Termine überspringen. Das ist zunächst ein Gerätetest für die vorhandenen zwei Slots, kein unbegrenzter Wecker.
- Schließen der App löscht vorgemerkte Timer nicht. Der Core speichert sie über Neustart und Ausschalten hinweg. Die Box wird dadurch nicht eingeschaltet. Ein verpasster Alarm kann nur im Core-Nachholfenster von fünf Minuten einmal nachgeholt werden.
- Tablets und gepaarte Browser können den Plan bearbeiten, aber keine Timer setzen. Die Box muss den Wochenplan zum Übernehmen dieser Änderungen geöffnet haben. Auch zum Abschalten oder Ändern bereits vorgemerkter Alarme die App auf der Box öffnen. Im Menü kann der Abgleich manuell angefordert werden.
- Ein Timerstart kann die laufende App/Musikwiedergabe unterbrechen. Ausschalten der Alarmfunktion, Entfernen oder Verschieben eines Termins wird beim nächsten Abgleich auf der Box berücksichtigt. Bei einem bereits gestarteten veralteten Timer prüft die App den aktuellen gespeicherten Plan vor Anzeige/Ton.
- App-Updates oder Entzug der Timer-Berechtigung können Core-Timer löschen. Danach die App öffnen und Vormerkungen prüfen. Den Gerätetest nur mit ausdrücklich erlaubtem Timerzugriff am lokalen Touchscreen durchführen.

### Prüfung

`node --test tests/test_wochenplan.cjs tests/test_wochenplan_alarms.cjs` prüft das Modell sowie zwei Slots, Reihenfolge, Wiederanlauf, doppelte Zustellung, Speicherfehler, Änderungen, Ausschalten, Nachholfrist und lokale Zeitwechsel anhand einer simulierten dokumentierten SDK-Schnittstelle. `python tests/test_wochenplan_browser.py` prüft die Bedienung und Alarmanzeige unter anderem in 800×480 und 480×320. Diese Prüfungen ersetzen nicht den Praxistest von Qt, Alarmton, Profilwechsel und Einschalten der Box.


## Uhrzeitformat und Vorlauf · 1.1.0-beta.2

In der Web-Verwaltung ist **Uhrzeitformat** zwischen **24 Stunden** (Standard, z. B. 14:30 Uhr) und **12 Stunden mit AM/PM** (z. B. 2:30 PM) wählbar. Das gilt für die Eingabe in App und Wochenvorlage, die Tagesansicht und die Alarmanzeige. Die eigene Auswahl mit getrennten Stunden-/Minutenfeldern verhindert, dass die Browser-/Betriebssystemsprache ungefragt AM/PM vorgibt. 12:00 AM entspricht Mitternacht, 12:00 PM entspricht Mittag. Intern bleiben Zeiten im bisherigen Format HH:mm gespeichert; eine reine Formatänderung verschiebt keinen Termin oder bereits vorgemerkten Timer.

Pro Termin und Vorlageneintrag ist **0 bis 120 Minuten Vorlauf** möglich. Beispiel: Termin 10:00 Uhr, 10 Minuten vorher → Erinnerung 09:50 Uhr. Die Tagesansicht behält 10:00 Uhr. Ein voreingestellter **Standard-Vorlauf für neue Erinnerungen** lässt sich in der Verwaltung wählen; vorhandene Termine werden dadurch nicht nachträglich verändert. Der individuelle Vorlauf ist im Uhrzeitdialog des Magneten sowie in der Wochenvorlage änderbar. Die Reihenfolge der beiden Core-Slots richtet sich nach dem tatsächlichen Erinnerungszeitpunkt. Ein Vorlauf kann die Erinnerung auf den vorherigen Tag verschieben. Wurde der Erinnerungszeitpunkt bereits verpasst, wird beim erstmaligen Vormerken die nächste wöchentliche Wiederholung gewählt; es erfolgt kein nachträgliches Sofortsignal.

Beim Update können Core-Timer gelöscht werden. Nach Installation den Plan auf der Box öffnen, gespeicherte Alarmfreigabe prüfen und **Erinnerungen auf der Box abgleichen** ausführen. Für einen Vorlauf-Test einen Termin mit mindestens Vorlauf plus zwei Minuten Abstand wählen. Die zwei Core-Slots und die Einschränkung für Tablet-Sitzungen bleiben bestehen. Das Abschalten des Vorlesens schaltet den separat aktivierten Erinnerungston nicht ab.


## Gerätetest mit offizieller Timer-SDK · 1.1.0-beta.3

Diese Testversion verwendet `sdk.timer.set/list/cancel` und `sdk.timer.onFired` aus [PR #152](https://github.com/splitti/MuPiBox-NG-Plugins/pull/152), exakt gepinnt auf Commit `c8fa3f9de7d7d0185a7c7215795155ea16c7aec5`. Die gebündelte SDK-Datei ist bytegleich mit diesem öffentlichen Entwurf. Die vorherige eigene `sdk.timers`-Fassade wird in dieser Version nicht verwendet. Paketprüfer, Manifest-Schema und Methodenvertrag stammen aus demselben Entwurf.

Vor Timer-Aufrufen wird entsprechend der offiziellen Referenz `sdk.supports('timer.set')` geprüft. Ohne angebotene/freigegebene Timer-Funktion setzt die App keine Core-Timer. Ab beta.4 bleiben Erinnerungsschalter und Vorlauf zum Planen ausdrücklich bedienbar, auch im Browser. Ein Hinweis unterscheidet gespeicherte Einstellungen von auf der Box bestätigten Timern. Ein Symbol am vorhandenen Magneten dokumentiert weiterhin nur dessen gespeicherte Erinnerungsauswahl; maßgeblich sind die im Menü bestätigten Core-Timer. Ein alter Core kann schon die Installation wegen der neuen Berechtigung ablehnen. Der Test benötigt einen aktuellen 1.1.2-Test-Core mit dauerhaften Timern und genehmigter `timers`-Berechtigung.

Listener werden vor der ersten Timer-Liste registriert. Beim erneuten Start werden zugestellte Timer anhand `delivered` und Fälligkeitszeit erkannt; bereits behandelte Ereignisse erzeugen keinen zweiten Ton. Null-/leere Listen werden in der App als leer behandelt, ungültige Antworten sichtbar abgelehnt. Die SDK-Datei selbst bleibt unverändert. Bestehende Uhrzeiten, 12-/24-Stunden-Auswahl, Vorlauf, Magnete und ausgeschaltetes automatisches Vorlesen bleiben erhalten.

### Abnahme auf der Box

1. Paket installieren; App-Updates können bisherige Core-Timer löschen. Die App auf der Box öffnen und im Menü **Erinnerungen auf der Box abgleichen** wählen.
2. In der Verwaltung Termin-Erinnerungen und bei Bedarf den kurzen Ton aktivieren. Zwei Termine mit genügend Vorlauf markieren; bei einem Vorlauf von zehn Minuten den Termin mindestens zwölf Minuten voraus legen.
3. Beide Vormerkungen im Menü prüfen. Zunächst bei offener App auf sichtbaren Hinweis und einen Signalton pro Termin warten.
4. Zwei neue Termine setzen und die App über ihren Zurück-Pfeil vollständig verlassen. Sie soll sich zu den Erinnerungszeiten wieder öffnen.
5. Neustart-/Ausschalt-Test mit ausreichend Abstand wiederholen: Eine höchstens fünf Minuten verpasste Erinnerung soll einmal zugestellt werden; die zweite soll ihren ursprünglichen Zeitpunkt behalten.
6. Meldet die App **Timer-Funktion nicht verfügbar oder nicht freigegeben**, keine erfolgreiche Timerprüfung annehmen. Box-Version, Timer-Freigabe und diese Meldung für Splitti festhalten.

Dies ist eine Test-App für den noch offenen offiziellen SDK-Entwurf. Automatisierte SDK-, Modell- und Browserprüfungen ersetzen nicht den Test von Qt, Alarmton, Berechtigungen und Neustart auf der Box. Sprachaufnahmen der Eltern sind in dieser Version noch nicht enthalten.


## Browser-Bearbeitung korrigiert · 1.1.0-beta.4

Uhrzeit, Erinnerungsschalter und Vorlauf sind auf Tablet und im Browser wieder einstellbar. Diese Eingaben verändern nur den gemeinsam gespeicherten Wochenplan; sie benötigen keine native Timer-Ausführungsberechtigung. Der bisherige Schalter wurde in beta.3 fälschlich an die Ausführungsberechtigung gekoppelt.

Das kleine Uhrsymbol am Magneten erscheint nach dem Speichern der aktivierten Erinnerung und zeigt die gespeicherte Auswahl. Es bestätigt noch keinen laufenden Core-Timer. Die Vormerkung prüft und setzt weiterhin ausschließlich eine berechtigte Box-Sitzung über die unveränderte offizielle SDK. Ein fehlender Zugriff wird nicht umgangen. Nach Browser-Änderungen den Wochenplan auf der Box geöffnet lassen oder öffnen; die dortige Synchronisation übernimmt die gespeicherten Änderungen und gleicht die nächsten zwei Termine ab.


## Hinweis zur Übernahme auf der Box · 1.3.0-beta.2

Nach der ersten erfolgreich gespeicherten Änderung an einer Erinnerung erscheint pro App-Öffnung einmal ein Hinweis, wenn die aktuelle Sitzung keine bestätigte Timer-Ausführung anbietet. Das betrifft insbesondere Browser-/Tablet-Sitzungen. Die Erkennung verwendet ausschließlich die dokumentierte SDK-Verfügbarkeit; sie behauptet nicht, die Box-Ansicht sei geschlossen. Ein allgemeiner Hinweis kann deshalb auch auf einer Box ohne freigegebene Timer erscheinen. Eine Abfrage der aktiven App auf der Box ist in der aktuellen öffentlichen SDK nicht dokumentiert.

Der Hinweis erklärt: Zum Übernehmen neuer/geänderter Erinnerungen den Wochenplan auf der Box im Anzeigemodus öffnen; dort erfolgt der Abgleich automatisch. Ein manuelles Drücken des Abgleichknopfs ist nur eine zusätzliche Kontrolle. Bereits vorgemerkte Timer laufen nach dem Schließen weiter. Während aktiver Bearbeitung oder Pause ersetzt die Box-Ansicht ihren Entwurf nicht automatisch. Ein fehlgeschlagener Speichervorgang erzeugt keinen Erfolgshinweis. Die Bestätigung verändert weder den Plan noch die Timer und wird nicht geräteübergreifend gespeichert.

Die Tafel bleibt ohne Pausenhinweis sichtbar. Nach dem Wechsel in einen anderen Tab oder einer Unterbrechung durch den Host wird sie beim Zurückkehren automatisch wieder bedienbar und gleicht gespeicherte Änderungen ab. Die Bildschirmsperre des Tablets wird dadurch nicht geändert.

## Fußballmagnete

Unter Freizeit stehen zusätzlich 19 Fußballmagnete bereit: alle 18 Vereine der [1. Männer-Bundesliga 2026/27](https://www.bundesliga.com/de/bundesliga/clubs) und die deutsche Nationalmannschaft. Eigene stilisierte Trikotmotive in Mannschaftsfarben mit Fußball; die Namen stehen als normale Magnetbeschriftung darunter. Die Motive sind keine offiziellen Vereinsembleme oder exakten Saisontrikots. Sie lassen sich wie alle eingebauten Magnete umbenennen, ausblenden, mit eigenen Bildern versehen und für Termine mit Uhrzeit und Erinnerung verwenden. Bestehende Pläne und eigene Magnete bleiben erhalten.

Vor den Namen der Fußballmagnete stehen ab beta.8 die jeweiligen Vereinslogos; bei Deutschland das DFB-Zeichen. Die Grafiken liegen im Paket und benötigen beim Anzeigen kein Internet. Quellen und Herkunft stehen in assets/team-logos/SOURCES.json und ARTWORK.md.

## Kalender · erste Testversion 1.3.0-beta.2

Über das kleine Kalendersymbol neben dem Zurück-Pfeil lässt sich zwischen Wochenplan und Monatskalender umschalten. Im Anzeigemodus liegt das Symbol unter dem Pfeil, damit die Tagesüberschriften frei bleiben. Der Kalender ist eine Ergänzung: Die bisherige Woche bleibt erhalten und wiederholt sich weiterhin.

- Monatsübersicht mit Magnetvorschau, Heute-Taste und Blättern. Einen Tag antippen öffnet seine Tagesansicht.
- Im Bearbeitungsmodus unter einem geöffneten Tag **+ Termin** wählen. Magnet, optionaler eigener Name, Datum, Uhrzeit, Wiederholung und Erinnerung/Vorlauf festlegen.
- **Einmalig** gilt nur am angegebenen Datum; **wöchentlich** beginnt am angegebenen Datum und erscheint davor nicht. Kein automatischer Jahreswechsel von Geburtstagen; eine jährliche Wiederholung ist noch nicht enthalten.
- Kalendertermine antippen, um sie im Bearbeitungsmodus zu ändern oder nach Bestätigung zu löschen. Rückgängig berücksichtigt auch Kalenderänderungen. Bei wöchentlichen Terminen betrifft Ändern/Löschen die gesamte Reihe.
- Die Kalender-Tagesansicht kombiniert regelmäßige Wochenmagnete und die Termine des gewählten Datums. Wochenmagnete werden hier mit **Wochenplan** gekennzeichnet; bearbeitet werden sie weiterhin auf der Wochentafel. Die Wochentafel ergänzt Kalendertermine aus der aktuellen Kalenderwoche.
- Datierte Termine bleiben in der Vergangenheit erhalten. Höchstens 128 Kalendertermine; wöchentliche Wiederholungen benötigen nur einen Eintrag. Gegebenenfalls alte Termine löschen.
- **Woche leeren** und **Wochenvorlage laden** betreffen nur die regelmäßige Wochentafel, nicht die Kalendertermine.

Speicherung gemeinsam im vorhandenen `week-plan-v1`, ergänzt um optionale `events`. Keine zusätzlichen Berechtigungen, keine externen Kalenderdienste. Kalenderänderungen in App und Tablet-Webansicht werden im Anzeigemodus wie bisher etwa alle fünf Sekunden übernommen. Die Web-Verwaltung bietet zusätzlich einen Kalenderbereich für eigene Verwaltungstermine; direkt in der App angelegte Termine werden weiterhin in der App/Webansicht gepflegt. Ältere App-Versionen kennen `events` nicht: keine alte parallel geöffnete Ansicht zum Schreiben verwenden und nach dem Update alle Ansichten neu öffnen.

Kalender- und Wochenplanerinnerungen teilen die zwei Timerplätze der App. Ohne globale Erinnerungsfreigabe bzw. ohne berechtigte Box-Sitzung wird kein Timer vorgetäuscht. Einmalige vergangene Termine werden niemals auf die nächste Woche verschoben. Bei wöchentlichen Terminen zählt die nächste passende Wiederholung; Vorlauf kann auf den Vortag fallen. Das Display nennt bei datierten Erinnerungen auch das Datum. Der Core erlaubt höchstens 30 Tage Vorlauf pro Timer: spätere Kalendertermine bleiben gespeichert und werden bei geöffnetem Plan automatisch innerhalb dieses Zeitfensters berücksichtigt (Timerabgleich einmal pro Minute), außerdem beim Öffnen, Speichern und nach einer Zustellung. Bei geschlossener App läuft nur die bereits vorgemerkte Auswahl im Core weiter; weitere Termine müssen später bei geöffneter App nachrücken. Kein ganztägiger Alarm ohne Uhrzeit.

Geprüft mit automatisierten Datenmodell-/Timerprüfungen und Headless-Edge bei 800×480 und 480×320: Monatsnavigation, Anlegen, Ändern, Löschen, Rückgängig, schreibgeschützte Anzeige, Übernahme entfernter Änderungen, Erhalt alter Wochenpläne, Datumsvalidierung, Schaltjahr, Monats-/Jahreswechsel, Sommerzeit und einmalige Alarmzustellung. Gerätetest dieser Kalendererweiterung steht noch aus. Bestehende Core-Sitzungsabläufe werden durch diese Erweiterung nicht verändert.

## Kalender in der Web-Verwaltung · beta.2

Im Reiter **Kalender** **+ Neuer Termin** wählen. Magnet, optionalen Namen, Datum, einmalige/wöchentliche Wiederholung, Uhrzeit und Erinnerung mit Vorlauf einstellen. Änderungen bleiben zunächst im Entwurf. **Alles speichern** übernimmt sie mit dem vorhandenen Revisionsschutz. Bei einem Konflikt bleibt der Entwurf erhalten; den aktuellen Stand bewusst neu laden. Zum Löschen einen Termin auswählen, **Termin löschen** bestätigen und **Alles speichern** wählen. Wöchentliche Termine werden als ganze Reihe geändert oder gelöscht. Die allgemeine Aktivierung der Erinnerungen bleibt erforderlich; ein Erinnerungsschalter ohne Uhrzeit wird beim Speichern abgelehnt.

Die Verwaltungs-Schnittstelle kann keine normalen App-Speicherschlüssel lesen. Deshalb werden Verwaltungstermine separat als `calendarEvents` in der App-Konfiguration gespeichert, mit IDs `admin-cal-*`. Die App kombiniert sie bei Anzeige und Timerplanung mit ihren eigenen Kalenderterminen aus `week-plan-v1`; sie kopiert sie nicht in ihren Speicher. Verwaltungstermine sind in der App mit **Verwaltung** gekennzeichnet und werden ausschließlich hier geändert. Bereits direkt in der App angelegte Termine erscheinen in der Verwaltung nicht. Das vermeidet einen falschen bidirektionalen Abgleich oder doppelte Terminreihen. Beim Löschen eines eigenen Magneten in der Verwaltung werden auch die zugehörigen Verwaltungstermine aus dem Entwurf entfernt.

Höchstens 128 Verwaltungstermine zusätzlich zu den 128 App-Terminen; das Einstellungs-Größenlimit und die unveränderten zwei Core-Timerplätze gelten weiterhin. Änderungen werden von der laufenden App im Anzeigemodus übernommen. Neue oder geänderte Alarme werden nur auf der berechtigten Box-Sitzung vorgemerkt. Kalender-Anlegen/Ändern/Löschen, ungespeicherte Entwürfe, ungültige Daten, Schreibfehler, Revisionskonflikte, Anzeige-/Speichertrennung und Alarmzustellung sind automatisiert geprüft. Bitte die neue Verwaltungsfunktion noch auf der echten Box testen.

## Stundenplan · erste Testversion 1.3.0-beta.2

Über das kleine Stundenplansymbol unter dem Kalendersymbol öffnet sich die eigene Unterrichtstabelle. Ein Tag lässt sich durch Antippen seiner Überschrift vergrößern. Der Zurück-Pfeil führt zuerst zur Übersicht aller Schultage und danach zurück zur Wochentafel. Wochenplan, Kalender und Stundenplan bleiben getrennte Ansichten. Die Anzeige übernimmt gespeicherte Einstellungen im Anzeigemodus automatisch; sie schreibt beim Betrachten keine Daten.

In der Web-Verwaltung unter **Stundenplan** die Schultage auswählen. Montag bis Freitag sind voreingestellt; **Samstag ist zuschaltbar**, bei Bedarf auch Sonntag. Mindestens ein Tag bleibt ausgewählt. Ein bis zehn Unterrichtsstunden sind möglich, sechs sind voreingestellt. Jede Stunde kann optional eine Anfangs- und Endzeit haben; die Zeiten gelten an allen ausgewählten Schultagen. Das Ende muss nach dem Beginn liegen. Ohne Uhrzeit bleibt die Zeile nur nummeriert. Fächer über die Auswahllisten zuweisen; mit **Alles speichern** übernehmen. Deaktivierte Tage und ausgeblendete Stunden behalten ihre Fächer und Zeiten. **Stundenplan leeren** entfernt nach Bestätigung alle Zuordnungen, einschließlich ausgeblendeter Einträge, lässt aber Schultage und Zeiten stehen.

16 neue Magnete unter **Schulfächer**: Deutsch, Mathematik, Sachunterricht, Englisch, Sport, Kunst, Musik, Religion, Ethik, Werken, Textiles Gestalten, Informatik, Förderunterricht, AG, Hausaufgaben und Pause. Die Fächer lassen sich in der Magnetverwaltung umbenennen oder mit eigenen Bildern versehen. Auch eigene Magnete können im Stundenplan verwendet werden. Die neuen Motive sind ebenso in Wochenplan und Kalender einsetzbar.

Der Stundenplan liegt als `timetable` in der bestehenden, revisionsgeschützten App-Konfiguration. Keine neuen Berechtigungen. Die App zeigt den Stundenplan an und erlaubt Fächerzuordnungen über die Magnet-Schublade. Schultage und Unterrichtszeiten bleiben in der Web-Verwaltung einstellbar. Unterrichtszeiten lösen **keine zusätzlichen Alarme** aus und belegen keine Timerplätze. Wochenplan und Kalendererinnerungen bleiben unverändert. Kein Ferienkalender oder A/B-Wochenwechsel in dieser ersten Version.

Die neue Magnetgrafik ist ein proportional verkleinerter 640×640-Pixel-Atlas (etwa 160 Pixel pro Motiv), mit identischer Kopie für die Verwaltung. Alte Magnete und ihre Motive bleiben unverändert. Automatisiert geprüft: Schultagsauswahl einschließlich Samstag, Erhalt ausgeblendeter Einträge, Unterrichtszeiten, Validierung, Speicherkonflikte, Schreibfehler, Anzeige bei 800×480 und 480×320 sowie bisherige Wochenplan-/Kalender-/Timerfunktionen. Der Gerätetest des Stundenplans steht noch aus.

## Magnet-Schubladen im Kalender und Stundenplan · beta.2

Im Anzeigemodus bleiben die Schubladen verborgen. **Doppeltippen** bzw. **F2** schaltet die Bearbeitung mit der gewohnten Magnet-Schublade ein; **Fertig** beendet sie. Im Stundenplan ist zunächst die Kategorie Schulfächer ausgewählt. Die übrigen Magnetkategorien bleiben nutzbar.

- **Kalender:** Einen Magneten wählen und ein Datum antippen oder den Magneten auf das Datum ziehen. Der Termin-Editor öffnet sich mit diesem Motiv und Datum. Erst Speichern legt den Termin an; Abbrechen lässt den Plan unverändert. Auch in der geöffneten Tagesansicht kann ein Magnet auf die freie Fläche gezogen oder über + Termin übernommen werden.
- **Stundenplan:** Einen Magneten wählen und die gewünschte Stunde antippen oder ihn auf die Stunde ziehen. Die Zuordnung wird im App-Speicher gespeichert und zwischen Box und Tablet abgeglichen. Der Magnet bleibt für weitere Zuordnungen ausgewählt. Auswahl mit × aufheben; anschließend eine belegte Stunde antippen, um ihr Fach zurückzulegen. Rückgängig berücksichtigt auch diese Änderungen. Schreibfehler lassen den Entwurf geöffnet und zeigen Erneut versuchen.

Stundenplan-Zuordnungen aus der App liegen als `lessonAssignments` im bestehenden `week-plan-v1`; die App schreibt niemals in die Verwaltungs-Konfiguration. Jeder Eintrag bezieht sich auf den Ausgangswert und die Zellversion der Verwaltungs-Vorgabe. Die Web-Verwaltung zeigt weiterhin ihre Vorgabe, nicht die App-Abweichungen. Eine spätere Änderung derselben Zelle in der Verwaltung hat Vorrang, auch wenn sie später auf den ursprünglichen Wert zurückgestellt wird. Unveränderte andere Zellen behalten ihre App-Zuordnungen. Schultage und Zeiten werden weiterhin in der Verwaltung eingestellt. Das bestätigte Stundenplan leeren in der Verwaltung erneuert alle Zellversionen und setzt dadurch auch App-Abweichungen außer Kraft.

Automatisiert geprüft auf 800×480 und 480×320: sichtbare Schubladen nur beim Bearbeiten, Antippen und Ziehen auf Kalenderdatum/Stunde, vorausgewähltes Motiv, Abbrechen ohne Speicherung, Speichern, Fehler und Wiederholen, Zurücklegen/Rückgängig, Übernahme entfernter Änderungen und Vorrang einzelner Verwaltungszellen ohne Verlust anderer App-Einträge. Bitte nach Installation alle bisherigen App-/Verwaltungsansichten schließen und neu öffnen; ältere Ansichten kennen die neuen Zuordnungsdaten nicht.

## Offener Aufnahme-Praxistest

Die Aufnahmeverwaltung und Wiedergabe eigener Erinnerungsnachrichten sind implementiert und automatisiert geprüft. Der Praxistest mit angeschlossenem Mikrofon und hörbarer Ausgabe auf der Box steht noch aus.

Die öffentliche Fassung verwendet eigene Trikot-Magnete ohne offizielle Vereinslogos. Namen, Zuordnungen und gespeicherte Termine bleiben erhalten.
