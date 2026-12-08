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


## Unified scene contract (Phase 8E)

Start with the camera and ground template, then complete it once models and
targets have been created:

```js
const template = createSceneTemplate({
  id: 'new-scene', title: 'New Scene', renderScene: scene, ground,
});
const placement = createObjectPlacement(THREE, template.constrainPosition);
// Build local models and register their footprints and interactions.
return template.complete({
  tapTargets, dragTargets, dropZones,
  inventory: { order: ['tree', 'rabbit'], surface: terrainMesh },
  intro: { cues: [{ at: .55, run: () => animalReaction() }] },
  tutorial: { repetitions: 3, restMs: 5000 },
  update, reset, captureState, restoreState,
});
```

Inventory and introduction are opt-in; inventory tutorial uses the standard
drag gesture automatically unless `tutorial: false` is set. Intro defaults to
five seconds when supplied; override timings/camera as documented in
[scene-intro.md](scene-intro.md). The template validates lifecycle hook pairs,
builds ordered queue entries from existing targets using the same placement
constraint, and normalizes introduction and tutorial settings. Scene-specific
state remains in paired capture/restore hooks; no extra scene graph is retained.

Rabbit Hill is the reference implementation. New scenes must supply their own
terrain and models rather than duplicate its content.

For water scenes, see [CORE water surfaces and placement](water-surface.md). Reuse the standard arena constraint with a per-object surface policy, rather than introducing a separate drag engine.

Rabbit Hill uses the wide meadow override, matching Duck Pond's lateral parameters: vertical FOV 68°, maximum half-width 9.5, taper 1.12. Rabbit Hill retains the default depth of 9 units and the existing camera position; the maximum play width is 19 units and the front width is 11.2 units. Only the rear fence remains. CORE defaults are unchanged.

## CORE-A environment preset

Use `preset: 'wide-outdoor'` with `createSceneTemplate` for new outdoor playsets.
The preset sets vertical FOV to 68°, maximum half-width to 9.5 and taper to
1.12. The standard camera, target and depth remain unchanged. Explicit
`framing` and `arena` options override the preset; Duck Pond overrides
`minZ: -6.2`. Compact and indoor scenes can retain the standard preset.
Rabbit Hill and Duck Pond now share this preset without changing their layout.

See [CORE environment systems](environment-systems.md) for draggable clouds
and selective soft shadows.

### Close-up play framing (Little Farm pilot)

Little Farm opts in to a 48° reference vertical FOV (was 68°), with a 44° minimum
for ultrawide displays. `fitNarrow: true` preserves the reference horizontal
composition on narrower landscape tablets. The scene's ground taper and
front-side feed stations are adjusted to keep targets reachable; the tractor
has a safe parking range while its ride retains the full road.

The optional `framing.photoMagnification` sets PHOTO's final linear image
magnification relative to the play camera (Little Farm: 1.2). Other scenes
retain the previous crop by default. The transition, frame, crosshair, and
three camera angles are unchanged.

Windmill Meadow also opts in to the 48° / 1.2× close-up settings. Its slightly
higher camera target allows tall windmills, trees and sky interactions to stay
in the composition; its arena taper and foreground food/prop homes are adjusted
for the new view. Other scenes remain on their previous settings.

The rear meadow extends to z = -12 with a maximum half-width of 16;
background vegetation is positioned beyond the expanded playable ground.

Duck Pond uses 48° reference framing and 1.2× PHOTO magnification, with a
slightly elevated camera for pond and bridge visibility. Rear placement extends
to z = -12 and half-width 17; fence and background vegetation sit outside it.

Rabbit Hill uses the same 48° / 1.2× close-up framing, with an elevated
play camera, rear bounds at z = -12 and maximum half-width 17. Terrain,
trail, background fence and vegetation extend beyond the widened play area.

### Home Decor Storage & Bathroom

The scene uses a 12 × 6.8 indoor footprint and a higher, nearly frontal
camera to fit both rooms and their front doorway outlines in landscape.
A low cutaway divider preserves sightlines across both floors. The doorway
outlines are decorative lines outside the placement bounds.
