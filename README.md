# Kids World

Kids World is a landscape-only interactive 3D playset for young children. Arrange objects one at a time, then discover simple animal and object interactions.

## Play

- [Flower Garden](https://harboot.github.io/Kids-World/index.html?area=flower-garden) — Rabbit Hill, the first independent scene.
- The five-second introduction shows the assembled playset. Drag the next object from the inventory box onto the ground; the hand tutorial repeats until the first successful placement.
- Tap animals and props, or drag placed objects. The camera button opens three smoothly transitioning photo angles; photo mode disables interactions but keeps animation running. Photos are not saved.
- Arrangement and progress survive scene navigation in page memory, and refresh starts a new session.

## Development

Use the [CORE scene template](docs/scene-template.md), [area development guide](docs/area-development.md), [object queue](docs/object-queue.md), [cinematic](docs/scene-intro.md), [tutorial](docs/tutorial.md), and [scene state](docs/scene-state.md). Keep scene-specific assets and actions in their area. Reuse shared models where appropriate.

```sh
npm ci
node --test
node scripts/benchmark-scenes.mjs
node scripts/generate-area-stats.mjs
node scripts/generate-pwa-manifest.mjs
node scripts/generate-pwa-manifest.mjs --check
```

Serve the repository with a local HTTP server (for example, `python -m http.server 8080`). Open `index.html?area=flower-garden`. The [statistics page](https://harboot.github.io/Kids-World/stats.html) reports scene counts and supports scene export.

See [performance standards](docs/core-performance.md) and the [performance baseline](docs/performance-baseline.md) for benchmark limitations and regression checks. The main-branch [release workflow](.github/workflows/area-stats.yml) runs smoke tests, generates stats and PWA files, validates the full suite, runs the CPU scene benchmark and publishes GitHub Pages.

## Contributing

Follow the [geometry guidelines](docs/geometry-guidelines.md) and keep changes modular, child-friendly and compatible with the existing CORE. Submit a complete playable scene or an improvement to an existing scene with relevant validation results. The game uses native JavaScript and Three.js, requires WebGL 2 and supports offline play through the PWA. Node.js 22 is used for release validation.

For the frame-time overlay use `?area=flower-garden&view=fps`; for the manual browser benchmark see the performance baseline.
