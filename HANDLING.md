# Handling tuning report, 1.2.0

Reference: easy, button-driven city driving. Same four-wheel raycast suspension, tyre model, drivetrain, ABS, traction and stability control as before; no second physics system. Measured in simulation. **How it feels under a thumb on a phone has not been tested by a person.**

All steering numbers live in `src/physics/Steering.ts`.

## Your starting targets and where they ended

| Target | Result |
|---|---|
| About 35 degrees at low speed | 35 for ordinary cars. Kaze 44 and Drift Spec 58 keep their extra lock |
| About 12 degrees at high speed | 12 is the ceiling. It falls further with speed: 13 at 60 km/h, 10 at 90, 7 at 145. More than that only slides the front tyres |
| Response about 3 rad/s | 3 in town, easing to 0.9 at 137 km/h so lane changes stay calm |
| Self-centring about 3.8 rad/s | 3.8 in town, easing to 1.9 |
| Input curve about 1.35 | Wheel, tilt and gamepad. Buttons are all or nothing, so a curve cannot apply |

## What changed

- **One smoothing stage.** Buttons used to be delayed twice. They now go straight to the car.
- **Settling.** Stability control also damps the nose as the car takes its set. Yaw overshoot at 100 km/h: Sprint 64% to 20%.
- **Slides.** Tyres keep 79% of their grip when sliding, was 71%. Counter-steer help backs off when you are already steering that way.
- **Brake and reverse.** Holding the brake stops the car, waits about half a second, then reverses. Pressing it again at rest reverses at once. Limit 30 km/h.
- **Bug fixed:** engine braking pushed a reversing car faster. Holding the brake reached 52 to 150 km/h backwards.
- **Buttons.** Two separate, larger steering buttons. Both together steer straight. Released, cancelled or lost touches always let go.
- **Character.** Each car has a `calm` value. The Sprint is the most forgiving, the Drift Spec the liveliest.

## Finger to road: the whole chain, traced

A real touch in the running game, followed one frame at a time (`npm run test:steering`, 13 checks).

| Link | Result |
|---|---|
| Finger to button | Registers at touch-down, with Go still held by another finger |
| Button to input | Carried unchanged into the very next frame |
| Input to front wheels | Turning after 17 ms; 14 to 17 degrees after 100 ms at 40 km/h |
| Wheels to tyre force to yaw | Car turning after 33 ms, the same left and right |
| Letting go | Wheels straight within half a second |
| Both buttons, a cancelled touch, losing focus | Straight. Never stuck |

Signs, degrees and radians, inner and outer wheel angles, axes and path are checked too: the car moves the way it points. The same presses at 15, 30, 60 and 144 frames a second end on the same spot.

**What was wrong in 1.1.0**, for the reported "does not turn properly": button steering was smoothed twice, lock at speed asked for more than the tyres had so the front slid wide, and yaw overshot by 64% at 100 km/h before settling. City signal poles also stood where cars turn, and lamp posts and pavements did not collide properly, so players hit things they could not judge.

## Proving ground

`npm run build:track` makes `dist-track/index.html`: a flat pad with eleven stations and a live readout of speed, button, wheel angles, yaw rate, turning radius, sideways speed and physics time. It is not in the normal build and never touches your save. Station names and Car are at the top.

The starter car, driven by a script that only presses left, right or nothing, reacts 33 ms late and changes its mind at most 15 times a second:

| Station | Furthest from the line | Slide | Touched |
|---|---|---|---|
| Wide circle, 45 m, 50 km/h | 0.47 m | 3 deg | none |
| Tight circle, 8 m | 0.83 m | 0 deg | none |
| U-turn, 14 m road | 1.09 m | 0 deg | none |
| Slalom, 18 m gaps, 40 km/h | 1.30 m | 3 deg | none |
| Street 5.5 m wide, two corners | 0.58 m | 0 deg | none |
| Right-angle junction | 0.38 m | 12 deg | none |
| Wet corner, 28 m, 45 km/h | 2.48 m | 2 deg | none |
| Gravel circle, 20 m, 30 km/h | 2.00 m | 5 deg | none |

U-turn with the button simply held: 10.5 m of road in 4.8 s. Seven more cars drive the U-turn, slalom, street and junction; the Trekker, the tall off-roader, clips one slalom cone.

Turning radius against what wheelbase and wheel angle predict: sprint 4.1 m (3.9), kaze 3.3 m (3.0), trekker 4.1 m (3.8), rallyx 4.1 m (3.9), g440 4.6 m (4.4), vajras 4.1 m (3.9), nomad 4.7 m (4.4), raiden 4.5 m (4.2), driftspec 2.5 m (2.1), blackbuck 4.6 m (4.3), rhino 4.7 m (4.5), talwar 4.3 m (4.0), rudra 4.2 m (3.9), megha 4.3 m (4.0), indra 4.4 m (4.1).

Crash lane: a post and an angled wall at 20, 40, 60, 80 and 100 km/h. Never pierced, never thrown, always able to reverse away.

## Before (columns are eight cars)

```
id              sprint        kaze        g440       nomad     trekker   driftspec      talwar       indra
uturn              7.7         6.3         8.8         8.8         7.8           5         8.2         8.4
resp50             142         150         158         158         133         142         158         158
over50               6           8           7           5           9           5           2           1
g50               0.94        0.94        0.87        0.92        0.81        1.01        1.14        1.25
slip50             0.9         0.2         0.1         0.7           0         3.9           1         1.5
resp100             92         108         100          92          83         167         108         108
over100             64          47          60          73          87          10          40          29
g100               0.9        1.02        0.85        0.83        0.73        1.94        1.24        1.46
slip100            2.5         4.1         4.1         2.7         2.9        17.5         2.4         2.2
lane140          0.2m yaw44 slip6.4 left4.2       0.3m yaw43 slip6.3 left5.4       0.2m yaw38 slip5.4 left4.4       0.2m yaw39 slip5.5 left3.9       0.8m yaw44 slip6.9 left6.1      2.3m yaw51 slip9.4 left17.6       1.8m yaw42 slip5.0 left2.7       3.2m yaw41 slip4.1 left1.4
lane220                                   -                                -       1.8m yaw44 slip8.3 left6.9       1.8m yaw47 slip9.1 left7.3                                -     0.7m yaw63 slip15.7 left24.9       1.0m yaw52 slip8.7 left6.3       2.9m yaw52 slip6.8 left3.0
stop          39/49/48    37/47/47    39/52/50    37/49/42    41/54/41    36/47/47    28/37/40    25/33/39
revDelay          0.15        0.23        0.27        0.12        0.13        0.25        0.16        0.06
revTop              56          54          52          63          52          69          81         150
powerOut     2deg 0.3s  11deg 0.7s  12deg 0.8s   3deg 0.3s   2deg 0.3s  30deg 1.6s  10deg 0.5s   3deg 0.2s
powerWet     3deg 0.3s  22deg 1.4s  21deg 1.4s   5deg 0.4s   3deg 0.3s  30deg 2.5s  22deg 1.1s   4deg 0.2s
catch       30deg 1.8s  28deg 1.8s  23deg 1.8s  26deg 1.8s  26deg 1.9s  32deg 1.8s  34deg 1.4s  38deg 1.4s
```

## After

Measured with the same script as "Before". An earlier copy of this report used a different version of the script here and showed `resp` about 33 ms too low.

```
id              sprint        kaze        g440       nomad     trekker   driftspec      talwar       indra
uturn              7.9         6.4           9         9.1           8         4.9         8.5         8.7
resp50             150         158         167         158         142         150         158         167
over50               3           5           5           3           4           4           1           1
g50               0.96        0.95        0.89        0.94        0.85        1.01        1.16        1.28
slip50               1         0.1         0.2         0.9           0         2.8         1.2         1.6
resp100            100         108         117         117         100         108         117         117
over100             20          25          25          16          20          20          16           9
g100              0.99        1.01        0.95        1.01        0.91         1.2        1.27        1.46
slip100            2.8         3.4         3.5         3.1         3.3         7.2         2.4         1.9
lane140          1.9m yaw23 slip2.3 left0.9       1.8m yaw26 slip2.7 left1.3       1.4m yaw25 slip2.5 left1.5       1.8m yaw22 slip2.2 left0.9       1.4m yaw24 slip2.7 left1.4       1.5m yaw33 slip3.7 left2.9       2.8m yaw27 slip2.3 left0.7       3.3m yaw28 slip2.0 left0.4
lane220                                   -                                -       1.4m yaw24 slip3.0 left1.4       1.7m yaw21 slip2.5 left1.0                                -       1.3m yaw35 slip4.3 left3.3       3.3m yaw26 slip2.8 left0.6       4.4m yaw27 slip2.5 left0.3
stop          39/49/48    37/47/47    39/51/50    37/49/42    41/54/41    36/47/47    28/37/39    25/33/37
revDelay          0.57        0.56        0.57        0.52        0.54        0.57        0.51        0.47
revTop              30          30          30          30          30          30          30          30
powerOut     2deg 0.3s   7deg 0.6s   8deg 0.6s   2deg 0.3s   2deg 0.4s  25deg 1.5s   7deg 0.5s   2deg 0.3s
powerWet     2deg 0.3s  14deg 0.9s  14deg 1.0s   4deg 0.4s   3deg 0.3s  25deg 2.3s  12deg 0.8s   3deg 0.3s
catch       30deg 1.3s  28deg 1.6s  23deg 1.7s  25deg 1.3s  26deg 1.5s  32deg 1.8s  34deg 1.2s  38deg 1.1s
```

uturn: width in metres. resp: ms to 63% of the turn rate at that speed. over: yaw overshoot, %. g: cornering. lane: sideways travel, peak yaw rate, peak slip and heading left over after a quick left-right. stop: 100 to 0 in metres, dry/wet/gravel. revDelay: seconds held before reversing. revTop: km/h. powerOut, powerWet: full throttle in a corner, worst slide and time to recover. catch: handbrake slide and time to recover.

## Tests (`tests/handling.test.ts`)

Parking nose first and backwards between two cars with on/off buttons, U-turn, slalom, right angle, lane change, emergency stop dry and wet, wet corner, gravel, reversing, and the same presses at 30, 45, 60, 90 and 144 fps. After five seconds the car ends within 3.2 m, because a press can only land on the next frame.

On gravel, cars with off-road tyres hold about as well as a road car on wet tarmac. That is deliberate.

## Collisions, before and after

Same script on both versions, real map objects, 20 to 120 km/h, straight, offset and angled hits. "Before" is the build that was live.

| Object | Before: deepest overlap, driven through | After |
|---|---|---|
| Lamp post | 0.27 m, 16 of 54 | 0, none |
| Traffic signal | 0.49 m, 18 of 54 | 0, none |
| Billboard leg | 1.00 m, 36 of 54 | 0, none |
| Gantry leg | 1.04 m, 36 of 54 | 0, none |
| Fuel pump | 1.26 m, 30 of 45 | 0.06 m, none |
| Water tower leg | 0, none | 0.05 m, none |
| Vegetable cart | 1.56 m, 27 of 54 | 0, none |
| City pavement | wheels sink 0.36 m | 0 (708 places) |
| Body corner in the ground, off road | up to 2.33 m | up to 1.09 m, for a moment, landing on a steep slope |

Nearby objects are gathered every 4 m, so no step looks at the whole map. Shapes used for collisions are separate from the drawn models; a test compares the two for every kind of object.

Limits: a guard rail hit from its outer side could only be tested on an artificial road, because the map has no flat ground behind one. Trees, rocks and walls behave as before.
