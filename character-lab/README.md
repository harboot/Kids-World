# Character Lab

Open `move.html` on a local static HTTP server or on the deployed site. For example, run `python -m http.server` at the repository root and visit `http://localhost:8000/move.html`. The lab requires WebGL 2 and uses the game's vendored Three.js. Its files are tracked by release generation outside the mandatory PWA precache.

## Rig and coordinates

[humanoid.json](humanoid.json) is the machine-readable rest pose, skeleton, dimensions, joint limits, and socket specification. Its structural contract is [rig.schema.json](schemas/rig.schema.json). The rig uses right-handed coordinates, meters, radians, +Y up, +Z forward, character left at +X, and local XYZ Euler rotations. Rotation and position limits are offsets from the joint's rest transform, one `[minimum, maximum]` pair per axis in X, Y, Z order. An axis with equal bounds is locked. Sockets inherit their joint's world transform and apply their own local position and rotation. For example, an accessory whose handle is centered at its origin follows the right wrist when attached to `rightHand`.

## Geometry v1

[geometry.schema.json](schemas/geometry.schema.json) defines accessory files. The top-level object has `version: 1`, `id`, `name`, `socket`, and `nodes`. Nodes have a unique ID and a type. An optional `parent` names a group in the same asset. A node with no parent attaches to the asset root, which follows the socket. Optional `position`, `rotation`, and `scale` vectors default to zero rotation and offset, and unit scale. Mesh nodes accept `color` as `#RRGGBB` and optional `material` settings for `roughness` and `metalness` in the range 0–1.

| Type | Dimensions |
| --- | --- |
| `box` | `width`, `height`, `depth` |
| `sphere` | `radius` |
| `cylinder` | `radiusTop`, `radiusBottom`, `height` |
| `cone` | `radius`, `height` |
| `capsule` | `radius`, `length` between the hemispheres |
| `torus` | `radius`, `tube` radius |
| `lathe` | `profile` as ordered `[radius, height]` points around Y |
| `extrude` | A simple XY `outline` of `[x, y]` points and `depth` along +Z |
| `custom` | `vertices` as XYZ triples and `faces` as counterclockwise, zero-based triangle index triples viewed from outside |
| `group` | Transform only |

Runtime validation also checks group parents and cycles, socket resolution, repeated and degenerate faces, and simple extrusion outlines. It caps nesting at eight nodes per chain, combined scale at eight, accessory size at 64 nodes, and estimated geometry at 12,000 triangles. `createAccessory(parsedJson, rig)` validates before allocation and returns a handle whose `dispose()` detaches the accessory and releases its resources.

## Animation v1

[animation.schema.json](schemas/animation.schema.json) defines clips. Tracks specify `joint`, `property` (`rotation` or `position`), and `keys` of the form `[seconds, x, y, z]`. Values are local offsets from rest and must fall within the rig's axis limits. Only the root's vertical axis accepts position offsets for the supplied humanoid. Times increase strictly from zero to the clip's duration. Looping tracks use identical values at both ends. Clip interpolation is `linear` by default and also supports `smooth` (smoothstep) and `step`. Optional `speed` defaults to 1.

The default walk loops continuously. A selected clip starts on trigger, crossfades from walking, and crossfades back before ending. For a triggered looping clip, optional `repeatCount` controls the number of cycles and defaults to one. `player.select(parsedJson)` validates and prepares any compatible clip. `player.trigger()` starts playback when the player is available. Floor correction lifts the whole pose if contact points would penetrate the ground. It does not solve foot placement or prop collisions.

The sample files in [samples](samples/) pass through the same engine entry points. A new JSON file can be loaded through those functions without changing either engine. The bundled samples also provide data references for AI generation.

## AI generation

Configure the [PHP backend and GitHub Pages variable](backend/README.md) to enable the AI prompt. The studio sends the current session definitions and selected action with each English or Indonesian instruction. Each successful request applies a complete [response envelope](schemas/ai-response.schema.json) of add, replace, or remove operations. A replacement preserves its asset ID. Accessories attach immediately and newly generated animations are available for selection. Use click, tap, or Space to play the active action.

The registry stages all new resources before committing a response. Invalid operations leave the previous assets and selection intact. The asset session lives in the current page. Open Settings (gear beside Reset) to save or clear the shared Character Lab access token in browser LocalStorage. Reset does not remove the token. LocalStorage is not encrypted and is accessible to scripts on the same origin; use a trusted browser, and never enter the OpenAI API key. If browser storage is unavailable, the token can be used for the current page only. Reset clears its assets, prompt and feedback, invalidates any outstanding request, and restores the original walk and camera. Cumulative budgets and the browser timeout are configured in [ai-limits.json](ai-limits.json).

## Manage generated assets

Each row has Export and Delete controls. Export downloads the current definition as a formatted `<asset-id>.json` file, with the original schema version and ID. Delete removes that asset from the session. Deleting a playing action fades back to the walk. Animation rows show the total playback duration and which action is selected. These controls work locally in the current page session.

## Fitted clothing and held props

A geometry v1 asset may include `garment: { style, color, trimColor? }` with socket `chest` and an empty or optional detail-only `nodes` array. Character Lab uses the shared humanoid builder to replace the torso and sleeves, including articulated upper and lower arms, rather than attach a box to the front socket. Supported styles: jacket, winter_jacket, t_shirt, long_sleeve_shirt, sleeveless_vest. Only one top is active; deleting it restores the original. Fitted garment exports are reproducible using the Character Lab geometry engine with a built humanoid, not a bare rig. A conservative 32-node/4000-triangle reservation counts toward session limits. Handheld assets can provide a `gripAnchor` in original asset coordinates to align their grip to the palm. Old ordinary socket assets remain valid. The engine warns about simple swords and unstructured chest clothing in Character Lab; it does not guarantee aesthetic quality or eliminate all clipping.

Deploy matching backend `openai.php`, `system-prompt.txt`, `schemas/geometry.schema.json`, and both updated/new accessory samples after upgrading. Keep the existing private environment configuration and public entry point.

AI geometry is normalized before validation: short transform vectors are padded, numeric strings are converted, duplicate lathe and outline points are cleaned, and unusable custom faces are removed when valid faces remain. Hollow lathe profiles may descend to form inner walls. Visual fitting and simplicity checks are advisory warnings. Resource budgets, invalid references, unusable geometry and unsafe or malformed definitions remain hard errors; a failed transaction keeps the old session intact. Export and follow-up generation use the repaired definition. Update the private backend system prompt to match.

### Object form and grip orientation

The AI prompt distinguishes the grip axis from the actual object-up axis. The [saucepan reference](samples/accessories/saucepan.json) demonstrates a deep hollow lathe vessel with an upright wrist-relative frame and a connected side handle; the same principles apply to cups, frying pans and other held containers. The reference is guidance, not a fixed model or new validation gate. It follows wrist motion rather than enforcing world-up. For this update, deploy the matching private backend `system-prompt.txt`, `openai.php` and `samples/accessories/saucepan.json` together (upload the sample first). No schema or environment change is required.

The Character Lab starts in neutral underwear with bare torso and feet (other NPC defaults are unchanged). Fitted garment JSON may optionally include `bottom` and `footwear` style/color/trimColor objects for a full costume. These parts replace the original visible meshes, follow the existing joints and contribute contact points for grounding. Deleting or resetting restores the base. AI extrude repair preserves valid concave outlines, untangles crossings first, and falls back to a convex outer silhouette when possible, reporting a warning and exporting the corrected geometry. Truly unusable shapes still fail. Deploy the updated private geometry schema and system prompt together.

### Character appearance and fitted headwear

AI may replace `character-base` with a sparse version-1 appearance patch (body, skin, hair, face, clothing). It rebuilds the existing rig and reattaches accessories, retains the selected animation and restarts playback in the default walk. Existing accessories that cannot rebuild are removed with warnings; new invalid assets still roll back the transaction. Character appearance is shown in Generated Assets with export/delete, and Reset restores the underwear base. Fitted headwear uses actual head bounds: full helmet hides the head and hair, masks/visors cover the front, helmet and hood cover the head; delete restores original visibility. Hats remain ordinary accessories. The fitted designs are procedural starting shapes, not exact replicas. Deploy `backend/service.php`, `backend/openai.php`, `backend/system-prompt.txt`, `schemas/character.schema.json`, `schemas/geometry.schema.json`, and `schemas/ai-response.schema.json` together. Older clients without character context remain accepted by PHP.

The armored full helmet now uses a continuous faceted head surface with shared shell/faceplate edges, a sculpted brow, cheek and jaw profile, recessed illuminated eye slits and temple hinges. Existing headwear JSON remains compatible; no PHP or schema update is needed for this geometry refinement.

Phase 1 shared runtime: the Lab geometry, headwear and animation module paths now re-export `core/humanoid/equipment.js`, `headwear.js` and `animation.js`. Existing JSON and backend contracts are unchanged. NPCs can opt into those modules independently; no AI/runtime dependency on the Lab is introduced. See the universal humanoid documentation for ownership and grounding requirements.

### Shared Animation Preview

Open `move.html` and choose **Shared Animation**. This frontend-only test menu uses the exact Phase 3 NPC animation controller and library on the current character, including generated equipment. Choose base/action layers, side, action looping, facial expression, gaze, speech-like movement, speed and reduced motion. Freeze/Resume holds the pose; Play/Replay or the viewport/Space replays the selected motion. Reset preview leaves generated assets untouched. Return to AI Character to resume the AI animation player. A global reset or generated character replacement exits preview safely. Only one animation controller writes the rig at a time. Walking/running/sneaking receive simulated distance in place; jump and work/rest previews do not supply area trajectory, furniture or target IK. No backend, API call, token or NPC-area change is required.
