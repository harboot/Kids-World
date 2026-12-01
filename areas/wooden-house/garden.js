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
  for(const [x,z,s] of [[-11.8,10,1.1],[10.8,11,1.3],[-11,-3,.9],[11,-4,1.1],[-17,9,1.2],[17,11,1.3],[-17,-12,1.4],[14,-14,1.4]]){
    tree(x,z,s);if(Math.abs(x)<14&&z>-10)solid(x,z,.36*s,.36*s,2*s);
  }
  for(const x of [-12.5,-.9,3.4,11.8])part(yard,0x739a58,x,.32,13.75,1.4,.66,.86,'facet');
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
