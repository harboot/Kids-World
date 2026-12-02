import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { POND } from './garden-terrain.js';
const TAU=Math.PI*2, ease=t=>t*t*(3-2*t);
export const FROG_PADS=[[-10.8,15],[-10.65,16.05]];
export function duckPose(i,t,out){
  const a=t*.34-i*.27;
  out.x=-17+.85*Math.cos(a);out.z=POND.z+2.25*Math.sin(a);
  out.y=POND.waterY+.025+.018*Math.sin(t*3+i);
  out.yaw=Math.atan2(-.85*Math.sin(a),2.25*Math.cos(a));return out;
}
export function sheepPose(i,t,ground,out){
  const a=t*.14+i*2;
  out.x=(i?15:8.5)+1.05*Math.cos(a);out.z=(i?23.8:23.2)+1.25*Math.sin(a);
  out.y=ground(out.x,out.z);out.yaw=Math.atan2(-1.05*Math.sin(a),1.25*Math.cos(a));return out;
}
// World-space terrain normal from the same sampled mesh used for collision.
export function sheepSurfaceNormal(x,z,ground,out){
  const e=.28;
  const dx=(ground(x+e,z)-ground(x-e,z))/(2*e);
  const dz=(ground(x,z+e)-ground(x,z-e))/(2*e);
  const n=Math.hypot(dx,1,dz);
  out.x=-dx/n;out.y=1/n;out.z=-dz/n;return out;
}
export function squirrelPose(t,ground,out){
  const p=t%16;let a,r,h;
  if(p<6){a=p/6*TAU;r=1.5;h=0;}
  else if(p<8){a=0;r=1.5-.99*ease((p-6)/2);h=0;}
  else if(p<11){a=(p-8)*1.4;h=1.85*ease((p-8)/3);r=.51-.13*h/1.85;}
  else if(p<14){a=(14-p)*1.4;h=1.85*ease((14-p)/3);r=.51-.13*h/1.85;}
  else {a=0;r=.51+.99*ease((p-14)/2);h=0;}
  out.x=11.2+r*Math.cos(a);out.z=8.25+r*Math.sin(a);out.y=ground(out.x,out.z)+h;
  out.climb=p>=8&&p<14;
  out.climbBlend=out.climb?ease(Math.min(1,(p-8)*4,(14-p)*4)):0;
  out.descending=p>=11&&p<14;
  out.yaw=out.climb?Math.atan2(-Math.cos(a),-Math.sin(a)):p<6?-a:p<8?-Math.PI/2:Math.PI/2;
  return out;
}
/** Ambient wildlife only. No gameplay state or collisions. */
export function addGardenWildlife(THREE,{scene,getTerrainHeight:ground,reducedMotion,flowerBeds}){
  const root=new THREE.Group();root.name='Flower Garden ambient wildlife';scene.add(root);
  const resources=new Set(),own=r=>(resources.add(r),r);
  const facet=own(new THREE.IcosahedronGeometry(1,0)),round=own(new THREE.SphereGeometry(1,8,5)),box=own(new THREE.BoxGeometry(1,1,1));
  const modelMat=own(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  const insectMat=own(new THREE.MeshLambertMaterial({flatShading:true}));
  const geometries=new Map();
  function group(name,parent=root){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
  // Single vertex-colored mesh per animated body segment, shared between instances.
  function model(parent,key,parts){
    if(!geometries.has(key)){
      const pos=[],colors=[],v=new THREE.Vector3(),c=new THREE.Color();
      for(const [hex,x,y,z,sx,sy,sz,kind='round',pitch=0] of parts){
        const g=kind==='box'?box:kind==='facet'?facet:round;
        const attr=g.getAttribute('position'),idx=g.index;c.setHex(hex);
        for(let i=0;i<(idx?idx.count:attr.count);i++){
          v.fromBufferAttribute(attr,idx?idx.getX(i):i);
          const vy=v.y*sy,vz=v.z*sz;
          pos.push(x+v.x*sx,y+vy*Math.cos(pitch)-vz*Math.sin(pitch),z+vy*Math.sin(pitch)+vz*Math.cos(pitch));
          colors.push(c.r,c.g,c.b);
        }
      }
      const g=own(new THREE.BufferGeometry());
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      g.computeVertexNormals();g.computeBoundingSphere();geometries.set(key,g);
    }
    const m=new THREE.Mesh(geometries.get(key),modelMat);parent.add(m);return m;
  }
  const actor=new THREE.Object3D(),shape=new THREE.Object3D(),pivot=new THREE.Object3D(),matrix=new THREE.Matrix4(),color=new THREE.Color();
  const clusters=[];
  function swarm(name,center,count,bee,rx,rz){
    const m=new THREE.InstancedMesh(round,insectMat,count*5);m.name=name;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.boundingSphere=new THREE.Sphere(new THREE.Vector3(center.x,center.y+.6,center.z),Math.max(rx,rz)+3);
    root.add(m);
    const palette=[0xf5a657,0xc296e7,0x66c4dc,0xec84ad,0xf4d569,0x8ad2a4],offset=clusters.length;
    for(let i=0;i<count;i++)for(let j=0;j<5;j++){
      m.setColorAt(i*5+j,color.setHex(bee?[0xe9ae32,0x4b3526,0x4b3526,0xd4e8e8,0xd4e8e8][j]:j===0?0x554239:palette[(i+j%2+offset)%6]));
    }
    const gate=createAnimationDistanceGate();
    function stamp(i,x,y,z,sx,sy,sz,wing=false,angle=0){
      shape.position.set(x,y,z);shape.rotation.set(0,angle,0);shape.scale.set(sx,sy,sz);shape.updateMatrix();
      matrix.copy(actor.matrix);if(wing)matrix.multiply(pivot.matrix);
      m.setMatrixAt(i,matrix.multiply(shape.matrix));
    }
    function pose(t,still){
      for(let i=0;i<count;i++){
        const phase=i*TAU/count+offset*.4,a=phase+(still?0:t*(bee?1.25+i%3*.13:.65+i%3*.13)),r=.52+.35*(i%4)/3;
        const x=center.x+Math.cos(a)*rx*r,z=center.z+Math.sin(a)*rz*r;
        const y=bee?center.y+.36*Math.sin(a*2+i):ground(x,z)+.7+.22*(i%3)+.17*Math.sin(a*2);
        actor.position.set(x,y,z);actor.rotation.set(0,Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz),0);
        actor.scale.setScalar(bee?.85:1.05+i%3*.12);actor.updateMatrix();
        const b=i*5,flap=still?.35:.25+Math.sin(t*(bee?32:18)+phase)*.85;
        if(bee){
          stamp(b,0,0,0,.072,.07,.14);stamp(b+1,0,0,-.035,.076,.073,.032);stamp(b+2,0,0,.095,.052,.052,.043);
          for(const [j,s] of [-1,1].entries()){
            pivot.position.set(0,.04,0);pivot.rotation.set(0,0,s*flap);pivot.updateMatrix();
            stamp(b+3+j,s*.095,0,0,.11,.012,.055,true);
          }
        }else{
          stamp(b,0,0,0,.026,.026,.14);
          for(const [j,s] of [-1,1].entries()){
            pivot.position.set(0,0,0);pivot.rotation.set(0,0,s*flap);pivot.updateMatrix();
            stamp(b+1+j*2,s*.115,0,.045,.13,.018,.105,true,-s*.24);
            stamp(b+2+j*2,s*.087,0,-.073,.092,.016,.078,true,s*.24);
          }
        }
      }
      m.instanceMatrix.needsUpdate=true;
    }
    clusters.push({center,gate,pose});
  }
  for(const i of [0,1,5,12]){
    const [x,z,rx,rz]=flowerBeds[i];swarm('Garden butterflies / bed '+(i+1),{x,y:ground(x,z)+1,z},5,false,rx,rz);
  }
  const hive=group('Hanging beehive'),hy=ground(-20.2,4.4)+2.05;
  hive.position.set(-19.27,hy,4.54);
  model(hive,'hive',[
    [0x855336,-.48,.64,-.07,1.1,.14,.16,'box'],[0x855336,0,.42,0,.07,.48,.07,'box'],
    [0xb9792d,0,-.12,0,.32,.2,.3],[0xe0a344,0,.08,0,.41,.15,.39],[0xeab452,0,.27,0,.34,.15,.33],
    [0xf0c267,0,.40,0,.22,.12,.22],[0x583a23,0,-.06,.286,.12,.10,.045],[0x936029,0,-.18,.28,.17,.045,.09]
  ]);
  swarm('Bees around hanging hive',{x:-19.27,y:hy+.12,z:4.54},8,true,.95,.85);
  const ducks=[];
  for(let i=0;i<4;i++){
    const g=group(i?'Duckling '+i:'Mother duck');g.scale.setScalar(i?.55:1);
    const coat=i?0xf6cb53:0xf4ebd9,headColor=i?0xffdf76:0x79a06b;
    model(g,i?'duckling-body':'duck-body',[
      [coat,0,.12,0,.25,.19,.4],[coat,0,.19,-.32,.14,.09,.19,'facet',.2],
      [i?0xe8ad39:0xc5b99e,-.22,.15,0,.065,.11,.24],[i?0xe8ad39:0xc5b99e,.22,.15,0,.065,.11,.24]
    ]);
    const head=group('Duck head',g);head.position.set(0,.21,.23);
    model(head,i?'duckling-head':'duck-head',[
      [headColor,0,.09,.035,.14,.15,.14],[0xe89b33,0,.035,.18,.11,.05,.13],
      [0x302924,-.105,.135,.075,.022,.024,.022],[0x302924,.105,.135,.075,.022,.024,.022]
    ]);
    ducks.push({g,head,gate:createAnimationDistanceGate(),p:{}});
  }
  const lilyGeo=own(new THREE.CircleGeometry(.48,16,.13,TAU-.4).rotateX(-Math.PI/2));
  const lilyMat=own(new THREE.MeshLambertMaterial({color:0x639e50,side:THREE.DoubleSide}));
  const frogRoot=group('Pond lily pads and frog');
  FROG_PADS.forEach(([x,z],i)=>{
    const leaf=new THREE.Mesh(lilyGeo,lilyMat);leaf.position.set(x,POND.waterY+.035,z);leaf.rotation.y=i*1.8;frogRoot.add(leaf);
    if(i===1)model(leaf,'lily bloom',[[0xf4a8ce,.22,.08,0,.11,.08,.11],[0xf6db78,.22,.13,0,.04,.045,.04]]);
  });
  const frog=group('Green frog',frogRoot);
  model(frog,'frog',[
    [0x72ad48,0,.12,0,.17,.13,.20],[0xa3cb65,0,.09,.11,.13,.075,.12],[0x72ad48,0,.19,.12,.16,.10,.13],
    ...[-1,1].flatMap(s=>[[0x55933f,s*.16,.07,-.05,.09,.07,.15],[0x70ac46,s*.11,.03,.14,.065,.035,.11],
      [0xc5df80,s*.105,.265,.14,.065,.065,.065],[0x302924,s*.105,.275,.194,.025,.029,.018]])
  ]);
  const squirrel=group('Apple tree squirrel');
  const squirrelBody=group('Squirrel animated body',squirrel);
  model(squirrelBody,'squirrel-body',[
    [0xb76f39,0,.16,0,.13,.15,.24],[0xe6b67f,0,.14,.14,.105,.11,.15],[0xb76f39,0,.26,.19,.12,.13,.11],[0xe6b67f,0,.22,.27,.08,.06,.065],
    ...[-1,1].flatMap(s=>[[0x96562d,s*.075,.39,.17,.038,.075,.038,'facet'],[0x302924,s*.09,.29,.25,.023,.025,.021]])
  ]);
  const squirrelLegs=[];
  for(const side of [-1,1])for(const front of [true,false]){
    const leg=group(front?'Squirrel foreleg':'Squirrel hindleg',squirrelBody);
    leg.position.set(side*.095,front?.14:.13,front?.14:-.13);
    model(leg,front?'squirrel-foreleg':'squirrel-hindleg',[
      [0xb76f39,0,-.054,0,front?.042:.063,.069,.049],
      [0x96562d,0,-.103,.031,.049,.031,.071]
    ]);
    squirrelLegs.push({leg,side,front});
  }
  const tail=group('Bushy squirrel tail',squirrelBody);tail.position.set(0,.17,-.19);
  model(tail,'squirrel-tail',[[0xa96232,0,.17,-.10,.14,.25,.14,'round',-.35],[0xc37e40,0,.35,-.08,.13,.20,.13,'round',.25]]);
  const sheep=[];
  for(let i=0;i<2;i++){
    const g=group('Hill sheep '+(i+1)),wool=i?0xe7d9c0:0xf3ecdc;
    model(g,'sheep-body-'+i,[[wool,0,.56,0,.39,.33,.54],
      ...[-1,1].flatMap(s=>[-.27,0,.27].map(z=>[wool,s*.26,.60,z,.23,.26,.25,'facet'])),
      [wool,0,.64,-.52,.13,.15,.15,'facet']]);
    const head=group('Grazing sheep head',g);head.position.set(0,.62,.39);
    model(head,'sheep-head',[[0x6e6255,0,0,.13,.18,.20,.22],[0xf4ebd9,0,.16,.08,.19,.13,.17,'facet'],
      ...[-1,1].flatMap(s=>[[0x6e6255,s*.21,.04,.08,.13,.055,.08,'facet'],[0x292725,s*.135,.04,.25,.027,.028,.026]])]);
    const legs=[];
    for(const x of [-.23,.23])for(const z of [-.30,.30]){
      const leg=group('Sheep leg',g);leg.position.set(x,.43,z);
      model(leg,'sheep-leg',[[0x746656,0,-.18,0,.066,.18,.065],[0x4f463e,0,-.36,.018,.075,.07,.085]]);
      legs.push(leg);
    }
    sheep.push({g,head,legs,gate:createAnimationDistanceGate(),p:{}});
  }
  const frogGate=createAnimationDistanceGate(),squirrelGate=createAnimationDistanceGate(),sp={};
  const normal=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3(),basis=new THREE.Matrix4();
  const foot=new THREE.Vector3(),orientation=new THREE.Quaternion();
  function alignSheep(s,p){
    sheepSurfaceNormal(p.x,p.z,ground,normal);
    forward.set(Math.sin(p.yaw),0,Math.cos(p.yaw));
    forward.addScaledVector(normal,-forward.dot(normal)).normalize();
    right.crossVectors(normal,forward).normalize();
    basis.makeBasis(right,normal,forward);
    s.g.quaternion.setFromRotationMatrix(basis);
    s.g.position.set(p.x,p.y,p.z);
    // Adapt each hip vertically to the small residual between the slope plane
    // and the actual sampled hoof contact. Keep the correction bounded.
    for(const leg of s.legs){
      orientation.copy(s.g.quaternion);
      foot.set(leg.position.x,0,leg.position.z).applyQuaternion(orientation).add(s.g.position);
      const correction=(ground(foot.x,foot.z)-foot.y)/normal.y;
      leg.position.y=.43+Math.max(-.12,Math.min(.12,correction));
    }
  }
  let elapsed=0,disposed=false,lastStill=null;
  function pose(dt,player,force=false){
    const still=Boolean(reducedMotion?.()),t=still?0:elapsed;
    force=force||still!==lastStill;lastStill=still;
    for(const c of clusters)if(force||(!still&&c.gate(dt,player,c.center)))c.pose(t,still);
    ducks.forEach((d,i)=>{
      const p=duckPose(i,t,d.p);d.g.position.set(p.x,p.y,p.z);d.g.rotation.y=p.yaw;
      if(force||(!still&&d.gate(dt,player,d.g.position)))d.head.rotation.x=still?0:.09*Math.sin(t*3+i);
    });
    const cycle=t%12,from=Math.floor(t/12)%2,to=1-from,f=ease(Math.max(0,Math.min(1,cycle-10)));
    const [fx,fz]=FROG_PADS[from],[tx,tz]=FROG_PADS[to];
    frog.position.set(fx+(tx-fx)*f,POND.waterY+.043+Math.sin(Math.PI*f)*.48,fz+(tz-fz)*f);
    frog.rotation.y=Math.atan2(tx-fx,tz-fz);
    if(force||(!still&&frogGate(dt,player,frog.position)))frog.scale.set(1,1+.12*Math.sin(t*3)*(1-Math.sin(Math.PI*f)),1);
    squirrelPose(t,ground,sp);squirrel.position.set(sp.x,sp.y,sp.z);
    squirrel.rotation.set(-Math.PI*.48*sp.climbBlend,sp.yaw,0,'YXZ');
    if(force||(!still&&squirrelGate(dt,player,squirrel.position))){
      const stride=t*(sp.climb?11:17)*(sp.descending?-1:1);
      const power=still?0:1;
      squirrelBody.position.y=power*(sp.climb?.008:.028)*Math.sin(stride*2)**2;
      squirrelBody.rotation.x=power*(sp.climb?.035:.12)*Math.sin(stride);
      for(const {leg,side,front} of squirrelLegs){
        const phase=stride+(side===1?Math.PI:0)+(front?0:Math.PI);
        leg.rotation.x=power*Math.sin(phase)*(sp.climb?.74:.85);
        leg.rotation.z=power*side*(sp.climb?.26+.15*Math.cos(phase):.08);
      }
      tail.rotation.x=power*Math.sin(stride*.5)*.32;
      tail.rotation.z=power*Math.sin(stride*.35)*.18;
    }
    sheep.forEach((s,i)=>{
      const period=t%18,walk=Math.floor(t/18)*10+Math.min(period,10);
      const p=sheepPose(i,walk,ground,s.p);alignSheep(s,p);
      if(force||(!still&&s.gate(dt,player,s.g.position))){
        const graze=period>=10;s.head.rotation.x=graze?.85+.1*Math.sin(t*3):0;
        s.legs.forEach((leg,j)=>leg.rotation.x=graze||still?0:Math.sin(t*6+(j===0||j===3?0:Math.PI))*.32);
      }
    });
  }
  function reset(){elapsed=0;pose(0,null,true);}
  reset();
  const waterActors = {ducks:ducks.map(d=>d.g),frog};
  return {waterActors,update(dt,player){if(disposed||!Number.isFinite(dt)||dt<=0)return;elapsed+=dt;pose(dt,player);},reset,
    unload(){if(disposed)return;disposed=true;root.removeFromParent();for(const r of resources)r.dispose();}};
}
