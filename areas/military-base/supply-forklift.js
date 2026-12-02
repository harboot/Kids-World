import { selectPatrolSegment } from './ambient-patrols.js';
import { createMilitaryHuman, mountHelmet } from './humanoid.js';
import { playerBlocksMotion } from './actor-barriers.js';

// An electric forklift shuttles a strapped lumber pallet between two staging
// points. The pallet stays on the ground while the empty vehicle backs away.
export function buildSupplyForklift(kit,moving,actors,playerRadius){
  const {group}=kit,{add}=moving;
  const candidates=[[[39,16.9],[51,16.9]],[[39,18.3],[51,18.3]],[[39,20],[51,20]]];
  let segment=null;
  for(const route of candidates){
    const found=selectPatrolSegment(kit.obstacles,...route,1.95);
    if(found&&Math.hypot(found[1][0]-found[0][0],found[1][1]-found[0][1])>=6){segment=found;break;}
  }
  if(!segment)return {update(){},reset(){}};
  const [[ax,az],[bx,bz]]=segment, length=Math.hypot(bx-ax,bz-az);
  const ux=(bx-ax)/length,uz=(bz-az)/length,yaw=Math.atan2(ux,uz);
  // Leave room at the western end for the reverse manoeuvre.
  const a=1.0,b=length-1.9;
  const root=group('Supply Depot forklift',ax+ux*a,.055,az+uz*a,yaw);
  const dark=0x28353a,steel=0x6d8186,yellow=0xd6a447,black=0x263039;
  const mast=group('Forklift lifting carriage',0,0,.78,0,root);
  const pallet=group('Supply Depot lumber pallet',0,0,0,yaw);
  const wheels=[];
  add(root,'box',dark,0,.39,0,1.09,.30,1.73);
  add(root,'box',yellow,0,.69,-.51,1.12,.60,.80);
  add(root,'box',yellow,0,.62,.28,1.08,.33,.76);
  add(root,'box',dark,0,.86,-.32,.58,.10,.48);
  add(root,'box',dark,0,1.04,-.56,.59,.40,.10);
  add(root,'box',steel,0,1.04,.45,.45,.31,.24);
  for(const side of [-1,1]){
    for(const zz of [-.70,.57]){
      const wheel=group('Forklift rolling wheel',side*.58,.30,zz,0,root);
      add(wheel,'drum',black,0,0,0,.30,.22,.30,[0,0,Math.PI/2]);
      add(wheel,'drum',steel,side*.12,0,0,.14,.05,.14,[0,0,Math.PI/2]);
      add(wheel,'box',dark,side*.15,0,0,.04,.20,.045);
      wheels.push(wheel);
    }
    for(const zz of [-.71,.60])add(root,'box',steel,side*.50,1.51,zz,.085,1.48,.085);
    add(root,'box',dark,side*.38,1.16,.77,.11,2.20,.16);
    add(root,'box',steel,side*.24,1.13,.79,.075,2.13,.10);
    add(mast,'box',steel,side*.27,.16,.04,.10,.35,.13);
    add(mast,'box',steel,side*.27,.055,.49,.105,.075,.91);
    add(root,'box',0xffe8ad,side*.38,.82,.74,.17,.13,.055,[],true);
    add(root,'box',0xff554b,side*.38,.72,-.93,.16,.12,.055,[],true);
  }
  add(root,'box',steel,0,2.27,-.04,1.12,.095,1.45);
  add(root,'drum',dark,0,2.35,-.40,.10,.06,.10);
  add(root,'cap',0xffb747,0,2.43,-.40,.11,.10,.11,[],true);
  add(mast,'box',dark,0,.28,.04,.76,.12,.13);
  add(root,'drum',dark,0,1.22,.29,.20,.055,.20,[.40,0,0]);
  moving.groundShadow(root,0,0,1.65,2.23,.004);
  // Same humanoid builder and helmet shell as the logistics crew.
  const driver=group('Forklift seated driver',0,.44,-.28,0,root);
  const rig=createMilitaryHuman(kit,moving,driver,{
    id:'military-forklift-driver',body:{preset:'normal',height:1.68},
    skin:{color:'#c89270'},face:{preset:'oval',expression:'neutral'},
    hair:{style:'buzz_cut',color:'#302b29'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#679ba1'},bottom:{style:'trousers',color:'#43657a'},footwear:{style:'boots',color:'#26333d'}}
  },{
    dimensions:{upperArmLength:.25,forearmLength:.30,thighLength:.335,shinLength:.334},
    joints:{hips:{position:[0,.79,0]},spine:{position:[0,.14,0]},chest:{position:[0,.17,0]},neck:{position:[0,.238,0]},head:{position:[0,.092,.014]},leftHip:{position:[.109,-.023,0]},rightHip:{position:[-.109,-.023,0]},leftShoulder:{position:[.245,.13,0]},rightShoulder:{position:[-.245,.13,0]}}
  });
  const joint=id=>rig.joints.get(id);
  joint('hips').position.y=.48;
  for(const side of ['left','right']){
    joint(side+'Hip').rotation.x=-Math.PI/2;
    joint(side+'Knee').rotation.x=Math.PI/2;
    joint(side+'Shoulder').rotation.x=-.82;
    joint(side+'Elbow').rotation.x=-.55;
  }
  mountHelmet(kit,moving,joint('head'),0xf1bc58,'crew',.92);
  // Pallet slats, stacked timber planks and two retaining straps.
  for(const xx of [-.36,0,.36])add(pallet,'box',0x735237,xx,.045,0,.14,.09,1.02);
  for(const zz of [-.40,0,.40])add(pallet,'box',0xa67548,0,.115,zz,.98,.07,.17);
  for(let layer=0;layer<3;layer++)for(const xx of [-.29,0,.29]){
    add(pallet,'box',layer%2?0xc38e55:0xd4a266,xx,.22+layer*.15,0,.265,.14,1.06);
    add(pallet,'box',0x8f603d,xx,.22+layer*.15,.534,.23,.10,.015);
  }
  for(const zz of [-.31,.31]){
    add(pallet,'box',dark,0,.61,zz,.90,.022,.055);
    for(const xx of [-.455,.455])add(pallet,'box',dark,xx,.38,zz,.026,.45,.055);
  }
  actors?.add(root,1.03,2.3);
  actors?.add(pallet,.68,.64);
  const smooth=t=>t*t*(3-2*t);
  const travel=Math.max(4,(b-a)/.95);
  const phases=[
    [1.3,a,a,0,.48,true],[travel,a,b,.48,.48,true],[1.3,b,b,.48,0,true],
    [1.4,b,b-.85,0,0,false,b],[.7,b-.85,b-.85,0,0,false,b],[1.4,b-.85,b,0,0,false,b],
    [1.3,b,b,0,.48,true],[travel,b,a,.48,.48,true],[1.3,a,a,.48,0,true],
    [1.4,a,a-.85,0,0,false,a],[.7,a-.85,a-.85,0,0,false,a],[1.4,a-.85,a,0,0,false,a],
  ];
  const total=phases.reduce((s,p)=>s+p[0],0);
  function sample(t){
    let elapsed=t%total;
    for(const [duration,start,end,h0,h1,carrying,station] of phases){
      if(elapsed<duration){const u=smooth(elapsed/duration),distance=start+(end-start)*u;
        return {distance,lift:h0+(h1-h0)*u,cargo:carrying?distance:station};}
      elapsed-=duration;
    }
    return {distance:a,lift:0,cargo:a};
  }
  let clock=0,roll=0;
  const at=(distance,offset=0)=>[ax+ux*(distance+offset),az+uz*(distance+offset)];
  function pose(s){
    const [x,z]=at(s.distance),[px,pz]=at(s.cargo,1.32);
    root.position.set(x,.055,z);
    mast.position.y=s.lift;
    pallet.position.set(px,.055+s.lift,pz);
    for(const wheel of wheels)wheel.rotation.x=roll;
    joint('head').rotation.y=Math.sin(clock*.8)*.07;
  }
  function reset(){clock=roll=0;pose(sample(0));}
  reset();
  return {reset,update(dt,player){
    const next=sample(clock+dt),old=sample(clock);
    const [x,z]=at(next.distance),[px,pz]=at(next.cargo,1.32);
    if(playerBlocksMotion(player,root.position.x,root.position.z,x,z,1.16,.055,2.3,playerRadius)||
      playerBlocksMotion(player,pallet.position.x,pallet.position.z,px,pz,.78,.055,.65+Math.max(old.lift,next.lift),playerRadius))return;
    clock+=dt;roll+=(next.distance-old.distance)/.30;pose(next);
  }};
}
