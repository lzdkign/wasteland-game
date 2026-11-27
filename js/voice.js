// Optional voice commands (Web Speech API, where the browser supports it). Everything also works by tapping.
// Words: "map", "suit"/"change", "dig"/"here", "play"/"start", "stop"/"exit".
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const Voice = {
  supported: !!SR, rec: null, handlers: {}, game: null, on: false,
  init(handlers) { this.handlers = handlers; },
  listen(gameHandlers) { this.game = gameHandlers; }, // per-game words (e.g. Geiger Hunt "dig")
  toggle(btn) {
    if (!SR) return;
    if (this.on) { this.on = false; try { this.rec.stop(); } catch (e) { } btn && btn.classList.remove('live'); return; }
    const r = this.rec = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = false;
    r.onresult = ev => { const t = ev.results[ev.results.length - 1][0].transcript.toLowerCase(); this.heard(t); };
    r.onend = () => { if (this.on) try { r.start(); } catch (e) { } };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; btn && btn.classList.remove('live'); } };
    try { r.start(); this.on = true; btn && btn.classList.add('live'); } catch (e) { }
  },
  heard(t) {
    const H = { ...this.handlers, ...(this.game || {}) };
    const words = { hint: ['hint', 'help', 'stuck'], hunt: ['hunt', 'scavenger', 'list'], map: ['map'], suit: ['suit', 'change', 'clothes'], dig: ['dig', 'here', 'shovel'], play: ['play', 'start', 'go'], stop: ['stop', 'exit', 'quit'] };
    for (const [k, ws] of Object.entries(words)) if (H[k] && ws.some(w => t.includes(w))) { H[k](); return; }
  },
};
