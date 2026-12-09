import { createGroundPlacement, createObjectPlacement, createPlacedDragTarget } from '../../core/object-placement.js';

const slots = [-3.18, -1.06, 1.06, 3.18];
const lampColors = [0xffb37f, 0xe4a0ff, 0x8db8ff, 0xff89b3];
const sweepColors = [0xffa66d, 0xff79b4, 0xbc93ff, 0x73b7ff, 0x64e5d1, 0xf4dd88];
const railY = 2.98;
const railZ = -1.09;

export function createConcertEquipment({ THREE, scene, reducedMotion }, sceneId) {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function surface(name, size, position, floor = false) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), invisible);
    mesh.name = name;
    mesh.position.set(...position);
    if (floor) mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  }
  const rail = surface('Spotlight mounting rail', [9.12, .96], [0, 2.95, railZ + .04]);
  const microphoneFloor = surface('Microphone placement area', [7.6, 1.17], [0, .004, 1.07], true);
  const stageFloor = surface('Microphone drag support', [30, 30], [0, .004, 1.07], true);
  const dark = new THREE.MeshStandardMaterial({ color: 0x292636, roughness: .65 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xc7b9ca, roughness: .41, metalness: .38 });
  const grille = new THREE.MeshStandardMaterial({ color: 0x665d78, roughness: .88 });
  const clampGeometry = new THREE.BoxGeometry(.18, .075, .16);
  const yokeGeometry = new THREE.BoxGeometry(.035, .21, .045);
  const housingGeometry = new THREE.CylinderGeometry(.125, .153, .255, 16);
  const lensGeometry = new THREE.CylinderGeometry(.116, .116, .026, 16);
  const microphoneBase = new THREE.CylinderGeometry(.17, .19, .047, 20);
  const microphoneStem = new THREE.CylinderGeometry(.019, .022, 1.03, 12);
  const microphoneBoom = new THREE.CylinderGeometry(.016, .016, .24, 12);
  const capsule = new THREE.CapsuleGeometry(.046, .078, 4, 12);
  const mountPoint = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  const tint = new THREE.Color(), nextTint = new THREE.Color();
  const beamGeometry = new THREE.ConeGeometry(1, 1, 20, 1, true);
  let clock = 0;
  const beamRig = new THREE.Group();
  beamRig.name = 'Stage spotlight beams';
  scene.add(beamRig);

  function part(root, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }

  function constrainLamp(point) {
    point.x = THREE.MathUtils.clamp(point.x, slots[0], slots.at(-1));
    point.y = railY;
    point.z = railZ;
    return point;
  }

  const lamps = lampColors.map((color, index) => {
    const object = new THREE.Group();
    object.name = `Stage Spotlight ${index + 1}`;
    object.position.set(slots[index], railY, railZ);
    object.visible = false;
    part(object, clampGeometry, silver, 0, 0, 0);
    for (const side of [-1, 1]) part(object, yokeGeometry, dark, side * .137, -.13, 0);
    const head = new THREE.Group();
    head.position.y = -.235;
    head.rotation.x = -.44;
    object.add(head);
    part(head, housingGeometry, dark, 0, -.035, 0);
    const glass = new THREE.MeshStandardMaterial({ color: 0x494653, emissive: color, emissiveIntensity: 0, roughness: .34 });
    part(head, lensGeometry, glass, 0, -.170, 0);
    scene.add(object);
    // Lights stay outside the queued model so the box preview contains only its fixture.
    const light = new THREE.SpotLight(color, 29, 5.4, .34, .55, 2);
    light.visible = false;
    const beam = new THREE.Mesh(beamGeometry, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: .105, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }));
    beam.visible = false;
    beamRig.add(light, light.target, beam);
    return {
      id: `concert-spotlight-${index + 1}`, sceneId, object, dragSurface: rail,
      constrainPosition: constrainLamp, light, head, glass, beam, color, index, powered: false,
    };
  });

  const constrainMic = createGroundPlacement({
    ground: () => .004, minZ: .51, maxZ: 1.65, horizontalLimit: () => 3.6,
  });
  const placement = createObjectPlacement(THREE, constrainMic);
  const microphones = Array.from({ length: 3 }, (_, index) => {
    const object = new THREE.Group();
    object.name = `Standing Microphone ${index + 1}`;
    object.position.set((index - 1) * 1.6, .004, .91);
    object.visible = false;
    part(object, microphoneBase, dark, 0, .024, 0);
    part(object, microphoneStem, silver, 0, .55, 0);
    part(object, microphoneBoom, dark, 0, 1.073, -.077).rotation.x = -.89;
    part(object, capsule, grille, 0, 1.148, -.167).rotation.x = -.81;
    scene.add(object);
    const target = createPlacedDragTarget({
      id: `concert-microphone-${index + 1}`, sceneId, object, surface: stageFloor,
      placement, constrain: constrainMic, footprint: .20, margin: .19,
    });
    return { ...target, inventorySurface: microphoneFloor, stableSurfaceDrag: true };
  });

  const lampZone = {
    id: 'concert-spotlight-rail', sceneId, object: rail,
    accepts: target => lamps.includes(target),
    onDrop(target, { point }) {
      const free = slots.filter(x => lamps.every(other =>
        other === target || !other.object.visible || other.object.position.x !== x));
      const closest = free.reduce((nearest, x) =>
        nearest === undefined || Math.abs(point.x - x) < Math.abs(point.x - nearest) ? x : nearest, undefined);
      if (closest === undefined) return false;
      target.object.position.set(closest, railY, railZ);
      return true;
    },
  };
  const microphoneZone = {
    id: 'concert-microphone-floor', sceneId, object: microphoneFloor,
    accepts: target => microphones.includes(target),
    onDrop(target, { point }) {
      const position = placement.resolve(target.object, point, { margin: .19 });
      if (!position) return false;
      target.object.position.copy(position);
      return true;
    },
  };
  const dragTargets = [...lamps, ...microphones];
  function update(dt) {
    const reduced = reducedMotion?.();
    if (!reduced) clock += dt;
    for (const lamp of lamps) {
      const { object, head, glass, light, beam, color, index, powered } = lamp;
      const lit = object.visible && powered;
      light.visible = beam.visible = lit;
      glass.emissiveIntensity = lit ? .95 : 0;
      if (!lit) {
        head.rotation.set(-.44, 0, 0);
        glass.color.setHex(0x494653);
        continue;
      }
      head.getWorldPosition(mountPoint);
      const sweep = reduced ? 0 : Math.sin(clock * (.7 + index * .07) + index * 1.61);
      const depth = reduced ? 0 : Math.cos(clock * .64 + index * 1.54);
      light.target.position.set(object.position.x * .56 + sweep * .83, .035, .18 + depth * .72);
      direction.subVectors(light.target.position, mountPoint).normalize();
      head.quaternion.setFromUnitVectors(down, direction);
      light.position.copy(mountPoint).addScaledVector(direction, .187);
      const distance = light.position.distanceTo(light.target.position);
      beam.position.copy(light.position).lerp(light.target.position, .5);
      beam.quaternion.copy(head.quaternion);
      beam.scale.set(distance * .30, distance, distance * .30);
      const cycle = clock * .49 + index * 1.35;
      const base = Math.floor(cycle) % sweepColors.length;
      if (reduced) tint.setHex(color);
      else tint.setHex(sweepColors[base]).lerp(nextTint.setHex(sweepColors[(base + 1) % sweepColors.length]),
        cycle % 1);
      light.color.copy(tint);
      beam.material.color.copy(tint);
      glass.color.copy(tint);
      glass.emissive.copy(tint);
    }
  }

  return {
    dragTargets,
    tapTargets: lamps.map(lamp => ({
      id: `power-${lamp.id}`, sceneId, object: lamp.object,
      onTap() {
        lamp.powered = !lamp.powered;
        update(0);
        return true;
      },
    })),
    dropZones: [lampZone, microphoneZone,
      { ...microphoneZone, id: 'concert-microphone-drag', object: stageFloor }],
    order: dragTargets.map(target => target.id),
    capturePower: () => lamps.filter(lamp => lamp.powered).map(lamp => lamp.id),
    restorePower(ids) {
      for (const lamp of lamps) lamp.powered = Array.isArray(ids) && ids.includes(lamp.id);
      update(0);
    },
    update,
  };
}
