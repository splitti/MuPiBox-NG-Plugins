# MuPi-Escape

Ein buntes Suchabenteuer für Kinder im Kitaalter auf der MuPiBox. Gemeinsam mit MuPi entdecken sie verschiedene Räume und lösen kleine Aufgaben – ohne Lesen, Zeitdruck oder Ausscheiden.

**Version:** 0.1.0 · Suchabenteuer mit Web-Verwaltung für eigene Suchobjekte.

## Das Kita-Abenteuer

Der Weg führt durch sieben Stationen:

1. Garderobe
2. Gruppenraum
3. Turnraum
4. Werkraum
5. Speisesaal
6. Außengelände
7. Abholung durch Mama und Papa

Nach einer richtigen Antwort erscheint der Kita-Plan. MuPi bewegt sich zur nächsten Station, bleibt kurz am Ziel stehen und der nächste Raum öffnet sich automatisch. Ein zusätzlicher Tipp auf einen Weiter-Pfeil ist nicht nötig.

Falsche Antworten geben einen freundlichen Hinweis. Das Kind kann beliebig oft weitersuchen. Es gibt keine Punkteabzüge und keinen Zeitdruck.

## Zwei Spielvarianten

Die Variante wird in der eigenen Web-Verwaltung der App ausgewählt. Du öffnest sie in der MuPiBox-Administration über **Community-Apps → MuPi-Escape → App-Verwaltung öffnen**.

### Drei Bildantworten

Zum Raumbild wird eine Frage gestellt. Rechts stehen drei große Bildantworten zur Auswahl. Das Kind tippt die passende Antwort an. Die Reihenfolge der Antworten wird gemischt; die Fragen sind in dieser Variante fest vorgegeben.

### Objekt im Bild suchen

Rechts erscheint ein Ausschnitt des gesuchten Objekts. Das Kind sucht es im großen Raumbild und tippt direkt darauf.

Mitgeliefert werden sechs Suchobjekte pro Raum, insgesamt 42. Für ein neues Abenteuer wird pro Raum zufällig ein Objekt gewählt. Beim erneuten Spielen wird ein anderes gewählt, sofern mehrere Objekte eingeschaltet sind. Beim Fortsetzen bleibt die bisherige Auswahl erhalten.

Die Suchobjekte können in der Web-Verwaltung selbst markiert und benannt werden.

## Bedienung

Touchscreen und Maus werden unterstützt.

| Symbol | Funktion |
| --- | --- |
| Haus | Kita-Plan ansehen |
| Lupe | Raumbild vergrößern |
| Lautsprecher | Automatisches Vorlesen ein- oder ausschalten |
| Lautsprecher mit Wiederholungspfeil | Aktuelle Aufgabe noch einmal vorlesen |
| Fragezeichen | Hilfe anzeigen und vorlesen; Suchbereich hervorheben |
| Zurück-Pfeil oben links | Zur Startseite; dort zurück zur MuPiBox |

Die Vorlesetaste funktioniert auch bei ausgeschaltetem automatischem Vorlesen. Für hörbare Ansagen muss die Sprachausgabe der Box eingerichtet und für die App freigegeben sein. Die Aufgaben bleiben auch ohne Ton spielbar.

In der Variante mit drei Antworten sind zusätzlich die Tasten **1, 2 und 3** nutzbar. Weitergeleitete Controller-Ereignisse unterstützen Links/Rechts und A/Start; B/Back führt zurück. Die Weiterleitung muss von der Box unterstützt werden. Die Suchvariante wird mit Touch oder Maus bedient.

## Eigene Suchobjekte einrichten

In der MuPiBox-Administration **Community-Apps → MuPi-Escape → App-Verwaltung öffnen** wählen.

1. Einen Raum und ein vorhandenes Objekt auswählen oder **Neues Objekt** hinzufügen.
2. Einen passenden Namen eingeben, etwa „Rote Hausschuhe“.
3. **Bereich neu markieren** wählen und mit Maus oder Finger ein Rechteck eng um das Objekt ziehen.
4. Die Ausschnitt-Vorschau kontrollieren. Optional einen eigenen Vorlesetext und einen Hilfehinweis eingeben.
5. **Alles speichern**. Das Spiel auf der Box schließen und neu öffnen.

Objekte lassen sich ausschalten oder entfernen. Pro Raum sind bis zu **24 Objekte** möglich; mindestens eines muss eingeschaltet bleiben. **Standardobjekte dieses Raums laden** stellt die mitgelieferten Markierungen dieses Raums im Entwurf wieder her. Erst Speichern übernimmt die Änderungen.

Die eigenen Markierungen gelten für die Suchvariante. Die Variante mit drei Bildantworten verwendet weiterhin ihre festen Fragen und Antworten.

In derselben Verwaltung lassen sich die Spielvariante, automatisches Vorlesen, das Merken des Fortschritts und zusätzliche Objektnamen einstellen. Bei einem Speicherfehler oder einem Änderungskonflikt bleibt der Entwurf erhalten.

## Fortschritt und Pausen

Auf Wunsch merkt sich die App den Fortschritt und die ausgewählten Suchaufgaben. Ein begonnenes Abenteuer kann über **Weiterspielen** fortgesetzt werden. Nach dem Abschluss erscheint stattdessen **Neues Abenteuer starten**.

Ein vorzeitiger Neustart über **Von vorne anfangen** setzt den Fortschritt erst nach Bestätigung zurück. Die eigenen Objektmarkierungen bleiben erhalten.

Bei einer Unterbrechung pausiert das Spiel. Zum Fortsetzen **Weiterspielen** bestätigen. Der Spielstand ist ein gemeinsamer App-Spielstand auf der Box; getrennte Spielstände pro Kind sind nicht vorgesehen.

## Installation und Berechtigungen

Das `.mupiapp`-Paket in der MuPiBox-Administration unter **Community-Apps → eigenes Plugin testen → App-Paket auswählen** installieren. Die aktuelle Version benötigt ungefähr **19 MB** und bleibt unter der Uploadgrenze von 25 MB.

Die App benötigt `storage`, `audio` und `controller`. Die Web-Verwaltung benötigt `settings.read` und `settings.write`. Sie verwendet die bestehende Admin-Anmeldung der MuPiBox.

Alle Raumbilder und das Cover sind mitgeliefert. Die App fordert keine Netzwerk-, Kamera- oder Mikrofonrechte an und steuert nicht den Musikplayer. Einstellungen und Spielstand werden appbezogen auf der Box gespeichert. Es werden keine Kinderprofile angelegt.

## Entwicklung

App-ID: `community.mupi-escape`. Die App verwendet die öffentliche MuPiBox-SDK. Herkunft der Illustrationen: [ARTWORK.md](ARTWORK.md). Code-Lizenz: [LICENSE.txt](LICENSE.txt).

Tests für Spiellogik, Objektmarkierungen, Web-Verwaltung und Übergänge liegen unter `tests/test_mupi_escape*`. Browserprüfungen verwenden teilweise simulierte SDK-Aufrufe und Bildlade-Ereignisse; sie ersetzen den Test auf der Box nicht.

Paket erstellen und prüfen, aus dem Repository-Verzeichnis:

```sh
python tools/mupiapp.py pack examples/mupi-escape dist/mupi-escape.mupiapp --exclude README.md --exclude ARTWORK.md
python tools/mupiapp.py validate dist/mupi-escape.mupiapp
```
