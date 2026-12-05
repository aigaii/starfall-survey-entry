# starfall-survey-entry

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/aigaii/starfall-survey-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/aigaii/starfall-survey-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**STARFALL SURVEY** — a top-down 2D space exploration game. Pilot your ship across the Kepler-442 sector, scan 6 planets and 3 anomalies to chart the system, mine ore, scoop hydrogen from a gas giant, sell survey data at the stations, and buy the upgrades that let you finish the survey before your fuel — or your hull — runs out.

## Run it

```sh
python3 -m http.server 8000
# then open http://localhost:8000/game/index.html
# (or just double-click game/index.html — it also works from file://, zero dependencies, offline)
```

## How to play

- **Fly:** W / ↑ thrust, A / D steer, S brake. Click anywhere to autopilot there; click a planet, station or anomaly to fly to it. P pauses, H shows help, M mutes.
- **Survey:** hold **E** near a planet or anomaly to scan it (2.4 s). Chart all 6 planets and 3 anomalies to complete the mission — your score is time, credits, data and hull remaining, graded S to C.
- **Mine:** hold **E** near a planet with ore left to mine 6 ore/s into your cargo. Sell minerals at a station for 6 cr each; survey data sells for 4 cr each.
- **Trade:** dock at HELIX STATION (trade hub) or ARGUS OUTPOST (research post, +2 cr per data) to refuel (0.5 cr/unit), repair (0.4 cr/hull) and buy upgrades — Ion Engine, Deep Scanner, Cargo Racks and Ablative Shield, 3 levels each.
- **Survive:** asteroids damage your hull, the star burns you inside 190 px, and empty fuel means a rescue tow (up to 25 cr) back to HELIX. Scoop free hydrogen at MYRRH, the gas giant, once it is scanned.
- **Demo:** open `game/index.html?demo=1` and the autopilot plays the whole survey itself (about 2 minutes, rating S). `?shot=1..5` jumps straight to the title, a mid-mission scan, the trade menu, an early scan, or the mission-complete screen. Seeded RNG (`?seed=42` by default) makes every run deterministic.
- **Sound:** WebAudio blips for scans, sales and docks (M mutes). No assets, no network — one HTML file, 66 KB.

---

<sub>Entered on [make.fun](https://make.fun/?ref=085w8qhz&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
