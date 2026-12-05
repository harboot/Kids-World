import { validateInteractiveScenes } from './interactive-scenes.js';
import { validateTapTargets } from './tap-interactions.js';
import { validateDragTargets } from './drag-drop.js';
import { validateObjectQueue } from './object-queue.js';
import { normalizeSceneIntro } from './cinematic.js';
import { hasArea, isPublicArea, loadAreaDefinition } from './area-registry.js';

export { isPublicArea } from './area-registry.js';

export function resolveArea(url, areas, defaultArea, savedArea) {
  const explicit = url.searchParams.get('area');
  if (explicit && hasArea(areas, explicit)) return explicit;
  for (const id of [url.searchParams.get('arrive'), savedArea]) {
    if (id && isPublicArea(areas, id)) return id;
  }
  if (!isPublicArea(areas, defaultArea)) throw new Error(`Default area "${defaultArea}" must be public.`);
  return defaultArea;
}

export function areaURL(url, id) {
  const target = new URL('./index.html', url);
  target.search = url.search;
  target.hash = url.hash;
  target.searchParams.delete('arrive');
  target.searchParams.set('area', id);
  return target;
}

const visitServices = ['isPlaying', 'playCue', 'setMusicDuck'];

export class AreaInitializationError extends Error {
  constructor(id, cause) {
    super(`Area "${id}" could not initialize: ${cause?.message ?? String(cause)}`, { cause });
    this.name = 'AreaInitializationError';
  }
}

export function createWorldManager(THREE, { areas, camera, touch, services, prepare }) {
  let active = null;
  let pending = null;

  function cleanupStep(action, id) {
    try {
      action();
    } catch (error) {
      console.error(`Could not finish cleanup for area "${id}".`, error);
    }
  }

  function release(visit, keep) {
    if (visit.state === 'unloading' || visit.state === 'disposed') return;
    visit.state = 'unloading';
    const { id, area, scene, lifetime, cleanups } = visit;
    // Capture attached resources before hooks can remove objects from the scene.
    const resources = collectResources([scene], camera);
    if (camera.parent === scene) cleanupStep(() => camera.removeFromParent(), id);
    cleanupStep(() => lifetime.abort(), id);
    cleanupStep(() => visit.sceneSession?.close(), id);
    cleanupStep(() => area?.unload?.(), id);
    while (cleanups.length) cleanupStep(cleanups.pop(), id);
    for (const resource of collectResources([scene], camera)) resources.add(resource);

    const retained = collectResources(keep ? [keep.scene, camera] : [camera]);
    for (const resource of resources) {
      if (retained.has(resource)) continue;
      cleanupStep(() => {
        // Dispose the separately collected texture once, even when another instance uses it.
        if (resource.isInstancedMesh && resource.morphTexture) resource.morphTexture = null;
        resource.dispose?.();
      }, id);
    }
    cleanupStep(() => scene.clear(), id);
    scene.background = scene.environment = null;
    visit.state = 'disposed';
  }

  // Scene factories allocate only when selected. Keep the previous scene alive until
  // the candidate has built and validated successfully.
  function createSceneSession(visit, context) {
    const entries = visit.area.sceneFactories;
    if (!Array.isArray(entries) || entries.length !== visit.definition.sceneCount ||
        new Set(entries.map(entry => entry?.id)).size !== entries.length ||
        entries.some(entry => !entry || typeof entry.id !== 'string' || !entry.id.trim() || typeof entry.build !== 'function')) {
      throw new TypeError('Expected unique scene factories matching sceneCount');
    }
    let current = null;
    const retainedScenes=new Map();
    function park(instance,keep){
      if(!instance)return;
      if(instance.value.objectQueue?.length){instance.scene.visible=false;retainedScenes.set(instance.index,instance);}
      else closeScene(instance,keep);
    }
    function closeScene(instance, keep, dispose = true) {
      if (!instance || instance.closed) return;
      instance.closed = true;
      const resources = collectResources([instance.scene], camera);
      cleanupStep(() => instance.lifetime.abort(), visit.id);
      cleanupStep(() => instance.value?.unload?.(), visit.id);
      while (instance.cleanups.length) cleanupStep(instance.cleanups.pop(), visit.id);
      if (!dispose) return; // World release already owns these resources.
      for (const resource of collectResources([instance.scene], camera)) resources.add(resource);
      const retained = collectResources([keep?.scene, ...Array.from(retainedScenes.values(),x=>x.scene), camera, active === visit ? null : active?.scene]);
      for (const resource of resources) if (!retained.has(resource)) cleanupStep(() => {
        if (resource.isInstancedMesh && resource.morphTexture) resource.morphTexture = null;
        resource.dispose?.();
      }, visit.id);
      cleanupStep(() => instance.scene.removeFromParent(), visit.id);
      cleanupStep(() => instance.scene.clear(), visit.id);
      instance.scene.background = instance.scene.environment = null;
    }
    function select(index, reset = false) {
      const entry = entries[index];
      if (!entry) throw new RangeError('Unknown scene index');
      if (current?.index === index) {
        if (reset && !current.value.objectQueue?.length) current.value.reset?.();
        return current.value.config;
      }
      const cached=retainedScenes.get(index);
      if(cached){
        retainedScenes.delete(index);
        const previous=current;current=cached;cached.scene.visible=true;
        park(previous,cached);
        return cached.value.config;
      }
      const instance = { index, scene: new THREE.Scene(), lifetime: new AbortController(), cleanups: [], value: null, closed: false };
      const scoped = { ...context, scene: instance.scene, signal: instance.lifetime.signal,
        onCleanup(fn) {
          if (instance.closed) cleanupStep(fn, visit.id);
          else instance.cleanups.push(fn);
        },
      };
      for (const key of visitServices) if (typeof context[key] === 'function') {
        scoped[key] = (...args) => current === instance && !instance.closed && context[key](...args);
      }
      try {
        const value = instance.value = entry.build(scoped);
        if (value?.then) {
          Promise.resolve(value).catch(error => console.error(error));
          throw new TypeError('Scene factory must build synchronously');
        }
        if (value?.config?.id !== entry.id || value.config.renderScene !== instance.scene) {
          throw new TypeError('Scene factory must return its own scene and matching config');
        }
        validateInteractiveScenes([value.config]);
        validateTapTargets(value.tapTargets ?? [], [value.config]);
        validateDragTargets(value.dragTargets ?? [], value.dropZones ?? [], [value.config]);
        validateObjectQueue(value.objectQueue ?? [], instance.scene);
        normalizeSceneIntro(value.intro);
        for (const target of [...(value.tapTargets ?? []), ...(value.dragTargets ?? []), ...(value.dropZones ?? [])]) {
          let root = target.object;
          while (root && root !== instance.scene) root = root.parent;
          if (!root) throw new TypeError('Interaction target must belong to its scene');
        }
        value.reset?.();
      } catch (error) {
        closeScene(instance, current);
        throw error;
      }
      const previous = current;
      visit.scene.add(instance.scene);
      current = instance;
      park(previous, instance);
      return instance.value.config;
    }
    return {
      entries,
      get current() { return current?.value ?? null; },
      select,
      close() { closeScene(current, null, false); for(const instance of retainedScenes.values())closeScene(instance,null,false);retainedScenes.clear();current = null; },
    };
  }

  function cancelLoad() {
    if (!pending) return;
    const request = pending;
    pending = null;
    request.cancel();
  }

  function resetVisit(visit, sceneIndex = 0) {
    if (visit.sceneSession) visit.sceneSession.select(sceneIndex, true);
    else if (sceneIndex !== 0 && !visit.area.interactiveScenes?.[sceneIndex]) throw new RangeError('Unknown scene index');
    visit.area.reset?.();
    return prepare?.(visit);
  }

  function activate(request, definition) {
    const { id } = request;
    const scene = new THREE.Scene();
    const lifetime = new AbortController();
    const cleanups = [];
    const next = { id, definition, scene, lifetime, cleanups, area: null, state: 'loading' };
    const cameraParent = camera.parent;
    const position = camera.position?.clone();
    const orientation = camera.quaternion?.clone();
    const scale = camera.scale?.clone();
    const context = { ...services, THREE, scene, camera, touch, signal: lifetime.signal,
      onCleanup(cleanup) {
        if (lifetime.signal.aborted) cleanupStep(cleanup, id);
        else cleanups.push(cleanup);
      },
    };
    function discard() {
      release(next, active);
      if (camera.parent !== cameraParent) {
        if (cameraParent) cameraParent.add(camera);
        else camera.removeFromParent();
      }
      if (position) camera.position.copy(position);
      if (orientation) camera.quaternion.copy(orientation);
      if (scale) camera.scale.copy(scale);
      camera.updateMatrixWorld?.();
    }
    for (const key of visitServices) {
      const service = context[key];
      if (typeof service === 'function') {
        context[key] = (...args) => next.state === 'active' && service(...args);
      }
    }

    try {
      next.area = definition.load(context);
      if (typeof next.area?.then === 'function') {
        Promise.resolve(next.area).catch(error => console.error(error));
        throw new TypeError(`Area "${id}" must build its visit synchronously.`);
      }
      if (!next.area || typeof next.area !== 'object') {
        throw new TypeError(`Area "${id}" must return a visit from its synchronous load function.`);
      }
      if (next.area.sceneFactories) {
        next.sceneSession = createSceneSession(next, context);
      }
      next.presentation = resetVisit(next, request.sceneIndex);
      next.state = 'ready';
    } catch (error) {
      discard();
      throw error;
    }
    if (pending !== request) {
      discard();
      return null;
    }

    const previous = active;
    active = null;
    if (previous) release(previous, next);
    if (pending !== request) {
      release(next, active);
      return null;
    }
    try {
      scene.add(camera);
    } catch (error) {
      release(next);
      throw error;
    }
    next.state = 'active';
    active = next;
    return next;
  }

  function load(id, { sceneIndex = 0 } = {}) {
    if (!hasArea(areas, id)) return Promise.reject(new Error(`Unknown area: ${String(id)}`));
    if (!Number.isSafeInteger(sceneIndex) || sceneIndex < 0 ||
        (Number.isSafeInteger(areas[id].sceneCount) && sceneIndex >= areas[id].sceneCount)) {
      return Promise.reject(new RangeError('Unknown scene index'));
    }
    if (pending?.id === id && pending.sceneIndex === sceneIndex) return pending.promise;

    cancelLoad();
    const request = { id, sceneIndex };
    const canceled = new Promise(resolve => { request.cancel = () => resolve(null); });
    pending = request;
    // The browser may still finish the import. Its result cannot build a stale scene.
    const imported = loadAreaDefinition(id, areas[id]).then(
      definition => {
        if (pending !== request) return null;
        try {
          return activate(request, definition);
        } catch (error) {
          throw new AreaInitializationError(id, error);
        }
      },
      error => {
        if (pending === request) throw error;
        return null;
      },
    );
    request.promise = Promise.race([imported, canceled]).finally(() => {
      if (pending === request) pending = null;
    });
    return request.promise;
  }

  return {
    get active() { return active; },
    get state() { return pending ? 'loading' : active?.state ?? 'unloaded'; },
    load,
    cancelLoad,
    unload() {
      cancelLoad();
      const previous = active;
      active = null;
      if (previous) release(previous);
    },
    update(dt, position, elapsed = dt, { interactiveScene = null } = {}) {
      if (active?.state !== 'active') return;
      if (active.sceneSession) active.sceneSession.current?.update?.(dt, position, elapsed);
      else if (interactiveScene && active.area.updateInteractiveScene) active.area.updateInteractiveScene(dt, position, elapsed, interactiveScene);
      else active.area.update?.(dt, position, elapsed);
    },
    selectScene(index) {
      if (active?.state !== 'active' || pending || !active.sceneSession) return null;
      return active.sceneSession.select(index);
    },
    reset(sceneIndex = 0) {
      if (active?.state !== 'active' || pending) return;
      const visit = active;
      visit.state = 'ready';
      try {
        return resetVisit(visit, sceneIndex);
      } finally {
        if (active === visit) visit.state = 'active';
      }
    },
  };
}

function collectResources(roots, excluded) {
  const resources = new Set();
  const inspectedUniforms = new Set();

  function texture(value) {
    if (value?.isTexture) resources.add(value.renderTarget ?? value);
    else if (value?.isRenderTarget) resources.add(value);
  }

  function uniform(value) {
    if (!value || typeof value !== 'object' || inspectedUniforms.has(value)) return;
    inspectedUniforms.add(value);
    texture(value);
    if (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype) {
      for (const item of Object.values(value)) uniform(item);
    }
  }

  function material(value) {
    if (!value || resources.has(value)) return;
    resources.add(value);
    for (const property of Object.values(value)) texture(property);
    if (value.uniforms) uniform(value.uniforms);
  }

  function collect(object) {
    if (!object || object === excluded) return;
    if (object.geometry) resources.add(object.geometry);
    if (object.isInstancedMesh) {
      resources.add(object);
      texture(object.morphTexture);
    }
    if (object.shadow) {
      // LightShadow.dispose delegates to these targets. Collect the targets once, even when shared.
      const { shadow } = object;
      if ('map' in shadow || 'mapPass' in shadow) {
        if (shadow.map) resources.add(shadow.map);
        if (shadow.mapPass) resources.add(shadow.mapPass);
      } else resources.add(shadow);
    }
    if (Array.isArray(object.material)) object.material.forEach(material);
    else material(object.material);
    material(object.customDepthMaterial);
    material(object.customDistanceMaterial);
    texture(object.background);
    texture(object.environment);
    for (const child of object.children) collect(child);
  }

  roots.forEach(collect);
  return resources;
}

