'use strict';
/* ph_words.js: the first minutes are shown again when the controls have changed, the big button gets its own picture, and a leap off something fast is worth a photo.
   Your vines wither after a minute (ph_tidy.js). */
if (SLP.d.ph3 !== 3) { SLP.d.ph3 = 3; SLP.d.fp = 0; SLP.d.pwN = 0; SLP.save(); }
{
  const F = PHFrame, st = PHRide.stop; PHRide.stop = function (how) { const s = this.s, t = this.t, r = st.apply(this, arguments); if ((how === 'jump' || how === 'hand') && t > 0.8 && s > 14 && Player.vel.y > 3) { const g = how === 'jump' && s > 16.5; F.arm = { t: 0, good: g, p: F.how && F.ready(g ? 0 : 1) }; if (F.arm.p) { F.pick('top'); F.turn = 0; } } return r; };
  VPICON.line = '<path d="M3 19.500c3.600 0 5.200-2.200 7-5.200s3.600-5.600 9.200-6"/><path d="M15.400 4.800l4.300 3.500-3.500 4.300"/><path d="M8.600 14.200c-2.600-.400-3.900-1.900-3.900-4.200 2.400 0 4 1.500 3.900 4.200z"/>';
}
