import {createMeadowPlayProps} from '../../core/objects/meadow-play-props.js';
import {addGroup} from '../../core/geometry.js';
import {buildMeadowTree} from '../../core/objects/trees.js';
import {buildMeadowFlower,buildMeadowSunflower} from '../../core/objects/vegetation.js';
import {createHumanoidCharacter} from '../../core/humanoid/character-builder.js';

// Models keep movable parts as independent pivots for the next gameplay phases.
export function createMeadowModels(THREE,{scene,mesh,matte,round,facet,batchParts,treeGeo}){
  const box=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const tower=new THREE.CylinderGeometry(.43,.68,1,10),roof=new THREE.ConeGeometry(.72,1,10);
  const wood=matte(0x9b653e),cream=matte(0xffebcc),dark=matte(0x493a35);
  const root=name=>addGroup(THREE,scene,name);
  const part=(g,geo,c,x,y,z,sx,sy,sz)=>mesh(geo,typeof c==='number'?matte(c):c,x,y,z,sx,sy,sz,g);
  function beam(g,a,b,width,color=wood){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.clone().sub(from),mid=from.clone().add(to).multiplyScalar(.5);
    const m=part(g,box,color,mid.x,mid.y,mid.z,width,d.length(),width);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
  }
  function largeWindmill(){
    const g=root('Large meadow windmill');
    part(g,tower,0xe6cba3,0,1.28,0,1.65,2.56,1.65);
    part(g,cyl,0xb49067,0,.12,0,2.34,.26,2.34);
    part(g,roof,0x9e4d36,0,2.87,0,1.65,.76,1.65);
    part(g,box,wood,0,.50,.98,.43,.93,.10);
    part(g,round,0xd7af75,.13,.49,1.04,.045,.045,.035);
    for(const x of [-.42,.42])part(g,box,0x6b9ba3,x,1.63,.76,.20,.30,.09);
    const rotor=addGroup(THREE,g,'Large windmill rotor',0,2.39,.89);
    part(rotor,cyl,wood,0,0,0,.36,.28,.36).rotation.x=Math.PI/2;
    for(let i=0;i<4;i++){
      const blade=addGroup(THREE,rotor,'Windmill sail',0,0,0);blade.rotation.z=.42+i*Math.PI/2;
      part(blade,box,wood,0,.83,0,.09,1.66,.095);
      part(blade,box,cream,.19,1.11,.035,.40,1.12,.055);
      for(let j=0;j<4;j++)part(blade,box,wood,.19,.64+j*.31,.075,.43,.035,.035);
      part(blade,box,wood,.39,1.11,.075,.035,1.12,.035);batchParts(blade);
    }
    batchParts(g);return g;
  }
  function sunflowers(index){
    const g=root('Sunflower cluster '+index);
    for(let i=0;i<7;i++){
      const a=i*2.399963,r=i===0?0:.39+.13*(i%3);
      const plant=addGroup(THREE,g,'Sunflower',Math.cos(a)*r,0,Math.sin(a)*r);
      const h=.68+.16*((i+index)%4);
      buildMeadowSunflower(plant,{mesh,matte,box,round,h});
      for(const side of [-1,1])part(plant,facet,0x64964b,side*.13,h*.46,0,.20,.07,.12).rotation.z=side*.43;
      plant.rotation.y=(i%3-1)*.18;batchParts(plant);
    }
    return g;
  }
  function tree(index,swing=false){
    const g=root(swing?'Tree with swing':'Meadow tree '+index);
    buildMeadowTree(g,{mesh,matte,round,...treeGeo,batchParts});
    if(swing){
      // A visible horizontal branch supports the two independent swing ropes.
      beam(g,[.10,2.5,0],[1.75,2.57,0],.19);
      const pivot=addGroup(THREE,g,'Swing pivot',1.33,2.54,0);
      for(const side of [-1,1])part(pivot,cyl,0xd5b88a,side*.28,-.83,0,.035,1.66,.035);
      part(pivot,box,wood,0,-1.69,0,.73,.10,.36);batchParts(pivot);
    }else g.scale.setScalar(index===1?.79:.90);
    return g;
  }
  function kiteChild(){
    const g=root('Child with colorful kite');
    const child=createHumanoidCharacter({version:1,id:'meadow-kite-child',
      body:{preset:'slim',height:1.25,headSize:1.25,legLength:.85,handPose:'grip'},
      skin:{color:'#e8ae7c'},face:{preset:'round',expression:'smile'},hair:{style:'short',color:'#563b2a'},
      clothing:{top:{style:'t_shirt',color:'#52a4bb'},bottom:{style:'shorts',color:'#e1a54c'},footwear:{style:'shoes',color:'#725047'}}});
    g.add(child.root);child.joints.get('rightShoulder').rotation.x=-1.1;child.joints.get('rightElbow').rotation.x=-.65;
    g.updateMatrixWorld(true);
    const hand=g.worldToLocal(child.sockets.get('rightHand').getWorldPosition(new THREE.Vector3()));
    const kite=addGroup(THREE,g,'Kite flight pivot',hand.x,hand.y+.62,hand.z);
    const points=[0,.53,0,-.42,0,0,0,-.62,0,.42,0,0];
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
    const cloth=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0xe86859,side:THREE.DoubleSide}));kite.add(cloth);
    const panel=new THREE.BufferGeometry();panel.setAttribute('position',new THREE.Float32BufferAttribute([0,.53,.012,0,-.62,.012,.42,0,.012],3));panel.computeVertexNormals();
    kite.add(new THREE.Mesh(panel,new THREE.MeshLambertMaterial({color:0xfbd35a,side:THREE.DoubleSide})));
    beam(kite,[0,.53,.025],[0,-.62,.025],.025);beam(kite,[-.42,0,.025],[.42,0,.025],.025);
    beam(g,hand.toArray(),[1.05,2.03,-.12],.014,0xf2e4c9).name='Kite string';
    for(let i=0;i<3;i++){
      const x=Math.sin(i*1.2)*.12,y=-.79-i*.19;
      part(kite,facet,i%2?0x62bce8:0xf6ce58,x,y,0,.14,.065,.04).rotation.z=.35;
      if(i===0)beam(kite,[0,-.62,0],[x,y,0],.014);else beam(kite,[Math.sin((i-1)*1.2)*.12,y+.19,0],[x,y,0],.014);
    }
    return g;
  }
  function flowers(){
    const g=root('Flower cluster with butterfly');
    for(let i=0;i<9;i++){
      const a=i*2.399963,r=i===0?0:.27+.12*(i%4);
      buildMeadowFlower(g,{mesh,matte,box,facet,round,x:Math.cos(a)*r,y:0,z:Math.sin(a)*r,h:.30+.095*(i%4),color:[0xffd34e,0xf48bb3,0xbba0eb,0xfff5ce][i%4],large:true});
    }
    const butterfly=addGroup(THREE,g,'Butterfly',.23,.81,.12);
    part(butterfly,round,dark,0,0,0,.035,.035,.16);
    for(const side of [-1,1]){
      const wing=addGroup(THREE,butterfly,'Butterfly wing');
      part(wing,round,0xef8d43,side*.14,0,.055,.15,.035,.12);
      part(wing,round,0xf8b957,side*.115,0,-.09,.12,.035,.10);
      part(wing,round,dark,side*.17,.031,.075,.036,.012,.035);wing.rotation.z=side*.23;batchParts(wing);
    }
    batchParts(g);return g;
  }
  function windChimes(){
    const g=root('Colorful wind chimes');
    beam(g,[-.45,0,0],[-.45,1.95,0],.14);
    beam(g,[-.45,1.95,0],[.48,1.95,0],.12);
    part(g,cyl,wood,-.45,.07,0,.48,.14,.48);
    const hub=addGroup(THREE,g,'Chime suspension',.12,1.92,0);
    part(hub,cyl,wood,0,-.06,0,.70,.10,.70);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5,p=addGroup(THREE,hub,'Chime pivot',.25*Math.cos(a),-.12,.25*Math.sin(a));
      const h=.42+i*.065;
      part(p,cyl,cream,0,-.13,0,.019,.26,.019);
      part(p,cyl,[0xe37869,0x71b9d4,0xf6ca63,0x83bb82,0xb493d8][i],0,-.26-h/2,0,.13,h,.13);
    }
    return g;
  }
  function scarecrow(){
    const g=root('Friendly scarecrow');
    part(g,cyl,wood,0,.75,0,.12,1.5,.12);
    const rig=addGroup(THREE,g,'Scarecrow dance pivot',0,1.05,0);
    part(rig,box,0x5595af,0,.15,0,.55,.65,.36);
    part(rig,round,0xecc28d,0,.67,0,.29,.31,.26);
    part(rig,cyl,0xd6a34d,0,.90,0,.75,.09,.64);
    part(rig,roof,0xd6a34d,0,1.04,0,.45,.35,.45);
    for(const side of [-1,1]){
      part(rig,round,dark,side*.10,.72,.235,.035,.045,.025);
      const arm=addGroup(THREE,rig,'Scarecrow arm',side*.28,.33,0);
      arm.rotation.z=side*Math.PI/2;
      part(arm,box,0xe39b52,0,-.27,0,.24,.55,.24);
      for(let j=0;j<3;j++)part(arm,box,0xe8c771,(j-1)*.055,-.59,0,.035,.20,.035);
      const leg=addGroup(THREE,rig,'Scarecrow leg',side*.15,-.17,0);
      part(leg,box,0x71629a,0,-.24,0,.24,.48,.25);
      part(leg,box,wood,0,-.49,.06,.24,.13,.35);
    }
    part(rig,round,0xb76c4d,0,.58,.252,.085,.025,.018);
    return g;
  }
  return {largeWindmill,...createMeadowPlayProps(THREE,{scene,mesh,matte,round,facet,batchParts}),sunflowers,tree,kiteChild,flowers,windChimes,scarecrow};
}
