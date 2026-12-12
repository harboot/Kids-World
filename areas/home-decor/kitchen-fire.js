export function buildKitchenExtinguisher(THREE) {
  const root = new THREE.Group();
  root.name = 'Extinguisher cylinder';
  function part(geometry, color, position) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, flatShading: true }));
    mesh.position.set(...position);
    root.add(mesh);
    return mesh;
  }
  part(new THREE.CylinderGeometry(.115, .13, .41, 12), 0xc84f48, [0, -.03, 0]);
  part(new THREE.CylinderGeometry(.067, .083, .07, 12), 0x873e3b, [0, .21, 0]);
  part(new THREE.BoxGeometry(.16, .04, .07), 0x4d5150, [.01, .26, .01]);
  part(new THREE.BoxGeometry(.12, .09, .018), 0xf1e6cd, [0, -.014, .12]);
  part(new THREE.BoxGeometry(.04, .29, .043), 0x474847, [.135, -.005, .026]);
  const nozzle = part(new THREE.BoxGeometry(.062, .055, .152), 0x4d5150, [.135, .125, .087]);
  nozzle.name = 'Extinguisher nozzle';
  return root;
}

export function createKitchenFire(THREE, { scene, oven, extinguisher, dad, reducedMotion = () => false, cancelActor, requestAction }) {
  const mounted = extinguisher.model;
  const carried = buildKitchenExtinguisher(THREE);
  carried.name = 'Held fire extinguisher';
  carried.position.set(.025, -.06, .08);
  carried.scale.setScalar(.86);
  carried.visible = false;
  dad.rig.sockets.get('rightHand').add(carried);
  const nozzle = carried.getObjectByName('Extinguisher nozzle');

  const fire = new THREE.Group();
  fire.name = 'Oven fire';
  fire.position.set(0, 1.58, .27);
  fire.visible = false;
  oven.model.add(fire);
  const flameGeometry = new THREE.IcosahedronGeometry(.5, 0);
  const orange = new THREE.MeshBasicMaterial({ color: 0xef713d });
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc766 });
  const tongues = [-.28, -.14, 0, .15, .28].map((x, i) => {
    const mesh = new THREE.Mesh(flameGeometry, i % 2 ? gold : orange);
    mesh.position.set(x, .16, i % 2 ? .075 : 0);
    mesh.scale.set(.25, .66, .27);
    fire.add(mesh);
    return mesh;
  });
  const spray = new THREE.Group();
  spray.name = 'Extinguisher spray';
  spray.visible = false;
  scene.add(spray);
  const foamGeometry = new THREE.IcosahedronGeometry(.1, 1);
  const foamMaterial = new THREE.MeshBasicMaterial({ color: 0xf3f8f3 });
  const puffs = Array.from({ length: 9 }, () => {
    const puff = new THREE.Mesh(foamGeometry, foamMaterial);
    spray.add(puff);
    return puff;
  });
  const start = new THREE.Vector3();
  const target = new THREE.Vector3();
  let phase = 'ready';
  let clock = 0;
  let retry = 0;
  let cooling = 0;
  let spraying = false;

  function ignite() {
    phase = 'burning';
    clock = 0;
    fire.visible = true;
    cancelActor('Mom');
    cancelActor('Child');
  }
  const wallAccess = {
    names: ['Dad'], faceStation: true, seconds: .75, preferApproach: true,
    approaches: [
      [0, .71], [.4, .71], [-.4, .71], [.85, .71], [-.85, .71],
      [1.15, .88], [-1.15, .88], [0, 1.15], [.55, 1.25], [-.55, 1.25],
      [0, 1.55], [.9, 1.55], [-.9, 1.55],
      [1.12, .85], [1.12, 1.25], [1.12, 1.7], [0, 2.28], [.6, 2.28], [-.45, 2.28],
    ],
  };
  const canTake = () => phase === 'burning' && extinguisher.available();
  function take() {
    if (!canTake()) return false;
    phase = 'toward-extinguisher';
    cancelActor('Dad');
    retry = 0;
    collectIfReachable();
    return true;
  }
  function collectIfReachable() {
    const started = requestAction(extinguisher, {
      ...wallAccess, kind: 'take-extinguisher',
      onEnd({ time }) { if (time < wallAccess.seconds) phase = 'toward-extinguisher'; },
      onFinish() {
        carried.visible = true;
        mounted.visible = false;
        phase = 'toward-fire';
        retry = 0;
      },
    });
    if (started) phase = 'collecting';
  }
  function fight() {
    return requestAction(oven, {
      kind: 'spray-oven', names: ['Dad'], preferApproach: true,
      approaches: [
        [0, 1.44], [.7, 1.44], [-.7, 1.44], [.45, 1.44], [-.45, 1.44],
        [0, 1.8], [1.1, .55], [-1.1, .55], [1.1, 0], [-1.1, 0],
        [1.12, -.55], [-1.12, -.55], [0, -1.3], [.55, -1.3], [-.55, -1.3],
      ],
      faceStation: true, seconds: 2.55,
      onUpdate({ time }) { spraying = time >= .34; },
      onEnd() {
        spraying = false;
        phase = 'toward-fire';
      },
      onFinish() {
        fire.visible = false;
        cooling = 4.5;
        phase = 'toward-wall';
        retry = 0;
      },
    });
  }
  function returnToWall() {
    return requestAction(extinguisher, {
      ...wallAccess, kind: 'return-extinguisher',
      onEnd({ time }) { if (time < wallAccess.seconds) phase = 'toward-wall'; },
      onFinish() {
        carried.visible = false;
        mounted.visible = true;
        phase = cooling > 0 ? 'cooling' : 'ready';
      },
    });
  }
  function update(dt) {
    clock += dt;
    cooling = Math.max(0, cooling - dt);
    if (phase === 'cooling' && cooling === 0) phase = 'ready';
    retry -= dt;
    if (retry <= 0) {
      retry = .65;
      if (phase === 'toward-extinguisher') collectIfReachable();
      else if (phase === 'toward-fire' && fight()) phase = 'fighting';
      else if (phase === 'toward-wall' && returnToWall()) phase = 'returning';
    }
    if (fire.visible && !reducedMotion()) {
      tongues.forEach((mesh, i) => {
        mesh.scale.y = .56 + .15 * Math.sin(clock * 13 + i * 1.6);
        mesh.rotation.z = .2 * Math.sin(clock * 9 + i);
      });
    }
    spray.visible = spraying;
    if (!spraying) return;
    nozzle.getWorldPosition(start);
    fire.getWorldPosition(target);
    puffs.forEach((puff, i) => {
      const t = ((reducedMotion() ? 0 : clock * 1.8) + i / puffs.length) % 1;
      puff.position.lerpVectors(start, target, t);
      puff.position.y += .06 * t * Math.sin(i * 2.1);
      puff.position.z += .14 * t * Math.cos(i * 1.8);
      puff.scale.setScalar(.45 + t * 1.45);
    });
  }

  return {
    ignite, take, canTake, update,
    get panicking() { return fire.visible; },
    get busy() { return phase !== 'ready'; },
    get holding() { return carried.visible; },
  };
}
