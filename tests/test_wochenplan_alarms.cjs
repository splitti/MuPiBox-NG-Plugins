process.env.TZ='Europe/Berlin';
const {test}=require('node:test'),a=require('node:assert/strict');
const m=require('../examples/mupi-wochenplan/model.js'),alarms=require('../examples/mupi-wochenplan/alarms.js');
const clone=v=>JSON.parse(JSON.stringify(v));
function fixture(){
 let clock=new Date(2026,11,17,10,0).getTime(),active=true,notes=0,shown=[],status='',failStorage=false,denied=false,rows=[],store=null,calls=[];
 const cfg=m.config({alarmEnabled:true,alarmSound:true}),model=m.create(null,cfg);
 for(const [name,time] of [['arzt','10:01'],['lesen','10:02'],['kita','10:03']])model.add(3,name,time,undefined,true);
 const sdk={isHosted:true,storage:{get:async()=>clone(store),set:async(k,v)=>{calls.push(['save',clone(v)]);if(failStorage)throw Error('storage failed');store=clone(v);}},supports:async()=>!denied,timer:{list:async()=>{if(denied)throw Error('permission denied');return {timers:clone(rows)}},set:async(slot,delay)=>{calls.push(['set',slot,delay]);rows=rows.filter(r=>r.slot!==slot);rows.push({slot,dueAt:new Date(clock+delay*1000).toISOString(),delivered:false});return {timers:clone(rows)}},cancel:async slot=>{calls.push(['cancel',slot]);rows=rows.filter(r=>r.slot!==slot);return {timers:clone(rows)}}},audio:{playNote:async()=>{calls.push(['tone']);notes++;}}};
 const make=(options={})=>alarms.create({sdk,read:async()=>({cfg,plan:model.snapshot()}),active:()=>active,now:()=>clock,onAlarm:async e=>shown.push(e),onStatus:s=>status=s,...options});
 return {cfg,model,sdk,make,get rows(){return rows},get store(){return store},get notes(){return notes},get shown(){return shown},get status(){return status},calls,setClock:v=>clock=v,advance:ms=>clock+=ms,deliver:slot=>{rows.find(r=>r.slot===slot).delivered=true},set active(v){active=v},set failStorage(v){failStorage=v},set denied(v){denied=v}};
}
test('reminders and sound default off; item alarm survives save/move/undo and clears without time',()=>{
 a.equal(m.config().alarmEnabled,false);a.equal(m.config().alarmSound,false);
 const p=m.create(),id=p.add(0,'kita','08:00',undefined,true),saved=p.snapshot();a.equal(saved.days[0][0].alarm,true);p.move(id,1);a.equal(p.find(id).item.alarm,true);p.restore(saved);p.setTime(id,'09:00',false);a.equal(p.find(id).item.alarm,undefined);p.setTime(id,'10:00',true);p.setTime(id,'');a.equal(p.find(id).item.alarm,undefined);
 a.equal(m.config({template:saved.days.map(day=>day.map(({magnet,time,alarm})=>({magnet,time,alarm})))}).template[0][0].alarm,true);
});
test('upcoming local times sort, untimed excluded, week rollover and midnight',()=>{
 const f=fixture(),base=new Date(2026,11,17,10,0).getTime();a.deepEqual(alarms.upcoming(f.model.snapshot(),f.cfg,base).map(e=>e.time),['10:01','10:02','10:03']);
 const p=m.create();p.add(3,'arzt','09:00',undefined,true);p.add(4,'kita','00:00',undefined,true);p.add(3,'lesen','',undefined,true);const entries=alarms.upcoming(p.snapshot(),f.cfg,base);a.equal(entries.length,2);a.equal(new Date(entries[0].due).getDate(),18);a.equal(new Date(entries[1].due).getDate(),24);
});
test('DST boundaries retain local wall-clock scheduling',()=>{
 const f=fixture(),p=m.create();p.add(6,'lesen','08:00',undefined,true);
 for(const date of [new Date(2027,2,27,8),new Date(2027,9,30,8)]){const e=alarms.upcoming(p.snapshot(),f.cfg,date.getTime())[0];a.equal(new Date(e.due).getHours(),8);a.equal(new Date(e.due).getDay(),0);}
});
test('two closest slots persist and refresh never resets unchanged deadlines',async()=>{
 const f=fixture(),c=f.make();await c.refresh();a.equal(f.rows.length,2);a.deepEqual(f.calls.filter(v=>v[0]==='set').map(v=>v[2]),[60,120]);const due=f.rows.map(r=>r.dueAt);f.advance(10000);await c.refresh();a.deepEqual(f.rows.map(r=>r.dueAt),due);a.equal(f.calls.filter(v=>v[0]==='set').length,2);await c.stop();a.equal(f.rows.length,2);
});
test('restart after power-off delivers once, before sound persists claim, then replenishes',async()=>{
 const f=fixture();await f.make().refresh();f.advance(90000);f.deliver(1);const c=f.make();await c.refresh();a.equal(f.shown.length,1);a.equal(f.shown[0].title,'Arzttermin');a.equal(f.notes,1);a.equal(f.rows.length,2);a.ok(f.store.entries.some(e=>e.time==='10:03'));const tone=f.calls.findIndex(v=>v[0]==='tone');a.ok(f.calls.slice(0,tone).some(v=>v[0]==='save'&&v[1].handled.length===1));await c.refresh();await f.make().refresh();a.equal(f.notes,1);
});
test('deletion, move and disabling revoke old timers, no stale alarm',async()=>{
 const f=fixture(),c=f.make();await c.refresh();const id=f.store.entries[0].itemId;f.model.remove(id);f.advance(65000);f.deliver(1);await c.refresh();a.equal(f.notes,0);a.equal(f.shown.length,0);a.ok(!f.store.entries.some(e=>e.itemId===id));f.cfg.alarmEnabled=false;await c.refresh();a.equal(f.rows.length,0);
});
test('third earlier entry replaces farther slot; same-time entries occupy separate slots',async()=>{
 const f=fixture(),c=f.make();await c.refresh();f.model.add(3,'fussball','10:01',undefined,true);await c.refresh();a.ok(f.store.entries.every(e=>e.time==='10:01'));a.equal(f.rows.length,2);
});
test('unclaimed just-due timer is not erased by refresh',async()=>{
 const f=fixture(),c=f.make();await c.refresh();const due=f.rows.find(r=>r.slot===1).dueAt;f.advance(70000);await c.refresh();a.equal(f.rows.find(r=>r.slot===1).dueAt,due);a.equal(f.notes,0);f.deliver(1);await c.refresh();a.equal(f.notes,1);
});
test('hidden or paused views do not consume alarms; late grace and sound opt-out',async()=>{
 const f=fixture(),c=f.make();await c.refresh();f.advance(70000);f.deliver(1);f.active=false;await c.refresh();a.equal(f.notes,0);a.equal(f.rows[0].delivered,true);f.active=true;f.cfg.alarmSound=false;await c.refresh();a.equal(f.notes,0);a.equal(f.shown.length,1);
 const g=fixture(),d=g.make();await d.refresh();g.advance(400000);g.deliver(1);await d.refresh();a.equal(g.shown.length,0);a.equal(g.notes,0);
});
test('failed durable claim does not sound or consume; failed scheduling can retry',async()=>{
 const f=fixture(),c=f.make();await c.refresh();f.advance(70000);f.deliver(1);f.failStorage=true;await c.refresh();a.match(f.status,/storage failed/);a.equal(f.notes,0);a.equal(f.rows.find(r=>r.slot===1).delivered,true);f.failStorage=false;await c.refresh();a.equal(f.notes,1);
 const g=fixture(),d=g.make();g.failStorage=true;await d.refresh();a.equal(g.rows.length,0);g.failStorage=false;await d.refresh();a.equal(g.rows.length,2);
});
test('preview and denied permission never fake scheduling; unknown slots cancel without alarm',async()=>{
 const f=fixture();f.sdk.isHosted=false;await f.make().refresh();a.equal(f.rows.length,0);a.match(f.status,/Vorschau/);
 f.sdk.isHosted=true;f.denied=true;await f.make().refresh();a.equal(f.rows.length,0);a.match(f.status,/nicht verfügbar oder nicht freigegeben/);
 const g=fixture();await g.sdk.timer.set(1,60);g.advance(70000);g.deliver(1);await g.make().refresh();a.equal(g.notes,0);a.equal(g.rows.length,2);
});

test('12/24 hour display preserves canonical stored times and existing deadlines',async()=>{
 a.equal(m.config().timeFormat,'24');a.equal(m.config({timeFormat:'bad'}).timeFormat,'24');a.equal(m.config().alarmLeadMinutes,0);
 for(const [time,expected]of [['00:00','12:00 AM'],['12:00','12:00 PM'],['13:05','1:05 PM'],['23:59','11:59 PM']]){a.equal(m.formatTime(time,'12'),expected);a.equal(m.formatTime(time,'24'),time+' Uhr');}
 const f=fixture(),c=f.make();await c.refresh();const rows=clone(f.rows),sets=f.calls.filter(r=>r[0]==='set').length;f.advance(58000);f.cfg.timeFormat='12';await c.refresh();a.deepEqual(f.rows,rows);a.equal(f.calls.filter(r=>r[0]==='set').length,sets);
});
test('lead time survives save and moves; invalid offsets cannot change a task',()=>{
 const p=m.create(),id=p.add(0,'kita','10:00',undefined,true,10);a.equal(p.find(id).item.reminderMinutes,10);p.move(id,1);p.restore(p.snapshot());a.equal(p.find(id).item.reminderMinutes,10);
 const before=p.snapshot();a.equal(p.setTime(id,'12:00',true,121),false);a.deepEqual(p.snapshot(),before);a.equal(p.add(0,'arzt','12:00',undefined,true,-1),false);
 p.setTime(id,'10:00',true,0);a.equal(p.find(id).item.reminderMinutes,undefined);a.equal(m.config({alarmLeadMinutes:120}).alarmLeadMinutes,120);a.equal(m.config({alarmLeadMinutes:-1}).alarmLeadMinutes,0);
});
test('earlier trigger determines slot order but retains original appointment time',async()=>{
 const f=fixture();f.model.clear();f.model.add(3,'arzt','11:00',undefined,true,10);f.model.add(3,'lesen','10:56',undefined,true,0);f.model.add(3,'kita','11:05',undefined,true,20);
 const c=f.make();await c.refresh();a.deepEqual(f.store.entries.map(e=>e.title),['Kindergarten','Arzttermin']);a.deepEqual(f.store.entries.map(e=>new Date(e.due).getMinutes()),[45,50]);a.equal(f.model.snapshot().days[3][0].time,'11:00');
 f.advance(45*60000+1000);f.deliver(1);await c.refresh();a.equal(f.notes,1);a.equal(f.shown[0].time,'11:05');a.equal(f.shown[0].reminderMinutes,20);
});
test('lead crossing midnight fires the previous day and rolls by local week',()=>{
 const f=fixture(),p=m.create();p.add(6,'arzt','00:05',undefined,true,15);const now=new Date(2026,11,19,23,0).getTime(),e=alarms.upcoming(p.snapshot(),f.cfg,now)[0];a.equal(new Date(e.due).getDay(),6);a.equal(new Date(e.due).getHours(),23);a.equal(new Date(e.due).getMinutes(),50);a.equal(new Date(e.appointmentDue).getDay(),0);a.equal(e.time,'00:05');
 const after=new Date(2026,11,19,23,55).getTime(),next=alarms.upcoming(p.snapshot(),f.cfg,after)[0];a.equal(new Date(next.due).getDate(),26);
});
test('changing only the lead revokes the old core deadline',async()=>{
 const f=fixture();f.model.clear();const id=f.model.add(3,'arzt','11:00',undefined,true,10);const c=f.make();await c.refresh();const old=f.rows[0].dueAt;f.model.setTime(id,'11:00',true,20);await c.refresh();a.notEqual(f.rows[0].dueAt,old);a.equal(new Date(f.rows[0].dueAt).getMinutes(),40);
});

test('official SDK null lists are empty; malformed host data never schedules or sounds',async()=>{
 const f=fixture();f.cfg.alarmEnabled=false;f.sdk.timer.list=async()=>({timers:null});await f.make().refresh();a.match(f.status,/ausgeschaltet/);a.equal(f.notes,0);
 const g=fixture();g.sdk.timer.list=async()=>({timers:[{slot:3,dueAt:'bad',delivered:true}]});await g.make().refresh();a.match(g.status,/Ungültige Timer-Antwort/);a.equal(g.notes,0);a.equal(g.rows.length,0);
});

test('dated alarms share two slots, fire once, honor edits and cancel after removal',async()=>{const f=fixture();f.model.clear();f.model.putEvent({id:'cal-a',magnet:'arzt',date:'2026-12-17',repeat:'once',time:'10:01',alarm:true,title:'Einmaliger Arzttermin'});f.model.putEvent({id:'cal-b',magnet:'lesen',date:'2026-12-17',repeat:'weekly',time:'10:02',alarm:true});f.model.putEvent({id:'cal-c',magnet:'kita',date:'2026-12-17',repeat:'once',time:'10:03',alarm:true});const runner=f.make();await runner.refresh();a.equal(f.rows.length,2);a.ok(f.store.entries.every(e=>e.calendar));f.advance(61000);f.deliver(1);await runner.refresh();a.equal(f.shown[0].title,'Einmaliger Arzttermin');a.equal(f.shown[0].date,'2026-12-17');a.equal(f.notes,1);await runner.refresh();a.equal(f.notes,1);a.ok(f.store.entries.every(e=>e.itemId!=='cal-a'));f.model.removeEvent('cal-b');await runner.refresh();a.ok(f.store.entries.every(e=>e.itemId!=='cal-b'));f.model.putEvent({id:'cal-c',magnet:'kita',date:'2026-12-18',repeat:'once',time:'12:00',alarm:true});await runner.refresh();a.equal(f.store.entries.length,1);a.equal(f.store.entries[0].date,'2026-12-18');a.equal(new Date(f.rows[0].dueAt).getHours(),12);});

test('admin calendar alarm is delivered with title and removed settings cancel it without touching app plan',async()=>{const f=fixture();f.model.clear();f.cfg.calendarEvents=[{id:'admin-cal-a',magnet:'arzt',date:'2026-12-17',repeat:'once',time:'10:01',alarm:true,title:'Vom Admin'}];const runner=f.make();await runner.refresh();a.equal(f.rows.length,1);a.equal(f.model.events().length,0);f.advance(61000);f.deliver(1);await runner.refresh();a.equal(f.shown[0].title,'Vom Admin');a.equal(f.notes,1);f.cfg.calendarEvents=[{id:'admin-cal-b',magnet:'lesen',date:'2026-12-17',repeat:'once',time:'10:05',alarm:true}];await runner.refresh();a.equal(f.rows.length,1);f.cfg.calendarEvents=[];await runner.refresh();a.equal(f.rows.length,0);a.equal(f.model.events().length,0);});


test('managed message playback receives fresh assignment and never also beeps',async()=>{
 const f=fixture(),delivered=[],app=f.make({manageAudio:true,onAlarm:e=>delivered.push(e)});await app.refresh();
 f.cfg.magnets.find(m=>m.id==='arzt').recording='aufnahmen/neue-nachricht.ogg';f.advance(61000);f.deliver(1);await app.refresh();
 a.equal(delivered.length,1);a.equal(delivered[0].recording,'aufnahmen/neue-nachricht.ogg');a.equal(delivered[0].soundEnabled,true);a.equal(f.notes,0);await app.refresh();a.equal(delivered.length,1);
});
test('message paths survive config roundtrip and reject files outside own directory',()=>{
 const cfg=m.config({magnets:[{...m.builtin[0],recording:'aufnahmen/test-1.webm'}]});a.equal(m.config(cfg).magnets[0].recording,'aufnahmen/test-1.webm');
 for(const path of ['../test.ogg','magnete/test.ogg','aufnahmen/../test.ogg','aufnahmen/test.wav','https://example.test/a.ogg'])a.throws(()=>m.config({magnets:[{...m.builtin[0],recording:path}]}));
});
