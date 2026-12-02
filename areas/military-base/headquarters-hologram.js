import { headquarters, helipad, hospital, motorPool, supplyDepot, radarControl, generatorSite } from './layout.js';

// A decorative projected miniature of the fictional base, not another scene
// or camera. Static line segments and a few animated translucent meshes.
export function buildHeadquartersHologram(kit){
  const {THREE,scene,group}=kit;
  const table=scene.getObjectByName('HQ tactical command table');
  const projection=group('HQ holographic command projection',0,1.40,0,0,table);
  const target=group('HQ hologram gaze target',0,1.95,0,0,table);
  const pos=[],colors=[];
  const color=new THREE.Color();
  function line(a,b,tint=0x65dfff){
    color.setHex(tint);pos.push(...a,...b);
    for(let i=0;i<2;i++)colors.push(color.r,color.g,color.b);
  }
  function outline(x,z,w,d,h,tint){
    const base=.025,top=base+h,points=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let i=0;i<4;i++){
      const [a,b]=points[i],[c,e]=points[(i+1)%4];
      const p=[x+a*w/2,base,z+b*d/2],q=[x+c*w/2,base,z+e*d/2];
      line(p,q,tint);line([p[0],top,p[2]],[q[0],top,q[2]],tint);
      line(p,[p[0],top,p[2]],tint);
    }
    line([x-w/2,top,z-d/2],[x+w/2,top,z+d/2],tint);
  }
  for(let x=-1.9;x<=1.91;x+=.19)line([x,0,-.81],[x,0,.81],0x226d94);
  for(let z=-.8;z<=.81;z+=.16)line([-1.9,0,z],[1.9,0,z],0x226d94);
  const map=(x,z)=>[x*.026,z*.014];
  for(const [site,w,d,h,tint] of [
    [headquarters,.49,.28,.62,0x91eaff],[hospital,.35,.21,.22,0x77ffe0],
    [motorPool,.65,.23,.27,0x59c7ff],[supplyDepot,.39,.22,.28,0x59c7ff],
    [radarControl,.19,.16,.38,0x91eaff],[generatorSite,.22,.15,.23,0xffd481],
    [{x:-39.5,z:-37},.48,.20,.81,0x91eaff],
    [{x:-45,z:-8},.24,.27,.25,0x59c7ff],[{x:-44,z:7},.24,.27,.25,0x59c7ff],
  ]){const [x,z]=map(site.x,site.z);outline(x,z,w,d,h,tint);}
  const [hx,hz]=map(helipad.x,helipad.z);
  for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;line([hx+.24*Math.cos(a),.035,hz+.14*Math.sin(a)],[hx+.24*Math.cos(b),.035,hz+.14*Math.sin(b)],0xffd481);}
  for(const [a,b] of [[[-1.65,-.69],[1.65,-.69]],[[1.65,-.69],[1.65,.67]],[[1.65,.67],[-1.65,.67]],[[-1.65,.67],[-1.65,-.69]]])line([a[0],.05,a[1]],[b[0],.05,b[1]],0x71e7ff);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const lines=new THREE.LineSegments(geo,material);lines.name='HQ projected base wireframe';projection.add(lines);
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(3.84,1.64),new THREE.MeshBasicMaterial({color:0x238ec7,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  plane.rotation.x=-Math.PI/2;plane.position.y=-.025;projection.add(plane);
  const scan=new THREE.Mesh(new THREE.PlaneGeometry(3.84,.72),new THREE.MeshBasicMaterial({color:0x55dbff,transparent:true,opacity:.15,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  scan.name='HQ hologram scanning plane';scan.position.y=.36;projection.add(scan);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.26,.014,5,32),new THREE.MeshBasicMaterial({color:0x9afaff,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));
  ring.name='HQ hologram floating marker';ring.rotation.x=-Math.PI/2;projection.add(ring);
  const local=new THREE.Vector3(),world=table.localToWorld(new THREE.Vector3(2.90,0,0));
  const point={x:world.x,z:world.z,y:world.y};
  let active=false,elapsed=0,leftFor=0,armed=true;
  function near(player){
    if(!player)return false;
    local.set(player.x,player.y??1.68,player.z);table.worldToLocal(local);
    // Outer edge of the table, not its solid center.
    return local.y>.9&&local.y<2.7&&Math.abs(local.x)<3.45&&Math.abs(local.z)<1.90;
  }
  function activate(){active=true;armed=false;elapsed=0;leftFor=0;projection.visible=true;projection.scale.setScalar(1);}
  function reset(){active=false;armed=true;elapsed=leftFor=0;projection.visible=false;projection.scale.setScalar(0);}
  function update(dt,player,powered,reduced=false){
    const nearby=near(player);
    if(!powered){reset();return false;}
    if(!nearby&&!active)armed=true;
    if(!active&&nearby&&armed){activate();return true;}
    if(active){
      elapsed+=Math.max(0,dt);leftFor=nearby?0:leftFor+Math.max(0,dt);
      if(leftFor>=6){reset();return false;}
      const t=reduced?0:elapsed;
      scan.position.z=-.80+(t*.42%1.60);
      ring.position.set(Math.sin(t*.52)*1.45,.50+.08*Math.sin(t*1.6),Math.cos(t*.37)*.57);
      ring.scale.setScalar(.7+.18*Math.sin(t*2.2));
      material.opacity=.81+.07*Math.sin(t*1.8);
    }
    return false;
  }
  reset();return {point,target,activate,update,reset,get active(){return active;}};
}
