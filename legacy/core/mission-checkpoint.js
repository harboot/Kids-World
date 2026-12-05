// Shared mission destination indicator. One color and one sky-reaching beam
// for every destination, independent of indoor ceilings and mission stages.
export const CHECKPOINT_COLOR=0xffd34d;
export const CHECKPOINT_HEIGHT=180;
export function createMissionCheckpoint(THREE,scene,{name='Mission checkpoint',radius=1.83,beamWidth=.75,layer}={}){
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(beamWidth)||beamWidth<=0)throw new RangeError('Invalid checkpoint size');
 const root=new THREE.Group();root.name=name;
 const glow=new THREE.MeshBasicMaterial({color:CHECKPOINT_COLOR,transparent:true,opacity:.24,depthWrite:false,
   side:THREE.DoubleSide,fog:false,toneMapped:false});
 const bright=new THREE.MeshBasicMaterial({color:CHECKPOINT_COLOR,transparent:true,opacity:.54,depthWrite:false,
   side:THREE.DoubleSide,fog:false,toneMapped:false});
 const ringInk=new THREE.MeshBasicMaterial({color:CHECKPOINT_COLOR,side:THREE.DoubleSide,toneMapped:false,fog:false});
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(beamWidth*.83,beamWidth,CHECKPOINT_HEIGHT,12,1,true),glow);
 const core=new THREE.Mesh(new THREE.CylinderGeometry(beamWidth*.18,beamWidth*.26,CHECKPOINT_HEIGHT,8,1,true),bright);
 beam.name='Checkpoint sky beam';core.name='Checkpoint beam core';
 beam.position.y=core.position.y=CHECKPOINT_HEIGHT/2;
 const ring=new THREE.Mesh(new THREE.RingGeometry(radius*.88,radius,32).rotateX(-Math.PI/2),ringInk);
 ring.name='Checkpoint ground ring';ring.position.y=.075;
 // Keep ordinary depth testing: the roof masks only the part physically inside
 // it; the continuous beam above the roof remains visible from outside.
 for(const mesh of [beam,core,ring]){mesh.raycast=()=>{};mesh.castShadow=false;mesh.receiveShadow=false;}
 root.add(beam,core,ring);
 if(layer!==undefined)root.traverse(node=>node.layers.set(layer));
 root.visible=false;scene.add(root);
 return {root,show(point){root.position.set(point.x,point.y??.03,point.z);root.visible=true;},clear(){root.visible=false;}};
}
