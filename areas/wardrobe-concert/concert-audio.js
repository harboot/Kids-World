const tone = (pitch, duration, level, offset = 0, options = {}) =>
  [pitch, { duration, level, attack: .012, ...options }, offset];

export const concertCues = {
  bubblesStart: [tone(68,.18,.054,0,{ endPitch: 78 }), tone(83,.14,.045,.13)],
  bubblePop: [tone(83,.085,.063,0,{ endPitch: 63, wave: 'triangle', attack: .006 })],
  encoreBoard: [tone(72,.12,.055), tone(77,.13,.052,.08), tone(84,.20,.045,.15)],
  decorPlace: [tone(67,.12,.059), tone(76,.15,.042,.075)],
  logoMode: [tone(72,.12,.060), tone(84,.22,.049,.085)],
  ledMode: [tone(74,.10,.053), tone(81,.13,.045,.067)],
  starSpin: [tone(76,.13,.056), tone(81,.16,.049,.09), tone(88,.20,.045,.19)],
  aria: [tone(72,.16,.065), tone(76,.20,.052,.10)],
  nova: [tone(60,.11,.069,0,{ wave: 'triangle' }), tone(72,.15,.062,.09), tone(77,.18,.053,.17)],
  luma: [tone(74,.11,.058), tone(81,.12,.058,.085), tone(86,.20,.047,.16)],
  powerOn: [
    tone(52,.19,.085,0,{ endPitch: 67, wave: 'triangle' }),
    tone(72,.19,.085,.09), tone(79,.23,.075,.17),
  ],
  powerOff: [
    tone(76,.15,.075), tone(69,.16,.06,.07),
    tone(54,.19,.065,.13,{ endPitch: 40, wave: 'triangle' }),
  ],
  speaker: [tone(53,.125,.065,0,{ endPitch: 37, wave: 'triangle' }), tone(67,.10,.045,.07)],
  spotlight: [tone(71,.12,.067), tone(83,.17,.053,.07)],
  microphone: [tone(59,.095,.062,0,{ wave: 'triangle' }), tone(74,.11,.047,.07)],
  curtain: [tone(70,.18,.055,0,{ endPitch: 54, wave: 'noise', attack: .027 }), tone(72,.14,.036,.095)],
  backdrop: [tone(67,.13,.06), tone(76,.18,.05,.08)],
  floor: [tone(57,.12,.07,0,{ wave: 'triangle' }), tone(69,.13,.047,.085)],
};

export const standbyMusic = {
  beat: .66,
  bars: [
    { chord: [48,55,64], melody: [[0,72],[2,76]] },
    { chord: [45,52,60], melody: [[0,69],[2.5,72]] },
    { chord: [53,60,64], melody: [[0,77],[2,72]] },
    { chord: [55,59,62], melody: [[0,74],[2.5,71]] },
  ],
  accompaniment: [
    { voices: [0,1], duration: 2.9, level: .026, attack: .12 },
    { voices: [2], offset: 1.5, duration: 1.8, level: .019, attack: .16 },
  ],
  melody: [{ duration: 1.2, level: .038, attack: .055 }],
};

export const showMusic = {
  beat: .44,
  bars: [
    { chord: [48,55,64], melody: [[0,76],[.75,79],[1.5,76],[2.5,72],[3,74],[3.5,76]] },
    { chord: [45,52,60], melody: [[0,81],[.75,76],[1.5,72],[2.5,76],[3.5,79]] },
    { chord: [53,60,65], melody: [[0,77],[.75,81],[1.5,77],[2.5,72],[3,74]] },
    { chord: [55,59,62], melody: [[0,79],[.75,74],[1.5,71],[2.5,74],[3.5,79]] },
  ],
  accompaniment: [
    { voices: [0], duration: .37, level: .071, wave: 'triangle' },
    { voices: [0], offset: 2, duration: .40, level: .064, wave: 'triangle' },
    { voices: [1,2], offset: .5, duration: .19, level: .033, spread: .045 },
    { voices: [1,2], offset: 2.5, duration: .19, level: .032, spread: .045 },
  ],
  melody: [{ duration: .34, level: .058, attack: .025 }, { duration: .18, level: .016, wave: 'triangle' }],
  rhythm: [
    { notes: [[0,43],[1.5,43],[2.5,43]], endPitch: 30, duration: .19, level: .083, attack: .006, wave: 'sine' },
    { notes: [[1,66],[3,66]], duration: .14, level: .041, attack: .008, wave: 'noise' },
    { notes: [[.5,92],[1.5,92],[2.5,92],[3.5,92]], duration: .065, level: .023, attack: .006, wave: 'noise' },
  ],
};

// Two original street-show arrangements; the indoor score is unchanged.
export const cityConcertTracks = [
  showMusic,
  { ...showMusic, beat: .55, bars: [
    {chord:[53,60,69],melody:[[0,77],[1,81],[2,84],[3,81]]},
    {chord:[50,57,65],melody:[[0,74],[1,77],[2.5,81]]},
    {chord:[46,53,62],melody:[[0,77],[1,74],[2,70],[3,74]]},
    {chord:[48,55,64],melody:[[0,76],[1.5,79],[3,72]]},
  ]},
  { ...showMusic, beat: .36, bars: [
    {chord:[55,62,71],melody:[[0,79],[.5,83],[1.5,86],[2,83],[3,79]]},
    {chord:[52,59,67],melody:[[0,76],[.5,79],[1.5,83],[3,79]]},
    {chord:[48,55,64],melody:[[0,76],[1,79],[2,84],[3.5,79]]},
    {chord:[50,57,66],melody:[[0,78],[1,81],[2,86],[3,81]]},
  ]},
];
