import {playSpatialCue} from '../../core/audio-cues.js';
// Original gentle 3/4 pond score: soft keys, mellow plucks and open harmony.
// The existing CORE audio scheduler renders and caches this short loop.
export const pondMusic={
  beat:.58,beatsPerBar:3,
  bars:[
    {chord:[48,55,64],melody:[[0,72,.65],[1,76,.58],[2,79,.72]]},
    {chord:[45,52,60],melody:[[0,76,.85],[1.5,72,.55],[2.25,69,.48]]},
    {chord:[41,48,57],melody:[[0,69,.8],[1,72,.55],[2,77,.72]]},
    {chord:[43,50,59],melody:[[0,74,.75],[1.5,71,.6],[2.25,67,.48]]},
    {chord:[48,55,64],melody:[[0,76,.65],[1,79,.6],[2,84,.72]]},
    {chord:[45,52,60],melody:[[0,81,.75],[1.5,76,.6],[2.25,72,.48]]},
    {chord:[41,48,57],melody:[[0,77,.65],[1,76,.6],[2,72,.72]]},
    {chord:[43,50,59],melody:[[0,74,.75],[1.5,71,.55],[2.25,67,.42]]},
  ],
  accompaniment:[
    {voices:[0],duration:2.5,level:.059,wave:'sine',attack:.05},
    {voices:[1,2],offset:.8,spread:1,duration:.86,level:.035,wave:'triangle',attack:.045},
  ],
  melody:[
    {wave:'sine',level:.060,attack:.025},
    {wave:'triangle',level:.022,attack:.02},
  ],
  rhythm:[{notes:[[1.85,79]],wave:'noise',duration:.32,level:.009,attack:.07,q:.65}],
};

// Short original synthesized sounds, intentionally kept softer than UI cues.
export const pondSounds={
  mother:[[53,{wave:'triangle',endPitch:47,duration:.16,level:.145,attack:.018}],
    [66,{wave:'noise',endPitch:59,duration:.16,level:.095,q:2.1,attack:.012}],
    [55,{wave:'triangle',endPitch:49,duration:.13,level:.12},.21],
    [68,{wave:'noise',endPitch:60,duration:.13,level:.070,q:1.8},.21]],
  duckling(i){return [[81+i,{wave:'sine',endPitch:90+i,duration:.085,level:.12,attack:.01}],
    [90+i,{wave:'triangle',endPitch:82+i,duration:.12,level:.065},.11],
    [85+i,{wave:'sine',endPitch:89+i,duration:.085,level:.085},.26]];},
  frog:[[44,{wave:'triangle',endPitch:36,duration:.17,level:.12,attack:.025}],
    [48,{wave:'noise',endPitch:41,duration:.17,level:.075,q:3.1},.025],
    [40,{wave:'triangle',endPitch:35,duration:.12,level:.075},.20]],
  splash:[[88,{wave:'noise',endPitch:59,duration:.32,level:.16,q:.85,attack:.008}],
    [65,{wave:'sine',endPitch:45,duration:.16,level:.070},.025],
    [84,{wave:'noise',endPitch:71,duration:.11,level:.044,q:1.2},.19]],
  paddle:[[76,{wave:'noise',endPitch:66,duration:.20,level:.035,q:.8,attack:.05}]],
  grain:[[79,{wave:'noise',endPitch:69,duration:.13,level:.056,q:1.1}],[74,{wave:'sine',endPitch:62,duration:.10,level:.045},.035]],
  eat:[[80,{wave:'noise',duration:.10,level:.066,q:1.3}],[86,{duration:.11,level:.052},.19]],
  bloom(open){return [[open?79:74,{duration:.24,level:.065,wave:'sine',attack:.035}],
    [open?84:76,{duration:.24,level:.040,wave:'triangle',attack:.026},.12]];},
  ripple:[[71,{wave:'noise',endPitch:61,duration:.16,level:.038,q:.9,attack:.02}]],
};

// Guided camera floats above the scene; the legacy floor gate is for interiors.
// Use the existing spatial mixer with a generous outdoor range and no new nodes.
export const playPondSound=(playCue,notes,point)=>
  playSpatialCue(playCue,notes,point,{range:25,eyeOffset:.35,requireSource:true});
