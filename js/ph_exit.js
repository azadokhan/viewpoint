'use strict';
/* ph_exit.js: out of the game and back to the title, without loading the page again. The city stays where it is behind the title, so the next start takes a moment and not half a minute. */
const PHExit = {
  on: 0, sure: 0,
  /* what you would lose by leaving, in a few words */
  cost() { return PHNet.on && PHNet.real ? 'You leave your friends' : PHNet.on ? 'This closes your server' : PHGames.cur ? 'This ends the game' : SLJobs.cur || PHSide.cur ? 'This ends what you are doing' : ''; },
  ask(draw) { const c = this.cost(); if (c && Date.now() - this.sure > 15000) { this.sure = Date.now(); draw(); return; } this.sure = 0; this.go(); },
  get note() { return Date.now() - this.sure < 15000 ? this.cost() + '. Press again' : ''; },
  quiet(f) { try { f(); } catch (e) { console.error(e); } },
  go() {
    const T = SLTitle, e = this.e, q = this.quiet; if (!e || T.el || Game.mode !== OpenWorld || OpenWorld.downing) return; q(() => SLMenu.close());
    q(() => { if (PHBase.edit) PHBase.shut(); }); q(() => PHGames.stop()); q(() => { if (PHVil.cur) PHVil.end(); }); q(() => { if (SLJobs.cur) SLJobs.end(); }); q(() => { if (PHSide.cur) PHSide.quit(); }); q(() => { if (PHNet.on) PHNet.leave(true); }); q(() => { if (Inside.cur) Inside.out(); }); q(() => { if (PHStorm.on) PHStorm.stop(0); }); q(() => { if (VPPhoto.on) VPPhoto.exit(); });
    q(() => SLP.save()); q(() => Save.write()); q(() => PHMusic.hush()); if (Sfx.master) Sfx.master.gain.value = 0;
    /* the title is the one from the start, film and all */
    T.el = e; T.busy = 0; T.mode = 'free'; PHNet.want = null; Player.enabled = false; Input.unlock(); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'Mouse2', 'KeyE']) Input.set(k, false); e.classList.remove('out', 'go2', 'bad'); e.classList.add('ok'); T.bar(0, 0.01); e.style.transition = 'none'; document.body.append(e); void e.offsetWidth; e.style.transition = ''; T.hold = 1; this.on = 1; T.go.disabled = T.fr.disabled = false; T.nm.value = Save.data.username || ''; const v = e.querySelector('video'); if (v && v.src) { const p = v.play(); p && p.catch(() => { }); }
  },
  /* and in again: everything is still there, so it is only a fresh start in the same city */
  async back() {
    const T = SLTitle, e = T.el, s = Save.data, S = SoStory; if (T.busy) return; T.busy = 1; s.username = (T.nm.value.replace(/[^\w \-]/g, '').trim() || s.username || 'Hero' + (100 + Math.floor(Math.random() * 900))).slice(0, 14); Save.write(); T.nm.blur(); Sfx.init(); Input.lock(); e.classList.add('go2'); T.bar(0.9, 0.5); await T.next(); await T.next();
    const m = T.mode || 'free'; try { S.clear(); PHLost.leave(); S.mode = m; if (OpenWorld.car) OpenWorld.exitCar(true); PHOver.put(0); PHGang.clear(); S.setup(OpenWorld.W); if (m === 'free') Realism.hour = 9.5; Player.vel.set(0, 0, 0); if (Player.hp < Player.maxHp) Player.hp = Player.maxHp; } catch (x) { console.error(x); }
    if (Sfx.master) Sfx.master.gain.value = Sfx.vol; T.el = null; T.hold = 0; this.on = 0; Player.enabled = true; for (let i = 0; i < 4; i++) await T.next(); T.bar(1, 0.15); this.gone(e); if (!Input.locked && !SL_TOUCH && !window.__slTest) setTimeout(() => { if (!Input.locked && !SLTitle.el) Game.pause(); }, 500);
  },
  /* the title goes, and stays ready for the next time */
  gone(e) { e.classList.add('out'); setTimeout(() => { if (SLTitle.el) return; const v = e.querySelector('video'); if (v) try { v.pause(); } catch (x) { } e.remove(); }, 900); }
};
{
  const X = PHExit, T = SLTitle, pl = T.play; X.e = T.el || $('#slt'); T.play = function () { return X.on ? X.back() : pl.apply(this, arguments); };
  const op = SLMenu.open; SLMenu.open = function () { if (T.el) return; if (!this.el || this.el.hidden) X.sure = 0; return op.apply(this, arguments); };
}
