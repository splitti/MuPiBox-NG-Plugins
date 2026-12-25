'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const model=require('../examples/mupi-rechenspass/model.js');
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
test('all operations stay in range with exact groups, distinct valid answers and no division by zero',()=>{
 for(const range of ['5','10','20'])for(const operation of Object.keys(model.operations))for(let seed=0;seed<500;seed++){
  const t=model.task(operation,{range},rng(seed));const max=Number(range);
  assert.ok(Number.isInteger(t.answer)&&t.answer>=0&&t.answer<=max);
  assert.ok(t.a>=0&&t.a<=max&&t.b>=1&&t.b<=max);
  assert.equal(t.options.length,3);assert.equal(new Set(t.options).size,3);assert.ok(t.options.includes(t.answer));assert.ok(t.options.every(n=>Number.isInteger(n)&&n>=0&&n<=max));
  const sum=t.groups.reduce((a,b)=>a+b,0);assert.ok(sum<=max);
  if(operation==='add'){assert.equal(t.answer,t.a+t.b);assert.equal(sum,t.answer)}
  if(operation==='subtract'){assert.equal(t.answer,t.a-t.b);assert.equal(sum,t.a)}
  if(operation==='multiply'){assert.equal(t.answer,t.a*t.b);assert.equal(t.groups.length,t.a);assert.ok(t.groups.every(n=>n===t.b))}
  if(operation==='divide'){assert.equal(t.a/t.b,t.answer);assert.equal(t.a%t.b,0);assert.equal(t.groups.length,t.b);assert.ok(t.groups.every(n=>n===t.answer))}
 }
});
test('constant random inputs terminate and speech is generated from the actual task',()=>{
 for(const operation of Object.keys(model.operations))for(const r of [0,.5,1]){
  const t=model.task(operation,{},()=>r);assert.equal(t.options.length,3);assert.ok(!/\d/.test(model.text(t)));assert.ok(model.hint(t).length>10);
 }
 assert.match(model.text({operation:'add',a:1,b:2,theme:'fruit'}),/Ein Apfel und zwei Äpfel/);
});
test('settings use only declared bounded primitives and never disable all operations',()=>{
 const raw={add:false,subtract:false,multiply:false,divide:false,colors:false,shapes:false,sizes:false,quantities:false,range:'100000',theme:'<img>',voice:'yes',extra:'bad'};
 const config=model.normalize(raw);assert.equal(config.add,true);assert.equal(config.range,'10');assert.equal(config.theme,'mixed');assert.equal(config.voice,true);assert.equal(config.extra,undefined);
 assert.throws(()=>model.task('evil'),/freigegeben/);assert.throws(()=>model.task('divide',{divide:false}),/freigegeben/);
 const app=path.join(__dirname,'../examples/mupi-rechenspass'),m=JSON.parse(fs.readFileSync(path.join(app,'manifest.json')));
 assert.deepEqual(new Set(Object.keys(config)),new Set(m.adminSettings.fields.map(f=>f.key)));
 for(const name of ['model.js','art.js','sorting.js'])assert.equal(fs.readFileSync(path.join(app,name),'utf8'),fs.readFileSync(path.join(app,'admin',name),'utf8'));
 assert.equal(fs.readFileSync(path.join(app,'mupibox-sdk.js'),'utf8'),fs.readFileSync(path.join(__dirname,'../sdk/mupibox-sdk.js'),'utf8'));
 const html=fs.readFileSync(path.join(app,'admin/index.html'),'utf8');for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){assert.ok(!match[1].includes('..'));assert.ok(fs.existsSync(path.join(app,'admin',match[1])));}
});


test('division keeps every piece exactly once and only accepts a complete equal distribution',()=>{
 const d=model.distribution(6,3);assert.deepEqual(d.snapshot().counts,[0,0,0]);assert.equal(d.snapshot().remaining,6);assert.equal(d.snapshot().ready,false);
 for(let piece=0;piece<6;piece++)assert.equal(d.move(piece,piece%3),true);
 assert.deepEqual(d.snapshot().counts,[2,2,2]);assert.equal(d.snapshot().ready,true);
 assert.equal(d.move(0,1),true);assert.deepEqual(d.snapshot().counts,[1,3,2]);assert.equal(d.snapshot().ready,false);
 d.move(0,-1);assert.equal(d.snapshot().remaining,1);d.move(0,0);assert.equal(d.snapshot().ready,true);
 for(const pair of [[-1,0],[6,0],[0,3],[0,-2],[.5,0],[0,.5]])assert.equal(d.move(...pair),false);
 const copy=d.snapshot();copy.places[0]=99;copy.counts[0]=99;assert.deepEqual(d.snapshot().counts,[2,2,2]);assert.equal(d.snapshot().places.length,6);
 assert.throws(()=>model.distribution(5,3));assert.throws(()=>model.distribution(0,2));
});
test('introductory rows transpose without changing quantity or answer choices',()=>{
 const t=model.example('multiply',{theme:'toys'}),flipped=model.transpose(t);
 assert.equal(t.a,2);assert.equal(t.b,5);assert.equal(t.answer,10);assert.equal(flipped.a,5);assert.equal(flipped.b,2);assert.equal(flipped.answer,10);assert.deepEqual(flipped.options,t.options);assert.deepEqual(model.transpose(flipped),t);
 const divided=model.example('divide',{theme:'toys'});assert.equal(divided.a,6);assert.equal(divided.b,3);assert.equal(divided.answer,2);assert.match(model.text(divided),/leere Straßen/);assert.match(model.text(t),/Reihen/);
 for(const op of ['multiply','divide'])assert.ok(model.example(op,{range:'5'}).a<=5);
});


test('object size uses free basket space and fits dense collections when possible',()=>{
 const {fitObjects}=require('../examples/mupi-rechenspass/distribute.js');
 assert.ok(fitObjects(740,82,6)>=78);assert.ok(fitObjects(230,90,2)>=84);
 assert.equal(fitObjects(230,90,2),90);
 const dense=fitObjects(380,96,10);assert.ok(dense>=44&&dense<60);
 for(const [w,h,n] of [[740,82,6],[230,90,2],[380,96,10],[130,60,2]]){
  const size=fitObjects(w,h,n);assert.ok(Math.floor((w+4)/(size+4))*Math.floor((h+4)/(size+4))>=n);
 }
 assert.equal(fitObjects(0,0,6),44);
});


test('TTS uses natural singular and accusative forms rather than bare digit one',()=>{
 assert.match(model.text({operation:'add',a:1,b:1,theme:'toys'}),/^Ein Auto und ein Auto/);
 assert.match(model.text({operation:'subtract',a:3,b:1,theme:'fruit'}),/Da sind drei Äpfel\. Nimm einen Apfel weg/);
 assert.match(model.text({operation:'subtract',a:2,b:1,theme:'toys'}),/Nimm ein Auto weg/);
 assert.match(model.text({operation:'multiply',a:1,b:1,theme:'fruit'}),/Eine Reihe\. In dieser Reihe liegt ein Apfel/);
 assert.match(model.text({operation:'multiply',a:3,b:1,theme:'toys'}),/Drei Reihen\. In jeder Reihe steht ein Auto/);
 assert.match(model.text({operation:'multiply',a:2,b:5,theme:'fruit'}),/In jeder Reihe liegen fünf Äpfel/);
 assert.match(model.text({operation:'divide',a:6,b:3,theme:'toys'}),/^Verteile sechs Autos auf drei leere Straßen/);
 for(const theme of ['fruit','toys'])for(const operation of Object.keys(model.operations))for(let seed=0;seed<100;seed++)assert.doesNotMatch(model.text(model.task(operation,{theme,range:'20'},rng(seed))),/\beins (Apfel|Äpfel|Auto|Autos|Reihe)/i);
});


test('sorting isolates one feature and assigns every item to one matching target',()=>{
 const sort=require('../examples/mupi-rechenspass/sorting.js'),art=require('../examples/mupi-rechenspass/art.js');
 for(const operation of ['colors','shapes','sizes','quantities'])for(const sortLevel of ['2','3'])for(let seed=0;seed<100;seed++){
  const t=sort.task(operation,{sortLevel},rng(seed));assert.equal(t.targets.length,Number(sortLevel));assert.ok(t.items.length>=Number(sortLevel)&&t.items.length<=Number(sortLevel)*3);
  const d=sort.assignment(t);assert.equal(d.snapshot().ready,false);assert.equal(d.snapshot().remaining,t.items.length);
  t.items.forEach((item,i)=>{const correct=t.targets.findIndex(target=>target.key===item.key);assert.ok(correct>=0);assert.equal(d.move(i,(correct+1)%t.b),false);assert.equal(d.snapshot().places[i],-1);assert.equal(d.move(i,correct),true);assert.ok(sort.label(t,i).length>0);const picture=sort.visual(t,item.key,art);assert.ok(picture.startsWith('<svg'));assert.equal((picture.match(/<svg\b/g)||[]).length,1);assert.equal((picture.match(/<\/svg>/g)||[]).length,1);});
  assert.equal(d.snapshot().ready,true);assert.deepEqual(d.snapshot().counts,t.targets.map(v=>t.items.filter(item=>item.key===v.key).length));d.move(0,-1);assert.equal(d.snapshot().remaining,1);assert.equal(d.snapshot().ready,false);
  const copy=d.snapshot();copy.places[0]=99;assert.equal(d.snapshot().places[0],-1);assert.equal(d.move(-1,0),false);assert.equal(d.move(0,99),false);
  if(operation==='sizes'&&sortLevel==='2')assert.deepEqual(t.targets.map(x=>x.key),['small','large']);
 }
 assert.throws(()=>sort.task('unknown'));
});
test('sorting-only configuration stays valid and old settings receive enabled learning defaults',()=>{
 const c=model.normalize({add:false,subtract:false,multiply:false,divide:false,colors:true});assert.equal(c.add,false);assert.equal(c.colors,true);assert.equal(model.normalize({range:'5'}).range,'5');assert.equal(model.normalize({}).sortLevel,'2');
});

test("division labels distinguish toy roads and fruit baskets",()=>{const toy=model.example("divide",{theme:"toys"}),fruit=model.example("divide",{theme:"fruit"});assert.match(model.text(toy),/Straßen/);assert.doesNotMatch(model.text(toy),/Korb|Körbe/);assert.match(model.hint(toy),/Straße/);assert.match(model.text(fruit),/Körbe/);assert.match(model.hint(fruit),/Korb|Körbe/);});

test('sorting varies meaningful task contents and never repeats directly, even with constant RNG',()=>{
 const sort=require('../examples/mupi-rechenspass/sorting.js');const signature=t=>JSON.stringify([t.theme,t.targets.map(v=>[v.key,t.items.filter(i=>i.key===v.key).length]).sort()]);
 for(const operation of ['colors','shapes','sizes','quantities'])for(const sortLevel of ['2','3'])for(const random of [()=>0,()=>.5,()=>1,rng(17)]){let previous=null;for(let i=0;i<40;i++){const task=sort.task(operation,{sortLevel},random,previous);if(previous)assert.notEqual(signature(task),signature(previous));for(const target of task.targets){const count=task.items.filter(v=>v.key===target.key).length;assert.ok(count>=1&&count<=3);}previous=task;}}
 for(const operation of ['colors','shapes','quantities']){const sets=new Set(),random=rng(12345);for(let i=0;i<100;i++)sets.add(sort.task(operation,{sortLevel:'2'},random).targets.map(v=>v.key).sort().join(','));assert.equal(sets.size,3);}
 for(const theme of ['fruit','toys'])for(let i=0;i<20;i++)assert.equal(sort.task('quantities',{theme},rng(i)).theme,theme);
 const random=rng(42),themes=new Set(Array.from({length:50},()=>sort.task('quantities',{theme:'mixed'},random).theme));assert.equal(themes.size,2);
});
