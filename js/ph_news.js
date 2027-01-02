'use strict';
/* ph_news.js: what changed, newest first. It is a page in the menu and a button on the title screen. Put new things at the top of L. */
const PHNews = {
  L: [
    ['2 January 2027', 'They fall down', [
      'Somebody you beat falls over and stays on the ground. Before, the body could vanish the moment you hit it',
      'They do not turn bright red any more when they go down'
    ]],
    ['1 January 2027', 'Build without a limit', [
      'You can put as many things on a base as you like now. There is no number any more',
      'The fruit in Rolling fruit is as big as it looks. You cannot walk into it, and it throws you: along with it from the front, aside from the side, and up if you land on it',
      'A left click pushes whoever you hit back a little, in the city and in a brawl. In the party a punch pushes less than before, except at the end of Push off',
      'The mouse: some browsers took it back right after a click and the menu opened every time. Now you stay in the game',
      'When there is a new version, the title screen gets it by itself. If you are playing, there is an Update button in the menu'
    ]],
    ['1 January 2027', 'Fair party games', [
      'You can only punch in the games that are about it: Coin rain, King of the leaf, Push off and Keep the crown. A sign at the bottom tells you',
      'After a punch your arm needs a moment, and somebody who was just hit cannot be hit again right away. Clicking like mad does not help any more',
      'In the party everybody runs at the same speed and jumps once. No flying at people, no dash, no second jump, no climbing',
      'No more safe spots: not behind the crates, not on the hedges and trees, not inside the pillar, not next to the hedge track',
      'Sweepers: three hits and you are out. Hot seed: you cannot give it straight back. The crown gets heavier the longer you have it',
      'The glass bridge could be impossible when two good panes were too far apart. Now there is always a way'
    ]],
    ['1 January 2027', 'Ten things you asked for', [
      'Bridges work now. Before, the game only found a place for one on very few roofs. Stand near the edge, look at the next roof and press 2',
      'Build right where you want: cooling machines, planters, hedges and the little stair house make way for what you put there, and come back when you take it away',
      'Floors on the ground level are not hidden under the grass any more',
      'Moving a base: open the menu, go to Play and press Move it. Then walk to any spot, on this roof or another one, stand still and press E. Everything comes along, and nobody flies you away',
      'While you build, Enter means Done. Click, or press B, to put something down',
      'A new character page: face, skin, hair, eyes, glasses, a cap or a beanie, and a colour for your coat. Everybody on your server sees it at once',
      'You see the whole body of the other players, in the clothes they really wear, also while they are building or have the menu open',
      'Talking to somebody who has a job for you does not throw you out of the server any more',
      'Press Control to lock the mouse or let it go, or click the button in the corner',
      'If the mouse gets out of the game, one click takes you back in'
    ]],
    ['1 January 2027', 'Five plots, bigger ones, and building together', [
      'A plot is almost twice as wide now. You can put 350 things on it instead of 180, and build nine floors high',
      'You can have five plots. Open the menu, go to Play and press Claim another roof. Everything on your old ones stays',
      'Share a plot and your friends on the same server can build on it with you. If you do not like what they did, one button puts it back',
      'In the public city you choose who may build with you, one by one'
    ]],
    ['1 January 2027', 'Moving your base without the talking', [
      'When you look for another roof, the game does not ask you about every one of them any more. Like it? Press Move your base here. If not, look at the next one'
    ]],
    ['1 January 2027', 'A public city that is always open', [
      'Press Multiplayer and join the public city. It is always there, nobody has to let you in. If it is full the next one opens by itself',
      'Everybody sees the username you typed, so do not use your real name. You do not know the people in there, so there are no voices',
      'Somebody is annoying? Open the menu, go to Friends and press Hide them',
      'You can still make your own server for your friends. There you decide who comes in, and voices work'
    ]],
    ['1 January 2027', 'See how many people are online', [
      'The title screen shows how many people have the game open right now, also the ones who play alone. It is only a number, nobody sees your name',
      'The list of servers shows it too. If nobody has a server open but people are online, make one and they can come to you'
    ]],
    ['31 December 2026', 'No more crashes after a while', [
      'The game kept the body of everybody who ever walked past you, a few megabytes each. After a while that was too much for some browsers. Now they are thrown away when they are gone',
      'A slow computer starts with a simpler picture, and gets a simpler one still if it has a hard time. You can change it in the settings',
      'If the graphics card stops, the game says so and starts again, instead of staying black',
      'The sky does not pull you up any more when you glide off a very tall tower. It asks first: press E to go up to the sky city'
    ]],
    ['31 December 2026', 'Your base is easy to find, and a way out', [
      'Stand still on a roof and it asks you: build your base here? It also says if the roof is small or big',
      'Or press Build your base in the menu under Play. It finds you a good roof, and you start building right away',
      'Is your roof too small? The builder tells you and shows you bigger ones. When you move you get everything back that you spent',
      'Your base has a green house on both maps',
      'Exit game is at the bottom of the menu. It takes you to the title, and the next start takes a moment instead of half a minute'
    ]],
    ['31 December 2026', 'Joining a friend works in every game', [
      'If you played against bots while your server was open, it said Full to everybody and turned them away. Bots do not take anybody\'s place any more',
      'When somebody wants to come in, you see it at the side of the screen whatever you are doing. Y lets them in, N does not'
    ]],
    ['31 December 2026', 'Multiplayer gets through', [
      'Strict wifi, school or phone data kept some people apart. If two of you cannot connect directly, the game now takes a way round. Everybody has to load the game again for that',
      'Voices still need a direct connection, and the game tells you if they cannot hear you'
    ]],
    ['31 December 2026', 'The story is closed for now', [
      'It is not finished yet, so you cannot start it at the moment. Everything else is open, and what you have found out in it is kept'
    ]],
    ['31 December 2026', 'Less white, more colour', [
      'The sun does not bleach the city any more. Streets are dark, pavements are warm stone, and walls keep their colour in the sun',
      'Bright things glow in their own colour now: flowers, signs, lamps and the light in the elevators',
      'The river and the sea are blue and green, and the cherry trees are really pink'
    ]],
    ['31 December 2026', 'A new title screen', [
      'One camera that never moves and a whole day in a few seconds: sunset, night, sunrise, and back again',
      'The word stands in the city itself, big and made of glass, with towers in front of it. Cars, people and you go by'
    ]],
    ['31 December 2026', 'You can see the way up now', [
      'The elevators to the sky city are three giant vines now, wound around each other, with big leaves and red flowers on them. They go all the way up and come out in the other city',
      'A column of light stands in the middle, leaves fly up through it, and there is a glowing ring on the ground where you step in',
      'There are eleven of them instead of seven, next to the street and not on it any more. Each one has a pink arrow on both maps, and the nearest one has a sign over it'
    ]],
    ['31 December 2026', 'No more garden raids', [
      'Gangs do not come for your garden any more, not at night and not from the menu. What you grow stays where it is',
      'The seed spitter, the grabber bush and the thorn wall are still there to plant. They go for anybody who follows you home for a fight'
    ]],
    ['31 December 2026', 'The leaves ask first', [
      'The columns of leaves that go up to the sky city do not take you along any more just because you walk into one',
      'Stand in the leaves and press E if you want to go up. Up there it is the same way back down'
    ]],
    ['31 December 2026', 'A lot faster', [
      'It looks exactly the same, but the game draws less than half as much for every picture. What stands behind a house or behind your back is left alone now',
      'Fewer hiccups: new cars, people and chests arrive one at a time instead of all at once',
      'Shadows and puddles cost a lot less too',
      'Hide and seek: nobody starts inside a wall any more'
    ]],
    ['31 December 2026', 'Hide and seek: C works', [
      'Pressing C made you crouch instead of turning you into the thing next to you. Now it does what it says',
      'Bursting out throws you a good bit further'
    ]],
    ['31 December 2026', 'Hide and seek, all new', [
      'Somebody has put his furniture out on the street, and you are one of the chairs. Press C next to a thing and you turn into it: a sofa, a fridge, a piano, an arcade machine',
      'A real border: a hedge grows around the block and nobody gets out. It is 50 metres across instead of 150, in seven places in the city',
      'Creep along when nobody looks, whistle for points, or burst out and run when it gets too close. You can hear your own heart when they come near',
      'When you look: hit the thing in the yellow ring. A wrong one breaks and costs four seconds. Every twelve seconds everybody who hides gets the hiccups, so keep your eyes open',
      'Everybody gets a turn at looking. It works with friends and also alone, against three bots who are quite good at being a lamp'
    ]],
    ['31 December 2026', 'New gear for your vine', [
      'All the old gear from when you hung on a vine is gone, and you got the points back. There are twelve pieces, and each one does something for the way you move and fight now',
      'Vine: ride longer, ride faster, or race up walls. Plants: leaves that grow back sooner, thorns that hurt whoever you hold, seeds that split into three',
      'Boots: a dash in the air, a leaf that throws you nearly twice as high, or soft landings. Core, on X: bark skin, a root that catapults you, or a flower that heals you',
      'What you wear on X and on your boots is in the list of moves now, with a bar that shows when it is ready again',
      'The first challenge works again: ride five vines in a row without touching the ground'
    ]],
    ['31 December 2026', 'Eight new party games', [
      'Paint the floor: every tile you walk on turns your colour. Colour call: run to the colour that is called, the rest falls',
      'Rolling fruit: giant oranges, melons and pumpkins. Mind the gap: hedges with a hole in them push you off',
      'Push off: the island gets smaller while you punch each other. Keep the crown: hold it, and run',
      'Sky run: jump from stone to stone to the flag. Glass bridge: one pane in every row holds',
      'That makes 14. A party picks the ones you have not played for a while, and there is a long party with ten in a row'
    ]],
    ['31 December 2026', 'Build a house on your roof', [
      'Your garden has a real builder now: walls, windows, doors, stairs, floors and roofs, up to six floors high. Look at a place and click',
      '51 new things in three pages more: sofas, a kitchen, a fireplace, neon signs, a pool, a hot tub, a jukebox, an arcade machine you can play',
      'They do things. The trampoline throws you, the launch pad throws you further, and you can climb into the cannon and fire yourself across the city',
      'No time to build? Ready made has a log cabin, a glass loft, a party deck and a pool garden. One click each, and you can change everything afterwards',
      'A coin tree grows a coin every five minutes, also while you are away',
      'Things cost coins, plants still cost seeds, and taking something away gives you all of it back. You get 250 coins to start with'
    ]],
    ['31 December 2026', '50 new chains, and real chests', [
      '84 chains in all, each with its own pendant: a skull with ruby eyes, a pocket planet, a cassette, a dragon claw round a fire stone',
      'Real gold, silver, enamel and cut stones, and thick curb chains, leather cords, beads and rows of stones to hang them on. You see them round your neck too',
      'New abilities: call a comet, send a wave, open a hole that pulls everybody in, breathe fire, freeze people, or let fireflies fight for you',
      'You can wear four at once when you own 25',
      'Chests are made of boards and iron now, with coins under the lid. There is a fourth kind that the roots got hold of. It is rare, and it holds two boxes',
      'Chain boxes open in front of you: a leather case, a lid that flies up, and the chain comes out of it'
    ]],
    ['30 December 2026', 'No more beasts', [
      'The falcon, wolves, bulls, sailfish and the bite are gone. You have your fists, your vines and your plants',
      'The Wolf Fang chain is a Long Thorn now: your plants hit harder. If you had one, you still have it'
    ]],
    ['30 December 2026', 'Comic dots', [
      'Fine printed dots in the shade, on bright walls and low in the sky, and colours that pop. The city itself is as real as before',
      'More of it, less of it or none: Settings, Picture, Comic dots'
    ]],
    ['30 December 2026', 'Controllers, and racing yourself', [
      'Plug in a controller and press a button: it works everywhere, it rumbles, and the hints on the screen change to its buttons. The list is in Settings, Keys',
      'Race on your own and your best run goes next to you',
      'Every shop shows what it sells: bread at the bakery, bicycles at the bicycle shop',
      'Thin lines and leaves hold still instead of flickering, days are brighter and sunsets cleaner'
    ]],
    ['30 December 2026', 'A cleaner pause screen', [
      'Six big words with the city behind them, instead of a list of fifteen. Everything is still there, one step further in',
      'Arrow keys and Enter work now. Esc goes back, Tab goes straight to the game'
    ]],
    ['30 December 2026', 'The fun update, part 3', [
      'Party: five short games on a stage in the sky, with points and a winner. Falling floor, Hot seed, Coin rain, Sunflower stop, Sweepers and King of the leaf',
      'Brawl: fight your friends with everything you can do. Three minutes, most knockouts wins, chains switched off so that it is fair',
      'Friends can hit you out in the city too, but only if you both switch it on in Friends',
      'Nobody online? Three bots play along in the party, the brawl, tag and hide and seek',
      'The game starts sooner: the city is already being built while you look at the title, and only the pictures that are needed get made',
      'Fewer sudden stops: people and things you have not met before are ready before they turn up'
    ]],
    ['30 December 2026', 'The fun update, part 2', [
      'Every building has a door now, all 1,713 of them, and you can go in. Every tenth one you look into is worth a chain box',
      'Arcades with three games to play, gyms with a bag to hit, music rooms with a piano, drums and guitars, clubs where you can dance',
      'Galleries that show the best chains you own, greenhouses that give you seeds, and tower lobbies with lifts to the roof and to flats',
      'At home with people: somebody says hello, the television works, and there is food in the fridge',
      'Look in drawers, crates and behind televisions: sometimes there is something in there'
    ]],
    ['30 December 2026', 'The fun update, part 1', [
      'Seven villains, each with a place, a face and a way to fight of their own. The ground shows where they will hit',
      'The bounty page: go after a villain, or do three small jobs a day. Beat one again and there is more of him, and more in it for you',
      'Chains: 34 to collect, in five rarities. Wear up to three, and each one changes what you can do. Every villain has one that only comes from them',
      'Chain boxes: two to start with, more for coins. The chances are written on the page',
      'Coins fall out of everybody you beat, and lie in chests on roofs and in streets',
      'A field in the park: plant seeds, come back later, sell what grew. Nothing dies while you are away',
      'Fixed: P opens photo mode again. The old pose and the letters that floated round it are gone'
    ]],
    ['29 December 2026', 'Moves, mouse and building', [
      'A list of your moves in the bottom right corner, with the key for each one',
      'Left click is a punch now. The number keys use the plants at once: 1 tree, 2 bridge, 3 roots, 4 hedge, 5 seeds',
      'Mouse lock: press L, or click the button in the corner, to keep the mouse in the middle or to let it go',
      'A grid to build on in your garden. G switches it on and off, and left click puts things down',
      'R only turns what you are building. The vine is on right click',
      'You see all of yourself in cars and buses, and your friends in theirs',
      'Fixed: clicks did nothing in browsers that do not let a page lock the mouse'
    ]],
    ['29 December 2026', 'Raids, tag and the old tree', [
      'Garden raids: gangs try to wreck your roof garden, and plants that fight back',
      'The old tree in the park, a huge boss for one to four people',
      'Tag with friends, storm nights, and outfits you buy with seeds',
      'Hold jump in the air to glide on a leaf'
    ]],
    ['28 December 2026', 'Playing together', [
      'Multiplayer for up to four people, with shared vines and enemies and voice chat',
      'A list of live servers: knock, and somebody lets you in',
      'Vine races, hide and seek, and a garden of your own on a roof',
      'Vines wear out. The green ring shows how much is left',
      'The game goes on while another tab is in front'
    ]],
    ['27 December 2026', 'A new story and a new picture', [
      'The story is new: there is one day that nobody remembers',
      'Real bark, natural leaves, distance haze, better skin and hair, cleaner cars'
    ]]
  ],
  get id() { return this.L[0][0] + this.L[0][1]; },
  list() { return this.L.map(([d, t, I], n) => h('section', { class: 'nw' + (n ? '' : ' a') }, h('time', {}, d), h('h3', {}, t), h('ul', {}, ...I.map(x => h('li', {}, x))))); },
  seen() { if (SLP.d.news !== this.id) { SLP.d.news = this.id; SLP.save(); } },
  /* on the title screen */
  show() { const T = $('#slt'); if (!T || this.w) return; this.seen(); if (this.b) this.b.classList.remove('dot'); const x = h('button', { class: 'go' }, 'Close'), w = this.w = h('div', { id: 'phnw' }, h('div', { class: 'bx' }, h('h2', {}, 'What is new'), h('div', { class: 'sc' }, ...this.list()), x)), off = () => { if (this.w) { this.w.remove(); this.w = null; removeEventListener('keydown', k, true); } }, k = e => { if (e.code === 'Escape') { e.stopPropagation(); off(); } }; x.onclick = off; w.addEventListener('click', e => { if (e.target === w) off(); }); addEventListener('keydown', k, true); T.append(w); x.focus(); }
};
{
  const N = PHNews, T = Object.getOwnPropertyDescriptor(SLMenu, 'T'); Object.defineProperty(SLMenu, 'T', { configurable: true, get() { const L = T.get.call(this).slice(); if (!L.includes('Updates')) L.push('Updates'); return L; } });
  SLMenu.pUpdates = function (pg) { N.seen(); pg.append(h('h2', {}, 'Updates'), h('p', { class: 'ld' }, 'What is new in the game, newest first.'), ...N.list()); };
  const bt = $('#slt .bt'); if (bt) { const b = N.b = h('button', { class: 'go fr nwb' + (SLP.d.news === N.id ? '' : ' dot') }, "What's new"); b.onclick = () => N.show(); const inp = bt.querySelector('input'); bt.insertBefore(b, inp); }
  $('#slStyle').textContent += '.nw{padding:16px 0 14px;border-top:1px solid #ffffff1f;max-width:640px}.nw.a{border-top:0;padding-top:4px}.nw time{font:600 13px var(--ui);color:#ffffff9c}.nw h3{margin:3px 0 8px;font:700 19px/1.25 var(--ui);color:#fff}.nw.a h3{color:#b9e07a}.nw ul{margin:0;padding:0 0 0 18px}.nw li{margin:0 0 6px;font:500 15px/1.45 var(--ui);color:#e8ebef}#slt .nwb{position:relative;padding:0 22px}#slt .nwb.dot::after{content:"";position:absolute;right:9px;top:9px;width:8px;height:8px;border-radius:50%;background:#b9e07a}#phnw{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:#070a10a6;padding:18px}#phnw .bx{display:flex;flex-direction:column;gap:12px;box-sizing:border-box;width:min(680px,100%);max-height:min(640px,calc(100vh - 36px));padding:24px 26px 20px;border-radius:18px;background:#12171d;text-align:left}#phnw h2{margin:0;font:700 26px var(--ui);color:#fff}#phnw .sc{overflow:auto;flex:1;min-height:0;padding-right:8px}#phnw .go{align-self:flex-start}';
}
