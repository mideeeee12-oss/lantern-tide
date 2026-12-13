# mideeeee12-oss/lantern-tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mideeeee12-oss/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mideeeee12-oss/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — a complete fishing game for desktop browsers, set in one small harbor over a single day from dawn to night. Four spots (Harbor Pier, Reed Cove, Deep Channel, Lantern Rocks) and four hours of the day change which of the twelve species will bite, and at what depth. Aim with the mouse, charge your cast and release in the gold, then read the bobber: nibbles tease, the plunge with the **!** is the strike. The fight is a tension game — hold to reel, ease off when the fish runs (it telegraphs first), lean ← → against the pull, and keep the line in the green or it snaps or slips slack. Every catch is counted in the catch log with its length, weight and price, sold into the day's ledger, and the coins upgrade your rod, line and reel in the tackle shop while baits (worm, shrimp, glow lure) change what notices you. When night falls the ledger shows what the day was worth, and the next day keeps your dex and tackle. Plain static files, no build step, no network — open `game/index.html` and play.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 — or hand the entry in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## How to play

- **Mouse** — aim the cast (spot and depth)
- **Space / click, hold and release** — charge and cast; release in the gold
- **Space / click** — strike when the bobber plunges (not on a nibble!)
- **Hold Space / click** — reel; ease off during a run, keep tension in the green
- **← → / A D** — lean against the fish's pull
- **1–4** — fishing spot · **Q** — bait · **5–7** — buy rod / line / reel (or click the panel)
- **P** — pause · **M** — mute

Fill all twelve pages of the catch log — the Prism Marlin only rises at dusk by the Lantern Rocks.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7s36cykt&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
