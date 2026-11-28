WASTELAND EXPLORER — v0.1 (Nov 27 2026)
A small, extendable 3D wasteland adventure for kids, built like the Containment museum
(three.js r170 ES modules, one file per area / mini-game, narrated by voice, picture buttons, Safari on iPhone/iPad).

Run locally:   cd wasteland-game && python3 -m http.server 8000   then open http://<computer-ip>:8000
               (must be served over http(s); opening index.html from disk will not load ES modules)
Single file:   /workspace/wasteland-single/index.html = everything inlined (~24 MB). Rebuild: python3 tools/single.py

Play:      joystick lower-left = walk · drag anywhere else = look (camera follows behind, GTA style)
           yellow hanger = suits (at the camp suit tent, the suit crate, or a changing closet) · yellow map = picture map, tap a picture to go there
           speaker = say it again · mic (Chrome/Edge/Safari w/ speech) = say "map", "suit", "dig", "play", "stop"
           big round button lower-right = whatever you can do here (play / dig / wardrobe)
Rules:     the open land around camp is safe (Level D). Three separate fenced areas sit side by side: yellow C (west, need Level C),
           orange B (middle, Level B), red A (east, Level A, with the old reactor). Each has ONE gate facing camp, a crew member
           who warns you, and a walk-in changing closet in front: step inside and the boy changes into that area's suit (narrated).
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
  js/world.js        terrain, sky, fog, grass, zone areas (RINGS: centre/radius/gate each), roads, collision     js/build.js  ruins, signs, fences, gates, tents, changing closets
  js/areas/*.js      one file per area (wasteland.js); list in js/areas/index.js
  js/games/*.js      one file per mini-game; list in js/games/index.js. geiger.js, bunker.js (Simon-style panel) and firefly.js (tap-to-catch) are full examples;
                     placeholder.js makes "coming soon" games (soup, radio) — swap one for a real file.
  js/modes/*.js      modes that run alongside exploring (list in js/modes/index.js): hunt.js = scavenger hunt,
                     score.js = points counter, indoors.js = enterable buildings + indoor Level A crew, deep.js = the Dark Grass path,
                     danger.js = radiation storms + zombie chases + hide spots, puppy.js = puppy rescue, ranks.js = badges,
                     daynight.js = day/night cycle + flashlight
  js/interior.js     builds a building's rooms on demand (offices/storage or rusted labs, collectibles, guard spot)
  js/pickups.js      collectible models: gas mask, oxygen tank, Soviet GP-5, deep treasures
  js/figure.js       suits (SUITS list + DRESS functions) on the auto-rigged people (js/rig.js, js/people.js)
  js/actors.js       hero, crew, infected        js/ui.js / js/icons.js  picture HUD, wardrobe, map
  js/data.js         every spoken line; audio/*.mp3 made by tools/tts.py (ElevenLabs, needs ELEVENLABS_API_KEY)
  tools/shot.mjs     headless screenshots   tools/func.mjs + tools/hunt.mjs  functional tests   dev/*.html  rig & suit debug pages
Add a mini-game: copy js/games/geiger.js (build/start/stop/update + pos/radius/icon/color/narr), add it to
  js/games/index.js, add its lines to js/data.js, run python3 tools/tts.py, it appears on the map automatically.

Buildings: every ruin has a dark doorway with a yellow door sign. Walk into it to go inside (2-3 rooms). Walk back out
           through the bright doorway. Some are old rusted labs (benches, jars, flickering lights). In 7 buildings a Level A
           crew member guards the back room: "You can't be in here unless you're wearing Level A" - wear Level A to get in.
Points:    star counter under the suit picture. Gas mask 10, oxygen tank 15, Soviet GP-5 mask 25 (inside buildings);
           Dark Grass treasures 50-250. Tap the counter to hear how to get points. Saved on the device.
Dark Grass: wooden arch with lanterns at the far south-east edge (moon picture on the map). The path never ends; it gets
           darker and stranger the further you go (lanterns, fireflies, glowing mushrooms, owls). Treasures at 120, 280, 480,
           720, 1000, 1350, 1800, 2400 m, then every 700 m. House button (or walk back) to return.
