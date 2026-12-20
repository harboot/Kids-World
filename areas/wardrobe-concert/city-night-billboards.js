import { createAnimationDistanceGate } from '../../core/animation-distance.js';

const width = 64, height = 48;
const palettes = [[90,165,225],[210,111,179],[120,193,191],[176,152,229]];

// Small, original LED graphics, generated without a canvas or external assets.
// Both the pixel pattern and its crossfade buffers are allocated only once.
function makeFrames() {
  return palettes.map((palette, mode) => {
    const data = new Uint8Array(width*height*4);
    for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
      const u=(x+.5-width/2)/height, v=(y+.5-height/2)/height;
      const r=Math.hypot(u,v), angle=Math.atan2(v,u);
      let symbol;
      if(mode===0) {
        const xx=u*3.8, yy=v*3.8+.27;
        symbol=(xx*xx+yy*yy-1)**3-xx*xx*yy**3<0;
      } else if(mode===1) {
        symbol=r<.29+.085*Math.cos(5*(angle-Math.PI/2));
      } else if(mode===2) {
        symbol=(Math.hypot(u+.18,(v+.19)*1.25)<.09)||
          (Math.hypot(u-.20,(v+.12)*1.25)<.09)||
          (Math.abs(u+.10)<.022&&v>-.18&&v<.25)||
          (Math.abs(u-.28)<.022&&v>-.12&&v<.30)||
          (u>-.1&&u<.30&&Math.abs(v-(.26+u*.18))<.04);
      } else {
        symbol=Math.abs(v-.12*Math.sin(u*12))<.039 ||
          Math.abs(v+.17-.10*Math.sin(u*12+1.4))<.035 ||
          Math.abs(v-.24-.085*Math.sin(u*10+2))<.034;
      }
      const edge=Math.max(0,1-r*1.35), band=.5+.5*Math.sin((u+v)*8+mode);
      const sparkle=(x*17+y*23+mode*11)%179===0&&r>.32;
      const i=(y*width+x)*4;
      for(let c=0;c<3;c++) {
        const base=26+palette[c]*.35+edge*28+band*10;
        data[i+c]=Math.round(symbol?palette[c]*.42+143:sparkle?Math.min(220,base+75):base);
      }
      data[i+3]=255;
    }
    return data;
  });
}

export function createCityBillboardSystem(THREE) {
  const frames=makeFrames(), screens=[];
  const plane=new THREE.PlaneGeometry(1,1);
  const frameGeometry=new THREE.BoxGeometry(1,1,1);
  const trim=new THREE.MeshStandardMaterial({color:0x262a44,roughness:.72});
  const rim=new THREE.MeshBasicMaterial({color:0xb194d9,toneMapped:false});
  const point=new THREE.Vector3();
  function mount(block,{x,y,z,yaw,index}) {
    const group=new THREE.Group();
    group.name='City LED billboard '+(screens.length+1);
    group.position.set(x,y,z);group.rotation.y=yaw;
    block.add(group);
    function frame(name,material,sx,sy,sz,px,py,pz) {
      const part=new THREE.Mesh(frameGeometry,material);
      part.name=name;part.scale.set(sx,sy,sz);part.position.set(px,py,pz);group.add(part);
    }
    frame('Billboard housing',trim,2.9,2.18,.15,0,0,0);
    for(const side of [-1,1]){
      frame('LED border',rim,2.86,.045,.03,0,side*1.045,.093);
      frame('LED border',rim,.045,2.05,.03,side*1.40,0,.093);
    }
    const pixels=new Uint8Array(frames[0].length);
    const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;
    const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    mesh.name='Animated LED display';mesh.scale.set(2.76,2.01,1);mesh.position.z=.105;
    group.add(mesh);
    const screen={group,texture,pixels,offset:index*1.7,gate:createAnimationDistanceGate(),key:-1,skin:index%frames.length,manualTime:Infinity,manualFrom:new Uint8Array(pixels.length),manualTarget:index%frames.length};
    screens.push(screen);
    pixels.set(frames[screen.skin]);texture.needsUpdate=true;
    return group;
  }
  let elapsed=0;
  function update(dt,viewer,reduced=false) {
    if(!reduced)elapsed+=dt;
    for(const screen of screens){
      if(screen.manualTime<6.5){
        screen.manualTime+=dt;
        const mix=reduced?1:Math.min(1,screen.manualTime/1.1);
        const step=Math.round(mix*24),key=100+step;
        if(screen.key!==key){
          const a=screen.manualFrom,b=frames[screen.manualTarget];
          for(let i=0;i<a.length;i++)screen.pixels[i]=Math.round(a[i]+(b[i]-a[i])*step/24);
          screen.texture.needsUpdate=true;screen.key=key;
        }
        if(screen.manualTime>=6.5){screen.offset=screen.manualTarget*6.5-elapsed;screen.skin=screen.manualTarget;}
        continue;
      }
      const phase=reduced?screen.skin:(elapsed+screen.offset)/6.5;
      const state=Math.floor(phase)%frames.length;
      // Hold each design for most of the cycle and crossfade over two seconds.
      const mix=reduced?0:Math.max(0,(phase%1-.69)/.31);
      const step=Math.min(24,Math.round(mix*24));
      const key=state*25+step;
      if(screen.key===key)continue;
      screen.group.getWorldPosition(point);
      if(!screen.gate(dt,viewer,point,reduced))continue;
      const a=frames[state],b=frames[(state+1)%frames.length],t=step/24;
      if(!step)screen.pixels.set(a);
      else for(let i=0;i<a.length;i++)screen.pixels[i]=Math.round(a[i]+(b[i]-a[i])*t);
      screen.texture.needsUpdate=true;screen.key=key;
    }
  }
  function cycle(screen){
    const current=screen.manualTime<6.5?screen.manualTarget:Math.floor((elapsed+screen.offset)/6.5)%frames.length;
    screen.manualTarget=(current+1)%frames.length;
    screen.manualFrom.set(screen.pixels);screen.manualTime=0;screen.key=-1;
  }
  return {mount,update,screens,cycle};
}
