import { withRoomOcclusion } from './room-occlusion.js';
import { withDistanceCulling } from './object-distance.js';
import { PLAYER_ONLY_LAYER } from './render-layers.js';
import { sceneVerticalFov } from './scene-framing.js';

export function createView(THREE, { game, canvas, fullscreen, touchDevice, contextLost, onInvalidate = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touchDevice, powerPreference: 'high-performance' });
  const camera = new THREE.PerspectiveCamera(62, 1, 0.07, 115);
  camera.layers.enable(PLAYER_ONLY_LAYER);
  const distanceStats = {total:0, culled:0};
  const roomStats = {total:0, culled:0};
  const viewer = new THREE.Vector3();
  let renderPending = true;
  let lost = false;
  let disposed = false;
  const zoomFactor = .58;
  let zoomFocus = null;
  let sceneFrame = null;
  function applyFrame(width,height) {
    if(!width||!height)return;
    const aspect=width/height;
    camera.aspect=aspect;
    camera.fov=sceneFrame ? sceneVerticalFov(aspect,sceneFrame) : aspect<1?68:62;
    applyZoom(width,height);
    camera.updateProjectionMatrix();
  }
  const clampFocus = value => Math.max(zoomFactor/2,Math.min(1-zoomFactor/2,value));
  function applyZoom(width,height) {
    if (!width || !height) return;
    if (!zoomFocus) { camera.clearViewOffset(); return; }
    const w=width*zoomFactor,h=height*zoomFactor;
    const x=Math.max(0,Math.min(width-w,zoomFocus.x*width-w/2));
    const y=Math.max(0,Math.min(height-h,zoomFocus.y*height-h/2));
    camera.setViewOffset(width,height,x,y,w,h);
  }
  const listeners = new AbortController();
  const { signal } = listeners;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  function invalidate() {
    if (lost || disposed) return;
    renderPending = true;
    onInvalidate();
  }

  function resize() {
    if (lost || disposed) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touchDevice ? 1.35 : 1.75));
    renderer.setSize(width, height, false);
    applyFrame(width,height);
    invalidate();
  }

  const enterFullscreen = game.requestFullscreen || game.webkitRequestFullscreen;
  if (enterFullscreen && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    fullscreen.hidden = false;
    const full = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    fullscreen.addEventListener('click', async () => {
      try {
        if (full()) {
          const exit = document.exitFullscreen || document.webkitExitFullscreen;
          await exit.call(document);
        } else {
          await enterFullscreen.call(game);
        }
      } catch (error) {
        console.warn('Fullscreen is unavailable.', error);
      }
    }, { signal });
    function syncFullscreen() {
      const label = full() ? 'Exit fullscreen' : 'Fullscreen';
      fullscreen.setAttribute('aria-label', label);
      fullscreen.setAttribute('aria-pressed', String(full()));
      fullscreen.title = label;
      resize();
    }
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen, { signal });
    document.addEventListener('webkitfullscreenchange', syncFullscreen, { signal });
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (lost || disposed) return;
    lost = true;
    contextLost?.();
  }, { signal });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('resize', resize, { signal });
  resize();

  return {
    camera,
    setSceneFrame(frame) { sceneFrame=frame??null;applyFrame(canvas.clientWidth,canvas.clientHeight);invalidate(); },
    get sceneZoomed() { return zoomFocus !== null; },
    toggleSceneZoom(x,y) { zoomFocus=zoomFocus ? null : {x:clampFocus(x),y:clampFocus(y)}; if(zoomFocus)game.dataset.sceneZoom='true';else delete game.dataset.sceneZoom; applyZoom(canvas.clientWidth,canvas.clientHeight);invalidate(); },
    panSceneZoom(dx,dy) {
      if(!zoomFocus || !canvas.clientWidth || !canvas.clientHeight) return false;
      zoomFocus.x=clampFocus(zoomFocus.x-dx*zoomFactor/canvas.clientWidth);
      zoomFocus.y=clampFocus(zoomFocus.y-dy*zoomFactor/canvas.clientHeight);
      applyZoom(canvas.clientWidth,canvas.clientHeight);invalidate();return true;
    },
    resetSceneZoom() { zoomFocus=null;delete game.dataset.sceneZoom;camera.clearViewOffset();invalidate(); },
    capture(scene, target) {
      if (lost || disposed || !scene) return false;
      const ctx=target.getContext('2d');if(!ctx)return false;
      // Copy immediately after rendering, before WebGL discards its drawing buffer.
      renderer.render(scene,camera);
      target.width=canvas.width;target.height=canvas.height;
      ctx.drawImage(canvas,0,0);return true;
    },
    readMetrics() {
      const { render, memory } = renderer.info;
      return { triangles: render.triangles, calls: render.calls,
        geometries: memory.geometries, textures: memory.textures, far: camera.far,
        distanceTotal: distanceStats.total, distanceCulled: distanceStats.culled,
        roomTotal: roomStats.total, roomCulled: roomStats.culled, roomMeshes: roomStats.meshes ?? 0 };
    },
    invalidate,
    sceneChanged() {
      if (lost || disposed) return;
      renderer.renderLists.dispose();
      renderer.shadowMap.needsUpdate = true;
      invalidate();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.abort();
      observer.disconnect?.();
      renderer.dispose?.();
    },
    render(scene, playing, activeCamera = camera) {
      if (lost || disposed || !scene || !(playing || renderPending)) return false;
      renderPending = false;
      if (activeCamera === camera && camera.parent === scene) {
        camera.getWorldPosition(viewer);
        withDistanceCulling(scene, viewer, () => withRoomOcclusion(scene,camera,() => renderer.render(scene,camera),roomStats), distanceStats);
      } else if (activeCamera === camera) {
        distanceStats.total = distanceStats.culled = 0;
        roomStats.total = roomStats.culled = 0;
        renderer.render(scene, camera);
      } else {
        distanceStats.total = distanceStats.culled = 0;
        roomStats.total = roomStats.culled = 0;
        const fog = scene.fog;
        // Distance fog is tuned for the player at ground level.
        scene.fog = null;
        try {
          renderer.render(scene, activeCamera);
        } finally {
          scene.fog = fog;
        }
      }
      return true;
    },
  };
}
