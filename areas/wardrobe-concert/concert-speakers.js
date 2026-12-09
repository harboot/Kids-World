import { createGroundPlacement, createObjectPlacement, createPlacedDragTarget } from '../../core/object-placement.js';

const floor = -.39;
const footprint = { halfX: .30, halfZ: .23 };
const accents = [0xb899e2, 0xc482a4, 0x7d9ed3, 0x83b8cd];

export function createConcertSpeakers({ THREE, scene }, sceneId) {
  const constrain = createGroundPlacement({
    ground: () => floor, minZ: 1.76, maxZ: 2.53, horizontalLimit: () => 3.03,
  });
  // This lane is below the stage apron so the cabinets never obstruct the performers.
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.0),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  surface.name = 'Front speaker placement area';
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(0, floor, 2.25);
  // Installed boxes use a broad support plane and retain the picked point.
  // Final positions still clamp to the same lane used by the inventory.
  const dragSurface = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), surface.material);
  dragSurface.rotation.copy(surface.rotation);
  dragSurface.position.y = floor;
  scene.add(surface, dragSurface);

  const placement = createObjectPlacement(THREE, constrain);
  const cabinet = new THREE.BoxGeometry(.56, .57, .40);
  const baffle = new THREE.BoxGeometry(.494, .49, .023);
  const grille = new THREE.CylinderGeometry(1, 1, 1, 20);
  const rail = new THREE.BoxGeometry(.49, .022, .022);
  const finish = new THREE.MeshStandardMaterial({ color: 0x282435, roughness: .79, flatShading: true });
  const inset = new THREE.MeshStandardMaterial({ color: 0x1e1b27, roughness: .9 });
  const driver = new THREE.MeshStandardMaterial({ color: 0x434058, roughness: .85 });
  const cone = new THREE.MeshStandardMaterial({ color: 0x191720, roughness: .9 });
  function buildSpeaker(index) {
    const object = new THREE.Group();
    object.name = `Stage Speaker ${index + 1}`;
    object.position.set(0, floor, 2.2);
    const trim = new THREE.MeshStandardMaterial({ color: accents[index], roughness: .58 });
    function piece(geometry, material, x, y, z) {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(x, y, z);
      object.add(part);
      return part;
    }
    function face(material, x, y, z, radius, depth) {
      const part = piece(grille, material, x, y, z);
      part.scale.set(radius, depth, radius);
      part.rotation.x = Math.PI / 2;
    }
    piece(cabinet, finish, 0, .285, 0);
    piece(baffle, inset, 0, .285, .202);
    piece(rail, trim, 0, .521, .217);
    piece(rail, finish, 0, .05, .216);
    face(driver, -.052, .236, .224, .143, .026);
    face(cone, -.052, .236, .241, .107, .014);
    face(driver, -.052, .236, .251, .051, .009);
    face(driver, .107, .405, .224, .058, .023);
    face(cone, .107, .405, .240, .037, .010);
    face(trim, .177, .103, .222, .013, .010);
    scene.add(object);
    const target = createPlacedDragTarget({
      id: `concert-speaker-${index + 1}`, sceneId, object, surface: dragSurface, placement, constrain,
      footprint, margin: .23,
    });
    return { ...target, inventorySurface: surface, stableSurfaceDrag: true };
  }

  const dragTargets = accents.map((_, index) => buildSpeaker(index));
  for (const target of dragTargets) target.object.visible = false;
  const dropZone = {
    id: 'concert-speaker-lane', sceneId, object: surface,
    accepts: target => dragTargets.includes(target),
    onDrop(target, { point }) {
      const position = placement.resolve(target.object, point, { margin: .23 });
      if (!position) return false;
      target.object.position.copy(position);
      return true;
    },
  };
  return {
    dragTargets,
    dropZones: [dropZone, { ...dropZone, id: 'concert-speaker-drag', object: dragSurface }],
    order: dragTargets.map(target => target.id),
  };
}
