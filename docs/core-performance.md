# CORE performance standards for new areas

These standards apply to every new area and major area redesign. Reuse CORE rather than implementing duplicate culling or collision engines. Each area must explicitly integrate applicable features and document justified exceptions. CORE support does not mean every existing area or every object is automatically optimized. Visual quality, gameplay correctness and mobile responsiveness take precedence over arbitrary geometry limits.

## Phase 2 — Distance-based Animation Culling

Use [core/animation-distance.js](../core/animation-distance.js) for eligible cosmetic NPC and animal pose updates. Create one gate per independently animated actor, not one global gate.

| Distance (world units, XYZ) | Pose cadence |
| --- | --- |
| 0–25 | Native update cadence |
| 25–60 | Approximately 15 Hz |
| 60–115 | Approximately 5 Hz |
| Beyond 115 | Hold last cosmetic pose |

The gate uses 3-unit hysteresis around the thresholds. It does not increase an area's existing animation cadence. Invalid positions, missing viewer, nonpositive dt and forced updates fail open.

```js
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const shouldPose = createAnimationDistanceGate();
// In each actor's update, after movement and gameplay:
if (shouldPose(dt, player, actorWorldPosition, forcePose)) {
  applyCosmeticPose();
}
```

- Use positions in the same world coordinate system; do not compare a nested local position with the player's world position.
- Keep route progression, root movement, collision bounds, physics, audio, mission timers and interaction triggers independent of the gate.
- Accumulate actual traveled distance and elapsed time until the next gait pose update. Do not lose movement distance or advance gameplay only when posing.
- Force updates for reset, newly visible actors, critical interactions, freeze/thaw, mission choreography and any pose required for gameplay. Reset the gate via a forced update on reset. Preserve existing reduced-motion behavior.
- Verify normal play, alternate camera sequences and near/far transitions. Holding a pose is not the same as hiding a mesh.
- Reference: [Princess Gallery visitors](../areas/princess-gallery/visitors.js).

## Phase 3 — Distance-based Object Culling and spatial rendering

### Static batches and frustum culling (default)

Reuse [spatialBuckets](../core/object-distance.js) for geographically distributed repeated static geometry. Start with 32 × 32 XZ cells; consider 16–24 units for dense scenery only after measurement. Keep compact or small batches together (32–64 instances is a useful starting threshold, not a hard requirement). For multi-storey interiors consider room/floor-local grouping.

```js
import { spatialBuckets } from '../../core/object-distance.js';

const cells = spatialBuckets(entries, e => [
  e.matrix.elements[12], e.matrix.elements[14],
], 32);
for (const indices of cells) {
  const mesh = new THREE.InstancedMesh(geometry, material, indices.length);
  indices.forEach((source, i) => {
    mesh.setMatrixAt(i, entries[source].matrix);
    if (entries[source].color) mesh.setColorAt(i, entries[source].color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  scene.add(mesh);
}
```

Use a common batch coordinate system and preserve instance transforms, colors, material behavior, layers, visibility, shadow flags and render order. Keep transparent batches separate when splitting or combining would alter blending. Native Three.js frustum culling remains enabled; avoid unnecessarily global bounding spheres and `frustumCulled = false`. Dynamic batches need conservative bounds updated after movement/pose changes; do not treat them as static. Preserve animation pivots and IK-controlled parts when consolidating compatible rigid geometry. Do not merge solely by color or geometry when material behavior differs.

Use [chunkStaticGeometry](../core/spatial-geometry.js) for eligible static terrain and merged triangle geometry. It groups complete triangles by XZ centroid, preserving vertex attributes and material groups. Input must use ordinary buffer attributes, triangle-aligned nonoverlapping groups covering all triangles (or no groups); do not use it blindly for partial draw ranges, morph/skinned geometry or interleaved attributes. Keep original transforms/materials on each new mesh, preserve collision and terrain sampling, and dispose the replaced geometry only when no longer shared. Start with 32-unit cells, or 16 for dense terrain. Compare triangle reduction against draw-call growth.

### Optional distance cutoff for decoration

Use `registerDistanceBatch(scene, mesh, distance)` from [core/object-distance.js](../core/object-distance.js) only for immutable, non-shadow-casting decorative InstancedMesh batches with valid world-space bounds. Attach the mesh and finalize transforms before registration. The renderer handles temporary visibility and restores it after rendering; do not call the render wrapper from area updates. The cutoff uses the bounding sphere's nearest extent and 4-unit hysteresis. Normal player camera uses this feature; alternate cameras bypass it.

Choose a visual cutoff per asset (e.g. small grass 60, bushes 80 units as in Waterfall Valley). Do not apply a short cutoff to landmarks, terrain, collision-dependent visuals, mission objects, moving vehicles or shadow casters. Keep camera far and visual continuity intact. A zero distance-batch count does not mean native frustum chunking is disabled.

Optional [room-occlusion.js](../core/room-occlusion.js) is for explicitly enclosed exhibits with verified apertures and bounds; it is not a general-purpose occlusion engine. Preserve entrances, open roofs, upper walkways, alternate cameras, and visible protruding geometry. Do not copy a room's portal assumptions into unrelated areas.

References: [Waterfall Valley scenery](../areas/waterfall-valley/outdoors.js), [Arendelle terrain](../areas/arendelle-village/terrain.js), [Military Base batching](../areas/military-base/scenery.js), [Princess Gallery parts](../areas/princess-gallery/parts.js).

## Phase 4 — Collision Spatial Partitioning

Use [core/collision-grid.js](../core/collision-grid.js) for new areas with ordinary player obstacles. Start with 8 × 8 XZ cells and the actual CORE `PLAYER_RADIUS` (currently 0.34). This is a broad-phase candidate filter, not a new collision solver. Existing height, overlap, ground, ceiling and step logic remains authoritative.

Classify every collider explicitly:
- `staticCollision: true` only for immutable, finite, conservative XZ bounds.
- `dynamicCollision: true` for colliders whose finite conservative bounds are synchronized when they move (NPCs, moving props, etc.).
- Neither flag for special or unverified colliders: live fallback. Do not set both flags. Custom `touches(x,z)` must never report a hit outside the declared bounds expanded by player radius.

```js
import { createCollisionGrid } from '../../core/collision-grid.js';
import { PLAYER_RADIUS } from '../../core/movement.js';

// Inside load(), after all colliders are created and initially positioned:
const collisionGrid = createCollisionGrid(obstacles, {
  cellSize: 8, radius: PLAYER_RADIUS,
});
return {
  obstacles,
  collisionGrid,
  // Include the usual mission, interaction and other visit contracts.
  update(dt, player) {
    // Update moving colliders and their bounds here.
    collisionGrid.refreshDynamic();
  },
  reset() {
    // Restore all moving collider bounds here.
    collisionGrid.refreshDynamic();
  },
};
```

The grid expands bounds by player radius and indexes every intersected cell. Queries retain original obstacle order. Refresh scans registered dynamic colliders but only changes cell membership when coverage changes. Invalid or overly broad bounds remain fallback. A change to array length makes queries fall back to the full array; this is not an automatic rebuild.

- Keep obstacle array identity, entry identity, order and classification stable throughout the grid's lifetime. Never replace/reorder entries at the same length, mutate static bounds or add/remove colliders without rebuilding the grid and updating the returned visit's grid reference. Do not call refresh on an invalidated list.
- Refresh after all dynamic bound changes, including movement, teleport, interaction, reset and any callback that moves a collider, before the next player movement query. Do not tie collider refresh to cosmetic animation culling.
- Keep special ground/ceiling, lift, vehicle, animal and NPC navigation logic intact. The CORE grid currently optimizes the player obstacle queries in movement.js only; it does not automatically optimize separate vehicle or NPC collision loops. Use fallback until a separate integration is validated.
- Reference: [Princess Gallery visit](../areas/princess-gallery/index.js) and [visitor colliders](../areas/princess-gallery/visitors.js).

## Validation checklist for new areas

- Review applicable Phase 2, 3 and 4 integration before submitting the area. Record exceptions and reasons in the PR. Do not invent new shared thresholds without measurement.
- Use `?area=<id>&view=fps` on desktop and mobile. Compare identical camera position, direction, viewport, device, settings and comparable gameplay state. Sample looking down, long-range views, busiest locations, movement and interactions.
- Monitor average FPS, P95 frame interval, rendered triangles, draw calls, total scene triangles/meshes, distance batches, and collision counters. Rendering counts may include multiple passes; scene snapshots are not counts of visible pixels. A 60 FPS cap can hide additional headroom.
- `Collision candidates A / B` is broad-phase candidate count versus hypothetical full-list iteration for the same queries; `Collision tests` counts actual overlap calls after height filtering. `Indexed (S / D)` distinguishes static and dynamic colliders. These are per-frame samples, not direct CPU timing or proof of gameplay correctness. Counters are enabled in FPS mode only.
- Verify collision at cell boundaries (including negative coordinates), corners, stairs, elevated floors, moving NPCs, reset and teleport. Compare indexed and full-scan movement/floor results for representative cases. Check all missions, camera modes, lighting and visibility; ensure no disappearing assets or broken animation.
- Run relevant regression tests, `node --test`, area stats and PWA manifest checks as described in [area-development.md](area-development.md). Report unrun checks and verify main-branch deployment before interpreting browser results.

## Current scope

Phases 2 and 3 are integrated selectively, and all ten existing areas use the Phase 4 collision grid where applicable. The [CORE performance baseline](performance-baseline.md) records each area’s integration, intentional exceptions, verified results and pending manual measurements.

This standard covers Phases 2–4. Room occlusion remains an opt-in for enclosed exhibits with verified apertures and bounds.

## CORE cinematic timelines

Use [core/cinematic.js](../core/cinematic.js) for new camera-led mission sequences; see [CORE cinematic engine](cinematic.md). Scene cameras and timeline tracks reuse existing geometry and rigs. Keep visual changes in area callbacks, with no per-frame asset allocation. Force cinematic-critical poses rather than allowing cosmetic distance gates to delay them. Use the area lifetime signal and cancel active sequences on reset. No new FPS measurements are implied by migration.
