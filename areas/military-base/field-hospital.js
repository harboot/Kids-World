import { hospital } from './layout.js';
import { createMilitaryHuman } from './humanoid.js';
import { buildMedicalRecoveryPod } from './medical-recovery-pod.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const white=0xe4eee8,teal=0x69a694,steel=0x778c91,dark=0x304953,blue=0x86c7d5;
export const hospitalYaw=-.14;
export function buildFieldHospital(kit,moving,actors,{reducedMotion=()=>false,hasPower=()=>false,notify=()=>{}}={}){
  const {THREE,group,box,part,solid,sign}=kit,{add}=moving;
  const root=group('Field Hospital',hospital.x,0,hospital.z,hospitalYaw);
  const poses=[];
  kit.groundShadow(root,1.1,-.9,19.8,14.8);
  box(root,0xcbdcd7,0,.027,0,13.95,.054,10.15);
  // Separate wall footprints instead of the old solid building.
  function wall(x,z,w,d){
    box(root,white,x,1.62,z,w,3.24,d);
    box(root,teal,x,.48,z,w+.008,.96,d+.008);
    solid(root,x,z,w,d,3.24);
  }
  wall(0,-4.95,14,.30);
  for(const side of [-1,1]){
    wall(side*6.85,0,.30,9.6);
    wall(side*4.4,4.95,5.2,.30);
  }
  part(root,'arch',white,0,3.24,0,14.49,2.14,10.68);
  box(root,white,0,3.18,0,13.62,.12,9.7);
  box(root,teal,0,3.0,4.95,3.6,.45,.35);
  box(root,0x669e8e,0,3.0,5.96,4.3,.20,1.85,[.12,0,0]);
  sign(root,'FIELD HOSPITAL',0,3.76,5.41,5.8,.69,{style:'medical'});
  box(root,white,-4.84,3.68,5.34,1.34,1.23,.19);
  box(root,0x48a674,-4.84,3.68,5.455,.27,.88,.05);
  box(root,0x48a674,-4.84,3.68,5.49,.88,.27,.035);
  box(root,0x50af78,0,5.43,-.68,.88,.08,2.93);
  box(root,0x50af78,0,5.46,-.68,2.96,.05,.88);
  for(const side of [-1,1]){
    box(root,teal,side*1.91,1.52,6.25,.21,3.05,.25);
    solid(root,side*1.91,6.25,.25,.29,3.05);
    box(root,steel,side*4.62,2.22,5.12,2.45,1.25,.09);
    box(root,0x8bbac5,side*4.62,2.22,5.18,2.26,1.07,.035);
    box(root,steel,side*4.62,2.22,5.21,.055,1.08,.035);
    for(const zz of [-3.25,0,3.25]){
      box(root,steel,side*7.025,2.23,zz,.07,1.16,2.05);
      box(root,0x88aebb,side*7.075,2.23,zz,.03,1.00,1.88);
    }
  }
  // Sliding glass leaves use two normal transparent meshes, not opaque batches.
  // The dynamic obstacle follows each leaf even while opening or closing.
  const glass=new THREE.MeshPhongMaterial({color:0xa8dce5,transparent:true,opacity:.30,shininess:90,depthWrite:false,side:THREE.DoubleSide});
  const glassGeometry=new THREE.BoxGeometry(1.59,2.58,.045);
  const leaves=[];
  for(const side of [-1,1]){
    const leaf=group(side<0?'Hospital glass door left':'Hospital glass door right',side*.805,0,4.77,0,root);
    const panel=new THREE.Mesh(glassGeometry,glass);
    panel.name='Transparent hospital door glass';
    panel.position.y=1.37;leaf.add(panel);
    for(const xx of [-.80,.80])add(leaf,'box',steel,xx,1.37,0,.055,2.66,.09);
    for(const yy of [.04,2.70])add(leaf,'box',steel,0,yy,0,1.65,.055,.09);
    add(leaf,'box',white,0,1.36,.035,1.56,.055,.025);
    add(leaf,'box',dark,-side*.61,1.11,.085,.045,.24,.055);
    leaves.push({side,leaf,sync:kit.movingSolid(leaf,0,0,1.64,.11,2.73)});
  }
  box(root,steel,0,2.77,4.77,3.38,.12,.20);
  box(root,dark,0,2.83,5.02,.30,.11,.12);
  const lockedLed=group('Hospital door locked indicator',0,2.83,5.095,0,root);
  const unlockedLed=group('Hospital door powered indicator',0,2.83,5.095,0,root);
  add(lockedLed,'box',0xf18b65,0,0,0,.09,.04,.025,[],true);
  add(unlockedLed,'box',0x75efb0,0,0,0,.09,.04,.025,[],true);
  // Reception, waiting seats, examination beds and medicine storage.
  function furniture(name,x,z,w,d,h,tint){
    const n=group(name,x,0,z,0,root);
    box(n,tint,0,h/2,0,w,h,d);
    solid(n,0,0,w,d,h);
    return n;
  }
  const counter=furniture('Hospital reception desk',4.55,2.20,3.08,.78,1.05,teal);
  box(counter,white,0,1.085,0,3.18,.07,.91);
  box(counter,dark,-.85,1.34,-.12,.55,.40,.10);
  box(counter,blue,-.85,1.34,-.181,.47,.31,.022,[],true);
  box(counter,dark,.65,1.14,.0,.30,.055,.23);
  sign(counter,'RECEPTION',0,.66,.407,1.50,.27,{style:'medical'});
  for(const zz of [2.62]){
    const seats=group('Hospital waiting bench',-5.12,0,zz,Math.PI/2,root);
    for(const xx of [-1.0,0,1.0]){
      box(seats,steel,xx,.24,0,.10,.48,.52);
      box(seats,teal,xx,.48,0,.91,.12,.56);
      box(seats,teal,xx,.80,-.27,.91,.51,.12);
    }
    solid(seats,0,0,2.92,.68,1.07);
  }
  function bed(x,z){
    const n=group('Hospital examination bed',x,0,z,0,root);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      box(n,steel,sx*.43,.35,sz*.88,.09,.70,.09);
      part(n,'drum',dark,sx*.43,.09,sz*.88,.095,.08,.095,[0,0,Math.PI/2]);
    }
    box(n,steel,0,.71,0,1.05,.12,2.12);
    box(n,white,0,.83,0,1.02,.14,2.06);
    box(n,blue,0,.91,.36,.99,.04,1.28);
    box(n,white,0,.94,-.72,.82,.10,.42);
    box(n,steel,0,.98,-1.09,1.05,.43,.10);
    solid(n,0,0,1.10,2.18,1.19);
    return n;
  }
  const patientBed=bed(-4.65,-2.65);
  const recoveryPod=buildMedicalRecoveryPod(kit,moving,root,4.65,-2.65,{hasPower,reducedMotion});
  // The new pod has its own vital monitor and integrated treatment systems.
  for(const side of [-1]){
    const monitor=furniture('Patient vital signs monitor',side*6.08,-3.22,.56,.52,1.03,steel);
    box(monitor,dark,0,1.23,0,.55,.40,.17);
    box(monitor,0x214b53,0,1.23,.098,.47,.31,.025,[],true);
    const points=[[-.20,1.22,.116],[-.11,1.22,.116],[-.055,1.32,.116],[.01,1.15,.116],[.055,1.24,.116],[.20,1.24,.116]];
    for(let i=1;i<points.length;i++)kit.beam(monitor,0x70ef9a,points[i-1],points[i],.016);
    const iv=group('IV drip stand',side*5.91,0,-1.78,0,root);
    part(iv,'drum',steel,0,.07,0,.20,.10,.20);
    part(iv,'drum',steel,0,.90,0,.033,1.68,.033);
    box(iv,steel,0,1.75,0,.35,.035,.04);
    box(iv,0xc1e1e1,.13,1.54,0,.17,.30,.11);
    box(iv,blue,.13,1.49,.06,.13,.16,.02);
    solid(iv,0,0,.40,.40,1.8);
  }
  const cabinet=furniture('Medicine cabinet',0,-4.30,2.7,.64,2.22,white);
  for(const xx of [-.87,0,.87]){
    box(cabinet,teal,xx,1.52,.34,.80,.95,.05);
    box(cabinet,blue,xx,1.59,.375,.68,.63,.025);
    for(let i=0;i<3;i++)box(cabinet,i%2?white:0xc0a377,xx-.22+i*.22,1.48,.40,.11,.20,.055);
    box(cabinet,steel,xx,.67,.34,.10,.07,.07);
  }
  const cart=furniture('Medical trolley',2.30,-3.35,.76,.50,.82,steel);
  box(cart,white,0,.86,0,.82,.06,.55);
  for(const xx of [-.23,0,.23])box(cart,xx?blue:0xdac292,xx,.97,0,.12,.17,.12);
  // Keep the center aisle and automatic door threshold completely clear.
  // Markings are above the existing floor surface, not coplanar with it.
  const floorMark=0x9cbfb4;
  for(const side of [-1,1]){
    box(root,floorMark,side*1.40,.058,.05,.055,.008,7.8);
    for(const z of [-3.95,-.93])box(root,floorMark,side*4.6,.058,z,3.35,.008,.045);
    box(root,floorMark,side*2.94,.058,-2.44,.045,.008,3.02);
  }
  const entranceMat=group('Hospital entrance mat',0,0,3.72,0,root);
  box(entranceMat,0x658a88,0,.065,0,2.12,.025,.88);
  for(let i=-4;i<=4;i++)box(entranceMat,0x83aaa4,i*.21,.081,0,.026,.007,.78);

  // Full-width pleated curtains separate each treatment bay from the
  // waiting/reception area. Short rear returns add privacy without enclosing
  // the doctor or obstructing the central aisle.
  function privacyCurtain(name,x,z,length,yaw){
    const curtain=group(name,x,0,z,yaw,root);
    box(curtain,steel,0,2.99,0,length+.10,.065,.075);
    for(const xx of [-length/2+.06,length/2-.06]){
      box(curtain,steel,xx,3.055,0,.075,.12,.075);
      box(curtain,steel,xx,2.98,0,.055,.09,.12);
    }
    const folds=Math.ceil(length/.105),spacing=length/folds;
    for(let i=0;i<folds;i++){
      const xx=(i+.5)*spacing-length/2;
      // Alternating depths and colors suggest fabric folds without a mesh
      // per fold or a costly cloth simulation.
      box(curtain,i%2?0xa9ced0:0x83b6bc,xx,1.72,(i%2?1:-1)*.031,spacing+.012,2.18,.085);
      part(curtain,'drum',steel,xx,2.865,0,.023,.13,.023);
      box(curtain,0xc3dcd4,xx,.655,(i%2?1:-1)*.031,spacing+.011,.055,.089);
    }
    solid(curtain,0,0,length,.16,2.86);
    return curtain;
  }
  for(const side of [-1,1]){
    const label=side<0?'west':'east';
    // From the exterior wall to x=+/-4.18; staff enter from the inner side.
    privacyCurtain('Hospital privacy curtain '+label,side*5.42,-.93,2.48,0);
    // Rear portion only; leave the broad side entrance open for both doctors.
    privacyCurtain('Hospital rear privacy divider '+label,side*3.57,-3.98,.86,Math.PI/2);
    const rail=group('Hospital privacy track extension '+label,side*3.93,0,-2.15,Math.PI/2,root);
    box(rail,steel,0,2.99,0,2.36,.065,.075);
  }
  // Oxygen bottles and hoses near the rear wall, outside the exam aisle.
  for(const side of [-1,1]){
    const oxygen=group('Hospital oxygen cylinder',side*5.92,0,-4.15,0,root);
    part(oxygen,'drum',steel,0,.07,0,.20,.12,.20);
    part(oxygen,'drum',0x7aa68d,0,.56,0,.155,.90,.155);
    part(oxygen,'dome',0x7aa68d,0,1.02,0,.155,.12,.155);
    part(oxygen,'drum',steel,0,1.14,0,.047,.13,.047);
    box(oxygen,steel,0,1.22,0,.24,.055,.055);
    part(oxygen,'drum',white,.14,1.17,.035,.07,.035,.07,[Math.PI/2,0,0]);
    kit.beam(oxygen,0x435f59,[.06,1.12,.08],[.22,.91,.14],.025);
    kit.beam(oxygen,0x435f59,[.22,.91,.14],[.19,.58,.13],.025);
    box(oxygen,white,0,.67,.157,.16,.24,.024);
    solid(oxygen,0,0,.43,.43,1.28);
  }

  // Wheelchair parked beside the reception end of the waiting area.
  const wheelchair=group('Hospital wheelchair',-3.67,0,3.84,Math.PI/2,root);
  for(const side of [-1,1]){
    part(wheelchair,'drum',dark,side*.34,.34,-.10,.29,.075,.29,[0,0,Math.PI/2]);
    part(wheelchair,'drum',steel,side*.389,.34,-.10,.235,.022,.235,[0,0,Math.PI/2]);
    part(wheelchair,'drum',dark,side*.405,.34,-.10,.055,.035,.055,[0,0,Math.PI/2]);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      kit.beam(wheelchair,steel,[side*.409,.34,-.10],[side*.409,.34+Math.cos(a)*.22,-.10+Math.sin(a)*.22],.018);
    }
    part(wheelchair,'drum',dark,side*.26,.12,.34,.095,.06,.095,[0,0,Math.PI/2]);
    kit.beam(wheelchair,steel,[side*.27,.18,.28],[side*.27,.72,-.22],.045);
    kit.beam(wheelchair,steel,[side*.27,.70,-.23],[side*.27,1.03,-.23],.045);
    box(wheelchair,dark,side*.29,.72,.025,.065,.065,.43);
    box(wheelchair,dark,side*.16,.16,.48,.22,.045,.25);
    box(wheelchair,dark,side*.27,1.03,-.31,.06,.06,.18);
  }
  box(wheelchair,teal,0,.53,0,.52,.09,.52);
  box(wheelchair,teal,0,.79,-.24,.53,.42,.075);
  solid(wheelchair,0,.04,.84,1.03,1.06);

  const sink=group('Hospital handwashing station',2.46,0,-4.34,0,root);
  box(sink,white,0,.45,0,.88,.90,.56);
  box(sink,steel,0,.93,0,.98,.10,.64);
  box(sink,0xc5dad9,0,.993,.015,.72,.028,.42);
  box(sink,steel,0,1.04,-.20,.045,.14,.045);
  box(sink,steel,0,1.115,-.12,.045,.045,.20);
  box(sink,white,.35,1.09,-.20,.13,.23,.12);
  solid(sink,0,0,.98,.64,1.23);
  for(const [x,z] of [[-1.71,-4.35],[5.98,3.78]]){
    const bin=group('Hospital medical waste bin',x,0,z,0,root);
    box(bin,0xd8b951,0,.31,0,.40,.62,.40);
    box(bin,dark,0,.65,0,.44,.07,.44);
    box(bin,white,0,.37,.205,.24,.19,.015);
    box(bin,0xb8784c,0,.37,.217,.055,.12,.014);
    box(bin,0xb8784c,0,.37,.221,.12,.055,.014);
    solid(bin,0,0,.44,.44,.70);
  }
  const shelf=group('Hospital pharmacy supplies shelf',-2.55,0,-4.51,0,root);
  for(const side of [-1,1])box(shelf,steel,side*.45,.97,0,.08,1.94,.38);
  for(const yy of [.28,.80,1.32,1.85]){
    box(shelf,teal,0,yy,0,.96,.055,.40);
    for(let i=0;i<4;i++){
      const xx=(i-1.5)*.205;
      if(i%2){
        part(shelf,'drum',i===1?0xb6d1c5:0xc69e72,xx,yy+.13,0,.065,.19,.065);
        part(shelf,'drum',white,xx,yy+.24,0,.07,.035,.07);
      }else{
        box(shelf,i?0xa5c8d7:0xe3dfc7,xx,yy+.13,0,.16,.20,.15);
        box(shelf,teal,xx,yy+.13,.08,.10,.045,.012);
      }
    }
  }
  solid(shelf,0,0,.98,.44,2.12);
  const firstAid=group('Hospital first aid wall cabinet',-4.1,0,-4.76,0,root);
  box(firstAid,white,0,1.70,0,.82,.62,.16);
  box(firstAid,0x54a77b,0,1.70,.09,.13,.40,.025);
  box(firstAid,0x54a77b,0,1.70,.115,.40,.13,.025);
  sign(root,'PHARMACY',0,2.62,-4.76,2.0,.31,{style:'medical'});
  sign(root,'EXAMINATION',-4.45,2.65,-4.76,2.4,.31,{style:'medical'});
  sign(root,'RECOVERY',4.45,2.65,-4.76,2.4,.31,{style:'medical'});
  sign(root,'WAITING AREA',-4.85,2.35,4.76,2.0,.31,{yaw:Math.PI,style:'medical'});
  // Papers and supplies on the existing counter and trolley.
  for(let i=0;i<3;i++){
    box(counter,0xe9e9dd,.25+i*.035,1.13+i*.015,.21,.26,.018,.19,[0,.08*i,0]);
    box(cart,0xb1c6c3,-.23+i*.23,.90,.17,.13,.065,.09);
  }
  box(counter,0xd4c5a1,1.05,1.16,-.18,.28,.08,.19);
  part(counter,'drum',white,1.16,1.22,.17,.065,.12,.065);
  // Interior light fixtures remain on independently of the generator.
  for(const xx of [-4,0,4])for(const zz of [-2.5,2.2]){
    const lamp=group('Hospital ceiling fixture',xx,3.05,zz,0,root);
    box(lamp,steel,0,0,0,1.2,.10,.40);
    box(lamp,0xe5f4f2,0,-.065,0,1.04,.035,.29,[],true);
  }
  function human(name,x,z,yaw,task){
    const n=group(name,x,.055,z,yaw,root);
    const isNurse=task==='reception'||task==='pharmacy';
    const isPatient=task==='waiting';
    const rig=createMilitaryHuman(kit,moving,n,{
      id:name.toLowerCase().replaceAll(' ','-'),body:{preset:'normal',height:1.68},
      skin:{color:isNurse?'#ae7956':'#d3a173'},face:{preset:'oval',expression:'neutral'},
      hair:{style:'buzz_cut',color:'#302b29'},
      clothing:{top:{style:'long_sleeve_shirt',color:isPatient?'#b2cbd2':isNurse?'#76afa9':'#eaf1ed'},bottom:{style:'trousers',color:'#587a83'},footwear:{style:'boots',color:'#475d62'}}
    },{
      dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
      joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
    });
    const joint=id=>rig.joints.get(id),chest=joint('chest');
    if(!isPatient)add(chest,'box',0x5a9991,.10,.16,.14,.095,.105,.025);
    if(!isNurse&&!isPatient){
      for(const side of [-1,1])add(chest,'box',dark,side*.10,.15,.15,.025,.19,.025);
      add(chest,'drum',steel,.10,.065,.174,.045,.025,.045,[Math.PI/2,0,0]);
    }
    const clip=group('Medical clipboard',0,.04,.36,0,chest);
    clip.rotation.x=-.28;
    add(clip,'box',steel,0,0,0,.31,.04,.24);
    add(clip,'box',white,0,.026,0,.27,.013,.20);
    for(const zz of [-.055,0,.055])add(clip,'box',blue,0,.035,zz,.17,.005,.009);
    if(isPatient)clip.scale.setScalar(0);
    actors?.add(n,.36,isPatient?1.38:1.75);
    const gate=createAnimationDistanceGate(),world=new THREE.Vector3();n.getWorldPosition(world);
    poses.push((time,dt,viewer)=>{
      if(!gate(dt,viewer,world))return;
      const t=time*1.8+x*.4;
      if(isPatient){
        // Hips rest on the existing bench; feet stay on the floor.
        joint('hips').position.y=.60;
        for(const side of ['left','right']){
          joint(side+'Hip').rotation.x=-Math.PI/2;
          joint(side+'Knee').rotation.x=Math.PI/2;
          joint(side+'Ankle').rotation.x=0;
          joint(side+'Shoulder').rotation.x=-.15;
          joint(side+'Elbow').rotation.x=-.55;
        }
        joint('head').rotation.set(.06,Math.sin(t*.30)*.22,0);
        return;
      }
      if(task==='pharmacy'){
        joint('head').rotation.set(.22+Math.sin(t*.65)*.12,Math.sin(t*.4)*.10,0);
        joint('leftShoulder').rotation.set(-.70,0,.04);joint('leftElbow').rotation.x=-1.05;
        joint('rightShoulder').rotation.set(-.85+Math.sin(t)*.22,0,-.10);
        joint('rightElbow').rotation.x=-.75+Math.sin(t)*.22;
        return;
      }
      joint('head').rotation.set(.18+.13*Math.sin(t*.6),Math.sin(t*.4)*.13,0);
      joint('leftShoulder').rotation.set(-.70,0,.04);joint('leftElbow').rotation.x=-1.06;
      joint('rightShoulder').rotation.set(-.73+Math.sin(t)*.14,0,-.06);
      joint('rightElbow').rotation.x=-.97+Math.sin(t)*.17;
    });
  }
  human('Hospital doctor examining patient',-3.35,-2.58,-Math.PI/2,'exam');
  human('Hospital doctor reviewing chart',3.18,-1.48,Math.PI/2,'chart');
  human('Hospital reception nurse',4.55,1.18,0,'reception');
  human('Hospital pharmacy nurse',.95,-3.10,Math.PI,'pharmacy');
  human('Hospital waiting patient',-5.12,2.15,Math.PI/2,'waiting');
  // Patient resting on bed, a fully clothed static shared-rig character.
  const patient=group('Hospital resting patient',0,1.01,.66,0,patientBed);
  patient.rotation.x=-Math.PI/2;
  createMilitaryHuman(kit,moving,patient,{
    id:'hospital-patient',body:{preset:'normal',height:1.62},skin:{color:'#c89270'},
    face:{preset:'oval',expression:'neutral'},hair:{style:'buzz_cut',color:'#4c382b'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#b2cbd2'},bottom:{style:'trousers',color:'#b2cbd2'},footwear:{style:'boots',color:'#7d929b'}}
  },{});
  let open=0,warned=false;
  const local=new THREE.Vector3();
  function poseDoor(){
    lockedLed.scale.setScalar(hasPower()?0:1);unlockedLed.scale.setScalar(hasPower()?1:0);
    for(const {side,leaf,sync} of leaves){
      leaf.position.x=side*(.805+1.70*open);
      sync();
    }
  }
  function update(time,dt=0,player,viewer=player){
    if(player){
      local.set(player.x,player.y??1.68,player.z);root.worldToLocal(local);
      const near=Math.abs(local.x)<2.35&&Math.abs(local.z-4.77)<2.7&&local.y<3.6;
      const inThreshold=Math.abs(local.x)<3.4&&Math.abs(local.z-4.77)<.65&&local.y<3.6;
      const powered=hasPower();
      if(!powered&&near&&!warned){notify('Hospital door locked. Start the generator first.');warned=true;}
      if(!near||powered)warned=false;
      const goal=powered&&(near||(open>.02&&inThreshold))?1:!powered&&open>.02&&inThreshold?open:0;
      const step=reducedMotion()?1:Math.max(0,dt)*1.8;
      open+=Math.sign(goal-open)*Math.min(Math.abs(goal-open),step);
      poseDoor();
    }
    for(const pose of poses)pose(time,dt,viewer);
    recoveryPod.update(time);
  }
  function reset(){open=0;warned=false;poseDoor();update(0);}
  reset();
  return {update,reset};
}
