# VIEWPOINT

An open world game about a courier who can grow plants. Ride a vine up walls and over roofs, fight with roots, and find out what Trellis did to the city.

It runs in a browser, on a computer, an iPad or a phone. No install.

## Play

**https://azadokhan.github.io/viewpoint/**

Open it once with internet and let it load. After that the same link also opens offline.

Or download [`play/VIEWPOINT.html`](play/VIEWPOINT.html). The whole game is in that one file, and it works without internet.

- **Computer:** double click it. Chrome works best.
- **iPad and iPhone:** use the link. The Files preview does not run games, so the downloaded file needs an app that does, such as Documents by Readdle.

## Controls

| | Keyboard | Touch |
|---|---|---|
| Ride a vine where you look | Hold right click or `R` | Hold the big button |
| Leap off, and again in the air for a leaf boost | `Space` | Jump |
| Use a power | `X` | Tap the green button |
| Switch power | `Z`, or `1` to `5` | Swipe over the green button |
| Fight | Left click | The fist |

A vine only grows so far: the green ring shows what is left, going up uses it faster, and standing on anything grows it back. Everything you grow withers after about a minute.

## Work on it

- `index.html` loads the scripts in `js/` in order. Later files change what earlier files do, so the order matters.
- `title.html` is the title screen.
- `python3 build.py` puts everything into `play/VIEWPOINT.html`. Add `--small` for a smaller file (needs Node and `npm install esbuild`).

Some newer files to start with: `ph_ride.js` (vine riding), `ph_power.js` (powers), `ph_carbody.js` (cars), `ph_gangs.js` (enemies in free roam), `ph_lines.js` (what people say), `ph_tidy.js` (plants withering), `ph_real.js` (the realistic picture).

The play link is the `gh-pages` branch: `play/VIEWPOINT.html` saved as `index.html`, plus `sw.js`, which keeps the offline copy.

## Credits

Built on [A Bizarre Heist](https://github.com/abizzareheist/abizzareheist.github.io) and OpenCity. 3D by [three.js](https://threejs.org) r149 (MIT).
Music: [CREDITS_MUSIC.md](CREDITS_MUSIC.md). Sounds: [CREDITS_AUDIO.md](CREDITS_AUDIO.md).
Leaf and bark photos: [EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck (MIT) and [Poly Haven](https://polyhaven.com) (CC0). Heads, skin and hair: [MakeHuman](http://www.makehumancommunity.org) (CC0).
