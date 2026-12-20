import { createSceneKit } from '../../core/scene-kit.js';

// A portable, low street deck. Keep the urban backdrop open; tall screens,
// lighting and interactive equipment are added by the subsequent phases.
export const cityStageLayout = Object.freeze({
  width: 7.2, depth: 3.9, y: .28, z: -.05,
  slots: Object.freeze([
    Object.freeze({ x: -1.72, z: -.16 }),
    Object.freeze({ x: 0, z: .34 }),
    Object.freeze({ x: 1.72, z: -.16 }),
  ]),
});

export function createCityNightStage({ THREE, scene }, performers) {
  const kit = createSceneKit(THREE, scene, { material: 'standard', flatShading: true });
  const root = new THREE.Group();
  root.name = 'City Concert Stage';
  scene.add(root);
  const { width, depth, y, z, slots } = cityStageLayout;
  const box = (name, color, size, point, parent = root) => {
    const part = kit.mesh(kit.box, kit.matte(color), ...point, ...size, parent);
    part.name = name;
    return part;
  };
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 18);
  const disc = (name, color, size, point, parent = root) => {
    const part = kit.mesh(cylinder, kit.matte(color), ...point, ...size, parent);
    part.name = name;
    return part;
  };

  // Deck top is the actual performer ground plane. Side trims do not overlap it.
  box('Portable stage base', 0x24283d, [width-.08,.19,depth-.08], [0,.095,z]);
  box('Portable stage deck', 0x59495f, [width,.09,depth], [0,y-.045,z]);
  for (const side of [-1,1]) {
    box('Stage side frame', 0x9495af, [.045,.055,depth-.08], [side*(width/2-.025),.16,z]);
    for (const dz of [-1.35,0,1.35])
      box('Stage side latch',0x87899f,[.048,.09,.13],[side*(width/2-.018),.10,z+dz]);
  }
  const front = z+depth/2;
  box('Stage front rail',0xa8a1bf,[width-.04,.055,.044],[0,.16,front-.007]);
  // A subtle colored apron, visible from the low camera, without animated lights.
  performers.forEach(({ accent }, i) => {
    box('Stage apron accent',accent,[width/3-.16,.052,.038],[(i-1)*width/3,.095,front+.005]);
  });
  for (const x of [-2.6,2.6]) {
    box('Rear access step',0x383b50,[.77,.14,.32],[x,.07,z-depth/2-.16]);
    box('Step edge',0x8887a2,[.77,.025,.035],[x,.145,z-depth/2-.30]);
  }

  performers.forEach(({accent}, i)=>{
    const {x,z}=slots[i];
    disc('Performer floor marker',accent,[1.18,.012,1.18],[x,y+.006,z]);
  });

  // Compact PA cabinets at the rear corners leave the performers' legs unobstructed.
  for (const side of [-1,1]) {
    const speaker = new THREE.Group();
    speaker.name = 'Outdoor PA speaker';
    speaker.position.set(side*3.13,y,-1.25);
    root.add(speaker);
    box('PA cabinet',0x27293b,[.64,.99,.50],[0,.495,0],speaker);
    box('PA grille',0x3d4057,[.56,.89,.05],[0,.495,.265],speaker);
    for(const [cy,r] of [[.36,.22],[.73,.13]]) {
      disc('PA driver',0x202234,[2*r,.044,2*r],[0,cy,.30],speaker).rotation.x=Math.PI/2;
      disc('PA cone',0x686b86,[r*1.15,.025,r*1.15],[0,cy,.333],speaker).rotation.x=Math.PI/2;
    }
    box('PA carry handle',0x8589a3,[.20,.04,.07],[0,1.012,-.04],speaker);
  }

  // Three lightweight stands, offset from the characters so handheld wardrobe
  // props (wand, umbrella, bag etc.) remain untouched and their poses are readable.
  slots.forEach(({x,z},i)=>{
    const stand = new THREE.Group();
    stand.name = 'Outdoor microphone '+performers[i].name;
    stand.position.set(x+.46,y,z+.44);
    root.add(stand);
    disc('Microphone stand base',0x33364a,[.31,.036,.31],[0,.018,0],stand);
    disc('Microphone stand shaft',0x8c91ad,[.032,1.19,.032],[0,.635,0],stand);
    const boom = box('Microphone boom',0x8c91ad,[.35,.034,.034],[-.15,1.245,0],stand);
    boom.rotation.z=-.17;
    const mic=disc('Microphone handle',0x26283b,[.062,.16,.062],[-.32,1.28,0],stand);
    mic.rotation.z=Math.PI/2-.17;
    const grille=kit.mesh(kit.round,kit.matte(0x999db0),-.41,1.30,0,.049,.049,.049,stand);
    grille.name='Microphone grille';
  });
  return root;
}
