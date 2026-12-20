# Kids World

Kids World is a landscape-only interactive 3D playset for young children. Arrange
objects, explore simple tap and drag interactions, and switch between fixed-camera scenes.

## Play

Open [Choose Area](https://harboot.github.io/Kids-World/) or launch an area directly.

| Area | Scenes |
| --- | --- |
| [Flower Garden](https://harboot.github.io/Kids-World/index.html?area=flower-garden) | Rabbit Hill, Duck Pond, Windmill Meadow, Little Farm, Vegetable Garden |
| [Home Decor](https://harboot.github.io/Kids-World/index.html?area=home-decor) | Cozy Living Room, Cozy Bedroom, Cozy Kitchen, Storage & Bathroom |
| [Little Town](https://harboot.github.io/Kids-World/index.html?area=little-town) | Burger Shop, Happy Teeth, Beauty Salon, Family Massage, Laundry |
| [Wardrobe & Concert](https://harboot.github.io/Kids-World/index.html?area=wardrobe-concert) | Aria’s Wardrobe, Nova’s Wardrobe, Luma’s Wardrobe, Concert Stage, City Night Concert |
| [Imagination](https://harboot.github.io/Kids-World/index.html?area=imagination) | Bear’s Tree Home |

Little Town is a set of role-play shops. Burger Shop opens fully furnished: cooks prepare food,
a waiter carries orders to customers, and customers eat, pay and depart automatically. Tap a burger
to see its ingredients float apart and reassemble. Fries jump, drinks bubble, and staff and customers
perform playful reactions. The register, mini fridge, sauce stand, free stools, plate, bin and burger lamp
also respond to taps; none of these surprises is required for service. Happy Teeth also opens fully furnished:
patients queue, receive a check-up, brushing, a mirror and a sticker, then pay and leave without player input.
Tap people, equipment and decor for optional surprises. Beauty Salon also runs automatically: customers
wait, get their hair washed, combed and restyled with accessories, pay and leave. Tap salon equipment,
staff and customers for playful animations. Family Massage opens furnished too: guests remove shoes,
wait, receive an adult massage or child foot bath, drink tea, put their shoes back on and leave. All treatment
steps are automatic; the Japanese garden and spa decorations offer optional tap surprises. Laundry opens fully furnished: customers automatically queue, wash, dry, iron, show their clean clothes
and leave. Tap machines for soap bubbles and dancing socks, the folding table for floating clothes,
or people and decorations for playful reactions. All five Little Town shops now use guided exploration. Imagination is an outdoor storybook where
you build fences, paths and gardens and meet the characters.

Use the arrows to switch scenes. Press **Play** where shown to start the scene’s
introduction. Drag the next item from the box in scenes with an inventory, then
tap or move objects to discover their interactions. The camera button opens
photo mode with three angles. Gameplay input pauses during the preview. Scene
arrangements and supported activity state survive navigation during the page
session. Refresh starts a new session.

## Development

The game uses native JavaScript and vendored Three.js, requires WebGL 2, and
supports offline play through the PWA. Release validation uses Node.js 22.

```sh
npm ci
python3 -m http.server 8080
```

Open [the local area picker](http://localhost:8080/) or append
`?area=flower-garden` to start in Flower Garden. The
[statistics page](https://harboot.github.io/Kids-World/stats.html) reports area
and scene counts and exports individual scenes. [Character Lab](character-lab/README.md)
provides a separate rig, accessory, and animation preview at `move.html`.

- Build and register a scene using the [area development guide](docs/area-development.md)
  and [scene template](docs/scene-template.md).
- Wire [tap and drag interactions](docs/interactive-scenes.md), [inventory](docs/object-queue.md),
  [introductions](docs/scene-intro.md), [tutorial cues](docs/tutorial.md), and
  [scene state](docs/scene-state.md).
- Shared building blocks live in `core/`: `scene-kit.js` and `scene-lighting.js`
  for scene setup, `object-inventory.js` for the item box, `core/shop/` for shop
  visits, `core/room/` for room scenes and `core/outdoor/` for fences. See
  [CORE scene modules](docs/core-scene-modules.md).
- Follow the [geometry guidelines](docs/geometry-guidelines.md) and
  [performance standards](docs/core-performance.md). Reuse CORE and keep
  scene-specific models and behavior in their area.

## Validation and release

Run the relevant tests during development. For example,
`node --test tests/wardrobe-concert.test.mjs` covers Wardrobe & Concert.
Use `node --test` for shared changes with broad or uncertain impact.
Add `?view=test` to a scene URL for the test view where a scene supports it, for
example `?area=little-town&scene=burger-shop&view=test`.

For changes to areas or runtime assets, follow the
[generation and validation steps](docs/area-development.md#validation).
The [release workflow](.github/workflows/area-stats.yml) runs only manually
(Actions tab, Run workflow, branch `main`); it no longer runs on push. It generates
statistics and PWA files (`node scripts/generate-area-stats.mjs` and
`node scripts/generate-pwa-manifest.mjs`, each with `--check`), checks the PWA manifest, runs the full regression
suite, and deploys the validated release to GitHub Pages.
The [CPU benchmark workflow](.github/workflows/performance-benchmark.yml)
runs separately on demand. For rendered performance, use
`?area=flower-garden&view=fps` or follow the
[browser benchmark protocol](docs/performance-baseline.md#browser-benchmark-protocol).

