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
| 9 Deployment | Workflow and single-file build written; no public address yet |

## Different from the brief, and why

- **Rapier is not used.** The registry was unreachable while building, and the car controller, collisions and terrain queries are custom anyway. All rigid-body behaviour lives in `src/physics/VehiclePhysics.ts`.
- **esbuild instead of Vite**, for the same reason. Same job: bundle, minify, dev server.
- **Three.js is vendored** in `vendor/three` (r188 from its GitHub repository) and typed loosely.
- **World is 7.2 km across, not 12 to 20.** The generator scales; the road graph is what needs authoring.

## Not done

- Ambient occlusion, screen-space reflections, motion blur, occlusion culling, GPU texture compression (textures are generated, not downloaded).
- Pedestrians, drivable car parks, damage model.
- Turning between menu items with a gamepad moves focus only; pressing A relies on the browser.
- Tilt steering needs a page that allows motion sensors: it is tested over https with emulated sensors, and does not work inside a Claude artifact.

## Not tested

Nothing here has run on a physical phone. Frame rate on real Android GPUs is unknown. See `TESTING.md`.
