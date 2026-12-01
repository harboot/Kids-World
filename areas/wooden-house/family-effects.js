import * as THREE from '../../vendor/three.module.min.js';

export function createGreetingHearts(scene,mother,camera){
  const root=new THREE.Group();root.name='Mom greeting hearts';scene.add(root);
  const shape=new THREE.Shape();
  shape.moveTo(0,-.12);shape.bezierCurveTo(-.25,.04,-.15,.22,0,.12);
  shape.bezierCurveTo(.15,.22,.25,.04,0,-.12);
  const geometry=new THREE.ShapeGeometry(shape,12);
  const hearts=Array.from({length:5},(_,i)=>{
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:i%2?0xff719e:0xe74575,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
    mesh.name='Greeting heart '+(i+1);root.add(mesh);return mesh;
  });
  root.visible=false;
  return {
    pose(progress,visible,still){
      root.visible=visible;if(!visible)return;
      root.position.copy(mother.position);root.position.y+=1.94;
      hearts.forEach((mesh,i)=>{
        const p=still?.45:Math.min(1,progress*1.35+i*.09);
        mesh.position.set((i-2)*.145+Math.sin(p*3+i)*.04,p*.53+Math.abs(i-2)*.09,.08*Math.sin(i*2));
        mesh.scale.setScalar(.53+i%2*.16+p*.19);
        mesh.material.opacity=still?1:Math.min(1,(1-p)*4);
        mesh.quaternion.copy(camera?.quaternion??mother.quaternion);
      });
    },
    hide(){root.visible=false;}
  };
}

// Camera-local viewmodel; never moves or rotates the actual player camera.
export function createClappingHands(viewmodel){
  const root=new THREE.Group();root.name='Player clapping hands';root.visible=false;
  viewmodel?.add(root);
  const skin=new THREE.MeshStandardMaterial({color:0xe0ac84,roughness:.88,flatShading:true});
  const cuff=new THREE.MeshStandardMaterial({color:0x6c9cb2,roughness:.95,flatShading:true});
  const ball=new THREE.SphereGeometry(1,10,7);
  const hands=[-1,1].map(side=>{
    const hand=new THREE.Group();hand.name=side<0?'Player left clapping hand':'Player right clapping hand';root.add(hand);
    const part=(mat,x,y,z,sx,sy,sz)=>{
      const mesh=new THREE.Mesh(ball,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);hand.add(mesh);return mesh;
    };
    part(skin,0,0,0,.036,.071,.050);
    for(let i=0;i<4;i++)part(skin,0,.079-(i===3?.014:0),-.034+i*.022,.018,.045-(i===3?.008:0),.014);
    part(skin,-side*.013,.018,.058,.025,.038,.018).rotation.x=.45;
    part(skin,0,-.115,.012,.034,.078,.038);
    part(cuff,0,-.201,.033,.050,.102,.050);
    return hand;
  });
  return {
    pose(progress,visible,still){
      root.visible=!!viewmodel&&visible&&!still;
      if(!root.visible)return;
      const envelope=Math.min(1,progress*9,(1-progress)*9);
      const open=.5+.5*Math.cos(progress*Math.PI*6);
      hands.forEach((hand,i)=>{
        const sign=i===0?-1:1;
        hand.position.set(sign*(.036+.125*open),-.24-(1-envelope)*.24,-.57);
        hand.rotation.set(-.22,sign*.10,sign*(.05+.22*open));
      });
    },
    hide(){root.visible=false;}
  };
}
