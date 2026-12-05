# CORE performance baseline — independent scenes

Phase 6E baseline for the toddler-oriented Kids World. The previous exploration-map baseline is historical and does not describe the current runtime: [previous record](https://github.com/harboot/Kids-World/blob/2a330ef8bd4ceb7ed63896315716a7e772f7edd6/docs/performance-baseline.md).

## Current scene inventory

| Area | Scene | Total meshes | Visible meshes | Total triangles | Visible triangles | Unique mesh geometries | Unique mesh materials |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flower Garden | Rabbit Hill | 248 | 216 | 45,638 | 44,444 | 24 | 40 |

Visible counts exclude hidden ancestors but not camera frustum culling. Instanced triangle counts include instance multiplicity. These are scene graph measures, not renderer draw calls.

Phase 6C comparison: 289 → 248 total meshes (−14.2%), 47,176 → 45,638 total triangles (−3.3%); visible geometry remained at 216 meshes and 44,444 triangles.

## Reproducible CPU benchmark

Run `node scripts/benchmark-scenes.mjs`. The script loads each scene individually for five cycles, warms up 60 updates, measures 300 updates per cycle at a simulated 60 Hz step, then unloads. Report median build/unload and median/P95 update times. Local Node v24.22.3 observation:

| Scene | Build median | Update median | Update P95 | Unload median | Samples |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rabbit Hill | 32.227 ms | 0.013 ms | 0.041 ms | 0.883 ms | 1,500 |

Timing is machine-specific, not a hard budget. CPU updates exclude actual GPU render, browser event loop and compositing. No FPS or draw-call claim can be inferred. GPU benchmark and real mobile device validation remain pending; run the [FPS view](https://harboot.github.io/Kids-World/?area=garden&view=fps) in landscape, record rolling P95, triangles, calls and device/GPU, then repeat during zoom, pan, feeding, drag and reset.

## Regression checklist

- Scene lifecycle: lazy construction, scene switch, failed candidate recovery, disposal and reset.
- Input: tap, drag, placement, zoom, pan and fixed landscape framing.
- Rabbit Hill: three rabbits, stationary feeding, carrot regrowth, apple shake, basket, movable decor, squirrel and ambient animation.
- Area navigation: root picker, history, failed imports, timeout, WebGL context loss, pause and BFCache.
- Shared models, audio, statistics, standalone scene export, PWA cache and release.
- Use `node --test` for the comprehensive regression suite and the release workflow for reproducibility. Do not treat removed exploration mechanics as requirements for new scenes.
