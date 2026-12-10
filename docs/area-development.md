# Area development

Kids World uses independent fixed-camera playsets. See `areas/flower-garden/index.js` and `rabbit-hill-scene.js` for the current example.

- Create an area folder and static `metadata.js` with matching ID, title, heading, description, loading message, canvas label, theme color, and a positive `sceneCount`. Define the ordered scene IDs and titles in `scenes` to match the factories. Map dimensions, player spawn and completion revisions are no longer part of the area contract.
- Register the area in `game.js` using a literal lazy import and a 480 × 270 JPEG thumbnail (25 KB maximum).
- The area definition exposes synchronous `load()` returning `sceneFactories: [{ id, build(context) }]`, matching metadata `sceneCount`. A factory builds only when selected, using the provided `context.scene`, `signal`, and `onCleanup`. Use `createSceneTemplate(...).complete({ tapTargets, dragTargets, dropZones, inventory, intro, tutorial, update, reset, unload, captureState, restoreState })` (hooks and arrays optional; capture/restore hooks must be paired). See [scene template](scene-template.md). Config must declare the matching ID, fixed camera position/target, `renderScene: context.scene`, and optional framing. Targets must belong to that scene. Leaving a scene aborts its signal and disposes resources; revisiting rebuilds and restores page-session progress. Player progress resets only on page refresh. The internal reset API remains available for assembled benchmark scenes. Scene modules use static imports within the lazy-loaded area; geometry construction is deferred to selection.
- Use the CORE interaction, placement, animation, attraction and spawning helpers. No player, movement, driving, drone or mission systems.
- Shared scene modules (math, audio cues, lighting, kit, inventory, lifecycle, terrain, batcher) are summarised in [shared scene modules](core-scene-modules.md).
- Build procedural sound cues with `core/audio-cues.js` (`note`, `noise`, `tone`, `bell`, `createCuePlayer`, `playSpatialCue`) and use `core/math.js` (`clamp`, `lerp`, `smooth`) instead of redefining these helpers per scene. Area audio modules keep only their cue and music data plus any scene-specific variants.
- Start each scene with `setupSceneLighting` (`core/scene-lighting.js`: sky, fog, hemisphere and sun) and `createSceneKit` (`core/scene-kit.js`: cached `matte` materials, `mesh`, and shared `box`/`round`/`facet` primitives; pass `flatShading: true` for faceted scenes). Override the shared defaults only for a documented visual reason.
- List movable props with `createObjectInventory` (`core/object-inventory.js`): `add(id, object, {x, z, footprint, margin, overlap, snap, shadow, constrain, enabled, data})` registers the footprint, builds the drag target and serves one ground drop zone that resolves collisions. Use it for plain placeable props; the Vegetable Garden uses it too (per-prop `constrain`, `enabled`, `data`); Little Farm animals stay local.
- Keep local models with their scenes; share models only when reusable. Use the current geometry guidelines and measure actual rendering performance.
- Use relative imports and module-relative asset URLs so PWA dependency checks can resolve the complete graph.

## Validation

Run `npm ci` first (it installs `acorn`, which the PWA tests need; see [local setup and CI](core-scene-modules.md#local-setup-and-ci)) and select tests for the changed scene and its consumers. Use
`node --test` when changes affect the game shell, release or multiple systems
with uncertain dependencies.

After changing area files, generate area statistics first. For runtime changes,
regenerate and check the PWA release files. Markdown edits are outside the
PWA runtime inventory.

```sh
node scripts/generate-area-stats.mjs
node scripts/generate-area-stats.mjs --check
node scripts/generate-pwa-manifest.mjs
node scripts/generate-pwa-manifest.mjs --check
```

See [performance standards](core-performance.md) and the
[regression checklist](performance-baseline.md#regression-checklist).

## Area examples

Rabbit Hill example: the scene composes terrain, local props and actors. `garden-rabbits.js` owns feeding and drag state, `rabbit-hill-rabbit-pose.js` owns scene-specific poses, and `rabbit-hill-carrots.js` builds local produce. The reusable articulated rabbit model remains in `core/objects/rabbits.js`; do not move scene-specific assets into CORE by default.

Statistics aggregate registered scene counts (total, public and hidden) without constructing scene geometry. The stats page exports one selected scene at a time, in factory order, as a standalone Three.js ObjectLoader JSON. `exportArea(id, sceneIndex)` uses zero-based indices, builds only that scene, and disposes its resources after export. The default single-scene API retains the previous filename; explicit selection includes the scene ID.

Wardrobe & Concert shares performer definitions and the Universal Humanoid Rig
between the dressing rooms and the stage. For the wardrobe phase, fit tops and
bottoms to the torso/hip and limb joints, mount headwear on `head`, use
`leftHand` or `rightHand` for carried props, and use the paired ankles or
`leftFoot`/`rightFoot` sockets for footwear, according to the equipment type.
Keep outfit assets and fit offsets in the area, without changing the shared rig.
- Use `createGroundMesh(THREE, {size, segments, height, tint, offsetZ, flatShading, name})` (`core/terrain.js`) for vertex-coloured PlaneGeometry ground: `size`/`segments` are `[w, d]` pairs, `height(x, z)` gives ground Y and `tint(x, z, color)` writes the vertex colour. `offsetZ` shifts the plane toward -Z. Farm, Rabbit Hill, Windmill Meadow and Vegetable Garden use it; Duck Pond builds a custom shore mesh and stays local.
- Use `createInstanceBatcher(THREE)` (`core/objects/instance-batcher.js`, formerly the flower-garden garden batcher) to merge repeated solid-colour Lambert meshes of a built group into per-instance-coloured `InstancedMesh`es. It is intentionally separate from `createStaticObjectBatch` (`core/objects/static-batch.js`): the batcher post-processes finished meshes, while the static batch collects declarative parts before any mesh exists and adds spatial buckets, distance culling and collision hooks. Merging them would force one input model onto the other.
- Home Decor residents (dad, mom, child in kitchen, bedroom, storage and living room) already come from `createResidentPerson` (`core/room/resident-animations.js`), which builds on `core/humanoid` (character builder, rig and `walk.js`); no migration is needed. The cat is a non-humanoid animal model and stays in `core/room/cat-model.js`.
- Use `createAmbientCue` (`core/scene-lifecycle.js`) for repeating ambient sounds: `{first, interval, cues, play}` with `update(dt)`, `reset()`, `captureState()` and `restoreState()`. Combine modules that all expose reset/captureState/restoreState with `composeLifecycle({name: module})`; state is stored under each module's name.
- Little Town (`areas/little-town`) is a role-play area of five shop rooms. `shop-room.js` wraps `createRoomScene` with a wide room whose left, back and right walls are visible (`rightWall: true` in `createRoomEngine`; the front stays open) and a camera on the center axis (`x = 0`) that stays fixed through decorating. Floor pieces use `createFurniturePlacement(...).item(id, name, home, footprint, build, {turn})`; `turn` starts a piece rotated by that many quarter turns (the footprint is given unrotated). `createRoomEngine` also accepts `windowless`, `floorTiles: [a, b]` (checker floor), `doorStyle: 'glass'` and `doorTrimColor`; the Burger Shop uses them with a larger 13 × 7.2 room, tiled wainscot and a striped valance (`burger-shop-decor.js`) for a fast-food look. Phase 4A ships the Burger Shop room and its box; scenes 4-2 to 4-5 are empty shop rooms (`placeholder-shop-scene.js`) until their phases land.
<<<<<<< HEAD
- `createWallMount(..., {thickGuide: true})` draws the wall placement outline as a double line (dark 0.1 wide under bright yellow 0.05 wide) that stays readable on any wall color; Little Town enables it, Home Decor keeps the original thin line. The Burger Shop camera looks about 30 degrees down with a 40-degree vertical field of view (closer, side wall tops may crop at the front) and uses `photoMagnification: 1.2`.
- Burger Shop box (17 floor pieces, 5 wall pieces): counters and cabinets carry drawer fronts with handles on their +Z front only, so front and back read clearly; four table-and-chair sets, a fries station, drink machine, condiment stand, napkin dispenser, tray return, stools, trash bin and entrance mat fill the room. Footprints include drawer handles, and tests keep a body-wide aisle on both sides of the counters for the later visitor and staff service.
- Burger Shop people (`burger-shop-people.js`, `burger-shop-residents.js`): four kitchen staff (Grill Cook, Cashier, Fries Cook, Drinks Server) and a pool of six visitors, all universal humanoids driven by `core/room/resident-engine.js`; there is no waiter. `createShopRoom` accepts `createResidents`. Each staff member requests one endless job activity at their station (`grill`, `register`, `fries`, `drinks`) and takes the first reachable side from a per-role list (front/back/ends, in the furniture's local space), so they follow a station that is moved or turned and stay hidden until it is unpacked. Visitors (at most four inside) enter at the door, pick a table seat with `core/shop/access.js` (`createAccessMap` reachability plus `pickInteractionSide`), sit for a while with a light eating pose and leave; a seat whose table is moved or turned is given up. The visit gameplay loop (`core/shop/visit.js`) is not wired yet. `sit` activities accept `seatSide` to place the seated body over a chair beside the table.
=======
- `createWallMount(..., {thickGuide: true})` draws the wall placement outline as a double line (dark 0.1 wide under bright yellow 0.05 wide) that stays readable on any wall color; Little Town enables it, Home Decor keeps the original thin line. The Burger Shop camera looks about 30 degrees down, 20% nearer than its earlier pose (the near floor corners crop; the back wall and back floor stay in view), and uses `photoMagnification: 1.2`.
- Burger Shop box (19 floor pieces, 11 wall pieces): counters and cabinets carry drawer fronts with handles on their +Z front only, so front and back read clearly; four table-and-chair sets, a fries station, drink machine, condiment stand, napkin dispenser, tray return, stools, trash bin and entrance mat fill the room. Four kitchen cabinets share the serving counter's red drawered body and cream worktop (empty tops) and join it and each other through `core/room/cabinet-snaps.js` (`createKitchenCabinetSnaps`, shared with the Home Decor Cozy Kitchen). `registerMorph` plus `roomCorners` turn a straight cabinet dropped near a back corner into an L piece without drawers (`item(..., {shapes, onShape, shape})` in `furniture-placement.js`; shapes are saved as `id#shape`). Footprints include drawer handles, and tests keep a body-wide aisle on both sides of the counters for the later visitor and staff service.
- Home Decor cameras (all four scenes) are dollied in 20% along the line to their target with the same field of view, and set `photoMagnification: 1.2` (PHOTO is 1.2x the play view; the old default crop was about 1.72x of the old, farther view). At 16:9 and 21:9 only the nearest floor corner trims the bottom edge; the three walls stay in view. The Storage & Bathroom near side-wall tops may trim at 4:3.
- `createWallMount(..., {shared: {width, depth, minY, maxY, doorZ, doorTop}})` gives movable wall decor one large shared area on the upper part of the back, left and right walls (`decorate` items with `shared` ignore their own mounting rectangle): a decoration snaps to the wall under the pointer, turns to face the room, clamps inside the wall and the height range, and refuses the doorway and other decorations. Fixed mounts (door, window) are unchanged.
- `createRoomEngine({floorTiles})` accepts one checker pair or a list of pairs; with a list the room scene adds a `floor-color` tap target that cycles them (saved in `paint[2]`), like the wall colors.
>>>>>>> origin/main
- Floor tile schemes are soft, low-contrast pairs (sand, sage, grey-blue, blush, stone). `decorate` options may name `wall: 'right'` to start a shared-area decoration on the right wall.
