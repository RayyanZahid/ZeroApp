export function snakeSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Snake</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
canvas{border:1px solid rgba(255,255,255,.12);border-radius:8px}
#score{font-size:18px;margin-bottom:12px;color:rgba(255,255,255,.7)}
#score span{color:#6366f1;font-weight:700}
#overlay{position:absolute;display:none;flex-direction:column;align-items:center;gap:12px;background:rgba(10,10,10,.92);padding:32px 48px;border-radius:12px;border:1px solid rgba(255,255,255,.1)}
#overlay h2{color:#6366f1;font-size:24px}
#overlay p{color:rgba(255,255,255,.6);font-size:14px}
#restartBtn{background:#6366f1;color:#fff;border:none;padding:8px 24px;border-radius:6px;cursor:pointer;font-size:14px}
#restartBtn:hover{background:#4f46e5}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="score">Score: <span id="sc">0</span></div>
<div style="position:relative;display:flex;align-items:center;justify-content:center">
<canvas id="c" width="400" height="400"></canvas>
<div id="overlay"><h2>Game Over</h2><p>Score: <span id="fs">0</span></p><button id="restartBtn" onclick="init()">Restart</button></div>
</div>
<p style="margin-top:12px;color:rgba(255,255,255,.3);font-size:12px">Arrow keys to move</p>
<script>
const ctx=document.getElementById('c').getContext('2d'),G=20,S=400/G;
let snake,dir,food,score,running,loop;
function init(){
  document.getElementById('overlay').style.display='none';
  snake=[{x:10,y:10}];dir={x:1,y:0};score=0;running=true;
  document.getElementById('sc').textContent='0';
  placeFood();clearInterval(loop);loop=setInterval(tick,100);
}
function placeFood(){
  do{food={x:Math.floor(Math.random()*G),y:Math.floor(Math.random()*G)}}
  while(snake.some(s=>s.x===food.x&&s.y===food.y));
}
function tick(){
  if(!running)return;
  const h={x:snake[0].x+dir.x,y:snake[0].y+dir.y};
  if(h.x<0||h.x>=G||h.y<0||h.y>=G||snake.some(s=>s.x===h.x&&s.y===h.y)){
    running=false;clearInterval(loop);
    document.getElementById('fs').textContent=score;
    document.getElementById('overlay').style.display='flex';return;
  }
  snake.unshift(h);
  if(h.x===food.x&&h.y===food.y){score++;document.getElementById('sc').textContent=score;placeFood();}
  else snake.pop();
  draw();
}
function draw(){
  ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,400,400);
  ctx.fillStyle='#6366f1';
  snake.forEach((s,i)=>{
    const a=1-i/snake.length*.5;
    ctx.globalAlpha=a;ctx.beginPath();ctx.roundRect(s.x*S+1,s.y*S+1,S-2,S-2,4);ctx.fill();
  });
  ctx.globalAlpha=1;ctx.fillStyle='#f43f5e';
  ctx.beginPath();ctx.arc(food.x*S+S/2,food.y*S+S/2,S/2-2,0,Math.PI*2);ctx.fill();
}
document.addEventListener('keydown',e=>{
  const map={ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0}};
  const d=map[e.key];if(d&&(d.x+dir.x!==0||d.y+dir.y!==0)){dir=d;e.preventDefault();}
});
init();
</script></body></html>`;
}
