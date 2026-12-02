// Merge rigid, opaque humanoid parts within one joint only.
// The courtyard IK stretches individual arm/leg meshes; those joints are excluded.
export function batchRigidJointParts(THREE, rig) {
  const excluded=/(Shoulder|Elbow|Hip|Knee)$/;
  const surfaces=new Map();
  const point=new THREE.Vector3(), normal=new THREE.Vector3(), normalMatrix=new THREE.Matrix3();
  for(const [id,joint] of rig.joints){
    if(excluded.test(id))continue;
    const candidates=joint.children.filter(m=>m.isMesh && m.visible && !m.isInstancedMesh &&
      !m.isSkinnedMesh && !m.children.length && m.material?.isMeshStandardMaterial &&
      !m.material.transparent && !m.material.map && !m.material.vertexColors &&
      m.material.flatShading && m.material.opacity===1 && m.material.roughness===.84 &&
      m.material.metalness===0 && m.material.emissive.getHex()===0 &&
      m.material.side===THREE.FrontSide && m.geometry.attributes.position &&
      m.geometry.attributes.normal && !m.geometry.attributes.color);
    const groups=new Map();
    for(const mesh of candidates){
      const key=[mesh.castShadow,mesh.receiveShadow,mesh.layers.mask,mesh.renderOrder].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(mesh);
    }
    for(const [key,meshes] of groups){
      if(meshes.length<2)continue;
      const positions=[],normals=[],colors=[],indices=[];
      for(const mesh of meshes){
        mesh.updateMatrix();
        const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
        normalMatrix.getNormalMatrix(mesh.matrix);
        const offset=positions.length/3,{r,g:green,b}=mesh.material.color;
        for(let i=0;i<p.count;i++){
          positions.push(...point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrix).toArray());
          normals.push(...normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix).toArray());
          colors.push(r,green,b);
        }
        for(let i=0;i<(g.index?.count??p.count);i++)indices.push(offset+(g.index?g.index.getX(i):i));
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geometry.setIndex(indices);geometry.computeBoundingSphere();
      if(!surfaces.has(key))surfaces.set(key,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.84}));
      const first=meshes[0], merged=new THREE.Mesh(geometry,surfaces.get(key));
      merged.name=id+' rigid visual batch';merged.castShadow=first.castShadow;
      merged.receiveShadow=first.receiveShadow;merged.layers.mask=first.layers.mask;merged.renderOrder=first.renderOrder;
      // Keep original meshes attached for rig contacts and ownership; renderer skips them.
      for(const mesh of meshes)mesh.visible=false;
      joint.add(merged);
    }
  }
}
