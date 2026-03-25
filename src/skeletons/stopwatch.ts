export default function stopwatch(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;padding-top:60px;height:100vh;overflow-y:auto}
.time{font-size:72px;font-weight:200;font-variant-numeric:tabular-nums;
  font-family:'SF Mono',SFMono-Regular,Consolas,monospace;letter-spacing:2px}
.ms{font-size:36px;color:rgba(255,255,255,.4)}
.actions{display:flex;gap:12px;margin-top:32px}
.btn{width:72px;height:72px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:13px;font-weight:600;cursor:pointer;border:2px solid;transition:all .15s;
  font-family:system-ui}
.btn.start{background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.3);color:#22c55e}
.btn.start:hover{background:rgba(34,197,94,.2)}
.btn.stop{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.3);color:#ef4444}
.btn.stop:hover{background:rgba(239,68,68,.2)}
.btn.lap{background:rgba(99,102,241,.12);border-color:rgba(99,102,241,.3);color:#6366f1}
.btn.lap:hover{background:rgba(99,102,241,.2)}
.btn.reset{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.1);color:rgba(255,255,255,.5)}
.laps{margin-top:28px;width:280px}
.lap-item{display:flex;justify-content:space-between;padding:8px 0;
  border-bottom:1px solid rgba(255,255,255,.06);font-size:14px;
  font-family:'SF Mono',SFMono-Regular,Consolas,monospace}
.lap-label{color:rgba(255,255,255,.4)}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="time" id="display">00:00<span class="ms">.00</span></div>
<div class="actions" id="actions"></div>
<div class="laps" id="laps"></div>
<script>
let running = false, elapsed = 0, startTime = 0, rafId = null, laps = [];

function fmt(ms) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0') +
    '<span class="ms">.' + String(cs).padStart(2,'0') + '</span>';
}
function tick() {
  elapsed = Date.now() - startTime;
  document.getElementById('display').innerHTML = fmt(elapsed);
  rafId = requestAnimationFrame(tick);
}
function start() {
  running = true; startTime = Date.now() - elapsed;
  tick(); renderButtons();
}
function stop() {
  running = false; cancelAnimationFrame(rafId);
  renderButtons();
  window.parent.postMessage({type:'context', data:{elapsed, laps}}, '*');
}
function lap() {
  laps.unshift(elapsed);
  const el = document.getElementById('laps');
  const d = document.createElement('div');
  d.className = 'lap-item';
  d.innerHTML = '<span class="lap-label">Lap ' + laps.length + '</span><span>' +
    fmt(elapsed).replace(/<[^>]+>/g,'') + '</span>';
  el.prepend(d);
}
function reset() {
  running = false; elapsed = 0; laps = [];
  cancelAnimationFrame(rafId);
  document.getElementById('display').innerHTML = fmt(0);
  document.getElementById('laps').innerHTML = '';
  renderButtons();
}
function btn(cls, label, fn) {
  return '<button class="btn '+cls+'" onclick="'+fn+'()">'+label+'</button>';
}
function renderButtons() {
  const el = document.getElementById('actions');
  if (!running && elapsed === 0) {
    el.innerHTML = btn('start','Start','start');
  } else if (running) {
    el.innerHTML = btn('lap','Lap','lap') + btn('stop','Stop','stop');
  } else {
    el.innerHTML = btn('reset','Reset','reset') + btn('start','Resume','start');
  }
}
renderButtons();
</script></body></html>`;
}
