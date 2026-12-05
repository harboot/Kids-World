import { addGroup } from '../../core/geometry.js';
import { createPlacedDragTarget } from '../../core/object-placement.js';

export function addRabbitHillDecor(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,batchParts,constrainPosition,placement,playCue}){
  const props=[],watering=[];
  const droplet=new THREE.Object3D();
  const waterDuration=1.8;
  const waterCue=[
    [84,{wave:'noise',filter:'bandpass',q:.65,endPitch:75,duration:1.1,attack:.08,level:.12}],
    [91,{wave:'noise',q:.8,endPitch:82,duration:.9,attack:.06,level:.075},.55],
    [76,{duration:.18,level:.045},.18],[79,{duration:.22,level:.045},.5],
  ];
  function prop(id,x,z,margin,build){
    const root=addGroup(THREE,scene,id,x,ground(x,z),z);
    build(root);batchParts(root);
    const home=root.position.clone();
    const footprint=id==='picnic-set'?{halfX:1.28,halfZ:.88}:id.includes('pot')?.39:margin;
    const target=createPlacedDragTarget({id,sceneId:'rabbit-hill',object:root,surface:terrainMesh,placement,constrain:constrainPosition,footprint,margin});
    props.push({target,home});return root;
  }
  const cyl=new THREE.CylinderGeometry(1,1,1,12),taper=new THREE.CylinderGeometry(1,.72,1,12);
  const cream=matte(0xffedca),pink=matte(0xe77883),wood=matte(0xb57b48),green=matte(0x529b49);
  prop('picnic-set',5.0,2.45,1.25,g=>{
    mesh(box,pink,0,.045,0,2.55,.09,1.75,g);
    for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++)if((x+z)%2===0)
      mesh(box,cream,x*.49,.095,z*.54,.47,.015,.52,g);
    // Plates, sandwiches, fruit, juice bottles and cups stay with the blanket.
    for(const [x,z] of [[-.62,-.32],[.57,-.25]]){
      mesh(cyl,cream,x,.14,z,.38,.065,.38,g);
      for(let i=0;i<3;i++){
        mesh(box,i===1?green:matte(0xe2a855),x,.20+i*.065,z,.36,.06,.26,g).rotation.y=.22;
      }
    }
    for(const [x,z] of [[-.65,.47],[.05,.43],[.63,.42]]){
      mesh(taper,matte(0xffd15b),x,.27,z,.13,.33,.13,g);
      mesh(cyl,cream,x,.45,z,.14,.035,.14,g);
      mesh(box,pink,x+.05,.51,z,.025,.17,.025,g).rotation.z=-.25;
    }
    for(const [x,z,c] of [[0,-.49,0xe84e45],[.25,-.52,0xffaa36],[-.18,-.52,0x8fc65a]])
      mesh(round,matte(c),x,.22,z,.16,.17,.16,g);
    mesh(box,wood,1.0,.25,-.52,.31,.31,.38,g);
    mesh(box,cream,1.0,.42,-.52,.34,.045,.41,g);
  });
  function flowerPot(id,x,z,color){
    const root=prop(id,x,z,.45,g=>{
      mesh(taper,matte(0xc8784b),0,.26,0,.35,.50,.35,g);
      mesh(cyl,matte(0xe4955a),0,.50,0,.39,.10,.39,g);
      mesh(cyl,matte(0x795135),0,.56,0,.30,.035,.30,g);
      for(let i=0;i<3;i++){
        const dx=(i-1)*.17,h=.43+i*.1;
        mesh(box,green,dx,.56+h/2,0,.045,h,.045,g);
        for(let j=0;j<5;j++)mesh(round,matte(color),dx+Math.cos(j*Math.PI*2/5)*.13,.56+h+Math.sin(j*Math.PI*2/5)*.13,.01,.10,.10,.055,g);
        mesh(round,matte(0xffd454),dx,.56+h,.07,.085,.085,.06,g);
      }
    });
    // One preallocated, instanced shower per pot. Parent-local positions follow
    // the pot when it is moved; idle effects never render.
    const drops=new THREE.InstancedMesh(round,matte(0x69cef0),12);
    drops.name=id+' watering droplets';drops.visible=false;drops.frustumCulled=false;
    root.add(drops);
    const effect={id,root,drops,time:waterDuration};watering.push(effect);
  }
  flowerPot('decor-flower-pot',-5.8,1.9,0xef86b0);
  flowerPot('decor-yellow-pot',5.8,.55,0xffd344);
  prop('decor-mushrooms',-5.4,.5,.55,g=>{
    for(const [x,z,s] of [[-.25,.1,.32],[.2,-.1,.43],[.27,.27,.22]]){
      mesh(cyl,cream,x,s*.75,z,s*.23,s*1.5,s*.23,g);
      mesh(round,matte(0xe86551),x,s*1.45,z,s,s*.48,s,g);
      for(const dx of [-.45,.36])mesh(round,cream,x+dx*s,s*1.78,z+.13*s,.08,.035,.08,g);
    }
  });
  prop('decor-rocks',5.55,-1.1,.55,g=>{
    mesh(facet,matte(0x9faea0),-.23,.23,0,.40,.32,.35,g);
    mesh(facet,matte(0xb7b9a6),.27,.15,.13,.30,.24,.26,g);
  });
  function poseWater(e){
    e.drops.visible=e.root.visible&&e.time<waterDuration;
    if(!e.drops.visible)return;
    for(let i=0;i<12;i++){
      const t=(e.time*2.1+i/12)%1,a=i*2.399963;
      const radius=.07+.24*t;
      droplet.position.set(Math.cos(a)*radius,1.76-1.22*t,Math.sin(a)*radius+.05);
      droplet.scale.set(.038,.085,.038);
      droplet.updateMatrix();e.drops.setMatrixAt(i,droplet.matrix);
    }
    e.drops.instanceMatrix.needsUpdate=true;
  }
  const tapTargets=watering.map(e=>({id:'water-'+e.id,sceneId:'rabbit-hill',object:e.root,silent:true,onTap(){
    if(!e.root.visible||e.time<waterDuration)return false;
    e.time=0;poseWater(e);
    playCue?.(waterCue,{x:e.root.position.x,eyeY:e.root.position.y+.6,z:e.root.position.z,range:24,floorTolerance:8});
    return true;
  }}));
  const dragTargets=props.map(p=>p.target);
  return {tapTargets,dragTargets,dropZones:[{id:'decor-ground',sceneId:'rabbit-hill',object:terrainMesh,
    accepts:t=>dragTargets.includes(t),
    onDrop(t,hit){const p=placement.resolve(t.object,hit.point);if(!p)return false;t.object.position.copy(p);return true;}}],
    update(dt){for(const e of watering){if(e.time<waterDuration){e.time=Math.min(waterDuration,e.time+dt);poseWater(e);}}},
    reset(){for(const p of props)p.target.object.position.copy(p.home);for(const e of watering){e.time=waterDuration;e.drops.visible=false;}}};
}
