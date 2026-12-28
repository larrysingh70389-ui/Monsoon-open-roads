# Audio implementation report, 1.2.0

Every sound is synthesised in the browser. There are no recordings and no audio files. Checked by measuring the output in desktop Chrome (`npm run test:audio`, 41 checks); **not heard on a phone speaker.**

## Engine

Each of the 15 cars has its own voice: cylinder count and firing order, exhaust pipes, induction, and turbo, supercharger or electric motor where the car has one. Two rev bands blend smoothly. Pitch follows real engine speed. Loudness and brightness follow throttle and load, so lifting off sounds different at the same revs.

## Gear changes

The reported fault was that downshifts could not be heard.

- The gearbox now counts every change and its direction. The sound listens to that, not to the button.
- Up: the engine is cut for a moment and the revs fall. Down: a throttle blip, and the revs rise. Selecting reverse makes a small click.
- Measured in the running game: accelerating, 2 changes and 2 sounds. Braking, 4 downshifts and 4 sounds. Pressing up in top gear, no sound.

## Everything else

| Sound | Follows |
|---|---|
| Brake pads, anti-lock pulse | Brake pressure and whether anti-lock is working |
| Squeal, front and rear separately | Slip of each tyre |
| Locked wheels | Wheels turning much slower than the road |
| Asphalt, wet asphalt, gravel, sand | What is under each wheel, and speed |
| Wind, rain on road and roof | Speed, weather, camera |
| Crashes, scraping, suspension | Closing speed, sliding speed, spring travel |
| City, forest, hills, sea, waterfalls, birds, passing cars | Place, time and distance, placed left and right |

## Cost

At most 18 loops at once, fewer on Low and in battery saver, and at most 48 short sounds. 400 gear changes fired at once peak at 49 and die away. No loops pile up during the long drive. The sound cache stays bounded after 60 car swaps.
