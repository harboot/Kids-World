import {addGroup} from '../geometry.js';
// Shared movable play props used by Rabbit Hill and Windmill Meadow.
export function createMeadowPlayProps(THREE,{scene,mesh,matte,round,facet,batchParts}){
  const box=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const wood=matte(0x9b653e),cream=matte(0xffebcc),dark=matte(0x493a35);
  const root=name=>addGroup(THREE,scene,name);
  const part=(g,geo,c,x,y,z,sx,sy,sz)=>mesh(geo,typeof c==='number'?matte(c):c,x,y,z,sx,sy,sz,g);
  function pinwheels(){
    const g=root('Five colorful pinwheels');
    const colors=[[0xf36b72,0xffd35c],[0x62bce8,0x7ac878],[0xb58be9,0xf4a2c3],[0xf5a34a,0xfff1b8],[0x37b7ac,0xf18cb8]];
    // Staggered compact cluster, with five independently scaled rotors and poles.
    const layout=[[-.70,.26,.78],[-.45,-.32,1.13],[.10,.30,.63],[.42,-.34,1.28],[.78,.18,.94]];
    for(let i=0;i<layout.length;i++){
      const [x,z,size]=layout[i];
      const stick=addGroup(THREE,g,'Small windmill '+(i+1),x,0,z);
      stick.scale.setScalar(size);
      const h=1.15;
      part(stick,cyl,wood,0,h/2,0,.075,h,.075);
      const rotor=addGroup(THREE,stick,'Small windmill rotor',0,h,.045);
      for(let j=0;j<4;j++){
        const vane=part(rotor,facet,colors[i][j%2],Math.cos(j*Math.PI/2)*.19,Math.sin(j*Math.PI/2)*.19,0,.19,.12,.035);
        vane.rotation.z=j*Math.PI/2+.58;vane.rotation.y=.34;
      }
      part(rotor,round,cream,0,0,.065,.065,.065,.045);batchParts(rotor);
    }return g;
  }
  function sheep(small=false){
    const g=root(small?'Little lamb':'Adult sheep');g.scale.setScalar(small?.65:1);
    const rig=addGroup(THREE,g,'Sheep dance pivot',0,.54,-.40);
    const frame=addGroup(THREE,rig,'Sheep rest frame',0,-.54,.40);
    const body=addGroup(THREE,frame,'Sheep wool body',0,.68,0);
    part(body,round,cream,0,.12,-.07,.49,.43,.72);
    for(let i=0;i<14;i++){
      const a=i*2.399963,z=-.51+(i%5)*.24;
      part(body,round,i%3?cream:0xf4d5ad,Math.cos(a)*.30,.14+Math.sin(a)*.25,z,.26,.25,.28);
    }
    part(body,round,cream,0,.15,-.68,.18,.19,.25);batchParts(body);
    const head=addGroup(THREE,frame,'Sheep head',0,.89,.52);
    part(head,round,0x9e7760,0,.02,.08,.26,.30,.29);
    part(head,round,0xb99073,0,-.075,.26,.23,.16,.19);
    part(head,round,cream,0,.23,-.01,.26,.15,.24);
    for(const side of [-1,1]){
      part(head,round,0x9e7760,side*.30,.09,0,.21,.075,.095).rotation.z=side*.28;
      part(head,round,dark,side*.16,.095,.265,.043,.055,.035);
      part(head,round,0xfff5e7,side*.16+.012,.112,.292,.014,.014,.012);
      for(const z of [-.40,.36]){
        const leg=addGroup(THREE,frame,'Sheep leg',side*.28,.54,z);
        part(leg,cyl,0x9e7760,0,-.22,0,.13,.44,.13);
        part(leg,box,dark,0,-.49,.025,.17,.10,.20);
      }
    }
    part(head,round,dark,0,-.08,.425,.077,.042,.025);batchParts(head);
    return g;
  }
  function mushrooms(){
    const g=root('Colorful mushroom cluster');
    for(const [x,z,s,c] of [[-.38,.1,.46,0xde6455],[.27,-.16,.56,0xf2a94f],[.44,.31,.31,0xb988d8],[-.15,-.36,.36,0xdc795a]]){
      const cap=addGroup(THREE,g,'Meadow mushroom',x,0,z);
      part(cap,cyl,cream,0,s*.47,0,s*.33,s*.94,s*.33);
      part(cap,round,c,0,s*.91,0,s*.76,s*.42,s*.76);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;part(cap,round,cream,Math.cos(a)*s*.32,s*1.25,Math.sin(a)*s*.32,s*.095,.025,s*.095);
      }
      batchParts(cap);
    }return g;
  }
  return {pinwheels,sheep,mushrooms};
}
