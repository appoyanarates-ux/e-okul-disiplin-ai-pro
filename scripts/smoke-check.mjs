// Açık programa bağlanır; arayüzün çizildiğini ve sürümün doğru olduğunu denetler (Node 22).
import { writeFileSync } from 'node:fs';
const pages = await (await fetch('http://127.0.0.1:9333/json')).json();
const page = pages.find((p) => p.type === 'page');
if (!page) process.exit(1);
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
const expression = `JSON.stringify({url:location.href,title:document.title,text:(document.getElementById('root')||{innerText:''}).innerText.length,version:window.electronAPI&&window.electronAPI.version})`;
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression } }));
const msg = await new Promise((ok) => { ws.onmessage = (e) => ok(JSON.parse(e.data)); });
ws.close();
const r = JSON.parse(msg.result.result.value);
console.log(r);
writeFileSync('smoke.json', JSON.stringify(r, null, 2));
process.exit(r.text > 500 && r.version === process.env.SMOKE_VERSION ? 0 : 1);
