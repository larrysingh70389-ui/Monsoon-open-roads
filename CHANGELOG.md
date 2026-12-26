# Changelog

## 1.2.0

Graphics and sound. Saves, cars, races, regions, controls and handling are unchanged.

Graphics
- Paint with metallic flake, lacquer reflections of the live sky, and road film when wet. Tinted glass with rain on it. Moulded lamp lenses.
- Roads: worn markings, patches, dusty edges, surface grain, rippling puddles, lamps streaking across wet tarmac.
- Ground, rock, sand and paddy detail, light through leaves, new foliage, building weathering and lit rooms, city glow at night.
- Sky with lit clouds, high cirrus, moon, stars and sunset band. Haze that glows towards the sun and thickens in valleys. Cloud shadows.
- Headlight shafts in rain, fog and dark; reversing lamps; splashes, sparks, better smoke and spray.
- Sea with depth colour, foam and whitecaps; waterfalls.
- Contact shading (ambient occlusion), optional from Medium, on when Ultra is chosen by hand.
- Chase camera settles over bumps and landings. Follows the Camera shake setting.

Sound
- Every car has its own synthesised engine: firing order, exhaust pipes, induction, overrun, and turbo, supercharger, electric motor, gear whine or exhaust crackle where the car has them.
- Separate front and rear tyre squeal, locked wheels, gravel, sand, wet road, scraping, suspension thumps, layered crashes.
- Rain on road and roof, distance-delayed thunder, forest and mountain wind, sea, waterfalls, city, passing traffic, birds, crickets and frogs, placed left and right.
- Tunnel reverberation. Muffled world from the cockpit.
- New World volume in Settings > Audio.

Performance
- Very low and Low cost about the same as 1.1.0. Medium and High cost 13 to 19% more to draw. Heavy effects need a deliberate choice.
- Sky is drawn last, so hidden sky costs nothing. Fewer sound layers on low presets and battery saver.

Tests
- 8 more unit tests; new preset, sound and long-drive suites.

## 1.1.0

Release preparation. Saves from 1.0.0 load unchanged.

Fixed
- The loading and error screens had no size until the game file arrived, so a slow or failed download showed a blank page.
- Tilt steering was not restarted after a reload and left the player without steering.
- Every quality change leaked textures and materials.
- Chunks beyond a reduced view distance were never replaced.

Added
- Automatic quality: resolution, detail level, then a steady 30 fps; remembered per device. Battery saver.
- Tilt falls back to the orientation event, and explains why when it cannot work.
- Thumb can slide between pedals. Android Back pauses. The screen stays on while driving.
- Error screens for repeated faults, lost graphics and limited chips. Warning when Chrome draws without the graphics chip.
- package-lock.json, single-file build, hashed asset addresses, 27 more unit tests, compatibility and workload suites.

Faster
- Detailed trees only near the car. Chunks built in small slices. Menus capped at 30 fps, paused screens at about 1.

## 1.0.0

First complete version: five regions, fifteen cars, twenty events, three championships, garage, weather, day and night, touch, tilt, gamepad and keyboard controls.

Bugs found by testing before release:
- Road height stepped between segments and launched cars on slopes.
- Parapet contact reacted to neighbouring road segments and dragged on cars.
- Rivals braking on the grid slipped into reverse.
- A fall-through-the-world check fired inside deep tunnels.
- Flyover piers stood in the street below.
