'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const reference=require('../examples/Buecherkiste/library-reference.js');
const model=require('../examples/countdown/model.js');
const link={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:23,trackTitle:'Tag 24',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
const tick=()=>new Promise(r=>setImmediate(r));
test('admin book references override old per-box assignments without deleting their saved data',async()=>{
 const old={folderId:link.folderId,folderTitle:'Alt',index:0,trackTitle:'Alt'};
 const value={version:1,bookId:'buch',bookLink:old,pages:{'books/buch/images/24.jpg':old}};
 const core=require('../examples/Buecherkiste/book-library.js').create({storage:{get:async()=>structuredClone(value)}});
 const loaded=await core.load('buch',{bookLink:null,pages:{'books/buch/images/24.jpg':link}});
 assert.equal(loaded.bookLink,null);assert.deepEqual(loaded.pages['books/buch/images/24.jpg'],link);assert.deepEqual(value.bookLink,old);
 const removed=await core.load('buch',{pages:{'books/buch/images/24.jpg':null}});assert.equal(core.resolve(removed,'books/buch/images/24.jpg').trackTitle,'Alt');
});
test('references require stable IDs and revision; playback never downgrades after conflict or on old hosts',async()=>{
 for(const field of ['folderId','trackId','revision'])assert.throws(()=>reference.reference({...link,[field]:'../bad'}));
 let calls=[];const sdk={supports:async()=>true,capabilities:async()=>({libraryTrackReferences:true}),library:{play:async(...a)=>calls.push(a)}};
 await reference.play(sdk,link);assert.deepEqual(calls,[[link.folderId,23,{track_id:link.trackId,revision:link.revision}]]);
 sdk.library.play=async()=>{calls.push('conflict');throw Object.assign(Error('conflict'),{status:409})};
 await assert.rejects(reference.play(sdk,link),/neu zuordnen/);assert.equal(calls.length,2);
 sdk.capabilities=async()=>({});await assert.rejects(reference.play(sdk,link),/aktuelle MuPiBox/);assert.equal(calls.length,2);
});
test('24 calendar links survive normalization without affecting pictures, templates or reset markers',()=>{
 const input={id:'calendar',title:'Kalender',target:'2099-12-31T12:00:00Z',zone:'Europe/Berlin',theme:'winter',mode:'days',display:'advent',image:'',animation:false,adventAudio:Array.from({length:24},(_,i)=>({...link,index:i,trackTitle:'Tag '+(i+1)}))};
 const normalized=model.validate([input])[0];assert.equal(normalized.adventAudio[23].index,23);assert.equal(normalized.adventImages.length,24);
 assert.deepEqual(model.validate([normalized])[0],normalized);assert.notEqual(normalized.adventAudio,input.adventAudio);
 assert.throws(()=>model.validate([{...input,adventAudio:[link]}]));
 assert.throws(()=>model.validate([{...input,adventAudio:Array(24).fill({...link,revision:''})}]));
});
function pickerHarness(sdk){
 const nodes=[];function node(tag){const n={tag,children:[],disabled:false,textContent:'',value:'',append(...v){this.children.push(...v)},replaceChildren(...v){this.children=[...v]},setAttribute(){},showModal(){this.open=true},close(){this.open=false},querySelectorAll(){const out=[];function walk(n){for(const c of n.children){if(['button','input'].includes(c.tag))out.push(c);walk(c)}}walk(this);return out;}};nodes.push(n);return n;}
 const context={window:{LibraryReference:reference},document:{createElement:node,body:node('body')}};
 vm.runInNewContext(fs.readFileSync('examples/Buecherkiste/admin/library-picker.js','utf8'),context);
 return {picker:context.window.AdminLibraryPicker.create(sdk),find:text=>nodes.find(n=>n.textContent===text),nodes};
}
test('admin picker handles empty pages, retains its folder, and ignores late replies after cancellation',async()=>{
 const calls=[],sdk={library:{folders:async(q,o)=>{calls.push(['folders',o]);return {folders:o?[{id:link.folderId,title:link.folderTitle}]:[],nextOffset:o?-1:30}},tracks:async(id,o)=>{calls.push(['tracks',o]);return {tracks:o?[{index:23,title:link.trackTitle,track_id:link.trackId,revision:link.revision}]:[],nextOffset:o?-1:50}}}};
 const h=pickerHarness(sdk),pending=h.picker.open('Seite 24');await tick();h.find('Weitere Ordner').onclick();await tick();h.find(link.folderTitle).onclick();await tick();h.find('Weitere Titel').onclick();await tick();
 h.find('24. Tag 24').onclick();assert.deepEqual(JSON.parse(JSON.stringify(await pending)),link);
 assert.deepEqual(calls,[['folders',0],['folders',30],['tracks',0],['tracks',50]]);
 const next=h.picker.open('Seite 23');await tick();assert.deepEqual(calls.at(-1),['tracks',0]);h.find('Abbrechen').onclick();assert.equal(await next,null);
 let release;sdk.library.tracks=()=>new Promise(r=>release=r);const late=h.picker.open('Seite 22');h.find('Abbrechen').onclick();release({tracks:[],nextOffset:-1});await tick();assert.equal(await late,null);
});
test('missing admin permission is shown explicitly and cannot return a selected title',async()=>{
 const h=pickerHarness({library:{folders:async()=>{throw Object.assign(Error('denied'),{status:403})},tracks:async()=>{}}});
 const pending=h.picker.open('Türchen 1');await tick();assert.ok(h.nodes.some(n=>/Bibliothek nicht freigegeben/.test(n.textContent)));h.picker.cancel();assert.equal(await pending,null);
});
test('packaged helpers stay identical and admin resources stay inside their lease',()=>{
 const base='examples/Buecherkiste/';
 for(const file of ['library-reference.js'])for(const dest of [base+'admin/'+file,'examples/countdown/'+file,'examples/countdown/admin/'+file])assert.equal(fs.readFileSync(base+file,'utf8'),fs.readFileSync(dest,'utf8'));
 for(const file of ['library-picker.js','library-picker.css'])assert.equal(fs.readFileSync(base+'admin/'+file,'utf8'),fs.readFileSync('examples/countdown/admin/'+file,'utf8'));
 for(const app of ['Buecherkiste','countdown']){const html=fs.readFileSync('examples/'+app+'/admin/index.html','utf8');for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(!m[1].includes('..'));}
});
