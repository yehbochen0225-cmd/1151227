/* Arcana navigation enhancement: keyboard-accessible command palette and Noctis shortcut. */
(()=>{'use strict';
const routes=[['home','聖堂首頁','探索哥德秘典'],['story','故事秘境','探索跨文化故事'],['tarot','塔羅儀式','抽牌與解讀'],['diary','每日手札','記錄日常'],['letter','心靈書信','寫下心情'],['collection','個人收藏','回顧已保存內容']];
let overlay=null,search=null,items=null,lastFocus=null;
function make(){
 if(overlay)return;
 const style=document.createElement('style');style.textContent=`
.arcana-palette{position:fixed;inset:0;z-index:120;background:#08070bc9;display:grid;place-items:start center;padding:clamp(70px,14vh,160px) 16px 20px;backdrop-filter:blur(8px)}
.arcana-palette[hidden]{display:none}
.arcana-palette-box{width:min(570px,100%);background:#19171f;border:1px solid #c5a7788a;box-shadow:0 25px 90px #000b;padding:22px;color:#f4ede2}
.arcana-palette-head{display:flex;align-items:center;justify-content:space-between;gap:12px;font:1.35rem Georgia,serif;margin-bottom:16px}
.arcana-palette-head button{background:transparent;color:#e0bf82;border:1px solid #a58c654d;padding:4px 11px;cursor:pointer}
.arcana-palette input{width:100%;background:#100f14;border:1px solid #c5a77870;color:#fff;padding:13px;font:1rem system-ui;border-radius:0}
.arcana-palette-list{display:grid;gap:6px;margin-top:13px;max-height:50vh;overflow:auto}
.arcana-palette-list button{text-align:left;background:#ffffff08;border:1px solid transparent;color:#f4ede2;padding:12px 14px;cursor:pointer}
.arcana-palette-list button:hover,.arcana-palette-list button:focus-visible{border-color:#e0bf82;background:#e0bf8215;outline:none}
.arcana-palette-list small{display:block;color:#b0a99f;font-size:.8rem}
.arcana-palette-foot{margin-top:13px;color:#b0a99f;font-size:.78rem}
`;document.head.append(style);
 overlay=document.createElement('div');overlay.className='arcana-palette';overlay.hidden=true;overlay.setAttribute('role','presentation');
 const panel=document.createElement('div');panel.className='arcana-palette-box';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','秘境快速導覽');
 const head=document.createElement('div');head.className='arcana-palette-head';head.append(document.createTextNode('☾ 秘境快速導覽'));
 const close=document.createElement('button');close.type='button';close.textContent='關閉 ×';close.setAttribute('aria-label','關閉快速導覽');close.onclick=hide;head.append(close);
 search=document.createElement('input');search.type='search';search.placeholder='搜尋秘境、塔羅、手札…';search.setAttribute('aria-label','搜尋秘境');search.addEventListener('input',render);
 items=document.createElement('div');items.className='arcana-palette-list';items.setAttribute('role','group');items.setAttribute('aria-label','可前往的頁面');
 const foot=document.createElement('div');foot.className='arcana-palette-foot';foot.textContent='Ctrl / ⌘ + K 開啟 · Esc 關閉 · Alt + M 呼叫墨月';
 panel.append(head,search,items,foot);overlay.append(panel);overlay.addEventListener('click',e=>{if(e.target===overlay)hide()});document.body.append(overlay);render();
}
function render(){items.replaceChildren();const q=search.value.trim().toLocaleLowerCase();let count=0;
 for(const [id,title,description] of routes){if(!(title+' '+description+' '+id).toLocaleLowerCase().includes(q))continue;count++;const b=document.createElement('button');b.type='button';b.innerHTML='';b.append(document.createTextNode(title));const small=document.createElement('small');small.textContent=description;b.append(small);b.onclick=()=>{hide();const nav=document.querySelector('[data-view="'+id+'"]');if(nav)nav.click();else location.hash=id};items.append(b)}
 if(!count){const empty=document.createElement('p');empty.textContent='找不到符合的秘境。';items.append(empty)}
}
function show(){make();lastFocus=document.activeElement;search.value='';render();overlay.hidden=false;search.focus()}
function hide(){if(!overlay||overlay.hidden)return;overlay.hidden=true;if(lastFocus&&lastFocus.isConnected&&typeof lastFocus.focus==='function')lastFocus.focus()}
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k==='k'){e.preventDefault();if(overlay&&!overlay.hidden)hide();else show();return}
 if(e.altKey&&!e.ctrlKey&&!e.metaKey&&k==='m'){e.preventDefault();const b=document.getElementById('cat-open');if(b)b.click();return}
 if(k==='escape'&&overlay&&!overlay.hidden){e.preventDefault();hide();return}
 if(overlay&&!overlay.hidden&&k==='tab'){const focusables=[search,...items.querySelectorAll('button'),overlay.querySelector('.arcana-palette-head button')];const index=focusables.indexOf(document.activeElement);if(e.shiftKey&&index===0){e.preventDefault();focusables[focusables.length-1].focus()}else if(!e.shiftKey&&index===focusables.length-1){e.preventDefault();focusables[0].focus()}}
});
document.addEventListener('DOMContentLoaded',()=>{make();const nav=document.querySelector('.nav-actions');if(nav){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='⌕ 秘境搜尋';b.setAttribute('aria-label','開啟秘境快速導覽');b.addEventListener('click',show);nav.prepend(b)}});
})();
