import { buildPlayground } from './playground.js';
import { buildNeighborhood } from './neighborhood.js';
import { ENTRY_X, ENTRY_WIDTH, ENTRY_HEIGHT, FRONT, SIDE, YARD, FRONT_GARDEN_EDGE } from './layout.js';
import { EYE_HEIGHT } from '../../core/player.js';
import { colors } from './interior.js';

export function buildGarden(THREE,scene,builder){
  const {group,part,solid}=builder;
  const yard=group('Fenced front garden',0,0,0);
  part(yard,0x91b970,0,-.15,0,100,.28,100);
  const mid=(YARD.front+YARD.back)/2;
  // Picket fence is both visual and a hard playable boundary.
  for(const [x,z,w,d] of [[0,YARD.front,28,.14],[0,YARD.back,28,.14],[YARD.left,mid,.14,25],[YARD.right,mid,.14,25]]){
    const horizontal=w>d,n=Math.ceil(Math.max(w,d)/.48);
    for(const y of [.35,.83])part(yard,0xe9dcc0,x,y,z,w,y===.35?.11:.13,d);
    for(let i=0;i<=n;i++){
      const t=i/n-.5;
      part(yard,0xf1e4ca,x+(horizontal?t*w:0),.62,z+(horizontal?0:t*d),.13,1.24,.13);
    }
  }
  // Front path joins the new threshold and leaves the flowerbed accessible.
  part(yard,0xc6ad89,ENTRY_X,.013,(FRONT+YARD.front)/2,2.15,.045,YARD.front-FRONT-.25);
  for(let i=0;i<8;i++)part(yard,0xddd0b7,ENTRY_X,.043,6.2+i*.99,1.84,.023,.76);
  const tree=(x,z,scale=1)=>{
    part(yard,0x806044,x,.83*scale,z,.27*scale,1.66*scale,.28*scale,'round');
    for(const [dx,dy,dz] of [[0,2.0,0],[-.43,1.66,.1],[.4,1.7,-.14]])part(yard,0x68964f,x+dx*scale,dy*scale,z+dz*scale,1.48*scale,1.62*scale,1.41*scale,'facet');
  };
  for(const [x,z,s] of [[-11.8,10,1.1],[-11,-3,.9],[11,-4,1.1],[-17,9,1.2],[17,11,1.3],[-17,-12,1.4],[14,-14,1.4]]){
    tree(x,z,s);if(Math.abs(x)<14&&z>-10)solid(x,z,.36*s,.36*s,2*s);
  }
  for(const x of [-12.5,-.9,3.4])part(yard,0x739a58,x,.32,13.75,1.4,.66,.86,'facet');
  // Tall raised planters bridge the full gap between the house and the
  // perimeter fence. No route around them or through gaps between pots.
  for(const side of [-1,1]){
    const start=SIDE-.08,end=YARD.right-.03,span=end-start;
    const barrier=group(side<0?'West garden planter barrier':'East garden planter barrier',side*(start+end)/2,0,FRONT_GARDEN_EDGE,yard);
    part(barrier,0xa17b5c,0,.32,0,span,.64,.88);
    part(barrier,0xc89f79,0,.66,0,span+.035,.10,.94);
    part(barrier,0x796047,0,.72,0,span-.17,.025,.70);
    for(let i=0;i<5;i++){
      const px=(i-2)*span/5;
      part(barrier,0x678e4c,px,1.04,0,span/5+.18,.74,.77,'facet');
      part(barrier,0x83a85b,px+.09,1.25,.06,.66,.64,.67,'facet');
      if(i%2===0){
        part(barrier,0xd7a86f,px,.94,.33,.35,.37,.35,'taper');
        part(barrier,0x538345,px,1.29,.33,.38,.42,.35,'facet');
        part(barrier,side<0?0xeaa0b2:0xe9cf6c,px,1.52,.33,.20,.14,.20,'ball');
      }
    }
    solid(side*(start+end)/2,FRONT_GARDEN_EDGE,span,.90,1.57);
  }
  buildNeighborhood(yard,builder);
  buildPlayground(builder,yard);

  const x=6.5,z=10.5;
  const bed=group('Front garden flowerbed',x,0,z,scene);
  part(bed,0x8b6445,0,.10,0,5.05,.22,2.65);
  for(const side of [-1,1]){
    part(bed,0xc69b72,side*2.60,.16,0,.14,.32,2.80);
    part(bed,0xc69b72,0,.16,side*1.37,5.06,.32,.14);
  }
  solid(x,z,5.34,2.88,.33);
  const blossoms=[];
  for(let i=0;i<24;i++){
    const px=(i%6-2.5)*.78,pz=(Math.floor(i/6)-1.5)*.60,h=.37+(i%3)*.09;
    const plant=group('Garden flower '+(i+1),px,.22,pz,bed);
    part(plant,0x508847,0,h/2,0,.037,h,.037,'round');
    for(const side of [-1,1])part(plant,0x679b50,side*.10,h*.46,0,.23,.075,.11,'ball').rotation.z=side*.5;
    const bloom=group('Flower bloom',0,h,0,plant);blossoms.push(bloom);
    for(let p=0;p<5;p++){
      const a=p*Math.PI*2/5;
      part(bloom,[0xf08fa7,0xf2cf63,0xac91dc][i%3],Math.sin(a)*.105,0,Math.cos(a)*.105,.155,.075,.155,'ball');
    }
    part(bloom,0xf5cf55,0,.035,0,.13,.09,.13,'ball');
  }
  const can=group('Garden watering can',-2.27,.22,-1.13,bed);
  part(can,0x74a6b6,0,.20,0,.32,.35,.29,'round');
  part(can,0x74a6b6,.22,.29,0,.39,.065,.065,'round').rotation.z=-Math.PI/2+.30;
  part(can,0xc1d8db,.40,.35,0,.10,.12,.12,'ball');
  part(can,0x457d92,0,.39,0,.23,.05,.18,'round');
  const drops=group('Flower watering droplets',x,0,z,scene);
  const dropMeshes=Array.from({length:36},(_,i)=>part(drops,0x91d8f3,0,0,0,.047,.105,.047,'ball',false));
  drops.visible=false;
  return {
    id:'water-flowers',label:'Water the Flowers',actionLabel:'Water the Flowers',hint:'Go out through the front door and water the flowers in the large garden on the right.',
    x,z,floor:0,anchorY:.72,radius:3.25,duration:1.1,outdoor:true,requiresView:false,repeatable:true,
    sound:[[74,{duration:.16,endPitch:82,level:.10}],[81,{duration:.23,endPitch:88,level:.10},.30]],
    render(t,moving){
      drops.visible=moving&&t>0&&t<1;
      can.rotation.z=moving?-.40*Math.sin(t*Math.PI):0;
      dropMeshes.forEach((drop,i)=>{
        const p=(t*3+i/36)%1;
        drop.position.set((i%9-4)*.52,.25+(1-p)*.98,(Math.floor(i/9)-1.5)*.64);
      });
      blossoms.forEach((b,i)=>{b.scale.setScalar(1+.13*(moving?Math.sin(t*Math.PI):t));b.rotation.z=moving?Math.sin(t*8+i)*.10:0;});
    }
  };
}

export function buildFrontDoor(scene,builder){
  const {group,part}=builder;
  const width=ENTRY_WIDTH-.12,height=ENTRY_HEIGHT-.08;
  const hingeX=ENTRY_X-width/2;
  const frame=group('Ground floor garden doorway',ENTRY_X,0,FRONT,scene);
  for(const x of [-ENTRY_WIDTH/2,ENTRY_WIDTH/2])part(frame,colors.walnut,x,ENTRY_HEIGHT/2,0,.12,ENTRY_HEIGHT,.30);
  part(frame,colors.walnut,0,ENTRY_HEIGHT,0,ENTRY_WIDTH+.12,.13,.30);
  const hinge=group('Wooden House garden door',hingeX,0,FRONT,scene);
  part(hinge,0x9f7956,width/2,height/2,0,width,height,.095);
  for(const y of [.58,1.68]){
    part(hinge,colors.oak,width/2,y,-.061,width-.25,.81,.029);
    part(hinge,0x9f7956,width/2,y,-.080,width-.38,.69,.022);
  }
  for(const sign of [-1,1])part(hinge,colors.gold,width-.17,1.07,sign*.097,.12,.12,.11,'ball');
  let angle=0;
  function update(dt,player,still){
    if(!player)return;
    const near=Math.abs(player.y-EYE_HEIGHT)<.95&&Math.hypot(player.x-ENTRY_X,player.z-FRONT)<2.5;
    const target=near?-Math.PI*.52:0;
    const next=still?target:angle+Math.max(-dt*3.5,Math.min(dt*3.5,target-angle));
    // Keep a player in the swept leaf safe when it swings outward.
    if(!near||!touchesAt(player.x,player.z,.34,next)||Math.abs(player.y-EYE_HEIGHT)>.95)angle=next;
    hinge.rotation.y=angle;
  }
  function touchesAt(x,z,radius,a){
    const dx=x-hingeX,dz=z-FRONT,c=Math.cos(a),s=Math.sin(a);
    const along=Math.max(0,Math.min(width,dx*c-dz*s));
    return Math.hypot(dx-along*c,dz+along*s)<radius+.055;
  }
  return {
    update,
    blocks(x,z,radius,feet){
      return feet<=ENTRY_HEIGHT&&feet>=-.1&&touchesAt(x,z,radius,angle);
    },
    reset(){angle=0;hinge.rotation.y=0;}
  };
}

// A playable tree house replaces the small east lawn tree.
export function buildTreeHouse(THREE,scene,builder,{reducedMotion=()=>false}={}){
  const {group,part}=builder;
  const L=9.65,R=13.35,F=10.55,B=14.45,H=2.25,X=11.25,W=1.02,Z=7.05,D=F-Z;
  const A=10.78,C=12.55,T=H+2.36,CL=9.87,CR=13.02,G=.79;
  const root=group('Tree house architecture',0,0,0);
  const wood=[0xb47b4c,0xc78d55,0xd39b61,0xc18a55],dark=0x775039,trim=0xf0d4a0,green=0x578d82;
  const p=(c,x,y,z,w,h,d,shape='box',parent=root)=>part(parent,c,x,y,z,w,h,d,shape);
  function beam(a,b,w,c=dark){
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av),m=av.clone().add(bv).multiplyScalar(.5);
    const mesh=p(c,m.x,m.y,m.z,w,delta.length(),w);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  // Mature tree and timber supports, deck boards with visible seams.
  p(0x80563b,13.02,2.5,11.12,.65,5,.67,'taper');
  p(0x986744,12.98,.12,11.12,.99,.24,.94,'taper');
  for(const [x,z] of [[12.55,10.78],[13.43,11.55],[12.70,11.70]])beam([13.02,.45,11.12],[x,.06,z],.17,0x80563b);
  for(const [x,y,z] of [[12.35,5.28,10.85],[13.2,5.48,11.35],[13.48,5.02,10.35],[12.70,5.85,11.4]]){
    beam([13.02,3.45,11.12],[x,y-.25,z],.20,0x80563b);
    p(0x497b48,x,y,z,1.75,1.40,1.68,'facet');p(0x6c9e50,x-.22,y+.24,z+.08,1.23,1.12,1.27,'facet');
  }
  for(const [x,z] of [[9.92,10.83],[9.92,14.16],[13.06,14.16]]){
    p(dark,x,H/2,z,.20,H,.20);p(0xa29a83,x,.085,z,.40,.17,.40);
  }
  for(const x of [9.92,13.06]){
    beam([x,.45,14.14],[x,H-.12,12.1],.14);beam([x,.45,10.83],[x,H-.12,12.4],.14);
  }
  p(dark,(L+R)/2,H-.19,(F+B)/2,R-L,.21,B-F);
  for(let i=0;i<14;i++){const w=(R-L)/14;p(wood[i%4],L+(i+.5)*w,H-.06,(F+B)/2,w-.012,.12,B-F-.018);}
  // Real walkable staircase with a continuous grade below the movement limit.
  for(let i=0;i<15;i++){
    const z=Z+(i+.5)*D/15,h=H*(i+.5)/15;
    p(wood[i%4],X,h-.065,z,W*2,.13,D/15+.014);
    p(dark,X,h-.125,z-D/15*.46,W*2,.11,.05);
  }
  for(const side of [-1,1]){
    const x=X+side*W;beam([x,.04,Z],[x,H-.05,F],.16);
    for(let i=0;i<=7;i++){const t=i/7;p(dark,x,H*t+.46,Z+t*D,.095,.92,.095);}
    beam([x,.94,Z],[x,H+.94,F],.11,wood[2]);beam([x,.48,Z],[x,H+.48,F],.065,wood[0]);
  }
  function rail(x1,z1,x2,z2){
    const n=Math.max(2,Math.ceil(Math.hypot(x2-x1,z2-z1)/.32));
    for(let i=0;i<=n;i++){const t=i/n;p(i===0||i===n?dark:wood[1],x1+(x2-x1)*t,H+.48,z1+(z2-z1)*t,.075,.96,.075);}
    for(const h of [.18,.94])beam([x1,H+h,z1],[x2,H+h,z2],h>.5?.12:.075,wood[2]);
  }
  rail(L,F,L,B);rail(R,F,R,B);rail(L,B,R,B);rail(L,F,X-W,F);rail(X+W,F,R,F);
  // Open doors on both ends and actual window cutouts.
  function wall(x1,x2,z1,z2,y1,y2){
    const n=Math.max(1,Math.ceil((y2-y1)/.18)),h=(y2-y1)/n;
    for(let i=0;i<n;i++)p(wood[i%4],(x1+x2)/2,y1+(i+.5)*h,(z1+z2)/2,x2-x1,h-.006,z2-z1);
  }
  for(const z of [A,C]){
    wall(CL,X-G,z-.07,z+.07,H,T);wall(X+G,CR,z-.07,z+.07,H,T);wall(X-G,X+G,z-.07,z+.07,H+2.04,T);
    for(const side of [-1,1])p(trim,X+side*G,H+1.02,z,.11,2.04,.20);
    p(trim,X,H+2.09,z,G*2+.11,.10,.20);
  }
  for(const x of [CL,CR]){
    const w1=11.17,w2=12.13,y1=H+.98,y2=H+1.87;
    wall(x-.07,x+.07,A,w1,H,T);wall(x-.07,x+.07,w2,C,H,T);
    wall(x-.07,x+.07,w1,w2,H,y1);wall(x-.07,x+.07,w1,w2,y2,T);
    for(const z of [w1,w2])p(trim,x,(y1+y2)/2,z,.22,y2-y1+.10,.10);
    for(const y of [y1,y2])p(trim,x,y,(w1+w2)/2,.25,.10,w2-w1+.14);
    p(trim,x,(y1+y2)/2,(w1+w2)/2,.08,.89,.052);
    const sign=x===CL?-1:1;
    for(const z of [w1-.14,w2+.14])p(green,x+sign*.105,(y1+y2)/2,z,.07,.82,.24);
    p(dark,x+sign*.10,y1-.08,(w1+w2)/2,.33,.10,1.11);
  }
  for(const x of [CL,CR])for(const z of [A,C])p(dark,x,H+1.15,z,.17,2.30,.17);
  const mid=(CL+CR)/2,halfRoof=1.82,rise=.72,roofDepth=C-A+.34,roofPitch=Math.atan2(rise,halfRoof),len=Math.hypot(halfRoof,rise);
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){const t=(i+.5)/6;p(i%2?0x4e7c76:0x5c9288,mid+side*halfRoof*t,T+rise*(1-t),(A+C)/2,len/6+.035,.09,roofDepth).rotation.z=-side*roofPitch;}
    p(trim,mid+side*halfRoof,T-.015,(A+C)/2,.11,.14,roofDepth+.03);
  }
  p(dark,mid,T+rise+.055,(A+C)/2,.14,.13,roofDepth+.06);
  for(const z of [A,C])for(let i=0;i<5;i++)p(wood[i%4],mid,T+rise*(i+.5)/5,z,(CR-CL)*(1-i/5),rise/5,.12);
  // Reading nook, pillows, books, rug and flower boxes on the balcony.
  p(wood[2],10.16,H+.43,11.66,.47,.12,1.15);
  for(const z of [11.21,12.10])p(dark,10.16,H+.22,z,.12,.43,.12);
  p(0xd49b6f,10.16,H+.52,11.66,.43,.075,1.08);
  p(0x779c9b,10.13,H+.64,11.31,.27,.19,.28,'ball');p(0xe4bb6b,10.13,H+.64,11.97,.27,.19,.28,'ball');
  p(wood[2],12.66,H+.52,11.72,.39,.09,.63);
  for(let i=0;i<4;i++)p([0xd49b6f,green,0xebca78,0xe9e0c8][i],12.66,H+.69,11.51+i*.13,.22,.25,.095);
  p(0xefe3c6,11.24,H+.012,11.67,.95,.020,1.03);
  for(let i=0;i<3;i++)p(0xd8a87b,11.24,H+.029,11.34+i*.32,.86,.012,.045);
  for(const x of [10.05,12.98]){
    p(dark,x,H+.28,14.04,.42,.29,.45);
    for(let i=0;i<3;i++){const dx=(i-1)*.105;p(0x5b8d52,x+dx,H+.53,14.04,.055,.26,.055,'round');p(i%2?0xe9ba59:0xdc8996,x+dx,H+.68,14.04,.13,.12,.13,'ball');}
  }
  const tx=12.32,tz=13.42,lensY=H+1.36;
  p(dark,tx,H+.085,tz,.44,.17,.44,'round');p(0xa2835b,tx,H+.61,tz,.14,1.05,.14,'round');p(0xb99b58,tx,H+1.18,tz,.27,.22,.27,'ball');
  const scope=group('Tree house brass telescope',tx,lensY,tz,root);
  p(0xb6914d,0,0,0,.20,.72,.20,'round',scope).rotation.x=Math.PI/2;
  for(const z of [-.33,.34])p(dark,0,0,z,.24,.075,.24,'round',scope).rotation.x=Math.PI/2;
  p(0x799da8,0,0,.39,.18,.035,.18,'round',scope).rotation.x=Math.PI/2;
  p(0x383a38,0,0,-.39,.13,.055,.13,'round',scope).rotation.x=Math.PI/2;
  const flag=group('Tree house fluttering flag',9.94,H+.94,13.84,scene);
  p(dark,0,.64,0,.065,1.28,.065,'round',flag);p(0xe6b963,0,1.31,0,.12,.12,.12,'ball',flag);
  const strips=Array.from({length:5},(_,i)=>p(i%2?0xd77b60:0xe58f68,.09+i*.14,1.04,0,.145,.36-i*.035,.027,'box',flag));
  let time=0;
  const within=(x,z,l,r,f,b)=>x>=l&&x<=r&&z>=f&&z<=b;
  const isDeck=(x,z)=>within(x,z,L,R,F,B);
  const isStair=(x,z)=>within(x,z,X-W,X+W,Z,F);
  function ground(x,z){if(isDeck(x,z))return H;if(isStair(x,z))return H*(z-Z)/D;return undefined;}
  function nearRect(x,z,r,l,rr,f,b){const dx=Math.max(0,l-x,x-rr),dz=Math.max(0,f-z,z-b);return dx*dx+dz*dz<r*r;}
  const walls=[
    [L-.035,L+.045,F,B],[R-.045,R+.035,F,B],[L,R,B-.045,B+.035],
    [L,X-W,F-.045,F+.045],[X+W,R,F-.045,F+.045],
    [X-W-.045,X-W+.045,Z,F],[X+W-.045,X+W+.045,Z,F],
    [CL-.07,CL+.07,A,C],[CR-.07,CR+.07,A,C],
    [CL,X-G,A-.07,A+.07],[X+G,CR,A-.07,A+.07],
    [CL,X-G,C-.07,C+.07],[X+G,CR,C-.07,C+.07],
    [9.92,10.40,11.08,12.24],[12.47,12.86,11.40,12.04],
    [tx-.22,tx+.22,tz-.22,tz+.22],[12.70,13.35,10.80,11.45]
  ];
  function blocks(x,z,r){return walls.some(([l,rr,f,b])=>nearRect(x,z,r,l,rr,f,b));}
  function ceiling(x,z){return within(x,z,CL,CR,A-.1,C+.1)?T-.09:undefined;}
  const onDeck=p=>p&&isDeck(p.x,p.z)&&Math.abs(p.y-EYE_HEIGHT-H)<.65;
  const view=new THREE.PerspectiveCamera(28,1,.07,100);
  let release,yaw=0,lookPitch=-.08;
  function aim(){
    view.position.set(tx,lensY,tz+.49);
    view.lookAt(tx+Math.sin(yaw)*Math.cos(lookPitch),lensY+Math.sin(lookPitch),tz+.49+Math.cos(yaw)*Math.cos(lookPitch));
    view.updateMatrixWorld(true);
  }
  function stop(){const end=release;release=undefined;end?.();}
  const interactions=[
    {label:'Sit in tree house',x:10.39,z:11.66,anchorY:H+.64,radius:1.25,requiresView:true,reachable:onDeck,
      act({sit}={}){sit?.({x:10.23,y:H+1.20,z:11.66,yaw:-Math.PI/2},'Stand up');}},
    {label:'Look through telescope',x:tx,z:tz,anchorY:lensY,radius:1.45,requiresView:true,reachable:onDeck,get active(){return !release;},
      act({guideCamera}={}){
        if(!guideCamera||release)return;yaw=0;lookPitch=-.08;aim();
        release=guideCamera((dx,dy)=>{yaw=Math.max(-.75,Math.min(.75,yaw-dx));lookPitch=Math.max(-.34,Math.min(.28,lookPitch-dy));aim();},
          {camera:view,fov:28,prompt:{label:'Exit telescope',silent:true,act:stop}});
      }}
  ];
  return {ground,blocks,ceiling,interactions,
    reset(){stop();time=0;strips.forEach(m=>{m.position.z=0;m.rotation.y=0;});},
    update(dt,pos){if(!pos||Math.hypot(pos.x-11.5,pos.z-12)>18||reducedMotion())return;time=(time+dt)%100;
      strips.forEach((m,i)=>{m.position.z=Math.sin(time*2.8-i*.58)*(.026+i*.012);m.rotation.y=Math.cos(time*2.8-i*.58)*.18;});}
  };
}
