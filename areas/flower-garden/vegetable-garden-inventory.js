import {addGroup} from '../../core/geometry.js';
import {createObjectPlacement} from '../../core/object-placement.js';
import {createVegetableGardenModels} from './vegetable-garden-models.js';

// Ordered independent roots; repeated types are separate queue entries.
const definitions=[
  ['plot-carrot','Carrot planting plot',-2.9,1.55,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['plot-watermelon','Watermelon planting plot',0,-.65,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['plot-peanut','Peanut planting plot',2.9,1.55,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['greenhouse','Greenhouse',-10.0,-9.7,'greenhouse',{halfX:1.32,halfZ:1.18},2.0],
  ['tomato-1','Tomato plant 1',-4.4,-2.5,'tomato',{halfX:.84,halfZ:.72},1.17],
  ['tomato-2','Tomato plant 2',-1.6,-4.1,'tomato',{halfX:.84,halfZ:.72},1.17],
  ['corn-1','Corn plant 1',-8.25,-6.0,'corn',{halfX:.8,halfZ:.65},1.2],
  ['corn-2','Corn plant 2',-3.5,-7.4,'corn',{halfX:.8,halfZ:.65},1.2],
  ['pumpkin-1','Pumpkin plant 1',-5.95,-.5,'pumpkin',{halfX:.86,halfZ:.82},1.32],
  ['pumpkin-2','Pumpkin plant 2',5.5,-1.1,'pumpkin',{halfX:.86,halfZ:.82},1.32],
  ['cabbage-1','Cabbage plant 1',2.6,-3.8,'cabbage',{halfX:.87,halfZ:.84},1.2],
  ['cabbage-2','Cabbage plant 2',5.6,-4.7,'cabbage',{halfX:.87,halfZ:.84},1.2],
  ['eggplant','Eggplant plant',0,-7.35,'eggplant',{halfX:.8,halfZ:.76},1.15],
  ['flowers-1','Flower cluster 1',-2.35,-5.9,'flowers',null,.75],
  ['flowers-2','Flower cluster 2',2.25,-5.8,'flowers',null,.75],
  ['scarecrow','Scarecrow',0,-10.5,'scarecrow',.23,.95],
  ['well','Garden well',7.6,-8.1,'well',.76,1.0],
  ['tree-1','Garden tree 1',-14.2,-10.4,'tree',.35,1.95],
  ['tree-2','Garden tree 2',11.9,-10.4,'tree',.35,1.95],
  ['rabbit-1','Garden rabbit 1',-5.0,1.5,'rabbit',.43,.65],
  ['rabbit-2','Garden rabbit 2',4.85,.85,'rabbit',.43,.65],
  ['sparrow-1','Sparrow 1',-1.9,-.6,'sparrow',.24,.42],
  ['sparrow-2','Sparrow 2',1.9,-.6,'sparrow',.24,.42],
  ['sparrow-3','Sparrow 3',2.8,-8.3,'sparrow',.24,.42],
  ['snail-1','Snail 1',-3.8,2.95,'snail',.25,.4],
  ['snail-2','Snail 2',4.55,1.9,'snail',.25,.4],
  ['farmer','Garden farmer',-8.1,-3.8,'farmer',.38,.75],
];
// Root scale keeps existing animation pivots and shared models intact.
export const vegetableModelScales=Object.freeze({greenhouse:1.25,tree:1.25,rabbit:1.5,farmer:1.25,
  sparrow:1.5,snail:1.5,tomato:1.25,corn:1.25,pumpkin:1.25,cabbage:1.3,eggplant:1.25,
  flowers:1.15,scarecrow:1.2,well:1.15,cart:1.65});
// The right-hand road is reserved for the harvest cart, never for placed props.
export const cartRoadX=z=>Math.max(3.2,.83*(10.5-z)+.45)+.045*Math.max(0,-z-25)**2;
export const cartDockZ=-5;
export const cartRoadHeading=z=>Math.atan2(cartRoadX(z+.2)-cartRoadX(z-.2),.4);
export const gardenSideLimit=(template,z,margin)=>Math.max(0,Math.min(template.horizontalLimit(z)-margin,(template.arena.perspectiveOriginZ-z)*.87-margin));
export const gardenRightLimit=(template,z,margin)=>Math.max(0,Math.min(gardenSideLimit(template,z,margin),cartRoadX(z)-1.65-margin));
export function addVegetableGardenInventory(THREE,{scene,surface,template,ground,mesh,matte,round,box,batchParts,shadows,stones}){
  const models=createVegetableGardenModels(THREE,{scene,mesh,matte,round,box,batchParts});
  const placement=createObjectPlacement(THREE,template.constrainPosition);
  for(const root of stones.children)placement.register(root,.48);
  const cart=addGroup(THREE,scene,'Wooden garden cart',cartRoadX(cartDockZ),ground(cartRoadX(cartDockZ),cartDockZ),cartDockZ);
  models.cart(cart);cart.scale.setScalar(vegetableModelScales.cart);
  shadows.push({object:cart,rx:1.35,rz:2.0});
  const can=addGroup(THREE,scene,'Garden watering can',4.15,ground(4.15,3.25),3.25);
  models.wateringCan(can);can.scale.setScalar(1.2);
  const canHome=can.position.clone();
  placement.register(can,.75,()=>[canHome]);
  shadows.push({object:can,rx:.78,rz:.48});
  const dragTargets=[],byTarget=new Map();
  // Tall props stay away from the near edge so children can see the whole model.
  const tall=new Set(['greenhouse','corn','scarecrow','well','tree','farmer','tomato','eggplant']);
  for(const [key,name,x,z,kind,baseShape,baseMargin] of definitions){
    const scale=vegetableModelScales[kind]??1;
    const shape=typeof baseShape==='number'?baseShape*scale:baseShape?{halfX:baseShape.halfX*scale,halfZ:baseShape.halfZ*scale}:null;
    const margin=baseMargin*scale;
    const object=addGroup(THREE,scene,name,x,ground(x,z),z);
    const result=models[kind](object,kind==='plot'?['plot-carrot','plot-watermelon','plot-peanut'].indexOf(key)+1:Number(key.at(-1))||1);
    object.userData.inventoryKind=kind;
    object.scale.setScalar(scale);
    if(kind==='farmer')object.rotation.y=.15;
    // Record the farmer rig for later local animation; do not serialize live objects.
    const home=object.position.clone();
    const constrain=p=>{
      if(tall.has(kind))p.z=Math.min(p.z,kind==='tree'||kind==='greenhouse'?-1.3:1.1);
      // Match full model extents to a conservative screen-safe lateral envelope.
      p.z=Math.min(p.z,3.65-margin*.35);
      p=template.constrainPosition(p,margin);
      p.x=Math.max(-gardenSideLimit(template,p.z,margin),Math.min(gardenRightLimit(template,p.z,margin),p.x));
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
  return {dragTargets,dropZones:[zone],order:dragTargets.map(t=>t.id),records:[...byTarget.values()],can,cart,placement,models,
    reset(){for(const rec of byTarget.values()){rec.object.position.copy(rec.home);rec.object.rotation.y=rec.rotation;}}};
}
