import { beginCollisionFrame, readCollisionMetrics } from './collision-grid.js';
import { renderAreaList } from './area-picker.js';
import { hasArea, isPublicArea, validateAreaRegistry } from './area-registry.js';
import { createAudio } from './audio.js';
import { createControls } from './controls.js';
import { createFadeTransition } from './cinematic.js';
import { createDroneView, isDroneView, replaceDroneView } from './drone-view.js';
import { createFrameMeter, isFpsView } from './frame-meter.js';
import { createMissionHud } from './hud.js';
import { normalizeMissionStatus } from './missions.js';
import { createInteractions } from './interactions.js';
import { createInteractiveSceneManager, validateInteractiveScenes } from './interactive-scenes.js';
import { createTapInteractions, validateTapTargets } from './tap-interactions.js';
import { createDragDrop, validateDragTargets } from './drag-drop.js';
import { PLAYER_ONLY_LAYER } from './render-layers.js';
import { createLevelProgress } from './level-progress.js';
import { PLAYER_RADIUS } from './movement.js';
import { createPlayer } from './player.js';
import { createView } from './renderer.js';
import { AreaInitializationError, areaURL, createWorldManager } from './world-manager.js';

const controlKey = 'kids-world-controls';
const defaultControls = 'guided-exploration';
const controlModes = new Set([defaultControls, 'one-finger', 'two-finger']);
const areaLoadTimeout = 30_000;

function savedControls() {
  try {
    const mode = localStorage.getItem(controlKey);
    if (controlModes.has(mode)) return mode;
  } catch {
    // Use the default when local storage is unavailable.
  }
  return defaultControls;
}

function speedSetting(dialog, id) {
  const slider = dialog.querySelector('#' + id);
  const display = dialog.querySelector('#' + id + '-value');
  const key = 'kids-world-' + id;
  let ratio = 1;

  function update(value) {
    const speed = Number(value || 100);
    const percent = Number.isFinite(speed) ? Math.min(100, Math.max(50, Math.round(speed))) : 100;
    slider.value = String(percent);
    slider.setAttribute('aria-valuetext', percent + '%');
    display.textContent = percent + '%';
    ratio = percent / 100;
  }

  try { update(localStorage.getItem(key)); } catch { update(100); }
  slider.addEventListener('input', () => update(slider.value));
  slider.addEventListener('change', () => {
    update(slider.value);
    try { localStorage.setItem(key, slider.value); } catch {
      // The setting still applies for this session.
    }
  });
  return () => ratio;
}

export async function createGame({ game, loadThree, areas, defaultArea }) {
  validateAreaRegistry(areas);

  const canvas = game.querySelector('#view');
  const joystick = game.querySelector('#joystick');
  const start = game.querySelector('#start');
  const startLabel = game.querySelector('#start-label');
  const droneEntry = game.querySelector('#open-drone');
  const chooseLevel = game.querySelector('#choose-level');
  const openSettings = game.querySelector('#open-settings');
  const settings = game.querySelector('#settings');
  const turnSpeed = speedSetting(settings, 'turn-speed');
  const moveSpeed = speedSetting(settings, 'move-speed');
  const levelPicker = game.querySelector('#level-picker');
  const areaList = game.querySelector('#area-list');
  const restart = game.querySelector('#restart');
  const menuMessage = game.querySelector('#menu-message');
  const notice = game.querySelector('#notice');
  const retryArea = game.querySelector('#area-retry');
  const heading = game.querySelector('#menu-title');
  const areaName = game.querySelector('.wordmark small');
  const missionHud = createMissionHud(game);
  const frameMeter = createFrameMeter(game.querySelector('#fps-meter'));
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(orientation: portrait)');
  const theme = document.querySelector('meta[name="theme-color"]');
  const touchDevice = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
  game.dataset.input = touchDevice ? 'touch' : 'mouse';
  let guidedPointIndex = -1;
  let controlMode = savedControls();
  syncControlMode();
  settings.querySelector(`#controls-${controlMode}`).checked = true;

  let drone;
  let route;
  let transition;
  let activeURL;
  let terminal = false;
  let suspended = false;
  let frameId = null;
  let previousFrame = null;
  let interactionRevision = 0;
  let guidedCamera;
  let guidedFov;
  let driveVehicle;
  let stepDistance = 0;
  let finishStartup;
  const ready = new Promise(resolve => { finishStartup = resolve; });
  const playing = () => !terminal && !suspended && !document.hidden && !portrait.matches && game.dataset.state === 'playing';
  const playerInput = () => playing() && !drone?.camera && !game.dataset.photoPreview;
  const touchMode = () => game.dataset.input === 'touch';

  function syncControlMode() {
    const effective = game.dataset.interactiveScenes ? 'guided-exploration' : controlMode === 'guided-exploration' && !game.dataset.guidedExploration ? 'one-finger' : controlMode;
    game.dataset.controls = effective;
    joystick.setAttribute('aria-label', effective === 'two-finger' ? 'Movement joystick' : 'Movement and steering joystick');
  }

  function showError(message) {
    drone?.stop();
    droneEntry.hidden = true;
    missionHud.reset();
    delete game.dataset.home;
    game.dataset.state = 'error';
    menuMessage.textContent = message;
    notice.textContent = '';
    startLabel.textContent = 'Reload game';
    start.hidden = false;
    start.disabled = false;
    restart.disabled = true;
    chooseLevel.disabled = true;
    openSettings.disabled = true;
    retryArea.hidden = true;
  }

  function showArea(id) {
    delete game.dataset.home;
    const definition = areas[id];
    game.dataset.level = id;
    areaName.textContent = definition.title;
    document.title = `Kids World — ${definition.title}`;
    theme.content = definition.themeColor;
    canvas.setAttribute('aria-label', definition.canvasLabel);
    heading.firstChild.textContent = definition.heading[0] + ' ';
    heading.querySelector('span').textContent = definition.heading[1];
    menuMessage.textContent = definition.description;
  }

  // Only an explicit route selects an area; remembered areas never choose startup.
  function requestedArea(url) {
    const explicit = url.searchParams.get('area');
    if (hasArea(areas, explicit)) return explicit;
    const arrival = url.searchParams.get('arrive');
    return isPublicArea(areas, arrival) ? arrival : null;
  }
  const initialArea = requestedArea(new URL(location.href));
  if (initialArea) {
    showArea(initialArea);
    notice.textContent = areas[initialArea].loadingMessage ?? `Loading ${areas[initialArea].title}…`;
  } else {
    notice.textContent = 'Preparing the area menu…';
  }

  let THREE;
  try {
    THREE = await loadThree();
  } catch (error) {
    console.error(error);
    showError('Three.js failed to load. Check your internet connection and reload the page.');
    return;
  }

  let view;
  try {
    view = createView(THREE, {
      game, canvas, fullscreen: game.querySelector('#fullscreen'), touchDevice, onInvalidate: scheduleFrame,
      contextLost() {
        terminate('The WebGL context was lost. Reload the page to continue exploring.');
      },
    });
  } catch {
    showError('WebGL 2 is unavailable. Try a browser with hardware acceleration enabled.');
    return;
  }

  const { camera } = view;
  const audio = createAudio(game.querySelector('#sound'), settings.querySelector('#sound-volume'), settings.querySelector('#sound-volume-value'));
  const audioRight=new THREE.Vector3(),audioPosition=new THREE.Vector3();
  const audioOrientation=new THREE.Quaternion();
  function syncAudioListener(){
    const listener=guidedCamera??camera;
    listener.getWorldPosition(audioPosition);
    listener.getWorldQuaternion(audioOrientation);
    audioRight.set(1,0,0).applyQuaternion(audioOrientation);
    audio.setListener(audioPosition,audioRight);
  }
  const progress = createLevelProgress(areas);
  const player = createPlayer(THREE, camera);
  const explorationOverlay = game.querySelector('#guided-fade');
  const explorationButtons = [...game.querySelectorAll('.guided-navigation button')];
  const explorationFade = createFadeTransition({
    setOpacity(opacity) {
      explorationOverlay.style.opacity = String(opacity);
      explorationOverlay.hidden = !explorationFade.active;
      for (const button of explorationButtons) button.disabled = explorationFade.active;
    },
  });
  const interactiveScenes = createInteractiveSceneManager({
    fade: explorationFade,
    applyCamera(scene) {
      view.resetSceneZoom();
      view.setSceneFrame(scene.framing);
      camera.position.set(...scene.position);
      camera.lookAt(...scene.target);
      camera.updateMatrixWorld();
      view.invalidate();
    },
    onChange(scene, index, count) {
      closePhoto();
      worlds.active?.area.onInteractiveSceneChange?.(scene);
      view.sceneChanged();
      tapInteractions.setScene(scene?.id ?? null, worlds.active?.area.tapTargets ?? []);
      dragDrop.setScene(scene?.id ?? null, worlds.active?.area.dragTargets ?? [], worlds.active?.area.dropZones ?? []);
      if (scene) {
        game.dataset.scene = scene.id;
        game.querySelector('#scene-position').textContent = (index + 1) + ' / ' + count;
      } else {
        delete game.dataset.scene;
        game.querySelector('#scene-position').textContent = '';
      }
    },
  });
  const unlockedInput = () => playerInput() && !explorationFade.active;
  const worlds = createWorldManager(THREE, {
    areas, camera, touch: touchDevice, playerRadius: PLAYER_RADIUS, prepare: preparePresentation,
    services: {
      hud: game, isPlaying: playerInput,
      playCue: (notes, source) => { if(!playing())return false; if(source)syncAudioListener(); return audio.playCue(notes,source); },
      setMusicDuck: active => audio.setMusicDuck(playing() && active),
      notify: message => { if (playing() && !interactiveScenes.active) missionHud.notify(message); },
      reducedMotion: () => motionPreference.matches,
      isPlayerGrounded: () => player.grounded,
      guideCamera: (look, options) => {
        const visit=worlds.active, revision=interactionRevision;
        if(!playerInput()||interactiveScenes.active||player.seated||!visit)return;
        return guideCamera(look,()=>worlds.active===visit&&visit.state==='active'&&revision===interactionRevision,options);
      },
      carryPlayer: distance => { if (playing() && !interactiveScenes.active) player.carryVertically(distance); },
      isLevelComplete: progress.has,
      completeLevel(id) {
        if (!playing() || interactiveScenes.active) return;
        progress.complete(id);
        view.sceneChanged();
      },
    },
  });
  const interactions = createInteractions(THREE, {
    button: game.querySelector('#interaction'),
    glyph: game.querySelector('#interaction-glyph'),
    label: game.querySelector('#interaction-label'),
    camera, playing: () => unlockedInput() && !interactiveScenes.active, allowNearby: () => !player.guided, touchMode,
    runAction(item) {
      const visit = worlds.active;
      const revision = interactionRevision;
      const current = () => worlds.active === visit && visit.state === 'active' && revision === interactionRevision;
      try {
        if (!item.silent) audio.effect('interact');
        item.act({
          sit: (...args) => { if (current()) sit(...args); },
          guideCamera: (look, options) => current() ? guideCamera(look, current, options) : undefined,
          relocate: spawn => { if (current()) relocate(spawn); },
        });
      } catch (error) {
        console.error(error);
        terminate('This interaction could not finish. Reload the game to try again.');
      }
    },
  });
  const dragDrop = createDragDrop(THREE, {
    canvas, camera, invalidate: view.invalidate,
    onAccepted() { audio.effect('interact'); view.invalidate(); },
  });
  const tapInteractions = createTapInteractions(THREE, {
    canvas, camera, dragDrop,
    enabled: () => unlockedInput() && interactiveScenes.active,
    observationMode: () => view.sceneZoomed,
    onDoubleTap(x,y) { view.toggleSceneZoom(x,y); },
    onPan(dx,dy) { view.panSceneZoom(dx,dy); },
    runAction(target, hit) {
      try {
        if (target.onTap({ hit, scene: interactiveScenes.current }) === false) return;
        if (!target.silent) audio.effect('interact');
        view.invalidate();
      } catch (error) {
        console.error(error);
        terminate('This interaction could not finish. Reload the game to try again.');
      }
    },
  });
  window.addEventListener('blur', tapInteractions.cancel);
  const controls = createControls(THREE, {
    game, canvas, joystick, thumb: game.querySelector('#joystick-thumb'),
    playing: unlockedInput, touchMode, seated: () => player.seated && !driveVehicle,
    driving: () => Boolean(driveVehicle),
    fixedScene: () => interactiveScenes.active,
    steeringMode: () => game.dataset.controls === 'one-finger',
    guidedExploration: () => Boolean(game.dataset.guidedExploration) && !driveVehicle,
    look(dx, dy) { player.look(dx * turnSpeed(), dy * turnSpeed()); },
    interact: interactions.interact,
    jump() { if (player.jump(worlds.active?.area)) audio.effect('jump'); },
    pause() { menu(true); },
  });
  function syncFrameMeter() {
    frameMeter.setActive(Boolean(route?.fps && playerInput() && !document.hidden));
  }

  function syncView(url = new URL(location.href)) {
    const visit = worlds.active;
    route = { drone: !interactiveScenes.active && isDroneView(url), fps: isFpsView(url) };
    if (route.drone) {
      explorationFade.cancel();
      drone ??= createDroneView(THREE, {
        game, canvas, aspect: () => camera.aspect, enabled: playing, invalidate: view.invalidate,
        exit() { changeDroneView(false); },
        placePlayer(landing) {
          // Do not strand an active vehicle, scripted camera or seat controller.
          if (player.seated) return 'Exit your vehicle or activity before placing the player.';
          relocate({ ...landing, yaw: camera.rotation.y, pitch: 0 }, landing.elevation);
        },
      });
      drone.start(visit);
      controls.clear();
      controls.releaseMouse();
      interactions.hide();
    } else drone?.stop();
    droneEntry.hidden = interactiveScenes.active || !drone || route.drone;
    syncFrameMeter();
  }

  function changeDroneView(enabled) {
    replaceDroneView(new URL(location.href), history, enabled);
    activeURL = new URL(location.href);
    syncView();
    previousFrame = null;
  }

  function stopPlaying() {
    closePhoto();
    tapInteractions.cancel();
    explorationFade.cancel();
    stopFrames();
    frameMeter.setActive(false);
    audio.setPlaying(false);
    controls.clear();
    controls.releaseMouse();
    drone?.cancelGesture();
    player.stop();
    interactions.hide();
  }

  function menu(paused) {
    game.dataset.state = paused ? 'paused' : 'menu';
    stopPlaying();
    start.hidden = false;
    start.disabled = false;
    restart.disabled = false;
    chooseLevel.disabled = false;
    openSettings.disabled = false;
    startLabel.textContent = paused ? 'Resume exploring' : 'Explore';
    menuMessage.textContent = paused ? 'Take a break, then continue exploring.' : worlds.active.definition.description;
    notice.textContent = '';
    retryArea.hidden = true;
    view.invalidate();
    if (!paused) syncView();
  }

  function showHome(open = false) {
    cancelTransition();
    stopPlaying();
    clearVisitPresentation();
    worlds.unload();
    audio.setScore(undefined);
    route = undefined;
    activeURL = undefined;
    delete game.dataset.level;
    delete game.dataset.seated;
    game.dataset.home = 'true';
    game.dataset.state = 'menu';
    areaName.textContent = 'Choose area';
    document.title = 'Kids World';
    theme.content = areas[defaultArea].themeColor;
    canvas.setAttribute('aria-label', 'Kids World');
    heading.firstChild.textContent = 'Kids ';
    heading.querySelector('span').textContent = 'World';
    menuMessage.textContent = 'Choose an area to explore.';
    startLabel.textContent = 'Choose area';
    start.hidden = false;
    start.disabled = false;
    restart.disabled = true;
    chooseLevel.disabled = false;
    openSettings.disabled = false;
    droneEntry.hidden = true;
    notice.textContent = '';
    retryArea.hidden = true;
    view.sceneChanged();
    if (open && !game.inert) openAreaPicker();
    finishStartup();
  }

  function relocate(spawn, ground) {
    controls.clear();
    stepDistance = 0;
    player.reset(spawn, worlds.active.area, ground);
  }

  function syncExploration() {
    const enabled = interactiveScenes.active || (controlMode === 'guided-exploration' && Boolean(worlds.active?.area.guidedViewpoints?.length));
    if (enabled) game.dataset.guidedExploration = 'true';
    else delete game.dataset.guidedExploration;
    syncControlMode();
    return enabled;
  }

  function selectGuidedPoint(index) {
    const points = worlds.active?.area.guidedViewpoints;
    if (!game.dataset.guidedExploration || !points?.length || player.seated) return false;
    guidedPointIndex = ((index % points.length) + points.length) % points.length;
    const point = points[guidedPointIndex];
    const yaw = Math.atan2(point.x - point.lookX, point.z - point.lookZ);
    relocate({ x: point.x, z: point.z, yaw, pitch: point.pitch ?? 0 }, point.elevation);
    interactions.hide();
    view.invalidate();
    return true;
  }

  function closePhoto(){
    delete game.dataset.photoPreview;
    game.querySelector('#scene-photo').hidden=true;
    const photo=game.querySelector('#scene-photo-image');photo.width=1;photo.height=1;
    previousFrame=null;
  }
  game.querySelector('#scene-camera').addEventListener('click',()=>{
    if(!unlockedInput()||!interactiveScenes.active)return;
    tapInteractions.cancel();
    const scene=interactiveScenes.current?.renderScene??worlds.active?.scene;
    try{
      if(!view.capture(scene,game.querySelector('#scene-photo-image')))return;
      game.dataset.photoPreview='true';game.querySelector('#scene-photo').hidden=false;
      previousFrame=null;
    }catch(error){console.warn('Photo preview unavailable',error);}
  });
  game.querySelector('#scene-photo-back').addEventListener('click',()=>{closePhoto();view.invalidate();});
  for (const [id, direction] of [['guided-prev', -1], ['guided-next', 1]]) {
    game.querySelector('#' + id).addEventListener('click', () => {
      if (!unlockedInput() || player.seated || !game.dataset.guidedExploration) return;
      if (interactiveScenes.active) {
        if (interactiveScenes.navigate(direction)) {
          tapInteractions.cancel();
          controls.clear();
          view.invalidate();
        }
        return;
      }
      const visit = worlds.active;
      const next = guidedPointIndex < 0 ? 0 : guidedPointIndex + direction;
      if (explorationFade.start(() => {
        if (worlds.active === visit) selectGuidedPoint(next);
      })) {
        controls.clear();
        interactions.hide();
        view.invalidate();
      }
    });
  }

  function preparePresentation({ definition, area }) {
    const { spawn } = definition;
    const ground = area.getGroundHeight?.(spawn.x, spawn.z, spawn.elevation) ?? 0;
    const items = area.interactions ?? [];
    if (!Number.isFinite(ground) || !Array.isArray(items)) throw new TypeError('Invalid area spawn or interactions.');
    if (!area.interactiveScenes && isDroneView(new URL(location.href))) {
      // Prepare the area bounds before discarding a working visit.
      void area.droneView;
    }
    const scenes = area.interactiveScenes ? validateInteractiveScenes(area.interactiveScenes) : null;
    if (scenes) {
      validateTapTargets(area.tapTargets ?? [], scenes);
      validateDragTargets(area.dragTargets ?? [], area.dropZones ?? [], scenes);
    }
    return { ground, items, scenes, missionStatus: normalizeMissionStatus(area.missionStatus) };
  }

  function prepareVisit({ ground, items, scenes, missionStatus }) {
    const { definition, area } = worlds.active;
    player.reset(definition.spawn, area, ground);
    delete game.dataset.seated;
    interactions.setItems(scenes ? [] : items);
    guidedPointIndex = -1;
    if (scenes) {
      game.dataset.interactiveScenes = 'true';
      camera.layers.disable(PLAYER_ONLY_LAYER);
      interactiveScenes.mount(scenes);
    }
    if (syncExploration() && !interactiveScenes.active) selectGuidedPoint(0);
    if (!interactiveScenes.active) missionHud.update(missionStatus);
  }

  function clearVisitPresentation() {
    view.resetSceneZoom();
    view.setSceneFrame(null);
    interactiveScenes.clear();
    tapInteractions.clear();
    dragDrop.clear();
    delete game.dataset.interactiveScenes;
    camera.layers.enable(PLAYER_ONLY_LAYER);
    guidedPointIndex = -1;
    delete game.dataset.guidedExploration;
    syncControlMode();
    interactionRevision++;
    guidedCamera = undefined;
    guidedFov = undefined;
    driveVehicle = undefined;
    delete game.dataset.driving;
    delete game.dataset.viewMode;
    stepDistance = 0;
    if (levelPicker.open) levelPicker.close();
    if (settings.open) settings.close();
    missionHud.reset();
    drone?.stop();
    interactions.setItems([]);
  }

  function resetArea() {
    if (terminal || suspended || transition || !worlds.active) return;
    stopPlaying();
    clearVisitPresentation();
    try {
      prepareVisit(worlds.reset());
      view.sceneChanged();
      menu(false);
    } catch (error) {
      console.error(error);
      terminate('This area could not restart. Reload the game to try again.');
    }
  }

  function cancelTransition() {
    clearTimeout(transition?.timer);
    transition = undefined;
    worlds.cancelLoad();
  }

  function disposeView() {
    tapInteractions.dispose();
    window.removeEventListener('blur', tapInteractions.cancel);
    try {
      view.dispose();
    } catch (error) {
      console.error('Could not finish renderer cleanup.', error);
    }
  }

  function terminate(message) {
    if (terminal) return;
    terminal = true;
    cancelTransition();
    stopPlaying();
    clearVisitPresentation();
    worlds.unload();
    disposeView();
    showError(message);
    finishStartup();
  }

  async function enterArea(id, historyMode) {
    if (terminal || suspended) return;
    if (transition?.id === id) {
      // A history navigation to the same pending area already chose its URL.
      transition.historyMode = historyMode;
      return;
    }
    cancelTransition();
    const request = { id, historyMode, fromHome: game.dataset.home === 'true', url: areaURL(new URL(location.href), id) };
    transition = request;
    try {
      game.dataset.state = 'traveling';
      stopPlaying();
      if (levelPicker.open) levelPicker.close();
      if (settings.open) settings.close();
      drone?.stop();
      droneEntry.hidden = true;
      retryArea.hidden = true;
      start.hidden = true;
      start.disabled = true;
      restart.disabled = true;
      chooseLevel.disabled = true;
      openSettings.disabled = true;
      notice.textContent = areas[id].loadingMessage ?? `Loading ${areas[id].title}…`;
      view.invalidate();

      request.timer = setTimeout(() => {
        if (transition === request) worlds.cancelLoad();
      }, areaLoadTimeout);
      const visit = await worlds.load(id);
      if (transition !== request) return;
      if (!visit) throw new Error('Area loading timed out.');
      clearVisitPresentation();
      prepareVisit(visit.presentation);
      delete visit.presentation;
      audio.setScore(visit.definition.music);
      view.sceneChanged();
      showArea(id);
      if (request.historyMode) history[request.historyMode](null, '', areaURL(new URL(location.href), id));
      activeURL = new URL(location.href);
      menu(false);
    } catch (error) {
      if (transition !== request) return;
      console.error(error);
      const { title, show } = areas[id];
      const initializationFailed = error instanceof AreaInitializationError;
      let message = `${title} could not load.`;
      if (initializationFailed) message = `${title} could not initialize.`;
      else if (!show) {
        message = navigator.onLine === false
          ? `${title} is unavailable offline. Connect to the internet and reload.`
          : `${title} is unavailable for this release. Reload to check for an update.`;
      }
      if (worlds.active && worlds.active.id !== id) {
        if (activeURL && location.href !== activeURL.href) history.replaceState(null, '', activeURL);
        menu(false);
        notice.textContent = `${message} You can keep exploring ${worlds.active.definition.title}.`;
        retryArea.href = request.url.href;
        retryArea.hidden = false;
      } else if (request.fromHome) {
        showHome();
        notice.textContent = `${message} Choose another area or reload to retry.`;
        retryArea.href = request.url.href;
        retryArea.hidden = false;
      } else {
        terminate(show || initializationFailed ? `${message} Reload the page to try again.` : message);
      }
    } finally {
      clearTimeout(request.timer);
      if (transition === request) {
        transition = undefined;
        finishStartup();
      }
    }
  }

  openSettings.addEventListener('click', () => {
    if (openSettings.disabled || settings.open) return;
    if (playing()) menu(true);
    settings.showModal();
  });
  settings.addEventListener('change', ({ target }) => {
    if (target.name !== 'controls' || !target.checked || !controlModes.has(target.value)) return;
    controlMode = target.value;
    guidedPointIndex = -1;
    if (syncExploration() && !interactiveScenes.active) selectGuidedPoint(0);
    controls.clear();
    try {
      localStorage.setItem(controlKey, controlMode);
    } catch {
      // Keep the selection for this page when storage is unavailable.
    }
    view.invalidate();
  });

  function openAreaPicker() {
    if (levelPicker.open || transition || terminal || game.dataset.state === 'error') return;
    if (!worlds.active && game.dataset.home !== 'true') return;
    if (playing()) menu(true);
    progress.refresh();
    renderAreaList(areaList, {
      areas, progress, current: worlds.active?.id,
      select(id) {
        if (id === worlds.active?.id) levelPicker.close();
        else enterArea(id, 'pushState');
      },
    });
    levelPicker.showModal();
  }
  chooseLevel.addEventListener('click', openAreaPicker);

  function guideCamera(look, current, { camera: rideCamera, prompt, drive, fov, viewMode } = {}) {
    const stop = player.guide(look);
    guidedCamera = rideCamera;
    guidedFov = Number.isFinite(fov) ? fov : undefined;
    if (viewMode) game.dataset.viewMode = viewMode;
    else delete game.dataset.viewMode;
    driveVehicle = drive;
    if (drive) game.dataset.driving = 'true';
    stepDistance = 0;
    if (prompt) interactions.pin(prompt);
    game.dataset.seated = 'true';
    controls.clear();
    interactions.hide();
    return spawn => {
      if (!current() || !stop()) return;
      delete game.dataset.seated;
      guidedCamera = undefined;
      guidedFov = undefined;
      driveVehicle = undefined;
      delete game.dataset.driving;
      delete game.dataset.viewMode;
      if (prompt) interactions.pin(null);
      controls.clear();
      if (spawn) relocate(spawn);
    };
  }

  function sit(pose, standLabel, onStand) {
    const revision = interactionRevision;
    player.sit(pose);
    game.dataset.seated = 'true';
    controls.clear();
    interactions.pin({
      label: standLabel,
      act() {
        if (revision !== interactionRevision || !player.seated) return;
        player.stand();
        delete game.dataset.seated;
        controls.clear();
        interactions.pin(null);
        onStand?.();
      },
    });
  }

  function startPlaying(pointerType) {
    if (terminal || suspended || document.hidden || portrait.matches || !worlds.active || !['menu', 'paused'].includes(game.dataset.state)) return;
    audio.unlock();
    if (game.dataset.state === 'menu' && pointerType) {
      game.dataset.input = pointerType === 'mouse' ? 'mouse' : 'touch';
    }
    controls.clear();
    interactions.hide();
    start.blur();
    previousFrame = null;
    game.dataset.state = 'playing';
    syncFrameMeter();
    if (!interactiveScenes.active) missionHud.update(worlds.active.area.missionStatus);
    view.invalidate();
    audio.setPlaying(true);
  }

  start.addEventListener('click', event => {
    if (game.dataset.state === 'error') location.reload();
    else if (game.dataset.home === 'true') openAreaPicker();
    else startPlaying(event.pointerType);
  });
  droneEntry.addEventListener('click', () => {
    if (droneEntry.hidden || transition) return;
    changeDroneView(true);
    startPlaying();
  });

  function restoreArea(fromCache = false) {
    if (terminal || suspended) return;
    const url = new URL(location.href);
    const id = requestedArea(url);
    if (!id) { showHome(true); return; }
    if (worlds.active?.id !== id) {
      enterArea(id);
      return;
    }
    const wasTraveling = Boolean(transition);
    cancelTransition();
    activeURL = url;
    if (fromCache) {
      menu(game.dataset.state === 'paused');
      syncView(url);
      return;
    }
    if (route && (route.drone !== isDroneView(url) || route.fps !== isFpsView(url))) {
      if (wasTraveling) menu(false);
      else syncView(url);
      return;
    }
    resetArea();
  }

  restart.addEventListener('click', resetArea);
  game.querySelector('#pause-reset').addEventListener('click', () => {
    if (game.dataset.state === 'paused') resetArea();
  });
  portrait.addEventListener('change', () => {
    if (terminal || suspended) return;
    if (portrait.matches) {
      if (levelPicker.open) levelPicker.close();
      if (settings.open) settings.close();
      if (game.dataset.state === 'playing') menu(true);
    } else { previousFrame = null; view.invalidate(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (terminal || suspended) return;
    if (document.hidden) {
      if (game.dataset.state === 'playing') menu(true);
      else stopPlaying();
    } else {
      previousFrame = null;
      view.invalidate();
    }
    syncFrameMeter();
  });
  window.addEventListener('popstate', () => restoreArea());
  window.addEventListener('pagehide', event => {
    suspended = true;
    cancelTransition();
    if (game.dataset.state === 'playing') menu(true);
    else stopPlaying();
    if (levelPicker.open) levelPicker.close();
    if (settings.open) settings.close();
    drone?.stop();
    missionHud.clearNotification();
    if (!event.persisted) {
      clearVisitPresentation();
      worlds.unload();
      disposeView();
    }
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    suspended = false;
    restoreArea(true);
  });

  function scheduleFrame() {
    if (!view || terminal || suspended || document.hidden || !worlds.active || frameId !== null) return;
    const scheduled = requestAnimationFrame(stamp => {
      if (frameId !== scheduled) return;
      frameId = null;
      frame(stamp);
    });
    frameId = scheduled;
  }

  function stopFrames() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    previousFrame = null;
  }

  function frame(stamp) {
    const visit = worlds.active;
    if (terminal || suspended || document.hidden || visit?.state !== 'active') return;
    try {
      const activePlayer = playerInput();
      if (!interactiveScenes.active) beginCollisionFrame(visit.area, Boolean(route?.fps && activePlayer));
      if (activePlayer) {
        const elapsed = previousFrame === null ? 0 : Math.min(0.25, Math.max(0, (stamp - previousFrame) / 1000));
        const dt = Math.min(elapsed, 0.05);
        previousFrame = stamp;
        if (explorationFade.active) explorationFade.update(dt);
        if (!interactiveScenes.active) {
          const input = controls.sample(dt);
          if (driveVehicle) driveVehicle(dt, input, moveSpeed());
          else if (!game.dataset.guidedExploration) stepDistance += player.move(dt, input.multiplyScalar(moveSpeed()), visit);
        }
        if (stepDistance >= 1.55) {
          audio.effect('step');
          stepDistance -= 1.55;
        }
        syncAudioListener();
        worlds.update(dt, camera.position, elapsed, { interactiveScene: interactiveScenes.current });
        syncAudioListener();
        if (worlds.active !== visit || terminal) return;
        if (!interactiveScenes.active) {
          missionHud.update(visit.area.missionStatus);
          interactions.update();
        }
      }
      drone?.update();
      const viewFov = guidedFov ?? camera.fov;
      if (guidedCamera && (guidedCamera.aspect !== camera.aspect || guidedCamera.fov !== viewFov)) {
        guidedCamera.aspect = camera.aspect;
        guidedCamera.fov = viewFov;
        guidedCamera.updateProjectionMatrix();
      }
      const rendered = view.render(interactiveScenes.current?.renderScene ?? visit.scene, activePlayer, drone?.camera ?? guidedCamera);
      if (rendered && route?.fps) frameMeter.sample(stamp, () => ({...view.readMetrics(), ...readCollisionMetrics(visit.area)}), visit.scene);
      if (playerInput()) scheduleFrame();
    } catch (error) {
      console.error(error);
      terminate('The game could not continue. Reload the page to try again.');
    }
  }

  const id = requestedArea(new URL(location.href));
  if (id) enterArea(id, 'replaceState');
  else showHome(true);
  await ready;
}
