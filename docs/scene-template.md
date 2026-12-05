# CORE scene template

Use `createSceneTemplate` from `core/scene-template.js` for new independent scenes. Rabbit Hill is the reference, not a mandatory visual theme.

## Standard layout (world units)

| Property | Default |
| --- | --- |
| Camera position (X,Y,Z) | (0, 4.1, 9.5) |
| Camera target | (0, 0.95, -1.7) |
| Landscape reference | 16:9 |
| Vertical FOV | 62° (minimum 48° for wide screens) |
| Play depth | Z -4.5 to +4.5 (9 units) |
| Maximum play width | 17 units |
| Width at front (+4.5) | 9.9 units |
| Half-width at Z | min(8.5, (9.5 - Z) × 0.99) |

X is left/right, Y height, +Z is toward the camera. The playable ground footprint is bounded; visual terrain can extend beyond it to fill the frame. At 16:9, keep touch target centers away from the HUD and edges, with foreground, middle and background layers. Wider screens use CORE's existing scene framing. The footprint is a placement policy, not a guarantee that tall objects cannot cross the screen edge; validate projected touch target centers and use footprint margins.

## Usage

```js
const { config, constrainPosition } = createSceneTemplate({
  id: 'new-scene', title: 'New Scene', renderScene: scene, ground,
});
const placement = createObjectPlacement(THREE, constrainPosition);
// Register object footprints; use constrainPosition for drag targets.
// Return config alongside the scene, tapTargets, dragTargets, dropZones,
// update and reset in the existing scene factory contract.
```

Override position, target, framing or arena when an indoor or otherwise specialized scene needs it. If the camera moves, explicitly review arena taper and safe screen bounds. Terrain height sampling, decoration, lighting, environment and scene-specific behavior remain local. No fixed ground mesh, fence or visible guide lines are generated. Do not copy Rabbit Hill's objects into new scenes. Validate landscape framing at 16:9 and ultrawide aspect ratios.
