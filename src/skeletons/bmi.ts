export function bmiSkeleton(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>BMI Calculator</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.5rem;padding:2rem}
  .card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:2rem;width:100%;max-width:380px;display:flex;flex-direction:column;gap:1.2rem}
  h1{font-size:1.3rem;font-weight:700;text-align:center}
  .toggle{display:flex;background:rgba(255,255,255,.06);border-radius:8px;overflow:hidden}
  .toggle button{flex:1;padding:8px;background:none;border:none;color:rgba(255,255,255,.4);font-family:inherit;font-size:13px;cursor:pointer;transition:all .2s}
  .toggle button.active{background:#6366f1;color:#fff}
  .field{display:flex;flex-direction:column;gap:4px}
  .field label{font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em}
  .field input{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;color:#fafafa;font-size:1rem;font-family:inherit;outline:none;transition:border-color .2s}
  .field input:focus{border-color:#6366f1}
  .row{display:flex;gap:.8rem}
  .row .field{flex:1}
  .result{text-align:center;padding:1.2rem;border-radius:12px;background:rgba(99,102,241,.08);display:none;flex-direction:column;gap:.3rem}
  .bmi-val{font-size:2.8rem;font-weight:700;font-variant-numeric:tabular-nums}
  .bmi-cat{font-size:1rem;font-weight:600;letter-spacing:.04em}
  .gauge{height:8px;border-radius:4px;background:linear-gradient(to right,#22c55e,#eab308,#f97316,#ef4444);position:relative;margin-top:.5rem}
  .gauge-dot{position:absolute;top:-4px;width:16px;height:16px;border-radius:50%;background:#fff;border:2px solid #0a0a0a;transform:translateX(-50%);transition:left .4s}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="card">
  <h1>BMI Calculator</h1>
  <div class="toggle"><button class="active" onclick="setUnit('metric')">Metric</button><button onclick="setUnit('imperial')">Imperial</button></div>
  <div id="metricFields">
    <div class="field"><label>Height (cm)</label><input type="number" id="cm" oninput="calc()" placeholder="170"></div>
    <div class="field" style="margin-top:.8rem"><label>Weight (kg)</label><input type="number" id="kg" oninput="calc()" placeholder="70"></div>
  </div>
  <div id="imperialFields" style="display:none">
    <div class="row"><div class="field"><label>Feet</label><input type="number" id="ft" oninput="calc()" placeholder="5"></div><div class="field"><label>Inches</label><input type="number" id="in" oninput="calc()" placeholder="9"></div></div>
    <div class="field" style="margin-top:.8rem"><label>Weight (lbs)</label><input type="number" id="lbs" oninput="calc()" placeholder="154"></div>
  </div>
  <div class="result" id="result">
    <div class="bmi-val" id="bmiVal">--</div>
    <div class="bmi-cat" id="bmiCat"></div>
    <div class="gauge"><div class="gauge-dot" id="dot"></div></div>
  </div>
</div>
<script>
  let unit='metric';
  function setUnit(u){
    unit=u;
    document.querySelectorAll('.toggle button').forEach((b,i)=>b.classList.toggle('active',(i===0&&u==='metric')||(i===1&&u==='imperial')));
    document.getElementById('metricFields').style.display=u==='metric'?'block':'none';
    document.getElementById('imperialFields').style.display=u==='imperial'?'block':'none';
    calc();
  }
  function calc(){
    let h,w;
    if(unit==='metric'){h=parseFloat(document.getElementById('cm').value)/100;w=parseFloat(document.getElementById('kg').value);}
    else{const ft=parseFloat(document.getElementById('ft').value)||0;const inc=parseFloat(document.getElementById('in').value)||0;h=(ft*12+inc)*0.0254;w=parseFloat(document.getElementById('lbs').value)*0.453592;}
    if(!h||!w||h<=0||w<=0){document.getElementById('result').style.display='none';return;}
    const bmi=w/(h*h);
    document.getElementById('result').style.display='flex';
    document.getElementById('bmiVal').textContent=bmi.toFixed(1);
    let cat,col;
    if(bmi<18.5){cat='Underweight';col='#3b82f6';}else if(bmi<25){cat='Normal';col='#22c55e';}else if(bmi<30){cat='Overweight';col='#f59e0b';}else{cat='Obese';col='#ef4444';}
    const catEl=document.getElementById('bmiCat');catEl.textContent=cat;catEl.style.color=col;
    const pct=Math.min(Math.max((bmi-15)/25,0),1)*100;
    document.getElementById('dot').style.left=pct+'%';
  }
</script>
</body>
</html>`;
}
