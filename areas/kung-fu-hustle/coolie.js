import { createSagittalIK } from '../../core/humanoid/ik.js';
import { createCoolieModel, sackGeometry } from './coolie-model.js';

export { sackGeometry } from './coolie-model.js';
export const cooliePosition = { x: 13.11, y: -.04, z: 14.27 };
const yaw = -.65;
const footZ = .04;
const smooth = t => { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
const mix = (a,b,t)=>a+(b-a)*t;

export function buildCoolie(THREE,scene,layout,onEncounter=()=>{}, sound=()=>{}) {
  const { rig, pose, loadTransform, holdLoad } = createCoolieModel(THREE);
  const placement = new THREE.Group();
  placement.name = 'Coolie — porter';
  placement.position.set(cooliePosition.x, cooliePosition.y, cooliePosition.z);
  placement.rotation.y = yaw;
  placement.add(rig.root);
  scene.add(placement);

  const { y: standingY, z: standingZ } = rig.joints.get('hips').position;
  const geometry = sackGeometry();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  // Original sole plane sits 5 mm above the courtyard ground.
  const ankleHeight = rig.footClearance + .045;
  const carried=[
    [0,1.56-standingY,-.105,.03,1.07,1.08,1.15],
    [-.03,1.89-standingY,-.22,-.05,1.12,1.05,1.20],
    [.06,2.21-standingY,-.25,.10,1.04,.96,1.18],
    [-.04,2.51-standingY,-.20,-.12,.99,.95,1.05],
    [.02,2.78-standingY,-.22,.07,.86,.83,.94],
  ];
  const pile=[];
  for(const [x,z,count] of [[15.65,13.85,5],[17,15.75,7],[10.65,14.65,5]]) {
    for(let i=0;i<count;i++)pile.push([x+(i%2?.39:-.39),.18+Math.floor(i/2)*.30,z+(i%2?.36:-.36),
      i%2?.19:-.14,.87+(i%3)*.045,.93,1]);
    layout.solid(x,z,2.25,1.65,.35+Math.floor((count-1)/2)*.30);
  }
  const dummy=new THREE.Object3D(),tint=new THREE.Color();
  function sacks(name,entries,parent,fromSpine){
    const m=new THREE.InstancedMesh(geometry,material,entries.length);m.name=name;
    entries.forEach(([x,y,z,a,sx,sy,sz],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,a,(i%3-1)*.035);
      dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
      if (fromSpine) dummy.matrix.premultiply(loadTransform);
      m.setMatrixAt(i,dummy.matrix);
      m.setColorAt(i,tint.setHex([0xc9b38e,0xe1cda8,0xbba17b,0xd7bf98][i%4]));
    });
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();m.castShadow=true;m.receiveShadow=true;parent.add(m);
  }
  sacks('Coolie carried sacks',carried,rig.sockets.get('back'),true);
  sacks('Coolie ground sacks',pile,scene);
  layout.solid(cooliePosition.x,cooliePosition.z,1.55,1.18,1.8);

  // Preserve the original negative-X kick first. In the shared rig that is the right leg.
  const legs = ['right', 'left'].map(side => [side+'Hip', side+'Knee', side+'Ankle']);
  const definitions = new Map(rig.spec.joints.map(joint => [joint.id, joint]));
  const [hip, knee, ankle] = legs[0].map(id => definitions.get(id).rotationLimits[0]);
  const solve = createSagittalIK({
    upperLength: rig.spec.dimensions.thighLength,
    lowerLength: rig.spec.dimensions.shinLength,
    hipLimits: hip, kneeLimits: knee, ankleLimits: ankle,
  });
  const angles = [0, 0, 0];

  function applyPose(depth, kick=0, extension=0, side=0) {
    const y = -.25 * depth, z = -.15 * depth;
    pose.offsetPelvis(y,z);
    pose.rotate('spine', .04 + .23*depth - .09*kick);
    solve(ankleHeight-standingY-y, footZ-standingZ-z, angles);
    for (let i=0;i<legs.length;i++) {
      const [hip, knee, ankle] = legs[i];
      if (i===side && kick>0) {
        const thighAngle = mix(angles[0], -1.48, kick);
        const kneeAngle = mix(angles[1], mix(1.52,.12,extension), kick);
        pose.rotate(hip, thighAngle);
        pose.rotate(knee, kneeAngle);
        pose.rotate(ankle, mix(-(thighAngle+kneeAngle), -.12, kick*extension));
      } else {
        pose.rotate(hip, angles[0]);
        pose.rotate(knee, angles[1]);
        pose.rotate(ankle, angles[2]);
      }
    }
  }
  let squatTime=0,depth=0,mode='squat',phase=0,entryDepth=0,armed=true,side=0;
  applyPose(0);
  return {
    rig,
    reset(){
      squatTime=depth=phase=entryDepth=0;mode='squat';armed=true;side=0;
      rig.reset();
      holdLoad();
      applyPose(0);
    },
    update(dt,player) {
      if(!Number.isFinite(dt)||dt<=0)return;
      dt=Math.min(dt,.1);
      const distance=player?Math.hypot(player.x-cooliePosition.x,player.z-cooliePosition.z):Infinity;
      const sameFloor=!!player&&Math.abs(player.y-1.68)<1.05;
      if(distance>4.2||!sameFloor)armed=true;
      if(mode==='squat'&&armed&&sameFloor&&distance<3.2){
        mode='kick';phase=0;entryDepth=depth;armed=false;
        sound('kickReady',cooliePosition,5);
      }
      if(mode==='squat'){
        const before=squatTime;
        squatTime=(squatTime+dt)%3.2;
        if(before<1.6&&squatTime>=1.6)sound('squat',cooliePosition,4.5);
        depth=(1-Math.cos(squatTime/3.2*Math.PI*2))*.5;
        applyPose(depth);return;
      }
      const before=phase;phase+=dt;
      if(before<.83&&phase>=.83)sound('kick',cooliePosition,6);
      if(before<2.65&&phase>=2.65)sound('kickLand',cooliePosition,5);
      // 0.45s stand, 0.38s chamber, 0.24s extension, 0.85s hold,
      // 0.28s retract, 0.45s return to stance, then resume squats.
      if(phase<.45)applyPose(mix(entryDepth,0,smooth(phase/.45)));
      else if(phase<.83)applyPose(0,smooth((phase-.45)/.38),0,side);
      else if(phase<1.07)applyPose(0,1,smooth((phase-.83)/.24),side);
      else if(phase<1.92)applyPose(0,1,1,side);
      else if(phase<2.20)applyPose(0,1,1-smooth((phase-1.92)/.28),side);
      else if(phase<2.65)applyPose(0,1-smooth((phase-2.20)/.45),0,side);
      else {mode='squat';squatTime=0;depth=0;side=1-side;applyPose(0);onEncounter('coolie');}
    }
  };
}
