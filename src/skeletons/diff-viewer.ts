export function diffViewerSkeleton(params: { left?: string; right?: string }): string {
  const { left = '', right = '' } = params;
  const safeL = left.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  const safeR = right.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Diff Viewer</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.inputs{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%;max-width:900px}
.input-card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.input-header{padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.06);font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:rgba(250,250,250,.3);font-weight:600}
textarea{flex:1;width:100%;background:transparent;border:none;color:#fafafa;font-family:'Menlo','Monaco','Courier New',monospace;font-size:12px;padding:12px 14px;resize:none;outline:none;min-height:140px;line-height:1.6}
.actions{display:flex;gap:8px;align-items:center;width:100%;max-width:900px}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:7px 18px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.btn.primary{background:#6366f1;border-color:#6366f1;color:#fff}
.btn.primary:hover{background:#4f46e5}
.stats{font-size:11px;color:rgba(250,250,250,.3);flex:1;text-align:right}
.diff-card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:14px;width:100%;max-width:900px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,.5)}
.diff-header{padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.06);font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:rgba(250,250,250,.3);font-weight:600}
.diff-body{font-family:'Menlo','Monaco','Courier New',monospace;font-size:12px;line-height:1.7;overflow-x:auto;max-height:50vh;overflow-y:auto}
.diff-line{display:flex;padding:0 14px;min-height:22px}
.diff-line.add{background:rgba(34,197,94,.08)}
.diff-line.del{background:rgba(239,68,68,.08)}
.diff-line.mod{background:rgba(250,204,21,.06)}
.ln{width:36px;text-align:right;padding-right:10px;color:rgba(250,250,250,.15);user-select:none;flex-shrink:0;font-size:11px;line-height:1.7}
.ln2{width:36px;text-align:right;padding-right:14px;color:rgba(250,250,250,.15);user-select:none;flex-shrink:0;font-size:11px;line-height:1.7}
.sign{width:16px;flex-shrink:0;font-weight:700;line-height:1.7}
.sign.add{color:#22c55e}
.sign.del{color:#ef4444}
.sign.mod{color:#facc15}
.content{flex:1;white-space:pre;line-height:1.7}
.empty{text-align:center;padding:32px;color:rgba(250,250,250,.2);font-size:13px;font-family:system-ui}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Diff Viewer</h1>
<div class="inputs">
  <div class="input-card"><div class="input-header">Original</div><textarea id="leftIn" placeholder="Paste original text..." spellcheck="false"></textarea></div>
  <div class="input-card"><div class="input-header">Modified</div><textarea id="rightIn" placeholder="Paste modified text..." spellcheck="false"></textarea></div>
</div>
<div class="actions">
  <button class="btn primary" onclick="diff()">Compare</button>
  <button class="btn" onclick="swap()">Swap</button>
  <button class="btn" onclick="clearAll()">Clear</button>
  <span class="stats" id="stats"></span>
</div>
<div class="diff-card">
  <div class="diff-header">Diff Output</div>
  <div class="diff-body" id="diffOut"><div class="empty">Enter two texts and click Compare</div></div>
</div>
<script>
const leftIn=document.getElementById('leftIn');
const rightIn=document.getElementById('rightIn');
const diffOut=document.getElementById('diffOut');
const statsEl=document.getElementById('stats');
const ctx=window.__ZERO_CONTEXT__||{};
if(ctx.text)leftIn.value=ctx.text;
if(!leftIn.value)leftIn.value=\`${safeL}\`;
rightIn.value=\`${safeR}\`;

function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

function lcs(a,b){
  const m=a.length,n=b.length;
  const dp=Array.from({length:m+1},()=>new Int16Array(n+1));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
    if(a[i-1]===b[j-1])dp[i][j]=dp[i-1][j-1]+1;
    else dp[i][j]=Math.max(dp[i-1][j],dp[i][j-1]);
  }
  const result=[];let i=m,j=n;
  while(i>0&&j>0){
    if(a[i-1]===b[j-1]){result.unshift({type:'eq',l:i,r:j,text:a[i-1]});i--;j--}
    else if(dp[i-1][j]>=dp[i][j-1]){result.unshift({type:'del',l:i,text:a[i-1]});i--}
    else{result.unshift({type:'add',r:j,text:b[j-1]});j--}
  }
  while(i>0){result.unshift({type:'del',l:i,text:a[i-1]});i--}
  while(j>0){result.unshift({type:'add',r:j,text:b[j-1]});j--}
  return result;
}

function diff(){
  const a=leftIn.value.split('\\n'),b=rightIn.value.split('\\n');
  const ops=lcs(a,b);
  let adds=0,dels=0,html='';
  ops.forEach(op=>{
    if(op.type==='eq'){
      html+='<div class="diff-line"><span class="ln">'+(op.l||'')+'</span><span class="ln2">'+(op.r||'')+'</span><span class="sign"> </span><span class="content">'+esc(op.text)+'</span></div>';
    }else if(op.type==='del'){
      dels++;
      html+='<div class="diff-line del"><span class="ln">'+(op.l||'')+'</span><span class="ln2"></span><span class="sign del">-</span><span class="content">'+esc(op.text)+'</span></div>';
    }else{
      adds++;
      html+='<div class="diff-line add"><span class="ln"></span><span class="ln2">'+(op.r||'')+'</span><span class="sign add">+</span><span class="content">'+esc(op.text)+'</span></div>';
    }
  });
  if(!html)html='<div class="empty">No differences found</div>';
  diffOut.innerHTML=html;
  statsEl.textContent=adds+' additions, '+dels+' deletions, '+(ops.length-adds-dels)+' unchanged';
}

function swap(){const t=leftIn.value;leftIn.value=rightIn.value;rightIn.value=t}
function clearAll(){leftIn.value='';rightIn.value='';diffOut.innerHTML='<div class="empty">Enter two texts and click Compare</div>';statsEl.textContent=''}

if(leftIn.value.trim()||rightIn.value.trim())diff();
</script></body></html>`;
}
