export function breathingSkeleton(params: { pattern: '4-7-8' | 'box' }): string {
  const { pattern = '4-7-8' } = params;
  const phases = pattern === 'box'
    ? JSON.stringify([{label:'Breathe In',dur:4},{label:'Hold',dur:4},{label:'Breathe Out',dur:4},{label:'Hold',dur:4}])
    : JSON.stringify([{label:'Breathe In',dur:4},{label:'Hold',dur:7},{label:'Breathe Out',dur:8}]);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Breathing - ${pattern}</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.5rem;overflow:hidden}
  .pattern-label{font-size:.85rem;color:rgba(250,250,250,.4);letter-spacing:.15em;text-transform:uppercase}
  .circle-wrap{position:relative;width:220px;height:220px;display:flex;align-items:center;justify-content:center}
  .circle{width:80px;height:80px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,.6),rgba(99,102,241,.15));box-shadow:0 0 60px rgba(99,102,241,.3);transition:transform ease-in-out,box-shadow ease-in-out}
  .phase{font-size:1.4rem;font-weight:600;letter-spacing:.04em;min-height:2rem}
  .counter{font-size:2.8rem;font-weight:700;font-variant-numeric:tabular-nums;color:#6366f1}
  .start-btn{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.35);color:#6366f1;padding:10px 28px;border-radius:10px;cursor:pointer;font-size:14px;font-weight:600;font-family:inherit;transition:background .2s}
  .start-btn:hover{background:rgba(99,102,241,.25)}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="pattern-label">${pattern} breathing</div>
<div class="circle-wrap"><div class="circle" id="circle"></div></div>
<div class="phase" id="phase"></div>
<div class="counter" id="counter"></div>
<button class="start-btn" id="startBtn" onclick="startBreathing()">Begin</button>
<script>
  const phases = ${phases};
  const circle = document.getElementById('circle');
  const phaseEl = document.getElementById('phase');
  const counterEl = document.getElementById('counter');
  const startBtn = document.getElementById('startBtn');
  let running = false, timer = null;

  function animatePhase(idx) {
    if (!running) return;
    const p = phases[idx % phases.length];
    phaseEl.textContent = p.label;
    const isIn = p.label.includes('In');
    const isOut = p.label.includes('Out');
    circle.style.transitionDuration = p.dur + 's';
    if (isIn) { circle.style.transform = 'scale(2.6)'; circle.style.boxShadow = '0 0 100px rgba(99,102,241,.5)'; }
    else if (isOut) { circle.style.transform = 'scale(1)'; circle.style.boxShadow = '0 0 40px rgba(99,102,241,.2)'; }
    let count = p.dur;
    counterEl.textContent = count;
    timer = setInterval(() => {
      count--;
      if (count <= 0) { clearInterval(timer); animatePhase(idx + 1); }
      else counterEl.textContent = count;
    }, 1000);
  }

  function startBreathing() {
    if (running) { running = false; clearInterval(timer); startBtn.textContent = 'Begin'; phaseEl.textContent = ''; counterEl.textContent = ''; circle.style.transform = 'scale(1)'; return; }
    running = true;
    startBtn.textContent = 'Stop';
    animatePhase(0);
  }
</script>
</body>
</html>`;
}
