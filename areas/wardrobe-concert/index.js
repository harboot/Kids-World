import { setupSceneLighting } from '../../core/scene-lighting.js';
import { createSceneKit } from '../../core/scene-kit.js';
import { createConcertFloorDecor } from './concert-floor-decor.js';
import { createConcertDecor } from './concert-decor.js';
import { concertCues, showMusic, standbyMusic } from './concert-audio.js';
import { createConcertEquipment } from './concert-equipment.js';
import { createConcertScenery } from './concert-scenery.js';
import { createConcertPerformance } from './concert-performance.js';
import { createConcertAudience } from './concert-audience.js';
import { createStageFloor } from './concert-stage-floor.js';
import { createConcertSpeakers } from './concert-speakers.js';
import { createCityNightConcert } from './city-night-concert.js';
import { createSceneTemplate } from '../../core/scene-template.js';
import { metadata } from './metadata.js';
import { addPerformer, performers } from './performers.js';
import { createWardrobe } from './wardrobe.js';
import { attachIdleGuide } from '../../core/hand-guide.js';
import { buildDressingRoom } from './dressing-room.js';
import { wardrobeItems } from './outfits.js';

// The game retains its camera across area visits. This keeps plain outfit data
// for that game only, and gives exporters and fresh games independent looks.
const outfitsByCamera = new WeakMap();

const roomCamera = {
  position: [0, 1.56, 4.10],
  target: [0, .92, 0],
  framing: { verticalFov: 37, minVerticalFov: 35, fitNarrow: true, photoMagnification: 1.16 },
};
const stageCamera = {
  position: [0, 2.6, 9.3],
  target: [0, .5, -.25],
  framing: { verticalFov: 36, minVerticalFov: 34, fitNarrow: true, photoMagnification: 1.16 },
};

function sceneShell({ THREE, scene }, background, groundColor, floorY = 0) {
  setupSceneLighting(THREE, scene, { sky: background, hemisphere: [0xfff7f0, 0xaba7ca, 2.1], sun: { color: 0xffe9d8, intensity: 2.25, position: [3, 5, 4] } });

  const kit = createSceneKit(THREE, scene, { material: 'standard' });
  function panel(color, size, position) {
    const mesh = new THREE.Mesh(kit.box, kit.matte(color));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    scene.add(mesh);
    return mesh;
  }
  panel(groundColor, [24, .12, 12], [0, floorY - .06, 2]);
  return panel;
}

function wardrobeRoom(context, descriptor, performer, outfits) {
  const { THREE, scene } = context;
  const { wall, accent } = performer;
  const panel = sceneShell(context, wall, 0xeae0d5);
  panel(wall, [18, 4, .12], [0, 2, -1.7]);
  panel(0xfff0e2, [18, .11, .09], [0, .055, -1.6]);
  const items = wardrobeItems(performer);
  const design = buildDressingRoom(context, panel, performer, items);
  const actor = addPerformer(THREE, scene, performer, 0, outfits.get(performer.id));
  const wardrobe = createWardrobe(context, descriptor.id, performer, actor, outfits, design, items);
  return createSceneTemplate({ ...descriptor, ...roomCamera, renderScene: scene, ground: () => 0 })
    .complete({ ...wardrobe, unload: actor.dispose });
}

function concertStage(context, descriptor, outfits) {
  const { THREE, scene } = context;
  // The platform top sits .02 below the floor plane so no coplanar faces can flicker.
  const panel = sceneShell(context, 0x36254f, 0x302641, -.9);
  panel(0x695186, [10, .88, 4.6], [0, -.46, -.55]);
  panel(0xfaac82, [10, .065, .04], [0, -.075, 1.77]);
  panel(0xfaac82, [10, .04, .04], [0, -.80, 1.77]);
  const cue = id => context.playCue?.(concertCues[id]);
  const scenery = createConcertScenery(context, descriptor.id, panel, cue);
  performers.forEach(({ accent }, index) => {
    const x = (index - 1) * 1.65;
    panel(accent, [1.08, .008, 1.2], [x, .004, 0]);
  });

  const actors = performers.map((performer, index) =>
    addPerformer(THREE, scene, performer, (index - 1) * 1.65, outfits.get(performer.id)));
  const template = createSceneTemplate({
    ...descriptor, ...stageCamera, renderScene: scene, ground: () => 0,
  });
  const speakers = createConcertSpeakers(context, descriptor.id, cue);
  const stageFloor = createStageFloor(context, descriptor.id, performers.map((_, index) => (index - 1) * 1.65));
  const equipment = createConcertEquipment(context, descriptor.id, cue, stageFloor);
  const decor = createConcertDecor(context, descriptor.id, cue, stageFloor);
  const extras = createConcertFloorDecor(context, descriptor.id, cue, stageFloor);
  const audience = createConcertAudience(context);
  const performance = createConcertPerformance(actors, performers, descriptor.id, context.reducedMotion, cue);
  let powered = false;
  function applyPower(active) {
    powered = active;
    speakers.setPower(active);
    audience.setPower(active);
    equipment.setPower(active);
    stage.music = active ? showMusic : standbyMusic;
  }
  function togglePower() {
    applyPower(!powered);
    context.setSceneMusic?.(stage.music);
    cue(powered ? 'powerOn' : 'powerOff');
    return true;
  }
  const powerTargets = [...speakers.dragTargets, ...equipment.fixtures].map(({ id, object }) => ({
    id: `power-${id}`, sceneId: descriptor.id, object, silent: true, onTap: togglePower,
  }));
  const stage = template.complete({
    ...scenery,
    music: standbyMusic,
    tapTargets: [...scenery.tapTargets, ...powerTargets, ...performance.tapTargets, ...decor.tapTargets, ...extras.tapTargets],
    captureState: () => ({ ...scenery.captureState(), powered, decor: decor.captureState(), extras: extras.captureState() }),
    restoreState(state) {
      scenery.restoreState(state);
      decor.restoreState(state?.decor);
      extras.restoreState(state?.extras);
      const wasPowered = state?.powered ?? Boolean(state?.poweredSpeakers?.length || state?.poweredLights?.length);
      applyPower(wasPowered === true);
    },
    dragTargets: [...speakers.dragTargets, ...equipment.dragTargets, ...decor.dragTargets, ...extras.dragTargets],
    dropZones: [...speakers.dropZones, ...equipment.dropZones, ...decor.dropZones, ...extras.dropZones],
    inventory: { order: [...speakers.order, ...equipment.order, ...decor.order, ...extras.order] },
    update(dt) {
      performance.update(dt, powered);
      speakers.update(dt);
      equipment.update(dt);
      decor.update(dt, powered);
      extras.update(dt);
      audience.update(dt);
    },
    unload() {
      audience.dispose();
      actors.forEach(actor => actor.dispose());
    },
  });
  return stage;
}

export default {
  ...metadata,
  load({ camera } = {}) {
    let outfits = camera && outfitsByCamera.get(camera);
    if (!outfits) {
      outfits = new Map();
      if (camera) outfitsByCamera.set(camera, outfits);
    }
    return {
      sceneFactories: metadata.scenes.map((descriptor, index) => ({
        id: descriptor.id,
        build: context => descriptor.id === 'city-night-concert'
          ? createCityNightConcert(context, descriptor, outfits)
          : attachIdleGuide(index < performers.length
          ? wardrobeRoom(context, descriptor, performers[index], outfits)
          : concertStage(context, descriptor, outfits)),
      })),
    };
  },
};
