# Audiobookshelf Sync & On-Demand Offline Cache

Speicherschonende Integration von **Audiobookshelf** in **MuPiBox-NG** für große Hörbuch-Bibliotheken (600+ Titel) auf SD-Karten.

## Funktionen
- **15s-Stub-Sync (`host/scripts/audiobookshelf-sync.py`)**: Synchronisiert freigegebene Hörbücher samt Cover als 15-Sekunden-Platzhalter.
- **Nahtloses On-Demand-Caching (`host/scripts/audiobookshelf-ondemand.py`)**: Erkennt die Wiedergabe eines Stub-Hörbuchs über `/api/library/player-state`, lädt Track 1 sofort in den laufenden `mpv`-IPC-Socket und speichert die restlichen Kapitel im Hintergrund dauerhaft offline (`"mode": "offline"`).
- **NAS-Offline-Schutz & Selective Prune**: Prüft vor jedem Sync per 3s-Timeout (`/api/libraries`), ob der Server erreichbar ist. Entzieht man dem API-User in Audiobookshelf per Schlagwort Hörbücher, werden nur ungeladene Stubs entfernt – bereits offline gecachte Hörbücher bleiben erhalten.
- **Cache-Bereinigung (`host/scripts/audiobookshelf-evict.py`)**: Wandelt offline gecachte Hörbücher bei Bedarf wieder in platzsparende Stubs um (`--list`, `--match`, `--keep-free-gb`, `--all`).
