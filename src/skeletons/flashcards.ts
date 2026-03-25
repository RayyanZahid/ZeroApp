export function flashcardsSkeleton(params: { title?: string }): string {
  const { title = 'Flashcards' } = params;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:60px 24px 24px}
  button.done-btn{position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999}
  h1{font-size:1.3rem;font-weight:700;margin-bottom:20px}
  .ca{width:100%;max-width:460px;perspective:800px;margin-bottom:20px}
  .card{width:100%;min-height:240px;position:relative;cursor:pointer;transform-style:preserve-3d;transition:transform 0.5s;border-radius:16px}
  .card.fl{transform:rotateY(180deg)}
  .face{position:absolute;inset:0;backface-visibility:hidden;display:flex;align-items:center;justify-content:center;padding:32px;border-radius:16px;font-size:1.2rem;line-height:1.6;text-align:center;word-break:break-word}
  .front{background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.2)}
  .back{background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);transform:rotateY(180deg)}
  .clbl{position:absolute;top:12px;left:16px;font-size:10px;text-transform:uppercase;letter-spacing:0.1em;opacity:0.4}
  .nav{display:flex;gap:12px;align-items:center;margin-bottom:24px}
  .nav button{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:#fafafa;width:40px;height:40px;border-radius:10px;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center}
  .nav button:hover{background:rgba(99,102,241,0.15)} .nav button:disabled{opacity:0.2;cursor:default}
  .nav .ctr{font-size:13px;color:rgba(255,255,255,0.35);min-width:80px;text-align:center}
  .del{background:rgba(239,68,68,0.1)!important;border:1px solid rgba(239,68,68,0.2)!important;color:#fca5a5!important}
  .del:hover{background:rgba(239,68,68,0.25)!important}
  .hint{font-size:12px;color:rgba(255,255,255,0.2);margin-bottom:24px}
  .af{width:100%;max-width:460px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:16px}
  .af h3{font-size:13px;font-weight:600;margin-bottom:12px;color:rgba(255,255,255,0.5)}
  .af input{width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#fafafa;padding:10px 14px;border-radius:8px;font-size:13px;font-family:inherit;outline:none;margin-bottom:8px}
  .af input:focus{border-color:#6366f1} .af input::placeholder{color:rgba(255,255,255,0.15)}
  .row{display:flex;gap:8px}
  .af button.ab{background:#6366f1;border:none;color:#fff;padding:10px 20px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
  .af button.ab:hover{background:#5254cc}
  .empty{color:rgba(255,255,255,0.2);font-size:14px;padding:60px 0;text-align:center}
</style></head><body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<h1>${title}</h1>
<div class="ca" id="ca"></div>
<div class="nav" id="nav"></div>
<div class="hint" id="hint"></div>
<div class="af">
  <h3>Add New Card</h3>
  <input id="fi" placeholder="Front (question)"/>
  <div class="row">
    <input id="bi" placeholder="Back (answer)" style="margin-bottom:0"/>
    <button class="ab" onclick="add()">Add</button>
  </div>
</div>
<script>
  let cards=[], idx=0, flipped=false;
  const ctx=window.__ZERO_CONTEXT__;
  if(ctx&&ctx.data&&ctx.data.cards) cards=ctx.data.cards;
  function sync(){window.parent.postMessage({type:'context',data:{data:{cards}}},'*')}
  function add(){
    const f=document.getElementById('fi'),b=document.getElementById('bi');
    if(!f.value.trim()||!b.value.trim())return;
    cards.push({front:f.value.trim(),back:b.value.trim(),id:Date.now()});
    f.value='';b.value='';idx=cards.length-1;flipped=false;render();sync();
  }
  function del(){if(!cards.length)return;cards.splice(idx,1);if(idx>=cards.length)idx=Math.max(0,cards.length-1);flipped=false;render();sync()}
  function flip(){flipped=!flipped;render()}
  function prev(){if(idx>0){idx--;flipped=false;render()}}
  function next(){if(idx<cards.length-1){idx++;flipped=false;render()}}
  function render(){
    const ca=document.getElementById('ca'),nav=document.getElementById('nav'),hint=document.getElementById('hint');
    if(!cards.length){ca.innerHTML='<div class="empty">Add your first flashcard below</div>';nav.innerHTML='';hint.textContent='';return}
    const c=cards[idx], esc=s=>s.replace(/</g,'&lt;');
    ca.innerHTML='<div class="card '+(flipped?'fl':'')+'" onclick="flip()" style="min-height:240px"><div class="face front"><span class="clbl">Front</span>'+esc(c.front)+'</div><div class="face back"><span class="clbl">Back</span>'+esc(c.back)+'</div></div>';
    nav.innerHTML='<button onclick="prev()" '+(idx===0?'disabled':'')+'>&#8592;</button><span class="ctr">'+(idx+1)+' / '+cards.length+'</span><button onclick="next()" '+(idx===cards.length-1?'disabled':'')+'>&#8594;</button><button class="del" onclick="del()">Delete</button>';
    hint.textContent='Click card to flip';
  }
  document.getElementById('bi').addEventListener('keydown',e=>{if(e.key==='Enter')add()});
  document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='ArrowLeft')prev();if(e.key==='ArrowRight')next();if(e.key===' '){e.preventDefault();flip()}});
  render();
</script></body></html>`;
}
