'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('../examples/countdown/model.js');
const event=(extra={})=>({id:'birthday',title:'Mein Geburtstag',target:'2026-12-24T11:00:00.000Z',zone:'Europe/Berlin',theme:'winter',mode:'days',image:'',animation:true,...extra});

test('existing numbered door pictures in personal subfolders survive loading and saving unchanged',()=>{
 const images=Array.from({length:24},(_,i)=>'bilder/Adventskalender/'+String(i+1).padStart(2,'0')+' - Die Überraschung.jpg');
 const source=event({display:'advent',image:'bilder/Weihnachten/Mein Hintergrund.PNG',adventImages:images});
 const loaded=model.validate([source])[0];assert.deepEqual(loaded.adventImages,images);assert.equal(loaded.image,source.image);
 assert.deepEqual(model.validate([JSON.parse(JSON.stringify(loaded))])[0],loaded);
 for(const [extension,mime] of [['JPEG','image/jpeg'],['png','image/png'],['WEBP','image/webp'],['GIF','image/gif']]){
  const path='bilder/Kinder/01 - Schöne Wünsche.'+extension;assert.equal(model.picture(path),true);assert.equal(model.pictureMime(path),mime);
 }
 for(const path of ['bilder/../x.jpg','bilder/.hidden/x.jpg','bilder//x.jpg','bilder/a/./x.jpg','bilder/%2e%2e/x.jpg','bilder/a\\x.jpg','bilder/x.jpg?x=1','https://example.com/x.jpg','bilder/a.svg','bilder/ x.jpg'])assert.equal(model.picture(path),false,path);
});
test('admin dependencies stay within its asset directory and model copies match',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../examples/countdown');
 assert.equal(fs.readFileSync(path.join(root,'model.js'),'utf8'),fs.readFileSync(path.join(root,'admin/model.js'),'utf8'));
 const html=fs.readFileSync(path.join(root,'admin/index.html'),'utf8');
 for(const match of html.matchAll(/<script src="([^"]+)"/g)){
  assert.ok(!match[1].includes('..'));assert.ok(fs.existsSync(path.join(root,'admin',match[1])));
 }
});
test('only scoped image paths, valid dates and bounded event lists are accepted',()=>{
 assert.equal(model.validate([event()])[0].title,'Mein Geburtstag');
 for(const image of ['../x.jpg','bilder/../x.jpg','https://example.com/x.jpg','bilder/a.svg','bilder/a.jpg?q=x'])assert.throws(()=>model.validate([event({image})]));
 for(const extra of [{target:'invalid'},{target:'2101-01-01T00:00:00Z'},{zone:'not-a-zone'},{title:''},{mode:'seconds'},{theme:'script'},{animation:'yes'}])assert.throws(()=>model.validate([event(extra)]));
 assert.throws(()=>model.validate([event(),event()]));assert.throws(()=>model.validate(Array.from({length:13},(_,i)=>event({id:String(i)}))));
});
test('rounds remaining minutes and days upward without negative times',()=>{
 const item=event({target:'2026-12-24T12:00:00Z'}),target=Date.parse(item.target);
 const time=model.remaining(item,target-86400000-3600000-1);
 assert.equal(time.days,2);assert.equal(time.fullDays,1);assert.equal(time.hours,1);assert.equal(time.minutes,1);
 assert.equal(model.remaining(item,target-1).minutes,1);assert.equal(model.remaining(item,target).done,true);assert.equal(model.remaining(item,target+10000).days,0);
});
test('sleeps counts calendar boundaries including short and long DST nights',()=>{
 const spring=event({target:'2027-03-28T10:00:00Z'});
 assert.equal(model.remaining(spring,Date.parse('2027-03-27T22:30:00Z')).sleeps,1);
 const autumn=event({target:'2027-10-31T11:00:00Z'});
 assert.equal(model.remaining(autumn,Date.parse('2027-10-30T21:30:00Z')).sleeps,1);
 assert.equal(model.remaining(spring,Date.parse('2027-03-28T00:30:00Z')).sleeps,0);
});
test('sleeps uses saved event timezone rather than runtime machine timezone',()=>{
 const item=event({target:'2026-12-25T02:00:00Z',zone:'America/New_York'});
 assert.equal(model.remaining(item,Date.parse('2026-12-24T01:00:00Z')).sleeps,1);
});
test('background choice is retained and older countdowns keep the side image layout',()=>{
 assert.equal(model.validate([event()])[0].imageLayout,'side');
 assert.equal(model.validate([event({imageLayout:'background'})])[0].imageLayout,'background');
 assert.throws(()=>model.validate([event({imageLayout:'unknown'})]));
 assert.equal(model.validate([event()])[0].imageFit,'contain');
 assert.equal(model.validate([event({imageFit:'cover'})])[0].imageFit,'cover');
 assert.throws(()=>model.validate([event({imageFit:'stretch'})]));
 assert.equal(model.validate([event()])[0].sleepSymbol,false);assert.equal(model.validate([event({sleepSymbol:true})])[0].sleepSymbol,true);
 assert.throws(()=>model.validate([event({sleepSymbol:'yes'})]));
});
test('all unit checkbox combinations roll larger units into the first selected unit',()=>{
 const units=['days','hours','minutes','seconds'],scales={days:86400,hours:3600,minutes:60,seconds:1};
 const now=Date.parse('2026-12-01T00:00:00Z'),diff=25*3600+61;
 for(let mask=1;mask<16;mask++){
  const selected=units.filter((unit,index)=>mask&(1<<index));
  const item=model.validate([event({mode:'custom',units:selected,target:new Date(now+diff*1000+1).toISOString()})])[0];
  const result=model.parts(item,now),smallest=scales[selected.at(-1)];
  assert.deepEqual(result.map(part=>part.unit),selected);
  assert.equal(result.reduce((sum,part)=>sum+part.value*scales[part.unit],0),Math.ceil((diff+.001)/smallest)*smallest);
 }
 assert.throws(()=>model.validate([event({mode:'custom',units:[]})]));
 assert.equal(model.validate([event()])[0].showText,false);
 assert.equal(model.validate([event({showText:true})])[0].showText,true);
});
test('GIF validation accepts animation and rejects oversized or truncated content',()=>{
 const bytes=new Uint8Array(Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64'));
 assert.equal(model.validateGif(bytes).frames,1);
 const oversized=bytes.slice();oversized[6]=33;oversized[7]=3;assert.throws(()=>model.validateGif(oversized));
 assert.throws(()=>model.validateGif(bytes.slice(0,-1)));assert.throws(()=>model.validateGif(new Uint8Array([1,2,3])));
 const start=bytes.indexOf(0x2c),frame=bytes.slice(start,-1);
 const animated=new Uint8Array(bytes.length+frame.length);animated.set(bytes.slice(0,-1));animated.set(frame,bytes.length-1);animated[animated.length-1]=0x3b;
 assert.equal(model.validateGif(animated).frames,2);
 assert.equal(model.validate([event({image:'bilder/pinguin.gif'})])[0].image,'bilder/pinguin.gif');
});
test('wait clock uses one full clockwise turn over minutes or multiple days and clamps at the endpoints',()=>{
 for(const duration of [60000,7*86400000]){
  const start=Date.parse('2026-12-01T00:00:00Z'),item=event({display:'dial',waitStart:new Date(start).toISOString(),target:new Date(start+duration).toISOString()});
  const valid=model.validate([item])[0];
  assert.equal(model.dial(valid,start-5000).progress,0);assert.equal(model.dial(valid,start).angle,0);
  assert.equal(model.dial(valid,start+duration/4).angle,90);assert.equal(model.dial(valid,start+duration/2).angle,180);
  assert.equal(model.dial(valid,start+duration).angle,360);assert.equal(model.dial(valid,start+duration+5000).sector,'');
  assert.match(model.dial(valid,start).sector,/A100 100/);
  assert.equal(model.dial(valid,start+duration*.75).progress,.75);
 }
 assert.throws(()=>model.validate([event({display:'dial',waitStart:''})]));
 assert.throws(()=>model.validate([event({display:'dial',waitStart:'2027-01-01T00:00:00Z'})]));
 assert.equal(model.validate([event()])[0].display,'numbers');
});
test('chronological order and expiry use an exact one-hour grace period and retain unfinished drafts',()=>{
 const now=Date.parse('2026-12-01T12:00:00Z'),item=(id,offset)=>event({id,target:new Date(now+offset).toISOString()});
 const items=[item('late',86400000),item('boundary',-3600000),item('near',1000),item('grace',-3599999),{...event({id:'draft'}),target:''}];
 assert.deepEqual(model.current(items,now).map(item=>item.id),['grace','near','late','draft']);
 assert.equal(items.length,5,'does not mutate the original settings');
 assert.deepEqual(model.current(items,now+1).map(item=>item.id),['near','late','draft']);
});
test('every built-in event GIF has a valid bounded animated asset including all boy variants',()=>{
 const fs=require('node:fs'),path=require('node:path');
 assert.equal(model.eventGifs.length,19);
 for(const gif of model.eventGifs){
  const data=new Uint8Array(fs.readFileSync(path.join(__dirname,'../examples/countdown/assets/events',gif.id+'.gif')));
  assert.equal(model.validateGif(data).frames,2);assert.equal(model.validate([event({eventGif:gif.id})])[0].eventGif,gif.id);
 }
 assert.throws(()=>model.validate([event({eventGif:'../escape'})]));
 assert.equal(model.validate([event()])[0].eventGif,'');
});
test('hands show actual remaining days and hours rather than ten proportional stages',()=>{
 const start=Date.parse('2026-12-01T00:00:00Z'),duration=10*86400000;
 const item=model.validate([event({display:'hands',fingerUnit:'days',target:new Date(start+duration).toISOString()})])[0];
 assert.equal(model.fingers(item,start-1000),10);
 for(let step=0;step<=10;step++)assert.equal(model.fingers(item,start+duration*step/10),10-step);
 assert.equal(model.fingers(item,start+duration+1000),0);
 assert.equal(model.fingers(item,start+3*86400000),7);
 const hours=model.validate([event({display:'hands',fingerUnit:'hours',target:new Date(start+2*3600000).toISOString()})])[0];
 assert.equal(model.fingers(hours,start),2);assert.equal(model.fingerValue({...hours,target:new Date(start+24*3600000).toISOString()},start),24);
 assert.equal(model.fingers({...hours,target:new Date(start+24*3600000).toISOString()},start),10);
 assert.match(model.speech(hours,start),/Noch 2 Stunden/);
 assert.match(model.speech({...item,sleepSymbol:true},start+3*86400000),/Noch 7mal schlafen/);
 assert.match(model.speech({...hours,target:new Date(start).toISOString()},start),/Jetzt ist es so weit/);
});
test('custom speech fully replaces the automatic sentence and updates only its explicit rest-time marker',()=>{
 const now=Date.parse('2026-12-01T12:00:00Z');
 const item=model.validate([event({title:'nur noch schlafen bis Ostern',mode:'sleeps',target:'2026-12-05T12:00:00Z',speechText:'Nur noch {restzeit} bis Ostern.'})])[0];
 assert.equal(model.speech(item,now),'Nur noch 4mal schlafen bis Ostern.');
 assert.equal(model.speech(item,now+86400000),'Nur noch 3mal schlafen bis Ostern.');
 assert.equal(model.speech({...item,speechText:'Bald kommt der Osterhase.'},now),'Bald kommt der Osterhase.');
 assert.throws(()=>model.validate([event({speechText:'x'.repeat(501)})]));
 assert.throws(()=>model.validate([event({speechText:'{restzeit} {restzeit}'})]));
});

test('Waldweihnacht assets are explicit local JPEGs and old GIF assignments remain valid',()=>{
 const fs=require('node:fs'),path=require('node:path');
 assert.equal(model.adventPictures.length,24);assert.equal(new Set(model.adventPictures.map(p=>p.id)).size,24);
 const original=model.validate([event()])[0];assert.equal(original.adventDoors[0],model.eventGifs[0].id);
 const upgraded=model.validate([{...original,adventDoors:model.adventPictures.map(p=>p.id)}])[0];
 for(const picture of model.adventPictures){
  assert.equal(model.adventAsset(picture.id),picture.asset);assert.match(picture.asset,/^assets\/advent-waldwinter\/\d\d-[a-z-]+\.jpg$/);
  const bytes=fs.readFileSync(path.join(__dirname,'../examples/countdown',picture.asset));assert.equal(bytes[0],255);assert.equal(bytes[1],216);assert.ok(bytes.length<2*1024*1024);
 }
 assert.deepEqual(upgraded.adventDoors,model.adventPictures.map(p=>p.id));assert.equal(model.adventAsset('ostern'),'assets/events/ostern.gif');assert.equal(model.adventAsset('../../private'),'');
 assert.throws(()=>model.validate([{...original,adventDoors:Array(24).fill('waldwinter-99')}]),/24 Türchen/);
});

test('current-year advent calendars come first from local December midnight without changing other date ordering',()=>{
 const calendar=event({id:'advent',display:'advent',target:'2026-12-31T22:59:59Z'}),near=event({id:'near',target:'2026-12-02T12:00:00Z'}),later=event({id:'later',target:'2026-12-10T12:00:00Z'}),future=event({id:'future',display:'advent',target:'2027-12-31T22:59:59Z'});
 const items=[later,calendar,future,near],before=Date.parse('2026-11-30T22:59:59Z'),after=before+1000;
 assert.deepEqual(model.current(items,before).map(x=>x.id),['near','later','advent','future']);
 assert.deepEqual(model.current(items,after).map(x=>x.id),['advent','near','later','future']);
 assert.deepEqual(model.chronological(items,after).map(x=>x.id),['advent','near','later','future']);
 const west={...calendar,id:'west',zone:'America/New_York'};
 assert.deepEqual(model.current([west,near],Date.parse('2026-12-01T04:59:59Z')).map(x=>x.id),['near','west']);
 assert.deepEqual(model.current([west,near],Date.parse('2026-12-01T05:00:00Z')).map(x=>x.id),['west','near']);
 assert.deepEqual(items.map(x=>x.id),['later','advent','future','near']);
 assert.deepEqual(model.chronological([{...calendar,target:'2026-12-31T23:59:59Z',zone:'UTC'},event({id:'newyear',target:'2026-12-31T23:59:58Z'})],Date.parse('2027-01-01T00:00:00Z')).map(x=>x.id),['newyear','advent']);
});
