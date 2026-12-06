import {actionEnvelope,arc,rockingAngle,orbitPoint,wave} from '../../core/object-animation.js';
import {createInteractionSequence,sequenceProgress} from '../../core/interaction-sequence.js';
import {addGroup} from '../../core/geometry.js';

// All moving parts are local pivots; the placed roots never change position.
export function addPondExtras(THREE,{scene,mesh,matte,round,box,facet=round,batchParts,add,water,ripples,playCue,reducedMotion=()=>false}){
  const turtle=addGroup(THREE,scene,'Large turtle'),green=matte(0x76a851),shell=matte(0x526d36);
  mesh(round,matte(0xb49b59),0,.19,0,.65,.19,.78,turtle);
  mesh(round,shell,0,.37,0,.62,.42,.74,turtle);
  // Broad flattened scutes follow the dome, with a distinct central plate.
  mesh(facet,matte(0x879e4d),0,.73,0,.25,.065,.30,turtle);
  for(let i=0;i<8;i++){
    const a=i*Math.PI*2/8,x=Math.cos(a),z=Math.sin(a);
    const plate=mesh(facet,matte(i%2?0x829746:0x95a85c),x*.38,.59,z*.46,.20,.065,.23,turtle);
    plate.rotation.z=-x*.40;plate.rotation.x=z*.40;plate.rotation.y=-a;
  }
  const limbs=addGroup(THREE,turtle,'Turtle retractable limbs');
  mesh(round,green,0,.22,.67,.13,.14,.28,limbs);
  mesh(round,green,0,.27,.85,.25,.23,.30,limbs);
  mesh(round,matte(0xc2cb79),0,.17,.92,.20,.09,.22,limbs);
  for(const side of [-1,1]){
    mesh(round,matte(0xf9f8e6),side*.15,.35,1.01,.077,.084,.065,limbs);
    mesh(round,matte(0x26342a),side*.15,.35,1.06,.036,.046,.029,limbs);
    for(const z of [-.44,.38]){
      const leg=mesh(round,green,side*.49,.13,z,.28,.135,.20,limbs);leg.rotation.y=side*(z>0?-.35:.35);
      for(let i=0;i<3;i++)mesh(round,matte(0xd1c58b),side*(.69+i*.025),.075,z+(i-1)*.09,.045,.035,.055,limbs);
    }
  }
  mesh(round,green,0,.12,-.73,.09,.075,.25,limbs);
  batchParts(turtle);add('pond-turtle',turtle,'land',.85,-2.1,-5.1,{yaw:.2});

  const koi=addGroup(THREE,scene,'Three koi group'),fish=[];
  for(const [i,x,z] of [[0,-.53,-.16],[1,.49,-.12],[2,0,.53]]){
    const root=addGroup(THREE,koi,'Koi '+(i+1),x,0,z);
    const colors=[0xf4ebdf,0xf4bd55,0xf0e5d2],c=matte(colors[i]),spot=matte(i===1?0xf18b36:0xdf6737);
    mesh(round,c,0,0,0,.15,.15,.35,root);
    mesh(round,c,0,-.01,.23,.145,.13,.17,root);
    mesh(round,c,0,0,-.24,.10,.10,.22,root);
    for(const [px,pz,sx] of [[-.035,.16,.115],[.045,-.065,.10],[-.025,-.23,.075]])
      mesh(round,spot,px,.105,pz,sx,.055,.12,root);
    mesh(round,matte(0xd66e38),0,.145,-.07,.035,.085,.19,root);
    const tail=addGroup(THREE,root,'Koi tail',0,0,-.37);
    for(const side of [-1,1]){
      const fin=mesh(round,matte(0xe9ad67),side*.09,0,-.13,.12,.035,.21,tail);fin.rotation.y=-side*.55;
      mesh(round,matte(0x302b29),side*.13,.045,.27,.030,.030,.032,root);
      const pectoral=mesh(round,matte(0xe8ab65),side*.17,-.025,.06,.19,.027,.105,root);pectoral.rotation.y=side*.4;
    }
    mesh(round,matte(0xe9a16a),0,-.015,.385,.075,.035,.028,root);
    batchParts(root);root.rotation.y=i*.7;fish.push({root,tail,x,z,yaw:i*.7});
  }
  const koiTarget=add('pond-koi',koi,'water',.98,1.1,-1.5,{positionOffset:-.035});

  const boat=addGroup(THREE,scene,'Toy sailboat'),body=addGroup(THREE,boat,'Rocking sailboat');
  mesh(round,matte(0xbe8552),0,.12,0,.34,.17,.65,body);
  mesh(round,matte(0xf3c77e),0,.25,0,.30,.07,.56,body);
  mesh(box,matte(0x936d45),0,.69,0,.055,.98,.055,body);
  const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(.45,0);sail.lineTo(0,.72);sail.closePath();
  const sm=new THREE.Mesh(new THREE.ShapeGeometry(sail),new THREE.MeshLambertMaterial({color:0xf5d77e,side:THREE.DoubleSide}));
  sm.position.set(0,.42,0);body.add(sm);
  batchParts(body);add('pond-boat',boat,'water',.66,3.8,1.85);

  let times=[0,0,0],clock=0;
  const jumpDuration=.85,jumpSpacing=.95,jumpEnd=jumpSpacing*2+jumpDuration;
  const landed=[];
  const koiSequence=createInteractionSequence({duration:jumpEnd,available:()=>koi.visible,
    markers:fish.map((f,i)=>({at:i*jumpSpacing+jumpDuration,run:()=>landed.push(f)}))});
  const placeKoi=koiTarget.place;
  koiTarget.place=point=>{const placed=placeKoi(point);if(placed){koiSequence.reset();times[1]=0;pose();}return placed;};
  function onWaterTap(){
    if(!koiSequence.start())return false;
    times[1]=koiSequence.time;return true;
  }
  const roots=[turtle,koi,boat];
  function emit(root){ripples?.emit(root.position.x,root.position.z,{radius:.7,duration:1.1,strength:.55});}
  function pose(){
    const t=times[0],retract=t?actionEnvelope(t,2.4,1/3,.5):0;
    limbs.scale.setScalar(1-.82*retract);
    fish.forEach((f,i)=>{
      const phase=times[1]-(i*jumpSpacing),u=sequenceProgress(times[1],i*jumpSpacing,jumpDuration);
      const jump=phase>0&&phase<jumpDuration?arc(u):0;
      const angle=i*Math.PI*2/3+clock*.48;
      const p=orbitPoint(angle,.48);f.root.position.x=p.x;f.root.position.z=p.z;
      f.root.rotation.y=Math.PI/2+angle;
      f.root.position.y=(reducedMotion()?.55:1)*jump*.8;
      f.root.rotation.x=jump*.4*Math.cos(Math.PI*u);
      f.tail.rotation.y=wave(clock,5,.22,i);
    });
    const k=times[2]?arc(times[2]/1.8):0;
    body.rotation.z=rockingAngle(times[2],11,reducedMotion()?.10:.32,k);
    body.rotation.x=.12*k*Math.cos(times[2]*7);body.position.y=-.19*k;
  }
  pose();
  return {onWaterTap,tapTargets:roots.map((root,i)=>({id:['tap-pond-turtle','tap-pond-koi','tap-pond-boat'][i],sceneId:'duck-pond',object:root,active:i!==1,onTap(){
    if(!root.visible||i===1)return false;times[i]=.001;if(i)emit(root);return true;
  }})),update(dt){
    if(!reducedMotion())clock+=dt;
    times=times.map((t,i)=>i===1?t:t&&t+dt<[2.4,jumpEnd,1.8][i]?t+dt:0);
    koiSequence.update(dt);times[1]=koiSequence.time;
    pose();
    for(const f of landed){
      const p=f.root.getWorldPosition(new THREE.Vector3());
      ripples?.emit(p.x,p.z,{radius:.7,duration:1.1,strength:.55});
    }
    landed.length=0;
  },reset(){times=[0,0,0];clock=0;koiSequence.reset();landed.length=0;pose();},captureState(){return {times:[...times],clock};},restoreState(s){times=s?.times??[0,0,0];clock=s?.clock??0;koiSequence.restoreState(times[1]);times[1]=koiSequence.time;landed.length=0;pose();}};

}

export function createPondDragonfly(THREE,{parent,mesh,matte,round}){
  const root=addGroup(THREE,parent,'Lily dragonfly',0,.45,0);
  mesh(round,matte(0x358bad),0,0,0,.065,.06,.25,root);
  mesh(round,matte(0x398d62),0,.02,.21,.10,.085,.10,root);
  const wings=[];
  for(const s of [-1,1])for(const z of [-.10,.10]){
    const pivot=addGroup(THREE,root,'Dragonfly wing',0,0,z);
    const wing=mesh(round,matte(0xc9eef1),s*.20,0,0,.24,.024,.08,pivot);wing.rotation.y=s*z*2;
    wings.push({pivot,s});
  }
  return {root,wings};
}
