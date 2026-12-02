# best-racing-game-20261202-2000

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/durov001/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/durov001/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**WIND-UP GRAND PRIX** — a wind-up toy-car grand prix across household tables: Kitchen Tiles, Workbench, Frozen Pond. Six wind-up toys, three laps, one spring each.

**DRAFT = FREE SPEED** — sit 8 m behind a rival, steal +18 km/h, hold the draft 2 s to arm the slingshot (+35 km/h when you pull out to overtake). Hold SPACE to wind the key: more wind, more top speed — but wind to 100 and the spring snaps.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — keyboard and mouse, desktop browser, no network requests.

- **↑ / W** drive · **← → / A D** steer · **hold SPACE (or hold mouse)** wind the key
- **ENTER** race / rematch · **R** restart · **ESC** back to the toy box
- Draft a rival to go faster for free; near misses build NERVE (x9 max); overtakes pay as maths: `400 x DRAFT 3 x CLEAN 2 x POS 2 = 4,800`.

## Screenshots

1. **Cover** — final lap, P2, drafting the leader 8 m out on the finish straight, slingshot armed.
2. **All proofs** — lap 2 mid-pack battle with every mandatory element live at once.
3. **Signature** — the draft isolated mid-effect, 0.1 s from slingshot, wind at 96.
4. **Progression** — the race won on the Frozen Pond: final score, grade S, points by risk taken.

Staging hooks are real game state only: `?shot=cover|proofs|signature|progression`. `?autotest=1` autopilots a full race headlessly and reports PASS/FAIL.

---

<sub>Entered on [make.fun](https://make.fun/?ref=durov001&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
