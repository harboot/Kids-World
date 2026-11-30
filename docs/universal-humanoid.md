# Universal Humanoid Rig

The runtime lives in `core/humanoid/`. [humanoid.json](../character-lab/humanoid.json) is the canonical version 1 specification and the backend's existing contract. The PWA caches that shared JSON alongside the rig runtime for offline gameplay. Character Lab UI, AI files, and samples stay outside the mandatory cache.

## Profiles and meshes

- Call `createHumanoidProfile()` for the original Character Lab proportions. To build another humanoid, supply a profile ID and override dimensions, joint-local rest positions or rotations, and socket-local positions or rotations by ID. Dimensional overrides adjust widths and segment lengths, and height scales the other rest offsets. Adjust the pelvis position explicitly when a new leg length requires a different ground clearance.
- Pass the profile to `createRig(spec)`. Each call constructs new Three.js groups. The profile factory copies the canonical data and preserves all 18 joint IDs, the hierarchy, the nine attachment socket IDs, and version 1 limits. Use `rig.reset()` to restore joint transforms to profile rest.
- Attach each mesh to its joint in local coordinates. For a legacy mesh baked in model space, update the bind matrices once and transform its vertices by the inverse joint bind matrix. Keep a small hidden overlap at seams where separate pieces articulate. Keep the NPC's world position and yaw on a parent above `rig.root`.
- Use `rig.sockets.get(id)` for carried props and accessories. The sockets inherit their owning joint's transform and apply the profile's local position and orientation. A fitted prop may need a profile-specific position or scale adjustment.

## Pose and animation

The rig is right-handed, with +Y up, +Z forward and +X on the character's left. All distances are in meters. Rotations are local XYZ Euler angles in radians. Existing version 1 geometry assets resolve against the same socket IDs, and animation keyframes apply offsets from the profile rest transforms. JSON may translate only the root's Y axis within its limit. The existing Character Lab geometry and animation engines accept any such rig. Test an asset against the target profile to check the fit and range of movement.

For procedural motion, `createProceduralPose(rig)` provides bounded joint rotation offsets. Pass explicit Y and Z `pelvisLimits` to translate the hips through `offsetPelvis(y,z)`. Only the procedural layer can request this offset, and world placement stays with the parent group.

`createSagittalIK(options)` solves a two-link hinge chain in the hip's local YZ plane. Supply upper and lower lengths and optional absolute X limits, then write the solution into a reusable array with `solve(targetY, targetZ, angles, footPitch)`. The target is relative to the hip, both segments point down local −Y at zero rotation, and the knee bends in positive X. Convert world targets to the appropriate local frame first. Reach and angles are bounded. A target outside the available range may leave residual error. Coolie uses the solver for planted feet and keeps the area-specific squat, kick, sound, and encounter state in his area.

For future migrations, record the existing bind geometry and animation behavior first. Derive a profile, split the model at its pivots, and keep gameplay triggers and collision footprints in the area. Verify silhouettes from several angles, planted feet or carried loads in motion, and representative JSON assets before adopting the rig in production.
