"use strict";
const skillOf=(a,id)=>a.h?.bs.find(s=>s.id===id);
const forkOf=k=>k?.l===4?k.branch:-1;
function fired(a,k){tavernAudio.play("skill");a.stat.skills[k.id]=(a.stat.skills[k.id]||0)+1;a.castAt=world.t}
function later(seconds,fn){world.timers.push({at:world.t+seconds,fn})}
function ward(u,amount,seconds){u.tempWard=(u.tempWard||0)+amount;u.wardUntil=world.t+seconds}
function reactToDamage(u,before){
 const w=world,rebirth=skillOf(u,15),adapt=skillOf(u,14);
 if(u.hp<=0&&rebirth&&!u.reborn){u.reborn=true;u.hp=1;fired(u,rebirth);ward(u,u.max*(.15+.03*rebirth.l)*(forkOf(rebirth)===0?1.6:1),forkOf(rebirth)===0?5:3);if(forkOf(rebirth)===1)u.delay=w.t}
 if(u.hp>0&&before>u.max*.5&&u.hp<=u.max*.5){if(adapt&&!u.adapted){u.adapted=true;fired(u,adapt);ward(u,u.max*(.08+.03*adapt.l)*(forkOf(adapt)===0?1.6:1),3);if(forkOf(adapt)===1)u.blessed=true}
 if(w.rescue>0){w.rescue--;ward(u,u.max*.15,4)}}
}
function afterLamp(a,patients){
 const order=patients.slice().sort((u,v)=>u.hp/u.max-v.hp/v.max),k=skillOf(a,8),guard=skillOf(a,12);
 if(!order.length)return;
 if(world.charges[3]){world.charges[3]--;order[0].barrier+=6}
 if(k){fired(a,k);for(const u of order.slice(0,forkOf(k)===0?2:1)){if(forkOf(k)===1)ward(u,a.atk*.4,2);later(2,()=>{if(u.hp>0)heal(a,u,a.atk*(.3+.1*k.l))})}}
 if(guard){const hurt=order.filter(u=>u.hp<u.max*.5);if(hurt.length){fired(a,guard);ward(hurt[0],a.atk*(.6+.2*guard.l)*(forkOf(guard)===0?1.5:1),forkOf(guard)===0?6:3);if(forkOf(guard)===1&&hurt[1])ward(hurt[1],a.atk*.6,3)}}
}
function tickEffects(w){
 const due=w.timers.filter(e=>e.at<=w.t);w.timers=w.timers.filter(e=>e.at>w.t);due.forEach(e=>e.fn());
 for(const a of w.allies){if(a.hp<=0)continue;
 const charge=skillOf(a,13);if(charge&&w.t>=(a.nextCharge??5)){a.nextCharge=w.t+5;a.charges=Math.min(forkOf(charge)===0?2:1,a.charges+1)}
 const rescue=skillOf(a,6);if(rescue&&!(a.cool[6]>w.t)){let u=w.allies.filter(u=>u.hp>0&&u.hp<u.max*.35).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];if(u){fired(a,rescue);a.cool[6]=w.t+8;heal(a,u,a.atk*(1+.2*rescue.l)*(forkOf(rescue)===0&&u.hp<u.max*.2?1.6:1));if(forkOf(rescue)===1)later(1.5,()=>{if(u.hp>0)heal(a,u,a.atk*.6)})}}
 const ice=skillOf(a,5);let near=w.enemies.filter(e=>e.hp>0&&dist(a,e)<=1.8);
 if(ice&&near.length&&!(a.cool[5]>w.t)){fired(a,ice);a.cool[5]=w.t+6;for(const e of near){hit(a,e,a.atk*(.5+.1*ice.l),colors[1],true,true,5);e.slow=w.t+2}if(forkOf(ice)===0)near[0].rooted=w.t+.8;if(forkOf(ice)===1){let pos={x:a.x,y:a.y};for(let i=1;i<=3;i++)later(i,()=>w.enemies.filter(e=>dist(pos,e)<2).forEach(e=>e.slow=w.t+1))}mageEcho(a,near[0],ice)}
 }
}
function mageEcho(a,b,k){if(a.h.c!==2||!b||b.hp<=0)return;if(world.charges[2]){world.charges[2]--;hit(a,b,a.atk*.55,"#a5bfee")}if(world.syn[2]>=4&&a.echo){a.echo=false;hit(a,b,a.atk*(1+.2*k.l),colors[quality[k.id]],true,true,k.id)}}
function burn(a,b,k){
 const refreshed=b.burnEnd>world.t;b.burnEnd=world.t+3;const token=b.burnEnd;
 if(refreshed&&forkOf(k)===0)hit(a,b,a.atk*.45);
 for(let i=1;i<=3;i++)later(i,()=>{if(b.burnEnd!==token)return;if(b.hp>0)hit(a,b,a.atk*(.25+.08*k.l),colors[0],true,false,4);
 if(b.hp<=0&&forkOf(k)===1){b.burnEnd=0;let next=world.enemies.filter(e=>e.hp>0).sort((u,v)=>dist(b,u)-dist(b,v))[0];if(next)burn(a,next,k)}})
}
function attackSkills(a,b,others,w){
 if(!a.h){b.received=(b.received||0)+1;
 for(const guard of w.allies){const k=skillOf(guard,10);if(guard===b||guard.hp<=0||!k||dist(guard,a)>1.3||guard.cool[10]>w.t)continue;guard.cool[10]=w.t+3;fired(guard,k);hit(guard,a,guard.atk*(.8+.2*k.l));if(forkOf(k)===0)ward(b,guard.atk*.5,2);if(forkOf(k)===1)a.rooted=w.t+.8}return}
 a.contacts=(a.contacts||0)+1;a.chain=a.contactTarget===b?a.chain+1:1;a.contactTarget=b;
 if(w.charges[1]&&!(w.arrowAt>w.t)){w.charges[1]--;w.arrowAt=w.t+.5;hit(a,b,6,"#e1c393")}
 b.nailCount=(b.nailCount||0)+1;if(w.nails&&b.nailCount>=3&&!(b.fracture>w.t)){w.nails--;b.nailCount=0;b.fracture=w.t+5}else if(b.fracture>w.t)b.nailCount=0;
 if(w.drums&&b.target){let vx=b.target.x-b.x,vy=b.target.y-b.y,ax=a.x-b.x,ay=a.y-b.y;if(vx*ax+vy*ay<=0){w.drums--;w.allies.forEach(u=>u.blessed=true)}}
 for(const k of a.h.bs){let id=k.id,f=forkOf(k),p=a.atk*(.6+.2*k.l)*(a.h.c===2&&w.syn[2]>=2?1.35:1);
 let other=others.filter(e=>e!==b&&e.hp>0).sort((u,v)=>dist(b,u)-dist(b,v));
 if(id===0&&a.chain%3===0){hit(a,b,p*(f===0&&b.hp<b.max*.5?1.7:1));if(f===1)a.chain++}
 else if(id===1&&a.contacts%3===0){let vx=b.x-a.x,vy=b.y-a.y,len=Math.hypot(vx,vy)||1;other.filter(t=>(t.x-b.x)*vx+(t.y-b.y)*vy>0&&Math.abs((t.x-b.x)*vy-(t.y-b.y)*vx)/len<.6).slice(0,f===0?2:1).forEach(t=>launchShot(a,t,p,colors[1],1,b));if(f===1)b.fracture=w.t+3}
 else if(id===2&&a.contacts%3===0){if(!other.length&&f!==1)continue;(other.length?other.slice(0,f===0?2:1):[b]).forEach(t=>launchShot(a,t,p,colors[1],2))}
 else if(id===3&&a.received>=2){a.received=0;hit(a,b,p);if(f===0&&other[0]&&dist(b,other[0])<=1.5)hit(a,other[0],p*.6);if(f===1)ward(a,p*.5,3)}
 else if(id===4&&a.chain%3===0)burn(a,b,k);
 else if(id===7&&a.contacts%4===0){let chain=other.filter(t=>dist(t,b)<=3).slice(0,f===0?2:1);if(chain.length)chain.forEach(t=>launchShot(a,t,p,colors[2],7,b));else if(f===1)hit(a,b,p*.65);else continue}
 else if(id===9&&a.contacts%3===0){hit(a,b,p*(f===0?1.5:1));if(f===1)a.delay-=.35}
 else if(id===11&&a.travel>=2){a.travel=0;hit(a,b,p*(f===1?1.5:1));if(b.boss)b.exposed=w.t+3;else{const y=Math.max(-.25,b.y-.5);if(!others.some(e=>e!==b&&e.hp>0&&Math.hypot(e.x-b.x,e.y-y)<.48))b.y=y}if(f===0)other.filter(t=>dist(t,b)<1.5).forEach(t=>hit(a,t,p*.6))}
 else if(id===13&&a.charges){a.charges--;hit(a,b,p)}
 else continue;fired(a,k);if(owners[id]===2)mageEcho(a,b,k)
 }
}
