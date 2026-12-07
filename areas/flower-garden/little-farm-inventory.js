import {addGroup} from '../../core/geometry.js';
import {farmRoadZ,farmRoadLimit} from './little-farm-extras.js';
import {buildMeadowFlower} from '../../core/objects/vegetation.js';

const sceneId='little-farm';
export function addFarmInventory(THREE,{scene,surface,template,ground,mesh,matte,round,batchParts,shadows,wildlife,activities,extras}){
  const placement=wildlife.activity.placement;
  const box=new THREE.BoxGeometry(1,1,1),facet=new THREE.IcosahedronGeometry(1,0),cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const b=(g,c,x,y,z,w,h,d)=>part(g,box,c,x,y,z,w,h,d);
  const at=(name,x,z)=>addGroup(THREE,scene,name,x,ground(x,z),z);
  const wheelbarrow=at('Farm wheelbarrow',-6.3,1.4);
  const tub=addGroup(THREE,wheelbarrow,'Wheelbarrow tub',0,.58,0);
  b(tub,0x719e82,0,0,0,.7,.12,1.1);
  for(const side of [-1,1]){
    b(tub,0x57836d,side*.34,.18,0,.12,.38,1.1).rotation.z=-side*.28;
    b(wheelbarrow,0xac784b,side*.26,.38,.35,.09,.09,1.6).rotation.x=.17;
    b(wheelbarrow,0x6b6f70,side*.27,.20,.35,.08,.39,.08).rotation.x=.25;
  }
  b(tub,0x57836d,0,.18,-.53,.72,.38,.11).rotation.x=.25;
  b(tub,0x57836d,0,.18,.53,.72,.38,.11).rotation.x=-.25;
  part(wheelbarrow,cyl,0x3c403f,0,.31,-.68,.56,.20,.56).rotation.z=Math.PI/2;
  part(wheelbarrow,cyl,0xc39b56,0,.31,-.68,.29,.23,.29).rotation.z=Math.PI/2;
  batchParts(wheelbarrow);batchParts(tub);
  const feeding=at('Farm feeding trough',-1.8,-1.3);
  b(feeding,0xb48b58,0,.16,0,1.42,.32,.75);
  for(const x of [-.67,.67])b(feeding,0xc39b67,x,.39,0,.12,.33,.76);
  for(const z of [-.34,.34])b(feeding,0xc39b67,0,.39,z,1.42,.33,.12);
  b(feeding,0x8e6948,0,.34,0,1.16,.08,.48);
  batchParts(feeding);
  const flowers=at('Farm wildflower cluster',5.65,-.3);
  for(let i=0;i<8;i++){
    const a=i*2.399963,r=.18+(i%4)*.15;
    buildMeadowFlower(flowers,{mesh,matte,box,facet,round,x:Math.cos(a)*r,y:0,z:Math.sin(a)*r,
      h:.28+i%3*.09,color:[0xf4b64e,0xe98eaa,0xa88bd2,0xf8edbb][i%4]});
  }
  batchParts(flowers);
  placement.register(wheelbarrow,.77);shadows.push({object:wheelbarrow,rx:.80,rz:1});
  placement.register(feeding,{halfX:.77,halfZ:.40});shadows.push({object:feeding,rx:.86,rz:.50});
  const [hay,corn]=wildlife.feedStations,{basket,bucket,trough,pump}=activities.props;
  // Keep the entrance clear only during prop placement; animal navigation must be
  // able to reach this same spot to lay eggs.
  const coop=scene.getObjectByName("Chicken coop"),shelter=scene.getObjectByName("Open cow shelter");
  const entrance=new THREE.Group();
  const updateEntrance=()=>coop.localToWorld(entrance.position.set(0,0,2.52));
  extras.fences.forEach(g=>placement.register(g,{halfX:.96,halfZ:.16}));
  const spec=[
    ['cow-shelter',shelter,2.7],['chicken-coop',coop,2.5],
    ...wildlife.activity.actors.map(a=>[a.root.name.toLowerCase().replaceAll(' ','-'),a.root,a.radius]),
    ['hay-station',hay,.55],['egg-basket-move',basket,.53],['milk-bucket',bucket,.4],
    ['wheelbarrow',wheelbarrow,.84],['water-trough',trough,1.7],['feeding-trough',feeding,.82],
    ['corn-station',corn,.55],['flowers',flowers,.4,true],
    ['fence-1',extras.fences[0],1],['fence-2',extras.fences[1],1],['tractor',extras.tractor,.7]
  ];
  const records=[],dragTargets=[],dropZones=[];
  const oldBucketTarget=activities.dragTargets.find(t=>t.id==='farm-milk-bucket');
  const oldBucketZone=activities.dropZones.find(z=>z.id==='farm-milk-ground');
  for(const [key,object,margin,overlap] of spec){
    const actor=wildlife.activity.actors.find(a=>a.root===object);
    const constrain=(p,m=margin)=>{
      if(object===extras.tractor){p.x=Math.max(-farmRoadLimit,Math.min(farmRoadLimit,p.x));p.z=farmRoadZ;p.y=ground(p.x,p.z);return p;}
      p.z=Math.min(p.z,3.83-m);
      if(object===coop)p.z=Math.min(p.z,.45);
      return template.constrainPosition(p,m);
    };
    const enabled=()=> (object!==extras.tractor||!extras.rideActive())&&(!actor||wildlife.activity.canMove(actor))&&activities.canMoveProp(object)&&(object!==feeding||!wildlife.feedTray.moving());
    const target=object===bucket?oldBucketTarget:{id:'farm-'+key,sceneId,object,dragSurface:surface,constrainPosition:constrain,enabled,onDragState:active=>{if(actor)actor.dragging=active;},guideGesture:'drag'};
    if(object!==bucket)dragTargets.push(target);else target.constrainPosition=constrain;
    records.push({target,object,home:object.position.clone(),margin,overlap,constrain,enabled,actor});
  }
  // The bucket's existing ground zone detaches it from the cow; retain that
  // behaviour and route through the same placement solver as other props.
  const oldBucketDrop=oldBucketZone.onDrop;
  function place(rec,hit){
    if(!rec.enabled())return false;
    if(rec.object===extras.tractor){rec.object.position.copy(rec.constrain(hit.point.clone()));rec.object.rotation.y=Math.PI/2;return true;}
    if(rec.overlap){rec.object.position.copy(rec.constrain(hit.point.clone()));return true;}
    updateEntrance();
    if(coop.visible&&rec.object!==coop)placement.register(entrance,.78);
    let p;
    try{p=placement.resolve(rec.object,hit.point,{radius:rec.object===bucket?.4:rec.object===coop?{halfX:1.9,halfZ:3.1}:undefined,margin:rec.margin,constrainPosition:rec.constrain});}
    finally{placement.unregister(entrance);}
    if(!p)return false;
    if(rec.object===bucket)return oldBucketDrop(rec.target,{...hit,point:p});
    rec.object.position.copy(p);rec.object.updateMatrixWorld(true);if(rec.actor)wildlife.activity.relocated(rec.actor);activities.onPropMoved(rec.object);return true;
  }
  oldBucketZone.onDrop=(t,hit)=>place(records.find(r=>r.target===t),hit);
  dropZones.push({id:'farm-decoration-ground',sceneId,object:surface,
    accepts:t=>records.some(r=>r.target===t&&r.object!==bucket),onDrop(t,hit){return place(records.find(r=>r.target===t),hit);}});
  dropZones.push({id:'farm-feeding-trough-drop',sceneId,object:feeding,
    accepts:t=>feeding.visible&&wildlife.feedTray.accepts(t),onDrop(t){
      const p=feeding.position.clone();p.y+=.42;return wildlife.feedTray.serve(t,p);
    }});
  return {dragTargets,dropZones,order:records.map(r=>r.target.id),
    reset(){for(const r of records)r.object.position.copy(r.home);}};
}
