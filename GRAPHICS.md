# Graphics implementation report, 1.2.0

One renderer, one set of materials, one quality system. Every texture is generated in code at start-up; the game downloads no pictures. Judged from screenshots in desktop Chrome; **not seen on a phone screen.**

| Technique | State | Where and how |
|---|---|---|
| Procedural noise | Done | One tiling 256 px texture with three scales plus speckle, shared by ground, roads, clouds, water, paint and rain. Same seed, same world |
| Displacement | Partly | Terrain is real geometry from a height function, down to an 8 m grid. Loose surfaces shake the wheels. Road and sand meshes are not displaced, only shaded |
| Normal mapping | Done, in shaders | Surface grain on asphalt, dirt, sand and paint flakes, computed from noise in world space, so no tangents are needed. From Medium up; coarser on Medium. Building walls have no relief |
| Roughness | Done | Markings, wet film and puddles, glass, five paint finishes. Rain changes one shared number, not the materials |
| Soft shadows | Done | Filtered shadow map locked to its own grid so edges do not crawl. 1024 px on Medium, 2048 above, none on Low |
| Environment lighting | Done | The live sky is filtered into a reflection map (PMREM), about once a minute. No HDRI files |
| Subsurface scattering | Approximated | Leaves glow when the sun is behind them |
| Particles | Done | 360 pooled puffs plus sparks, splashes and rain. Tyre smoke, dust and spray per surface |
| Volumetric fog | Approximated | Height and distance fog that thickens in valleys and glows towards the sun; light shafts from headlamps. Not ray-marched |
| Motion blur | **New** | Settings > Graphics, Off, Subtle or Full. High and Ultra only, off at first. Starts at 70 km/h, streaks the edges, leaves road and car sharp |
| Sand | Lightweight | Drag, grip, dust by speed and **new: pressed tracks in sand, gravel, dirt and grass**. The ground itself is not dug out |
| ACES tone mapping | Done | One ACES-based curve with a gentle colour grade, applied once |
| Frustum culling | Done | Per chunk and object |
| Occlusion culling | **New** | Chunks wholly behind hills are not drawn. Works on hills, not buildings |
| Batching | Done | Each chunk's buildings, props and barriers are one mesh; trees, grass, cones and traffic are instanced |
| Level of detail | Done | Three terrain grids, two tree models, fewer props with distance |
| Billboard impostors | **New** | Beyond about 500 m every tree is one upright picture drawn from its own model |
| Light baking | **New, partly** | How much sky each patch of ground sees is stored per vertex: valleys and cuttings are darker. Sun, lamps and weather stay live because the time of day moves |
| Object pooling | Done | Particles, tyre marks, halos, detailed trees, traffic |
| Mesh quantisation | Partly | Normals, colours, blend weights and layers are 8 bit, indices 16 bit. Positions stay 32 bit. Nothing is downloaded, so there is nothing to decode |
| Trim sheets | Equivalent | One 16-layer texture array serves all buildings, bridges, barriers and signs with one material |
| Tree shaking | Checked | 926 KB bundled. The proving ground is confirmed absent from the normal build |
| Procedural generation | Done | Terrain, trees, roadside and buildings from fixed seeds, kept clear of roads |

## What the new parts save

Draw calls and thousands of triangles, same spot, before and after.

| Place | Low | Medium | High |
|---|---|---|---|
| Ghat road | 121, 91k to 115, 83k | 201, 159k to 189, 141k | 228, 207k to 214, 187k |
| Ghat road, lower | 103, 106k to 86, 85k | 159, 150k to 128, 112k | 211, 201k to 157, 148k |
| Expressway tunnel | 145, 139k to 91, 120k | 203, 196k to 109, 152k | 259, 258k to 160, 201k |
| City | 90, 88k to 91, 88k | 131, 118k to 132, 117k | 165, 129k to 161, 120k |
| Plains | 102, 76k to 97, 73k | 154, 99k to 146, 89k | 192, 119k to 178, 102k |

`npm run test:occlusion` draws 134 places and 59 frames at 250 km/h with and without occlusion and compares every pixel: open-air pictures are identical. Averaged over the whole map the saving is about 5%, because most roads are in the open. Inside tunnels up to 98 of 81,480 pixels differ, where slivers of outside show through joints in the lining. Those joints were there before.

## Presets

| | Very low | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Shadows | none | none | 1024 | 2048 | 2048 |
| Surface grain | no | no | basic | full | full |
| Draw distance, chunks | 3 | 4 | 5 | 6 | 8 |
| Trees near / density | 40 m, 55% | 60 m, 80% | 85 m, all | 120 m, all | 170 m, all |
| Motion blur | no | no | no | optional | optional |
| Bloom, contact shading | no | no | optional | optional | on when chosen by hand |

Auto moves between them slowly, gives up resolution first, and remembers what failed.
