// ==UserScript==
// @name         DuckPond 2.0 — Winter + Chat Minimize
// @namespace    https://github.com/Umbraprint/duckpond
// @version      0.1.6
// @description  Winter wallpaper clock, animated scenery, and optional idle chat minimization on LST.
// @match        https://lst.gg/*
// @match        https://www.lst.gg/*
// @run-at       document-idle
// @noframes
// @grant        none
// @updateURL    https://umbraprint.github.io/duckpond/js/DuckPond.user.js
// @downloadURL  https://umbraprint.github.io/duckpond/js/DuckPond.user.js
// ==/UserScript==
(() => {
  'use strict';
  if (document.documentElement.dataset.dp2Running) return;
  document.documentElement.dataset.dp2Running = '1';
  const root = document.documentElement;
  const phases = ['midnight','morning','day','twilight'];
  const celestial = {
    morning:[42.7,21.1,20,145,true], day:[64,9.8,30,115,true],
    twilight:[63,22.2,24,160,true], midnight:[61,10.5,24,120,false]
  };
  const repo = 'https://umbraprint.github.io/duckpond/';
  const assetBase = () => {
    const link = [...document.querySelectorAll('link[rel~="stylesheet"]')].find(x => /\/DuckPond\.css(?:[?#]|$)/i.test(x.href));
    return link ? new URL('./',link.href).href : repo;
  };
  const el = (tag, cls, parent) => {const e=document.createElement(tag);if(cls)e.className=cls;if(parent)parent.append(e);return e;};
  const img = (cls,parent) => {const e=el('img',cls,parent);e.alt='';e.draggable=false;return e;};
  const css = (e,props) => Object.entries(props).forEach(([k,v])=>e.style.setProperty(k,v));
  let scene, stage, sky, body, rays, snowman, clouds=[], phase='', sceneBase='';
  function mountScene() {
    if (scene?.isConnected) return;
    if (getComputedStyle(root).getPropertyValue('--dp2-active').trim()!=='winter') return;
    sceneBase=assetBase();
    scene=el('div','',document.body);scene.id='dp2-scene';scene.setAttribute('aria-hidden','true');
    stage=el('div','',scene);stage.id='dp2-stage';sky=el('div','dp2-sky',stage);
    rays=img('dp2-rays',sky);body=img('dp2-body',sky);
    // Same approved cloud shapes. A little denser than spring/summer, no wall of clouds.
    const layout=[[1,23,2,170,-73.1,0.84],[3,16,12,230,-133.4,0.72],[2,24,6,190,-136.8,0.83],[4,22,0,205,-184.5,0.76],[1,18,10,250,-85.0,0.65],[3,15,15,270,-210.6,0.62]];
    clouds=layout.map(([variant,w,y,period,delay,alpha])=>{const c=img('dp2-cloud',sky);c.dataset.variant=variant;css(c,{'--cloud-width':w+'%','--cloud-y':y+'%','--cloud-period':period+'s','--cloud-delay':delay+'s','--cloud-opacity':alpha});return c;});
    el('div','dp2-snowman-ground',stage);
    snowman=img('dp2-snowman',stage);
    const snow=el('div','dp2-snow',stage);css(snow,{position:'absolute',inset:'0'});
    // Deterministic, lightweight snow particles; never intercept site input.
    for(let i=0;i<38;i++){const f=el('span','dp2-snowflake',snow);const k=(i*73+19)%101;css(f,{'--flake-x':((i*37.31)%100)+'%','--flake-size':(1.4+(k%5)*.45)+'px','--flake-opacity':(.22+(k%7)*.075),'--flake-time':(10+(k%11))+'s','--flake-delay':-(k/101)*(10+(k%11))+'s','--flake-drift':((k%2?1:-1)*(20+k%55))+'px'});}
    phase='';
  }
  function updateScene(){
    if(getComputedStyle(root).getPropertyValue('--dp2-active').trim()!=='winter'){if(scene?.isConnected)scene.remove();delete root.dataset.dp2Period;phase='';return;}
    mountScene();if(!scene?.isConnected)return;
    const next=phases[Math.floor(new Date().getHours()/6)];
    if(next===phase)return;phase=next;root.dataset.dp2Period=next;
    const [x,y,size,period,hasRays]=celestial[next];
    css(sky,{'--cel-x':x+'%','--cel-y':y+'%','--cel-size':size+'%','--ray-period':period+'s'});
    body.src=new URL(`effects/celestial/winter/${next}-body.png`,sceneBase).href;
    rays.hidden=!hasRays;if(hasRays)rays.src=new URL(`effects/celestial/winter/${next}-rays.png`,sceneBase).href;else rays.removeAttribute('src');
    for(const c of clouds)c.src=new URL(`clouds/${next}-${c.dataset.variant}.webp`,sceneBase).href;
    snowman.src=new URL(`effects/winter/snowman-${next}.png`,sceneBase).href;
    snowman.style.filter='none';
  }
  // Chat module is independent; no DOM reparenting or destruction of the actual chat.
  const key='duckpond.chat.minimize.mode.v1';
  function readMode(){try{return localStorage.getItem(key)==='auto'?'auto':'manual';}catch{return 'manual';}}
  const widthKey='duckpond.chat.width.v1';
  function readWidth(){try{const v=localStorage.getItem(widthKey);if(v!==null&&Number.isFinite(Number(v)))return Math.min(100,Math.max(40,Math.round(Number(v)/5)*5));}catch{}return 100;}
  const heightKey='duckpond.chat.height.v1';
  function readHeight(){try{const v=localStorage.getItem(heightKey);if(v!==null&&Number.isFinite(Number(v)))return Math.min(150,Math.max(60,Math.round(Number(v)/5)*5));}catch{}return 100;}
  let chatWidth=readWidth(), chatHeight=readHeight();
  let sizeWarning=null, resizePending=0;
  const sizingClasses=['dp2-chat-custom-width','dp2-chat-centered','dp2-chat-sized','dp2-chat-size-part'];
  const heightParts=new Set();
  let mode=readMode(), last=Date.now(), chat=null, header=null, controls=null, dock=null, menu=null, minimized=false, busy=false, originalInert=false;
  const style=el('style','',document.head);style.textContent=`
  .dp2-chat-tools{display:inline-flex!important;align-items:center!important;gap:4px!important;flex:0 0 auto!important;margin-inline-start:8px!important;position:relative!important;z-index:5!important}
  .dp2-chat-button{appearance:none!important;font:600 16px/1 system-ui,sans-serif!important;min-width:28px!important;min-height:28px!important;padding:4px 7px!important;border:1px solid var(--at-border,#57738b)!important;border-radius:6px!important;background:var(--at-bg3,#21354a)!important;color:var(--at-accent,#91c9ef)!important;cursor:pointer!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:6px!important}
  .dp2-chat-button:hover{background:var(--at-bg2,#172638)!important;color:var(--at-accent2,#c6e8ff)!important}.dp2-chat-button:focus-visible{outline:2px solid var(--at-accent,#91c9ef)!important;outline-offset:2px!important}
  @media (min-width:901px){
    html body .dp2-chat-custom-width{width:clamp(min(100%,640px),var(--dp2-chat-width,100%),100%)!important;max-width:clamp(min(100%,640px),var(--dp2-chat-width,100%),100%)!important;margin-inline:auto!important;justify-self:center!important;box-sizing:border-box!important;}
  }
  html body .dp2-chat-centered{position:relative!important;left:var(--dp2-center-offset,0px)!important;right:auto!important;}
  html body .dp2-chat-sized,html body .dp2-chat-size-part{height:var(--dp2-local-height)!important;min-height:var(--dp2-local-height)!important;max-height:var(--dp2-local-height)!important;box-sizing:border-box!important;}
  #dp2-chat-settings{max-height:calc(100dvh - 24px);overflow-y:auto;}
  #dp2-chat-settings .dp2-width-heading{display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--at-border,#57738b);font-weight:600;}
  #dp2-chat-settings input.dp2-width-range{display:block;width:100%!important;height:22px!important;margin:6px 0!important;cursor:pointer;}
  #dp2-chat-settings .dp2-width-ends{display:flex;justify-content:space-between;font-size:11px;color:var(--at-text2,#c0d3e6);}
  .dp2-chat-minimized{visibility:hidden!important;opacity:0!important;pointer-events:none!important}.dp2-chat-minimized *{visibility:hidden!important;pointer-events:none!important}
  #dp2-chat-dock{position:fixed!important;z-index:2147482000!important;bottom:12px!important;left:50%!important;transform:translateX(-50%)!important;width:min(300px,calc(100% - 24px))!important;box-sizing:border-box!important;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border:1px solid var(--at-border,#57738b);border-radius:9px;background:var(--at-bg2,#172638);color:var(--at-text,#e8f3ff);box-shadow:0 4px 24px #0006;font:600 14px/1.4 system-ui,sans-serif;}
  #dp2-chat-dock[hidden],#dp2-chat-settings[hidden]{display:none!important}
  #dp2-chat-settings{position:fixed!important;z-index:2147482001!important;box-sizing:border-box;width:min(310px,calc(100vw - 24px));padding:14px;border:1px solid var(--at-border,#57738b);border-radius:9px;background:var(--at-bg2,#172638);color:var(--at-text,#e8f3ff);font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 26px #0008;}
  #dp2-chat-settings label{display:flex;align-items:center;gap:8px;margin:9px 0;color:inherit;}#dp2-chat-settings input{accent-color:var(--at-accent,#91c9ef);width:16px;height:16px;flex:none}#dp2-chat-settings p{margin:8px 0;color:var(--at-text2,#c0d3e6);font-size:12px;}
  `;
  function button(text,title,onClick,parent){const b=el('button','dp2-chat-button',parent);b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();onClick(b);});return b;}
  function clearHeight(target){
    if(target){target.classList.remove('dp2-chat-sized');target.style.removeProperty('--dp2-local-height');}
    for(const part of heightParts){part.classList.remove('dp2-chat-size-part');part.style.removeProperty('--dp2-local-height');}
    heightParts.clear();
  }
  function setHeight(el,height,outer=false){
    el.style.setProperty('--dp2-local-height',Math.max(0,Math.round(height))+'px');
    el.classList.add(outer?'dp2-chat-sized':'dp2-chat-size-part');
    if(!outer)heightParts.add(el);
  }
  function centerChat(){
    if(!chat?.isConnected)return;
    chat.classList.remove('dp2-chat-centered');chat.style.removeProperty('--dp2-center-offset');
    if(innerWidth<=900 || chatWidth===100)return;
    const r=chat.getBoundingClientRect(), viewport=root.clientWidth;
    const offset=(viewport-r.width)/2-r.left;
    if(Math.abs(offset)>.5 && r.width<=viewport){chat.style.setProperty('--dp2-center-offset',offset+'px');chat.classList.add('dp2-chat-centered');}
  }
  function composerFits(target,composer){
    const outer=target.getBoundingClientRect();
    const field=[...composer.querySelectorAll('textarea,input:not([type=hidden]),[contenteditable=true],[contenteditable=plaintext-only]')].find(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
    for(const node of [composer,...(field?[field]:[])]){
      const r=node.getBoundingClientRect();
      if(r.height<1 || r.top<outer.top-3 || r.bottom>outer.bottom+3)return false;
      for(let p=node.parentElement;p&&p!==target;p=p.parentElement){
        const st=getComputedStyle(p),b=p.getBoundingClientRect();
        if(/hidden|clip|auto|scroll/.test(st.overflowY) && (r.top<b.top-3 || r.bottom>b.bottom+3))return false;
      }
    }
    return true;
  }
  function applyChatHeight(){
    if(!chat?.isConnected||busy)return;
    clearHeight(chat);if(sizeWarning)sizeWarning.textContent='';
    if(chatHeight===100)return;
    const layout=chat.querySelector('.chatV2__layout'),composer=chat.querySelector('.chatV2__composer');
    if(!layout||!composer||!composerFits(chat,composer)){
      if(sizeWarning)sizeWarning.textContent='Custom height unavailable for this layout. Original height retained.';return;
    }
    const base=chat.getBoundingClientRect().height, layoutBase=layout.getBoundingClientRect().height;
    const delta=Math.max(320,Math.round(base*chatHeight/100))-base;
    // Resize the native layout first. Only resize ancestors that fail to grow/shrink naturally.
    const chain=[];for(let p=composer.parentElement;p&&p!==layout&&p!==chat;p=p.parentElement){chain.push([p,p.getBoundingClientRect().height]);}
    setHeight(chat,base+delta,true);setHeight(layout,layoutBase+delta);
    // Adjust full-height thread wrappers if the site's own fixed sizing stops them following the layout.
    for(const [part,h] of chain.reverse()){
      if(h>=layoutBase*.65 && Math.abs(part.getBoundingClientRect().height-(h+delta))>4)setHeight(part,h+delta);
    }
    if(!composerFits(chat,composer)){
      clearHeight(chat);if(sizeWarning)sizeWarning.textContent='That height would clip the message box. Original height retained; try another setting.';
    }
  }
  function applyChatWidth(){
    root.style.setProperty('--dp2-chat-width',chatWidth+'%');
    if(chat){chat.classList.toggle('dp2-chat-custom-width',chatWidth<100);centerChat();applyChatHeight();}
  }
  function scheduleSize(){cancelAnimationFrame(resizePending);resizePending=requestAnimationFrame(()=>{if(!busy){centerChat();applyChatHeight();}});}
  window.addEventListener('resize',scheduleSize,{passive:true});
  function ensureMenu(){if(menu?.isConnected)return;menu=el('div','',document.body);menu.id='dp2-chat-settings';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Chat minimization settings');const title=el('strong','',menu);title.textContent='Chat minimization';
    for(const [v,t] of [['manual','Manual minimization'],['auto','Automatic after 5 minutes of inactivity']]){const l=el('label','',menu);const r=el('input','',l);r.type='radio';r.name='dp2-minimize-mode';r.value=v;r.checked=mode===v;r.addEventListener('change',()=>{mode=v;last=Date.now();try{localStorage.setItem(key,mode);}catch{} });l.append(document.createTextNode(t));}
    const p=el('p','',menu);p.textContent='Automatic mode protects unsent messages. Restore the chat manually.';
    const heading=el('div','dp2-width-heading',menu);
    const widthLabel=el('label','',heading);widthLabel.htmlFor='dp2-chat-width-slider';widthLabel.textContent='Chatbox width';
    const value=el('output','',heading);value.htmlFor='dp2-chat-width-slider';value.textContent=chatWidth+'%';
    const slider=el('input','dp2-width-range',menu);slider.id='dp2-chat-width-slider';slider.type='range';slider.min='40';slider.max='100';slider.step='5';slider.value=String(chatWidth);
    slider.addEventListener('input',()=>{chatWidth=Number(slider.value);value.textContent=chatWidth+'%';applyChatWidth();try{localStorage.setItem(widthKey,String(chatWidth));}catch{}});
    const ends=el('div','dp2-width-ends',menu);el('span','',ends).textContent='40% · Narrow';el('span','',ends).textContent='100% · Original';
    const hint=el('p','',menu);hint.textContent='Changes apply instantly. Small screens keep the original width.';
    button('Reset width','Restore original chat width',()=>{slider.value='100';slider.dispatchEvent(new Event('input',{bubbles:true}));},menu);
    const hh=el('div','dp2-width-heading',menu);
    const hl=el('label','',hh);hl.htmlFor='dp2-chat-height-slider';hl.textContent='Chatbox height';
    const hv=el('output','',hh);hv.htmlFor='dp2-chat-height-slider';hv.textContent=chatHeight+'%';
    const hs=el('input','dp2-width-range',menu);hs.id='dp2-chat-height-slider';hs.type='range';hs.min='60';hs.max='150';hs.step='5';hs.value=String(chatHeight);
    const he=el('div','dp2-width-ends',menu);el('span','',he).textContent='60% · Shorter';el('span','',he).textContent='150% · Taller';
    const hp=el('p','',menu);hp.textContent='100% = original LST height. News stays below chat.';
    sizeWarning=el('p','',menu);sizeWarning.setAttribute('role','status');
    hs.addEventListener('input',()=>{chatHeight=Number(hs.value);hv.textContent=chatHeight+'%';applyChatHeight();try{localStorage.setItem(heightKey,String(chatHeight));}catch{}});
    button('Reset height','Restore original chat height',()=>{hs.value='100';hs.dispatchEvent(new Event('input',{bubbles:true}));},menu);
    applyChatHeight();
    button('Done','Close chat settings',()=>{menu.hidden=true;},menu);
  }
  function openMenu(anchor){ensureMenu();if(!menu.hidden){menu.hidden=true;return;}menu.hidden=false;const r=anchor.getBoundingClientRect(),m=menu.getBoundingClientRect();menu.style.left=Math.max(12,Math.min(innerWidth-m.width-12,r.right-m.width))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-m.height-8,r.bottom+6))+'px';}
  function ensureDock(){if(dock?.isConnected)return;dock=el('div','',document.body);dock.id='dp2-chat-dock';dock.hidden=true;const txt=el('span','',dock);txt.textContent='General chat';button('⚙','Chat minimization settings',openMenu,dock);button('⌃ Restore','Restore chat',restore,dock);}
  function draftExists(){if(!chat)return false;const fields=chat.querySelectorAll('textarea,.chatV2__composer input:not([type=hidden]):not([type=checkbox]):not([type=radio]),[contenteditable="true"],[contenteditable="plaintext-only"]');return [...fields].some(f=>{if(f.getClientRects().length===0)return false;return (('value' in f?f.value:f.textContent)||'').trim().length>0 || f.matches('[contenteditable]')&&!!f.querySelector('img,video');});}
  function animateChat(target,reverse){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced||!target.animate)return Promise.resolve();const dy=Math.max(40,innerHeight-target.getBoundingClientRect().top+12);const frames=[{transform:'translateY(0)',opacity:1},{transform:`translateY(${dy}px)`,opacity:.1}];return target.animate(reverse?frames.reverse():frames,{duration:360,easing:'cubic-bezier(.22,.75,.22,1)'}).finished.catch(()=>{});}
  async function minimize(automatic=false){if(!chat?.isConnected||minimized||busy||(automatic&&draftExists()))return;busy=true;const target=chat;const active=document.activeElement;if(active&&target.contains(active))active.blur();await animateChat(target,false);if(target!==chat||!target.isConnected){busy=false;return;}originalInert=target.inert;target.inert=true;target.classList.add('dp2-chat-minimized');minimized=true;ensureDock();dock.hidden=false;if(menu)menu.hidden=true;busy=false;dock.querySelector('button:last-child')?.focus({preventScroll:true});}
  async function restore(){if(!chat?.isConnected||!minimized||busy)return;busy=true;const target=chat;target.classList.remove('dp2-chat-minimized');target.inert=originalInert;minimized=false;if(dock)dock.hidden=true;if(menu)menu.hidden=true;last=Date.now();await animateChat(target,true);busy=false;scheduleSize();controls?.querySelector('button:last-child')?.focus({preventScroll:true});}
  function locate(){
    // LST-specific selectors from the approved stylesheet, plus legacy UNIT3D fallback.
    const candidate=document.querySelector('section.chatV2')||document.querySelector('.panelV2.chatbox,.panel.chatbox,section.chatbox');
    if(!candidate){if(dock)dock.hidden=true;return;}
    const h=candidate.querySelector('.chatV2__threadHeader') || candidate.querySelector('.chatV2__columnHeader') || candidate.querySelector('.chatV2__header,.panel__heading,.panel__header,.chatroom__header');
    if(!h)return;
    if(candidate===chat&&h===header&&controls?.isConnected)return;
    if(chat&&chat!==candidate){clearHeight(chat);chat.classList.remove('dp2-chat-minimized',...sizingClasses);chat.style.removeProperty('--dp2-center-offset');chat.inert=originalInert;minimized=false;busy=false;}
    controls?.remove();chat=candidate;header=h;applyChatWidth();ensureDock();controls=el('span','dp2-chat-tools',header);
    button('⚙','Chat minimization settings',openMenu,controls);button('⌄','Minimize chat',()=>minimize(false),controls);
    dock.hidden=!minimized;
  }
  function activity(e){if(e.isTrusted!==false)last=Date.now();}
  ['pointermove','pointerdown','keydown','scroll','wheel','touchstart','input'].forEach(t=>window.addEventListener(t,activity,{capture:true,passive:true}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=Date.now();updateScene();}});
  document.addEventListener('pointerdown',e=>{if(menu&&!menu.hidden&&!menu.contains(e.target)&&!e.target.closest?.('.dp2-chat-button'))menu.hidden=true;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu&&!menu.hidden)menu.hidden=true;});
  let pending=false;const observer=new MutationObserver(()=>{if(!pending){pending=true;setTimeout(()=>{pending=false;locate();},200);}});observer.observe(document.body,{childList:true,subtree:true});
  locate();updateScene();
  setInterval(()=>{locate();updateScene();if(mode==='auto'&&!document.hidden&&!minimized&&!busy&&Date.now()-last>=300000&&!draftExists())minimize(true);},1000);
})();
