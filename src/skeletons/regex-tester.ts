export function regexTesterSkeleton(params: { regex?: string; testString?: string }): string {
  const { regex = '', testString = '' } = params;
  const safeRegex = regex.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  const safeTest = testString.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Regex Tester</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;width:100%;max-width:700px;display:flex;flex-direction:column;gap:14px;box-shadow:0 16px 48px rgba(0,0,0,.5)}
label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(250,250,250,.35);font-weight:600}
input[type=text],textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#fafafa;padding:10px 14px;border-radius:10px;font-family:'Menlo','Monaco','Courier New',monospace;font-size:13px;outline:none;transition:border-color .2s}
input:focus,textarea:focus{border-color:#6366f1}
textarea{min-height:120px;resize:vertical;line-height:1.6}
.flags{display:flex;gap:10px;align-items:center}
.flags label{display:flex;align-items:center;gap:4px;cursor:pointer;color:rgba(250,250,250,.5);font-size:12px;text-transform:none;letter-spacing:0}
.flags input[type=checkbox]{accent-color:#6366f1}
.stats{display:flex;gap:16px;flex-wrap:wrap}
.stat{background:rgba(99,102,241,.08);border:1px solid rgba(99,102,241,.2);border-radius:8px;padding:6px 14px;font-size:12px;color:#a5b4fc;font-weight:600}
.output{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:14px;font-family:'Menlo','Monaco','Courier New',monospace;font-size:13px;line-height:1.7;min-height:60px;white-space:pre-wrap;word-break:break-all}
.hl{background:rgba(99,102,241,.35);border-radius:3px;padding:1px 0}
.groups{font-size:12px;color:rgba(250,250,250,.5);display:flex;flex-direction:column;gap:4px}
.groups span{color:#a5b4fc;font-family:'Menlo',monospace}
.err{color:#f87171;font-size:12px}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Regex Tester</h1>
<div class="card">
  <div><label>Regular Expression</label><input type="text" id="regexInput" placeholder="e.g. \\d+|[a-z]+" spellcheck="false"></div>
  <div class="flags">
    <label><input type="checkbox" id="fG" checked> global</label>
    <label><input type="checkbox" id="fI"> ignore case</label>
    <label><input type="checkbox" id="fM"> multiline</label>
    <label><input type="checkbox" id="fS"> dotAll</label>
  </div>
  <div><label>Test String</label><textarea id="testInput" placeholder="Enter text to test against..." spellcheck="false"></textarea></div>
  <div class="stats" id="stats"></div>
  <div id="errMsg" class="err"></div>
  <label>Matches</label>
  <div class="output" id="output"></div>
  <div class="groups" id="groups"></div>
</div>
<script>
const rIn=document.getElementById('regexInput');
const tIn=document.getElementById('testInput');
const out=document.getElementById('output');
const stats=document.getElementById('stats');
const grp=document.getElementById('groups');
const errEl=document.getElementById('errMsg');
const ctx=window.__ZERO_CONTEXT__||{};
if(ctx.text)rIn.value=ctx.text;
rIn.value=rIn.value||\`${safeRegex}\`;
tIn.value=\`${safeTest}\`;

function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

function run(){
  const pat=rIn.value;const str=tIn.value;
  errEl.textContent='';stats.innerHTML='';out.innerHTML='';grp.innerHTML='';
  if(!pat){out.textContent=esc(str);return}
  let flags='';
  if(document.getElementById('fG').checked)flags+='g';
  if(document.getElementById('fI').checked)flags+='i';
  if(document.getElementById('fM').checked)flags+='m';
  if(document.getElementById('fS').checked)flags+='s';
  let re;
  try{re=new RegExp(pat,flags)}catch(e){errEl.textContent=e.message;out.textContent=esc(str);return}
  const matches=[];let m;const reG=new RegExp(pat,flags.includes('g')?flags:flags+'g');
  while((m=reG.exec(str))!==null){matches.push({index:m.index,length:m[0].length,groups:m.slice(1),named:m.groups||null});if(!m[0].length)reG.lastIndex++}
  stats.innerHTML='<div class="stat">'+matches.length+' match'+(matches.length!==1?'es':'')+'</div>';
  if(!matches.length){out.innerHTML=esc(str);return}
  let html='',last=0;
  matches.forEach(mt=>{html+=esc(str.slice(last,mt.index))+'<span class="hl">'+esc(str.substr(mt.index,mt.length))+'</span>';last=mt.index+mt.length});
  html+=esc(str.slice(last));out.innerHTML=html;
  const allGroups=matches.filter(mt=>mt.groups.length>0);
  if(allGroups.length){let gh='';allGroups.forEach((mt,i)=>{mt.groups.forEach((g,gi)=>{gh+='<div>Match '+(i+1)+' Group '+(gi+1)+': <span>'+esc(g||'undefined')+'</span></div>'});if(mt.named){Object.entries(mt.named).forEach(([k,v])=>{gh+='<div>Match '+(i+1)+' &lt;'+k+'&gt;: <span>'+esc(String(v))+'</span></div>'})}});grp.innerHTML=gh}
  window.parent.postMessage({type:'context',data:{text:pat}},'*');
}
rIn.addEventListener('input',run);tIn.addEventListener('input',run);
document.querySelectorAll('.flags input').forEach(c=>c.addEventListener('change',run));
run();
</script></body></html>`;
}
