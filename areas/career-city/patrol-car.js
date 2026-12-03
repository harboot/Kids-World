// Patrol sedan with a low dashboard and removable upper cabin, all dimensions
// in vehicle-local metres. Positive Z is forward, like the emergency fleet.
export function addPatrolCarBody(THREE, kit, ground, {width,depth,color,parking}) {
  const {part,batchParts}=kit;
  const navy=0x263b58, graphite=0x29343d, silver=0xb6c5cc, ivory=0xe8e9e1;
  const window=0x527d91, black=0x202830;
  const upper=new THREE.Group();upper.name='Patrol car upper cabin';ground.add(upper);
  const interior=new THREE.Group();interior.name='Patrol car dashboard';ground.add(interior);
  const box=(p,t,x,y,z,w,h,d)=>part(p,'box',t,x,y,z,w,h,d);
  const w=width-0.24, half=depth/2;
  // A continuous faceted lower silhouette with taper at both ends. The hood
  // is a separate low slope; the passenger compartment is no longer solid.
  const profile=(p,t,rows)=>{
    const positions=[],indices=[];
    for(const [z,hw,lo,hi,topW] of rows)positions.push(-hw,lo,z,hw,lo,z,topW,hi,z,-topW,hi,z);
    for(let i=0;i<rows.length-1;i++)for(let e=0;e<4;e++){
      const a=i*4+e,b=i*4+(e+1)%4,c=a+4,d=b+4;
      indices.push(a,b,c,b,d,c);
    }
    const end=(rows.length-1)*4;
    indices.push(0,3,2,0,2,1,end,end+1,end+2,end,end+2,end+3);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color:t,flatShading:true}));
    p.add(mesh);return mesh;
  };
  profile(ground,color,[[-half+.10,w*.40,.40,.77,w*.37],[-1.75,w*.49,.39,.88,w*.46],
    [-.90,w*.50,.39,.85,w*.48],[.83,w*.50,.39,.85,w*.48],[1.70,w*.49,.39,.81,w*.46],
    [half-.10,w*.40,.42,.69,w*.37]]);
  profile(ground,color,[[.88,w*.46,.84,.97,w*.43],[1.72,w*.46,.80,.86,w*.43],
    [half-.12,w*.37,.69,.75,w*.35]]);
  profile(ground,ivory,[[-half+.12,w*.37,.77,.82,w*.35],[-1.78,w*.45,.86,.92,w*.43],
    [-1.04,w*.46,.85,.91,w*.43]]);
  for(const side of [-1,1]){
    const sx=side*(w/2+.01);
    // Four-door silhouette, side skirt, separate panels and handles.
    for(const z of [-.55,.49]){
      box(ground,ivory,sx,.91,z,.045,.28,1.00);
      box(ground,navy,sx+side*.027,.80,z+.50,.023,.27,.026);
      box(ground,graphite,sx+side*.032,1.00,z-.29,.045,.045,.17);
    }
    const emblem=part(ground,'gem',0xcba958,sx+side*.036,.91,.54,.047,.22,.20);
    emblem.rotation.x=.11;
    box(ground,graphite,side*w*.47,.46,0,.13,.12,2.1);
    box(ground,graphite,side*w*.50,1.10,.76,.18,.10,.14);
    box(ground,color,side*w*.54,1.15,.76,.23,.15,.26);
    box(ground,silver,side*w*.54,1.15,.616,.18,.10,.035);
    // Tapered fender trim stays below the driver's line of sight.
    for(const z of [-depth*.295,depth*.30]){
      box(ground,navy,side*w*.48,.70,z,.09,.09,.68);
    }
    const headlight=box(ground,0xfff0ba,side*w*.33,.74,half-.055,.43,.16,.10);
    headlight.rotation.y=side*.18;
    box(ground,0xf3f7ef,side*w*.33,.77,half+.005,.28,.055,.025);
    box(ground,0xc43c43,side*w*.35,.77,-half+.056,.40,.18,.12);
    box(ground,0xe9dfbd,side*w*.35,.755,-half-.01,.16,.060,.025);
  }
  for(const z of [-half+.07,half-.07]){
    box(ground,graphite,0,.46,z,w*.87,.18,.18);
    box(ground,silver,0,.52,z+(z>0?.09:-.09),w*.73,.06,.06);
  }
  box(ground,black,0,.70,half-.015,w*.43,.20,.085);
  for(let i=0;i<4;i++)box(ground,silver,0,.635+i*.043,half+.034,w*.39,.017,.018);
  box(ground,ivory,0,.62,-half-.032,.39,.14,.03);
  box(ground,graphite,0,.60,half+.09,.36,.105,.04);
  // Cabin: sloped windscreens and tapered side glass, hidden as one group.
  const roof=box(upper,color,0,1.66,-.16,w*.76,.11,1.56);roof.name='Cab roof';
  const glassPanel=(z,y,tilt,depthScale)=>{
    const panel=box(upper,window,0,y,z,w*.82,.65*depthScale,.055);panel.rotation.x=tilt;
    return panel;
  };
  glassPanel(.81,1.35,-.48,1);
  glassPanel(-1.03,1.35,.48,1);
  for(const side of [-1,1]){
    const sx=side*w*.405;
    for(const z of [-.61,.31]) {
      const sideGlass=box(upper,window,sx,1.35,z,.045,.48,.84);
      sideGlass.rotation.z=side*.18;
    }
    for(const [z,tilt] of [[.81,-.48],[-1.03,.48],[-.16,0]]){
      const p=box(upper,navy,sx,1.34,z,.095,.65,.10);p.rotation.x=tilt;p.rotation.z=side*.17;
    }
    box(upper,navy,sx,1.11,-.16,.065,.06,1.85);
  }
  // Dashboard deliberately below the eye line; instrument cluster faces -Z.
  box(interior,graphite,0,1.00,.65,w*.87,.22,.42);
  box(interior,navy,0,1.11,.72,w*.88,.075,.34);
  box(interior,black,-.44,1.19,.66,.60,.18,.21);
  box(interior,0x435866,-.44,1.19,.542,.54,.135,.03);
  for(let i=0;i<3;i++){
    const x=-.62+i*.18;
    part(interior,'wheel',0xb3d6d7,x,1.19,.516,.025,.102,.102).rotation.y=Math.PI/2;
    box(interior,black,x,1.19,.49,.014,.075,.015).rotation.z=(i-1)*.52;
  }
  box(interior,graphite,.12,1.125,.49,.36,.21,.12);
  box(interior,0x6eaaa8,.12,1.17,.416,.27,.12,.025);
  for(let i=0;i<3;i++)box(interior,[0x77b5ae,0xe1b366,0xc95a50][i],.035+i*.085,1.06,.404,.052,.044,.027);
  box(interior,black,.57,1.08,.422,.38,.095,.04);
  for(let i=0;i<3;i++)box(interior,silver,.57,1.05+i*.025,.396,.32,.010,.018);
  box(interior,graphite,0,.86,-.07,.28,.23,.89);
  box(interior,silver,0,1.02,-.13,.06,.13,.06);
  box(interior,black,0,1.10,-.13,.13,.07,.12);
  for(const x of [-.44,.44]){
    box(interior,graphite,x,.88,-.47,.56,.13,.60);
    const seat=box(interior,graphite,x,1.10,-.70,.54,.49,.13);seat.rotation.x=.10;
    box(interior,navy,x,1.37,-.73,.24,.14,.13);
  }
  const wheel=new THREE.Group();wheel.name='Patrol car steering wheel';
  wheel.position.set(-.44,1.17,.19);wheel.rotation.x=1.12;interior.add(wheel);
  const steering=new THREE.Group();wheel.add(steering);
  part(steering,'ring',black,0,0,0,.37,.39,.37);
  box(steering,graphite,0,0,0,.34,.027,.043);
  box(steering,graphite,0,0,.082,.035,.035,.17);
  part(steering,'disc',silver,0,.012,0,.095,.045,.095);
  batchParts(interior);batchParts(steering);batchParts(upper,[roof]);
  // Parked copies have the same detailed shell, no input or animated wheels.
  return {upper,roof,steer(value){steering.rotation.y=value*1.05;},reset(){steering.rotation.y=0;}};
}
