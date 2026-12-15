# Methodology

Cloud9 Draftroom turns opponent history into a legal shortlist for the next turn. A coach can test whether denying a champion now leaves enough alternatives later, then save a competing strategy and compare both.

## Evidence

The browser reads the [Cloud9 GRID starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) LoL index, selecting series involving Cloud9 or FlyQuest. It streams compressed envelopes, resets at feed restarts, retains the terminal full game state and requires a valid finished series. Draft actions are ordered by sequence number and attributed by team ID. Completed games supply sides, patch, player assignments, outcomes and picks. Cloud9 Kia maps to Cloud9. Player roles on the simulated board are editable estimates.

The tested subset contained 87 series and 223 distinct games. Cloud9 played 142 games and FlyQuest played 113. Head-to-head games count in both team samples. Other teams only appear when facing one of those teams, so their sample is incomplete.

FlyQuest picked Varus in 10 of 44 opening games. In Game 3 several picks tied at 4 of 23, including Rumble, Orianna and Lucian. Prepare an opening response to Varus and revisit the shortlist after Game 2. Only three series with FlyQuest reached Game 5, which is too few to infer a stable late-series preference.

## Denominators and rankings

A pick or ban rate divides games with that team action by filtered team games. Opening pick means that team’s first selection. Win rate uses picks with known outcomes. Same-role alternatives describe games without that champion. They do not prove what would happen if Cloud9 banned it. Under five games triggers a small-sample flag. The side panel compares game numbers across all of the selected team's history. Scouting filters are exploratory and do not change the board's full-history ranking.

The board first removes illegal champions. For the acting team, pick priority adds 500 for filling an open role, twice the historical pick count, 0.65 times the rival pick count, one point per prior game with a current teammate champion, and twice the pick count at this series game number. Ban priority adds three times the rival pick count, their opening picks, their current pairing count and twice their game-number count, then subtracts half the acting team’s pick count. These transparent weights are heuristics. Unequal sample sizes and patch changes can influence the ranking. No calibrated win probability or causal uplift is claimed.

## Series and macro

Following [Riot’s Fearless rules](https://lolesports.com/en-AU/news/fst-2025-primer), both teams lose all prior picks. Ordinary bans expire. Four complete games remove forty champions. Pool depth counts observed champions still legal per curated role. Flex champions can contribute to more than one role. A projected next-game count includes the previewed pick, returns ordinary bans and assumes no further selections yet. The planner permits hypothetical games after a series is decided.

The official map uses level-ups, Scuttle captures and dragon completions with known actor positions through the chosen game-clock cutoff. Coordinates use a 15,000-unit square and inverted vertical axis. Points show the acting player at an event. They cannot establish continuous jungle routes, exact ward placement or intent. The demo mode separately illustrates ward and path layers with generated events. No missing official events are filled with demo observations.
