import { createObjectPlacement } from '../../core/object-placement.js';
import { clamp } from '../../core/math.js';

// One shared stage floor for every box item that stands on the stage: microphones, the group
// logo, LED panels, the bubble machine and the encore board. They share a single collision
// registry, so none can be dropped on a performer or on another item.
export const stageBounds = { minX: -4.45, maxX: 4.45, minZ: -2.62, maxZ: 1.62, y: .004 };

export function createStageFloor({ THREE, scene }, sceneId, performerSlots = []) {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function plane(name, width, depth, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), invisible);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, stageBounds.y, z);
    scene.add(mesh);
    return mesh;
  }
  const { minX, maxX, minZ, maxZ } = stageBounds;
  const inventorySurface = plane('Stage item placement area', maxX - minX, maxZ - minZ, (minZ + maxZ) / 2);
  // A broad support lets a held item follow the pointer past the stage edge and clamp back.
  const dragSurface = plane('Stage item drag support', 30, 30, 1.07);
  const placement = createObjectPlacement(THREE, point => point);

  // The performers stand on their carpets; nothing may be dropped on them.
  for (const x of performerSlots) {
    const marker = new THREE.Object3D();
    marker.position.set(x, 0, 0);
    placement.register(marker, { halfX: .5, halfZ: .42 });
  }

  function constrainFor({ halfX, halfZ }) {
    return point => {
      point.x = clamp(point.x, minX + halfX, maxX - halfX);
      point.z = clamp(point.z, minZ + halfZ, maxZ - halfZ);
      point.y = stageBounds.y;
      return point;
    };
  }

  // A stage item: a stable-surface drag target whose footprint blocks the others.
  function item({ id, object, halfX, halfZ, constrain = constrainFor({ halfX, halfZ }) }) {
    const footprint = { halfX, halfZ };
    placement.register(object, footprint);
    return {
      id, sceneId, object, dragSurface, inventorySurface, stableSurfaceDrag: true, silent: true,
      constrainPosition: constrain, stageConstrain: constrain,
    };
  }
  function resolve(target, point) {
    return placement.resolve(target.object, point.clone(), { margin: 0, constrainPosition: target.stageConstrain });
  }
  function zone(id, object, accepts, onPlace) {
    return {
      id, sceneId, object, accepts,
      onDrop(target, { point }) {
        const position = resolve(target, point);
        if (!position) return false;
        target.object.position.copy(position);
        onPlace?.(target);
        return true;
      },
    };
  }
  // Boxed items drop on the placement area, installed ones on the broad drag support.
  function zones(id, accepts, onPlace) {
    return [zone(id, inventorySurface, accepts, onPlace), zone(`${id}-drag`, dragSurface, accepts, onPlace)];
  }
  return { placement, inventorySurface, dragSurface, item, resolve, zones };
}
