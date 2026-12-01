import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { createHumanoidCharacter } from '../../core/humanoid/character-builder.js';
import { createNpcWalk } from '../../core/humanoid/walk.js';
import { planVillageStroll, sampleVillageStroll } from './villager-routes.js';

const hex=color=>'#'+color.toString(16).padStart(6,'0');

// The placement group follows the terrain; the canonical rig owns all
// articulated body geometry. Props are local to Arendelle and batched by joint.
export function buildVillager(kit, site, ground, {
  name, yaw=0, coat, apron, hair, cap, basket=false, role='vendor',
  skin=0xd49771, height=1.66, preset='normal', face='oval', hairstyle='short',
  facialHair='none', route=null, parent, seatHeight, audienceReaction
}) {
  const {group,box,part}=kit;
  const person=group(name,site.x,ground(site.x,site.z),site.z,yaw,parent);
  const rig=createHumanoidCharacter({
    id:'village-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    body:{preset,height,headSize:1.15,handPose:basket?'grip':'relaxed'},
    skin:{color:hex(skin)},face:{preset:face,expression:'smile',facialHair},
    hair:{style:hairstyle,color:hex(hair)},
    clothing:{top:{style:'long_sleeve_shirt',color:hex(coat),trimColor:hex(coat)},
      bottom:{style:'trousers',color:'#4e4f52'},footwear:{style:'boots',color:'#51423a',trimColor:'#51423a'}}
  });
  person.add(rig.root);
  person.userData.villageHumanoid=true;
  if (seatHeight === undefined) person.userData.villageColliderHeight = height;
  person.userData.strollLength=route?.length??0;
  rig.root.userData.humanoidRigVersion=rig.spec.version;
  for(const [id,joint] of rig.joints)joint.userData.humanoidJointId=id;
  const head=rig.joints.get('head'),chest=rig.joints.get('chest'),spine=rig.joints.get('spine');
  const hips=rig.joints.get('hips'),wrist=rig.joints.get('leftWrist');
  const size=height/1.82;
  // Only working residents wear aprons. Thin fabric is fitted to the
  // canonical torso, split at the waist so it follows the articulated rig.
  if(role==='vendor'){
    const chestFit=rig.config.body.chestDepth*size;
    const waistWidth=rig.config.body.waistWidth*size;
    const bib=group('Village apron bib',0,0,0,0,chest);
    box(bib,apron,0,.018*size,.133*chestFit,.24*size,.18*size,.018,{batch:bib});
    const skirt=group('Village apron skirt',0,0,0,0,spine);
    box(skirt,apron,0,.024*size,.122*chestFit,.29*waistWidth,.17*size,.018,{batch:skirt});
    const hem=group('Village apron hem',0,0,0,0,hips);
    box(hem,apron,0,-.025*size,.116*chestFit,.29*size,.22*size,.021,{batch:hem});
  }
  if(cap!==undefined){
    // The crown of shared hair is near .25–.27 m in head coordinates.
    // Use a head-local rim (not an additional absolute head-height offset).
    const h=size*rig.config.body.headSize;
    const hat=group('Village fitted cap',0,0,0,0,head);
    part(hat,'drum',cap,0,.202*h,-.003*h,.134*h,.042*h,.118*h,{batch:hat});
    part(hat,'rock',cap,0,.251*h,-.009*h,.125*h,.076*h,.111*h,{batch:hat});
  }
  let carried=null;
  if(basket){
    carried=group('Village shopping basket',0,-.052,.018,0,wrist);
    const batch={batch:carried};
    // Torus lies in the vertical XY plane; its top meets the grip.
    part(carried,'ring',0x704935,0,-.115,0,.119,.119,.12,batch);
    part(carried,'bowl',0xaa774b,0,-.23,0,.148,.17,.121,batch);
    part(carried,'rock',0xde9d48,.035,-.165,.021,.048,.054,.045,batch);
    part(carried,'rock',0x9a5640,-.04,-.17,-.015,.047,.045,.047,batch);
  }
  if (seatHeight !== undefined) {
    rig.root.position.y = seatHeight + 0.06 - hips.position.y;
    for (const side of ['left', 'right']) {
      rig.joints.get(side + 'Hip').rotation.x = -Math.PI / 2;
      rig.joints.get(side + 'Knee').rotation.x = 1.54;
      rig.joints.get(side + 'Shoulder').rotation.x = -0.24;
      rig.joints.get(side + 'Elbow').rotation.x = -0.60;
    }
    return (elapsed, still) => {
      head.rotation.y = still ? 0 : 0.17 * Math.sin(elapsed * 1.15);
    };
  }
  const gait=createNpcWalk(rig,{strideScale:.9,armSwing:.84,torsoSway:.65});
  const arms=['right','left'].map(side=>({shoulder:rig.joints.get(side+'Shoulder'),elbow:rig.joints.get(side+'Elbow')}));
  const original=person.position.clone(),sample={};
  let distance=0;
  const shouldPose=createAnimationDistanceGate();
  let pendingDistance=0,pendingDt=0;
  function pose(elapsed,still,dt=0,player,reset=false){
    if(reset){pendingDistance=pendingDt=0;distance=0;person.position.copy(original);person.rotation.set(0,yaw,0);gait.reset();}
    let traveled=0;
    if(route&&!still&&!reset&&dt>0){
      const next=distance+route.speed*Math.min(dt,.1);
      sampleVillageStroll(route,next,sample);
      const x=site.x+sample.x,z=site.z+sample.z;
      // Stop before an NPC's walking collision reaches the player.
      if(!player||Math.abs(player.y-ground(x,z))>2.8||Math.hypot(player.x-x,player.z-z)>.95){
        traveled=Math.hypot(x-person.position.x,z-person.position.z);
        person.position.set(x,ground(x,z),z);
        const delta=Math.atan2(Math.sin(sample.yaw-person.rotation.y),Math.cos(sample.yaw-person.rotation.y));
        person.rotation.y+=delta*Math.min(1,dt*6);
        distance=next;
      }
    }
    // Route and collision avoidance continue every frame; only rig poses are gated.
    pendingDistance+=traveled;
    pendingDt+=Math.max(0,dt);
    if(!shouldPose(dt,player,person.position,still||reset||Boolean(audienceReaction)))return;
    const {weight}=gait.update(pendingDistance,pendingDt,{still:still||reset});
    pendingDistance=pendingDt=0;
    const t=still||reset?0:elapsed;
    if(!route)person.rotation.y=yaw+(still||reset?0:Math.sin(t*.85)*.13);
    head.rotation.set(still||reset?0:.035*Math.sin(t*1.1),still||reset?0:.11*Math.sin(t*.85),0);
    if(!still&&!reset){
      chest.rotation.x+=(1-weight)*.018*Math.sin(t*1.8);
      // Shopkeepers stay at their posts with a restrained greeting gesture.
      if(role==='vendor'){
        const gesture=.5+.5*Math.sin(t*1.25);
        arms[0].shoulder.rotation.x=-.14-.17*gesture;
        arms[0].elbow.rotation.x=-.24-.32*gesture;
      }
    }
    if (audienceReaction) {
      const reaction = audienceReaction();
      const clap = still ? 0.85 : 0.52 + Math.sin(t * 17) * 0.46;
      for (const { shoulder, elbow } of arms) {
        const side = Math.sign(shoulder.position.x);
        shoulder.rotation.x = -0.66 * reaction;
        shoulder.rotation.z = -side * (0.22 + clap * 0.23) * reaction;
        elbow.rotation.x = -0.92 * reaction;
        elbow.rotation.z = -side * clap * 0.22 * reaction;
      }
    }
    if(carried){
      arms[1].shoulder.rotation.x=-.09;
      arms[1].elbow.rotation.x=-.15;
      // Counter the arm pose so the basket remains upright, not swung into
      // the leg. The attachment point remains the actual wrist.
      person.updateWorldMatrix(true,false);
      wrist.updateWorldMatrix(true,false);
      wrist.getWorldQuaternion(carried.quaternion).invert();
      person.getWorldQuaternion(basketOrientation);
      carried.quaternion.multiply(basketOrientation);
    }
  }
  // Reuse this quaternion for the carried prop; no per-frame allocations.
  const basketOrientation=person.quaternion.clone();
  pose(0,true,0,undefined,true);
  return pose;
}

export function buildBystanders(kit,ground,{obstacles=[],blocksGround=()=>false}={}){
  const residents=[
    [-5.0,9.5,.62,0x936252,0xd0b67f,0x62423a,0xd49771,'normal','oval','short',1.67,Math.PI/2],
    [5.25,-3.12,-.78,0x547987,0xe0b383,0x80503d,0xe1b58e,'slim','round','bun',1.58,Math.PI/2],
    [10.92,8.98,Math.PI*.8,0xab8251,0x857451,0x4d3c37,0xb98160,'heavy','square','buzz_cut',1.72,Math.PI/2],
    [21.15,12.16,.90,0x688358,0xd9ae7f,0x8b5d40,0xc38f71,'normal','oval','ponytail',1.64,0],
    [-28.56,-7.82,1.18,0x865570,0xd9ac7e,0x533835,0xe4b18c,'slim','oval','side_parted',1.70,0],
  ].map(([x,z,yaw,coat,apron,hair,skin,preset,face,hairstyle,height,heading],i)=>({
    x,z,yaw,coat,apron,hair,skin,preset,face,hairstyle,height,heading,
    name:'Village resident '+(i+1),role:'resident',facialHair:i===2?'mustache':'none'
  }));
  const sites=[...residents,
    {x:3.85,z:8.78,name:'Village baker',yaw:2.35,coat:0xa34843,apron:0xe6cfa0,hair:0x674637,cap:0xe4d6ad,face:'round',preset:'heavy',hairstyle:'buzz_cut'},
    {x:17.62,z:8.80,name:'Fruit vendor',yaw:-2.27,coat:0x418078,apron:0xddad68,hair:0x493632,cap:0x865847,skin:0xb98160,face:'square',hairstyle:'buzz_cut'},
    {x:12.07,z:7.85,name:'Market shopper',yaw:.46,coat:0x72669a,apron:0xbaa37a,hair:0x674735,basket:true,role:'resident',heading:Math.PI/2,skin:0xe4b18c,face:'round',hairstyle:'bun',height:1.58},
  ];
  const poses=sites.map((site,i)=>{
    const route=site.role==='resident'?planVillageStroll(site,ground,blocksGround,obstacles,sites):null;
    return buildVillager(kit,site,ground,{...site,route});
  });
  return (elapsed,still,dt=0,player,reset=false)=>poses.forEach((pose,i)=>pose(elapsed+i*.81,still,dt,player,reset));
}
