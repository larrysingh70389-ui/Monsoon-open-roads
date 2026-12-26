# Testing report, version 1.2.0, 2026-12-26

Run on a cloud Linux machine, Chrome headless with software rendering, from a fresh clone. **No physical phone and no real graphics chip was used.** Frame rate, heat, battery and how the sound comes across on a phone speaker are unmeasured.

## How to read this report

| Label | Meaning | What it covers |
|---|---|---|
| **Verified** | The real code ran and the result was checked | Type check, both builds, unit tests, engine synthesis (loops, loudness, differences between cars), sound in Chrome measured from its output (starts on a tap, every layer heard, mute, volumes, tunnel reverb), every graphics preset in six conditions, save and reload, draw calls, triangles, memory |
| **Simulated** | The real code ran against a stand-in for hardware or a person | Touch and phone screens, tilt, automatic quality at 30 and 60 fps, slow processor, races and long drives (a script steers, time is accelerated, most frames are not drawn) |
| **Not tested** | No evidence either way | Any physical phone; real frame rate, heat and battery; touch and tilt feel; sound through a phone speaker or headphones, and whether people find it realistic; vibration; Bluetooth gamepads; `npm ci` downloading from the registry; the GitHub workflow |

"Picture ms" is the time software rendering takes to draw one frame. It has no meaning as a phone frame rate. It is only good for comparing two versions on the same machine.

## Cost of the new graphics

| Preset | 1.1.0, dry / rain | 1.2.0, dry / rain | Change |
|---|---|---|---|
| Very low | 28 / 30 ms | 27 / 31 ms | none measurable |
| Low | 45 / 47 | 45 / 52 | 0 to 11% |
| Medium | 208 / 224 | 235 / 253 | about 13% |
| High | 351 / 367 | 417 / 440 | about 19% |
| Ultra, chosen by hand | 679 / 694 | 1098 / 1134 | about 63%, from contact shading and glow |

Draw calls and memory are about the same as 1.1.0. When automatic quality reaches Ultra by itself, contact shading and glow stay off.

## Type check and builds

```
exit 0, no errors
built dist/game.js 876 KB
built dist-single/index.html 1049 KB
built dist/game.js 876 KB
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
# bazaar/sprint 1.6km 76s avg 73km/h resets 0
# \# rajpath/rallyx 2.0km 76s avg 93km/h resets 0
# \# oldghat/vajras 3.2km 110s avg 106km/h resets 0
# \# forest/trekker 3.1km 103s avg 108km/h resets 0
# \# bullock/rhino 5.1km 142s avg 130km/h resets 0
# \# expressway/raiden 5.4km 77s avg 251km/h resets 0
# \# strip/indra 1.4km 20s avg 258km/h resets 0
# \# ring/megha 5.3km 133s avg 144km/h resets 0
# \# indiacup/blackbuck 9.7km 202s avg 173km/h resets 0
# after 60 s: 1484 1519 1419 1569 1474 1544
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
# sprint:7.4s r355  kaze:6.1s r422  trekker:8.0s r256  rallyx:4.0s r491  g440:6.7s r412  vajras:5.1s r527  nomad:4.8s r422  raiden:3.5s r636  driftspec:6.5s r590  blackbuck:5.4s r622  rhino:3.9s r452  talwar:4.0s r786  rudra:2.9s r806  megha:2.6s r995  indra:2.7s r999
# sprint 201 of 198
# raiden 301 of 296
# indra 426 of 418
# dry 32.6 m wet 42.4 m
# sprint yaw -0.92 peak g 1.00 drift 0.04 up 1.00
# g440 yaw -0.83 peak g 0.94 drift 0.04 up 1.00
# megha yaw -1.12 peak g 1.37 drift 0.04 up 1.00
# trekker yaw -0.82 peak g 0.90 drift 0.04 up 1.00
# driftspec yaw -1.04 peak g 1.00 drift 0.18 up 1.00
ok 22 - tyre curve peaks at unit slip and falls when sliding
ok 23 - rain and loose surfaces reduce grip; off-road tyres win some back
ok 24 - all fifteen cars settle at ride height and stay still
ok 25 - 0-100 km/h is plausible and ordered by class
ok 26 - top speed approaches the stated figure
ok 27 - braking: 100-0 in a sane distance, longer in the wet
ok 28 - steering turns the right way and lateral grip is bounded
ok 29 - handbrake breaks the rear loose
ok 30 - weight moves forward under braking
ok 31 - step size barely changes the result (frame-rate independence)
ok 32 - reverse works from rest
ok 33 - gear ratios fall and torque curve delivers rated power
ok 34 - grass is slower than tarmac
ok 35 - real world: car driven along a road stays on it, parapets hold it on a bridge
ok 36 - tunnel walls and parapets do not touch a car in the middle of the road
# wet stop from 97 km/h: ABS 45.1 m, locked 56.2 m
# Sprint 0-100: stock 7.43 s, upgraded 6.17 s
# weak: {"level":1,"scale":0.6499999999999999,"cap":30} 30.0 fps
# capable: {"level":3,"scale":0.94,"cap":60} 60.0 fps
# middling: {"level":2,"scale":0.8600000000000001,"cap":60} 59.3 fps 5 changes in 120 s
# cool {"level":3,"scale":0.92,"cap":60} hot {"level":2,"scale":0.6499999999999999,"cap":60} cooled {"level":2,"scale":1,"cap":60}
# most chunks held 63 most cached tiles 544
# detailed trees 57
ok 37 - physics: the same inputs always give the same result
ok 38 - physics: every car survives ten seconds of random abuse without NaN or flying off
ok 39 - physics: ABS shortens a wet stop and keeps the wheels turning
ok 40 - physics: manual gearbox holds a gear, automatic changes up
ok 41 - physics: engine upgrades make the car measurably quicker
ok 42 - physics: hitting a building stops the car outside it
ok 43 - race: countdown, gates in order, finish and results
ok 44 - race: a circuit needs every lap
ok 45 - race: standing still never finishes, and skipping to the end does not count
ok 46 - race: cross-country fails when time runs out, pursuit fails when boxed in
ok 47 - race: drift chain banks points, a crash loses them
ok 48 - save: a 1.0.0 save loads unchanged in this version
ok 49 - save: rapid saves never interleave, the last one wins
ok 50 - settings: 1.0.0 settings gain the new keys and keep their values
ok 51 - tilt: right side down steers right in all four orientations
ok 52 - tilt: orientation-event fallback agrees with gravity
ok 53 - tilt: dead zone, calibration, sensitivity and limits
ok 54 - auto quality: a weak phone settles at a steady 30
ok 55 - auto quality: a capable phone keeps 60 and its detail level
ok 56 - auto quality: a middling phone finds 60 without endless changes
ok 57 - auto quality: slows down with a phone that overheats, recovers when it cools
ok 58 - auto quality: a chosen preset is never changed, battery saver caps at 30
ok 59 - streaming: loads the full ring, detailed near the car
ok 60 - streaming: driving across the whole map keeps the chunk count and caches bounded
ok 61 - streaming: ground is identical built whole, in slices, or after being forgotten
ok 62 - streaming: a quality change replaces chunks without emptying the world, then frees the old materials
ok 63 - streaming: each tree is drawn once, detailed or simple
# tests 63
# pass 63
# fail 0
```

## Acceptance, `npm run test:browser`

```
ok 1 - open the page and load the main menu (3.9s)
ok 2 - start the game with a tap (0.6s)
ok 3 - the world and the car are there (0.0s)
ok 4 - hold Go: the car accelerates (1.8s)
ok 5 - steer with a second finger while still on the throttle (0.4s)
ok 6 - brake and handbrake (1.3s)
ok 7 - switch through all five cameras (3.7s)
ok 8 - pick a race on the map and line up (1.6s)
# {"gates":6,"s":85.53333333333104,"phase":"done","place":5,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (0.8s)
ok 10 - results screen pays credits and XP (2.1s)
ok 11 - return to the road and open the garage (1.8s)
ok 12 - buy a second car and switch to it (0.6s)
ok 13 - fit an upgrade and repaint (1.2s)
ok 14 - reload the page: progress is still there (2.1s)
ok 15 - Continue puts the saved car back on a road (0.6s)
ok 16 - settings change and persist; layout editor refuses overlaps (2.9s)
ok 17 - hiding the tab pauses; losing WebGL recovers (2.5s)
ok 18 - portrait: the stage turns itself and touch still lands (1.2s)
# 18 steps passed, no console errors
```

## Compatibility, `npm run test:compat`

```
ok 1 - deployed under a sub-path over https: every file loads, no errors [7 responses] (2.8s)
ok 2 - single-file build starts with nothing else beside it (3.1s)
ok 3 - loading screen shows progress before the menu [11 stages] (1.1s)
ok 4 - no WebGL 2: a plain explanation, not a blank screen (0.1s)
ok 5 - game file fails to download: explained with a Reload button (0.1s)
ok 6 - slow connection: the loading screen is on display before the game file arrives (1.7s)
ok 7 - repeated errors while playing: progress saved and explained (4.0s)
ok 8 - storage blocked: still playable, falls back [localStorage] (1.2s)
ok 9 - tilt over https: calibrates, steers both ways, turns the car, survives a reload [source motion, right 0.66, left -0.66] (10.6s)
ok 10 - tilt in real landscape (screen angle 90) (3.8s)
ok 11 - tilt over plain http: says it needs https and gives the buttons back (4.4s)
ok 12 - tilt with a phone that sends nothing: steering pad stays usable (5.6s)
ok 13 - touch: every press sets the pedal as soon as its event arrives [handler ran 94.6 ms after the event (median, software rendering)] (5.2s)
ok 14 - touch: sliding a thumb from Go to Brake swaps pedals (3.9s)
ok 15 - controls fit without overlapping on seven screen shapes, every option on (9.9s)
ok 16 - Android Back pauses instead of leaving (3.3s)
ok 17 - automatic quality reacts in the running game [from High: scale 0.8, scale 0.6, scale 0.55] (15.4s)
ok 18 - paused screens stop drawing [3 frames in 3 s] (6.8s)
# 18 of 18 passed
```

## Graphics presets, `npm run test:presets`

Numbers are average picture brightness, 0 to 255.

```
pass  Very low: every scene draws a real picture  (noon 124, sunset 103, night rain 71, fog 102, tunnel 43, storm 92)
pass  Very low: no shadows or post-processing
pass  Low: every scene draws a real picture  (noon 124, sunset 90, night rain 53, fog 98, tunnel 44, storm 89)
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
pass  engine audible at idle  (0.057)
pass  full throttle is louder and brighter than idle  (0.057 to 0.256, 64 to 406 Hz)
pass  lifting off sounds different at the same revs  (treble falls to 33%)
pass  does not clip  (0.45)
pass  all cars start and are heard
pass  cars cover a wide tonal range  (g440 189, trekker 270, nomad 297, sprint 354, raiden 358, talwar 435, vajras 438, kaze 500, blackbuck 509, rallyx 542, megha 564, rhino 783, rudra 975, indra 1230, driftspec 1397)
pass  no car is far louder than another  (0.118-0.211)
pass  rain is heard  (0.0492)
pass  wind at speed is heard  (0.0615)
pass  tyre squeal is heard  (0.0201)
pass  gravel is heard  (0.0549)
pass  wet road spray is heard  (0.0615)
pass  sea is heard  (0.0161)
pass  waterfall is heard  (0.0587)
pass  city is heard  (0.0153)
pass  forest wind is heard  (0.0263)
pass  mountain wind is heard  (0.0108)
pass  passing lorry is heard  (0.0207)
pass  scraping metal is heard  (0.0391)
pass  asphalt, wet asphalt and gravel sound different  (asphalt 0.006/948 Hz, wet 0.030/4442 Hz, gravel 0.054/2188 Hz)
pass  rain and wind are duller from the cockpit  (3278 to 1293 Hz)
pass  a bang rings on inside a tunnel  (0.0000 to 0.0013)
pass  the reverb is disconnected again outside
pass  master volume scales  (0.128 to 0.048)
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

## Long drives, `npm run test:long`

120 simulated minutes at Low, then 40 at High. "Stuck and moved on" is the test's simple driver getting wedged, mostly on hairpins. The car is the Sprint throughout; the engine sound changes between six cars.

```
5 min     5 km  heap 13.5 MB  geo 122  tex 10  prog 46  chunks 99  sound loops 9  audio running
 10 min    11 km  heap 14.1 MB  geo 133  tex 10  prog 46  chunks 100  sound loops 15  audio running
 15 min    17 km  heap 14.0 MB  geo 89  tex 10  prog 46  chunks 98  sound loops 18  audio running
 20 min    23 km  heap 14.4 MB  geo 89  tex 10  prog 46  chunks 90  sound loops 18  audio running
 25 min    29 km  heap 14.0 MB  geo 108  tex 10  prog 46  chunks 100  sound loops 18  audio running
 30 min    34 km  heap 13.5 MB  geo 94  tex 10  prog 46  chunks 90  sound loops 18  audio running
 35 min    41 km  heap 13.7 MB  geo 113  tex 10  prog 46  chunks 95  sound loops 18  audio running
 40 min    47 km  heap 14.0 MB  geo 89  tex 10  prog 46  chunks 98  sound loops 18  audio running
 45 min    53 km  heap 13.6 MB  geo 125  tex 10  prog 46  chunks 99  sound loops 18  audio running
 50 min    61 km  heap 14.7 MB  geo 93  tex 10  prog 46  chunks 97  sound loops 18  audio running
 55 min    67 km  heap 14.5 MB  geo 83  tex 10  prog 46  chunks 89  sound loops 18  audio running
 60 min    73 km  heap 14.0 MB  geo 117  tex 10  prog 46  chunks 99  sound loops 18  audio running
 65 min    78 km  heap 14.7 MB  geo 116  tex 10  prog 46  chunks 100  sound loops 18  audio running
 70 min    85 km  heap 14.1 MB  geo 85  tex 10  prog 46  chunks 96  sound loops 18  audio running
 75 min    91 km  heap 13.8 MB  geo 127  tex 10  prog 46  chunks 100  sound loops 18  audio running
 80 min    98 km  heap 13.8 MB  geo 87  tex 10  prog 46  chunks 99  sound loops 18  audio running
 85 min   104 km  heap 14.5 MB  geo 103  tex 10  prog 46  chunks 99  sound loops 18  audio running
 90 min   111 km  heap 14.5 MB  geo 85  tex 10  prog 46  chunks 99  sound loops 18  audio running
 95 min   117 km  heap 14.0 MB  geo 122  tex 10  prog 46  chunks 99  sound loops 18  audio running
100 min   123 km  heap 14.4 MB  geo 116  tex 10  prog 46  chunks 97  sound loops 18  audio running
105 min   128 km  heap 14.5 MB  geo 85  tex 10  prog 46  chunks 92  sound loops 18  audio running
110 min   135 km  heap 13.9 MB  geo 123  tex 10  prog 46  chunks 97  sound loops 18  audio running
115 min   140 km  heap 13.8 MB  geo 102  tex 10  prog 46  chunks 98  sound loops 18  audio running
120 min   146 km  heap 13.9 MB  geo 122  tex 10  prog 46  chunks 99  sound loops 18  audio running
regions: city, industrial, plains, ghats, coast; stuck and moved on 64 times; second half against first: +0.1 MB
long drive passed

5 min     6 km  heap 14.4 MB  geo 184  tex 13  prog 52  chunks 195  sound loops 12  audio running
 10 min    11 km  heap 14.7 MB  geo 153  tex 13  prog 52  chunks 195  sound loops 20  audio running
 15 min    17 km  heap 15.5 MB  geo 199  tex 13  prog 52  chunks 185  sound loops 24  audio running
 20 min    23 km  heap 15.6 MB  geo 209  tex 13  prog 52  chunks 195  sound loops 24  audio running
 25 min    28 km  heap 15.0 MB  geo 173  tex 13  prog 52  chunks 195  sound loops 24  audio running
 30 min    35 km  heap 15.9 MB  geo 143  tex 13  prog 52  chunks 190  sound loops 24  audio running
 35 min    40 km  heap 14.7 MB  geo 151  tex 13  prog 52  chunks 195  sound loops 24  audio running
 40 min    46 km  heap 14.6 MB  geo 121  tex 13  prog 52  chunks 168  sound loops 24  audio running
regions: city, industrial, plains, ghats, coast; stuck and moved on 18 times; second half against first: -0.2 MB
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
L0 {"city":"70 draws 89k","ghats":"80 draws 72k","coast":"54 draws 60k","plains":"73 draws 56k"}
L0 picture ms (software) {"dryNoon":27,"rainNight":31}
L0 script ms at 4x slower CPU {"streamMax":17.4,"streamP99":8.5,"streamOver16":1,"logicMedian":0.1,"logicP99":3.8,"hudP95":0.1}
L1 {"city":"92 draws 101k","ghats":"108 draws 107k","coast":"73 draws 79k","plains":"107 draws 68k"}
L1 picture ms (software) {"dryNoon":45,"rainNight":52}
L1 script ms at 4x slower CPU {"streamMax":20.5,"streamP99":9.1,"streamOver16":2,"logicMedian":0.2,"logicP99":6,"hudP95":0.1}
L1 memory after 4 rounds of quality, garage and race ["12.9MB geo 126 tex 10 prog 42","13.3MB geo 131 tex 10 prog 41","13.4MB geo 132 tex 10 prog 41","13.5MB geo 133 tex 10 prog 41"]
L2 {"city":"145 draws 146k","ghats":"164 draws 172k","coast":"113 draws 126k","plains":"166 draws 96k"}
L2 picture ms (software) {"dryNoon":235,"rainNight":253}
L2 script ms at 4x slower CPU {"streamMax":14.6,"streamP99":9,"streamOver16":0,"logicMedian":0.4,"logicP99":3.8,"hudP95":0.4}
L3 {"city":"159 draws 135k","ghats":"209 draws 231k","coast":"132 draws 137k","plains":"213 draws 125k"}
L3 picture ms (software) {"dryNoon":417,"rainNight":440}
L3 script ms at 4x slower CPU {"streamMax":14.2,"streamP99":9,"streamOver16":0,"logicMedian":0.2,"logicP99":4.4,"hudP95":0.1}
L4 {"city":"232 draws 154k","ghats":"285 draws 322k","coast":"195 draws 187k","plains":"295 draws 145k"}
L4 picture ms (software) {"dryNoon":1098,"rainNight":1134}
L4 script ms at 4x slower CPU {"streamMax":24.7,"streamP99":9.6,"streamOver16":2,"logicMedian":0.2,"logicP99":3.7,"hudP95":0.2}
```
