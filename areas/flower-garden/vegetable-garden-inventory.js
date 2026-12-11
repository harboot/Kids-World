import {addGroup} from '../../core/geometry.js';
import {createObjectPlacement} from '../../core/object-placement.js';
import {createObjectInventory} from '../../core/object-inventory.js';
import {createVegetableGardenModels} from './vegetable-garden-models.js';

// Ordered independent roots; repeated types are separate queue entries.
const definitions=[
  ['plot-carrot','Carrot planting plot',-2.9,1.55,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['plot-watermelon','Watermelon planting plot',0,-.65,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['plot-peanut','Peanut planting plot',2.9,1.55,'plot',{halfX:1.13,halfZ:.94},1.35],
  ['greenhouse','Greenhouse',-10.0,-9.7,'greenhouse',{halfX:1.32,halfZ:1.18},2.0],
  ['tomato-1','Tomato plant 1',-4.4,-2.5,'tomato',{halfX:.84,halfZ:.72},1.17],
  ['corn-1','Corn plant 1',-8.25,-6.0,'corn',{halfX:.8,halfZ:.65},1.2],
  ['pumpkin-1','Pumpkin plant 1',-5.95,-.5,'pumpkin',{halfX:.86,halfZ:.82},1.32],
  ['eggplant','Eggplant plant',0,-7.35,'eggplant',{halfX:.8,halfZ:.76},1.15],
  ['flowers-1','Flower cluster 1',-2.35,-5.9,'flowers',null,.75],
  ['flowers-2','Flower cluster 2',2.25,-5.8,'flowers',null,.75],
  ['scarecrow','Scarecrow',0,-10.5,'scarecrow',.23,.95],
  ['well','Garden well',7.6,-8.1,'well',.76,1.0],
  ['tree-1','Apple tree',-14.0,-12.2,'tree',.35,1.95],
  ['tree-2','Orange tree',9,-10.8,'tree',.35,1.95],
  ['tree-3','Durian tree',-5.7,-11.7,'tree',.35,1.95],
  ['tree-4','Banana tree',4.6,-11.7,'tree',.35,1.95],
  ['sparrows','Sparrow flock',-6.5,2.0,'flock',{halfX:.85,halfZ:.65},1.25],
  ['snail-1','Snail pair',-3.8,2.6,'snail',null,1.35],
];
// Root scale keeps existing animation pivots and shared models intact.
export const vegetableModelScales=Object.freeze({greenhouse:1.25,tree:1.25,farmer:1.25,
  flock:1.5,snail:1.5,tomato:1.25,corn:1.25,pumpkin:1.25,eggplant:1.25,
  flowers:1.15,scarecrow:1.2,well:1.15,cart:1.8});
// The right-hand road is reserved for the harvest cart, never for placed props.
export const gardenLeftShift=3;
// The cart lane moves left with the camera so it keeps its place on screen.
export const cartRoadX=z=>Math.max(3.2,.83*(10.5-z)+.45)+.045*Math.max(0,-z-25)**2-(gardenLeftShift-.8);
export const cartDockZ=-5;
export const gardenFrontLimit=3.8-.75*vegetableModelScales.flowers*.35;
export const gardenFrontLimitAt=x=>gardenFrontLimit+.65*Math.max(0,Math.min(1,(-x-1.5)/2.5))+.25*Math.max(0,Math.min(1,(-x-3)/4));
export const cartRoadHeading=z=>Math.atan2(cartRoadX(z+.2)-cartRoadX(z-.2),.4);
export const gardenSideLimit=(template,z,margin)=>Math.max(0,Math.min(24-margin,.91*((10.5-z)*.805+6.55*.4)-margin));
export const gardenLeftLimit=(template,z,margin)=>gardenSideLimit(template,z,margin)+.6*Math.max(0,Math.min(1,(z+3)/6))+gardenLeftShift;
export const gardenRightLimit=(template,z,margin)=>Math.max(0,Math.min(gardenSideLimit(template,z,margin)-gardenLeftShift,cartRoadX(z)-1.65-margin));
export function addVegetableGardenInventory(THREE,{scene,surface,template,ground,mesh,matte,round,box,batchParts,shadows,stones}){
  const models=createVegetableGardenModels(THREE,{scene,mesh,matte,round,box,batchParts});
  const placement=createObjectPlacement(THREE,template.constrainPosition);
  for(const root of stones.children)placement.register(root,.48);
  const cart=addGroup(THREE,scene,'Wooden garden cart',cartRoadX(cartDockZ),ground(cartRoadX(cartDockZ),cartDockZ),cartDockZ);
  models.cart(cart);cart.scale.setScalar(vegetableModelScales.cart);
  shadows.push({object:cart,rx:1.35,rz:2.0});
  const farmer=addGroup(THREE,scene,'Garden farmer',-4.5,ground(-4.5,2.6),2.6);
  farmer.scale.setScalar(1.25);
  const rig=models.farmer(farmer),farmerHome=farmer.position.clone();
  placement.register(farmer,.48);
  shadows.push({object:farmer,rx:.55,rz:.43});
  const inventory=createObjectInventory(THREE,{sceneId:'vegetable-garden',surface,constrainPosition:template.constrainPosition,placement,zoneId:'vegetable-inventory-ground'});
  // All movable props share the flower group's front placement boundary.
  for(const [key,name,x,z,kind,baseShape,baseMargin] of definitions){
    const scale=vegetableModelScales[kind]??1;
    const shape=typeof baseShape==='number'?baseShape*scale:baseShape?{halfX:baseShape.halfX*scale,halfZ:baseShape.halfZ*scale}:null;
    const margin=baseMargin*scale;
    const object=addGroup(THREE,scene,name,x,ground(x,z),z);
    const result=models[kind==='snail'?'snailPair':kind](object,kind==='plot'?['plot-carrot','plot-watermelon','plot-peanut'].indexOf(key)+1:Number(key.at(-1))||1);
    object.userData.inventoryKind=kind;
    object.scale.setScalar(scale);

    object.updateWorldMatrix(true,true);
    const home=object.position.clone();
    const bounds=new THREE.Box3().setFromObject(object),halfX=Math.max(home.x-bounds.min.x,bounds.max.x-home.x),
      front=bounds.max.z-home.z,top=bounds.max.y-home.y;
    // Actual per-model extents, not just footprint: a tall crop shortens its
    // projected depth. The lower camera-facing edge must also clear the HUD.
    const screenLimit=z=>Math.max(0,.95*.985*((10.5-z-front)*.805+(6.55-top)*.4)-halfX-(kind==="plot"?.9:kind==="snail"?.63:0));

    const constrain=p=>{
      // Preserve the common front edge; larger objects still retain lateral
      // clearance and their own rear footprint margin.
      p.z=Math.max(-14+margin,Math.min(gardenFrontLimitAt(p.x),p.z));
      const x=p.x,z=p.z;p=template.constrainPosition(p,margin);p.x=x;p.z=z;
      const side=Math.min(gardenSideLimit(template,p.z,margin),screenLimit(p.z)-gardenLeftShift);
      const left=Math.min(gardenLeftLimit(template,p.z,margin),screenLimit(p.z)+.45*Math.max(0,Math.min(1,(p.z+3)/6))+gardenLeftShift);
      p.x=Math.max(-left,Math.min(side,gardenRightLimit(template,p.z,margin),p.x));
      p.z=Math.min(p.z,gardenFrontLimitAt(p.x));
      p.y=ground(p.x,p.z);return p;
    };
    constrain(object.position);
    const noShadow=['flowers','flock','snail'].includes(kind);
    const rx=kind==='tree'?1.5*scale:kind==='greenhouse'?1.5*scale:kind==='cart'?.85*scale:typeof shape==='number'?shape*1.25:shape?.halfX;
    const rz=kind==='tree'?1.15*scale:kind==='greenhouse'?1.25*scale:kind==='cart'?1.39*scale:typeof shape==='number'?shape:shape?.halfZ;
    // Shapeless props (flowers, snails) only obey the boundary; the rest are solid.
    inventory.add('vegetable-'+key,object,{footprint:shape??undefined,margin,overlap:!shape,constrain,enabled:true,
      target:{guideGesture:'drag'},shadow:noShadow?undefined:{rx,rz},data:{kind,shape,result,rotation:object.rotation.y}});
  }
  shadows.push(...inventory.shadows);
  // Queue the cart, but snap it to the reserved road rather than let it obstruct crops.
  cart.userData.inventoryKind='cart';
  const cartTarget={id:'vegetable-cart',sceneId:'vegetable-garden',object:cart,dragSurface:surface,
    enabled:()=>false,constrainPosition:p=>p.set(cartRoadX(cartDockZ),ground(cartRoadX(cartDockZ),cartDockZ),cartDockZ)};
  const dragTargets=[cartTarget,...inventory.dragTargets];
  const zone={id:inventory.dropZone.id,sceneId:'vegetable-garden',object:surface,
    accepts:t=>t===cartTarget||inventory.dropZone.accepts(t),
    onDrop(t,hit){
      if(t===cartTarget){cartTarget.constrainPosition(cart.position);cart.rotation.y=cartRoadHeading(cartDockZ);return true;}
      return inventory.dropZone.onDrop(t,hit);
    }};
  return {dragTargets,dropZones:[zone],order:dragTargets.map(t=>t.id),records:inventory.records,farmer,rig,cart,placement,models,
    reset(){farmer.position.copy(farmerHome);farmer.rotation.y=0;inventory.reset();for(const rec of inventory.records)rec.object.rotation.y=rec.rotation;}};
}
