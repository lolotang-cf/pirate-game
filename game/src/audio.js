// WebAudio synth sounds and a tiny sea-shanty loop — no audio files, all original.
export function createAudio() {
  const audio = { ctx: null, muted: false, musicTimer: 0, note: 0 };
  audio.ensure = function ensureAudio() {
    if (!audio.ctx) {
      try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio.ctx = null; }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  };
  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime;
    const o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audio.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, low) {
    if (!audio.ctx || audio.muted) return;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource(); src.buffer = buf;
    const f = audio.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 900;
    const g = audio.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(audio.ctx.destination); src.start();
  }
  audio.cannon = function playCannon() { noise(0.5, 0.5, 500); tone(90, 0.4, 'sine', 0.5, 40); };
  audio.hit = function playHit() { noise(0.25, 0.35, 1200); tone(180, 0.15, 'square', 0.12, 90); };
  audio.splash = function playSplash() { noise(0.3, 0.2, 700); };
  audio.coin = function playCoin() { tone(880, 0.12, 'sine', 0.25); setTimeout(() => tone(1320, 0.2, 'sine', 0.25), 90); };
  audio.treasure = function playTreasure() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.25), i * 110)); };
  audio.win = function playWin() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.25), i * 140)); };
  audio.lose = function playLose() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sawtooth', 0.15), i * 180)); };
  // A gentle shanty: a few plucked notes on a loop while sailing.
  const SHANTY = [262, 330, 392, 330, 440, 392, 330, 262, 294, 330, 392, 440, 392, 330, 294, 262];
  audio.updateMusic = function updateMusic(dt) {
    if (!audio.ctx || audio.muted) return;
    audio.musicTimer += dt;
    if (audio.musicTimer > 0.42) {
      audio.musicTimer = 0;
      tone(SHANTY[audio.note % SHANTY.length], 0.38, 'triangle', 0.05);
      audio.note++;
    }
  };
  audio.toggleMute = function toggleMute() { audio.muted = !audio.muted; return audio.muted; };
  return audio;
}
