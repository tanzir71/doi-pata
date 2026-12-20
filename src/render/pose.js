// Part rotations and lot variants from lookdev/main.js
const FRONT = { bazar: { 7: ['bazar_7a', 'bazar_7b'], 9: ['bazar_9a', 'bazar_9b'], 12: ['bazar_12'] }, para: { 7: ['para_7a', 'para_7b'], 9: ['para_9a', 'para_9b'], 12: ['para_12'] }, old: { 7: ['old_7'], 9: ['old_9a', 'old_9b'], 12: ['old_12'] }, new: { 7: ['new_7'], 9: ['new_9a', 'new_9b'], 12: ['new_12'] } }, CUT = { 7: ['cut_7a', 'cut_7b'], 9: ['cut_9a', 'cut_9b'], 12: ['cut_12a', 'cut_12b'] };
export const modelFor = (l) => { const a = (l.cut ? CUT : FRONT[l.style])[l.w]; return a[l.v % a.length]; };
export const pose = (o, p, k = 0) => { const n = (s) => o.getObjectByName(s), r = (s, x, z = 0) => { const e = n(s); if (e) { e.rotation.x = x; e.rotation.z = z; } }; const s = Math.sin(k * 6.28);
  if (p === 'walk') { r('leg_l', .42 * s); r('leg_r', -.42 * s); r('arm_l', -.35 * s); r('arm_r', .35 * s); }
  else if (p === 'carry') { r('leg_l', .36 * s); r('leg_r', -.36 * s); r('arm_r', -2.75, -.25); r('arm_l', -.3 * s); r('torso', .05); }      // right hand up on the pole
  else if (p === 'pedal') { r('leg_l', -1.0 + .45 * s); r('leg_r', -1.0 - .45 * s); r('arm_l', -1.05); r('arm_r', -1.05); r('torso', .25); }
  else if (p === 'push') { r('torso', .22); r('arm_l', -1.15); r('arm_r', -1.15); r('leg_l', .4 * s); r('leg_r', -.4 * s); }
  else if (p === 'stir') { r('torso', .32); r('arm_r', -1.25 - .25 * s, .15); r('arm_l', -1.0, -.1); r('head', .3); }
  else if (p === 'pour') { r('arm_r', -2.9, .1); r('arm_l', -1.1); r('head', -.2); }
  else if (p === 'fan') { r('arm_r', -1.3, .4 * s); r('arm_l', -.4); r('torso', .2); }
  else if (p === 'lift') { r('torso', .55); r('arm_r', -1.6); r('arm_l', -1.6); r('head', .2); }
  else if (p === 'serve') { r('arm_r', -1.25); r('arm_l', -.3); } else if (p === 'eat') { r('arm_r', -1.5, .25); r('arm_l', -.95); } else if (p === 'wave') { r('arm_r', -2.6, .2); } else if (p === 'hold') { r('arm_r', -1.1, .25); }
  else if (p === 'sit') { r('leg_l', -1.45); r('leg_r', -1.45); r('arm_r', -.9); r('arm_l', -.6); } };

