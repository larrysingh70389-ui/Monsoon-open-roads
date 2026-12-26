# Changelog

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
