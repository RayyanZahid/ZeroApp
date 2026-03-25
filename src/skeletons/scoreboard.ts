export function scoreboardSkeleton(params: { teams: string[] }): string {
  const { teams = ['Team A', 'Team B'] } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Scoreboard</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2rem;padding:2rem}
  h1{font-size:1rem;color:rgba(255,255,255,.35);letter-spacing:.15em;text-transform:uppercase}
  .board{display:flex;gap:2rem;flex-wrap:wrap;justify-content:center}
  .team{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:2rem 2.5rem;display:flex;flex-direction:column;align-items:center;gap:1rem;min-width:180px}
  .team-name{font-size:1rem;font-weight:600;color:rgba(255,255,255,.6);letter-spacing:.04em}
  .score{font-size:5rem;font-weight:800;font-variant-numeric:tabular-nums;color:#6366f1;line-height:1}
  .btns{display:flex;gap:8px}
  .btns button{width:44px;height:44px;border-radius:10px;border:1px solid rgba(99,102,241,.3);background:rgba(99,102,241,.1);color:#6366f1;font-size:1.4rem;font-weight:700;cursor:pointer;font-family:inherit;transition:all .15s;display:flex;align-items:center;justify-content:center}
  .btns button:hover{background:rgba(99,102,241,.25)}
  .btns button:active{transform:scale(.92)}
  .reset{background:none;border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.35);padding:8px 20px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit;transition:all .2s}
  .reset:hover{background:rgba(255,255,255,.06);color:rgba(255,255,255,.6)}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Scoreboard</h1>
<div class="board" id="board"></div>
<button class="reset" onclick="resetAll()">Reset Scores</button>
<script>
  const teams = ${JSON.stringify(teams)};
  const scores = teams.map(()=>0);
  const board = document.getElementById('board');

  function render(){
    board.innerHTML = teams.map((name,i)=>\`
      <div class="team">
        <div class="team-name">\${name}</div>
        <div class="score" id="s\${i}">\${scores[i]}</div>
        <div class="btns">
          <button onclick="add(\${i},-1)">-</button>
          <button onclick="add(\${i},1)">+</button>
        </div>
      </div>\`).join('');
  }

  function add(i,d){
    scores[i]=Math.max(0,scores[i]+d);
    const el=document.getElementById('s'+i);
    el.textContent=scores[i];
    el.style.transform='scale(1.15)';
    setTimeout(()=>el.style.transform='scale(1)',150);
  }

  function resetAll(){scores.fill(0);render();}
  render();
</script>
</body>
</html>`;
}
