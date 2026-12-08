(() => {
 'use strict';
 const paths={previous:['M7 5v14','M19 5v14l-11-7z'],next:['M17 5v14','M5 5v14l11-7z'],play_pause:['M4 5v14l9-7z','M17 6v12','M21 6v12'],volume_down:['M11 5 5 9H2v6h3l6 4z','M16 12h6'],volume_up:['M11 5 5 9H2v6h3l6 4z','M19 8v8','M15 12h8'],stop:['M5 5h14v14H5z'],none:[]};
 function render(board,settings,activate){
  const config=window.FiveButtons.normalize(settings);board.replaceChildren();
  board.style.setProperty('--panel-color',config.background);
  window.FiveButtons.positions.forEach((position,index)=>{
   const action=config['action_'+index],button=document.createElement('button');button.type='button';
   button.className='arcade-button '+config['shape_'+index];button.dataset.index=String(index);
   button.style.setProperty('--paint',config['color_'+index]);button.style.setProperty('--ink',window.FiveButtons.contrast(config['color_'+index]));
   button.setAttribute('aria-label',position+' – '+window.FiveButtons.actions[action]);button.title=window.FiveButtons.actions[action];
   button.disabled=action==='none';
   const face=document.createElement('span');face.className='button-face';face.setAttribute('aria-hidden','true');
   if(config.symbols){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');
    for(const d of paths[action]){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);svg.append(path)}
    face.append(svg);
   }
   button.append(face);button.onclick=()=>activate?.(index,action);board.append(button);
  });
 }
 window.FiveButtonsView={render};
})();
