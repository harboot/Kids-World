# CORE performance standards

Independent scenes render and animate only the active playset. Use the fixed camera framing, object-distance helpers and native Three.js frustum culling. Reuse geometry and materials, batch repeated static forms where useful, avoid per-frame allocations, and verify actual frame time, triangles, and draw calls on representative mobile hardware.

Use the shared animation distance gate only for cosmetic updates that can safely be throttled. Keep gameplay state, object animation timing, and interactions correct. Do not introduce legacy player collision or room-culling systems into independent scenes. Use object placement footprints for major props and forgiving drag/drop constraints.

Measure with the existing FPS view and check reset, interactions, camera pan and zoom, and resource disposal on scene changes. Refer to the geometry guidelines for model construction.
