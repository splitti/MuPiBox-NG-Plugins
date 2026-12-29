/* One attribute at a time: color, shape, size or quantity. Original art, MIT. */
(()=>{'use strict';
 const palettes={red:'#e75e50',blue:'#3d92d0',yellow:'#e9b535'},names={red:'Rot',blue:'Blau',yellow:'Gelb',circle:'Kreis',triangle:'Dreieck',square:'Viereck',small:'Klein',medium:'Mittel',large:'Groß',one:'Ein Punkt',two:'Zwei Punkte',three:'Drei Punkte'};
 const words=['','ein','zwei','drei'];
 const fingerprint=t=>JSON.stringify([t.operation,t.theme,t.targets.map(v=>[v.key,t.items.filter(item=>item.key===v.key).length]).sort((a,b)=>a[0].localeCompare(b[0]))]);
 function task(operation,settings={},rng=Math.random,previous=null){
  const advanced=settings.sortLevel==='3';const keys=operation==='colors'?['red','blue','yellow']:operation==='shapes'?['circle','triangle','square']:operation==='sizes'?(advanced?['small','medium','large']:['small','large']):operation==='quantities'?['one','two','three']:null;
  if(!keys)throw Error('Unbekannter Lernbereich.');const pick=n=>Math.min(n-1,Math.floor(Math.max(0,Math.min(.999999999,Number(rng())||0))*n)),shuffle=values=>{for(let i=values.length-1;i>0;i--){const j=pick(i+1);[values[i],values[j]]=[values[j],values[i]];}return values;};
  const chosen=(operation==='sizes'?keys:shuffle([...keys])).slice(0,advanced?3:2),theme=settings.theme==='toys'?'toys':settings.theme==='fruit'?'fruit':pick(2)?'toys':'fruit';
  const targets=chosen.map(key=>({key,label:names[key]})),counts=Object.fromEntries(chosen.map(key=>[key,1+pick(3)]));
  const build=()=>({operation,targets,items:chosen.flatMap(key=>Array.from({length:counts[key]},()=>({key,theme}))),b:targets.length,theme});let value=build();
  // Changing card order alone is not a new task. Guarantee a different content
  // even for a constant RNG, without a potentially unbounded retry loop.
  if(previous?.operation===operation&&fingerprint(value)===fingerprint(previous)){counts[chosen[0]]=counts[chosen[0]]%3+1;value=build();}
  value.items=shuffle(value.items);value.a=value.items.length;return value;
 }

 function assignment(t){const places=Array(t.items.length).fill(-1);return {move(piece,to){if(!Number.isInteger(piece)||piece<0||piece>=places.length||!Number.isInteger(to)||to< -1||to>=t.targets.length)return false;if(to>=0&&t.items[piece].key!==t.targets[to].key)return false;places[piece]=to;return true;},snapshot(){const counts=Array(t.targets.length).fill(0);for(const n of places)if(n>=0)counts[n]++;const remaining=places.filter(n=>n<0).length;return {places:[...places],counts,remaining,ready:remaining===0};}};}
 function text(t){return {colors:'Sortiere die Autos nach ihrer Farbe. Lege jedes Auto zu der passenden Farbe.',shapes:'Sortiere die Formen. Lege jede Form zu der gleichen Form.',sizes:'Sortiere die Äpfel nach ihrer Größe. Lege kleine Äpfel zu klein und große Äpfel zu groß.'+(t.targets.length===3?' Die mittleren Äpfel gehören in die Mitte.':''),quantities:'Zähle die Dinge auf jedem Kärtchen. Lege das Kärtchen zu gleich vielen Punkten.'}[t.operation];}
 function hint(t){return {colors:'Schau auf die Farbe des Autos und die Farbe am Feld.',shapes:'Welche Form sieht genauso aus? Größe und Farbe sind gleich.',sizes:'Vergleiche die Äpfel. Welcher ist klein, welcher ist groß?',quantities:'Zähle zuerst die Dinge auf dem Kärtchen und dann die Punkte am Feld.'}[t.operation];}
 function label(t,index){const item=t.items[index],key=item.key;if(t.operation==='colors')return {red:'Rotes Auto',blue:'Blaues Auto',yellow:'Gelbes Auto'}[key];if(t.operation==='sizes')return {small:'Kleiner Apfel',medium:'Mittlerer Apfel',large:'Großer Apfel'}[key];if(t.operation==='quantities'){const n={one:1,two:2,three:3}[key];return words[n]+' '+(item.theme==='toys'?(n===1?'Auto':'Autos'):(n===1?'Apfel':'Äpfel'));}return names[key];}
 const gradient=(id,color)=>'<defs><radialGradient id="'+id+'" cx="30%" cy="22%" r="85%"><stop offset="0" stop-color="#ffffff" stop-opacity=".72"/><stop offset=".35" stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'"/></radialGradient></defs>';
 const frame=body=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+body+'</svg>';
 function apple(art){return gradient('sort-apple','#ed5143')+art.svg('fruit').replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'').replaceAll('#ed6656','url(#sort-apple)');}
 function visual(t,key,art,target=false){
  if(t.operation==='colors')return target?frame(gradient('sort-color-'+key,palettes[key])+'<ellipse cx="32" cy="54" rx="23" ry="5" fill="#234957" opacity=".14"/><circle cx="32" cy="29" r="24" fill="url(#sort-color-'+key+')"/><path d="M17 15q8-7 16-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".65"/>'):art.svg('toys').replaceAll('#55a8ce',palettes[key]);
  if(t.operation==='shapes'){const shape={circle:'<circle cx="32" cy="30" r="24"/>',triangle:'<path d="M32 6 59 56H5Z"/>',square:'<rect x="8" y="7" width="48" height="48" rx="6"/>'}[key];return frame(gradient('sort-shape','#29aa93')+'<g fill="#256859" transform="translate(0 3)">'+shape+'</g><g fill="url(#sort-shape)">'+shape+'</g>');}
  if(t.operation==='sizes'){const scale={small:.45,medium:.7,large:1}[key],shift=(64-64*scale)/2;return frame('<g transform="translate('+shift+' '+shift+') scale('+scale+')">'+apple(art)+'</g>');}
  const n={one:1,two:2,three:3}[key];if(target){const positions=n===1?[[32,30]]:n===2?[[18,30],[46,30]]:[[32,15],[17,44],[47,44]];return frame(gradient('sort-dot','#388fca')+positions.map(([x,y])=>'<ellipse cx="'+x+'" cy="'+(y+10)+'" rx="10" ry="3" fill="#234957" opacity=".15"/><circle cx="'+x+'" cy="'+y+'" r="11" fill="url(#sort-dot)"/><path d="M'+(x-5)+' '+(y-5)+'q4-4 8-3" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>').join(''));}
  const symbol=t.theme==='fruit'?apple(art):art.svg(t.theme).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');const positions=n===1?[[8,8,48]]:n===2?[[0,16,32],[32,16,32]]:[[16,0,32],[0,32,32],[32,32,32]];return frame(positions.map(([x,y,size])=>'<g transform="translate('+x+' '+y+') scale('+size/64+')">'+symbol+'</g>').join(''));
 }

 const api={task,assignment,text,hint,label,visual};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.MathSorting=api;
})();
