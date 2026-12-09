const note = (pitch, duration, level, offset = 0, wave = 'sine') =>
  [pitch, { duration, level, wave, attack: .018 }, offset];

export const dressingSounds = {
  equip: [note(64,.14,.08), note(72,.18,.075,.08), note(79,.24,.055,.16)],
  color: [note(76,.11,.07), note(81,.18,.05,.075)],
  remove: [note(71,.12,.06), note(64,.16,.055,.08)],
  pose: [note(69,.16,.065), note(76,.22,.06,.09)],
  wave: [note(72,.13,.07), note(76,.15,.06,.09), note(81,.16,.05,.19)],
  dance: [note(60,.13,.075,0,'triangle'), note(67,.13,.06,.12), note(72,.17,.055,.24), note(76,.19,.05,.37)],
  bow: [note(76,.18,.065), note(72,.21,.057,.13), note(67,.23,.048,.26)],
};

export const dressingMusic = {
  beat: .48,
  bars: [
    { chord: [48,55,64], melody: [[0,72],[1,76],[2.5,79],[3,76]] },
    { chord: [45,52,60], melody: [[0,81],[1.5,79],[3,72]] },
    { chord: [53,60,65], melody: [[0,69],[1,72],[2.5,77]] },
    { chord: [55,62,67], melody: [[0,74],[2,71],[3,74]] },
    { chord: [48,55,64], melody: [[0,76],[1,79],[2.5,84]] },
    { chord: [45,52,60], melody: [[0,81],[1.5,76],[3,72]] },
    { chord: [53,60,65], melody: [[0,77],[1.5,76],[2.5,69]] },
    { chord: [55,59,62], melody: [[0,74],[1.5,71],[3,67]] },
  ],
  accompaniment: [
    { voices: [0], duration: 2.7, level: .032, wave: 'triangle', attack: .08 },
    { voices: [1,2], offset: 1, spread: 1, duration: .76, level: .022, attack: .06 },
  ],
  melody: [{ duration: .68, level: .046, attack: .035 }],
};
