import { performerHooks } from './performer-details.js';
import { createNpcCostume } from '../../core/humanoid/costume.js';
import { disposeItem, itemModel } from './wardrobe-models.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';

export const performers = [
  {
    id: 'aria', name: 'Aria', wall: 0xded0f2, accent: 0x8a60b6,
    body: { preset: 'female', height: 1.72, headSize: 1.08 },
    skin: { color: '#b97c58' },
    face: { preset: 'oval', expression: 'smile', eyeColor: '#70477d', eyebrowShape: 'arched' },
    hair: { style: 'long', color: '#402852' },
    clothing: {
      top: { style: 'jacket', color: '#8154ba', trimColor: '#f2c86e' },
      bottom: { style: 'trousers', color: '#4c3a74', trimColor: '#b8a0e0' },
      footwear: { style: 'boots', color: '#573e79', trimColor: '#f2c86e' },
    },
  },
  {
    id: 'nova', name: 'Nova', wall: 0xf3d0d0, accent: 0xb84d63,
    body: { preset: 'female', height: 1.77, shoulderWidth: .41, headSize: 1.06 },
    skin: { color: '#865039' },
    face: { preset: 'square', expression: 'smile', eyeColor: '#633923', eyebrowShape: 'straight' },
    hair: { style: 'ponytail', color: '#7d2840' },
    clothing: {
      top: { style: 't_shirt', color: '#d8546a', trimColor: '#ffe6cc' },
      bottom: { style: 'trousers', color: '#302a45', trimColor: '#c14c67' },
      footwear: { style: 'shoes', color: '#edc9bf', trimColor: '#a33651' },
    },
  },
  {
    id: 'luma', name: 'Luma', wall: 0xc8e6f3, accent: 0x418bad,
    body: { preset: 'female', height: 1.66, waistWidth: 1.08, headSize: 1.12 },
    skin: { color: '#e6a87e' },
    face: { preset: 'round', expression: 'smile', eyeColor: '#366575', noseShape: 'button' },
    hair: { style: 'bun', color: '#28536d' },
    clothing: {
      top: { style: 'long_sleeve_shirt', color: '#68bbd8', trimColor: '#ffe17b' },
      bottom: { style: 'shorts', color: '#356988', trimColor: '#ffe17b' },
      footwear: { style: 'sandals', color: '#f4bd4f', trimColor: '#4f8ca8' },
    },
  },
];

export function addPerformer(THREE, scene, { name, wall, accent, clothing, ...config }, x = 0, initial = {}) {
  const placement = new THREE.Group();
  placement.name = name;
  placement.position.x = x;
  // The shared rig faces +Z. Keep the world transform separate from the joints.
  scene.add(placement);
  let current;
  const isAria = config.id === 'aria';

  function replace(outfit) {
    const { top, bottom, dress, head, hand, footwear } = outfit;
    const skirt = !dress && bottom?.style === 'skirt' ? bottom : null;
    const garment = item => ({ style: item.style, color: item.color, trimColor: item.trimColor });
    const fittedTop = top ? garment(top) : clothing.top;
    const profile = isAria ? {
      joints: {
        leftWrist: { rotation: [0, -1.45, 0] },
        // Keep equipped props aligned with the right-hand grip.
        rightWrist: { rotation: [0, hand ? 0 : 1.45, 0] },
      },
    } : undefined;
    const character = createHumanoidCharacter({
      version: 1,
      ...config,
      body: { ...config.body, handPose: hand ? 'grip' : 'relaxed' },
      clothing: {
        top: fittedTop,
        bottom: dress || skirt
          ? { style: isAria ? 'underwear' : 'shorts', color: (dress ?? skirt).color }
          : bottom ? garment(bottom) : clothing.bottom,
        footwear: footwear ? garment(footwear) : clothing.footwear,
      },
    }, { profile, hooks: performerHooks(THREE, fittedTop, isAria, head?.style) });
    const accessories = [];
    let costume;
    function mount(item, parent) {
      const model = itemModel(THREE, item);
      parent.add(model);
      accessories.push(model);
      return model;
    }
    function release() {
      costume?.dispose();
      accessories.forEach(disposeItem);
      character.dispose();
    }

    try {
      if (dress) costume = createNpcCostume(character, {
        dress: { color: dress.color, trimColor: dress.trimColor, sleeves: false, length: .63 },
      });
      if (skirt) {
        const model = mount(skirt, character.joints.get('hips'));
        model.position.y = isAria ? -.135 : -.12;
        model.scale.set(1.55, isAria ? 1.48 : 1.36, isAria ? 2.45 : 2.3);
      }
      if (head) {
        const model = mount(head, character.sockets.get('head'));
        if (head.style === 'bow' && isAria) {
          model.position.set(.078, .015, .132);
          model.rotation.set(-.09, .15, -.24);
          model.scale.setScalar(.69);
        } else if (head.style === 'hair-tie') {
          model.position.set(.125, -.016, .103);
          model.rotation.y = .48;
        } else if (head.style === 'tiara') {
          model.position.set(0, .008, .180);
          model.scale.setScalar(.88);
        } else if (isAria && head.style === 'cap') {
          model.position.set(0, -.035, .015);
          model.scale.set(1.24, .82, 1.20);
        } else if (head.style === 'bow') model.position.set(.073, -.012, .045);
        else model.position.y = -.026;
      }
      if (hand) {
        const model = mount(hand, character.sockets.get('rightHand'));
        model.rotation.x = -1.16;
        model.position.z = .018;
        if (isAria && ['wand', 'racket', 'umbrella'].includes(hand.style)) {
          model.rotation.set(-.68, 0, .13);
          model.position.z = .038;
        }
        if (isAria) {
          const wrist = character.joints.get('rightWrist');
          const grip = wrist.localToWorld(new THREE.Vector3(.012, -.064, .038));
          model.position.copy(model.parent.worldToLocal(grip));
        }
      }
    } catch (error) {
      release();
      throw error;
    }

    current?.release();
    current = { character, release };
    placement.add(character.root);
    placement.updateMatrixWorld(true);
    costume?.update();
  }

  try {
    replace(initial);
  } catch (error) {
    placement.removeFromParent();
    throw error;
  }
  return {
    replace,
    get character() { return current.character; },
    dispose() { current.release(); },
  };
}
