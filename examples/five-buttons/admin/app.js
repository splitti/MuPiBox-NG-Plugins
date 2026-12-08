(() => {
 'use strict';
 const $=id=>document.getElementById(id),model=window.FiveButtons,sdk=window.MuPiBoxAdminSDK;
 if(!model||!window.FiveButtonsView){$('message').textContent='Die Verwaltungsdateien konnten nicht geladen werden. Bitte die App aktualisieren und die Verwaltung neu öffnen.';$('message').classList.add('error');return}
 let loaded=null,revision=null,clean='',busy=false;
 const allControls=()=>[...document.querySelectorAll('#fields input,#fields select,.general input,#reset')];
 const snapshot=value=>JSON.stringify(model.normalize(value));
 function message(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error)}
 function draft(){
  const value={symbols:$('symbols').checked,background:$('background').value};
  model.positions.forEach((_,i)=>{for(const key of ['shape','color','action'])value[key+'_'+i]=$(key+'_'+i).value});
  return model.normalize(value);
 }
 function dirty(){return loaded!==null&&snapshot(draft())!==clean}
 function lock(value){busy=value;for(const node of allControls())node.disabled=value||loaded===null;$('reload').disabled=value;$('save').disabled=value||!dirty()}
 function preview(){
  const value=draft();window.FiveButtonsView.render($('preview'),value,()=>{});
  model.positions.forEach((_,i)=>$('dot_'+i).style.backgroundColor=value['color_'+i]);
  $('save').disabled=busy||!dirty();
  if(loaded!==null)message(dirty()?'Änderungen noch nicht gespeichert.':'Alle Änderungen gespeichert.');
 }
 function fill(value){
  const config=model.normalize(value);$('symbols').checked=config.symbols;$('background').value=config.background;
  model.positions.forEach((_,i)=>{for(const key of ['shape','color','action'])$(key+'_'+i).value=config[key+'_'+i]});preview();
 }
 model.positions.forEach((position,index)=>{
  const card=document.createElement('section');card.className='key-card';
  const heading=document.createElement('div');heading.className='key-heading';
  const dot=document.createElement('span');dot.id='dot_'+index;dot.className='key-dot';dot.setAttribute('aria-hidden','true');
  const title=document.createElement('strong');title.textContent=position;heading.append(dot,title);card.append(heading);
  const fields=document.createElement('div');fields.className='key-fields';
  for(const [key,label,options] of [['color','Farbe',null],['shape','Form',model.shapes],['action','Funktion',model.actions]]){
   const wrap=document.createElement('label');wrap.textContent=label;
   const field=document.createElement(options?'select':'input');field.id=key+'_'+index;field.setAttribute('aria-label',position+' – '+label);
   if(options){for(const [value,text] of Object.entries(options))field.append(new Option(text,value))}else field.type='color';
   field.addEventListener('input',preview);field.addEventListener('change',preview);wrap.append(field);fields.append(wrap);
  }
  card.append(fields);$('fields').append(card);
 });
 $('symbols').onchange=preview;$('background').oninput=preview;
 async function load(){
  if(busy)return;lock(true);
  try{
   if(!sdk?.settings)throw Error('Bitte die App-Verwaltung innerhalb der MuPiBox-Administration öffnen.');
   const result=await sdk.settings.get();
   if(!result||typeof result.revision!=='string')throw Error('Die Einstellungen konnten nicht vollständig geladen werden.');
   loaded=result.value||{};revision=result.revision;clean=snapshot(loaded);fill(loaded);
   message('Einstellungen geladen. Änderungen gelten nach Speichern und erneutem Öffnen der App.');
  }catch(error){message(error.message,true)}finally{lock(false)}
 }
 $('reload').onclick=()=>{if(busy)return;if(dirty()){$('discard').showModal();$('keep').focus()}else void load()};
 $('keep').onclick=()=>$('discard').close();$('discard-confirm').onclick=()=>{$('discard').close();void load()};
 $('reset').onclick=()=>{if(!busy&&loaded!==null){fill(model.defaults());message('Standardbelegung geladen. Zum Übernehmen bitte speichern.')}};
 $('save').onclick=async()=>{
  if(busy||!dirty())return;const value=draft();lock(true);message('Einstellungen werden gespeichert …');
  try{
   const current=await sdk.settings.get();
   if(current.revision!==revision)throw Error('Die Einstellungen wurden woanders geändert. Dein Entwurf bleibt erhalten. Bitte neu laden und die Änderungen erneut übernehmen.');
   await sdk.settings.set({...loaded,...value},{expectedRevision:revision});
   const result=await sdk.settings.get();
   if(typeof result.revision!=='string'||snapshot(result.value)!==snapshot(value))throw Error('Der gespeicherte Stand konnte nicht bestätigt werden. Dein Entwurf bleibt erhalten. Bitte neu laden.');
   loaded=result.value;revision=result.revision;clean=snapshot(value);message('Gespeichert. Auf der Box die App schließen und neu öffnen.');
  }catch(error){message(error.message||'Speichern fehlgeschlagen. Dein Entwurf bleibt erhalten.',true)}finally{lock(false)}
 };
 window.addEventListener('beforeunload',event=>{if(dirty()){event.preventDefault();event.returnValue=''}});
 fill(model.defaults());void load();
})();
