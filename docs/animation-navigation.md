# CORE-B animation, navigation and interaction sequences

## Shared animation primitives

Import from `core/object-animation.js`. These are pure samples, not
independent animation loops. Scene rigs decide which joints and objects move.

- `wave(time, frequency, amplitude, phase)`: idle/locomotion oscillation.
- `arc(progress)`, `jumpHeight(progress,height,hops)`, `easedHop`: leap/hop height.
- `shakeAngle`, `rockingAngle`, `wingFlap`: sinusoidal motion with an envelope.
- `actionEnvelope(time,duration,attack,release)`: fade in/out (peek, wave, flight).
- `faceTargetYaw`, `interpolateYaw`, `smoothTurn`: shortest-angle rotation.
- `blendPose(closed,open,progress)`: smoothly interpolate a joint or bloom.
- `orbitPoint(angle,rx,rz,cx,cz)`: local circular/elliptical position.

Keep existing `createObjectAction` for single action clocks. Use existing
scene update loop and reduced-motion policy; never create per-object timers.

## Interaction sequences

```js
const sequence = createInteractionSequence({
  duration: 3, available: () => root.visible,
  markers: [{ at: 1, run: () => playCue(notes) }],
});
sequence.start(); // duplicate starts rejected unless restart:true
sequence.update(dt);
const t = sequence.time; // 0 when inactive
```

Import from `core/interaction-sequence.js`. Model adapters pose based on
elapsed time and `sequenceProgress(time,start,duration)`. Markers fire
once in time order even if a frame spans several; reset/restore never
replays old markers. A hidden/unavailable root cancels the sequence on
update. Store `captureState()` and restore with `restoreState(value)`.
Sequences are scene-owned and cease advancing on unload.

Koi land in staggered sequence, willow peek/fisherman wave and lily close
use shared clocks. Duckling camera turn uses shared pose timing before the
existing wing action. Rabbit tap actions retain their existing action clock.

## Navigation and movement

```js
const nav = createAnimalNavigator(THREE, {
  boundary: [[-5,-5],[5,-5],[5,5],[-5,5]],
  contains: (x,z,radius) => surfaceAllows(x,z,radius),
  heightAt: ground, collision: placement, actors,
  arenaContains, // optional arena policy
});
const motion = createAnimalMotion({ nav, heightAt: ground });
motion.routeTo(actor, target, {exact:true});
motion.followRoute(actor, dt);
```

Import from `core/animal-navigation.js` and `core/animal-motion.js`.
Actors provide root, radius, speed and local movement state (path, moving,
blocked, reroute). Grid planning runs on demand; continuous clearance checks
respect footprint, surface and arena. The scene supplies bounded time steps
and collision rules. `route`, `cruise`, `clear` and `line` work for land
or water; chooseWanderGoal tries caller-supplied goals. Return home by routing
to the saved home point. Chase a moving target with throttled replanning.
recordTrail/pointBehind provide a bounded leader trail for followers.
Approach/eating stay scene-owned, using existing CORE nearbyActors and
findAttractionPosition. The Rabbit Hill feeding choreography remains local
while using shared attraction and pose functions; Duck Pond uses the generic
route and motion adapter. Fixed paths and unique anatomy remain local.
