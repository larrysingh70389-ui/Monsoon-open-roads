# Testing report, version 1.2.0, 2026-12-26

Run on a cloud Linux machine, Chrome headless with software rendering, from a fresh clone. **No physical phone and no real graphics chip was used.** Frame rate, heat, battery and how the sound comes across on a phone speaker are unmeasured.

## How to read this report

| Label | Meaning | What it covers |
|---|---|---|
| **Verified** | The real code ran and the result was checked | Type check, both builds, unit tests, engine synthesis (loops, loudness, differences between cars), sound in Chrome measured from its output (starts on a tap, every layer heard, mute, volumes, tunnel reverb), every graphics preset in six conditions, save and reload, draw calls, triangles, memory |
| **Simulated** | The real code ran against a stand-in for hardware or a person | Touch and phone screens, tilt, automatic quality at 30 and 60 fps, slow processor, races and long drives (a script steers, time is accelerated, most frames are not drawn) |
| **Not tested** | No evidence either way | Any physical phone; real frame rate, heat and battery; touch, tilt and handling feel; sound through a phone speaker or headphones, and whether people find it realistic; vibration; Bluetooth gamepads; the GitHub workflow |

"Picture ms" is the time software rendering takes to draw one frame. It has no meaning as a phone frame rate. It is only good for comparing two versions on the same machine.

Comparison with 1.1.0 and the first 1.2.0: `PERFORMANCE.md`. Handling: `HANDLING.md`.

`npm ci` ran successfully here for the first time (6 packages).

## Type check and builds

```
typecheck exit 0
built dist/game.js 882 KB
built dist-single/index.html 1054 KB
built dist/game.js 882 KB
```

## Unit tests, `npm test`

```
# closest pair raiden/talwar: 1.6 dB apart
ok 1 - audio: every car has its own engine description
ok 2 - audio: loops are finite, centred, unclipped and equally loud
ok 3 - audio: loops join without a click
ok 4 - audio: loops are a whole number of engine cycles, so pitch follows rpm exactly
ok 5 - audio: no two cars share a timbre, even with pitch set aside
ok 6 - audio: opening the throttle brightens the exhaust, closing it dulls it
ok 7 - audio: tunnel impulse decays and has unit energy
ok 8 - settings: v1.1 settings load with the new audio and shading options added
# bazaar/sprint 1.6km 76s avg 74km/h resets 0
# \# rajpath/rallyx 2.0km 76s avg 93km/h resets 0
# \# oldghat/vajras 3.2km 109s avg 106km/h resets 0
# \# forest/trekker 3.1km 103s avg 108km/h resets 0
# \# bullock/rhino 5.1km 141s avg 130km/h resets 0
# \# expressway/raiden 5.4km 77s avg 251km/h resets 0
# \# strip/indra 1.4km 20s avg 259km/h resets 0
# \# ring/megha 5.3km 133s avg 144km/h resets 0
# \# indiacup/blackbuck 9.7km 202s avg 173km/h resets 0
# after 60 s: 1489 1529 1419 1569 1474 1549
ok 9 - level curve rises and rewards scale with place and difficulty
ok 10 - buying, selling and upgrading respect the balance
ok 11 - upgrades change the numbers physics uses
ok 12 - early economy: the second car is reachable within a few races
ok 13 - saves migrate, repair and reject
ok 14 - save codes round-trip and detect tampering
ok 15 - save manager falls back to memory and keeps a backup
ok 16 - settings are clamped and unknown keys dropped
ok 17 - every event, cup and speed trap sits on real roads
ok 18 - AI rivals finish every race type without giving up
ok 19 - a full grid can share a road
ok 20 - road height is continuous along every road (no stair steps)
ok 21 - nothing solid stands on a road
# wet full-throttle slide, degrees: sprint 2, kaze 13, trekker 3, rallyx 4, g440 13, vajras 11, nomad 4, raiden 7, driftspec 21, blackbuck 12, rhino 4, talwar 12, rudra 4, megha 4, indra 3
ok 22 - steering: 35 degrees when parking, 12 or less on the motorway, no steps between
ok 23 - steering: wheels turn at about 3 rad/s and centre at 3.8 in town, more slowly at speed
ok 24 - steering: analogue curve keeps the ends and softens the middle
ok 25 - parking: nose first between two parked cars, touching neither
ok 26 - parking: backwards between two parked cars, touching neither
ok 27 - U-turn: every car turns round inside ten metres
ok 28 - slalom: taps left and right at 50 km/h stay smooth and end straight
ok 29 - corner: a right angle at 45 km/h fits a city junction
ok 30 - motorway: one tap moves the car across and it settles by itself
ok 31 - brakes: straight emergency stop, longer in the wet but not ice
ok 32 - brakes: holding the pedal stops the car, waits, then reverses; pressing again reverses at once
ok 33 - regression: reverse is limited to 32 km/h (engine braking used to push the car faster)
ok 34 - reverse: steering works, and Go brakes to a stop before driving off
ok 35 - grip: dry beats wet beats gravel, and wet is not ice
ok 36 - slides: full throttle out of a wet corner is caught by letting go of the button
ok 37 - character: the starter is the calmest car, and the classes really differ
ok 38 - frame rate: the same button presses end in the same place at 30, 45, 60, 90 and 144 frames a second
ok 39 - pacing: targets are rates the screen can show evenly
ok 40 - regression: a fast phone keeps full quality on 60, 75, 90, 120 and 144 Hz screens
ok 41 - pacing: a slower phone settles on an even rate, not a wobble
ok 42 - pacing: a slow spell does not leave the game at 30 for ever
ok 43 - pacing: a long gap is not counted as a slow frame
ok 44 - settings: the Performance preset is kept, odd values are not
ok 45 - streaming: ground already on show is handed on, not rebuilt, and nothing leaks
ok 46 - streaming: chunks ahead arrive before chunks behind
ok 47 - streaming: trees are the same planted at once or in slices
# sprint:7.4s r355  kaze:6.1s r422  trekker:8.0s r256  rallyx:4.0s r491  g440:6.6s r412  vajras:5.1s r527  nomad:4.8s r422  raiden:3.5s r636  driftspec:6.4s r590  blackbuck:5.4s r622  rhino:3.9s r452  talwar:3.9s r786  rudra:2.9s r806  megha:2.6s r995  indra:2.7s r999
# sprint 201 of 198
# raiden 301 of 296
# indra 426 of 418
# dry 32.7 m wet 42.4 m
# sprint yaw -0.91 peak g 0.99 drift 0.04 up 1.00
# g440 yaw -0.82 peak g 0.93 drift 0.05 up 1.00
# megha yaw -1.10 peak g 1.37 drift 0.03 up 1.00
# trekker yaw -0.81 peak g 0.88 drift 0.04 up 1.00
# driftspec yaw -0.97 peak g 1.01 drift 0.12 up 1.00
ok 48 - tyre curve peaks at unit slip and falls when sliding
ok 49 - rain and loose surfaces reduce grip; off-road tyres win some back
ok 50 - all fifteen cars settle at ride height and stay still
ok 51 - 0-100 km/h is plausible and ordered by class
ok 52 - top speed approaches the stated figure
ok 53 - braking: 100-0 in a sane distance, longer in the wet
ok 54 - steering turns the right way and lateral grip is bounded
ok 55 - handbrake breaks the rear loose
ok 56 - weight moves forward under braking
ok 57 - step size barely changes the result (frame-rate independence)
ok 58 - reverse works from rest
ok 59 - gear ratios fall and torque curve delivers rated power
ok 60 - grass is slower than tarmac
ok 61 - real world: car driven along a road stays on it, parapets hold it on a bridge
ok 62 - tunnel walls and parapets do not touch a car in the middle of the road
# wet stop from 97 km/h: ABS 45.1 m, locked 52.4 m
# Sprint 0-100: stock 7.45 s, upgraded 6.13 s
# weak: {"level":1,"scale":0.6099999999999999,"cap":30} 30.0 fps
# capable: {"level":3,"scale":0.94,"cap":60} 60.0 fps
# middling: {"level":2,"scale":0.72,"cap":60} 58.6 fps 6 changes in 120 s
# cool {"level":3,"scale":0.68,"cap":60} hot {"level":2,"scale":0.63,"cap":60} cooled {"level":2,"scale":1,"cap":60}
# most chunks held 63 most cached tiles 544
# detailed trees 57
ok 63 - physics: the same inputs always give the same result
ok 64 - physics: every car survives ten seconds of random abuse without NaN or flying off
ok 65 - physics: ABS shortens a wet stop and keeps the wheels turning
ok 66 - physics: manual gearbox holds a gear, automatic changes up
ok 67 - physics: engine upgrades make the car measurably quicker
ok 68 - physics: hitting a building stops the car outside it
ok 69 - race: countdown, gates in order, finish and results
ok 70 - race: a circuit needs every lap
ok 71 - race: standing still never finishes, and skipping to the end does not count
ok 72 - race: cross-country fails when time runs out, pursuit fails when boxed in
ok 73 - race: drift chain banks points, a crash loses them
ok 74 - save: a 1.0.0 save loads unchanged in this version
ok 75 - save: rapid saves never interleave, the last one wins
ok 76 - settings: 1.0.0 settings gain the new keys and keep their values
ok 77 - tilt: right side down steers right in all four orientations
ok 78 - tilt: orientation-event fallback agrees with gravity
ok 79 - tilt: dead zone, calibration, sensitivity and limits
ok 80 - auto quality: a weak phone settles at a steady 30
ok 81 - auto quality: a capable phone keeps 60 and its detail level
ok 82 - auto quality: a middling phone finds 60 without endless changes
ok 83 - auto quality: slows down with a phone that overheats, recovers when it cools
ok 84 - auto quality: a chosen preset is never changed, battery saver caps at 30
ok 85 - streaming: loads the full ring, detailed near the car
ok 86 - streaming: driving across the whole map keeps the chunk count and caches bounded
ok 87 - streaming: ground is identical built whole, in slices, or after being forgotten
ok 88 - streaming: a quality change replaces chunks without emptying the world, then frees the old materials
ok 89 - streaming: each tree is drawn once, detailed or simple
# tests 89
# pass 89
# fail 0
```

## Acceptance, `npm run test:browser`

```
ok 1 - open the page and load the main menu (3.7s)
ok 2 - start the game with a tap (0.7s)
ok 3 - the world and the car are there (0.0s)
ok 4 - hold Go: the car accelerates (1.8s)
ok 5 - steer with a second finger while still on the throttle (0.4s)
ok 6 - brake and handbrake (1.3s)
ok 7 - switch through all five cameras (3.5s)
ok 8 - pick a race on the map and line up (1.6s)
# {"gates":6,"s":85.49999999999771,"phase":"done","place":5,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (1.1s)
ok 10 - results screen pays credits and XP (1.9s)
ok 11 - return to the road and open the garage (1.1s)
ok 12 - buy a second car and switch to it (0.7s)
ok 13 - fit an upgrade and repaint (0.9s)
ok 14 - reload the page: progress is still there (2.1s)
ok 15 - Continue puts the saved car back on a road (0.7s)
ok 16 - settings change and persist; layout editor refuses overlaps (2.9s)
ok 17 - hiding the tab pauses; losing WebGL recovers (2.5s)
ok 18 - portrait: the stage turns itself and touch still lands (1.1s)
# 18 steps passed, no console errors
```

## Compatibility, `npm run test:compat`

```
ok 1 - deployed under a sub-path over https: every file loads, no errors [7 responses] (3.2s)
ok 2 - single-file build starts with nothing else beside it (3.1s)
ok 3 - loading screen shows progress before the menu [11 stages] (1.2s)
ok 4 - no WebGL 2: a plain explanation, not a blank screen (0.1s)
ok 5 - game file fails to download: explained with a Reload button (0.1s)
ok 6 - slow connection: the loading screen is on display before the game file arrives (1.9s)
ok 7 - repeated errors while playing: progress saved and explained (4.4s)
ok 8 - storage blocked: still playable, falls back [localStorage] (1.3s)
ok 9 - tilt over https: calibrates, steers both ways, turns the car, survives a reload [source motion, right 0.66, left -0.66] (11.5s)
ok 10 - tilt in real landscape (screen angle 90) (4.1s)
ok 11 - tilt over plain http: says it needs https and gives the buttons back (4.6s)
ok 12 - tilt with a phone that sends nothing: steering pad stays usable (6.0s)
ok 13 - touch: every press sets the pedal as soon as its event arrives [handler ran 99.7 ms after the event (median, software rendering)] (5.4s)
ok 14 - touch: sliding a thumb from Go to Brake swaps pedals (4.1s)
ok 15 - steering buttons: left, right, both, one released, cancelled, focus lost, and never in the way of Go (4.0s)
ok 16 - Performance preset: chosen in Settings, lighter, and remembered (5.3s)
ok 17 - controls fit without overlapping on seven screen shapes, every option on (14.3s)
ok 18 - Android Back pauses instead of leaving (3.5s)
ok 19 - automatic quality reacts in the running game [from High: scale 0.8, scale 0.6, scale 0.55] (13.4s)
ok 20 - paused screens stop drawing [3 frames in 3 s] (7.1s)
# 20 of 20 passed
```

## Graphics presets, `npm run test:presets`

Numbers are average picture brightness, 0 to 255.

```
pass  Very low: every scene draws a real picture  (noon 124, sunset 103, night rain 71, fog 102, tunnel 43, storm 92)
pass  Very low: no shadows or post-processing
pass  Low: every scene draws a real picture  (noon 124, sunset 90, night rain 54, fog 98, tunnel 44, storm 89)
pass  Low: no shadows or post-processing
pass  Medium: every scene draws a real picture  (noon 114, sunset 95, night rain 60, fog 91, tunnel 47, storm 103)
pass  Medium: shadows, no post-processing
pass  High: every scene draws a real picture  (noon 114, sunset 94, night rain 57, fog 91, tunnel 47, storm 104)
pass  High: shadows, no post-processing
pass  Ultra: every scene draws a real picture  (noon 114, sunset 94, night rain 63, fog 91, tunnel 46, storm 104)
pass  Ultra: shadows, contact shading and glow
pass  Ultra picked automatically leaves post-processing off
pass  glow and contact shading can be switched on at Medium, and are ignored at Low
pass  battery saver caps the frame rate and simplifies the sound
pass  no shader or console errors
14/14 preset checks passed
```

## Sound, `npm run test:audio`

```
pass  silent until the player taps
pass  starts on the first tap
pass  stopped and silent when nothing is happening  (0.0000)
pass  engine audible at idle  (0.065)
pass  full throttle is louder and brighter than idle  (0.065 to 0.255, 53 to 407 Hz)
pass  lifting off sounds different at the same revs  (treble falls to 29%)
pass  does not clip  (0.44)
pass  all cars start and are heard
pass  cars cover a wide tonal range  (g440 197, trekker 266, nomad 267, raiden 335, sprint 344, talwar 425, vajras 439, kaze 507, rallyx 512, blackbuck 513, megha 573, rhino 791, rudra 1012, indra 1168, driftspec 1596)
pass  no car is far louder than another  (0.115-0.210)
pass  rain is heard  (0.0492)
pass  wind at speed is heard  (0.0614)
pass  tyre squeal is heard  (0.0193)
pass  gravel is heard  (0.0549)
pass  wet road spray is heard  (0.0615)
pass  sea is heard  (0.0143)
pass  waterfall is heard  (0.0593)
pass  city is heard  (0.0155)
pass  forest wind is heard  (0.0260)
pass  mountain wind is heard  (0.0104)
pass  passing lorry is heard  (0.0192)
pass  scraping metal is heard  (0.0386)
pass  asphalt, wet asphalt and gravel sound different  (asphalt 0.006/957 Hz, wet 0.030/4461 Hz, gravel 0.055/2099 Hz)
pass  rain and wind are duller from the cockpit  (3303 to 1243 Hz)
pass  a bang rings on inside a tunnel  (0.0000 to 0.0010)
pass  the reverb is disconnected again outside
pass  master volume scales  (0.127 to 0.048)
pass  mute is complete silence  (0.0e+0)
pass  engine volume is separate
pass  all groups at zero is silence
pass  unmuting brings it back
pass  world volume controls the weather
pass  one-shots run without errors
pass  swapping cars 60 times keeps the sound cache bounded  (41)
pass  building an engine is quick  (worst 6 ms, mean 5 ms on this machine)
pass  suspends in the background and resumes
pass  no errors in the console
37/37 audio checks passed
```

## Long drive, `npm run test:long`

120 simulated minutes at Low. "Stuck and moved on" is the test's simple driver getting wedged. The car is the Sprint throughout.

```
5 min     6 km  heap 13.6 MB  geo 107  tex 10  prog 46  chunks 99  sound loops 9  audio running
 10 min    11 km  heap 14.1 MB  geo 122  tex 10  prog 46  chunks 98  sound loops 15  audio running
 15 min    18 km  heap 14.3 MB  geo 95  tex 10  prog 46  chunks 100  sound loops 18  audio running
 20 min    24 km  heap 13.5 MB  geo 121  tex 10  prog 46  chunks 98  sound loops 18  audio running
 25 min    30 km  heap 13.7 MB  geo 87  tex 10  prog 46  chunks 97  sound loops 18  audio running
 30 min    36 km  heap 13.7 MB  geo 97  tex 10  prog 46  chunks 97  sound loops 18  audio running
 35 min    42 km  heap 14.5 MB  geo 110  tex 10  prog 46  chunks 98  sound loops 18  audio running
 40 min    48 km  heap 13.9 MB  geo 99  tex 10  prog 46  chunks 98  sound loops 18  audio running
 45 min    54 km  heap 13.6 MB  geo 127  tex 10  prog 46  chunks 99  sound loops 18  audio running
 50 min    62 km  heap 14.7 MB  geo 93  tex 10  prog 46  chunks 97  sound loops 18  audio running
 55 min    68 km  heap 14.8 MB  geo 126  tex 10  prog 46  chunks 99  sound loops 18  audio running
 60 min    74 km  heap 14.8 MB  geo 101  tex 10  prog 46  chunks 99  sound loops 18  audio running
 65 min    80 km  heap 13.8 MB  geo 112  tex 10  prog 46  chunks 98  sound loops 18  audio running
 70 min    86 km  heap 14.1 MB  geo 86  tex 10  prog 46  chunks 96  sound loops 18  audio running
 75 min    92 km  heap 14.7 MB  geo 125  tex 10  prog 46  chunks 100  sound loops 18  audio running
 80 min    99 km  heap 15.1 MB  geo 95  tex 10  prog 46  chunks 97  sound loops 18  audio running
 85 min   105 km  heap 14.1 MB  geo 100  tex 10  prog 46  chunks 98  sound loops 18  audio running
 90 min   111 km  heap 14.4 MB  geo 112  tex 10  prog 46  chunks 99  sound loops 18  audio running
 95 min   118 km  heap 14.8 MB  geo 110  tex 10  prog 46  chunks 99  sound loops 18  audio running
100 min   123 km  heap 14.9 MB  geo 130  tex 10  prog 46  chunks 98  sound loops 18  audio running
105 min   130 km  heap 14.0 MB  geo 95  tex 10  prog 46  chunks 99  sound loops 18  audio running
110 min   135 km  heap 14.7 MB  geo 170  tex 10  prog 46  chunks 99  sound loops 18  audio running
115 min   140 km  heap 14.8 MB  geo 110  tex 10  prog 46  chunks 98  sound loops 18  audio running
120 min   146 km  heap 14.3 MB  geo 136  tex 10  prog 46  chunks 100  sound loops 18  audio running
regions: city, industrial, plains, ghats, coast; stuck and moved on 55 times; second half against first: +0.4 MB
long drive passed
```

## Workload, `npm run test:perf`

Script times are on a CPU slowed 4 times. "streamOver16" counts frames out of 900 in which loading the world blocked for more than 16 ms.

Before (1.1.0):

```
L0 {"city":"71 draws 92k","ghats":"80 draws 73k","coast":"53 draws 60k","plains":"71 draws 56k"}
L0 picture ms (software) {"dryNoon":28,"rainNight":30}
L0 script ms at 4x slower CPU {"streamMax":15.5,"streamP99":8.1,"streamOver16":0,"logicMedian":0.1,"logicP99":3.4,"hudP95":0.1}
L1 {"city":"91 draws 101k","ghats":"107 draws 106k","coast":"73 draws 79k","plains":"107 draws 66k"}
L1 picture ms (software) {"dryNoon":45,"rainNight":47}
L1 script ms at 4x slower CPU {"streamMax":15.8,"streamP99":9.5,"streamOver16":0,"logicMedian":0.1,"logicP99":4.9,"hudP95":0}
L1 memory after 4 rounds of quality, garage and race ["12.7MB geo 129 tex 9 prog 36","13.0MB geo 130 tex 9 prog 35","13.2MB geo 129 tex 9 prog 35","13.3MB geo 131 tex 10 prog 35"]
L2 {"city":"143 draws 147k","ghats":"166 draws 172k","coast":"113 draws 126k","plains":"166 draws 96k"}
L2 picture ms (software) {"dryNoon":208,"rainNight":224}
L2 script ms at 4x slower CPU {"streamMax":13.6,"streamP99":9.4,"streamOver16":0,"logicMedian":0.3,"logicP99":3.6,"hudP95":0.1}
L3 {"city":"165 draws 146k","ghats":"209 draws 228k","coast":"132 draws 137k","plains":"208 draws 119k"}
L3 picture ms (software) {"dryNoon":351,"rainNight":367}
L3 script ms at 4x slower CPU {"streamMax":18.3,"streamP99":9.3,"streamOver16":3,"logicMedian":0.3,"logicP99":4.5,"hudP95":0.1}
L4 {"city":"218 draws 172k","ghats":"268 draws 313k","coast":"180 draws 187k","plains":"285 draws 149k"}
L4 picture ms (software) {"dryNoon":679,"rainNight":694}
L4 script ms at 4x slower CPU {"streamMax":23.5,"streamP99":9.9,"streamOver16":1,"logicMedian":0.5,"logicP99":4.5,"hudP95":0.1}
```

After (1.2.0):

```
L0 {"city":"71 draws 91k","ghats":"79 draws 72k","coast":"53 draws 60k","plains":"70 draws 56k"}
L0 picture ms (software) {"dryNoon":30,"rainNight":34}
L0 script ms at 4x slower CPU {"streamMax":15,"streamP99":7.6,"streamOver16":0,"logicMedian":0.2,"logicP99":4.8,"hudP95":0.1}
L1 {"city":"90 draws 94k","ghats":"108 draws 108k","coast":"74 draws 81k","plains":"107 draws 67k"}
L1 picture ms (software) {"dryNoon":47,"rainNight":52}
L1 script ms at 4x slower CPU {"streamMax":10,"streamP99":6.8,"streamOver16":0,"logicMedian":0.1,"logicP99":3.7,"hudP95":0.1}
L1 memory after 4 rounds of quality, garage and race ["13.0MB geo 128 tex 10 prog 42","13.3MB geo 129 tex 10 prog 41","13.5MB geo 130 tex 10 prog 41","13.6MB geo 130 tex 10 prog 41"]
L2 {"city":"143 draws 132k","ghats":"166 draws 173k","coast":"115 draws 130k","plains":"166 draws 96k"}
L2 picture ms (software) {"dryNoon":234,"rainNight":254}
L2 script ms at 4x slower CPU {"streamMax":12.7,"streamP99":7.3,"streamOver16":0,"logicMedian":0.3,"logicP99":4.2,"hudP95":0.5}
L3 {"city":"164 draws 148k","ghats":"204 draws 226k","coast":"131 draws 137k","plains":"207 draws 120k"}
L3 picture ms (software) {"dryNoon":508,"rainNight":499}
L3 script ms at 4x slower CPU {"streamMax":29.1,"streamP99":7.8,"streamOver16":1,"logicMedian":0.6,"logicP99":7.3,"hudP95":0.4}
L4 {"city":"232 draws 172k","ghats":"283 draws 321k","coast":"195 draws 187k","plains":"297 draws 149k"}
L4 picture ms (software) {"dryNoon":1326,"rainNight":1419}
L4 script ms at 4x slower CPU {"streamMax":16.8,"streamP99":7.9,"streamOver16":1,"logicMedian":0.7,"logicP99":5.3,"hudP95":0.6}
```
