# Cloud9 Draftroom

A pre-match scouting and Fearless draft workspace for League of Legends. Built for Category 2 of Sky’s The Limit 2026.

## Try it

Unzip the judge build and open `Draftroom/index.html` in Chrome. Or use Node 24 or 25, run `npm ci` followed by `npm run dev`, then open the printed loopback URL. No backend or API key is required.

The initial Game 2 board is a practice scenario. **Demo data → Load GRID starter** retrieves the official match history from [Cloud9’s repository](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) on the viewer's computer. The loader reads the LoL index and selects series involving Cloud9 or FlyQuest. Allow about 45 MB of traffic and a minute for processing. Use it only as authorized under the [hackathon data license](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter/blob/main/LICENSE.md). The downloadable build contains simulated history for offline evaluation.

1. Open **Scouting** and select FlyQuest. Compare Game 1 and Game 3, then click a champion for pairings, alternatives and game evidence.
2. Return to **Draft Room**. Click the lock count to review champions picked in the opener. Click Show all, select a portrait and confirm the pick. Click a filled slot to assign another role.
3. Try Ezreal, Braum, then Thresh in the provided scenario. Record a result to reach Game 3 with twenty locks.
4. Select **Save draft** before exploring a branch. **Series Planner** compares the current game with saved snapshots. Settings starts a new BO3 or BO5 with a choice of rules and starting side.
5. **Macro Map** displays time-filtered events. **Match Prep** keeps per-game notes, exports the plan as JSON and prints a report. Reopen JSON through the draft library.

Data, notes and scenarios are stored in this browser. Export important drafts before clearing storage. No account sync or collaborative editing. A restored snapshot uses the currently loaded scouting history.

## Project guide

- [Setup and local import](SETUP.md)
- [Methodology and limitations](METHODOLOGY.md)
- [JetBrains tooling](JETBRAINS_USAGE.md)
- [Demo script](DEMO_SCRIPT.md)
- [Submission checklist](SUBMISSION.md)

## Credits

Match data is supplied separately by GRID eSports GmbH, Riot Games and Cloud9 Esports under the hackathon license. Champion portraits, art and map come from [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon). Catalog version 16.24.1. [Cloud9](https://commons.wikimedia.org/wiki/File:Cloud9_logo_c._2023.svg) and [FlyQuest](https://commons.wikimedia.org/wiki/File:Flyquest_logo_2021.svg) marks identify teams. Inter is distributed under the SIL Open Font License. Lucide supplies interface icons. League of Legends and related assets belong to Riot Games. This independent hackathon project is not endorsed by Riot Games or Cloud9.
