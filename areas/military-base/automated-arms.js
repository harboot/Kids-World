// Shared industrial robot rig. Fixed-length articulated links use analytic
// two-bone inverse kinematics; moving geometry shares the existing batches.
const yellow=0xe1ad49,dark=0x293e47,steel=0x80979a,light=0xb6c7bd,cyan=0x72e5ff;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function buildArm(kit,moving,parent,name,origin,[a,b],r,tool){
  const {THREE,group}=kit,{add}=moving;
  const root=group(name,...origin,0,parent);
  const turn=group('Robotic arm rotating base',0,0,0,0,root);
  add(turn,'drum',dark,0,-r*.65,0,r*1.55,r*1.30,r*1.55);
  add(turn,'drum',steel,0,-r*.1,0,r*1.3,r*.27,r*1.3);
  add(turn,'box',yellow,0,0,0,r*1.65,r*1.12,r*1.65);
  const upper=group('Robotic upper link',0,0,0,0,root);
  const lower=group('Robotic forearm link',0,0,0,0,root);
  for(const [link,len] of [[upper,a],[lower,b]]){
    add(link,'mechArmor',yellow,0,len*.5,0,r*1.45,len*.80,r*1.32);
    add(link,'box',dark,0,len*.48,r*.65,r*.52,len*.55,r*.21);
    for(const s of [-1,1]){
      add(link,'drum',steel,s*r*.56,len*.48,-r*.44,r*.14,len*.63,r*.14);
      add(link,'drum',light,s*r*.56,len*.18,-r*.44,r*.19,len*.29,r*.19);
    }
    add(link,'drum',dark,0,0,0,r*.70,r*1.65,r*.70,[0,0,Math.PI/2]);
    for(const s of [-1,1])add(link,'drum',steel,s*r*.86,0,0,r*.48,r*.13,r*.48,[0,0,Math.PI/2]);
  }
  const wrist=group('Robotic wrist',0,0,0,0,root);
  add(wrist,'drum',dark,0,0,0,r*.58,r*.82,r*.58);
  add(wrist,'drum',steel,0,-r*.46,0,r*.48,r*.18,r*.48);
  const indicator=group('Robotic arm active indicator',0,0,0,0,upper);
  add(indicator,'box',cyan,0,a*.55,r*.80,r*.25,a*.34,r*.07,[],true);
  const fingers=[];
  if(tool==='gripper'){
    add(wrist,'box',dark,0,-.13,0,.30,.12,.19);
    for(const s of [-1,1]){
      const finger=group('Mechanical gripper jaw',s*.15,-.18,0,0,wrist);
      add(finger,'box',steel,0,-.07,0,.065,.20,.11);
      add(finger,'box',dark,-s*.036,-.155,0,.115,.045,.12);
      fingers.push({s,finger});
    }
  }else{
    add(wrist,'drum',steel,0,-r*.87,0,r*.32,r*.69,r*.32);
    add(wrist,'cone',light,0,-r*1.35,0,r*.26,r*.39,r*.26,[0,0,Math.PI]);
    add(wrist,'drum',dark,0,-r*1.65,0,r*.12,r*.28,r*.12);
  }
  const tip=group('Robotic tool tip',0,tool==='gripper'?-.35:-r*1.83,0,0,wrist);
  const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(),pole=new THREE.Vector3(),elbow=new THREE.Vector3(),end=new THREE.Vector3(),direction=new THREE.Vector3();
  function pose(x,y,z,jaw=0,powered=false){
    axis.set(x,y,z);
    const d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.001,axis.length()));
    axis.normalize();end.copy(axis).multiplyScalar(d);
    pole.set(0,1,0).addScaledVector(axis,-axis.y);
    if(pole.lengthSq()<.00001)pole.set(0,0,-1);
    pole.normalize();
    const along=(a*a+d*d-b*b)/(2*d);
    elbow.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    upper.quaternion.setFromUnitVectors(up,direction.copy(elbow).normalize());
    lower.position.copy(elbow);
    lower.quaternion.setFromUnitVectors(up,direction.subVectors(end,elbow).normalize());
    wrist.position.copy(end);wrist.rotation.set(tool==='gripper'?0:-Math.PI/2,0,0);
    turn.rotation.y=Math.atan2(x,z);
    for(const {s,finger} of fingers)finger.position.x=s*(.145+.055*jaw);
    indicator.scale.setScalar(powered?1:0);root.userData.active=powered;
  }
  return {root,tip,pose};
}
export function buildAutomatedArms(kit,moving,generator){
  const {THREE,scene,group,box,part,solid,beam}=kit,{add}=moving;
  const workshop=scene.getObjectByName('Robot Maintenance Station');
  // Front-left bay, separate from the technicians and central aisle.
  const cell=group('Automated robot assembly cell',-3.6,0,2.7,0,workshop);
  for(const x of [-1.41,1.41])for(const z of [-.99,.99])box(cell,dark,x,.44,z,.15,.88,.15);
  box(cell,steel,0,.94,0,3.12,.17,2.36);
  box(cell,dark,0,.31,0,2.96,.10,2.22);
  solid(cell,0,0,3.12,2.36,1.06);
  for(const x of [-1.35,1.35]){
    box(cell,yellow,x,1.039,0,.065,.012,2.12);
    for(let k=0;k<5;k++)box(cell,dark,x,1.048,-.8+k*.4,.075,.012,.13);
  }
  for(const x of [-.86,.86]){
    box(cell,dark,x,1.06,.48,.58,.06,.50);
    box(cell,steel,x,1.10,.48,.43,.04,.36);
    for(const dx of [-.23,.23])box(cell,yellow,x+dx,1.12,.48,.045,.055,.43);
  }
  part(cell,'octagon',dark,0,1.12,-.53,.39,.18,.39);
  const arm=buildArm(kit,moving,cell,'Assembly robotic arm',[0,1.43,-.53],[.92,.91],.19,'gripper');
  const component=group('Robot assembly component',-.86,1.23,.48,0,cell);
  add(component,'mechArmor',light,0,0,0,.27,.23,.28);
  add(component,'box',dark,0,0,.147,.18,.14,.034);
  add(component,'box',cyan,0,.02,.169,.08,.045,.016,[],true);
  for(const s of [-1,1])add(component,'drum',steel,s*.15,0,0,.065,.05,.065,[0,0,Math.PI/2]);
  const control=group('Assembly controller',-1.30,1.14,-.75,0,cell);
  box(control,dark,0,.10,0,.29,.20,.34);
  box(control,steel,0,.22,0,.30,.055,.35,[.19,0,0]);
  const status=group('Assembly cell status',0,.255,.08,0,control);
  add(status,'box',cyan,0,0,0,.16,.023,.075,[],true);
  const payload=new THREE.Vector3();
  function assemblyPose(t,powered){
    // Six seconds per transfer, then return the same component.
    const half=Math.floor(t/6),u=t%6,s=half%2?-1:1,from=-.86*s,to=.86*s;
    const low=.15,high=.72;
    let x=from,y=high,z=1.01,jaw=1,held=false,px=from;
    if(u<.75)y=high+(low-high)*smooth(u/.75);
    else if(u<1.15){y=low;jaw=1-smooth((u-.75)/.40);}
    else if(u<2.0){y=low+(high-low)*smooth((u-1.15)/.85);jaw=0;held=true;}
    else if(u<3.5){x=from+(to-from)*smooth((u-2.0)/1.50);jaw=0;held=true;}
    else if(u<4.35){x=to;y=high+(low-high)*smooth((u-3.5)/.85);jaw=0;held=true;}
    else if(u<4.75){x=to;y=low;jaw=smooth((u-4.35)/.40);px=to;}
    else{x=to;y=low+(high-low)*smooth((u-4.75)/1.25);px=to;}
    if(!powered){x=from;y=high;jaw=1;held=false;px=from;}
    arm.pose(x,y,z,jaw,powered);
    if(held){arm.tip.getWorldPosition(payload);cell.worldToLocal(payload);component.position.copy(payload);}
    else component.position.set(px,1.23,.48);
    arm.root.userData.holdingComponent=held;status.scale.setScalar(powered?1:0);
  }
  const hangar=scene.getObjectByName('Robot Hangar'),big=[];
  for(const side of [-1,1]){
    const mount=group('Titan robotic service mount',side*9.55,20.6,-5.55,0,hangar);
    beam(hangar,dark,[side*11.05,20.6,-5.95],[side*9.55,20.6,-5.55],.58);
    beam(hangar,steel,[side*11.05,18.6,-5.95],[side*9.55,20.6,-5.55],.32);
    box(mount,steel,0,-.60,0,1.62,.29,1.42);
    const robot=buildArm(kit,moving,mount,side<0?'Titan left service robotic arm':'Titan right service robotic arm',[0,0,0],[2.85,2.75],.47,'welder');
    const flare=group('Titan robotic welding flash',0,-.035,0,0,robot.tip);
    add(flare,'cap',0xcfffff,0,0,0,.12,.16,.12,[],true);
    add(flare,'rotorRing',cyan,0,-.03,0,.22,.10,.22,[],true);
    const sparks=group('Titan robotic welding sparks',0,0,0,0,robot.tip);
    const streaks=[];
    for(let k=0;k<10;k++){
      const spark=group('Welding streak',0,0,0,0,sparks);
      add(spark,'box',k%3?0xffc267:0xfff1c0,0,0,0,.028,.20,.028,[],true);
      streaks.push(spark);
    }
    big.push({robot,flare,sparks,streaks,side});
  }
  function titanPose(t,powered,reduced){
    for(const {robot,flare,sparks,streaks,side} of big){
      const u=(t+(side>0?3.2:0))%9;
      const approach=u<1.7?smooth(u/1.7):u<6.5?1:1-smooth((u-6.5)/2.5);
      const travel=smooth((u-1.7)/4.8),a=powered?approach:0;
      // Rear shoulder seam; keep the entire motion above the 15-unit deck.
      robot.pose(-side*(2.15+1.35*a),.45-(.25+1.35*travel)*a,1.35+1.05*a,0,powered);
      const working=powered&&!reduced&&u>=1.7&&u<6.5;
      flare.scale.setScalar(working&&Math.sin(t*19+side)>-.35?1:0);
      sparks.scale.setScalar(working?1:0);
      for(const [k,spark] of streaks.entries()){
        const age=(t*2.7+k*.17)%1,angle=k*2.39996;
        spark.position.set(Math.cos(angle)*age*.58,Math.sin(angle)*age*.58,-.22*age);
        spark.rotation.z=angle+Math.PI/2;spark.scale.setScalar((1-age)*.9);
      }
    }
  }
  const centers=[cell.getWorldPosition(new THREE.Vector3()),hangar.getWorldPosition(new THREE.Vector3())];
  let previousPower=null,previousReduced=null,lastTick=[-1,-1],clock=0;
  function update(dt=0,viewer,reduced=false,reset=false){
    const powered=Boolean(generator.powered);
    if(reset||!powered)clock=0;else if(!reduced)clock+=Math.max(0,dt);
    const changed=previousPower!==powered||previousReduced!==reduced||reset;
    previousPower=powered;previousReduced=reduced;
    for(let i=0;i<2;i++){
      const distance=viewer?Math.hypot(viewer.x-centers[i].x,viewer.z-centers[i].z):0;
      const tick=Math.floor(clock*24),stride=distance<48?1:6,bucket=Math.floor(tick/stride);
      if(!changed&&bucket===lastTick[i])continue;
      lastTick[i]=bucket;
      if(i===0)assemblyPose(clock,powered);else titanPose(clock,powered,reduced);
    }
  }
  update(0);return {update};
}
