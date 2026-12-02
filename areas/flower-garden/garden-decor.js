import { createAnimationDistanceGate } from '../../core/animation-distance.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { seededRandom } from '../../core/random.js';

export const WINDMILL_SITE={x:4.3,z:25.5};
export const SWING_SITE={x:-4.9,z:16.4,treeX:-7.3,pivot:3.45,rope:2.78};
export const PICNIC_SITE={x:-6.2,z:23.9};
export function inwardYaw(x,z){return Math.atan2(-x,-z);}
// Seeded, irregular clumps with a minimum stem spacing, independent of other props.
export function sunflowerLayout(){
  const random=seededRandom(38051), plants=[];
  // Spread from the eastern garden to both cave approaches. Each ellipse
  // stays outside the rock shell, animal pens and the cave entrance corridor.
  const clusters=[
    [18.4,-4.5,2.0,1.7],
    [19.3,-9.3,1.9,2.0],
    [20.0,-14.0,1.5,2.1],
    [20.2,-20.3,1.4,1.15],
    [20.2,-26.2,1.4,.8],
    [-3.2,-20.0,1.7,1.0],
    [-3.0,-25.8,1.6,1.0]
  ];
  for(let attempt=0;attempt<4000&&plants.length<30;attempt++){
    const [cx,cz,rx,rz]=clusters[attempt%clusters.length];
    const a=random()*Math.PI*2,d=Math.sqrt(random());
    const x=cx+Math.cos(a)*rx*d,z=cz+Math.sin(a)*rz*d;
    // Keep both entrance walkways (and their player clearance) flower-free.
    if((x<.44&&Math.abs(z+23.05)<1.6)||(x>17.7&&Math.abs(z+23.56)<1.6))continue;
    if(plants.some(p=>Math.hypot(p.x-x,p.z-z)<.46))continue;
    const h=.78+random()*1.28,r=.15+random()*.19;
    plants.push({x,z,h,r,yaw:inwardYaw(x,z)+(random()-.5)*1.05});
  }
  return plants;
}
export function swingPose(angle,out){
  out.y=SWING_SITE.pivot-SWING_SITE.rope*Math.cos(angle);
  out.z=-SWING_SITE.rope*Math.sin(angle);
  return out;
}

export function addGardenDecor(THREE,{scene,camera,mesh,box,facet,matte,batchParts,instances,getTerrainHeight:ground,obstacles,collision,reducedMotion,signal}){
  const random=seededRandom(72301),TAU=Math.PI*2;
  const root=new THREE.Group();root.name='Flower Garden decorative landmarks';scene.add(root);
  const mats=new Map();
  const color=hex=>{if(!mats.has(hex))mats.set(hex,matte(hex));return mats.get(hex);};
  const round=new THREE.SphereGeometry(1,10,6),cylinder=new THREE.CylinderGeometry(1,1,1,10),
    taper=new THREE.CylinderGeometry(.72,1,1,10),cone=new THREE.ConeGeometry(1,1,10),
    mushroomCap=new THREE.SphereGeometry(1,10,6,0,TAU,0,Math.PI/2);
  function group(name,x=0,y=0,z=0,parent=root){
    const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  function part(parent,hex,x,y,z,sx,sy,sz,geo=box,shadow=false){
    return mesh(geo,color(hex),x,y,z,sx,sy,sz,parent,shadow);
  }
  function beam(parent,hex,a,b,r,geo=cylinder){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start),mid=start.clone().addScaledVector(v,.5);
    const m=part(parent,hex,mid.x,mid.y,mid.z,r,v.length(),r,geo);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
  }

  // Hilltop wooden windmill: the foundation extends down into the slope.
  const {x:wx,z:wz}=WINDMILL_SITE,wy=ground(wx,wz);
  const mill=group('Large wooden windmill',wx,wy,wz);
  mill.rotation.y=inwardYaw(wx,wz);
  part(mill,0x8c8779,0,-.37,0,1.35,1.15,1.35,cylinder,true);
  part(mill,0xd8b47b,0,1.65,0,1.05,3.3,1.05,taper,true);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    part(mill,0x986541,Math.sin(a)*.82,1.65,Math.cos(a)*.82,.08,3.22,.09).rotation.y=a;
  }
  part(mill,0xa36a45,0,3.25,0,.84,.22,.84,cylinder,true);
  part(mill,0xa75046,0,3.92,0,1.04,1.35,1.04,cone,true);
  part(mill,0x75503a,0,.65,1.015,.54,1.25,.08);
  part(mill,0xe6c083,.18,.68,1.075,.065,.065,.045,round);
  for(const y of [1.75,2.54]){
    part(mill,0x78543c,0,y,.92-y*.035,.42,.49,.11);
    part(mill,0x9fc9cf,0,y,.99-y*.035,.32,.37,.045);
  }
  batchParts(mill);
  const rotor=group('Large windmill rotating sails',0,2.95,1.17,mill);
  const sailColors=[0xf2e6c7,0xe8d6a8];
  for(let i=0;i<4;i++){
    const arm=group('Windmill sail '+(i+1),0,0,0,rotor);arm.rotation.z=i*Math.PI/2;
    part(arm,0x79553b,0,1.22,0,.12,2.48,.13);
    for(let j=0;j<5;j++){
      part(arm,sailColors[i%2],.22,.65+j*.29,.035,.42,.24,.05);
      part(arm,0xa67d54,.22,.51+j*.29,.068,.49,.035,.035);
    }
    part(arm,0x976a45,.46,1.24,.055,.055,1.62,.055);
    batchParts(arm);
  }
  part(rotor,0x9a6340,0,0,.12,.22,.22,.15,round);
  obstacles.push(collision(wx,wz,2.12,2.12,wy+3.2));

  const pinwheels=[];
  const wheelColors=[0xe97884,0xf3c65b,0x7cb9dc,0x9f87d7,0x80c88a,0xef9d60];
  const pins=[[2.5,24.2],[3.0,27.4],[5.8,27.1],[6.1,24.6],[3.9,23.1],[6.0,22.8]];
  const pinGeo=new THREE.BufferGeometry();
  pinGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.08,.37,0,.32,.20,.08,0,0,0,.32,.20,.08,.23,.04,.10],3));
  pinGeo.computeVertexNormals();
  const pinMat=wheelColors.map(hex=>new THREE.MeshLambertMaterial({color:hex,side:THREE.DoubleSide}));
  pins.forEach(([x,z],i)=>{
    const y=ground(x,z),h=.82+(i%3)*.15;
    const post=group('Colorful garden pinwheel '+(i+1),x,y,z);
    post.rotation.y=inwardYaw(x,z);
    part(post,0xa27b4b,0,h/2,0,.035,h,.035,cylinder);
    const spin=group('Pinwheel rotor',0,h,.045,post);
    for(let j=0;j<4;j++){
      const wing=new THREE.Mesh(pinGeo,pinMat[(i+j)%pinMat.length]);
      wing.rotation.z=j*Math.PI/2;spin.add(wing);
    }
    part(spin,0xffe6a5,0,0,.11,.065,.065,.065,round);
    pinwheels.push({spin,position:new THREE.Vector3(x,y+h,z),gate:createAnimationDistanceGate(),speed:1.25+i*.17});
  });

  // Sunflowers face the central garden. Instance the four geometry types.
  const stems=[],leaves=[],centers=[],petals=[];
  for(const {x,z,h,r,yaw} of sunflowerLayout()){
    const y=ground(x,z),c=Math.cos(yaw),s=Math.sin(yaw),size=r/.23;
    stems.push([x,y+h/2,z,.026*size,h,.026*size,0,0,x,y,z]);
    for(const [side,height] of [[-1,.47],[1,.68]]){
      leaves.push([x+side*.13*size*c,y+h*height,z-side*.13*size*s,.21*size,.045,.10*size,yaw+side*.3,side*.12,x,y,z]);
    }
    centers.push([x+s*.045,y+h,z+c*.045,r*.79,r*.79,.075*size,yaw,0,x,y,z]);
    for(let j=0;j<10;j++){
      const a=j*TAU/10,dx=Math.cos(a)*r;
      petals.push([x+dx*c,y+h+Math.sin(a)*r,z-dx*s,.10*size,.12*size,.043*size,yaw,0,x,y,z]);
    }
  }
  // Preserve the previous random stream for mushroom sizes.
  for(let i=0;i<120;i++)random();
  instances(cylinder,color(0x648b42),stems,null,false,0,true,true);
  instances(facet,color(0x7fa64a),leaves,null,false,0,true,true);
  instances(round,color(0x78512e),centers,null,false,0,true,true);
  instances(round,color(0xf5c94e),petals,null,false,0,true,true);

  const capRows=[],stemRows=[],dotRows=[],capColors=[];
  const mushColors=[0xe77784,0xf1a253,0xab8bd2,0x72b6c5,0xe5ca65];
  const sites=[[-15.8,-3.2],[-20.2,4.4],[14.6,-6.8],[-7.3,16.4],[20.5,16.4]];
  sites.forEach(([cx,cz],i)=>{
    for(let j=0;j<5;j++){
      const a=j*TAU/5+i*.6,r=.76+j*.12;
      // Keep the mushroom patch away from the swing corridor to the east of its trunk.
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      if(i===3&&x>cx+.25)continue;
      const y=ground(x,z),s=.16+random()*.13,h=s*1.65;
      stemRows.push([x,y+h/2,z,s*.29,h,s*.29]);
      capRows.push([x,y+h,z,s,s*.66,s]);capColors.push(new THREE.Color(mushColors[(i+j)%mushColors.length]));
      for(let k=0;k<3;k++){
        const a=k*TAU/3+j;dotRows.push([x+Math.cos(a)*s*.48,y+h+s*.59,z+Math.sin(a)*s*.48,.032,.016,.032]);
      }
    }
  });
  instances(cylinder,color(0xf3e5cb),stemRows,null,false,0,true);
  instances(mushroomCap,color(0xffffff),capRows,capColors,false,0,true);
  instances(round,color(0xfff5df),dotRows,null,false,0,true);

  // A dedicated broad-canopy tree with a branch extending over the swing seat.
  const sx=SWING_SITE.x,sz=SWING_SITE.z,tx=SWING_SITE.treeX,sy=ground(sx,sz),ty=ground(tx,sz);
  const tree=group('Large swing tree',tx,ty,sz);
  const bark=0x89603d;
  part(tree,bark,0,1.92,0,.53,3.84,.53,taper,true);
  beam(tree,bark,[0,2.7,0],[.80,4.2,-.20],.24);
  beam(tree,bark,[0,2.85,0],[-.90,4.0,.45],.23);
  const branchY=sy-ty+SWING_SITE.pivot+.12;
  beam(tree,bark,[.03,branchY,0],[3.05,branchY,0],.19);
  beam(tree,bark,[.17,2.55,0],[1.45,branchY,0],.14);
  for(const [x,y,z,a,b,c] of [[0,4.25,0,1.85,1.25,1.55],[-1.2,4.2,.4,1.35,1.0,1.25],[1.4,4.38,-.1,1.45,1.0,1.25],[2.4,4.3,0,1.15,.9,1.1],[.3,5.05,-.4,1.35,.9,1.3]]){
    part(tree,x>1?0x82a85a:0x68954e,x,y,z,a,b,c,facet,true);
  }
  batchParts(tree);
  obstacles.push(collision(tx,sz,1.05,1.05,ty+3.9));
  const swingRoot=group('Tree swing pivot',sx,sy+SWING_SITE.pivot,sz);
  const rope=SWING_SITE.rope;
  for(const side of [-1,1]){
    part(swingRoot,0xc8ab76,side*.43,-rope/2,0,.025,rope,.025,cylinder);
    part(swingRoot,0xa67d48,side*.43,-rope+.05,0,.075,.10,.075,round);
  }
  part(swingRoot,0xad7549,0,-rope,0,1.03,.12,.43);
  for(const z of [-.14,0,.14])part(swingRoot,0xd3a26b,0,-rope+.064,z,.98,.012,.125);
  batchParts(swingRoot);
  const view=new THREE.PerspectiveCamera(camera?.fov??67,camera?.aspect??1,camera?.near??.07,180);
  const pose={},gate=createAnimationDistanceGate();
  const clamp=THREE.MathUtils.clamp;
  let release,angle=0,elapsed=0,rideTime=0,stopping=false,lookYaw=0,lookPitch=0,amplitude=0,disposed=false;
  function applySwing(a){
    angle=a;swingRoot.rotation.x=a;
    swingPose(a,pose);
    view.position.set(sx,sy+pose.y+.83,sz+pose.z);
    view.rotation.set(lookPitch-a*.24,lookYaw,0,'YXZ');view.updateMatrixWorld();
  }
  const stopPrompt={label:'Get off swing',silent:true,act(){if(release&&!stopping){stopping=true;}}};
  const swing={
    x:sx,z:sz,anchorY:sy+.83,radius:2.0,label:'Ride the tree swing',silent:true,
    get active(){return !release&&!signal?.aborted&&!disposed;},
    reachable(p){return Math.abs(p.y-ground(p.x,p.z)-EYE_HEIGHT)<.65;},
    act({guideCamera}={}){
      if(!this.active||!guideCamera)return;
      lookYaw=0;lookPitch=0;rideTime=0;amplitude=0;stopping=false;applySwing(0);
      release=guideCamera((dx,dy)=>{lookYaw-=dx;lookPitch=clamp(lookPitch-dy,-1.15,1.15);applySwing(angle);},{camera:view,prompt:stopPrompt});
    }
  };

  // Picnic: terrain-following checker mat, wicker basket and food props.
  const {x:px,z:pz}=PICNIC_SITE,py=ground(px,pz);
  const picnic=group('Garden picnic spread',px,py,pz);
  const blanketW=3.2,blanketD=2.5,cols=8,rows=6,positions=[],colors=[],indices=[];
  const tint=new THREE.Color();
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=-blanketW/2+i*blanketW/cols,z=-blanketD/2+j*blanketD/rows;
    const x2=x+blanketW/cols,z2=z+blanketD/rows,k=positions.length/3;
    tint.setHex((i+j)%2?0xf6e5c9:(i%2?0xe99897:0xd66e76));
    for(const [a,b] of [[x,z],[x2,z],[x,z2],[x2,z2]]){
      positions.push(a,ground(px+a,pz+b)-py+.028,b);colors.push(tint.r,tint.g,tint.b);
    }
    indices.push(k,k+2,k+1,k+1,k+2,k+3);
  }
  const matGeo=new THREE.BufferGeometry();matGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  matGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));matGeo.setIndex(indices);matGeo.computeVertexNormals();
  const blanket=new THREE.Mesh(matGeo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  blanket.name='Checked picnic blanket';picnic.add(blanket);
  function place(name,x,z){return group(name,x,ground(px+x,pz+z)-py+.045,z,picnic);}
  const basket=place('Wicker picnic basket',-.96,-.65);
  part(basket,0xb7844f,0,.18,0,.42,.36,.31,cylinder);
  for(let i=0;i<4;i++)part(basket,i%2?0xd0a36a:0x95663e,0,.075+i*.075,0,.435,.026,.325,cylinder);
  part(basket,0xe5c798,0,.37,0,.44,.055,.33,cylinder);
  const handle=new THREE.TorusGeometry(.30,.035,5,12,Math.PI);
  part(basket,0xb07a46,0,.39,0,1,1,1,handle);
  part(basket,0xe99e91,.19,.39,.07,.26,.04,.28);
  batchParts(basket);
  const plate=place('Sandwich and bread plate',.42,.48);
  part(plate,0xf9efe1,0,.035,0,.40,.065,.40,cylinder);
  for(const [x,z,a] of [[-.14,0,.15],[.17,.02,-.35]]){
    const sandwich=group('Sandwich',x,.075,z,plate);sandwich.rotation.y=a;
    part(sandwich,0xd9a66d,0,.045,0,.25,.07,.20);
    part(sandwich,0x7ea756,0,.091,0,.26,.027,.21);
    part(sandwich,0xe98b73,0,.115,0,.23,.023,.19);
    part(sandwich,0xf0c58b,0,.15,0,.25,.06,.20);
    batchParts(sandwich);
  }
  const fruit=place('Fruit plate',.68,-.53);
  part(fruit,0xf7e8d4,0,.032,0,.38,.06,.38,cylinder);
  for(const [i,[x,z]] of [[-.16,0],[.05,.1],[.17,-.12],[-.04,-.14]].entries()){
    const s=.11+(i%2)*.02;
    part(fruit,[0xc95349,0xf3ad42,0x83a852,0xe9a64d][i],x,.14,z,s,s,s,round);
    part(fruit,0x826044,x,.25,z,.022,.06,.022,cylinder);
  }
  for(let j=0;j<5;j++)part(fruit,0x9069ad,-.2+(j%3)*.07,.12+Math.floor(j/3)*.06,.19,.045,.045,.045,round);
  batchParts(fruit);
  for(const [i,[x,z]] of [[-.54,.60],[-.05,-.66]].entries()){
    const cup=place('Picnic drink '+(i+1),x,z);
    part(cup,i?0x8bc2d2:0xf5bd64,0,.14,0,.12,.28,.12,taper);
    part(cup,0xfff0d6,0,.285,0,.123,.025,.123,cylinder);
    part(cup,0xe88b82,.035,.35,0,.019,.16,.019,cylinder).rotation.z=-.13;
    batchParts(cup);
  }
  const bottle=place('Juice bottle',1.08,.35);
  part(bottle,0xefb35d,0,.22,0,.115,.44,.115,cylinder);
  part(bottle,0xf7d38b,0,.455,0,.075,.09,.075,cylinder);
  part(bottle,0x7bb3bb,0,.52,0,.078,.065,.078,cylinder);
  batchParts(bottle);

  function reset(){
    release?.();release=undefined;elapsed=rideTime=0;amplitude=0;stopping=false;lookYaw=lookPitch=0;
    applySwing(0);rotor.rotation.z=0;pinwheels.forEach(p=>p.spin.rotation.z=0);
  }
  reset();
  return {
    swing,reset,
    update(dt,player){
      if(disposed||signal?.aborted||!Number.isFinite(dt)||dt<=0)return;
      elapsed+=dt;const still=Boolean(reducedMotion?.());
      if(gate(dt,player,mill.position,still))rotor.rotation.z=still?0:elapsed*.42;
      pinwheels.forEach(p=>{if(p.gate(dt,player,p.position,still))p.spin.rotation.z=still?0:elapsed*p.speed;});
      if(!release)return;
      rideTime+=dt;
      amplitude=still?0:clamp(amplitude+(stopping?-dt:dt*.65),0,1);
      applySwing(.34*amplitude*Math.sin(rideTime*2.15));
      if(stopping&&amplitude===0){const end=release;release=undefined;applySwing(0);end();stopping=false;}
    },
    unload(){disposed=true;release=undefined;}
  };
}
