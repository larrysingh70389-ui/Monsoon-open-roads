# Known limitations, 1.2.0

**Not tested on a real phone.** All results are from desktop Chrome emulating a phone, or from simulation, on a machine with no graphics chip. Unknown until someone plays it: frame rate, heat, battery, touch feel, sound on a phone speaker, how hard the missions are.

- Average script work per frame is about the same as 1.1.0. What improved is stalls and long frames, frame pacing on 75, 90 and 144 Hz screens, and automatic quality.
- Motion blur is off by default and needs High or Ultra.
- Occlusion culling works for hills, not buildings.
- Fog is not ray-marched; sand is not dug out; roads are not displaced. See `GRAPHICS.md`.
- A car landing on a steep slope can dip into the ground for a moment (worst seen 1.09 m).
- Thin strips of outside can show at the foot of tunnel walls.
- No visible damage and no damage readout. Delivery missions show the state of the cargo.
- Parking bays are marked on roads and the runway; there are no separate car parks. No pedestrians.
- Tilt steering needs an https page and does not work inside a Claude artifact.
