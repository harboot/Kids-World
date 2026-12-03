# CORE performance baseline

This record covers Phases 2–4 for the ten registered areas. Task 1 established the regression and headless browser baseline for release `a8005d6b1b99`. Task 2 audited the integrations and fixed the courtyard frustum bounds in release `d403769f6c55`. Use the [CORE performance standards](core-performance.md) for implementation requirements. [Task 1 fixes](https://github.com/harboot/Kids-World/pull/228) · [Task 1 PWA test fix](https://github.com/harboot/Kids-World/pull/229) · [Task 2 audit fix](https://github.com/harboot/Kids-World/pull/230)

## Integration by area

Phase 2 gates eligible cosmetic poses. Movement, collision, mission timers and interactions keep their area-specific update paths. Phase 3 uses native frustum culling for spatial chunks and compact batches. Optional object distance cutoffs are registered only in Flower Garden and Waterfall Valley and are bypassed by alternate cameras. Phase 4 indexes conservative bounds and retains the existing narrow phase and live fallback.

| Group and area ID | Phase 2 · Animation | Phase 3 · Rendering | Phase 4 · Collision and exceptions |
| --- | --- | --- | --- |
| A · Princess Gallery (`princess-gallery`) | Per-visitor cosmetic pose gates. Strolls accumulate traveled distance and elapsed time between gait updates. Exhibit choreography keeps its own timing. | Spatially bucketed architecture, room-local batches and portal occlusion for enclosed exhibits. Facades and apertures remain visible, with conservative treatment of roof openings and protruding content. | Static scenery and stationary occupants share the player grid with dynamic visitors and the stroller. Walkway and lift queries stay live. |
| A · Military Base (`military-base`) | Ambient soldier poses are gated after route updates. The sleeper and active mission gestures keep their authored timing. Binoculars and CCTV supply their viewing position. | Desert terrain and opaque scenery are chunked or bucketed. Moving instance batches refit their bounds after pose changes. Transparent shadows keep their existing batching. | Static solids and moving tank, jeep and helicopter footprints share the player grid. Vehicle driving and hangar traversal keep their own collision logic. |
| A · Arendelle Village (`arendelle-village`) | Villager pose gates leave route progression and avoidance active. Seated passengers and puppet-show reactions keep their authored animation. | Terrain, cobblestones and fjord mountains are chunked. Distributed static instances are bucketed and articulated details stay joint-local. | Static solids use the player grid. Villagers use a separate dynamic grid for blocking. Their collision shapes never become walkable floors. |
| B · Waterfall Valley (`waterfall-valley`) | Ambient outdoor character poses are gated and get a fresh pose when shown again. Authored visibility and mission interactions keep their existing rules. | Terrain and caverns use complete-triangle chunks. Forest scenery uses spatial batches. Grass and undergrowth use 60- and 80-unit distance cutoffs respectively. | The player grid indexes two rail platforms. Separate circular queries index trees, rocks and mine obstacles, with a full scan for larger query radii. Train, lift, boat and wildlife checks stay live. |
| B · Snow Basin (`snow`) | Sven, Olaf and Kristoff use cosmetic gates with forced greeting and mission poses. | Terrain chunks preserve land and ice material groups and retain the existing height sampling. | Static scenery is indexed. Specialized colliders use live fallback, and terrain, slide and tower checks retain their existing paths. |
| B · Flower Garden (`garden`) | Cow and chicken cosmetic poses are gated while route movement, animal collision and greetings keep updating. | Terrain and distributed decoration are spatially partitioned. Only distant panorama lake ripples register a distance cutoff of 65 units. | Static solids and fixed pen-gate envelopes are indexed. The rotating leaf remains the live narrow phase, and animal collision remains separate. |
| B · Frozen Castle (`frozen-castle`) | Ambient NPCs and fountain droplets are gated. Royal choreography, bell salutes, freeze and thaw retain their authored handling. | Palace architecture is bucketed and the mountain range is chunked. The compact cliff stays in one mesh. | Palace solids are indexed. Stair and summit boundary checks stay live. |
| C · Kung Fu Hustle (`kung-fu-hustle`) | The window resident’s cosmetic poses are gated using world coordinates. Encounters, audio and other resident choreography retain their own timing. | Opaque masonry is bucketed where applicable. Sheared wing wall and stair batches use conservative bounds, with native frustum culling enabled. | Straight and sheared courtyard solids are indexed. Sheared footprints retain their exact narrow-phase tests, and stairs and elevated barriers keep their existing queries. |
| C · Wooden House (`wooden-house`) | Area-owned family and mission animation runs without CORE distance gates. | Compact architecture uses layer-aware instance batches. Moving doors and props retain independent transforms. | Ground-floor solids are indexed. Upstairs blockers, the moving door and cleaning interactions keep their height-aware checks. |
| C · Secret Apartment (`secret-apartment`) | Area-owned interactions, machinery and cinematics run without CORE distance gates. | Architecture is batched by zone and layer. Only the active zone is shown. | Each zone has its own solid and walkable grids. Solid queries use zone-local X coordinates, and the active walkable grid supplies the player candidates. Doors, elevator and treadmill motion retain their existing checks. |

The shared grid uses 8-unit XZ cells and accounts for player radius. It preserves candidate order. Collision counts in the overlay reflect the main player obstacle grid for the active visit. They omit separate queries such as Arendelle’s villager grid, Waterfall Valley’s circular indexes and Secret Apartment’s zone-solid grids.

## Verified headless measurements

Task 1 captured a startup `view=fps` sample at the authored spawn after selecting **Play**, before movement input. The local release was regenerated during the run to include updated area statistics. The profiles used headless Chromium with SwiftShader software rendering, a 960 × 540 desktop viewport and Playwright’s Pixel 5 emulation. Each paired value below is **desktop / emulated mobile**. The Kung Fu Hustle sample predates the Task 2 bounds fix.

| Area | Avg FPS | P95 frame interval (ms) | Rendered triangles | Draw calls | Scene triangles | Scene meshes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Princess Gallery | 0.9 / 0.6 | 1,100.0 / 1,699.9 | 1,061,610 / 538,948 | 2,638 / 1,065 | 1,566,642 / 1,566,642 | 3,774 / 3,774 |
| Military Base | 0.6 / 1.5 | 4,349.8 / 1,516.6 | 207,358 / 149,058 | 387 / 239 | 251,408 / 251,408 | 550 / 550 |
| Arendelle Village | 1.6 / 1.0 | 1,783.3 / 2,133.3 | 260,284 / 155,038 | 1,326 / 360 | 287,513 / 287,513 | 1,585 / 1,585 |
| Waterfall Valley | 0.8 / 1.3 | 2,183.3 / 2,016.5 | 143,459 / 95,505 | 441 / 284 | 212,868 / 210,564 | 653 / 635 |
| Snow Basin | 0.8 / 1.9 | 1,316.6 / 1,199.9 | 13,170 / 7,484 | 93 / 39 | 42,974 / 42,974 | 573 / 573 |
| Flower Garden | 2.3 / 2.3 | 1,166.6 / 733.3 | 95,428 / 88,916 | 235 / 140 | 127,137 / 127,137 | 497 / 497 |
| Frozen Castle | 2.1 / 2.2 | 816.6 / 816.7 | 70,328 / 58,798 | 720 / 574 | 137,196 / 137,196 | 1,496 / 1,496 |
| Kung Fu Hustle | 1.4 / 0.8 | 883.2 / 2,533.2 | 175,440 / 112,358 | 535 / 223 | 251,149 / 251,149 | 1,036 / 1,036 |
| Wooden House | 0.8 / 2.7 | 1,233.3 / 966.6 | 114,382 / 96,328 | 440 / 239 | 161,030 / 161,030 | 842 / 842 |
| Secret Apartment | 0.9 / 1.4 | 1,066.6 / 1,733.2 | 18,296 / 3,226 | 58 / 21 | 193,972 / 193,972 | 338 / 338 |

The following per-frame counters matched between profiles. All samples recorded three player collision queries and a camera far plane of 115. Princess Gallery’s separate room counter recorded 1 of 6 rooms and 202 meshes culled on desktop, and 2 of 6 rooms and 204 meshes culled in mobile emulation.

| Area | Distance batches culled / registered | Player colliders | Indexed static / dynamic | Candidates / full-scan baseline | Overlap tests |
| --- | ---: | ---: | ---: | ---: | ---: |
| Princess Gallery | 0 / 0 | 722 | 640 / 9 | 234 / 2,166 | 156 |
| Military Base | 0 / 0 | 284 | 273 / 11 | 12 / 852 | 8 |
| Arendelle Village | 0 / 0 | 175 | 175 / 0 | 0 / 525 | 0 |
| Waterfall Valley | 9 / 48 | 2 | 2 / 0 | 0 / 6 | 0 |
| Snow Basin | 0 / 0 | 117 | 99 / 0 | 60 / 351 | 38 |
| Flower Garden | 0 / 5 | 62 | 57 / 0 | 15 / 186 | 10 |
| Frozen Castle | 0 / 0 | 64 | 64 / 0 | 6 / 192 | 4 |
| Kung Fu Hustle | 0 / 0 | 136 | 136 / 0 | 9 / 408 | 6 |
| Wooden House | 0 / 0 | 27 | 27 / 0 | 6 / 81 | 4 |
| Secret Apartment | 0 / 0 | 0 | 0 / 0 | 0 / 0 | 0 |

These startup samples establish that the overlay and counters ran. Software-rendered frame times reflect the test environment and its load. The profiles used different viewports and detail settings, so the readings do not establish a performance improvement or a desktop-to-mobile comparison. Render counts can include multiple passes, scene snapshots include geometry outside the current view, and candidate counts measure broad-phase work rather than CPU time. A zero distance-batch count can coexist with active frustum culling. Secret Apartment’s spawn sample covers the basement, where the active walkable list is empty.

| Measurement | Status |
| --- | --- |
| Physical desktop and mobile FPS, P95, render and collision counters for all ten areas at matched viewpoints and gameplay states | Pending manual benchmark |
| Controlled before/after measurements for Phases 2–4 and post-fix browser measurements for the Kung Fu Hustle frustum correction | Pending manual benchmark |
| Physical-device visual quality, sustained play and mission or guided-camera walkthroughs beyond the automated smoke scenarios | Pending manual benchmark |

## Regression record

- **Task 1 full suite.** 501 passed, 0 failed, 0 skipped, including the mocked PHP backend tests. JavaScript syntax checks passed for 396 files and the inline statistics module. All ten area statistics records, PWA manifests and install icons passed validation. [Task 1 release workflow](https://github.com/harboot/Kids-World/actions/runs/46860296317)
- **Task 1 targeted verification.** All 28,242 indexed floor and movement probe pairs matched full scans. Animation checks covered cadence, hysteresis, forced updates and fail-open behavior. Object culling checks covered visibility restoration and alternate-camera bypass. Spatial checks included triangle, material and attribute preservation. All ten areas passed desktop and emulated-mobile smoke checks. Princess Gallery timed out on both initial browser passes and passed both isolated retries. [Task 1 regression changes](https://github.com/harboot/Kids-World/pull/228)
- **Task 2 focused rerun.** 24 passed, 0 failed, 0 skipped in the courtyard and final-area collision test files. Changed JavaScript syntax, area statistics and PWA manifest checks passed. Task 2 reused Task 1’s full suite and browser results. [Task 2 regression and release](https://github.com/harboot/Kids-World/pull/230) · [Deployment](https://github.com/harboot/Kids-World/actions/runs/46861952695)
- **Task 2 audit probes.** Inspected vertex containment in 2,632 instanced batches at load. The three misses were in Kung Fu Hustle, where all 68 audited batches passed after the fix and the new regression verified the player-camera frustum. Nine Princess Gallery visitor or stroller colliders and five Arendelle villagers crossed grid cells off-camera and returned on reset. The Military Base tank crossed cells and exited safely, helicopter collision disabled on takeoff and returned on reset, and both Flower Garden gates retained collision coverage through their swings. Exact triangle comparisons preserved 38,760 triangles in Arendelle Village and 648 in Frozen Castle. [Task 2 audit checks](https://github.com/harboot/Kids-World/pull/230)

## Career City tower redesign

Career City uses static collision grids for building shells and spatial instancing for their surfaces. Rooftop greenery, balcony pickets, and fine window dividers use the existing distance culling. The new tower models have no animation.

Matched single-frame samples in headless Chromium at 960 × 540 recorded the following scene render counts. The street view includes distance culling and the Drone View covers the full city. Physical-device frame timing remains pending.

| View | Rendered triangles, before / after | Draw calls, before / after |
| --- | ---: | ---: |
| East Street office entrance | 49,840 / 52,284 | 139 / 139 |
| Full city in Drone View | 113,952 / 115,692 | 410 / 408 |

## Career City emergency services

Service station interiors use the existing spatial scenery batches. Vehicles keep a local instance batch for their fixed shell, plus separate wheels, glass, lights, and ambulance doors. Staff and patients use baked vertex colors on the shared humanoid rigs. The suspect retains joint-local batches and the shared distance-gated gait. One pooled incident marker, one set of fire and water effects, and one set of actors serve all 15 authored scenarios.

The vehicle controller opts into the city grid for swept footprint candidates and retains its oriented-rectangle narrow phase. Parked and moving vehicles and visible incident actors update their collision bounds. The patient and suspect block vehicles and remain reachable on foot.

Headless Chromium samples at 960 × 540 used matched cameras before and after furnishing the stations. Physical-device frame timing remains pending.

| View | Rendered triangles, before / after | Draw calls, before / after |
| --- | ---: | ---: |
| Fire Station approach | 38,452 / 55,492 | 89 / 140 |
| Hospital treatment room | 26,256 / 38,698 | 77 / 82 |
| Police Station office | 27,874 / 36,518 | 66 / 71 |

The revised Fire Station uses the same spatial batches for the garage, crew house, and stairs. The cannon, the cab controls, and the checkpoint use bounded reusable geometry. Junction colliders query the existing grid and test the same sidewalk triangles used by the mesh. A complete perimeter lap with the fire engine passed through all four revised outside bends.

The connected firehouse retains spatial batching for its upper rooms and adds two parked apparatus with static collision. Five crew models use baked humanoid meshes and distance-gated head poses. Upper partitions, furnishings, and stair guards use height-aware walking tests, leaving the apparatus bays clear underneath. Batching the parked wheels and cab parts reduced the matched Chromium street view from 257 to 219 draw calls and the garage entrance view from 167 to 148, with unchanged triangle counts in those views.

## Manual gameplay and performance checklist

- [ ] Confirm the deployed release. Open `?area=<id>&view=fps` on a physical desktop and mobile device. Record the release, device, browser, viewport, graphics and reduced-motion settings, camera coordinates, facing and mission state.
- [ ] Warm up the scene and collect a full five-second overlay window per sample. Match the viewpoint, profile and game state across builds. Sample spawn, a long sightline, a downward view, a busy spot, and active movement or interaction. Record average FPS, P95, rendered triangles, draw calls, scene triangles and meshes, distance batches, and collision counters.
- [ ] Walk across positive and negative grid edges, corners, stairs, slopes and elevated floors. Check a moving obstacle, exit from a ride, then reset or travel between areas. Verify the expected floor, ceiling and blocked routes.
- [ ] Approach and leave gated actors, and check mission poses, reduced motion and reset. Compare player, drone and supported guided cameras for missing scenery, clipped chunks, silhouette changes, lighting or transparent artifacts. Include the Kung Fu Hustle side stairs near the edge of the player camera.
- [ ] Play the area missions and verify interaction prompts, progression, completion and replay. Record any gaps as `Pending manual benchmark` until the corresponding check or measurement is captured.
