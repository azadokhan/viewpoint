# VIEWPOINT

An open world game about a courier who can grow plants. Ride a vine up walls and over roofs, fight with roots, and find out what happened on the one day that nobody remembers.

**The story is closed for now**, because it is not finished: the title and the menu say so, and only free roam can be started. To open it again, set `story: true` in `js/ph_mode.js`.

**The story** has no missions, no markers and no locked places. There is a second city in the sky, upside down, and it is a day that everybody has forgotten. Go up, find things that people left there, bring them down, and work out who they belong to. Press `B` (or tap Clues) for the board with everything you have found out. **Free roam** is the city without the story.

It runs in a browser, on a computer, an iPad or a phone. No install.

**Multiplayer:** make a server on the title screen. It shows up in the list of live servers, others ask to come in and you let them in (up to four people). Tap the microphone (or press `T`) to talk.

**Play:** 14 party games on islands in the sky against bots or friends, vine races on your own or with friends (alone, your best run races next to you as a ghost), hide and seek where you turn into the furniture that stands around, and a roof of your own, where you grow plants with the seeds you win and build a house with your coins.

## Play

**https://azadokhan.github.io/viewpoint/**

Open it once with internet and let it load. After that the same link also opens offline.

Or download [`play/VIEWPOINT.html`](play/VIEWPOINT.html). The whole game is in that one file, and it works without internet.

- **Computer:** double click it. Chrome works best.
- **iPad and iPhone:** use the link. The Files preview does not run games, so the downloaded file needs an app that does, such as Documents by Readdle.

## Controls

| | Keyboard | Controller | Touch |
|---|---|---|---|
| Move and look | `W` `A` `S` `D`, mouse | Left stick, right stick | Left side, right side |
| Punch | Left click | `X` | The fist |
| Ride a vine where you look | Hold right click | Hold `RT` | Hold the big button |
| Leap off, and again in the air for a leaf boost | `Space` | `A` | Jump |
| Tree, bridge, roots, hedge, seeds | `1` `2` `3` `4` `5` | `RB` uses the marked one, `LB` marks the next | Tap the green button, swipe over it to switch |
| Dodge | `Q` | `LT` | The arrow |
| Talk, open, take a car | `E` | `Y` | The button that shows up |
| The gear you wear on `X`, and a dash in the air if you wear Air Dash | `X`, `Shift` | | The small round button |
| Mouse lock on or off | `L`, or the button in the corner | | |
| When you build: choose, page, look, turn, floor, put down, take away | `←` `→` or the wheel, `1` to `6`, `V`, `R`, `↑` `↓`, left click, `Backspace` | Left and right on the d-pad, `LB` `RB`, `Y`, `RT`, up and down on the d-pad, `X`, `B` | The buttons |
| Menu | `Tab` | Menu button | The menu button |

Any controller the browser knows works: press a button and the hints on the screen change to its names. It rumbles, and stick speed, rumble and flipped look are in Settings, Keys.

The list of moves is in the bottom right corner of the game. What changed and when is in the menu under Updates (`ph_news.js`).

A vine only grows so far: the green ring shows what is left, going up uses it faster, and standing on anything grows it back. Everything you grow withers after about a minute.

## Work on it

- `index.html` loads the scripts in `js/` in order. Later files change what earlier files do, so the order matters.
- `title.html` is the title screen.
- `python3 build.py` puts everything into `play/VIEWPOINT.html`. Add `--small` for a smaller file (needs Node and `npm install esbuild`).

The fun update: `ph_chain.js` and `ph_chain2.js` (chains, boxes, coins, and what each chain does), `ph_gem.js` and `ph_pend.js` (metal, stones and the pendants), `ph_studio.js` (the pictures of them and the box that opens), `ph_chest.js` (chests), `ph_make.js` and `ph_build.js` (everything you can build on your roof, and how you build it), `ph_villain.js` and `ph_bounty.js` (villains, bounties, small jobs), `ph_rooms.js` (a door on every building), `ph_party.js`, `ph_party2.js` and `ph_isles.js` (party games, brawl, hitting other players, computer players, the islands in the sky), `ph_quick.js` and `vendor/lazy.py` (a quicker start), `ph_menu.js` (the pause screen), `ph_dots.js` (comic dots and brighter colours).

Some newer files to start with: `ph_taa.js` (smooth edges that hold still), `ph_shops.js` (what is in the shop windows), `ph_ghost.js` (racing your own best run), `ph_pad.js` (controllers), `ph_lost.js` (the story: the clock, the clue board, things you can carry, people with somewhere to be), `ph_lost2.js` (the story's words, places and ending), `ph_mode.js` (title screen and pause menu, story or free roam), `ph_ride.js` (vine riding), `ph_power.js` (plant powers), `ph_moves.js` (his moves and the list), `ph_see.js` (seeing the driver inside a car), `ph_carbody.js` (cars), `ph_gangs.js` (enemies in free roam), `ph_lines.js` (what people say), `ph_tidy.js` (plants withering), `ph_stam.js` (how long a vine lasts), `ph_gear.js` (what the gear in the menu does), `ph_hide.js` (hide and seek), `ph_real.js` (the realistic picture).

The play link is the `gh-pages` branch: `play/VIEWPOINT.html` saved as `index.html`, plus `sw.js`, which keeps the offline copy.

## Credits

Built on [A Bizarre Heist](https://github.com/abizzareheist/abizzareheist.github.io) and OpenCity. 3D by [three.js](https://threejs.org) r149 (MIT).
Music: [CREDITS_MUSIC.md](CREDITS_MUSIC.md). Sounds: [CREDITS_AUDIO.md](CREDITS_AUDIO.md).
Leaf and bark photos: [EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck (MIT) and [Poly Haven](https://polyhaven.com) (CC0). Heads, skin and hair: [MakeHuman](http://www.makehumancommunity.org) (CC0).
Multiplayer connections: [Trystero](https://github.com/dmotz/trystero) by Dan Motzenbecker (MIT).

**More in free roam (menu, Play):** Tag, the old tree in the park, storm nights, and outfits you buy with seeds. Hold jump in the air to glide on a leaf.
