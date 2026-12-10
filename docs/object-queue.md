# CORE sequential object queue (Phase 8B)

An independent scene may return an optional `objectQueue` array from its factory.
The live game mounts it on scene change; scenes that omit it are unchanged. The
exporter and benchmark build the complete scene.

```js
import { createQueuedGroundItem } from '../../core/object-queue.js';

// object is the actual registered scene root (not a second copy).
const objectQueue = [
  createQueuedGroundItem({
    id: 'first-prop', object: prop, surface: terrainMesh,
    placement, constrainPosition, margin: .4,
    onPlaced(root) { /* synchronize scene-owned actor home/state if needed */ },
  }),
];
return { config, objectQueue, tapTargets, dragTargets, dropZones, update, reset };
```

For scenes with registered drag targets and ground drop zones, the preferred
Phase 8B adapter needs only an ordered list of drag IDs:

```js
import { createObjectQueueFromDragTargets } from '../../core/object-queue.js';

const objectQueue = createObjectQueueFromDragTargets({
  order: ['tree', 'rabbit'],
  dragTargets, dropZones, surface: terrainMesh, constrainPosition,
});
```

It validates the order and roots, uses the same terrain and drop zones as
ordinary dragging, and clamps drops to the nearest arena boundary.
The scene owns the list order and placement behavior; no duplicate collision
or animal-state logic is needed.

The queue owns ordering and visibility. A single current model preview is generated
with the existing renderer (once per item, no second WebGL context, no new texture
assets). CORE automatically centers each visible model, fitting its largest projected
dimension to 80% of the square preview. Hidden effects and hidden child groups
are excluded, and instanced batches are measured per instance. The world
model scale and drag proxy scale remain unchanged. Drag the preview into the play area. Ground placement clamps to the arena and uses CORE collision snapping. A surface-bound item shows a floating copy of its box thumbnail when the pointer has no valid surface hit, then uses the 3D placement proxy over the surface.
Releases outside the canvas or over the HUD still cancel. Rejected drops do not advance
the queue. Previously placed roots remain normal scene objects; tap/drag picking
ignores hidden roots. The box disappears at completion and is hidden in camera mode.
Pointer cancellation, pause and scene switching clear the drag proxy. A single temporary 3D clone follows the pointer in the actual scene, clamped to the same playable bounds and target margin as ordinary dragging; the original root becomes visible only on accepted placement. An animated hand demonstrates the gesture without moving any model: three repetitions, five seconds of rest, then repeat until the first accepted drop. The first-visit five-second scene intro previews the assembled playset with animal animations and fades to the inventory at full black. The queue cursor and transforms are captured by CORE Scene State Manager; inactive scene graphs are disposed and rebuilt on return. Refresh starts a new session.

Scene author responsibilities: register all footprints with the same placement
solver; select only independent roots, not both a parent and its child; avoid
autonomously revealing queued roots or moving them after placement; synchronize actor
home positions and gated behavior in onPlaced. For custom queue entries, provide constrainPreview(point) to constrain the dragged proxy in place, and use item.place(point, hit)
for specialized object logic; return false to reject without side effects. Preserve
the normal scene reset for exports and benchmark. The queue doesn't own or dispose
model geometry/materials, and previews are not persisted.


Rabbit Hill uses its existing drop zones to preserve footprint snapping and rabbit
home updates. Sequence: apple tree, two meadow trees, five decoration groups,
basket, three rabbits and squirrel. Terrain, path, fence, scenery, planted carrots
and burrow remain in place. Apples and carrots are repeatable activity items, not
separate inventory entries. Hidden rabbits are excluded from food attraction and
their contact shadows are hidden; placed actors remain interactive.
