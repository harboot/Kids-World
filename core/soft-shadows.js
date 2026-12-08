// One batched, soft shadow overlay for selected large objects only.
// Fixed tessellation conforms to the scene surface; hidden queue roots collapse their
// patch. Buffers and texture are allocated once, and only moving patches change.
export function createSoftShadows(THREE,{scene,ground,objects,name='Soft object shadows',heightAt=(x,z)=>ground(x,z)+.075,color=0x30492a,opacity=.40}){
  const size=32,pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const r=Math.hypot((i+.5)/size*2-1,(j+.5)/size*2-1);
    const a=Math.max(0,1-r*r),k=(j*size+i)*4;
    pixels[k]=pixels[k+1]=pixels[k+2]=255;
    pixels[k+3]=Math.round(255*a*a);
  }
  const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
  const n=8,stride=(n+1)**2,positions=new Float32Array(objects.length*stride*3);
  const uv=new Float32Array(objects.length*stride*2),indices=[];
  for(let k=0;k<objects.length;k++)for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const v=k*stride+j*(n+1)+i;uv[v*2]=i/n;uv[v*2+1]=j/n;
    if(i<n&&j<n)indices.push(v,v+n+1,v+1,v+1,v+n+1,v+n+2);
  }
  const geometry=new THREE.BufferGeometry();
  const attr=new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',attr);geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(indices);
  const material=new THREE.MeshBasicMaterial({map:texture,color,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const overlay=new THREE.Mesh(geometry,material);
  overlay.name=name;overlay.frustumCulled=false;scene.add(overlay);
  const cache=objects.map(()=>({x:NaN,z:NaN,yaw:NaN,visible:null})),p=new THREE.Vector3();
  function update(){
    let changed=false;
    objects.forEach(({object,rx,rz,dx=0,dz=0,getYaw,heightAt:objectHeight=heightAt},k)=>{
      let visible=true;for(let node=object;node;node=node.parent)if(!node.visible){visible=false;break;}
      if(visible)object.getWorldPosition(p);
      const x=visible?p.x+dx:0,z=visible?p.z+dz:0,c=cache[k];
      const yaw=visible?(getYaw?.()??0):0;
      if(c.visible===visible&&Math.abs(c.x-x)<.0001&&Math.abs(c.z-z)<.0001&&Math.abs(c.yaw-yaw)<.0001)return;
      c.visible=visible;c.x=x;c.z=z;c.yaw=yaw;changed=true;
      const cos=Math.cos(yaw),sin=Math.sin(yaw);
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        const v=(k*stride+j*(n+1)+i)*3;
        const u=(i/n*2-1)*rx,w=(j/n*2-1)*rz;
        const wx=visible?x+u*cos+w*sin:0,wz=visible?z+w*cos-u*sin:0;
        positions[v]=wx;positions[v+1]=visible?objectHeight(wx,wz):0;positions[v+2]=wz;
      }
    });
    if(changed)attr.needsUpdate=true;
  }
  update();return {update};
}
