import { districtBlocks } from './roads.js';

// Visible fictional power network. Cylindrical conduits are raised only
// beside roads; entrances use low-profile channels and road crossings stay buried.
// No physics bodies or new point lights. Transparent sleeves share one batch.
export function buildEnergyFlowPipes(kit,moving,building){
  const {THREE,scene,group,box,part,beam}=kit,{add}=moving;
  const root=group('Reactor power distribution',0,0,0);
  const dark=0x293e49,steel=0x78939a,teal=0x408fa5,cyan=0x67e8ff;
  const sleeves=[],spans=[],junctions=new Map();
  const origin=[building.position.x,building.position.z-4.22];
  const blocks=new Map(districtBlocks.map(b=>[b.id,{...b,minX:b.minX+.65,maxX:b.maxX-.65,minZ:b.minZ+.65,maxZ:b.maxZ-.65}]));
  // Explicit external mounting points on solid wall faces. Local +Z is
  // the entrance on the barracks; offset well outside the doorway.
  const endpoints=[
    {name:'Central Headquarters',district:'command',local:[10.20,0,-2.6],yaw:Math.PI/2,width:20,depth:19,edge:'east'},
    {name:'Field Hospital',district:'medical',local:[-7.19,0,-2.6],yaw:-Math.PI/2,width:14,depth:10.2,edge:'west'},
    {name:'Motor Pool Garage',district:'motor',local:[-17.20,0,-2.1],yaw:-Math.PI/2,width:34,depth:14.7,edge:'west'},
    {name:'Robot Maintenance Station',district:'west',local:[7.51,0,2.7],yaw:Math.PI/2,width:14.6,depth:11.2,edge:'east'},
    {name:'Barracks 01',district:'west',local:[3.35,0,7.20],yaw:0,width:10.8,depth:14,edge:'east'},
    {name:'Barracks 02',district:'west',local:[3.35,0,7.70],yaw:0,width:10.45,depth:15,edge:'east'},
    {name:'Supply Depot',district:'medical',local:[8.70,0,-2.9],yaw:Math.PI/2,width:17,depth:13,edge:'east'},
    {name:'Radar Control Station',district:'air',local:[2.99,0,-.90],yaw:Math.PI/2,width:5.65,depth:4.73,edge:'south'},
    {name:'Robot Hangar',district:'titan',local:[11.70,0,-5.95],yaw:Math.PI/2,width:23.2,depth:17.3,edge:'east'},
    {name:'Equipment Stores',district:'west',local:[3.9,0,3.85],yaw:0,width:12.4,depth:7.3,edge:'east'},
    {name:'Helicopter Hangar',district:'air',local:[11.58,0,-1.25],yaw:Math.PI/2,width:22.8,depth:8,edge:'east'},
    {name:'Air Traffic Control',district:'air',local:[2.25,0,-.7],yaw:Math.PI/2,width:4.15,depth:3.95,edge:'east'},
  ];
  const buildings=endpoints.map(e=>({...e,node:scene.getObjectByName(e.name)})).filter(e=>e.node);
  const footprints=[...buildings.map(e=>({node:e.node,w:e.width,d:e.depth})),{node:building,w:7.6,d:7.6}]
    .map(({node,w,d})=>{const pos=node.getWorldPosition(new THREE.Vector3()),yaw=node.rotation.y;return {x:pos.x,z:pos.z,w,d,c:Math.cos(yaw),s:Math.sin(yaw)};});
  // Entire floorplans are excluded, including open doors, non-solid floors
  // and empty interiors. Other static obstacles are also kept clear.
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),probe=new THREE.Vector3();
  road?.updateWorldMatrix(true,false);
  function roadAt(x,z){
    if(!road)return true;
    probe.set(x,3,z);ray.set(probe,down);return ray.intersectObject(road,false).length>0;
  }
  function buried(x,z){
    if(footprints.some(p=>{const dx=x-p.x,dz=z-p.z;return Math.abs(dx*p.c-dz*p.s)<p.w/2+.19&&Math.abs(dx*p.s+dz*p.c)<p.d/2+.19;}))return true;
    return kit.obstacles.some(o=>{
      if(o.dynamicCollision||o.height<=.18)return false;
      const p=o.footprint;
      if(!p)return x>o.left-.19&&x<o.right+.19&&z>o.front-.19&&z<o.back+.19;
      const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      return Math.abs(dx*c-dz*s)<p.width/2+.19&&Math.abs(dx*s+dz*c)<p.depth/2+.19;
    });
  }
  const safe=(x,z)=>!buried(x,z)&&!roadAt(x,z)&&!roadAt(x+.24,z)&&!roadAt(x-.24,z)&&!roadAt(x,z+.24)&&!roadAt(x,z-.24);
  // In local building space, +Z is the front entrance. A broad apron
  // rather than only the door opening is flattened for pedestrian access.
  const frontNames=new Set(['Central Headquarters','Field Hospital','Barracks 01','Barracks 02','Robot Maintenance Station','Motor Pool Garage','Supply Depot','Equipment Stores','Helicopter Hangar','Radar Control Station']);
  const frontages=buildings.filter(e=>frontNames.has(e.name)).map(e=>{
    const pos=e.node.getWorldPosition(new THREE.Vector3()),yaw=e.node.rotation.y;
    return {x:pos.x,z:pos.z,w:e.width,d:e.depth,c:Math.cos(yaw),s:Math.sin(yaw)};
  });
  function flatAt(x,z){
    // The whole frontage of both barracks shares one flat utility strip.
    if(x>=-42&&x<=-34.5&&z>=-16&&z<=44)return true;
    return frontages.some(p=>{
      const dx=x-p.x,dz=z-p.z,lx=dx*p.c-dz*p.s,lz=dx*p.s+dz*p.c;
      return Math.abs(lx)<=p.w/2+.75&&lz>=p.d/2-.20&&lz<=p.d/2+7;
    });
  }
  const flatY=.071;
  const groundEnds=new Map(),jointSites=new Map();
  const pointKey=(x,z)=>x.toFixed(3)+','+z.toFixed(3);
  // Keep a shared orthogonal network on the inboard side of the curbs.
  // Each district has a single entry; connections crossing asphalt are
  // underground and are never rendered as surface marks or pulses.
  const c=Object.fromEntries([...blocks].map(([id,b])=>[id,b]));
  const entries={
    power:[origin[0],c.power.minZ],
    command:[-12,c.command.maxZ],
    west:[c.west.maxX,34],
    motor:[c.motor.minX,34],
    medical:[c.medical.minX,1],
    air:[-6,c.air.maxZ],
    titan:[-40,c.titan.maxZ],
  };
  const links=[
    ['power','command',[-12,c.power.minZ],entries.command],
    ['power','west',[c.power.minX,34],entries.west],
    ['power','motor',[c.power.maxX,34],entries.motor],
    ['command','medical',[c.command.maxX,1],entries.medical],
    ['command','air',[-6,c.command.minZ],entries.air],
    ['west','titan',[-40,c.west.minZ],entries.titan],
  ];
  const routes=[];
  function project(b,p,edge){
    const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
    if(edge==='east'||edge==='west')return [edge==='east'?b.maxX:b.minX,clamp(p[1],b.minZ,b.maxZ)];
    return [clamp(p[0],b.minX,b.maxX),edge==='north'?b.minZ:b.maxZ];
  }
  // Perimeter parameterization, clockwise from northwest.
  function perimeter(b,p){
    const w=b.maxX-b.minX,h=b.maxZ-b.minZ;
    if(Math.abs(p[1]-b.minZ)<.001)return p[0]-b.minX;
    if(Math.abs(p[0]-b.maxX)<.001)return w+p[1]-b.minZ;
    if(Math.abs(p[1]-b.maxZ)<.001)return w+h+b.maxX-p[0];
    return 2*w+h+b.maxZ-p[1];
  }
  function around(b,a,end){
    const w=b.maxX-b.minX,h=b.maxZ-b.minZ,total=2*(w+h),s=perimeter(b,a),e=perimeter(b,end);
    const forward=(e-s+total)%total;
    if(forward<.001)return [a,end];
    const dir=forward<=total/2?1:-1,len=dir===1?forward:total-forward;
    const corners=[[0,[b.minX,b.minZ]],[w,[b.maxX,b.minZ]],[w+h,[b.maxX,b.maxZ]],[2*w+h,[b.minX,b.maxZ]]];
    const middle=corners.map(([v,p])=>({p,d:((v-s)*dir+total)%total})).filter(v=>v.d>.001&&v.d<len-.001).sort((a,b)=>a.d-b.d);
    return [a,...middle.map(v=>v.p),end];
  }
  function length(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1]);}
  function path(points,offset){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],l=length(a,b);
      if(l>.001)routes.push({a,b,offset});
      offset+=l;
    }
    return offset;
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
    // Orthogonal runs share a distinct height for each axis, avoiding
    // coplanar top and side faces at intersections even before joint covers.
    const flatBias=Math.abs(b[0]-a[0])>Math.abs(b[2]-a[2])?0:.004;
    if(mode==='flat'){
      const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
      box(root,dark,mid[0],.054+flatBias,mid[2],.32,.008,len,[0,yaw,0]);
      box(root,teal,mid[0],.063+flatBias,mid[2],.18,.006,len,[0,yaw,0],'powered');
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
      if(mode==='flat')add(node,'box',cyan,0,0,0,.16,.005,.48,[],true);
      else{
        add(node,'drum',0x40b7e4,0,0,0,.083,.66,.083,[Math.PI/2,0,0],true);
        add(node,'drum',0xd5ffff,0,0,0,.105,.20,.105,[Math.PI/2,0,0],true);
      }
      node.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize());
      pulses.push(node);
    }
    spans.push({a,b,len,offset,mode,pulses,flatBias});
    if(mode==='pipe'||mode==='flat')for(const [end,other] of [[a,b],[b,a]]){
      const key=pointKey(end[0],end[2]);
      if(!groundEnds.has(key))groundEnds.set(key,[]);
      groundEnds.get(key).push({end,other,mode});
    }
  }
  // Split shared, overlapping orthogonal routes at every endpoint before
  // batching. This eliminates duplicate sleeves, supports and glow pulses.
  function drawRoutes(){
    const lines=new Map();
    for(const route of routes){
      const {a,b}=route,vertical=Math.abs(a[0]-b[0])<.001,horizontal=Math.abs(a[1]-b[1])<.001;
      if(!vertical&&!horizontal){drawSafe(a,b,route.offset);continue;}
      const fixed=vertical?a[0]:a[1],key=(vertical?'v':'h')+fixed.toFixed(4);
      if(!lines.has(key))lines.set(key,{vertical,fixed,routes:[]});
      lines.get(key).routes.push(route);
    }
    for(const {vertical,fixed,routes:items} of lines.values()){
      const axis=vertical?1:0,values=[...new Set(items.flatMap(r=>[r.a[axis],r.b[axis]]))].sort((a,b)=>a-b);
      for(let i=1;i<values.length;i++){
        const lo=values[i-1],hi=values[i],mid=(lo+hi)/2;
        const covering=items.filter(r=>mid>=Math.min(r.a[axis],r.b[axis])&&mid<=Math.max(r.a[axis],r.b[axis]));
        if(!covering.length)continue;
        covering.sort((a,b)=>a.offset+Math.abs(mid-a.a[axis])-b.offset-Math.abs(mid-b.a[axis]));
        const r=covering[0],forward=r.b[axis]>r.a[axis],p=forward?lo:hi,q=forward?hi:lo;
        drawSafe(vertical?[fixed,p]:[p,fixed],vertical?[fixed,q]:[q,fixed],r.offset+Math.abs(p-r.a[axis]));
      }
    }
  }
  function drawSafe(a,b,offset){
    const len=length(a,b),n=Math.ceil(len/.25);
    if(n<1)return;
    const point=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    function classify(i){
      if(i>=n)return 'buried';
      const probes=[point(i/n),point((i+.5)/n),point((i+1)/n)];
      if(!probes.every(p=>safe(...p)))return 'buried';
      return probes.some(p=>flatAt(...p))?'flat':'pipe';
    }
    let start=0,mode=classify(0);
    for(let i=1;i<=n;i++){
      const next=classify(i);if(next===mode)continue;
      if(mode!=='buried'){
        const f=point(start/n),g=point(i/n),y=mode==='flat'?flatY:.205;
        segment([f[0],y,f[1]],[g[0],y,g[1]],mode,offset+len*start/n);
      }
      start=i;mode=next;
    }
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
  // Defer junction meshes until all ground spans are known. A single
  // joint per coordinate replaces the previous overlapping disks/strips.
  function junction(p){if(safe(...p))jointSites.set(pointKey(...p),p);}
  function buildJoints(){
    for(const [key,ends] of groundEnds){
      const {end}=ends[0];
      const [x,,z]=end;
      if(ends.length>1)jointSites.set(key,[x,z]);
    }
    for(const [key,[x,z]] of jointSites){
      if(!safe(x,z))continue;
      const ends=groundEnds.get(key)??[];
      // Include runs that cross this junction in their interior (T junction).
      const adjoining=spans.filter(s=>{
        if(s.mode!=='flat'&&s.mode!=='pipe')return false;
        const dx=s.b[0]-s.a[0],dz=s.b[2]-s.a[2],l=dx*dx+dz*dz;
        const t=l?Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[2])*dz)/l)):0;
        return Math.hypot(x-s.a[0]-t*dx,z-s.a[2]-t*dz)<.025;
      });
      const hasFlat=adjoining.some(s=>s.mode==='flat'),hasRaised=adjoining.some(s=>s.mode==='pipe');
      const flat=flatAt(x,z)||hasFlat;
      const n=group('Energy distribution junction',x,0,z,0,root);
      n.userData.flat=flat;
      if(flat){
        // All plate faces sit above the strip and glow pulse faces.
        part(n,'octagon',dark,0,.077,0,.28,.012,.28);
        part(n,'drum',steel,0,.089,0,.225,.008,.225);
        const led=group('Energy junction indicator',0,.100,0,0,n);
        add(led,'drum',cyan,0,0,0,.125,.006,.125,[],true);
        junctions.set(key,led);
        if(hasFlat&&hasRaised){
          const adapter=group('Energy pipe flat transition',0,0,0,0,n);
          // Beveled metallic reducer bridges the raised core down to the
          // flat service channel. Extend only toward the raised pipe.
          for(const {end,other,mode} of ends){
            if(mode!=='pipe')continue;
            const dx=other[0]-end[0],dz=other[2]-end[2],l=Math.hypot(dx,dz);
            if(l<.03)continue;
            const reach=Math.min(.34,l*.6),px=dx/l*reach,pz=dz/l*reach;
            beam(adapter,steel,[0,.09,0],[px,.205,pz],.19,.12);
            beam(adapter,dark,[0,.107,0],[px,.205,pz],.08,.065);
            part(adapter,'drum',steel,px,.205,pz,.155,.10,.155,
              [Math.PI/2,Math.atan2(px,pz),0]);
          }
        }
      }else{
        part(n,'octagon',dark,0,.115,0,.29,.17,.29);
        part(n,'drum',steel,0,.207,0,.23,.095,.23);
        const led=group('Energy junction indicator',0,.269,0,0,n);
        add(led,'drum',cyan,0,0,0,.14,.018,.14,[],true);
        junctions.set(key,led);
      }
    }
  }
  const lamps=[];
  const distances={power:path([origin,entries.power],feedLength)};
  for(const [from,to,exit,entry] of links){
    const offset=path(around(c[from],entries[from],exit),distances[from]);
    // Unrendered underground crossing; retain distance for pulse phase.
    distances[to]=offset+length(exit,entry);
    junction(exit);junction(entry);
  }
  for(const item of buildings){
    const dest=item.node,b=c[item.district];
    const p=dest.localToWorld(new THREE.Vector3(...item.local));
    const normal=new THREE.Vector3(Math.sin(item.yaw),0,Math.cos(item.yaw)).transformDirection(dest.matrixWorld);
    const tower=item.name==='Air Traffic Control',approach=tower?1.15:.50;
    const outside=[p.x+normal.x*approach,p.z+normal.z*approach];
    const edge=project(b,outside,item.edge);
    const dist=path(around(b,entries[item.district],edge),distances[item.district]);
    // The branch is straight and rectilinear from the curb, with a short
    // final approach normal to the actual wall (which may be rotated).
    const bend=item.edge==='east'||item.edge==='west'?[outside[0],edge[1]]:[edge[0],outside[1]];
    const offset=path([edge,bend,outside],dist);
    junction(edge);
    const socket=group('Reactor supply socket / '+item.name,item.local[0],tower?1.18:1.02,item.local[2],item.yaw,dest);
    socket.userData.exteriorEnergyPanel=true;
    box(socket,dark,0,0,.10,.72,.80,.20);
    box(socket,steel,0,0,.23,.64,.70,.07);
    box(socket,dark,0,.13,.28,.49,.28,.035);
    for(const x of [-.24,.24])for(const y of [-.27,.27])part(socket,'drum',0xa7b8b2,x,y,.28,.029,.025,.029,[Math.PI/2,0,0]);
    box(socket,0xd8aa51,.19,-.18,.285,.10,.11,.025);
    box(socket,dark,-.20,-.17,.286,.055,.19,.035);
    const lamp=group('Powered building feed',0,0,0,0,socket);
    add(lamp,'box',cyan,-.12,.15,.31,.17,.085,.02,[],true);
    add(lamp,'box',0x82f3ad,.12,.15,.31,.12,.085,.02,[],true);
    lamps.push(lamp);
    // Visible riser remains outside the wall. It terminates at the bottom
    // of the panel; no segment ever continues through a doorway.
    const riser=[p.x+normal.x*.26,p.z+normal.z*.26];
    if(tower){
      segment([outside[0],.205,outside[1]],[outside[0],.75,outside[1]],'wall',offset);
      segment([outside[0],.75,outside[1]],[riser[0],.75,riser[1]],'wall',offset+.545);
      segment([riser[0],.75,riser[1]],[riser[0],.78,riser[1]],'wall',offset+1.435);
    }else{
      // Keep the short final horizontal connection flat as well; the
      // vertical pipe rises only directly against the exterior panel.
      const flat=flatAt(...outside),y=flat?flatY:.205;
      segment([outside[0],y,outside[1]],[riser[0],y,riser[1]],flat?'flat':'wall',offset);
      segment([riser[0],y,riser[1]],[riser[0],.62,riser[1]],'wall',offset+.24);
      if(flat){
        const foot=group('Energy panel ground elbow',riser[0],0,riser[1],0,root);
        part(foot,'octagon',dark,0,.061,0,.195,.025,.195);
        part(foot,'drum',steel,0,.108,0,.162,.078,.162);
      }
    }
  }
  // Output panel on the generator rear wall, distinct from receiving panels.
  const source=group('Generator exterior energy output panel',.48,1.02,-3.84,Math.PI,building);
  box(source,dark,0,0,.10,.74,.80,.20);
  box(source,steel,0,0,.23,.66,.71,.07);
  box(source,dark,0,.13,.28,.49,.28,.035);
  const sourceLed=group('Generator energy output indicator',0,.13,.31,0,source);
  add(sourceLed,'box',cyan,0,0,0,.36,.10,.025,[],true);
  const outputPipe=building.localToWorld(new THREE.Vector3(.48,.62,-4.10));
  const outputFeed=building.localToWorld(new THREE.Vector3(0,.62,-4.22));
  segment(outputFeed.toArray(),outputPipe.toArray(),'wall',feedLength-.415);
  drawRoutes();
  buildJoints();
  root.userData.visibleGroundSpans=spans.filter(s=>s.mode==='pipe'||s.mode==='flat').map(({a,b,mode})=>({a,b,mode}));
  if(sleeves.length){
    const shell=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,10,1,true),
      new THREE.MeshBasicMaterial({color:0x62b8d6,transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide}),sleeves.length);
    shell.name='Energy Flow Pipes transparent sleeves';
    for(const [i,m] of sleeves.entries())shell.setMatrixAt(i,m);
    shell.instanceMatrix.needsUpdate=true;shell.computeBoundingSphere();root.add(shell);
  }
  root.userData.destinationCount=lamps.length;
  function update(time,powered){
    sourceLed.scale.setScalar(powered?1:0);
    for(const lamp of lamps)lamp.scale.setScalar(powered?1:0);
    for(const led of junctions.values())led.scale.setScalar(powered?1:0);
    for(const span of spans){
      const {a,b,len,offset,pulses,mode,flatBias}=span,spacing=len/pulses.length;
      for(const [i,node] of pulses.entries()){
        if(!powered){node.scale.setScalar(0);continue;}
        const d=((time*4.6-offset+i*spacing)%len+len)%len,u=d/len;
        node.position.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+(mode==='flat'?flatBias:0),a[2]+(b[2]-a[2])*u);
        // Shrink near ends so pulses don't protrude beyond the pipe.
        const edge=Math.min(1,d/.34,(len-d)/.34);
        node.scale.set(1,1,Math.max(.001,edge));
      }
    }
  }
  update(0,false);return {update};
}
