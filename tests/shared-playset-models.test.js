import test from 'node:test';
import assert from 'node:assert/strict';
import {createRabbitModel} from '../core/objects/rabbits.js';
import {createSquirrelModel,createCompactSquirrelModel} from '../core/objects/squirrels.js';
import {createMeadowTreeGeometries,buildMeadowTree,meadowTreeTrunkRadius,createOrchardTreeModel} from '../core/objects/trees.js';
import {buildMeadowFlower,buildMeadowShrub,buildMeadowSunflower,createWindBladeGeometry} from '../core/objects/vegetation.js';
class Node{
  constructor(){this.children=[];this.position={set:(x,y,z)=>Object.assign(this.position,{x,y,z})};this.scale={setScalar:v=>this.scale.value=v};this.rotation={};}
  add(n){this.children.push(n);n.parent=this;}
}
class Geometry{constructor(...args){this.args=args;}}
const THREE={Group:Node,CylinderGeometry:Geometry,ConeGeometry:Geometry};
const mesh=(shape,color,x,y,z,sx,sy,sz,parent)=>{const n=new Node();Object.assign(n,{shape,color,dimensions:[sx,sy,sz]});n.position.set(x,y,z);parent.add(n);return n;};
const kit={mesh,matte:c=>c,box:'box',round:'round',rounded:'rounded',facet:'facet'};
test('rabbit and squirrel expose independent animation joints',()=>{
  const parent=new Node(),r=createRabbitModel(THREE,{parent,...kit,color:123,scale:1.7,x:2,z:3});
  assert.equal(r.root.parent,parent);assert.equal(r.root.scale.value,1.7);assert.equal(r.head.parent,r.body);assert.equal(r.ears.length,2);assert(r.ears.every(e=>e.parent===r.head));
  const s=createSquirrelModel(THREE,{parent,...kit,scale:1.75});assert.equal(s.paws.length,4);assert.equal(s.tail.parent,s.body);assert.equal(s.head.parent,s.body);
  const group=(name,parent)=>{const n=new Node();n.name=name;parent.add(n);return n;};
  const compact=createCompactSquirrelModel({parent,group,model:(p,key,parts)=>{p.parts=parts;}});assert.equal(compact.legs.length,4);assert.equal(compact.tail.parent,compact.body);
});
test('tree and vegetation variants preserve part counts and trunk footprint',()=>{
  const parent=new Node(),geo=createMeadowTreeGeometries(THREE);buildMeadowTree(parent,{...kit,...geo});
  assert.equal(parent.children.length,11);assert.equal(meadowTreeTrunkRadius(2),.7);
  const orchard=createOrchardTreeModel(THREE,{parent,...kit});assert.equal(orchard.trunkRadius,.39);assert.equal(orchard.canopy.parent,orchard.tree);
  const flower=new Node();buildMeadowFlower(flower,{...kit,x:0,y:0,z:0,h:.3,color:1});assert.equal(flower.children.length,3);
  buildMeadowFlower(flower,{...kit,x:0,y:0,z:0,h:.5,color:2,large:true});assert.equal(flower.children.length,10);
  const shrub=new Node();buildMeadowShrub(shrub,{...kit,ground:()=>0,x:0,z:0});assert.equal(shrub.children.length,3);
  const sun=new Node();buildMeadowSunflower(sun,kit);assert.equal(sun.children.length,10);assert.deepEqual(createWindBladeGeometry(THREE).args,[1,1,3]);
});
