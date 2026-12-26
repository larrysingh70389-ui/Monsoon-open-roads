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

```
id              sprint        kaze        g440       nomad     trekker   driftspec      talwar       indra
uturn              7.9         6.4           9         9.1           8         4.9         8.5         8.7
resp50             117         133         142         133         100         133         133         133
over50               3           5           4           2           7           3           1           1
g50               0.96        0.95        0.89        0.94        0.83        1.01        1.16        1.28
slip50               1         0.1         0.2         0.9         0.1         2.9         1.2         1.6
resp100             67          75          83          75          67          83          83          83
over100             20          26          26          19          22          20          18          11
g100              0.99        1.01        0.95        0.98        0.92        1.21        1.28        1.46
slip100            2.8         3.3         3.6           3         3.4         7.4         2.4         1.9
lane140          1.8m yaw24 slip2.2 left0.7       1.8m yaw26 slip2.6 left1.1       1.5m yaw25 slip2.5 left1.2       1.8m yaw23 slip2.2 left0.8       1.4m yaw25 slip2.6 left1.2       1.6m yaw33 slip3.4 left2.3       2.8m yaw27 slip2.3 left0.4       3.4m yaw29 slip2.0 left0.1
lane220                                   -                                -       1.1m yaw25 slip2.9 left1.5       1.6m yaw22 slip2.5 left1.0                                -       0.6m yaw36 slip4.3 left3.6       3.3m yaw27 slip2.8 left0.6       4.6m yaw29 slip2.7 left0.2
stop          39/49/48    37/47/47    39/51/50    37/49/42    41/54/41    36/47/47    28/37/39    25/33/37
revDelay          0.57        0.56        0.57        0.52        0.54        0.57        0.51        0.47
revTop              30          30          30          30          30          30          30          30
powerOut     2deg 0.2s   7deg 0.5s   8deg 0.6s   2deg 0.3s   2deg 0.3s  26deg 1.5s   7deg 0.4s   2deg 0.2s
powerWet     2deg 0.2s  14deg 0.9s  14deg 1.0s   4deg 0.3s   3deg 0.3s  25deg 2.3s  12deg 0.7s   3deg 0.2s
catch       33deg 1.3s  31deg 1.6s  25deg 1.7s  28deg 1.3s  29deg 1.5s  34deg 1.8s  37deg 1.2s  41deg 1.1s
```

uturn: width in metres. resp: ms to 63% of the turn rate at that speed. over: yaw overshoot, %. g: cornering. lane: sideways travel, peak yaw rate, peak slip and heading left over after a quick left-right. stop: 100 to 0 in metres, dry/wet/gravel. revDelay: seconds held before reversing. revTop: km/h. powerOut, powerWet: full throttle in a corner, worst slide and time to recover. catch: handbrake slide and time to recover.

## Tests (`tests/handling.test.ts`)

Parking nose first and backwards between two cars with on/off buttons, U-turn, slalom, right angle, lane change, emergency stop dry and wet, wet corner, gravel, reversing, and the same presses at 30, 45, 60, 90 and 144 fps. After five seconds the car ends within 3.2 m, because a press can only land on the next frame.

On gravel, cars with off-road tyres hold about as well as a road car on wet tarmac. That is deliberate.
