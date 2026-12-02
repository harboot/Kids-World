// Visible fictional power network. Cylindrical conduits are raised only
// beside roads; road crossings use shallow recessed-style covers.
// No physics bodies or new point lights. Transparent sleeves share one batch.
export function buildEnergyFlowPipes(kit,moving,building){
  const {THREE,scene,group,box,part,beam}=kit,{add}=moving;
  const root=group('Reactor power distribution',0,0,0);
  const dark=0x293e49,steel=0x78939a,teal=0x408fa5,cyan=0x67e8ff;
  const sleeves=[],spans=[],junctions=new Map(),used=new Map();
  const origin=[building.position.x,building.position.z-4.22],hub=[building.position.x,22];
  const east=[7.5,22],north=[7.5,-4],west=[-30.8,22],south=[8.4,31];
  const endpoints=[
    {name:'Central Headquarters',local:[10.20,0,0],way:[east,north]},
    {name:'Field Hospital',local:[-7.19,0,0],way:[east,north,[7.5,-3.5]]},
    {name:'Motor Pool Garage',local:[-17.20,0,0],way:[east,south]},
    {name:'Robot Maintenance Station',local:[7.51,0,0],way:[west,[-30.8,25]]},
    {name:'Barracks 01',local:[0,0,-7.20],way:[west,[-30.8,-8.2]]},
    {name:'Barracks 02',local:[0,0,-7.70],way:[west,[-30.8,7.15]]},
    {name:'Supply Depot',local:[-8.70,0,0],way:[east,north,[7.5,1],[35,1]]},
    {name:'Radar Control Station',local:[2.99,0,0],way:[east,north,[7.5,-34.8]]},
    {name:'Robot Hangar',local:[11.90,0,-5.95],way:[west,[-30.8,-8.2],[-27.6,-37]]},
  ];
  // Explicit shared backbone, avoiding duplicate overlapping route meshes.
  // The eastern northbound trunk has an intermediate supply junction.
  endpoints[0].way=[east,[7.5,1],north];
  endpoints[1].way=[east,[7.5,1],[7.5,-3.5]];
  endpoints[0].way=[east,[7.5,1],[7.5,-3.5],north];
  endpoints[5].way=[west,[-30.8,7.15]];
  endpoints[4].way=[west,[-30.8,7.15],[-30.8,-8.2]];
  endpoints[6].way=[east,[7.5,1],[35,1]];
  endpoints[7].way=[east,[7.5,1],[7.5,-3.5],north,[7.5,-34.8]];
  endpoints[8].way=[west,[-30.8,7.15],[-30.8,-8.2],[-27.6,-37]];
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),probe=new THREE.Vector3();
  road?.updateWorldMatrix(true,false);
  function roadAt(x,z){
    if(!road)return true;
    probe.set(x,3,z);ray.set(probe,down);return ray.intersectObject(road,false).length>0;
  }
  function buried(x,z){
    return kit.obstacles.some(o=>{
      if(o.dynamicCollision||o.height<=.18)return false;
      const p=o.footprint;
      if(!p)return x>o.left-.18&&x<o.right+.18&&z>o.front-.18&&z<o.back+.18;
      const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      return Math.abs(dx*c-dz*s)<p.width/2+.18&&Math.abs(dx*s+dz*c)<p.depth/2+.18;
    });
  }
  const temp=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),direction=new THREE.Vector3();
  function tube(a,b,r){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    if(len<.001)return;
    temp.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    temp.quaternion.setFromUnitVectors(up,direction);temp.scale.set(r,len,r);temp.updateMatrix();
    sleeves.push(temp.matrix.clone());
  }
  function segment(a,b,mode,offset){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    if(len<.03)return;
    const mid=a.map((x,i)=>(x+b[i])/2);
    if(mode==='road'){
      const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
      box(root,dark,mid[0],.065,mid[2],.38,.042,len,[0,yaw,0]);
      box(root,teal,mid[0],.090,mid[2],.18,.018,len,[0,yaw,0],'powered');
    }else{
      // Dark, narrow internal core with a transparent blue outer sleeve.
      beam(root,dark,a,b,.068,.068,'drum');
      tube(a,b,.145);
      const axis=b.map((v,i)=>(v-a[i])/len);
      const rot=new THREE.Quaternion().setFromUnitVectors(up,new THREE.Vector3(...axis));
      const euler=new THREE.Euler().setFromQuaternion(rot),rotation=[euler.x,euler.y,euler.z];
      for(let d=.10;d<len;d+=2.0){
        const p=a.map((v,i)=>v+axis[i]*d);
        part(root,'drum',steel,...p,.171,.105,.171,rotation);
        if(mode==='pipe')box(root,dark,p[0],.083,p[2],.40,.09,.37,[0,Math.atan2(axis[0],axis[2]),0]);
      }
    }
    // Each visible span owns its own repeated pulses. Their phase depends
    // on distance from the source, so branches flow in the same direction.
    const count=Math.max(1,Math.ceil(len/4.3)),pulses=[];
    for(let i=0;i<count;i++){
      const node=group('Energy flow pulse',...a,0,root);
      if(mode==='road')add(node,'box',cyan,0,0,0,.17,.018,.55,[],true);
      else{
        add(node,'drum',0x40b7e4,0,0,0,.083,.66,.083,[Math.PI/2,0,0],true);
        add(node,'drum',0xd5ffff,0,0,0,.105,.20,.105,[Math.PI/2,0,0],true);
      }
      node.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize());
      pulses.push(node);
    }
    spans.push({a,b,len,offset,mode,pulses});
  }
  function run(a,b,offset){
    const key=[a.join(','),b.join(',')].sort().join('|');
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<.001||used.has(key))return len;
    used.set(key,true);
    const n=Math.ceil(len/.65);
    const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    function classify(i){
      if(i>=n)return 'end';
      const probes=[point(i/n),point((i+.5)/n),point((i+1)/n)];
      if(probes.some(p=>buried(...p)))return 'buried';
      // Test both sides of the pipe footprint, not just its center.
      return probes.some(([x,z])=>roadAt(x,z)||roadAt(x+.18,z)||roadAt(x-.18,z)||roadAt(x,z+.18)||roadAt(x,z-.18))?'road':'pipe';
    }
    let start=0,mode=classify(0);
    for(let i=1;i<=n;i++){
      const next=classify(i);if(next===mode)continue;
      if(mode==='pipe'||mode==='road'){
        const f=point(start/n),g=point(i/n),y=mode==='pipe'?.205:.113;
        segment([f[0],y,f[1]],[g[0],y,g[1]],mode,offset+len*start/n);
      }
      start=i;mode=next;
    }
    return len;
  }
  // Continuous descending feed from the rooftop reactor.
  const top=building.localToWorld(new THREE.Vector3(0,4.82,-2.90));
  const edge=building.localToWorld(new THREE.Vector3(0,4.82,-4.22));
  const foot=building.localToWorld(new THREE.Vector3(0,.205,-4.22));
  const feed=[top.toArray(),edge.toArray(),foot.toArray()];
  let feedLength=0;
  for(let i=1;i<feed.length;i++){
    segment(feed[i-1],feed[i],'wall',feedLength);
    feedLength+=new THREE.Vector3(...feed[i-1]).distanceTo(new THREE.Vector3(...feed[i]));
  }
  function junction(p){
    const key=p.join(',');if(junctions.has(key)||buried(...p)||roadAt(...p))return;
    const n=group('Energy distribution junction',p[0],0,p[1],0,root);
    part(n,'octagon',dark,0,.12,0,.32,.20,.32);
    part(n,'drum',steel,0,.26,0,.27,.09,.27);
    const led=group('Energy junction indicator',0,.32,0,0,n);
    add(led,'drum',cyan,0,0,0,.18,.032,.18,[],true);
    junctions.set(key,led);
  }
  const lamps=[];
  for(const item of endpoints){
    const dest=scene.getObjectByName(item.name);if(!dest)continue;
    const p=dest.localToWorld(new THREE.Vector3(...item.local));
    const points=[origin,hub,...item.way,[p.x,p.z]];
    let offset=feedLength;
    for(let i=1;i<points.length;i++){
      offset+=run(points[i-1],points[i],offset);
      if(i<points.length-1)junction(points[i]);
    }
    // Connect to an exterior socket; the vertical riser is visibly attached
    // to the building rather than ending in the middle of the pavement.
    const socket=group('Reactor supply socket / '+item.name,item.local[0],.80,item.local[2],0,dest);
    box(socket,dark,0,0,0,.35,.58,.35);
    box(socket,steel,0,.025,0,.38,.38,.38);
    const lamp=group('Powered building feed',0,.25,0,0,socket);
    add(lamp,'drum',cyan,0,0,0,.13,.06,.13,[],true);lamps.push(lamp);
    segment([p.x,.205,p.z],[p.x,.56,p.z],'wall',offset);
  }
  if(sleeves.length){
    const shell=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,10,1,true),
      new THREE.MeshBasicMaterial({color:0x62b8d6,transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide}),sleeves.length);
    shell.name='Energy Flow Pipes transparent sleeves';
    for(const [i,m] of sleeves.entries())shell.setMatrixAt(i,m);
    shell.instanceMatrix.needsUpdate=true;shell.computeBoundingSphere();root.add(shell);
  }
  root.userData.destinationCount=lamps.length;
  function update(time,powered){
    for(const lamp of lamps)lamp.scale.setScalar(powered?1:0);
    for(const led of junctions.values())led.scale.setScalar(powered?1:0);
    for(const span of spans){
      const {a,b,len,offset,pulses}=span,spacing=len/pulses.length;
      for(const [i,node] of pulses.entries()){
        if(!powered){node.scale.setScalar(0);continue;}
        const d=((time*4.6-offset+i*spacing)%len+len)%len,u=d/len;
        node.position.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u);
        // Shrink near ends so pulses don't protrude beyond the pipe.
        const edge=Math.min(1,d/.34,(len-d)/.34);
        node.scale.set(1,1,Math.max(.001,edge));
      }
    }
  }
  update(0,false);return {update};
}
