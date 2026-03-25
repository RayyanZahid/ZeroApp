export function soundSkeleton(params: Record<string, unknown>): string {
  const mode = (params.mode as string) || 'piano';
  const frequency = (params.frequency as number) || 440;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sound Studio</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a;
      color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 32px 16px;
      gap: 24px;
    }
    #done-btn {
      position: fixed;
      top: 16px;
      right: 16px;
      background: transparent;
      border: 1px solid #333;
      color: #888;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
      z-index: 9999;
    }
    #done-btn:hover { border-color: #6366f1; color: #6366f1; }
    h1 { font-size: 1.8rem; font-weight: 700; letter-spacing: -0.03em; }
    .mode-tabs {
      display: flex;
      gap: 8px;
    }
    .tab-btn {
      background: #111;
      border: 1px solid #222;
      color: #888;
      padding: 8px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-family: inherit;
      transition: all 0.2s;
    }
    .tab-btn:hover { border-color: #6366f1; color: #6366f1; }
    .tab-btn.active { background: #6366f1; border-color: #6366f1; color: #fff; }

    /* ---- PIANO ---- */
    #piano-panel { display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .piano-hint { font-size: 12px; color: #555; }
    .piano-keys {
      position: relative;
      display: flex;
      height: 180px;
      user-select: none;
    }
    .white-key {
      width: 44px;
      height: 180px;
      background: #f0f0f0;
      border: 1px solid #ccc;
      border-radius: 0 0 6px 6px;
      cursor: pointer;
      position: relative;
      transition: background 0.05s;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding-bottom: 8px;
      font-size: 11px;
      color: #666;
      font-family: inherit;
    }
    .white-key.active { background: #c7d2fe; }
    .white-key:hover { background: #e0e7ff; }
    .black-key {
      width: 28px;
      height: 110px;
      background: #1a1a1a;
      border: 1px solid #000;
      border-radius: 0 0 4px 4px;
      cursor: pointer;
      position: absolute;
      z-index: 2;
      transition: background 0.05s;
    }
    .black-key.active { background: #6366f1; }
    .black-key:hover { background: #374151; }

    /* ---- DRUM ---- */
    #drum-panel { display: none; }
    .drum-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      max-width: 480px;
    }
    .drum-pad {
      background: #111;
      border: 1px solid #222;
      border-radius: 12px;
      padding: 24px 16px;
      cursor: pointer;
      text-align: center;
      font-size: 13px;
      font-family: inherit;
      color: #888;
      transition: all 0.1s;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .drum-pad .icon { font-size: 28px; }
    .drum-pad:hover { border-color: #6366f1; color: #6366f1; }
    .drum-pad.active { background: #1e1b4b; border-color: #6366f1; color: #a5b4fc; transform: scale(0.96); }

    /* ---- TONE ---- */
    #tone-panel {
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      background: #111;
      border: 1px solid #1e1e1e;
      border-radius: 16px;
      padding: 32px;
      width: 100%;
      max-width: 440px;
    }
    .tone-row {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      width: 100%;
    }
    label { font-size: 13px; color: #888; }
    input[type=range] {
      width: 100%;
      accent-color: #6366f1;
      cursor: pointer;
    }
    .freq-display {
      font-size: 2rem;
      font-weight: 700;
      color: #6366f1;
      letter-spacing: -0.03em;
    }
    select {
      background: #1a1a1a;
      border: 1px solid #333;
      color: #fafafa;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-family: inherit;
      cursor: pointer;
      width: 100%;
    }
    .play-btn {
      background: #6366f1;
      border: none;
      color: #fff;
      padding: 12px 32px;
      border-radius: 10px;
      font-size: 15px;
      font-family: inherit;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      width: 100%;
    }
    .play-btn:hover { background: #4f46e5; }
    .play-btn.playing { background: #dc2626; }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
  <h1>Sound Studio</h1>

  <div class="mode-tabs">
    <button class="tab-btn" data-mode="piano">Piano</button>
    <button class="tab-btn" data-mode="drum">Drum</button>
    <button class="tab-btn" data-mode="tone">Tone</button>
  </div>

  <!-- PIANO -->
  <div id="piano-panel">
    <p class="piano-hint">Click keys or use keyboard: A W S E D F T G Y H U J</p>
    <div class="piano-keys" id="pianoKeys"></div>
  </div>

  <!-- DRUM -->
  <div id="drum-panel">
    <div class="drum-grid" id="drumGrid"></div>
  </div>

  <!-- TONE -->
  <div id="tone-panel">
    <div class="freq-display"><span id="freqVal">${frequency}</span> Hz</div>
    <div class="tone-row">
      <label>Frequency</label>
      <input type="range" id="freqSlider" min="20" max="2000" value="${frequency}" />
    </div>
    <div class="tone-row">
      <label>Waveform</label>
      <select id="waveform">
        <option value="sine">Sine</option>
        <option value="square">Square</option>
        <option value="sawtooth">Sawtooth</option>
        <option value="triangle">Triangle</option>
      </select>
    </div>
    <button class="play-btn" id="playBtn">▶ Play</button>
  </div>

  <script>
    // ---- Audio Context ----
    let ctx;
    function getCtx() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    // ---- Mode switching ----
    const panels = { piano: 'piano-panel', drum: 'drum-panel', tone: 'tone-panel' };
    let currentMode = '${mode}';
    if (!['piano','drum','tone'].includes(currentMode)) currentMode = 'piano';

    function showMode(m) {
      currentMode = m;
      Object.entries(panels).forEach(([key, id]) => {
        const el = document.getElementById(id);
        if (key === 'tone') el.style.display = m === 'tone' ? 'flex' : 'none';
        else el.style.display = m === key ? 'flex' : 'none';
      });
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === m);
      });
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => showMode(btn.dataset.mode));
    });

    // ---- PIANO ----
    const NOTE_FREQS = {
      'C4':261.63,'C#4':277.18,'D4':293.66,'D#4':311.13,'E4':329.63,
      'F4':349.23,'F#4':369.99,'G4':392.00,'G#4':415.30,'A4':440.00,
      'A#4':466.16,'B4':493.88,'C5':523.25,'C#5':554.37,'D5':587.33,
      'D#5':622.25,'E5':659.25,'F5':698.46,'F#5':739.99,'G5':783.99,
      'G#5':830.61,'A5':880.00,'A#5':932.33,'B5':987.77
    };
    const WHITE_NOTES = ['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5','B5'];
    const BLACK_NOTES = {
      'C#4': 0,'D#4': 1,'F#4': 3,'G#4': 4,'A#4': 5,
      'C#5': 7,'D#5': 8,'F#5':10,'G#5':11,'A#5':12
    };
    const KEY_MAP = {
      'a':'C4','w':'C#4','s':'D4','e':'D#4','d':'E4','f':'F4',
      't':'F#4','g':'G4','y':'G#4','h':'A4','u':'A#4','j':'B4',
      'k':'C5','o':'C#5','l':'D5','p':'D#5'
    };

    const activeOscillators = {};

    function playNote(note) {
      if (activeOscillators[note]) return;
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.value = NOTE_FREQS[note];
      gain.gain.setValueAtTime(0.4, ac.currentTime);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      activeOscillators[note] = { osc, gain };
      document.querySelectorAll('[data-note="'+note+'"]').forEach(el => el.classList.add('active'));
    }

    function stopNote(note) {
      if (!activeOscillators[note]) return;
      const ac = getCtx();
      const { osc, gain } = activeOscillators[note];
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      osc.stop(ac.currentTime + 0.3);
      delete activeOscillators[note];
      document.querySelectorAll('[data-note="'+note+'"]').forEach(el => el.classList.remove('active'));
    }

    const pianoEl = document.getElementById('pianoKeys');
    const keyWidth = 44;

    WHITE_NOTES.forEach((note, i) => {
      const key = document.createElement('div');
      key.className = 'white-key';
      key.dataset.note = note;
      key.textContent = note.replace('#','');
      key.addEventListener('mousedown', e => { e.preventDefault(); playNote(note); });
      key.addEventListener('mouseup', () => stopNote(note));
      key.addEventListener('mouseleave', () => stopNote(note));
      key.addEventListener('touchstart', e => { e.preventDefault(); playNote(note); });
      key.addEventListener('touchend', () => stopNote(note));
      pianoEl.appendChild(key);
    });

    Object.entries(BLACK_NOTES).forEach(([note, whiteIdx]) => {
      const key = document.createElement('div');
      key.className = 'black-key';
      key.dataset.note = note;
      key.style.left = (whiteIdx * keyWidth + keyWidth * 0.6) + 'px';
      key.addEventListener('mousedown', e => { e.preventDefault(); playNote(note); });
      key.addEventListener('mouseup', () => stopNote(note));
      key.addEventListener('mouseleave', () => stopNote(note));
      key.addEventListener('touchstart', e => { e.preventDefault(); playNote(note); });
      key.addEventListener('touchend', () => stopNote(note));
      pianoEl.appendChild(key);
    });

    const heldKeys = new Set();
    document.addEventListener('keydown', e => {
      if (e.repeat) return;
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note && !heldKeys.has(e.key)) { heldKeys.add(e.key); playNote(note); }
    });
    document.addEventListener('keyup', e => {
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note) { heldKeys.delete(e.key); stopNote(note); }
    });

    // ---- DRUM ----
    const DRUM_PADS = [
      { label: 'Kick', icon: '🥁', fn: kickSound },
      { label: 'Snare', icon: '🪘', fn: snareSound },
      { label: 'Hi-Hat', icon: '🎩', fn: hihatSound },
      { label: 'Clap', icon: '👏', fn: clapSound },
      { label: 'Tom', icon: '🔔', fn: tomSound },
      { label: 'Rim', icon: '🎯', fn: rimSound },
      { label: 'Cowbell', icon: '🔕', fn: cowbellSound },
      { label: 'Crash', icon: '💥', fn: crashSound },
    ];

    function kickSound() {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.setValueAtTime(150, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
      gain.gain.setValueAtTime(1, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + 0.4);
    }
    function snareSound() {
      const ac = getCtx();
      const buf = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.6, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.2);
      src.connect(gain); gain.connect(ac.destination);
      src.start();
    }
    function hihatSound() {
      const ac = getCtx();
      const buf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass'; filter.frequency.value = 7000;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.4, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.05);
      src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
      src.start();
    }
    function clapSound() {
      const ac = getCtx();
      for (let i = 0; i < 3; i++) {
        const buf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1);
        const src = ac.createBufferSource();
        src.buffer = buf;
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.5, ac.currentTime + i * 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.01 + 0.05);
        src.connect(gain); gain.connect(ac.destination);
        src.start(ac.currentTime + i * 0.01);
      }
    }
    function tomSound() {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.setValueAtTime(120, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ac.currentTime + 0.3);
      gain.gain.setValueAtTime(0.8, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + 0.3);
    }
    function rimSound() {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'square';
      osc.frequency.value = 400;
      gain.gain.setValueAtTime(0.4, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.06);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(); osc.stop(ac.currentTime + 0.06);
    }
    function cowbellSound() {
      const ac = getCtx();
      const osc1 = ac.createOscillator(), osc2 = ac.createOscillator();
      const gain = ac.createGain();
      osc1.type = 'square'; osc1.frequency.value = 562;
      osc2.type = 'square'; osc2.frequency.value = 845;
      gain.gain.setValueAtTime(0.3, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.6);
      osc1.connect(gain); osc2.connect(gain); gain.connect(ac.destination);
      osc1.start(); osc2.start();
      osc1.stop(ac.currentTime + 0.6); osc2.stop(ac.currentTime + 0.6);
    }
    function crashSound() {
      const ac = getCtx();
      const buf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass'; filter.frequency.value = 5000;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.5, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.5);
      src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
      src.start();
    }

    const drumGrid = document.getElementById('drumGrid');
    DRUM_PADS.forEach(({ label, icon, fn }) => {
      const pad = document.createElement('button');
      pad.className = 'drum-pad';
      pad.innerHTML = '<span class="icon">'+icon+'</span>'+label;
      pad.addEventListener('click', () => {
        fn();
        pad.classList.add('active');
        setTimeout(() => pad.classList.remove('active'), 150);
      });
      drumGrid.appendChild(pad);
    });

    // ---- TONE ----
    let toneOsc = null, toneGain = null, tonePlaying = false;
    const freqSlider = document.getElementById('freqSlider');
    const freqVal = document.getElementById('freqVal');
    const waveform = document.getElementById('waveform');
    const playBtn = document.getElementById('playBtn');

    freqSlider.addEventListener('input', () => {
      freqVal.textContent = freqSlider.value;
      if (toneOsc) toneOsc.frequency.setValueAtTime(parseFloat(freqSlider.value), getCtx().currentTime);
    });

    playBtn.addEventListener('click', () => {
      if (!tonePlaying) {
        const ac = getCtx();
        toneOsc = ac.createOscillator();
        toneGain = ac.createGain();
        toneOsc.type = waveform.value;
        toneOsc.frequency.value = parseFloat(freqSlider.value);
        toneGain.gain.value = 0.3;
        toneOsc.connect(toneGain); toneGain.connect(ac.destination);
        toneOsc.start();
        tonePlaying = true;
        playBtn.textContent = '■ Stop';
        playBtn.classList.add('playing');
      } else {
        toneOsc.stop();
        toneOsc = null; toneGain = null;
        tonePlaying = false;
        playBtn.textContent = '▶ Play';
        playBtn.classList.remove('playing');
      }
    });

    waveform.addEventListener('change', () => {
      if (toneOsc) toneOsc.type = waveform.value;
    });

    showMode(currentMode);
  </script>
</body>
</html>`;
}
