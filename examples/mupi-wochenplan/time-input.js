/* Locale-independent touch time input. Canonical values stay HH:mm. MIT. */
(()=>{'use strict';
 function create(input,{format='24',value=input.value||''}={}){
  const element=document.createElement('span');element.className='time-picker';element.setAttribute('role','group');element.setAttribute('aria-label',input.getAttribute('aria-label')||'Uhrzeit');input.before(element);element.append(input);input.type='hidden';
  const hour=document.createElement('select'),minute=document.createElement('select'),period=document.createElement('select'),colon=document.createElement('span');
  hour.setAttribute('aria-label','Stunde');minute.setAttribute('aria-label','Minute');period.setAttribute('aria-label','AM oder PM');hour.dataset.timePart='hour';minute.dataset.timePart='minute';period.dataset.timePart='period';colon.textContent=':';element.append(hour,colon,minute,period);let mode;
  function display(){const valid=/^([01]\d|2[0-3]):[0-5]\d$/.test(input.value);if(!valid){hour.value='';minute.value='';period.value='AM';return;}const [h,m]=input.value.split(':');hour.value=String(mode==='12'?(Number(h)%12||12):Number(h));minute.value=m;period.value=Number(h)<12?'AM':'PM';}
  function setFormat(next){next=next==='12'?'12':'24';if(mode===next)return;mode=next;hour.replaceChildren(new Option('–',''));for(let h=mode==='12'?1:0;h<=(mode==='12'?12:23);h++)hour.append(new Option(mode==='12'?String(h):String(h).padStart(2,'0'),String(h)));minute.replaceChildren(new Option('–',''));for(let m=0;m<60;m++)minute.append(new Option(String(m).padStart(2,'0'),String(m).padStart(2,'0')));period.replaceChildren(new Option('AM','AM'),new Option('PM','PM'));period.hidden=mode!=='12';display();}
  function changed(event){if(hour.value===''&&event.target===minute&&minute.value!=='')hour.value=mode==='12'?'12':'0';if(hour.value!==''&&minute.value==='')minute.value='00';if(hour.value===''){input.value='';minute.value='';}else{let h=Number(hour.value);if(mode==='12')h=h%12+(period.value==='PM'?12:0);input.value=String(h).padStart(2,'0')+':'+minute.value;}input.dispatchEvent(new Event('change',{bubbles:true}));}
  for(const control of [hour,minute,period])control.addEventListener('change',changed);
  function set(next){input.value=/^([01]\d|2[0-3]):[0-5]\d$/.test(next)?next:'';display();}
  input.value=value;setFormat(format);return {element,set,setFormat};
 }
 function leadOptions(select,value=0){select.replaceChildren();for(let n=0;n<=120;n++)select.append(new Option(n===0?'Zur Terminzeit':n+' Min. vorher',String(n)));select.value=String(value);}
 const api={create,leadOptions};if(typeof window!=='undefined')window.WeekTimeInput=api;
})();
