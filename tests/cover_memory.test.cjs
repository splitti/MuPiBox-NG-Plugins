'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const E=require('../examples/cover-memory/engine.js');
test('all classic themes have independent 4, 6 and 8 pairs',()=>{
 for(const theme of ['mixed','shapes','animals','numbers'])for(const count of [4,6,8]){
  const state=E.board(E.classic(theme),count);
  assert.equal(state.cards.length,2*count);
  const keys=new Set(state.cards.map(c=>c.key));assert.equal(keys.size,count);
  for(const key of keys){const pair=state.cards.filter(c=>c.key===key);assert.equal(pair.length,2);assert.notEqual(pair[0],pair[1]);}
 }
});
test('mismatch locks board, resets; matched pairs and win are counted',()=>{
 const s=E.board(E.classic('numbers'),4);
 const different=s.cards.findIndex(c=>c.key!==s.cards[0].key);
 assert.equal(E.flip(s,0),'first');assert.equal(E.flip(s,different),'miss');
 assert.equal(E.flip(s,1),'ignored');E.close(s);
 assert.equal(s.cards.some(c=>c.open),false);
 for(const key of new Set(s.cards.map(c=>c.key))){
  const [a,b]=s.cards.map((c,i)=>c.key===key?i:-1).filter(i=>i>=0);
  assert.equal(E.flip(s,a),'first');
  const expected=s.matches===3?'won':'match'; assert.equal(E.flip(s,b),expected);
 }
 assert.equal(s.matches,4);assert.equal(s.attempts,5);
});
test('small local cover pool does not invent duplicate pairs',()=>{
 const s=E.board([{key:'a',image:'one'},{key:'a',image:'one'},{key:'b',image:'two'}],8);
 assert.equal(s.cards.length,4);
});

// These cases were covered by the native game's QML test until the game moved
// into this app.
test('turning the same card twice is ignored and not counted',()=>{
 const s=E.board(E.classic('numbers'),4);
 assert.equal(E.flip(s,0),'first');assert.equal(E.flip(s,0),'ignored');
 assert.equal(s.attempts,0);assert.equal(s.first,0);assert.equal(s.matches,0);
});

async function startApp(sdk){
 const element=dataset=>({dataset:dataset||{},children:[],attributes:{},classList:{toggle(){}},handlers:{},textContent:'',
  setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,f){this.handlers[k]=f;},replaceChildren(...c){this.children=c;}});
 const ids={board:element(),status:element(),stats:element(),shuffle:element(),themes:element()};
 const groups={mode:['covers','classic'],theme:['mixed','shapes','animals','numbers'],pairs:['4','6','8']};
 const buttons=Object.entries(groups).flatMap(([k,values])=>values.map(v=>element({[k]:v})));
 const document={documentElement:{},getElementById:id=>ids[id],createElement:()=>element(),
  querySelectorAll:query=>buttons.filter(b=>Object.keys(b.dataset).some(k=>query.includes('data-'+k)))};
 const window={MemoryEngine:E,MuPiBoxSDK:{on(){},getContext:async()=>({language:'de'}),...sdk}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../examples/cover-memory/app.js'),'utf8'),
  {window,document,setTimeout(){},clearTimeout(){},setInterval(){}});
 await new Promise(setImmediate);
 const mode=name=>buttons.find(b=>b.dataset.mode===name).attributes['aria-pressed'];
 return {cards:ids.board.children.length,status:ids.status.textContent,covers:mode('covers'),classic:mode('classic'),themesHidden:ids.themes.hidden};
}

test('without usable covers the app falls back to the classic game and says so',async()=>{
 const cases={
  'old host':{supports:async()=>false},
  'no covers':{supports:async()=>true,covers:{sample:async()=>[]}},
  'one cover':{supports:async()=>true,covers:{sample:async()=>['one']}},
  'request fails':{supports:async()=>true,covers:{sample:async()=>{throw Error('HTTP 403');}}}
 };
 for(const [name,sdk] of Object.entries(cases)){
  const app=await startApp(sdk);
  assert.equal(app.classic,'true',name);assert.equal(app.covers,'false',name);
  assert.equal(app.themesHidden,false,name);assert.equal(app.cards,12,name);
  assert.match(app.status,/klassisches Memory/,name);
 }
});

test('enough covers start a round with covers',async()=>{
 const app=await startApp({supports:async()=>true,covers:{sample:async()=>['a','b','c','d','e','f','g','h']}});
 assert.equal(app.covers,'true');assert.equal(app.themesHidden,true);assert.equal(app.cards,12);assert.equal(app.status,'');
});
