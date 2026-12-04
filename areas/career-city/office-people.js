import { createServicePerson, seatActor } from './emergency-people.js';
import { createEmergencyModels } from './emergency-models.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { worldPoint } from './layout.js';
import { curb } from './streets.js';

const pearl=0xe3e7e5,gray=0xb5c3cb,navy=0x25323d,black=0x151f28,
 blue=0x568bb8,cyan=0x69e9ff;
export function harbootPeopleSpecs(dcFloor){
 return [
  {name:'HARBOOT receptionist',x:2.38,z:4.90,yaw:0,floor:curb,duty:'type',seat:.46,height:1.78},
  {name:'HARBOOT lobby security',x:-2.22,z:10.65,yaw:0,floor:curb,duty:'guard',height:1.86},
  {name:'HARBOOT lobby analyst',x:2.45,z:1.7,yaw:Math.PI/2,floor:curb,duty:'tablet',height:1.73},
  {name:'HARBOOT server technician',x:1.94,z:-1.08,yaw:Math.PI/2,floor:dcFloor,duty:'repair',height:1.82},
  {name:'HARBOOT systems engineer',x:-2.09,z:6.4,yaw:-Math.PI/2,floor:dcFloor,duty:'scan',height:1.76},
  {name:'HARBOOT hologram operator',x:1.53,z:3.8,yaw:-Math.PI/2,floor:dcFloor,duty:'hologram',height:1.80},
 ];
}
// Helmet is an actual faceted shell around the canonical head, with
// fitted curved dome, cheek filters, circular optical lenses and respirator.
// All attachments are authored in joint-local space and move with the rig.
function uniform(THREE,kit,rig,height){
 const k=height/1.82,head=rig.joints.get('head'),chest=rig.joints.get('chest'),
 spine=rig.joints.get('spine'),hips=rig.joints.get('hips');
 // The opaque shell replaces the rendered face; retain the universal head joint.
 for(const child of head.children)if(child.isMesh)child.visible=false;
 const helmet=new THREE.Group();helmet.name='HARBOOT fitted sci-fi helmet';
 helmet.scale.setScalar(k*1.12);head.add(helmet);
 const shellMaterial=new THREE.MeshStandardMaterial({color:pearl,roughness:.72,flatShading:true});
 const maskMaterial=new THREE.MeshStandardMaterial({color:navy,roughness:.82,flatShading:true});
 const shell=(rows,material,zScale)=>{
   const mesh=new THREE.Mesh(new THREE.LatheGeometry(rows.map(([r,y])=>new THREE.Vector2(r,y)),16),material);
   mesh.scale.z=zScale;helmet.add(mesh);return mesh;
 };
 const dome=shell([[.149,.133],[.15,.169],[.145,.204],[.126,.239],[.094,.266],[.051,.284],[0,.291]],shellMaterial,.93);
 const mask=shell([[0,-.044],[.071,-.042],[.109,-.022],[.143,.024],[.156,.081],[.153,.113],[.149,.133]],maskMaterial,.96);
 const h=(shape,c,x,y,z,w,h,d,bright=false)=>kit.part(helmet,shape,c,x,y,z,w,h,d,bright);
 function disc(c,x,y,z,diam,thick,bright=false){
   const m=h('disc',c,x,y,z,diam,thick,diam,bright);m.rotation.x=Math.PI/2;return m;
 }
 // Two round camera eyes with raised dark housings and luminous blue cores.
 for(const side of [-1,1]){
   const x=side*.068;
   disc(black,x,.133,.138,.105,.046);
   disc(gray,x,.133,.165,.077,.014);
   disc(black,x,.133,.176,.061,.013);
   disc(blue,x,.133,.186,.042,.011);
   disc(cyan,x,.133,.194,.021,.008,true);
   disc(0xd2f8ff,x-.006,.139,.199,.008,.005,true);
   // Side canisters and ear covers have real cylindrical volume.
   const m=h('wheel',black,side*.156,.064,.016,.065,.104,.104);
   h('wheel',gray,side*.193,.064,.016,.014,.084,.084);
   h('wheel',navy,side*.204,.064,.016,.013,.060,.060);
   const filter=disc(navy,side*.095,.029,.145,.093,.047);
   filter.rotation.y=side*.32;
   disc(gray,side*.108,.029,.172,.063,.015);
   disc(black,side*.110,.029,.181,.043,.012);
   for(let j=0;j<3;j++)h('box',gray,side*.110,.011+j*.018,.189,.025,.004,.006);
   h('box',gray,side*.132,.175,-.031,.026,.085,.063);
 }
 // Sculpted central respirator, no exposed face or flat rectangular mask.
 const nose=h('gem',black,0,.066,.149,.096,.143,.108);nose.rotation.z=Math.PI/4;
 h('box',navy,0,.016,.178,.064,.094,.050);
 for(let j=0;j<4;j++)h('box',gray,0,-.011+j*.019,.208,.043,.005,.008);
 h('box',cyan,0,.083,.205,.018,.009,.008,true);
 h('box',black,-.096,.227,.078,.045,.030,.030);
 h('box',gray,-.096,.250,.076,.012,.042,.011);
 for(let j=0;j<3;j++)h('box',navy,.084,.221-j*.017,.112,.021,.008,.009);
 kit.batchParts(helmet,[dome,mask]);
 const p=(joint,shape,c,x,y,z,w,h,d,bright=false)=>kit.part(joint,shape,c,x*k,y*k,z*k,w*k,h*k,d*k,bright);
 // White technical coverall with asymmetric blue chest insignia,
 // zipper, pocket flaps and dark shoulder tabs.
 const panel=p(chest,'box',blue,-.106,.066,.126,.126,.205,.025);
 panel.rotation.y=-.24;panel.rotation.z=-.09;
 const badge=p(chest,'disc',pearl,-.105,.094,.151,.057,.014,.057);badge.rotation.x=Math.PI/2;badge.rotation.y=-.18;
 const inset=p(chest,'disc',blue,-.105,.094,.162,.035,.009,.035);inset.rotation.x=Math.PI/2;inset.rotation.y=-.18;
 p(chest,'box',pearl,-.105,.094,.171,.018,.006,.007);
 p(chest,'box',pearl,-.105,.094,.173,.006,.018,.007);
 p(chest,'box',gray,0,.064,.139,.018,.235,.016);
 for(const y of [-.017,.055,.132])p(chest,'box',navy,0,y,.151,.014,.014,.010);
 p(chest,'box',gray,.106,.052,.128,.102,.077,.020);
 p(chest,'box',navy,.106,.101,.132,.085,.018,.018);
 p(spine,'box',gray,0,.073,.125,.017,.233,.016);
 for(const side of ['left','right']){
   const joint=rig.joints.get(side+'Shoulder'),s=side==='left'?1:-1;
   p(joint,'box',navy,0,.020,0,.110,.023,.093);
   p(joint,'box',blue,s*.070,-.085,0,.018,.083,.067);
   p(joint,'box',gray,s*.083,-.085,0,.010,.022,.049);
   kit.batchParts(joint);
   const wrist=rig.joints.get(side+'Wrist');
   p(wrist,'box',blue,0,.022,0,.095,.038,.093);
   if(side==='left'){
     p(wrist,'box',navy,0,.011,.054,.087,.065,.032);
     p(wrist,'box',cyan,0,.011,.076,.064,.043,.011,true);
     p(wrist,'box',pearl,0,.011,.084,.035,.008,.006,true);
   }
   kit.batchParts(wrist);
 }
 p(hips,'box',black,-.167,.074,.072,.110,.138,.112);
 p(hips,'box',blue,-.167,.091,.135,.085,.083,.018);
 p(hips,'box',cyan,-.167,.098,.149,.058,.052,.012,true);
 p(hips,'box',gray,-.167,.034,.136,.075,.021,.017);
 for(const y of [.070,.035])p(hips,'box',navy,.159,y,.052,.083,.026,.10);
 for(const j of [chest,spine,hips])kit.batchParts(j);
}
export function addHarbootPeople(THREE,scene,lot,dcFloor,reducedMotion=()=>false){
 const kit=createEmergencyModels(THREE),actors=[];
 for(const spec of harbootPeopleSpecs(dcFloor)){
   const {root,rig}=createServicePerson(THREE,kit,scene,'harboot',spec.name,
     ['#d9dfe1','#e2e7e6','#dce1e3','#e1e5e4',spec.height]);
   const [x,z]=worldPoint(lot,spec.x,spec.z);
   root.position.set(x,spec.floor,z);root.rotation.y=lot.yaw+spec.yaw;
   uniform(THREE,kit,rig,spec.height);
   if(spec.seat)seatActor(rig,spec.height,spec.seat,true);
   if(spec.duty==='tablet'||spec.duty==='scan'){
     const wrist=rig.joints.get('leftWrist');
     const tablet=new THREE.Group();tablet.name='HARBOOT diagnostic tablet';wrist.add(tablet);
     kit.part(tablet,'box',navy,0,-.08,.058,.19,.24,.035);
     kit.part(tablet,'box',0x286c91,0,-.08,.082,.16,.21,.013,true);
     for(let j=0;j<4;j++)kit.part(tablet,'box',cyan,0,-.017-j*.041,.091,.105,.009,.008,true);
     kit.batchParts(tablet);
   }
   const joints=['leftShoulder','rightShoulder','leftElbow','rightElbow','head'].map(n=>rig.joints.get(n));
   actors.push({spec,root,joints,rest:joints.map(j=>j.rotation.clone()),gate:createAnimationDistanceGate()});
 }
 let time=0;
 function pose(a,t){
   const [ls,rs,le,re,head]=a.joints,s=Math.sin(t*2.4),c=Math.cos(t*1.6);
   a.joints.forEach((j,k)=>j.rotation.copy(a.rest[k]));
   switch(a.spec.duty){
    case 'type':
     ls.rotation.x=-1.04;rs.rotation.x=-1.08;le.rotation.x=-.72+.07*s;re.rotation.x=-.68+.08*c;head.rotation.x=.10+.035*s;break;
    case 'guard':
     ls.rotation.x=-.18;rs.rotation.x=-.16;le.rotation.x=-.33;re.rotation.x=-.28;head.rotation.y=.48*Math.sin(t*.55);break;
    case 'tablet':case 'scan':
     ls.rotation.x=-.62;le.rotation.x=-1.14;rs.rotation.x=-.78+.06*s;re.rotation.x=-.91+.10*c;head.rotation.x=.19+.04*s;head.rotation.y=.11*c;break;
    case 'repair':
     ls.rotation.x=-.55;le.rotation.x=-.78;rs.rotation.x=-1.05+.28*s;re.rotation.x=-.58+.19*c;head.rotation.x=.12+.09*c;break;
    case 'hologram':
     ls.rotation.x=-.74-.17*c;rs.rotation.x=-.81-.19*s;le.rotation.x=-.69;re.rotation.x=-.65+.15*c;head.rotation.y=.22*Math.sin(t*.63);break;
   }
 }
 function reset(){time=0;actors.forEach((a,j)=>{a.gate(0,null,null,true);pose(a,j*.77);});}
 reset();
 return {
  reset,
  update(dt,viewer){
   if(!Number.isFinite(dt)||dt<=0||reducedMotion?.())return;
   time+=dt;
   actors.forEach((a,j)=>{if(a.gate(dt,viewer,a.root.position))pose(a,time+j*.77);});
  },
  blocksGround(x,z,radius,feet=0){
   return actors.some(a=>!a.spec.seat&&Math.abs(feet-a.root.position.y)<.50&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<radius+.24);
  }
 };
}
