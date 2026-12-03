// Individually extruded block letters mounted on the tower's solid crown.
const glyphs={
  H:{outer:[[0,0],[.22,0],[.22,.41],[.58,.41],[.58,0],[.8,0],[.8,1],[.58,1],[.58,.63],[.22,.63],[.22,1],[0,1]]},
  A:{outer:[[0,0],[.22,0],[.28,.24],[.56,.24],[.62,0],[.84,0],[.55,1],[.29,1]],holes:[[[.33,.43],[.51,.43],[.42,.76]]]},
  R:{outer:[[0,0],[.22,0],[.22,.38],[.36,.38],[.57,0],[.83,0],[.57,.43],[.76,.55],[.80,.76],[.72,.92],[.56,1],[0,1]],holes:[[[.22,.59],[.49,.59],[.58,.65],[.58,.78],[.49,.81],[.22,.81]]]},
  B:{outer:[[0,0],[.56,0],[.73,.08],[.81,.24],[.76,.40],[.64,.50],[.75,.60],[.77,.78],[.68,.92],[.51,1],[0,1]],holes:[[[.22,.19],[.48,.19],[.58,.25],[.58,.34],[.48,.40],[.22,.40]],[[.22,.60],[.45,.60],[.54,.65],[.54,.75],[.45,.81],[.22,.81]]]},
  O:{outer:[[.17,0],[.65,0],[.82,.17],[.82,.83],[.65,1],[.17,1],[0,.83],[0,.17]],holes:[[[.23,.22],[.59,.22],[.62,.27],[.62,.73],[.57,.78],[.25,.78],[.20,.73],[.20,.27]]]},
  T:{outer:[[.28,0],[.52,0],[.52,.79],[.80,.79],[.80,1],[0,1],[0,.79],[.28,.79]]},
};
export function addHarbootLetters(THREE,scene,x,y,z,width,height,yaw) {
  const root=new THREE.Group();
  root.name='HARBOOT 3D lettering';
  root.position.set(x,y,z);root.rotation.y=yaw;
  const front=new THREE.MeshStandardMaterial({color:0xe5ffff,emissive:0x70e4ff,emissiveIntensity:.78,roughness:.50});
  const sides=new THREE.MeshStandardMaterial({color:0x227b96,emissive:0x123c52,emissiveIntensity:.28,roughness:.64});
  const trace=(path,points)=>{
    path.moveTo(...points[0]);
    for(const point of points.slice(1))path.lineTo(...point);
    path.closePath();
  };
  const word='HARBOOT',gap=.15;
  const widths=[...word].map(char=>Math.max(...glyphs[char].outer.map(p=>p[0])));
  const total=widths.reduce((a,b)=>a+b,0)+gap*(word.length-1);
  const scale=Math.min(height,width/total);
  let offset=-total*scale/2;
  for(const [i,char] of [...word].entries()){
    const glyph=glyphs[char],shape=new THREE.Shape();
    trace(shape,glyph.outer);
    for(const hole of glyph.holes??[]){const path=new THREE.Path();trace(path,hole);shape.holes.push(path);}
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.34/scale,bevelEnabled:false,curveSegments:1});
    const letter=new THREE.Mesh(geometry,[front,sides]);
    letter.name='HARBOOT letter '+char;
    letter.scale.setScalar(scale);
    letter.position.set(offset,-scale/2,0);
    root.add(letter);
    offset+=(widths[i]+gap)*scale;
  }
  scene.add(root);
  return root;
}
