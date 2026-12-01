import * as THREE from '../vendor/three.module.min.js';
import { loftGeometry } from '../core/humanoid/geometry.js';
import { createAccessory as createSocketAccessory } from '../core/humanoid/accessory.js';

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
    if(helmet) {
      const rows=enclosed ?
        [[-.99,.55,.63],[-.75,.88,.93],[-.22,1.08,1.12],[.42,1.13,1.12],[.86,.97,.94],[1.14,.54,.57],[1.20,.17,.18]] :
        [[.25,1.13,1.12],[.60,1.13,1.12],[.91,.94,.93],[1.15,.55,.58],[1.2,.17,.18]];
      mesh('helmet shell',loftGeometry(rows,12),color);
      if(!enclosed) mesh('rear and side guard',rearShell(),color);
    }
    if(plate) {
      const points=style==='mask' ? [[-.83,.24],[-.65,.52],[.65,.52],[.83,.24],[.65,-.64],[0,-.79],[-.65,-.64]] :
        [[-.78,.77],[.78,.77],[.94,.38],[.76,-.25],[.50,-.89],[-.50,-.89],[-.76,-.25],[-.94,.38]];
      panel('faceplate',points,.12,trimColor,1.05);
      for(const side of [-1,1]) {
        box('eye recess',[.56,.16,.06],'#26323a',[side*.40,.24,1.185],[0,0,side*-.12]);
        box('visor slit',[.43,.068,.05],visorColor,[side*.40,.25,1.23],[0,0,side*-.12],true);
      }
      box('chin seam',[.58,.055,.055],color,[0,-.58,1.185],[0,0,0]);
      for(const side of [-1,1]) box('jaw trim',[.12,.60,.09],color,[side*.66,-.42,1.105],[0,0,side*-.34]);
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
