# CORE-A environment systems

## Selective soft shadows

Import `createSoftShadows` from `core/soft-shadows.js`.

```js
const shadows = createSoftShadows(THREE, {
  scene, ground, name: 'Scene soft shadows',
  objects: [{object: tree, rx: 1.4, rz: .94, dx: .48, dz: -.25}],
});
```

Use selected large roots only. The system allocates one batched mesh and
one small procedural texture per scene, with fixed tessellation and cached
moving patches. Hidden roots (including children of hidden inventory roots)
collapse to zero. The ground sampler is terrain-aware; optional `heightAt`
sets the final world-space shadow elevation for water or raised decks and
can be overridden per object. `color` and `opacity` are optional. Call
`update()` after animation, reset and state restoration. Scene disposal owns
the mesh, geometry and material texture. No real-time shadow maps required.

## Interactive clouds

Import `createInteractiveClouds` from `core/interactive-clouds.js`.

```js
const clock = createEnvironmentClock(reducedMotion);
const clouds = createInteractiveClouds(THREE, {
  scene, sceneId: 'new-scene', mesh, matte, round, batchParts, clock,
  positions: [[-12,7,-14],[0,8,-18],[12,7,-14]],
});
```

The supplied geometry and material factories keep resources scene-local.
The model recipe supports optional lobes, scale, color, name, ID prefix,
horizontal bounds, initial speed and speed increment. Integrate
`clouds.dragTargets` in the scene drag target array, not inventory.
Clouds use CORE free-position drag; Y and Z are fixed. Automatic drifting
pauses during dragging and resumes from the released position. Call
`clouds.pose()` as the existing environment clock advances;
`clouds.captureState()` stores drift origins and
`clouds.restoreState(offsets)` restores them after restoring clock time.
Reset the clock before `clouds.reset()`. Reduced motion is inherited from
the supplied clock. Both Rabbit Hill and Duck Pond preserve their original
cloud geometry, speeds, bounds, names and IDs.

## Scope

Scene terrain, local decoration, object placement and gameplay remain
scene-owned. Both scenes share the environment systems without changing
existing inventory, interaction design or camera composition.

## Mechanical and wind response (Phase 3D)

Import `createRotationalAnimation`, `createPendulumAnimation`, and
`createWindResponse` from `core/mechanical-animation.js`. The rotational
controller smoothly approaches a target angular speed (radians per second);
assign its returned angle to the appropriate local pivot axis. The pendulum
controller returns a bounded sinusoidal angle with a smoothly responding
amplitude. Both expose reset and capture/restore.

A scene-owned wind controller advances once per gameplay update and exposes
`strength`, `time`, and integrated `travel`. Use the same strength for blade
speed, flexible vegetation, flight offsets and pendulum intensity. Calling
`gust()` adds a bounded impulse that decays automatically. A cloud clock can
expose `wind.travel` via a time getter; the existing cloud drag contract is
unchanged. Persist wind before restoring dependent objects.

The optional scoped `startSceneRide({sample,duration,transition})` service
uses `core/scene-ride.js` for temporary moving viewpoints. The sample callback
fills world-space eye and look vectors and returns false when unavailable.
The game locks interaction while riding and restores the pre-ride pose on
completion, explicit exit, pause, or scene change. The scene retains its own
mechanical state, not the camera session.

### Final integration checklist

For a standalone wind-responsive playset, use one wind clock for the scene,
advance it only in the active scene, and restore/reset its state together with
the rotational and pendulum clocks. Use existing interaction callbacks for
cinematic previews, but keep camera rides exclusive to gameplay. Validate
assembled object bounds at the reference and ultrawide aspect ratios; check
queue placement, collision snapping, decorative overlap, and scene-state
round trips. Separate CPU scene-graph benchmarks from measured GPU/device FPS.

Windmill Meadow uses a scene-local reversible four-second sunset/night blend,
including sky, fog, lighting, stars and shadow opacity. Sun and moon are tap
targets; the transition is serializable and independent of the wind clock.
Wind chimes reuse pendulum animation and the spatial cue service; the
scarecrow uses a timed local joint pose. Tapping either rotor group starts a
seven-second shared windmill speed boost. Kite flight lasts fifteen seconds
with a held pose on either side of the flight. Inventory now has fourteen roots.

### Windmill Meadow audio

Scene 3 uses its own original six-beat score and procedural Web Audio cues in
`areas/flower-garden/windmill-meadow-audio.js`. Wildlife, feeding, mechanisms,
kite descent and sky transitions use distinct cues; successful taps suppress the
generic interaction tone to avoid doubling. Outdoor object cues use spatial
mixing; periodic quiet breeze or crickets follow the sunset/night state.
The existing CORE audio service handles mute, playback and scene lifecycle.
No new audio assets or audio contexts are needed.
