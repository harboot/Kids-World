// Flower Garden model recipes. Rows preserve its wind anchors, geometry scales,
// and random layout independently of the rendering/batching implementation.
export function wildflowerRows({x,y,z,h,bloom,angle=0}){
 const stems=[],leaves=[],centers=[],petals=[];
      stems.push([x, y + h / 2, z, 0.034, h, 0.034, 0, 0, x, y, z]);
      leaves.push([x + 0.07, y + h * 0.43, z, 0.13, 0.033, 0.061, angle, 0, x, y, z]);
      centers.push([x, y + h + 0.038, z, bloom * 0.57, 0.059, bloom * 0.57, 0, 0, x, y, z]);
      for (let p = 0; p < 5; p++) {
        const ray = angle + p * Math.PI * 2 / 5;
        petals.push([x + Math.cos(ray) * bloom * 0.77, y + h, z + Math.sin(ray) * bloom * 0.77,
          bloom * 0.81, 0.041, bloom * 0.55, -ray, 0, x, y, z]);

      }
 return {stems,leaves,centers,petals};
}
export function sunflowerRows({x,y,z,h,r,yaw=0}){
 const stems=[],leaves=[],centers=[],petals=[],c=Math.cos(yaw),s=Math.sin(yaw),size=r/.23,TAU=Math.PI*2;
    stems.push([x,y+h/2,z,.026*size,h,.026*size,0,0,x,y,z]);
    for(const [side,height] of [[-1,.47],[1,.68]]){
      leaves.push([x+side*.13*size*c,y+h*height,z-side*.13*size*s,.21*size,.045,.10*size,yaw+side*.3,side*.12,x,y,z]);
    }
    centers.push([x+s*.045,y+h,z+c*.045,r*.79,r*.79,.075*size,yaw,0,x,y,z]);
    for(let j=0;j<10;j++){
      const a=j*TAU/10,dx=Math.cos(a)*r;
      petals.push([x+dx*c,y+h+Math.sin(a)*r,z-dx*s,.10*size,.12*size,.043*size,yaw,0,x,y,z]);
    }
 return {stems,leaves,centers,petals};
}
