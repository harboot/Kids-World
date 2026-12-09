export function createStorageChestActivities(THREE, {
  scene, sceneId, furniture, residents, placement, constrainPosition, reducedMotion = () => false,
}) {
  const toys = furniture.stations.find(station => station.id === 'storage-chest');
  const cleaning = furniture.stations.find(station => station.id === 'storage-chest-2');
  const racks = furniture.stations.filter(station => station.id.startsWith('storage-rack'));
  const toy = furniture.smallChests.get('toy').prop;
  const duster = furniture.smallChests.get('cleaning').prop;
  const child = residents.actor('Child');
  const dad = residents.actor('Dad');
  const toyInUse = toy.clone(true), dusterInUse = duster.clone(true);
  toyInUse.name = 'Toy car in play';
  dusterInUse.name = 'Held storage duster';
  toyInUse.visible = dusterInUse.visible = false;
  scene.add(toyInUse, dusterInUse);

  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 0),
    new THREE.MeshBasicMaterial({ color: 0xc8bbaa, transparent: true, opacity: .72, depthWrite: false }), 11);
  dust.name = 'Storage rack dust';
  const mote = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    mote.position.set((i % 6 - 2.5) * .19, (i % 3) * .043, Math.floor(i / 6) * .19 - .1);
    mote.scale.setScalar(.058 + i % 4 * .015);
    mote.updateMatrix();
    dust.setMatrixAt(i, mote.matrix);
  }
  dust.computeBoundingSphere();
  dust.visible = false;
  scene.add(dust);

  const approach = {
    front: .54, side: .58, lateral: [-.37, .37], faceStation: true, approachTimeout: 25,
  };
  const toyStart = new THREE.Vector3(), toyEnd = new THREE.Vector3(), candidate = new THREE.Vector3();
  const rackOffset = new THREE.Vector3(0, 1.54, 0);
  let targetRack = null, dustCleared = false, cleaningJob = null, playing = false;

  function handCarry(prop, actor) {
    const hand = actor.rig.sockets.get('rightHand');
    if (prop.parent !== hand) hand.add(prop);
    prop.position.set(0, -.035, .07);
    prop.rotation.set(0, 0, 0);
    prop.visible = true;
  }
  function placeToyRun() {
    const ignored = [child.root];
    for (const x of [-.50, .50, -.30, .30]) {
      toyStart.set(x, .009, .16).applyQuaternion(child.root.quaternion).add(child.root.position);
      if (!placement.free(toyInUse, toyStart, .18, ignored)) continue;
      toyEnd.set(x, .009, .87).applyQuaternion(child.root.quaternion).add(child.root.position);
      for (let f = .25; f <= 1; f += .25) {
        candidate.copy(toyStart).lerp(toyEnd, f);
        const x = candidate.x, z = candidate.z;
        constrainPosition(candidate);
        if (candidate.x !== x || candidate.z !== z || !placement.free(toyInUse, candidate, .18, ignored)) {
          toyEnd.copy(toyStart).lerp(toyEnd, f - .25);
          break;
        }
      }
      return true;
    }
    return false;
  }

  function playCar() {
    if (!toys.on || !toys.available() || playing) return;
    let canRoll;
    playing = residents.requestStorageTask('Child', toys, {
      ...approach, kind: 'play-storage-car', seconds: 4.6,
      onUpdate({ time }) {
        if (time < .25) return;
        toy.visible = false;
        if (time < .8 || time >= 3.86) {
          handCarry(toyInUse, child);
          return;
        }
        canRoll ??= placeToyRun();
        if (!canRoll) return;
        if (toyInUse.parent !== scene) scene.add(toyInUse);
        const progress = Math.min((time - .8) / 1.28, (3.86 - time) / 1.1, 1);
        toyInUse.position.copy(toyStart).lerp(toyEnd, reducedMotion() ? .45 : progress);
        toyInUse.rotation.set(0, child.root.rotation.y + Math.PI / 2, 0);
      },
      onEnd() {
        playing = false;
        toy.visible = true;
        toyInUse.visible = false;
      },
    });
  }

  function finishCleaning() {
    duster.visible = true;
    dusterInUse.visible = false;
    cleaningJob = null;
  }
  function nearestRack() {
    let nearest = null, distance = Infinity;
    for (const rack of racks) {
      if (!rack.available()) continue;
      const next = rack.object.position.distanceToSquared(cleaning.object.position);
      if (next >= distance) continue;
      distance = next;
      nearest = rack;
    }
    return nearest;
  }
  function dustRack() {
    if (!cleaning.on || !cleaning.available() || cleaningJob) return;
    const rack = nearestRack();
    if (!rack || dustCleared) return;
    const started = residents.requestStorageTask('Dad', cleaning, {
      ...approach, kind: 'collect-storage-duster', seconds: .85,
      onUpdate({ time }) {
        if (time < .22) return;
        duster.visible = false;
        handCarry(dusterInUse, dad);
      },
      onEnd({ time, seconds }) { if (time < seconds) finishCleaning(); },
      onFinish() {
        residents.cancel(rack);
        const started = residents.requestStorageTask('Dad', rack, {
          ...approach, front: .53, side: .91, kind: 'dust-storage-rack', seconds: 3.2,
          onUpdate({ time, seconds }) { dust.count = Math.ceil(11 * (1 - time / seconds)); },
          onComplete() { dustCleared = true; },
          onEnd: finishCleaning,
        });
        if (!started) finishCleaning();
      },
    });
    if (started) cleaningJob = rack;
  }

  function update() {
    if (!cleaning.on) dustCleared = false;
    targetRack = cleaning.on && !dustCleared && cleaning.object.visible ? cleaningJob ?? nearestRack() : null;
    dust.visible = Boolean(targetRack?.object.visible);
    if (!dust.visible) return;
    dust.position.copy(rackOffset).applyQuaternion(targetRack.object.quaternion).add(targetRack.object.position);
    if (dad.root.userData.activity !== 'dust-storage-rack') dust.count = 11;
  }

  return {
    tapTargets: [
      { id: 'storage-chest-car', sceneId, object: toy, silent: true, onTap: playCar },
      { id: 'storage-chest-duster', sceneId, object: duster, silent: true, onTap: dustRack },
    ],
    cancel(station) {
      if (cleaningJob && (station === cleaning || station === cleaningJob)) {
        residents.cancel(cleaning);
        if (cleaningJob) residents.cancel(cleaningJob);
      }
    },
    update,
    captureState: () => dustCleared,
    restoreState(cleared) {
      dustCleared = Boolean(cleared);
      update();
    },
  };
}
