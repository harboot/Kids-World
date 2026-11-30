# Kids World repository instructions

## Procedural 3D models

Follow [the geometry guidelines](docs/geometry-guidelines.md). Use [faceted low-poly](docs/geometry-guidelines.md#faceted-low-poly) for all new and remodeled 3D models, including characters, animals, props, vehicles, vegetation, buildings, and terrain. Prioritize appealing silhouettes, natural proportions, readable details, and convincing animation. Flat shading is the default; selective smooth shading, curved primitives, and additional subdivisions are allowed when they improve the form. Use the current Coolie model as a reference for animated characters, not as a triangle ceiling.

Balance visual quality with reasonable mobile performance. Do not impose fixed per-model triangle, draw-call, or segment limits or sacrifice useful detail solely to lower counts. Assess performance at the area level; measure before optimizing. Reuse geometry and materials, preserve batching, and use instancing where it helps without compromising the result. Avoid unintended holes, missing faces, invalid normals, and z-fighting. Keep geometry and material creation out of the frame loop. Limit transparency and real-time shadows, follow the existing z-fighting rules, and use the existing Three.js renderer. Do not add rendering libraries or post-processing.

All new humanoid NPCs should use the [Universal Humanoid Character Builder and Universal Humanoid Rig](docs/universal-humanoid.md) unless a documented technical or artistic requirement justifies a specialized implementation. The default geometry is a reusable foundation. Use distinct proportions, facial features, skin colors, hairstyles, clothing, accessories, and specialized parts while keeping the shared rig contract. Migrate existing NPCs when the task calls for it.

Keep area-specific models and behavior in their area. Group simple models or animals with shared behavior in one module. Give complex models a dedicated module when their responsibilities justify it. Move logic into shared code only when multiple areas actually use it.

## Codex testing (required before PR merge)

GitHub Actions intentionally does not run `node --test`; Codex is responsible for running the complete automated test suite on the final changes before a pull request is merged. Run `node --test` after updating any generated release files, fix failures before merge, and do not report unrun tests as passed. If a test cannot be executed, report the reason and do not claim full test coverage.

Run `node scripts/generate-pwa-manifest.mjs --check` after release generation. When area files change, also run `node scripts/generate-area-stats.mjs --check`. Include the test commands, pass/fail results, and any blockers in the pull request summary and final task response.

## Codex final responses

End every completed task response with `Version: <short-version>`. Read the first 12 hexadecimal characters of the `version` field in the generated root `version.json`. Never invent or manually increment a release version.

When runtime files change, regenerate the release with `node scripts/generate-pwa-manifest.mjs`. Run `node scripts/generate-area-stats.mjs` first when area files change. If generation fails or the version cannot be determined, explain why and end with `Version: could not be determined`. If GitHub Actions may change the published release, identify the reported value as the local generated version in the preceding prose and keep the final line in the required format.

## GitHub delivery

For every task that changes this repository, validate the changes, commit them, and push a branch to `harboot/Kids-World`. Open a pull request targeting `main`, merge it after any required checks and reviews, and verify the merge on GitHub before reporting completion. Report any repository rule or permission that blocks the merge.
