# Void Striker — Neon Arcade Shooter

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xzur4/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xzur4/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete arcade game that runs offline in a desktop browser from static files.
Pilot the last striker against the void swarm: five enemy kinds descend in escalating
waves, kills chain into a combo multiplier up to x8, power-ups drop (shield, rapid fire,
spread shot), and clearing wave 10 wins the sector — then endless mode continues.
Built for the make.fun bounty (best-arcade-game-20261201-2000); referral code qmvvr0pk.

## How to play

Serve the folder and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **Move:** WASD or arrow keys. Cannons fire automatically.
- **Enemies:** drifters drift down, weavers sway, darters telegraph then dive at you,
  splitters burst into two minis, shooters fire aimed bullets from wave 3.
- **Power-ups:** S shield (absorbs one hit), R rapid fire (8 s), W spread shot (10 s).
- **Combo:** each kill inside 2.5 s raises the multiplier, up to x8; taking a hit resets it.
- **Win:** clear wave 10 to win the sector, then keep flying endless. Lose all 3 lives
  and the ship goes down.
- **Extra life:** every 10,000 points grants +1 life, up to 5.
- Space or click starts, P pauses, R restarts, M toggles sound.

## Layout

- `game/` — the playable game as static files (`index.html` + ES modules under `src/`,
  all art drawn in code, all sound synthesised with WebAudio, zero network requests).
- `screenshots/` — 3 screenshots (start, play, end) taken from the real game.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library.
- `serve.ts` — tiny static server for local play.
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit.
