import {addGroup} from '../../core/geometry.js';

// One oversized, easily recognizable fruit per plant. All harvest pivots are
// independent of their stems/leaves, so the same model can fall and regrow.
export function createVegetableCropModels(THREE,{mesh,matte,round,box,facet,batchParts}){
  const stem=new THREE.CylinderGeometry(.5,.5,1,8);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  function leaf(g,x,y,z,a,size=1){
    const o=part(g,round,0x649b42,x,y,z,.26*size,.07*size,.43*size);o.rotation.y=a;return o;
  }
  // Folded central vein and tapered silhouette; each species gets its own
  // leaf shape rather than a stack of identical oval discs.
  function bladeGeometry(widths,heights){
    const vertices=[],indices=[],n=widths.length;
    for(let i=0;i<n;i++){
      const z=i/(n-1),w=Math.max(.005,widths[i]),y=heights[i];
      vertices.push(-w,y,z,0,y+.045*Math.sin(Math.PI*z),z,w,y,z);
      if(i){const k=(i-1)*3;indices.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    return geo;
  }
  const longLeaf=bladeGeometry([0,.11,.14,.09,0],[0,.37,.49,.40,.12]);
  const broadLeaf=bladeGeometry([0,.27,.35,.20,0],[0,.12,.13,.07,0]);
  const lobedLeaf=bladeGeometry([0,.21,.38,.24,.32,.13,0],[0,.08,.12,.08,.09,.04,0]);
  const leafMats=new Map();
  function blade(g,geo,c,x,y,z,a,len,width=1){
    if(!leafMats.has(c))leafMats.set(c,new THREE.MeshLambertMaterial({color:c,flatShading:true,side:THREE.DoubleSide}));
    const o=mesh(geo,leafMats.get(c),x,y,z,width*len,len,len,g);o.rotation.y=a;return o;
  }
  function stalk(g,a,b,width,color=0x558a40){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.sub(from);
    const p=from.addScaledVector(d,.5),o=part(g,stem,color,p.x,p.y,p.z,width,d.length(),width);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  }
  function tomato(g){
    const p=addGroup(THREE,g,'Tomato plant 1');
    stalk(p,[0,0,0],[.05,1.65,0],.13);
    // Compound tomato leaves on branching stems, with alternating leaflets.
    for(let i=0;i<4;i++){
      const a=i*2.4,y=.38+i*.28,x=Math.sin(a)*.62,z=Math.cos(a)*.62;
      stalk(p,[0,y,0],[x,y+.18,z],.075);
      for(let j=0;j<3;j++)for(const side of [-1,1]){
        const t=.23+j*.25;
        blade(p,lobedLeaf,j%2?0x619b40:0x79ad49,x*t,y+.18*t,z*t,a+side*.95,.44,.72);
      }
    }
    part(p,box,0xbe8b59,-.32,.9,-.2,.09,1.8,.09);
    const f=addGroup(THREE,p,'Tomato fruit 1',.18,1.1,.37);
    part(f,round,0xe84e34,0,0,0,.64,.55,.62);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;leaf(f,.16*Math.sin(a),.52,.16*Math.cos(a),a,.53);}
    part(f,stem,0x4a8035,0,.58,0,.1,.22,.1);
    batchParts(f);batchParts(p);
  }
  function corn(g){
    const p=addGroup(THREE,g,'Corn plant 1');
    stalk(p,[0,0,0],[0,2.25,0],.15,0x6a9c41);
    for(let i=0;i<5;i++)blade(p,longLeaf,i%2?0x75aa42:0x548b38,0,.30+i*.34,0,i*2.4,1.25-i*.07,1.35);
    // Tassel at the top of the stalk, distinct from the single giant ear.
    for(let i=0;i<5;i++){const a=i*2.4;stalk(p,[0,2.12,0],[Math.sin(a)*.19,2.43,Math.cos(a)*.19],.055,0xd6b85e);}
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
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5,x=.68*Math.sin(a),z=.68*Math.cos(a);
      stalk(p,[0,.10,0],[x,.15,z],.10);
      blade(p,lobedLeaf,i%2?0x7db34b:0x609b3e,x,.14,z,a,.68,1.6);
    }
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
    const p=addGroup(THREE,g,'Eggplant plant 1');
    stalk(p,[0,0,0],[0,1.65,0],.15,0x73894b);
    for(let i=0;i<5;i++){
      const a=i*2.4,y=.4+i*.23,x=Math.sin(a)*.25,z=Math.cos(a)*.25;
      stalk(p,[0,y,0],[x,y+.12,z],.07,0x7c9650);
      blade(p,broadLeaf,i%2?0x749d4a:0x638c43,x,y+.12,z,a,.78,1.15);
    }
    const f=addGroup(THREE,p,'Eggplant fruit 1',.15,.95,.45);
    part(f,round,0x8650a0,0,-.18,0,.53,.72,.52);
    part(f,round,0x8650a0,0,.42,0,.34,.43,.34);
    part(f,facet,0x518737,0,.68,0,.38,.18,.38);
    part(f,stem,0x5b853b,0,.81,0,.13,.28,.13).rotation.z=.22;
    batchParts(f);batchParts(p);
  }
  return {tomato,corn,pumpkin,cabbage,eggplant};
}
