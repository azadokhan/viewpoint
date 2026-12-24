# VIEWPOINT: the story, one page

**What it is about.** A camera in this city shows what Halo wants. You were there. So: who do people believe, a picture or somebody they know?
**What went wrong before.** People told you where to go. Now something has already happened when a chapter starts, you see or hear why to move, and they talk while you run.
**The picture answers back.** After what you do, the screens over the street show Halo's version of it, with other people's names on it.

| # | Question | How it opens | The turn | Won / lost |
|---|---|---|---|---|
| 1 Falling | Who wants a box that badly? | A white jacket takes the parcel off your table and jumps | You save Bo's shop, look up, and the screen shows YOU breaking her window | A lens / your good name |
| 2 The Lens | Can I prove it was not me? | Argent is at the loft asking Mags about you, Pip is fitting a lens behind the water tank | The relay you open shows home as an empty roof. The lens shows six men on it, and Pip going over the edge | A mask / the loft is not safe |
| 3 Word of Mouth | Does anybody believe me? | Someone is screaming on a roof the screens call empty | The witness who lies about you is Halo's best runner, and she wants you to see her do it | Vesper listens / Halo now hunts the mask |
| 4 What Vesper Saw | Did Teo walk off that pier? | Vesper plays you the video she has watched four hundred times | He was carried away from the water, and the note that called him there has Vesper's own stamp on it | Teo may be alive / what you do about the stamp |
| 5 The Archive | Where is Teo? | Fog, a search light, and you are already under it | He is alive, and he is the one who makes the fakes. He has been signing every one with four corners and a dot | Proof / it was his hand that ruined your name |
| 6 The Quiet | Who are you if every picture says you never lived? | Mid-sentence, the city goes out | The new past has no Loft 9 in it, so Mags walks to the last relay herself, with a broom | The lights / Vesper has gone up alone |
| 7 The Spire | What do people do with the truth? | Vesper is falling past the thirtieth floor | Voss does not threaten you, he offers you your name back. Then all of it is in your hands, everybody's private life included | The truth / nobody gets to own it again |

**Choices that come back** (`SoStory.pick`)
- `thief` (ch 1) the cutter you catch: `go` let him run, `coat` keep his jacket. Ch 5: he leaves a gate open and two men fewer, or the jacket walks you past the first two.
- `stamp` (ch 4) the stamp on the note: `told` or `kept`. Ch 5: she thanks you or finds it herself. Ch 6: she clears half a relay for you, or does not answer. Ch 7: what she says as you catch her, and to Teo.
- `end` (ch 7) what goes on the screens: `fakes` only the pictures that were changed, then wipe the rest, or `all` of it. Changes the last lines and the last card.

**People and what they want.** Mags: everybody home by dark. Pip: a mother who writes back. Bo: an apology and a new window. Vesper: to stop watching a video. Argent: no loose ends.
Voss: quiet. Teo: for somebody to notice. You: your name.

**Rules for changing it.** Steps live in `S.chapters` in js/vp_story.js; staging helpers (`scene`, `scr`, `if`, texts as functions) are in js/ph_story.js.
Every line under 110 letters. An objective is a thought, never an errand. No more than two plain `go` / `talk` steps in a row. `node` check: see the end of this file.
