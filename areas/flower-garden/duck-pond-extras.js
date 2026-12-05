import {addGroup} from '../../core/geometry.js';

// All moving parts are local pivots; the placed roots never change position.
export function addPondExtras(THREE,{scene,mesh,matte,round,box,facet=round,batchParts,add,water,ripples,playCue,reducedMotion=()=>false}){
  const turtle=addGroup(THREE,scene,'Large turtle'),green=matte(0x76a851),shell=matte(0x526d36);
  mesh(round,shell,0,.35,0,.64,.43,.79,turtle);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    mesh(facet,matte(0x82964e),Math.cos(a)*.33,.57,Math.sin(a)*.40,.20,.12,.23,turtle);
  }
  const limbs=addGroup(THREE,turtle,'Turtle retractable limbs');
  mesh(round,green,0,.24,.82,.23,.20,.32,limbs);
  for(const s of [-1,1]){
    mesh(round,matte(0x26342a),s*.13,.32,1.02,.035,.047,.03,limbs);
    for(const z of [-.45,.42])mesh(round,green,s*.52,.13,z,.25,.13,.22,limbs);
  }
  mesh(round,green,0,.12,-.78,.10,.10,.22,limbs);
  batchParts(turtle);add('pond-turtle',turtle,'land',.85,-2.1,-5.1,{yaw:.2});

  const koi=addGroup(THREE,scene,'Three koi group'),fish=[];
  for(const [i,x,z] of [[0,-.53,-.16],[1,.49,-.12],[2,0,.53]]){
    const root=addGroup(THREE,koi,'Koi '+(i+1),x,0,z);
    const colors=[0xf38c43,0xf9f2dc,0xe9b441],c=matte(colors[i]),white=matte(0xfff0d1);
    mesh(round,c,0,0,0,.17,.14,.36,root);
    mesh(round,white,0,.09,.09,.13,.075,.14,root);
    mesh(round,matte(0xef713a),0,.085,-.17,.12,.07,.13,root);
    const tail=addGroup(THREE,root,'Koi tail',0,0,-.34);
    for(const s of [-1,1]){
      const fin=mesh(round,c,s*.10,0,-.10,.13,.035,.19,tail);fin.rotation.y=s*.5;
      mesh(round,matte(0x302b29),s*.12,.065,.23,.025,.025,.026,root);
      mesh(round,c,s*.17,0,.02,.16,.035,.12,root);
    }
    batchParts(root);root.rotation.y=i*.7;fish.push({root,tail,x,z,yaw:i*.7});
  }
  add('pond-koi',koi,'water',.98,1.1,-1.5,{positionOffset:-.035});

  const boat=addGroup(THREE,scene,'Toy sailboat'),body=addGroup(THREE,boat,'Rocking sailboat');
  mesh(round,matte(0xbe8552),0,.12,0,.34,.17,.65,body);
  mesh(round,matte(0xf3c77e),0,.25,0,.30,.07,.56,body);
  mesh(box,matte(0x936d45),0,.69,0,.055,.98,.055,body);
  const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(.45,0);sail.lineTo(0,.72);sail.closePath();
  const sm=new THREE.Mesh(new THREE.ShapeGeometry(sail),new THREE.MeshLambertMaterial({color:0xf5d77e,side:THREE.DoubleSide}));
  sm.position.set(0,.42,0);body.add(sm);
  batchParts(body);add('pond-boat',boat,'water',.66,3.8,1.85);

  let times=[0,0,0],clock=0;
  const roots=[turtle,koi,boat];
  function emit(root){ripples?.emit(root.position.x,root.position.z,{radius:.7,duration:1.1,strength:.55});}
  function pose(){
    const t=times[0],retract=t?Math.min(1,t*3,(2.4-t)*2):0;
    limbs.scale.setScalar(1-.82*retract);
    fish.forEach((f,i)=>{
      const phase=times[1]-(i*.22),u=Math.max(0,Math.min(1,phase/.85));
      const jump=phase>0&&phase<.85?Math.sin(Math.PI*u):0;
      f.root.position.y=(reducedMotion()?.55:1)*jump*.8;
      f.root.rotation.x=jump*.4*Math.cos(Math.PI*u);
      f.tail.rotation.y=.22*Math.sin(clock*5+i);
    });
    const k=times[2]?Math.sin(Math.PI*times[2]/1.8):0;
    body.rotation.z=(reducedMotion()?.10:.32)*k*Math.sin(times[2]*11);
    body.rotation.x=.12*k*Math.cos(times[2]*7);body.position.y=-.19*k;
  }
  return {tapTargets:roots.map((root,i)=>({id:['tap-pond-turtle','tap-pond-koi','tap-pond-boat'][i],sceneId:'duck-pond',object:root,onTap(){
    if(!root.visible)return false;times[i]=.001;if(i)emit(root);return true;
  }})),update(dt){clock+=dt;const old=times[1];times=times.map((t,i)=>t&&t+dt<[2.4,1.4,1.8][i]?t+dt:0);
    if(koi.visible&&old>0&&[.85,1.07,1.29].some(at=>old<at&&old+dt>=at))emit(koi);pose();
  },reset(){times=[0,0,0];clock=0;pose();},captureState(){return {times:[...times],clock};},restoreState(s){times=s?.times??[0,0,0];clock=s?.clock??0;pose();}};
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
