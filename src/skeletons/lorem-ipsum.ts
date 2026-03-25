export default function loremIpsum(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  padding:48px 24px 24px;overflow-y:auto}
.header{display:flex;align-items:center;gap:12px;margin-bottom:20px;position:sticky;top:0;
  background:#0a0a0a;padding:8px 0;z-index:10}
.title{font-size:13px;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:3px}
.btn{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);color:#6366f1;
  padding:6px 16px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;
  transition:all .15s;font-family:system-ui}
.btn:hover{background:rgba(99,102,241,.25)}
.btn.copied{background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.3);color:#22c55e}
.content{line-height:1.8;color:rgba(255,255,255,.7);font-size:15px}
.content p{margin-bottom:16px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="header">
  <span class="title">Lorem Ipsum</span>
  <button class="btn" id="copyBtn" onclick="copyText()">Copy</button>
  <button class="btn" onclick="generate()">Regenerate</button>
</div>
<div class="content" id="content"></div>
<script>
const ctx = window.__ZERO_CONTEXT__ || {};
const count = (ctx.data && ctx.data.paragraphs) || 3;
const SENTENCES = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa.',
  'Nulla facilisi morbi tempus iaculis urna id volutpat lacus.',
  'Viverra accumsan in nisl nisi scelerisque eu ultrices vitae auctor.',
  'Egestas purus viverra accumsan in nisl nisi scelerisque eu.',
  'Amet consectetur adipiscing elit pellentesque habitant morbi tristique.',
  'Turpis egestas pretium aenean pharetra magna ac placerat vestibulum.',
  'Facilisis magna etiam tempor orci eu lobortis elementum nibh tellus.',
  'Amet volutpat consequat mauris nunc congue nisi vitae suscipit.'
];
function randParagraph() {
  const n = 4 + Math.floor(Math.random() * 4);
  const s = [];
  for (let i = 0; i < n; i++) s.push(SENTENCES[Math.floor(Math.random() * SENTENCES.length)]);
  return s.join(' ');
}
function generate() {
  const paras = [];
  for (let i = 0; i < count; i++) paras.push('<p>' + randParagraph() + '</p>');
  const html = paras.join('');
  document.getElementById('content').innerHTML = html;
  const text = document.getElementById('content').textContent;
  window.parent.postMessage({type:'context', data:{text}}, '*');
}
function copyText() {
  navigator.clipboard.writeText(document.getElementById('content').textContent);
  const btn = document.getElementById('copyBtn');
  btn.textContent = 'Copied!';
  btn.classList.add('copied');
  setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1500);
}
generate();
</script></body></html>`;
}
