export function timerSkeleton(params: { seconds: number; label: string }): string {
  const { seconds = 0, label = 'Timer' } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${label}</title>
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
    gap: 2rem;
  }
  .done-btn {
    position: fixed;
    top: 16px;
    right: 16px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 6px 14px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-family: inherit;
    transition: background 0.2s;
  }
  .done-btn:hover { background: rgba(255,255,255,0.14); }
  .label {
    font-size: 1rem;
    font-weight: 500;
    color: rgba(250,250,250,0.5);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .ring-container {
    position: relative;
    width: 260px;
    height: 260px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  svg.ring {
    position: absolute;
    top: 0; left: 0;
    transform: rotate(-90deg);
  }
  .time-display {
    font-size: 3.2rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: #fafafa;
    z-index: 1;
  }
  .controls {
    display: flex;
    gap: 12px;
  }
  button.ctrl {
    background: rgba(99,102,241,0.12);
    border: 1px solid rgba(99,102,241,0.35);
    color: #6366f1;
    padding: 10px 26px;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s, transform 0.1s;
    letter-spacing: 0.04em;
  }
  button.ctrl:hover { background: rgba(99,102,241,0.22); }
  button.ctrl:active { transform: scale(0.96); }
  button.ctrl.primary {
    background: #6366f1;
    color: #fff;
    border-color: #6366f1;
  }
  button.ctrl.primary:hover { background: #5254cc; }
  .finished-msg {
    font-size: 1.1rem;
    color: #6366f1;
    font-weight: 600;
    opacity: 0;
    transition: opacity 0.4s;
  }
  .finished-msg.show { opacity: 1; }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
<div class="label" id="timerLabel">${label || (seconds === 0 ? 'Stopwatch' : 'Countdown')}</div>
<div class="ring-container">
  <svg class="ring" width="260" height="260" viewBox="0 0 260 260">
    <circle cx="130" cy="130" r="115" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10"/>
    <circle id="progressRing" cx="130" cy="130" r="115" fill="none"
      stroke="#6366f1" stroke-width="10" stroke-linecap="round"
      stroke-dasharray="722.6" stroke-dashoffset="0"
      style="transition: stroke-dashoffset 0.5s linear, stroke 0.4s;"/>
  </svg>
  <div class="time-display" id="timeDisplay">00:00</div>
</div>
<div class="controls">
  <button class="ctrl primary" id="startPauseBtn" onclick="toggleStartPause()">Start</button>
  <button class="ctrl" onclick="resetTimer()">Reset</button>
</div>
<div class="finished-msg" id="finishedMsg">Time's up!</div>
<script>
  const INITIAL_SECONDS = ${seconds};
  const IS_STOPWATCH = INITIAL_SECONDS === 0;
  const CIRCUMFERENCE = 2 * Math.PI * 115; // ~722.6

  let remaining = IS_STOPWATCH ? 0 : INITIAL_SECONDS;
  let elapsed = 0;
  let running = false;
  let interval = null;
  let finished = false;
  let audioCtx = null;

  const display = document.getElementById('timeDisplay');
  const ring = document.getElementById('progressRing');
  const btn = document.getElementById('startPauseBtn');
  const msg = document.getElementById('finishedMsg');

  ring.style.strokeDasharray = CIRCUMFERENCE;

  function fmt(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
    return String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
  }

  function updateDisplay() {
    const shown = IS_STOPWATCH ? elapsed : remaining;
    display.textContent = fmt(shown);
    if (IS_STOPWATCH) {
      ring.style.strokeDashoffset = 0;
    } else {
      const pct = INITIAL_SECONDS > 0 ? remaining / INITIAL_SECONDS : 1;
      ring.style.strokeDashoffset = CIRCUMFERENCE * (1 - pct);
      if (pct <= 0.25) ring.style.stroke = '#ef4444';
      else if (pct <= 0.5) ring.style.stroke = '#f59e0b';
      else ring.style.stroke = '#6366f1';
    }
  }

  function beep() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.5);
    } catch(e) {}
  }

  function toggleStartPause() {
    if (finished && !IS_STOPWATCH) { resetTimer(); return; }
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
    running = !running;
    btn.textContent = running ? 'Pause' : 'Resume';
    btn.className = running ? 'ctrl' : 'ctrl primary';
    if (running) {
      interval = setInterval(tick, 1000);
    } else {
      clearInterval(interval);
    }
  }

  function tick() {
    if (IS_STOPWATCH) {
      elapsed++;
      updateDisplay();
    } else {
      remaining--;
      updateDisplay();
      if (remaining <= 0) {
        remaining = 0;
        clearInterval(interval);
        running = false;
        finished = true;
        btn.textContent = 'Reset';
        btn.className = 'ctrl primary';
        msg.classList.add('show');
        beep();
      }
    }
  }

  function resetTimer() {
    clearInterval(interval);
    running = false;
    finished = false;
    remaining = IS_STOPWATCH ? 0 : INITIAL_SECONDS;
    elapsed = 0;
    btn.textContent = 'Start';
    btn.className = 'ctrl primary';
    msg.classList.remove('show');
    ring.style.stroke = '#6366f1';
    updateDisplay();
  }

  updateDisplay();
</script>
</body>
</html>`;
}
