# Wasteland Explorer — progress notes

## v0.1 — Nov 27 2026 (first playable)
Done
- Realistic boy hero (Innerscene/MakeHuman CC0 "Eli"), procedurally rigged + walk cycle; 3rd-person follow cam with camera collision.
- 8 swappable suits (D, C, B, A + plague doctor, WWI, Cold War, Chernobyl) built as fitted shells over the body + rigid gear (masks, helmet, tank).
- Wasteland: tan wind-swayed grass, cracked dry ground, overcast HDRI sky, tilted broken concrete ruins, rusty trefoil signs,
  chain-link ring fences, gates with striped arms, camp (suit tent, medic tent, command tent, soup table), fog/gloom deepens toward reactor.
- Suit level gates zones C/B/A; Level A crew warns by voice + picture bubble; gate opens with the right suit.
- 5 slow kid-safe infected; gentle infection warning + medic tent cure.
- Picture map (real aerial render) with tap-to-travel (stops at a gate if your suit isn't good enough).
- Geiger Hunt mini-game (3 rounds, click rate + needle + LEDs, dig, crate reveal, stars, hint if stuck, voice "dig").
- Placeholders with voice: Bunker Buttons, Firefly Meadow, Cure Soup, Radio Tower Echo.
- 39 narrated lines (ElevenLabs George + Chris), Web Speech optional, single-file build, headless tests (tools/func.mjs all PASS).

Known issues / next
- Glove/boot cuffs a bit chunky; suits are shells so very fast turning can show slight clipping at elbows.
- Infected walk is a simple shamble (no dedicated animation clips).
- Mobile perf: ~170k–440k triangles/frame, 60–300 draw calls; adaptive resolution on phones. Not yet tested on a real iPhone.
- Map pins near camp overlap a little.
- Next: build the 4 placeholder games, more areas (js/areas), save progress/stars display.

Published Nov 27 2026 ~11:45 AM CST: https://lzdkign.github.io/wasteland-game/ (repo lzdkign/wasteland-game, Pages from main /). Live func test: all PASS.

## v0.2 — Nov 27 2026 (scavenger hunt)
- New mode js/modes/hunt.js (+ js/modes/index.js registration; main.js runs MODES each frame).
- Start: orange magnifier HUD button, magnifier button on the picture map, or the sign at camp. Picture checklist bar (top), hunt list overlay (hint + restart).
- 7 items: teddy, flashlight, toy truck (safe area), canteen + radio battery (yellow C), gas mask filter (orange B), toy robot (red A).
- Hints (light bulb, also voice "hint"): 1 vague + glow, 2 specific + Geiger-style beeps, 3 ground arrow that routes via suit tent/gates + beam + map pin. Hint names the suit when the item is deeper than your suit allows. Short caption chip with item picture.
- Auto hints: >75 s without a find, idle >25 s, or wandering 35 m farther than your closest approach; 50 s+ cooldown that grows each time.
- Progress in localStorage (wasteland.v1 .hunt); resume line on return; restart from hunt list. Win = celebration + star.
- 34 new George lines (tools/tts.py). Tests: tools/hunt.mjs (20 checks, all PASS), tools/func.mjs (all PASS; geiger wait raised to 7.5 s for slow headless).
- Known: item models are simple procedural toys; hint arrow points straight (can lead into a building corner); portrait layout only lightly considered.

## v0.3 — separate areas + changing closets (Nov 27, 2026)
- World restructured: no more nested rings. Open land around camp = Level D. Three separate round fenced compounds side by side:
  C yellow (centre -64,22 r31, gate -64,53), B orange (0,-2 r31, gate 0,29), A red (64,22 r30, gate 64,52; old reactor + chimney moved here).
  Each area has its own ground tint, ruins that get more broken C -> A, and deeper fog/gloom inside.
- Roads: camp -> each gate (ROADS polylines in world.js, roadDist() used for flattening, grass and sign/prop placement).
- Changing closet in front of every gate (build.js changingCloset): walk-in metal locker booth, open doors, rail with 3 hanging
  coveralls (that area's suit in the middle, lit), boots, bench, colour band + letter + hanger sign. Walking inside with a weaker suit
  -> fade + zip sound + wear that suit + narration (closet_C/B/A); already safe -> closet_ok. Closets also count as wardrobes.
- Crew warnings kept at each gate (lines now point to the closet). Collision: fences per area, crossing only through an open gate.
- Picture map: each area drawn as a coloured disc with its letter; tap-able hanger pins for each closet; smaller pins.
  Map travel into an area without the right suit stops you outside that area's gate.
- Hunt items re-placed: teddy, flashlight, truck (open land), canteen + battery (C), filter (B), robot (A). Arrow waypoints:
  leave your current area by its gate -> closet of the item's area if your suit is too weak -> in through its gate -> item.
- Firefly Meadow moved to (-80,80); suit crate moved to (-8,78). New/changed lines voiced (George; crew = Chris).
- Tests: func.mjs adds closed-gate block, closets change+narrate, closet keeps better suit; hunt.mjs waypoints updated. All pass.
- v0.3 published (commit dbdf957), live at https://lzdkign.github.io/wasteland-game/ ; screenshots in /workspace/wasteland-game-shots/.

## v0.4 — enterable buildings, points, indoor crew, labs, the Dark Grass (Nov 27, 2026)
- All 17 ruins enterable (build.js ruin(): guaranteed doorway + dark door plane; door sprite; trigger in front of it).
  Interiors (interior.js) built on demand at x = 2000 + i*60 ("realm"), outdoor scene hidden while inside (main.js ctx.setOutdoors),
  colliders added only while inside. 2-3 rooms off a front corridor; walls block the camera. Meshes merged per material.
- 8 rusted labs (benches, flasks, jars on racks, microscope, fume hood / machine with blinking lamp, flickering tubes and screens,
  cables, puddles, trefoil signs); others are offices/storage (lockers, desks, crates, barrels, rubble, light shafts).
- Points (modes/score.js): star counter HUD, +N fly-in, narrated pickups (2 variants each), milestones 100/250/500/1000, saved.
  Collectibles (pickups.js): gas mask 10, oxygen tank 15, Soviet GP-5 25 — 56 in buildings (17 GP-5s).
- Indoor Level A crew (one shared Crew, voice Chris) in 7 buildings blocks the back-room doorway in any suit below A, raises a hand,
  "You can't be in here unless you're wearing Level A", bubble shows the Level A suit; in Level A he steps aside ("crew_in_ok").
- The Dark Grass (modes/deep.js): arch at TRAIL (84,86) -> own realm at x ~ -6000, endless path streamed in 60 m chunks,
  fog/light darken with distance, lanterns, fireflies, glowing mushrooms, soft owls/twinkles, depth meter, house button,
  walk-back exit; 8 named treasures then one every 700 m. Map pin (moon).
- Fixes: road junction flicker (per-road polygon offset); camp map pins spread out (display offsets mx/mz).
- Tests: tools/explore.mjs (16 checks) + func.mjs + hunt.mjs all pass.

## DONE in v0.4 (was t22u)
1. Every building enterable with explorable interiors. 2. Score HUD + narrated point pickups (gas masks, oxygen tanks, Soviet GP-5 masks inside buildings).
3. Level A crew inside buildings: "You can't be in here unless you're wearing Level A", block rooms otherwise. 4. Some buildings = rusted abandoned labs
(benches, broken equipment, flickering lights, kid-safe creepy). 5. Very deep dark-grass path that keeps going, darker/eerier, rewards deep in.
Keep iPhone perf (LOD/fog/streaming).

## v0.5 — Bunker Buttons mini-game (Nov 27, 2026)
- js/games/bunker.js replaces the "coming soon" bunker (camp area, (-48,-28)). Concrete bunker with a rusty sliding door and a
  real 4-button panel beside it (red star / blue ring / yellow triangle / green heart, red-green lamp), concept bf34.
- Walk up -> George: "This is the old bunker! Its door is locked with a button panel..." + play button.
- Play opens a big touch panel overlay (grimy steel plate, bolts, speaker grille with sound waves while it plays, 5 progress lamps,
  red bulb = watch, green bulb = your turn). Simon-style: buttons light up with their own note (G-B-D-high G), the child repeats.
  Rounds of 2, 3, 4, 4, 5 presses. No reading needed; every step is voiced (intro, your turn, good job x3, oops, hint, win, bye).
- Kid-safe: a wrong press never ends the game — gentle "Oops! Watch again" and the same pattern replays (slower after 2 misses);
  12 s idle -> hint + replay. Pointerdown buttons, ~90 px+ on an iPhone landscape, panel sized to clear the top bar.
- Points into the star counter: +5 per round (first time), +25 for opening the door (first time) = 50; +10 per later win.
- Win: celebration, door slides open with warm light inside (closes again after ~25 s). Walking away or the X button stops it.
- Tests: tools/bunker.mjs (11 checks, real taps incl. a wrong press, all 5 rounds, points, door, replay + exit) + func/hunt/explore pass.

## v0.6 — Firefly Meadow mini-game (Nov 27, 2026)
- js/games/firefly.js replaces the "coming soon" meadow in the far west (-80,80). Concept a79d: rusty yellow radiation signs
  (4, canvas trefoil + rust), a glass jar on a rock, a butterfly net leaning on it, fireflies drifting over the tall dry grass.
- Walk up -> George: "This is Firefly Meadow! When the sun goes down, the fireflies come out to play..." + play button.
- Play: the light fades to dusk (sun/sky/grass dim, warm fog, crickets), the explorer holds the net, 9 glowing fireflies blink
  and wander around him. Catch one by tapping its glow on screen (forgiving ~72 px+ radius) or by walking close and tapping
  the big net button. Each catch: net swing + swish, the light flies into the jar picture (top right, 10 dots + number),
  rising chime, George counts out loud ("One!" ... "Five! Your jar is half full!" ... "Nine! Just one more!").
- Forgiving: no fail state, no timer. 3 missed taps -> "Almost! Tap right on a glowing light." and a firefly floats right in
  front of you with a pulsing ring; 11 s without a catch -> "Here comes a firefly!" hint, same helper.
- Stars: +2 per firefly (first time) + 20 for a full jar (first time) = 40; +5 per later full jar.
- Win (10): celebration, George's win line, the jar lid opens and the fireflies spiral up and fly free (kid-safe ending),
  daylight returns. X button or walking 30 m away stops it ("Bye bye, fireflies!").
- Engine: Narrator.busy() now false when a clip failed to load (so a missing clip can't stall a queue).
- Tests: tools/firefly.mjs (13 checks, real taps on fireflies, misses, net button, idle hint, win, stars, release, exit).
- PENDING before publish: George's 18 new/changed clips (ff_*, game_firefly) need `python3 tools/tts.py` — ELEVENLABS_API_KEY
  was lost when the box restarted. Then rebuild single, commit audio, push.

## v0.7 — danger system, ranks, puppy rescue, day/night (Nov 28, 2026)
Shared systems from t25u, published with Firefly Meadow (v0.6) included. ElevenLabs key is still missing: new lines
use captions + sound effects and fail silently if the clip isn't there. Existing George/Chris recordings are unchanged.

- Danger (js/modes/danger.js): radiation storms (siren, green sky/fog, warning) and zombie chases (alarm, a warning first,
  existing infected plus two more move faster). In both, glowing beacons, a ground arrow and a picture HUD point to nearby
  hiding spots (camp tents, building doors, closets, and tin sheds placed so one is always a short walk away; a pop-up hut
  is spawned if not). Generous timer (~7 s warning + 22 s). Reaching a glow hides you (+5, praise). Missing it is kid-safe:
  fade, wake up at the medic tent, no star loss. Auto events wait 5 minutes so tests aren't surprised; tests can start one
  with window.__game.danger.start('storm'|'chase').
- Loot inside buildings respawns after ~2.5 minutes (new id, points again).
- Ranks (js/modes/ranks.js): Rookie, Scout (40 pts), Ranger (120 pts + 1 mission), Hazmat Chief (250 pts + 2 missions).
  Missions = hunt, puppy, bunker, firefly, geiger. Picture badge on the HUD under the stars and a patch on the suit.
- Puppy rescue (js/modes/puppy.js): a lost brown puppy with a red collar in the open land west of camp (-36, 70). Barking,
  a glowing beacon, a ground arrow, a paw HUD and a paw pin on the map. It follows the explorer to a new vet tent at camp
  (safe area, next to the medic, pink paw sign). +25 and a star the first time.
- Day/night (js/modes/daynight.js): ~8 min cycle. Night stays clearly visible (moonlight, ambient fill, soft vignette).
  Big picture flashlight button (left of the joystick area) adds a cone of light in front of the explorer.
- Narrator: a missing clip keeps the caption up for a spoken-length beat, then continues the queue (no stall).
- Tests: tools/t25.mjs (17 checks: night, flashlight, storm hide, medic wake, chase, puppy, ranks, loot respawn, captions).

### Voice (recorded Nov 28, 2026)
All Firefly v0.6 and v0.7 lines are now recorded with George (ElevenLabs). Captions still show; clips no longer 404.

## v0.8 — Feel-Better Soup mini-game (Nov 28, 2026)
- js/games/soup.js replaces the "coming soon" medic-tent game at (-15.5, 87.5). Concept 05b5: a Level A medic stirring an enamel pot
  on a blue-flame camp stove, baskets of vegetables on a wooden table, a tired (kid-safe) patient on a cot in the tent.
- Walk up -> George: "This is the medic tent! The medic is cooking a get-well soup..." + play button.
- Play opens a big picture panel (wood table, need-picture the medic is asking for, 2×3 carrot / tomato / cabbage / onion / potato /
  leafy greens, 5 progress lamps). No reading needed: the medic (Chris) names the vegetable and its color; the child taps the
  matching picture; it splashes into the pot (+5). After 5 vegetables, a big spoon button: stir the pot, the patient sits up
  with a heart, celebration. Every step is voiced (intro, again, need, turn, good, oops, hint, stir, win, bye).
- Kid-safe and forgiving: a wrong tap never ends the game — "Not that one. Look at the picture..." and the same vegetable is
  asked again, with the correct picture highlighted after 12 s idle. Pointerdown buttons, large on iPhone landscape; panel padded
  so the X button stays tappable.
- Stars: +5 per vegetable (first time) + 20 for finishing the soup (first time) = 45; +5 per later win. First win counts as the
  `soup` rank mission (with hunt, puppy, bunker, firefly, geiger).
- Voice: new/changed soup lines recorded with George (narrator) and Chris (medic need-lines). Firefly v0.6 + v0.7 clips were
  recorded earlier the same morning and verified live (37/37 HTTP 200, no 404s).
- Tests: tools/soup.mjs (approach, wrong tap, 5 matches, stir, 45 points, mission, replay + exit).

### Chase trigger (t28u, ships with v0.8)
Zombie chases no longer share the storm timer. Walking within ~12 m of a zombie starts a short
warning (growl + George's "too close" line + glowing hide spots), then the chase as before.
Hiding or waking at the medic starts a ~40 s cooldown so a chase cannot re-trigger instantly.
Radiation storms stay on the timer and never alternate with chases. `chase_warn` was re-recorded.

## v0.9 — Radio Tower Echo mini-game (Nov 28, 2026)
- js/games/radio.js replaces the "coming soon" tower game at (36, -30), in the open safe land south of camp.
  Concept 754b: a rusted lattice tower, a vintage radio on a crate, golden animal pictures (cow, owl, dog, frog).
  (Concept b329 is a soup/medic scene and was not used as the Radio reference.)
- Walk up -> George: "This is the old radio tower! Animals are talking on the radio..." + play button.
- Play opens a rusty radio panel: a listen button (speaker + sound waves), a knob with higher/lower arrows,
  five station lights, and a 2×2 of animal pictures. No reading needed.
- Tune: the radio starts off-station (static + a faint animal). Each arrow tap turns the knob one step. When
  the needle lands on the right station the sound comes through clearly and George says "You found it!"
  The animal pictures then light up for tapping.
- Kid-safe and forgiving: a wrong animal never ends the game — "Listen again, and tap the matching picture."
  Tapping an animal before the radio is tuned just reminds you to turn the knob (the correct arrow flashes).
  12 s idle -> hint, the correct arrow or animal glows, and the sound plays again. Pointerdown buttons, large
  on iPhone landscape; panel padded so the X button stays tappable.
- Stars: +5 per animal (first time) + 25 for finishing (first time) = 50; +10 per later win. First win counts
  as the `radio` rank mission (with hunt, puppy, bunker, firefly, geiger, soup).
- Voice: new/changed radio lines recorded with George. Animal calls and radio static are synthesized SFX.
- Tests: tools/radio.mjs (approach, wrong-way tune, lock in, wrong animal, 5 matches, 50 points, mission, replay + exit).

## v0.10 — Batch A: chase, storms, talk, guidance trail, play-button fix (Nov 28, 2026)
Shipped on this increment (quick-fix batch, published so Q can play sooner):

- Play buttons (t37u, high priority): tapping Play now reliably starts Geiger, Bunker, Firefly, Soup,
  Radio, and the Hunt board, including after exit/re-enter and after a storm or chase. Root cause:
  `UI.setAction` rewrote the button's `innerHTML` every frame while the explorer stood in the offer
  radius, which cancelled in-flight iOS touches so the click often never fired; the button also used
  `onclick` only. Fix: `bindPress` (pointerup + debounced click), rewrite the picture only when the
  icon/color actually changes, `#action` z-index 20 with pointer-events only when `.on`, `play()`
  unlocks audio and clears the button before `start()`, and the hunt board offers a magnifier action.
  Tests: `tools/play.mjs`.
- Chase (t29u, tuned by t39u): trigger is ~10 feet (3 m), not ~12 m. A tense kid-safe looping chase
  music starts with the warning. Zombies pursue immediately at 88% of run speed (hero max 3.2 m/s →
  2.82), with a short 98% burst (~1.2 s) at the start. A 3 s grace at the beginning; after that they
  can catch you even during the remaining warning. Running straight to a highlighted hide reliably
  wins; standing still or wandering lets them catch up. Chase ends at a hide/building/closet
  (succeed), at camp/safe land (all-clear + `chase_safe`), a reset, or a catch: infection + voiced
  `chase_down`, fade, wake at the medic tent still infected (the medic then cures). Music fades on
  any end. 40 s cooldown. Never starts already in a safe zone. Tests in `tools/t25.mjs`.
- Storms (t34u): siren continues until a safe house, but if you don't make it in 30 seconds you wake
  at the medic (visible countdown ring, kid-safe fade, no star loss). Storms auto-trigger about every
  3–4 minutes (`FIRST_AUTO` 210 s, then `STORM_GAP` 200 + up to 40). Never during a mini-game, hunt
  hint, closet change, or other modal.
- Tap-to-talk (t31u): tapping any person (gate crews, indoor Level A guards, medic, vet, other
  friendly NPCs — not the infected) plays 3–5 rotating kid-friendly in-character lines (Chris), with
  a caption and a speech bubble / wave, and generous iPhone hit targets. A vet NPC now stands at the
  vet tent. Tests: `tools/talk.mjs`.
- Level A suit (t32u): the boy's Level A suit now matches the guards/crew (fully encapsulating, large
  clear face shield, SCBA tank bulge, taped gloves/boots, wrinkles/seams, realistic sheen), scaled
  to Eli, no clipping.
- Puppy mission (t38u): a tall glowing sky beam and floating paw balloon mark the puppy (and the vet
  tent once you're carrying it), visible from far away. An X on the puppy HUD cancels the mission
  (the puppy returns to its spot; walk up or tap it to start again).
- Guidance (t43u): the old ground arrow pointed the wrong way because the mesh tip sat on local -Z
  after `rotateX(-PI/2)`, while `rotation.y = atan2(dx, dz)` aims local -Z at *minus* the target
  (Three.js `lookAt` aims +Z). Replaced for hunt, puppy, danger hides, and suit-need closets with a
  glowing breadcrumb sparkle trail on the ground (routes through gates/doors and closets when
  needed), flowing toward the destination, a tall light beam over the target, and a screen-edge HUD
  pointer computed from the projected target so it always matches. Tests: `tools/guide.mjs` (trail
  and pointer vs the true target vector from several camera angles).
- Voice: re-recorded `chase_warn` / `chase_safe` / `chase_down`; new talk lines (`talk_C*`, `talk_B*`,
  `talk_A*`, `talk_med*`, `talk_vet*`, `talk_in*`) and `pup_cancel` (George / Chris, ElevenLabs).
- Screenshots: `/workspace/wasteland-game-shots/v10-chase-trail.png`, `v10-chase-medic.png`,
  `v10-levelA-guard.png`, `v10-puppy-guide.png`.

## v0.11 — Batch B: storm timing, loot fix, bunker home, Geiger tool, word signs (Nov 28, 2026)
Two misses from Batch A, then the queued bunker / Geiger / words work.

- Storm frequency (t42u): auto storms now come every 60–120 seconds when you're not in a mini-game
  or modal (`STORM_GAP` 60 + up to 60), and the first one arrives in about 60–90 seconds
  (`FIRST_AUTO` 60 + up to 30), not every 3–4 minutes. The 30-second hide timer is unchanged.
- Collectible pickup (t30u): some respawned items were visible but could not be picked up. Root
  cause: pickup only succeeded if `points.add(id)` returned true, and `add()` refuses an id already
  in the persisted `save.pts.got` set. After a reload (or a rebuild of an interior) the meshes came
  back with the original ids, so they glowed but walking over them did nothing. Fix: every item is
  born with a `baseId`, and whenever an item is (or becomes) visible, `freshPickupId` mints a new
  generation until the id is free, so any visible item is always collectible. The same rule applies
  to Dark Grass treasures (they now respawn after ~150 s too). Pickup reach is a little more
  generous (1.7 m) so back-room items behind a stepped-aside Level A guard are reachable. A medic
  wake now leaves an interior realm first so you actually return to camp. Regression:
  `tools/loot.mjs` (first visit, re-enter after respawn, simulated reload, guarded back rooms,
  medic wake, Dark Grass respawn).
- Bunker walk-in home (t40u / t41u): after a Bunker Buttons win the steel door stays open
  (`save.bunkerOpen`). Walking in fades to a warm Cold War room that is both homey (lamps, bunks
  with quilts, rug, kitchen with a kettle and cans, table with a board game, posters and kid
  drawings, soft radio) and cool (blinking console, periscope, big red lever, Hazmat TV). A rare
  golden GP-5 sits on a pedestal (bonus stars + `bunker_prize`). The bunker is a safe house for
  storms and chases. Activities with big picture buttons and George: sleep in a bunk (fade, snore
  and lullaby, skip to morning, "Good morning!"); eat at the kitchen or table (soup, sandwich,
  apple, cookies; eat sound; small happy bonus); Hazmat TV on the couch (looping kid-safe cartoon);
  pajamas (bunker only — leaving or a changing closet swaps back to the last suit). Bunker Buttons
  itself stays Simon/memory. Tests: `tools/home.mjs`.
- Handheld Geiger counter (t36u): a big picture button, an on-screen dial, and clicks that speed
  up near radiation (reactor, red zone, warning signs, Dark Grass, hot spots). Silent when put
  away. Tests: `tools/geigertool.mjs`.
- Tap-to-read-and-spell words (t42u): twelve short word signs around the world (CAMP, SAFE, GATE,
  DOOR, SUIT, STAR, MAP, DOG, SOUP, HIDE, HOME, BUNK). Tap one and George reads it, then spells it
  while the letters light up; tap a letter to hear that letter. Not a scored spelling game.
  Tests: `tools/words.mjs`.
- Voice: new and changed lines recorded with George (bunker welcome/prize/activities, Geiger tool,
  word and letter lines, updated `bunker_win`).
- Screenshots: `/workspace/wasteland-game-shots/v11-bunker-inside.png`, `v11-bunker-eat.png`,
  `v11-geiger-reactor.png`, `v11-word-camp.png`.

## v0.12 — Batch C: spelling/math conversion (Nov 28, 2026)
Convert Geiger Hunt, Firefly Meadow, Feel-Better Soup, and Radio Tower Echo to audio-first
counting, adding, and spelling for a ~6-year-old who can't read yet. Bunker Buttons stays
Simon/memory (t36u). Wrong taps never end a game; idle hints still help; first-win missions and
stars stay intact.

- Geiger Hunt (counting): still listen to the clicks and dig up 3 buried crates. When a crate
  pops, stars appear on a big count panel (2–5 of them). George asks how many, and you tap a
  number (digit plus dots). A wrong number is forgiven. After 12 quiet seconds the right number
  lights up. First win: 5 points per crate + 15 bonus (30), a star, and the Geiger mission.
  Tests: `tools/geiger.mjs`.
- Firefly Meadow (count and add, tap a number): still catch glowing fireflies with a tap or the
  net. After a short burst George asks you to tap a number: first "how many did you just catch?"
  (2), then "you had 2, and you caught 2 more" (4), then "you had 4, and you caught 1 more" (5).
  Pictures of the fireflies sit next to a plus sign so you can count them if you need to. The
  jar fills to 5, then the lid opens and they fly free. First win: 2 per fly + 5 per question +
  20 bonus (45), a star, and the Firefly mission. Tests: `tools/firefly.mjs`.
- Feel-Better Soup (spell 3-letter words): the medic shows a picture and says a short word (pot,
  cup, can, pan, lid, ham, pea, or bun), letter by letter. You spell it with letter cards; slots
  fill as you go. A wrong letter is forgiven and doesn't erase what you already spelled. After 5
  words, stir the pot as before. First win: 5 per word + 20 bonus (45) and the Soup mission.
  Tests: `tools/soup.mjs`.
- Radio Tower Echo (hear the word, tap its first letter): still tune the knob until the sound is
  clear. Then George says the word (cow, owl, dog, or frog) and you tap the letter it starts
  with (C, O, D, F, plus two extra letters). A little animal picture appears as a hint. First
  win: 5 per word + 25 bonus (50) and the Radio mission. Tests: `tools/radio.mjs`.
- HUD: the handheld Geiger tool hides during these overlays so it can't cover a letter card.
  Letter and number buttons sit in one row on a short landscape phone, above the caption.
- Voice: new and changed lines recorded with George and Chris (ElevenLabs), including count and
  add questions, soup word prompts, and radio first-letter lines. Letter clips `letter_a`–`z`
  were already on hand from word signs.
- Screenshots: `/workspace/wasteland-game-shots/v12-geiger-count.png`, `v12-firefly-count.png`,
  `v12-firefly-add.png`, `v12-soup-spell.png`, `v12-radio-letter.png`.

## v0.13 — kindergarten easing: adaptive math, letter sounds, slower Simon (Nov 28, 2026)
Make the five camp games easier for kindergarten, then let math grow gently as the child
gets answers right. Wrong taps still never end a game. First-win missions and stars stay
intact. Hints come sooner (about 7 seconds of idle); after two misses the right button
lights up. Number and letter buttons are bigger, with only 2–3 choices on screen.

- Math starts easy, then steps up: Geiger Hunt still digs up 3 crates, but now you count
  1–5 stars with 3 big number choices. After clean answers the amounts grow toward 10
  (then drop back if you miss twice). Firefly Meadow still catch-then-ask, now three
  questions a round: first "how many did you just catch?" (3, later 4 or 5), then +1
  (3+1) with firefly pictures you can count, then, if you're doing well, adding within
  10 (3+2, 4+2) or a simple take-away (5−1). Pictures always sit above the 3 number
  buttons. A miss on a question keeps you at the same skill; two misses drop you back.
  First win: Geiger 5+5+5+15=30; Firefly 2 per fly + 5 per question + 20 bonus (about
  35–47) and a star each.
- Words stay very simple — no full word spelling. Feel-Better Soup is letter sounds
  ("hear /m/, tap M") and letter matching (tap the same letter), 3 rounds, 3 letter
  cards. Each correct letter drops an ingredient in; then stir the pot as before.
  Radio Tower Echo stays first sound to letter, now 2–3 choices, and the animal
  picture is always on screen. First win: Soup 5 per letter + 30 bonus = 45; Radio
  10 per tune + 20 bonus = 50.
- Bunker Buttons stays Simon/memory. Patterns are shorter (2, 2, 3, 3) and slower,
  and even slower after two misses. After two misses, or 7 quiet seconds, the next
  button lights up. First win: 5 per round + 30 bonus = 50. Also restored the missing
  walk-up line `game_bunker` (audio was already on disk; the line had dropped out of
  data.js in v0.12).
- Voice: new and changed lines recorded with George and Chris (ElevenLabs) — praise
  ("Yes!" / "Super!" / "Wow!"), Firefly +1 / +2 / take-away questions, Soup letter
  sounds and letter matches, Radio first-sound wording. Shared helper `js/games/easy.js`.
- Tests: `tools/geiger.mjs`, `tools/firefly.mjs`, `tools/soup.mjs`, `tools/radio.mjs`,
  `tools/bunker.mjs` (all PASS). Screenshots:
  `/workspace/wasteland-game-shots/v13-geiger-count.png`, `v13-firefly-count.png`,
  `v13-firefly-add.png`, `v13-soup-letter.png`, `v13-radio-letter.png`,
  `v13-bunker-panel.png`.

## v0.14 — meltdown lab, bunker door/walking fix, chase always triggers (Nov 29, 2026)
- Bunker bug, real cause: the old room's furniture colliders had no `type`, so the
  collision code read them as boxes with undefined sizes and set the explorer's position
  to NaN as soon as he moved (he froze). The room walls had no colliders, and the outside
  trigger was a 1.15 m circle that the bunker's own wall kept him out of. Fixed:
  typed colliders, solid walls, a NaN/out-of-bounds guard. To get in there's now a wide
  walk-in zone in front of the open door (about 3 m wide), a green door button on the
  walk-up, and tapping the door makes him walk in by himself (`ctx.walkTo` auto-walk; any
  joystick push cancels). Walk back out through the doorway to leave (no instant re-entry).
- The homey bunker (bed, food, TV, pajamas) is gone, along with its lines, pictures and
  pajama suit. The bunker now leads down to the MELTDOWN LAB (`js/games/lab.js`), where the
  meltdown started. The first visit plays a voiced story intro. A column of 7 big station
  pictures sits on the right; tap one and he walks over and it opens. Stations:
  - Mixing bench: 6 bottles that never run out. Tap two and that pair always gives the
    same result. 15 pairs: color changes, a rainbow, foam overflow, crystals, glow, smoke,
    pink fizz, and two kid-safe "booms" (red+green, blue+purple) with a flash, a soot
    smudge on screen, a funny line, and no injury and no game over. +3 points per new mix.
    5 mixes found completes the new Lab mission (ranks); all 15 gives a cheer and +20.
  - Foam volcano (elephant toothpaste, pick a color), ooze maker (crank 4 times to fill a
    glowing jar), Tesla coil button (lightning), microscope (tap 6 wiggly zombie germs to
    cure them), specimen tank (a sleeping zombie; tap the glass and he waves hello), and
    the reactor console (press 6 red lights to cool the core from red to blue).
  - The golden GP-5 prize moved into the lab. Every lab line is voiced by George
    (39 new lines). The BUNK word sign is now LAB (`word_lab`).
- Chase: walking within ~3 m (10 ft) of a zombie starts a chase every time. That includes
  with the Geiger tool out, in a storm (the chase takes over), right after a chase, after
  being caught, and mid hunt or puppy mission. The 40 s cooldown and state gates are gone.
  The only exceptions are a mini-game or full-screen card, a safe zone (camp), and being
  inside (lab or ruins). The 3 s grace is warning time only. After a chase ends, nearby
  zombies shuffle back to 7 m so it doesn't restart on the spot. Entering the lab during
  a chase counts as hiding.
- Tests: new `tools/lab.mjs` (walks in with the joystick using real physics, walks the
  whole room and every station, uses each station, mixes, boom, all 15, prize, walks out,
  then the door button and a tap on the door) and `tools/chase.mjs` (22 approaches across
  the states above, plus the 3 exceptions). `tools/t25.mjs` now expects a re-trigger
  instead of the old cooldown. `tools/home.mjs` was removed. Test hook
  `__game.step(n, dt, wish)` steps the game deterministically.
- Screenshots: `/workspace/wasteland-game-shots/v14-door.png`, `v14-lab-overview.png`,
  `v14-mix.png`, `v14-boom.png`.

## v0.15 — the D-Rex lab (Dec 10, 2026)
Based on the approved concept pictures (`/workspace/wasteland-game-shots/drex-concepts/`
a1 lab, b1 alarm, c2 D-Rex reference, d3 D-Rex emerging) and `docs/drex-research.md`.
- A new white D-Rex lab building stands in the open land east of camp, at (52, 80). Its
  door faces south. It started at (72, 95), but there the approach to the door was outside
  the walkable world radius of 122, so the explorer was pushed back and could never reach
  the door. The closed steel door is solid for the explorer. He walks in through the wide
  door zone in front of it, the same way as the v0.14 bunker door, or uses the door button
  or a tap on the door.
- Inside (a separate interior at x = 6000): glossy white clean-room walls and floor,
  concrete ceiling beams, side benches with monitors, and a big round containment door in
  the far wall. A pedestal holds a big red button under a glass dome. Next to it is a
  yellow "DO NOT PUSH" sign with an arrow pointing up at the button. Walking up to the
  pedestal plays the voiced line "Do not push!". A big round tap target (`#drexbtn`) sits
  over the button.
- Pushing the button:
  - the lights turn red and the beacons sweep;
  - the synthesized klaxon sounds, and George says "Alert! Containment failure!";
  - the two round door leaves slide apart with a hiss and a small shake;
  - steam rolls out;
  - at about 6 s the D-Rex comes out of the steam and roars;
  - at about 9.5 s the chase starts, with the "Run! ... hide in a glowing hiding spot!" line.
- The chase: the D-Rex follows the explorer slowly (2.25 to 2.35 m/s; the explorer runs at
  3.2) out of the lab's entrance and through the world. Inside the lab, the picture cue
  shows the way out (a door). Outside, the existing danger-system hide spots light up with
  the picture cue and the guide trail. Hiding in a glowing spot, or reaching camp, ends the
  chase: "Nice hiding!" plays, he gets +5 points, and the D-Rex walks back to its lab.
  Unlike the zombie chase, the open land does not end the D-Rex chase.
- Being caught is soft. The screen fades, "Oh no, the D-Rex caught up! It's okay..."
  plays, and he wakes up at the medic tent. After either ending, the lab resets: doors
  closed, white lights, D-Rex back in its chamber. He can push the button again.
- D-Rex model: made from scratch in Blender 4.2 (headless script). The body is metaballs,
  with separate jaw, mouth, teeth, eyes and claws. It has a 27-bone rig with automatic
  weights, and the color (2048) and normal (1024) textures are baked. It is fully
  original, so no third-party license or attribution is needed. No film assets or film
  audio are used. The groans, klaxon, hiss, steam and footsteps are synthesized in
  `js/audio.js`. The model is `assets/creatures/drex.glb` (2.3 MB, about 40k triangles).
  `js/drex.js` animates it procedurally: breathing idle, a slow limping gorilla-style walk
  on its knuckles, and a roar.
- Voiced lines (George): `drex_lab`, `drex_nopush`, `drex_contain`, `drex_chase`,
  `drex_hide`, `drex_caught`.
- Tests: new `tools/drex.mjs` passes all checks. It covers walking in, the warning line,
  tapping the button, red lights and alarm, the doors, steam, the D-Rex spawning, the chase,
  running out into the world, hiding to end the chase, the reset, pushing again, and being
  caught leading to the medic tent and a reset. The key existing tests were rerun one at a
  time: chase, play and guide all pass. `tools/lab.mjs` has 2 failures in the mixing checks
  ("red+green boom" and "all 15 mixes"). The mixing code is unchanged since v0.14.
- Screenshots: `/workspace/wasteland-game-shots/v15-lab.png`, `v15-alarm.png`,
  `v15-emerge.png`, `v15-world-chase.png`.

## v0.16 — photoreal D-Rex + darker lab (Dec 10, 2026)
Q's feedback on v0.15 (t49u): "I need the [D-Rex] to look more like a photo realistic,
even if it looks exactly like a toy." Q added (t50u): "Check your work. I know you can
make it ps5 quality graphics for the d Rex."
- D-Rex model: new shape from image-to-3D (Tencent Hunyuan3D-2 via its Hugging Face Space,
  shape only, from the c2 concept). Decimated to about 50k triangles. The mustard/brown
  skin color was painted from the c2 views (side A, side B, front) and a generated top
  view, then projected onto the mesh in Blender with occlusion-aware blending (the top
  view fixed a pale seam down the rear spine). Detail normal map (scales, skin grain) and
  a roughness map, plus a light clearcoat for a slightly wet look. Reuses the v0.15
  27-bone rig; the jaw bone was moved into the lower jaw so the jaw opens. File:
  `assets/creatures/drex.glb` (3.0 MB). License: Tencent Hunyuan3D-2 community license,
  which allows personal non-commercial use.
- In shape it is a clear improvement over the v0.15 metaball D-Rex (domed head, knuckle
  arms, tiny chest arms, teeth). It is not yet "PS5 quality": the close-ups show a fairly
  smooth dome, and under the red alarm light the skin turns flat orange/pink.
- Lab: darker, greyer normal lighting and a deeper red alarm; the chamber light was
  lowered (7 -> 3). The red exit button moves to the right edge, mid height, while inside
  the D-Rex lab so it no longer covers the D-Rex in the doorway.
- Tests: `tools/drex.mjs` all pass with the new model. `tools/lab.mjs` mixing checks
  ("red+green boom", "all 15 mixes") fail intermittently (3 reruns: 3 failed, all pass,
  1 failed). The mixing code (`js/games/lab.js`) is unchanged since v0.14; the bench
  ignores taps while it is busy and the reaction is on a 650 ms timer, so under load
  test taps get dropped. Not fixed yet.
- Screenshots: `/workspace/wasteland-game-shots/v16-closeup.png`, `v16-emerge.png`,
  `v16-chase.png`, `v16-lab-b.png`, `v16-alarm.png`, `v16-compare-c2.png`.

## v0.16.1 — D-Rex alarm lighting, skin detail, bigger D-Rex (Dec 10, 2026)
- Alarm lighting: the two rotating beacons above the containment door now cast real red
  spotlights that sweep the room and cast shadows. The flat red point lights were lowered
  (26 -> 7), so the walls stay dark and the red reads as moving beams. The D-Rex gets its
  own cool fill and key light (a separate light layer that only touches the D-Rex) and the
  sky PMREM environment map, so in the red phase its mustard and brown stripes stay
  readable instead of turning flat orange. Steam now tapers off after the D-Rex emerges.
- Skin: a finer procedural scale/wrinkle detail normal (object-space voronoi + noise,
  baked in Blender) was blended over the v0.16 baked normal, and the roughness map got
  matching variation. In-game the normal strength went 1.2 -> 1.35 and the roughness
  factor .66 -> .85. The change is subtle at gameplay distance.
- Size: `DREX_SCALE` .8 -> .97, so the D-Rex is about 7.7 m tall (model 7.96 m). The round
  containment door opening reaches about 7.95 m and the ceiling is 8.6 m, so it fits
  without ducking. The outside building door is only 3.8 m tall, but the move outside
  happens behind a fade.
- The yellow round lab emblem on the outside front wall was moved to the left (x = -4.6)
  so it no longer peeks over the D-Rex's back.
- The orange circle with the tent icon that sometimes covered the D-Rex was the
  chase-start "hide" flash (`#flash`, shown for 1.8 s when the chase starts). In the D-Rex
  lab it now appears smaller in the upper left.
- `tools/lab.mjs`: bottle taps now wait until the mixing bench is idle, which fixes the
  intermittent mixing-check failures (2 reruns passed).
- Tests: `tools/drex.mjs` all pass.

## NEXT
The v0.14 lab is shipped. Possible follow-ups: more stations or mixes, and a portrait
pass on a real iPhone.
