# Testing report, version 1.1.0, 2026-12-26

Run on a cloud Linux machine, Chrome headless with software rendering, from a fresh clone. **No physical phone and no real graphics chip was used.** Frame rate, heat and battery on a phone are unmeasured.

## How to read this report

| Label | Meaning | What it covers |
|---|---|---|
| **Verified** | The real code ran and the result was checked | Type check, production build, single-file build, unit tests of physics, saves, economy, races and streaming, page loading over https and under a sub-path, error screens, save and reload in Chrome's IndexedDB, draw calls, triangles, memory |
| **Simulated** | The real code ran against a stand-in for hardware or a person | Phone screen and touch (desktop Chrome in phone mode), tilt (made-up sensor values), automatic quality at 30 and 60 fps (a formula standing in for a phone), slow processor (Chrome slowed 4 times), races (driven by a script, in accelerated time), lost graphics (triggered on purpose) |
| **Not tested** | No evidence either way | Any physical phone; real frame rate, heat and battery; real touch and tilt feel; sound on a phone speaker; vibration; Bluetooth gamepads; downloading packages with `npm ci`; the GitHub workflow; a public GitHub Pages address |

By suite:

| Suite | Label |
|---|---|
| Unit 1-45, 51-55 | Verified |
| Unit 46-50, automatic quality | Simulated phones |
| Acceptance 1-18 | Verified in Chrome, with simulated touch and a scripted driver |
| Compatibility 1-8, 11, 12, 18 | Verified in Chrome |
| Compatibility 9, 10 | Simulated tilt sensor |
| Compatibility 13-17 | Simulated phone: touch, screen shapes, Back, automatic quality |
| Workload | Counts verified, script times simulated |

## Not verified

- `npm ci` downloading from the registry: this machine cannot reach it. The lockfile holds the registry's own integrity hashes, npm accepts it against package.json (dry run, 51 packages), and the same versions were used for every result here.
- The GitHub workflow has never run on GitHub.
- 30 and 60 fps targets: only the controller's decisions were tested, against simulated phones.
- Tilt was fed emulated sensor values, not a real sensor.

## Unit tests, `npm test`

```
ok 1 - level curve rises and rewards scale with place and difficulty
ok 2 - buying, selling and upgrading respect the balance
ok 3 - upgrades change the numbers physics uses
ok 4 - early economy: the second car is reachable within a few races
ok 5 - saves migrate, repair and reject
ok 6 - save codes round-trip and detect tampering
ok 7 - save manager falls back to memory and keeps a backup
ok 8 - settings are clamped and unknown keys dropped
ok 9 - every event, cup and speed trap sits on real roads
ok 10 - AI rivals finish every race type without giving up
ok 11 - a full grid can share a road
ok 12 - road height is continuous along every road (no stair steps)
ok 13 - nothing solid stands on a road
# dry 32.6 m wet 42.4 m
ok 14 - tyre curve peaks at unit slip and falls when sliding
ok 15 - rain and loose surfaces reduce grip; off-road tyres win some back
ok 16 - all fifteen cars settle at ride height and stay still
ok 17 - 0-100 km/h is plausible and ordered by class
ok 18 - top speed approaches the stated figure
ok 19 - braking: 100-0 in a sane distance, longer in the wet
ok 20 - steering turns the right way and lateral grip is bounded
ok 21 - handbrake breaks the rear loose
ok 22 - weight moves forward under braking
ok 23 - step size barely changes the result (frame-rate independence)
ok 24 - reverse works from rest
ok 25 - gear ratios fall and torque curve delivers rated power
ok 26 - grass is slower than tarmac
ok 27 - real world: car driven along a road stays on it, parapets hold it on a bridge
ok 28 - tunnel walls and parapets do not touch a car in the middle of the road
# wet stop from 97 km/h: ABS 45.1 m, locked 56.2 m
# Sprint 0-100: stock 7.43 s, upgraded 6.17 s
# weak: {"level":1,"scale":0.6499999999999999,"cap":30} 30.0 fps
# capable: {"level":3,"scale":0.94,"cap":60} 60.0 fps
# middling: {"level":2,"scale":0.8600000000000001,"cap":60} 59.3 fps 5 changes in 120 s
# cool {"level":3,"scale":0.92,"cap":60} hot {"level":2,"scale":0.6499999999999999,"cap":60} cooled {"level":2,"scale":1,"cap":60}
# most chunks held 63 most cached tiles 544
ok 29 - physics: the same inputs always give the same result
ok 30 - physics: every car survives ten seconds of random abuse without NaN or flying off
ok 31 - physics: ABS shortens a wet stop and keeps the wheels turning
ok 32 - physics: manual gearbox holds a gear, automatic changes up
ok 33 - physics: engine upgrades make the car measurably quicker
ok 34 - physics: hitting a building stops the car outside it
ok 35 - race: countdown, gates in order, finish and results
ok 36 - race: a circuit needs every lap
ok 37 - race: standing still never finishes, and skipping to the end does not count
ok 38 - race: cross-country fails when time runs out, pursuit fails when boxed in
ok 39 - race: drift chain banks points, a crash loses them
ok 40 - save: a 1.0.0 save loads unchanged in this version
ok 41 - save: rapid saves never interleave, the last one wins
ok 42 - settings: 1.0.0 settings gain the new keys and keep their values
ok 43 - tilt: right side down steers right in all four orientations
ok 44 - tilt: orientation-event fallback agrees with gravity
ok 45 - tilt: dead zone, calibration, sensitivity and limits
ok 46 - auto quality: a weak phone settles at a steady 30
ok 47 - auto quality: a capable phone keeps 60 and its detail level
ok 48 - auto quality: a middling phone finds 60 without endless changes
ok 49 - auto quality: slows down with a phone that overheats, recovers when it cools
ok 50 - auto quality: a chosen preset is never changed, battery saver caps at 30
ok 51 - streaming: loads the full ring, detailed near the car
ok 52 - streaming: driving across the whole map keeps the chunk count and caches bounded
ok 53 - streaming: ground is identical built whole, in slices, or after being forgotten
ok 54 - streaming: a quality change replaces chunks without emptying the world, then frees the old materials
ok 55 - streaming: each tree is drawn once, detailed or simple
# tests 55
# pass 55
# fail 0
```

## Acceptance, `npm run test:browser`

```
ok 1 - open the page and load the main menu (3.5s)
ok 2 - start the game with a tap (0.6s)
ok 3 - the world and the car are there (0.0s)
ok 4 - hold Go: the car accelerates (1.8s)
ok 5 - steer with a second finger while still on the throttle (0.4s)
ok 6 - brake and handbrake (1.3s)
ok 7 - switch through all five cameras (3.8s)
ok 8 - pick a race on the map and line up (1.6s)
# {"gates":6,"s":84.56666666666443,"phase":"done","place":6,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (0.7s)
ok 10 - results screen pays credits and XP (1.9s)
ok 11 - return to the road and open the garage (1.4s)
ok 12 - buy a second car and switch to it (0.6s)
ok 13 - fit an upgrade and repaint (1.1s)
ok 14 - reload the page: progress is still there (1.9s)
ok 15 - Continue puts the saved car back on a road (0.7s)
ok 16 - settings change and persist; layout editor refuses overlaps (2.9s)
ok 17 - hiding the tab pauses; losing WebGL recovers (2.5s)
ok 18 - portrait: the stage turns itself and touch still lands (1.2s)
# 18 steps passed, no console errors
```

## Compatibility, `npm run test:compat`

```
ok 1 - deployed under a sub-path over https: every file loads, no errors [7 responses] (2.5s)
ok 2 - single-file build starts with nothing else beside it (2.9s)
ok 3 - loading screen shows progress before the menu [11 stages] (1.3s)
ok 4 - no WebGL 2: a plain explanation, not a blank screen (0.1s)
ok 5 - game file fails to download: explained with a Reload button (0.1s)
ok 6 - slow connection: the loading screen is on display before the game file arrives (1.7s)
ok 7 - repeated errors while playing: progress saved and explained (3.9s)
ok 8 - storage blocked: still playable, falls back [localStorage] (1.1s)
ok 9 - tilt over https: calibrates, steers both ways, turns the car, survives a reload [source motion, right 0.66, left -0.66] (10.4s)
ok 10 - tilt in real landscape (screen angle 90) (3.7s)
ok 11 - tilt over plain http: says it needs https and gives the buttons back (4.1s)
ok 12 - tilt with a phone that sends nothing: steering pad stays usable (5.2s)
ok 13 - touch: every press sets the pedal as soon as its event arrives [handler ran 94.7 ms after the event (median, software rendering)] (4.8s)
ok 14 - touch: sliding a thumb from Go to Brake swaps pedals (3.5s)
ok 15 - controls fit without overlapping on seven screen shapes, every option on (10.4s)
ok 16 - Android Back pauses instead of leaving (3.0s)
ok 17 - automatic quality reacts in the running game [from High: scale 0.8, scale 0.6, scale 0.55] (15.3s)
ok 18 - paused screens stop drawing [3 frames in 3 s] (6.6s)
# 18 of 18 passed
```

## Workload, `npm run test:perf`

Script times are on a CPU slowed 4 times. "streamOver16" counts frames out of 900 in which loading the world blocked for more than 16 ms.

Before (1.0.0):

```
L0 {"city":"70 draws 93k","ghats":"77 draws 167k","coast":"53 draws 82k","plains":"70 draws 63k"}
L0 script ms at 4x slower CPU {"streamMax":42.9,"streamP99":16.6,"streamOver16":10,"logicMedian":0.1,"logicP99":3.6,"hudP95":0.2}
L1 {"city":"91 draws 94k","ghats":"115 draws 236k","coast":"72 draws 109k","plains":"106 draws 75k"}
L1 script ms at 4x slower CPU {"streamMax":32.7,"streamP99":15.4,"streamOver16":8,"logicMedian":0.1,"logicP99":4.9,"hudP95":0.3}
L1 memory after 4 rounds of quality, garage and race ["12.5MB geo 134 tex 22 prog 40","12.9MB geo 133 tex 33 prog 40","13.0MB geo 134 tex 44 prog 40","13.1MB geo 135 tex 55 prog 40"]
L2 {"city":"141 draws 131k","ghats":"203 draws 559k","coast":"122 draws 240k","plains":"183 draws 140k"}
L2 script ms at 4x slower CPU {"streamMax":44.7,"streamP99":17.1,"streamOver16":11,"logicMedian":0.1,"logicP99":3.3,"hudP95":0.1}
L3 {"city":"165 draws 158k","ghats":"262 draws 605k","coast":"137 draws 241k","plains":"236 draws 159k"}
L3 script ms at 4x slower CPU {"streamMax":34.6,"streamP99":16.6,"streamOver16":10,"logicMedian":0.2,"logicP99":4.5,"hudP95":0.3}
L4 {"city":"225 draws 187k","ghats":"330 draws 630k","coast":"194 draws 272k","plains":"317 draws 176k"}
L4 script ms at 4x slower CPU {"streamMax":66.5,"streamP99":17,"streamOver16":9,"logicMedian":0.3,"logicP99":4.1,"hudP95":0.1}
```

After (1.1.0):

```
L0 {"city":"71 draws 89k","ghats":"79 draws 72k","coast":"53 draws 60k","plains":"70 draws 56k"}
L0 script ms at 4x slower CPU {"streamMax":27.2,"streamP99":9,"streamOver16":3,"logicMedian":0.1,"logicP99":4.3,"hudP95":0.1}
L1 {"city":"93 draws 97k","ghats":"107 draws 106k","coast":"73 draws 79k","plains":"107 draws 68k"}
L1 script ms at 4x slower CPU {"streamMax":27.1,"streamP99":9.6,"streamOver16":3,"logicMedian":0.2,"logicP99":4.1,"hudP95":0.1}
L1 memory after 4 rounds of quality, garage and race ["12.8MB geo 130 tex 11 prog 46","13.0MB geo 123 tex 10 prog 35","13.1MB geo 126 tex 10 prog 35","13.2MB geo 126 tex 10 prog 35"]
L2 {"city":"145 draws 134k","ghats":"164 draws 171k","coast":"117 draws 134k","plains":"166 draws 96k"}
L2 script ms at 4x slower CPU {"streamMax":16.5,"streamP99":8.7,"streamOver16":1,"logicMedian":0.2,"logicP99":4.8,"hudP95":0.3}
L3 {"city":"163 draws 151k","ghats":"209 draws 232k","coast":"132 draws 137k","plains":"210 draws 121k"}
L3 script ms at 4x slower CPU {"streamMax":21.7,"streamP99":8.7,"streamOver16":2,"logicMedian":0.1,"logicP99":3.5,"hudP95":0.3}
L4 {"city":"218 draws 167k","ghats":"272 draws 324k","coast":"180 draws 187k","plains":"282 draws 146k"}
L4 script ms at 4x slower CPU {"streamMax":40.7,"streamP99":9.7,"streamOver16":2,"logicMedian":0.3,"logicP99":3.9,"hudP95":0.4}
```

heapMB/geometries/textures/programs/DOM nodes per lap of the map:
11/94/8/37/102  11/97/8/38/103  12.4/110/8/38/104  12.4/131/9/38/103  11.8/125/9/38/103  12.2/114/9/38/103  12.3/106/9/38/104  12.2/106/9/38/103  13.1/113/9/38/103  13.2/132/9/38/103  13.8/126/9/38/103  12.4/115/9/38/103
