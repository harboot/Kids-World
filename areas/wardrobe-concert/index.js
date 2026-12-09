import { createSceneTemplate } from '../../core/scene-template.js';
import { metadata } from './metadata.js';
import { addPerformer, performers } from './performers.js';
import { createWardrobe } from './wardrobe.js';
import { buildAriaRoom } from './aria-room.js';

// The game retains its camera across area visits. This keeps plain outfit data
// for that game only, and gives exporters and fresh games independent looks.
const outfitsByCamera = new WeakMap();

const roomCamera = {
  position: [0, 1.49, 3.6],
  target: [0, .92, 0],
  framing: { verticalFov: 37, minVerticalFov: 35, fitNarrow: true },
};
const ariaCamera = {
  ...roomCamera,
  position: [0, 1.53, 3.86],
  framing: { ...roomCamera.framing, photoMagnification: 1.16 },
};
const stageCamera = {
  position: [0, 2.45, 7.5],
  target: [0, 1.15, -.25],
  framing: { verticalFov: 36, minVerticalFov: 34, fitNarrow: true },
};

function sceneShell({ THREE, scene }, background, groundColor, floorY = 0) {
  scene.background = new THREE.Color(background);
  const fill = new THREE.HemisphereLight(0xfff7f0, 0xaba7ca, 2.1);
  const key = new THREE.DirectionalLight(0xffe9d8, 2.25);
  key.position.set(3, 5, 4);
  scene.add(fill, key);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map();
  function panel(color, size, position) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
    const mesh = new THREE.Mesh(cube, materials.get(color));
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
  const design = performer.id === 'aria' ? buildAriaRoom(context, panel) : null;
  if (!design) {
    panel(accent, [1.13, .018, .89], [0, -.008, .01]);

    // Open cabinet bays flank the performer and keep the center clear for drops.
    for (const x of [-1.33, 1.33]) {
      panel(accent, [.84, 1.99, .08], [x, 1.02, -.91]);
      for (const side of [-1, 1]) {
        panel(0xfff0e2, [.07, 2, .51], [x + side * .42, 1.02, -.67]);
      }
      for (const y of [.07, .42, 1.99]) {
        panel(0xfff0e2, [.84, .07, .51], [x, y, -.67]);
      }
    }
    panel(0xfad48b, [.79, .035, .035], [-1.33, 1.77, -.58]);
    panel(0xfff0e2, [.84, .07, .51], [1.33, 1.18, -.67]);
  }

  const actor = addPerformer(THREE, scene, performer, 0, outfits.get(performer.id));
  const wardrobe = createWardrobe(context, descriptor.id, performer, actor, outfits, design);
  return createSceneTemplate({ ...descriptor, ...(design ? ariaCamera : roomCamera), renderScene: scene, ground: () => 0 })
    .complete({ ...wardrobe, unload: actor.dispose });
}

function concertStage(context, descriptor, outfits) {
  const { THREE, scene } = context;
  const panel = sceneShell(context, 0x36254f, 0x302641, -.39);
  panel(0x695186, [10, .39, 4.6], [0, -.195, -.55]);
  panel(0xfaac82, [10, .065, .04], [0, -.075, 1.77]);
  panel(0x45315f, [14, 5.2, .18], [0, 2.55, -2.9]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      panel(i % 2 ? 0x783c78 : 0x90517f, [.46, 5.1, .27], [side * (4.18 + i * .46), 2.55, -2.74]);
    }
  }
  performers.forEach(({ accent }, index) => {
    const x = (index - 1) * 1.65;
    panel(accent, [1.08, .035, 1.2], [x, -.0165, 0]);
    panel(accent, [.095, 3.4, .045], [x, 1.9, -2.78]).rotation.z = (index - 1) * -.27;
  });

  const actors = performers.map((performer, index) =>
    addPerformer(THREE, scene, performer, (index - 1) * 1.65, outfits.get(performer.id)));
  return createSceneTemplate({ ...descriptor, ...stageCamera, renderScene: scene, ground: () => 0 })
    .complete({ unload: () => actors.forEach(actor => actor.dispose()) });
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
        build: context => index < performers.length
          ? wardrobeRoom(context, descriptor, performers[index], outfits)
          : concertStage(context, descriptor, outfits),
      })),
    };
  },
};
