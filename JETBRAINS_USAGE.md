# JetBrains tooling

**WebStorm 2026.3.1** applied the IDE’s built-in formatter to the React components, TypeScript draft rules, GRID importer and CSS. The WebStorm command-line IDE entry point reported all seven source files formatted. The repository includes a shared Draftroom npm run configuration under .run.

**IntelliJ IDEA** supplied the Kotlin compiler, JetBrains Runtime and Gson library used to build and run backend/GridExtract.kt. The command-line utility accepts a GRID stream on stdin and saves full draft snapshots for independent checks. It extracted five drafts from the Cloud9 Kia versus FlyQuest playoff series. The TypeScript importer read ten team records on patch 16.10 from that output.

Reproduce the formatter pass on macOS with the following command. The build and Kotlin checks are in SETUP.md.

```sh
"$HOME/Applications/WebStorm.app/Contents/bin/format.sh" -allowDefaults -r -m '*.tsx,*.ts,*.css' src
```

React renders the interface. TypeScript implements the draft sequence, analytics and browser importer. Vite builds the site. The optional Python batch process independently streams indexed files for local validation.
