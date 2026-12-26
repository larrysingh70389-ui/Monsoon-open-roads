# Performance comparison, 1.2.0, 2026-12-27

**Everything here ran in desktop Chrome on a cloud machine without a graphics chip. No Android phone was measured.** Milliseconds are for comparing versions on the same machine. Real frame rate, heat and battery are unknown.

## What was wrong

| Cause | Evidence | Fix |
|---|---|---|
| The frame limiter could not hit 60 on 75, 90 or 144 Hz screens. The quality governor read that as a slow phone and cut detail, resolution and the target, and the result was saved | Simulated infinitely fast phone: 25 to 30 fps after a minute on those screens, 60 on 60 and 120 Hz | `FramePacer` measures the screen and picks a rate it can show evenly; the governor aims at that rate |
| After any slow spell the 30 fps target was permanent | Reading and test | Tries the higher rate again once steady, waiting longer after each failure |
| World building: oversized steps, and unchanged ground rebuilt | Worst step 9.2 ms on a fast desktop CPU; on one road 408 of 825 rebuilt chunks already had the right ground | Trees and tunnel openings built in slices, ground and road handed on between detail levels, chunks ahead first, one arrival a frame, time budget follows the frame |
| Antialiasing is fixed when the game starts, so dropping quality never got its cost back | Picture at Medium: 238 ms with, 107 ms without | Automatic quality uses 15% more resolution instead below High |
| Reflection map rebuilt about 3 times a minute | Counted | About once a minute |
| Rival cars drawn at their last physics step, not between steps | Reading | Interpolated like the player's car |
| Thunder before the sound had started threw an error (introduced in the first 1.2.0) | Found by this benchmark | Fixed |

Physics was not a cause: 0.05 to 0.2 ms a frame on the slowed CPU.

## Frame pacing, simulated phones

Even = spread between frames under 0.5 ms.

| Screen | Before, unlimited phone | After, unlimited phone |
|---|---|---|
| 60 Hz | 60 fps | 60 fps, even |
| 75 Hz | 25 fps, lowest detail, 55% resolution | 75 fps, even, full quality |
| 90 Hz | 30 fps, Low detail | 90 fps, even, full quality; 45 if the phone cannot hold it |
| 120 Hz | 60 fps | 60 fps, even |
| 144 Hz | 29 fps, Low detail | 72 fps, even, full quality |

## The game's own work per frame

Nine situations, about 7,300 frames each. CPU slowed 4 times, nothing rasterised. Three rounds, versions taking turns so that machine noise falls on all of them; median of the rounds. Milliseconds.

| Preset | Version | Mean | Mean, range over rounds | Mean of 99th percentiles | Worst frame | Frames over 16.7 | Worst world-building stall | Physics |
|---|---|---|---|---|---|---|---|---|
| Very low | 1.1.0 | 2.1 | 1.9 to 2.3 | 7.3 | 21.0 | 4 | 16.9 | 0.05 |
| Very low | 1.2.0, live build | 2.3 | 2.0 to 2.4 | 6.7 | 15.5 | 0 | 10.4 | 0.06 |
| Very low | **1.2.0, this build** | 2.4 | 2.1 to 3.0 | 7.0 | 15.3 | 0 | 8.7 | 0.07 |
| Low | 1.1.0 | 2.9 | 2.4 to 3.5 | 9.1 | 29.1 | 6 | 17.5 | 0.07 |
| Low | 1.2.0, live build | 2.8 | 2.4 to 3.7 | 7.5 | 13.6 | 0 | 9.4 | 0.06 |
| Low | **1.2.0, this build** | 3.0 | 2.8 to 3.6 | 8.0 | 16.4 | 0 | 9.0 | 0.09 |
| Medium | 1.1.0 | 4.7 | 4.1 to 5.3 | 12.2 | 39.2 | 27 | 18.0 | 0.08 |
| Medium | 1.2.0, live build | 4.8 | 4.0 to 5.7 | 11.5 | 21.7 | 11 | 8.9 | 0.09 |
| Medium | **1.2.0, this build** | 5.3 | 4.8 to 6.4 | 12.1 | 25.8 | 12 | 9.0 | 0.10 |

What this shows: long frames and stalls are clearly fewer than in 1.1.0. Average work is not lower: it is level or slightly higher, and the difference is smaller than the spread between rounds. This build costs about the same as the live one. Collisions add about 0.01 to 0.03 ms a frame.

FPS and 1% low are not given, because a machine without a graphics chip cannot produce honest ones. The in-game readout shows both on a phone (Settings > Graphics > Performance readout).

## Cost of drawing the picture (software rendering, ms, dry / rain)

Measured for the previous build. This one changes no 3D drawing; the only new shapes in the world are mission markers and parked cars.

| Preset | 1.1.0 | 1.2.0 first | Now |
|---|---|---|---|
| Medium, chosen by hand | 200-238 / 210-220 | 231-246 / 245-248 | 231-232 / 246-247 |
| Medium, chosen by Auto | same as above | same as above | **121 / 135** |
| High | 345-388 / 360-371 | 412-414 / 433-447 | 408-409 / 434-435 |

High and Ultra still cost more to draw than 1.1.0: that is the new graphics.

## Memory

60 simulated minutes at Low, this build: no growth, second half against first +0.0 MB.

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

## Full tables, third round

Very low, 1.1.0, round 3:
```
level 0, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.4    1.3    4.7    6.4     0     0   0.03    1.0   0.01    5.9   0.9   3.7      0%     64     72     53           51          0
empty road           1.6    1.3    7.7    9.4     0     0   0.06    1.1   0.09    5.0   8.3   3.8      1%     67     78     56           51          0
city                 1.6    1.4    6.8    9.7     0     0   0.04    1.1   0.08    5.6   7.8   3.2      1%     79     96     64           66          0
dense scenery        2.3    2.2    7.1   10.2     0     0   0.06    1.8   0.03    7.5   5.8   6.2      0%     86     88     62           49          0
rain                 1.9    2.0    5.2   10.0     0     0   0.04    1.4   0.05    5.0   8.2   3.5      1%     75     74     69           49          0
night rain, city     2.0    2.0    3.3    6.0     0     0   0.06    1.4   0.01    3.2   0.8   3.9      0%     76     94     57           50          0
heavy traffic        2.2    2.1    8.2   11.5     0     0   0.04    1.5   0.11    8.8   6.2   3.2      2%     86    105     79           79          0
250 km/h             1.9    1.6    9.5   16.1     0     0   0.03    1.2   0.21    4.2  14.9   5.4      3%     79     83     68           91          0
250 km/h later       2.0    1.7    9.2   17.9     1     0   0.03    1.4   0.21    5.4  14.7   3.4      3%     79     83     69           87          0
```

Very low, 1.2.0, live build, round 3:
```
level 0, CPU slowed 4x, /tmp/ver/v1.2.0-live/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.8    1.7    5.1    7.6     0     0   0.03    1.2   0.01    7.6   0.8   3.8      0%     65     71     54           51          0
empty road           1.6    1.4    5.9   11.8     0     0   0.05    1.2   0.09    6.7   6.6   3.2      2%     68     78     56           50          0
city                 1.7    1.7    6.9   10.5     0     0   0.04    1.2   0.10    8.9   6.4   3.8      0%     80     97     64           67          0
dense scenery        2.3    2.3    5.4   10.5     0     0   0.07    1.7   0.04    6.8   5.8   5.2      0%     86     88     63           54          0
rain                 2.7    2.7    6.2    9.9     0     0   0.08    2.0   0.07    6.5   5.7   4.2      0%     78     75     70           50          0
night rain, city     1.7    1.8    3.4    5.7     0     0   0.05    1.2   0.01    3.9   0.9   3.6      0%     77     97     57           52          0
heavy traffic        1.7    1.7    7.1   10.4     0     0   0.04    1.3   0.08    4.8   6.2   3.4      0%     88    107     79           69          0
250 km/h             1.8    1.7    7.4   10.7     0     0   0.04    1.3   0.21    5.5   8.5   5.1      6%     80     84     69           85          0
250 km/h later       2.3    1.9    8.1   16.4     0     0   0.04    1.7   0.24    7.0  10.8   4.5      6%     81     84     69           83          0
```

Very low, 1.2.0, this build, round 3:
```
level 0, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.9    1.8    5.2   15.3     0     0   0.06    1.3   0.01    7.5   1.0   7.8      0%     65     71     54           58          0
empty road           1.8    1.6    5.8   11.9     0     0   0.05    1.2   0.10    5.2   6.8   3.9      2%     68     78     56           53          0
city                 1.9    1.8    6.1   10.4     0     0   0.05    1.3   0.07    6.2   6.4   7.1      0%     80     97     64           65          0
dense scenery        2.2    2.2    5.6    8.3     0     0   0.06    1.6   0.04    5.8   5.5   3.9      0%     88     85     62           58          0
rain                 1.8    1.7    4.6    8.1     0     0   0.05    1.3   0.06    4.8   6.0   3.3      0%     78     75     70           53          0
night rain, city     2.9    2.8    6.1   10.4     0     0   0.14    2.1   0.01    5.9   0.9   4.9      0%     77     93     57           50          0
heavy traffic        1.8    1.7    7.3    9.1     0     0   0.04    1.3   0.08    4.3   6.0   3.3      0%     87    112     79           70          0
250 km/h             2.1    1.8    8.0   11.5     0     0   0.05    1.4   0.22    5.7   8.7   4.5      7%     80     84     68           91          0
250 km/h later       2.1    1.9    7.6   10.1     0     0   0.05    1.4   0.21    5.5   7.9   4.9      6%     81     83     69           90          0
```

Low, 1.1.0, round 3:
```
level 1, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.7    1.7    5.4    8.2     0     0   0.05    1.2   0.00    7.1   0.9   4.2      0%     85     95     89           62          0
empty road           2.4    2.2    9.4   10.5     0     0   0.05    1.8   0.13    6.9   8.6   2.2      2%     94    117     90           58          0
city                 4.0    3.8   11.2   14.1     0     0   0.12    3.0   0.17    8.0   9.1   4.3      3%    107    108    102           79          0
dense scenery        2.1    2.1    5.2   10.0     0     0   0.05    1.6   0.04    5.1   6.1   5.1      0%    110    124    101           54          0
rain                 2.7    2.6    8.2   12.4     0     0   0.08    2.1   0.07    7.9   6.0   3.7      1%    101    105    108           55          0
night rain, city     2.9    2.8    5.9    7.8     0     0   0.10    2.1   0.01    6.1   0.8   4.4      0%     98    103     93           54          0
heavy traffic        4.9    4.6   12.6   16.4     0     0   0.09    3.6   0.22   10.9   8.7   4.9      3%    113    127    123           85          0
250 km/h             3.1    2.7   11.9   22.3     2     0   0.06    2.2   0.31    6.0  17.3   3.5      4%    110    124    108          104          0
250 km/h later       3.4    3.0   13.0   31.9     2     0   0.06    2.5   0.32    8.7  17.5   4.7      4%    111    123    108           99          0
```

Low, 1.2.0, live build, round 3:
```
level 1, CPU slowed 4x, /tmp/ver/v1.2.0-live/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           3.0    2.7    8.7   14.4     0     0   0.14    2.2   0.01   12.7   1.0   8.1      0%     85     96     89           61          0
empty road           3.4    2.7    9.7   13.8     0     0   0.13    2.4   0.16    9.3   6.1   5.7      4%     94    118     90           57          0
city                 3.2    3.0    8.5   12.9     0     0   0.08    2.4   0.08    7.8   8.8   6.5      0%    109    108    102           70          0
dense scenery        3.1    2.9    7.2    9.7     0     0   0.08    2.4   0.06    7.4   5.7   4.8      0%    112    133    101           57          0
rain                 3.1    3.0    7.7   10.1     0     0   0.07    2.3   0.08    8.1   5.9   4.3      0%    113    114    108           56          0
night rain, city     3.4    3.2    7.5   12.1     0     0   0.11    2.5   0.01   10.7   0.9   4.7      0%    101    103     93           54          0
heavy traffic        5.2    5.0   13.0   15.5     0     0   0.08    4.0   0.14    9.1   9.6   5.2      0%    117    122    123           74          0
250 km/h             5.3    4.6   12.9   16.1     0     0   0.10    4.0   0.43   10.8   7.5   7.3     17%    111    125    107           94          0
250 km/h later       4.0    3.4   11.9   17.8     1     0   0.06    3.0   0.38    9.1  10.5   6.5     16%    112    125    109           90          0
```

Low, 1.2.0, this build, round 3:
```
level 1, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           3.5    2.8   10.9   17.8     1     0   0.17    2.6   0.01   15.3   0.9   9.3      0%     85     96     89           72          0
empty road           2.7    2.5    6.8   10.3     0     0   0.07    2.0   0.12    5.7   6.2   5.5      4%     94    118     90           60          0
city                 3.1    2.9    8.7   11.1     0     0   0.08    2.3   0.08   10.4   6.9   4.8      0%    109    106    102           76          0
dense scenery        3.3    3.2    7.3   17.9     1     0   0.12    2.5   0.05   17.7   5.9   5.2      0%    114    132    100           63          0
rain                 4.5    4.1   12.1   15.3     0     0   0.14    3.3   0.08   11.0   5.6   7.7      0%    112    118    107           69          0
night rain, city     3.4    3.3    6.5   15.1     0     0   0.14    2.5   0.01   10.5   1.0   5.4      0%    102    103     93           54          0
heavy traffic        3.4    3.2    8.6   13.3     0     0   0.07    2.5   0.09    7.9   7.4   4.7      0%    117    126    123           76          0
250 km/h             3.9    3.4   10.4   16.7     1     0   0.09    2.8   0.37    8.6   9.1   4.0     16%    111    125    107           97          0
250 km/h later       4.6    3.9   12.1   16.2     0     0   0.10    3.4   0.40   12.1  10.0   5.3     15%    112    126    107           94          0
```

Medium, 1.1.0, round 3:
```
level 2, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           4.3    3.6   12.2   35.3     1     1   0.06    3.6   0.01   31.8   1.0   4.7      0%    140    170    131           76          0
empty road           4.1    3.7   14.4   18.8     3     0   0.10    3.1   0.14    8.8  10.9   4.3      2%    155    197    132           64          0
city                 5.2    4.4   13.2   24.2     4     0   0.09    4.1   0.12   18.6   6.7   6.8      2%    150    159    148          100          0
dense scenery        6.9    5.4   17.6   21.5    11     0   0.14    5.8   0.09   15.4   7.1   4.9      1%    168    222    158           75          0
rain                 6.5    5.4   20.2   25.5    14     0   0.13    5.4   0.11   21.0   7.6   7.0      2%    163    178    155           73          0
night rain, city     5.0    4.9   12.0   15.7     0     0   0.11    4.0   0.01   13.3   0.9   6.6      0%    145    161    137           67          0
heavy traffic        4.1    4.1   10.8   13.8     0     0   0.06    3.2   0.14    7.9   7.7   3.6      2%    160    207    175          108          0
250 km/h             5.4    4.7   16.8   24.7    11     0   0.07    4.3   0.35   12.4  15.5   5.1      5%    170    218    156          121          0
250 km/h later       5.9    5.3   13.8   26.7     4     0   0.07    4.7   0.36   11.3  19.1   7.4      5%    171    218    155          118          0
```

Medium, 1.2.0, live build, round 3:
```
level 2, CPU slowed 4x, /tmp/ver/v1.2.0-live/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           4.6    3.9   10.2   17.4     1     0   0.07    3.9   0.01   14.4   0.9   4.9      0%    141    170    131           74          0
empty road           3.5    3.4   10.2   12.3     0     0   0.06    2.9   0.15   11.1   6.5   4.3      7%    155    197    132           62          0
city                 4.4    4.3   10.1   12.7     0     0   0.06    3.6   0.08    9.0   7.3   3.8      0%    157    165    148           80          0
dense scenery        4.9    4.7   11.8   14.9     0     0   0.10    4.1   0.06   12.4   6.9   6.6      0%    171    239    156           75          0
rain                 5.9    5.6   11.5   16.3     0     0   0.10    4.9   0.13   13.8   8.3   3.7      0%    172    200    155           74          0
night rain, city     6.4    5.6   14.6   23.0     1     0   0.17    5.2   0.01   20.3   1.0   5.7      0%    148    161    137           64          0
heavy traffic        4.8    4.7   10.9   13.7     0     0   0.07    3.8   0.09   10.8   7.5   3.4      0%    169    213    175           85          0
250 km/h             4.4    4.2   10.2   14.5     0     0   0.06    3.5   0.35    9.4   7.4   3.9     18%    170    225    155          111          0
250 km/h later       6.1    5.4   18.0   22.2    14     0   0.08    4.9   0.42   18.9  10.8   8.0     18%    171    221    155          111          0
```

Medium, 1.2.0, this build, round 3:
```
level 2, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           5.6    4.0   11.2   25.8     1     0   0.11    4.6   0.01   23.7   0.9   8.4      0%    141    170    131           84          0
empty road           3.1    3.0    7.8   11.5     0     0   0.06    2.5   0.13    6.0   7.4   4.6      6%    155    197    132           64          0
city                 4.4    4.0    9.8   13.6     0     0   0.08    3.4   0.08    7.3   7.2   4.2      0%    157    166    148           79          0
dense scenery        5.4    5.1   10.5   15.1     0     0   0.09    4.4   0.06   10.6   6.3   5.6      0%    172    237    157           84          0
rain                 6.2    5.3   12.3   16.0     0     0   0.13    5.1   0.12   14.5   7.2   4.2      0%    173    201    155           77          0
night rain, city     4.5    4.4    8.1    8.7     0     0   0.15    3.5   0.01    7.7   0.9   4.3      0%    148    144    137           68          0
heavy traffic        5.5    4.7   14.0   16.4     0     0   0.09    4.4   0.09   12.4   6.4   5.8      0%    167    206    175          100          0
250 km/h             5.5    5.2   12.5   17.5     1     0   0.08    4.3   0.41    9.5   9.0   6.0     18%    170    217    155          119          0
250 km/h later       6.4    5.8   15.0   22.7     7     0   0.09    5.0   0.42   18.2  11.1   4.4     18%    171    225    156          115          0
```
