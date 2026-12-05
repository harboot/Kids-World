import { addGroup } from '../geometry.js';

// Scene-independent articulated rabbit model. Geometry/material ownership stays with the caller.
export function createRabbitModel(THREE,{parent,mesh,facet,rounded,matte,batchParts=()=>{},name='Rabbit',x=0,y=0,z=0,scale=1,color=0xe6daca}){
  const furWhite=matte(0xf5e8d6),pink=matte(0xdba8a5),eyes=matte(0x302727);
  const part=(parent,shape,color,x,y,z,w,h,d)=>mesh(shape,color,x,y,z,w,h,d,parent);
  const fur = matte(color);
  const root = addGroup(THREE, parent, name, x, y, z);
  root.scale.setScalar(scale);
  const body = addGroup(THREE, root, 'Rabbit body');
  part(body, rounded, fur, 0, .3, -.115, .288, .292, .394);
  part(body, facet, furWhite, 0, .43, -.492, .121, .128, .13);
  const head = addGroup(THREE, body, 'Rabbit head', 0, .472, .194);
  part(head, rounded, fur, 0, .105, .02, .216, .229, .206);
  part(head, rounded, furWhite, 0, .035, .17, .148, .108, .098);
  part(head, facet, pink, 0, .09, .249, .057, .043, .039);
  const ears = [];
  for (const side of [-1, 1]) {
    part(body, rounded, fur, side * .224, .133, -.14, .132, .127, .226);
    part(body, rounded, furWhite, side * .109, .08, .221, .086, .073, .137);
    part(head, rounded, eyes, side * .162, .16, .151, .05, .052, .038);
    part(head, rounded, furWhite, side * .163, .178, .181, .016, .015, .011);
    const ear = addGroup(THREE, head, 'Rabbit ear', side * .12, .246, -.004);
    part(ear, rounded, fur, 0, .18, 0, .082, .247, .074);
    part(ear, rounded, pink, 0, .2, .053, .051, .181, .027);
    batchParts(ear);
    ears.push(ear);
  }
  batchParts(head);
  batchParts(body);
  return {root,body,head,ears};
}
