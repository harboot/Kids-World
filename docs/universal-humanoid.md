# Universal Humanoid Character System

The runtime lives in `core/humanoid/`. [humanoid.json](../character-lab/humanoid.json) is the canonical version 1 specification and the backend's existing contract. The PWA caches that shared JSON alongside the rig runtime for offline gameplay. Character Lab UI, AI files, and samples stay outside the mandatory cache.

## Build a character

Import `createHumanoidCharacter(config, options)` from `core/humanoid/character-builder.js`. Omit the config for the original Character Lab look. The returned character exposes `root`, `joints`, `sockets`, `spec`, `meshes`, `contacts`, `footClearance`, and an `accessories` map. Attach the root to a world-placement group. Call `reset()` to restore joint rest transforms and `dispose()` to detach and release builder-owned meshes, materials, and JSON accessories. Geometry and materials are reused within each build where dimensions and shape match. Each character owns its configuration and resources.

```js
const character = createHumanoidCharacter({
  version: 1,
  id: 'courtyard-guard',
  body: { preset: 'heavy', height: 1.9, shoulderWidth: .56, armThickness: 1.15 },
  skin: { color: '#936240' },
  face: { preset: 'square', expression: 'serious', eyeColor: '#445c49' },
  hair: { style: 'bun', color: '#332726' },
  clothing: {
    top: { style: 'sleeveless_vest', color: '#283b49' },
    bottom: { style: 'trousers', color: '#585047' },
    footwear: { style: 'boots', color: '#272323' },
  },
});
placement.add(character.root);
```

### Configuration v1

Omitted fields inherit the Lab defaults or the selected preset. Version 1 accepts IDs starting with a lowercase letter and followed by letters, digits, or hyphens, up to 48 characters, and six-digit hex colors. Scale overrides take values from 0.65 to 1.6. Scale values of 1 use the underlying reference proportions. Invalid values and unknown fields throw before the character is added to the scene.

| Section | Options |
| --- | --- |
| `body` | `preset` is `slim`, `normal`, `muscular`, `heavy`, or `female` (opt-in adult proportions, narrower shoulders and waist, wider hips, and a continuous forward chest contour for fitted tops). `height` is a reference stature from 1.2–2.4 m, `shoulderWidth` is 0.28–0.75 m, and `hipWidth` is 0.14–0.46 m. Scale controls are `chestScale` (width), `chestDepth`, `waistWidth`, `armLength`, `armThickness`, `legLength`, `legThickness`, `handSize`, `footSize`, `footHeight`, `headSize`, and `neckThickness`. `handPose` is `relaxed` or `grip`. |
| `face` | `preset` is `round`, `oval`, or `square`. Scale controls are `headWidth`, `headDepth`, `jawWidth`, `noseSize`, `eyeSize`, `eyeSpacing`, `mouthWidth`, and `earSize`. The builder accepts `eyeColor`, `eyebrowColor`, and `facialHairColor`. |
| `face` shapes | `chinShape` is `tapered`, `round`, or `square`. `cheekShape` is `soft`, `full`, or `defined`. `noseShape` is `straight`, `button`, or `aquiline`. `eyebrowShape` is `natural`, `straight`, `arched`, or `angled`. `mouthShape` is `neutral`, `smile`, or `frown`. `facialHair` is `none`, `mustache`, `beard`, or `goatee`. `expression` sets a `neutral`, `serious`, or `smile` expression before individual overrides. |
| `skin` | `color`, with optional `highlight` and `shadow`. The exposed body shares the skin palette. |
| `hair` | `style` is `bald`, `buzz_cut`, `short`, `side_parted`, `long`, `ponytail`, or `bun`. Set `color` independently. |
| `clothing` | Each piece supports `style`, `color`, and `trimColor`. Top styles are `t_shirt`, `long_sleeve_shirt`, `sleeveless_vest`, and `jacket`. Bottom styles are `trousers` and `shorts`. Footwear styles are `shoes`, `boots`, and `sandals`. |
| `accessories` | Up to 12 entries of `{ asset, position?, rotation?, scale? }`. Supply a complete existing v1 JSON geometry asset and optional socket-local offsets in meters and radians. The builder uses the shared Geometry Engine and applies per-asset and cumulative resource limits. |

Body changes update exactly the affected parts, including limb segment lengths, their joint anchors, and socket positions. The builder adjusts the rest pelvis for leg length and sole clearance. Explicit limb, foot or head proportions can change finished visual height relative to the reference stature.

### Specialized geometry

Use the second argument for authored rig or mesh extensions. Pass `{ profile }` to override profile dimensions, named local joint transforms, or socket transforms. An existing complete `{ spec }` is accepted for compatibility. Profiles keep the shared 18-joint and nine-socket contract.

Use `hooks.parts[part](context, buildDefault, side)` to replace or extend a region. Part keys are `hips`, `torso`, `neck`, `head`, `hair`, `arm`, `hand`, `leg`, and `foot`. Limb hooks can specialize one side with a key such as `leftArm`. Call `buildDefault()` to keep the standard geometry. The context provides the rig, config, palette, and joint-local `mesh(jointId, geometry, material, transform)`. Use `hooks.material(role, color)` for custom materials and `hooks.accessories(character, mount)` for programmatic props attached through `mount(socketId, geometry, material, transform)`. Meshes registered through these hooks transfer their geometry and materials to the character. External meshes added directly to sockets and custom textures remain caller-managed.

A legacy baked mesh can be converted once using the inverse joint bind matrix. Coolie shares the builder's bare limbs, grip hands, neck, shorts, and shoes. Hooks retain his hand-authored facial planes, headband, and V-neck vest. His area owns the carried and ground sack geometry, collision footprint, and encounter logic. Future clothing such as skirts, robes or armor can use these same part hooks.

## Pose and animation

The rig is right-handed, with +Y up, +Z forward and +X on the character's left. All distances are in meters. Rotations are local XYZ Euler angles in radians. Existing version 1 geometry assets resolve against the same socket IDs, and animation keyframes apply offsets from the profile rest transforms. JSON may translate only the root's Y axis within its limit. The existing Character Lab geometry and animation engines accept any such rig. Test an asset against the target profile to check the fit and range of movement.

For procedural motion, `createProceduralPose(rig)` provides bounded joint rotation offsets. Pass explicit Y and Z `pelvisLimits` to translate the hips through `offsetPelvis(y,z)`. Only the procedural layer can request this offset, and world placement stays with the parent group.

`createSagittalIK(options)` solves a two-link hinge chain in the hip's local YZ plane. Supply upper and lower lengths and optional absolute X limits, then write the solution into a reusable array with `solve(targetY, targetZ, angles, footPitch)`. The target is relative to the hip, both segments point down local −Y at zero rotation, and the knee bends in positive X. Convert world targets to the appropriate local frame first. Reach and angles are bounded. A target outside the available range may leave residual error. Coolie uses the solver for planted feet and keeps the area-specific squat, kick, sound, and encounter state in his area.

For future migrations, record the existing bind geometry and animation behavior first. Derive a profile, split the model at its pivots, and keep gameplay triggers and collision footprints in the area. Verify silhouettes from several angles, planted feet or carried loads in motion, and representative JSON assets before adopting the rig in production.

## Standard versus local creative freedom

Required foundation for new human NPCs: use `createHumanoidCharacter` and the canonical version 1 rig. Preserve 18 joint IDs, their parents, and nine socket IDs. The default Lab body is a starting point, not a fixed silhouette or face. Set dimensions and appearance through config; use targeted hooks for distinctive features. Keep world placement on a parent above the rig. Do not attach visible body geometry to a parallel skeleton.

```text
root
  hips
    spine
      chest
        neck
          head
        leftShoulder -> leftElbow -> leftWrist
        rightShoulder -> rightElbow -> rightWrist
    leftHip -> leftKnee -> leftAnkle
    rightHip -> rightKnee -> rightAnkle
```

Sockets: head, face, chest, back, waist, leftHand, rightHand, leftFoot, rightFoot. Positive X is anatomical left. A legacy NPC's variable named left may point to negative X; map by physical side, not its old label.

Area-local animation is preferred when it expresses a unique scene. Ordinary NPC walking is the shared exception described below. There is no requirement to use Character Lab's playback engine, export JSON clips, or share props across areas. Procedural poses, local IK, custom costume meshes, hand-held objects, and one-off cinematic geometry are supported. Keep mission callbacks, sound timings, placement, collision, and interaction logic unchanged during migration. Use sockets or joint-local groups to mount custom props. Keep special crouched/seated/prone costumes and meshes where a generic upright body would break the scene; document any remaining legacy geometry.

For migration: (1) record original visual and behavior, (2) build a config and optional profile, (3) replace reusable body regions with builder geometry, (4) attach distinctive meshes and props to corresponding joints, (5) retarget local animation, (6) check posture, seams and prop contact, (7) validate when possible and report skipped checks. Do not claim a complete migration if major visible body regions still use separate legacy geometry.

## Kung Fu Hustle migration reference

The Kung Fu Hustle, Princess Gallery, Military Base, Arendelle Village, Snow Basin, Frozen Castle and Wooden House examples below describe migrations from the former exploration build. For a current area example, see the [Wardrobe & Concert performers](../areas/wardrobe-concert/).

The area uses the common factory for Coolie, Donut, Sauce, Fong, Tailor, Brother Sum and six gang members, both Harpists, Lipstick Girl, the Beast and the window resident. Each character has its own configuration and local performance logic. Coolie is the reference for JSON configuration and custom profile hooks. Donut and the gang show mostly shared body geometry with local costume and prop details. Tailor, Sauce, Fong, the resident, Harpists, Lipstick Girl and Beast retain specialized costume or face geometry. The harpists' long robes and shoes, resident's static robe, and the Beast's fallen cinematic remain authored geometry. `courtyard-arm.js` is an area-local target adapter for the existing choreography, not a universal controller. It allows authored segment stretch for legacy targets; it is not anatomical IK and visual contact should be checked in game.

### Head accessory fit

The `head` socket is already near the crown, not the neck or floor. When migrating an existing hat, helmet or hair accessory, remove its old absolute head-height offset. Fit the hat's lower rim to the actual scalp/hair silhouette with a small overlap; do not merely place it above the highest hair vertex. Account for head size, head shape and hairstyle. Attach foam and other shrinking effects around a scalp-local pivot so their scale animation does not pull them toward the neck. Keep adjustments per NPC/accessory, and check the fit during head rotation and in close-up when possible. Do not alter the canonical socket to compensate for a single costume.


## Princess Gallery migration reference

Princess Gallery uses the area-local `gallery-humanoid.js` adapter over the shared Universal Character Builder. Ten princesses, seven dwarfs, Aladin, Prince Naveen and 28 gallery visitors/staff now instantiate the same 18-joint rig. Scene-specific lookup names are retained on joints for existing scene code; canonical IDs remain in the rig map, spec and joint userData. The adapter uses original head, shoulder, waist and limb landmarks rather than imposing the default studio proportions.

- Visitors, guards, vendors, janitor and ticket officer use shared arms, hands, legs, feet, face and hair. Trouser-wearing visitors also use shared torso/hips/neck geometry; dresses and costume details stay local. Preserve stroller scale, walking routes and service poses.
- Princesses retain their existing storybook portrait, hair, dress, jewelry and sleeve geometry where necessary. Shared hands replace the old palm spheres; visible limbs such as Mulan's legs, Moana's arms/legs and Ariel's arms use shared geometry. Local custom clothing is mounted at the original landmarks. Hidden legs under gowns need not render.
- Aurora retains the mattress-relative pose and eyelid animation; Ariel retains a custom animated mermaid tail (no visible human legs). Beast in Belle's library, magical Jin and the stroller baby remain specialized models outside this migration.
- Mulan's sword and the janitor's mop are attached to the wrist chain. Jasmine's braid and Aladin's scarf follow their head joints. Keep custom accessories seated against each local head silhouette.
- `barefoot` is a supported shared footwear style for characters such as Moana. It generates the foot without sandal straps or sole.

The gallery adapter is not a universal animation controller. Do not convert the room missions or replace their choreography. Inspect hands against held props, dress seams, sleeping position, foot grounding and mobile draw calls in game. Source migration alone does not prove visual fit or runtime correctness.

### Clothing overlays after migration

When replacing a legacy NPC torso with shared body geometry, remove redundant collars, lapels, belts, and decorative fabric patches from the old mesh. Use the builder's clothing as the default, and retain role-specific props, badges, aprons and custom garments only where they add identity. Fit local garment details against the new silhouette; do not layer thick primitives over the shared clothing. Ordinary Princess Gallery visitors use the shared shirt hem instead of a second belt; custom dresses use a thin fitted sash.


## Military Base migration reference

All 23 ground personnel (guards, patrols, formation soldiers, technicians, mechanics, logistics crew, medics and the barracks sleeper) and the seated helicopter pilot use the shared Character Builder and the canonical 18-joint rig. `areas/military-base/humanoid.js` is an area-local adapter; helmets, flight visor, headset, vests and patches are local equipment. Fit helmets to the actual scalp and keep utility vests shallow against the shared uniform; avoid retaining legacy collar or belt geometry. The sleeper and pilot retain local seated or lying poses. Patrol routes, mission cue timings, held salutes, and vehicle transforms stay area-local.

To retain Military Base's mobile-friendly rendering architecture, `movingParts.addHumanoid` consumes the builder meshes at creation, groups identical position/normal/index geometry, and uses the existing animated instancing with per-instance colors and joint-local matrices. Original source meshes are detached and redundant geometries/materials disposed; the scene owns the remaining batch resources. Do not call the consumed builder's dispose method while these batches are live. Keep changes to the canonical rig independent of this area-specific batching. Inspect helmet fit, salute hand placement, sleeping position and pilot seat clearance in the running game when possible.

## Standard NPC walking

Ordinary upright NPC locomotion uses `createNpcWalk(rig, options)` from `core/humanoid/walk.js`. This is a distance-driven gait, separate from Character Lab's in-place JSON animation and from local cinematic/action animation. Pass actual horizontal displacement divided by the actor's uniform scale, and elapsed seconds, into `update(distance, dt, {still})`. The controller owns sagittal hip/knee/ankle rotations, small pelvis height changes, opposing shoulder/elbow swing and subtle chest counter-rotation. The area owns world position, facing, floor elevation, obstacle handling and behavior. `reset()` restores neutral gait and the initial phase. `strideScale`, `armSwing`, `torsoSway` and `initialPhase` allow restrained role variation. For held props, apply the local arm pose after the gait; e.g. the stroller parent keeps both hands forward. Reduced motion clears gait immediately; blocked movement stops phase advance and blends to rest. Flat stance targets and sagittal IK reduce sliding on straight flat paths; turning, uneven terrain and prop contact may still require local refinement. The standard is for walking, not dance, marching, sitting or cinematic actions. Princess Gallery's eight strolling NPCs are the first production users; stationary exhibit actors retain their authored performances. Future walking NPCs should reuse this module instead of independent timer-based leg swings.

### Princess Gallery extended strolls and janitor

The five strolling groups use `stroll-routes.js`: a load-time selection of elongated closed loops with candidate long-axis spans of 12, 10, 8, 6, and 4 m. Candidate points are checked against nearby static obstacles, stationary NPCs, stroller clearance, walkway and lift blockers. Movement uses traveled arc length and the shared NPC walking controller. Family members retain their relative offsets; movement pauses when the player or a static blocker obstructs the route. A group with no safe candidate stays at its post rather than crossing scenery. Moving groups do not use general crowd avoidance or a navmesh. Ordinary vendors and exhibit actors remain at their existing posts.

The local `janitor.js` choreography moves a flat mop head across the floor, tilts the shaft, uses two-link arm IK to place both hands near the handle, and adds torso/head movement. This is an ambient repeatable action, not a mission or a shared animation standard. Reduced motion and reset use the neutral cleaning pose. Inspect the selected paths, grip fit, and visual movement in the actual scene when possible.

## Arendelle Village migration reference

All nine village humans (five residents, baker, fruit vendor, market shopper and fish seller) use the shared Character Builder and canonical rig via `areas/arendelle-village/villager.js`. Vary body, face, skin, hair and clothing configuration. Local fitted caps follow the head joint; working aprons are split across torso/waist/hips, and the shopper's basket follows the wrist while staying upright. Props retain local scenery batching per moving joint. Shopkeepers remain at their original posts and missions are unchanged. Residents and the shopper use the shared distance-driven gait when a safe local loop can be planned. `villager-routes.js` checks static footprints, supported terrain and steep transitions, with candidate spans of 4–10 m; if none fits, the actor stays at its post. Ambient walking pauses near the player, preserves the original non-solid NPC behavior, and resets to the original position. No navmesh or dynamic crowd collision is introduced. Check accessory fit, ground contact and route selection visually when possible.

## Snow Basin, Frozen Castle and Flower Garden audit

Snow Basin's Kristoff is a stationary human NPC using the shared builder and canonical 18-joint/9-socket rig through `areas/snow-basin/kristoff.js`. His winter tunic, fur trim, purple sash and mittens remain local fitted geometry. Greeting uses the actual shoulder/elbow/wrist chain; the existing position, proximity trigger, collision and dialogue are unchanged. No walking controller is needed for this stationary guide. Sven, Olaf, Marshmallow and trolls retain their specialized animal/snow creature/monster models and animations; the universal human rig is not appropriate for them.

At the time of that audit, Frozen Castle had no human NPCs and the Flower Garden build under review used animal characters. Current Flower Garden scenes also include human characters, including Duck Pond’s angler and Vegetable Garden’s farmer. Apply the shared humanoid contract when adding or migrating human NPCs.

## Wooden House migration reference

All four human family members use the shared Character Builder and canonical 18-joint/9-socket rig through `areas/wooden-house/family-humanoid.js`. Mother keeps her bun, fitted apron and cooking spoon, Father uses shared mustache geometry, and the children retain smaller proportions, their own clothing and hairstyles. The mother’s stirring arm uses a local two-link IK solve with a wrist-mounted spoon and a bowl target inside the soup pot. No detached sleeves or hands. Father’s whistle gesture and the girl’s seated play use shoulder, elbow and wrist articulation; her seated leg chains are grounded once during construction. The boy retains the existing bed-to-standing mission trajectory and uses shared eye geometry with a local eyelid animation. Family members remain at their established posts (the waking sequence is a scripted action, not ordinary walking); no shared walking controller is needed. The bird and toy dolls retain their specialized models. Existing eleven mission definitions, locations, sounds and progress logic are unchanged. Check spoon contact, child grounding, mattress fit and gestures in the running game when possible.

### Wooden House greeting and whistle update

`Greet Mom` replaces the former soup-stirring mission while retaining mission ID `mother`. Mother cooks as an ambient pose when alone, turns toward the nearby player, lowers her hands and shows a short burst of floating hearts on entry. The approach mission remains repeatable without double-counting progress. Dad's whistle uses two local wrist IK targets beside the mouth, plus camera-local clapping hands during the action; neither the camera transform nor the shared humanoid rig is changed. Reduced motion suppresses clapping and uses a static heart pose. Both effects reset and unload with the area. The former east upstairs corridor is a furnished accessible toilet; its door is fixed open. The nonfunctional decorative Study and old Toilet doors are removed from the hall.

## Shared equipment and JSON action playback (Phase 1)

Character Lab and NPC code can import the same runtime implementations from `core/humanoid/`. Existing Lab module paths are compatibility re-exports. The base builder, canonical rig, socket positions, ordinary walking, and area controllers are unchanged. No existing area has been migrated by this consolidation.

- `equipment.js`: `createEquipment(asset, character, { attach = true } = {})` validates a v1 accessory and dispatches ordinary socket props, fitted garments, and fitted headwear. Returns a handle with `root`, `warnings`, `attach()` and `dispose()`. Visual warnings are advisory. Geometry safety/resource validation remains enforced per asset.
- `garment.js`: articulated fitted upper/lower clothing and footwear. Uses canonical joint IDs even when NPC scene objects have custom names.
- `headwear.js`: existing contoured helmet, mask, hood and visor generator, fitted to head bounds.
- `equipment-visibility.js`: shared reference-counted visibility restoration for fitted equipment.
- `animation.js`: existing JSON action playback and walk/action blending. Use a valid looping baseline clip. The default grounding assumes a world floor at Y=0; use `{ grounding: false }` if the area owns floor placement. Do not run this controller and `createNpcWalk` over the same joints at the same time.

Example for a new, non-batched NPC:

```js
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createEquipment } from '../core/humanoid/equipment.js';

const actor = createHumanoidCharacter({ id: 'new-guard' });
const helmet = createEquipment({
  version: 1, id: 'guard-helmet', name: 'Guard helmet', socket: 'head',
  headwear: { style: 'helmet', color: '#596247', hideHair: true }, nodes: [],
}, actor);
// On unload, release equipment before the underlying character.
helmet.dispose();
actor.dispose();
```

These are explicit, caller-owned handles, not automatic additions to `config.accessories` or the character's owned mesh array. Keep one fitted outfit and one fitted headwear at a time (the Lab registry enforces this). Dispose equipment before its character; do not transform its handle root to reposition a fitted garment, whose meshes span multiple joints. The original socket-only configuration path remains unchanged. For animated instancing (Military Base), or specialized part hooks and unusual body proportions, a separate adoption step must preserve batching, geometry ownership, custom silhouettes and contact behavior. Do not mount fitted equipment on a rig whose original meshes have already been consumed by a batch. No AI, export UI, or backend code is required by the shared runtime. The canonical rig JSON still resides at `character-lab/humanoid.json` as before (a shared data contract, not a dependency on the Lab application). New core modules are included by the existing PWA inventory scanner.

## Universal NPC costume (Phase 2)

`core/humanoid/costume.js` adds an opt-in `createNpcCostume(character, options)` API for live, non-batched humanoids. It uses the Phase 1 equipment engine for headwear, fitted garments (including footwear), and ordinary socket props, and adds procedural armor, pose-following dress skirts, capes and gloves. It does not alter existing NPCs or the Lab JSON/API contract.

Options:
- `garment`: existing v1 fitted garment asset, including optional bottom and footwear; `headwear`: existing v1 fitted headwear asset.
- `dress: { color, trimColor, sleeves?, length?, flare? }`: fitted bodice plus open faceted skirt. Length is a fraction of leg length (.35–1); flare is 1.1–2.8. Underlying legs are retained. Use suitable base leggings/underwear for the design. Choose dress or garment/armor, not both.
- `robe: { color, trimColor, sleeves?, length?, flare? }`: uses the same fitted bodice and pose-following lower cloth with a longer, narrower default silhouette. Mutually exclusive with dress/garment/armor.
- `armor: { color, trimColor, shoulders?, bracers? }`: fitted torso, waist, shoulder and forearm segments, mounted to their respective joints.
- `gloves: { color, trimColor, side?: 'left'|'right'|'both' }`: replace visible hand surfaces with colored, fitted surfaces and cuff; preserve the original hand pose and geometry ownership.
- `cape: { color, trimColor, length? }`: chest-mounted faceted cloth with a trim, length .25–1.35 of leg length.
- `accessories: [{ asset, scaleMode?: 'socket'|'body'|'none', scale?: number }]`: use validated ordinary socket assets. Scale around the grip/socket origin by NPC height and, for hand/head/foot sockets, the relevant body proportions. No automatic rescaling of legacy accessories.

```js
import { createNpcCostume } from '../core/humanoid/costume.js';
const costume = createNpcCostume(actor, {
  armor: { color: '#647886', trimColor: '#c0a16a' },
  gloves: { color: '#3b302a' },
  cape: { color: '#8d333d' },
  accessories: [{ asset: sword, scaleMode: 'socket' }],
});
// After the existing NPC pose update (not a replacement animation controller):
costume.update(0); // optional sway in [-1,1]
// On unload, before actor.dispose():
costume.dispose();
```

The costume owns its new meshes/materials/geometries and equipment handles. Dispose it before disposing the character; failed creation rolls back its own changes. Only one costume per actor is allowed, and existing independently mounted fitted outfits/headwear should be removed first. It does not register new meshes in the original character mesh array or adapt animated instancing, collision, floor clearance, foot IK or navigation. Dress/cape deformation is deliberately lightweight and not collision-aware cloth simulation. Extreme poses may clip; verify actual NPC designs and area-level performance during selective adoption. No per-frame geometry or material creation. Existing area controllers, defaults, Lab UI and Plesk files remain unchanged.

## Universal NPC animation (Phase 3)

The optional `core/humanoid/animation-controller.js` coordinates the shared procedural library, independent base/action layers, and an optional facial layer. Existing area animations, `walk.js`, canonical rig and Phase 1 JSON playback remain unchanged. Do not run multiple controllers on the same joints. One controller per actor; dispose it before the actor. The area still owns the parent world transform, navigation, floor/seat/bed alignment, collision, held-prop IK, interaction timing and audio.

| Layer | Names |
| --- | --- |
| Base / locomotion | idle, walk, run, jump, crouch, sneak |
| Base / posture | sit, stand_up, sleep, wake_up, kneel |
| Action / gestures | wave, salute, point, clap, talk, nod, shake_head |
| Action / work | pickup, carry, push, pull, hammer, sweep, stir |
| Action / reaction | cheer, surprised, scared, dance |
| Control | freeze (hold current pose and pause both layers and face) |

```js
import { createNpcAnimationController } from '../core/humanoid/animation-controller.js';
const animation = createNpcAnimationController(actor, { initial: 'idle', face: true });
// Change base only when behavior changes, not every frame.
animation.setBase('walk');
animation.play('carry', { side: 'both', loop: true, blend: .25 });
animation.setFace({ expression: 'smile', lookYaw: .3 });
// After area movement, pass actual horizontal distance in rig-local meters.
animation.update(dt, { distance, still: reducedMotion });
costume?.update(); // if fitted cloth is used, update after the pose
animation.stop(); // fade the action; walking continues
animation.freeze(); // hold current pose; area must also stop world movement
animation.unfreeze();
animation.dispose();
```

`setBase(name, options)` switches locomotion/posture. `play(name, options)` runs an action or selects a base animation; `stop(blend)` fades the action out. `reset()` restores initial mode and facial defaults. `state` reports base, action and frozen status. Options: `duration` seconds, `speed`, `intensity` (0–2), `weight` (0–1), `blend` seconds, `loop` and `side` (left/right/both for applicable actions). Walk uses the existing distance-driven IK gait; run and sneak use separate distance-driven sagittal IK poses. Cadence depends on actual traveled distance, not clip speed/duration. Locomotion amplitude is governed by the gait rather than clip intensity/weight; pass `walkOptions` at construction for walking tuning. Non-looping base actions return to idle. Upper-body actions mask only their authored joints; full-body actions such as pickup/dance can intentionally override leg motion. Joint offsets are clamped to the canonical limits. No root translation/rotation is written by the controller. Jump is a pose cycle, not a physics trajectory. Sleep/wake_up use local reclining/rest/stretch poses and require the area to align the actor with a bed; sit/kneel require appropriate support and floor contact. Work gestures are generic starting motions, not target-aware grip IK. Inspect interaction contact and grounding during adoption.

`animation-face.js` animates the standard builder's visible eyes, iris, brows and mouth with blinking, speech-like motion, smile/sad/angry/surprised expressions and gaze. `setFace({ lookYaw, lookPitch, talking, expression })` takes normalized local gaze offsets (-1 to 1); the controller also turns the head within limits. Sleeping closes eyes. Custom portraits may opt out via `face:false`; no external voice or lip-sync service. `still:true` suppresses cyclic motion and uses static approximations for reduced motion while elapsed action timers continue. Freeze holds the entire last pose. Neither the Lab UI/backend nor any existing area has been modified; visual fit, batch rendering and performance must be checked in Phase 4/5.
