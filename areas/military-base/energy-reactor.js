// Fictional energy infrastructure, mounted over the existing generator roof.
// No new ground obstacles or mission interactions; all opaque parts use
// the existing static/animated batches. No additional point lights.
export function buildEnergyReactor(kit,moving,generator){
  const {THREE,scene,group,box,part,beam,sign}=kit,{add}=moving;
  const building=scene.getObjectByName('Generator building');
  const root=group('Energy Reactor',0,4.70,0,0,building);
  const dark=0x283e49,steel=0x728c91,trim=0xa4bcb8,cyan=0x52e1ff,blue=0x379bd9,amber=0xf3c367;
  // Support beams bridge the generator's shallow gabled roof.
  for(const x of [-2.65,2.65])for(const z of [-2.65,2.65]){
    box(building,dark,x,4.10,z,.44,1.15,.44);
    box(building,steel,x,3.64,z,.70,.12,.70);
  }
  box(root,dark,0,.06,0,6.15,.22,6.15);
  box(root,steel,0,.22,0,5.93,.10,5.93);
  for(const side of [-1,1]){
    box(root,trim,side*2.92,.31,0,.12,.14,5.93);
    box(root,trim,0,.31,side*2.92,5.93,.14,.12);
    for(let i=0;i<7;i++)box(root,i%2?dark:amber,side*2.82,.292,-2.45+i*.78,.12,.024,.32);
  }
  // Central pedestal, containment frame and overhead cap.
  part(root,'octagon',dark,0,.47,0,1.70,.41,1.70);
  part(root,'octagon',steel,0,.74,0,1.46,.22,1.46);
  part(root,'drum',dark,0,.91,0,1.26,.16,1.26);
  part(root,'drum',steel,0,3.56,0,1.28,.19,1.28);
  part(root,'octagon',dark,0,3.75,0,1.46,.24,1.46);
  part(root,'octagon',trim,0,3.94,0,1.18,.15,1.18);
  for(let k=0;k<4;k++){
    const a=Math.PI/4+k*Math.PI/2,x=Math.cos(a)*1.62,z=Math.sin(a)*1.62;
    box(root,steel,x,2.20,z,.16,2.90,.16);
    for(const y of [.94,3.56])box(root,dark,x,y,z,.32,.22,.32);
    beam(root,steel,[x,.81,z],[x*.68,.81,z*.68],.14);
    beam(root,steel,[x,3.59,z],[x*.68,3.59,z*.68],.14);
  }
  // Containment window, with one shared transparent material for the core
  // and storage tubes. Transparent meshes are deliberately few.
  const glass=new THREE.MeshBasicMaterial({color:0x77c8e6,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide});
  const glassGeometry=new THREE.CylinderGeometry(1,1,1,16,1,true);
  function sleeve(parent,x,y,z,r,h,name){
    const m=new THREE.Mesh(glassGeometry,glass);
    m.name=name;m.position.set(x,y,z);m.scale.set(r,h,r);parent.add(m);
  }
  sleeve(root,0,2.23,0,1.18,2.52,'Reactor containment chamber');
  const core=group('Reactor luminous core',0,2.23,0,0,root);
  add(core,'cap',0x9cfaff,0,0,0,.72,1.05,.72,[],true);
  add(core,'cap',0xe1ffff,0,0,0,.39,.87,.39,[],true);
  const inactiveCore=group('Reactor inactive core',0,2.23,0,0,root);
  add(inactiveCore,'cap',dark,0,0,0,.72,1.05,.72);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),
    new THREE.MeshBasicMaterial({color:0x38bfff,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  halo.name='Reactor energy halo';halo.scale.set(.90,1.19,.90);core.add(halo);
  const rings=[];
  for(const [i,y] of [1.28,2.23,3.18].entries()){
    const tilt=group('Reactor ring mount '+(i+1),0,y,0,0,root);
    tilt.rotation.z=[.08,-.23,.14][i];
    const ring=group('Reactor rotating ring '+(i+1),0,0,0,0,tilt);
    add(ring,'rotorRing',steel,0,0,0,1.23,.48,1.23);
    const lights=group('Reactor ring energy '+(i+1),0,0,0,0,ring);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      add(ring,'box',dark,Math.sin(a)*1.23,0,Math.cos(a)*1.23,.18,.17,.33,[0,a,0]);
      add(lights,'box',j===0?amber:cyan,Math.sin(a)*1.28,.085,Math.cos(a)*1.28,.12,.045,.22,[0,a,0],true);
    }
    rings.push({ring,lights});
  }
  const tubes=[];
  for(const [i,[x,z]] of [[-2.15,-1.75],[2.15,-1.75],[-2.15,1.75],[2.15,1.75]].entries()){
    const tube=group('Reactor energy tube '+(i+1),x,0,z,0,root);
    for(const y of [.48,2.65]){
      part(tube,'octagon',dark,0,y,0,.48,.28,.48);
      part(tube,'drum',steel,0,y+.14,0,.45,.09,.45);
    }
    sleeve(tube,0,1.60,0,.37,1.92,'Energy storage glass');
    for(const a of [0,Math.PI*2/3,Math.PI*4/3]){
      part(tube,'drum',steel,Math.sin(a)*.41,1.59,Math.cos(a)*.41,.035,1.97,.035);
    }
    const fill=group('Reactor tube energy '+(i+1),0,.65,0,0,tube);
    add(fill,'drum',i%2?blue:cyan,0,.91,0,.29,1.82,.29,[],true);
    const band=group('Reactor tube pulse '+(i+1),0,1.35,0,0,tube);
    add(band,'rotorRing',0xc3ffff,0,0,0,.32,.25,.32,[],true);
    tubes.push({fill,band});
    beam(root,dark,[x,.43,z],[x,.43,z*.58],.105,.105,'drum');
    beam(root,steel,[x,.43,z*.58],[Math.sign(x)*1.05,.43,z*.48],.105,.105,'drum');
  }
  const status=group('Reactor operating indicator',0,.45,3.02,0,root);
  add(status,'box',cyan,0,0,0,1.05,.10,.045,[],true);
  sign(root,'ENERGY REACTOR',0,.19,3.10,2.65,.24,{style:'gold'});
  // A protected vertical conduit descends the rear wall. Connections at
  // destinations are attached to the real rotated building transforms.
  for(const x of [-.33,.33]){
    const route=[[x,4.82,-2.90],[x,4.82,-4.22],[x,.105,-4.22]];
    for(let k=1;k<route.length;k++)beam(building,dark,route[k-1],route[k],.15,.15,'drum');
    for(let y=.65;y<4.7;y+=.8)box(building,trim,x,y,-4.16,.31,.095,.22);
  }
  const distribution=group('Reactor power distribution',0,0,0);
  const endpoints=[
    {name:'Central Headquarters',local:[10.12,-.04,0],way:[[7.5,22],[7.5,-4]]},
    {name:'Field Hospital',local:[-7.12,-.04,0],way:[[7.5,22],[7.5,-3.5]]},
    {name:'Motor Pool Garage',local:[-17.14,-.04,0],way:[[7.5,22],[8.4,31]]},
    {name:'Robot Maintenance Station',local:[7.45,-.04,0],way:[[-30.8,22],[-30.8,25]]},
  ];
  // Cable channels sit just above the existing paving, low enough to be
  // purely visual. Portions beneath obstacles are treated as buried.
  const buried=(x,z)=>kit.obstacles.some(o=>{
    if(o.dynamicCollision||o.height<=.18)return false;
    const p=o.footprint;
    if(!p)return x>o.left-.06&&x<o.right+.06&&z>o.front-.06&&z<o.back+.06;
    const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    return Math.abs(dx*c-dz*s)<p.width/2+.06&&Math.abs(dx*s+dz*c)<p.depth/2+.06;
  });
  const branches=[],used=new Set();
  function run(a,b){
    const key=[a.join(','),b.join(',')].sort().join('|');
    if(used.has(key))return;used.add(key);
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(length/.75);
    if(!steps)return;
    const point=t=>[a[0]+(b[0]-a[0])*t,.080,a[1]+(b[1]-a[1])*t];
    let first=-1;
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=point(t);
      const mid=point((i+.5)/steps),next=point((i+1)/steps);
      const open=i<steps&&!buried(p[0],p[2])&&!buried(mid[0],mid[2])&&!buried(next[0],next[2]);
      if(open&&first<0)first=i;
      if(!open&&first>=0){
        const start=point(first/steps),end=point(t);
        // Horizontal beam's local X width and Z depth depend on direction.
        // A simple yawed box ensures a flat cable cover in every direction.
        const dx=end[0]-start[0],dz=end[2]-start[2],len=Math.hypot(dx,dz);
        const yaw=Math.atan2(dx,dz);
        box(distribution,dark,(start[0]+end[0])/2,.067,(start[2]+end[2])/2,.27,.035,len,[0,yaw,0]);
        box(distribution,0x34667e,(start[0]+end[0])/2,.092,(start[2]+end[2])/2,.078,.013,len,[0,yaw,0],'powered');
        first=-1;
      }
    }
  }
  const origin=[building.position.x,building.position.z-4.22],junction=[building.position.x,22];
  run(origin,junction);
  for(const item of endpoints){
    const dest=scene.getObjectByName(item.name);if(!dest)continue;
    const p=dest.localToWorld(new THREE.Vector3(...item.local));
    const points=[origin,junction,...item.way,[p.x,p.z]];
    for(let i=1;i<points.length;i++)run(points[i-1],points[i]);
    const segments=[];let length=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(l>.001){segments.push({a,b,l,start:length});length+=l;}
    }
    const socket=group('Reactor supply socket / '+item.name,item.local[0],.75,item.local[2],0,dest);
    box(socket,dark,0,0,0,.23,.62,.38);
    box(socket,steel,Math.sign(item.local[0])*.14,0,0,.09,.51,.31);
    part(socket,'drum',dark,0,-.45,0,.10,.40,.10);
    const lamps=group('Powered building feed',0,0,0,0,socket);
    add(lamps,'box',cyan,Math.sign(item.local[0])*.195,.10,0,.026,.14,.22,[],true);
    const pulses=[];
    for(let k=0;k<3;k++){
      const pulse=group('Reactor cable energy pulse',0,.11,0,0,distribution);
      add(pulse,'box',cyan,0,0,0,.115,.024,.48,[],true);
      pulses.push(pulse);
    }
    branches.push({segments,length,pulses,lamps});
  }
  let lastTick=-1,lastPower=null;
  function update(time,reduced=false){
    const powered=generator.powered,t=reduced?0:time,tick=Math.floor(t*24);
    if(tick===lastTick&&powered===lastPower)return;
    lastTick=tick;lastPower=powered;
    core.scale.setScalar(powered?1:0);core.visible=powered;
    inactiveCore.scale.setScalar(powered?0:1);
    halo.scale.set(.90+.07*Math.sin(t*2.1),1.19+.09*Math.sin(t*2.1),.90+.07*Math.sin(t*2.1));
    status.scale.setScalar(powered?1:0);
    for(const [i,{ring,lights}] of rings.entries()){
      ring.rotation.y=powered?t*[.65,-.93,1.28][i]:0;
      lights.scale.setScalar(powered?1:0);
    }
    for(const [i,{fill,band}] of tubes.entries()){
      fill.scale.set(1,powered?.85+.12*Math.sin(t*1.65+i*1.4):0,1);
      band.scale.setScalar(powered?1:0);
      band.position.y=.68+((t*.52+i*.38)%1.7);
    }
    for(const branch of branches){
      branch.lamps.scale.setScalar(powered?1:0);
      for(const [i,pulse] of branch.pulses.entries()){
        if(!powered||!branch.length){pulse.scale.setScalar(0);continue;}
        const distance=(t*5.0+i*branch.length/3)%branch.length;
        const seg=branch.segments.find(s=>distance<s.start+s.l)??branch.segments.at(-1);
        const u=(distance-seg.start)/seg.l;
        const x=seg.a[0]+(seg.b[0]-seg.a[0])*u,z=seg.a[1]+(seg.b[1]-seg.a[1])*u;
        pulse.position.set(x,.118,z);pulse.rotation.y=Math.atan2(seg.b[0]-seg.a[0],seg.b[1]-seg.a[1]);
        pulse.scale.setScalar(buried(x,z)?0:1);
      }
    }
  }
  update(0);return {update};
}
