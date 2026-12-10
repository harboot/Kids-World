# Shared scene modules

Modules every independent scene should use before writing local helpers. Import them with relative paths. For when and how to apply them in a new area, see [area development](area-development.md). Behavior is covered by `tests/core-*.test.mjs`.

| Module | Purpose | Tests |
| --- | --- | --- |
| `core/math.js` | `clamp(value, min = 0, max = 1)`, `lerp(a, b, t)` and `smooth(t)` easing. Do not redefine them in scenes. | `core-math-audio-cues.test.mjs` |
| `core/audio-cues.js` | Procedural sound data: `note`, `noise`, `tone`, `bell`. `createCuePlayer(sounds, options)` plays named cues; `playSpatialCue(playCue, notes, source, {range, near, floorTolerance, eyeOffset, requireSource})` attenuates a cue by distance. Areas keep only cue and music data. | `core-math-audio-cues.test.mjs` |
| `core/scene-lighting.js` | `setupSceneLighting(THREE, scene, {sky, fog, fogColor, hemisphere: [sky, ground, intensity], sun: {color, intensity, position}})` sets the background, optional fog (`fog: [near, far]`, omit for indoor scenes) and the hemisphere and sun lights. Returns `{hemisphere, sun}` so a scene can animate them. | `core-scene-kit-lighting.test.mjs` |
| `core/scene-kit.js` | `createSceneKit(THREE, scene, {flatShading, material: 'lambert' \| 'standard'})` returns cached `matte(color)` materials, `mesh(...)` and lazily created `box`, `round` and `facet` unit geometries. Create it once per scene build. | `core-scene-kit-lighting.test.mjs` |
| `core/object-inventory.js` | `createObjectInventory(THREE, {sceneId, surface, constrainPosition})`. `add(id, object, {x, z, footprint, margin, dropMargin, overlap, snap, shadow, target, constrain, enabled, data})` registers a movable prop, its drag target, its footprint and one shared ground drop zone that resolves collisions. Vegetable Garden props use it with a per-prop `constrain`, `enabled` drop guard and `data` record fields (its cart keeps a local snap-to-road target); Little Farm animals stay local. | `core-object-inventory.test.mjs` |
| `core/scene-lifecycle.js` | `createAmbientCue({first, interval, cues, play})` schedules repeating ambient sounds with `update(dt)`, `reset()`, `captureState()` and `restoreState()`. `composeLifecycle({name: module})` combines modules that expose reset and state, storing each slice under its name. | `core-scene-lifecycle.test.mjs` |
| `core/terrain.js` | `createGroundMesh(THREE, {size, segments, height, tint, offsetZ, flatShading, name})` builds vertex-coloured plane ground. `size` and `segments` are `[w, d]`; `height(x, z)` gives Y; `tint(x, z, color)` writes the vertex colour. | `core-terrain.test.mjs` |
| `core/objects/instance-batcher.js` | `createInstanceBatcher(THREE)` merges repeated solid-colour Lambert meshes of a finished group into `InstancedMesh`es. It post-processes built meshes. `createStaticObjectBatch` (`static-batch.js`) instead collects declarative parts first and adds spatial buckets, distance culling and collision hooks. | `core-shared-models.test.mjs` |
| `core/shop/visit.js` | Little Town play loop without THREE: `createShopVisit({requests, defaults, required, onEvent})`. OPEN/CLOSED sign (`open()` fails with the missing required furniture, `close()` lets the running visit finish, `canDecorate()`), one active visitor, and a visit of ordered phases `arrive, request, serve, finish, leave, tidy` made of steps (`auto`, `tap`, `drag`, `choose`). `input(action, {target, item, choice})` advances on a match and otherwise changes nothing: no timers, penalties or scores. The scene calls `complete(stepId)` when a walk or cleaning animation ends and reads `bubble()` for the picture over the visitor. `nextAction()` gives the hand guide its single hint. Requests are data, so Burger, Dentist, Salon, Massage and Cafe differ only in their config. Implements `reset/captureState/restoreState` for `composeLifecycle`. | `core-shop-visit.test.mjs` |
| `core/shop/hand-guide.js` | `createHandGuide({source, delay = 4, enabled})`: `update(dt)` returns `source()` (for example `visit.nextAction`) after `delay` idle seconds; `notify()` on any input hides it. | `core-shop-visit.test.mjs` |
| `core/shop/access.js` | Floor-plan rules over footprints (`{x, z, radius}` or `{x, z, halfX, halfZ, angle}`). `pickInteractionSide(sides, {from, isBlocked, reachable})` picks the nearest open side by priority and distance and returns the sides it skipped, or `side: null`. `createAccessMap({bounds, cell, actorRadius, doors, targets, obstacles})` flood-fills from the primary door; `check({id, shape \| null})` returns `{valid, reason: 'bounds' \| 'door' \| 'target', ids}` so a placement that closes the door or the last side of required furniture is refused and the prop returns to its last valid spot. A layout already broken is never made worse, but can be repaired. Obstacles can be built from `object-inventory` records. | `core-shop-access.test.mjs` |

## Local setup and CI

The only runtime dependencies are vendored. Node.js 22 and the dev dependencies in `package-lock.json` are required for tests and release scripts. `acorn` is one of them: `scripts/pwa-dependencies.mjs` imports it to resolve the module graph, so `tests/pwa.test.mjs` and `generate-pwa-manifest.mjs` fail with `Cannot find package 'acorn'` in a fresh checkout that skipped installation.

```sh
npm ci                                      # installs acorn 8.15.0 and Playwright; use this, not npm install
node scripts/generate-area-stats.mjs --check
node scripts/generate-pwa-manifest.mjs --check
node --test
```

- Both workflows (`.github/workflows/area-stats.yml`, `performance-benchmark.yml`) run only manually via `workflow_dispatch`, never on commits, pushes or pull requests. When run, `actions/setup-node` runs Node 22 and `npm ci` runs before every script. Keep that order in any new workflow.
- In a container without a lockfile install step, `npm i --no-save acorn@8.15.0` is enough for the PWA tests, then run `node scripts/generate-pwa-manifest.mjs` if `--check` reports stale release files.
- Playwright browsers are needed only for `scripts/benchmark-browser.mjs`: `npx playwright install chromium`.
