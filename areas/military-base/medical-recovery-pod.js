import { createMilitaryHuman } from './humanoid.js';

// Fictional medical pod, replacing one conventional examination bed.
// No new gameplay action or light sources; opaque geometry is batched.
const white=0xe5efeb,steel=0x829b9e,dark=0x2d4a56,teal=0x5b9a96,cyan=0x71efff,green=0x86efb9;
export function buildMedicalRecoveryPod(kit,moving,parent,x,z,{hasPower=()=>false,reducedMotion=()=>false}={}){
  const {THREE,group,box,part,beam,solid}=kit,{add}=moving;
  const pod=group('Medical Recovery Pod',x,0,z,0,parent);
  box(pod,dark,0,.19,0,1.38,.35,2.32);
  part(pod,'mechArmor',steel,0,.50,0,1.60,.62,2.55);
  box(pod,white,0,.81,0,1.62,.20,2.56);
  box(pod,teal,0,.94,0,1.28,.13,2.15);
  box(pod,white,0,1.025,-.76,.77,.09,.39);
  for(const side of [-1,1]){
    box(pod,white,side*.76,1.04,0,.17,.23,2.50);
    box(pod,dark,side*.825,.52,0,.032,.21,1.94);
    box(pod,steel,side*.84,.54,0,.033,.045,1.68);
    for(let k=0;k<5;k++)box(pod,dark,side*.86,.35,-.85+k*.42,.035,.08,.19);
    for(const zz of [-1.05,1.05]){
      box(pod,dark,side*.61,.11,zz,.31,.16,.33);
      box(pod,steel,side*.61,.08,zz,.35,.09,.37);
    }
  }
  solid(pod,0,0,1.75,2.62,1.89);
  // Rounded transparent canopy, a single low-poly open half cylinder.
  // The cylinder axis is rotated along the bed, upper half only.
  const geo=new THREE.CylinderGeometry(1,1,1,18,1,true,Math.PI/2,Math.PI);
  geo.rotateX(Math.PI/2);
  const canopy=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({
    color:0x8ecedb,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide,shininess:70
  }));
  canopy.name='Recovery pod transparent canopy';
  canopy.scale.set(.79,.68,2.25);canopy.position.set(0,1.09,0);pod.add(canopy);
  // Reinforced end caps and curved ribs follow the transparent shell.
  for(const zz of [-1.13,1.13]){
    for(let k=0;k<12;k++){
      const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
      beam(pod,steel,[.81*Math.cos(a),1.09+.69*Math.sin(a),zz],
        [.81*Math.cos(b),1.09+.69*Math.sin(b),zz],.065);
    }
    box(pod,white,0,1.02,zz,.99,.22,.16);
  }
  for(const side of [-1,1])box(pod,steel,side*.74,1.31,0,.068,.085,2.22);
  // A fully clothed patient lies beneath the scanning canopy.
  const patient=group('Recovery pod patient',0,1.09,.79,0,pod);
  patient.rotation.x=-Math.PI/2;
  createMilitaryHuman(kit,moving,patient,{
    id:'hospital-recovery-patient',body:{preset:'normal',height:1.62},
    skin:{color:'#ae7956'},face:{preset:'oval',expression:'neutral'},
    hair:{style:'buzz_cut',color:'#382e29'},
    clothing:{top:{style:'long_sleeve_shirt',color:'#c2dedc'},bottom:{style:'trousers',color:'#b8d4d6'},footwear:{style:'boots',color:'#829c9f'}}
  },{});
  // Side-mounted vital monitor faces the aisle rather than the wall.
  const monitor=group('Recovery pod vital signs monitor',1.01,0,.86,-Math.PI/2,pod);
  part(monitor,'drum',steel,0,.76,0,.085,1.46,.085);
  box(monitor,dark,0,1.64,0,.71,.47,.14);
  box(monitor,0x214451,0,1.64,.078,.63,.39,.025);
  solid(monitor,0,0,.78,.35,1.90);
  const monitorPower=group('Recovery monitor powered display',0,0,0,0,monitor);
  const points=[[-.28,1.66,.104],[-.19,1.66,.104],[-.13,1.72,.104],[-.08,1.53,.104],[-.02,1.81,.104],[.04,1.65,.104],[.12,1.65,.104],[.17,1.70,.104],[.24,1.66,.104]];
  for(let i=1;i<points.length;i++)moving.beam(monitorPower,green,points[i-1],points[i],.014);
  for(let i=0;i<3;i++)add(monitorPower,'box',cyan,-.17,1.52+i*.045,.104,.18+i*.035,.013,.012,[],true);
  add(monitorPower,'box',green,.26,1.48,.103,.045,.035,.016,[],true);
  const cursor=group('Recovery monitor scan cursor',0,1.66,.12,0,monitorPower);
  add(cursor,'box',cyan,0,0,0,.016,.32,.013,[],true);
  const status=group('Recovery pod status lights',0,0,0,0,pod);
  for(const side of [-1,1]){
    add(status,'box',cyan,side*.848,.60,0,.019,.065,1.82,[],true);
    add(status,'box',green,side*.71,.82,1.29,.18,.055,.035,[],true);
  }
  const standby=group('Recovery pod standby indicator',0,.82,1.292,0,pod);
  add(standby,'box',0xe6b464,0,0,0,.14,.055,.025,[],true);
  // Thin translucent cross-section sweeps head-to-foot and back. Its
  // curved outline remains aligned with the canopy instead of a box beam.
  const scanner=group('Recovery pod body scanner',0,1.09,0,0,pod);
  const vertices=[];
  for(let k=0;k<24;k++){
    const a=k*Math.PI/24,b=(k+1)*Math.PI/24;
    vertices.push(.77*Math.cos(a),.66*Math.sin(a),0,.77*Math.cos(b),.66*Math.sin(b),0);
  }
  vertices.push(-.77,0,0,.77,0,0);
  const lineGeo=new THREE.BufferGeometry();
  lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const scanLine=new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({color:cyan,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  scanLine.name='Recovery pod luminous scan outline';scanner.add(scanLine);
  const scanShape=new THREE.Shape();
  scanShape.moveTo(-.77,0);
  for(let k=24;k>=0;k--){const a=k*Math.PI/24;scanShape.lineTo(.77*Math.cos(a),.66*Math.sin(a));}
  scanShape.lineTo(-.77,0);
  const scanPlane=new THREE.Mesh(new THREE.ShapeGeometry(scanShape),
    new THREE.MeshBasicMaterial({color:cyan,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}));
  scanPlane.name='Recovery pod translucent scan plane';scanner.add(scanPlane);
  let lastTick=-1,lastPower=null,lastReduced=null;
  function update(time=0){
    const powered=Boolean(hasPower()),quiet=Boolean(reducedMotion()),t=quiet?0:time;
    const tick=Math.floor(t*15);
    if(tick===lastTick&&powered===lastPower&&quiet===lastReduced)return;
    lastTick=tick;lastPower=powered;lastReduced=quiet;
    scanner.visible=powered;monitorPower.scale.setScalar(powered?1:0);
    status.scale.setScalar(powered?1:0);standby.scale.setScalar(powered?0:1);
    // A full back-and-forth sweep takes six seconds.
    scanner.position.z=-.99+1.98*(.5-.5*Math.cos(t*Math.PI/3));
    cursor.position.x=-.28+(t*.28% .56);
    scanPlane.material.opacity=quiet?.13:.10+.04*Math.sin(t*2);
  }
  update(0);
  return {update};
}
