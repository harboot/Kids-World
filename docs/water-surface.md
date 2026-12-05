# CORE water surfaces and placement (Phase 2B)

Use `createWaterSurface(THREE,{parent,boundary,center,height,colors,radii})` for a simple star-shaped XZ polygon around an interior center. Supply ordered perimeter samples shared with the terrain shore. The returned `mesh` is opaque, upward-facing and has a flat elevation and vertex-color gradient. `signedDistance(x,z)` is positive in water, negative on land; `contains(x,z,margin)` tests wet clearance in world units. Boundary coordinates are scene-world XZ; keep the parent untransformed.

Use `createWaterRippleEngine(THREE,{parent,water,ambient,capacity,reducedMotion})`. Ambient entries contain `x,z,radius,duration,strength,phase`. Call `emit(x,z,{radius,duration,strength})` for a splash or tap; it returns false if the origin has insufficient wet clearance. Rings expand and fade, and their radius is conservatively clipped to the nearest shore. A fixed pool shares one geometry; the oldest cyclic transient slot is reused. Call `update(dt)` in the scene update, `reset()` on reset and `setTime(savedAmbientTime)` when restoring a scene. Transient ripples do not persist across scene visits. CORE scene disposal owns their resources. Reduced-motion mode hides ripples.

## Surface policy

`createSurfacePlacement(THREE,{constrainArena,ground,water,shoreWidth})` combines the standard scene arena, exact water boundary and existing object footprint solver. Types:

- `water`: within the shoreline, sampled at water height.
- `shore`: dry band immediately next to the shoreline, sampled at ground height.
- `land`: dry ground beyond the shore band.
- Arrays such as `['land','shore']` allow either; adjacent dry zones are treated as one continuous zone.

`constraint(type,margin)` returns a mutating vector constraint; it clamps the arena and snaps to the nearest valid offset boundary candidate. Margin is the world-space footprint clearance. It returns null if a legal position cannot be found; an impossible shore margin is rejected. `allows(x,z,type,margin)` tests surface eligibility, not arena/collision. Use the existing collision solver for overlapping props.

For queue and drag integration, place the terrain mesh and water mesh under one untransformed group (so rays hit either). Example:

```js
const policy = createSurfacePlacement(THREE, {
  constrainArena: template.constrainPosition, ground, water, shoreWidth: .82,
});
const target = policy.createTarget({
  id: 'duck', sceneId: 'duck-pond', object: duck, surface: placementSurface,
  allowed: 'water', footprint: .24,
});
const targets = [target];
const zone = policy.createDropZone({id:'pond-drop',sceneId:'duck-pond',surface:placementSurface,targets});
return template.complete({
  dragTargets: targets, dropZones: [zone],
  inventory: {order: ['duck'], surface: placementSurface},
});
```

For a rect footprint, the default surface margin is its circumscribed radius. Optional `margin`, `arenaMargin`, `positionOffset`, and `onPlaced` let the area tune its object. Register fixed major obstacles via `policy.collision.register`. The same rule is used for queue preview and existing-object dragging; accepted drops additionally resolve footprint collision or return to the previous state. Existing ground-only scenes keep using the unchanged default constraint.

Duck Pond uses an .82-world-unit dry shore band, exact shoreline distances and a three-source ambient ripple loop. Its water tap emits a transient ring; animal models and inventory arrive in 2C.
