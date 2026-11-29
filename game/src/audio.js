// Bengkel Rakit Kali Code — tiny WebAudio sound effects, synthesised live.
// No audio files, no network: every sound is an oscillator + a gain
// envelope. The context is created lazily on the first user gesture, so
// headless screenshot runs stay silent and never throw.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noise(dur, vol, lowpass) {
  const ac = audio();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 800;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.2;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  } catch {
    // Sound is garnish.
  }
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.06); },
  place() { tone(220, 0.09, 'triangle', 0.18, 330); },
  snap() { noise(0.12, 0.25, 1200); tone(140, 0.12, 'sawtooth', 0.1, 70); },
  boom() { noise(0.5, 0.4, 400); tone(90, 0.5, 'sine', 0.3, 30); },
  crack() { noise(0.2, 0.2, 2000); },
  win() { tone(523, 0.15, 'triangle', 0.2); setTimeout(() => tone(659, 0.15, 'triangle', 0.2), 130); setTimeout(() => tone(784, 0.3, 'triangle', 0.22), 260); },
  lose() { tone(330, 0.25, 'sawtooth', 0.12, 180); },
  pop() { tone(880, 0.08, 'sine', 0.12, 1400); },
};
