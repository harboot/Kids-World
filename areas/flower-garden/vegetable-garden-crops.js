import {addGroup} from '../../core/geometry.js';

// Each plant and each harvestable fruit has its own pivot for 5C/5D.
// Shared geometry/materials are supplied by the scene.
export function createVegetableCropModels(THREE,{mesh,matte,round,box,facet,batchParts}){
  const stem=new THREE.CylinderGeometry(.5,.5,1,7);
  const taper=new THREE.CylinderGeometry(.32,.5,1,9);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const leaf=(g,x,y,z,yaw,scale=1,color=0x579b42)=>{
    // Leaves on these crops sway with their plant, so they can share its static batch.
    const p=part(g,facet,color,x+Math.sin(yaw)*.16*scale,y+.045,z+Math.cos(yaw)*.16*scale,.16*scale,.055*scale,.27*scale);
    p.rotation.set(-.25,yaw,0,'YXZ');
    return p;
  };
  function fruit(g,name,x,y,z,color,scale,kind){
    const f=addGroup(THREE,g,name,x,y,z);
    if(kind==='pumpkin'){
      for(let i=0;i<9;i++){const a=i*Math.PI*2/9;
        part(f,round,i%2?0xef8b27:0xf5a335,Math.cos(a)*.115,0,Math.sin(a)*.115,.20,.25,.20);
      }
      part(f,stem,0x648c36,0,.255,0,.075,.17,.075).rotation.z=.28;
    }else if(kind==='eggplant'){
      part(f,round,color,0,-.105,0,.132,.27,.135).rotation.z=.15;
      part(f,round,color,0,.09,0,.095,.14,.10);
      part(f,facet,0x518737,0,.18,0,.13,.065,.13);
      part(f,stem,0x5b853b,0,.24,0,.042,.12,.042).rotation.z=.22;
    }else{
      part(f,round,color,0,0,0,.17,.155,.17);
      for(let i=0;i<5;i++){const a=i*Math.PI*2/5;part(f,facet,0x427e35,Math.cos(a)*.054,.148,Math.sin(a)*.054,.08,.025,.05).rotation.y=-a;}
      part(f,stem,0x417e35,0,.185,0,.035,.09,.035);
    }
    f.scale.setScalar(scale);batchParts(f);return f;
  }
  function tomato(g){
    for(let i=0;i<3;i++){
      const p=addGroup(THREE,g,'Tomato plant '+(i+1),(i-1)*.56,0,i%2*.24-.12);
      const h=.87+(i%2)*.18;
      part(p,stem,0x4b8d3d,0,h/2,0,.055,h,.055);
      part(p,box,0xbc8f5c,.13,h*.61,-.13,.055,h*1.35,.055);
      part(p,box,0xe6c398,.06,h*.7,-.05,.20,.025,.06);
      for(let j=0;j<5;j++)leaf(p,0,.23+j*.13,0,j*2.4,1.15,j%2?0x71b54a:0x4f963e);
      for(let j=0;j<3;j++){const a=.5+j*2.2;
        fruit(p,'Tomato fruit '+(j+1),Math.sin(a)*.20,.36+j*.17,Math.cos(a)*.20,j===2?0xf4aa3c:0xe95642, .84+(j%2)*.17,'tomato');
      }
      batchParts(p);
    }
  }
  function corn(g){
    for(let i=0;i<3;i++){
      const p=addGroup(THREE,g,'Corn plant '+(i+1),(i-1)*.48,0,(i%2)*.28-.14);
      const h=1.34+(i%2)*.23;
      part(p,stem,0x68a641,0,h/2,0,.065,h,.065);
      for(let j=0;j<5;j++){
        const a=j*2.4;
        part(p,facet,0x76b74b,Math.sin(a)*.22,.37+j*.20,Math.cos(a)*.22,.10,.065,.37).rotation.set(-.4,a,0,'YXZ');
      }
      const ear=addGroup(THREE,p,'Corn ear',.12,h*.61,.02);ear.rotation.z=-.34;
      part(ear,round,0xf4d354,0,0,0,.115,.27,.105);
      for(let row=0;row<5;row++)for(let j=0;j<5;j++){
        const a=j*Math.PI*2/5;
        part(ear,facet,row%2?0xffe274:0xf4c84a,Math.cos(a)*.096,(row-2)*.075,Math.sin(a)*.096,.041,.046,.041);
      }
      for(const side of [-1,1])part(ear,round,0x5f9b43,side*.09,-.07,-.035,.071,.26,.085).rotation.z=side*.19;
      for(let j=0;j<4;j++)part(p,taper,0xd7b765,(j-1.5)*.033,h+.11,0,.023,.23,.023).rotation.z=(j-1.5)*.25;
      batchParts(ear);batchParts(p);
    }
  }
  function pumpkin(g){
    for(let i=0;i<3;i++){
      const p=addGroup(THREE,g,'Pumpkin plant '+(i+1),(i-1)*.56,0,i%2*.36-.15);
      for(let j=0;j<4;j++)leaf(p,0,.055,0,j*Math.PI/2,1.25,0x559442);
      part(p,stem,0x649c48,.18,.05,0,.045,.38,.045).rotation.z=Math.PI/2;
      fruit(p,'Pumpkin fruit',0,.24,0,0xf39732,.8+.18*i,'pumpkin');
      batchParts(p);
    }
  }
  function cabbage(g){
    for(let i=0;i<3;i++){
      const p=addGroup(THREE,g,'Cabbage plant '+(i+1),(i-1)*.56,0,i%2*.28-.13);
      part(p,round,0xb5d887,0,.19,0,.22,.205,.22);
      for(let j=0;j<7;j++){
        const a=j*Math.PI*2/7;
        const l=addGroup(THREE,p,'Cabbage leaf pivot',0,.105,0,a);
        part(l,round,j%2?0x78b85c:0x97c96c,0,.075,.15,.13,.105,.23).rotation.x=-.42;
      }
      const worm=addGroup(THREE,p,'Hidden cabbage caterpillar',0,.33,0);
      for(let j=0;j<5;j++)part(worm,round,j===4?0xd9e66d:0x83b63e,0,.015*Math.sin(j),j*.065-.13,.045,.05,.05);
      for(const side of [-1,1])part(worm,facet,0x303b20,side*.024,.022,.167,.012,.014,.011);
      batchParts(worm);worm.visible=false;
    }
  }
  function eggplant(g){
    for(let i=0;i<3;i++){
      const p=addGroup(THREE,g,'Eggplant plant '+(i+1),(i-1)*.53,0,i%2*.24-.12);
      const h=.79+i*.08;
      part(p,stem,0x67983e,0,h/2,0,.06,h,.06);
      for(let j=0;j<4;j++)leaf(p,0,.24+j*.13,0,j*2.1,1.25,0x779f49);
      for(let j=0;j<2;j++){const a=(j*2-1)*.95;
        fruit(p,'Eggplant fruit '+(j+1),Math.sin(a)*.21,.43+j*.18,Math.cos(a)*.19,0x8650a0,.91,'eggplant');
      }
      batchParts(p);
    }
  }
  return {tomato,corn,pumpkin,cabbage,eggplant};
}
