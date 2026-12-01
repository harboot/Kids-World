import * as THREE from '../../vendor/three.module.min.js';
import { createEquipment } from './equipment.js';
import { createHumanoidProfile } from './profile.js';
import { loftGeometry } from './geometry.js';
import { hide, reveal } from './equipment-visibility.js';

const canonical = createHumanoidProfile().dimensions;
const active = new WeakMap();
const sides = ['left','right'];
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const hex = /^#[0-9a-f]{6}$/i;
const validScale = n => Number.isFinite(n) && n > 0 && n <= 4;
const materialColor = (value, fallback) => {
  const result = value ?? fallback;
  if (typeof result !== 'string' || !hex.test(result)) throw new Error('Expected costume color #RRGGBB.');
  return result;
};

// Compute actual visible mesh bounds in joint-local coordinates. No dependency
// on scene object names, global scale, or the NPC's current pose.
function jointBounds(character,id) {
  const joint=character.joints.get(id);
  const bounds=new THREE.Box3();
  for(const mesh of joint.children) {
    if(!mesh.isMesh || !mesh.visible) continue;
    mesh.geometry.computeBoundingBox();
    mesh.updateMatrix();
    bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
  }
  if(bounds.isEmpty()) throw new Error('No visible body geometry at '+id);
  return bounds;
}

// Scale props about their socket/grip origin, not about their geometric center.
// Existing callers of createEquipment retain their exact scale.
export function npcAccessoryScale(character,socket,mode='body') {
  if(mode==='none') return 1;
  const d=character.spec.dimensions;
  const body=d.height/canonical.height;
  if(mode==='body') return body;
  if(mode!=='socket') throw new Error('Unknown NPC accessory scale mode.');
  if(socket==='leftHand'||socket==='rightHand') return body*(character.config?.body.handSize??1);
  if(socket==='head'||socket==='face') return body*(character.config?.body.headSize??1);
  if(socket==='leftFoot'||socket==='rightFoot') return d.footLength/canonical.footLength;
  return body;
}

// Only use on live, unbatched humanoids. Handles are explicitly owned by the
// caller; one costume at a time, dispose before character disposal.
export function createNpcCostume(character, options={}) {
  if(!character?.config || !character.meshes || !character.joints) throw new Error('Costume requires a built humanoid.');
  if(active.has(character)) throw new Error('Dispose the previous NPC costume before equipping another.');
  const allowed=['garment','headwear','dress','robe','armor','cape','gloves','accessories'];
  if(Object.keys(options).some(k=>!allowed.includes(k))) throw new Error('Unknown NPC costume option.');
  for(const key of allowed.filter(k=>k!=='accessories')){
    const value=options[key];
    if(value!==undefined&&(!value||typeof value!=='object'||Array.isArray(value))) throw new Error('Invalid NPC costume '+key+'.');
  }
  if(options.dress&&options.robe)throw new Error('Choose dress or robe.');
  if((options.dress||options.robe)&&(options.garment||options.armor))throw new Error('Choose dress/robe or garment/armor for the torso.');
  if(options.accessories!==undefined && !Array.isArray(options.accessories)) throw new Error('Expected costume accessories array.');
  const handles=[],meshes=[],hidden=[],geometries=new Set(),materials=new Map(),warnings=[];
  const updates=[];
  const height=character.spec.dimensions.height/canonical.height;
  let disposed=false;
  function mat(color,metal=false,cloth=false) {
    const key=[color,metal,cloth].join(':');
    if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({
      color,flatShading:true,roughness:metal?.43:.86,metalness:metal?.46:0,
      side:cloth?THREE.DoubleSide:THREE.FrontSide,
    }));
    return materials.get(key);
  }
  function own(id,name,geometry,material) {
    geometries.add(geometry);
    const m=new THREE.Mesh(geometry,material);
    m.name=name;m.castShadow=true;
    character.joints.get(id).add(m);meshes.push(m);return m;
  }
  function equip(asset) {
    const handle=createEquipment(asset,character,{attach:false});
    handles.push(handle);
    handle.attach();
    warnings.push(...(handle.warnings??[]));
    return handle;
  }
  function cover(mesh) {hide(mesh);hidden.push(mesh);}
  function dispose() {
    if(disposed)return;
    disposed=true;
    for(const m of meshes)m.removeFromParent();
    for(const m of hidden.reverse())reveal(m);
    for(const handle of handles.reverse())handle.dispose();
    for(const g of geometries)g.dispose();
    for(const m of materials.values())m.dispose();
    if(active.get(character)===result)active.delete(character);
  }
  const result={meshes,handles,warnings,update(sway=0){
    if(disposed||!updates.length)return;
    character.root.updateWorldMatrix(true,true);
    for(const update of updates)update(Number.isFinite(sway)?clamp(sway,-1,1):0);
  },dispose};
  // A tapered closed shell around a visible body segment, sized from its
  // geometry, not from the default mannequin. Separate segments articulate.
  function armorSegment(id,name,color,trim,kind) {
    const b=jointBounds(character,id),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
    const pad=.012*height,w=s.x/2+pad,d=s.z/2+pad;
    const torso=kind==='torso',y0=b.min.y,y1=b.max.y,L=s.y;
    const rows=torso ?
      [[y0+L*.04,w*.76,d*.84],[y0+L*.18,w*.91,d],[y0+L*.57,w*1.02,d*1.09],
       [y0+L*.82,w,d],[y1-L*.04,w*.59,d*.72]] :
      [[y0+L*.10,w*.76,d*.76],[y0+L*.26,w,d],[y0+L*.69,w*1.05,d*1.04],
       [y1-L*.10,w*.78,d*.81]];
    const plate=own(id,name,loftGeometry(rows,10),mat(color,true));plate.position.set(c.x,0,c.z);
    // Raised central ridge, not a coplanar decal.
    if(torso){
      const ridge=own(id,name+' crest',loftGeometry([
        [y0+L*.24,w*.11,.008*height],[y0+L*.55,w*.19,.015*height],[y0+L*.75,w*.11,.008*height],
      ],6),mat(trim,true));ridge.position.set(c.x,0,c.z+d*1.06);
    }
  }
  function buildArmor(config) {
    const color=materialColor(config.color,'#657582'),trim=materialColor(config.trimColor,'#bda36b');
    armorSegment('chest','armor breastplate',color,trim,'torso');
    // Waist plates and separately articulated shoulder/forearm shells.
    armorSegment('spine','armor waist plate',color,trim,'torso');
    for(const side of sides){
      if(config.shoulders!==false)armorSegment(side+'Shoulder','armor shoulder',color,trim,'limb');
      if(config.bracers!==false)armorSegment(side+'Elbow','armor bracer',trim,color,'limb');
    }
  }
  function buildGloves(config) {
    const color=materialColor(config.color,'#493b31'),trim=materialColor(config.trimColor,color);
    for(const side of sides){
      if(config.side && config.side!=='both'&&config.side!==side)continue;
      const id=side+'Wrist',joint=character.joints.get(id),b=jointBounds(character,id);
      const hand=character.meshes.filter(m=>m.parent===joint&&m.userData.humanoidPart==='hand');
      if(!hand.length)throw new Error('Gloves need the humanoid hand meshes.');
      // Reuse the exact finger/palm silhouette while keeping ownership of
      // base geometries with the original character.
      for(const part of hand){
        const m=new THREE.Mesh(part.geometry,mat(color));m.name='fitted glove '+part.name;
        m.position.copy(part.position);m.quaternion.copy(part.quaternion);m.scale.copy(part.scale).multiplyScalar(1.035);
        m.castShadow=part.castShadow;joint.add(m);meshes.push(m);cover(part);
      }
      const s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
      const cuff=own(id,'glove cuff',loftGeometry([
        [b.max.y-s.y*.19,s.x*.45,s.z*.52],[b.max.y+s.y*.02,s.x*.47,s.z*.54],
      ],8),mat(trim));cuff.position.set(c.x,0,c.z);
    }
  }
  function buildDress(config, robe=false) {
    const color=materialColor(config.color,'#536ab0'),trim=materialColor(config.trimColor,'#d1ad67');
    equip({version:1,id:robe?'npc-robe-bodice':'npc-dress-bodice',name:robe?'Fitted robe bodice':'Fitted dress bodice',socket:'chest',
      garment:{style:config.sleeves===false?'sleeveless_vest':'long_sleeve_shirt',color,trimColor:trim},nodes:[]});
    const hips=character.joints.get('hips'),b=jointBounds(character,'hips');
    const s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
    const d=character.spec.dimensions, length=config.length??(robe?.94:.78);
    if(!Number.isFinite(length)||length<.35||length>1)throw new Error('Dress length must be 0.35–1 of leg length.');
    const L=(d.thighLength+d.shinLength)*length;
    const flare=config.flare??(robe?1.45:1.8);
    if(!Number.isFinite(flare)||flare<1.1||flare>2.8)throw new Error('Dress flare must be 1.1–2.8.');
    const waist=b.max.y-.025*height,w=s.x/2+.018*height,depth=s.z/2+.018*height;
    // Open skirt, with a contrasting hem band and faceted cloth folds.
    const rows=[0,.20,.62,.94,1],n=16,positions=new Float32Array(rows.length*n*3),indices=[];
    const g=new THREE.BufferGeometry();
    for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){
      const a=r*n+i,b=r*n+(i+1)%n,c=a+n,d=b+n;
      indices.push(a,c,b,b,c,d);
    }
    g.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(indices);
    g.addGroup(0,(rows.length-2)*n*6,0);g.addGroup((rows.length-2)*n*6,n*6,1);
    const skirt=own('hips',robe?'fitted robe skirt':'fitted dress skirt',g,[mat(color,false,true),mat(trim,false,true)]);
    const local=new THREE.Matrix4(),left=new THREE.Vector3(),right=new THREE.Vector3();
    // Spread/deform lower rings around the moving leg centers; the waist stays
    // fixed. This is inexpensive pose-following cloth, not cloth physics.
    function update(){
      local.copy(hips.matrixWorld).invert();
      const kneeOrAnkle=length>.65?'Ankle':'Knee';
      left.setFromMatrixPosition(character.joints.get('left'+kneeOrAnkle).matrixWorld).applyMatrix4(local);
      right.setFromMatrixPosition(character.joints.get('right'+kneeOrAnkle).matrixWorld).applyMatrix4(local);
      const reference=length>.65?d.thighLength+d.shinLength:d.thighLength;
      for(let r=0;r<rows.length;r++){
        const t=rows[r],blend=clamp(t*L/reference,0,1);
        const cx=c.x+(left.x+right.x)*.5*blend*.55,cz=c.z+(left.z+right.z)*.5*blend*.75;
        const rx=Math.max(w*(1+(flare-1)*t),Math.abs(left.x-right.x)*.5*blend+.11*height*t);
        const rz=Math.max(depth*(1+(flare-1)*t),Math.abs(left.z-right.z)*.5*blend+.10*height*t);
        for(let i=0;i<n;i++){
          const a=2*Math.PI*i/n,fold=1+(i%2===0?.055:-.035)*t,k=(r*n+i)*3;
          positions[k]=cx+Math.sin(a)*rx*fold;
          positions[k+1]=waist-L*t;
          positions[k+2]=cz+Math.cos(a)*rz*fold;
        }
      }
      g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    }
    updates.push(update);
    skirt.frustumCulled=true;
  }
  function buildCape(config){
    const color=materialColor(config.color,'#963b42'),trim=materialColor(config.trimColor,color);
    const b=jointBounds(character,'chest'),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
    const length=config.length??.85;
    if(!Number.isFinite(length)||length<.25||length>1.35)throw new Error('Cape length must be 0.25–1.35 of leg length.');
    const L=(character.spec.dimensions.thighLength+character.spec.dimensions.shinLength)*length;
    const widths=[s.x*.43,s.x*.48,s.x*.57,s.x*.67],rows=4,cols=9;
    const positions=new Float32Array(rows*cols*3),main=[],edge=[];
    const g=new THREE.BufferGeometry();
    for(let r=0;r<rows-1;r++)for(let i=0;i<cols-1;i++){
      const a=r*cols+i,b=a+1,c=a+cols,d=c+1;
      (i===0||i===cols-2?edge:main).push(a,b,c,b,d,c);
    }
    g.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex([...main,...edge]);
    // Two material groups, rather than separate draw calls per cloth strip.
    g.addGroup(0,main.length,0);g.addGroup(main.length,edge.length,1);
    own('chest','fitted cape',g,[mat(color,false,true),mat(trim,false,true)]);
    const update=sway=>{
      for(let r=0;r<rows;r++)for(let i=0;i<cols;i++){
        const t=r/(rows-1),u=2*i/(cols-1)-1,k=(r*cols+i)*3;
        positions[k]=c.x+u*widths[r]+sway*.035*height*t*t;
        positions[k+1]=b.max.y-.055*height-L*t;
        positions[k+2]=b.min.z-.028*height-t*.12*height+Math.abs(u)*.045*height+.018*height*Math.cos(i*Math.PI)*t-sway*.035*height*t*t;
      }
      g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    };
    updates.push(update);
  }
  try {
    if(options.garment){
      if(!options.garment.garment)throw new Error('Expected a fitted garment asset.');
      equip(options.garment);
    }
    if(options.dress)buildDress(options.dress);
    if(options.robe)buildDress(options.robe,true);
    if(options.armor)buildArmor(options.armor);
    if(options.gloves){
      if(options.gloves.side&&!['left','right','both'].includes(options.gloves.side))throw new Error('Invalid glove side.');
      buildGloves(options.gloves);
    }
    if(options.cape)buildCape(options.cape);
    if(options.headwear){
      if(!options.headwear.headwear)throw new Error('Expected a fitted headwear asset.');
      equip(options.headwear);
    }
    const ids=new Set();
    for(const entry of options.accessories??[]){
      if(!entry?.asset||entry.asset.garment||entry.asset.headwear)throw new Error('Use ordinary socket assets in costume accessories.');
      if(ids.has(entry.asset.id)||character.accessories?.has(entry.asset.id))throw new Error('Duplicate costume accessory ID.');
      ids.add(entry.asset.id);
      if(entry.scale!==undefined&&!validScale(entry.scale))throw new Error('Invalid costume accessory scale.');
      const scale=npcAccessoryScale(character,entry.asset.socket,entry.scaleMode??'socket')*(entry.scale??1);
      if(!validScale(scale))throw new Error('Invalid costume accessory scale.');
      equip(entry.asset).root.scale.setScalar(scale);
    }
    active.set(character,result);
    result.update();
    return result;
  }catch(error){dispose();throw error;}
}
