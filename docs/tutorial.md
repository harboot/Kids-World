# CORE universal tutorial (Phase 8C)

`createTutorialEngine({hand})` displays a screen-space hand without moving
objects or simulating input. It is reusable for drag and tap hints.

```js
tutorial.start({
  gesture: 'drag',
  from: {x: 80, y: 400},
  to: {x: 320, y: 250},
  enabled: () => controlsUnlocked,
  completed: () => firstActionSucceeded,
});
```

Tap uses only `from` and a press pulse. Coordinates are viewport CSS pixels.
Defaults: three gestures of 1.8 seconds, followed by five seconds of rest.
Override `repetitions`, `gestureMs` or `restMs` as needed. The caller
owns the success predicate and cancels on scene changes, pause, camera mode
or user interaction. Reduced-motion preference suppresses animation.
Rabbit Hill uses the tutorial through the object queue panel; a rejected
drop allows another hint, while the first accepted drop stops it permanently.

## Sequential tap guide (all Flower Garden scenes)

Independent scene templates opt in with `tapGuide: true`. CORE selects one
visible, enabled and pickable unclicked target, projects its current geometry
into viewport coordinates, and shows a tap pulse. Successful real taps mark that
target ID as learned for the current page session (including scene revisits).
Each target gets three 1.8-second gestures followed by a four-second quiet interval before another target; uncompleted targets rotate back into the sequence. Shared clouds register a horizontal drag hint and only a successful drop marks them learned. Intro preview actions do not count. Hidden inventory entries become eligible
when placed; the first-placement drag tutorial has priority to prevent two
hands appearing together. Cinematic, camera mode, pauses and pointer gestures
suspend hints. All five Flower Garden scenes enable the guide. Other areas opt in per scene.

The shared tutorial engine accepts `resolvePoints()` for live viewport
coordinates. Inventory hints resolve the current box bounding rectangle and
canvas rectangle each animation frame, including safe-area and tablet resize.
