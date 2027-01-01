'use strict';
/* ph_link.js: getting through to each other. Most of the time two browsers can talk directly. Where a network does not let anybody in, ph_bus.js takes the way round. This file also knows what
   is going wrong, so that the game can say it. */
const PHLink = {
  bad: 0, STUN: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
  ice() { return { rtcConfig: { iceServers: this.STUN.map(urls => ({ urls })) } }; },
  /* how many of the meeting points can be reached */
  up() { try { return Object.values(PHWire.getRelaySockets()).filter(s => s && s.readyState === 1).length; } catch (e) { return -1; } },
  /* somebody was there and the two could not get through */
  failed() { this.bad = Date.now(); },
  /* what to tell him while nobody is there: a few words, and what he can do. s is how long he has been waiting */
  why(made, s, up = this.up()) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return ['no internet', 'You are offline.'];
    if (s > 9 && up === 0 && !PHBus.up()) return ['this network blocks multiplayer', 'Your network does not let the game out. Try another wifi or a phone hotspot, and turn off a VPN.'];
    if (this.bad && Date.now() - this.bad < 90000) return PHBus.up() ? ['strict network, taking the way round', 'This takes a few seconds longer. Voices do not work like this, the rest does.'] : ['found your friend, but the networks block each other', 'One of you should try another wifi or a phone hotspot. Turn off a VPN if you use one.'];
    if (made) return ['waiting for friends', s > 20 && typeof SL_TOUCH !== 'undefined' && SL_TOUCH ? 'Keep the game on your screen while they join. It stops when you go to another app.' : 'Nobody is here yet. Your friends can see you in the list.'];
    return s > 25 ? ['nobody answers', 'The one who made the server has to have the game open.'] : ['looking for your friends', 'This can take half a minute.'];
  }
};
