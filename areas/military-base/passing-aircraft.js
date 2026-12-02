import { cruiseAltitude } from './helicopter-flight.js';
export const passingAircraftAltitude=cruiseAltitude+28;
export const passingAircraftPeriod=75;
export function buildPassingAircraft(kit){
  const {THREE,group}=kit;
  const root=group('Passing military aircraft',-135,passingAircraftAltitude,-25);
  const gray=new THREE.MeshLambertMaterial({color:0x84918e});
  const dark=new THREE.MeshLambertMaterial({color:0x465963});
  const glass=new THREE.MeshLambertMaterial({color:0x263e54});
  const red=new THREE.MeshBasicMaterial({color:0xff4141,fog:false});
  const green=new THREE.MeshBasicMaterial({color:0x40ff91,fog:false});
  const white=new THREE.MeshBasicMaterial({color:0xffffff,fog:false});
  const boxGeometry=new THREE.BoxGeometry(),sphereGeometry=new THREE.SphereGeometry(1,10,6),cylinderGeometry=new THREE.CylinderGeometry(1,1,1,10);
  function piece(name,geometry,material,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,parent=root){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.set(rx,ry,rz);
    parent.add(mesh);return mesh;
  }
  const box=(name,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>piece(name,boxGeometry,mat,x,y,z,sx,sy,sz,rx,ry,rz);
  piece('Transport fuselage',cylinderGeometry,gray,0,0,0,.66,5.25,.66,Math.PI/2);
  piece('Rounded nose',sphereGeometry,gray,0,0,2.55,.66,.65,.90);
  piece('Tail taper',sphereGeometry,gray,0,.10,-2.68,.55,.48,.85);
  piece('Cockpit windows',sphereGeometry,glass,0,.36,2.85,.49,.27,.43);
  box('Vertical tail',gray,0,.83,-2.65,.13,1.25,1.03,-.24);
  for(const side of [-1,1]){
    box('Main wing',gray,side*2.38,.38,.12,4.25,.17,1.02,0,side*.12,side*.018);
    box('Tailplane',gray,side*.98,.32,-2.54,1.93,.13,.68,0,side*.20);
    for(const offset of [1.58,3.03]){
      piece('Turboprop nacelle',cylinderGeometry,dark,side*offset,.26,.32,.25,1.15,.25,Math.PI/2);
      const prop=group('Transport propeller',side*offset,.26,.98,0,root);
      piece('Propeller blade',boxGeometry,dark,0,0,0,.085,.91,.055,0,0,0,prop);
      piece('Propeller blade',boxGeometry,dark,0,0,0,.91,.085,.055,0,0,0,prop);
    }
  }
  const left=piece('Port red navigation light',sphereGeometry,red,-4.48,.42,.14,.13,.13,.13);
  const right=piece('Starboard green navigation light',sphereGeometry,green,4.48,.42,.14,.13,.13,.13);
  const beacon=piece('White tail strobe',sphereGeometry,white,0,.43,-3.46,.12,.12,.12);
  const belly=piece('Red anti-collision beacon',sphereGeometry,red,0,-.69,0,.11,.11,.11);
  const props=root.children.filter(o=>o.name==='Transport propeller');
  function update(time){
    const cycle=time%passingAircraftPeriod;
    root.visible=cycle>=8&&cycle<32;
    if(!root.visible)return;
    const p=(cycle-8)/24,direction=Math.floor(time/passingAircraftPeriod)%2===1?-1:1;
    root.position.set(direction*(-135+270*p),passingAircraftAltitude+.18*Math.sin(p*Math.PI),-25+12*p);
    root.rotation.y=Math.atan2(direction*270,12);
    root.rotation.z=.025*Math.sin(p*Math.PI*2);
    left.visible=right.visible=cycle%1.2<.72;
    beacon.visible=cycle%1.4<.13;belly.visible=(cycle+.43)%1.4<.20;
    for(const [i,prop] of props.entries())prop.rotation.z=time*22*(i%2?1:-1);
  }
  update(0);
  return {update};
}
