import * as THREE from '../vendor/three.module.min.js';
import { loftGeometry } from '../core/humanoid/geometry.js';
import { createAccessory as createSocketAccessory } from '../core/humanoid/accessory.js';

// A continuous armored head surface, divided into shell, faceplate and inset
// eye panels. Shared boundary vertices keep the plate flush with the shell.
export function armoredHelmetSurfaces(style) {
  const rows=[
    [-1.04,.53,.64],[-.89,.76,.83],[-.63,.92,.98],[-.22,1.04,1.06],
    [.14,1.08,1.09],[.33,1.08,1.06],[.52,1.09,1.03],[.82,.98,.91],
    [1.04,.72,.67],[1.16,.36,.34],
  ];
  const front=[[-1,.20],[-.78,.66],[-.61,.88],[-.16,1.02],[0,1.07],
    [.16,1.02],[.61,.88],[.78,.66],[1,.20]];
  const back=[[1,-.26],[.77,-.78],[.39,-.99],[0,-1.04],[-.39,-.99],[-.77,-.78],[-1,-.26]];
  const rings=rows.map(([y,w,d])=>[...front,...back].map(([x,z])=>[x*w,y,z*d]));
  const n=rings[0].length;
  const surfaces={shell:[],faceplate:[],recess:[],lens:[]};
  const tri=(key,a,b,c)=>surfaces[key].push(...a,...b,...c);
  const quad=(key,a,b,c,d)=>{tri(key,a,b,c);tri(key,a,c,d);};
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const eye=(a,b,c,d)=>{
    // Inset the luminous slit into its surrounding dark frame.
    const inset=(u,v)=>lerp(lerp(a,b,u),lerp(d,c,u),v);
    const inner=[inset(.09,.24),inset(.91,.24),inset(.91,.76),inset(.09,.76)];
    const deep=inner.map(p=>[p[0],p[1],p[2]-.045]);
    const outer=[a,b,c,d];
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      quad('recess',outer[j],outer[k],inner[k],inner[j]);
      quad('recess',inner[j],inner[k],deep[k],deep[j]);
    }
    quad('lens',...deep);
  };
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){
    const j=(i+1)%n,a=rings[r][i],b=rings[r][j],c=rings[r+1][j],d=rings[r+1][i];
    const plate=i>=1&&i<=6&&r>=1&&r<=6 && !(r===6&&(i===1||i===6));
    const partial=style==='mask';
    if(style!=='full_helmet' && (!plate || (partial&&r>4)))continue;
    if(plate&&r===4&&(i===2||i===5))eye(a,b,c,d);
    else if(r===2){
      // Split the whole ring band consistently: a slim dark mouth seam on
      // the frontal cells, without T-junctions or floating detail meshes.
      const lo=lerp(a,d,.37),ro=lerp(b,c,.37),hi=lerp(a,d,.46),ri=lerp(b,c,.46);
      const key=plate?'faceplate':'shell';
      quad(key,a,b,ro,lo);
      quad(plate&&i>=2&&i<=5?'recess':key,lo,ro,ri,hi);
      quad(key,hi,ri,c,d);
    } else quad(plate?'faceplate':'shell',a,b,c,d);
  }
  if(style==='full_helmet'){
    const low=rings[0],high=rings.at(-1);
    for(let i=1;i<n-1;i++){
      tri('shell',low[0],low[i+1],low[i]);
      tri('shell',high[0],high[i],high[i+1]);
    }
  }
  return surfaces;
}

// Fit to actual head bounds. The normalized shell follows the head joint.
export function createHeadwear(asset,character,attach,warnings,hide,reveal) {
  const joint=character.joints.get('head');
  const headMeshes=character.meshes?.filter(mesh=>mesh.parent===joint)??[];
  const head=headMeshes.filter(mesh=>mesh.userData.humanoidPart!=='hair');
  if(!head.length) throw new Error('Fitted headwear requires a built humanoid.');
  const bounds=new THREE.Box3();
  for(const mesh of head) {
    mesh.geometry.computeBoundingBox(); mesh.updateMatrix();
    bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
  }
  const fit=new THREE.Group();
  fit.position.copy(bounds.getCenter(new THREE.Vector3()));
  fit.scale.copy(bounds.getSize(new THREE.Vector3()).multiplyScalar(.5));
  const root=new THREE.Group(); root.name=asset.id; root.add(fit);
  const {style,color,trimColor=color,visorColor='#addcff',hideHair}=asset.headwear;
  const enclosed=style==='full_helmet';
  const helmet=enclosed||style==='helmet'||style==='hood';
  const plate=enclosed||style==='full_mask'||style==='mask';
  const hidden=headMeshes.filter(mesh=>enclosed || ((hideHair??helmet)&&mesh.userData.humanoidPart==='hair'));
  const materials=new Set(), geometries=new Set();
  let details,attached=false,disposed=false;
  function mesh(name,geometry,paint,position=[0,0,0],rotation=[0,0,0],emissive=false) {
    geometries.add(geometry);
    const material=new THREE.MeshStandardMaterial({color:paint,flatShading:true,roughness:style==='hood'?.9:.46,
      side:THREE.DoubleSide,metalness:style==='hood'?0:.32,...(emissive?{emissive:paint,emissiveIntensity:.65}:{})});
    materials.add(material);
    const item=new THREE.Mesh(geometry,material);item.name=name;item.position.fromArray(position);
    item.rotation.set(...rotation);item.castShadow=true;fit.add(item);return item;
  }
  function panel(name,points,depth,paint,z) {
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));
    return mesh(name,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),paint,[0,0,z]);
  }
  function box(name,size,paint,pos,rot,light) { return mesh(name,new THREE.BoxGeometry(...size),paint,pos,rot,light); }
  // Rear and side coverage for open helmets; the facial opening remains free.
  function rearShell() {
    const vertices=[],indices=[],segments=12;
    const rows=[[-.85,.84,.86],[-.45,1.08,1.08],[.32,1.13,1.12]];
    for(const [y,x,z] of rows) for(let i=0;i<=segments;i++) {
      const a=.92+(2*Math.PI-1.84)*i/segments;
      vertices.push(Math.sin(a)*x,y,Math.cos(a)*z);
    }
    for(let r=0;r<rows.length-1;r++) for(let i=0;i<segments;i++) {
      const a=r*(segments+1)+i,b=a+segments+1;
      indices.push(a,a+1,b,a+1,b+1,b);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  try {
    if(helmet && !enclosed) {
      const rows=[[.25,1.13,1.12],[.60,1.13,1.12],[.91,.94,.93],[1.15,.55,.58],[1.2,.17,.18]];
      mesh('helmet shell',loftGeometry(rows,12),color);
      mesh('rear and side guard',rearShell(),color);
    }
    if(plate) {
      const surfaces=armoredHelmetSurfaces(style);
      const paints={shell:color,faceplate:trimColor,recess:'#20272d',lens:visorColor};
      const names={shell:'helmet shell',faceplate:'faceplate',recess:'eye recess',lens:'visor slit'};
      for(const [key,positions] of Object.entries(surfaces)){
        if(!positions.length)continue;
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        g.computeVertexNormals();
        mesh(names[key],g,paints[key],[0,0,0],[0,0,0],key==='lens');
      }
      if(enclosed)for(const side of [-1,1]){
        mesh('temple hinge',new THREE.CylinderGeometry(.29,.32,.12,10),color,[side*1.04,.12,-.15],[0,0,Math.PI/2]);
        mesh('temple inset',new THREE.CylinderGeometry(.16,.18,.035,10),trimColor,[side*1.113,.12,-.15],[0,0,Math.PI/2]);
      }
    } else if(style==='visor') {
      panel('visor frame',[[-.95,.34],[.95,.34],[.88,-.02],[-.88,-.02]],.10,color,1.01);
      box('visor lens',[1.60,.19,.06],visorColor,[0,.16,1.13],[0,0,0]);
    }
    if(asset.nodes.length) {
      const {headwear,...definition}=asset;
      details=createSocketAccessory(definition,character,{attach:false,onWarning:message=>warnings.push(message)});
    }
    const handle={root,warnings,attach(){
      if(attached||disposed)return;
      attached=true;hidden.forEach(hide);joint.add(root);details?.attach();
    },dispose(){
      if(disposed)return;disposed=true;
      if(attached)hidden.forEach(reveal);
      details?.dispose();root.removeFromParent();
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    }};
    if(attach)handle.attach();
    return handle;
  } catch(error) {
    details?.dispose();root.removeFromParent();if(attached)hidden.forEach(reveal);
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());throw error;
  }
}
