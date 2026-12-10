# CORE scene introduction (Phase 8A)

Return an optional `intro` configuration from a scene factory. Omit it or use
`false` for no opening. The defaults are a five-second intro, .5-second fade in,
.5-second fade to black, .5-second gameplay fade, and a gentle camera offset
of [-.75, .12, 0] returning to the standard scene camera.

```js
return {
  config, objectQueue, tapTargets, dragTargets, dropZones, update, reset,
  intro: {
    cues: [
      { at: .55, run: () => animalReaction() },
    ],
  },
};
```

Optional overrides: `duration`, `fadeIn`, `fadeOut`, `gameplayFade`,
`cameraOffset` (xyz). All durations are positive; fades must leave time for
the full scene preview. Cues use seconds from intro start, before the gameplay
reveal. CORE validates and sorts cues, applies camera interpolation, locks
gameplay controls, and initializes the queue at full black. The scene owns the
animations and its reset implementation; no duplicative models are needed.
First visits show a centered Play button over the assembled scene. Previous/next navigation remains available without starting the introduction; camera mode, gameplay taps, drag/drop, inventory and world updates wait for Play. Once pressed, the existing cinematic runs and gameplay unlocks after its final fade. Scenes without an intro enter gameplay directly. Reduced motion keeps the normal camera. The session state records completed introductions, so rebuilt scenes are
not introduced again. Export and benchmark use the assembled scene without
playing its intro.

## Windmill Meadow (Phase 3E)

The five-second opening uses the assembled scene with a subtle camera offset,
then existing tap actions preview gust-driven rotors, a dancing sheep, birds,
sunflower growth, butterfly flight, mushrooms and kite flight. Do not invoke
camera-ride actions from intro cues; the intro owns the camera until gameplay.
The final fade resets all action clocks, wind and object homes before the
14-item queue appears. Completion survives scene changes through CORE state.

## Vegetable Garden (Phase 5E)

The five-second assembled garden introduction previews the autonomous farmer watering
a growing carrot, the cart starting its route, a butterfly and blooming flowers, a swaying corn plant,
and three sparrows scattering into the sky. It uses the existing action sequences and planting
system without starting the greenhouse camera ride. At full black, the
normal scene reset clears the preview harvest, planting progress, moved
objects and action clocks before the queue is mounted. Cancellation also
cleans the demonstration; completed introductions are remembered by CORE.

## Test view (`&view=test`)

Add `view=test` to the page URL, for example
`index.html?area=little-town&scene=burger-shop&view=test` (also `?area=home-decor&scene=<scene id>&view=test`),
to try gameplay without arranging the room. For a scene that has nothing arranged yet, CORE skips
the introduction and places every box item through the normal queue placement
(`createObjectQueue(...).placeAll()`), each at the position it has in the assembled scene that
the introduction shows, so the usual drop-zone and door-access checks still apply. An item the scene
refuses stays in the box. The parameter is kept when navigating between scenes and areas, scenes that
already have saved progress are left alone, and without the parameter nothing changes. Every scene
with an object box gets this automatically; the layout is simply its introduction layout.
