(function(){
"use strict";
const $=id=>document.getElementById(id), sdk=window.MuPiBoxSDK, model=window.WeatherModel;
const labels={
 de:{countryError:"Bitte lass einen Erwachsenen das Land zur Postleitzahl eintragen.",placeError:"MuPi findet diesen Ort nicht. Bitte lass einen Erwachsenen den Ortsnamen oder die Postleitzahl prüfen.",retryError:"MuPi hat gerade nach dem Wetter geschaut. Versuch es in einer Minute erneut.",title:"MuPi Wetter",titleWord:"Wetter",tipLabel:"Tipp von MuPi:",speakOverview:"Vorhersage vorlesen",maxShort:"Höchstwert",minShort:"Tiefstwert",back:"Zurück",reload:"Aktualisieren",loading:"MuPi schaut nach dem Wetter …",setup:"Bitte lass einen Erwachsenen den Ort und die Online-Wetter-Freigabe in den App-Einstellungen setzen.",unsupported:"Diese Box braucht eine neuere NG-Version oder die Wetter-Freigabe.",error:"MuPi findet gerade kein Wetter. Versuch es später erneut oder lass den Ort prüfen.",preview:"Browservorschau – keine Live-Wetterdaten.",demo:"Beispiel ansehen",demoPlace:"Beispielort (keine echten Wetterdaten)",demoStatus:"Nur ein Beispiel – keine echte Vorhersage!",stale:"Ältere Vorhersage – zuletzt gespeichert",updated:"Stand",hint:"Tippe für mehr",speak:"Vorlesen",speechError:"Vorlesen ist gerade nicht verfügbar.",rain:"Regenchance",wind:"Wind bis",uv:"UV-Index",sunrise:"Sonnenaufgang",sunset:"Sonnenuntergang",min:"Tiefsttemperatur",max:"Höchsttemperatur",temperature:"Temperatur",details:"Wettervorhersage"},
 en:{countryError:"Ask a grown-up to enter the country code for the postcode.",placeError:"MuPi can’t find that place. Ask a grown-up to check the town or postcode.",retryError:"MuPi just checked the weather. Try again in a minute.",title:"MuPi Weather",titleWord:"Weather",tipLabel:"MuPi’s tip:",speakOverview:"Read forecast aloud",maxShort:"High",minShort:"Low",back:"Back",reload:"Refresh",loading:"MuPi is checking the weather …",setup:"Ask a grown-up to set the town and enable online weather in the app settings.",unsupported:"This box needs a newer NG version or weather permission.",error:"MuPi can't find the weather right now. Try again later or check the town.",preview:"Browser preview – no live weather.",demo:"Show example",demoPlace:"Example town (not live data)",demoStatus:"Example only – not a real forecast!",stale:"Older forecast – last saved",updated:"Updated",hint:"Tap for more",speak:"Read aloud",speechError:"Read aloud is not available right now.",rain:"Chance of rain",wind:"Wind up to",uv:"UV index",sunrise:"Sunrise",sunset:"Sunset",min:"Low",max:"High",temperature:"Temperature",details:"Forecast"}
};
let lang="de",t=labels.de,data=null,selected=null,preview=false,demo=false,busy=false,active=true,timer=null,ttsAvailable=false,speechBusy=false,request=0;
function text(id,v){$(id).textContent=v;}
function status(v){text("status",v);}
function empty(message){
 data=null;selected=null;setView("overview");$("cards").replaceChildren();$("cards").hidden=true;$("overviewTip").hidden=true;$("detail").hidden=true;$("empty").hidden=false;
 $("place").hidden=true;text("emptyText",message);text("place","");text("stamp","");
 $("gauges").hidden=true;
 const root=$("app");root.dataset.landscape="spring";root.dataset.temperature="unknown";root.dataset.weather="unknown";
}
function el(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function art(scene){return "assets/"+(scene==="unknown"?"cloud":scene)+".webp";}
function setView(view){
 $("app").dataset.view=view;
 $("brand").hidden=view==="detail";
 text("titleWord",view==="detail"&&selected!==null?model.strings(lang).days[selected]:t.titleWord);
}
function applyLandscape(element,day){
 const p=model.landscape(day,data?.hemisphere);
 element.dataset.season=p.season;
 element.dataset.landscape=p.landscape;
 element.dataset.temperature=p.temperature;
 element.dataset.weather=p.weather;
}
function summary(day,i){
 const d=model.describe(day,lang),name=model.strings(lang).days[i];
 const temp=day.max===null?"":(lang==="en"?" · Up to ":" · Bis zu ")+Math.round(day.max)+" °C";
 return name+": "+d.condition+temp+".";
}
function conditionIcon(day){
 const type=model.weatherKind(day.code);
 return "assets/condition-"+type+".svg";
}
function showCards(){
 if(!data)return;
 selected=null;setView("overview");applyLandscape($("app"),data.days[0]);
 $("gauges").hidden=true;$("showGauges").hidden=!data.current;
 $("empty").hidden=true;$("detail").hidden=true;$("overviewTip").hidden=false;$("cards").hidden=false;$("cards").replaceChildren();
 const l=model.strings(lang);
 data.days.forEach((day,i)=>{
  const d=model.describe(day,lang),button=el("button","card");button.type="button";button.dataset.scene=d.scene;button.dataset.day=String(i);applyLandscape(button,day);
  const title=el("h2","",l.days[i]),scene=el("div","card-scene"),img=el("img","mascot");img.src=art(d.scene);img.alt="";const weatherIcon=el("img","weather-icon");weatherIcon.src=conditionIcon(day);weatherIcon.alt="";scene.append(img,weatherIcon);
  const info=el("div","card-info"),temp=el("div","temperature");
  temp.append(el("span","high",model.format(day.max,"°C")),el("span","separator"," · "),el("span","low",model.format(day.min,"°C")));
  info.append(temp,el("div","condition",d.condition));
  button.append(title,scene,info);button.setAttribute("aria-label",summary(day,i)+" "+t.hint);
  button.addEventListener("click",()=>showDetail(i,true));$("cards").append(button);
 });
 const today=data.days[0],d=model.describe(today,lang);$("overviewArt").src=art(d.scene);
 text("overviewTitle",summary(today,0));text("overviewText",d.tip);
 $("speakOverview").hidden=!ttsAvailable||demo;$("speakOverview").disabled=speechBusy;
}
function showDetail(i,focus=false){
 if(!data||!data.days[i])return;selected=i;setView("detail");const day=data.days[i],d=model.describe(day,lang);applyLandscape($("app"),day);
 $("cards").hidden=true;$("overviewTip").hidden=true;$("detail").hidden=false;$("empty").hidden=true;$("gauges").hidden=true;
 $("detailArt").src=art(d.scene);$("detailIcon").src=conditionIcon(day);
 text("detailMax",model.format(day.max," °C"));text("detailMin",model.format(day.min," °C"));
 text("detailCondition",d.condition);text("detailSummary",summary(day,i));text("detailTip",d.tip);
 $("speak").hidden=!ttsAvailable||demo;$("speak").disabled=speechBusy;
 const entries=[[t.rain,model.format(day.rain," %"),"rain"],[t.wind,model.format(day.wind," km/h"),"wind"],[t.uv,model.format(day.uv),"uv"],[t.sunrise,day.sunrise||"–","sunrise"],[t.sunset,day.sunset||"–","sunset"]];
 $("metrics").replaceChildren(...entries.map(([key,value,icon])=>{const n=el("div","metric"),img=el("img");img.src="assets/metric-"+icon+".svg";img.alt="";n.append(img,el("span","",key),el("strong","",value));return n;}));
 if(focus)$("back").focus();
}
function showGauges(){
 if(!data||!data.current)return;
 // "gauges" counts like a detail page: back returns to the overview.
 selected=null;setView("gauges");
 $("cards").hidden=true;$("overviewTip").hidden=true;$("detail").hidden=true;$("empty").hidden=true;$("gauges").hidden=false;
 const c=data.current,l=lang==="en"?"en":"de";
 $("gauges").replaceChildren(...window.WeatherGauges.GAUGES.map(g=>{
  const box=el("figure","gauge"),extra=g.key==="wind"?window.WeatherGauges.compass(c.wind_direction,l):"";
  box.innerHTML=window.WeatherGauges.svg(g,c[g.key],extra);
  const value=c[g.key]===null?"–":Math.round(c[g.key]*10)/10+" "+g.unit+(extra?" "+extra:"");
  box.append(el("figcaption","",g.label[l]));box.setAttribute("aria-label",g.label[l]+": "+value);
  return box;
 }));
}
function render(v){
 const old=selected;data=v;text("place",v.place);$("place").hidden=false;
 status(demo?t.demoStatus:v.stale?t.stale:"");
 text("stamp",t.updated+": "+new Intl.DateTimeFormat(lang,{timeZone:v.timezone,day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(new Date(v.updated)));
 if($("app").dataset.view==="gauges"&&data.current)showGauges();else if(old===null)showCards();else showDetail(old);
}
function schedule(){
 clearTimeout(timer);
 if(active&&!document.hidden&&!preview)timer=setTimeout(refresh,5*60*1000);
}
async function refresh(){
 if(busy||!active||document.hidden||preview)return;
 const token=++request;busy=true;$("reload").disabled=true;
 if(!data)status(t.loading);
 try{
  if(!await sdk.supports("weather.forecast")){if(token===request){empty(t.unsupported);status("");}return;}
  const config=await sdk.config.get();if(token!==request)return;
  if(config.enabled!==true||typeof config.place!=="string"||!config.place.trim()){empty(t.setup);status("");return;}
  if(/^\d+$/.test(config.place.trim())&&!String(config.country||"").trim()){empty(t.countryError);status("");return;}
  const raw=await sdk.weather.forecast();if(token!==request||!active)return;
  demo=false;render(model.normalize(raw));
 }catch(e){if(token===request&&active){const reason=model.errorKind(e);empty(reason==="country"?t.countryError:reason==="place"?t.placeError:reason==="permission"?t.unsupported:reason==="retry"?t.retryError:t.error);status("");}}
 finally{busy=false;$("reload").disabled=false;schedule();}
}
function example(){
 const now=new Date(),zone="Europe/Berlin";
 const values=[[0,11,21,5,12,4],[63,7,13,90,25,1],[73,-3,1,80,16,1]];
 const days=values.map(([code,min,max,rain,wind,uv],i)=>{const date=model.dateInZone(now,zone,i);return {date,code,min,max,rain,wind,uv,sunrise:date+"T07:15",sunset:date+"T17:20"};});
 demo=true;render(model.normalize({place:t.demoPlace,timezone:zone,updated:now.toISOString(),days}));
}
async function speak(){
 if(!data||speechBusy||!ttsAvailable||demo)return;
 speechBusy=true;$("speak").disabled=true;$("speakOverview").disabled=true;
 const indices=selected===null?[0,1,2]:[selected];
 const speech=indices.map(index=>{const day=data.days[index],d=model.describe(day,lang),dayName=model.strings(lang).days[index];
 const temperature=day.max===null?"":(lang==="en"?" Up to ":" Bis zu ")+Math.round(day.max)+(lang==="en"?" degrees.":" Grad.");
 return dayName+". "+d.condition+"."+temperature+" "+d.tip;}).join(" ");
 try{await sdk.tts.speak(speech.slice(0,600));}
 catch(e){status(t.speechError);}
 finally{speechBusy=false;$("speak").disabled=false;$("speakOverview").disabled=false;}
}
async function stopSpeech(){if(ttsAvailable)try{await sdk.tts.stop();}catch(e){}}
$("showGauges").addEventListener("click",()=>{stopSpeech();showGauges();});
$("back").addEventListener("click",()=>{if(selected!==null||$("app").dataset.view==="gauges"){stopSpeech();showCards();$("cards").querySelector("button")?.focus();}else{stopSpeech();sdk.exit().catch(()=>{});}});
$("reload").addEventListener("click",()=>{if(preview){if(demo)example();}else refresh();});
$("demo").addEventListener("click",example);$("speak").addEventListener("click",speak);$("speakOverview").addEventListener("click",speak);
function pause(){active=false;request++;clearTimeout(timer);stopSpeech();}
function resume(){active=true;refresh();}
sdk.on("lifecycle.pause",pause);sdk.on("lifecycle.resume",resume);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();else resume();});
(async()=>{
 try{const ctx=await sdk.getContext();lang=String(ctx.language||"de").toLowerCase().startsWith("de")?"de":"en";preview=ctx.preview===true;}catch(e){}
 t=labels[lang];document.documentElement.lang=lang;setView("overview");$("back").setAttribute("aria-label",t.back);$("reload").setAttribute("aria-label",t.reload);text("speakText",t.speak);text("gaugesText",lang==="en"?"Gauges":"Messuhren");text("speakOverviewText",t.speakOverview);text("tipLabel",t.tipLabel);text("maxLabel",t.maxShort);text("minLabel",t.minShort);text("demo",t.demo);$("cards").setAttribute("aria-label",t.details);
 if(preview){empty(t.preview);$("demo").hidden=false;return;}
 try{ttsAvailable=(await sdk.tts.status()).available===true;}catch(e){}
 refresh();
})();
})();
