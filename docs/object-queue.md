# CORE sequential object queue (Phase 7C)

An independent scene may return an optional `objectQueue` array from its factory.
The live game mounts it on scene change; scenes that omit it are unchanged. The
exporter and benchmark still build the complete scene. Phase 7D will opt Rabbit Hill in.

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

The queue owns ordering and visibility. A single current model preview is generated
with the existing renderer (once per item, no second WebGL context, no new texture
assets). Drag the preview into the play area. The ground adapter rejects clearly
out-of-bounds drops and uses CORE collision snapping. Rejected drops do not advance
the queue. Previously placed roots remain normal scene objects; tap/drag picking
ignores hidden roots. The box disappears at completion and is hidden in camera mode.
Pointer cancellation, pause, scene switching and reset clear the drag preview.

Scene author responsibilities: register all footprints with the same placement
solver; select only independent roots, not both a parent and its child; avoid
autonomously revealing queued roots or moving them after placement; synchronize actor
home positions and gated behavior in onPlaced. Use a custom item.place(point, hit)
for specialized object logic; return false to reject without side effects. Preserve
the normal scene reset for exports and benchmark. The queue doesn't own or dispose
model geometry/materials, and previews are not persisted.
