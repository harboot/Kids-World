# Kids World repository instructions

## Kids World interactive scene direction

Primary gameplay is arranging movable objects and simple cause-and-effect interactions, not exploration. Placement should avoid overlapping major props, use forgiving snapping or return to the last valid location, and keep objects readable. Landscape-only gameplay. PWA requests landscape; portrait web browsers show a rotate-device gate. New scenes must be authored as independent small 3D compositions with their own environment and fixed camera, not viewpoints on the former exploration map. Compose scenes edge-to-edge with distinct foreground, midground and background, and interactive props distributed across left, center and right rather than clustered in the middle. Keep touch targets inside safe screen bounds and clear of HUD; prioritize large touch targets and repeatable tap/drag activities. Use per-scene landscape framing to retain horizontal composition on ultrawide phones rather than stretching the canvas. Develop one independent scene at a time. Use the [CORE scene template](docs/scene-template.md) for standard camera framing and playable bounds; document justified overrides. Reuse model builders and CORE interaction engines. Only the active independent scene is rendered and animated; player collision is not applicable to standalone scenes.

## Procedural 3D models

Follow [the geometry guidelines](docs/geometry-guidelines.md). Use [faceted low-poly](docs/geometry-guidelines.md#faceted-low-poly) for all new and remodeled 3D models, including characters, animals, props, vehicles, vegetation, buildings, and terrain. Prioritize appealing silhouettes, natural proportions, readable details, and convincing animation. Flat shading is the default; selective smooth shading, curved primitives, and additional subdivisions are allowed when they improve the form. Use the current Coolie model as a reference for animated characters, not as a triangle ceiling.

Balance visual quality with reasonable mobile performance. Do not impose fixed per-model triangle, draw-call, or segment limits or sacrifice useful detail solely to lower counts. Assess performance at the area level; measure before optimizing. Reuse geometry and materials, preserve batching, and use instancing where it helps without compromising the result. Avoid unintended holes, missing faces, invalid normals, and z-fighting. Keep geometry and material creation out of the frame loop. Limit transparency and real-time shadows, follow the existing z-fighting rules, and use the existing Three.js renderer. Do not add rendering libraries or post-processing.

All new humanoid NPCs should use the [Universal Humanoid Character Builder and Universal Humanoid Rig](docs/universal-humanoid.md) unless a documented technical or artistic requirement justifies a specialized implementation. The default geometry is a reusable foundation. Use distinct proportions, facial features, skin colors, hairstyles, clothing, accessories, and specialized parts while keeping the shared rig contract. Migrate existing NPCs when the task calls for it. The base body generator, character configuration, rig contract and basic NPC walking gait are universal. Use `core/humanoid/walk.js` for ordinary upright NPC walking; pass actual traveled distance in rig-local meters and preserve local navigation. Other animations, accessories, costumes, audio, interactions and gameplay remain area-specific; shared action clips and JSON accessory formats are optional. See the humanoid documentation for the joint and socket contract and migration guidance.

Keep area-specific models and behavior in their area. Group simple models or animals with shared behavior in one module. Give complex models a dedicated module when their responsibilities justify it. Move logic into shared code only when multiple areas actually use it.

## CORE performance standards for new areas

Follow [CORE performance standards](docs/core-performance.md) for every new area and major redesign: cosmetic animation distance gates, spatial rendering and selective distance culling. Reuse shared helpers, integrate each applicable feature explicitly, and document justified exceptions. Preserve gameplay, visual quality and scene-local placement collision. Use the [performance baseline](docs/performance-baseline.md) to check existing integrations, verified results and pending measurements. Include the performance and regression checklist in area PRs, and update the baseline when integration status or verified measurements change.

## Testing and validation (best effort)

During local/Codex development, choose relevant tests according to the changed files and their consumers instead of defaulting to full regression. For scene-only changes, use `node --test tests/rabbit-hill-*.test.mjs`, `node --test tests/duck-pond-*.test.mjs`, or `node --test tests/windmill-meadow*.test.mjs` as appropriate; include relevant cross-scene tests (e.g. tap guide, audio, or placement) when their behavior is affected. For shared models or CORE changes, run their direct tests and tests of every affected scene. For global changes (scene manager, PWA, game shell, release workflow), broad changes, or uncertain dependencies, run `node --test`. New test files should be included when relevant regardless of their names.

GitHub Actions runs the full regression suite once after generating and validating area statistics and the PWA manifest, then benchmarks and deploys only on success. Do not repeat subsets of the same suite in separate workflow steps unless there is a distinct validation purpose.

Keep `node scripts/generate-area-stats.mjs --check` for area changes and `node scripts/generate-pwa-manifest.mjs --check` after release generation. Visual smoke tests are recommended for character changes. Local testing and validation are not mandatory prerequisites for merging. If unavailable, report which checks were skipped and why; never claim unrun checks passed. Fix known regressions where practical. GitHub-enforced checks and permissions still apply.

## Codex final responses

End every completed task response with `Version: <short-version>`. Read the first 12 hexadecimal characters of the `version` field in the generated root `version.json`. Never invent or manually increment a release version.

When runtime files change, if local execution is available regenerate the release with `node scripts/generate-pwa-manifest.mjs`. Run `node scripts/generate-area-stats.mjs` first when area files change. If local generation is unavailable, rely on the existing main-branch release workflow and state that publication is not yet verified. If generation fails or the version cannot be determined, explain why and end with `Version: could not be determined`. If GitHub Actions may change the published release, identify the reported value as the local generated version in the preceding prose and keep the final line in the required format.

## GitHub delivery

For every task that changes this repository, review the changes and validate on a best-effort basis, commit them, and push a branch to `harboot/Kids-World`. Open a pull request targeting `main`, merge it after any GitHub-enforced checks and reviews (local validation is optional), and verify the merge on GitHub before reporting completion. Report any repository rule or permission that blocks the merge.
