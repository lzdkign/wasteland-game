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
