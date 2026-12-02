import { hospital } from './layout.js';
import { createMilitaryHuman } from './humanoid.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const white=0xe4eee8,teal=0x69a694,steel=0x778c91,dark=0x304953,blue=0x86c7d5;
export const hospitalYaw=-.14;
export function buildFieldHospital(kit,moving,actors,{reducedMotion=()=>false}={}){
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
  box(root,0x75efb0,0,2.83,5.095,.09,.04,.025,[],true);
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
  for(const zz of [1.55,3.30]){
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
  bed(4.65,-2.65);
  for(const side of [-1,1]){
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
  // Interior light meshes share the generator-powered material and local pool.
  for(const xx of [-4,0,4])for(const zz of [-2.5,2.2]){
    const lamp=group('Hospital ceiling fixture',xx,3.05,zz,0,root);
    box(lamp,steel,0,0,0,1.2,.10,.40);
    box(lamp,0xe5f4f2,0,-.065,0,1.04,.035,.29,[],'powered');
  }
  function human(name,x,z,yaw,task){
    const n=group(name,x,.055,z,yaw,root);
    const isNurse=task==='reception';
    const rig=createMilitaryHuman(kit,moving,n,{
      id:name.toLowerCase().replaceAll(' ','-'),body:{preset:'normal',height:1.68},
      skin:{color:isNurse?'#ae7956':'#d3a173'},face:{preset:'oval',expression:'neutral'},
      hair:{style:'buzz_cut',color:'#302b29'},
      clothing:{top:{style:'long_sleeve_shirt',color:isNurse?'#76afa9':'#eaf1ed'},bottom:{style:'trousers',color:'#587a83'},footwear:{style:'boots',color:'#475d62'}}
    },{
      dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
      joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
    });
    const joint=id=>rig.joints.get(id),chest=joint('chest');
    add(chest,'box',0x5a9991,.10,.16,.14,.095,.105,.025);
    if(!isNurse){
      for(const side of [-1,1])add(chest,'box',dark,side*.10,.15,.15,.025,.19,.025);
      add(chest,'drum',steel,.10,.065,.174,.045,.025,.045,[Math.PI/2,0,0]);
    }
    const clip=group('Medical clipboard',0,.04,.36,0,chest);
    clip.rotation.x=-.28;
    add(clip,'box',steel,0,0,0,.31,.04,.24);
    add(clip,'box',white,0,.026,0,.27,.013,.20);
    for(const zz of [-.055,0,.055])add(clip,'box',blue,0,.035,zz,.17,.005,.009);
    actors?.add(n,.36,1.75);
    const gate=createAnimationDistanceGate(),world=new THREE.Vector3();n.getWorldPosition(world);
    poses.push((time,dt,viewer)=>{
      if(!gate(dt,viewer,world))return;
      const t=time*1.8+x*.4;
      joint('head').rotation.set(.18+.13*Math.sin(t*.6),Math.sin(t*.4)*.13,0);
      joint('leftShoulder').rotation.set(-.70,0,.04);joint('leftElbow').rotation.x=-1.06;
      joint('rightShoulder').rotation.set(-.73+Math.sin(t)*.14,0,-.06);
      joint('rightElbow').rotation.x=-.97+Math.sin(t)*.17;
    });
  }
  human('Hospital doctor examining patient',-3.35,-2.58,-Math.PI/2,'exam');
  human('Hospital doctor reviewing chart',3.18,-1.48,Math.PI/2,'chart');
  human('Hospital reception nurse',4.55,1.18,0,'reception');
  // Patient resting on bed, a fully clothed static shared-rig character.
  const patient=group('Hospital resting patient',0,1.01,.66,0,patientBed);
  patient.rotation.x=-Math.PI/2;
  createMilitaryHuman(kit,moving,patient,{
    id:'hospital-patient',body:{preset:'normal',height:1.62},skin:{color:'#c89270'},
    face:{preset:'oval',expression:'neutral'},hair:{style:'buzz_cut',color:'#4c382b'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#b2cbd2'},bottom:{style:'trousers',color:'#b2cbd2'},footwear:{style:'boots',color:'#7d929b'}}
  },{});
  let open=0;
  const local=new THREE.Vector3();
  function poseDoor(){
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
      const goal=near||(open>.02&&inThreshold)?1:0;
      const step=reducedMotion()?1:Math.max(0,dt)*1.8;
      open+=Math.sign(goal-open)*Math.min(Math.abs(goal-open),step);
      poseDoor();
    }
    for(const pose of poses)pose(time,dt,viewer);
  }
  function reset(){open=0;poseDoor();update(0);}
  reset();
  return {update,reset};
}
