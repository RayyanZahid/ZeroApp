export function csvViewerSkeleton(params: { csv?: string }): string {
  const { csv = '' } = params;
  const safeCsv = csv.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>CSV Viewer</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;width:100%;max-width:900px;display:flex;flex-direction:column;gap:14px;box-shadow:0 16px 48px rgba(0,0,0,.5)}
textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#fafafa;padding:12px 14px;border-radius:10px;font-family:'Menlo','Monaco','Courier New',monospace;font-size:12px;outline:none;resize:vertical;min-height:80px;line-height:1.5;transition:border-color .2s}
textarea:focus{border-color:#6366f1}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:7px 16px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.btn.primary{background:#6366f1;border-color:#6366f1;color:#fff}
.info{font-size:11px;color:rgba(250,250,250,.3)}
.table-wrap{overflow-x:auto;border-radius:10px;border:1px solid rgba(255,255,255,.06);max-height:60vh}
table{width:100%;border-collapse:collapse;font-size:13px}
th{background:rgba(99,102,241,.12);color:#a5b4fc;text-align:left;padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;cursor:pointer;position:sticky;top:0;user-select:none;white-space:nowrap;border-bottom:1px solid rgba(99,102,241,.2)}
th:hover{background:rgba(99,102,241,.22)}
th .arrow{margin-left:4px;font-size:10px;opacity:.5}
td{padding:8px 14px;border-bottom:1px solid rgba(255,255,255,.04);white-space:nowrap}
tr:hover td{background:rgba(255,255,255,.03)}
tr:nth-child(even) td{background:rgba(255,255,255,.015)}
.empty{text-align:center;padding:32px;color:rgba(250,250,250,.25);font-size:14px}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>CSV Viewer</h1>
<div class="card">
  <textarea id="csvInput" placeholder="Paste CSV data here..."></textarea>
  <div class="row">
    <button class="btn primary" onclick="parse()">Parse</button>
    <button class="btn" onclick="document.getElementById('csvInput').value='';document.getElementById('tableWrap').innerHTML=\`<div class='empty'>Paste CSV and click Parse</div>\`">Clear</button>
    <span class="info" id="info"></span>
  </div>
  <div class="table-wrap" id="tableWrap"><div class="empty">Paste CSV and click Parse</div></div>
</div>
<script>
const csvIn=document.getElementById('csvInput');
const wrap=document.getElementById('tableWrap');
const infoEl=document.getElementById('info');
const ctx=window.__ZERO_CONTEXT__||{};
if(ctx.text)csvIn.value=ctx.text;
if(!csvIn.value)csvIn.value=\`${safeCsv}\`;

let headers=[],rows=[],sortCol=-1,sortAsc=true;

function parseCSV(text){
  const lines=text.trim().split(/\\r?\\n/);if(!lines.length)return{h:[],r:[]};
  function splitRow(line){
    const result=[];let cur='',inQ=false;
    for(let i=0;i<line.length;i++){
      const c=line[i];
      if(c==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++}else{inQ=!inQ}}
      else if(c===','&&!inQ){result.push(cur.trim());cur=''}
      else{cur+=c}
    }
    result.push(cur.trim());return result;
  }
  const h=splitRow(lines[0]);
  const r=lines.slice(1).filter(l=>l.trim()).map(l=>splitRow(l));
  return{h,r};
}

function render(){
  if(!headers.length){wrap.innerHTML='<div class="empty">No data</div>';return}
  let html='<table><thead><tr>';
  headers.forEach((h,i)=>{
    const arrow=sortCol===i?(sortAsc?' \\u25B2':' \\u25BC'):'';
    html+='<th onclick="sortBy('+i+')">'+esc(h)+'<span class="arrow">'+arrow+'</span></th>';
  });
  html+='</tr></thead><tbody>';
  rows.forEach(r=>{html+='<tr>';headers.forEach((_,i)=>{html+='<td>'+esc(r[i]||'')+'</td>'});html+='</tr>'});
  html+='</tbody></table>';
  wrap.innerHTML=html;
  infoEl.textContent=rows.length+' rows, '+headers.length+' columns';
  window.parent.postMessage({type:'context',data:{data:{rows:rows.map(r=>{const o={};headers.forEach((h,i)=>o[h]=r[i]||'');return o})}}},'*');
}

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

function parse(){
  const d=parseCSV(csvIn.value);headers=d.h;rows=d.r;sortCol=-1;sortAsc=true;render();
}

function sortBy(col){
  if(sortCol===col){sortAsc=!sortAsc}else{sortCol=col;sortAsc=true}
  rows.sort((a,b)=>{
    let va=a[col]||'',vb=b[col]||'';
    const na=parseFloat(va),nb=parseFloat(vb);
    if(!isNaN(na)&&!isNaN(nb))return sortAsc?na-nb:nb-na;
    return sortAsc?va.localeCompare(vb):vb.localeCompare(va);
  });
  render();
}
window.sortBy=sortBy;

if(csvIn.value.trim())parse();
</script></body></html>`;
}
