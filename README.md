# turkey-run-game-makefun

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/xomgenit/turkey-run-game-makefun/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/xomgenit/turkey-run-game-makefun/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — Thanksgiving Escape.** A top-down turkey escape game in plain canvas JavaScript, no build step and no network. You are the turkey in the week before Thanksgiving: gather corn to unlock the escape gate, outrun a farmer who patrols, chases, searches and cuts corners, hide behind hay bales, crates and tables to break his line of sight, dodge falling carving knives, and keep out of the oven's glowing mouth — across three stages: the farmyard, the kitchen, and the feast. Flutter-dash with Space, steer with WASD/arrows or the mouse, and chase a better score to unlock new tail-feather colors. All art and sound are generated in code (WebAudio gobbles included).

## Run it

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in a desktop browser
```

To hand the entry in the way the grader does: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x90fkarn&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
