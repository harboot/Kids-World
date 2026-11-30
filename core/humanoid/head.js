export function buildHead({ shaped, rounded, config }) {
  const face = config.face;
  const rows = [[-.018,.062,.064,.017],[.011,.096,.085,.007],[.056,.116,.105],
    [.105,.123,.109],[.151,.12,.105],[.194,.105,.093],[.221,.072,.067]];
  const chin = { tapered: 1, round: 1.13, square: 1.21 }[face.chinShape];
  const cheek = { soft: 1, full: 1.1, defined: 1.06 }[face.cheekShape];
  shaped('head', 'face', rows.map(([y,x,z,offset], i) => [
    y, x * (i < 3 ? face.jawWidth * (i === 0 ? chin : 1) : i < 5 ? cheek : 1),
    z * (i === 3 && face.cheekShape === 'full' ? 1.025 : 1), offset,
  ]), 'skin', undefined, 12);

  const { noseSize: n, mouthWidth: m, eyeSpacing: spacing, eyeSize: eye, earSize: ear } = face;
  const nose = { straight: [.023,.029,.033,.24], button: [.026,.021,.028,.32], aquiline: [.019,.034,.043,.03] }[face.noseShape];
  rounded('head', 'warm', [0,.091,.108], [nose[0]*n,nose[1]*n,nose[2]*n], [nose[3],0,0], 'nose');
  rounded('head', 'mouth', [0,.04,.095], [.032*m,.009,.008], undefined, 'mouth');
  if (face.mouthShape !== 'neutral') {
    const smile = face.mouthShape === 'smile' ? 1 : -1;
    for (const sign of [-1,1]) {
      rounded('head', 'mouth', [sign*.027*m,.04+smile*.004,.092],
        [.016*m,.006,.009], [0,sign*.1,sign*smile*.3], 'mouth corner');
    }
  }
  rounded('head', 'warm', [0,.028,.087], [.024,.006,.009]);
  const brow = { natural: .15, straight: 0, arched: .32, angled: -.31 }[face.eyebrowShape];
  for (const sign of [1,-1]) {
    const earInset = (cheek-1)*.10;
    rounded('head', 'skin', [sign*(.119+earInset),.088,-.001], [.029*ear,.041*ear,.029*ear], [0,0,sign*-.2], 'ear');
    rounded('head', 'innerEar', [sign*(.135+earInset),.092,.018], [.011*ear,.021*ear,.008*ear]);
    const eyeDepth = face.cheekShape === 'full' ? .002 : 0;
    rounded('head', 'eyes', [sign*.05*spacing,.116,.098+eyeDepth], [.025*eye,.014*eye,.013], [0,sign*.18,0], 'eye');
    rounded('head', 'iris', [sign*.049*spacing,.116,.109+eyeDepth], [.011*eye,.012*eye,.007]);
    rounded('head', 'cream', [sign*.048*spacing-.003,.12,.115+eyeDepth], [.0035*eye,.0035*eye,.002]);
    rounded('head', 'brow', [sign*.05*spacing,.143,.101+eyeDepth], [.028,.007,.007], [0,sign*.2,sign*-brow], 'eyebrow');
  }

  const { facialHair: beard } = face;
  if (beard === 'mustache' || beard === 'beard') {
    for (const sign of [-1,1]) {
      rounded('head', 'facialHair', [sign*.022,.062,.104], [.027*m,.009,.013], [0,sign*.2,sign*-.19], 'mustache');
    }
  }
  if (beard === 'goatee' || beard === 'beard') {
    rounded('head', 'facialHair', [0,.019,.075], [beard === 'beard' ? .08*face.jawWidth : .031,.047,.034], [.1,0,0], 'beard');
  }
}

export function buildHair({ shaped, rounded, config }) {
  const { style } = config.hair;
  if (style === 'bald') return;
  if (style === 'buzz_cut') {
    shaped('head', 'hair', [[.15,.119,.104,-.008],[.192,.119,.101,-.004],[.226,.093,.085],
      [.245,.057,.056],[.251,.026,.024]], 'hair', undefined, 12);
    return;
  }
  shaped('head', 'hair', [[.102,.112,.076,-.036],[.151,.126,.112,-.009],[.192,.125,.111,-.006],
    [.229,.103,.096,-.002],[.262,.055,.054,.003],[.268,.027,.027,.006]], 'hair', undefined, 12);
  if (style === 'side_parted') {
    rounded('head', 'hairLight', [-.043,.207,.079], [.081,.04,.061], [.13,.25,.30]);
    rounded('head', 'hair', [.036,.193,.079], [.094,.035,.058], [.12,-.2,.34]);
  }
  if (style === 'short') {
    rounded('head', 'hairLight', [.012,.214,.071], [.09,.032,.06], [.11,-.22,.09]);
  }
  for (const sign of [1,-1]) {
    rounded('head', 'hair', [sign*.112,.146,-.013], [.025,.05,.051], [0,0,sign*.18]);
    if (style === 'long') {
      rounded('head', 'hair', [sign*.098,.015,-.058], [.045,.139,.058], [.22,0,sign*.11], 'long hair');
    }
  }
  if (style === 'ponytail') {
    rounded('head', 'hairLight', [0,.136,-.118], [.046,.039,.045], undefined, 'hair tie');
    rounded('head', 'hair', [0,.047,-.162], [.044,.109,.043], [.35,0,.08], 'ponytail');
  }
  if (style === 'bun') {
    rounded('head', 'hair', [0,.237,-.088], [.066,.065,.068], [.28,0,0], 'bun');
    rounded('head', 'hairLight', [0,.257,-.13], [.052,.043,.041], [.19,.21,-.27]);
  }
}
