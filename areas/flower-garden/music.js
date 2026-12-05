export const music = {
  beat: .48,
  bars: [
    { chord: [55, 59, 62], melody: [[0, 67], [.5, 71], [1, 74], [1.75, 76], [2.5, 74], [3, 71], [3.5, 67]] },
    { chord: [48, 55, 64], melody: [[0, 72], [.75, 76], [1.5, 79], [2, 76], [2.75, 74], [3.5, 72]] },
    { chord: [52, 55, 59], melody: [[0, 71], [.5, 67], [1, 64], [1.75, 67], [2.5, 71], [3.25, 74]] },
    { chord: [50, 57, 66], melody: [[0, 69], [.5, 74], [1.25, 78], [2, 76], [2.5, 74], [3.25, 69]] },
    { chord: [55, 59, 62], melody: [[0, 79], [.5, 78], [1, 74], [1.75, 71], [2.25, 74], [3, 71], [3.5, 67]] },
    { chord: [52, 55, 59], melody: [[0, 76], [.75, 74], [1.5, 71], [2, 67], [2.75, 71], [3.5, 76]] },
    { chord: [48, 55, 64], melody: [[0, 72], [.5, 76], [1.25, 79], [1.75, 81], [2.5, 79], [3, 76], [3.5, 72]] },
    { chord: [50, 57, 66], melody: [[0, 74], [.75, 78], [1.5, 81], [2, 78], [2.5, 74], [3, 69], [3.5, 66]] },
    { chord: [52, 55, 59], melody: [[0, 71], [1, 76], [2, 74], [3, 71]] },
    { chord: [48, 55, 64], melody: [[0, 72], [.75, 76], [1.5, 79], [2.75, 76]] },
    { chord: [50, 57, 66], melody: [[0, 74], [1, 69], [2, 66], [3, 69]] },
    { chord: [55, 59, 62], melody: [[0, 71], [1, 74], [2, 67]] },
  ],
  // Gentle plucked bass, mellow bell melody, and a quiet sustained harmony.
  accompaniment: [
    { voices: [0], transpose: -12, duration: 1.65, level: .075, wave: 'sine', attack: .025 },
    { voices: [1], offset: 2, transpose: -12, duration: 1.5, level: .055, wave: 'sine', attack: .025 },
    { voices: [1, 2], offset: .5, spread: .75, duration: .55, level: .038, wave: 'triangle', attack: .025 },
    { voices: [2, 1], offset: 2.5, spread: .65, duration: .55, level: .032, wave: 'sine', attack: .025 },
  ],
  melody: [
    { duration: .46, level: .082, wave: 'sine', attack: .018 },
    { duration: .32, level: .038, wave: 'triangle', attack: .014 },
    { transpose: 12, duration: .16, level: .015, attack: .012 },
  ],
  rhythm: [
    { notes: [[0, 41], [2, 44]], duration: .24, level: .035, attack: .012, wave: 'sine' },
    { notes: [[1.5, 91], [3.5, 88]], duration: .13, level: .012, attack: .006 },
  ],
};
