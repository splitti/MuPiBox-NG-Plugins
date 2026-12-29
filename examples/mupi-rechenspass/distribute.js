/* Pointer-based drag/drop with tap and keyboard alternative; no native HTML5 drag. */
(()=>{'use strict';
 function fitObjects(width,height,count,min=44,max=96,gap=4){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return min;
  for(let size=Math.floor(Math.min(max,Math.max(min,height)));size>=min;size--){
   if(Math.floor((width+gap)/(size+gap))*Math.floor((height+gap)/(size+gap))>=count)return size;
  }
  return min;
 }
 function create(root,task,model,art,onChange,options={}){
  const state=options.state||model.distribution(task.a,task.b);let selected=null,disabled=false,drag=null,ghost=null,ignoreClick=false,disposed=false;
  const doc=root.ownerDocument,themed=!options.targetArt&&task.operation==='divide',road=themed&&task.theme==='toys',binName=road?'Straße':'Korb';
  function resize(){
   if(disposed)return;
   const small=doc.defaultView.innerHeight<=400;
   for(const items of root.querySelectorAll('.distribution-items')){
    const count=Math.max(items.querySelectorAll('[data-piece]').length,items.closest('.distribution-basket')?task.a/task.b:1);
    const style=doc.defaultView.getComputedStyle(items),width=items.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0),height=items.clientHeight-parseFloat(style.paddingTop||0)-parseFloat(style.paddingBottom||0);
    const size=fitObjects(width,height,count,small?32:44,small?72:96,4);
    items.style.setProperty('--piece-size',size+'px');
   }
  }
  const Observer=doc.defaultView.ResizeObserver,observer=Observer?new Observer(resize):null;
  observer?.observe(root);doc.defaultView.addEventListener('resize',resize);
  function cancel(){if(ghost)ghost.remove();ghost=null;if(drag&&root.hasPointerCapture?.(drag.id))root.releasePointerCapture(drag.id);drag=null;root.classList.remove('dragging');for(const node of root.querySelectorAll('.drop-hover'))node.classList.remove('drop-hover');}
  function destination(x,y){const node=doc.elementFromPoint(x,y)?.closest('[data-drop]');return node&&root.contains(node)?node:null;}
  function render(){
   const snapshot=state.snapshot();root.replaceChildren();root.classList.add('distribution');root.classList.toggle('sorting',!!options.targetArt);
   const targets=[-1,...Array.from({length:task.b},(_,i)=>i)],bins=doc.createElement('div');bins.className='distribution-baskets';bins.style.setProperty('--baskets',String(task.b));
   for(const to of targets){
    const box=doc.createElement('div');box.className=to===-1?'distribution-pool':'distribution-basket';box.dataset.drop=String(to);if(to>=0&&themed){box.classList.add(road?'division-road':'division-fruit');if(!road){const prop=doc.createElement('span');prop.className='division-prop';prop.setAttribute('aria-hidden','true');box.append(prop);}}box.setAttribute('role','group');box.setAttribute('aria-label',to===-1?'Noch zu verteilen':binName+' '+(to+1));
    const target=doc.createElement('button');target.type='button';target.className='basket-target';target.dataset.drop=String(to);target.textContent=to===-1?'Noch zu verteilen':binName+' '+(to+1);target.disabled=disabled;target.setAttribute('aria-label',(to===-1?'Zurück zu den übrigen Dingen':(road?'Auf Straße ':'In Korb ')+(to+1)+' legen'));if(to>=0&&options.targetArt){target.innerHTML=options.targetArt(to);target.classList.add('sort-target');target.setAttribute('aria-label','Zu '+task.targets[to].label+' zuordnen');box.dataset.sortKey=task.targets[to].key;}box.append(target);
    const items=doc.createElement('div');items.className='distribution-items';
    snapshot.places.forEach((place,i)=>{if(place!==to)return;const button=doc.createElement('button');button.type='button';button.className='object piece'+(selected===i?' selected':'');button.dataset.piece=String(i);button.disabled=disabled;button.innerHTML=options.pieceArt?options.pieceArt(i):art.svg(task.theme);if(options.pieceArt)button.dataset.sortKey=task.items[i].key;button.setAttribute('aria-label',(task.theme==='fruit'?'Apfel ':'Auto ')+(i+1)+(to<0?', noch zu verteilen':(road?', auf Straße ':', in Korb ')+(to+1)));if(options.pieceLabel)button.setAttribute('aria-label',options.pieceLabel(i));button.setAttribute('aria-pressed',String(selected===i));items.append(button);});
    if(!items.children.length){const empty=doc.createElement('span');empty.className='empty-basket';empty.textContent=to<0?'✓':'＋';empty.setAttribute('aria-hidden','true');items.append(empty);}
    box.append(items);if(to<0)root.append(box);else bins.append(box);
   }
   root.append(bins);resize();onChange(snapshot);
  }
  function move(piece,to){if(disposed||disabled)return false;if(!state.move(piece,to)){options.onReject?.();return false;}selected=null;render();return true;}
  function click(event){if(disabled||disposed)return;if(ignoreClick&&event.detail>0){ignoreClick=false;return;}const piece=event.target.closest('[data-piece]');if(piece&&root.contains(piece)){const id=Number(piece.dataset.piece);selected=selected===id?null:id;render();return;}const target=event.target.closest('[data-drop]');if(target&&root.contains(target)&&selected!==null)move(selected,Number(target.dataset.drop));}
  function down(event){ignoreClick=false;if(disabled||disposed||event.isPrimary===false||event.button>0)return;const piece=event.target.closest('[data-piece]');if(!piece||!root.contains(piece))return;drag={id:event.pointerId,piece:Number(piece.dataset.piece),x:event.clientX,y:event.clientY,moved:false};try{root.setPointerCapture?.(event.pointerId);}catch{}}
  function motion(event){if(!drag||drag.id!==event.pointerId)return;if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;event.preventDefault();if(!drag.moved){drag.moved=true;ghost=doc.createElement('div');ghost.className='drag-ghost'+(themed&&task.theme==='fruit'?' fruit-drag':'');const source=root.querySelector('[data-piece="'+drag.piece+'"]'),size=Math.min(110,Math.max(48,(source?.getBoundingClientRect().width||72)*1.12));ghost.style.width=size+'px';ghost.style.height=size+'px';ghost.innerHTML=options.pieceArt?options.pieceArt(drag.piece):art.svg(task.theme);doc.body.append(ghost);root.classList.add('dragging');}ghost.style.left=event.clientX+'px';ghost.style.top=event.clientY+'px';for(const node of root.querySelectorAll('.drop-hover'))node.classList.remove('drop-hover');destination(event.clientX,event.clientY)?.classList.add('drop-hover');}
  function up(event){if(!drag||drag.id!==event.pointerId)return;const value=drag,target=value.moved?destination(event.clientX,event.clientY):null;cancel();if(value.moved){ignoreClick=true;if(target)move(value.piece,Number(target.dataset.drop));}else{ignoreClick=true;selected=selected===value.piece?null:value.piece;render();}}
  root.addEventListener('click',click);root.addEventListener('pointerdown',down);root.addEventListener('pointermove',motion);root.addEventListener('pointerup',up);root.addEventListener('pointercancel',cancel);root.addEventListener('lostpointercapture',cancel);
  render();return {ready:()=>state.snapshot().ready,setDisabled(value){disabled=value;if(value)cancel();for(const node of root.querySelectorAll('button'))node.disabled=value;},cancel,destroy(){disposed=true;observer?.disconnect();doc.defaultView.removeEventListener('resize',resize);cancel();root.classList.remove('distribution','sorting');for(const [name,fn] of [['click',click],['pointerdown',down],['pointermove',motion],['pointerup',up],['pointercancel',cancel],['lostpointercapture',cancel]])root.removeEventListener(name,fn);}};
 }
 const api={create,fitObjects};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.MathDistribute=api;
})();
