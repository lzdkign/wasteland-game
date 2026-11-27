WASTELAND EXPLORER — v0.1 (Nov 27 2026)
A small, extendable 3D wasteland adventure for kids, built like the Containment museum
(three.js r170 ES modules, one file per area / mini-game, narrated by voice, picture buttons, Safari on iPhone/iPad).

Run locally:   cd wasteland-game && python3 -m http.server 8000   then open http://<computer-ip>:8000
               (must be served over http(s); opening index.html from disk will not load ES modules)
Single file:   /workspace/wasteland-single/index.html = everything inlined (~17 MB). Rebuild: python3 tools/single.py

Play:      joystick lower-left = walk · drag anywhere else = look (camera follows behind, GTA style)
           yellow hanger = suits (only at the camp suit tent or the suit crate) · yellow map = picture map, tap a picture to go there
           speaker = say it again · mic (Chrome/Edge/Safari w/ speech) = say "map", "suit", "dig", "play", "stop"
           big round button lower-right = whatever you can do here (play / dig / wardrobe)
Rules:     zones are rings around the old reactor: yellow C (need Level C), orange B (Level B), red A (Level A).
           A Level A crew member at each gate stops you and says which suit you need (picture bubble shows it).
           Slow, kid-safe "sick people" wander inside the zones. Get too close without Level B+ and you feel sick
           (green edges + gentle voice) -> walk to the medic tent (red cross) at camp to get better.
Hunt:      orange magnifier button (top right), the magnifier on the map, or the sign at camp = Scavenger Hunt.
           7 lost things (teddy, flashlight, toy truck, canteen, radio battery, gas mask filter, toy robot); pictures
           at the top tick off as you find them; walk up to a thing to pick it up. Yellow light bulb = hint:
           1st tap vague, 2nd specific + beeps that speed up as you get closer, 3rd a yellow arrow on the ground
           (via the suit tent and gates if needed) + a pin on the map. Hints also come by themselves if you're stuck.
           Tap the checklist / magnifier for the hunt list (hint + round arrow = start over). Progress is saved.
Suits:     D (work coverall), C (yellow + filter mask), B (orange + air tank), A (sealed bubble suit) + dress-up:
           plague doctor, WWI, Cold War, Chernobyl worker (dress-up suits are level 0, safe zone only fun).

Structure:
  js/main.js         game loop, zones/gates/crew, infection, game offers, map travel, test hooks (window.__game)
  js/world.js        terrain, sky, fog, grass, zone rings (RINGS), collision     js/build.js  ruins, signs, fences, gates, tents
  js/areas/*.js      one file per area (wasteland.js); list in js/areas/index.js
  js/games/*.js      one file per mini-game; list in js/games/index.js. geiger.js is the full example;
                     placeholder.js makes "coming soon" games (bunker, firefly, soup, radio) — swap one for a real file.
  js/modes/*.js      modes that run alongside exploring (hunt.js = scavenger hunt; list in js/modes/index.js)
  js/figure.js       suits (SUITS list + DRESS functions) on the auto-rigged people (js/rig.js, js/people.js)
  js/actors.js       hero, crew, infected        js/ui.js / js/icons.js  picture HUD, wardrobe, map
  js/data.js         every spoken line; audio/*.mp3 made by tools/tts.py (ElevenLabs, needs ELEVENLABS_API_KEY)
  tools/shot.mjs     headless screenshots   tools/func.mjs + tools/hunt.mjs  functional tests   dev/*.html  rig & suit debug pages
Add a mini-game: copy js/games/geiger.js (build/start/stop/update + pos/radius/icon/color/narr), add it to
  js/games/index.js, add its lines to js/data.js, run python3 tools/tts.py, it appears on the map automatically.
