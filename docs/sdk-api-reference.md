# MuPiBox NG Community-App-SDK – Plattformfunktionen (Revision 1.2)

Die bestehende `apiVersion: "1"` bleibt kompatibel. Seit SDK-Revision **1.1**
können Community-Apps geprüfte MuPiBox-Plattformfunktionen ohne eigene
HTTP-Requests aufrufen. Revision 1.2 ergänzt Player-Steuerung, lokale/NAS-Bibliothek und Gerätemetriken. Die SDK-Revision allein schaltet auf alten Boxen keine
Funktionen frei: Die NG-Host-Version muss die jeweilige Bridge-Methode ebenfalls
unterstützen.

**Wichtig:** Das SDK ist kein unbeschränkter Proxy zur MuPiBox-HTTP-API.
Admin-Passwörter, Systemkonfiguration, WLAN-Zugangsdaten, Dateipfade,
Neustart/Shutdown, Updates und beliebige API-URLs bleiben gesperrt. Die Box
identifiziert die installierte App anhand ihrer Host-Sitzung und kontrolliert
bei *jedem* Aufruf die genehmigten Manifest-Berechtigungen. Sie erhält niemals
das Admin-Cookie oder einen Touch-Token.

## Ton auf der Box (NG 1.1.3-test.2 und neuer)

Die Box schaltet den Browser-Ton von Web-Apps stumm: HTML-Audio und -Video,
`new Audio()`, WebAudio und `speechSynthesis`. Dieser Ton lief bisher an der
Box-Lautstärke, der Maximallautstärke und dem Kopfhörerlimit vorbei. Jeder Ton
auf der Box läuft über die Host-Methoden (`audio.playNote`, `playChord`,
`playSample`, `playMusic`, `playClip`, `tts.speak`, `recording.play`; alle mit
Berechtigung `audio`). Der Host wendet Maximallautstärke, Kopfhörerlimit,
Elternkontrolle und Box-Lautstärke 0 an. Browser-Ton nur in der
Browser-Vorschau verwenden (`sdk.isHosted` ist dort `false`). Details und
Beispiel: [`manifest-v1.md`](manifest-v1.md#sound-on-the-box-goes-through-the-host-only-ng-113-test2-and-newer).

## Plattform-Methoden

Alle Methoden geben ein `Promise` zurück. Eine ungültige Eingabe führt zu
einem `TypeError`, eine fehlende Host-Funktion oder Berechtigung zu einer
abgelehnten Promise (typischerweise HTTP 400/403), ein momentan nicht
ausführbarer Vorgang zu einer abgelehnten Promise (typischerweise HTTP 409/503).

| SDK-Funktion | Bridge | Manifest-Berechtigung | Ergebnis / Verhalten |
| --- | --- | --- | --- |
| `sdk.capabilities()` | `host.capabilities` | keine | Aktuelle Host-Methoden samt `permission`, `granted`, `touchOnly`, `available`. |
| `sdk.supports(method)` | `host.capabilities` | keine | `true` nur bei aktuell verfügbarer Methode. |
| `sdk.getContext()` | `host.context` | keine | App-Kontext und SDK-Revision. |
| `sdk.device.info()` | `device.info` | `device-status` | Versionsnummer, Sprache, API-/SDK-Revision (keine Box-ID). |
| `sdk.device.system()` | `device.system` | `device-status` | Internet, WLAN-Qualität, Akku. Keine IP, MAC, Hostnamen oder Zugangsdaten. |
| `sdk.device.display()` | `device.display` | `device-status` | Effektive Helligkeit, Nachtmodus, konfigurierte UI-Drehung. |
| `sdk.device.audio()` | `device.audio` | `device-status` | Konfigurierte Start-/Maximallautstärke sowie ggf. Player-Lautstärke. Nur lesend. |
| `sdk.device.metrics()` | `device.metrics` | `device-status` | CPU-/RAM-/Speicherplatz-Auslastung in Prozent, Temperatur in °C, Zeitstempel; fünf Sekunden Cache. |
| `sdk.playback.status()` | `playback.status` | `playback` | Aktiver Titel, Quelle, Zustand, Interpret, Position, Dauer, Cover. |
| `sdk.playback.queue()` | `playback.queue` | `playback` | Aktuell geladene lokale/NAS-Titelliste, max. 100 Einträge; keine Bibliothekssuche über die Queue. |
| `sdk.playback.transport(action)` | `playback.transport` | `playback-control` | Wiedergabe-Toggle, nächster/voriger Titel, Lautstärke hoch/runter. |
| `sdk.playback.control(action)` | `playback.control` | `playback-control` | Explizit play/pause/stop der aktiven Quelle; Spotify unterstützt kein Stop. |
| `sdk.playback.seek(positionMs)` | `playback.seek` | `playback-control` | Position in Millisekunden; lokal und Spotify, nicht für Live-Radio oder Music Assistant. |
| `sdk.playback.volume(value, relative=false)` | `playback.volume` | `playback-control` | Absolut 0–100 oder relativ −100 bis 100; Host begrenzt auf Maximallautstärke. |
| `sdk.playback.select(session,index)` | `playback.select` | `playback-control` | Titel aus aktueller lokaler/NAS-Warteschlange wählen; Session aus queue(), Index 0–99. |

Gültige Transport-Aktionen: `play_pause`, `next`, `previous`,
`volume_up`, `volume_down`. Die Box verwendet die bestehende,
quellenübergreifende Transportlogik (einschließlich Spotify/Sendspin),
Kindersicherung und Lautstärkebegrenzung. Andere Aktionen sind in transport() verboten. Ab SDK-Revision 1.2 gibt es die getrennten Methoden oben. Vor Nutzung mit supports() prüfen; ältere Hosts lehnen sie ab. Play, Seek und Titelauswahl beachten Elternschutz. Bibliotheksfunktionen sind getrennt und benötigen neue Rechte; keine beliebigen URLs. Softwaretests ersetzen keine Hardwareabnahme.

### Lokale und NAS-Medienbibliothek (SDK 1.2)

| SDK-Methode | Bridge | Manifest-Berechtigung |
| --- | --- | --- |
| `sdk.library.folders(query='',offset=0,limit=50)` | `library.folders` | `media-library` |
| `sdk.library.tracks(folderId,offset=0,limit=50)` | `library.tracks` | `media-library` |
| `sdk.library.play(folderId,index?,reference?)` | `library.play` | `media-library-control` |

Nur der bereits indizierte lokale/NAS-Bestand: keine Pfade, Dateiinhalte, Netzadressen oder externen Provider-Suchen. Die Ordnersuche berücksichtigt den Namen, nicht sämtliche Metadaten. Je Seite höchstens 100 Treffer, Ordnersuche prüft höchstens 500 Einträge; bei `nextOffset >= 0` weiterblättern (auch bei einer leeren Seite), bei `-1` ist das Ende erreicht. Die Antwort enthält `folders:[{id,title,provider,trackCount}]` bzw. `tracks:[{index,title,track_id,revision}]`. Bei Bibliotheksänderungen Seite neu laden. `play()` startet den Ordner von Anfang an bzw. beim gewählten nullbasierten Titel. Zugriff auf gesperrte Provider wird verweigert; ID muss im aktuellen Bestand existieren. Beide neuen Rechte werden unabhängig voneinander und nur mit Admin-Zustimmung erteilt.

Für gespeicherte Zuordnungen zusätzlich die opaque `track_id` und `revision` aus
der Titelliste speichern. Auf Hosts mit `libraryTrackReferences: true` in
`host.capabilities` kann `sdk.library.play(folderId,index,{track_id,revision})`
die Referenz beim Start atomar prüfen. Veraltete Referenzen werden mit error.status === 409 abgelehnt,
niemals automatisch durch einen anderen Index ersetzt. Alte Hosts bzw. fehlende
Revisionswerte dürfen nicht zu einem ungeschützten Fallback führen.
Die Revision basiert auf der beim Indexieren beobachteten Dateigröße und
Änderungszeit, nicht auf einem Audio-Hash.

### Berechtigungen

Eine App deklariert nur die tatsächlich benötigten Rechte in
`manifest.json`, zum Beispiel:

```json
{
  "apiVersion": "1",
  "id": "community.player-control",
  "name": "Spieler-Anzeige",
  "version": "1.0.0",
  "runtime": "web",
  "entry": "index.html",
  "permissions": ["device-status", "playback", "playback-control"]
}
```

Die manifestierten Berechtigungen müssen vom Administrator beim Installieren
oder Berechtigungswechsel ausdrücklich freigegeben werden. Eine bestehende
App erhält sie beim NG-Update **nicht** automatisch.

Die bisherigen Bereiche `storage`, `audio`, `tts`, `camera`,
`photos`, `shared`, `links`, `homeassistant` und Input-/Lifecycle-
Events bleiben unverändert. `camera`, `photos` und Datei-`shared.read`
sind nur mit einer gültigen lokalen Touch-Sitzung zugänglich. Zusätzlich
gilt die gesonderte Kamerabestätigung, die Foto-Speicherbeschränkung bzw.
die Ordner-Freigabe.

### Beispiel: Statusanzeige

```js
const sdk = window.MuPiBoxSDK;

if (await sdk.supports('device.system')) {
  const {battery, wifi, internet} = await sdk.device.system();
  // nur die von der Box freigegebenen, unkritischen Werte anzeigen
}

if (await sdk.supports('playback.status')) {
  const current = await sdk.playback.status();
  console.log(current.title, current.state);
}

if (await sdk.supports('playback.transport')) {
  await sdk.playback.transport('play_pause');
}
```

Statusmethoden sind Momentaufnahmen. Apps können sparsam pollen; es gibt
keinen garantierten Echtzeit-Push für diese neuen Plattformzustände.
`sdk.on('input',...)` und die vorhandenen Lifecycle-Events sind davon
unabhängig. Häufige Polling-Schleifen vermeiden, insbesondere auf Pi 4.

### Versions- und Fehlerbehandlung

```js
try {
  const capabilities = await sdk.capabilities();
  if (capabilities.sdkRevision === '1.2') {
    // capabilities.methods[i].available prüfen
  }
} catch (error) {
  // alter NG-Host, unterbrochene Verbindung oder API-Fehler
  console.warn('SDK capabilities unavailable:', error.message);
}
```

Eine ausstehende Permission wird nicht durch SDK-Validierung freigegeben:
Der Host entscheidet bei jeder einzelnen Operation. Bei alten NG-Versionen
mit Bridge-API 1, aber ohne `host.capabilities`, wirft `capabilities()`
einen Fehler. So können Apps kompatibel ausweichen. `supports()` liefert
bei fehlendem Host oder in der isolierten Browser-Vorschau `false`.

## Wartung und API-Abgleich

Der NG-Quellcode führt ein vollständiges, **statisch erfasstes** Inventar
seiner HTTP-Endpunkte unter
`docs/community-sdk-api-inventory.md`. Neue Routen lassen den CI-Abgleich
fehlschlagen, bis ihre SDK-Eignung geprüft und das Inventar aktualisiert ist.

Die NG-Bridge besitzt eine zentrale Capability-Liste
(`internal/server/plugin_sdk_api.go`) und einen strikt gefilterten
Iframe-Runner. In diesem SDK-Repository prüft
`tests/test_sdk_platform.js` alle benutzten Bridge-Methoden gegen
`schema/sdk-bridge-methods.json`. Die Vertragssnapshots müssen bei
neuen Host-Methoden zusammen aktualisiert werden.

Weitere API-Funktionen sind möglich, aber **nicht automatisch freigegeben**:
Jede neue Funktion braucht ein eindeutiges Permission-Modell, Input-/Output-
Beschränkungen, Tests, Fehlerbehandlung, Dokumentation und eine Prüfung,
ob Elternschutz sowie Ressourcenlimits eingehalten werden.

### USB Audio-CD an Linux-Boxen (optical-media, nur lokale Touch-Sitzung)

Die App benötigt die ausdrückliche `optical-media`-Berechtigung. Der Host
öffnet ausschließlich verifizierte USB-CD-Geräte mit IDs `sr0` … `sr99`,
während das SDK keine Linux-Gerätehandles, Audio-Samples, Netzwerkberechtigung
oder Authentifizierungsdaten erhält.

| Methode | Bedeutung |
| --- | --- |
| `optical.list()` | USB-Laufwerke `[{id,name,status}]`, Status `ready`, `tray-open`, `empty` u.a. |
| `optical.disc(device)` | `{device,first,last,tracks,discId,trackList:[{number,start,duration}]}`; TOC in Sekunden |
| `optical.play(device,track,discId)` | Lokal starten (Track 0 = erster), erwartete CD-ID ist Pflicht |
| `optical.status()` | `{active,device,state,track,tracks,position,duration,volume}` oder `{active:false}` |
| `optical.transport(action,device,discId)` | `toggle`, `next`, `previous`, `stop` (nur ausgewähltes Gerät) |
| `optical.seek(device,discId,position)` | In Sekunden innerhalb des laufenden CD-Tracks springen; mpv-Hardwareabnahme offen |
| `optical.drive(device,action)` | `eject`, `close`, `spindown` (einzelnes Laufwerk) |
| `optical.metadata(device,discId)` | Optionaler Host-Lookup: Album/Interpret/Titelnamen/CoverData, **nur auf bewusste Nutzeraktion** |

`discId` ist die 28 Zeichen lange MusicBrainz-Disc-ID aus den TOC-Sektoren.
Sie schützt auch vor vertauschten CDs mit gleicher Titelanzahl. Der Host
prüft sie bei jedem Play-/Next-/Seek-Aufruf erneut; bei Austausch stoppt
er die alte CD-Wiedergabe. `optical.status().track` ist die 1-basierte
Position in der aktuellen CD-Audio-Queue, nicht zwingend die CD-Titelnummer.

Der Online-Lookup erfolgt nur über die HTTPS-Fixhosts `musicbrainz.org`,
`coverartarchive.org` sowie Art-Archiv-Unterdomains. Er benötigt keine
Netzwerkberechtigung der App. Requests, Redirects, IP-Ziele, Format,
Covergröße, Cache, Timeouts und Rate sind begrenzt; kein Audio oder Token
wird übertragen. Offline funktionieren CD-Wiedergabe und Track-Längen
weiter. Alle Methoden sind nur mit **lokal genehmigter Touch-Sitzung**
verfügbar – keine Admin-Vorschau und kein generisches Systemproxy.

**Noch nicht als Hardware-abgenommen markieren:** Hotplug/USB-Reset,
mpv-CDDA-Seek-Positionssemantik, Disc-Extra-Medien und Laufwerkstrays
sind ohne physische CD/Laufwerk auf Pi 4/5 nur softwareseitig getestet.

### Lokale Cover-Vorschaubilder (cover-art)

`await MuPiBoxSDK.covers.sample()` liefert bis zu acht zufällig gewählte,
auf 160 × 160 Pixel verkleinerte JPEG-Data-URLs für Memory-Spiele.
Nur mit ausdrücklich erteilter Berechtigung `cover-art` und aktiver lokaler
Touch-Sitzung. Kein Netzwerkzugriff, keine Pfade, Titel, Dateinamen oder
Originaldateien. Unterstützt lokal vorhandene JPEG-, PNG- und GIF-Bilder
innerhalb der Größenlimits; andere Formate werden übersprungen.
Browser-Vorschau liefert eine leere Liste; ältere Hosts oder entzogene
Berechtigungen können den Aufruf ablehnen. Apps müssen klassisches Offline-Spiel
als Rückfall anbieten und sollen Bilder nur für die aktuelle Runde im RAM halten.

### Lokale Ausmalbilder (coloring-pages)

Nur mit ausdrücklich erteilter Berechtigung und aktiver lokaler Touch-Sitzung:
`sdk.coloring.list()` liefert bis zu 128 Bild-IDs und Titel aus dem bereits
vorhandenen lokalen Ausmalbilder-Ordner. `sdk.coloring.get(id)` liefert eine
transparente PNG-Kontur als Data-URL, höchstens 1024 × 768 Pixel. Kein
Schreibzugriff, keine beliebigen Pfade und keine Netzwerkfreigabe. Apps müssen
auch ohne diese optionale Funktion freies Malen anbieten.

## Kamera und Galerie

Die schon hostseitig vorhandenen Methoden für Kameramodi, Live-Vorschau und Albumimport sind nun auch im kanonischen SDK enthalten. Details und Berechtigungen: [Kamera- und Foto-SDK](photo-camera-sdk.md). Weiterhin ausschließlich lokal mit expliziter Freigabe.

## Admin-SDK: Audioaufnahmen (Alpha 87+)

Nur in der eigenen, authentifizierten App-Verwaltung: `MuPiBoxAdminSDK.audio`.
[Manifest, vollständige Methodenreferenz und Test-App](community-admin-audio-recording.md).

## MuPi Weather (compatible host required)

`sdk.weather.forecast()` invokes `weather.forecast` with no arguments. This is a dedicated capability for the reviewed `community.mupi-weather` app, requiring approved `weather` and `storage` permissions and an explicit enabled flag in owner-managed settings. No general network access is granted. The host chooses the configured city/postcode, optionally narrowed by country/region, and returns `{place, timezone, hemisphere, updated, stale, days:[{date,code,min,max,rain,wind,uv,sunrise,sunset}]}` for three local dates. The optional coarse hemisphere flag is "north" or "south" and enables seasonal artwork without exposing coordinates. Numeric values can be null. Units: °C, precipitation probability %, km/h, UV index; WMO weather codes. Time strings are local to the forecast location. Use `supports('weather.forecast')` before invoking; denied/unavailable is not sunny weather. Open-Meteo's free service is for non-commercial use only. Show attribution (weather data by Open-Meteo.com, CC BY 4.0; geocoding by GeoNames), and disclose that the town/postcode and approximate coordinates are sent to the service. No GPS, street address or child-provided query.

`sdk.football.data()` invokes `football.data` with no arguments. It is reserved for the reviewed
`community.mupi-football` app (permissions `football` and `storage`). The host asks `api.openligadb.de` for the
current matchday and the table of the league the parents chose; NG 1.2.1 or newer.

## Timer (`timers`, NG ab 1.1.2, nur auf der Box)

| SDK-Funktion | Bridge | Ergebnis / Verhalten |
| --- | --- | --- |
| `sdk.timer.set(slot, delaySeconds)` | `timer.set` | Startet oder ersetzt Timer 1 oder 2. 5 Sekunden bis 30 Tage. |
| `sdk.timer.cancel(slot)` | `timer.cancel` | Löscht den Timer, auch wenn er schon abgelaufen ist. |
| `sdk.timer.list()` | `timer.list` | `{timers:[{slot,dueAt,delivered}]}`, `dueAt` als UTC-Zeit. |
| `sdk.timer.onFired(callback)` | Ereignis `timer.fired` | Liefert `{slot}`. Der Rückgabewert meldet den Listener ab. |

- Jede App hat je Benutzerprofil zwei eigene Timer. Sie überstehen einen
  Neustart der Box. Ein App-Update, das Deaktivieren der App und der Entzug des
  Rechts löschen sie.
- Läuft die App bei Ablauf, erhält sie `timer.fired`. Läuft sie nicht, öffnet
  die Box sie, sofern Profil, Recht und Elternschutz das erlauben. Dann kommt
  kein Ereignis; `list()` zeigt den Timer mit `delivered: true`.
- Im Standby öffnet die Box nichts. Ist ein Timer um mehr als fünf Minuten
  überfällig, startet die App nicht mehr von selbst; `list()` zeigt ihn weiter
  mit `delivered: false`.
- Deshalb nach jedem Start erst den Listener anmelden und dann einmal `list()`
  aufrufen. Einen behandelten Timer mit `cancel()` löschen, sonst steht er beim
  nächsten Start wieder in der Liste.
- Vor der Nutzung `sdk.supports('timer.set')` prüfen. Versionen vor 1.1.2
  lehnen Apps mit dem Recht `timers` bei der Installation ab. Solche Apps
  gehören deshalb nicht in den allgemeinen Katalog `apps.json`.

```js
async function handle(slot) { ring(slot); await sdk.timer.cancel(slot); }
sdk.timer.onFired(({slot}) => handle(slot));
for (const t of (await sdk.timer.list()).timers) {
  if (t.delivered || Date.parse(t.dueAt) <= Date.now()) await handle(t.slot);
}
await sdk.timer.set(1, 10 * 60);
```

## Eigene Aufnahmen (`audio` und `shared-assets`, Host mit `audio.recording.play`)

Spielt auf dem Touchdisplay ab, was Eltern in der App-Verwaltung aufgenommen
haben, etwa eine vorgelesene Buchseite. Kein Mikrofonzugriff nötig.

| SDK-Funktion | Bridge | Ergebnis / Verhalten |
| --- | --- | --- |
| `sdk.recording.play(path)` | `audio.recording.play`, `.wait` | Startet die Aufnahme und liefert `{ended, stop()}`. |
| `ended` | `audio.recording.wait` | Promise, endet genau einmal mit `completed`, `stopped` oder `error`. |
| `stop()` am Ergebnis | `audio.recording.stop` | Stoppt nur diese Aufnahme, nie eine spätere. |
| `sdk.recording.stop()` | `audio.recording.stop` | Stoppt die laufende Aufnahme der App. |
| `sdk.recording.status()` | `audio.recording.status` | `{state, playing, request_id}` |

- `path` ist relativ zum Ordner der App, zum Beispiel
  `books/mein-buch/seite-01.ogg`. Erlaubt sind `.ogg` und `.webm` aus den
  freigegebenen Ordnern der eigenen App, höchstens 8 MiB und 3 Minuten.
- Aufnahme und Sprachausgabe teilen sich einen Platz. Läuft schon etwas, lehnt
  der Host den Start ab. Vor der nächsten Seite deshalb erst stoppen.
- Musik pausiert und läuft danach weiter, außer jemand hat sie inzwischen
  gestoppt oder die Elternkontrolle sperrt. Es gilt die Lautstärke der Box.
- Beim Verlassen der App, im Standby und bei einer Sperre endet die Aufnahme.
- Vor der Nutzung `sdk.supports('audio.recording.play')` prüfen und auf älteren
  Hosts die Schaltfläche ausblenden.
- Ab NG 1.2.0 spielt ein gekoppelter Browser die Aufnahme selbst, wenn die
  Freigabe die Medienordner einschließt. Die Box und ihre Musik bleiben
  unberührt, ein neuer Start löst den laufenden ab. Verlangt der Browser eine
  erste Berührung, zeigt die Box-Seite den Knopf „Ton einschalten“. Nach Ablauf
  oder Widerruf scheitert der Start. Ob `.ogg` und `.webm` laufen, hängt vom
  Browser ab, vor allem bei älteren iPads. Ohne Kopplung, etwa in der
  Admin-Vorschau, gibt es die Funktion nicht.
- Öffnet ein Timer die App, kann sie die Aufnahme genauso starten.

```js
let current = null;
async function readPage(path) {
  await current?.stop();
  current = await sdk.recording.play(path);
  showPlaying(true);
  const mine = current;
  const state = await mine.ended;       // completed, stopped oder error
  if (mine === current) showPlaying(false);
  return state;
}
```

## Statusleiste (kein zusätzliches Recht, NG ab 1.2.0, nur auf der Box)

Eine App darf ein Symbol in der Statusleiste anbieten. Symbole und Aktionen
stehen fest im Manifest; Eltern geben das Symbol je App frei (optional je
Profil). Ohne Freigabe erscheint nichts.

```json
"statusBar": {
  "icons": [{"id": "off", "symbol": "light", "label": "Licht"},
            {"id": "on", "symbol": "star", "label": "Licht an"}],
  "tap": {"type": "open"},
  "longPress": {"type": "info"}
}
```

- `symbol`: `animal`, `bell`, `book`, `game`, `heart`, `info`, `light`, `moon`,
  `music`, `radio`, `star`.
- `type`: `open` (App öffnen), `info` (Name und Text zeigen) oder
  `homeassistant` mit `target` und `command`. Letzteres braucht das Recht
  `homeassistant`; ausgeführt wird nur, was Eltern für Home Assistant erlaubt
  haben.

| Aufruf | Methode | Wirkung |
|---|---|---|
| `sdk.statusbar.set({icon, text, ttlSeconds})` | `statusbar.set` | Wählt ein Symbol und einen Text bis 8 Zeichen. Gilt 1 Stunde, höchstens 24 Stunden. Höchstens eine Änderung je Sekunde. |
| `sdk.statusbar.clear()` | `statusbar.clear` | Zurück zum ersten Symbol ohne Text. |

Die App läuft nach dem Schließen nicht weiter: Der Wert bleibt bis zum Ablauf
oder Neustart der Box stehen. Vor der Nutzung `sdk.supports('statusbar.set')`
prüfen. Ältere Versionen ignorieren den Block `statusBar`.

## App status (MuPiBox NG 1.2.0, no permission)

`sdk.appStatus()` (`app.status`) resolves to `{running}`: whether this app is on
the box's screen now. A management page uses `MuPiBoxAdminSDK.app.status()` to
tell parents when something only takes effect while the app is open on the box.
Older boxes reject the method; treat that as unknown, not as stopped.

## TIDAL (MuPiBox NG 1.2.0 or later, permission `tidal`)

The box's TIDAL service is unofficial. TIDAL has not approved it and can change
or block access at any time. Parents agree to use it at their own risk in Admin;
until then calls answer `tidal:setup`.

| SDK call | Bridge method | Result |
| --- | --- | --- |
| `sdk.tidal.tiles()` | `tidal.tiles` | `{items:[{type,id,title}]}`, the tiles parents chose for the active profile |
| `sdk.tidal.browse(type,id)` | `tidal.browse` | `{items:[{type,id,title,info}]}` |
| `sdk.tidal.cover(type,id)` | `tidal.cover` | `{image}` as a `data:` URL |
| `sdk.tidal.play(type,id,parent)` | `tidal.play` | `{started}`; `parent` is `album:<id>` or `playlist:<id>` |

Only tiles and what was listed below them can be opened. After a change of
profile or tiles a call is refused; load `tidal.tiles` again. Errors are
`tidal:setup`, `tidal:locked` or `tidal:unavailable`.

## Audiobookshelf (MuPiBox NG 1.2.0, permission `audiobookshelf`)

The box holds server address and token; an app only sees book IDs, titles,
covers and positions of the approved libraries. Positions count over the whole
book and are kept per profile.

| SDK | Bridge method | Result |
| --- | --- | --- |
| `sdk.audiobookshelf.books({library,page})` | `audiobookshelf.books` | `{libraries,library,books:[{id,title,author,position,duration,finished}],total,recent}` |
| `sdk.audiobookshelf.cover(id)` | `audiobookshelf.cover` | `{image}` as a `data:` URL |
| `sdk.audiobookshelf.play(id,{restart})` | `audiobookshelf.play` | `{started}`; continues where the profile stopped |

A refused request rejects with the message `audiobookshelf:setup`, `audiobookshelf:token`, `audiobookshelf:locked`, `audiobookshelf:inactive` (parents just switched the function off) or `audiobookshelf:unavailable`.
Apps with this permission belong to `capability-apps.json` only.

## WLED lights (MuPiBox NG 1.2.0, permission `wled`)

The box talks to the controllers; an app never sees an address. Only devices a
parent has allowed for apps are listed. Commands are refused during rest times,
and at most five per second are accepted.

| Call | Method | Effect |
|---|---|---|
| `sdk.wled.list()` | `wled.list` | `{devices:[{id,name,reachable,on,brightness,preset,effects,presets}]}` |
| `sdk.wled.command({id,on,brightness,preset,effect,color})` | `wled.command` | Changes only the given fields. `brightness` 1–255, `preset` 1–250, `color` `#rrggbb`. |

Apps with this permission belong to `capability-apps.json` only, so that older
boxes skip them.
