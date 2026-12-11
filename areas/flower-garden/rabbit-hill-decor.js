import {createGrowTaps,createStemTaps,createPicnicLift} from './rabbit-hill-tap-fx.js';
import { buildMeadowShrub } from '../../core/objects/vegetation.js';
import { addGroup } from '../../core/geometry.js';
import { createObjectInventory } from '../../core/object-inventory.js';

export function addRabbitHillDecor(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,batchParts,constrainPosition,placement,playCue,reducedMotion}){
  const watering=[];
  const inventory=createObjectInventory(THREE,{sceneId:'rabbit-hill',surface:terrainMesh,constrainPosition,placement,zoneId:'decor-ground'});
  const droplet=new THREE.Object3D();
  const waterDuration=1.8;
  const waterCue=[
    [84,{wave:'noise',filter:'bandpass',q:.65,endPitch:75,duration:1.1,attack:.08,level:.12}],
    [91,{wave:'noise',q:.8,endPitch:82,duration:.9,attack:.06,level:.075},.55],
    [76,{duration:.18,level:.045},.18],[79,{duration:.22,level:.045},.5],
  ];
  function prop(id,x,z,margin,build,overlap=false){
    const root=addGroup(THREE,scene,id,x,ground(x,z),z);
    build(root);if(id!=='decor-rocks')batchParts(root);
    const footprint=id==='picnic-set'?{halfX:1.28,halfZ:.88}:id.includes('pot')?.39:margin;
    inventory.add(id,root,{footprint,margin,overlap,dropMargin:null});
    return root;
  }
  const cyl=new THREE.CylinderGeometry(1,1,1,12),taper=new THREE.CylinderGeometry(1,.72,1,12);
  const cream=matte(0xffedca),pink=matte(0xe77883),wood=matte(0xb57b48),green=matte(0x529b49);
  const lifts=[];
  const picnic=prop('picnic-set',5.0,2.45,1.25,g=>{
    mesh(box,pink,0,.045,0,2.55,.09,1.75,g);
    for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++)if((x+z)%2===0)
      mesh(box,cream,x*.49,.095,z*.54,.47,.015,.52,g);
    // Everything on the blanket is its own group so the tap can float items apart.
    const lift=(x,z,height,build)=>{
      const o=addGroup(THREE,g,'Picnic item',x,0,z);build(o);batchParts(o);
      lifts.push({object:o,height,delay:lifts.length%3*.05,phase:lifts.length*1.7,tilt:.07});
    };
    for(const [x,z] of [[-.62,-.32],[.57,-.25]])lift(x,z,.9+lifts.length*.07,o=>{
      mesh(cyl,cream,0,.14,0,.38,.065,.38,o);
      for(let i=0;i<3;i++)mesh(box,i===1?green:matte(0xe2a855),0,.20+i*.065,0,.36,.06,.26,o).rotation.y=.22;
    });
    for(const [x,z] of [[-.65,.47],[.05,.43],[.63,.42]])lift(x,z,.9+lifts.length*.07,o=>{
      mesh(taper,matte(0xffd15b),0,.27,0,.13,.33,.13,o);
      mesh(cyl,cream,0,.45,0,.14,.035,.14,o);
      mesh(box,pink,.05,.51,0,.025,.17,.025,o).rotation.z=-.25;
    });
    for(const [x,z,c] of [[0,-.49,0xe84e45],[.25,-.52,0xffaa36],[-.18,-.52,0x8fc65a]])
      lift(x,z,.9+lifts.length*.07,o=>mesh(round,matte(c),0,.22,0,.16,.17,.16,o));
    lift(1.0,-.52,.9+lifts.length*.07,o=>{
      mesh(box,wood,0,.25,0,.31,.31,.38,o);
      mesh(box,cream,0,.42,0,.34,.045,.41,o);
    });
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
  const growing=[];
  for(const [id,x,z] of [['decor-mushrooms',-5.4,.5],['decor-mushrooms-2',-3.4,-5.5]])growing.push({id:'grow-'+id,object:prop(id,x,z,.55,g=>{
    for(const [x,z,s] of [[-.25,.1,.32],[.2,-.1,.43],[.27,.27,.22]]){
      mesh(cyl,cream,x,s*.75,z,s*.23,s*1.5,s*.23,g);
      mesh(round,matte(0xe86551),x,s*1.45,z,s,s*.48,s,g);
      for(const dx of [-.45,.36])mesh(round,cream,x+dx*s,s*1.78,z+.13*s,.08,.035,.08,g);
    }
  })});
  const stemmed=[];
  for(const [i,x,z] of [[0,-6.6,1.5],[1,6.1,-2.6]]){
    const stems=[],colors=[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4];
    const object=prop('decor-flower-clump-'+i,x,z,.65,g=>{
      for(let j=0;j<9;j++){
        const a=j*2.399963,r=j===0?0:.28+.12*(j%4),h=.30+.095*(j%4),c=matte(colors[(i+j)%4]);
        const f=addGroup(THREE,g,'Tall flower',Math.cos(a)*r,0,Math.sin(a)*r);
        const stem=mesh(box,green,0,h/2,0,.06,h,.06,f);
        const head=addGroup(THREE,f,'Flower head',0,h,0);
        for(let k=0;k<5;k++)mesh(round,c,Math.cos(k*1.257)*.16,0,Math.sin(k*1.257)*.16,.13,.055,.13,head);
        mesh(round,matte(0xffd247),0,.055,0,.10,.065,.10,head);
        batchParts(head);stems.push({stem,head,h});
      }
    },true);
    stemmed.push({id:'tap-stems-'+i,object,stems});
  }
  for(const [i,x,z,scale] of [[0,-6.5,-4,.78],[1,6.2,-4.5,.93]])
    growing.push({id:'grow-decor-shrub-'+i,object:prop('decor-shrub-'+i,x,z,.65,g=>buildMeadowShrub(g,{mesh,matte,round,ground:()=>0,x:0,z:0,scale}))});
  let rock,cover,worm,segments=[],rockTime=4;
  rock=prop('decor-rocks',5.55,-1.1,.73,g=>{
    cover=addGroup(THREE,g,'Liftable rock');
    mesh(facet,matte(0x9faea0),0,.32,0,.62,.44,.53,cover);
    mesh(facet,matte(0xb7b9a6),.55,.16,.16,.30,.25,.27,g);
    worm=addGroup(THREE,g,'Worm emerging from soil');
    mesh(new THREE.CircleGeometry(.22,16).rotateX(-Math.PI/2),matte(0x916443),0,.025,0,1,1,1,worm);
    for(let i=0;i<7;i++)segments.push(mesh(round,matte(i%2?0xe68b83:0xd77b75),0,.07+i*.065,0,.085,.085,.085,worm));
    const head=segments.at(-1);
    mesh(round,matte(0x493232),-.38,.29,.85,.14,.16,.14,head);
    mesh(round,matte(0x493232),.38,.29,.85,.14,.16,.14,head);
    worm.visible=false;
  });
  function poseRock(){
    const t=rockTime, lift=Math.min(1,t/.5,Math.max(0,(4-t)/.5));
    const slide=lift*lift*(3-2*lift);
    cover.position.x=slide? -1.05*slide:0;cover.position.y=ground(rock.position.x+cover.position.x,rock.position.z)-ground(rock.position.x,rock.position.z);
    worm.visible=t>=.4&&t<3.5;
    for(let i=0;i<segments.length;i++)segments[i].position.x=Math.sin(t*7-i*.4)*.085*i/6*(reducedMotion?.()?0:1);
  }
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
  tapTargets.push({id:'lift-decor-rocks',sceneId:'rabbit-hill',object:rock,onTap(){
    if(!rock.visible||rockTime<4)return false;rockTime=0;poseRock();return true;
  }});
  const fx=[createGrowTaps(growing),createStemTaps(stemmed),createPicnicLift(picnic,lifts,{playCue})];
  tapTargets.push(...fx.flatMap(f=>f.tapTargets));
  const {dragTargets,dropZones}=inventory;
  return {tapTargets,dragTargets,dropZones,
    captureState(){return {rockTime,water:watering.map(e=>e.time),fx:fx.map(f=>f.captureState())};},
    restoreState(state){fx.forEach((f,i)=>f.restoreState(state?.fx?.[i]));rockTime=state?.rockTime??4;poseRock();watering.forEach((e,i)=>{e.time=state?.water?.[i]??waterDuration;poseWater(e);});},
    update(dt){for(const f of fx)f.update(dt);if(rockTime<4){rockTime=Math.min(4,rockTime+dt);poseRock();}else if(cover.position.x!==0)poseRock();for(const e of watering){if(e.time<waterDuration){e.time=Math.min(waterDuration,e.time+dt);poseWater(e);}}},
    reset(){for(const f of fx)f.reset();rockTime=4;poseRock();inventory.reset();for(const e of watering){e.time=waterDuration;e.drops.visible=false;}}};
}
