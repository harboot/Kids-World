import { withDistanceCulling } from './object-distance.js';
import { createSceneCamera } from './scene-camera.js';

export function createView(THREE, { game, canvas, fullscreen, touchDevice, contextLost, onInvalidate = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touchDevice, powerPreference: 'high-performance' });
  const camera = new THREE.PerspectiveCamera(62, 1, 0.07, 115);
  const distanceStats = {total:0, culled:0};
  const viewer = new THREE.Vector3();
  let renderPending = true;
  let lost = false;
  let disposed = false;
  let previewRequest = null;
  const sceneCamera=createSceneCamera(camera,{
    size:()=>({width:canvas.clientWidth,height:canvas.clientHeight}),
    onZoomChange(active){if(active)game.dataset.sceneZoom='true';else delete game.dataset.sceneZoom;},
    invalidate,
  });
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

  function renderObjectPreview(){
    const request=previewRequest;previewRequest=null;
    if(!request||!canvas.width||!canvas.height)return;
    const {object,target}=request,ctx=target.getContext('2d');
    if(!ctx)return;
    const preview=new THREE.Scene();preview.background=new THREE.Color(0xf7f2e6);
    const model=object.clone(true);model.position.set(0,0,0);model.visible=true;preview.add(model);
    const bounds=new THREE.Box3().setFromObject(model);
    if(bounds.isEmpty())return;
    const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    const radius=Math.max(size.length()*.6,.1),aspect=canvas.width/canvas.height;
    const camera=new THREE.OrthographicCamera(-radius*aspect,radius*aspect,radius,-radius,.01,radius*20);
    camera.position.copy(center).add(new THREE.Vector3(radius*.8,radius*.45,radius*2.5));camera.lookAt(center);
    preview.add(new THREE.HemisphereLight(0xfff7e3,0x8da56b,2.3));
    const light=new THREE.DirectionalLight(0xffefcc,2);light.position.set(-3,5,5);preview.add(light);
    try {
      renderer.render(preview,camera);
      const side=Math.min(canvas.width,canvas.height);
      target.width=192;target.height=192;
      ctx.drawImage(canvas,(canvas.width-side)/2,(canvas.height-side)/2,side,side,0,0,192,192);
    } finally {
      // Cloned instanced meshes own their instance buffers, not shared geometry/materials.
      model.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
      renderer.renderLists.dispose();
    }
  }

  function resize() {
    if (lost || disposed) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touchDevice ? 1.35 : 1.75));
    renderer.setSize(width, height, false);
    sceneCamera.resize(width,height);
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
    requestObjectPreview(object,target){previewRequest={object,target};invalidate();},
    cancelObjectPreview(){previewRequest=null;},
    setSceneFrame: sceneCamera.setFrame,
    get sceneZoomed() { return sceneCamera.zoomed; },
    toggleSceneZoom: sceneCamera.toggleZoom,
    setSceneZoomState: sceneCamera.setZoomState,
    getSceneZoomState: sceneCamera.getZoomState,
    panSceneZoom: sceneCamera.pan,
    resetSceneZoom: sceneCamera.resetZoom,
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
        distanceTotal: distanceStats.total, distanceCulled: distanceStats.culled };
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
      previewRequest=null;
      listeners.abort();
      observer.disconnect?.();
      renderer.dispose?.();
    },
    render(scene, playing) {
      if (lost || disposed || !scene || !(playing || renderPending)) return false;
      renderPending = false;
      renderObjectPreview();
      camera.getWorldPosition(viewer);
      withDistanceCulling(scene, viewer, () => renderer.render(scene, camera), distanceStats);
      return true;
    },
  };
}
