/* Shared validation and time arithmetic; no host or DOM dependencies. */
(() => {
  'use strict';
 const mediaReference=typeof module!=='undefined'?require('./library-reference.js'):window.LibraryReference;
  const themes=['birthday','winter','travel'],modes=['days','clock','sleeps','hms','hours-minutes','minutes','custom'];
  const allUnits=['days','hours','minutes','seconds'];
  const eventGifs=[
    ['sommerurlaub','Sommerurlaub · Mädchen'],['sommerurlaub-junge','Sommerurlaub · Junge'],
    ['winterurlaub','Winterurlaub · Mädchen'],['winterurlaub-junge','Winterurlaub · Junge'],
    ['weihnachten','Weihnachten · Mädchen'],['weihnachten-junge','Weihnachten · Junge'],
    ['geburtstag','Geburtstag · Mädchen'],['geburtstag-junge','Geburtstag · Junge'],
    ['ostern','Ostern · Osterhase'],['einschulung','Einschulung · Mädchen'],['einschulung-junge','Einschulung · Junge'],
    ['kindergarten','Kindergarten · Mädchen'],['kindergarten-junge','Kindergarten · Junge'],
    ['schwimmbad','Schwimmbad · Mädchen'],['schwimmbad-junge','Schwimmbad · Junge'],['ausflug','Ausflug · Freunde'],
    ['weihnachtsmann','Weihnachtsmann'],['sankt-martin','St. Martin · Laternenumzug'],['halloween','Halloween · freundliche Kostüme']
  ].map(([id,label])=>({id,label}));
  const adventPictures=[
    {"id":"waldwinter-01","label":"Waldweihnacht 01 · Winterkalender","asset":"assets/advent-waldwinter/01-winterkalender.jpg"},
    {"id":"waldwinter-02","label":"Waldweihnacht 02 · Schneeballspaß","asset":"assets/advent-waldwinter/02-schneeballspass.jpg"},
    {"id":"waldwinter-03","label":"Waldweihnacht 03 · Sterne basteln","asset":"assets/advent-waldwinter/03-sterne-basteln.jpg"},
    {"id":"waldwinter-04","label":"Waldweihnacht 04 · Schneefreunde","asset":"assets/advent-waldwinter/04-schneefreunde.jpg"},
    {"id":"waldwinter-05","label":"Waldweihnacht 05 · Die Karottennase","asset":"assets/advent-waldwinter/05-die-karottennase.jpg"},
    {"id":"waldwinter-06","label":"Waldweihnacht 06 · Hilfe für den Nikolaus","asset":"assets/advent-waldwinter/06-hilfe-fuer-den-nikolaus.jpg"},
    {"id":"waldwinter-07","label":"Waldweihnacht 07 · Plätzchenbackstube","asset":"assets/advent-waldwinter/07-plaetzchenbackstube.jpg"},
    {"id":"waldwinter-08","label":"Waldweihnacht 08 · Bunte Wunschbilder","asset":"assets/advent-waldwinter/08-bunte-wunschbilder.jpg"},
    {"id":"waldwinter-09","label":"Waldweihnacht 09 · Wintermarkt","asset":"assets/advent-waldwinter/09-wintermarkt.jpg"},
    {"id":"waldwinter-10","label":"Waldweihnacht 10 · Besuch im Hühnerhof","asset":"assets/advent-waldwinter/10-besuch-im-huehnerhof.jpg"},
    {"id":"waldwinter-11","label":"Waldweihnacht 11 · Schlittenfahrt","asset":"assets/advent-waldwinter/11-schlittenfahrt.jpg"},
    {"id":"waldwinter-12","label":"Waldweihnacht 12 · Kleine Überraschung","asset":"assets/advent-waldwinter/12-kleine-ueberraschung.jpg"},
    {"id":"waldwinter-13","label":"Waldweihnacht 13 · Laternenwanderung","asset":"assets/advent-waldwinter/13-laternenwanderung.jpg"},
    {"id":"waldwinter-14","label":"Waldweihnacht 14 · Kleiner Geschenkehelfer","asset":"assets/advent-waldwinter/14-kleiner-geschenkehelfer.jpg"},
    {"id":"waldwinter-15","label":"Waldweihnacht 15 · Duftende Ofenäpfel","asset":"assets/advent-waldwinter/15-duftende-ofenaepfel.jpg"},
    {"id":"waldwinter-16","label":"Waldweihnacht 16 · Erste Runde auf dem Eis","asset":"assets/advent-waldwinter/16-erste-runde-auf-dem-eis.jpg"},
    {"id":"waldwinter-17","label":"Waldweihnacht 17 · Das Kekshäuschen","asset":"assets/advent-waldwinter/17-das-kekshaeuschen.jpg"},
    {"id":"waldwinter-18","label":"Waldweihnacht 18 · Gemeinsam singen","asset":"assets/advent-waldwinter/18-gemeinsam-singen.jpg"},
    {"id":"waldwinter-19","label":"Waldweihnacht 19 · Kleines Winterkonzert","asset":"assets/advent-waldwinter/19-kleines-winterkonzert.jpg"},
    {"id":"waldwinter-20","label":"Waldweihnacht 20 · Stern am Fenster","asset":"assets/advent-waldwinter/20-stern-am-fenster.jpg"},
    {"id":"waldwinter-21","label":"Waldweihnacht 21 · Geschenke für Freunde","asset":"assets/advent-waldwinter/21-geschenke-fuer-freunde.jpg"},
    {"id":"waldwinter-22","label":"Waldweihnacht 22 · Überraschung für die Großeltern","asset":"assets/advent-waldwinter/22-ueberraschung-fuer-die-grosseltern.jpg"},
    {"id":"waldwinter-23","label":"Waldweihnacht 23 · Bunte Geschenkpäckchen","asset":"assets/advent-waldwinter/23-bunte-geschenkpaeckchen.jpg"},
    {"id":"waldwinter-24","label":"Waldweihnacht 24 · Fest im Winterwald","asset":"assets/advent-waldwinter/24-fest-im-winterwald.jpg"}
  ];
  function adventAsset(id){const picture=adventPictures.find(p=>p.id===id);return picture?picture.asset:eventGifs.some(gif=>gif.id===id)?"assets/events/"+id+".gif":"";}
  function unitsFor(item){
    if(item.units!==undefined){
      if(!Array.isArray(item.units)||!item.units.length||item.units.length>4||new Set(item.units).size!==item.units.length||item.units.some(unit=>!allUnits.includes(unit)))throw Error('Bitte mindestens eine Zeiteinheit auswählen.');
      return allUnits.filter(unit=>item.units.includes(unit));
    }
    return {days:['days'],sleeps:['days'],clock:['days','hours','minutes'],hms:['hours','minutes','seconds'],'hours-minutes':['hours','minutes'],minutes:['minutes'],custom:['days']}[item.mode]||['days'];
  }
  const picture=value=>value===''||(typeof value==='string'&&value.length<=240&&value.startsWith('bilder/')&&!/[\\:\x00-\x1f\x7f<>"|?*%]/.test(value)&&value.split('/').length<=9&&value.split('/').every(part=>part&&!part.startsWith('.')&&part===part.trim())&&/\.(jpe?g|png|webp|gif)$/i.test(value));
  function pictureMime(path){
    if(!path||!picture(path))throw Error('Ungültiger Bildpfad.');
    return {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif'}[path.split('.').pop().toLowerCase()];
  }
  function validateGif(bytes){
    const fail=()=>{throw Error('Bitte ein gültiges GIF bis 2 MiB, 800 × 800 Pixel und 40 Einzelbilder auswählen.');};
    if(!(bytes instanceof Uint8Array)||bytes.length<14||bytes.length>2*1024*1024)fail();
    const header=String.fromCharCode(...bytes.slice(0,6));if(!['GIF87a','GIF89a'].includes(header))fail();
    const width=bytes[6]+256*bytes[7],height=bytes[8]+256*bytes[9];
    if(!width||!height||width>800||height>800)fail();
    let pos=13+((bytes[10]&128)?3*(2**((bytes[10]&7)+1)):0),frames=0;
    function blocks(){while(pos<bytes.length){const length=bytes[pos++];if(!length)return;pos+=length;if(pos>bytes.length)fail();}fail();}
    while(pos<bytes.length){
      const tag=bytes[pos++];
      if(tag===0x3b){if(!frames)fail();return {width,height,frames};}
      if(tag===0x21){if(pos>=bytes.length)fail();pos++;blocks();}
      else if(tag===0x2c){
        if(pos+9>bytes.length)fail();
        const left=bytes[pos]+256*bytes[pos+1],top=bytes[pos+2]+256*bytes[pos+3],w=bytes[pos+4]+256*bytes[pos+5],h=bytes[pos+6]+256*bytes[pos+7],flags=bytes[pos+8];
        if(!w||!h||left+w>width||top+h>height)fail();
        if(++frames>40||width*height*frames>20000000)fail();
        pos+=9+((flags&128)?3*(2**((flags&7)+1)):0);
        if(pos>=bytes.length||bytes[pos]<2||bytes[pos]>8)fail();pos++;blocks();
      }else fail();
    }
    fail();
  }
  function validate(events){
    if(!Array.isArray(events)||events.length>12)throw Error('Höchstens 12 Countdowns sind möglich.');
    const ids=new Set();
    return events.map(item=>{
      if(!item||typeof item!=='object')throw Error('Ungültiger Countdown.');
      const {id,title,target,zone,theme,mode,image,animation}=item;
      const imageLayout=item.imageLayout===undefined?'side':item.imageLayout;
      const imageFit=item.imageFit===undefined?'contain':item.imageFit;
      const display=item.display===undefined?'numbers':item.display;
      const waitStart=item.waitStart===undefined?'':item.waitStart;
      const showText=item.showText===undefined?false:item.showText;
      const sleepSymbol=item.sleepSymbol===undefined?false:item.sleepSymbol;
      const eventGif=item.eventGif===undefined?'':item.eventGif;
      const speechText=item.speechText===undefined?'':item.speechText;
      const fingerUnit=item.fingerUnit===undefined?(mode==='sleeps'?'sleeps':unitsFor(item)[0]):item.fingerUnit;
      if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(id)||ids.has(id))throw Error('Ungültige oder doppelte Countdown-Kennung.');ids.add(id);
      if(typeof title!=='string'||!title.trim()||title.length>80)throw Error('Bitte einen Titel mit höchstens 80 Zeichen eingeben.');
      if(typeof target!=='string'||!/^\d{4}-\d\d-\d\dT/.test(target)||!Number.isFinite(Date.parse(target)))throw Error('Bitte ein gültiges Zieldatum auswählen.');
      const year=new Date(target).getUTCFullYear();if(year<2020||year>2100)throw Error('Das Ziel muss zwischen 2020 und 2100 liegen.');
      if(typeof zone!=='string'||zone.length>80)throw Error('Ungültige Zeitzone.');
      try{new Intl.DateTimeFormat('de',{timeZone:zone}).format(new Date());}catch{throw Error('Ungültige Zeitzone.');}
      if(!themes.includes(theme)||!modes.includes(mode)||!picture(image)||typeof animation!=='boolean')throw Error('Ungültiges Design oder Bild.');
      if(!['side','background'].includes(imageLayout))throw Error('Ungültige Bilddarstellung.');
      if(!['contain','cover'].includes(imageFit))throw Error('Ungültige Bildanpassung.');
      if(typeof showText!=='boolean')throw Error('Ungültige Textdarstellung.');
      if(typeof sleepSymbol!=='boolean')throw Error('Ungültiges Schlafensymbol.');
      if(eventGif!==''&&!eventGifs.some(gif=>gif.id===eventGif))throw Error('Ungültiges Ereignis-GIF.');
      if(typeof speechText!=='string'||speechText.length>500||speechText.includes('\0'))throw Error('Der eigene Vorlesetext darf höchstens 500 Zeichen enthalten.');
      if(speechText.split('{restzeit}').length>2)throw Error('Bitte die Restzeit nur einmal im Vorlesetext einsetzen.');
      if(!['numbers','dial','hands','advent'].includes(display))throw Error('Ungültige Countdown-Darstellung.');
      const adventDoors=item.adventDoors===undefined?Array.from({length:24},(_,i)=>eventGifs[i%eventGifs.length].id):item.adventDoors;
      const adventResetToken=item.adventResetToken===undefined?'':item.adventResetToken;
      if(typeof adventResetToken!=='string'||(adventResetToken!==''&&!/^[a-f0-9]{24}$/.test(adventResetToken)))throw Error('Ungültiger Türchen-Reset.');
      const adventTest=item.adventTest===undefined?false:item.adventTest;
      const adventShuffle=item.adventShuffle===undefined?false:item.adventShuffle;
      if(typeof adventShuffle!=='boolean')throw Error('Ungültige Türchen-Anordnung.');
      const adventAudio=item.adventAudio===undefined?Array(24).fill(null):item.adventAudio;
      if(!Array.isArray(adventAudio)||adventAudio.length!==24)throw Error('Ungültige Türchen-Hörspiele.');
      const checkedAudio=adventAudio.map(link=>link===null?null:mediaReference.reference(link));
      const adventImages=item.adventImages===undefined?Array(24).fill(''):item.adventImages;
      if(!Array.isArray(adventImages)||adventImages.length!==24||adventImages.some(path=>!picture(path)))throw Error('Ungültiges eigenes Türchenbild.');
      if(typeof adventTest!=='boolean')throw Error('Ungültiger Adventskalender-Testmodus.');
      if(!Array.isArray(adventDoors)||adventDoors.length!==24||adventDoors.some(id=>!adventAsset(id)))throw Error('Bitte für alle 24 Türchen ein gültiges Bild/GIF wählen.');
      if(typeof waitStart!=='string'||(waitStart!==''&&!Number.isFinite(Date.parse(waitStart))))throw Error('Ungültiger Startzeitpunkt.');
      if(display==='dial'&&(!waitStart||Date.parse(waitStart)>=Date.parse(target)))throw Error('Für die Warte-Uhr muss der Start vor dem Ziel liegen.');
      if(![...allUnits,'sleeps'].includes(fingerUnit))throw Error('Ungültige Finger-Zeiteinheit.');
      const units=['dial','hands'].includes(display)&&Array.isArray(item.units)&&!item.units.length?['days']:unitsFor(item);
      return {id,title:title.trim(),target:new Date(target).toISOString(),zone,theme,mode,image,animation,imageLayout,imageFit,showText,sleepSymbol,eventGif,units,display,waitStart,fingerUnit,speechText:speechText.trim(),adventAudio:checkedAudio,adventDoors:[...adventDoors],adventImages:[...adventImages],adventResetToken,adventTest,adventShuffle};
    });
  }
  function day(date,zone){
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    const get=type=>Number(parts.find(p=>p.type===type).value);
    return Date.UTC(get('year'),get('month')-1,get('day'))/86400000;
  }
  function remaining(event,now=Date.now()){
    const diff=Math.max(0,Date.parse(event.target)-now),minutes=Math.ceil(diff/60000),seconds=Math.ceil(diff/1000);
    return {done:diff===0,days:Math.ceil(diff/86400000),sleeps:Math.max(0,day(new Date(event.target),event.zone)-day(new Date(now),event.zone)),
      fullDays:Math.floor(minutes/1440),hours:Math.floor(minutes%1440/60),minutes:minutes%60,
      totalMinutes:minutes,totalHours:Math.floor(minutes/60),secondHours:Math.floor(seconds/3600),secondMinutes:Math.floor(seconds%3600/60),seconds:seconds%60};
  }
  function parts(item,now=Date.now()){
    const units=unitsFor(item),scales={days:86400,hours:3600,minutes:60,seconds:1},smallest=scales[units[units.length-1]];
    let rest=Math.ceil(Math.max(0,Date.parse(item.target)-now)/(smallest*1000))*smallest;
    return units.map(unit=>{const value=Math.floor(rest/scales[unit]);rest%=scales[unit];return {unit,value};});
  }
  function dial(item,now=Date.now()){
    const start=Date.parse(item.waitStart),target=Date.parse(item.target);
    if(!Number.isFinite(start)||!Number.isFinite(target)||start>=target)throw Error('Start und Ziel der Warte-Uhr prüfen.');
    const progress=Math.max(0,Math.min(1,(now-start)/(target-start))),angle=progress*360;
    let sector='';
    if(progress===0)sector='M120 120 L120 20 A100 100 0 1 1 120 220 A100 100 0 1 1 120 20 Z';
    else if(progress<1){const radians=angle*Math.PI/180,x=120+100*Math.sin(radians),y=120-100*Math.cos(radians);sector=`M120 120 L${x} ${y} A100 100 0 ${progress<.5?1:0} 1 120 20 Z`;}
    return {progress,angle,sector};
  }
  function adventPriority(item,now){
    if(item.display!=='advent'||!Number.isFinite(Date.parse(item.target)))return 0;
    const format=new Intl.DateTimeFormat('en',{timeZone:item.zone,year:'numeric',month:'numeric'});
    const parts=format.formatToParts(new Date(now)),target=format.formatToParts(new Date(item.target));
    return parts.find(p=>p.type==='month').value==='12'&&parts.find(p=>p.type==='year').value===target.find(p=>p.type==='year').value?1:0;
  }
  function chronological(items,now=Date.now()){
    const priority=new Map(items.map(item=>[item,adventPriority(item,now)]));
    return [...items].sort((a,b)=>{const x=Date.parse(a.target),y=Date.parse(b.target);return priority.get(b)-priority.get(a)||(Number.isFinite(x)?x:Infinity)-(Number.isFinite(y)?y:Infinity)||0;});
  }
  function current(items,now=Date.now()){return chronological(items.filter(item=>!Number.isFinite(Date.parse(item.target))||now<Date.parse(item.target)+3600000),now);}
  function fingerValue(item,now=Date.now()){
    const unit=item.fingerUnit||(item.mode==='sleeps'?'sleeps':unitsFor(item)[0]);
    if(unit==='sleeps')return remaining(item,now).sleeps;
    const scale={days:86400000,hours:3600000,minutes:60000,seconds:1000}[unit];
    return Math.ceil(Math.max(0,Date.parse(item.target)-now)/scale);
  }
  function fingers(item,now=Date.now()){return Math.min(10,fingerValue(item,now));}
  function restPhrase(item,now=Date.now()){
    if(remaining(item,now).done)return 'keine Wartezeit mehr';
    let values;
    if(item.display==='hands')values=[{unit:item.fingerUnit||(item.mode==='sleeps'?'sleeps':unitsFor(item)[0]),value:fingerValue(item,now)}];
    else if(item.mode==='sleeps')values=[{unit:'sleeps',value:remaining(item,now).sleeps}];
    else if(item.display==='dial')values=parts({...item,units:Date.parse(item.target)-now<60000?['seconds']:['days','hours','minutes']},now).filter(part=>part.value>0).slice(0,2);
    else values=parts(item,now).filter(part=>part.value>0);
    if(values.length===1&&(values[0].unit==='sleeps'||(item.sleepSymbol&&values[0].unit==='days'))){const n=values[0].value;return (n===0?'nullmal':n===1?'einmal':n+'mal')+' schlafen';}
    const labels={days:['Tag','Tage'],hours:['Stunde','Stunden'],minutes:['Minute','Minuten'],seconds:['Sekunde','Sekunden']};
    return values.map(part=>part.value+' '+labels[part.unit][part.value===1?0:1]).join(' und ');
  }
  function speech(item,now=Date.now()){
    const custom=typeof item.speechText==='string'?item.speechText.trim():'';
    if(custom){const text=custom.replace('{restzeit}',restPhrase(item,now));if(text.length>600)throw Error('Der Vorlesetext mit Restzeit ist zu lang.');return text;}
    if(remaining(item,now).done)return 'Jetzt ist es so weit: '+item.title+'.';
    const phrase=restPhrase(item,now);
    if(phrase==='nullmal schlafen')return 'Heute ist es so weit: '+item.title+'.';
    return 'Noch '+phrase+' bis '+item.title+'.';
  }
  const api={adventPictures,adventAsset,validate,remaining,picture,pictureMime,validateGif,unitsFor,parts,dial,chronological,current,eventGifs,fingers,fingerValue,speech};
  if(typeof module!=='undefined')module.exports=api;
  if(typeof window!=='undefined')window.CountdownModel=api;
})();
