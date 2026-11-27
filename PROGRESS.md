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
