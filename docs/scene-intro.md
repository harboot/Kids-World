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
Reduced motion keeps the normal camera. The session state records completed introductions, so rebuilt scenes are
not introduced again. Export and benchmark use the assembled scene without
playing its intro.
