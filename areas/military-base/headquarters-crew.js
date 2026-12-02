import { createMilitaryHuman, mountHelmet } from './humanoid.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const dark=0x30454c,steel=0x809492,green=0x76dca7,blue=0x78cce5,amber=0xf0be69;
const profile={
  dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
  joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
};
// Analytic two-bone reach in world space, using the actual rig bone lengths.
// The pole keeps elbows down and slightly out; wrist aims fingers at the keys.
function createDeskHandSolver(THREE,npc,joint){
  const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion();
  const shoulderPos=v(),wristPos=v(),axis=v(),pole=v(),elbowPos=v(),dir=v();
  const forward=v(),sideAxis=v(),handY=v(),handZ=v(),handX=v(),upper=v(),lower=v();
  const rootQ=q(),parentQ=q(),worldQ=q(),basis=new THREE.Matrix4();
  const down=new THREE.Vector3(0,-1,0);
  function aim(node,worldDir){
    node.parent.getWorldQuaternion(parentQ);
    dir.copy(worldDir).normalize().applyQuaternion(parentQ.invert());
    node.quaternion.setFromUnitVectors(down,dir);
    node.updateWorldMatrix(true,false);
  }
  return (k,target,lift=0)=>{
    if(!target)return;
    const side=k?'left':'right',shoulder=joint(side+'Shoulder'),elbow=joint(side+'Elbow'),wrist=joint(side+'Wrist');
    npc.getWorldQuaternion(rootQ);
    forward.set(0,0,1).applyQuaternion(rootQ);
    sideAxis.set(1,0,0).applyQuaternion(rootQ);
    target.getWorldPosition(wristPos);
    // The hand mesh extends about .10 along local -Y from the wrist.
    wristPos.addScaledVector(forward,-.070);wristPos.y+=.046+lift;
    shoulder.getWorldPosition(shoulderPos);
    axis.subVectors(wristPos,shoulderPos);
    const a=elbow.position.length(),b=wrist.position.length();
    const length=THREE.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001);
    axis.normalize();
    wristPos.copy(shoulderPos).addScaledVector(axis,length);
    const along=(a*a+length*length-b*b)/(2*length);
    pole.set(0,-1,0).addScaledVector(sideAxis,k?.16:-.16);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    elbowPos.copy(shoulderPos).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    upper.subVectors(elbowPos,shoulderPos);
    lower.subVectors(wristPos,elbowPos);
    aim(shoulder,upper);aim(elbow,lower);
    handX.copy(sideAxis);handY.copy(forward).negate();handY.y=.32;handY.normalize();
    handZ.crossVectors(handX,handY).normalize();
    handX.crossVectors(handY,handZ).normalize();
    basis.makeBasis(handX,handY,handZ);worldQ.setFromRotationMatrix(basis);
    wrist.parent.getWorldQuaternion(parentQ);
    wrist.quaternion.copy(parentQ.invert().multiply(worldQ));
    wrist.updateWorldMatrix(true,false);
  };
}
export function buildHeadquartersCrew(kit,moving,actors,generator,hologram){
  const {THREE,group}=kit,{add}=moving;
  const root=kit.scene.getObjectByName('Headquarters command interior');
  const poses=[],effects=[];
  let serial=0;
  function soldier(name,parent,x,z,yaw,task,seated=false){
    const i=serial++;
    const n=group(name,x,0,z,yaw,parent);
    const commander=task==='command'||task==='brief';
    const rig=createMilitaryHuman(kit,moving,n,{
      id:'hq-crew-'+i,body:{preset:'normal',height:1.68},
      skin:{color:['#d3a173','#ae7956','#e0b38b','#885b44','#c89270','#996949'][i%6]},
      face:{preset:['oval','square','round'][i%3],expression:'neutral'},
      hair:{style:'buzz_cut',color:'#302b29'},
      clothing:{top:{style:'long_sleeve_shirt',color:commander?'#486b58':i%3===0?'#679ba1':'#62846a'},
        bottom:{style:'trousers',color:'#435b53'},footwear:{style:'boots',color:'#293940'}}
    },profile);
    const j=id=>rig.joints.get(id),hips=j('hips'),chest=j('chest'),head=j('head');
    const arms=['right','left'].map(s=>j(s+'Shoulder')),elbows=['right','left'].map(s=>j(s+'Elbow'));
    add(chest,'box',0xc7b36b,.105,.13,.15,.085,.035,.017);
    add(chest,'box',dark,-.095,.13,.15,.082,.052,.017);
    if(commander){
      mountHelmet(kit,moving,head,0x617e63,'guard',.94);
      for(const side of [-1,1])for(let k=0;k<3;k++)add(chest,'box',amber,side*.155,.21,.09+k*.035,.075,.022,.027);
    }else if(task==='pc'||task==='laptop'||task==='radio'||task==='security'){
      // Compact headset with ear pads and boom microphone.
      for(const side of [-1,1])add(head,'box',dark,side*.143,.065,.005,.047,.107,.084);
      add(head,'box',dark,0,.194,-.014,.30,.026,.07);
      moving.beam(head,dark,[-.156,.055,.03],[-.092,.005,.16],.025);
      add(head,'cap',dark,-.092,.005,.16,.032,.025,.027);
    }else mountHelmet(kit,moving,head,0x9ba869,'guard',.92);
    if(task==='command'||task==='server'){
      const board=group('HQ staff clipboard',0,.035,.34,0,chest);
      board.rotation.x=-.25;
      add(board,'box',dark,0,0,0,.31,.035,.23);
      add(board,'box',0xe7e4cf,0,.025,0,.27,.012,.19);
      for(const zz of [-.06,0,.06])add(board,'box',steel,0,.034,zz,.19,.006,.012);
    }
    if(task==='radio'){
      const hand=j('rightWrist')??j('rightHand')??elbows[0];
      const radio=group('HQ communication radio',0,hand===elbows[0]?-.31:-.065,.04,0,hand);
      add(radio,'box',dark,0,0,0,.10,.19,.075);
      add(radio,'box',green,0,.02,.042,.063,.043,.012,[],true);
      add(radio,'box',dark,0,.16,0,.025,.15,.025);
    }
    actors?.add(n,.34,seated?1.42:1.75);
    const center=new THREE.Vector3();n.getWorldPosition(center);
    const gate=createAnimationDistanceGate();
    const gaze=new THREE.Vector3(),localGaze=new THREE.Vector3();
    let wasWatching=false;
    const seatNo=Number(name.split(' ').at(-1));
    const rightTarget=root.getObjectByName(task==='security'?'HQ security keyboard right':'HQ keyboard right '+seatNo);
    const leftTarget=root.getObjectByName(task==='security'?'HQ security keyboard left':'HQ keyboard left '+seatNo);
    const mouseTarget=root.getObjectByName('HQ mouse '+seatNo);
    const reach=createDeskHandSolver(THREE,n,j);
    function arm(k,x,z,e){arms[k].rotation.set(x,0,z);elbows[k].rotation.set(e,0,0);}
    poses.push((time,dt,viewer)=>{
      const watching=Boolean(hologram?.active);
      if(!gate(dt,viewer,center,watching!==wasWatching))return;
      wasWatching=watching;
      n.rotation.y=yaw;hips.rotation.y=0;
      const t=time*2.8+i*.87;
      hips.position.set(0,seated?.60:.79,0);
      chest.rotation.set(seated?.09:0,0,0);
      head.rotation.set(.09,Math.sin(t*.22)*.10,0);
      for(let k=0;k<2;k++){
        const side=k?'left':'right';
        j(side+'Hip').rotation.x=seated?-1.13:0;
        j(side+'Knee').rotation.x=seated?1.13:0;
        j(side+'Ankle').rotation.x=0;
        arm(k,-.08,k?.08:-.08,-.10);
        j(side+'Wrist').rotation.set(0,0,0);
      }
      if(watching){
        // Keep chairs and NPC world positions unchanged, so the aisle remains
        // navigable. Standing staff turn their body; seated staff twist torso
        // and head toward the projection and stop their work animations.
        hologram.target.getWorldPosition(gaze);
        localGaze.copy(gaze);n.worldToLocal(localGaze);
        const bearing=Math.atan2(localGaze.x,localGaze.z);
        if(!seated)n.rotation.y=yaw+bearing;
        else{
          hips.rotation.y=THREE.MathUtils.clamp(bearing*.20,-.54,.54);
          chest.rotation.y=THREE.MathUtils.clamp(bearing*.35,-.95,.95);
        }
        localGaze.copy(gaze);head.parent.worldToLocal(localGaze);
        localGaze.sub(head.position);
        head.rotation.order='YXZ';
        head.rotation.y=THREE.MathUtils.clamp(Math.atan2(localGaze.x,localGaze.z),-1.65,1.65);
        head.rotation.x=-Math.atan2(localGaze.y,Math.hypot(localGaze.x,localGaze.z));
        if(seated){arm(0,-.32,-.07,-.48);arm(1,-.32,.07,-.48);}
        else if(task==='command'){arm(0,-.58,-.20,-.55);arm(1,-.36,.12,-.65);}
        n.userData.watchingHologram=true;
        return;
      }
      n.userData.watchingHologram=false;
      if(task==='pc'||task==='laptop'||task==='security'){
        const typing=generator.powered;
        const wave=typing?Math.sin(t*3):0;
        head.rotation.x=(task==='laptop'?.26:.13)+.03*Math.sin(t*.45);
        // Two-bone IK uses the actual key/mouse anchors in world space.
        // Small typing pulses lift the hand, rather than swinging the arm.
        const mouse=task==='pc'&&mouseTarget&&Math.sin(t*.20)>.65;
        reach(0,mouse?mouseTarget:rightTarget,mouse?.006:.012*Math.max(0,wave));
        reach(1,leftTarget,.012*Math.max(0,-wave));
        if(mouse)head.rotation.y=-.16;
      }else if(task==='radio'){
        arm(0,-.88,-.20,-1.54);
        reach(1,leftTarget,.009*Math.max(0,Math.sin(t*2)));
        head.rotation.y=.13*Math.sin(t*.35);
      }else if(task==='command'||task==='server'){
        head.rotation.x=.26+.05*Math.sin(t*.5);
        arm(1,-.68,.05,-1.04);
        arm(0,-.73+.07*Math.sin(t),-.06,-.95+.10*Math.sin(t));
      }else if(task==='brief'){
        const wave=.5+.5*Math.sin(t*.52);
        head.rotation.y=.24*Math.sin(t*.35);
        arm(0,-.68-.75*wave,-.15-.24*wave,-.50);
        arm(1,-.35,.12,-.66);
      }else if(task==='listen'){
        head.rotation.x=.07+.09*Math.sin(t*.42);
        head.rotation.y=.12*Math.sin(t*.25);
        arm(0,-.35,-.06,-.62);
        arm(1,-.35,.06,-.62);
      }
    });
  }
  for(let i=1;i<=8;i++){
    const chair=root.getObjectByName('HQ operator chair '+i);
    soldier('HQ seated '+(i<=6?'PC operator ':'laptop operator ')+i,chair,0,.18,0,i===8?'radio':i<=6?'pc':'laptop',true);
  }
  soldier('HQ security receptionist',root.getObjectByName('HQ security chair'),0,.12,0,'security',true);
  const tactical=root.getObjectByName('HQ tactical command table');
  soldier('HQ commander',tactical,-1.35,1.77,Math.PI,'command');
  soldier('HQ operations officer',tactical,1.35,1.77,Math.PI,'command');
  const briefing=root.getObjectByName('HQ briefing table');
  const chairs=briefing.children.filter(n=>n.name==='HQ briefing chair');
  // Leave the other seats empty and the passage around the table open.
  for(const [i,chair] of [chairs[0],chairs[2],chairs[4]].entries())
    soldier('HQ briefing attendee '+(i+1),chair,0,.06,0,'listen',true);
  soldier('HQ briefing officer',root,8.14,3.38,-2.20,'brief');
  soldier('HQ server technician',root,7.24,6.55,Math.PI/2,'server');

  // Small moving overlays share the existing instanced batches. All are
  // hidden when generator power is off, matching the original screens.
  const radar=root.getObjectByName('HQ video wall display 2');
  const sweep=group('HQ radar scanning beam',0,0,.155,0,radar);
  add(sweep,'box',green,0,.30,0,.035,.60,.025,[],true);
  add(sweep,'box',0xd2f5db,.018,.26,.006,.013,.49,.018,[],true);
  effects.push((time,power)=>{sweep.scale.setScalar(power?1:0);sweep.rotation.z=-time*.95;});
  for(const i of [1,6]){
    const display=root.getObjectByName('HQ video wall display '+i);
    const led=group('HQ CCTV recording indicator',-.85,.57,.16,0,display);
    add(led,'box',0xf07667,0,0,0,.10,.075,.022,[],true);
    const scan=group('HQ CCTV scan line',0,0,.16,0,display);
    add(scan,'box',blue,0,0,0,2.10,.022,.016,[],true);
    effects.push((time,power)=>{
      led.scale.setScalar(power&&(time+i*.31)%1.5<.75?1:0);
      scan.scale.setScalar(power?1:0);scan.position.y=-.68+((time*.37+i*.19)%1)*1.36;
    });
  }
  const dataScreens=[];
  root.traverse(n=>{if(n.name.startsWith('HQ workstation monitor ')||n.name==='HQ video wall display 5'||n.name==='HQ reception monitor')dataScreens.push(n);});
  for(const [i,display] of dataScreens.entries()){
    const large=display.name==='HQ video wall display 5',small=display.name==='HQ reception monitor';
    const width=large?1.75:small?.34:.46,height=large?.69:small?.10:.14;
    const bar=group('HQ animated data cursor',0,0,.16,0,display);
    add(bar,'box',blue,0,0,0,width,.012,.013,[],true);
    effects.push((time,power)=>{
      bar.scale.setScalar(power?1:0);
      bar.position.y=-height+((time*.27+i*.17)%1)*height*2;
    });
  }
  for(let i=7;i<=8;i++){
    const laptop=root.getObjectByName('HQ operator laptop '+i);
    const cursor=group('HQ laptop typing indicator',.12,.16,-.095,0,laptop);
    add(cursor,'box',green,0,0,0,.018,.042,.015,[],true);
    effects.push((time,power)=>cursor.scale.setScalar(power&&(time+i*.19)%1<.62?1:0));
  }
  for(let i=1;i<=3;i++){
    const rack=root.getObjectByName('HQ communications server rack '+i);
    for(let k=0;k<8;k++){
      const led=group('HQ server activity LED',.05,.30+k*.22,.454,0,rack);
      add(led,'box',k%3?green:amber,0,0,0,.035,.035,.016,[],true);
      effects.push((time,power)=>led.scale.setScalar(power&&(time*(1.2+k*.08)+i*.43+k*.21)%1<.68?1:0));
    }
  }
  const map=root.getObjectByName('HQ tactical command table');
  const marker=group('HQ tactical animated marker',0,1.27,0,0,map);
  add(marker,'drum',blue,0,0,0,.065,.045,.065,[],true);
  effects.push((time,power)=>{
    marker.scale.setScalar(power?1:0);
    marker.position.x=Math.sin(time*.43)*1.62;marker.position.z=Math.cos(time*.31)*.54;
  });
  const mapPulse=group('HQ tactical pulse ring',0,1.295,0,0,map);
  add(mapPulse,'rotorRing',blue,0,0,0,.26,.016,.26,[],true);
  effects.push((time,power)=>{
    mapPulse.position.x=marker.position.x;mapPulse.position.z=marker.position.z;
    mapPulse.scale.setScalar(power?.7+.4*Math.sin(time*2):0);
  });
  const center=root.getWorldPosition(new THREE.Vector3());
  let lastTick=-1,lastPower=null;
  function update(time,dt=0,viewer){
    for(const pose of poses)pose(time,dt,viewer);
    const powered=Boolean(generator.powered),tick=Math.floor(time*12);
    // Effects stay dormant outside the HQ vicinity except for power/reset.
    if(tick===lastTick&&powered===lastPower&&time!==0)return;
    if(viewer&&Math.hypot(viewer.x-center.x,viewer.z-center.z)>45&&powered===lastPower&&time!==0)return;
    lastTick=tick;lastPower=powered;
    for(const effect of effects)effect(time,powered);
  }
  update(0);
  return {update};
}
