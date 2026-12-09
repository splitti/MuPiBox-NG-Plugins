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
| `sdk.library.search(query,offset,limit)` | `library.folders` | `media-library` |
| `sdk.library.cover(folderId)` | `library.cover` | `media-library` |
| `sdk.library.playSingle(folderId,index,reference)` | `library.play` | `media-library-control` |
| `sdk.playback.waitForEnd(session,trackId,{signal})` | `playback.status` | `playback` |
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

## Medienbibliothek und zuverlässiges Titelende (kommende NG-Alpha)

Vor Benutzung die Host-Flags `librarySingleTrack` und `playbackEndedHistory`
prüfen; die SDK-Revision bleibt kompatibel bei 1.2. Alte Hosts dürfen nicht
auf ungeschützte Wiedergabe oder eine geschätzte Titeldauer zurückfallen.

```js
const sdk = MuPiBoxSDK;
const caps = await sdk.capabilities();
if (!caps.librarySingleTrack || !caps.playbackEndedHistory) {
  throw Error("Box aktualisieren");
}
// folderId und track aus library.folders()/library.tracks().
// Für diese Seite einmalig abspielen, nicht das folgende Albumkapitel.
const started = await sdk.library.playSingle(folderId, track.index, {
  track_id: track.track_id, revision: track.revision
});
const pageAbort = new AbortController();
const result = await sdk.playback.waitForEnd(started.session, track.track_id, {
  signal: pageAbort.signal
});
if (!result.cancelled) {
  // result.event === "playback.ended"; erst jetzt Seite wechseln.
}
// Beim manuellen Blättern, Stoppen, App-Wechsel oder Exit: pageAbort.abort().
```

Drei separate Freigaben werden benötigt: `media-library` für die Auswahl,
`media-library-control` für den Start und `playback` für die Statusmeldung.
`playback-control` ist für Transportbefehle separat. `playback.status()`
liefert zusätzlich die eigene aktive `session` (0 bei Abbruch/Fremdübernahme)
sowie die aktuelle eigene `track_id` und die jüngsten natürlichen EOF-Ereignisse der eigenen App als `ended`.
Jeder Eintrag enthält `sequence`, `session`, `folder_id`, `track_id` und
`provider`. Der Host hält maximal 32 EOF-Ereignisse im RAM, nicht auf Platte.
Pausieren, Stoppen, Überspringen und Wiedergabefehler sind kein EOF.
Bei einem Titelwechsel durch andere Steuerungen ohne EOF darf die App nicht
weiterblättern. Eine alte Session nicht weiterverwenden. Bei Neustart gilt
ein neuer Host-Zustand; alte Session-IDs nicht persistent speichern.

Für das Web-Admin-Frontend existiert `MuPiBoxAdminSDK.library`. Die App muss
`library.read` in den Admin-Capabilities und den Grund
`admin.library.read` im Manifest deklarieren; der Administrator muss dies
separat freigeben. `folders()`, `search()`, `tracks()` und `cover()`
bieten eine lesende Auswahl. Die normale, unverbundene Browser-Vorschau
erhält weiterhin keine privaten Box-Dateien. Eigene Bücher der App sind
dagegen über ihre freigegebenen `files.list/read`-Pfade zugänglich.

`tracks()` liefert zusätzlich vorhandene indizierte Metadaten
(`artist`, `album`, `trackNumber`). `folders()` liefert `hasCover`.
`cover(folderId)` liefert `{image: "data:image/jpeg;base64,..." }` bzw.
`{image:null}`. Es handelt sich um ein begrenztes Thumbnail einer bereits
indizierten Coverdatei; eingebettete Cover werden nicht extrahiert und es
werden keine externen URLs, Originalbilder oder Pfade zurückgegeben.
