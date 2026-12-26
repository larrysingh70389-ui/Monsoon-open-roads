# Testing report, version 1.2.0, 2026-12-27

Run on a cloud Linux machine, Chrome headless with software rendering, from a fresh clone. **No physical phone and no real graphics chip was used.** Frame rate, heat, battery and how the sound comes across on a phone speaker are unmeasured.

## How to read this report

| Label | Meaning | What it covers |
|---|---|---|
| **Verified** | The real code ran and the result was checked | Type check, both builds, unit tests, engine synthesis (loops, loudness, differences between cars), sound in Chrome measured from its output (starts on a tap, every layer heard, mute, volumes, tunnel reverb), every graphics preset in six conditions, collisions against real map objects, one gear sound per gear change, screen layout, mission rules, save and reload, draw calls, triangles, memory |
| **Simulated** | The real code ran against a stand-in for hardware or a person | Touch and phone screens, tilt, automatic quality at 30 and 60 fps, slow processor, races, all 13 missions and long drives (a script steers, time is accelerated, most frames are not drawn) |
| **Not tested** | No evidence either way | Any physical phone; real frame rate, heat and battery; touch, tilt and handling feel; whether the missions are too easy or too hard for a person; sound through a phone speaker or headphones, and whether people find it realistic; vibration; Bluetooth gamepads; the GitHub workflow |

"Picture ms" is the time software rendering takes to draw one frame. It has no meaning as a phone frame rate. It is only good for comparing two versions on the same machine.

Comparison with 1.1.0 and the first 1.2.0: `PERFORMANCE.md`. Handling: `HANDLING.md`.

`npm ci` ran successfully (6 packages).

## Found and fixed while testing this version

- The first benchmark run showed one 500 to 800 ms freeze per drive. It came from the benchmark, which never shows a frame, so the browser saved up minimap drawing. The benchmark now empties that queue.
- The same search found real costs in the new screens: a layout check that took 0.64 ms every frame, and a minimap repaint of 14 to 20 ms at speed. Both fixed.
- Steering buttons covered the speedometer on small phones, and gear buttons overlapped steering at the largest size. An older test missed the second one.
- Choosing reverse had become 0.1 s slower. Fixed; handling now measures the same as the version that was live.

## Type check and builds

```
typecheck exit 0
built dist/game.js 918 KB
built dist-single/index.html 1092 KB
built dist/game.js 918 KB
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
ok 9 - collision shapes match what is drawn, for every kind of scenery
ok 10 - posts: never inside the car, at 5 to 250 km/h, head on, off centre and sideways
ok 11 - walls: head on, glancing and into a corner, without passing through or being thrown
ok 12 - after a crash the car settles, and pushing against a wall is steady
ok 13 - guard rails: hold from both sides, and never move a car across
ok 14 - cars: momentum is kept, both move, neither overlaps
ok 15 - response: equal and opposite, never adds energy
ok 16 - pavement: solid at kerb height, and a car can mount it and come back
ok 17 - off road: the body rides over banks instead of sinking into them
ok 18 - upgrades: the outline follows the car being driven, and parts do not change its size
ok 19 - traffic: knocked vehicles stop at walls and follow the ground
# bazaar/sprint 1.6km 76s avg 73km/h resets 0
# \# rajpath/rallyx 2.0km 74s avg 95km/h resets 0
# \# oldghat/vajras 3.2km 109s avg 106km/h resets 0
# \# forest/trekker 3.1km 103s avg 108km/h resets 0
# \# bullock/rhino 5.1km 141s avg 130km/h resets 0
# \# expressway/raiden 5.4km 77s avg 251km/h resets 0
# \# strip/indra 1.4km 20s avg 259km/h resets 0
# \# ring/megha 5.3km 134s avg 143km/h resets 0
# \# indiacup/blackbuck 9.7km 202s avg 173km/h resets 0
# after 60 s: 1489 1514 1414 1564 1469 1544
ok 20 - level curve rises and rewards scale with place and difficulty
ok 21 - buying, selling and upgrading respect the balance
ok 22 - upgrades change the numbers physics uses
ok 23 - early economy: the second car is reachable within a few races
ok 24 - saves migrate, repair and reject
ok 25 - save codes round-trip and detect tampering
ok 26 - save manager falls back to memory and keeps a backup
ok 27 - settings are clamped and unknown keys dropped
ok 28 - every event, cup and speed trap sits on real roads
ok 29 - AI rivals finish every race type without giving up
ok 30 - a full grid can share a road
ok 31 - road height is continuous along every road (no stair steps)
ok 32 - nothing solid stands on a road
# wet full-throttle slide, degrees: sprint 2, kaze 13, trekker 3, rallyx 4, g440 13, vajras 11, nomad 4, raiden 7, driftspec 21, blackbuck 12, rhino 4, talwar 12, rudra 4, megha 4, indra 3
ok 33 - steering: 35 degrees when parking, 12 or less on the motorway, no steps between
ok 34 - steering: wheels turn at about 3 rad/s and centre at 3.8 in town, more slowly at speed
ok 35 - steering: analogue curve keeps the ends and softens the middle
ok 36 - parking: nose first between two parked cars, touching neither
ok 37 - parking: backwards between two parked cars, touching neither
ok 38 - U-turn: every car turns round inside ten metres
ok 39 - slalom: taps left and right at 50 km/h stay smooth and end straight
ok 40 - corner: a right angle at 45 km/h fits a city junction
ok 41 - motorway: one tap moves the car across and it settles by itself
ok 42 - brakes: straight emergency stop, longer in the wet but not ice
ok 43 - brakes: holding the pedal stops the car, waits, then reverses; pressing again reverses at once
ok 44 - regression: reverse is limited to 32 km/h (engine braking used to push the car faster)
ok 45 - reverse: steering works, and Go brakes to a stop before driving off
ok 46 - grip: dry beats wet beats gravel, and wet is not ice
ok 47 - slides: full throttle out of a wet corner is caught by letting go of the button
ok 48 - character: the starter is the calmest car, and the classes really differ
ok 49 - frame rate: the same button presses end in the same place at 30, 45, 60, 90 and 144 frames a second
# s_go: 19 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# s_stop: 23 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# s_steer: 26 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# s_park: 22 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
# c_office: 80 s, 3 of 3, touches 0, damage 0, hardest knock 8.8
# c_paper: 114 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# c_rain: 127 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_nose: 23 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_back: 29 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_kerb: 29 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# d_chai: 76 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
# d_glass: 163 s, 2 of 3, touches 0, damage 5, hardest knock 1.9
# d_ghat: 90 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
ok 50 - missions: a small set, all placed on real roads, with a clear objective each
ok 51 - mission "Pulling away" can be finished with the steering buttons
ok 52 - mission "Stopping on the mark" can be finished with the steering buttons
ok 53 - mission "Six gates" can be finished with the steering buttons
ok 54 - mission "First bay" can be finished with the steering buttons
ok 55 - mission "Late for the office" can be finished with the steering buttons
ok 56 - mission "Newspaper round" can be finished with the steering buttons
ok 57 - mission "Monsoon commute" can be finished with the steering buttons
ok 58 - mission "Between two cars" can be finished with the steering buttons
ok 59 - mission "Backing in" can be finished with the steering buttons
ok 60 - mission "Kerbside" can be finished with the steering buttons
ok 61 - mission "Forty cups of chai" can be finished with the steering buttons
ok 62 - mission "Shop windows" can be finished with the steering buttons
ok 63 - mission "Medicine for the hills" can be finished with the steering buttons
ok 64 - missions: the clock waits until the car moves
ok 65 - missions: time out, overshoot, ruined cargo and slow approach all fail, and say why
ok 66 - parking: counts only when inside the lines, the right way round and stopped
ok 67 - parking: neighbours are solid and touching one costs time once
ok 68 - cones: fall over when hit and count once
ok 69 - progress: missions open in order, best stars are saved, old saves still load
ok 70 - rewards: first pass pays most, better stars pay again, repeats and damage pay less
ok 71 - mission restart and stop leave nothing behind
ok 72 - minimap: heading is up, near things sit where they are, far ones stay on the rim
ok 73 - minimap: closer when slow, wider when fast, no jumps
ok 74 - guidance: left and right are named correctly, straight roads stay quiet
ok 75 - gear events: every real change is announced once, with its direction, and nothing else is
ok 76 - brakes: pressure and anti-lock are reported for sound
ok 77 - pacing: targets are rates the screen can show evenly
ok 78 - regression: a fast phone keeps full quality on 60, 75, 90, 120 and 144 Hz screens
ok 79 - pacing: a slower phone settles on an even rate, not a wobble
ok 80 - pacing: a slow spell does not leave the game at 30 for ever
ok 81 - pacing: a long gap is not counted as a slow frame
ok 82 - settings: the Performance preset is kept, odd values are not
ok 83 - streaming: ground already on show is handed on, not rebuilt, and nothing leaks
ok 84 - streaming: chunks ahead arrive before chunks behind
ok 85 - streaming: trees are the same planted at once or in slices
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
ok 86 - tyre curve peaks at unit slip and falls when sliding
ok 87 - rain and loose surfaces reduce grip; off-road tyres win some back
ok 88 - all fifteen cars settle at ride height and stay still
ok 89 - 0-100 km/h is plausible and ordered by class
ok 90 - top speed approaches the stated figure
ok 91 - braking: 100-0 in a sane distance, longer in the wet
ok 92 - steering turns the right way and lateral grip is bounded
ok 93 - handbrake breaks the rear loose
ok 94 - weight moves forward under braking
ok 95 - step size barely changes the result (frame-rate independence)
ok 96 - reverse works from rest
ok 97 - gear ratios fall and torque curve delivers rated power
ok 98 - grass is slower than tarmac
ok 99 - real world: car driven along a road stays on it, parapets hold it on a bridge
ok 100 - tunnel walls and parapets do not touch a car in the middle of the road
# wet stop from 97 km/h: ABS 45.1 m, locked 52.4 m
# Sprint 0-100: stock 7.45 s, upgraded 6.13 s
# weak: {"level":1,"scale":0.6099999999999999,"cap":30} 30.0 fps
# capable: {"level":3,"scale":0.94,"cap":60} 60.0 fps
# middling: {"level":2,"scale":0.72,"cap":60} 58.6 fps 6 changes in 120 s
# cool {"level":3,"scale":0.68,"cap":60} hot {"level":2,"scale":0.63,"cap":60} cooled {"level":2,"scale":1,"cap":60}
# most chunks held 63 most cached tiles 544
# detailed trees 57
ok 101 - physics: the same inputs always give the same result
ok 102 - physics: every car survives ten seconds of random abuse without NaN or flying off
ok 103 - physics: ABS shortens a wet stop and keeps the wheels turning
ok 104 - physics: manual gearbox holds a gear, automatic changes up
ok 105 - physics: engine upgrades make the car measurably quicker
ok 106 - physics: hitting a building stops the car outside it
ok 107 - race: countdown, gates in order, finish and results
ok 108 - race: a circuit needs every lap
ok 109 - race: standing still never finishes, and skipping to the end does not count
ok 110 - race: cross-country fails when time runs out, pursuit fails when boxed in
ok 111 - race: drift chain banks points, a crash loses them
ok 112 - save: a 1.0.0 save loads unchanged in this version
ok 113 - save: rapid saves never interleave, the last one wins
ok 114 - settings: 1.0.0 settings gain the new keys and keep their values
ok 115 - tilt: right side down steers right in all four orientations
ok 116 - tilt: orientation-event fallback agrees with gravity
ok 117 - tilt: dead zone, calibration, sensitivity and limits
ok 118 - auto quality: a weak phone settles at a steady 30
ok 119 - auto quality: a capable phone keeps 60 and its detail level
ok 120 - auto quality: a middling phone finds 60 without endless changes
ok 121 - auto quality: slows down with a phone that overheats, recovers when it cools
ok 122 - auto quality: a chosen preset is never changed, battery saver caps at 30
ok 123 - streaming: loads the full ring, detailed near the car
ok 124 - streaming: driving across the whole map keeps the chunk count and caches bounded
ok 125 - streaming: ground is identical built whole, in slices, or after being forgotten
ok 126 - streaming: a quality change replaces chunks without emptying the world, then frees the old materials
ok 127 - streaming: each tree is drawn once, detailed or simple
# tests 127
# pass 127
# fail 0
```

## Acceptance, `npm run test:browser`

```
ok 1 - open the page and load the main menu (3.7s)
ok 2 - start the game with a tap (0.6s)
ok 3 - the world and the car are there (0.0s)
ok 4 - hold Go: the car accelerates (1.8s)
ok 5 - steer with a second finger while still on the throttle (0.4s)
ok 6 - brake and handbrake (1.3s)
ok 7 - switch through all five cameras (3.5s)
ok 8 - pick a race on the map and line up (1.5s)
# {"gates":6,"s":82.16666666666457,"phase":"done","place":5,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (0.9s)
ok 10 - results screen pays credits and XP (1.9s)
ok 11 - return to the road and open the garage (1.2s)
ok 12 - buy a second car and switch to it (0.6s)
ok 13 - fit an upgrade and repaint (0.9s)
ok 14 - reload the page: progress is still there (1.9s)
ok 15 - Continue puts the saved car back on a road (0.6s)
ok 16 - settings change and persist; layout editor refuses overlaps (2.9s)
ok 17 - hiding the tab pauses; losing WebGL recovers (2.5s)
ok 18 - portrait: the stage turns itself and touch still lands (1.2s)
# 18 steps passed, no console errors
```

## Screen layout and missions, `npm run test:layout`

Every visible control and readout is compared with every other on seven screen sizes, in free roam, a mission and a race, with normal, enlarged and left-handed buttons.

```
ok 1 - free roam with a route, normal buttons: nothing overlaps on 7 screen sizes
ok 2 - free roam with a route, large buttons, manual gears: nothing overlaps on 7 screen sizes
ok 3 - free roam with a route, left-handed: nothing overlaps on 7 screen sizes
ok 4 - a mission, normal buttons: nothing overlaps on 7 screen sizes
ok 5 - a mission, large buttons, manual gears: nothing overlaps on 7 screen sizes
ok 6 - a mission, left-handed: nothing overlaps on 7 screen sizes
ok 7 - a race, normal buttons: nothing overlaps on 7 screen sizes
ok 8 - a race, large buttons, manual gears: nothing overlaps on 7 screen sizes
ok 9 - a race, left-handed: nothing overlaps on 7 screen sizes
ok 10 - minimap: light roads on dark ground, pink route, white car arrow: {"road":0.0826775147928994,"ground":0.8887130177514793,"pink":1566,"arrow":0.9999999999999999}
ok 11 - minimap: at 300 km/h the map is painted ahead of the car, one small tile at a time: {"metres":3500,"paints":6,"most":1,"bare":0,"kept":28}
ok 12 - mission list opens from the pause menu
ok 13 - later missions are locked at first
ok 14 - objective is shown before starting
ok 15 - it starts, with the objective on screen
ok 16 - it can be completed: {"phase":"done","s":20.10000000000015}
ok 17 - completion screen shows the result and the reward
ok 18 - credits and stars are added once: 12600 to 13900, 3 stars
ok 19 - the next mission is offered
ok 20 - free roam comes back, on a road, with traffic
ok 21 - physics runs 120 steps a second at 60 fps, 30 fps and uneven frames: {"even":240,"half":240,"odd":240,"stall":9,"paused":0}
ok 22 - a five second freeze is not caught up in one go: 9 steps
ok 23 - physics stands still while paused
ok 24 - mission progress survives a reload
ok 25 - no errors in the console
25/25 layout and mission checks passed
```

## Compatibility, `npm run test:compat`

```
ok 1 - deployed under a sub-path over https: every file loads, no errors [7 responses] (2.7s)
ok 2 - single-file build starts with nothing else beside it (3.0s)
ok 3 - loading screen shows progress before the menu [11 stages] (1.2s)
ok 4 - no WebGL 2: a plain explanation, not a blank screen (0.1s)
ok 5 - game file fails to download: explained with a Reload button (0.1s)
ok 6 - slow connection: the loading screen is on display before the game file arrives (1.7s)
ok 7 - repeated errors while playing: progress saved and explained (3.8s)
ok 8 - storage blocked: still playable, falls back [localStorage] (1.1s)
ok 9 - tilt over https: calibrates, steers both ways, turns the car, survives a reload [source motion, right 0.66, left -0.66] (10.8s)
ok 10 - tilt in real landscape (screen angle 90) (3.6s)
ok 11 - tilt over plain http: says it needs https and gives the buttons back (4.2s)
ok 12 - tilt with a phone that sends nothing: steering pad stays usable (5.6s)
ok 13 - touch: every press sets the pedal as soon as its event arrives [handler ran 94.2 ms after the event (median, software rendering)] (4.8s)
ok 14 - touch: sliding a thumb from Go to Brake swaps pedals (3.5s)
ok 15 - steering buttons: left, right, both, one released, cancelled, focus lost, and never in the way of Go (3.2s)
ok 16 - Performance preset: chosen in Settings, lighter, and remembered (4.3s)
ok 17 - controls fit without overlapping on seven screen shapes, every option on (12.5s)
ok 18 - Android Back pauses instead of leaving (3.0s)
ok 19 - automatic quality reacts in the running game [from High: scale 0.8, scale 0.6, scale 0.55] (13.0s)
ok 20 - paused screens stop drawing [3 frames in 3 s] (6.6s)
# 20 of 20 passed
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
pass  full throttle is louder and brighter than idle  (0.057 to 0.255, 63 to 406 Hz)
pass  lifting off sounds different at the same revs  (treble falls to 31%)
pass  does not clip  (0.44)
pass  all cars start and are heard
pass  cars cover a wide tonal range  (g440 193, trekker 262, nomad 279, raiden 361, sprint 367, talwar 433, vajras 436, kaze 476, blackbuck 505, rallyx 539, megha 587, rhino 746, rudra 1012, indra 1210, driftspec 1587)
pass  no car is far louder than another  (0.115-0.211)
pass  rain is heard  (0.0494)
pass  wind at speed is heard  (0.0617)
pass  tyre squeal is heard  (0.0203)
pass  gravel is heard  (0.0548)
pass  wet road spray is heard  (0.0611)
pass  sea is heard  (0.0151)
pass  waterfall is heard  (0.0597)
pass  city is heard  (0.0149)
pass  forest wind is heard  (0.0263)
pass  mountain wind is heard  (0.0109)
pass  passing lorry is heard  (0.0194)
pass  brake pads is heard  (0.0078)
pass  scraping metal is heard  (0.0386)
pass  asphalt, wet asphalt and gravel sound different  (asphalt 0.006/946 Hz, wet 0.030/4460 Hz, gravel 0.055/2157 Hz)
pass  rain and wind are duller from the cockpit  (3284 to 1255 Hz)
pass  a bang rings on inside a tunnel  (0.0000 to 0.0010)
pass  the reverb is disconnected again outside
pass  master volume scales  (0.132 to 0.050)
pass  mute is complete silence  (0.0e+0)
pass  engine volume is separate
pass  all groups at zero is silence
pass  unmuting brings it back
pass  world volume controls the weather
pass  each gear change makes exactly one sound  (accelerating 2,2, braking 4,4)
pass  pressing "up" in top gear makes no gear sound  (0)
pass  hundreds of gear sounds at once cannot pile up  (49 then 0)
pass  one-shots run without errors
pass  swapping cars 60 times keeps the sound cache bounded  (41)
pass  building an engine is quick  (worst 6 ms, mean 5 ms on this machine)
pass  suspends in the background and resumes
pass  no errors in the console
41/41 audio checks passed
```

## Long drive, `npm run test:long`

60 simulated minutes at Low. "Stuck and moved on" is the test's simple driver getting wedged. The car is the Sprint throughout.

```
5 min     5 km  heap 14.7 MB  geo 86  tex 10  prog 50  chunks 99  sound loops 9  audio running
 10 min    11 km  heap 13.9 MB  geo 141  tex 10  prog 50  chunks 98  sound loops 15  audio running
 15 min    17 km  heap 14.5 MB  geo 131  tex 10  prog 50  chunks 99  sound loops 18  audio running
 20 min    22 km  heap 14.2 MB  geo 118  tex 10  prog 50  chunks 99  sound loops 18  audio running
 25 min    27 km  heap 14.7 MB  geo 124  tex 10  prog 50  chunks 96  sound loops 18  audio running
 30 min    33 km  heap 15.0 MB  geo 119  tex 10  prog 50  chunks 99  sound loops 18  audio running
 35 min    39 km  heap 15.2 MB  geo 124  tex 10  prog 50  chunks 98  sound loops 18  audio running
 40 min    44 km  heap 14.4 MB  geo 149  tex 10  prog 50  chunks 99  sound loops 18  audio running
 45 min    50 km  heap 14.8 MB  geo 127  tex 10  prog 50  chunks 100  sound loops 18  audio running
 50 min    57 km  heap 14.2 MB  geo 86  tex 10  prog 50  chunks 90  sound loops 18  audio running
 55 min    61 km  heap 14.9 MB  geo 134  tex 10  prog 50  chunks 99  sound loops 18  audio running
 60 min    67 km  heap 14.2 MB  geo 101  tex 10  prog 50  chunks 94  sound loops 18  audio running
regions: city, industrial, plains, coast, ghats; stuck and moved on 31 times; second half against first: +0.0 MB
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
L0 {"city":"69 draws 90k","ghats":"79 draws 72k","coast":"53 draws 60k","plains":"70 draws 56k"}
L0 picture ms (software) {"dryNoon":27,"rainNight":30}
L0 script ms at 4x slower CPU {"streamMax":8.8,"streamP99":6.2,"streamOver16":0,"logicMedian":0.1,"logicP99":3.5,"hudP95":0.6}
L1 {"city":"89 draws 95k","ghats":"109 draws 108k","coast":"73 draws 79k","plains":"106 draws 66k"}
L1 picture ms (software) {"dryNoon":45,"rainNight":49}
L1 script ms at 4x slower CPU {"streamMax":8.7,"streamP99":6.1,"streamOver16":0,"logicMedian":0.1,"logicP99":3.3,"hudP95":0.5}
L1 memory after 4 rounds of quality, garage and race ["13.5MB geo 129 tex 10 prog 47","13.8MB geo 136 tex 10 prog 46","14.0MB geo 133 tex 10 prog 46","14.1MB geo 132 tex 10 prog 46"]
L2 {"city":"147 draws 134k","ghats":"166 draws 173k","coast":"113 draws 126k","plains":"166 draws 96k"}
L2 picture ms (software) {"dryNoon":235,"rainNight":249}
L2 script ms at 4x slower CPU {"streamMax":14.4,"streamP99":7.1,"streamOver16":0,"logicMedian":0.2,"logicP99":3.6,"hudP95":0.8}
L3 {"city":"165 draws 151k","ghats":"209 draws 234k","coast":"134 draws 138k","plains":"210 draws 124k"}
L3 picture ms (software) {"dryNoon":410,"rainNight":436}
L3 script ms at 4x slower CPU {"streamMax":21.7,"streamP99":8.6,"streamOver16":1,"logicMedian":0.5,"logicP99":4.9,"hudP95":0.6}
L4 {"city":"232 draws 153k","ghats":"285 draws 323k","coast":"197 draws 189k","plains":"297 draws 149k"}
L4 picture ms (software) {"dryNoon":1092,"rainNight":1192}
L4 script ms at 4x slower CPU {"streamMax":37.9,"streamP99":7.2,"streamOver16":1,"logicMedian":0.5,"logicP99":4.4,"hudP95":0.7}
```
