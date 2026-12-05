import { createDragDrop, validateDragTargets } from '../drag-drop.js';
import { createView } from '../renderer.js';
import { createTapPicker, validateTapTargets } from '../tap-interactions.js';
import { validateInteractiveScenes } from '../interactive-scenes.js';
import { createWorldManager } from '../world-manager.js';

export function createBenchmarkScene(THREE, { game, areas, touchDevice, contextLost }) {
  const canvas = game.querySelector('#view');
  const view = createView(THREE, {
    game, canvas, fullscreen: game.querySelector('#fullscreen'), touchDevice, contextLost,
  });
  const { camera } = view;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const worlds = createWorldManager(THREE, {
    areas, camera, touch: touchDevice,
    services: { isPlaying: () => true, reducedMotion: () => motion.matches },
  });
  const vector = new THREE.Vector3();
  const pick = createTapPicker(THREE, camera);
  let accepted;
  const drag = createDragDrop(THREE, {
    canvas, camera, invalidate: view.invalidate,
    onAccepted(target) { accepted = target.id; },
  });
  const resetMs = [];
  let visit, config, targets, held;
  let index;

  function mount() {
    held = null;
    drag.clear();
    const configs = visit.sceneSession ? visit.sceneSession.entries :
      validateInteractiveScenes(visit.area.interactiveScenes);
    config = visit.sceneSession ? worlds.selectScene(index) : configs[index];
    if (!config) throw new Error('Scene could not be activated');
    targets = visit.sceneSession?.current ?? visit.area;
    if (!visit.sceneSession) {
      validateTapTargets(targets.tapTargets ?? [], configs);
      validateDragTargets(targets.dragTargets ?? [], targets.dropZones ?? [], configs);
    }
    drag.setScene(config.id, targets.dragTargets, targets.dropZones);
    view.resetSceneZoom();
    view.setSceneFrame(config.framing);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    view.sceneChanged();
  }

  function project(position) {
    const b = canvas.getBoundingClientRect();
    const p = position.project(camera);
    return {
      clientX: b.left + (p.x + 1) * b.width / 2,
      clientY: b.top + (1 - p.y) * b.height / 2,
      pointerType: touchDevice ? 'touch' : 'mouse',
    };
  }

  function locate(list, id, offset) {
    const target = list?.find(entry => entry.id === id && entry.sceneId === config.id);
    if (!target) return null;
    target.object.updateWorldMatrix(true, false);
    const event = project(target.object.localToWorld(vector.fromArray(offset)));
    const hit = pick(list.filter(entry => entry.sceneId === config.id), canvas.getBoundingClientRect(),
      event.clientX, event.clientY, touchDevice ? 8 : 0);
    return hit?.target === target ? { event, hit: hit.hit, target } : null;
  }

  return {
    resetMs,
    async load(area, sceneIndex) {
      index = sceneIndex;
      visit = await worlds.load(area, { sceneIndex });
      if (!visit) throw new Error('Scene loading was canceled');
      mount();
      return config;
    },
    render(ms, animate, measure) {
      if (animate) {
        const elapsed = Math.min(.25, Math.max(0, ms / 1000));
        worlds.update(Math.min(.05, elapsed), camera.position, elapsed, { interactiveScene: config });
      }
      const started = measure ? performance.now() : 0;
      if (!view.render(config.renderScene ?? visit.scene, true)) throw new Error('The scene did not render');
      if (measure) return {
        ...view.readMetrics(),
        cpuRenderMs: performance.now() - started,
        jsHeapBytes: performance.memory?.usedJSHeapSize ?? null,
      };
    },
    environment() {
      // The renderer already owns this context. Read the browser-exposed identifiers.
      const gl = canvas.getContext('webgl2');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      const vendor = debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      const renderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const backend = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer) ?
        'software' : debug && renderer ? 'reported GPU' : 'unknown';
      return {
        userAgent: navigator.userAgent,
        platform: navigator.userAgentData?.platform ?? navigator.platform,
        gpu: { vendor, renderer, backend, unmasked: Boolean(debug), webgl: gl.getParameter(gl.VERSION) },
        viewport: { width: innerWidth, height: innerHeight },
        screen: { width: screen.width, height: screen.height },
        canvasCss: { width: canvas.clientWidth, height: canvas.clientHeight },
        drawingBuffer: { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight },
        devicePixelRatio,
        renderPixelRatio: canvas.clientWidth ? gl.drawingBufferWidth / canvas.clientWidth : null,
        touch: touchDevice,
        antialias: gl.getContextAttributes()?.antialias ?? null,
        reducedMotion: motion.matches,
      };
    },
    dispose() {
      drag.clear();
      try {
        worlds.unload();
        view.sceneChanged();
        const { geometries, textures } = view.readMetrics();
        return { geometries, textures };
      } finally {
        view.dispose();
      }
    },
    api: {
      object(id) {
        return targets.dragTargets?.find(target => target.id === id && target.sceneId === config.id)?.object;
      },
      tap(id, offset) {
        const picked = locate(targets.tapTargets, id, offset);
        return Boolean(picked && picked.target.onTap({ hit: picked.hit, scene: config }) !== false);
      },
      grab(id, offset) {
        const picked = locate(targets.dragTargets, id, offset);
        held = null;
        if (!picked) return false;
        drag.prepare(picked.event);
        held = { id, origin: picked.event, last: picked.event };
        return true;
      },
      dragToward(position, progress) {
        if (!held) return;
        const destination = project(vector.fromArray(position));
        held.last = {
          ...destination,
          clientX: THREE.MathUtils.lerp(held.origin.clientX, destination.clientX, progress),
          clientY: THREE.MathUtils.lerp(held.origin.clientY, destination.clientY, progress),
        };
        drag.move(held.last);
      },
      drop(position) {
        if (!held) return false;
        held.last = project(vector.fromArray(position));
        drag.move(held.last);
        accepted = null;
        drag.finish(held.last);
        const success = accepted === held.id;
        held = null;
        return success;
      },
      zoom(x, y) {
        view.toggleSceneZoom(x, y);
        return view.sceneZoomed;
      },
      pan: view.panSceneZoom,
      reset({ measure = true } = {}) {
        const started = performance.now();
        worlds.reset(index);
        mount();
        if (measure) resetMs.push(performance.now() - started);
      },
    },
  };
}
