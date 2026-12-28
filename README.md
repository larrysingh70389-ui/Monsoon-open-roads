# Monsoon: Open Roads

An open-world racing game that runs in a phone browser. Fifteen original cars, a 7 km fictional Indian region, races, missions, garage, weather, day and night. Three.js, TypeScript, no server, no audio or image files: everything is generated in code.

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

## Publish it from an Android phone

**Step-by-step guide: [README-ANDROID.md](README-ANDROID.md).** Short version below.

### Quick way: one file, no build

1. In Chrome sign in to github.com, tap **+ > New repository**. Name it `monsoon-open-roads`, choose **Public**, tick **Add a README**, create it.
2. In the repository tap **Add file > Upload files** and choose the `index.html` made by `npm run build:single`. If the button is hidden, use Chrome menu > Desktop site. Tap **Commit changes**.
3. **Settings > Pages**. Source: **Deploy from a branch**. Branch: **main**, folder **/ (root)**. Save.
4. After a minute or two the same page shows the address: `https://YOUR-NAME.github.io/monsoon-open-roads/`.

To update, upload a new `index.html` over the old one.

### Full way: the source, tested and deployed on every push

1. Create an **empty** public repository.
2. Connect GitHub to Claude and ask Claude to push this project to it.
3. **Settings > Pages**, Source: **GitHub Actions**.
4. Open the **Actions** tab. When "Test, build and deploy" is green, the deploy step shows the address.

All asset paths are relative, so any repository name works.

## Develop

```
npm ci
npm run dev           # http://localhost:5173
npm run build         # dist/
npm run build:single  # dist-single/index.html, everything in one file
npm run typecheck
npm test              # 146 tests without a browser
npx playwright install chromium   # once, for the browser tests
npm run test:browser  # 18-step acceptance run on an emulated phone
npm run test:steering # one real touch followed from finger to yaw
npm run test:occlusion # hiding things behind hills never changes the picture
npm run build:track   # dist-track/: the proving ground, for tuning on a phone
npm run test:layout   # nothing overlaps on seven screen sizes; a whole mission
npm run test:compat   # https, sub-path, tilt, touch, failure screens
npm run test:perf     # draw calls, triangles, script time, memory
npm run test:presets  # every graphics preset in six conditions
npm run test:audio    # sound, volumes, mute, tunnel reverb
npm run bench         # the game's own work per frame in nine situations
npm run test:long     # an hour of driving in accelerated time, memory watched
```

## Where things are

- `src/vehicles/VehicleDatabase.ts`: every car is one record. Add a record, get a car.
- `src/world/RoadGenerator.ts`: the road graph. Terrain, bridges, tunnels, traffic, routes and the map all follow from it.
- `src/racing/EventDatabase.ts`: events, championships, speed traps, landmarks.
- `src/missions/MissionDatabase.ts`: every mission is one record.
- `src/physics/`: suspension, tyres, drivetrain, collisions. Fixed 120 Hz step for the player, 60 Hz for rivals.
- `src/core/QualityGovernor.ts`: automatic graphics quality.
- `src/audio/EngineSynth.ts`: engine sound synthesis. `AudioManager.ts` mixes it with everything else.
- `src/core/Game.ts`: ties the systems together.

## Licences

Three.js is MIT (`vendor/three/LICENSE`). Teko and Hind are by Indian Type Foundry under the SIL Open Font License (`public/fonts/OFL.txt`). Car brands, places and artwork are original and fictional.
