# Monsoon: Open Roads

An open-world racing game that runs in a phone browser. Fifteen original cars, a 7 km fictional Indian region, races, garage, weather, day and night. Three.js, TypeScript, no server, no audio or image files: everything is generated in code.

## Play

Open the site in Chrome, tap **Start driving**, hold the phone sideways. If auto-rotate is locked the game turns itself.

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Steer | Left pad, wheel or tilt | A D or arrows | Left stick |
| Go / brake, reverse | Right pedals | W S or arrows | RT / LT |
| Handbrake | Round button | Space | A |
| Gears (manual) | Up / down buttons | E / Q | RB / LB |
| Nitro (optional) | Bolt | Shift | X |
| Camera, reset, map, pause | Icons, round map | C, R, M, Esc | Y, R-stick, Back, Start |

Settings > Controls moves and resizes every button. Settings > Graphics has five quality levels and a performance readout.

## Put it on GitHub Pages from a phone

1. Create an empty public repository on github.com.
2. In Claude, connect GitHub, then ask Claude to push this project to that repository.
3. On GitHub open Settings > Pages and set Source to **GitHub Actions**.
4. The workflow tests, builds and deploys on every push to `main`. The address appears in the Actions run.

## Develop

```
npm install
npm run dev          # http://localhost:5173
npm run build        # writes dist/
npm run typecheck
npm test             # physics, AI, economy, saves, world
npm run test:browser # 18-step phone acceptance test (needs Playwright and a build)
```

## Where things are

- `src/vehicles/VehicleDatabase.ts`: every car is one record. Add a record, get a car.
- `src/world/RoadGenerator.ts`: the road graph. Terrain, bridges, tunnels, traffic, routes and the map all follow from it.
- `src/racing/EventDatabase.ts`: events, championships, speed traps, landmarks.
- `src/physics/`: suspension, tyres, drivetrain. Fixed 120 Hz step for the player, 60 Hz for rivals.
- `src/core/Game.ts`: ties the systems together.

## Licences

Three.js is MIT (`vendor/three/LICENSE`). Teko and Hind are by Indian Type Foundry under the SIL Open Font License. Car brands, places and artwork are original and fictional.
