// A sauce stain that appears on the floor now and then; tapping it plays a mop cleaning animation.
// `delay` is the [min, max] seconds before the next stain, `blocked(point)` keeps spots clear (for
// example a doorway), `mat` is an optional floor mat to avoid, `id` is the tap target id.
export function createFloorSpill(THREE, { scene, template, placement, mat, reducedMotion = () => false, random = Math.random,
  delay = [26, 47], blocked = () => false, id = 'sauce-spill', audio = null, inset = { x: 0, front: 0 } }) {
  const stain = new THREE.Group();
  stain.name = 'Sauce spill';
  stain.visible = false;
  scene.add(stain);

  const outline = new THREE.Shape();
  const radii = [.37, .27, .29, .32, .23, .28, .37, .31, .24, .33, .38, .31];
  for (const [i, radius] of radii.entries()) {
    const angle = i * Math.PI * 2 / radii.length;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * .78;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  const sauce = new THREE.MeshStandardMaterial({ color: 0x674032, roughness: .51, flatShading: true });
  const puddle = new THREE.Mesh(new THREE.ShapeGeometry(outline), sauce);
  puddle.rotation.x = -Math.PI / 2;
  stain.add(puddle);
  const drop = new THREE.CircleGeometry(1, 9);
  for (const [x, z, radius] of [[.34, .19, .054], [-.34, -.17, .044], [.42, -.07, .026]]) {
    const speck = new THREE.Mesh(drop, sauce);
    speck.rotation.x = -Math.PI / 2;
    speck.position.set(x, 0, z);
    speck.scale.setScalar(radius);
    stain.add(speck);
  }

  const mop = new THREE.Group();
  mop.name = 'Cleaning mop';
  mop.visible = false;
  scene.add(mop);
  function mopPart(name, geometry, color, x, y) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    mesh.name = name;
    mesh.position.set(x, y, 0);
    mop.add(mesh);
    return mesh;
  }
  mopPart('Mop pad', new THREE.BoxGeometry(.29, .074, .42), 0xb2c8bc, 0, .055);
  mopPart('Mop bracket', new THREE.BoxGeometry(.19, .055, .24), 0x74988e, 0, .108);
  const handle = mopPart('Mop handle', new THREE.CylinderGeometry(.031, .029, 1.28, 9), 0xbe9670, .15, .75);
  handle.rotation.z = -.23;

  const { minZ, maxZ, maxHalfWidth } = template.arena;
  const footprint = .61;
  const candidate = new THREE.Vector3();
  const matLocal = new THREE.Vector3();
  const nextDelay = () => delay[0] + random() * (delay[1] - delay[0]);
  const cleanDuration = 1.9;
  let waiting = nextDelay();
  let elapsed = 0;

  function freeSpot(point, ignore = []) {
    if (blocked(point) || !placement.free(stain, point, footprint, ignore)) return false;
    if (!mat?.visible) return true;
    mat.worldToLocal(matLocal.copy(point));
    return Math.abs(matLocal.x) > .5 + footprint || Math.abs(matLocal.z) > .4 + footprint;
  }
  function spawn() {
    for (let attempt = 0; attempt < 28; attempt++) {
      // `inset` keeps stains away from the side edges and the cropped front of the view, so a hand can always point at them.
      candidate.set((random() * 2 - 1) * (maxHalfWidth - footprint - inset.x), .019,
        minZ + footprint + random() * (maxZ - minZ - 2 * footprint - inset.front));
      if (!freeSpot(candidate)) continue;
      stain.position.copy(candidate);
      stain.rotation.y = random() * Math.PI * 2;
      stain.scale.setScalar(1);
      stain.visible = true;
      return;
    }
    waiting = 3;
  }
  function clean() {
    if (!stain.visible || mop.visible) return false;
    mop.position.copy(stain.position);
    elapsed = 0;
    audio?.play('mop', stain.position);
    if (reducedMotion()) {
      stain.visible = false;
      waiting = nextDelay();
      return true;
    }
    mop.position.x -= .48;
    mop.visible = true;
    return true;
  }
  return {
    tapTarget: {
      id, sceneId: template.config.id, object: stain,
      enabled: () => !mop.visible, onTap: clean,
    },
    update(dt) {
      if (mop.visible) {
        elapsed += dt;
        const progress = Math.min(1, elapsed / cleanDuration);
        const phase = progress * Math.PI * 5;
        mop.position.x = stain.position.x - .48 * Math.cos(phase);
        mop.position.z = stain.position.z + (progress - .5) * .23;
        mop.rotation.y = .18 * Math.sin(phase);
        handle.rotation.z = -.23 + .21 * Math.sin(phase);
        stain.scale.setScalar(Math.max(.01, 1 - progress));
        if (progress === 1) {
          mop.visible = stain.visible = false;
          waiting = nextDelay();
        }
      } else if (!stain.visible) {
        waiting -= dt;
        if (waiting <= 0) spawn();
      } else if (!freeSpot(stain.position, placement.residents)) {
        stain.visible = false;
        waiting = 3;
      }
    },
    captureState() {
      return {
        waiting: mop.visible ? nextDelay() : waiting,
        stain: stain.visible && !mop.visible ? { position: stain.position.toArray(), yaw: stain.rotation.y } : null,
      };
    },
    restoreState(state) {
      mop.visible = false;
      stain.visible = Boolean(state?.stain);
      waiting = state?.waiting ?? waiting;
      if (state?.stain) {
        stain.position.fromArray(state.stain.position);
        stain.rotation.y = state.stain.yaw;
        stain.scale.setScalar(1);
      }
    },
  };
}
