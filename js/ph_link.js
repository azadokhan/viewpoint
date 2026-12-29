'use strict';
/* ph_link.js: getting through to each other. Most of the time two browsers can talk directly. Some networks (phone data, school, some routers) do not let anybody in; then what
   is said goes through a public relay (Open Relay by Metered, free, https://www.metered.ca/tools/openrelay/, which gives out this key itself). It stays encrypted from one player to
   the other, the relay only passes it on. This file also knows what is going wrong, so that the game can say it. */
const PHLink = {
  HOST: 'staticauth.openrelay.metered.ca', KEY: 'openrelayprojectsecret', cred: null, bad: 0,
  STUN: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
  /* the relay wants a name with an end date on it, signed with its key */
  async sign() {
    try { const u = Math.floor(Date.now() / 1000) + 172800 + ':viewpoint', e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(this.KEY), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), s = new Uint8Array(await crypto.subtle.sign('HMAC', k, e.encode(u))); this.cred = [u, btoa(String.fromCharCode(...s))]; } catch (e) { this.cred = null; }
    return this.cred;
  },
  urls() { const h = this.HOST; return ['turn:' + h + ':80', 'turn:' + h + ':443?transport=tcp', 'turns:' + h + ':443?transport=tcp']; },
  ice() { const o = { rtcConfig: { iceServers: this.STUN.map(urls => ({ urls })) } }; if (this.cred) o.turnConfig = [{ urls: this.urls(), username: this.cred[0], credential: this.cred[1] }]; return o; },
  /* how many of the meeting points can be reached */
  up() { try { return Object.values(PHWire.getRelaySockets()).filter(s => s && s.readyState === 1).length; } catch (e) { return -1; } },
  /* somebody was there and the two could not get through */
  failed() { this.bad = Date.now(); },
  /* what to tell him while nobody is there: a few words, and what he can do. s is how long he has been waiting */
  why(made, s, up = this.up()) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return ['no internet', 'You are offline.'];
    if (s > 9 && up === 0) return ['this network blocks multiplayer', 'Your network does not let the game out. Try another wifi or a phone hotspot, and turn off a VPN.'];
    if (this.bad && Date.now() - this.bad < 90000) return ['found your friend, but the networks block each other', 'One of you should try another wifi or a phone hotspot. Turn off a VPN if you use one.'];
    if (made) return ['waiting for friends', s > 20 && typeof SL_TOUCH !== 'undefined' && SL_TOUCH ? 'Keep the game on your screen while they join. It stops when you go to another app.' : 'Nobody is here yet. Your friends can see you in the list.'];
    return s > 25 ? ['nobody answers', 'The one who made the server has to have the game open.'] : ['looking for your friends', 'This can take half a minute.'];
  }
};
PHLink.sign();
