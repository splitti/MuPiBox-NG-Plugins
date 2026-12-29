# JSON-Schnittstelle für Aufgaben · Format 2

Eine UTF-8-JSON-Datei kann beim App-Start geladen oder in der Web-Verwaltung importiert werden. Dieselbe Datei kann ein externer Aufgabengenerator erstellen. Die App ruft selbst keinen Webdienst auf.

## Automatisch beim App-Start

1. Testpaket installieren und die neue Berechtigung **Shared Assets / eigene App-Dateien lesen** bestätigen.
2. In der SMB-Freigabe der Box die Datei hier ablegen:

   `CommunityApps/community.mupi-mathe-mission/tasks/tasks.json`

3. In der App-Verwaltung **Bei jedem App-Start Aufgaben aus tasks/tasks.json laden** einschalten. Als Aufgabenquelle **Nur eigene Aufgaben** oder **Beispiele und eigene Aufgaben** wählen. Alles speichern.
4. App schließen und neu öffnen. Die Datei wird einmal neu gelesen; während einer laufenden Mission wechselt die Aufgabenliste nicht.

Die Datei ersetzt nur für diese Sitzung die Aufgaben aus dem Editor. Gespeicherte Editor-Aufgaben bleiben erhalten. Die übrigen Einstellungen, insbesondere Antwortmodus, Zahlenraum, Thema, mehrstufige Aufgaben und Mindestzahl, bleiben maßgeblich. Bei „Nur Beispiele“ werden Dateiaufgaben nicht gespielt.

Bei fehlender Datei, fehlender Freigabe, ungültigem JSON oder ungültigen Aufgaben bleibt der Start gesperrt. Die App zeigt den Grund und **Einstellungen neu laden**. Sie verwendet keine alte Datei und wechselt nicht still zu anderen Aufgaben. Es gibt keinen Datei-Cache. Lesevorgänge warten höchstens 12 Sekunden auf die Shared-Assets-Antwort.

Im Tablet-Browser erfordert dieser Weg eine Host-Version mit freigegebenen App-Medien und eine passende Freigabe der QR-Sitzung. Der JSON-Upload in der Verwaltung ist davon unabhängig. Die App liest ausschließlich den festen Pfad `tasks/tasks.json`, schreibt dort nichts und durchsucht keine anderen Ordner.

## Import und Export in der Web-Verwaltung

Unter **Eigene Aufgaben → JSON-Aufgaben importieren** die Datei wählen. Alle Aufgaben werden vor der Übernahme geprüft. Nach Bestätigung ersetzt der Import die Editor-Aufgaben im offenen Entwurf. Erst **Alles speichern** übernimmt ihn dauerhaft. Bei Fehlern oder Abbrechen bleibt der bisherige Entwurf erhalten.

**Aufgaben als JSON exportieren** lädt die aktuellen Editor-Aufgaben als `tasks.json` herunter und zeigt das JSON zusätzlich zum Kopieren an, falls der Browser den Download blockiert. Aktive Dateiaufgaben werden nicht in den Editor zurückgeschrieben. Wenn der Start aus Datei eingeschaltet ist, verwendet das Spiel weiter diese Datei, auch nach einem Editor-Import.

## Format

Siehe [vollständige Beispieldatei](tasks-example.json) mit Zahl, Geld und Textantwort sowie [JSON-Schema](tasks.schema.json).

```json
{
  "schemaVersion": 2,
  "tasks": [
    {
      "id": "own-bus-neu",
      "world": "trip",
      "title": "Auf zum Museum",
      "story": "24 Kinder fahren zum Museum. In einen Kleinbus passen 8 Kinder.",
      "question": "Wie viele Kleinbusse braucht die Gruppe?",
      "kind": "integer",
      "answer": "3",
      "unit": "Kleinbusse",
      "choices": ["2 Kleinbusse", "3 Kleinbusse", "4 Kleinbusse"],
      "correctIndex": 1,
      "range": "100",
      "enabled": true,
      "multiStep": false,
      "hints": ["Verteile die Kinder auf gleich große Gruppen."],
      "solution": "24 ÷ 8 = 3"
    }
  ]
}
```

| Feld | Bedeutung |
| --- | --- |
| `schemaVersion` | Für neue Dateien die Zahl `2`. |
| `tasks` | 1 bis 20 Aufgaben; IDs innerhalb der Datei eindeutig. |
| `id` | Stabile Kennung mit `own-`, danach 1–70 Buchstaben, Ziffern oder Bindestriche. |
| `world` | `trip` (Ausflug), `shop` (Einkaufen), `sport` oder `lab` (Forschen). |
| `title`, `story`, `question` | Pflichttexte; höchstens 80, 800 und 220 Zeichen. |
| `kind` | `integer` oder `money`; jede Aufgabe hat eine Zahlenlösung. |
| `answer` | Immer erforderlich: eine Zeichenkette, etwa `"3"` oder `"2,50"`. Keine Zahl als JSON-Zahl übergeben. |
| `unit` | Bei ganzen Zahlen erforderlich, höchstens 32 Zeichen. Bei Geld automatisch €. |
| `choices` | Immer erforderlich: genau drei unterschiedliche Texte mit jeweils höchstens 120 Zeichen. |
| `correctIndex` | Immer erforderlich: Index der richtigen Auswahlantwort, **0, 1 oder 2**. Die Anzeige im Spiel wird gemischt. |
| `range` | Zeichenkette `"100"` oder `"1000"`; beschreibt die fachliche Einordnung und wird nicht aus den Texten berechnet. |
| `enabled` | Optional, standardmäßig `true`. |
| `multiStep` | Optional, standardmäßig `false`; bei mehreren Rechenschritten `true`. |
| `hints` | Pflichtliste mit 0–3 Tipps, jeweils höchstens 250 Zeichen. |
| `solution` | Optionaler Lösungsweg, höchstens 600 Zeichen. |

Höchstens **60.000 UTF-8-Byte für die gesamte Datei**, einschließlich Formatierung. Leere Pflichttexte, doppelte IDs, falsche Antwortformate und doppelte Textantworten werden abgelehnt. Texte werden als Text angezeigt und nicht als HTML oder Programm ausgeführt. Die fachliche Richtigkeit muss der Ersteller prüfen; die App errechnet keine Lösung aus der Geschichte oder dem frei formulierten Lösungsweg.

## Externer Generator

Ein Dienst auf einem PC, NAS oder Server kann eine neue Datei in diesem Format erzeugen und über die vorhandene SMB-Freigabe ablegen. Empfohlen: zuerst in eine andere Datei schreiben und erst nach vollständiger Prüfung als `tasks.json` ersetzen. Die App liest bei ihrem nächsten Start die neue Fassung. Keine Zugangsdaten oder ausführbaren Skripte in diesen Ordner legen. Ein laufender Generator, ein KI-API-Aufruf und die Übertragung zur Box sind nicht Teil dieser App.


## Beide Antwortmodi und ältere Dateien

Jede Aufgabe in Format 2 definiert eine Zahlenlösung (`answer` und `unit`) und drei Auswahltexte mit `correctIndex`. Beispiel Training: Zahlenlösung `"16"`, Einheit `"Uhr"`, Auswahltexte `"Um 14 Uhr"`, `"Um 16 Uhr"`, `"Um 17 Uhr"`, richtige Karte Index 1. Im Zahlenmodus wird 16 eingegeben; im Auswahlmodus wird „Um 16 Uhr“ angetippt. Der globale Antwortmodus gilt damit für jede Aufgabe. Es gibt keinen Typ `text` mehr für neue Aufgaben.

Die Zahlenlösung und der markierte Auswahltext müssen dieselbe fachliche Antwort beschreiben. Das Programm kann die Bedeutung frei formulierter Texte nicht berechnen; `correctIndex` legt die richtige Karte fest. Nach einer richtigen Auswahl erscheint der vorhandene Lösungsweg und die Zahlenlösung mit Einheit.

Ältere Dateien in Format 1 mit Zahlen-/Geldaufgaben bleiben lesbar. Fehlende Auswahltexte werden aus der Zahl und Einheit erzeugt; beim Export stehen beide Antwortarten ausdrücklich in Format 2. Alte reine Textaufgaben ohne Zahlenlösung werden beim Dateiladen oder Import mit einem klaren Hinweis abgelehnt. Bereits gespeicherte Textaufgaben bleiben in der Verwaltung zur Korrektur zugänglich: Zahlenlösung und passende Einheit ergänzen und speichern. Texte und Auswahlmöglichkeiten bleiben erhalten; die App errät keine Zahl aus einem Satz.


Optionales Feld `skill` für die Lernstatistik: `addition`, `subtraction`, `multiplication`, `division`, `money`, `time`, `length`, `weight`, `volume`, `table`, `mixed` oder `custom`. Ohne Angabe erscheint eine eigene Aufgabe unter „Eigene Aufgabe“. Dies ist unabhängig von der Themenwelt; ein Ausflug kann beispielsweise eine Geteilt-Aufgabe enthalten.
