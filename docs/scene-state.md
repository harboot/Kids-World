# CORE scene state (Phase 8D)

CORE retains only page-session data keyed by area and scene ID, not inactive
scene graphs. It captures queue cursor, queued root position/quaternion/scale
and visibility, and completed introduction status. Navigation releases the
previous scene and builds/restores the destination. Returning from the area
menu also restores the arrangement. Refresh creates a fresh state manager.

For scene-owned activities, implement paired optional hooks:

```js
return {
  config, objectQueue, update, reset,
  captureState() { return { score, actorHome: [x, z] }; },
  restoreState(state) { /* restore activity and actor state */ },
};
```

Return only structured-cloneable plain data, not Three.js objects, materials,
functions or DOM references. Restore after normal scene reset; CORE restores
queued transforms first. Rabbit Hill captures rabbit home and feeding clocks,
carrot respawn, apple collection/fall state, squirrel reaction and environment
clock. Transient pointer gestures are canceled; tutorial completion follows
queue progress. Export and benchmark do not mount gameplay queues.

If the queue ID/order differs on rebuild, discard the incompatible snapshot.
No localStorage, disk persistence or save files.
