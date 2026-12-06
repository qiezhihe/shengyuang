"use strict";
// Paginate growing collections before fitting the remaining fixed controls.
function splitCollection(parent, items, limit) {
 if(items.length<=limit)return;
 const pager=document.createElement("div");pager.className="screen-pages";
 const back=document.createElement("button"),next=document.createElement("button"),label=document.createElement("small");
 back.textContent="‹";back.setAttribute("aria-label","上一页");next.textContent="›";next.setAttribute("aria-label","下一页");pager.append(back,label,next);
 items.at(-1).after(pager);if(parent.classList.contains("cards"))parent.after(pager);
 let pageIndex=0,last=Math.ceil(items.length/limit)-1;
 function display(){items.forEach((item,i)=>item.hidden=Math.floor(i/limit)!==pageIndex);label.textContent=(pageIndex+1)+" / "+(last+1);back.disabled=!pageIndex;next.disabled=pageIndex===last;scheduleFit()}
 back.onclick=()=>{pageIndex--;display()};next.onclick=()=>{pageIndex++;display()};display()
}
let fitRequest=0;
function scheduleFit(){if(!fitRequest)fitRequest=requestAnimationFrame(()=>{fitRequest=0;fitScreen()})}
function fitScreen(){
 const body=document.body,narrow=innerWidth<650;
 for(const parent of document.querySelectorAll("#page,#page .cards,#page .role-list,#shopView .cards,.devour-reserves")){
   if(parent._pages===parent.firstElementChild&&parent._count===parent.childElementCount)continue;
   const items=[...parent.children].filter(e=>parent.matches(".cards,.role-list")?e.matches(".card,.role-option"):e.matches(".ledger,.devour-option,.devour-reserves>button"));
   splitCollection(parent,items,parent.closest("#shopView")?(narrow?2:6):narrow?3:6);
   parent._pages=parent.firstElementChild;parent._count=parent.childElementCount
 }
 // Scale the two in-flow regions together; fixed drag overlays stay in pointer coordinates.
 const regions=[document.querySelector("body>header"),document.querySelector("main")];
 for(const el of regions)el.style.zoom=1;
 let factor=1;
 for(let pass=0;pass<4;pass++){
   const bottom=regions[1].getBoundingClientRect().bottom;
   if(bottom<=innerHeight)break;
   factor*=Math.min(.99,(innerHeight-4)/bottom);for(const el of regions)el.style.zoom=factor
 }
 const dialog=document.querySelector("#modal");
 if(dialog.open){dialog.style.zoom=1;const rect=dialog.getBoundingClientRect();dialog.style.zoom=Math.min(1,(innerHeight-14)/Math.max(1,rect.height),(innerWidth-8)/Math.max(1,rect.width))}
}
new MutationObserver(records=>{
 if(records.some(r=>!(r.target.closest?.("#inspection,#reveal,.screen-pages,.carried-hero"))))scheduleFit()
}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("toggle",scheduleFit,true);window.addEventListener("resize",scheduleFit);scheduleFit();
