/* Weekly-plan reminders using only the documented experimental timer SDK. MIT. */
(()=>{'use strict';
 const calendar=typeof module!=='undefined'?require('./calendar-model.js'):window.WeekCalendarModel;
 const KEY='week-alarms-v1',GRACE=300000;
 const signature=(item,day)=>item.id+'|'+day+'|'+item.time+'|'+(item.reminderMinutes||0);
 function upcoming(plan,cfg,now=Date.now()){
  const result=[];
  if(!cfg.alarmEnabled)return result;
  const today=new Date(now),weekday=(today.getDay()+6)%7;
  plan.days.forEach((items,day)=>items.forEach(item=>{
   if(item.alarm!==true||!/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time)||!cfg.magnets.some(m=>m.id===item.magnet))return;
   const [hours,minutes]=item.time.split(':').map(Number),date=new Date(now);
   date.setDate(today.getDate()+(day-weekday+7)%7);date.setHours(hours,minutes,0,0);
   // A recurring wall-clock entry means the next local occurrence. JS Date
   // moves a nonexistent spring-DST time forward and chooses the first fall occurrence.
   const lead=Number.isInteger(item.reminderMinutes)&&item.reminderMinutes>=0&&item.reminderMinutes<=120?item.reminderMinutes:0;
   if(date.getTime()-lead*60000<now+5000){date.setDate(date.getDate()+7);date.setHours(hours,minutes,0,0);}
   const appointmentDue=date.getTime(),due=appointmentDue-lead*60000,source=cfg.magnets.find(m=>m.id===item.magnet);
   result.push({signature:signature(item,day),key:item.id+'|'+due,itemId:item.id,magnet:item.magnet,day,time:item.time,title:source.name,due,appointmentDue,reminderMinutes:lead});
  }));
  for(const item of [...(plan.events||[]),...(cfg.calendarEvents||[])]){if(!item.alarm)continue;const source=cfg.magnets.find(m=>m.id===item.magnet),next=calendar.next(item,now);if(!source||!next)continue;result.push({calendar:true,date:next.date,signature:calendar.signature(item),key:item.id+'|'+next.due,itemId:item.id,magnet:item.magnet,day:calendar.weekday(next.date),time:item.time,title:item.title||source.name,due:next.due,appointmentDue:next.appointmentDue,reminderMinutes:item.reminderMinutes||0});}
  return result.sort((a,b)=>a.due-b.due||a.key.localeCompare(b.key));
 }
 function validEntry(entry){return entry&&[1,2].includes(entry.slot)&&Number.isFinite(entry.due)&&typeof entry.key==='string'&&entry.key.length<=150&&typeof entry.signature==='string'&&entry.signature.length<=150&&typeof entry.itemId==='string'&&typeof entry.magnet==='string'&&Number.isInteger(entry.day)&&entry.day>=0&&entry.day<7&&typeof entry.time==='string'&&typeof entry.title==='string';}
 function restore(raw){
  if(raw==null)return {version:1,entries:[],handled:[]};
  if(raw.version!==1||!Array.isArray(raw.entries)||raw.entries.length>2||!raw.entries.every(validEntry)||new Set(raw.entries.map(e=>e.slot)).size!==raw.entries.length||!Array.isArray(raw.handled)||raw.handled.length>40||raw.handled.some(k=>typeof k!=='string'||k.length>150))throw Error('Gespeicherte Erinnerungen ungültig. Bitte prüfen lassen.');
  return JSON.parse(JSON.stringify(raw));
 }
 function create({sdk,read,active=()=>true,onAlarm=()=>{},manageAudio=false,onStatus=()=>{},onSupport=()=>{},now=Date.now}){
  let serial=Promise.resolve(),state=null,stopped=false;
  const live=()=>!stopped&&active();
  function timerRows(result){if(!result||typeof result!=='object'||(result.timers!=null&&!Array.isArray(result.timers)))throw Error('Ungültige Timer-Antwort der Box.');const rows=result.timers||[];if(rows.length>2||new Set(rows.map(r=>r?.slot)).size!==rows.length||rows.some(r=>!r||![1,2].includes(r.slot)||typeof r.dueAt!=='string'||!Number.isFinite(Date.parse(r.dueAt))||typeof r.delivered!=='boolean'))throw Error('Ungültige Timer-Antwort der Box.');return rows;}
  async function persist(value){await sdk.storage.set(KEY,value);state=value;}
  async function remove(slot){
   if(!live())return;
   await sdk.timer.cancel(slot);
   await persist({...state,entries:state.entries.filter(e=>e.slot!==slot)});
  }
  async function sync(){
   if(!live())return;
   if(!sdk.isHosted){onSupport(false);onStatus('Vorschau: Erinnerungen werden nur auf der Box gesetzt.');return;}
   const available=typeof sdk.timer?.set==='function'&&typeof sdk.timer?.list==='function'&&typeof sdk.supports==='function'&&await sdk.supports('timer.set');if(!live())return;onSupport(available);if(!available){onStatus('Timer-Funktion auf dieser Box nicht verfügbar oder nicht freigegeben. Bitte Core-Version und Timer-Berechtigung prüfen. Es wurde kein Alarm gesetzt.');return;}
   const {plan,cfg}=await read();if(!live())return;
   if(!state)state=restore(await sdk.storage.get(KEY));
   let rows=timerRows(await sdk.timer.list());
   if(!live())return;
   const stillWanted=entry=>entry.calendar?cfg.alarmEnabled&&[...(plan.events||[]),...(cfg.calendarEvents||[])].some(item=>item.alarm&&calendar.signature(item)===entry.signature&&item.magnet===entry.magnet)&&cfg.magnets.some(m=>m.id===entry.magnet):cfg.alarmEnabled&&plan.days[entry.day]?.some(item=>item.alarm===true&&signature(item,entry.day)===entry.signature&&item.magnet===entry.magnet)&&cfg.magnets.some(m=>m.id===entry.magnet);
   for(const row of rows){
    if(!live())return;
    const entry=state.entries.find(e=>e.slot===row.slot),due=Date.parse(row.dueAt),matches=entry&&Math.abs(due-entry.due)<=5000;
    if(!matches||!stillWanted(entry)){await remove(row.slot);continue;}
    if(!row.delivered||due>now())continue;
    if(!state.handled.includes(entry.key)){
     await persist({...state,handled:[...state.handled,entry.key].slice(-40)});
     if(live()&&now()-due<=GRACE){
      // Persist the claim before UI/audio: a repeated event or restart cannot ring twice.
      await onAlarm({...entry,soundEnabled:cfg.alarmSound,recording:cfg.magnets.find(m=>m.id===entry.magnet)?.recording||'',title:(entry.calendar?[...(plan.events||[]),...(cfg.calendarEvents||[])].find(e=>e.id===entry.itemId)?.title:'')||cfg.magnets.find(m=>m.id===entry.magnet).name});
      if(cfg.alarmSound&&!manageAudio&&live())try{await sdk.audio.playNote('C5',60,'musicbox',{relative:true});}catch(error){onStatus('Termin angezeigt; Ton nicht verfügbar: '+error.message);}
     }
    }
    await remove(row.slot);
   }
   if(!live())return;
   // A claimed, cancelled or stale slot must be observed again before reuse.
   rows=timerRows(await sdk.timer.list());
   const candidates=upcoming(plan,cfg,now()).filter(e=>!state.handled.includes(e.key));
   // Keep at most the nearest two occurrences. Preserve an imminent/just-due unclaimed
   // slot during the host's grace period, so reconciliation cannot erase delivery.
   const dueRows=rows.filter(r=>!r.delivered&&Date.parse(r.dueAt)<=now()+5000&&now()-Date.parse(r.dueAt)<=GRACE);
   const desired=candidates.filter(c=>!dueRows.some(r=>state.entries.find(e=>e.slot===r.slot)?.signature===c.signature)).slice(0,2-dueRows.length);
   for(const row of rows){
    const entry=state.entries.find(e=>e.slot===row.slot);
    if(!dueRows.includes(row)&&(!entry||!desired.some(e=>e.key===entry.key)||now()-Date.parse(row.dueAt)>GRACE))await remove(row.slot);
   }
   rows=timerRows(await sdk.timer.list());
   for(const entry of desired){
    if(!live())return;
    if(rows.some(r=>state.entries.find(e=>e.slot===r.slot)?.key===entry.key))continue;
    const slot=[1,2].find(s=>!rows.some(r=>r.slot===s));if(!slot)break;
    const delay=Math.ceil((entry.due-now())/1000);if(delay<5||delay>2592000)continue;
    // Record association before scheduling; after power loss the actual core
    // timer can still be matched even if the response never reached the app.
    await persist({...state,entries:[...state.entries.filter(e=>e.slot!==slot),{...entry,slot}]});
    if(!live())return;
    rows=timerRows(await sdk.timer.set(slot,delay));
   }
   if(!live())return;
   const pending=rows.map(row=>({row,entry:state.entries.find(e=>e.slot===row.slot)})).filter(v=>v.entry);
   onStatus(!cfg.alarmEnabled?'Erinnerungen ausgeschaltet.':pending.length?'Auf der Box vorgemerkt ('+pending.length+'/2):\n'+pending.map(({entry})=>new Date(entry.due).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit',hour12:cfg.timeFormat==='12'})+' · '+entry.title+(entry.reminderMinutes?' ('+entry.reminderMinutes+' Min. vorher)':'')).join('\n')+'\nWeitere Termine rücken beim Öffnen oder nach einem Alarm nach.':'Keine kommenden Erinnerungen mit Uhrzeit.');
  }
  function refresh(){serial=serial.catch(()=>{}).then(sync).catch(error=>{onSupport(false);onStatus('Erinnerungen nicht abgeglichen: '+(error.message||error)+'. Bitte auf der Box öffnen und die Timer-Berechtigung prüfen.');});return serial;}
  return {refresh,drain:()=>serial,stop:()=>{stopped=true;return serial;}};
 }
 const api={upcoming,create,restore};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.WeekAlarms=api;
})();
