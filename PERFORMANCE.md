# Performance benchmark, 1.2.0 (performance and handling release), 2026-12-26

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

Nine situations, about 7,300 frames, median of three runs, CPU slowed 4 times, nothing rasterised (`npm run bench`). FPS and 1% low are not given, because a machine without a graphics chip cannot produce honest ones; the in-game readout shows both on a phone.

| Preset | Version | Mean | Mean of 99th percentiles | Worst | Frames over 16.7 ms | Worst world-building stall |
|---|---|---|---|---|---|---|
| Very low | 1.1.0 | 2.5 | 9.2 | 28.8 | 10 | 24.4 |
| | 1.2.0 first | 2.5 | 8.4 | 26.8 | 7 | 19.6 |
| | **now** | 2.4 | 6.9 | 13.2 | **0** | 8.9 |
| Low | 1.1.0 | 3.2 | 11.2 | 28.0 | 17 | 19.6 |
| | 1.2.0 first | 3.3 | 10.5 | 26.2 | 9 | 20.2 |
| | **now** | 3.1 | 8.4 | 15.5 | **0** | 8.1 |
| Medium | 1.1.0 | 5.2 | 13.5 | 57.6 | 29 | 21.4 |
| | 1.2.0 first | 5.6 | 14.3 | 42.3 | 44 | 22.5 |
| | **now** | 5.2 | 12.0 | 29.9 | **9** | 10.6 |

## Cost of drawing the picture (software rendering, ms, dry / rain)

| Preset | 1.1.0 | 1.2.0 first | Now |
|---|---|---|---|
| Medium, chosen by hand | 200-238 / 210-220 | 231-246 / 245-248 | 231-232 / 246-247 |
| Medium, chosen by Auto | same as above | same as above | **121 / 135** |
| High | 345-388 / 360-371 | 412-414 / 433-447 | 408-409 / 434-435 |

High and Ultra still cost more to draw than 1.1.0: that is the new graphics.

## Memory

120 simulated minutes: second half against first +0.4 MB.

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

## Full tables

Low, 1.1.0:
```
level 1, CPU slowed 4x
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           2.9    2.7   10.6   20.5     1     0   0.07    2.0   0.01   20.2   1.7   5.9      0%     85     95     89           61          0
empty road           2.8    2.3   13.5   21.3     2     0   0.11    1.9   0.16    8.9  13.0   4.5      2%     94    116     90           58          0
city                 3.0    2.7   10.6   12.6     0     0   0.06    2.1   0.16    8.3   8.3   3.9      2%    108    108    102           80          0
dense scenery        3.1    2.9    9.9   17.3     1     0   0.11    2.4   0.06   11.2   8.4   6.6      1%    109    127    101           54          0
rain                 3.3    3.0   12.5   23.4     4     0   0.10    2.6   0.13   18.9   7.7   5.3      1%    101    104    109           55          0
night rain, city     2.9    2.9    6.1   10.4     0     0   0.10    2.0   0.01    7.6   0.9   4.5      0%     99    105     93           57          0
heavy traffic        3.1    2.8    9.8   13.1     0     0   0.05    2.2   0.14    8.0   7.6   5.8      2%    114    121    123           85          0
250 km/h             3.7    3.2   14.1   28.0     4     0   0.06    2.7   0.39    9.3  19.4   5.9      5%    110    123    109          106          0
250 km/h later       3.9    3.3   13.7   25.3     5     0   0.07    2.8   0.38    8.8  19.6   3.4      5%    110    123    107           97          0
```
Low, 1.2.0 first release:
```
level 1, CPU slowed 4x
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           3.2    3.0    9.4   14.0     0     0   0.08    2.3   0.01   11.8   1.0   7.0      0%     85     96     89           66          0
empty road           2.8    2.5   11.0   19.5     1     0   0.07    2.0   0.15   13.0  10.2   4.5      2%     94    117     90           60          0
city                 2.8    2.6   10.8   13.3     0     0   0.05    2.0   0.11    7.1   7.8   6.3      2%    108    108    102           82          0
dense scenery        3.1    2.9    9.0   12.6     0     0   0.08    2.4   0.06    7.6   6.8   5.3      1%    111    126    100           55          0
rain                 4.1    4.0   11.2   14.6     0     0   0.11    3.1   0.10    7.8   7.2   5.4      1%    104    105    109           60          0
night rain, city     3.2    3.1    5.8    7.9     0     0   0.07    2.4   0.01    6.9   0.8   4.7      0%    102    105     93           49          0
heavy traffic        3.3    3.1   10.4   12.4     0     0   0.06    2.3   0.15    6.8   7.9   3.5      2%    115    129    123           87          0
250 km/h             4.0    3.3   15.6   26.2     6     0   0.07    2.8   0.45   10.5  20.2   6.4      6%    111    122    107          105          0
250 km/h later       3.1    2.7   11.7   20.8     2     0   0.06    2.3   0.30   10.3  15.1   5.9      4%    111    125    108          102          0
```
Low, now:
```
level 1, CPU slowed 4x
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           3.1    2.9    9.6   10.0     0     0   0.07    2.3   0.01    9.9   1.2   4.2      0%     85     96     89           62          0
empty road           2.7    2.5    9.0   11.5     0     0   0.07    2.1   0.15    8.6   6.9   4.4      4%     94    118     90           57          0
city                 3.0    2.9    8.1   10.0     0     0   0.07    2.2   0.08    7.4   6.7   4.3      0%    109    108    102           70          0
dense scenery        2.9    2.9    6.9   12.1     0     0   0.07    2.1   0.05   11.6   5.5   3.8      0%    112    135    100           56          0
rain                 3.0    2.9    7.2    9.8     0     0   0.07    2.3   0.10    6.9   6.3   6.1      0%    113    116    108           56          0
night rain, city     2.9    2.9    5.4    6.9     0     0   0.09    2.2   0.01    6.1   0.7   3.8      0%    101    103     93           54          0
heavy traffic        3.7    3.5   10.3   11.9     0     0   0.07    2.8   0.10   10.0   6.3   4.5      0%    117    129    123           70          0
250 km/h             3.4    3.0   10.0   15.5     0     0   0.06    2.5   0.34    8.8   8.1   3.4     15%    112    126    107           95          0
250 km/h later       3.3    3.0    9.1   12.9     0     0   0.06    2.4   0.31    7.0   7.9   5.0     15%    112    125    108           90          0
```
Medium, now:
```
level 2, CPU slowed 4x
situation            avg   p50   p99    max  >16ms >33ms  physics render stream  worst: render/stream/rest  streaming  draws  tris(k) objects  garbage KB/frame  new shaders
stationary           4.8    4.2   10.9   15.8     0     0   0.05    4.1   0.01   15.6   0.9   4.4      0%    141    170    131           77          0
empty road           4.3    3.8   11.2   18.7     1     0   0.10    3.5   0.21   14.7   9.9   3.8      8%    155    197    132           58          0
city                 4.7    4.5   10.8   14.6     0     0   0.08    3.7   0.08   14.0   7.5  12.2      0%    157    165    148           77          0
dense scenery        5.2    4.9   10.4   18.8     1     0   0.11    4.4   0.07   14.0   6.1   4.8      0%    171    239    157           74          0
rain                 5.9    5.7   13.8   19.7     2     0   0.10    4.9   0.12   17.8   7.0   5.2      0%    172    202    155           78          0
night rain, city     4.7    4.5   11.1   14.2     0     0   0.11    3.7   0.01   12.3   0.9   4.5      0%    148    154    137           64          0
heavy traffic        5.5    5.1   12.9   19.2     1     0   0.06    4.3   0.11    9.8   7.0   4.2      0%    169    207    175           83          0
250 km/h             5.7    5.2   12.3   15.7     0     0   0.08    4.3   0.46   14.6   7.5   4.7     19%    170    222    155          109          0
250 km/h later       5.6    4.8   15.0   29.9     4     0   0.07    4.5   0.42   16.4  10.6   6.2     18%    172    220    156          111          0
```
