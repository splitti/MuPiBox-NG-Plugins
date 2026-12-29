(function(){
"use strict";
const $=id=>document.getElementById(id), sdk=window.MuPiBoxSDK, model=window.FootballModel;
const labels={
 de:{title:"MuPi Fußball",day:"Spieltag",table:"Tabelle",back:"Zurück",reload:"Aktualisieren",loading:"Ich frage nach den Ergebnissen …",setup:"Bitte lass einen Erwachsenen die Ergebnisse in der Verwaltung einschalten.",unsupported:"Diese MuPiBox kann noch keine Ergebnisse holen.",unavailable:"Gerade kommen keine Ergebnisse. Versuch es später noch einmal.",stale:"Keine Verbindung – das ist der letzte Stand.",place:"Platz",club:"Verein",played:"Sp.",diff:"Diff.",points:"Pkt."},
 en:{title:"MuPi Football",day:"Matchday",table:"Table",back:"Back",reload:"Reload",loading:"Asking for the results …",setup:"Ask a grown-up to switch the results on in the admin pages.",unsupported:"This MuPiBox cannot fetch results yet.",unavailable:"No results right now. Try again later.",stale:"No connection – this is the last state.",place:"Place",club:"Club",played:"Pl.",diff:"Diff.",points:"Pts"}
};
let lang="de",t=labels.de,data=null,view="day",busy=false,active=true,timer=null;
function el(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;}
function status(v){$("status").textContent=v;}
function show(next){
 view=next;
 $("day").hidden=view!=="day";$("table").hidden=view!=="table";
 $("showDay").setAttribute("aria-pressed",String(view==="day"));$("showTable").setAttribute("aria-pressed",String(view==="table"));
}
function render(){
 $("title").textContent=data?data.name:t.title;
 status(data&&data.stale?t.stale:"");
 $("day").replaceChildren();$("table").replaceChildren();
 if(!data)return;
 $("day").append(el("h2","",data.matchday));
 data.matches.forEach(m=>{
  const row=el("div","match "+m.state+(m.mine?" mine":""));
  row.append(el("span","home",m.home),el("strong","score",model.score(m)),el("span","away",m.away),el("small","when",model.when(m,lang)));
  $("day").append(row);
 });
 const table=el("table"),head=el("tr");
 [t.place,t.club,t.played,t.diff,t.points].forEach(v=>head.append(el("th","",v)));table.append(head);
 data.table.forEach(r=>{
  const row=el("tr",r.mine?"mine":"");
  [r.place,r.team,r.played,(r.diff>0?"+":"")+r.diff,r.points].forEach(v=>row.append(el("td","",String(v))));
  table.append(row);
 });
 $("table").append(table);
 $("table").querySelector("tr.mine")?.scrollIntoView({block:"nearest"});
}
function schedule(){
 clearTimeout(timer);
 // A running match is asked for every five minutes, else every half hour.
 const live=data&&data.matches.some(m=>m.state==="live");
 if(active&&!document.hidden)timer=setTimeout(refresh,(live?5:30)*60*1000);
}
async function refresh(){
 if(busy||!active||document.hidden)return;
 busy=true;$("reload").disabled=true;if(!data)status(t.loading);
 try{
  if(!await sdk.supports("football.data")){status(t.unsupported);return;}
  const config=await sdk.config.get();
  if(config.enabled!==true){data=null;render();status(t.setup);return;}
  data=model.normalize(await sdk.football.data());render();
 }catch(e){status(t.unavailable);}
 finally{busy=false;$("reload").disabled=false;schedule();}
}
$("back").addEventListener("click",()=>sdk.exit().catch(()=>{}));
$("reload").addEventListener("click",refresh);
$("showDay").addEventListener("click",()=>show("day"));
$("showTable").addEventListener("click",()=>show("table"));
sdk.on("lifecycle.pause",()=>{active=false;clearTimeout(timer);});
sdk.on("lifecycle.resume",()=>{active=true;refresh();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(timer);else refresh();});
(async()=>{
 try{const ctx=await sdk.getContext();lang=String(ctx.language||"de").toLowerCase().startsWith("de")?"de":"en";}catch(e){}
 t=labels[lang];document.documentElement.lang=lang;
 $("title").textContent=t.title;$("showDay").textContent=t.day;$("showTable").textContent=t.table;
 $("back").setAttribute("aria-label",t.back);$("reload").setAttribute("aria-label",t.reload);
 refresh();
})();
})();
