export function voteSkeleton(params: { question: string; options: string[] }): string {
  const { question = 'What do you prefer?', options = ['Option A', 'Option B', 'Option C'] } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Vote</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2rem;gap:1.5rem}
  .question{font-size:1.5rem;font-weight:700;text-align:center;max-width:500px;line-height:1.4}
  .options{display:flex;flex-direction:column;gap:10px;width:100%;max-width:420px}
  .opt-btn{background:rgba(99,102,241,.08);border:1px solid rgba(99,102,241,.2);color:#fafafa;padding:14px 18px;border-radius:12px;cursor:pointer;font-size:1rem;font-family:inherit;font-weight:500;text-align:left;transition:all .2s;display:flex;align-items:center;gap:12px}
  .opt-btn:hover{background:rgba(99,102,241,.18);border-color:rgba(99,102,241,.4)}
  .opt-btn:active{transform:scale(.98)}
  .results{width:100%;max-width:420px;display:flex;flex-direction:column;gap:12px}
  .res-row{display:flex;flex-direction:column;gap:4px}
  .res-header{display:flex;justify-content:space-between;font-size:.9rem}
  .res-name{font-weight:600}
  .res-stats{color:rgba(255,255,255,.5);font-variant-numeric:tabular-nums}
  .bar-bg{height:32px;background:rgba(255,255,255,.06);border-radius:8px;overflow:hidden;position:relative}
  .bar-fill{height:100%;background:linear-gradient(90deg,#6366f1,#818cf8);border-radius:8px;transition:width .4s ease;min-width:0}
  .bar-count{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:.8rem;font-weight:600;color:rgba(255,255,255,.5)}
  .total{text-align:center;font-size:.85rem;color:rgba(255,255,255,.3);margin-top:.5rem}
  .reset{background:none;border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.35);padding:8px 20px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit;transition:all .2s}
  .reset:hover{background:rgba(255,255,255,.06);color:rgba(255,255,255,.6)}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="question">${question}</div>
<div class="options" id="options"></div>
<div class="results" id="results"></div>
<div class="total" id="total"></div>
<button class="reset" onclick="resetVotes()">Reset Votes</button>
<script>
  const opts = ${JSON.stringify(options)};
  const votes = opts.map(()=>0);
  const colors = ['#6366f1','#8b5cf6','#a78bfa','#c4b5fd','#7c3aed'];

  function render(){
    const total = votes.reduce((a,b)=>a+b,0);
    document.getElementById('options').innerHTML = opts.map((o,i)=>
      '<button class="opt-btn" onclick="vote('+i+')">'+o+'</button>').join('');
    document.getElementById('results').innerHTML = opts.map((o,i)=>{
      const pct = total ? (votes[i]/total*100) : 0;
      const c = colors[i % colors.length];
      return '<div class="res-row"><div class="res-header"><span class="res-name">'+o+'</span><span class="res-stats">'+pct.toFixed(1)+'%</span></div><div class="bar-bg"><div class="bar-fill" style="width:'+pct+'%;background:'+c+'"></div><div class="bar-count">'+votes[i]+'</div></div></div>';
    }).join('');
    document.getElementById('total').textContent = total + ' vote' + (total!==1?'s':'') + ' total';
  }

  function vote(i){ votes[i]++; render(); }
  function resetVotes(){ votes.fill(0); render(); }
  render();
</script>
</body>
</html>`;
}
