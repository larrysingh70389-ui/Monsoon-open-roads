# Changelog

## 1.2.0

Four parts, newest first: steering proof, lessons and graphics; collisions, missions and minimap; performance and handling; graphics and sound. Cars, races, regions and saves carry over unchanged.

### Steering proof, lessons and graphics

- Proving ground for testing on a phone (`npm run build:track`), with live steering figures.
- The whole path from finger to yaw is traced and tested.
- Three new missions, 16 in all: Turning round, Looking over your shoulder, Cone garden. Finished missions stay open.
- Trees beyond 500 m are pictures drawn from their own models. Hills hide what is behind them: 26% fewer draw calls on a hill road, 46% in a tunnel, about 5% over the whole map (Medium; Low for the whole map).
- Valleys and cuttings are shaded by how much sky they see.
- Tyres leave tracks in sand, gravel, dirt and grass.
- Optional motion blur on High and Ultra.
- Readout also shows shapes, textures, particles, hidden chunks and loading time.
- New reports: `GRAPHICS.md`, `AUDIO.md`, `KNOWN_LIMITATIONS.md`.

### Collisions, missions and minimap

Collisions
- Cars no longer drive through billboard legs, gantries, fuel pumps, vegetable carts and bus stops, and no longer overlap lamp posts and traffic signals.
- City pavements are solid. Wheels used to sink 36 cm into them.
- Vehicles collide as boxes with their real length and width, not circles. Traffic that is hit rolls to a stop and stays out of walls.
- Car bodies no longer push deep into banks and slopes.
- If the car is wedged, the game says so, then puts it back on the road after six seconds.
- Traffic signals moved back from the kerb.

Missions
- 13 missions in four groups: Driving School, City, Parking, Delivery. Free roam is always open.
- Objective and rules before the start, marker in the world and on the map, step feedback, stars, credits and XP. Best stars are saved.

Minimap and screen
- Sharp roads, larger car arrow, zoom that follows speed, north mark, destination pin that stays on the rim, "Left in 110 m" directions.
- The speedometer and direction arrow move to free space. On small phones, or with large buttons, the steering buttons used to cover them.
- Large buttons with manual gears no longer overlap each other.

Sound
- Gear sounds follow the gearbox, up and down separately. Pressing the button in top gear no longer makes one.
- Brake pads, and the pulse of anti-lock brakes.

### Performance and handling

Fixed
- Phones with 75, 90 or 144 Hz screens were held to about 30 fps at low quality, however fast they were.
- One slow spell left the game at 30 fps for good.
- Engine braking pushed a reversing car faster, up to 150 km/h.
- Thunder before the sound had started threw an error (first 1.2.0 build).
- Rival cars moved in small steps.

Smoother
- World built in smaller slices, chunks ahead first, unchanged ground reused. Fewer reflection updates and allocations.
- Performance preset for weaker phones. Readout shows 1% low, render time, resolution and screen rate.
- A frame may simulate at most 71 ms; long pauses no longer count as driving or as a slow phone.

Handling
- Speed-sensitive steering, one smoothing stage, calmer at speed, slides easier to catch, a character per car.
- Brake holds the car before reversing; reverse limited to 30 km/h.
- Two larger, separate steering buttons.

See `PERFORMANCE.md` and `HANDLING.md`.

### Graphics and sound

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
- 34 more unit tests; new preset, sound, long-drive and benchmark suites.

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
