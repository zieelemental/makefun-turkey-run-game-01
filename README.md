# makefun-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zieelemental/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zieelemental/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

TURKEY RUN — Escape Thanksgiving! A 2D canvas runner: outrun the farmer, dodge the oven and the carving knife across the farmyard, the barn and the kitchen — escape 1000 m to win. Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC.

Jump (Space / ↑ / W / click, twice for a double jump), slide under branches (↓ / S), hide in haystacks, grab corn for points. Three lives, a farmer who chases, searches and lunges — and a best score saved locally.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` and writes `dossier.json` into the output directory. It is deterministic: two runs write the same bytes. To play locally: `node serve.ts`, then open http://localhost:8080.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yxvetxp5&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
