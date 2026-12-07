import {addGroup} from '../../core/geometry.js';

// One oversized, easily recognizable fruit per plant. All harvest pivots are
// independent of their stems/leaves, so the same model can fall and regrow.
export function createVegetableCropModels(THREE,{mesh,matte,round,box,facet,batchParts}){
  const stem=new THREE.CylinderGeometry(.5,.5,1,8);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  function leaf(g,x,y,z,a,size=1){
    const o=part(g,round,0x649b42,x,y,z,.26*size,.07*size,.43*size);o.rotation.y=a;return o;
  }
  function support(g,h){
    part(g,stem,0x5f9442,0,h/2,0,.12,h,.12);
    for(let i=0;i<4;i++){const a=i*2.4;leaf(g,.25*Math.sin(a),.35+i*.18,.25*Math.cos(a),a,1.3);}
  }
  function tomato(g){
    const p=addGroup(THREE,g,'Tomato plant 1');support(p,1.65);
    part(p,box,0xbe8b59,-.32,.9,-.2,.09,1.8,.09);
    const f=addGroup(THREE,p,'Tomato fruit 1',.18,1.1,.37);
    part(f,round,0xe84e34,0,0,0,.64,.55,.62);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;leaf(f,.16*Math.sin(a),.52,.16*Math.cos(a),a,.53);}
    part(f,stem,0x4a8035,0,.58,0,.1,.22,.1);
    batchParts(f);batchParts(p);
  }
  function corn(g){
    const p=addGroup(THREE,g,'Corn plant 1');support(p,2.05);
    for(const side of [-1,1])leaf(p,side*.54,.55,0,side*Math.PI/2,1.65).rotation.z=side*.48;
    const f=addGroup(THREE,p,'Corn ear',.27,1.26,.28);
    part(f,round,0xf4c84b,0,0,0,.42,.79,.41);
    // A few clear rows mark the single ear, rather than tiny scattered corn.
    for(let row=0;row<5;row++)for(let i=0;i<8;i++){
      const a=i*Math.PI/4,rad=.36*Math.sqrt(1-((row-2)*.31)**2);
      part(f,round,row%2?0xffdb68:0xf4d050,Math.sin(a)*rad,(row-2)*.25,Math.cos(a)*rad,.105,.125,.105);
    }
    for(const side of [-1,1])part(f,round,0x619c3c,side*.31,-.34,0,.18,.56,.26).rotation.z=-side*.25;
    batchParts(f);batchParts(p);
  }
  function pumpkin(g){
    const p=addGroup(THREE,g,'Pumpkin plant 1');
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;leaf(p,.64*Math.sin(a),.11,.64*Math.cos(a),a,1.35);}
    const f=addGroup(THREE,p,'Pumpkin fruit',0,.58,0);
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;part(f,round,i%2?0xef8b27:0xf5a335,Math.cos(a)*.31,0,Math.sin(a)*.31,.48,.58,.48);}
    part(f,stem,0x648c36,0,.65,0,.19,.35,.19).rotation.z=.25;
    batchParts(f);batchParts(p);
  }
  function cabbage(g){
    const p=addGroup(THREE,g,'Cabbage plant 1');
    const f=addGroup(THREE,p,'Cabbage head',0,.56,0);
    part(f,round,0xb5d887,0,0,0,.62,.56,.62);
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7,l=addGroup(THREE,f,'Cabbage leaf pivot',0,-.14,0,a);
      part(l,round,j%2?0x78b85c:0x97c96c,0,.06,.36,.34,.16,.53).rotation.x=-.42;
      batchParts(l);
    }
    const worm=addGroup(THREE,p,'Hidden cabbage caterpillar',0,1.08,0);
    for(let j=0;j<5;j++)part(worm,round,j===4?0xd9e66d:0x83b63e,0,.025*Math.sin(j),j*.13-.26,.09,.10,.10);
    for(const side of [-1,1])part(worm,facet,0x303b20,side*.048,.044,.334,.024,.028,.022);
    batchParts(worm);worm.visible=false;batchParts(f);batchParts(p);
  }
  function eggplant(g){
    const p=addGroup(THREE,g,'Eggplant plant 1');support(p,1.75);
    const f=addGroup(THREE,p,'Eggplant fruit 1',.15,.95,.45);
    part(f,round,0x8650a0,0,-.18,0,.53,.72,.52);
    part(f,round,0x8650a0,0,.42,0,.34,.43,.34);
    part(f,facet,0x518737,0,.68,0,.38,.18,.38);
    part(f,stem,0x5b853b,0,.81,0,.13,.28,.13).rotation.z=.22;
    batchParts(f);batchParts(p);
  }
  return {tomato,corn,pumpkin,cabbage,eggplant};
}
