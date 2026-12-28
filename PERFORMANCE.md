# Performance comparison, 1.2.0, 2026-12-28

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

Nine situations: standing, empty road, city, dense trees, rain, night rain in the city, heavy traffic, and 250 km/h twice. About 7,300 frames each. CPU slowed 4 times, nothing rasterised. Three rounds, the two versions taking turns; median of the rounds. Milliseconds.

| Preset | Version | Mean | Mean, range over rounds | Mean of 99th percentiles | Worst frame | Frames over 16.7 | Worst world-building stall | Physics | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| Very low | 1.1.0 | 1.6 | 1.6 to 1.8 | 6.5 | 20.5 | 2 | 16.7 | 0.04 | 77 | 87k |
| Very low | **1.2.0** | 2.0 | 1.9 to 2.2 | 6.3 | 11.6 | 0 | 9.3 | 0.06 | 76 | 87k |
| Low | 1.1.0 | 2.0 | 1.9 to 2.1 | 7.4 | 20.6 | 1 | 17.5 | 0.04 | 103 | 114k |
| Low | **1.2.0** | 2.6 | 2.5 to 3.0 | 7.1 | 14.3 | 0 | 9.6 | 0.07 | 99 | 102k |
| Medium | 1.1.0 | 3.6 | 3.6 to 3.8 | 9.9 | 35.7 | 5 | 16.4 | 0.06 | 158 | 192k |
| Medium | **1.2.0** | 4.1 | 4.0 to 4.4 | 9.9 | 24.6 | 9 | 8.1 | 0.09 | 149 | 154k |

**Better:** the worst frame and the worst world-building stall. Those are the stutters you feel. Fewer triangles and draw calls from Low up.

**Not better:** average work is 0.4 to 0.6 ms higher, and Medium had 9 frames over 16.7 ms against 5. That pays for solid collisions, the new HUD and map, richer materials and sound. It is spread thinly; profiling found no single cause.

FPS and 1% low are not given, because a machine without a graphics chip cannot produce honest ones. The in-game readout shows both on a phone (Settings > Graphics > Performance readout), with frame, physics and render time, resolution, draw calls, triangles, particles, shapes and textures in graphics memory, and loading time.

## Cost of drawing the picture (software rendering, ms, dry / rain)

Measured for the earlier 1.2.0 builds. For this build see the `picture ms` lines in `TESTING.md`; motion blur is off unless chosen.

| Preset | 1.1.0 | 1.2.0 first | Now |
|---|---|---|---|
| Medium, chosen by hand | 200-238 / 210-220 | 231-246 / 245-248 | 231-232 / 246-247 |
| Medium, chosen by Auto | same as above | same as above | **121 / 135** |
| High | 345-388 / 360-371 | 412-414 / 433-447 | 408-409 / 434-435 |

High and Ultra still cost more to draw than 1.1.0: that is the new graphics.

## Memory

60 simulated minutes at Low: second half against first +0.4 MB, no steady growth.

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

## Full tables, third round

Very low, 1.1.0, round 3:
```
level 0, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.5    1.4    5.0    6.3     0     0   0.04    1.0   0.01    4.5   1.0   4.4      0%     64     72     53           50          0
empty road           1.4    1.3    8.6   17.2     1     0   0.05    1.1   0.09    5.1  12.6   3.1      1%     67     78     56           52          0
city                 1.9    1.8    7.2   11.0     0     0   0.04    1.3   0.09    7.2   7.2   3.0      1%     79     96     64           67          0
dense scenery        1.9    1.8    5.1    9.8     0     0   0.05    1.4   0.04    5.0   5.8   3.6      0%     86     89     62           50          0
rain                 1.7    1.6    6.8    9.6     0     0   0.05    1.2   0.06    4.9   5.7   4.2      1%     75     75     69           49          0
night rain, city     2.0    1.9    3.5    6.5     0     0   0.07    1.3   0.00    4.0   0.7   5.0      0%     77     96     57           50          0
heavy traffic        2.0    1.8    8.5   14.1     0     0   0.03    1.4   0.11    4.8   7.6   3.2      1%     87    106     79           75          0
250 km/h             1.7    1.4    9.0   18.0     1     0   0.03    1.1   0.21    5.3  15.1   4.1      3%     79     84     68           92          0
250 km/h later       1.7    1.4    8.6   18.7     1     0   0.04    1.2   0.20    5.0  15.8   3.7      2%     79     83     69           86          0
```

Very low, 1.2.0, round 3:
```
level 0, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.8    1.9    5.7   10.0     0     0   0.07    1.2   0.00    9.2   0.6   4.7      0%     65     71     54           57          0
empty road           2.1    1.9    6.7    8.2     0     0   0.06    1.4   0.11    5.6   6.1   5.1      2%     68     78     56           54          0
city                 2.2    2.1    7.7    9.5     0     0   0.07    1.5   0.08    4.5   6.3   5.0      0%     80    100     64           69          0
dense scenery        2.4    2.2    6.1    9.6     0     0   0.09    1.6   0.05    6.9   5.9   4.7      0%     83     85     63           56          0
rain                 1.9    1.9    5.3    8.4     0     0   0.05    1.3   0.07    3.6   5.5   3.3      0%     77     75     69           56          0
night rain, city     2.1    2.1    4.2    5.8     0     0   0.11    1.4   0.01    4.2   0.8   3.6      0%     76     96     57           58          0
heavy traffic        2.4    2.3    7.5   11.2     0     0   0.05    1.6   0.09    5.3   8.4   4.4      0%     88    111     79           72          0
250 km/h             2.1    1.9    7.6   11.9     0     0   0.05    1.3   0.23    5.2   9.3   4.9      7%     74     83     68           95          0
250 km/h later       2.5    2.2    8.9   11.4     0     0   0.06    1.6   0.25    8.4   6.8   5.2      6%     73     81     70           92          0
```

Low, 1.1.0, round 3:
```
level 1, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.7    1.6    6.3   16.7     0     0   0.03    1.2   0.00   16.0   0.8   4.8      0%     85     95     89           62          0
empty road           1.6    1.5    8.4   10.5     0     0   0.03    1.2   0.11    5.5   7.8   3.9      1%     94    117     90           57          0
city                 1.9    1.8    7.9    9.4     0     0   0.03    1.4   0.10    4.8   6.1   5.0      2%    108    108    102           80          0
dense scenery        1.9    1.9    4.9   11.9     0     0   0.05    1.5   0.03    5.2   7.8   5.1      0%    109    127    101           55          0
rain                 1.8    1.8    6.4   10.7     0     0   0.03    1.4   0.05    9.2   5.7   4.9      1%    101    107    108           56          0
night rain, city     2.2    2.3    4.2    7.4     0     0   0.06    1.7   0.01    4.4   1.0   3.3      0%     97    108     93           54          0
heavy traffic        2.1    2.0    8.2   10.1     0     0   0.04    1.5   0.11    4.2   6.0   4.4      2%    114    126    123           85          0
250 km/h             2.0    1.8    9.5   15.0     0     0   0.03    1.4   0.25    5.7  12.4   5.1      3%    111    125    107          103          0
250 km/h later       2.0    1.7    9.2   14.8     0     0   0.03    1.4   0.25    6.4  13.6   3.2      3%    111    123    108           99          0
```

Low, 1.2.0, round 3:
```
level 1, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           1.8    1.8    5.0   11.6     0     0   0.05    1.2   0.01    6.7   0.7   5.1      0%     82     84     89           69          0
empty road           3.1    2.7    9.3   13.3     0     0   0.09    2.2   0.17    6.4   6.7   4.8      5%     89     94     90           61          0
city                 2.2    2.1    7.2   10.7     0     0   0.06    1.5   0.06    5.6   6.2   7.3      0%    108    108    102           67          0
dense scenery        3.0    2.7    7.4   11.1     0     0   0.09    2.1   0.05    7.9   5.9   5.2      0%    105    107    101           68          0
rain                 2.5    2.4    6.1   11.8     0     0   0.08    1.9   0.08   10.3   6.3   4.2      0%    106     88    106           68          0
night rain, city     2.3    2.3    3.9    5.6     0     0   0.07    1.5   0.01    4.1   0.9   3.8      0%    101    108     93           59          0
heavy traffic        5.1    5.0   11.4   16.4     0     0   0.14    3.7   0.14    7.7   7.0   5.5      0%    117    129    123           77          0
250 km/h             4.2    4.2   10.8   19.5     1     0   0.13    2.9   0.39   12.6   9.5   6.0     16%     93    100    107          104          0
250 km/h later       3.1    2.9    9.0   13.8     0     0   0.06    2.1   0.29    7.1  10.0   5.7     15%     93    103    109           99          0
```

Medium, 1.1.0, round 3:
```
level 2, CPU slowed 4x, /tmp/ver/v1.1.0/dist
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           4.0    2.9    8.5   35.8     1     1   0.09    3.3   0.01   29.8   0.8   6.0      0%    140    170    131           73          0
empty road           2.6    2.5    9.2   13.1     0     0   0.05    2.1   0.10    6.2   8.6   3.6      1%    155    197    132           63          0
city                 3.7    3.6   10.0   11.5     0     0   0.06    3.0   0.10   10.3   6.5   3.8      2%    150    159    148          101          0
dense scenery        3.3    3.2    6.6   10.6     0     0   0.05    2.7   0.05    7.5   6.1   3.8      0%    169    226    157           73          0
rain                 5.1    4.4   11.5   13.6     0     0   0.09    4.2   0.10   11.6   7.3   3.3      1%    162    181    155           72          0
night rain, city     3.0    3.0    5.4    9.3     0     0   0.06    2.3   0.01    6.4   0.8   5.7      0%    143    153    137           67          0
heavy traffic        4.0    3.9   10.3   12.9     0     0   0.07    3.2   0.12    9.2   7.0   4.1      2%    160    211    175          101          0
250 km/h             3.5    3.2   11.9   16.5     0     0   0.05    2.8   0.28    7.7  12.4   6.3      4%    172    216    153          124          0
250 km/h later       4.1    3.5   15.6   22.0     4     0   0.05    3.3   0.29   18.4  16.4   4.6      4%    170    218    154          120          0
```

Medium, 1.2.0, round 3:
```
level 2, CPU slowed 4x, /tmp/ver/now
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           3.4    3.0    8.0   19.0     1     0   0.09    2.7   0.01   18.8   0.8   3.5      0%    133    128    131           87          0
empty road           3.3    3.0    9.1   13.0     0     0   0.07    2.6   0.14    6.8   8.6   3.4      6%    147    133    132           67          0
city                 3.2    3.2    7.4   10.3     0     0   0.05    2.4   0.07    5.7   6.3   4.9      0%    154    147    148           84          0
dense scenery        3.6    3.6    7.5   10.5     0     0   0.08    2.6   0.04    7.9   5.5   3.8      0%    154    180    158           83          0
rain                 6.2    5.7   13.3   21.7     3     0   0.11    5.1   0.11   20.3   7.3   4.0      0%    165    137    154           79          0
night rain, city     3.6    3.6    8.2   13.1     0     0   0.11    2.8   0.00    9.7   0.6   7.1      0%    148    159    137           69          0
heavy traffic        3.5    3.5    8.0   10.8     0     0   0.05    2.7   0.08    6.7   6.3   4.4      0%    169    195    175           93          0
250 km/h             7.0    4.4   19.5   24.6    61     0   0.14    5.5   0.43   16.3  10.8   8.3     21%    138    153    155          122          0
250 km/h later       4.8    4.4   10.7   15.0     0     0   0.08    3.6   0.32   11.4   9.8   6.7     18%    137    155    155          119          0
```
