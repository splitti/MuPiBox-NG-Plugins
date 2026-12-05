const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,reference,storageKey,clean}=require('../examples/Buecherkiste/book-library.js');
const folderId='a'.repeat(32),link={folderId,folderTitle:'Hörbuch',index:2,trackTitle:'Kapitel 3'};
const page='books/mein-buch/images/edit-a-01.jpg';
function fixture(){
 const values=new Map(),calls=[];
 const sdk={isHosted:true,supports:async()=>true,storage:{get:async k=>values.get(k)??null,set:async(k,v)=>{values.set(k,structuredClone(v));calls.push(['save',k])}},library:{
  folders:async(q,o,l)=>({folders:[{id:folderId,title:'Hörbuch',trackCount:3}],nextOffset:-1}),
  tracks:async(id,o,l)=>({tracks:[{index:o,title:'Kapitel '+(o+1)}],nextOffset:-1}),
  play:async(id,index)=>{calls.push(['play',id,index]);return {ok:true}}
 },playback:{control:async action=>{calls.push(['control',action])}}};
 return {sdk,core:create(sdk),values,calls};
}
test('references contain only opaque IDs, titles and safe indices',()=>{
 assert.deepEqual(reference(link),link);
 for(const bad of [{...link,folderId:'/music/private'}, {...link,index:-1},{...link,index:1.5},{...link,trackTitle:undefined}])assert.throws(()=>reference(bad));
 const value=clean(null,'smb:mein-buch');value.pages['../secret']=link;assert.throws(()=>clean(value,'smb:mein-buch'));
});
test('book and page links persist separately; removing a page falls back to the book',async()=>{
 const f=fixture(),base=await f.core.load('smb:mein-buch'),draft=structuredClone(base);
 draft.bookLink={...link,index:null,trackTitle:''};draft.pages[page]=link;
 await f.core.save('smb:mein-buch',draft,base);
 const restored=await f.core.load('smb:mein-buch');
 assert.deepEqual(f.core.resolve(restored,page),link);
 assert.equal(f.core.resolve(restored,'books/mein-buch/images/02.jpg').index,null);
 delete restored.pages[page];await f.core.save('smb:mein-buch',restored,draft);
 assert.equal(f.core.resolve(await f.core.load('smb:mein-buch'),page).index,null);
 assert.match(storageKey('smb:mein-buch'),/^[a-zA-Z0-9_.-]{1,80}$/);
 assert.notEqual(storageKey('smb:mein-buch'),storageKey('mein-buch'));
});
test('stale saves, quota errors and malformed stored data never report success',async()=>{
 const f=fixture(),base=await f.core.load('buch'),next=structuredClone(base);next.bookLink=link;
 f.values.set(storageKey('buch'),next);
 await assert.rejects(f.core.save('buch',base,base),/zwischenzeitlich/);
 f.sdk.storage.set=async()=>{throw Error('quota')};
 await assert.rejects(f.core.save('buch',next,next),/quota/);
 f.values.set(storageKey('buch'),{...next,bookId:'anderes'});
 await assert.rejects(f.core.load('buch'),/ungültig/);
});
test('play revalidates the selected title before starting; no automatic playback on load',async()=>{
 const f=fixture();await f.core.load('buch');assert.equal(f.calls.length,0);
 await f.core.play(link);assert.deepEqual(f.calls,[['play',folderId,2]]);
 f.sdk.library.tracks=async()=>({tracks:[{index:2,title:'Anderer Inhalt'}]});
 await assert.rejects(f.core.play(link),/geändert/);assert.equal(f.calls.length,1);
});
test('a whole folder starts without a track override; Stop is explicit',async()=>{
 const f=fixture();await f.core.play({...link,index:null,trackTitle:''});
 assert.deepEqual(f.calls,[['play',folderId,undefined]]);
 await f.core.stop();assert.deepEqual(f.calls.at(-1),['control','stop']);
});
test('cancel/pause during title validation prevents a late playback request',async()=>{
 const f=fixture();let finish;
 f.sdk.library.tracks=()=>new Promise(r=>finish=r);
 const pending=f.core.play(link);await new Promise(r=>setImmediate(r));
 f.core.cancel();finish({tracks:[{index:2,title:link.trackTitle}]});
 assert.equal(await pending,false);assert.equal(f.calls.length,0);
});
test('older hosts, missing permission and standalone preview are handled explicitly',async()=>{
 const f=fixture();f.sdk.isHosted=false;await assert.rejects(f.core.available(),/Web-Vorschau/);
 f.sdk.isHosted=true;f.sdk.supports=async()=>false;
 await assert.rejects(f.core.available(),/freigegeben/);
 await assert.rejects(f.core.play(link),/freigegeben/);
 assert.equal(f.calls.length,0);
});
test('empty search pages retain pagination; invalid next offsets and paths are rejected',async()=>{
 const f=fixture();f.sdk.library.folders=async()=>({folders:[],nextOffset:500});
 assert.equal((await f.core.folders('Maus',0)).nextOffset,500);
 f.sdk.library.folders=async()=>({folders:[],nextOffset:0});
 await assert.rejects(f.core.folders(),/Bibliotheksantwort/);
 f.sdk.library.tracks=async()=>({tracks:[{index:-1,title:'bad'},{index:0,title:'ok'}],nextOffset:-1});
 assert.deepEqual((await f.core.tracks(folderId)).tracks,[{index:0,title:'ok'}]);
});
