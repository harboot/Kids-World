import { createMilitaryHuman, mountHelmet } from './humanoid.js';
import { createAnimationDistanceGate } from '../../core/animation-distance.js';

export const robotMaintenanceSite=Object.freeze({x:-44,z:25,yaw:-.12,width:14.6,depth:11.2});
const steel=0x687d81,dark=0x283b42,armor=0xb3c0ba,blue=0x438caa,green=0x6d9d8a,yellow=0xe6b650;
export function buildRobotMaintenance(kit,moving,actors){
  const {group,box,part,solid,beam}=kit,{add}=moving;
  const {x,z,yaw,width,depth}=robotMaintenanceSite;
  const root=group('Robot Maintenance Station',x,0,z,yaw);
  const poses=[];
  kit.groundShadow(root,.55,-.55,width+2,depth+2.0);
  // Reuse the former maintenance building footprint. Open front and a clear
  // central aisle; only walls, equipment and technicians have collision.
  box(root,0x899995,0,.036,0,width-.18,.072,depth-.18);
  box(root,0x7d9d92,0,2.15,-5.45,width,4.3,.30);
  solid(root,0,-5.45,width,.30,4.3);
  for(const side of [-1,1]){
    box(root,0x78988c,side*7.15,2.15,-.15,.30,4.3,10.6);
    solid(root,side*7.15,-.15,.30,10.6,4.3);
    box(root,steel,side*6.8,2.15,5.35,.64,4.3,.52);
    solid(root,side*6.8,5.35,.64,.52,4.3);
    for(const zz of [-4.9,0,4.9])box(root,steel,side*6.92,2.15,zz,.22,4.3,.22);
  }
  box(root,0x425c64,0,4.48,0,width+.46,.26,depth+.40);
  box(root,green,0,4.76,0,width+.60,.30,depth+.54);
  box(root,steel,0,3.95,5.38,width-.55,.62,.36);
  kit.sign(root,'ROBOT MAINTENANCE',0,4.00,5.59,9.1,.63,{sub:'SERVICE & COMPONENTS'});
  for(const xx of [-4,0,4]){
    box(root,steel,xx,4.31,-.9,.25,.15,1.35);
    box(root,0xe4eddb,xx,4.21,-.9,.16,.045,1.15,[],'powered');
  }
  for(const xx of [-5.8,5.8])for(let zz=-4.5;zz<5;zz+=.70)
    box(root,yellow,xx,.080,zz,.10,.014,.38,[0,.45,0]);
  function robotHead(parent,x,y,z,tint=armor){
    part(parent,'mechArmor',tint,x,y,z,.52,.43,.49);
    box(parent,dark,x,y+.035,z+.24,.42,.16,.06);
    box(parent,blue,x-.12,y+.035,z+.278,.10,.062,.025,[],'powered');
    box(parent,blue,x+.12,y+.035,z+.278,.10,.062,.025,[],'powered');
  }
  function component(parent,type,x,y,z){
    if(type===0)robotHead(parent,x,y+.24,z);
    else if(type===1){
      part(parent,'drum',dark,x,y+.18,z,.22,.34,.22);
      part(parent,'drum',steel,x,y+.31,z,.25,.08,.25);
      part(parent,'drum',armor,x,y+.35,z,.11,.04,.11);
    }else if(type===2){
      part(parent,'mechArmor',armor,x,y+.21,z,.35,.42,.42);
      box(parent,dark,x,y+.21,z+.22,.22,.21,.06);
      box(parent,yellow,x,y+.29,z+.258,.11,.04,.02);
    }else if(type===3){
      part(parent,'drum',dark,x,y+.24,z,.24,.16,.24,[0,0,Math.PI/2]);
      part(parent,'drum',steel,x+.09,y+.24,z,.13,.07,.13,[0,0,Math.PI/2]);
      part(parent,'drum',dark,x+.14,y+.24,z,.045,.08,.045,[0,0,Math.PI/2]);
    }else{
      box(parent,green,x,y+.10,z,.34,.20,.35);
      for(const side of [-1,1])box(parent,steel,x+side*.09,y+.218,z,.045,.035,.22);
      box(parent,yellow,x,y+.24,z+.1,.07,.035,.06);
    }
  }
  // Five shelves of clearly differentiated replacement parts and electronics.
  for(const side of [-1,1]){
    const rack=group('Robot component storage rack',side*6.1,0,-1.85,0,root);
    for(const zz of [-2.25,2.25])for(const xx of [-.48,.48])
      box(rack,steel,xx,1.27,zz,.085,2.54,.085);
    for(let level=0;level<3;level++){
      const yy=.40+level*.89;
      box(rack,dark,0,yy,0,1.08,.10,4.65);
      for(let i=0;i<5;i++)component(rack,(i+level+(side>0?2:0))%5,0,yy+.06,-1.83+i*.90);
    }
    solid(rack,0,0,1.10,4.65,2.6);
  }
  function bench(xx){
    const table=group('Robot assembly workbench',xx,0,-3.15,0,root);
    for(const sx of [-1,1])for(const sz of [-1,1])box(table,steel,sx*1.20,.48,sz*.63,.12,.96,.12);
    box(table,dark,0,.96,0,2.68,.14,1.52);
    box(table,steel,0,.27,0,2.45,.08,1.23);
    solid(table,0,0,2.68,1.52,1.05);
    return table;
  }
  for(const [i,xx] of [-3.05,3.05].entries()){
    const table=bench(xx);
    const bot=group('Robot under repair '+(i+1),0,1.035,.04,Math.PI,table);
    part(bot,'mechArmor',armor,0,.36,0,.74,.60,.59);
    box(bot,dark,0,.39,.31,.51,.37,.045);
    for(let j=0;j<3;j++){
      box(bot,j%2?yellow:blue,-.15+j*.15,.42,.34,.08,.15,.028,[],'powered');
      beam(bot,0x986046,[-.19,.24,.34],[-.10+j*.12,.52,.36],.025);
    }
    part(bot,'drum',steel,0,.72,0,.17,.19,.17);
    robotHead(bot,0,.99,0);
    for(const side of [-1,1]){
      part(bot,'drum',dark,side*.39,.47,0,.14,.15,.14,[0,0,Math.PI/2]);
      if(side===-1||i===1){
        box(bot,armor,side*.49,.29,0,.16,.33,.22);
        part(bot,'cap',steel,side*.49,.09,0,.11,.10,.12);
      }
    }
    box(bot,dark,0,.07,0,.57,.13,.61);
    for(const sx of [-1,1])component(table,(i+sx+5)%5,sx*.92,1.035,-.10);
    for(const sx of [-1,1])box(table,yellow,sx*.89,1.07,.50,.25,.04,.07,[0,sx*.35,0]);
    const tech=group('Robot repair soldier '+(i+1),xx,.075,-1.91,Math.PI,root);
    const rig=createMilitaryHuman(kit,moving,tech,{
      id:'robot-repair-'+i,body:{preset:'normal',height:1.68},skin:{color:i?'#ae7956':'#d3a173'},
      face:{preset:'oval',expression:'neutral'},hair:{style:'buzz_cut',color:'#302b29'},
      clothing:{top:{style:'long_sleeve_shirt',color:'#679ba1'},bottom:{style:'trousers',color:'#43657a'},footwear:{style:'boots',color:'#26333d'}}
    },{
      dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
      joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
    });
    const joint=id=>rig.joints.get(id);
    mountHelmet(kit,moving,joint('head'),yellow,'crew',.92);
    const elbow=joint('rightElbow'),hand=joint('rightWrist')??joint('rightHand')??elbow;
    const tool=group('Robot repair spanner',0,hand===elbow?-.32:-.075,0,0,hand);
    add(tool,'box',steel,0,0,.08,.045,.045,.21);
    for(const side of [-1,1])add(tool,'box',armor,side*.05,0,.19,.035,.05,.09,[0,side*.2,0]);
    actors?.add(tech,.38,1.75);
    const shouldPose=createAnimationDistanceGate(),world=new kit.THREE.Vector3();
    tech.getWorldPosition(world);
    const update=(time,dt,viewer)=>{
      if(!shouldPose(dt,viewer,world))return;
      const phase=time*2.2+i*1.65;
      joint('head').rotation.set(.24+Math.sin(phase*.5)*.05,Math.sin(phase*.7)*.10,0);
      joint('chest').rotation.x=.10;
      joint('rightShoulder').rotation.set(-1.05+Math.sin(phase)*.12,0,-.08);
      elbow.rotation.x=-.75+Math.cos(phase)*.20;
      joint('leftShoulder').rotation.set(-.88,0,.12);
      joint('leftElbow').rotation.x=-.85+Math.sin(phase*.6)*.08;
      tool.rotation.y=Math.sin(phase)*.24;
    };
    poses.push(update);
  }
  // Extra disassembled service robot on a trolley, spare armor plates and
  // a diagnostic console, all kept against the back wall.
  const trolley=group('Disassembled robot trolley',0,0,-4.48,0,root);
  box(trolley,steel,0,.32,0,1.55,.13,.72);
  for(const xx of [-.6,.6])for(const zz of [-.27,.27])part(trolley,'drum',dark,xx,.13,zz,.12,.10,.12,[0,0,Math.PI/2]);
  for(let i=0;i<4;i++)component(trolley,i,-.56+i*.37,.39,0);
  solid(trolley,0,0,1.55,.72,.85);
  const console=group('Robot diagnostics console',0,0,-3.45,0,root);
  box(console,dark,0,.58,0,.95,1.16,.55);
  box(console,steel,0,1.24,0,1.02,.40,.26,[.22,0,0]);
  box(console,blue,0,1.25,.155,.81,.24,.025,[.22,0,0],'powered');
  for(const xx of [-.24,0,.24])box(console,yellow,xx,1.04,.21,.08,.035,.06,[],'powered');
  solid(console,0,0,1.02,.59,1.46);
  function update(time,dt=0,viewer){for(const pose of poses)pose(time,dt,viewer);}
  update(0);
  return {update};
}
