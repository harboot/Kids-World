# CORE performance baseline — independent scenes

Phase 6E baseline for the toddler-oriented Kids World. The previous exploration-map baseline is historical and does not describe the current runtime: [previous record](https://github.com/harboot/Kids-World/blob/2a330ef8bd4ceb7ed63896315716a7e772f7edd6/docs/performance-baseline.md).

## Recorded scene inventory

These counts are historical observations. See the all-scene CPU baseline below for current counts across all 13 registered scenes.

| Area | Scene | Total meshes | Visible meshes | Total triangles | Visible triangles | Unique mesh geometries | Unique mesh materials |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flower Garden | Rabbit Hill | 291 | 228 | 59,354 | 54,156 | 25 | 43 |
| Flower Garden | Windmill Meadow (3D) | 273 | 242 | 100,333 | 97,109 | 32 | 39 |

Visible counts exclude hidden ancestors but not camera frustum culling. Instanced triangle counts include instance multiplicity. These are scene graph measures, not renderer draw calls.

Phase 6C comparison: 289 → 248 total meshes (−14.2%), 47,176 → 45,638 total triangles (−3.3%); visible geometry remained at 216 meshes and 44,444 triangles.

## All-scene CPU baseline (December 2026)

Measured with `node scripts/benchmark-scenes.mjs` on Node v22.23.5 (Linux cloud VM, five cycles and 1,500 update samples per scene) after the shared-module refactor (scene kit, lighting, object inventory, lifecycle, terrain and instance batcher). This is a measurement only: no scene was optimized for it. Counts are the assembled scene before the object queue hides unplaced props. Timings vary between machines and Node versions, so compare only runs from the same environment. The older tables above used Node v24.22.3 and an earlier scene composition; Rabbit Hill and Windmill Meadow grew since then.

| Area | Scene | Total meshes | Visible meshes | Total triangles | Visible triangles | Geometries | Materials | Build median | Update median | Update P95 | Unload median |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Flower Garden | Rabbit Hill | 350 | 275 | 73,056 | 66,138 | 27 | 49 | 45.291 ms | 0.031 ms | 0.066 ms | 1.067 ms |
| Flower Garden | Duck Pond | 287 | 271 | 88,397 | 83,477 | 18 | 62 | 24.646 ms | 0.031 ms | 0.058 ms | 1.095 ms |
| Flower Garden | Windmill Meadow (3D) | 370 | 337 | 112,879 | 109,563 | 34 | 52 | 25.728 ms | 0.085 ms | 0.112 ms | 0.948 ms |
| Flower Garden | Little Farm | 354 | 323 | 70,772 | 66,872 | 25 | 49 | 11.636 ms | 0.083 ms | 0.131 ms | 0.764 ms |
| Flower Garden | Vegetable Garden | 408 | 250 | 119,404 | 59,398 | 48 | 76 | 25.587 ms | 0.066 ms | 0.105 ms | 1.083 ms |
| Home Decor | Cozy Living Room | 444 | 408 | 27,046 | 26,562 | 57 | 142 | 7.711 ms | 0.022 ms | 0.058 ms | 1.414 ms |
| Home Decor | Cozy Bedroom | 335 | 274 | 25,540 | 20,448 | 43 | 114 | 7.798 ms | 0.017 ms | 0.030 ms | 1.253 ms |
| Home Decor | Cozy Kitchen | 540 | 420 | 34,429 | 31,716 | 102 | 215 | 10.649 ms | 0.017 ms | 0.038 ms | 2.008 ms |
| Home Decor | Storage Bathroom | 475 | 394 | 28,338 | 24,730 | 76 | 177 | 8.989 ms | 0.015 ms | 0.030 ms | 1.681 ms |
| Wardrobe Concert | Aria Wardrobe | 626 | 595 | 64,290 | 63,958 | 231 | 94 | 36.371 ms | 0.004 ms | 0.010 ms | 1.198 ms |
| Wardrobe Concert | Nova Wardrobe | 623 | 592 | 65,400 | 65,068 | 242 | 92 | 26.603 ms | 0.002 ms | 0.003 ms | 1.051 ms |
| Wardrobe Concert | Luma Wardrobe | 608 | 577 | 62,202 | 61,870 | 228 | 92 | 23.380 ms | 0.001 ms | 0.002 ms | 0.976 ms |
| Wardrobe Concert | Concert Stage | 463 | 282 | 39,836 | 26,830 | 96 | 138 | 14.199 ms | 0.011 ms | 0.015 ms | 1.437 ms |

Observations for later work: Vegetable Garden has the largest hidden share (158 of 408 meshes, about 60,000 hidden triangles) and the most geometries among the flower-garden scenes. Wardrobe scenes carry 580 to 630 meshes and over 225 unique geometries each, though their update cost is negligible. Windmill Meadow has the highest triangle count (109,563 visible) and update median (0.085 ms, tied with Little Farm). No update P95 exceeds 0.14 ms, far below a 16.7 ms frame budget, so CPU updates are not the bottleneck. These numbers are scene-graph CPU measures with no WebGL draw calls or FPS; use the browser protocol below for those.

## Reproducible CPU benchmark

Run `node scripts/benchmark-scenes.mjs`. The script loads each scene individually for five cycles, warms up 60 updates, measures 300 updates per cycle at a simulated 60 Hz step, then unloads. Report median build/unload and median/P95 update times. Local Node v24.22.3 observation:

| Scene | Build median | Update median | Update P95 | Unload median | Samples |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rabbit Hill | 32.227 ms | 0.013 ms | 0.041 ms | 0.883 ms | 1,500 |
| Windmill Meadow (3D) | 77.558 ms | 0.071 ms | 0.170 ms | 1.262 ms | 1,500 |

These historical Node timings cover CPU updates at a simulated timestep. Use the browser run below for rendered frame cadence and WebGL counters.

## Browser benchmark protocol

Open the [Rabbit Hill benchmark](https://kids.harboot.com/?area=flower-garden&view=benchmark) in a visible landscape tab. Set the viewport, choose a test, then select **Start**. The results page shows the final score, average FPS, 1% low FPS, and P95 frame time. JSON and CSV exports include per-scenario metrics.

- **Quick (default)** measures 5 seconds idle and 15 seconds of scene animation after a 3-second warm-up.
- **Full** runs the reference workload below after a 5-second warm-up. The Playwright runner selects Full.

The final score ranges from 0 to 100 and targets a 60 FPS frame budget. Calculate it as `50 × min(1, average FPS / 60) + 30 × min(1, 1% low FPS / 60) + 20 × min(1, (1000 / 60) / P95 frame time in ms)`, rounded to one decimal. The report shows a score when all phases produce samples, all required actions pass, and the test finishes without a context loss. Compare scores using the same test and drawing-buffer resolution. Exports identify the test mode and score formula version. Keep the viewport fixed. A hidden tab, portrait rotation, viewport change, or WebGL context loss interrupts the run and labels the partial report.

Rabbit Hill is the reference scene for subsequent comparisons. The Full phases run in order: idle (8 s), animal and environment animation (9 s), feeding (10 s), apple tree (9 s), prop drag-and-drop (8 s), maximum zoom and pan (8 s), and five in-place resets (8 s). Idle renders a frozen pose every frame. Animated phases use the gameplay timestep caps and run the scene's existing actions, ray-based drag-and-drop, camera and reset APIs. The feeding phase checks that the rabbit starts eating. The apple phase restores the starting layout so a carrot from feeding cannot block the fruit landing area. The runner drives those APIs directly and omits game audio and DOM pointer delivery. For other CORE scenes, select `&scene=2` for the second scene, for example. Scenes without a custom workload get the CORE idle, animation and reset phases. To register a custom workload, add a lazy scene profile in `startBenchmark` in `game.js`. Give each phase an ID, title and duration. The durations must total 60 seconds. Use timed `steps` for discrete actions and `tick` for continuous input through the CORE benchmark scene API.

Frame intervals use consecutive `requestAnimationFrame` timestamps, attributed to the preceding render. The first callback at or after the deadline closes the last interval. Average FPS is the reciprocal of mean frame time, and 1% low is the reciprocal of mean frame time across the slowest 1% of intervals (rounded up to a whole sample). P95 and P99 use nearest rank. Estimated drops use `max(0, round(interval / 16.667 ms) - 1)` per interval against a fixed 60 Hz target. Treat this as a frame budget estimate. Renderer counts reflect the active camera after culling. CPU render time is measured around the renderer call, including submission and distance culling. Scene load includes the area module and scene activation. First render, final disposal and in-place resets have separate timers. The JS heap is the browser's estimate for the page, including benchmark instrumentation, when available. WebGL provides geometry and texture counts, and the report treats GPU memory bytes as unavailable.

### Reproduce with Playwright

```sh
npm ci
npx playwright install chromium
python3 -m http.server 8765
# In a second terminal, run each matrix sequentially.
node scripts/benchmark-browser.mjs http://127.0.0.1:8765/ /tmp/kids-world-results default
node scripts/benchmark-browser.mjs http://127.0.0.1:8765/ /tmp/kids-world-results software
```

Set `CHROMIUM_PATH` for an existing Chromium binary. The software matrix explicitly selects SwiftShader. Classify the default matrix by the reported backend and verified host hardware. The Pixel 7 Playwright profile changes viewport, DPR and touch settings on the host. For a physical Android run, open the URL in landscape with `&benchmarkDevice=physical` and record the actual model, browser version, GPU, refresh rate and thermal conditions with the export. Compare future results using matched backend, browser, viewport, DPR and workload.

### Recorded results

5 December 2026 (WIB), release `35945059e965`. One run per profile on Chromium 156.0.8078.79 headless via Playwright 1.65.2. The Linux x86-64 Cloud VM had a two-vCPU quota and 8 GiB memory limit. Both runs used ANGLE/Vulkan SwiftShader (Subzero). Chromium also reported SwiftShader in a WebGL 2 probe with default launch flags.

| Device class | Viewport (CSS px) | Drawing buffer (px) | Device DPR | Antialias | Raw reports |
| --- | ---: | ---: | ---: | --- | --- |
| Desktop · software | 1280 × 720 | 1280 × 720 | 1 | On | [JSON](benchmark-results/desktop-software.json) · [CSV](benchmark-results/desktop-software.csv) |
| Pixel 7 emulation · software | 863 × 360 | 1165 × 486 | 2.625 | Off | [JSON](benchmark-results/mobile-emulation-software.json) · [CSV](benchmark-results/mobile-emulation-software.csv) |

Hardware GPU and physical Android results are pending. The VM exposed no GPU device or physical Android connection. The mobile emulation timings describe the host under an emulated viewport, DPR and touch profile.

| Device class | Frames | FPS avg / min / max / 1% low | Frame ms avg / P95 / P99 | Est. drops (60 Hz) | Calls avg / peak | Triangles avg / peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop · software | 271 | 4.51 / 1.50 / 60.24 / 1.55 | 221.95 / 433.30 / 616.60 | 3,338 | 208.0 / 210.0 | 43,627 / 44,168 |
| Pixel 7 emulation · software | 505 | 8.41 / 1.94 / 60.24 / 2.67 | 118.91 / 216.70 / 266.70 | 3,098 | 206.6 / 210.0 | 43,463 / 44,168 |

| Device class | Measured (s) | Load / first render / dispose (ms) | Reset range (ms) | Peak geometries / textures | Peak JS heap (MiB) | Context losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop · software | 60.148 | 330.30 / 93.10 / 45.10 | 0.10–0.90 | 24 / 0 | 11.52 | 0 |
| Pixel 7 emulation · software | 60.048 | 152.30 / 83.50 / 18.80 | 0.20–0.70 | 24 / 0 | 11.81 | 0 |

| Scenario | Desktop FPS avg | Desktop P95 ms | Desktop calls avg | Emulation FPS avg | Emulation P95 ms | Emulation calls avg |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Idle | 4.73 | 383.30 | 210.0 | 8.29 | 200.00 | 210.0 |
| Animal and environment animation | 4.41 | 449.90 | 210.0 | 8.65 | 233.30 | 210.0 |
| Rabbit feeding | 4.54 | 450.00 | 210.0 | 8.53 | 216.60 | 209.3 |
| Apple tree interaction | 4.47 | 416.60 | 210.0 | 8.86 | 200.10 | 210.0 |
| Drag and drop objects | 4.74 | 416.70 | 210.0 | 9.00 | 200.10 | 210.0 |
| Maximum zoom and camera pan | 3.93 | 583.30 | 192.4 | 6.67 | 383.30 | 178.9 |
| Repeated scene reset | 4.71 | 400.00 | 210.0 | 8.79 | 216.70 | 210.0 |

### Bottlenecks and follow-up

- **Investigate software rendering and frame delivery first.** Desktop idle P95 was 383.3 ms with animation frozen, and animal/environment animation P95 was 449.9 ms. Desktop averaged 221.95 ms per frame with 1.95 ms spent in the measured CPU render call. Use a Chrome trace on a hardware GPU to attribute rasterization, scheduling and compositing time. Zoom and pan had the highest P95 in both profiles despite reducing draw calls. Trace that phase at fixed framing, then vary DPR and antialiasing independently to test sensitivity to pixel cost.
- **Draw-call count is the first scene-level optimization candidate.** Desktop submitted 208.0 calls per frame for about 43,627 triangles. Profile static props and decorative materials for compatible batching or instancing. Preserve interactive targets so the same suite can compare the change.
- **Lifecycle was inexpensive compared with steady rendering.** Both runs released all renderer-tracked geometries and textures by disposal. Use the current resets as the reference and rerun the full workload if scene build or allocation behavior changes.

## Regression checklist

- Scene lifecycle: lazy construction, scene switch, failed candidate recovery, disposal and reset.
- Gameplay input: tap, drag, placement, photo-mode camera transitions, and fixed landscape framing. Benchmark zoom and pan belong to the dedicated benchmark workload.
- Rabbit Hill: three rabbits, stationary feeding, carrot regrowth, apple shake, basket, movable decor, squirrel and ambient animation.
- Area navigation: root picker, history, failed imports, timeout, WebGL context loss, pause and BFCache.
- Shared models, audio, statistics, standalone scene export, PWA cache and release.
- Use `node --test` for the comprehensive regression suite and the release workflow for reproducibility. Do not treat removed exploration mechanics as requirements for new scenes.


## Historical integration and measurement notes

Metrics are snapshots of the named revisions. Use a fresh benchmark for comparisons with the current build.

### Phase 7D — Flower Garden inventory
The assembled scene retains 248 meshes / 45,638 triangles. Local CPU-only benchmark
(5 cycles, 1,500 update samples): build median 31.119 ms, update median 0.013 ms,
update p95 0.044 ms, unload median 0.869 ms. Inventory uses existing roots and
the CORE shared renderer preview; no extra persistent model or WebGL context.
GPU/mobile frame timing and touch smoke tests still require a real browser/device.

### Phase 7E — Side-camera scenery and placement polish
Additional outer trees, flowers, rocks and shrubs plus one queued tree raise the assembled scene to 290 meshes and 58,626 triangles, with unchanged unique geometry/material counts. Local CPU-only benchmark: build median 31.726 ms, update median 0.014 ms, P95 0.041 ms, unload median 1.179 ms (1,500 samples). Only the active scene renders and updates; visited queue-enabled scene instances retain their layout in memory. The temporary drag proxy shares model geometry/materials and is removed on completion/cancel. Real GPU/mobile visual validation remains pending.

### Rabbit Hill reduced inventory
Two ordinary movable trees remain, and the wooden crate is removed. The assembled scene now has 280 meshes and 56,382 triangles; CPU-only update median 0.014 ms, P95 0.037 ms (1,500 samples). Fixed background trees are unchanged.

### Phase 8D — Scene state and memory
Previously visited scene graphs are no longer retained. CORE saves plain transforms, queue cursor, cinematic status and scene-owned activity snapshots in page-session memory, then disposes inactive scene resources. A revisit rebuilds and restores the scene. GPU/mobile and full regression measurements are deferred to 8F.

### Phase 8F — CORE regression and cleanup

CPU-only local benchmark (5 cycles, 1,500 samples): 280 meshes, 56,382 triangles;
248 visible meshes, 55,188 visible triangles; 24 geometries, 40 materials.
Build median 32.218 ms, update median 0.015 ms, update P95 0.059 ms,
unload median 1.171 ms. Scene navigation regression exercises 40 switches,
checks disposal of inactive scene children and preserves queue progress.
The browser scenario now targets the pink flower pot instead of the removed
crate. Actual GPU frame timings and physical mobile validation remain pending.

### Rabbit Hill watering and audio polish
Two pooled instanced droplet meshes are attached to the movable flower pots
and remain invisible when idle. Local CPU benchmark: 282 meshes / 58,302
triangles total; idle visible meshes and triangles remain 248 / 55,188.
Five cycles, 1,500 update samples: build median 31.857 ms, update median
0.015 ms, P95 0.038 ms, unload median 1.361 ms. Hardware GPU/mobile and
subjective audio listening validation remain pending.

### Duck Pond — Phase 2A environment

The second Flower Garden scene uses the existing standard camera and arena, lazy scene lifecycle, native frustum culling, shared tree/flower models, batched scenery and an instanced wind update. The continuous pond terrain includes its bank and path as neighboring material bands; water uses one opaque gradient mesh. Only a small local grass batch and three cloud groups animate; distance throttling is not needed in this bounded fixed-camera composition. No legacy collision, additional renderer, or post-processing. Interactive placement, ripple animation and animal models are deferred to later phases. Scene-specific CPU/GPU measurements and visual checks are pending Phase 2F.

### Duck Pond — Phase 2B water and placement

One opaque gradient water mesh shares the terrain's sampled perimeter. Three ambient ripple sources and a bounded pool of twelve rings share one geometry; only active rings are visible and no geometry/material allocation occurs per update. Water and ground share a raycast group; surface policy uses sampled polygon distances and the existing arena and footprint solver on input only, not during animation. Reduced motion suppresses cosmetic ripples. Scene state restores ambient time and clears transient rings on revisit. Full visual/mobile review remains planned for Phase 2F.

### Duck Pond — Phase 2C models and inventory

Eleven durable roots use the existing scene queue, preview, state and surface-placement APIs. Duck and frog models share one scene-owned geometry kit and batch compatible static parts within their articulation pivots. Willow, bench and lily geometry are local; repeated lilies reuse geometry and the existing matte material cache. No per-frame model allocation or animal updates are added in this phase. Fixed tree trunks and the bridge are registered with the footprint solver. Full rendered device measurements remain planned for 2F.

### Duck Pond — Phase 2D interactions

Duck locomotion uses a scene-local bounded water grid on action planning, and checks the exact water/footprint constraints during movement. The mother circles the reachable basin; visible ducklings follow sampled trail positions. Food portions respawn immediately using CORE object spawning; nearby animals use CORE attraction positions. Frog spray uses one preallocated instanced mesh plus the existing ripple pool; bloom and articulated poses allocate no geometry per frame. Scene snapshots save plain action, feeding and bloom state; drag cancels animal motion where needed. No global pathfinding or rendering engine was added. Device/visual benchmark remains pending 2F.

### Rabbit Hill — apple, carrot, cloud and squirrel interactions

Three pooled carrot objects permit independent harvesting and ordered feeding; fallen apples reuse existing fruit meshes, cloud dragging reuses the existing cloud roots, and squirrel head motion adds no geometry. CPU-only Node v24.22.3, 1,500 updates: build median 35.741 ms, update median 0.015 ms, P95 0.063 ms, unload median 1.718 ms. Visible mesh/triangle counts are unchanged in the initial scene. GPU/mobile visual measurements remain pending.

### Duck Pond — Phase 2E opening and audio

The standard five-second CORE scene intro previews the assembled set and triggers the existing duck, frog and lily actions, then resets the scene under the final fade before mounting the object queue. First-visit and cancellation behavior remains owned by CORE. An optional scene music score overrides the area score; existing scenes inherit their original music. Pond cues reuse the CORE spatial mixer and cached noise, with a bounded paddle sound and wake from the moving mother. No extra render loop, audio context, asset download or geometry allocation. Audition and device/visual review remain pending Phase 2F.

### Duck Pond — enlarged playset revision

The pond now extends to the camera foreground, with a wide right-hand basin, lengthened far-left bridge, sparse flower borders, and fixed trees outside the placement arena. The seven-item inventory has one mother duck, two ducklings, one frog, two lilies and a bench; a single replenishing food bowl sits on the right bank. Water routing uses the same playable arena limits as placement, caches graph adjacency per route request, and replans around repositioned lilies or stalled waypoints. No new CORE geometry or per-frame render resources are added. Tests exercise foreground projection, fixed tree and food positions, the revised queue, and continuous swimming around moved lilies.

### Duck Pond — trees, bridge and fisherman

The rear placement bound extends to z=-6.2. Three movable trees return to the queue; fixed-position bridge and fisherman are also queued, giving twelve items. A reserved bridge footprint protects the eventual bridge location. Willow shake, monkey peek and fisherman wave use local pivots, existing meshes and short update-driven actions; snapshots preserve the action timers. No additional animation loop or frame-time geometry allocation.

### Duck Pond — grouped pond life

The inventory now contains 14 roots: two lilies and dragonfly share one movable group, and three koi share one root, plus a land-only turtle and a rocking sailboat. Fish are nonblocking for swimming navigation while the grouped lilies and boat retain placement collision. Local pivots animate retraction, staggered koi leaps, sailboat rocking, expanding blossoms, dragonfly flight and the fisherman turning/waving; state uses plain timers. No per-frame geometry allocation.

### Rabbit Hill — meadow inventory and wildlife activities

Two nonblocking flower clusters and two shrubs replace fixed in-arena vegetation. Outer scenery remains fixed; grass, trail, fence and carrot supply remain. Three pooled bees follow a tree-local orbit, and a segmented worm and lifting rock reuse prebuilt meshes. CPU-only Node v24.22.3: 1,500 samples, build median 28.666 ms, update median 0.014 ms, P95 0.036 ms, unload median 1.163 ms. Visible mesh and triangle counts decreased versus the preceding complete composition; device/visual checks remain pending.

### Rabbit Hill — selective soft shadows and sliding rock

One batched transparent terrain-conforming overlay replaces the three opaque rabbit contact meshes and adds shadows for trees, rocks, rabbits, squirrel and shrubs. Flower and picnic props have no shadow. A shared radial texture and preallocated vertex buffer keep the overlay to one mesh; patches update only when their source moves or changes visibility. The rock slides horizontally with terrain height correction. CPU-only Node v24.22.3: 1,500 samples, build median 33.837 ms, update median 0.019 ms, P95 0.071 ms, unload median 1.119 ms. Rendered device/visual validation remains pending.

### Rabbit Hill — wide meadow layout

Scene-local horizontal arena override matches Duck Pond (19-unit maximum width, taper 1.12, 68° reference vertical FOV); depth and camera position remain unchanged. Side fence removed and rear fence widened. No new runtime resources. CPU-only Node v24.22.3: 1,500 samples, build median 29.082 ms, update median 0.019 ms, P95 0.045 ms, unload median 0.958 ms. Placement and projection verified at 16:9 and ultrawide; visual device checks pending.

### CORE-C — shared playset models

Shared factories preserve the existing scene geometry and material sharing. The standalone benchmark (`node scripts/benchmark-core-scenes.mjs`, Node v24.22.3, five builds and 1,500 updates per scene) reports identical counts before and after:

| Scene | Meshes | Triangles | Visible meshes | Visible triangles | Geometries | Materials |
|---|---:|---:|---:|---:|---:|---:|
| Rabbit Hill | 291 | 59,354 | 228 | 54,156 | 25 | 43 |
| Duck Pond | 224 | 65,173 | 211 | 62,053 | 17 | 59 |

CPU update medians unchanged (Rabbit Hill 0.018 ms, Duck Pond 0.016 ms). Build medians 38.757 → 38.733 ms and 17.345 → 26.927 ms; update P95 0.072 → 0.083 ms and 0.048 → 0.084 ms respectively. Timing varies between runs; these are CPU samples, not device FPS or GPU timings. All 67 regression tests pass. Physical-device and visual checks remain pending.

### Windmill Meadow Phase 3A

Uses the wide-outdoor CORE camera and placement bounds (rear depth -6.2), native frustum culling, batched static vegetation and mountains, one instanced wind mesh, and a cached soft-shadow overlay. No player collision or separate distance gate: the ambient wind and drifting clouds are continuous nearby visual elements and only run in the active scene. CPU benchmark and scene lifecycle tests completed; mobile GPU/FPS and visual framing remain to be measured. Inventory was added in 3B; animal behavior and cinematic remain deferred.

Phase 3B adds twelve inventory roots (including grouped pinwheels, sunflowers, mushrooms and flowers), using CORE queue, ground constraints and collision. Large/tall props are constrained toward the midground; decorative flower/mushroom groups may overlap. Moving parts use local pivots for later behavior, with no new frame-loop animation. Benchmark counts are for the assembled scene before the queue hides unplaced roots. Inventory preview, collision, shadow and saved-state tests completed; mobile GPU/FPS and visual verification remain pending.

Phase 3C adds repeatable, scene-local wildlife sequences with shared action clocks, bounded navigation for grass feeding, and preallocated bird/food meshes. Animations run only while active and visible; food routing is event-driven with a bounded retry interval. The fixed front-right source remains outside the 12-item queue. Regression covers dance, feeding both sheep on repeat drops, staggered nature reactions and state restoration. CPU benchmark updated; mobile GPU and visual checks remain pending.

Phase 3D uses shared rotational, pendulum and wind-response clocks. Six rotors and the kite animate only while their roots are visible; the swing advances only during its timed interaction. All transforms reuse existing geometry; triangle counts are unchanged. The temporary ride uses the gameplay camera and restores the saved pose, with input locked during the ride. CPU benchmark and replay/cancellation tests passed; real-device visual and GPU checks remain pending.

### Windmill Meadow Phase 3E — final integration

Five-second CORE intro uses existing actions and resets under the fade. Home
placement was adjusted to separate trees, pinwheels, sheep and sunflowers.
Regression checks verify the assembled bounds (including grass supply) at
16:9 and 2.4:1, animation preview, queue reset, and first-visit completion.
Existing placement, collision, drag/drop, persistence and ride tests remain
in the full suite.

CPU-only Node v24.22.3, five builds and 1,500 update samples per scene;
assembled scene, before the queue hides objects:

| Scene | Visible meshes | Visible triangles | Build median (ms) | Update median (ms) | Update P95 (ms) | Unload median (ms) |
|---|---:|---:|---:|---:|---:|---:|
| Rabbit Hill | 228 | 54,156 | 40.249 | 0.025 | 0.080 | 1.733 |
| Duck Pond | 211 | 62,053 | 20.231 | 0.017 | 0.046 | 1.328 |
| Windmill Meadow | 242 | 97,109 | 57.296 | 0.071 | 0.184 | 1.682 |

No WebGL/GPU timing or actual device FPS was measured. Real-device visual
review remains pending; camera projection is a geometric check, not a
rendered screenshot.

### Little Farm Phase 4A

Independent wide-outdoor scene with rear depth -6.2, reusable static tree geometry,
batched scenery and model parts, one instanced grass mesh and one cached soft-shadow
mesh. Native frustum culling; no extra distance gate for the nearby ambient clouds
and grass, which update only in the active scene and honor reduced motion. Animals
are static posed models with separate pivots for Phase 4B; feeding, egg collection,
milking and inventory are deferred. Camera-center projection at 16:9 and ultrawide,
scene switching and cloud state are covered by regression tests. Physical-device
FPS, GPU timing and rendered visual checks remain pending.

Phase 4B uses the existing animal navigation, motion, breadcrumb follower, attraction,
placement and interaction-sequence helpers. Ten animals share one local update loop;
wandering uses direct line checks, food routes are planned only on assignment or a
bounded retry, and followers stagger replans. Pooled hay/corn servings and existing
model pivots avoid per-frame geometry or material allocation. The shared batched
shadow overlay updates moving animal patches. Native frustum culling remains in
place; locomotion and feeding are gameplay state and must not be distance-throttled.
Only the active scene runs the loop. Regression covers taps, following, feeding,
drag pause, replenishment and revisit state; physical-device FPS and visual review
remain pending.

Phase 4C adds pooled nest/basket eggs, milk and water levels, water ripple,
pump/brush pivots and a grooming heart. Existing animal navigation and placement
are reused with scene-local activity reservations, so feeding, roaming, laying,
milking, drinking and grooming cannot control one animal simultaneously.
Only active scene updates run; approach routing is bounded, geometry/materials
are allocated at build time, and the cached shadow mesh follows large props.
Egg collection, refill, milking, pumping, grooming and revisit-state tests
cover the interaction logic. Mobile FPS and rendered review remain pending.

Phase 4D wires nine movable inventory roots into the existing CORE object queue
and shared placement solver. Feed sources are children of their movable stations;
egg, milk, pump and feeding-trough actions are gated by placed props, and the
coop entrance is reserved only for prop placement (not animal navigation).
Flowers are nonblocking decoration. All geometry is prebuilt, with selective
batched shadows and no new rendering loop. Regression covers queue order,
visibility, moving stations, placed activity access, feeding trough use and
saved queue/layout restoration. Device FPS and rendered review remain pending.

Little Farm 4D extras: two movable fences use rectangular footprints; the tractor
is constrained to a dedicated straight foreground lane outside the animal range.
The CORE scene ride locks normal interaction, samples a seated camera looking
at the middle of the farm and restores the prior pose. The tractor returns to
its placed position; interrupted snapshot restoration returns it there as well.
Fixed mud puddles use pooled droplets and short scene-local action clocks.
All geometry is prebuilt, native frustum culling and selective shadows remain;
no distance throttling of active ride or tap actions. Regression covers lane
constraints, unobstructed placement bounds, full travel, camera restoration and
repeatable splash. Physical-device visual/FPS review remains pending.

### Little Farm Phase 4E — final integration

A five-second Play-gated opening uses the existing animal, mud and pump
interactions; the final fade resets props, clocks and activity state before the
12-item queue appears. Dedicated farm music, distinct procedural action cues
and sparse bird/breeze ambience use the existing audio bus. Tractor reversals
ease to a stop before changing direction. The camera is moved from
(0,4.1,9.5) to (0,4.3,10) to keep the entire tractor within ultrawide framing;
the original conservative arena taper remains unchanged. Projection tests
cover every assembled inventory model and both tractor endpoints at 16:9 and
2.4:1; pointer projection tests exercise actual CORE egg and bucket dragging.

Terrain tessellation is reduced from 128×108 to 64×54 cells (27,648 to 6,912
triangles, a 75% reduction). The central yard is flat and the terrain breakpoints
remain grid-aligned; grass is removed from mud and road surfaces. Reusable
laying vectors and inactive splash gating reduce cosmetic update allocations.
No new shared renderer or animation loop.

CPU-only Node v24.22.3, five builds and 1,500 update samples, assembled scene:
307 visible meshes, 53,290 visible triangles, 26 geometries, 54 materials.
Build median 9.000 ms, update median 0.066 ms, update P95 0.120 ms, unload
median 0.764 ms. These are CPU scene-graph timings, not GPU or device FPS.
Rendered review could not run because the Playwright Chromium download failed;
physical-device visual/FPS and audible playback review remain pending.

### Vegetable Garden Phase 5A

Independent close-up outdoor scene with six empty, fixed planting beds, a winding
path, rear irrigation outside the dry placement arena, and distant hills.
The scene uses CORE camera framing (48° reference FOV, 44° minimum, fitNarrow,
1.2× photo magnification), native frustum culling, batched static furrows, channel
banks and greenery, a single instanced wind-grass mesh and cached soft shadows.
Clouds and nearby grass advance only in the active scene and honor reduced
motion; separate distance gates are unnecessary for these continuous nearby
cosmetic elements. No inventory, crop behavior, NPCs or cinematic are implemented
in 5A. Scene navigation/disposal, empty-bed geometry, camera coverage at 4:3,
16:9 and 2.4:1, and cloud drag/reset/state restoration are regression-tested.

CPU-only Node v24.22.3, five builds, 1,500 update samples: 25 visible meshes,
20,996 visible triangles, 7 geometries and 8 materials; build median 8.002 ms,
update median 0.053 ms, P95 0.077 ms, unload median 0.479 ms. Real GPU/device
FPS remains unmeasured. Rendered smoke review was unavailable because the local
Chromium executable target is missing.

### Vegetable Garden Phase 5B

Adds 27 independent queue roots (nine vegetable clusters, greenhouse, flowers,
scarecrow, well, cart, baskets, orchard trees, rabbits, sparrows, snails and
farmer), plus one fixed watering can. Existing CORE queue, hand guide, ground
constraint and placement solver handle sequential placement and revisit state.
Large props and crops have footprints; flower clusters intentionally permit
overlap. Trees use trunk footprints; stones and the watering station are
registered obstacles. The farmer uses the universal humanoid rig, and rabbits,
trees and flower recipes reuse CORE models. Transparent greenhouse panes are
kept separate from opaque instance batches. Crop fruits, cabbage leaves,
animal limbs and mechanical parts retain their action pivots; static plant
leaves and other details are batched. No animation allocation or new frame
loop; the existing cached shadow overlay updates on placement and visibility.
All 27 assembled model bounds pass 4:3, 16:9 and 2.4:1 projection tests.
Regression covers queue order, hidden items, collision snapping, state restoration,
reset, independent pivots and glazing transparency.

CPU-only Node v24.22.3: five builds, 1,500 updates; assembled scene 451 visible
meshes, 81,864 visible triangles, 35 scene geometries and 61 materials; build
median 42.910 ms, update median 0.069 ms, P95 0.111 ms, unload median 5.372 ms.
Static plant-leaf batching reduced the assembled visible count from 526 to 451
without changing triangle counts. Actual WebGL draw calls, GPU FPS, and rendered
device review remain pending because the local Chromium target is unavailable.
The 5C actions and 5D watering/harvest systems remain deferred.

### Vegetable Garden Phase 5C

Adds 25 tap targets (two baskets remain reserved for 5D), timed through CORE
interaction sequences, and the greenhouse uses the CORE scene ride. Hidden
queue items never activate; busy props cannot be dragged or retapped. Existing
placement footprints and arena constraints gate terrestrial movement; blocked
paths stop instead of crossing other major props. Farmer locomotion uses the
shared NPC walk. Falling produce, popcorn and watering droplets are prebuilt,
hidden at rest, and share scene geometry/materials; no geometry or material
creation occurs in an update. Only active timelines receive action updates;
environment and soft shadows retain the previous scene-local optimizations.
Action time and movement origins are plain-data snapshots; a revisit restores
the poses without restarting the temporary camera ride. Produce returns to
plants after its preview animation pending the persistent 5D harvest system.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 450 visible meshes,
81,816 visible triangles (580 meshes/92,656 triangles including hidden effects),
35 geometries, 64 materials. Build median 18.456 ms, update median 0.045 ms,
P95 0.062 ms, unload median 1.684 ms. Ten simultaneous-action cycles (3,300
samples): update median 0.057 ms, P95 0.112 ms. CPU-only results are not GPU
frame times. Browser/device visual and GPU verification remains pending.
Full regression: 321 passed, 5 skipped (PHP CLI unavailable), 0 failures.

### Vegetable Garden Phase 5D

Six planting spots support a reusable plant, water, grow and harvest cycle.
The scene-local harvest system uses CORE tap, drag/drop, placement and guide
mechanisms. Thirty-four prebuilt produce objects remain hidden until needed;
harvests persist independently of their parent plants, and two reusable baskets
hold up to six items each. State restores crops, loose produce, watering and
basket contents on revisit. Active growth and landing updates use bounded
pools without allocating new geometry or materials per frame; inactive produce
is hidden and uses existing frustum culling. No separate render loop is added.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 456 visible meshes,
82,296 visible triangles (770 meshes/103,512 triangles including hidden
objects), 37 geometries, 69 materials. Build median 19.438 ms, update median
0.044 ms, P95 0.064 ms, unload median 1.794 ms. Ten simultaneous-action cycles
(3,300 samples): update median 0.069 ms, P95 0.187 ms. These are CPU-only update
times, not GPU frame times; rendered browser/device verification remains
pending because the local Chromium target is unavailable.
Regression: 325 passed, 5 skipped (PHP CLI unavailable), 0 failures.
All 19 Vegetable Garden tests passed, including actual raycast drag/drop.

### Vegetable Garden Phase 5E

The five-second CORE opening waits for Play and previews the existing planting,
watering, tomato, flower, popcorn and sparrow actions. The final fade resets
all demo state before the 27-item queue is presented; cancellation also resets
the demo, while a completed opening is not replayed on revisit. The scene
has an original procedural music score and 25 short scene-specific cues
(including recurring birds, breeze and irrigation ambience). Audio uses the
existing CORE bus; no additional audio context, geometry, materials or render
loop is introduced. The planting guide now suggests a complete planting cycle
before another empty plot, and produce hints resolve the currently available
basket on demand rather than updating the destination every frame.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: unchanged 456
visible meshes, 82,296 visible triangles (770 meshes/103,512 triangles total),
37 geometries and 69 materials; build median 20.504 ms, update median 0.044 ms,
P95 0.077 ms, unload median 1.753 ms. Full regression: 329 passed, 5 skipped
(PHP CLI unavailable), 0 failures. All four new intro, cleanup, audio and
planting-guide tests passed alongside previous scene tests. Local rendered
visual, audio listening and GPU/mobile measurements remain pending because
the Chromium executable is unavailable.

### Vegetable Garden camera and scale polish

The camera now sits at [0, 6.3, 12.5], looking at [0, 1.05, -2.5] (15.9
units, previously 18.18). The nominal arena expands to 35 by 16.5 units,
with a tapered, camera-safe placement envelope; the irrigation channel is
behind the arena. Six larger beds and re-spaced home positions accommodate
larger crops and planting pads. Inventory roots scale 10–50% by type; scaled
footprints, soft shadows, fruit spacing, basket collection and locomotion
account for these sizes. Existing models and action pivots are reused.
The queue remains 27 items. Projection tests cover 4:3, 16:9 and 2.4:1 at
home and extreme placement positions, plus existing raycast planting,
watering and collection tests.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 456 visible
meshes, 82,288 visible triangles (770 meshes, 103,504 triangles total), 37
geometries, 69 materials. Build median 24.674 ms, update median 0.045 ms,
P95 0.114 ms, unload median 2.027 ms. No new render loop, geometry or
materials allocated during updates. Full regression: 330 passed, 5 skipped
(PHP CLI unavailable), 0 failures. Local rendered visual/GPU verification
remains pending because the Chromium executable is unavailable.

### Vegetable Garden giant harvest and closer composition

Camera [0, 5.1, 10.5] looks at [0, 1.25, -1.6] (12.7 units, 20%
closer than the prior 15.9). Nominal arena is 38 by 18.5 units, with
conservative screen-safe constraints and irrigation behind the play area.
Six fixed beds are replaced by three compact movable plots (carrot,
watermelon, peanut), at the head of the 30-item queue. Each crop/tree
produces one large harvestable fruit; baskets hold one fruit at a time.
Geometry and materials are built once; the existing batching, shadow,
placement, idle wind, audio, cinematics and guide engines remain in use.
Harvest bounds and basket fitting are computed at build time.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 286 visible
meshes, 74,246 visible triangles (416 meshes, 121,406 triangles total),
36 geometries and 71 materials. Build median 19.361 ms, update median
0.052 ms, P95 0.083 ms, unload median 1.857 ms. Full regression: 331
passed, 5 skipped (PHP CLI unavailable), 0 failures; 18 Vegetable Garden
tests pass, including queue reset, all three planting cycles, actual
raycast drag/drop and projection at multiple aspect ratios. Rendered
visuals and GPU/mobile performance are not verified locally.

### Vegetable Garden wider play area and harvest cart

Nominal arena width expands from 38 to 48 units, camera position and target
remain unchanged with a 58-degree reference vertical FOV. Side constraints
keep the right-hand cart road clear and play objects in the landscape view.
The cart is permanently available at a loading stop on the road; the two
baskets and cart queue entry are removed (27 queue items). Three smaller
cargo models fit on the cart; it departs when tapped or full, passes the
camera, unloads out of view and returns from the far end. Fruit starts at
14% scale, grows for 8–10.6 seconds after placement, then drops automatically;
sown and watered plots grow for 8 seconds and also harvest automatically.
The bounded fruit/cargo pools are constructed once, with growth and travel
state saved and restored through CORE. No extra rendering loop is introduced.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 283 visible
meshes, 76,766 visible triangles (438 meshes, 134,956 triangles total),
37 geometries and 72 materials. Build median 17.195 ms, update median
0.049 ms, P95 0.066 ms, unload median 1.784 ms. Full regression: 331
passed, 5 skipped (PHP CLI unavailable), 0 failures. All 18 scene-specific
tests passed, including actual raycasting, automatic growth and harvest,
cargo capacity, road clearance and delivery. Rendered visual/GPU and
mobile checks are not verified locally.

### Vegetable Garden autonomous farmer, flock, and foreground framing

Camera is raised to [0, 6.8, 10.5] and looks at [0, .8, -1.6], retaining
the previous FOV and right cart road. Placement uses projected model bounds
and a deeper foreground envelope; small props can reach the left foreground
at x=-7.9, z=3 (previously approximately -5.9). Rabbits, cabbages and the
standalone watering can are removed. Three sparrows share a single movable
root but animate along independent high arcs. The farmer is present from
the start, using CORE navigation and the shared humanoid walking rig to
route around placed objects, pour water, and only then enable growth.
All twelve crops/fruits and both flower groups are visited in the default
arrangement; harvested crops require a new watering before regrowing.
Cart bed length and cargo size are increased while retaining three slots.
The queue contains 20 items. Route planning is action-driven; water drops,
fruit models and cargo displays are pooled and no extra render loop is used.

CPU-only Node v24.22.3, five builds and 1,500 idle samples: 242 visible
meshes, 62,462 visible triangles (356 meshes, 125,412 triangles total),
37 geometries, 66 materials. Build median 21.520 ms, update median
0.054 ms, P95 0.167 ms, unload median 1.821 ms. Full regression: 330
passed, 5 skipped (PHP CLI unavailable), 0 failures. All 17 Scene 5 tests
passed, covering dry growth gating, autonomous routes, moving targets,
watering/flight snapshots, actual raycasts, cart capacity and framing.
Rendered visual and device/GPU verification remain pending.

### Vegetable Garden — slower animations and harvest orders

Farmer movement runs at 50% of the previous speed, fruit growth at 30%.
The greenhouse ride has a shallower, slower approach. Head-local bounds
anchor the straw hat; sparrow wing geometry and flap animation use the
existing pivots. Three HUD order slots update only when their contents
change; partial orders survive cart trips and state restoration.
No new geometry, render passes, or frame-loop allocations of models.

CPU-only benchmark, five builds and 1,500 idle samples: 242 visible
meshes, 62,462 visible triangles; build median 28.877 ms,
update median 0.054 ms, P95 0.112 ms, unload median 1.204 ms.
Full regression: 331 passed, 5 skipped, 0 failures.
Rendered visual and device/GPU verification remain pending.

### Vegetable Garden — orchard expansion and cart inventory

Four fruit trees require watering and a tap at maturity; ordinary crops
still release automatically. Single tomato, corn and pumpkin plants replace
duplicates. Both snails are one queue item and share a bounded patrol
animation. The cart is queued first and snaps to its reserved road.
All new fruit meshes and cargo variants are allocated at build time.
19 queue items, 11 harvest types; no additional rendering passes.

CPU-only benchmark (five builds, 1,500 idle samples): 244 visible meshes,
62,626 visible triangles; 387 meshes and 120,832 triangles total.
Build median 16.900 ms, update median 0.053 ms, P95 0.121 ms,
unload median 1.595 ms. All 20 Scene 5 tests passed.
Rendered visual and device/GPU verification remain pending.

### Vegetable Garden — maturity-aware dragging and farmer ride

Growing crop roots are movable, but mature crop roots remain fixed while
their independent fruit is available. Growth pauses during root dragging.
The farmer uses a direct bounded route without prop collision, preserving
the shared walking rig, watering, and replanning on target movement.
A first-person 14-second camera ride uses the existing CORE ride
controller, including BACK cancellation and exact camera restoration.
No new geometry or rendering passes.

CPU-only benchmark (five builds, 1,500 idle samples): 244 visible meshes,
62,626 visible triangles; 387 meshes and 120,832 triangles total.
Build median 22.241 ms, update median 0.055 ms, P95 0.143 ms,
unload median 1.828 ms. Full regression: 335 passed, 5 skipped, 0 failed;
all 22 Scene 5 tests passed. Rendered device verification remains pending.

### Vegetable Garden — wildlife idle and common foreground boundary

Sparrow idle motion uses existing head and wing pivots with independent
phases, while two snails patrol slowly and freeze during tap-triggered
shell retraction. Idle phase is preserved in scene state, paused while
dragging, and respects reduced motion. All movable inventory roots and
loose fruit share the former flower foreground boundary (z=3.948125).
Cart road constraints and mature-crop drag locks remain intact.
Ultrawide minimum vertical FOV increases from 50 to 56 degrees to retain
full large-prop framing without changing the default camera pose.

CPU-only benchmark (five builds, 1,500 idle samples): 244 visible meshes,
62,626 visible triangles; 387 meshes and 120,832 triangles total.
Build median 19.850 ms, update median 0.058 ms, P95 0.117 ms,
unload median 1.642 ms. Full regression: 336 passed, 5 skipped, 0 failed;
all 23 Scene 5 tests passed. Rendered device verification remains pending.

### Vegetable Garden — collision-first farmer navigation

Restore CORE footprint routing and collision-aware movement. The farmer
tries clear direct approaches, then exact detours to all sampled free
watering positions. Only if these fail (or the farmer is trapped inside
a solid footprint) does the scene temporarily allow collision bypass.
The fallback is re-evaluated when exiting an obstruction or when props
move, and ordinary collision is restored on arrival. The farmer is again
registered as a solid placement footprint. Fallback state is serialized.
No new geometry, materials, or render passes.

CPU-only benchmark (five builds, 1,500 idle samples): 244 visible meshes,
62,626 visible triangles; 387 meshes and 120,832 triangles total.
Build median 19.635 ms, update median 0.057 ms, P95 0.115 ms,
unload median 1.385 ms. Full regression: 337 passed, 5 skipped, 0 failed;
24 Scene 5 tests passed, including detour and trapped-route fallback.
Rendered device verification remains pending.

### Vegetable Garden — foreground and model refinement

Extend the front-left placement boundary while preserving the cart road.
Adjust the camera target and vertical FOV (61 degrees) to keep the enlarged
area and model silhouettes within landscape framing. Trees remain movable
with attached fruit. Farmer body and head use gradual yaw changes without
altering collision-first navigation. Refine banana, crop foliage, sparrow
wings and snail geometry; instanced foliage preserves double-sided materials.

CPU-only benchmark (five builds, 1,500 idle samples): 250 visible meshes,
59,398 visible triangles; 393 meshes and 118,204 triangles total.
Build median 17.688 ms, update median 0.057 ms, P95 0.128 ms,
unload median 1.506 ms. Full regression: 339 passed, 5 skipped, 0 failed;
all 26 Scene 5 tests passed. Rendered device verification remains pending
because no Chromium executable is installed in the local environment.

### Vegetable Garden — farmer idle, watering and third-person ride

The gardener scans left and right while idle; the watering pose eases
through lift, tilt, flow and recovery. Twenty-four reusable droplets
follow three curved streams and are hidden outside the flow phase.
The existing CORE ride follows behind and above the farmer's body.
Collision-first navigation and watering-triggered growth are unchanged.

CPU-only benchmark (five builds, 1,500 idle samples): 250 visible meshes,
59,398 visible triangles; 408 meshes and 119,404 triangles total.
Build median 16.554 ms, update median 0.057 ms, P95 0.089 ms,
unload median 1.914 ms. All 27 Scene 5 tests passed; full regression
runs in GitHub Actions. Browser/device visual verification remains pending.

Vegetable Garden follow-up: all four orchard trees now use the same
ripe-owner movement lock as crop plants. Tap releases ripe fruit,
which is independently draggable once landed; harvesting into the cart
unlocks its tree for placement again. No geometry or render changes.
All 27 Scene 5 tests pass, including lock restoration and collection.

### Vegetable Garden — inspection patrol and manual vegetable harvest

The farmer waters for 4.2 seconds with synchronized arm, can and water
sweep; when all crops are watered, he walks collision-aware inspection
routes between visible plants, briefly looks at each, and prioritizes a
new dry plant. Open garden waypoints provide a fallback patrol with no
reachable plants. Patrol uses the existing walk rig and persisted route.
All seven vegetable/plot varieties remain attached and lock their owners
when ripe; tapping releases produce into the independent drag pool.
The existing five-second intro previews the longer watering action
without requiring a completed growth transition before Play.
No geometry or rendering additions.

CPU-only benchmark (five builds, 1,500 idle samples): 250 visible meshes,
59,398 visible triangles; 408 meshes and 119,404 triangles total.
Build median 16.340 ms, update median 0.056 ms, P95 0.084 ms,
unload median 1.581 ms. All 29 Scene 5 tests passed, including inspection
and dry-crop priority, state restoration and all manual harvest variants.
Browser/device visual verification remains pending.

### Home Decor — Cozy Living Room shell

Phase 1A registers one independent indoor scene. The raised fixed camera
keeps the open front and rectangular floor in view across landscape ratios.
Floorboards use one instanced mesh, and structural boxes share geometry and
materials. Static meshes use native frustum culling. Animation distance
gates and selective distance culling are inapplicable to this static room,
whose whole floor and walls remain visible together. Browser/device visual
verification and mobile frame timings are pending.

### Home Decor — furniture and object queue

The room uses the shared drag, queue, placement, scene-state and contact
shadow systems. Twelve static furniture roots share primitive geometry and
materials. Larger furniture uses one batched contact-shadow overlay.
The room remains in one camera view, so static furniture uses native
frustum culling. There are no cosmetic animations to throttle.
Browser/device visual verification and mobile GPU measurements are pending.

CPU-only assembled-scene benchmark (five builds, 1,500 update samples):
191 visible meshes, 5,864 triangles, seven geometries, 34 materials.
Median build 2.141 ms, median update 0.003 ms, P95 update 0.005 ms,
median unload 0.399 ms.

### Home Decor — quarter-turn placement

Rotation reuses the existing furniture groups and placement solver. It
swaps the rectangular footprint at each quarter turn and updates the
existing contact-shadow patch. Only an active 250 ms turn changes the
render pose. Reduced motion and turns that require a positional snap
commit immediately. Settled turns are saved in the queued root transform.

### Home Decor — residents and indoor navigation

Mom and Child use the Universal Humanoid rig and distance-driven walk.
The cat uses a local articulated model. The shared navigator checks
committed furniture footprints and the other residents. It plans on
waypoint changes and when a route stays blocked, with exact clearance
checks on each step. The shared animation distance gate throttles cosmetic
poses, and native frustum culling and one batched resident shadow overlay
serve the fixed indoor camera. The whole room is in view, so selective
distance culling is unnecessary for its residents.

CPU-only benchmark of the assembled room (five builds, 1,500 update
samples): 337 visible meshes, 19,904 triangles, 43 geometries, 72 materials.
Median build 6.283 ms, median update 0.013 ms, P95 update 0.031 ms,
median unload 0.976 ms. Browser visual and mobile GPU checks are pending.

### Home Decor — furniture interactions

Residents reuse indoor routing and their distance-gated pose updates for
furniture activities. Each activity reserves one station and releases it
on completion, movement, rotation, or an unreachable approach. Lamps,
screens, and fixtures change their existing model state, while carried
props stay allocated but hidden outside their pose. The fixed room uses
native frustum culling and the existing batched shadows.

CPU-only assembled-room benchmark (five builds, 1,500 update samples):
345 initially visible meshes, 20,000 initially visible triangles, 0.016
ms median update and 0.042 ms P95. This is the default benchmark layout,
not a measurement of a lamp-lit or fully active frame. Browser visuals
and mobile GPU timings remain unverified.

### Home Decor — wall mounts and CCTV viewpoints

Wall pieces share primitive render geometry. Their fixed hit planes and
placement outlines only represent mounting regions, and only the current
wall queue item shows its outline. The two CCTV objects use simple static
geometry and the normal scene render. Their monitor effect is a CSS frame
and canvas filter. Temporary views reuse the existing scene-ride lifecycle
and do not render a second camera or a preview texture.

CPU benchmark of the assembled room, including the default unlit CCTV
models, recorded 386 visible meshes, 20,530 visible triangles, 0.013 ms
median update and 0.034 ms P95. This does not measure GPU or CSS composition
cost. Direct browser and mobile visuals are pending.

### Home Decor — wall colors and enclosed CCTV

The cutaway room now reveals two closing walls, a ceiling, and trim only
during scene rides in this area. The feed cuts directly to an interior
camera position to keep the enclosure from blocking a transition shot.
These static pieces share the shell geometry and opposing wall finishes.
Each playable wall cycles one shared material color and stores its
palette index in the room snapshot. Normal gameplay still renders the
cutaway. Camera rays verify the ceiling coverage for both feeds, and
browser/mobile visual verification remains pending.

### Home Decor — stable interaction controls

Floor and wall drag previews keep their original grab offset and require
a hit on the valid surface. Releases reuse the last valid drag position
instead of performing a second tolerant pick. The rotate icon projects
its corner only on selection, repositioning or viewport resize. Its pin
stays fixed throughout the quarter-turn sequence, reducing geometry
projection and DOM updates during rotations.

### Wardrobe & Concert — area foundation

Three dressing rooms use a shared close, full-body camera and the stage uses a
wider camera. Both opt into narrow-landscape fitting. Each factory builds only
the active room or stage. Static scenery reuses a box geometry and a local
material palette and uses Three.js frustum culling. Wardrobe items build once
when a room opens. Equipment rebuilds only on an accepted change, releasing the
previous rig and equipment after the replacement is ready. Aria's reference
room shares cabinet and hanger materials and geometry across its displays.
Aria's presentation pose and the other performers' nods run only after an
accepted change within the fixed close-up camera, so they need no ongoing
cosmetic distance gate. Hardware measurements remain pending.

The wardrobe model polish adds layered hair and more detailed outfit geometry.
The default Aria room has 20,048 visible model triangles and the default stage
has 22,912, before camera culling and excluding invisible pointer geometry.
These are scene-graph counts. Hardware frame times are still pending.

Aria's reference-room refinement raises the default room to 30,444 visible
triangles and the default stage to 23,764 by increasing the detail of Aria's
hair and wardrobe meshes. The same counting method applies.

Aria's floor uses two instanced batches for planks and grain. Outfit recolors
use the same replacement path as equipment changes and run only on taps.

Scene 1's six pose and animation controls share disc and stroke geometry and
hide during photo mode. Aria's idle pose and worn accessory hit volumes update
only in the active room, within the fixed close-up camera. Reduced Motion
suppresses ambient motion.

Scene 1 batches its wallpaper motif in one instanced mesh. Cabinet LEDs share
a diffuser geometry and material and use two non-shadow-casting cabinet
lights. Photo mode moves the two cabinet groups, including displayed items
and their pointer volumes, only while they are changing position.

All three wardrobe rooms now share the reference-room implementation, including
batched flooring and wallpaper, non-shadow-casting cabinet lights, and shared
control geometry. Only the active wardrobe room allocates its catalog models
and runs idle motion, accessory hit tracking and cabinet transitions.

Concert Stage has three independent joint-only idle poses and staggered
waves. Reduced Motion holds their standing poses. The four placeable speaker
models share housing, grille geometry and most materials. The active queue
keeps unplaced models hidden and persists placement with CORE scene state.

Concert Stage keeps one 64 × 64 pattern texture per surface. Textures are
generated only when a motif changes, and the replaced texture is disposed.
Curtain geometry and material are shared between the wings. A broad invisible
drag support keeps placed speakers responsive while final positions remain
clamped to the front lane.

The concert inventory uses separate support surfaces for speakers, spotlight
mounts and fixed-orientation microphone stands. The four stage spotlights
cast no shadows and contribute light only after their fixtures are placed.
Equipment housing geometry and materials are shared across the queue.

Stage spotlights and speaker motion are opt-in per item. Spotlight lenses and
beams animate independently while their fixture roots stay fixed, and inactive
lights and translucent beam meshes are hidden. Speaker motion affects only the
model inside its placement root. Reduced Motion holds lights and speakers in
static on states. Hardware timings remain pending.

A single stage power state now controls the existing lights and speakers and
selects one of two cached procedural music loops. Score changes and sound cues
are triggered by interactions rather than evaluated per frame.

With stage power on, the three visible performer rigs blend from idle into
alternating steps and upper-body movement at the show score tempo. Character
taps briefly override the pose of the selected rig. Only performers wearing
a fitted dress update costume geometry, using its existing shared updater.

The five stage decorations share box and star geometry where appropriate.
Only placed panels update their active display, and hanging stars rotate only
after a tap. Reduced Motion keeps LED displays stationary and settles stars
directly at the next orientation.

The bubble machine reuses a pool of twelve bubbles. Only visible bubbles
update or receive taps. The Encore lettering uses one instanced mesh and
the selected sign remains static between taps.

Surface-bound inventory items copy their existing box thumbnail once per
drag for pointer feedback outside valid placement surfaces. Valid surfaces
still use the scene's 3D proxy. The floating preview does not render an
additional 3D view or change placement checks.

The layered wardrobe top uses the tee as its upper torso surface and shares
the rig's existing sleeve parts. The new trim, face and prop details build on
scene load or equip, with no work added to per-frame updates.

## Burger Shop guided-exploration change

The Burger Shop now starts furnished and uses the established fixed camera. The universal resident rig,
shop access-grid walker, distance-gated resident poses, native frustum culling, and shared scene kit remain in use.
The additional waiter and all held food, serving models, and ingredient reveal layers are pooled at scene creation.
Fries, soda bubbles, character reactions and the register, mini fridge, sauce heart, free stools, plate,
bin and lamp effects use pooled scene-local meshes and bounded timers. Food is temporarily reserved during
its animation; the waiter and customer reactions do not change navigation or order state.
Reveal timing and automatic service are gameplay updates (not distance-throttled). No new rendering engine or
post-processing is introduced. The historical all-scene counts above predate this change; a fresh mobile WebGL
measurement (FPS, triangles and draw calls) and visual smoke test remain pending.

## Happy Teeth guided-exploration change

The clinic opens fully furnished with the existing fixed camera, resident rig, access-grid walking and
distance-gated character poses. The automatic visit coordinator reuses the clinic flow, pooled brush/mirror
props, payment and floor spill helpers. Shared equipment is serialized until it has returned to its cart.
Tap effects are bounded timers with meshes created once, native frustum culling, and no new render pipeline;
chair effects do not alter patient seating or the automatic lift. All service timing remains independent of
viewer distance. A mobile visual smoke test and fresh FPS, draw-call and triangle measurements remain pending.

## Beauty Salon guided-exploration change

The salon opens fully furnished with the existing fixed camera, resident rig, access-grid walking and
distance-gated resident poses. The automatic visit coordinator serializes access to the shared wash basin
and flying comb, and waits for the styling chair to return before departure. Optional taps animate only
decorative display models, pooled accessory replicas and particles; service water, tools and chair state remain
controlled by the visit flow. The shared render pipeline and native frustum culling are unchanged. Timed
service updates cannot be distance-throttled. Browser/mobile visual inspection and fresh FPS, draw-call and
triangle measurements are pending.

## Family Massage guided-exploration change

The ryokan opens fully furnished with the existing fixed camera, universal resident rig, distance-gated
poses, and access-grid walking. The visit coordinator automatically schedules shoe removal, adult massage,
child foot baths, tea and departure. Shared bath stones wait for the previous return flight; tea refill uses
the existing timer and cup logic. Separate, bounded cosmetic animations use scene-local pooled display props,
petals, rings and hearts, native frustum culling, and the existing renderer. Treatment timing is not
distance-throttled. Mobile WebGL smoke testing and fresh FPS, triangle and draw-call measurements remain pending.

## Laundry guided-exploration change

The laundromat opens furnished with fixed camera, resident rig and existing access-grid walking.
The visit coordinator automatically advances ready customers through two washers, two dryers and
one iron station, preserving machine ownership and waiting for arrival and transfers to finish.
Cosmetic bubbles and socks use bounded timers and scene-local reusable meshes; the display clothes,
bin and decorative reactions reuse existing models. The service drum and iron have independent
transforms; no new render pipeline or per-frame mesh creation is introduced. Service scheduling
is not distance-throttled. A mobile WebGL smoke test and fresh FPS, draw-call and triangle
measurements remain pending.

## City Night Concert — Phase 1

The Wardrobe & Concert area has a fifth independent fixed-camera scene: a nighttime pedestrian
shopping avenue. It uses static per-building and per-street-prop batches with shared box geometry,
two shared materials, conservative instance bounds and native frustum culling. No cosmetic updates
or player collision are needed yet. The wide landscape frame shows the street and facades while
reserving an open central footprint for the forthcoming stage. The original four factories,
outfit persistence and indoor concert remain unchanged. No post-processing or additional shadow
lights are introduced. At Phase 1, performers, audience, interactive equipment and final thumbnail were deferred. Mobile visual and GPU performance checks remain pending.

## City Night Concert — Phase 2

The outdoor scene now builds a .28 m portable deck, three performer positions, static PA cabinets
and microphone stands, with a closer fixed landscape camera. It reuses the existing game-camera
outfit map, Universal Humanoid builder, costume update, concert pose smoother and original music.
No duplicated choreography or new per-frame geometry/material allocation. Performer updates are
not distance-throttled because the three actors are the interactive focal subjects, and each scene
owns/disposes its actor instances. Static street batches remain unchanged. A single non-shadow
frontal fill improves face readability; dynamic lighting, audience, equipment taps and final
thumbnail are still deferred. Browser visual and mobile GPU checks remain pending.

## City Night Concert — Phase 3

The city screens now use scene-local 64 × 48 procedural LED textures with four original motifs
and slow crossfades. Pixel arrays and geometry are allocated at build time; uploads are quantized
during transitions, with the shared cosmetic distance gate applied per screen. Static building
instances remain batched. Two non-shadow spotlight fixtures on the stage sweep in smooth arcs;
their lights and transparent beam meshes reuse transforms and materials. A shared small radial
texture creates inexpensive warm sidewalk pools and colored street/stage light spill instead of
adding street lights, reflection render passes or post-processing. Light color transitions and
intensity variation are gradual; reduced motion retains steady lights and still billboard artwork.
Stage lighting is a focal effect and updates at normal cadence. The existing indoor concert is
unchanged. Browser visual verification and device GPU/frame-rate measurements remain pending.

## City Night Concert — Phase 4

The scene now has 44 decorative fans in nine shared instanced meshes, arranged in side,
rear and foreground wing sections with the camera-to-performer sightlines kept clear.
The specialized crowd representation follows the indoor concert's low-poly audience
approach rather than allocating 44 Universal Humanoid rigs; this is a mobile rendering
trade-off for non-interactive background characters. Cheer, clap, dance, camera-phone
and lightstick poses run in place and reuse instance matrices, with conservative
bounds and a cosmetic distance gate. Six individual public pedestrians use the
Universal Humanoid Character Builder, distance-driven shared walk gait and disjoint
sidewalk patrols. Paths bend around lamp bases; each pedestrian pauses, faces the
concert and resumes. Travel is never distance-throttled, but cosmetic joint updates
accumulate actual travel and time between gated poses. Reduced motion holds both
crowd and public NPCs stationary. No extra render passes, shadows or per-frame
geometry creation were added. Shop interior navigation and interactive kiosks are
not included. Hardware visual, FPS, triangle and draw-call measurement remain pending.

## City Night Concert — Phase 5

Optional scene-local taps switch between three original procedural music arrangements
and adjust the shared choreography tempo; all performers and pedestrians continue
automatically. Lighting palettes and billboard motifs can be changed manually,
with gradual transitions in normal motion. Animated shop windows retain their
existing instanced architecture. The audience reacts as a group. Two compact
stage machines, a balloon cart with one reusable humanoid vendor and a toy robot
offer short, repeatable responses. Bubble, confetti and balloon effects reuse
18, 24 and 5 allocated meshes, respectively; rapid taps restart rather than
stack bursts. Reduced motion presents still effects and poses. No new lights,
render passes or per-frame geometry/material creation are added. Browser visual
and mobile GPU measurements remain pending.

## City Night Concert — Phase 6

The first visit uses CORE's standard five-second, fade-through-black scene
introduction with a modest forward camera motion, audience cheer and bubbles;
the normal fixed camera is restored before player interaction. The gold star on
the stage apron is an optional encore, using CORE's temporary scene ride and
existing cancel control. It smoothly frames all three performers, blends their
celebration poses through the existing shared pose smoother, and returns to the
automatic concert. Reduced motion keeps the camera fixed for both sequences.
No extra camera or render loop is introduced. The scene menu thumbnail is an
offline render of the actual scene geometry and reference camera, with
approximate lighting rather than a browser screenshot. Visual device testing
and hardware performance measurements remain pending.
