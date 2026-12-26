# Testing report, 2026-12-26

All of this ran on a cloud Linux machine with software rendering. **No physical phone or real GPU was used**, so frame rate, heat, touch feel, sound balance and vibration still need checking on a device.

## Automated, no screen (`npm test`)

28 tests pass: tyre curve, surface and rain grip, ride height of all 15 cars, 0-100 km/h, top speed, braking distance dry and wet, steering direction and lateral g, handbrake, weight transfer, step-size independence, gear ratios, parapets and tunnels, level curve, rewards, buying and selling, upgrades, save migration, backup recovery, tampered save codes, settings limits, event routes, road continuity, nothing solid on roads, rivals finishing nine routes unaided, a six-car grid.

Measured: 0-100 km/h from 2.6 s (Megha) to 8.0 s (Trekker). 100-0 km/h in 33 m dry and 42 m wet (Raiden GT).

## Browser acceptance (`npm run test:browser`)

Headless Chrome, 844 x 390, emulated touch. The race is driven by a script on the player's own touch inputs in accelerated time.

```
ok 1 - open the page and load the main menu (3.8s)
ok 2 - start the game with a tap (2.2s)
ok 3 - the world and the car are there (0.1s)
ok 4 - hold Go: the car accelerates (1.9s)
ok 5 - steer with a second finger while still on the throttle (0.6s)
ok 6 - brake and handbrake (1.5s)
ok 7 - switch through all five cameras (6.6s)
ok 8 - pick a race on the map and line up (2.4s)
# {"gates":6,"s":82.76666666666453,"phase":"done","place":6,"total":6}
ok 9 - drive every checkpoint and finish (bot on the player controls, simulated time) (0.8s)
ok 10 - results screen pays credits and XP (2.2s)
ok 11 - return to the road and open the garage (3.0s)
ok 12 - buy a second car and switch to it (2.2s)
ok 13 - fit an upgrade and repaint (4.4s)
ok 14 - reload the page: progress is still there (1.8s)
ok 15 - Continue puts the saved car back on a road (2.4s)
ok 16 - settings change and persist; layout editor refuses overlaps (11.0s)
ok 17 - hiding the tab pauses; losing WebGL recovers (3.3s)
ok 18 - portrait: the stage turns itself and touch still lands (1.4s)
# 18 steps passed, no console errors
```

## Soak

Eleven events run back to back through the full game loop, covering every type: all finished, no page errors, geometry and texture counts stayed level.

## Check on your phone

1. Frame rate: Settings > Graphics > Performance readout. Try each quality level.
2. Steering feel at speed with buttons, wheel and tilt.
3. Engine, rain and music balance on the speaker and on headphones.
4. Drift targets: they were set by calculation, not by a person playing.
