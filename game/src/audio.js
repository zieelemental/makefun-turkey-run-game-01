// Sound, all synthesized with WebAudio: no audio files, so the game loads nothing over the
// network. Effects are short oscillator/noise bursts; the music is a cheerful plucked loop
// scheduled a little ahead of time. Everything is guarded: with no user gesture yet (or in a
// headless screenshot) the context stays suspended and the game simply plays silent.
const MUSIC_BPM = 112;
const BEAT = 60 / MUSIC_BPM;
/** Bass line, one note per beat, in Hz (C2 G2 A2 F2, walking home). */
const BASS = [65.41, 49.0, 55.0, 43.65, 65.41, 49.0, 55.0, 58.27];
/** Plucked melody, one note per eighth, in Hz (C major pentatonic, autumn-bright). */
const MELODY = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let nextNoteTime = 0;
  let noteIndex = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  /** Call from the first user gesture: unlocks the context so sound can play. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function ready() {
    return context !== null && context.state === 'running';
  }

  function tone(freq, dur, type, volume, when = 0, slideTo = 0) {
    if (!ready()) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, volume, when = 0, lowpass = 1200) {
    if (!ready()) return;
    const t0 = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  function pluck(freq, when, volume = 0.5) {
    if (!ready()) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const overtone = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    overtone.type = 'sine';
    overtone.frequency.value = freq * 3;
    const overGain = context.createGain();
    overGain.gain.value = 0.3;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(musicGain);
    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + 0.55);
    overtone.stop(t0 + 0.55);
  }

  function scheduleMusic() {
    if (!ready() || musicTimer === null) return;
    while (nextNoteTime < context.currentTime + 0.25) {
      const delay = Math.max(0, nextNoteTime - context.currentTime);
      const beat = noteIndex % 8;
      const eighth = noteIndex % 16;
      if (eighth % 2 === 0) pluck(BASS[beat], delay, 0.6);
      pluck(MELODY[eighth], delay, eighth % 4 === 0 ? 0.5 : 0.34);
      nextNoteTime += BEAT / 2;
      noteIndex += 1;
    }
  }

  const api = {
    unlock,
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer !== null) return;
      nextNoteTime = context.currentTime + 0.1;
      noteIndex = 0;
      musicTimer = window.setInterval(scheduleMusic, 100);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    jump() {
      tone(280, 0.16, 'square', 0.16, 0, 620);
    },
    doubleJump() {
      tone(420, 0.14, 'square', 0.14, 0, 880);
    },
    land() {
      noise(0.08, 0.12, 0, 500);
    },
    corn() {
      tone(659.25, 0.12, 'sine', 0.3);
      tone(987.77, 0.18, 'sine', 0.3, 0.07);
    },
    nearMiss() {
      tone(1046.5, 0.1, 'sine', 0.22);
    },
    hide() {
      tone(523.25, 0.14, 'sine', 0.22);
      tone(392.0, 0.14, 'sine', 0.22, 0.08);
      tone(329.63, 0.22, 'sine', 0.22, 0.16);
    },
    hit() {
      noise(0.22, 0.4, 0, 900);
      tone(140, 0.25, 'sawtooth', 0.25, 0, 60);
      tone(520, 0.09, 'square', 0.18, 0.05, 300);
      tone(420, 0.09, 'square', 0.18, 0.16, 260);
    },
    spotted() {
      tone(880, 0.09, 'square', 0.16);
      tone(880, 0.09, 'square', 0.16, 0.12);
    },
    stage() {
      tone(523.25, 0.12, 'triangle', 0.25);
      tone(659.25, 0.12, 'triangle', 0.25, 0.1);
      tone(783.99, 0.2, 'triangle', 0.25, 0.2);
    },
    caught() {
      tone(392.0, 0.3, 'sawtooth', 0.22);
      tone(311.13, 0.3, 'sawtooth', 0.22, 0.25);
      tone(233.08, 0.6, 'sawtooth', 0.22, 0.5);
    },
    escaped() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      notes.forEach((freq, index) => tone(freq, 0.22, 'triangle', 0.28, index * 0.11));
    },
    click() {
      tone(700, 0.06, 'sine', 0.2);
    },
  };
  return api;
}
