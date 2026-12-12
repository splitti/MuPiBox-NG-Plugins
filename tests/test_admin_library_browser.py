"""Exercise the shipped admin picker and all 24 book pages in an opaque iframe."""
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
import unittest
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BROWSER = shutil.which('google-chrome') or shutil.which('chromium')


@unittest.skipUnless(BROWSER and os.environ.get('MUPIBOX_RUN_BROWSER_SMOKE') == '1', 'requires Chromium')
class AdminLibraryBrowser(unittest.TestCase):
    def test_book_editor_all_24_pages_and_reopen(self):
        app = ROOT / 'examples/Buecherkiste/admin'
        html = (app / 'index.html').read_text(encoding='utf-8')
        script_names = re.findall(r'<script src="([^"]+)"', html)
        html = re.sub(r'<link[^>]+>', '', html)
        html = re.sub(r'<script src="[^"]+"></script>', '', html)
        css = '\n'.join((app / n).read_text(encoding='utf-8') for n in ['style.css', 'library-picker.css'])
        scripts = '\n'.join((app / n).read_text(encoding='utf-8') for n in script_names)
        mock = r"""
const db=new Map(),versions=new Map();let folderReads=0;
const put=(p,b)=>{db.set(p,b);versions.set(p,String(Number(versions.get(p)||0)+1))};
const json=v=>new Blob([JSON.stringify(v)],{type:'application/json'});
put('books/index.json',json({books:['buch']}));
put('books/buch/book.json',json({title:'24 Seiten',cover:'images/00.png',imagePattern:'images/{page:02d}.png',layout:'full-page'}));
const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4l8AAAAASUVORK5CYII='),c=>c.charCodeAt(0));
for(let i=0;i<=24;i++)put('books/buch/images/'+String(i).padStart(2,'0')+'.png',new Blob([bytes],{type:'image/png'}));
window.MuPiBoxAdminSDK={files:{
 list:async p=>{const rows=new Map();for(const key of db.keys()){if(!key.startsWith(p+'/'))continue;const tail=key.slice(p.length+1),name=tail.split('/')[0];rows.set(name,{name,isDir:tail.includes('/')});}return {entries:[...rows.values()],truncated:false};},
 read:async p=>{if(!db.has(p))throw Error('missing '+p);return {blob:db.get(p),revision:versions.get(p)};},
 write:async(p,b,o)=>{if(o.expectedRevision!==(versions.get(p)||''))throw Error('conflict');put(p,b);return {revision:versions.get(p)};}
},library:{folders:async()=>{folderReads++;return {folders:[{id:'a'.repeat(32),title:'Advent-Hörbuch'}],nextOffset:-1};},tracks:async()=>({tracks:Array.from({length:24},(_,i)=>({index:i,title:'Tag '+(i+1),track_id:(i+1).toString(16).padStart(32,'0'),revision:'c'.repeat(32)})),nextOffset:-1})}};
const el=id=>document.getElementById(id),assert=(v,m)=>{if(!v)throw Error(m)};
const click=id=>{const n=el(id),fn=n.onclick;let promise;n.onclick=function(e){promise=Promise.resolve(fn.call(this,e));return promise};n.click();n.onclick=fn;assert(promise,'disabled '+id);return promise;};
const wait=async fn=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,20));}throw Error('timeout '+el('admin-message').textContent)};
"""
        probe = r"""
(async()=>{try{
 await wait(()=>el('editor-existing').options.length===2);el('editor-existing').value='buch';await click('editor-load');
 assert(el('admin-pages').children.length===25,'not all 24 pages and cover loaded');
 for(let day=1;day<=24;day++){
  el('admin-pages').children[day].click();
  const pending=click('library-choose');
  if(day===1){await wait(()=>[...document.querySelectorAll('.library-picker button')].some(b=>b.textContent==='Advent-Hörbuch'));[...document.querySelectorAll('.library-picker button')].find(b=>b.textContent==='Advent-Hörbuch').click();}
  await wait(()=>[...document.querySelectorAll('.library-picker button')].some(b=>b.textContent===day+'. Tag '+day));
  [...document.querySelectorAll('.library-picker button')].find(b=>b.textContent===day+'. Tag '+day).click();await pending;
  assert(el('library-assigned').textContent.includes('Tag '+day),'assignment missing '+day);
 }
 assert(folderReads===1,'folder must remain selected across pages');
 await click('editor-save');assert(!el('editor-error').hidden===false,'save failed');
 const info=JSON.parse(await db.get('books/buch/book.json').text());assert(Object.keys(info.libraryPages).length===24,'24 references not saved');
 assert(info.libraryPages['images/24.png'].index===23,'last page mapped incorrectly');
 await click('editor-load');assert(el('admin-discard').hidden,'saved links still dirty');el('admin-pages').children[24].click();
 assert(el('library-assigned').textContent.includes('Tag 24'),'reopen lost final reference');
 el('library-remove').click();await click('editor-save');const final=JSON.parse(await db.get('books/buch/book.json').text());assert(final.libraryPages['images/24.png']===null,'remove not persisted');assert(db.has('books/buch/images/24.png'),'image deleted');
 parent.postMessage('PASS','*');
}catch(e){parent.postMessage('FAIL: '+e.message,'*')}})();
"""
        errors = '<script>window.addEventListener("error",e=>parent.postMessage("FAIL: "+e.message,"*"));window.addEventListener("unhandledrejection",e=>parent.postMessage("FAIL: "+e.reason,"*"));</script>'
        html = html.replace('</head>', '<style>' + css + '</style></head>').replace('</body>', errors + '<script>' + mock + scripts + probe + '</script></body>')
        outer = '<!doctype html><body data-result="pending"><iframe id="app" sandbox="allow-scripts" style="width:1100px;height:760px"></iframe><script>window.addEventListener("message",e=>{if(e.source===document.getElementById("app").contentWindow)document.body.dataset.result=e.data});document.getElementById("app").srcdoc=' + json.dumps(html).replace('</', '<\\/') + ';</script>'
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'probe.html'
            path.write_text(outer, encoding='utf-8')
            # Real Blob/File work must finish in wall time. Accelerated virtual
            # timers can expire while the browser is still reading 25 page blobs.
            profile = Path(tmp)/'profile'
            browser = subprocess.Popen([BROWSER, '--headless', '--no-sandbox', '--disable-gpu', '--disable-site-isolation-trials', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir='+str(profile), 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                for _ in range(100):
                    port_file=profile/'DevToolsActivePort'
                    if port_file.exists():
                        break
                    time.sleep(.1)
                port=port_file.read_text().splitlines()[0]
                with urllib.request.urlopen('http://127.0.0.1:'+port+'/json/list') as response:
                    target=json.load(response)[0]['webSocketDebuggerUrl']
                driver=r"""
const fs=require('node:fs');
(async()=>{const ws=new WebSocket(process.argv[1]),pending=new Map();let serial=0;
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}});
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
await send('Page.navigate',{url:process.argv[2]});let result='pending';
for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));const value=await send('Runtime.evaluate',{expression:'document.body?.dataset.result',returnByValue:true});result=value.result.value;if(result&&result!=='pending')break;}
if(result!=='PASS')throw Error(result||'no test result');
const shot=await send('Page.captureScreenshot',{format:'png'});fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/admin-library-book.png',Buffer.from(shot.data,'base64'));console.log(result);ws.close();
})().catch(e=>{console.error(e);process.exit(1)});
"""
                run=subprocess.run(['node','-e',driver,target,path.as_uri()],capture_output=True,text=True,timeout=45,cwd=ROOT)
            finally:
                browser.terminate()
                browser.wait(timeout=10)
        self.assertEqual(run.returncode,0,run.stdout+'\n'+run.stderr)
        self.assertIn('PASS',run.stdout)


if __name__ == '__main__':
    unittest.main()
