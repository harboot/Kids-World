import { hasArea } from './area-registry.js';
import { createWorldManager } from './world-manager.js';

let exporting = false;
const noop = () => {};
const inactive = () => false;

function isRuntimeObject(object, camera) {
  // Area clearance markers use the same name suffix across the current builders.
  return object === camera || object.type.endsWith('Helper') || object.name.endsWith(' clearance');
}

function serializeScene(THREE, scene, camera) {
  const children = new Map();
  const geometries = new Map();
  const originalGeometries = new Map();
  try {
    scene.traverse(object => {
      const visualChildren = object.children.filter(child => !isRuntimeObject(child, camera));
      if (visualChildren.length !== object.children.length) {
        children.set(object, object.children);
        object.children = visualChildren;
      }

      const { geometry } = object;
      if (geometry?.parameters !== undefined) {
        // Three serializes primitives by constructor parameters, losing baked vertex edits.
        if (!geometries.has(geometry)) {
          // Share the original vertex arrays and UUID without changing the source geometry.
          const buffer = Object.assign(Object.create(THREE.BufferGeometry.prototype), geometry, {
            type: 'BufferGeometry', parameters: undefined, toJSON: THREE.BufferGeometry.prototype.toJSON,
          });
          geometries.set(geometry, buffer);
        }
        originalGeometries.set(object, geometry);
        object.geometry = geometries.get(geometry);
      }
    });
    scene.updateMatrixWorld(true);
    return JSON.stringify(scene.toJSON());
  } finally {
    for (const [object, original] of children) object.children = original;
    for (const [object, original] of originalGeometries) object.geometry = original;
  }
}

async function buildSceneJSON(id, { areas, loadThree, sceneIndex }) {
  let world;
  let stage = 'initialize the scene';
  try {
    const THREE = await loadThree();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.07, 115);
    world = createWorldManager(THREE, {
      areas, camera, touch: false,
      services: {
        isPlaying: inactive,
        playCue: noop,
        reducedMotion: () => true,
      },
    });
    const visit = await world.load(id, { sceneIndex });
    const { definition } = visit;
    const config = visit.sceneSession?.current?.config ?? visit.area.interactiveScenes?.[sceneIndex];
    const scene = config?.renderScene ?? visit.scene;
    scene.name = config?.title ?? definition.title;
    stage = 'serialize the scene';
    return { json: serializeScene(THREE, scene, camera), sceneId: config?.id ?? `scene-${sceneIndex + 1}` };
  } catch (cause) {
    throw new Error(`Could not ${stage}. ${cause?.message ?? String(cause)}`, { cause });
  } finally {
    world?.unload();
  }
}

export async function downloadAreaScene(id, { areas, loadThree, document, sceneIndex }) {
  if (exporting) throw new Error('A scene export is already running.');
  if (!hasArea(areas, id)) throw new Error(`Unknown area: ${id}`);
  const index = sceneIndex ?? 0;
  if (!Number.isSafeInteger(index) || index < 0 || index >= areas[id].sceneCount) throw new RangeError('Unknown scene index');
  exporting = true;
  try {
    const { json, sceneId } = await buildSceneJSON(id, { areas, loadThree, sceneIndex: index });
    const link = document.createElement('a');
    const suffix = sceneIndex === undefined && areas[id].sceneCount === 1 ? '' : `-${sceneId.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
    link.download = `${areas[id].slug ?? id}${suffix}.json`;
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    try {
      link.href = url;
      link.click();
    } finally {
      // Let the browser consume the URL before releasing it.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  } finally {
    exporting = false;
  }
}
