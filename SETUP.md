# Setup and validation

## Web application

Use Node 24 or newer and npm. From the folder containing package.json run

```sh
npm ci
npm test
npm run build
npm run dev
```

Vite serves the UI. The production bundle is in `dist/`. To prepare a server-free judge folder, run `node backend/portable.mjs` after the build. The resulting folder is `../Submission/Draftroom`. Distribute all its files together. The browser reads the official repository only after the viewer chooses **Demo data → Load GRID starter**. Demo games and practice drafts are synthetic.

## Local history

For a network-restricted browser, import a single official LoL file through **Demo data → Import match history**, or prepare the full scouting subset below. Multi-game files are supported. Use this only during the hackathon and judging period under Cloud9’s license.

Use Python 3.14+ with standard Zstandard support, or install the zstandard module for earlier Python. Set STL_DATA_DIR to a separate, private directory. Use an existing checkout or download the index and relevant files with curl through fetch.py.

```sh
export STL_DATA_DIR="$HOME/stl-hackathon-2026-grid-starter"
python3 backend/fetch.py
python3 backend/prepare.py
```

Import `$STL_DATA_DIR/draftroom-local.json` through the data menu. The default folder is a sibling of the project. Never add the feeds, extracted files or populated local build to Git or hosting. To build a private, preloaded copy for your own machine only, use `node backend/portable.mjs --local` with the same environment after the steps above. It is written to `../Local-only/`. Use a fresh browser profile or reimport the JSON if this file already has stored history.

## JetBrains Kotlin snapshot utility

Use IntelliJ IDEA with the Kotlin plugin and bundled JetBrains Runtime. On macOS the default application is under ~/Applications. Set IDEA_HOME to its Contents directory if necessary. Other installations can set JAVA_HOME, KOTLINC and GSON_JAR to equivalent local paths. The optional utility extracts draft snapshots. The browser or Python route adds macro events.

```sh
bash backend/import.sh tests/simulated-state.json private/check.json
zstd -dc "$STL_DATA_DIR/lol/events_2953533_grid.jsonl.zst" | bash backend/import.sh - "$STL_DATA_DIR/check-five-games.json"
```

Choose a new output name on a rerun. The first command uses a synthetic fixture. The second uses an indexed five-game series. The extracted JSON can be opened through the match history importer.

## Tests

The Node suite checks turn order, role assignment, hard Fearless, normal draft, downstream edits, stale imports, recommendations, data quality and local art. Manual acceptance includes loading the official starter, switching game number and player, inspecting a champion, completing a draft, reloading it, and reviewing the macro timeline. If local storage is full, export plans and clear obsolete site data. Resetting the demo returns to simulated history.
