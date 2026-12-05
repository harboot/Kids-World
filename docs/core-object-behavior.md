# CORE object behavior (interactive scenes)

Phase 3 keeps scene-specific models, reaction poses, feeding and collection rules in the area; shared logic is frame-driven and scene-local.

- `object-attraction.js`: nearest eligible actors, horizontal distance, collision-aware candidate points, immediate reach. Pass the scene's ground sampler, constraint and placement predicate.
- `object-spawner.js`: pooled visible objects with configurable delay, optional growth, readiness and reset. No timers or new geometry.
- `object-animation.js`: repeatable action clocks, optional restart, normalized progress and interpolation. The area supplies poses and audio.
- `environment-animation.js`: reduced-motion-aware clock, wrapped drift, instanced wind and cyclic phases. Water rendering and species-specific motions remain in their areas.

Rabbit Hill uses these APIs for rabbit feeding and tap reactions, carrot supply, squirrel response, apple tree shake, clouds and grass. The existing pond uses cyclic phases for bubbles and ripples. Scene changes continue to reset area state through the existing lifecycle. The legacy player and mission APIs are not removed in this phase.
