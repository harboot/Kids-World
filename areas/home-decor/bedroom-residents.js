import { playBedroomSound } from './bedroom-audio.js';
import { createBedroomBubbles } from './bedroom-bubbles.js';
import { createResidentEngine } from '../../core/room/resident-engine.js';
import { createHomeDecorCat, createHomeDecorChild } from './living-room-residents.js';

const bedAccess = { access: 'around', preferApproach: true, names: ['Child'], front: 1.45, side: 0.91, lateral: [-0.68, 0.68], manual: true };
const outfits = [
  [{ color: '#E4AE57', trimColor: '#F2CC84' }, { color: '#748E78' }],
  [{ color: '#81B7DD', trimColor: '#C6E5F2' }, { color: '#455974' }],
  [{ color: '#D58CB0', trimColor: '#EEC4DB' }, { color: '#82689F' }],
];
const activities = {
  'cat-basket': { kind: 'nap', access: 'around', names: ['Cat'], front: 0.43, side: 0.55, lateral: [-0.4, 0.4], seat: 0.165, seatZ: 0.01, seconds: 14, curl: true },
  bookshelf: { kind: 'read', access: 'front', names: ['Child'], front: 0.36, lateral: [-0.48, 0.48], seconds: 12 },
  'star-rug': { kind: 'play', access: 'around', preferApproach: true, names: ['Child'], front: 0.44, lateral: [-0.64, 0.64], seconds: 12 },
};

export function createBedroomResidents(THREE, options) {
  const actors = [
    { ...createHomeDecorChild(THREE), name: 'Child', radius: 0.24, speed: 0.98, home: [-0.42, 1.8], yaw: -0.6, delay: 1.7 },
    { ...createHomeDecorCat(THREE), name: 'Cat', radius: 0.32, speed: 0.73, home: [3.25, 0.35],
      yaw: -1.65, delay: 2.3, shadow: { rx: 0.2, rz: 0.41 } },
  ];
  const waypoints = [
    { x: -2.8, z: 0.75 }, { x: -1.3, z: -1.38 }, { x: 0.6, z: -1.85 },
    { x: 2.9, z: -1.22 }, { x: 3.45, z: 0.35 }, { x: 1.1, z: 2.18 },
  ];
  let messy = false;
  let outfit = 0;
  let hasBubbleToy = false;
  let blowing = false;
  let bubbleSoundCooldown = 0;
  const bed = options.stations.find(station => station.id === 'bed').object;
  const neatBedding = bed.getObjectByName('Neat bedding');
  const messyBedding = bed.getObjectByName('Messy bedding');
  function setMessy(value) {
    messy = value;
    neatBedding.visible = !value;
    messyBedding.visible = value;
  }
  function setOutfit(index) {
    outfit = index;
    actors[0].setOutfit(...outfits[index]);
  }
  const bedroomActivities = {
    ...activities,
    bed: () => messy
      ? { ...bedAccess, kind: 'tidy', faceStation: true, seconds: 2.5, onComplete: () => setMessy(false) }
      : { ...bedAccess, kind: 'recline', seat: 0.763, seatZ: 0.66, seconds: 8, onComplete: () => setMessy(true) },
    nightstand: {
      kind: 'bubbles', access: 'front', names: ['Child'], front: 0.35, side: 0.4, seconds: 7.6, manual: true, faceStation: true,
      onUpdate(activity) {
        const { time, yaw } = activity;
        hasBubbleToy = time >= 0.55 && time < 7.08;
        blowing = time >= 1.72 && time < 5.48;
        activity.showProp = hasBubbleToy;
        activity.turnYaw = time >= 0.72 && time < 5.55 ? yaw + Math.PI : yaw;
      },
      onEnd({ station }) {
        hasBubbleToy = false;
        blowing = false;
        if (station.on) station.toggle();
      },
    },
    wardrobe: {
      kind: 'dress', access: 'front', names: ['Child'], front: 0.36, side: 0.66, manual: true,
      faceStation: true, seconds: 2.4, onComplete: () => setOutfit((outfit + 1) % outfits.length),
    },
  };
  const residents = createResidentEngine(THREE, {
    ...options, actors, waypoints, activities: bedroomActivities, name: 'Bedroom Residents',
  });
  const child = actors[0].root;
  const heldToy = child.getObjectByName('Held bubble toy');
  const updateBubbles = createBedroomBubbles(THREE, options.scene, heldToy.getObjectByName('Bubble nozzle'),
    options.reducedMotion ?? (() => false));
  const blanket = bed.getObjectByName('Tucked blanket');
  const fold = bed.getObjectByName('Tucked blanket fold');
  const storedToy = options.stations.find(station => station.id === 'nightstand').object.getObjectByName('Cabinet bubble toy');

  const wardrobe = options.stations.find(station => station.id === 'wardrobe').object;
  const leftDoor = wardrobe.getObjectByName('Wardrobe left door');
  const rightDoor = wardrobe.getObjectByName('Wardrobe right door');
  const captureActors = residents.captureState;
  const restoreActors = residents.restoreState;
  residents.captureState = () => ({ actors: captureActors(), messy, outfit });
  residents.restoreState = state => {
    restoreActors(Array.isArray(state) ? state : state?.actors);
    setMessy(state?.messy === true);
    setOutfit(Number.isInteger(state?.outfit) && state.outfit >= 0 && state.outfit < outfits.length ? state.outfit : 0);
  };
  const update = residents.update;
  residents.update = (dt, viewer) => {
    update(dt, viewer);
    const dressing = child.userData.activity === 'dress' || child.userData.activity === 'approach:dress';
    const doorAngle = dressing ? 1.18 : 0;
    const blend = options.reducedMotion?.() ? 1 : 1 - Math.exp(-dt * 11);
    leftDoor.rotation.y = THREE.MathUtils.lerp(leftDoor.rotation.y, -doorAngle, blend);
    rightDoor.rotation.y = -leftDoor.rotation.y;
    const tucked = child.userData.activity === 'recline' && actors[0].visual.rotation.x < -1.2;
    blanket.visible = tucked;
    fold.visible = tucked;
    storedToy.visible = !hasBubbleToy;
    const spraying = blowing && heldToy.visible;
    updateBubbles(spraying, dt);
    if (spraying) {
      bubbleSoundCooldown -= dt;
      if (bubbleSoundCooldown <= 0) {
        playBedroomSound(options.playCue, 'bubbles', child);
        bubbleSoundCooldown = .85;
      }
    } else bubbleSoundCooldown = 0;
  };
  return residents;
}
