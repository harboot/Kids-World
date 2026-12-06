// Original sunset score: quiet, spacious 6/8-like phrases, no downloaded assets.
export const meadowMusic={
  beat:.51,beatsPerBar:6,
  bars:[
    {chord:[53,60,69],melody:[[0,69,1],[1.5,72,.8],[3,77,1.4],[5,76,.6]]},
    {chord:[48,55,64],melody:[[0,72,1.2],[2,67,.8],[3.5,64,1.4]]},
    {chord:[50,57,65],melody:[[0,65,1],[1.5,69,.8],[3,74,1.4],[5,72,.6]]},
    {chord:[46,53,62],melody:[[0,70,1.2],[2,65,.8],[3.5,62,1.5]]},
    {chord:[53,60,69],melody:[[0,72,1],[1.5,77,.8],[3,81,1.4],[5,79,.6]]},
    {chord:[48,55,64],melody:[[0,76,1.2],[2,72,.8],[3.5,67,1.4]]},
    {chord:[46,53,62],melody:[[0,65,1],[1.5,70,.8],[3,74,1.4],[5,72,.6]]},
    {chord:[48,55,67],melody:[[0,67,1.2],[2,64,.8],[3.5,67,1.5]]},
  ],
  accompaniment:[
    {voices:[0],duration:5.4,level:.045,wave:'sine',attack:.12},
    {voices:[1,2],offset:1,spread:2,duration:1.6,level:.025,wave:'triangle',attack:.07},
  ],
  melody:[{wave:'sine',level:.052,attack:.045},{wave:'triangle',level:.016,attack:.035}],
};
const note=(pitch,duration,level,offset=0,extra={})=>[pitch,{duration,level,...extra},offset];
const noise=(pitch,endPitch,duration,level,offset=0,q=.8)=>note(pitch,duration,level,offset,{wave:'noise',endPitch,q,attack:.05});
const sparkle=(pitches,level=.065)=>pitches.map((p,i)=>note(p,.24,level,i*.12,{wave:'sine',attack:.025}));
export const meadowSounds={
  sheep:[note(52,.28,.13,0,{wave:'triangle',endPitch:47}),noise(63,54,.28,.055,0,2.0),note(55,.2,.09,.35,{wave:'triangle',endPitch:49})],
  lamb:[note(65,.22,.10,0,{wave:'triangle',endPitch:60}),noise(76,66,.23,.04,0,2.2),note(68,.18,.075,.29,{wave:'triangle',endPitch:62})],
  birds:[note(86,.11,.078,0,{endPitch:92}),note(91,.12,.07,.16,{endPitch:83}),note(88,.13,.065,.39,{endPitch:94}),note(84,.12,.055,.64,{endPitch:90})],
  bloom:sparkle([67,72,76,79]),butterfly:sparkle([83,88,91],.045),
  mushrooms:sparkle([60,65,69,72],.085),
  grass:[noise(76,65,.26,.075),note(67,.12,.035,.1)],
  eat:[noise(77,66,.17,.065,0,1.6),noise(74,64,.14,.055,.36,1.3)],
  windmill:[noise(57,78,1.1,.12),noise(72,58,.65,.06,.65),note(48,.24,.04,0,{wave:'triangle'})],
  pinwheels:[noise(80,65,.72,.085),...sparkle([79,83,86],.05)],
  swing:[noise(58,45,.3,.07,0,2),noise(68,54,.5,.065,.1),noise(58,45,.3,.055,1.2,2)],
  kite:[noise(63,82,.9,.08),...sparkle([72,76,84],.045)],
  kiteLand:sparkle([79,76,72],.045),
  chimes:[72,76,79,84,79,76].map((p,i)=>note(p,.85,.085,i*.32,{wave:'sine',attack:.009})),
  scarecrow:[note(55,.15,.075,0,{wave:'triangle'}),note(67,.15,.055,.22),note(60,.15,.07,.44,{wave:'triangle'}),note(72,.2,.055,.66)],
  sunset:sparkle([81,76,72,69],.07),sunrise:sparkle([69,72,76,81],.07),
  breeze:[noise(64,53,2.2,.034,0,.65)],
  crickets:[note(94,.065,.025),note(94,.065,.025,.13),note(96,.075,.022,.42),note(96,.075,.022,.56)],
};
// Outdoor source range covers the playset, unlike indoor floor-gated defaults.
export function playMeadowSound(playCue,key,object){
  const notes=meadowSounds[key];if(!notes)return false;
  const p=object?.position;
  return playCue?.(notes,p?{x:p.x,z:p.z,eyeY:p.y+.5,range:28,near:4,floorTolerance:9}:undefined)??false;
}
