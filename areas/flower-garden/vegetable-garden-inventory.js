import {addGroup} from '../../core/geometry.js';
import {createObjectPlacement} from '../../core/object-placement.js';
import {createVegetableGardenModels} from './vegetable-garden-models.js';

// Ordered independent roots; repeated types are separate queue entries.
const definitions=[
  ['greenhouse','Greenhouse',-9.65,-7.4,'greenhouse',{halfX:1.32,halfZ:1.18},2.0],
  ['tomato-1','Tomato cluster 1',-6.15,-3.3,'tomato',{halfX:.86,halfZ:.47},.9],
  ['tomato-2','Tomato cluster 2',-3.65,-3.3,'tomato',{halfX:.86,halfZ:.47},.9],
  ['corn-1','Corn cluster 1',-6.85,-7.8,'corn',{halfX:.79,halfZ:.48},.95],
  ['corn-2','Corn cluster 2',-4.35,-7.8,'corn',{halfX:.79,halfZ:.48},.95],
  ['pumpkin-1','Pumpkin cluster 1',-3.8,.85,'pumpkin',{halfX:.94,halfZ:.53},.95],
  ['pumpkin-2','Pumpkin cluster 2',3.8,.85,'pumpkin',{halfX:.94,halfZ:.53},.95],
  ['cabbage-1','Cabbage cluster 1',3.65,-3.3,'cabbage',{halfX:.87,halfZ:.49},.9],
  ['cabbage-2','Cabbage cluster 2',6.15,-3.3,'cabbage',{halfX:.87,halfZ:.49},.9],
  ['eggplant','Eggplant cluster',5.6,-7.8,'eggplant',{halfX:.83,halfZ:.48},.9],
  ['flowers-1','Flower cluster 1',-2.1,-5.2,'flowers',null,.75],
  ['flowers-2','Flower cluster 2',2.1,-4.9,'flowers',null,.75],
  ['scarecrow','Scarecrow',0,-9.4,'scarecrow',.23,.95],
  ['well','Garden well',9.0,-7.6,'well',.76,1.0],
  ['cart','Wooden garden cart',8.25,-2.2,'cart',{halfX:.79,halfZ:1.45},1.5],
  ['basket-1','Harvest basket 1',-1.65,2.9,'basket',.55,.65],
  ['basket-2','Harvest basket 2',1.65,2.9,'basket',.55,.65],
  ['tree-1','Garden tree 1',-11.3,-10.3,'tree',.35,1.65],
  ['tree-2','Garden tree 2',11.3,-10.3,'tree',.35,1.65],
  ['rabbit-1','Garden rabbit 1',-6.35,.3,'rabbit',.43,.55],
  ['rabbit-2','Garden rabbit 2',6.25,.3,'rabbit',.43,.55],
  ['sparrow-1','Sparrow 1',-1.75,-.1,'sparrow',.24,.42],
  ['sparrow-2','Sparrow 2',1.65,-.1,'sparrow',.24,.42],
  ['sparrow-3','Sparrow 3',2.4,-7.8,'sparrow',.24,.42],
  ['snail-1','Snail 1',-5.5,2.7,'snail',.25,.4],
  ['snail-2','Snail 2',6.5,2.4,'snail',.25,.4],
  ['farmer','Garden farmer',-8.1,-1.5,'farmer',.38,.75],
];
// Root scale keeps existing animation pivots and shared models intact.
export const vegetableModelScales=Object.freeze({greenhouse:1.25,tree:1.25,rabbit:1.5,farmer:1.25,
  sparrow:1.5,snail:1.5,basket:1.3,tomato:1.25,corn:1.25,pumpkin:1.25,cabbage:1.3,eggplant:1.25,
  flowers:1.15,scarecrow:1.2,well:1.15,cart:1.1});
export function addVegetableGardenInventory(THREE,{scene,surface,template,ground,mesh,matte,round,box,batchParts,shadows,stones}){
  const models=createVegetableGardenModels(THREE,{scene,mesh,matte,round,box,batchParts});
  const placement=createObjectPlacement(THREE,template.constrainPosition);
  for(const root of stones.children)placement.register(root,.48);
  const can=addGroup(THREE,scene,'Garden watering can',4.55,ground(4.55,3.25),3.25);
  models.wateringCan(can);can.scale.setScalar(1.2);
  const canHome=can.position.clone();
  placement.register(can,.75,()=>[canHome]);
  shadows.push({object:can,rx:.78,rz:.48});
  const dragTargets=[],byTarget=new Map();
  // Tall props stay away from the near edge so children can see the whole model.
  const tall=new Set(['greenhouse','corn','scarecrow','well','tree','farmer']);
  for(const [key,name,x,z,kind,baseShape,baseMargin] of definitions){
    const scale=vegetableModelScales[kind]??1;
    const shape=typeof baseShape==='number'?baseShape*scale:baseShape?{halfX:baseShape.halfX*scale,halfZ:baseShape.halfZ*scale}:null;
    const margin=baseMargin*scale;
    const object=addGroup(THREE,scene,name,x,ground(x,z),z);
    const result=models[kind](object,Number(key.at(-1))||1);
    object.userData.inventoryKind=kind;
    object.scale.setScalar(scale);
    if(kind==='farmer')object.rotation.y=.15;
    // Record the farmer rig for later local animation; do not serialize live objects.
    const home=object.position.clone();
    const constrain=p=>{
      if(tall.has(kind))p.z=Math.min(p.z,kind==='tree'||kind==='greenhouse'?-1.3:1.1);
      // Match full model extents to a conservative screen-safe lateral envelope.
      p.z=Math.min(p.z,3.9-margin*.35);
      p=template.constrainPosition(p,margin);
      const limit=Math.max(0,Math.min(template.horizontalLimit(p.z)-margin,(template.arena.perspectiveOriginZ-p.z)*.68-margin));
      p.x=Math.max(-limit,Math.min(limit,p.x));
      p.y=ground(p.x,p.z);return p;
    };
    constrain(object.position);
    home.copy(object.position);
    if(shape)placement.register(object,shape);
    const target={id:'vegetable-'+key,sceneId:'vegetable-garden',object,dragSurface:surface,constrainPosition:constrain,guideGesture:'drag'};
    dragTargets.push(target);
    byTarget.set(target,{target,object,home,rotation:object.rotation.y,kind,shape,margin,constrain,result});
    if(!['flowers','sparrow','snail'].includes(kind)){
      const rx=kind==='tree'?1.5*scale:kind==='greenhouse'?1.5*scale:kind==='cart'?.85*scale:typeof shape==='number'?shape*1.25:shape.halfX;
      const rz=kind==='tree'?1.15*scale:kind==='greenhouse'?1.25*scale:kind==='cart'?1.39*scale:typeof shape==='number'?shape:shape.halfZ;
      shadows.push({object,rx,rz});
    }
  }
  const zone={id:'vegetable-inventory-ground',sceneId:'vegetable-garden',object:surface,
    accepts:t=>byTarget.has(t),
    onDrop(t,hit){
      const rec=byTarget.get(t);
      if(!rec||!hit?.point)return false;
      const p=rec.shape?placement.resolve(rec.object,hit.point,{margin:rec.margin,constrainPosition:rec.constrain}):rec.constrain(hit.point.clone());
      if(!p)return false;
      rec.object.position.copy(p);rec.object.updateMatrixWorld(true);return true;
    }};
  return {dragTargets,dropZones:[zone],order:dragTargets.map(t=>t.id),records:[...byTarget.values()],can,placement,models,
    reset(){for(const rec of byTarget.values()){rec.object.position.copy(rec.home);rec.object.rotation.y=rec.rotation;}}};
}
