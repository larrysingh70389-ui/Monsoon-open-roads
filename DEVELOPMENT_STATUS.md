# Development status

## Done

| Milestone | State |
|---|---|
| 0 Foundation | Repo, TypeScript, esbuild, tests, Pages workflow |
| 1 First playable | Done |
| 2 Vehicle engine | Raycast suspension, combined-slip tyres, torque curves, auto and manual gearbox, FWD/RWD/AWD, limited-slip diff, ABS, TC, ESC, aero |
| 3 Environment | 7.2 km square, 68 km of road, Ghats, coast, tunnels, bridges, waterfalls, streamed 256 m chunks with 3 terrain detail levels |
| 4 Gameplay | 18 races and 2 meets, 3 championships, checkpoints, AI rivals, traffic with signals, speed traps |
| 5 World systems | 7 weather types, wet grip and wet roads, continuous day and night, water, synthesised ambience |
| 6 Garage | Buying, selling, 8 upgrades x 3 stages, tuning, paint, wheels, spoilers, kits, decals; versioned saves with backup |
| 7 Expansion | All five regions, all fifteen cars |
| 8 Polish | Automatic quality, battery saver, failure screens |
| 9 Deployment | Live on GitHub Pages from the single-file build |
| 10 Graphics and sound (1.2.0) | Materials, sky, water, particles, contact shading; 15 engine voices, world sound, tunnels |
| 11 Collisions, missions, minimap (1.2.0) | Box collisions, solid pavements and street furniture; missions; redrawn minimap with directions |
| 12 Proving ground, graphics gaps (1.2.0) | Steering traced end to end; 16 missions; far-tree pictures, hill occlusion, baked sky shading, tyre tracks, motion blur |

## Different from the brief, and why

- **Rapier is not used.** The registry was unreachable while building, and the car controller, collisions and terrain queries are custom anyway. All rigid-body behaviour lives in `src/physics/VehiclePhysics.ts`.
- **esbuild instead of Vite**, for the same reason. Same job: bundle, minify, dev server.
- **Three.js is vendored** in `vendor/three` (r188 from its GitHub repository) and typed loosely.
- **World is 7.2 km across, not 12 to 20.** The generator scales; the road graph is what needs authoring.

## Not done

- Screen-space reflections (wet roads reflect the sky and nearby lamps, not buildings or cars), occlusion by buildings, GPU texture compression (textures are generated, not downloaded).
- Pedestrians, damage model. Parking missions mark their bays on roads; there are no separate car parks.
- Turning between menu items with a gamepad moves focus only; pressing A relies on the browser.
- Tilt steering needs a page that allows motion sensors: it is tested over https with emulated sensors, and does not work inside a Claude artifact.

## Not tested

Nothing here has been measured on a physical phone. Missions were completed by a scripted driver using on/off steering, not by a person, so their difficulty is a guess. Frame rate on real Android GPUs, and how the sound comes across on a phone speaker, are unknown. See `TESTING.md`.
