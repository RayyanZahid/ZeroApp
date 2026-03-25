export function compoundInterestSkeleton(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Compound Interest</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem;gap:1rem}
  .card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:2rem;width:100%;max-width:440px;display:flex;flex-direction:column;gap:1rem}
  h1{font-size:1.3rem;font-weight:700;text-align:center}
  .row{display:flex;gap:.8rem}
  .row .field{flex:1}
  .field label{font-size:.8rem;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:.1em;display:block;margin-bottom:4px}
  .field input,.field select{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 12px;color:#fafafa;font-size:1rem;font-family:inherit;outline:none}
  .field input:focus,.field select:focus{border-color:#6366f1}
  .field select option{background:#1a1a1a}
  .results{display:flex;justify-content:center;gap:2rem;padding:1rem 0}
  .res{text-align:center}
  .res .val{font-size:1.8rem;font-weight:700;color:#6366f1;font-variant-numeric:tabular-nums}
  .res .lbl{font-size:.75rem;color:rgba(255,255,255,.35);text-transform:uppercase;letter-spacing:.08em;margin-top:2px}
  canvas{width:100%;max-width:440px;height:200px;border-radius:12px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06)}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="card">
  <h1>Compound Interest</h1>
  <div class="row">
    <div class="field"><label>Principal ($)</label><input type="number" id="principal" value="10000" oninput="calc()"></div>
    <div class="field"><label>Rate (%)</label><input type="number" id="rate" value="7" step="0.1" oninput="calc()"></div>
  </div>
  <div class="row">
    <div class="field"><label>Years</label><input type="number" id="years" value="10" oninput="calc()"></div>
    <div class="field"><label>Compounds / yr</label><select id="freq" onchange="calc()"><option value="1">Annually</option><option value="4">Quarterly</option><option value="12" selected>Monthly</option><option value="365">Daily</option></select></div>
  </div>
  <div class="results">
    <div class="res"><div class="val" id="finalAmt">--</div><div class="lbl">Final Amount</div></div>
    <div class="res"><div class="val" id="earned">--</div><div class="lbl">Interest Earned</div></div>
  </div>
</div>
<canvas id="chart" width="440" height="200"></canvas>
<script>
  function fmt(n){return '$'+n.toLocaleString('en-US',{maximumFractionDigits:0});}
  function calc(){
    const P=parseFloat(document.getElementById('principal').value)||0;
    const r=(parseFloat(document.getElementById('rate').value)||0)/100;
    const t=parseInt(document.getElementById('years').value)||0;
    const n=parseInt(document.getElementById('freq').value)||12;
    if(!P||!t){return;}
    const A=P*Math.pow(1+r/n,n*t);
    document.getElementById('finalAmt').textContent=fmt(A);
    document.getElementById('earned').textContent=fmt(A-P);
    drawChart(P,r,n,t);
  }
  function drawChart(P,r,n,t){
    const c=document.getElementById('chart');
    const ctx=c.getContext('2d');
    const W=c.width,H=c.height;
    ctx.clearRect(0,0,W,H);
    const pts=[];
    for(let y=0;y<=t;y++) pts.push(P*Math.pow(1+r/n,n*y));
    const maxV=Math.max(...pts);
    const pad={t:20,b:30,l:50,r:20};
    const gW=W-pad.l-pad.r,gH=H-pad.t-pad.b;
    // grid
    ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=1;
    for(let i=0;i<5;i++){const y=pad.t+gH*i/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(W-pad.r,y);ctx.stroke();}
    // labels
    ctx.fillStyle='rgba(255,255,255,.3)';ctx.font='11px system-ui';ctx.textAlign='right';
    for(let i=0;i<5;i++){const v=maxV*(1-i/4);ctx.fillText(fmt(v),pad.l-6,pad.t+gH*i/4+4);}
    ctx.textAlign='center';
    const step=Math.max(1,Math.floor(t/6));
    for(let y=0;y<=t;y+=step){ctx.fillText('Y'+y,pad.l+gW*y/t,H-8);}
    // line
    ctx.beginPath();ctx.strokeStyle='#6366f1';ctx.lineWidth=2.5;ctx.lineJoin='round';
    pts.forEach((v,i)=>{const x=pad.l+gW*i/t;const y=pad.t+gH*(1-v/maxV);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
    ctx.stroke();
    // fill
    const last=pts.length-1;
    ctx.lineTo(pad.l+gW,pad.t+gH);ctx.lineTo(pad.l,pad.t+gH);ctx.closePath();
    ctx.fillStyle='rgba(99,102,241,.1)';ctx.fill();
  }
  calc();
</script>
</body>
</html>`;
}
