import * as THREE from '../../vendor/three.module.min.js';
import { createGreetingHearts, createClappingHands } from './family-effects.js';
import { createFamilyPerson as person, createFamilyArmIK, groundSeatedFamilyPerson } from './family-humanoid.js';
import { colors, rug } from './interior.js';
import { UPSTAIRS } from './layout.js';

const { cream, linen, oak, walnut, gold, rose, teal, blue, ink, mint, plum } = colors;
const cue = (pitch, endPitch, duration, level, offset = 0) =>
  [pitch, { endPitch, duration, level, attack: .008, wave: 'triangle' }, offset];

export function buildFamily(scene, builder, {camera,viewmodel}={}) {
  const { group, part, solid } = builder;
  const stoveX = 4.44;
  const potZ = -4.40;
  const momZ = -3.47;
  const skin = 0xd89b74;
  const shirt = 0xd07b65;
  const mother = person(builder, scene, 'Mother cooking', {
    x: stoveX, z: momZ, skin, hair: 0x603b2c, shirt, pants: 0x5b745e,
    height:1.78,hairstyle:'bun',face:'round',armLength:1.28,handPose:'grip',apron:true,
  });
  mother.root.rotation.y = Math.PI;
  const solveStir=createFamilyArmIK(mother,1);
  const handOffset=-.052*mother.rig.config.body.height/1.82;
  const hand=group('Stirring hand',0,handOffset,.004,mother.wrists[1]);
  const spoon=group('Cooking spoon',0,0,0,hand);
  spoon.rotation.x=.38;
  const spoonLength=.62;
  part(spoon,oak,0,0,.285,.038,.037,.58);
  const spoonBowl=part(spoon,oak,0,0,spoonLength,.10,.041,.133,'ball');
  spoonBowl.name='Spoon bowl';
  const stirTarget=mother.root.position.clone();
  const hearts=createGreetingHearts(scene,mother.root,camera);
  const applause=createClappingHands(viewmodel);
  let momNearby=false,heartTime=0,lookAtPlayer=null,whistleProgress=0,whistling=false;

  const cookingPot = group('Soup pot', stoveX, 1.055, potZ);
  part(cookingPot, 0xa25e54, 0, .165, 0, .53, .29, .53, 'taper');
  part(cookingPot, 0xf0bc69, 0, .311, 0, .478, .026, .478, 'round');
  for (const side of [-1, 1]) part(cookingPot, walnut, side * .30, .228, 0, .155, .076, .13);
  const steam = group('Soup steam', stoveX, 1.39, potZ, scene);
  const wisps = [0, 1, 2].map(i => part(steam, linen, i * .09 - .09, .15, 0, .105, .19, .105, 'ball', false));
  solid(stoveX, momZ, .49, .45, 1.8);

  const tableX = 3.08;
  const tableZ = 2.28;
  const table = group('Family dining table and chairs', tableX, 0, tableZ);
  part(table, oak, 0, .89, 0, 2.35, .17, 1.29);
  part(table, 0xcc8b73, 0, .985, 0, .50, .027, 1.31);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      part(table, walnut, side * .98, .41, end * .51, .13, .81, .13);
      const chair = group('Dining chair', side * .63, 0, end * 1.03, table);
      part(chair, end === -1 ? teal : rose, 0, .45, 0, .52, .12, .48);
      part(chair, oak, 0, .79, end * .23, .52, .52, .084);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) part(chair, walnut, sx * .205, .2, sz * .183, .078, .4, .078);
      }
    }
  }
  solid(tableX, tableZ, 2.35, 2.61, 1.45);
  const placeSettings = group('Moving place settings', tableX, 0, tableZ, scene);
  const plates = Array.from({ length: 4 }, (_, i) => {
    const plate = group('Place setting ' + (i + 1), 0, 0, 0, placeSettings);
    part(plate, i % 2 ? mint : linen, 0, 0, 0, .42, .057, .42, 'round');
    part(plate, cream, 0, .032, 0, .31, .021, .31, 'round');
    part(plate, gold, .27, .017, 0, .041, .024, .29);
    return plate;
  });

  const cageX = -5.98;
  const cageZ = -4.34;
  const cage = group('Birdcage with perch and seed bowl', cageX, 0, cageZ);
  part(cage, oak, 0, .82, 0, 1.18, .13, 1.12);
  for (const x of [-.44, .44]) {
    for (const z of [-.42, .42]) part(cage, walnut, x, .39, z, .105, .79, .105);
  }
  for (const [y, diameter] of [[.94, .98], [2.02, 1.02], [2.13, .79]]) part(cage, walnut, 0, y, 0, diameter, .077, diameter, 'round');
  part(cage, gold, 0, 2.205, 0, .45, .12, .45, 'taper');
  for (let i = 0; i < 14; i++) {
    const angle = i * (2 * Math.PI / 14);
    part(cage, 0x987850, .464 * Math.cos(angle), 1.49, .464 * Math.sin(angle), .034, 1.09, .034, 'round');
  }
  part(cage, oak, 0, 1.32, 0, .80, .043, .045);
  part(cage, cream, .26, 1.015, .19, .21, .075, .20, 'taper');
  const seed = part(cage, gold, .26, 1.052, .19, .166, .037, .16, 'ball');
  seed.visible = false;
  solid(cageX, cageZ, 1.22, 1.15, 2.28);

  const dad = person(builder, scene, 'Father playing with the bird', {
    x: -4.58, z: -4.10, skin: 0xb87855, hair: 0x49332b, shirt: 0x67939d, pants: 0x4e6457, height:1.83,preset:'normal',face:'square',hairstyle:'side_parted',facialHair:'mustache',headSize:1.20,
  });
  const whistleIK=[createFamilyArmIK(dad,0),createFamilyArmIK(dad,1)];
  const mouth=dad.rig.meshes.find(mesh=>mesh.parent===dad.head&&mesh.name==='mouth');
  const mouthPoint=new THREE.Vector3(),whistleTarget=new THREE.Vector3(),restTarget=new THREE.Vector3();
  const handOrientation=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI-.25,0,0));
  solid(-4.58, -4.1, .52, .48, 1.75);
  const bird = group('Bird in the cage', cageX, 1.34, cageZ, scene);
  part(bird, 0xe9ae49, 0, .11, 0, .27, .28, .225, 'ball');
  part(bird, 0xeab352, 0, .275, .073, .219, .205, .211, 'ball');
  part(bird, 0xe47446, 0, .249, .201, .092, .072, .13, 'facet');
  part(bird, 0x7a9a70, 0, .072, -.17, .14, .075, .29, 'facet').rotation.x = -.27;
  const wings = [-1, 1].map(side => {
    part(bird, ink, side * .087, .306, .129, .032, .036, .031, 'ball');
    part(bird, gold, side * .058, .013, .08, .039, .085, .079, 'ball');
    return part(bird, 0x7cab78, side * .115, .119, -.023, .12, .167, .24, 'ball');
  });

  const boy = person(builder, scene, 'Boy sleeping in the blue bedroom', {
    x: -4.56, y: UPSTAIRS + .87, z: -2.81, skin: 0xd99a71, hair: 0x63402c, shirt: 0x739fcb, pants: 0x598399, height:1.20,preset:'slim',face:'round',headSize:1.55,hairstyle:'short',
  });
  const girl = person(builder, scene, 'Girl playing with dolls', {
    x: 2.52, y: UPSTAIRS - .09, z: -3.86, skin: 0xc28761, hair: 0x57402e, shirt: 0xc27a9a, pants: 0x8d659d, height:1.23,preset:'slim',face:'round',headSize:1.55,hairstyle:'long',
  });
  // Pose the child with hips near the rug and articulated knees/ankles.
  girl.legs.forEach((leg,i)=>{
    leg.rotation.set(-1.43,0,i?.22:-.22);
    girl.knees[i].rotation.x=.18;
    girl.ankles[i].rotation.x=1.25;
  });
  groundSeatedFamilyPerson(girl,UPSTAIRS);
  // Begin in the same mattress-relative sleeping pose used by the mission.
  boy.root.rotation.x=-Math.PI/2;
  boy.setEyes(0);
  const girlBed = group('Rose bedroom bed', 4.72, UPSTAIRS, -3.72);
  part(girlBed, oak, 0, .29, 0, 1.62, .37, 2.56);
  part(girlBed, plum, 0, .68, -1.22, 1.75, 1.31, .15);
  part(girlBed, linen, 0, .53, 0, 1.58, .22, 2.47);
  part(girlBed, rose, 0, .66, .38, 1.59, .12, 1.58);
  part(girlBed, cream, 0, .74, -.83, 1.18, .18, .43, 'ball');
  for (const x of [-.45, 0, .45]) part(girlBed, gold, x, .732, .75, .13, .022, .13).rotation.y = Math.PI / 4;
  solid(4.72, -3.72, 1.76, 2.62, UPSTAIRS + 1.45, UPSTAIRS);

  const spacePicture = group('Blue bedroom planets', -7.19, UPSTAIRS + 1.94, -5.275);
  part(spacePicture, walnut, 0, 0, 0, 1.36, .86, .09);
  part(spacePicture, 0x365677, 0, 0, .057, 1.23, .73, .034);
  part(spacePicture, gold, -.23, -.03, .081, .32, .29, .032, 'ball');
  part(spacePicture, rose, -.23, -.03, .105, .47, .045, .028).rotation.z = -.32;
  part(spacePicture, blue, .28, .12, .081, .23, .23, .03, 'ball');
  for (const [x, y] of [[-.45, .19], [.45, -.17], [.12, -.2]]) {
    part(spacePicture, linen, x, y, .083, .045, .05, .023).rotation.z = Math.PI / 4;
  }
  const rosePicture = group('Rose bedroom flowers', 5.22, UPSTAIRS + 1.84, -5.275);
  part(rosePicture, plum, 0, 0, 0, .83, .93, .09);
  part(rosePicture, linen, 0, 0, .056, .7, .80, .031);
  part(rosePicture, teal, 0, -.13, .08, .045, .32, .022);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    part(rosePicture, rose, .12 * Math.cos(a), .18 + .12 * Math.sin(a), .081, .18, .16, .04, 'ball');
  }
  part(rosePicture, gold, 0, .18, .101, .13, .12, .025, 'ball');

  rug(builder, 2.21, -3.12, 2.85, 2.84, plum, 0xe8b9c9, UPSTAIRS);
  const dollhouse = group('Rose bedroom dollhouse', .94, UPSTAIRS, -4.74);
  part(dollhouse, plum, 0, .42, 0, 1.09, .84, .53);
  for (const side of [-1, 1]) {
    part(dollhouse, rose, side * .252, .93, 0, .64, .105, .6).rotation.z = -side * .45;
    part(dollhouse, mint, side * .29, .595, .273, .26, .25, .034);
  }
  part(dollhouse, cream, 0, .22, .28, .28, .44, .042);
  solid(.94, -4.74, 1.15, .6, UPSTAIRS + 1.12, UPSTAIRS);
  const dolls = [rose, blue, gold].map((tint, i) => {
    const doll = group('Doll ' + (i + 1), 1.83 + i * .55, UPSTAIRS, -2.86, scene);
    part(doll, tint, 0, .16, 0, .23, .29, .21, 'taper');
    part(doll, 0xedb586, 0, .355, .01, .179, .175, .174, 'ball');
    part(doll, walnut, 0, .419, -.02, .18, .107, .166, 'ball');
    for (const side of [-1, 1]) part(doll, ink, side * .036, .368, .089, .022, .026, .021, 'ball');
    return doll;
  });
  solid(2.52, -3.82, .57, .57, UPSTAIRS + 1.31, UPSTAIRS);

  let time = 0;
  let stirring = 0;
  let waving = 0;
  let singing = 0;
  let playing = 0;
  let awake = false;
  const ease = t => t * t * (3 - 2 * t);
  const task = (id, label, hint, x, z, floor, anchorY, radius, duration, sound, render) =>
    ({ id, label, hint, x, z, floor, anchorY: floor + anchorY, radius, duration, sound, render });

  const tasks = {
    mother: task('mother', 'Greet Mom', 'Walk up to Mom at the stove and say hello.', stoveX, momZ, 0, 1.14, 2.35, 1.25,
      [cue(51, 68, .12, .10), cue(54, 76, .15, .11, .26), cue(68, 79, .2, .10, .68)], (t, moving) => {
        // Greeting completes through the existing approach mission; hearts
        // are driven by the separate proximity state, including reduced motion.
        stirring=0;
      }),
    table: task('table', 'Set the dining table', 'Look at the dining table with four chairs on the ground floor.', tableX, tableZ, 0, 1.03, 2.7, .95,
      [cue(81, 73, .11, .13), cue(84, 76, .12, .12, .24), cue(88, 81, .13, .10, .48)], t => {
        plates.forEach((plate, i) => {
          const p = ease(Math.min(1, Math.max(0, t * 1.6 - i * .17)));
          const x = i % 2 ? .64 : -.64;
          const z = i < 2 ? -.32 : .32;
          plate.position.set(x * p, 1.01 + i * .055 * (1 - p) + Math.sin(p * Math.PI) * .17, z * p);
        });
      }),
    father: task('father', 'Whistle with Dad', 'Walk up to Dad beside the birdcage on the ground floor.', -4.58, -4.10, 0, 1.29, 2.15, 1.1,
      [cue(74, 81, .15, .14), cue(79, 84, .17, .12, .18), cue(85, 93, .14, .10, .53)], (t, moving) => {
        whistleProgress=t;whistling=moving;
        waving=moving?Math.min(1,t*8,(1-t)*8):0;
        singing=waving;
      }),
    bird: task('bird', 'Feed the bird', 'Walk up to the birdcage beside Dad to feed the bird.', cageX, cageZ, 0, 1.52, 2.1, 1,
      [cue(90, 96, .085, .12), cue(86, 94, .10, .11, .14), cue(92, 100, .13, .09, .36)], (t, moving) => {
        seed.visible = t > .10;
        singing = moving ? Math.sin(t * Math.PI) : 0;
      }),
    wake: task('wake', 'Gently wake the boy', 'Use the staircase by the front wall and approach the sleeping boy in the blue bedroom.', -4.56, -3.38, UPSTAIRS, 1.02, 2.9, 1.10,
      [cue(61, 67, .22, .11), cue(72, 76, .24, .10, .34), cue(76, 81, .29, .10, .64)], t => {
        awake = t >= 1;
        const p = ease(t);
        boy.root.position.set(-4.56 - 1.42 * p, UPSTAIRS + .87 * (1 - p), -2.81 - 1.15 * p);
        boy.root.rotation.set(-Math.PI / 2 * (1 - p), -.27 * p, 0);
        boy.setEyes(p);
        boy.elbows.forEach(elbow=>{elbow.rotation.x=-.18*(1-p);});
      }),
    girl: task('girl', 'Play dolls with the girl', 'Upstairs, approach the girl beside her dollhouse in the rose bedroom.', 2.36, -3.14, UPSTAIRS, .72, 2.15, 1.5,
      [cue(76, 81, .16, .12), cue(81, 85, .17, .13, .22), cue(84, 91, .19, .12, .51), cue(88, 92, .23, .10, .77)], (t, moving) => {
        playing = moving ? Math.sin(t * Math.PI) : 0;
      }),
  };
  for (const id of ['mother', 'father', 'bird', 'wake', 'girl']) tasks[id].automatic = true;
  for (const id of ['mother', 'father', 'girl']) tasks[id].replayOnApproach = true;
  tasks.wake.approach = player => player.z < -.80 && player.x < 0;
  tasks.girl.approach = player => player.z < -.80 && player.x > 0;

  function pose(still,dt=0) {
    const t = still ? 0 : time;
    const phase = t * 4.4;
    const stirRadius = .067 + stirring * .051;
    const turnTarget=momNearby&&lookAtPlayer?Math.atan2(lookAtPlayer.x-mother.root.position.x,lookAtPlayer.z-mother.root.position.z):Math.PI;
    const turnDelta=Math.atan2(Math.sin(turnTarget-mother.root.rotation.y),Math.cos(turnTarget-mother.root.rotation.y));
    mother.root.rotation.y+=turnDelta*(still?1:1-Math.exp(-dt*10));
    const cooking=!momNearby&&Math.abs(Math.atan2(Math.sin(mother.root.rotation.y-Math.PI),Math.cos(mother.root.rotation.y-Math.PI)))<.04;
    spoon.visible=cooking;
    if(cooking){
    mother.arms[0].rotation.set(-.67,0,-.16);
    // The bowl must stay in the soup, including during the mission's
    // larger stir. Work backwards from the bowl to the wrist target.
    stirTarget.set(Math.cos(phase)*stirRadius,
      1.365+spoonLength*Math.sin(spoon.rotation.x)+Math.sin(phase*2)*.010-handOffset,
      momZ-potZ-spoonLength*Math.cos(spoon.rotation.x)+Math.sin(phase)*stirRadius-.004);
    solveStir(stirTarget);
    mother.elbows[0].rotation.x=-.46-stirring*.20;
    mother.head.rotation.x=.22+stirring*.10+Math.sin(phase)*.035;
    mother.head.rotation.y=stirTarget.x*.50;
    }else{
      mother.arms.forEach((arm,i)=>arm.rotation.set(-.08,0,i?.14:-.14));
      mother.elbows.forEach(elbow=>elbow.rotation.set(-.16,0,0));
      mother.wrists.forEach(wrist=>wrist.rotation.set(0,0,0));
      mother.head.rotation.set(momNearby?-.035:0,momNearby?Math.max(-.55,Math.min(.55,turnDelta)):0,0);
    }
    hearts.pose(Math.min(1,heartTime/2),momNearby&&heartTime<2,still);
    wisps.forEach((wisp, i) => {
      const rise = (t * .53 + i / 3) % 1;
      wisp.position.set(Math.sin(t * 1.8 + i) * .12, .025 + rise * .56, -.03);
      const spread = Math.sin(rise * Math.PI);
      wisp.scale.set(.12 * spread, .18 * spread, .12 * spread);
    });
    dad.root.rotation.y = -1.71;
    dad.head.rotation.y = .12 + Math.sin(t * 1.3) * .15;
    dad.arms[0].rotation.set(-.95 - waving * .39, 0, -.29 + Math.sin(t * 4) * .21);
    dad.arms[1].rotation.set(-.10,0,.12);
    dad.elbows[0].rotation.set(-.30,0,0);
    dad.wrists[0].rotation.set(0,0,0);
    dad.elbows[1].rotation.set(-.08,0,0);
    dad.wrists[1].rotation.set(0,0,0);
    if(whistling&&waving>0&&!still){
      dad.root.worldToLocal(mouth.getWorldPosition(mouthPoint));
      for(let i=0;i<2;i++){
        const sign=i?1:-1;
        dad.root.worldToLocal(dad.wrists[i].getWorldPosition(restTarget));
        whistleTarget.copy(mouthPoint);
        whistleTarget.x+=sign*.047;whistleTarget.y-=.066;whistleTarget.z+=.063;
        whistleTarget.lerpVectors(restTarget,whistleTarget,waving);
        whistleIK[i](whistleTarget,handOrientation);
      }
    }
    applause.pose(whistleProgress,whistling,still);
    const hop = Math.abs(Math.sin(t * 2.8));
    bird.position.set(cageX + Math.sin(t * 1.35) * .18, 1.34 + (hop ** 10) * (.09 + singing * .31), cageZ);
    bird.rotation.y = Math.sin(t * 1.26) * 1.18 + .5;
    wings.forEach((wing, i) => { wing.rotation.z = (i ? -1 : 1) * singing * Math.sin(t * 17) * .67; });
    if (!awake) boy.head.rotation.z = Math.sin(t * 1.35) * .045;
    else boy.head.rotation.z = .03;
    girl.root.rotation.y = -.18;
    girl.arms[0].rotation.x = -1.01 + .23 * Math.sin(t * 3.2);
    girl.arms[1].rotation.x = -.76 - .42 * Math.sin(t * 3.2) - playing * .28;
    girl.elbows[0].rotation.x=-.33-.25*playing;
    girl.elbows[1].rotation.x=-.45-.20*Math.sin(t*3.2);
    girl.wrists[1].rotation.z=.12*Math.sin(t*3.2);
    girl.head.rotation.x = .18 + Math.sin(t * 2.1) * .08;
    dolls.forEach((doll, i) => {
      const bounce = (i === 1 ? .19 : .03) + .24 * playing;
      doll.position.y = UPSTAIRS + bounce * Math.max(0, Math.sin(t * 3.2 + i * 1.8));
      doll.rotation.y = .18 + Math.sin(t * 2 + i) * (.23 + playing);
    });
  }

  pose(true);
  return {
    tasks,
    get awake() { return awake; },
    update(dt,still,player){
      time+=dt;
      if(player){
        const near=Math.abs(player.y-1.68)<.75&&Math.hypot(player.x-stoveX,player.z-momZ)<=2.35;
        if(near&&!momNearby)heartTime=0;
        momNearby=near;lookAtPlayer=player;
      }
      pose(still,dt);
      if(momNearby)heartTime+=dt;
    },
    reset() {
      time=stirring=waving=singing=playing=0;
      awake=false;momNearby=false;heartTime=0;lookAtPlayer=null;whistling=false;whistleProgress=0;
      mother.root.rotation.y=Math.PI;hearts.hide();applause.hide();
      boy.root.position.set(-4.56,UPSTAIRS+.87,-2.81);
      boy.root.rotation.set(-Math.PI/2,0,0);
      boy.setEyes(0);
      boy.elbows.forEach(elbow=>{elbow.rotation.x=-.18;});
      pose(true);
    },
  };
}
