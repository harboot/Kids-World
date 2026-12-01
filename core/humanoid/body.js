export function buildHips({ shaped, config }) {
  if (config.clothing.bottom.style === 'underwear') {
    shaped('hips', 'seat', [[-.105,.143,.081],[-.061,.187,.103],[.02,.179,.111],[.104,.163,.106]], 'pants');
    shaped('hips', 'underwear waistband', [[.076,.168,.109],[.103,.168,.109],[.112,.163,.106]], 'seam');
    return;
  }
  shaped('hips', 'seat', [[-.105,.143,.081],[-.061,.189,.104],[.02,.181,.112],[.104,.163,.106]], 'pants');
}

export function buildTorso({ shaped, detail, config }) {
  const { style } = config.clothing.top;
  if (style === 'bare') {
    shaped('hips', 'top hem', [[.107,.158,.104],[.15,.157,.105],[.18,.16,.107]], 'skin');
    shaped('spine', 'waist', [[-.055,.156,.105],[.045,.157,.108],[.128,.17,.116],[.216,.182,.118]], 'skin');
    shaped('chest', 'top', [[-.09,.174,.113],[-.019,.183,.12],[.094,.214,.128],[.151,.216,.115],
      [.204,.141,.081],[.225,.078,.07]], 'skin');
    return;
  }
  if (style === 'winter_jacket') {
    shaped('hips', 'winter hem', [[.045,.177,.117],[.085,.181,.12],[.15,.174,.117],[.205,.16,.108]], 'darkRust');
    shaped('spine', 'winter waist', [[-.057,.177,.12],[.01,.18,.129],[.075,.18,.128],[.084,.17,.118],
      [.1,.185,.132],[.163,.195,.133],[.216,.196,.129]], 'rust');
    shaped('chest', 'winter jacket', [[-.092,.194,.132],[-.032,.206,.14],[.015,.205,.139],[.024,.195,.13],
      [.041,.216,.145],[.103,.231,.142],[.151,.228,.126],[.2,.147,.091],[.226,.083,.078]], 'rust');
    shaped('chest', 'winter collar', [[.19,.107,.092],[.207,.104,.089],[.241,.097,.087],[.252,.091,.08]], 'darkRust');
    detail('spine', 'darkRust', [0,.064,.13], [.015,.23,.012]);
    detail('chest', 'darkRust', [0,.066,.14], [.016,.235,.014]);
    detail('chest', 'gold', [0,.145,.147], [.016,.028,.012]);
    for (const side of [-1,1]) {
      detail('spine', 'rustLight', [side*.104,.07,.107], [.093,.061,.025], [0,side*.28,side*-.28]);
      detail('spine', 'darkRust', [side*.104,.094,.119], [.074,.009,.009], [0,side*.28,side*-.28]);
    }
    return;
  }
  if (style !== 'jacket') {
    shaped('hips', 'top hem', [[.05,.167,.111],[.11,.168,.114],[.18,.16,.107]], 'darkRust');
    shaped('spine', 'waist', [[-.055,.162,.112],[.045,.161,.111],[.128,.174,.12],[.216,.186,.121]], 'rust');
    shaped('chest', 'top', [[-.09,.177,.116],[-.019,.187,.125],[.094,.218,.133],[.151,.22,.119],
      [.204,.142,.083],[.225,.08,.071]], 'rust');
    shaped('chest', 'neckline', [[.207,.09,.076],[.223,.09,.078],[.236,.078,.071]], 'darkRust');
    return;
  }
  shaped('hips', 'hem', [[.057,.174,.115],[.104,.176,.116],[.16,.159,.107],[.205,.155,.106]], 'darkRust');
  shaped('spine', 'waist', [[-.053,.167,.113],[.037,.163,.114],[.118,.177,.121],[.212,.189,.119]], 'rust');
  shaped('chest', 'jacket', [[-.085,.179,.117],[-.013,.187,.125],[.094,.218,.133],[.151,.22,.119],[.204,.141,.083],[.226,.083,.073]], 'rust');
  shaped('chest', 'collar', [[.191,.093,.076],[.212,.093,.085],[.241,.077,.075]], 'shirt');
  detail('spine', 'darkRust', [0,.062,.108], [.014,.21,.016]);
  detail('chest', 'darkRust', [0,.066,.117], [.016,.239,.02]);
  detail('chest', 'gold', [.005,.152,.119], [.02,.033,.02], [0,0,-.14]);
  detail('chest', 'rustLight', [.104,.037,.113], [.09,.073,.023], [0,.10,-.07]);
  detail('chest', 'cream', [.106,.067,.128], [.071,.012,.006], [0,.10,-.07]);
  detail('chest', 'shirt', [-.095,.117,.119], [.035,.021,.009], [0,-.10,.12]);
}

export function buildNeck({ rounded }) {
  rounded('neck', 'skin', [0,.019,0], [.067,.106,.066]);
}

export function buildArm({ shaped, rounded, config }, side) {
  const shoulder = side+'Shoulder', elbow = side+'Elbow';
  const { style } = config.clothing.top;
  if (style === 'winter_jacket') {
    shaped(shoulder, 'winter upper sleeve', [[-.306,.068,.072],[-.251,.078,.083],[-.168,.085,.088],
      [-.158,.077,.08],[-.143,.091,.094],[-.055,.104,.102],[.015,.093,.089],[.067,.043,.045]], 'rust');
    rounded(elbow, 'rust', [0,-.003,0], [.073,.076,.075]);
    shaped(elbow, 'winter fore sleeve', [[-.202,.062,.061],[-.156,.073,.071],[-.095,.077,.077],
      [-.085,.069,.069],[-.071,.079,.08],[.03,.067,.07]], 'rust');
    shaped(elbow, 'winter cuff', [[-.221,.052,.051],[-.197,.063,.062],[-.175,.063,.061]], 'darkRust');
    shaped(elbow, 'arm', [[-.27,.037,.036],[-.229,.041,.039],[-.188,.045,.043]], 'skin');
    return;
  }
  if (style === 'bare' || style === 'sleeveless_vest' || style === 't_shirt') {
    const bare = style !== 't_shirt';
    if (bare) {
      shaped(shoulder, 'upper arm', [[-.305,.064,.066],[-.238,.073,.077],[-.117,.086,.082],
        [-.031,.087,.085],[.024,.074,.075],[.061,.045,.047]], 'skin');
    } else {
      shaped(shoulder, 'upper arm', [[-.305,.061,.065],[-.216,.073,.076],[-.123,.078,.079]], 'skin');
      shaped(shoulder, 'short sleeve', [[-.156,.083,.082],[-.108,.082,.086],[-.03,.091,.088],
        [.022,.078,.073],[.06,.044,.044]], 'rust');
    }
    shaped(elbow, 'forearm', [[-.267,.036,.037],[-.218,.046,.05],[-.08,.069,.069],[.012,.065,.067],
      [.042,.05,.052]], 'skin');
    return;
  }
  shaped(shoulder, 'upper sleeve', [[-.31,.056,.063],[-.26,.061,.067],[-.145,.074,.078],
    [-.04,.093,.09],[.019,.082,.076],[.065,.041,.042]], 'rust');
  rounded(elbow, 'rust', [0,-.002,0], [.062,.069,.065]);
  shaped(elbow, 'fore sleeve', [[-.195,.054,.05],[-.148,.059,.061],[-.057,.067,.067],[.036,.055,.059]], 'rust');
  shaped(elbow, 'cuff', [[-.212,.05,.049],[-.197,.056,.054],[-.171,.058,.057]], 'darkRust');
  shaped(elbow, 'arm', [[-.27,.037,.036],[-.229,.041,.039],[-.188,.045,.043]], 'skin');
}

export function buildHand({ shaped, rounded, config }, side) {
  const wrist = side+'Wrist';
  const sign = side === 'left' ? 1 : -1;
  if (config.body.handPose === 'grip') {
    shaped(wrist, 'grip palm', [[-.101,.027,.042],[-.084,.053,.044],[-.039,.058,.041],
      [-.013,.045,.036],[.013,.033,.028]], 'skin', undefined, 8);
    rounded(wrist, 'warm', [-sign*.036,-.055,.025], [.022,.033,.019], [0,0,sign*-.34]);
    return;
  }
  rounded(wrist, 'skin', [0,-.045,.004], [.045,.064,.032], [0,0,sign*.08]);
  rounded(wrist, 'warm', [-sign*.035,-.048,.023], [.019,.034,.018], [0,0,sign*-.35]);
  for (let i = 0; i < 4; i++) {
    rounded(wrist, i === 0 ? 'warm' : 'skin',
      [sign*(i*.019-.028),-.096 + Math.abs(i-1)*.006,.014], [.012,.025,.017], [-.35,0,0]);
  }
}

export function buildLeg({ shaped, rounded, config }, side) {
  const hip = side+'Hip', knee = side+'Knee';
  if (config.clothing.bottom.style === 'underwear') {
    shaped(hip, 'underwear leg', [[-.135,.087,.088],[-.11,.091,.093],[-.035,.098,.1],[.029,.095,.097],[.069,.083,.086]], 'pants');
    shaped(hip, 'exposed thigh', [[-.427,.054,.058,.007],[-.367,.065,.065,.009],[-.19,.079,.081],[-.125,.082,.084]], 'skin');
    shaped(knee, 'exposed shin', [[-.398,.039,.041],[-.287,.052,.052,-.008],[-.160,.073,.069,-.017],
      [-.065,.063,.067,.005],[.066,.054,.058,.009]], 'skin');
    return;
  }
  if (config.clothing.bottom.style === 'shorts') {
    shaped(hip, 'shorts', [[-.262,.086,.087],[-.235,.09,.092],[-.08,.099,.1],[.029,.095,.097],[.069,.083,.086]], 'pants');
    shaped(hip, 'exposed thigh', [[-.427,.054,.058,.007],[-.367,.065,.065,.009],[-.249,.069,.071]], 'skin');
    shaped(knee, 'exposed shin', [[-.398,.039,.041],[-.287,.052,.052,-.008],[-.160,.073,.069,-.017],
      [-.065,.063,.067,.005],[.066,.054,.058,.009]], 'skin');
    return;
  }
  shaped(hip, 'thigh', [[-.409,.059,.066],[-.342,.068,.072],[-.19,.085,.088],
    [-.06,.095,.101],[.024,.089,.1],[.077,.072,.085]], 'pants');
  rounded(knee, 'pants', [0,-.008,0], [.063,.073,.065]);
  shaped(knee, 'shin', [[-.374,.048,.052],[-.314,.053,.054],[-.18,.065,.067,-.009],
    [-.079,.071,.069],[.032,.057,.061]], 'pants');
  shaped(knee, 'trouser cuff', [[-.383,.054,.056],[-.354,.055,.058],[-.343,.057,.059]], 'seam');
}

export function buildFoot({ shaped, detail, config }, side) {
  const ankle = side+'Ankle';
  const { style } = config.clothing.footwear;
  if (style === 'shoes') {
    shaped(ankle, 'shoe sole', [[-.095,.068,.122,.058],[-.071,.072,.126,.058]], 'sole', undefined, 10);
    shaped(ankle, 'shoe upper', [[-.076,.069,.124,.058],[-.015,.073,.113,.046],[.045,.044,.057,-.005]], 'boot', undefined, 10);
    return;
  }
  if (style === 'sandals' || style === 'barefoot') {
    if(style==='sandals')shaped(ankle, 'sandal sole', [[-.055,.067,.124,.059],[-.04,.074,.131,.059]], 'sole', undefined, 10);
    shaped(ankle, 'bare foot', [[-.045,.068,.123,.058],[-.014,.067,.119,.058],[.011,.054,.095,.035],
      [.044,.045,.053,.0]], 'skin', undefined, 10);
    if(style==='sandals'){
      detail(ankle, 'boot', [0,-.001,.108], [.12,.022,.024], [.27,0,0]);
      detail(ankle, 'boot', [0,.021,.05], [.105,.023,.023], [.55,0,0]);
    }
    return;
  }
  shaped(ankle, 'boot upper', [[-.087,.069,.122,.058],[-.060,.073,.129,.059],[-.027,.066,.113,.051],
    [.002,.056,.083,.022],[.039,.05,.058,.003]], 'boot', undefined, 10);
  shaped(ankle, 'sole', [[-.106,.067,.124,.059],[-.099,.073,.133,.059],
    [-.078,.074,.132,.059],[-.072,.068,.125,.059]], 'sole', undefined, 10);
  detail(ankle, 'cream', [0,-.011,.099], [.065,.01,.009], [.55,0,-.08]);
  detail(ankle, 'cream', [0,-.024,.121], [.071,.01,.009], [.57,0,.08]);
}
