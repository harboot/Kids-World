import { playerBlocksMotion } from './actor-barriers.js';
import { sampleDockingFlight } from './drone-docking.js';

// Ambient actors only: no mission hooks or controls.
// All geometry uses the existing animated instance batches.
export function clearPatrolSegment(obstacles, start, end, clearance = .75) {
  const dx=end[0]-start[0], dz=end[1]-start[1];
  const length=Math.hypot(dx,dz);
  if(length<4)return null;
  const steps=Math.ceil(length/.4);
  let first=-1, bestStart=-1, bestEnd=-1;
  function blocked(x,z) {
    return obstacles.some(o=>{
      if(o.dynamicCollision || o.height<=.18)return false;
      const p=o.footprint;
      if(!p)return x>=o.left-clearance && x<=o.right+clearance &&
        z>=o.front-clearance && z<=o.back+clearance;
      const a=x-p.x,b=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      return Math.abs(a*c-b*s)<=p.width/2+clearance &&
        Math.abs(a*s+b*c)<=p.depth/2+clearance;
    });
  }
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    if(!blocked(start[0]+dx*t,start[1]+dz*t)){
      if(first<0)first=i;
      if(i-first>bestEnd-bestStart){bestStart=first;bestEnd=i;}
    }else first=-1;
  }
  if(bestStart<0||(bestEnd-bestStart)*length/steps<4)return null;
  const point=i=>[start[0]+dx*i/steps,start[1]+dz*i/steps];
  return [point(bestStart),point(bestEnd)];
}

export function selectPatrolSegment(obstacles, start, end, clearance=.75) {
  const dx=end[0]-start[0], dz=end[1]-start[1], length=Math.hypot(dx,dz);
  if(length<4)return null;
  let best=null, longest=0;
  for(const offset of [0,1,-1,2,-2]){
    const a=[start[0]-dz/length*offset,start[1]+dx/length*offset];
    const b=[end[0]-dz/length*offset,end[1]+dx/length*offset];
    const route=clearPatrolSegment(obstacles,a,b,clearance);
    if(!route)continue;
    const span=Math.hypot(route[1][0]-route[0][0],route[1][1]-route[0][1]);
    if(span>longest){best=route;longest=span;}
    if(span>=length-.4)break;
  }
  return best;
}

export function buildAmbientPatrols(kit,moving,actors,playerRadius,docking) {
  const {group}=kit, {add}=moving;
  const drones=[], robots=[];
  const dark=0x253843, silver=0xb7c5ca, green=0x627d70, blue=0x397cba;
  // Distinct circuits well outside the helipad and helicopter takeoff column.
  const flightZones=[
    [-49,-42,13,6,11.5,.21,0],
    [45,-51,12,4,12.8,.24,1.7],
    [-48,43,12,5,10.5,.19,2.6],
    [46,47,10,5,12.0,.22,4.2],
  ];
  for(const [i,zone] of flightZones.entries()){
    const root=group('Ambient patrol drone '+(i+1),0,0,0);
    const rotors=[];
    add(root,'box',dark,0,0,0,.88,.30,.70);
    add(root,'box',green,0,.18,0,.66,.13,.53);
    add(root,'cap',dark,0,-.24,.27,.21,.17,.20);
    add(root,'cap',0x69d8ed,0,-.24,.43,.115,.105,.055,[],true);
    for(const x of [-1,1])for(const z of [-1,1]){
      const px=x*.76,pz=z*.68;
      moving.beam(root,green,[x*.25,.025,z*.2],[px,.025,pz],.115,.115);
      add(root,'drum',silver,px,.095,pz,.15,.18,.15);
      add(root,'rotorRing',dark,px,.20,pz,.46,.16,.46);
      const rotor=group('Drone rotor',px,.20,pz,0,root);
      add(rotor,'box',silver,0,0,0,.76,.035,.095);
      add(rotor,'box',silver,0,.035,0,.095,.035,.76);
      rotors.push(rotor);
      add(root,'box',x<0?0xff604d:0x79f4b0,px,-.035,pz,.13,.07,.13,[],true);
    }
    const drone={root,rotors,zone,index:i,pose:{},clock:0};
    if(docking)actors?.add(root,1.02,.48,()=>root.position.y<2.0);
    drones.push(drone);
  }
  const routes=[
    [[-57,-20],[-38,-20]],
    [[15,20],[36,20]],
    [[-52,49],[-34,49]],
  ];
  for(const [i,route] of routes.entries()){
    const segment=selectPatrolSegment(kit.obstacles,...route,1.05);
    if(!segment)continue;
    const [[x,z],[endX,endZ]]=segment;
    const root=group('Ambient astromech patrol '+(i+1),x,.06,z);
    const head=group('Astromech rotating dome',0,1.08,0,0,root);
    const accent=[blue,0x55a99f,0xcba04b][i];
    add(root,'drum',silver,0,.61,0,.40,.94,.40);
    add(root,'drum',accent,0,.22,0,.42,.14,.42);
    add(root,'drum',dark,0,1.065,0,.41,.06,.41);
    add(head,'dome',silver,0,0,0,.40,.33,.40);
    add(head,'drum',accent,0,.045,0,.405,.075,.405);
    add(head,'box',accent,0,.14,.34,.24,.17,.085);
    add(head,'cap',dark,0,.16,.395,.105,.105,.055);
    add(head,'cap',0x69d8ed,0,.16,.438,.055,.055,.025,[],true);
    add(head,'cap',0xff604d,.20,.12,.32,.045,.045,.035,[],true);
    for(const side of [-1,1]){
      add(root,'box',accent,side*.46,.69,0,.16,.62,.23);
      add(root,'box',silver,side*.49,.35,.04,.22,.25,.27);
      add(root,'box',silver,side*.49,.13,.10,.27,.22,.48);
      add(root,'box',dark,side*.49,.045,.10,.20,.09,.36);
    }
    add(root,'box',accent,0,.77,.396,.32,.19,.065);
    add(root,'box',dark,0,.47,.40,.23,.13,.055);
    add(root,'box',0x72d7f1,0,.47,.437,.13,.045,.025,[],true);
    add(root,'box',silver,0,.14,.24,.24,.24,.34);
    moving.groundShadow(root,0,0,1.42,1.15,-.012);
    actors?.add(root,.66,1.38);
    robots.push({root,head,x,z,endX,endZ,rate:2.0/Math.hypot(endX-x,endZ-z),i,clock:0});
  }
  let lastTime=0;
  function update(time,player){
    const elapsed=time===0?0:Math.max(0,time-lastTime);
    lastTime=time;
    for(const drone of drones){
      const {root,rotors,zone,index,pose}=drone;
      if(docking){
        if(time===0)drone.clock=0;
        const pad=docking.pads[index];
        const next=drone.clock+elapsed;
        sampleDockingFlight(next,pad,index,pose);
        // A person standing on the landing pad pauses descent at a safe
        // height. The drone continues after the pad is clear.
        const occupied=player&&Math.hypot(player.x-pad.x,player.z-pad.z)<2.0;
        if(time!==0&&occupied&&(pose.state==='landing'||pose.state==='charging')&&pose.y<2.7&&root.position.y>=2.7){
          sampleDockingFlight(drone.clock,pad,index,pose);
        }else drone.clock=next;
        root.position.set(pose.x,pose.y,pose.z);root.rotation.set(0,pose.yaw,0);
        root.userData.dockingState=pose.state;
        for(const [i,rotor] of rotors.entries())rotor.rotation.y=drone.clock*24*pose.rotor*(i%2?1:-1);
        docking.update(index,pose.state,time);continue;
      }
      const [x,z,rx,rz,y,speed,phase]=zone;
      const a=time*speed+phase;
      root.position.set(x+Math.cos(a)*rx,y+Math.sin(a*2)*.38,z+Math.sin(a)*rz);
      root.rotation.set(Math.sin(a)*.08,Math.atan2(-rx*Math.sin(a),rz*Math.cos(a)),Math.cos(a)*.10,'YXZ');
      for(const [i,rotor] of rotors.entries())rotor.rotation.y=time*24*(i%2?1:-1);
    }
    for(const robot of robots){
      const {root,head,x,z,endX,endZ,rate,i}=robot;
      if(time===0)robot.clock=0;
      const next=robot.clock+elapsed;
      const a=next*rate,progress=.5-.5*Math.cos(a);
      const nx=x+(endX-x)*progress,nz=z+(endZ-z)*progress;
      if(time!==0&&playerBlocksMotion(player,root.position.x,root.position.z,nx,nz,.78,.06,1.38,playerRadius))continue;
      robot.clock=next;
      root.position.set(nx,.06,nz);
      const direction=Math.sin(a);
      const turn=Math.PI*(.5-.5*Math.tanh(direction*8));
      root.rotation.y=Math.atan2(endX-x,endZ-z)+turn;
      head.rotation.y=Math.sin(robot.clock*.9+i)*.75;
    }
  }
  update(0);
  return {update};
}
