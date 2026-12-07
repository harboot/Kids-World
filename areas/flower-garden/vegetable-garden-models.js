import {addGroup} from '../../core/geometry.js';
import {createOrchardTreeModel} from '../../core/objects/trees.js';
import {createRabbitModel} from '../../core/objects/rabbits.js';
import {buildMeadowFlower} from '../../core/objects/vegetation.js';
import {createHumanoidCharacter} from '../../core/humanoid/character-builder.js';
import {createVegetableCropModels} from './vegetable-garden-crops.js';

export function createVegetableGardenModels(THREE,{scene,mesh,matte,round,box,batchParts}){
  const facet=new THREE.IcosahedronGeometry(1,0);
  const cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const tapered=new THREE.CylinderGeometry(.40,.5,1,12);
  const ring=new THREE.TorusGeometry(.5,.045,6,24);
  const wood=0xb48350,dark=0x865b39,cream=0xf3dcaf;
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const b=(g,c,x,y,z,w,h,d)=>part(g,box,c,x,y,z,w,h,d);
  function beam(g,a,z,width,c=wood,geo=box){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...z),d=to.sub(from);
    const m=from.addScaledVector(d,.5),p=part(g,geo,c,m.x,m.y,m.z,width,d.length(),width);
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return p;
  }
  function greenhouse(g){
    const w=1.2,d=1.05,h=1.35,top=2.18,frame=0x659982;
    b(g,0xb9ac90,0,.055,0,2*w+.13,.11,2*d+.13);
    const glass=new THREE.MeshLambertMaterial({color:0xb8e9db,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide});
    const pane=(p,x,y,z,w,h,d,rx=0,rz=0)=>{const panel=addGroup(THREE,p,'Glazing');const m=mesh(box,glass,x,y,z,w,h,d,panel);m.rotation.set(rx,0,rz);return m;};
    for(const x of [-w,w]){
      for(const z of [-d,0,d])beam(g,[x,.11,z],[x,h,z],.075,frame);
      for(const y of [.18,h])beam(g,[x,y,-d],[x,y,d],.075,frame);
      pane(g,x,.76,0,.025,1.08,2*d-.07);
    }
    for(const z of [-d,d]){
      beam(g,[-w,h,z],[0,top,z],.075,frame);
      beam(g,[0,top,z],[w,h,z],.075,frame);
      beam(g,[-w,h,z],[w,h,z],.07,frame);
    }
    beam(g,[0,top,-d],[0,top,d],.09,frame);
    for(const side of [-1,1]){
      const roof=pane(g,side*w/2,(h+top)/2,0,Math.hypot(w,top-h),.025,2*d,0,-side*Math.atan2(top-h,w));roof.name='Greenhouse roof pane';
    }
    pane(g,0,.76,-d,2*w-.08,1.08,.025);
    for(const x of [-.83,.83])pane(g,x,.76,d,.69,1.08,.025);
    const door=addGroup(THREE,g,'Greenhouse door hinge',-.48,.11,d+.035);
    for(const x of [0,.92])b(door,frame,x,.59,0,.058,1.18,.07);
    for(const y of [.02,.59,1.16])b(door,frame,.46,y,0,.92,.055,.07);
    pane(door,.46,.59,0,.84,1.07,.024);
    part(door,round,0xe7c66e,.82,.62,.052,.045,.045,.04);
    for(const x of [-.73,.73]){
      b(g,dark,x,.27,-.15,.66,.29,1.44);
      b(g,0x8f6240,x,.424,-.15,.58,.025,1.34);
      for(let j=0;j<3;j++){
        const z=-.59+j*.43;
        part(g,round,0x78b751,x,.54,z,.13,.14,.13);
        part(g,facet,0x68a443,x+.09,.64,z,.14,.055,.10);
      }
    }
    batchParts(door);batchParts(g);
  }
  function well(g){
    const stoneWall=new THREE.CylinderGeometry(.49,.54,.57,12,1,true);
    part(g,cyl,0x777f76,0,.045,0,1.20,.09,1.20);
    mesh(stoneWall,new THREE.MeshLambertMaterial({color:0xa7aaa0,flatShading:true,side:THREE.DoubleSide}),0,.36,0,1,1,1,g);
    part(g,cyl,0x447f9a,0,.19,0,.91,.025,.91);
    for(let i=0;i<12;i++){
      const a=i*Math.PI*2/12;
      b(g,i%2?0xcac7b6:0xb6b6a5,Math.cos(a)*.53,.65,Math.sin(a)*.53,.27,.18,.21).rotation.y=-a;
    }
    for(const x of [-.63,.63])b(g,wood,x,.93,0,.13,1.86,.13);
    for(const side of [-1,1]){
      b(g,0xa76443,side*.36,1.82,0,.84,.115,1.2).rotation.z=-side*.42;
      b(g,dark,side*.36,1.76,0,.84,.07,1.25).rotation.z=-side*.42;
    }
    const crank=addGroup(THREE,g,'Well crank',0,1.27,0);
    part(crank,cyl,dark,0,0,0,.13,1.54,.13).rotation.z=Math.PI/2;
    b(crank,wood,.79,.13,0,.09,.28,.09);part(crank,cyl,cream,.87,.25,0,.09,.21,.09).rotation.z=Math.PI/2;
    const bucket=addGroup(THREE,g,'Well bucket',0,.71,0);
    part(bucket,tapered,0xa4a99e,0,.12,0,.29,.24,.29);
    const water=part(bucket,cyl,0x477f96,0,.249,0,.24,.015,.24);
    water.name='Well bucket water';water.visible=false;
    part(bucket,ring,0x7e8b86,0,.25,0,.29,.29,.29).rotation.x=Math.PI/2;
    part(bucket,ring,dark,0,.28,0,.25,.33,.25);
    const rope=addGroup(THREE,g,'Well rope',0,1.25,0);
    beam(rope,[0,0,0],[0,-.21,0],.025,0xd0b688,cyl);
    batchParts(crank);batchParts(bucket);batchParts(g);
  }
  function basket(g){
    const w=.82,d=.61;
    b(g,dark,0,.045,0,w-.10,.09,d-.10);
    for(let k=0;k<5;k++){
      const y=.09+k*.06,s=k*.02;
      for(const z of [-1,1])b(g,k%2?wood:0xc49a62,0,y,z*(d/2+s*.55),w+s,.048,.055);
      for(const x of [-1,1])b(g,k%2?0xc49a62:wood,x*(w/2+s*.55),y,0,.055,.048,d+s);
    }
    for(const side of [-1,1])for(let j=0;j<7;j++)
      b(g,0xd9b47c,(j-3)*.12,.20,side*.331,.045,.34,.025).rotation.z=(j%2?.075:-.075);
    for(const side of [-1,1])for(let j=0;j<5;j++)
      b(g,0xd9b47c,side*.441,.20,(j-2)*.125,.025,.34,.045);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/10,z=(i+1)*Math.PI/10;
      beam(g,[Math.cos(a)*.45,.33+Math.sin(a)*.40,0],[Math.cos(z)*.45,.33+Math.sin(z)*.40,0],.065,wood,cyl);
    }
    const contents=addGroup(THREE,g,'Harvest contents',0,.13,0);contents.visible=false;
    batchParts(g);
  }
  function cart(g){
    b(g,dark,0,.58,0,1.13,.13,2.10);
    for(let i=0;i<8;i++)b(g,wood,0,.68,(i-3.5)*.25,1.11,.08,.235);
    for(const side of [-1,1]){
      for(let k=0;k<3;k++)b(g,k===2?dark:wood,side*.58,.76+k*.13,0,.09,.105,2.12);
      for(const z of [-.98,.98])b(g,dark,side*.58,.89,z,.12,.55,.12);
      const wheel=addGroup(THREE,g,'Cart wheel',side*.65,.36,0);
      part(wheel,ring,0x54534a,0,0,0,.64,.64,.65).rotation.y=Math.PI/2;
      part(wheel,cyl,dark,0,0,0,.19,.18,.19).rotation.z=Math.PI/2;
      for(let i=0;i<6;i++){const a=i*Math.PI/3;b(wheel,wood,0,Math.cos(a)*.15,Math.sin(a)*.15,.06,.30,.043).rotation.x=a;}
      batchParts(wheel);
      b(g,dark,side*.36,.53,1.21,.095,.09,.74).rotation.x=-.13;
    }
    b(g,wood,0,.88,-1.01,1.13,.43,.10);
    b(g,dark,0,.47,1.61,.85,.09,.1);
    const contents=addGroup(THREE,g,'Harvest contents',0,.73,0);contents.visible=false;
    batchParts(g);
  }
  function scarecrow(g){
    b(g,dark,0,.87,0,.13,1.74,.13);
    const body=addGroup(THREE,g,'Scarecrow torso pivot',0,1.05,0);
    b(body,0xe2a151,0,.15,0,.58,.68,.34);
    b(body,0x6b8fa8,0,-.06,.18,.43,.38,.06);
    for(const side of [-1,1]){
      b(body,0x6b8fa8,side*.15,.29,.19,.085,.32,.05);
      const arm=addGroup(THREE,body,'Scarecrow arm',side*.28,.35,0);
      arm.rotation.z=side*1.35;
      b(arm,0xe2a151,0,-.23,0,.24,.47,.22);
      for(let i=0;i<4;i++)b(arm,0xe9ce83,(i-1.5)*.042,-.51,0,.028,.17,.035);
      batchParts(arm);
    }
    part(body,round,0xe9c08a,0,.66,0,.29,.31,.27);
    for(const s of [-1,1])part(body,round,0x47372e,s*.105,.72,.24,.039,.046,.028);
    part(body,facet,0xc87b48,0,.65,.277,.049,.058,.036);
    part(body,round,0x75452d,0,.57,.249,.088,.022,.02);
    part(body,cyl,0xe1ba65,0,.92,0,.83,.085,.73);
    part(body,tapered,0xd2a452,0,1.035,0,.48,.24,.45);
    part(body,cyl,0xa16b3e,0,.95,0,.49,.055,.46);
    batchParts(body);
  }
  function tree(g,index){
    const type=['apple','orange','durian','banana'][index-1]??'apple';
    g.userData.fruitType=type;
    const model=createOrchardTreeModel(THREE,{parent:g,mesh,box,round,matte,name:'Garden orchard tree'});
    model.tree.scale.setScalar(.76);
    const f=addGroup(THREE,model.canopy,'Orchard fruit',0,-.20,1.04);
    if(type==='banana'){
      // One large curved banana with tapered ends and a darker tip.
      const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.79,.30,0),new THREE.Vector3(-.45,-.20,0),
        new THREE.Vector3(0,-.32,0),new THREE.Vector3(.48,-.14,0),new THREE.Vector3(.77,.35,0)]),12,.23,7,false);
      part(f,geo,0xf5d34b,0,0,0,1,1,1);
      part(f,cyl,0x89743b,.77,.42,0,.15,.22,.15).rotation.z=-.32;
      part(f,round,0x8a6938,-.79,.30,0,.13,.13,.13);
    }else if(type==='durian'){
      part(f,round,0x819b42,0,0,0,.68,.76,.65);
      const spike=new THREE.ConeGeometry(1,1,5);
      for(let i=0;i<42;i++){
        const y=1-2*(i+.5)/42,a=i*2.399963,r=Math.sqrt(1-y*y);
        const n=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
        const o=part(f,spike,i%2?0x9eaa49:0x718e37,n.x*.65,n.y*.73,n.z*.62,.13,.28,.13);
        o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n);
      }
      part(f,cyl,dark,0,.83,0,.13,.26,.13);
    }else{
      part(f,round,type==='orange'?0xf49b29:0xe95841,0,0,0,.76,type==='orange'?.75:.69,.73);
      part(f,cyl,dark,0,.72,0,.12,.28,.12);
      part(f,facet,0x75b34c,.25,.79,0,.30,.09,.19).rotation.z=.25;
    }
    batchParts(f);batchParts(model.canopy);batchParts(model.tree);
  }
  function flowers(g,index){
    for(let i=0;i<9;i++){
      const a=i*2.399963,r=i===0?0:.28+.12*(i%4);
      const flower=addGroup(THREE,g,'Flower bloom pivot',Math.cos(a)*r,0,Math.sin(a)*r);
      buildMeadowFlower(flower,{mesh,matte,box,facet,round,x:0,y:0,z:0,h:.30+.095*(i%4),color:[0xffd24a,0xf58bb3,0xc5a2ed,0xfff5d4][(index+i)%4],large:true});
      batchParts(flower);
    }
    const butterfly=addGroup(THREE,g,'Flower butterfly',.22,.85,.15);
    part(butterfly,round,0x4f3d35,0,0,0,.038,.038,.135);
    for(const side of [-1,1]){
      const wing=addGroup(THREE,butterfly,'Butterfly wing');wing.rotation.z=side*.3;
      part(wing,round,index%2?0x8ba8f3:0xf39a46,side*.13,0,.035,.145,.03,.12);
      part(wing,round,index%2?0xd8b4ed:0xffcc6c,side*.10,0,-.065,.10,.028,.087);
      batchParts(wing);
    }
    batchParts(g);
  }
  function rabbit(g,index){
    createRabbitModel(THREE,{parent:g,mesh,facet,rounded:round,matte,batchParts,color:index%2?0xe4d0b6:0xac927c,scale:1.13});
  }
  function sparrow(g,index){
    const body=addGroup(THREE,g,'Sparrow body');
    part(body,round,index%2?0xb88d68:0x9b826f,0,.25,0,.19,.18,.25);
    part(body,round,0xe6cdb0,0,.22,.115,.155,.145,.155);
    const head=addGroup(THREE,body,'Sparrow head',0,.39,.17);
    part(head,round,0x856346,0,0,0,.15,.15,.15);
    part(head,facet,0xe4b65f,0,-.025,.14,.055,.04,.10);
    for(const side of [-1,1]){
      part(head,round,0x382c22,side*.105,.037,.098,.036,.04,.025);
      const wing=addGroup(THREE,body,'Sparrow wing',side*.13,.27,-.035);
      part(wing,round,0x865d44,side*.145,0,-.06,.19,.035,.23);
      part(wing,round,0xc69a6c,side*.24,.018,-.13,.10,.023,.16);
      batchParts(wing);
      part(g,cyl,0xbc8c57,side*.07,.07,0,.035,.14,.035);
      part(g,round,0xbc8c57,side*.07,.035,.065,.055,.035,.09);
    }
    part(body,facet,0x79593e,0,.27,-.27,.095,.045,.25).rotation.x=-.22;
    batchParts(head);batchParts(body);batchParts(g);
  }
  function flock(g){
    const birds=[];
    for(const [i,x,z] of [[1,-.48,.22],[2,.48,.25],[3,0,-.40]]){
      const bird=addGroup(THREE,g,'Flock sparrow '+i,x,0,z);
      bird.rotation.y=(i-2)*.28;sparrow(bird,i);birds.push(bird);
    }
    return birds;
  }
  function snail(g,index){
    const body=addGroup(THREE,g,'Snail retractable body');
    const color=index%2?0xe4bd72:0x91b963;
    part(body,round,color,0,.105,.06,.13,.10,.29);
    part(body,round,color,0,.19,.23,.12,.15,.115);
    for(const side of [-1,1]){
      beam(body,[side*.055,.26,.24],[side*.10,.43,.29],.028,color,cyl);
      part(body,round,0x37312a,side*.10,.43,.29,.046,.046,.046);
    }
    const shell=addGroup(THREE,g,'Snail shell',0,.25,-.07);
    part(shell,round,index%2?0xc7824b:0xc59b60,0,0,0,.235,.24,.22);
    // Spiral ridges on both visible sides of the shell.
    for(const side of [-1,1])for(let i=0;i<17;i++){
      const a=i*.47,r=.025+i*.009;
      part(shell,round,0x956544,side*(.202-r*.18),Math.sin(a)*r,Math.cos(a)*r,.024,.027,.027);
    }
    batchParts(shell);batchParts(body);
  }
  function snailPair(g){
    return [-1,1].map((side,i)=>{
      const o=addGroup(THREE,g,'Garden snail '+(i+1),side*.55,0,i*.28);
      o.rotation.y=side*Math.PI/2;snail(o,i+1);return o;
    });
  }
  function farmer(g){
    const person=createHumanoidCharacter({version:1,id:'vegetable-garden-farmer',
      body:{preset:'normal',height:1.65,headSize:1.18,handPose:'grip'},
      skin:{color:'#c89265'},face:{preset:'round',expression:'smile',facialHair:'mustache'},
      hair:{style:'short',color:'#583d29'},
      clothing:{top:{style:'long_sleeve_shirt',color:'#d5a54e'},bottom:{style:'trousers',color:'#527994'},footwear:{style:'boots',color:'#64472e'}}});
    g.add(person.root);
    const head=person.joints.get('head');
    const bounds=new THREE.Box3();
    for(const m of person.meshes.filter(m=>m.parent===head)){m.geometry.computeBoundingBox();m.updateMatrix();bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));}
    const hat=addGroup(THREE,head,'Farmer straw hat');
    head.updateWorldMatrix(true,false);
    const crown=new THREE.Vector3(0,bounds.max.y,0);
    part(hat,cyl,0xe0b65e,0,crown.y-.025,0,.50,.065,.48);
    part(hat,tapered,0xe8c779,0,crown.y+.055,0,.29,.14,.28);
    part(hat,cyl,0x94633a,0,crown.y+.012,0,.30,.045,.29);
    batchParts(hat);
    // The shared character rig remains available for future waving and walking.
    return person;
  }
  // Compact, movable planting bed. A colored stake distinguishes its seed
  // variety; the giant crop model and interaction are owned by the harvest system.
  function plot(g,index){
    const soil=addGroup(THREE,g,'Planting soil');
    part(soil,round,0x98623c,0,.13,0,1.05,.16,.85);
    for(const z of [-.41,0,.41])b(soil,0x80502e,0,.286,z,1.2,.025,.07);
    const stake=addGroup(THREE,g,'Seed marker',-.72,.12,-.55);
    b(stake,dark,0,.23,0,.085,.46,.085);
    const color=[0xe78331,0x569844,0xc5985e][index-1];
    b(stake,color,0,.50,0,.40,.32,.09);
    // A simple pictogram on each stake makes the plot recognizable before planting.
    if(index===1)part(stake,facet,0xffb34c,0,.51,.06,.075,.15,.07).rotation.z=.25;
    else if(index===2)part(stake,round,0xa9df67,0,.51,.06,.13,.13,.06);
    else for(const y of [.44,.56])part(stake,round,0xffdf9d,0,y,.06,.08,.085,.055);
    batchParts(g);
  }
  function wateringCan(g){
    part(g,tapered,0x65aeb9,0,.25,0,.53,.49,.45);
    part(g,cyl,0x458a98,0,.505,0,.26,.04,.26);
    part(g,cyl,0x214e59,0,.527,0,.18,.015,.18);
    beam(g,[.21,.16,0],[.61,.54,0],.105,0x65aeb9,cyl);
    part(g,cyl,0x83c1c4,.62,.56,0,.23,.10,.23).rotation.z=-.65;
    part(g,ring,0x428794,-.20,.32,0,.56,.62,.56);
    batchParts(g);
  }
  return {...createVegetableCropModels(THREE,{mesh,matte,round,box,facet,batchParts}),greenhouse,well,basket,cart,scarecrow,tree,flowers,rabbit,sparrow,flock,snail,snailPair,farmer,wateringCan,plot};
}
