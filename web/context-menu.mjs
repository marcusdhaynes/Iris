// Shared Iris select popup. Keep native select values, labels and change events
// intact; replace only the operating-system picker with a themed in-app list.
let active=null,seq=0;
const targetSelect=e=>e.target instanceof Element?e.target.closest('select:not([multiple])'):null;
const eligible=s=>s&&!s.disabled&&s.size<=1&&s.options.length>0;
function closeMenu(restore=false){
 const state=active;if(!state)return;active=null;
 state.anchor.removeAttribute('aria-expanded');state.anchor.removeAttribute('aria-controls');
 if(typeof state.menu.hidePopover==='function'&&state.menu.matches(':popover-open'))state.menu.hidePopover();
 state.menu.remove();if(restore&&state.anchor.isConnected)state.anchor.focus({preventScroll:true});
}
function place(){
 const state=active;if(!state)return;const {anchor,menu}=state;
 if(!anchor.isConnected||!anchor.getClientRects().length){closeMenu();return}
 const rect=anchor.getBoundingClientRect(),v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight,ox=v?.offsetLeft||0,oy=v?.offsetTop||0,edge=5;
 if(rect.bottom<oy||rect.top>oy+h){closeMenu();return}
 menu.style.minWidth=Math.min(Math.max(rect.width,106),w-2*edge)+'px';menu.style.maxWidth=Math.min(320,w-2*edge)+'px';
 menu.style.maxHeight='min(280px, 55dvh)';menu.style.left=ox+edge+'px';menu.style.top=oy+edge+'px';
 const below=oy+h-rect.bottom-2*edge,above=rect.top-oy-2*edge;
 const up=menu.scrollHeight>below&&above>below;
 const room=Math.max(32,Math.min(280,up?above:below,h-2*edge));menu.style.maxHeight=room+'px';
 const box=menu.getBoundingClientRect(),left=Math.max(ox+edge,Math.min(rect.left,ox+w-box.width-edge)),top=up?Math.max(oy+edge,rect.top-box.height-3):Math.min(oy+h-box.height-edge,rect.bottom+3);
 menu.style.left=left+'px';menu.style.top=top+'px';
}
function choose(index){
 const state=active;if(!state)return;const {anchor}=state,option=anchor.options[index];
 if(!option||option.disabled||option.parentElement?.disabled)return;
 const changed=anchor.selectedIndex!==index;anchor.selectedIndex=index;closeMenu(true);
 if(changed){anchor.dispatchEvent(new Event('input',{bubbles:true}));anchor.dispatchEvent(new Event('change',{bubbles:true}))}
}
function focusAt(index){
 if(!active||!active.items.length)return;const items=active.items;
 const i=Math.max(0,Math.min(items.length-1,index));active.focusIndex=i;
 items.forEach((b,j)=>b.tabIndex=j===i?0:-1);items[i].focus({preventScroll:true});items[i].scrollIntoView({block:'nearest',inline:'nearest'});
}
function openMenu(anchor){
 if(!eligible(anchor))return;if(active?.anchor===anchor){closeMenu(true);return}closeMenu();
 const menu=document.createElement('div');menu.className='iris-context-select';menu.id='iris-context-select-'+(++seq);menu.setAttribute('role','listbox');menu.setAttribute('aria-label',anchor.getAttribute('aria-label')||anchor.labels?.[0]?.textContent?.trim()||'Choose an option');
 const theme=anchor.closest('.iris-custom-chat');if(theme){const style=getComputedStyle(theme);for(const [source,dest] of [['--iris-section-fill','--menu-bg'],['--iris-section-outline','--menu-border'],['--iris-icon','--menu-accent'],['--iris-button-fill','--menu-selected']]){const value=style.getPropertyValue(source).trim();if(value)menu.style.setProperty(dest,value)}}
 const items=[];let selected=-1,lastGroup=null;
 for(const [index,opt] of Array.from(anchor.options).entries()){
  const group=opt.parentElement?.tagName==='OPTGROUP'?opt.parentElement:null;
  if(group&&group!==lastGroup){const label=document.createElement('div');label.className='iris-context-group';label.textContent=group.label;menu.append(label)}lastGroup=group;
  if(opt.hidden)continue;
  const button=document.createElement('button');button.type='button';button.className='iris-context-option';button.setAttribute('role','option');button.setAttribute('aria-selected',String(opt.selected));button.disabled=!!(opt.disabled||group?.disabled);button.tabIndex=-1;
  const title=document.createElement('span');title.textContent=opt.label;
  const check=document.createElement('span');check.className='iris-context-check';check.setAttribute('aria-hidden','true');button.append(title,check);button.addEventListener('click',()=>choose(index));menu.append(button);
  if(!button.disabled){if(opt.selected)selected=items.length;items.push(button)}
 }
 if(!items.length)return;
 active={anchor,menu,items,focusIndex:Math.max(0,selected),typed:'',typedAt:0};
 anchor.setAttribute('aria-expanded','true');anchor.setAttribute('aria-controls',menu.id);
 const host=anchor.closest('dialog[open]')||document.body;
 host.append(menu);if(typeof menu.showPopover==='function'){menu.setAttribute('popover','manual');try{menu.showPopover()}catch{menu.removeAttribute('popover')}}
 place();if(active)focusAt(active.focusIndex);
}
let pointerAnchor=null,pointerAt=0;
document.addEventListener('pointerdown',e=>{
 const select=targetSelect(e);
 if(eligible(select)&&e.button===0){e.preventDefault();e.stopPropagation();pointerAnchor=select;pointerAt=performance.now();openMenu(select);return}
 if(active&&!active.menu.contains(e.target))closeMenu();
},true);
// Prevent the WebView's native popup from opening after pointer handling.
document.addEventListener('mousedown',e=>{if(eligible(targetSelect(e)))e.preventDefault()},true);
document.addEventListener('click',e=>{const select=targetSelect(e);if(!eligible(select))return;e.preventDefault();e.stopPropagation();if(select===pointerAnchor&&performance.now()-pointerAt<1200){pointerAnchor=null;return}openMenu(select)},true);
document.addEventListener('keydown',e=>{
 if(active&&(active.menu.contains(e.target)||e.target===active.anchor)){
  const state=active,k=e.key;
  if(k==='Escape'){e.preventDefault();e.stopPropagation();closeMenu(true);return}
  if(k==='Tab'){closeMenu(true);return}
  if(['ArrowDown','ArrowUp','Home','End','PageDown','PageUp'].includes(k)){e.preventDefault();e.stopPropagation();focusAt(k==='Home'?0:k==='End'?state.items.length-1:state.focusIndex+({ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5})[k]);return}
  if(k==='Enter'||k===' '){e.preventDefault();e.stopPropagation();state.items[state.focusIndex]?.click();return}
  if(k.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();state.typed=(performance.now()-state.typedAt>600?'':state.typed)+k.toLocaleLowerCase();state.typedAt=performance.now();const i=state.items.findIndex(b=>b.textContent.trim().toLocaleLowerCase().startsWith(state.typed));if(i>=0)focusAt(i);return}
 }
 const select=targetSelect(e);if(eligible(select)&&(['Enter',' ','ArrowDown','ArrowUp','Home','End','F4'].includes(e.key)||(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey))){e.preventDefault();e.stopPropagation();openMenu(select)}
},true);
document.addEventListener('scroll',e=>{if(active&&!active.menu.contains(e.target))place()},true);
document.addEventListener('close',e=>{if(active&&e.target.contains(active.anchor))closeMenu()},true);
window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place);
new MutationObserver(()=>{if(active&&!active.anchor.isConnected)closeMenu()}).observe(document.body,{childList:true,subtree:true});
