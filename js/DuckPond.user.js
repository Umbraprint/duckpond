// ==UserScript==
// @name         DuckPond 2.0 — Winter + Chat Minimize
// @namespace    https://github.com/umbraprint/lstcss
// @version      0.1.0
// @description  Winter wallpaper clock, animated scenery, and optional idle chat minimization on LST.
// @match        https://lst.gg/*
// @match        https://www.lst.gg/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://umbraprint.github.io/lstcss/DuckPond-2.0/js/DuckPond.user.js
// @downloadURL  https://umbraprint.github.io/lstcss/DuckPond-2.0/js/DuckPond.user.js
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
  const snowLight = { morning:'brightness(.90) sepia(.09)',day:'none',twilight:'brightness(.75) sepia(.22) hue-rotate(320deg)',midnight:'brightness(.52) sepia(.20) hue-rotate(165deg) saturate(1.3)' };
  const repo = 'https://umbraprint.github.io/lstcss/DuckPond-2.0/';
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
    const layout=[[1,24,1,145,-25,.83],[2,20,8,183,-142,.78],[3,15,14,219,-77,.68],[4,25,4,162,-117,.84],[1,17,11,205,-164,.67],[3,21,0,244,-198,.62]];
    clouds=layout.map(([variant,w,y,period,delay,alpha])=>{const c=img('dp2-cloud',sky);c.dataset.variant=variant;css(c,{'--cloud-width':w+'%','--cloud-y':y+'%','--cloud-period':period+'s','--cloud-delay':delay+'s','--cloud-opacity':alpha});return c;});
    snowman=img('dp2-snowman',stage);snowman.src=new URL('effects/winter/snowman.png',sceneBase).href;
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
    snowman.style.filter=snowLight[next];
  }
  // Chat module is independent; no DOM reparenting or destruction of the actual chat.
  const key='duckpond.chat.minimize.mode.v1';
  function readMode(){try{return localStorage.getItem(key)==='auto'?'auto':'manual';}catch{return 'manual';}}
  let mode=readMode(), last=Date.now(), chat=null, header=null, controls=null, dock=null, menu=null, minimized=false, busy=false, originalInert=false;
  const style=el('style','',document.head);style.textContent=`
  .dp2-chat-tools{display:inline-flex!important;align-items:center!important;gap:4px!important;flex:0 0 auto!important;margin-inline-start:8px!important;position:relative!important;z-index:5!important}
  .dp2-chat-button{appearance:none!important;font:600 16px/1 system-ui,sans-serif!important;min-width:28px!important;min-height:28px!important;padding:4px 7px!important;border:1px solid var(--at-border,#57738b)!important;border-radius:6px!important;background:var(--at-bg3,#21354a)!important;color:var(--at-accent,#91c9ef)!important;cursor:pointer!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:6px!important}
  .dp2-chat-button:hover{background:var(--at-bg2,#172638)!important;color:var(--at-accent2,#c6e8ff)!important}.dp2-chat-button:focus-visible{outline:2px solid var(--at-accent,#91c9ef)!important;outline-offset:2px!important}
  .dp2-chat-minimized{visibility:hidden!important;opacity:0!important;pointer-events:none!important}.dp2-chat-minimized *{visibility:hidden!important;pointer-events:none!important}
  #dp2-chat-dock{position:fixed!important;z-index:2147482000!important;bottom:12px!important;left:50%!important;transform:translateX(-50%)!important;width:min(300px,calc(100% - 24px))!important;box-sizing:border-box!important;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border:1px solid var(--at-border,#57738b);border-radius:9px;background:var(--at-bg2,#172638);color:var(--at-text,#e8f3ff);box-shadow:0 4px 24px #0006;font:600 14px/1.4 system-ui,sans-serif;}
  #dp2-chat-dock[hidden],#dp2-chat-settings[hidden]{display:none!important}
  #dp2-chat-settings{position:fixed!important;z-index:2147482001!important;box-sizing:border-box;width:min(310px,calc(100vw - 24px));padding:14px;border:1px solid var(--at-border,#57738b);border-radius:9px;background:var(--at-bg2,#172638);color:var(--at-text,#e8f3ff);font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 26px #0008;}
  #dp2-chat-settings label{display:flex;align-items:center;gap:8px;margin:9px 0;color:inherit;}#dp2-chat-settings input{accent-color:var(--at-accent,#91c9ef);width:16px;height:16px;flex:none}#dp2-chat-settings p{margin:8px 0;color:var(--at-text2,#c0d3e6);font-size:12px;}
  `;
  function button(text,title,onClick,parent){const b=el('button','dp2-chat-button',parent);b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();onClick(b);});return b;}
  function ensureMenu(){if(menu?.isConnected)return;menu=el('div','',document.body);menu.id='dp2-chat-settings';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Chat minimization settings');const title=el('strong','',menu);title.textContent='Chat minimization';
    for(const [v,t] of [['manual','Manual minimization'],['auto','Automatic after 5 minutes of inactivity']]){const l=el('label','',menu);const r=el('input','',l);r.type='radio';r.name='dp2-minimize-mode';r.value=v;r.checked=mode===v;r.addEventListener('change',()=>{mode=v;last=Date.now();try{localStorage.setItem(key,mode);}catch{} });l.append(document.createTextNode(t));}
    const p=el('p','',menu);p.textContent='Automatic mode protects unsent messages. Restore the chat manually.';button('Done','Close chat settings',()=>{menu.hidden=true;},menu);
  }
  function openMenu(anchor){ensureMenu();if(!menu.hidden){menu.hidden=true;return;}menu.hidden=false;const r=anchor.getBoundingClientRect(),m=menu.getBoundingClientRect();menu.style.left=Math.max(12,Math.min(innerWidth-m.width-12,r.right-m.width))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-m.height-8,r.bottom+6))+'px';}
  function ensureDock(){if(dock?.isConnected)return;dock=el('div','',document.body);dock.id='dp2-chat-dock';dock.hidden=true;const txt=el('span','',dock);txt.textContent='General chat';button('⚙','Chat minimization settings',openMenu,dock);button('⌃ Restore','Restore chat',restore,dock);}
  function draftExists(){if(!chat)return false;const fields=chat.querySelectorAll('textarea,.chatV2__composer input:not([type=hidden]):not([type=checkbox]):not([type=radio]),[contenteditable="true"],[contenteditable="plaintext-only"]');return [...fields].some(f=>{if(f.getClientRects().length===0)return false;return (('value' in f?f.value:f.textContent)||'').trim().length>0 || f.matches('[contenteditable]')&&!!f.querySelector('img,video');});}
  function animateChat(target,reverse){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced||!target.animate)return Promise.resolve();const dy=Math.max(40,innerHeight-target.getBoundingClientRect().top+12);const frames=[{transform:'translateY(0)',opacity:1},{transform:`translateY(${dy}px)`,opacity:.1}];return target.animate(reverse?frames.reverse():frames,{duration:360,easing:'cubic-bezier(.22,.75,.22,1)'}).finished.catch(()=>{});}
  async function minimize(automatic=false){if(!chat?.isConnected||minimized||busy||(automatic&&draftExists()))return;busy=true;const target=chat;const active=document.activeElement;if(active&&target.contains(active))active.blur();await animateChat(target,false);if(target!==chat||!target.isConnected){busy=false;return;}originalInert=target.inert;target.inert=true;target.classList.add('dp2-chat-minimized');minimized=true;ensureDock();dock.hidden=false;if(menu)menu.hidden=true;busy=false;dock.querySelector('button:last-child')?.focus({preventScroll:true});}
  async function restore(){if(!chat?.isConnected||!minimized||busy)return;busy=true;const target=chat;target.classList.remove('dp2-chat-minimized');target.inert=originalInert;minimized=false;if(dock)dock.hidden=true;if(menu)menu.hidden=true;last=Date.now();await animateChat(target,true);busy=false;controls?.querySelector('button:last-child')?.focus({preventScroll:true});}
  function locate(){
    // LST-specific selectors from the approved stylesheet, plus legacy UNIT3D fallback.
    const candidate=document.querySelector('section.chatV2')||document.querySelector('.panelV2.chatbox,.panel.chatbox,section.chatbox');
    if(!candidate){if(dock)dock.hidden=true;return;}
    const h=candidate.querySelector('.chatV2__header,.panel__heading,.panel__header,.chatroom__header');
    if(!h)return;
    if(candidate===chat&&h===header&&controls?.isConnected)return;
    if(chat&&chat!==candidate){chat.classList.remove('dp2-chat-minimized');chat.inert=originalInert;minimized=false;busy=false;}
    controls?.remove();chat=candidate;header=h;ensureDock();controls=el('span','dp2-chat-tools',header);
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
