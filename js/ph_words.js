'use strict';
/* ph_words.js: the words that go with it. Hints, keys and a few story lines say what this version really does; your vines wither after a minute (ph_tidy.js). */
{
  const A = PHV.ride && !PHV.swing, B = PHV.leaf, C = PHV.swing, W = PHV.words = new Map(), put = (k, a, b, c) => { const v = A ? a : B ? b : c; if (v != null) W.set(k, v); };
  /* story hints: old text, then what it says in A, B and C */
  for (const [kb, btn] of [['Hold right click', 1], ['Hold the big button', 0]]) { void btn;
    put(kb + ' to swing. Let go on the way up', kb + ' and ride the vine. Look where you want to go', kb + ': a stalk throws you up, then you fly. Look where you want to go', kb + '. On the ground you ride, in the air you swing');
    put(kb + ' to throw a vine. Let go on the way up', kb + ' and ride the vine. Look where you want to go', kb + ': a stalk throws you up, then you fly. Look where you want to go', kb + '. On the ground you ride, in the air you swing');
    put(kb + ' to swing, tap it at a roof to zip there', kb + ' to ride. Jump off, then hold it again to keep going', kb + ' to fly. Jump in the air to beat the leaf like a wing', kb + '. On the ground you ride, in the air you swing');
  }
  put('Let go at the top of the swing, not at the bottom', 'Downhill makes you fast. Jump off while you are fast', 'Look down to get fast, then look up to go high', null);
  put('Hold on until it pulls you up. THEN let go!', 'Bend your knees! It goes where you LOOK!', 'Do not let go of the leaf! It goes where you LOOK!', null);
  put('You swing like somebody falling down the stairs.', 'You ride like somebody falling down the stairs.', 'You fly like somebody falling down the stairs.', null);
  put('Let go at the TOP. The top.', 'Jump while you are FAST. Fast.', 'Down for speed. THEN up.', null);
  put('WHAT IS THAT. WHAT IS MY HAND DOING.', 'WHAT IS THAT. WHAT AM I STANDING ON.', 'IS THAT A LEAF. AM I HOLDING A LEAF.', null);
  const all = [['Do the string thing', 'Do the plant thing'], ['You made me a suit?', 'You made me a coat?'], ['I ran a theatre. Did you think this was my first mask?', 'I ran a theatre. Did you think this was my first costume?'], ['Trellis names the man in the mask', 'Trellis names the man in the leaves'], ['Space in the air throws you a vine ahead', 'Space in the air: a leaf throws you up'], ['Jump in the air throws you a vine ahead', 'Jump in the air: a leaf throws you up'], ['Do the thing. The swingy thing.', 'Do the thing. The plant thing.']]; for (const [a, b] of all) W.set(a, b);
  PHV.w = s => (typeof s === 'string' && W.get(s)) || s;
  const say0 = PHChat.push; PHChat.push = function (w, t) { return say0.call(this, w, PHV.w(t)); };
  const S = SoStory, tk = S.talk; S.talk = function (L, n) { if (Array.isArray(L)) L = L.map(l => (Array.isArray(l) && W.has(l[1]) ? [l[0], W.get(l[1]), ...l.slice(2)] : l)); return tk.call(this, L, n); };
  /* the first minutes: what to press */
  const T = SLHud.tips, K = (k, t) => [k, t];
  const first = A ? [['ride', 'Hold <kbd>RIGHT CLICK</kbd> and a vine carries you. Look where you want to go', 'Hold the big button and a vine carries you. Look where you want to go'], ['off', '<kbd>SPACE</kbd> to leap off it. The green ring is how much vine is left: land to grow it back', 'Tap jump to leap off it. The green ring is how much vine is left: land to grow it back'], ['zip', '<kbd>SPACE</kbd> again in the air: a leaf throws you up', 'Tap jump again in the air: a leaf throws you up']]
    : B ? [['ride', 'Hold <kbd>RIGHT CLICK</kbd>. A stalk throws you up, then you fly with a leaf', 'Hold the big button. A stalk throws you up, then you fly with a leaf'], ['off', 'Look down to go fast, up to go high. <kbd>SPACE</kbd> beats the leaf like a wing', 'Look down to go fast, up to go high. Jump beats the leaf like a wing'], ['zip', '<kbd>SPACE</kbd> again in the air without the leaf throws you up too', 'Tap jump again in the air without the leaf to go up too']]
      : [['ride', 'Hold <kbd>RIGHT CLICK</kbd> on the ground: a vine carries you', 'Hold the big button on the ground: a vine carries you'], ['off', 'Hold it in the air and you swing. Let go on the way <kbd>UP</kbd>', 'Hold it in the air and you swing. Let go on the way up'], ['zip', T[2][1], T[2][2]]];
  void K; const pw = ['pow', '<kbd>1</kbd> to <kbd>5</kbd> are your moves. They are listed in the corner', 'Tap the green button to use a power. Swipe over it to switch'], fi = ['fist', '<kbd>LEFT CLICK</kbd> to punch. In a fight you go for whoever is closest', 'Tap the fist to punch. In a fight you go for whoever is closest']; const more = T.find(t => t[0] === 'more').slice(); for (const i of [1, 2]) more[i] = more[i].replace('your suit', 'your coat');
  T.splice(0, T.length, ...first, pw, fi, T.find(t => t[0] === 'sense') || T[0], more);
  if (SLP.d.ph3 !== 3) { SLP.d.ph3 = 3; SLP.d.fp = 0; SLP.d.pwN = 0; SLP.save(); }
  SLHud.okF = function (n) { const k = (T[n] || [])[0]; return k === 'ride' ? PHRide.on && PHRide.t > 1.6 || PHGlide.on && PHGlide.t > 1.2 : k === 'off' ? Snap.clean > 0 || PHGlide.fl < 3 || Snap.st === 2 : k === 'zip' ? PHSwing.zips < 2 && Snap.airT > 0.2 : k === 'pow' ? !!SLP.d.pwN || PHPow.hitT > 0 : k === 'fist' ? !!(VPFight.act && VPFight.act.hit && !VPFight.act.dodge) : k === 'sense' ? VPSense.t > 0 : this.tt > 9; };
  /* the key list */
  PHV.big = A ? 'Hold: a vine grows under you and carries you where you look, up walls too. Jump to leap off. The green ring shows how much vine you have left: stand on anything to grow it back. Hold it near one of your old vines and you ride that one, which costs almost nothing. In a fight, tap it at somebody and vines grab him' : B ? 'Hold: a stalk throws you up, then you fly with a leaf where you look. Down is fast, up is high, jump beats it like a wing. In a fight, tap it at somebody and vines grab him' : 'Hold on the ground: a vine carries you where you look. Hold in the air: swing. Tap it at a white dot and you land there. In a fight, tap it at somebody and vines grab him';
  if (!C) { const h0 = Snap.help; void h0; Snap.help = function () { return 2; }; }
  /* a picture when you leap off something fast */
  const F = PHFrame, st = PHRide.stop; PHRide.stop = function (how) { const s = this.s, t = this.t, r = st.apply(this, arguments); if ((how === 'jump' || how === 'hand') && t > 0.8 && s > 14 && Player.vel.y > 3) { const g = how === 'jump' && s > 16.5; F.arm = { t: 0, good: g, p: F.how && F.ready(g ? 0 : 1) }; if (F.arm.p) { F.pick('top'); F.turn = 0; } } return r; };
  /* the big button shows what it does here */
  if (A) VPICON.line = '<path d="M3 19.500c3.600 0 5.200-2.200 7-5.200s3.600-5.600 9.200-6"/><path d="M15.400 4.800l4.300 3.500-3.500 4.300"/><path d="M8.600 14.200c-2.600-.400-3.900-1.900-3.900-4.200 2.400 0 4 1.500 3.900 4.200z"/>';
  if (B) VPICON.line = '<path d="M12 21.500v-6.500"/><path d="M12 15.500C5 15.500 2.800 10 3 5.500c5.200-1.400 9 2 9 10zM12 15.500c7 0 9.200-5.500 9-10-5.200-1.400-9 2-9 10z"/><path d="M12 15.500L7 9.500M12 15.500l5-6"/>';
}
