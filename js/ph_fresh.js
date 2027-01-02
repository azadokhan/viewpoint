'use strict';
/* ph_fresh.js: a tab that has been open since yesterday, or a page the browser kept, still has the old game in it. The website has a small file with the number of the newest version (v.txt).
   If ours is a different one, the title screen gets the new game by itself; in the middle of playing nothing moves, but the menu has a button for it. */
const PHFresh = {
  nu: '', told: 0, at: 0, here: /\.github\.io$/.test(location.host) && !!window.VP_BUILD,
  async look() {
    if (!this.here || this.nu || Date.now() - this.at < 45000) return; this.at = Date.now(); let t = ''; try { const r = await fetch(new URL('v.txt', location.href.split(/[?#]/)[0]).href + '?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; t = (await r.text()).trim(); } catch (e) { return; } if (!/^[0-9a-f]{12}$/.test(t) || t === window.VP_BUILD) return;
    this.nu = t; if (SLTitle.el && !SLTitle.busy && !document.querySelector('#slt input:focus')) { let was = ''; try { was = sessionStorage.getItem('vpfresh') || ''; sessionStorage.setItem('vpfresh', t); } catch (e) { was = t; } if (was !== t) { this.go(); return; } } this.say();
  },
  go() { try { if (typeof SLP !== 'undefined') SLP.save(); } catch (e) { } const h0 = location.hash; location.replace(location.pathname + '?v=' + this.nu + h0); },
  say() { if (this.told || !this.nu || SLTitle.el || PHGames.cur) return; this.told = 1; VPCity.say('There is a new version of the game', 'Open the menu and press Update', 8); }
};
{ const F = PHFresh; if (F.here) { F.look(); setInterval(() => { F.look(); F.say(); }, 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) F.look(); }); } }
