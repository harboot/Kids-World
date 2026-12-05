# Area development

Kids World uses independent fixed-camera playsets. See `areas/flower-garden/index.js` and `rabbit-hill-scene.js` for the current example.

- Create an area folder and static `metadata.js` with matching ID, title, heading, description, canvas label, theme color and sceneCount. Scene count is a positive integer. Map dimensions, player spawn and completion revisions are no longer part of the area contract.
- Register the area in `game.js` using a literal lazy import and a 480 × 270 JPEG thumbnail (25 KB maximum).
- The area definition exposes synchronous `load(context)` returning independent `interactiveScenes`, tap/drag targets, drop zones, update and reset hooks. Each scene provides its own environment, fixed camera and framing.
- Use the CORE interaction, placement, animation, attraction and spawning helpers. No player, movement, driving, drone or mission systems.
- Keep local models with their scenes; share models only when reusable. Use the current geometry guidelines and measure actual rendering performance.
- Use relative imports and module-relative asset URLs so PWA dependency checks can resolve the complete graph.

Run `node --test`, `node scripts/generate-area-stats.mjs`, `node scripts/generate-pwa-manifest.mjs` and `node scripts/generate-pwa-manifest.mjs --check` before publication.
