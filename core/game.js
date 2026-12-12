import { guardRideExit } from './ride-exit-guard.js';
import { createTutorialEngine, rectCenter } from './tutorial.js';
import { createObjectCornerProjector } from './object-screen-corner.js';
import { createTapGuide, createTapGuideProjector } from './tap-guide.js';
import { renderAreaList } from './area-picker.js';
import { hasArea, isPublicArea, validateAreaRegistry } from './area-registry.js';
import { createAudio } from './audio.js';
import { createFadeTransition, createSceneIntro } from './cinematic.js';
import { createFrameMeter, isFpsView } from './frame-meter.js';
import { createInteractiveSceneManager, validateInteractiveScenes } from './interactive-scenes.js';
import { createTapInteractions, validateTapTargets } from './tap-interactions.js';
import { createDragDrop, validateDragTargets } from './drag-drop.js';
import { createView } from './renderer.js';
import {createSceneRide} from './scene-ride.js';
import { createScenePhoto } from './scene-camera.js';
import { createObjectQueuePanel } from './object-queue-panel.js';
import { AreaInitializationError, areaURL, createWorldManager } from './world-manager.js';

const areaLoadTimeout = 30_000;
const areasWithoutRegularHandGuides = new Set(['flower-garden', 'home-decor', 'wardrobe-concert']);

export async function createGame({ game, loadThree, areas, defaultArea, areaAliases = {} }) {
  validateAreaRegistry(areas);

  const canvas = game.querySelector('#view');
  const start = game.querySelector('#start');
  const startLabel = game.querySelector('#start-label');
  const chooseLevel = game.querySelector('#choose-level');
  const levelPicker = game.querySelector('#level-picker');
  const areaList = game.querySelector('#area-list');
  const menuMessage = game.querySelector('#menu-message');
  const notice = game.querySelector('#notice');
  const retryArea = game.querySelector('#area-retry');
  const heading = game.querySelector('#menu-title');
  const areaName = game.querySelector('.wordmark small');
  const frameMeter = createFrameMeter(game.querySelector('#fps-meter'));
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(orientation: portrait)');
  const theme = document.querySelector('meta[name="theme-color"]');
  const touchDevice = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
  game.dataset.input = touchDevice ? 'touch' : 'mouse';

  let route;
  let transition;
  let activeURL;
  let terminal = false;
  let suspended = false;
  let frameId = null;
  let previousFrame = null;
  let finishStartup;
  const ready = new Promise(resolve => { finishStartup = resolve; });
  const playing = () => !terminal && !suspended && !document.hidden && !portrait.matches && game.dataset.state === 'playing';
  const sceneInput = () => playing();

  function showError(message) {
    delete game.dataset.home;
    game.dataset.state = 'error';
    menuMessage.textContent = message;
    notice.textContent = '';
    startLabel.textContent = 'Reload game';
    start.hidden = false;
    start.disabled = false;
    chooseLevel.disabled = true;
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
    const canonical = id => Object.hasOwn(areaAliases,id) ? areaAliases[id] : id;
    const explicit = canonical(url.searchParams.get('area'));
    if (hasArea(areas, explicit)) return explicit;
    const arrival = canonical(url.searchParams.get('arrive'));
    return isPublicArea(areas, arrival) ? arrival : null;
  }
  function requestedScene(url, id) {
    const sceneId = url.searchParams.get('scene');
    const index = areas[id].scenes?.findIndex(scene => scene.id === sceneId) ?? -1;
    return index < 0 ? { sceneIndex: 0 } : { sceneIndex: index, sceneId };
  }

  function writeSceneURL(historyMode, id, sceneId) {
    if (historyMode) history[historyMode](null, '', areaURL(new URL(location.href), id, sceneId));
    activeURL = new URL(location.href);
  }

  const initialArea = requestedArea(new URL(location.href));
  if (initialArea) {
    showArea(initialArea);
    notice.textContent = areas[initialArea].loadingMessage ?? `Loading ${areas[initialArea].title}…`;
  } else {
    notice.textContent = 'Preparing the scene menu…';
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
        terminate('The WebGL context was lost. Reload the page to continue playing.');
      },
    });
  } catch {
    showError('WebGL 2 is unavailable. Try a browser with hardware acceleration enabled.');
    return;
  }

  const { camera } = view;
  const audio = createAudio(game.querySelector('#sound'));
  const audioRight=new THREE.Vector3(),audioPosition=new THREE.Vector3();
  const audioOrientation=new THREE.Quaternion();
  function syncAudioListener(){
    const listener=camera;
    listener.getWorldPosition(audioPosition);
    listener.getWorldQuaternion(audioOrientation);
    audioRight.set(1,0,0).applyQuaternion(audioOrientation);
    audio.setListener(audioPosition,audioRight);
  }
  const explorationOverlay = game.querySelector('#guided-fade');
  const explorationButtons = [...game.querySelectorAll('.guided-navigation button')];
  const explorationFade = createFadeTransition({
    setOpacity(opacity) {
      explorationOverlay.style.opacity = String(opacity);
      explorationOverlay.hidden = !explorationFade.active;
      for (const button of explorationButtons) button.disabled = explorationFade.active || (button.id === 'scene-camera' ? sceneIntro.waiting : Number(game.querySelector('#scene-position').textContent.split('/')[1]) <= 1);
    },
  });
  const orderPanel=game.querySelector('#harvest-orders');
  const orderIcons={carrot:'🥕',watermelon:'🍉',peanut:'🥜',apple:'🍎',tomato:'🍅',corn:'🌽',pumpkin:'🎃',eggplant:'🍆',orange:'🍊',durian:'',banana:'🍌'};
  let orderKey='';
  function syncHarvestOrders(targets){
    if(!orderPanel)return;
    const orders=targets?.getHarvestOrders?.();
    orderPanel.hidden=!orders||sceneIntro.waiting||sceneIntro.active;
    if(!orders)return;
    const key=JSON.stringify(orders);if(key===orderKey)return;orderKey=key;
    Array.from(orderPanel.children).forEach((slot,i)=>{const type=orders[i];slot.textContent=orderIcons[type]??'';slot.classList.toggle('durian-order',type==='durian');slot.setAttribute('aria-label',type??'Delivered');});
  }
  const introOverlay=game.querySelector('#scene-intro-fade');
  const scenePlay=game.querySelector('#scene-play');
  const sceneIntro=createSceneIntro({
    setOpacity(alpha){introOverlay.style.opacity=String(alpha);introOverlay.hidden=alpha===0;view.invalidate();},
    setActive(active){if(active)game.dataset.sceneIntro='true';else delete game.dataset.sceneIntro;},
    setWaiting(waiting){scenePlay.hidden=!waiting;game.querySelector('#scene-camera').disabled=waiting;},
    setPose(pose){
      if(motionPreference.matches)return;
      camera.position.set(...pose.position);
      camera.lookAt(...pose.target);
      camera.updateMatrixWorld();
    },
  });
  const interactiveScenes = createInteractiveSceneManager({
    fade: explorationFade,
    resolveScene: (entry, index) => worlds.active?.sceneSession ? worlds.selectScene(index) : entry,
    onError(error) { console.error('Scene could not load; keeping current scene.', error); },
    applyCamera(scene) {
      closePhoto();
      view.resetSceneZoom();
      view.setSceneFrame(scene.framing);
      camera.position.set(...scene.position);
      camera.lookAt(...scene.target);
      camera.updateMatrixWorld();
      view.invalidate();
    },
    onChange(scene, index, count, reason) {
      closePhoto();
      worlds.active?.area.onInteractiveSceneChange?.(scene);
      view.sceneChanged();
      const targets = worlds.active?.sceneSession?.current ?? worlds.active?.area;
      selectRotatable(null);
      tapInteractions.setScene(scene?.id ?? null, targets?.tapTargets ?? []);
      dragDrop.setScene(scene?.id ?? null, targets?.dragTargets ?? [], targets?.dropZones ?? []);
      audio.setScore(scene ? targets?.music ?? worlds.active?.definition.music : undefined);
      const regularGuides = regularHandGuidesEnabled();
      const guideScene = scene && regularGuides ? targets : null;
      if (worlds.active?.id === 'home-decor' && scene?.id === 'cozy-kitchen') {
        tapGuide.mount(targets, 'extinguisher');
      } else {
        tapGuide.mount(guideScene);
      }
      tapGuide2.mount(guideScene);
      queuePanel.mount([]);
      sceneIntro.mount(scene?targets:null,()=>queuePanel.mount(scene ? targets?.objectQueue ?? [] : [],targets?.tutorial));
      syncHarvestOrders(scene?targets:null);
      if (scene) {
        game.dataset.scene = scene.id;
        const id = worlds.active.id;
        const title = areas[id].scenes?.[index].title;
        if (title) {
          const split = title.lastIndexOf(' ');
          heading.firstChild.textContent = split < 0 ? '' : title.slice(0, split + 1);
          heading.querySelector('span').textContent = title.slice(split + 1);
          document.title = `Kids World — ${title}`;
          if (reason === 'navigate') writeSceneURL('replaceState', id, scene.id);
        }
        game.querySelector('#scene-position').textContent = (index + 1) + ' / ' + count;
        for (const button of explorationButtons) if (button.id !== 'scene-camera') button.disabled = count <= 1;
      } else {
        delete game.dataset.scene;
        game.querySelector('#scene-position').textContent = '';
      }
    },
  });
  const unlockedNavigation = () => sceneInput() && !explorationFade.active && !sceneIntro.active && !game.dataset.cameraMode && !game.dataset.sceneRide;
  const unlockedInput = () => unlockedNavigation() && !sceneIntro.waiting;
  const rotateButton = game.querySelector('#rotate-object');
  const rotateStatus = game.querySelector('#rotate-object-status');
  const projectRotateCorner = createObjectCornerProjector(THREE);
  let selectedRotatable = null, rotateAnchor = null;
  function selectMovedObject(object) {
    const targets = worlds.active?.sceneSession?.current ?? worlds.active?.area;
    const target = targets?.tapTargets?.find(t => t.object === object && typeof t.onRotate === 'function');
    selectRotatable(target ?? null);
    rotateAnchor = null;
  }
  function selectRotatable(target) {
    if (target !== selectedRotatable) rotateAnchor = null;
    selectedRotatable = target;
    if (rotateStatus) rotateStatus.textContent = '';
    if (!rotateButton) return;
    rotateButton.removeAttribute?.('data-blocked');
    if (!target) rotateButton.hidden = true;
    else rotateButton.setAttribute('aria-label', 'Rotate ' + target.object.name + ' 90 degrees');
  }
  function updateRotateButton() {
    if (!rotateButton || !selectedRotatable) return;
    if (!unlockedInput() || levelPicker.open || queuePanel.dragging || dragDrop.active ||
        !selectedRotatable.object.visible) {
      rotateButton.hidden = true;
      return;
    }
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!rotateAnchor || rotateAnchor.width !== width || rotateAnchor.height !== height) {
      const point = projectRotateCorner(selectedRotatable.object, camera, width, height);
      rotateAnchor = point ? { width, height, x: Math.round(point.x + 8), y: Math.round(point.y + 8) } : null;
      if (rotateAnchor) {
        rotateButton.style.setProperty('--rotate-x', rotateAnchor.x + 'px');
        rotateButton.style.setProperty('--rotate-y', rotateAnchor.y + 'px');
      }
    }
    rotateButton.hidden = !rotateAnchor;
  }
  rotateButton?.addEventListener('click', () => {
    const target = selectedRotatable;
    if (!unlockedInput() || levelPicker.open || queuePanel.dragging || dragDrop.active ||
        !target?.object.visible || target.enabled?.() === false) return;
    const turned = target.onRotate();
    rotateButton.toggleAttribute('data-blocked', !turned);
    if (rotateStatus) rotateStatus.textContent = turned ? '' : 'No room to turn';
    if (turned) audio.effect('interact');
    view.invalidate();
  });
  scenePlay.addEventListener('click',()=>{
    if(!unlockedNavigation()||!sceneIntro.waiting)return;
    cancelInputs();sceneIntro.start();scenePlay.blur();view.invalidate();
  });
  const worlds = createWorldManager(THREE, {
    areas, camera, touch: touchDevice, prepare: preparePresentation,
    services: {
      isPlaying: sceneInput,
      isSceneRide: () => Boolean(game.dataset.sceneRide),
      isScenePhoto: () => Boolean(game.dataset.cameraMode),
      playCue: (notes, source) => { if (!playing()) return false; if (source) syncAudioListener(); return audio.playCue(notes, source); },
      setMusicDuck: active => audio.setMusicDuck(playing() && active),
      setSceneMusic: score => audio.setScore(score),
      reducedMotion: () => motionPreference.matches,
      startSceneRide: config=>unlockedInput()&&!queuePanel.dragging&&sceneRide.start(config),
    },
  });
  const dragDrop = createDragDrop(THREE, {
    canvas, camera, invalidate: view.invalidate,
    onAccepted(target) {
      selectMovedObject(target.object);
      if (target.guideGesture === 'drag') { tapGuide.mark(target); tapGuide2.mark(target); }
      if (!target.silent) audio.effect('interact');
      view.invalidate();
    },
  });
  const tapInteractions = createTapInteractions(THREE, {
    canvas, camera, dragDrop,
    enabled: () => playing() && !explorationFade.active && !sceneIntro.active && !sceneIntro.waiting && !game.dataset.sceneRide && !game.dataset.photoPreview && !game.dataset.cameraTransition && !queuePanel.dragging && interactiveScenes.active,
    observationMode: () => Boolean(game.dataset.cameraMode),
    onPan(dx,dy) { view.panSceneZoom(dx,dy); },
    onMiss() { selectRotatable(null); },
    runAction(target, hit) {
      try {
        if (target.onTap({ hit, scene: interactiveScenes.current }) === false) return;
        selectRotatable(typeof target.onRotate === 'function' ? target : null);
        tapGuide.mark(target);tapGuide2.mark(target);
        if (!target.silent) audio.effect('interact');
        view.invalidate();
      } catch (error) {
        console.error(error);
        terminate('This interaction could not finish. Reload the game to try again.');
      }
    },
  });
  let lastGuideInput = performance.now();
  const regularHandGuidesEnabled = () => !areasWithoutRegularHandGuides.has(worlds.active?.id);
  const guideIdle = () => performance.now() - lastGuideInput >= 5000;
  const guideActivity = () => { lastGuideInput = performance.now(); };
  const guideListeners = new AbortController();
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'wheel']) {
    game.addEventListener(type, guideActivity, {capture:true, signal:guideListeners.signal});
  }
  const cctvGuide = createTutorialEngine({hand:game.querySelector('#tap-guide-hand')});
  let cctvExitLearned = false;
  const queuePanel=createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled:()=>unlockedInput()&&!dragDrop.active,
    guideEnabled:()=>regularHandGuidesEnabled()&&guideIdle()&&!tapInteractions.pressing,
    onAccepted(item){selectMovedObject(item.object);if(!item.silent)audio.effect('interact');}});
  const tapGuideOn=()=>unlockedInput()&&!game.dataset.cameraMode&&!game.dataset.photoPreview&&!game.dataset.cameraTransition&&!queuePanel.guiding&&!queuePanel.dragging&&!dragDrop.active;
  const tapGuide=createTapGuide({hand:game.querySelector('#tap-guide-hand'),project:createTapGuideProjector(THREE,{camera,canvas}),enabled:tapGuideOn});
  // A second hand for scenes that point at two targets at once (Little Town shops).
  const hand2=game.querySelector('#tap-guide-hand-2');
  const tapGuide2=createTapGuide({hand:hand2,slot:1,project:createTapGuideProjector(THREE,{camera,canvas}),enabled:tapGuideOn});
  function cancelInputs(){guideActivity();cctvGuide.cancel();tapInteractions.cancel();queuePanel.cancel();tapGuide.cancel();tapGuide2.cancel();selectRotatable(null);}
  window.addEventListener('blur', cancelInputs);
  function syncFrameMeter() {
    frameMeter.setActive(Boolean(route?.fps && sceneInput() && !document.hidden));
  }

  function syncView(url = new URL(location.href)) {
    route = { fps: isFpsView(url) };
    syncFrameMeter();
  }

  function stopPlaying() {
    closePhoto();
    cancelInputs();
    explorationFade.cancel();
    stopFrames();
    frameMeter.setActive(false);
    audio.setPlaying(false);
  }

  function menu(paused) {
    game.dataset.state = paused ? 'paused' : 'menu';
    stopPlaying();
    start.hidden = false;
    start.disabled = false;
    chooseLevel.disabled = false;
    startLabel.textContent = paused ? 'Resume playing' : 'Play';
    menuMessage.textContent = paused ? 'Take a break, then continue playing.' : worlds.active.definition.description;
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
    game.dataset.home = 'true';
    game.dataset.state = 'menu';
    areaName.textContent = 'Choose Area';
    document.title = 'Kids World';
    theme.content = areas[defaultArea].themeColor;
    canvas.setAttribute('aria-label', 'Kids World');
    heading.firstChild.textContent = 'Kids ';
    heading.querySelector('span').textContent = 'World';
    menuMessage.textContent = 'Choose a scene to play.';
    startLabel.textContent = 'Choose Area';
    start.hidden = false;
    start.disabled = false;
    chooseLevel.disabled = false;
    notice.textContent = '';
    retryArea.hidden = true;
    view.sceneChanged();
    if (open && !game.inert) openScenePicker();
    finishStartup();
  }

  const scenePhoto=createScenePhoto({game,view,enabled:()=>unlockedInput()&&interactiveScenes.active,
    getScene:()=>interactiveScenes.current?.renderScene??worlds.active?.scene,
    getConfig:()=>interactiveScenes.current,
    onCancelInput:cancelInputs,reducedMotion:()=>motionPreference.matches,
  });
  const cctvOverlay = game.querySelector('#scene-cctv');
  const cctvLabel = game.querySelector('#scene-cctv-label');
  const sceneRide=createSceneRide(THREE,{camera,invalidate:view.invalidate,reducedMotion:()=>motionPreference.matches,
    onStart(){cancelInputs();view.resetSceneZoom();},
    setActive(active, label) {
      const wasCctv = Boolean(game.dataset.sceneCctv);
      if (active) game.dataset.sceneRide = 'true';
      else delete game.dataset.sceneRide;
      if (label && active) {
        game.dataset.sceneCctv = 'true';
        view.setSceneFrame({ verticalFov: 76, minVerticalFov: 64, fitNarrow: true });
        if (cctvLabel) cctvLabel.textContent = label;
      } else if (wasCctv) {
        delete game.dataset.sceneCctv;
        view.setSceneFrame(interactiveScenes.current?.framing ?? null);
      }
      if (cctvOverlay) cctvOverlay.hidden = !(label && active);
      const exit = game.querySelector('#scene-ride-exit');
      if (exit) exit.hidden = !active;
    },
  });
  guardRideExit(cctvOverlay, () => {
    if (game.dataset.sceneCctv) { cctvExitLearned=true; cctvGuide.cancel(); sceneRide.cancel(); }
  });
  guardRideExit(game.querySelector('#scene-ride-exit'),()=>{if(game.dataset.sceneCctv)cctvExitLearned=true;cctvGuide.cancel();sceneRide.cancel();});
  function closePhoto(){scenePhoto.close();sceneRide.cancel();}
  for (const [id, direction] of [['guided-prev', -1], ['guided-next', 1]]) {
    game.querySelector('#' + id).addEventListener('click', () => {
      if (!unlockedNavigation()) return;
      if (interactiveScenes.navigate(direction)) {
        cancelInputs();
        view.invalidate();
      }
    });
  }

  function preparePresentation({ area, sceneSession }) {
    if (sceneSession) return { scenes: sceneSession.entries };
    const scenes = validateInteractiveScenes(area.interactiveScenes);
    validateTapTargets(area.tapTargets ?? [], scenes);
    validateDragTargets(area.dragTargets ?? [], area.dropZones ?? [], scenes);
    return { scenes };
  }

  function prepareVisit({ scenes }, sceneIndex) {
    game.dataset.interactiveScenes = 'true';
    interactiveScenes.mount(scenes, sceneIndex);
  }

  function clearVisitPresentation() {
    view.resetSceneZoom();
    view.setSceneFrame(null);
    interactiveScenes.clear();
    tapInteractions.clear();
    dragDrop.clear();
    delete game.dataset.interactiveScenes;
    if (levelPicker.open) levelPicker.close();
  }

  function cancelTransition() {
    clearTimeout(transition?.timer);
    transition = undefined;
    worlds.cancelLoad();
  }

  function disposeView() {
    guideListeners.abort();cctvGuide.dispose();sceneIntro.cancel();tapInteractions.dispose();queuePanel.dispose();tapGuide.dispose();tapGuide2.dispose();
    window.removeEventListener('blur', cancelInputs);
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

  async function enterArea(id, { sceneIndex, sceneId }, historyMode) {
    if (terminal || suspended) return;
    if (transition?.id === id && transition.sceneIndex === sceneIndex) {
      transition.historyMode = historyMode;
      transition.sceneId = sceneId;
      return;
    }
    cancelTransition();
    const request = {
      id, sceneIndex, historyMode, sceneId, fromHome: game.dataset.home === 'true',
      url: areaURL(new URL(location.href), id, sceneId),
    };
    transition = request;
    try {
      game.dataset.state = 'traveling';
      stopPlaying();
      if (levelPicker.open) levelPicker.close();
      retryArea.hidden = true;
      start.hidden = true;
      start.disabled = true;
      chooseLevel.disabled = true;
      notice.textContent = areas[id].loadingMessage ?? `Loading ${areas[id].title}…`;
      view.invalidate();

      request.timer = setTimeout(() => {
        if (transition === request) worlds.cancelLoad();
      }, areaLoadTimeout);
      const visit = await worlds.load(id, { sceneIndex });
      if (transition !== request) return;
      if (!visit) throw new Error('Area loading timed out.');
      clearVisitPresentation();
      audio.setScore(visit.definition.music);
      showArea(id);
      prepareVisit(visit.presentation, sceneIndex);
      delete visit.presentation;
      view.sceneChanged();
      writeSceneURL(request.historyMode, id, request.sceneId);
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
        notice.textContent = `${message} Choose another scene or reload to retry.`;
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

  function switchScene(id, index, historyMode) {
    stopPlaying();
    if (levelPicker.open) levelPicker.close();
    const selected = interactiveScenes.select(index);
    menu(false);
    if (selected) {
      writeSceneURL(historyMode, id, areas[id].scenes?.[index].id);
    } else {
      notice.textContent = 'This scene could not load. Choose another scene or try again.';
      if (activeURL && location.href !== activeURL.href) history.replaceState(null, '', activeURL);
    }
  }

  function openScenePicker() {
    if (levelPicker.open || transition || terminal || game.dataset.state === 'error') return;
    if (!worlds.active && game.dataset.home !== 'true') return;
    if (playing()) menu(true);
    const activeAreaButton = renderAreaList(areaList, {
      areas, currentArea: worlds.active?.id, currentScene: interactiveScenes.index,
      select(id, index) {
        if (id !== worlds.active?.id) {
          enterArea(id, { sceneIndex: index, sceneId: areas[id].scenes?.[index].id }, 'pushState');
        } else if (index === interactiveScenes.index) {
          levelPicker.close();
        } else {
          switchScene(id, index, 'pushState');
        }
      },
    });
    levelPicker.showModal();
    activeAreaButton?.scrollIntoView?.({ block: 'nearest' });
  }
  chooseLevel.addEventListener('click', openScenePicker);

  function startPlaying(pointerType) {
    if (terminal || suspended || document.hidden || portrait.matches || !worlds.active || !['menu', 'paused'].includes(game.dataset.state)) return;
    audio.unlock();
    if (game.dataset.state === 'menu' && pointerType) {
      game.dataset.input = pointerType === 'mouse' ? 'mouse' : 'touch';
    }
    start.blur();
    previousFrame = null;
    game.dataset.state = 'playing';
    syncFrameMeter();
    view.invalidate();
    audio.setPlaying(true);
    queuePanel.hint();
  }

  start.addEventListener('click', event => {
    if (game.dataset.state === 'error') location.reload();
    else if (game.dataset.home === 'true') openScenePicker();
    else startPlaying(event.pointerType);
  });
  function restoreArea(fromCache = false) {
    if (terminal || suspended) return;
    const url = new URL(location.href);
    const id = requestedArea(url);
    if (!id) { showHome(true); return; }
    const destination = requestedScene(url, id);
    if (worlds.active?.id !== id) {
      enterArea(id, destination);
      return;
    }
    const wasTraveling = Boolean(transition);
    cancelTransition();
    if (interactiveScenes.index !== destination.sceneIndex) {
      switchScene(id, destination.sceneIndex);
      return;
    }
    activeURL = url;
    if (fromCache) {
      menu(game.dataset.state === 'paused');
      syncView(url);
      return;
    }
    if (route && (route.fps !== isFpsView(url))) {
      if (wasTraveling) menu(false);
      else syncView(url);
      return;
    }
    if(wasTraveling)menu(false);
    else syncView(url);
  }

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && playing()) {
      if(sceneRide.active)sceneRide.cancel();else if (scenePhoto.active) scenePhoto.close({animate:true}); else menu(true);
    }
  });
  portrait.addEventListener('change', () => {
    if (terminal || suspended) return;
    if (portrait.matches) {
      if (levelPicker.open) levelPicker.close();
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
      const activeScene = sceneInput();
      if (activeScene) {
        const elapsed = previousFrame === null ? 0 : Math.min(0.25, Math.max(0, (stamp - previousFrame) / 1000));
        const dt = Math.min(elapsed, 0.05);
        previousFrame = stamp;
        if (explorationFade.active) explorationFade.update(dt);
        scenePhoto.update(elapsed);
        if(!explorationFade.active)sceneIntro.update(elapsed);
        queuePanel.hint();tapGuide.hint();tapGuide2.hint();
        if (regularHandGuidesEnabled() && game.dataset.sceneCctv && guideIdle() && !cctvExitLearned && !cctvGuide.running) {
          const exit = game.querySelector('#scene-ride-exit');
          if (exit && !exit.hidden) cctvGuide.start({gesture:'tap',
            enabled:()=>playing()&&guideIdle()&&Boolean(game.dataset.sceneCctv),
            completed:()=>cctvExitLearned,
            resolvePoints:()=>exit.hidden?null:{from:rectCenter(exit.getBoundingClientRect())}});
        }
        syncAudioListener();
        if(!sceneIntro.waiting)worlds.update(dt, camera.position, elapsed, { interactiveScene: interactiveScenes.current });
        syncHarvestOrders(worlds.active?.sceneSession?.current);
        sceneRide.update(dt);
        syncAudioListener();
        if (worlds.active !== visit || terminal) return;
        updateRotateButton();
      }
      const rendered = view.render(interactiveScenes.current?.renderScene ?? visit.scene, activeScene);
      if (rendered && route?.fps) frameMeter.sample(stamp, () => view.readMetrics(), interactiveScenes.current?.renderScene ?? visit.scene);
      if (sceneInput()) scheduleFrame();
    } catch (error) {
      console.error(error);
      terminate('The game could not continue. Reload the page to try again.');
    }
  }

  const url = new URL(location.href);
  const id = requestedArea(url);
  if (id) enterArea(id, requestedScene(url, id), 'replaceState');
  else showHome(true);
  await ready;
}

