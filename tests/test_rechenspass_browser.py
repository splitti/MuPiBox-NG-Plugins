"""Real Chromium smoke tests using shipped scripts in their actual HTML order."""
import base64,json,os,re,shutil,subprocess,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'examples/mupi-rechenspass'
BROWSER=os.environ.get('MUPIBOX_TEST_BROWSER') or shutil.which('google-chrome') or shutil.which('chromium')
@unittest.skipUnless(BROWSER and os.environ.get('MUPIBOX_RUN_BROWSER_SMOKE')=='1','requires enabled Chromium')
class MathBrowserTests(unittest.TestCase):
 def run_page(self,admin=False,width=800,height=480,scene=None):
  folder=APP/'admin' if admin else APP
  html=(folder/'index.html').read_text(encoding='utf-8')
  css=(folder/'style.css').read_text(encoding='utf-8')
  css=re.sub(r"url\('([^']+)'\)",lambda m:"url('data:"+('image/svg+xml' if m[1].endswith('.svg') else 'image/png')+';base64,'+base64.b64encode((folder/m[1]).read_bytes()).decode()+"')",css)
  html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
  common="const assert=(v,m)=>{if(!v)throw Error(m)},el=id=>document.getElementById(id),settle=async()=>{for(let i=0;i<30;i++)await Promise.resolve()};"
  if admin:
   mock=r"""
let saved={},revision=1,sets=0,reject=false;
const fields=['add','subtract','multiply','divide','range','theme','voice','equation','colors','shapes','sizes','quantities','sortLevel'];
window.MuPiBoxAdminSDK={settings:{get:async()=>({value:structuredClone(saved),revision:String(revision)}),set:async(value,opts)=>{if(reject)throw Error('permission denied');assert(opts.expectedRevision===String(revision),'wrong revision');assert(Object.keys(value).every(key=>fields.includes(key)),'undeclared setting');saved=structuredClone(value);revision++;sets++;}}};
"""
   probe=r"""
await settle();assert(!el('reload').disabled,'admin load failed');assert(el('preview').children.length===6,'preview missing');
el('range').value='20';el('range').dispatchEvent(new Event('change'));el('theme').value='toys';el('theme').dispatchEvent(new Event('change'));
for(const key of ['add','subtract','multiply','divide','colors','shapes','sizes','quantities']){el(key).checked=false;el(key).dispatchEvent(new Event('change'));}
assert(el('save').disabled,'all-disabled operations accepted');el('divide').checked=true;el('divide').dispatchEvent(new Event('change'));assert(!el('save').disabled,'valid draft blocked');
el('save').click();await settle();assert(sets===1&&saved.range==='20'&&saved.theme==='toys'&&saved.divide&&!saved.add,'settings not persisted');assert(el('save').disabled,'saved draft dirty');
el('range').value='5';el('range').dispatchEvent(new Event('change'));revision++;el('save').click();await settle();assert(sets===1&&el('range').value==='5'&&el('message').textContent.includes('woanders'),'conflict lost draft');
el('reload').click();assert(el('discard').open,'dirty reload lacks confirmation');el('keep').click();assert(el('range').value==='5','cancel lost draft');
el('reload').click();el('confirm').click();await settle();assert(el('range').value==='20','reload lost stored settings');
reject=true;el('voice').checked=false;el('voice').dispatchEvent(new Event('change'));el('save').click();await settle();assert(!el('voice').checked&&el('message').textContent.includes('permission denied')&&sets===1,'permission failure lost draft');
reject=false;
for(const key of ['add','subtract','multiply','divide','colors','shapes','sizes','quantities']){el(key).checked=key==='colors';el(key).dispatchEvent(new Event('change'));}
el('sortLevel').value='3';el('sortLevel').dispatchEvent(new Event('change'));assert(el('preview').querySelectorAll('svg').length===3,'sorting preview missing');el('save').click();await settle();assert(saved.colors&&!saved.add&&!saved.divide&&saved.sortLevel==='3','sorting-only settings not saved');
assert(document.documentElement.scrollWidth<=innerWidth,'horizontal admin overflow');
"""
  else:
   mock=r"""
let speech=[],listeners={};const config={add:true,subtract:true,multiply:true,divide:true,range:'20',theme:'mixed',voice:true,equation:true};
window.MuPiBoxSDK={isHosted:true,config:{get:async()=>structuredClone(config)},tts:{status:async()=>({available:true}),speak:async text=>{speech.push(text)},stop:async()=>{}},exit:async()=>{},on:(name,fn)=>listeners[name]=fn};
"""
   probe=r"""
await settle();assert(speech.length===0,'autoplay before start');el('start').click();await settle();
const result=()=>{const parts=el('equation').textContent.split(' '),a=Number(parts[0]),b=Number(parts[2]);return ({'+':()=>a+b,'−':()=>a-b,'×':()=>a*b,'÷':()=>a/b})[parts[1]]()};
assert(speech.length===1,'task not spoken after start');
const object=document.querySelector('.object:not(.removed)');object.click();assert(el('count').textContent==='1','count marking failed');object.click();assert(el('count').textContent==='0','count undo failed');
for(const op of ['+','−','×','÷']){
 [...el('operations').children].find(b=>b.textContent===op).click();await settle();

 if(op==='×'){
  assert(document.querySelectorAll('.array-row').length===2,'first example must have two rows');assert(document.querySelectorAll('.array-row')[0].children.length===5,'first row must contain five');
  el('swap-rows').click();await settle();assert(document.querySelectorAll('.array-row').length===5,'transpose must have five rows');assert(document.querySelectorAll('.array-row')[0].children.length===2,'transposed row must contain two');assert(result()===10,'transpose changed total');
 }
 if(op==='÷'){
  const stage=el('picture');assert(stage.querySelectorAll('.distribution-basket').length===3,'division needs three empty baskets');assert(stage.querySelectorAll('.distribution-pool [data-piece]').length===6,'division must begin with six unplaced cars');assert([...el('answers').children].every(b=>b.disabled),'answers active before distributing');
  if(innerHeight>=400)assert(stage.querySelector('[data-piece="0"]').getBoundingClientRect().width>=60,'six objects should grow beyond the former 44px');
  const drag=(piece,target,cancel=false)=>{const a=piece.getBoundingClientRect(),b=target.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2,tx=b.left+b.width/2,ty=b.top+b.height/2;window.lastDrop={x,y,tx,ty,hit:document.elementFromPoint(tx,ty)?.outerHTML?.slice(0,150)};piece.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7,isPrimary:true,button:0,clientX:x,clientY:y}));stage.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:7,isPrimary:true,clientX:tx,clientY:ty}));if(cancel){listeners['lifecycle.pause']();assert(!document.querySelector('.drag-ghost'),'pause left drag ghost');listeners['lifecycle.resume']();}else stage.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,isPrimary:true,clientX:tx,clientY:ty}));};
  drag(stage.querySelector('[data-piece="0"]'),stage.querySelector('.distribution-basket[data-drop="0"]'));await settle();assert(stage.querySelector('.distribution-basket[data-drop="0"] [data-piece="0"]'),'pointer drag failed '+JSON.stringify(window.lastDrop));
  drag(stage.querySelector('[data-piece="1"]'),stage.querySelector('.distribution-basket[data-drop="1"]'),true);await settle();assert(stage.querySelector('.distribution-pool [data-piece="1"]'),'cancelled drag moved a piece');
  const put=(piece,to)=>{stage.querySelector('[data-piece="'+piece+'"]').click();stage.querySelector('.basket-target[data-drop="'+to+'"]').click();};
  const tapped=stage.querySelector('[data-piece="1"]'),tapRect=tapped.getBoundingClientRect(),tapEvent=name=>new PointerEvent(name,{bubbles:true,pointerId:8,isPrimary:true,button:0,clientX:tapRect.left+tapRect.width/2,clientY:tapRect.top+tapRect.height/2});
  tapped.dispatchEvent(tapEvent('pointerdown'));stage.dispatchEvent(tapEvent('pointerup'));stage.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));assert(stage.querySelector('[data-piece="1"]').classList.contains('selected'),'pointer tap lost selection');stage.querySelector('.basket-target[data-drop="1"]').click();
  for(let i=2;i<6;i++)put(i,i%3);
  assert(![...el('answers').children].some(b=>b.disabled),'equal distribution did not unlock answers');assert([...stage.querySelectorAll('.distribution-basket')].every(b=>b.querySelectorAll('[data-piece]').length===2),'unequal final amounts');
  put(0,1);assert([...el('answers').children].every(b=>b.disabled),'unequal redistribution accepted');put(0,0);assert(![...el('answers').children].some(b=>b.disabled),'redistribution failed');
 }
 const answer=result(),equation=el('equation').textContent;const buttons=[...el('answers').children];buttons.find(b=>Number(b.textContent)!==answer).click();await settle();assert(el('equation').textContent===equation&&el('next').hidden,'wrong answer advanced');
 buttons.find(b=>Number(b.textContent)===answer).click();await settle();assert(!el('next').hidden&&buttons.every(b=>b.disabled),'correct answer missing');
 el('next').click();await settle();assert(!document.querySelector('.garden-flying-apple'),'next left harvest animation');assert(el('next').hidden,'next remains visible');
}
const equation=el('equation').textContent,spoken=speech.length;listeners['lifecycle.pause']();assert([...el('answers').children].every(b=>b.disabled),'pause leaves answers enabled');listeners['lifecycle.resume']();await settle();assert(el('equation').textContent===equation,'resume replaced task');assert(speech.length===spoken,'resume auto-spoke');
el('help').click();await settle();assert(el('feedback').textContent.match(/Korb|Straße/),'division help missing');
assert(document.documentElement.scrollWidth<=innerWidth,'horizontal game overflow');assert(document.body.scrollHeight<=innerHeight+1,'vertical viewport overflow '+document.body.scrollHeight+'/'+innerHeight);
for(const b of el('answers').children){const r=b.getBoundingClientRect();assert(r.width>=48&&r.height>=48,'answer target too small '+r.width+'x'+r.height);assert(r.bottom<=innerHeight,'answers clipped');}
el('area').click();await settle();
for(const mode of ['Farben','Formen','Größen','Mengen']){
 [...el('operations').children].find(b=>b.getAttribute('aria-label')===mode).click();await settle();
 const stage=el('picture');assert(el('answers').hidden,'sorting must not need numeric answers');assert(stage.querySelectorAll('.distribution-basket').length===2,'beginner needs two fields');const initialCards=[...stage.querySelectorAll('.distribution-pool [data-piece]')];assert(initialCards.length>=2&&initialCards.length<=6,'sorting pool incomplete');const expectedCounts=Object.fromEntries([...stage.querySelectorAll('.distribution-basket')].map(box=>[box.dataset.sortKey,initialCards.filter(v=>v.dataset.sortKey===box.dataset.sortKey).length]));
 if(mode==='Größen'){assert(stage.querySelector('[data-piece][data-sort-key="small"] svg g').getAttribute('transform').includes('0.45'),'small and large look the same');}
 if(mode==='Mengen'){for(const box of stage.querySelectorAll('.distribution-basket')){const key=box.dataset.sortKey,n={one:1,two:2,three:3}[key];assert(stage.querySelector('.distribution-basket[data-sort-key="'+key+'"] .sort-target svg').querySelectorAll('circle').length===n,'quantity target has wrong dot count');}}
 const first=stage.querySelector('[data-piece]'),id=first.dataset.piece,key=first.dataset.sortKey;
 first.click();stage.querySelector('.distribution-basket:not([data-sort-key="'+key+'"]) .basket-target').click();await settle();assert(stage.querySelector('.distribution-pool [data-piece="'+id+'"]'),'wrong category accepted');assert(el('feedback').textContent.includes('Schau'),'wrong category gives no help');assert(el('next').hidden,'wrong category completed task');
 stage.querySelector('.distribution-basket[data-sort-key="'+key+'"] .basket-target').click();
 const rest=[...stage.querySelectorAll('.distribution-pool [data-piece]')].map(node=>node.dataset.piece);
 for(const value of rest){const piece=stage.querySelector('[data-piece="'+value+'"]'),targetKey=piece.dataset.sortKey;piece.click();stage.querySelector('.distribution-basket[data-sort-key="'+targetKey+'"] .basket-target').click();}
 await settle();assert(!el('next').hidden,'sorting completion missing');assert(stage.querySelectorAll('.distribution-pool [data-piece]').length===0,'not all cards assigned');assert([...stage.querySelectorAll('.distribution-basket')].every(b=>b.querySelectorAll('[data-piece]').length===expectedCounts[b.dataset.sortKey]),'sorting lost or duplicated items');
 el('next').click();await settle();const piece=stage.querySelector('[data-piece]'),targetKey=piece.dataset.sortKey;piece.click();stage.querySelector('.distribution-basket[data-sort-key="'+targetKey+'"] .basket-target').click();
 const beforePause=stage.querySelectorAll('.distribution-pool [data-piece]').length;listeners['lifecycle.pause']();listeners['lifecycle.resume']();await settle();assert(stage.querySelectorAll('.distribution-pool [data-piece]').length===beforePause,'pause lost sorting progress');
 assert(document.documentElement.scrollWidth<=innerWidth,'sorting horizontal overflow');assert(document.body.scrollHeight<=innerHeight+1,'sorting vertical overflow');
}

"""
  if scene and scene.startswith('sort-'):
   probe+=r"""
config.sortLevel='3';listeners['lifecycle.pause']();listeners['lifecycle.resume']();await settle();const mode=MODE;[...el('operations').children].find(b=>b.getAttribute('aria-label')===mode).click();await settle();const stage=el('picture'),boxes=[...stage.querySelectorAll('.distribution-basket')];assert(boxes.length===3,'advanced sort targets missing');for(const box of boxes){const target=box.querySelector('.sort-target'),r=target.getBoundingClientRect(),svg=target.querySelector('svg').getBoundingClientRect();assert(r.width>=50&&r.height>=50,'sorting badge too small');assert(svg.width>=40&&svg.height>=40,'sorting symbol too small');if(innerHeight>=700)assert(svg.width>=128,'large display symbol too small');if(mode==='Mengen'){const expected={one:1,two:2,three:3}[box.dataset.sortKey];assert(target.querySelectorAll('circle').length===expected,'wrong number of dots');}}
 for(const id of [...stage.querySelectorAll('.distribution-pool [data-piece]')].map(v=>v.dataset.piece)){const piece=stage.querySelector('[data-piece="'+id+'"]'),key=piece.dataset.sortKey;piece.click();stage.querySelector('.distribution-basket[data-sort-key="'+key+'"] .basket-target').click();}
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));assert(!el('next').hidden,'sorting not completed');for(const box of stage.querySelectorAll('.distribution-basket'))for(const item of box.querySelectorAll('[data-piece]')){const a=item.getBoundingClientRect(),b=box.getBoundingClientRect();assert(a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5,'sorted card clipped');}assert(document.documentElement.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight+1,'sorting viewport overflow');
 if(mode==='Mengen'){const signature=()=>JSON.stringify([...stage.querySelectorAll('[data-piece]')].map(v=>[v.dataset.sortKey,v.getAttribute('aria-label')]).sort());Math.random=()=>.5;for(let round=0;round<3;round++){const before=signature();el('next').click();await settle();assert(signature()!==before,'same sorting content repeated');for(const id of [...stage.querySelectorAll('.distribution-pool [data-piece]')].map(v=>v.dataset.piece)){const piece=stage.querySelector('[data-piece="'+id+'"]'),key=piece.dataset.sortKey;piece.click();stage.querySelector('.distribution-basket[data-sort-key="'+key+'"] .basket-target').click();}await settle();assert(!el('next').hidden,'varied sorting round not solvable');}}

""".replace('MODE',json.dumps({'sort-quantities':'Mengen','sort-colors':'Farben','sort-shapes':'Formen','sort-sizes':'Größen'}[scene]))
  elif scene:
   probe+=r"""
el('area').click();await settle();
const originalTask=MathFun.task;
MathFun.task=(op,c)=>op==='add'?{operation:op,a:3,b:2,answer:5,groups:[3,2],theme:'fruit',options:[4,5,6]}:op==='subtract'?{operation:op,a:5,b:2,answer:3,groups:[5],theme:'fruit',options:[2,3,4]}:op==='divide'?{operation:op,a:6,b:3,answer:2,groups:[2,2,2],theme:SCENE==='fruit-divide'?'fruit':'toys',options:[1,3,2]}:op==='multiply'?{operation:op,a:2,b:5,answer:10,groups:[5,5],theme:SCENE==='fruit-array'?'fruit':'toys',options:[9,10,11]}:originalTask(op,c);
const symbol=SCENE.includes('divide')?'÷':SCENE==='minus'?'−':SCENE==='fruit'?'+':'×';[...el('operations').children].find(b=>b.textContent===symbol).click();await settle();
assert(el('game').dataset.theme===(SCENE==='minus'||SCENE==='fruit-divide'||SCENE==='fruit-array'?'fruit':SCENE==='toy-divide'?'toys':SCENE),'wrong scene theme');
if(SCENE.includes('divide')){
 const stage=el('picture'),fruit=SCENE==='fruit-divide',boxes=[...stage.querySelectorAll('.distribution-basket')];assert(boxes.length===3,'division target count changed');for(const box of boxes){assert(box.classList.contains(fruit?'division-fruit':'division-road'),'wrong target theme');assert(box.querySelector('.basket-target').textContent===(fruit?'Korb ':'Straße ')+(Number(box.dataset.drop)+1),'wrong target label');if(fruit){const prop=box.querySelector('.division-prop'),a=prop.getBoundingClientRect(),b=box.getBoundingClientRect();assert(getComputedStyle(prop).backgroundImage.includes('data:image/png'),'basket artwork missing');assert(Math.abs(a.width-a.height)<1&&a.left>=b.left-.5&&a.right<=b.right+.5&&a.bottom<=b.bottom+.5,'basket artwork clipped');}else assert(getComputedStyle(box).backgroundImage.includes('gradient'),'road markings missing');}
 for(let i=0;i<6;i++){stage.querySelector('[data-piece="'+i+'"]').click();stage.querySelector('.basket-target[data-drop="'+(i%3)+'"]').click();}
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));assert(stage.querySelectorAll('[data-piece]').length===6,'division lost or duplicated pieces');assert([...stage.querySelectorAll('.distribution-basket')].every(b=>b.querySelectorAll('[data-piece]').length===2),'division distribution wrong');assert([...el('answers').children].every(b=>!b.disabled),'equal division not accepted');assert(el('feedback').textContent.includes(fruit?'Korb':'Straße'),'division hint mismatches theme');for(const box of stage.querySelectorAll('.distribution-basket'))for(const item of box.querySelectorAll('[data-piece]')){const a=item.getBoundingClientRect(),b=box.getBoundingClientRect();assert(a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5,'piece clipped '+JSON.stringify({a:a.toJSON(),b:b.toJSON(),size:item.parentElement.style.cssText,pool:item.parentElement.getBoundingClientRect().toJSON()}));}
}else if(SCENE==='fruit'||SCENE==='minus'){
 const checkScenery=()=>{for(const panel of document.querySelectorAll('.garden-scene')){const a=panel.querySelector('.garden-art').getBoundingClientRect(),b=panel.getBoundingClientRect();assert(Math.abs(a.width-a.height)<1,'scenery distorted');assert(a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5,'scenery clipped');}};checkScenery();
 assert(document.querySelectorAll('.garden-tree').length===(SCENE==='minus'?1:2)&&document.querySelectorAll('.garden-basket').length===1,'tree and basket missing');assert(document.querySelectorAll('.garden-scene .object').length===5,'garden changed quantity');
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 for(const tree of document.querySelectorAll('.garden-scene')){assert(getComputedStyle(tree.querySelector('.garden-art')).backgroundImage.includes('data:image/png'),'garden decoration missing');for(const item of tree.querySelectorAll('.object')){const a=item.getBoundingClientRect(),b=tree.getBoundingClientRect();assert(a.width>=40&&a.height>=40,'apples too small');assert(a.left>=b.left&&a.right<=b.right+1&&a.bottom<=b.bottom+1,'apple outside scene');}}

 const basket=document.querySelector('.result-basket');assert(basket.querySelectorAll('.object').length===0,'basket reveals answer before solving');const right=SCENE==='minus'?'3':'5';[...el('answers').children].find(b=>b.textContent!==right).click();assert(basket.querySelectorAll('.object').length===0,'wrong answer moved apples');[...el('answers').children].find(b=>b.textContent===right).click();if(SCENE==='minus'){listeners['lifecycle.pause']();listeners['lifecycle.resume']();}await new Promise(r=>setTimeout(r,1400));checkScenery();assert(!document.querySelector('.garden-flying-apple'),'animation did not finish');assert(basket.querySelectorAll('.object').length===(SCENE==='minus'?2:5),'wrong basket quantity');assert(document.querySelectorAll('.garden-tree .object').length===(SCENE==='minus'?3:0),'wrong remaining tree quantity');assert([...basket.querySelectorAll('.object')].every(v=>getComputedStyle(v).visibility==='visible'),'result apples hidden');assert(document.querySelectorAll('.garden-scene .object').length===5,'apples duplicated or lost');

}else{
 assert(document.querySelectorAll('.array-row').length===2,'road rows lost');assert(document.querySelectorAll('.array-row .object').length===10,'road changed car quantity');
 for(const row of document.querySelectorAll('.array-row')){assert(getComputedStyle(row).backgroundImage.includes('gradient'),'row background missing');for(const car of row.children){const a=car.getBoundingClientRect(),b=row.getBoundingClientRect();assert(a.width>0&&a.height>0&&a.right<=b.right+1&&a.bottom<=b.bottom+1,'car outside lane');}}
 if(SCENE==='fruit-array')assert([...document.querySelectorAll('.array-row .object')].every(v=>getComputedStyle(v).backgroundImage.includes('data:image/png')),'3D apples missing');
 const total=document.querySelectorAll('.array-row .object').length;el('swap-rows').click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));assert(document.querySelectorAll('.array-row').length===5,'swap lost row count');assert(document.querySelectorAll('.array-row .object').length===total,'swap changed quantity');for(const row of document.querySelectorAll('.array-row'))for(const item of row.children){const a=item.getBoundingClientRect(),b=row.getBoundingClientRect();assert(Math.abs(a.width-a.height)<1,'counting object distorted');assert(a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5,'counting object clipped after swap');}

}
""".replace('SCENE',json.dumps(scene))
  scriptpaths=re.findall(r'<script src="([^"]+)"></script>',html)
  for name in scriptpaths:
   content='' if name=='mupibox-sdk.js' else (folder/name).read_text(encoding='utf-8')
   html=html.replace('<script src="'+name+'"></script>','<script>'+content+'</script>')
  html=html.replace('<body>','<body><script>'+common+mock+'</script>',1)
  html=html.replace('</body>','<script>(async()=>{try{'+probe+"parent.postMessage('PASS','*')}catch(e){parent.postMessage('FAIL '+e.message,'*');console.error(e)}})();</script></body>")
  html="<!doctype html><body style='margin:0'><iframe id='frame' sandbox='allow-scripts' style='border:0;width:"+str(width)+"px;height:"+str(height)+"px'></iframe><script>window.addEventListener('message',e=>{if(e.source===document.getElementById('frame').contentWindow)document.body.dataset.result=e.data});document.getElementById('frame').getBoundingClientRect();document.getElementById('frame').srcdoc="+json.dumps(html).replace('</','<\\/')+';</script></body>'
  output=ROOT/'dist';output.mkdir(exist_ok=True)
  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
   fixture=Path(tmp)/'test.html';fixture.write_text(html,encoding='utf-8')
   shot=output/('rechenspass-'+('admin' if admin else str(width)+'x'+str(height)+('-'+scene if scene else ''))+'.png')

   result=subprocess.run(['node','--experimental-websocket',str(ROOT/'tests/rechenspass_browser_driver.cjs'),BROWSER,fixture.as_uri(),str(Path(tmp)/'profile'),str(width),str(height),str(shot)],capture_output=True,encoding='utf-8',errors='replace',timeout=65)
  lines=[line for line in result.stdout.splitlines() if line.startswith('{')]
  outcome=json.loads(lines[-1]).get('outcome') if lines else None
  self.assertIsNotNone(outcome,'browser returned no test result: '+result.stderr[-1000:]);self.assertEqual(outcome,'PASS');self.assertTrue(shot.exists())

 def test_runtime_800_480(self):self.run_page()
 def test_runtime_480_320(self):self.run_page(width=480,height=320)
 def test_divide_roads(self):self.run_page(scene='toy-divide')
 def test_divide_baskets_small(self):self.run_page(width=480,height=320,scene='fruit-divide')
 def test_divide_baskets_large(self):self.run_page(width=1920,height=920,scene='fruit-divide')
 def test_sort_quantity_large(self):self.run_page(width=1920,height=920,scene='sort-quantities')
 def test_sort_quantity_small(self):self.run_page(width=480,height=320,scene='sort-quantities')
 def test_sort_colors(self):self.run_page(scene='sort-colors')
 def test_sort_shapes(self):self.run_page(scene='sort-shapes')
 def test_sort_sizes_small(self):self.run_page(width=480,height=320,scene='sort-sizes')
 def test_tree_800_480(self):self.run_page(scene='fruit')
 def test_minus_garden_800_480(self):self.run_page(scene='minus')
 def test_minus_garden_480_320(self):self.run_page(width=480,height=320,scene='minus')
 def test_tree_large_browser(self):self.run_page(width=1920,height=920,scene='fruit')
 def test_tree_480_320(self):self.run_page(width=480,height=320,scene='fruit')
 def test_apple_rows_800_480(self):self.run_page(scene='fruit-array')
 def test_apple_rows_480_320(self):self.run_page(width=480,height=320,scene='fruit-array')
 def test_road_800_480(self):self.run_page(scene='toys')
 def test_road_480_320(self):self.run_page(width=480,height=320,scene='toys')
 def test_admin_save_conflict_and_preview(self):self.run_page(admin=True,width=1000,height=800)
if __name__=='__main__':unittest.main()
