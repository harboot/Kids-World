# Interactive scenes

Each area registers an ordered list of independent scene factories. CORE
builds the selected scene, applies its fixed camera, and fades between scenes.
The outgoing scene is disposed and its supported page-session state is
restored if the player returns. See the [area contract](area-development.md),
[scene template](scene-template.md), and [scene state](scene-state.md).

## Tap and drag

- Register tap targets as `{ id, sceneId, object, onTap, silent?, enabled? }`.
  Use an existing Three.js mesh or group. Picking includes its descendants.
  The callback receives `{ hit, scene }` and can return `false` to reject
  the action and suppress the default sound.
- Register drag targets and drop zones on the same scene. Start with
  `{ id, sceneId, object }` for the target and add drag hooks as needed.
  A zone supplies `accepts(target)` and `onDrop(target, hit)`. CORE restores
  the starting transform before the drop callback so the area can place,
  hide, or consume the object. Invalid or canceled drags restore the source.
- Use `dragSurface` for surface-following props. Share the placement footprint
  and bounds between an inventory item and its placed drag target. See
  [object queue](object-queue.md) and [water surfaces](water-surface.md).

Tap and drag resolution is event-driven. Moving past the drag threshold
suppresses a tap. Pause, scene transitions and unload cancel pending gestures.
Keep interactive targets clear of the HUD and easily reachable at 16:9 and
ultrawide landscape sizes. The portrait gate pauses play until the device
returns to landscape.

## Verification

Exercise accepted and rejected drops, taps on placed objects, photo-mode input
lock, and scene revisits. Test both touch and mouse where possible. Home Decor
provides examples of wall and floor placement, and Rabbit Hill provides
examples of terrain placement and repeatable interactions.

The [original migration notes](https://github.com/harboot/Kids-World/blob/581706e582a4f9b48db4fecc310f0cd43550e02c/docs/interactive-scenes.md)
record the transition from the exploration map.
