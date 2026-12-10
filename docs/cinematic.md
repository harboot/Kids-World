# CORE cinematic engine

`core/cinematic.js` provides a reusable, area-owned timeline for mission cinematics.
It uses the existing Three.js renderer, world update and interaction `guideCamera` service.
It has no audio, skip or reduced-motion policy; areas may keep existing behavior independently.

## Integration

Create once during area load. Supply the interaction's controls when playing; call `update(dt)` from the normal area update.
The engine owns a separate camera and the input lock; the player's original view is not moved.

```js
import { createCinematicEngine } from '../../core/cinematic.js';

const cinematic = createCinematicEngine({ THREE, hud: context.hud, signal: context.signal });
const sequence = {
  fadeIn: .18,
  fadeOut: .22,
  scenes: [
    { duration: 3, camera: {
      from: [0, 1.7, -5], to: [0, 1.7, 2],
      lookFrom: [-2, 1.4, -4], lookTo: [-2, 1.4, 3],
    }},
    { duration: 2, transitionFade: .14, camera: {
      from: [-1.5, 2.2, 1], to: [-1.4, 1.9, 2],
      lookFrom: [0, 1.5, 3.8],
    }},
  ],
  tracks: [
    { start: 0, duration: 3, update: powerUpServers },
    { start: 1, duration: 2, update: poseTechnician },
    { start: 3, duration: 2, update: revealHologram },
  ],
  onFinish: finishMission,
};
function act(controls) {
  if (!cinematic.play(sequence, controls)) finishMission();
}
// Area update: cinematic.update(dt);
// Area reset: cinematic.cancel(); resetObjects();
// Area unload: cinematic.dispose();
```

## Contract

- Scene durations add up to the total runtime in seconds. Camera positions and look targets are world-space arrays or vector-like objects. Omit `to` / `lookTo` for static positions or targets. Camera easing defaults to smooth; use `linear`, `smooth` or a pure easing function.
- Scenes cut by default. `transitionFade` on an incoming scene fades to black before the cut and back afterward (seconds per side). `fadeIn` and `fadeOut` operate inside the sequence duration. Without a HUD the timeline still works.
- Tracks are independent and may overlap. The callback receives normalized progress, absolute timeline seconds and raw progress. Track easing defaults to linear. Animate NPC joints, use existing rig/animation controllers, change transforms, visibility or materials. Each track receives its final progress of 1 even when a frame crosses its end. Scene `onEnter` runs once.
- `play` returns false if no guide service is available, the engine is disposed, or a sequence is already running. Handle a missing guide in the area-specific mission. Invalid definitions throw before acquiring the input lock.
- `onFinish` runs once after normal playback and camera release. `cancel` removes the overlay and releases control without invoking completion; optional `onCancel` can restore area-owned state. Reset should restore gameplay/actor state explicitly. `dispose` is terminal and idempotent; the area lifetime signal invokes it on unload.
- Keep camera paths clear of walls and use the existing geometry and animations. Timeline-critical transforms should not be skipped by cosmetic distance gates. No new rendering libraries or asset creation in the frame loop.

## Historical integration

The former Career City area used this mission timeline. Current playset openings use the [scene intro contract](scene-intro.md).

Career City HARBOOT: the existing 5-second scene now uses two CORE shots and two parallel-capable tracks, preserving sequential rack activation (0–3 s), hologram growth (3–5 s), existing mission notifications and final online state. Camera fade transitions do not extend the duration.
Career City emergency responses now use CORE timelines: fire cannon suppression (5.4 s), police detention (3.8 s) and medical lift/loading (4.4 + 2.4 s). The occupied vehicle lends its existing input lease through `guideCinematic` and copies the CORE camera pose via `syncCinematic`; no second player lock or vehicle exit is created. Area-specific shorter police/medical durations remain supported. Reset/unload cancels the timeline before resetting incident actors or the vehicle. Fire pole and elevators remain traversal controllers, not mission cinematics.

## Tests

`node --test tests/cinematic.test.mjs`
