# Testing report, version 1.2.0, 2026-12-28

Run on a cloud Linux machine, Chrome headless with software rendering, from a fresh clone. **No physical phone and no real graphics chip was used.** Frame rate, heat, battery and how the sound comes across on a phone speaker are unmeasured.

## How to read this report

| Label | Meaning | What it covers |
|---|---|---|
| **Verified** | The real code ran and the result was checked | Type check, both builds, unit tests, engine synthesis (loops, loudness, differences between cars), sound in Chrome measured from its output (starts on a tap, every layer heard, mute, volumes, tunnel reverb), every graphics preset in six conditions, collisions against real map objects, one gear sound per gear change, screen layout, mission rules, save and reload, draw calls, triangles, memory |
| **Simulated** | The real code ran against a stand-in for hardware or a person | Touch and phone screens, tilt, automatic quality at 30 and 60 fps, slow processor, races, all 16 missions and long drives (a script steers, time is accelerated, most frames are not drawn) |
| **Not tested** | No evidence either way | Any physical phone; real frame rate, heat and battery; touch, tilt and handling feel; whether the missions are too easy or too hard for a person; sound through a phone speaker or headphones, and whether people find it realistic; vibration; Bluetooth gamepads; the GitHub workflow |

"Picture ms" is the time software rendering takes to draw one frame. It has no meaning as a phone frame rate. It is only good for comparing two versions on the same machine.

Comparison with 1.1.0 and the first 1.2.0: `PERFORMANCE.md`. Handling: `HANDLING.md`.

`npm ci` ran successfully (6 packages).

## Found and fixed while testing this version

- The first benchmark run showed one 500 to 800 ms freeze per drive. It came from the benchmark, which never shows a frame, so the browser saved up minimap drawing. The benchmark now empties that queue.
- The same search found real costs in the new screens: a layout check that took 0.64 ms every frame, and a minimap repaint of 14 to 20 ms at speed. Both fixed.
- Steering buttons covered the speedometer on small phones, and gear buttons overlapped steering at the largest size. An older test missed the second one.
- Hiding chunks behind hills first removed scenery you can see through tunnels, and lagged one frame behind the camera. Both caught by comparing pictures, both fixed.
- Average script work per frame is 0.4 to 0.6 ms higher than 1.1.0 on the slowed CPU. Profiling found no single cause: it is spread over materials, HUD, collisions and the hill test.
- Choosing reverse had become 0.1 s slower. Fixed; handling now measures the same as the version that was live.

## Type check and builds

```
typecheck exit 0
built dist/game.js 926 KB
built dist-single/index.html 1100 KB
built dist/game.js 926 KB
built dist-track/index.html 1108 KB
built dist/game.js 933 KB
built dist/game.js 926 KB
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
# s_uturn: 25 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
# s_park: 22 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
# s_back: 29 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# c_office: 80 s, 3 of 3, touches 0, damage 0, hardest knock 8.8
# c_paper: 114 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# c_rain: 127 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_nose: 23 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_back: 29 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# p_cones: 29 s, 3 of 3, touches 2, damage 0, hardest knock 0.0
# p_kerb: 29 s, 3 of 3, touches 0, damage 0, hardest knock 0.0
# d_chai: 76 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
# d_glass: 163 s, 2 of 3, touches 0, damage 5, hardest knock 1.9
# d_ghat: 90 s, 2 of 3, touches 0, damage 0, hardest knock 0.0
ok 50 - missions: a small set, all placed on real roads, with a clear objective each
ok 51 - mission "Pulling away" can be finished with the steering buttons
ok 52 - mission "Stopping on the mark" can be finished with the steering buttons
ok 53 - mission "Six gates" can be finished with the steering buttons
ok 54 - mission "Turning round" can be finished with the steering buttons
ok 55 - mission "First bay" can be finished with the steering buttons
ok 56 - mission "Looking over your shoulder" can be finished with the steering buttons
ok 57 - mission "Late for the office" can be finished with the steering buttons
ok 58 - mission "Newspaper round" can be finished with the steering buttons
ok 59 - mission "Monsoon commute" can be finished with the steering buttons
ok 60 - mission "Between two cars" can be finished with the steering buttons
ok 61 - mission "Backing in" can be finished with the steering buttons
ok 62 - mission "Cone garden" can be finished with the steering buttons
ok 63 - mission "Kerbside" can be finished with the steering buttons
ok 64 - mission "Forty cups of chai" can be finished with the steering buttons
ok 65 - mission "Shop windows" can be finished with the steering buttons
ok 66 - mission "Medicine for the hills" can be finished with the steering buttons
ok 67 - missions: the clock waits until the car moves
ok 68 - missions: time out, overshoot, ruined cargo and slow approach all fail, and say why
ok 69 - parking: counts only when inside the lines, the right way round and stopped
ok 70 - parking: neighbours are solid and touching one costs time once
ok 71 - cones: fall over when hit and count once
ok 72 - progress: missions open in order, best stars are saved, old saves still load
ok 73 - rewards: first pass pays most, better stars pay again, repeats and damage pay less
ok 74 - mission restart and stop leave nothing behind
ok 75 - minimap: heading is up, near things sit where they are, far ones stay on the rim
ok 76 - minimap: closer when slow, wider when fast, no jumps
ok 77 - guidance: left and right are named correctly, straight roads stay quiet
ok 78 - gear events: every real change is announced once, with its direction, and nothing else is
ok 79 - brakes: pressure and anti-lock are reported for sound
ok 80 - pacing: targets are rates the screen can show evenly
ok 81 - regression: a fast phone keeps full quality on 60, 75, 90, 120 and 144 Hz screens
ok 82 - pacing: a slower phone settles on an even rate, not a wobble
ok 83 - pacing: a slow spell does not leave the game at 30 for ever
ok 84 - pacing: a long gap is not counted as a slow frame
ok 85 - settings: the Performance preset is kept, odd values are not
ok 86 - streaming: ground already on show is handed on, not rebuilt, and nothing leaks
ok 87 - streaming: chunks ahead arrive before chunks behind
ok 88 - streaming: trees are the same planted at once or in slices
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
ok 89 - tyre curve peaks at unit slip and falls when sliding
ok 90 - rain and loose surfaces reduce grip; off-road tyres win some back
ok 91 - all fifteen cars settle at ride height and stay still
ok 92 - 0-100 km/h is plausible and ordered by class
ok 93 - top speed approaches the stated figure
ok 94 - braking: 100-0 in a sane distance, longer in the wet
ok 95 - steering turns the right way and lateral grip is bounded
ok 96 - handbrake breaks the rear loose
ok 97 - weight moves forward under braking
ok 98 - step size barely changes the result (frame-rate independence)
ok 99 - reverse works from rest
ok 100 - gear ratios fall and torque curve delivers rated power
ok 101 - grass is slower than tarmac
ok 102 - real world: car driven along a road stays on it, parapets hold it on a bridge
ok 103 - tunnel walls and parapets do not touch a car in the middle of the road
# wet stop from 97 km/h: ABS 45.1 m, locked 52.4 m
# Sprint 0-100: stock 7.45 s, upgraded 6.13 s
# weak: {"level":1,"scale":0.6099999999999999,"cap":30} 30.0 fps
# capable: {"level":3,"scale":0.94,"cap":60} 60.0 fps
# middling: {"level":2,"scale":0.72,"cap":60} 58.6 fps 6 changes in 120 s
# cool {"level":3,"scale":0.68,"cap":60} hot {"level":2,"scale":0.63,"cap":60} cooled {"level":2,"scale":1,"cap":60}
# most chunks held 63 most cached tiles 544
# detailed trees 57
ok 104 - physics: the same inputs always give the same result
ok 105 - physics: every car survives ten seconds of random abuse without NaN or flying off
ok 106 - physics: ABS shortens a wet stop and keeps the wheels turning
ok 107 - physics: manual gearbox holds a gear, automatic changes up
ok 108 - physics: engine upgrades make the car measurably quicker
ok 109 - physics: hitting a building stops the car outside it
ok 110 - race: countdown, gates in order, finish and results
ok 111 - race: a circuit needs every lap
ok 112 - race: standing still never finishes, and skipping to the end does not count
ok 113 - race: cross-country fails when time runs out, pursuit fails when boxed in
ok 114 - race: drift chain banks points, a crash loses them
ok 115 - save: a 1.0.0 save loads unchanged in this version
ok 116 - save: rapid saves never interleave, the last one wins
ok 117 - settings: 1.0.0 settings gain the new keys and keep their values
ok 118 - tilt: right side down steers right in all four orientations
ok 119 - tilt: orientation-event fallback agrees with gravity
ok 120 - tilt: dead zone, calibration, sensitivity and limits
ok 121 - auto quality: a weak phone settles at a steady 30
ok 122 - auto quality: a capable phone keeps 60 and its detail level
ok 123 - auto quality: a middling phone finds 60 without endless changes
ok 124 - auto quality: slows down with a phone that overheats, recovers when it cools
ok 125 - auto quality: a chosen preset is never changed, battery saver caps at 30
ok 126 - streaming: loads the full ring, detailed near the car
ok 127 - streaming: driving across the whole map keeps the chunk count and caches bounded
ok 128 - streaming: ground is identical built whole, in slices, or after being forgotten
ok 129 - streaming: a quality change replaces chunks without emptying the world, then frees the old materials
ok 130 - streaming: each tree is drawn once, detailed or simple
# {"car":"sprint","test":"wide","time s":"22.2","off line m":"0.47","slide deg":"3","touched":"0"}
# {"car":"sprint","test":"tight","time s":"12.7","off line m":"0.83","slide deg":"0","touched":"0"}
# {"car":"sprint","test":"uturn","time s":"16.6","off line m":"1.09","slide deg":"0","touched":"0"}
# {"car":"sprint","test":"slalom","time s":"16.1","off line m":"1.30","slide deg":"3","touched":"0"}
# {"car":"sprint","test":"street","time s":"30.4","off line m":"0.58","slide deg":"0","touched":"0"}
# {"car":"sprint","test":"junction","time s":"9.0","off line m":"0.38","slide deg":"12","touched":"0"}
# {"car":"sprint","test":"wet","time s":"15.4","off line m":"2.48","slide deg":"2","touched":"0"}
# {"car":"sprint","test":"gravel","time s":"16.9","off line m":"2.00","slide deg":"5","touched":"0"}
# U-turn: used 10.5 m of road in 4.8 s
# sprint: wheels 35 deg, radius 4.1 m (geometry 3.9)
# kaze: wheels 44 deg, radius 3.3 m (geometry 3.0)
# trekker: wheels 35 deg, radius 4.1 m (geometry 3.8)
# rallyx: wheels 35 deg, radius 4.1 m (geometry 3.9)
# g440: wheels 35 deg, radius 4.6 m (geometry 4.4)
# vajras: wheels 35 deg, radius 4.1 m (geometry 3.9)
# nomad: wheels 35 deg, radius 4.7 m (geometry 4.4)
# raiden: wheels 35 deg, radius 4.5 m (geometry 4.2)
# driftspec: wheels 58 deg, radius 2.5 m (geometry 2.1)
# blackbuck: wheels 35 deg, radius 4.6 m (geometry 4.3)
# rhino: wheels 35 deg, radius 4.7 m (geometry 4.5)
# talwar: wheels 35 deg, radius 4.3 m (geometry 4.0)
# rudra: wheels 35 deg, radius 4.2 m (geometry 3.9)
# megha: wheels 35 deg, radius 4.3 m (geometry 4.0)
# indra: wheels 35 deg, radius 4.4 m (geometry 4.1)
# 15 fps: ends 0.00 m from the 60 fps car
# 30 fps: ends 0.00 m from the 60 fps car
# 144 fps: ends 0.00 m from the 60 fps car
# {"car":"kaze","test":"uturn","time s":"16.4","off line m":"1.00","slide deg":"0","touched":"0"}
# {"car":"kaze","test":"slalom","time s":"15.8","off line m":"1.36","slide deg":"3","touched":"0"}
# {"car":"kaze","test":"street","time s":"30.1","off line m":"0.64","slide deg":"0","touched":"0"}
# {"car":"kaze","test":"junction","time s":"8.9","off line m":"0.37","slide deg":"11","touched":"0"}
# {"car":"g440","test":"uturn","time s":"16.1","off line m":"1.07","slide deg":"0","touched":"0"}
# {"car":"g440","test":"slalom","time s":"15.9","off line m":"1.96","slide deg":"3","touched":"0"}
# {"car":"g440","test":"street","time s":"29.7","off line m":"0.62","slide deg":"0","touched":"0"}
# {"car":"g440","test":"junction","time s":"8.9","off line m":"0.44","slide deg":"11","touched":"0"}
# {"car":"nomad","test":"uturn","time s":"16.1","off line m":"1.02","slide deg":"0","touched":"0"}
# {"car":"nomad","test":"slalom","time s":"15.5","off line m":"1.26","slide deg":"3","touched":"0"}
# {"car":"nomad","test":"street","time s":"29.7","off line m":"0.70","slide deg":"0","touched":"0"}
# {"car":"nomad","test":"junction","time s":"8.7","off line m":"0.45","slide deg":"11","touched":"0"}
# {"car":"trekker","test":"uturn","time s":"16.5","off line m":"0.92","slide deg":"0","touched":"0"}
# {"car":"trekker","test":"slalom","time s":"16.0","off line m":"2.63","slide deg":"2","touched":"1"}
# {"car":"trekker","test":"street","time s":"30.2","off line m":"0.61","slide deg":"0","touched":"0"}
# {"car":"trekker","test":"junction","time s":"9.1","off line m":"0.80","slide deg":"10","touched":"0"}
# {"car":"driftspec","test":"uturn","time s":"16.0","off line m":"0.99","slide deg":"0","touched":"0"}
# {"car":"driftspec","test":"slalom","time s":"15.8","off line m":"1.18","slide deg":"3","touched":"0"}
# {"car":"driftspec","test":"street","time s":"29.5","off line m":"0.66","slide deg":"0","touched":"0"}
# {"car":"driftspec","test":"junction","time s":"8.8","off line m":"0.43","slide deg":"9","touched":"0"}
# {"car":"talwar","test":"uturn","time s":"16.0","off line m":"0.93","slide deg":"0","touched":"0"}
# {"car":"talwar","test":"slalom","time s":"15.5","off line m":"1.45","slide deg":"3","touched":"0"}
# {"car":"talwar","test":"street","time s":"29.4","off line m":"0.66","slide deg":"0","touched":"0"}
# {"car":"talwar","test":"junction","time s":"8.7","off line m":"0.46","slide deg":"9","touched":"0"}
# {"car":"indra","test":"uturn","time s":"15.6","off line m":"0.90","slide deg":"0","touched":"0"}
# {"car":"indra","test":"slalom","time s":"15.0","off line m":"1.13","slide deg":"3","touched":"0"}
# {"car":"indra","test":"street","time s":"29.2","off line m":"0.45","slide deg":"0","touched":"0"}
# {"car":"indra","test":"junction","time s":"8.5","off line m":"0.61","slide deg":"10","touched":"0"}
ok 131 - sprint: Wide circle, 45 m
ok 132 - sprint: Tight circle, 8 m
ok 133 - sprint: U-turn, 14 m road
ok 134 - sprint: Slalom, 18 m
ok 135 - sprint: Narrow street, 5.5 m
ok 136 - sprint: Right-angle junction
ok 137 - sprint: Wet corner, 28 m
ok 138 - sprint: Gravel circle, 20 m
ok 139 - U-turn: the starter car stays inside a 14 m road in one go
ok 140 - every car: turning radius follows wheelbase, wheel angle and speed
ok 141 - steering chain: every link has the right sign and size, left and right alike
ok 142 - the same button presses give the same path at 15, 30, 60 and 144 frames a second
ok 143 - both steering buttons, or neither, drive straight
ok 144 - crash lane: post at 20 to 100 km/h, wall at an angle: stopped, not pierced, not thrown, able to leave
ok 145 - the bay on the pad fits every car with room either side
ok 146 - table
# tests 146
# pass 146
# fail 0
```

## Acceptance, `npm run test:browser`

```
ok 1 - open the page and load the main menu (3.6s)
ok 2 - start the game with a tap (0.6s)
ok 3 - the world and the car are there (0.0s)
ok 4 - hold Go: the car accelerates (1.8s)
ok 5 - steer with a second finger while still on the throttle (0.4s)
ok 6 - brake and handbrake (1.2s)
ok 7 - switch through all five cameras (3.4s)
ok 8 - pick a race on the map and line up (1.5s)
# {"gates":6,"s":82.13333333333124,"phase":"done","place":6,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (0.8s)
ok 10 - results screen pays credits and XP (2.0s)
ok 11 - return to the road and open the garage (1.8s)
ok 12 - buy a second car and switch to it (0.6s)
ok 13 - fit an upgrade and repaint (0.9s)
ok 14 - reload the page: progress is still there (1.9s)
ok 15 - Continue puts the saved car back on a road (0.7s)
ok 16 - settings change and persist; layout editor refuses overlaps (2.8s)
ok 17 - hiding the tab pauses; losing WebGL recovers (2.5s)
ok 18 - portrait: the stage turns itself and touch still lands (1.1s)
# 18 steps passed, no console errors
```

## Steering, finger to yaw, `npm run test:steering`

```
ok 1 - Go is held by one finger: 39 km/h
ok 2 - left: the button registers at touch-down, with Go still held
ok 3 - left: the very next frame carries it unchanged and the front wheels are already turning: -2.8 deg after 17 ms, -17.0 after 100, -18.7 after 400
ok 4 - left: the car itself is turning within a tenth of a second: 33 ms, 43 deg/s after 400 ms
ok 5 - left: lifting that finger brings the wheels back to straight, Go still held: 0.01 deg after half a second
ok 6 - right: the button registers at touch-down, with Go still held
ok 7 - right: the very next frame carries it unchanged and the front wheels are already turning: 2.6 deg after 17 ms, 13.9 after 100, 13.8 after 400
ok 8 - right: the car itself is turning within a tenth of a second: 33 ms, 35 deg/s after 400 ms
ok 9 - right: lifting that finger brings the wheels back to straight, Go still held: -0.01 deg after half a second
ok 10 - left and right together steer straight
ok 11 - brake and steering work together
ok 12 - a cancelled touch releases everything
ok 13 - losing focus cannot leave the steering stuck
13/13 steering chain checks passed
```

## Hidden by hills, `npm run test:occlusion`

```
134 places and 59 moving frames compared; chunks hidden 18.2 on average; draw calls 106 without, 101 with; most pixels changed inside a tunnel 98 of 81,480
occlusion passed: open-air pictures identical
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
ok 1 - deployed under a sub-path over https: every file loads, no errors [7 responses] (2.5s)
ok 2 - single-file build starts with nothing else beside it (2.8s)
ok 3 - loading screen shows progress before the menu [11 stages] (1.1s)
ok 4 - no WebGL 2: a plain explanation, not a blank screen (0.1s)
ok 5 - game file fails to download: explained with a Reload button (0.1s)
ok 6 - slow connection: the loading screen is on display before the game file arrives (1.6s)
ok 7 - repeated errors while playing: progress saved and explained (3.7s)
ok 8 - storage blocked: still playable, falls back [localStorage] (1.0s)
ok 9 - tilt over https: calibrates, steers both ways, turns the car, survives a reload [source motion, right 0.66, left -0.66] (10.1s)
ok 10 - tilt in real landscape (screen angle 90) (3.5s)
ok 11 - tilt over plain http: says it needs https and gives the buttons back (4.0s)
ok 12 - tilt with a phone that sends nothing: steering pad stays usable (5.0s)
ok 13 - touch: every press sets the pedal as soon as its event arrives [handler ran 83.0 ms after the event (median, software rendering)] (4.4s)
ok 14 - touch: sliding a thumb from Go to Brake swaps pedals (3.3s)
ok 15 - steering buttons: left, right, both, one released, cancelled, focus lost, and never in the way of Go (3.1s)
ok 16 - Performance preset: chosen in Settings, lighter, and remembered (4.2s)
ok 17 - controls fit without overlapping on seven screen shapes, every option on (12.4s)
ok 18 - Android Back pauses instead of leaving (3.0s)
ok 19 - automatic quality reacts in the running game [from High: scale 0.8, scale 0.6, scale 0.55] (13.0s)
ok 20 - paused screens stop drawing [3 frames in 3 s] (6.5s)
# 20 of 20 passed
```

## Graphics presets, `npm run test:presets`

Numbers are average picture brightness, 0 to 255.

```
pass  Very low: every scene draws a real picture  (noon 124, sunset 103, night rain 71, fog 101, tunnel 43, storm 92)
pass  Very low: no shadows or post-processing
pass  Low: every scene draws a real picture  (noon 124, sunset 90, night rain 53, fog 97, tunnel 44, storm 89)
pass  Low: no shadows or post-processing
pass  Medium: every scene draws a real picture  (noon 114, sunset 95, night rain 60, fog 90, tunnel 47, storm 103)
pass  Medium: shadows, no post-processing
pass  High: every scene draws a real picture  (noon 114, sunset 94, night rain 57, fog 90, tunnel 47, storm 104)
pass  High: shadows, no post-processing
pass  Ultra: every scene draws a real picture  (noon 114, sunset 94, night rain 63, fog 90, tunnel 46, storm 104)
pass  Ultra: shadows, contact shading and glow
pass  motion blur exists only on High and above, is skipped when slow, and leaves nothing behind when off  ({"o":[0,0,0,3,0],"off":false,"on":true})
pass  Ultra picked automatically leaves post-processing off
pass  glow and contact shading can be switched on at Medium, and are ignored at Low
pass  battery saver caps the frame rate and simplifies the sound
pass  no shader or console errors
15/15 preset checks passed
```

## Sound, `npm run test:audio`

```
pass  silent until the player taps
pass  starts on the first tap
pass  stopped and silent when nothing is happening  (0.0000)
pass  engine audible at idle  (0.067)
pass  full throttle is louder and brighter than idle  (0.067 to 0.254, 53 to 407 Hz)
pass  lifting off sounds different at the same revs  (treble falls to 30%)
pass  does not clip  (0.44)
pass  all cars start and are heard
pass  cars cover a wide tonal range  (g440 204, trekker 261, nomad 292, raiden 334, sprint 352, talwar 422, vajras 441, kaze 494, blackbuck 511, rallyx 534, megha 590, rhino 816, rudra 1020, indra 1119, driftspec 1435)
pass  no car is far louder than another  (0.120-0.212)
pass  rain is heard  (0.0490)
pass  wind at speed is heard  (0.0613)
pass  tyre squeal is heard  (0.0205)
pass  gravel is heard  (0.0545)
pass  wet road spray is heard  (0.0613)
pass  sea is heard  (0.0150)
pass  waterfall is heard  (0.0592)
pass  city is heard  (0.0148)
pass  forest wind is heard  (0.0260)
pass  mountain wind is heard  (0.0104)
pass  passing lorry is heard  (0.0194)
pass  brake pads is heard  (0.0078)
pass  scraping metal is heard  (0.0390)
pass  asphalt, wet asphalt and gravel sound different  (asphalt 0.006/965 Hz, wet 0.030/4424 Hz, gravel 0.055/2122 Hz)
pass  rain and wind are duller from the cockpit  (3227 to 1282 Hz)
pass  a bang rings on inside a tunnel  (0.0000 to 0.0010)
pass  the reverb is disconnected again outside
pass  master volume scales  (0.137 to 0.051)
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
pass  building an engine is quick  (worst 5 ms, mean 4 ms on this machine)
pass  suspends in the background and resumes
pass  no errors in the console
41/41 audio checks passed
```

## Long drive, `npm run test:long`

60 simulated minutes at Low. "Stuck and moved on" is the test's simple driver getting wedged. The car is the Sprint throughout.

```
5 min     6 km  heap 14.1 MB  geo 101  tex 11  prog 52  chunks 92  sound loops 9  audio running
 10 min    11 km  heap 14.0 MB  geo 93  tex 11  prog 52  chunks 99  sound loops 15  audio running
 15 min    16 km  heap 14.3 MB  geo 94  tex 11  prog 52  chunks 100  sound loops 18  audio running
 20 min    22 km  heap 14.5 MB  geo 120  tex 11  prog 52  chunks 96  sound loops 18  audio running
 25 min    27 km  heap 14.6 MB  geo 119  tex 11  prog 52  chunks 98  sound loops 18  audio running
 30 min    33 km  heap 15.2 MB  geo 117  tex 11  prog 52  chunks 99  sound loops 18  audio running
 35 min    39 km  heap 15.1 MB  geo 131  tex 11  prog 52  chunks 98  sound loops 18  audio running
 40 min    44 km  heap 14.3 MB  geo 94  tex 11  prog 52  chunks 90  sound loops 18  audio running
 45 min    50 km  heap 14.4 MB  geo 136  tex 11  prog 52  chunks 99  sound loops 18  audio running
 50 min    56 km  heap 15.5 MB  geo 117  tex 11  prog 52  chunks 99  sound loops 18  audio running
 55 min    62 km  heap 15.6 MB  geo 127  tex 11  prog 52  chunks 100  sound loops 18  audio running
 60 min    67 km  heap 15.0 MB  geo 131  tex 11  prog 52  chunks 99  sound loops 18  audio running
regions: city, industrial, plains, ghats, coast; stuck and moved on 36 times; second half against first: +0.4 MB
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
L0 {"city":"71 draws 92k","ghats":"75 draws 71k","coast":"54 draws 62k","plains":"70 draws 56k"}
L0 picture ms (software) {"dryNoon":29,"rainNight":32}
L0 script ms at 4x slower CPU {"streamMax":9.6,"streamP99":6.2,"streamOver16":0,"logicMedian":0.1,"logicP99":3.2,"hudP95":0.9}
L1 {"city":"93 draws 94k","ghats":"100 draws 86k","coast":"71 draws 71k","plains":"102 draws 63k"}
L1 picture ms (software) {"dryNoon":45,"rainNight":51}
L1 script ms at 4x slower CPU {"streamMax":8.8,"streamP99":6.2,"streamOver16":0,"logicMedian":0.1,"logicP99":3.6,"hudP95":0.9}
L1 memory after 4 rounds of quality, garage and race ["13.5MB geo 124 tex 11 prog 48","14.0MB geo 131 tex 11 prog 47","14.1MB geo 127 tex 12 prog 47","14.3MB geo 134 tex 12 prog 47"]
L2 {"city":"144 draws 134k","ghats":"153 draws 128k","coast":"111 draws 102k","plains":"159 draws 86k"}
L2 picture ms (software) {"dryNoon":229,"rainNight":241}
L2 script ms at 4x slower CPU {"streamMax":11.7,"streamP99":7.2,"streamOver16":0,"logicMedian":0.3,"logicP99":4.7,"hudP95":0.3}
L3 {"city":"171 draws 142k","ghats":"186 draws 163k","coast":"131 draws 113k","plains":"197 draws 103k"}
L3 picture ms (software) {"dryNoon":377,"rainNight":403}
L3 script ms at 4x slower CPU {"streamMax":27.7,"streamP99":6.5,"streamOver16":1,"logicMedian":0.2,"logicP99":3.4,"hudP95":0.4}
L4 {"city":"228 draws 169k","ghats":"259 draws 254k","coast":"191 draws 143k","plains":"271 draws 119k"}
L4 picture ms (software) {"dryNoon":1018,"rainNight":1071}
L4 script ms at 4x slower CPU {"streamMax":20.6,"streamP99":6.9,"streamOver16":1,"logicMedian":0.3,"logicP99":3.7,"hudP95":0.7}
```
