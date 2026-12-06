"use strict";
let world=null,raf=0;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const equipN=i=>s.equipment.filter(e=>e.id===i).length;
function makeWorld(){
 const party=active(),syn=seq(4).map(c=>new Set(party.filter(h=>h.c===c).map(idOf)).size);
 const unit=(o)=>Object.assign({hp:1,max:1,atk:1,range:1,delay:.9,move:.4,heal:0,swings:0,first:true,barrier:0,block:0,shield:!!o.h&&syn[0]>=4,marks:[],armor:0,echo:true,slow:0,fx:[],cool:{},stat:{dmg:0,taken:0,heal:0,skills:{}},px:o.x,py:o.y},o);
 let allies=party.map(h=>{let l=level(h),t=tier(h),hp=(44+12*h.r+4*l+7*t+(h.c===0?27:0));return unit({h,name:names[idOf(h)],x:h.pos%3,y:5+Math.floor(h.pos/3),hp,max:hp,range:[1,4,3,4][h.c],atk:(7.8+2.1*h.r+1.15*l+2.2*t),armor:(h.c===0&&syn[0]>=2?4:0)+(h.pos<3?2*equipN(0):0),pic:portrait(h),barrier:equipN(3)*6*Math.max(0,3-party.filter(a=>Math.floor(a.pos/3)===Math.floor(h.pos/3)).length)})});
 for(const a of allies){if(a.h.pos<3)a.barrier+=4*s.resonance[0];a.charges=a.h.bs.some(k=>k.id===13&&k.branch===1)?1:0}
 for(let a of allies){let id=idOf(a.h);if(id===9)a.barrier+=a.atk;if(id===3){let ally=allies.find(b=>b.h.pos>a.h.pos&&b.x===a.x);if(ally)ally.barrier+=a.atk}}
 for(const a of allies){
  if(a.h.c===0&&a.h.path===0&&mastery(a.h)>=2){
   a.barrier+=a.max*.15;
   if(mastery(a.h)>=3)for(const ally of allies)ally.barrier+=8;
  }
 }
 for(const a of allies){
  a.atk*=(s.captain===0?1.15:s.captain===1?.92:1)*(s.order==="strike"?1.4:1);
  a.max*=s.captain===0?.9:s.captain===2?1.18:1;a.hp=a.max;
  if(s.order==="ward")a.barrier+=a.max*.35;
 }
 const bearer=allies.find(a=>a.h.uid===s.chosenBearer)||allies[0];
 if(bearer&&s.captain===0)bearer.flag=true;
 if(bearer&&s.captain===2)bearer.lamp=true;
 let enemies=foes().map(f=>{let hp=(s.wave===1?62:40+13*s.wave+1.7*Math.pow(s.wave,1.5))*(f.boss?3.7:1);return unit({...f,range:f.shooter?5:1,hp,max:hp,atk:(s.wave===1?2.3:3.6+1.52*s.wave)*(f.boss?1.6:1),armor:f.boss?5:Math.min(3,Math.floor(s.wave/6)),shield:false,name:f.boss?(s.wave===5?"独眼酿酒师":"深渊领主"):f.shooter?"地窖弩手":"地窖来客",pic:["enemy",f.icon,4,4]})});
 let rows=seq(5).map(i=>party.filter(h=>Math.floor(h.pos/3)===i).length);
 return {charges:s.resonance.slice(),rescue:equipN(4),nails:equipN(5),drums:equipN(7),timers:[],allies,enemies,syn,t:0,shots:[],effects:[],saved:false,barrelRow:5+rows.indexOf(Math.max(...rows)),barrelAt:2.2,paused:false,speed:1,focus:null,acc:0}
}
function launchShot(source,target,power,color,skill=null,originUnit=source){
 const duration=Math.min(.95,.32+.12*Math.hypot(target.x-originUnit.x,target.y-originUnit.y));
 world.shots.push({source,target,originUnit,x:originUnit.x,y:originUnit.y,power,color,skill,launched:world.t,end:world.t+duration});
}
function ray(a,b,color){world.effects.push({source:a,target:b,x:a.x,y:a.y,tx:b.x,ty:b.y,color,archer:a.h?.c===1&&color==="#aedbdc"?a.h.r:null,end:world.t+.28})}
function contactEffect(a,b,kind,delay=0,skill=null){
 const start=world.t+delay;
 world.effects.push({source:a,target:b,kind,skill,start,end:start+(kind==="heal"?.7:.36)});
}
function heal(a,b,n){a.castAt=world.t;if(a.h?.c===3){let id=idOf(a.h);if(id===12&&!a.lit){n*=1.35;a.lit=true}if(id===13)b.barrier+=a.atk*.2;if(id===14&&a!==b&&a.hp<a.max){const restored=Math.min(a.max-a.hp,a.atk*.25);a.hp+=restored;a.stat.heal+=restored;contactEffect(a,a,"heal")}if(id===15)b.blessed=true}if(a.h?.c===3&&a.h.path===1&&mastery(a.h)>=2&&b.hp<b.max*.5)n*=1.25;n*=1+.15*equipN(2);let v=Math.min(n,b.max-b.hp);b.hp+=v;a.stat.heal+=v;if(v>0&&a.h?.c===3&&mastery(a.h)>=2){
 if(a.h.path===0){b.barrier+=6;if(mastery(a.h)>=3)a.barrier+=4}
 else if(mastery(a.h)>=3){const ally=world.allies.filter(u=>u!==b&&u.hp>0&&u.hp<u.max).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];if(ally){const gain=Math.min(ally.max-ally.hp,a.atk*.3);ally.hp+=gain;a.stat.heal+=gain;contactEffect(a,ally,"heal")}}
 }if(v>0){tavernAudio.play("heal");ray(a,b,"#aee9ca");contactEffect(a,b,"heal",.28)}}
function hit(a,b,n,color="#d4ad78",guard=true,drawRay=false,skill=null){
 if(b.hp<=0)return;if(b.shield){tavernAudio.play("block");b.guardAt=world.t;b.shield=false;ray(a,b,"#f4e9b1");return}
 if(guard&&b.h){let g=world.allies.find(u=>u.hp>0&&u!==b&&u.h.path===0&&u.h.c===0&&u.h.pos%3===b.h.pos%3&&u.h.pos<b.h.pos);if(g){hit(a,g,n*.25,color,false);n*=.75}}
 if(b.h?.c===0){b.guardAt=world.t;b.block++;let innate=idOf(b.h);if(innate===1&&b.block%3===0)b.barrier+=b.atk*.4;if(innate===2&&a!==b&&a.hp>0){let reflect=Math.min(a.hp,b.atk*.2);a.hp-=reflect;b.stat.dmg+=reflect}if(b.first){n*=.55-.04*b.h.r;b.first=false}}
 if(b.exposed>world.t)n*=1.25;
 n=Math.max(1,n-b.armor+(b.fracture>world.t?2:0));if(b.wardUntil>world.t){let cut=Math.min(b.tempWard,n);b.tempWard-=cut;n-=cut}let absorb=Math.min(b.barrier,n);b.barrier-=absorb;n-=absorb;if(absorb>0)tavernAudio.play("absorb");
 const before=b.hp;n=Math.min(b.hp,n);b.hp-=n;a.stat.dmg+=n;b.stat.taken+=n;if(drawRay)ray(a,b,color);if(n>0&&a.h?.c>0){contactEffect(a,b,"impact",drawRay?.28:0,skill);b.styledHitAt=world.t}b.impactAt=world.t;if(n>0)tavernAudio.play("hit");
 if(s.captain===2&&b.h&&!b.lamp&&!b.borrowed&&b.hp>0&&before>=b.max*.5&&b.hp<b.max*.5){
  const keeper=world.allies.find(u=>u.lamp&&u.hp>1);
  if(keeper){const gift=Math.min(keeper.hp*.15,keeper.hp-1,b.max-b.hp);keeper.hp-=gift;b.hp+=gift;b.borrowed=true;keeper.stat.heal+=gift;contactEffect(keeper,b,"heal")}
 }
 if(b.flag&&b.hp<=0)passFlag(b,world);
 if(b.h)reactToDamage(b,before);
 if(b.h&&b.hp<=0&&world.syn[3]>=4&&!world.saved){world.saved=true;b.hp=b.max*.35;ray(b,b,"#ffe1a4")}
}
function intercept(a,b,team){
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 if(!len)return b;
 let closest=1,target=b;
 for(const u of team){
  if(u===b||u.hp<=0)continue;
  const t=((u.x-a.x)*dx+(u.y-a.y)*dy)/len;
  if(t>0&&t<closest&&Math.hypot(u.x-a.x-t*dx,u.y-a.y-t*dy)<.34){closest=t;target=u}
 }
 return target;
}
function aimCrossbow(a,live,nearest){
 if(dist(a,nearest)<1.1)return nearest;
 const exposed=live.filter(u=>withinReach(a,u)&&intercept(a,u,live)===u);
 return exposed.sort((u,v)=>v.y-u.y||dist(a,u)-dist(a,v))[0]||nearest;
}
function withinReach(a,b){
 return a.range===1 ? Math.hypot(a.x-b.x,a.y-b.y)<=.64 : dist(a,b)<=a.range;
}
function moveUnit(a,target,team,other,dt){
 if(a.rooted>world.t)return;
 const obstacles=team.concat(other).filter(u=>u!==a&&u.hp>0);
 const dx=target.x-a.x,dy=target.y-a.y,heading=Math.atan2(dy,dx);
 const stride=Math.min(dt*2.1*(a.h&&!a.swings?1+.3*equipN(6):1),Math.hypot(dx,dy));
 for(const turn of [0,.45,-.45,.9,-.9,1.45,-1.45]){
  const x=a.x+Math.cos(heading+turn)*stride,y=a.y+Math.sin(heading+turn)*stride;
  if(x<-.3||x>2.3||y<-.25||y>9.25)continue;
  if(obstacles.some(u=>Math.hypot(x-u.x,y-u.y)<.48))continue;
  a.travel=(a.travel||0)+Math.hypot(a.x-x,a.y-y);a.x=x;a.y=y;a.walkUntil=world.t+.08;return
 }
}
function step(w,dt){for(const u of w.allies.concat(w.enemies)){u.prevX=u.x;u.prevY=u.y}w.t+=dt;tickEffects(w);for(let a of [...w.allies,...w.enemies]){if(a.hp<=0)continue;let team=a.h?w.allies:w.enemies,others=a.h?w.enemies:w.allies,live=others.filter(b=>b.hp>0);if(!live.length)break;
 let b=live.reduce((best,u)=>dist(a,u)<dist(a,best)?u:best);if(a.shooter)b=aimCrossbow(a,live,b);a.target=b;
 if(a.h?.c===3&&a.heal<=w.t){let patients=team.filter(u=>u.hp>0&&u.hp<=u.max*.5).sort((u,v)=>u.hp/u.max-v.hp/v.max||u.hp-v.hp);if(patients.length){const healed=patients.slice(0,tier(a.h)>=4?3:2);a.heal=w.t+4;a.lampTargets=healed;healed.forEach(u=>heal(a,u,a.atk*(1.1+.1*a.h.r+(a.h.path===1?.15*tier(a.h):0))*(w.syn[3]>=2?1.45:1)))}}
 if(a.h?.c===3&&a.lastLamp!==a.heal&&a.heal>w.t){a.lastLamp=a.heal;afterLamp(a,a.lampTargets||[])}
 if(a.h?.c===3&&a.h.path===0&&a.heal>w.t+3.95){for(let patient of team.filter(u=>u.hp>0&&u.hp<u.max))patient.barrier=Math.max(patient.barrier,2*tier(a.h))}
 if(a.h?.path===1&&a.h.c===0&&!a.charged){b=live.slice().sort((u,v)=>live.filter(z=>dist(z,v)<=1).length-live.filter(z=>dist(z,u)<=1).length||dist(a,u)-dist(a,v))[0];if(withinReach(a,b)){a.charged=true;b.exposed=w.t+3;live.filter(t=>dist(b,t)<=1).forEach(t=>hit(a,t,a.atk))}}
 if(!a.windup){
  if(!withinReach(a,b)){if(w.t>=a.move)moveUnit(a,b,team,others,dt);continue}
  if(a.delay>w.t)continue;
  a.target=b;if(a.range===1)tavernAudio.play("swing");a.swings++;a.swingAt=w.t;a.strikeVector={x:b.x-a.x,y:b.y-a.y};
  a.windup={target:b,release:w.t+(a.shooter?.65:.25)};
  a.delay=w.t+(a.h?.c===1&&w.syn[1]>=2?.8:1.12)*(a.h?.c===1&&a.h.path===1&&mastery(a.h)>=2?.88:1)*(a.slow>w.t?1.5:1)*(a.h?.c===1?1-.08*equipN(1):1);
  continue
 }
 b=a.windup.target;a.target=b;
 if(w.t<a.windup.release)continue;
 a.windup=null;if(a.shooter)b=intercept(a,b,live);if(b.hp<=0||!withinReach(a,b))continue;
 a.strikeVector={x:b.x-a.x,y:b.y-a.y};
 a.streak=a.last===b?a.streak+1:1;a.last=b;
 let power=a.atk*(a.flag?1.3:1)*innateAttack(a,b)*(a.blessed?1.25:1);a.blessed=false;if(a.h){let h=a.h;if(h.path===0&&h.c===1&&a.streak>=2)power*=1+.15*tier(h);if(h.path===1&&h.c===1)a.delay-=.07*tier(h);if(h.c===2&&h.path===1)b.slow=w.t+1+.2*tier(h);if(h.c===2&&h.path===0&&a.swings%3===0)power*=1+.2*tier(h);if(h.c===1)power*=1+.07*h.r;if(h.c===2&&a.swings%3===0)power*=1.2+.1*h.r;if(h.path!==null)power*=1+.035*tier(h)*(h.path+1)}
 if(a.h?.c===1&&[a.streak>1,a.swings%3===0,b.hp<b.max*.65,a.swings===1][a.h.r])a.castAt=w.t;
 const color=a.h?["#d6c09b","#aedbdc","#b6a6e2","#f4dda0"][a.h.c]:"#e08b75";
 if(a.range>1){tavernAudio.play(["swing","bow","magic","light"][a.h?.c??1]);launchShot(a,b,power,color)}
 else {a.contactAt=w.t;a.contactTarget=b;hit(a,b,power,color,true,false)}

 if(a.range===1)onAttackContact(a,b,others,w)
 }
 for(const shot of w.shots){if(w.t>=shot.end&&shot.target.hp>0){hit(shot.source,shot.target,shot.power,shot.color,true,false,shot.skill);if(shot.skill==null)onAttackContact(shot.source,shot.target,shot.source.h?w.enemies:w.allies,w)}}
 w.shots=w.shots.filter(shot=>shot.end>w.t&&shot.target.hp>0);
 if(w.enemies[0]?.boss&&w.enemies[0].hp>0&&w.t>=w.barrelAt){w.allies.filter(a=>a.hp>0&&Math.round(a.y)===w.barrelRow).forEach(a=>hit(w.enemies[0],a,w.enemies[0].atk*1.8,"#f4a36b"));tavernAudio.play("boss");w.enemies[0].castAt=w.t;w.barrelAt+=7;let rows=seq(10).map(y=>w.allies.filter(a=>a.hp>0&&Math.round(a.y)===y).length);w.barrelRow=rows.indexOf(Math.max(...rows))}
 let alive=w.allies.filter(a=>a.hp>0).length,win=w.enemies.every(e=>e.hp<=0);if(win||!alive||w.t>150)return {win,time:Math.round(w.t*10)/10,alive,total:w.allies.length,stats:w.allies.map(a=>({name:a.name,pic:a.pic,uid:a.h.uid,pos:a.h.pos,survived:a.hp>0,...a.stat}))};return null
}
const bondEffects=[
 ["盾兵护甲 +4","每名队友首次受击时格挡"],
 ["弓手基础攻击间隔缩短至 0.8 秒","四名不同弓手击中同一目标，使其护甲降低 5"],
 ["法师的技能威力系数提高 35%","首次触发法术回响时追加伤害"],
 ["牧师常规治疗量提高 45%","每波首次有队友倒下时，以 35% 生命复起"]
];
function mountBattleBook(panel,w,fighting){
 panel.querySelector(".battle-book")?.remove();
 const book=document.createElement("details");book.className="battle-book";
 book.innerHTML='<summary>'+(fighting?"战况":"羁绊")+'</summary><div class="book-sheet"><div class="book-tabs"></div><div class="book-rows"></div></div>';
 panel.querySelector(".head").append(book);
 const tabs=book.querySelector(".book-tabs"),rows=book.querySelector(".book-rows");
 const choices=fighting?[["dmg","伤害"],["taken","承伤"],["heal","治疗"],["bond","羁绊"]]:[["bond","羁绊"]];
 let mode=choices[0][0],next=0;
 function render(){
  if(mode==="bond"){
   rows.innerHTML=w.syn.map((count,c)=>{
    const members=[...new Set(w.allies.filter(u=>u.h.c===c).map(u=>u.name))];
    return '<details class="bond-row"><summary>'+roles[c]+'　'+count+' / '+(count>=2?4:2)+(count>=2?' · 已激活':'')+'</summary><small>'+(members.join("、")||"尚未上阵")+'</small>'+bondEffects[c].map((effect,i)=>'<p class="'+(count>=2+i*2?'lit':'')+'">'+(2+i*2)+' 人 · '+effect+'</p>').join("")+'</details>';
   }).join('')+'<small>上阵的同名英雄只计一次。</small>';return;
  }
  const ranked=w.allies.slice().sort((a,b)=>b.stat[mode]-a.stat[mode]);const max=ranked[0]?.stat[mode]||1;
  rows.innerHTML=ranked.map(u=>'<div class="stat-row"><span>'+u.name+'</span><b>'+Math.round(u.stat[mode])+'</b><i style="width:'+100*u.stat[mode]/max+'%"></i></div>').join("");
 }
 for(const [id,label] of choices){if(!fighting)break;const button=document.createElement("button");button.textContent=label;tabs.append(button);button.onclick=()=>{mode=id;selectTab();render()}}
 function selectTab(){[...tabs.children].forEach((b,i)=>b.setAttribute("aria-pressed",choices[i][0]===mode))}
 selectTab();book.ontoggle=()=>{if(book.open)render()};
 return time=>{if(book.open&&mode!=="bond"&&time>=next){render();next=time+350}};
}
function launchBattle(){tavernAudio.setTheme(s.wave%5===0?"crossing_the_chasm":"video_dungeon_crawl");closePage();s.phase="battle";save();world=makeWorld();let w=world;let panel=document.querySelector("#mapPanel");if(!panel){mountMap();panel=document.querySelector("#mapPanel")}for(const child of panel.parentElement.children)child.hidden=child!==panel;
 panel.querySelector(".bench").hidden=true;panel.querySelector("h2").textContent="第 "+s.wave+" 波 · 交战";document.querySelector("#waveControls").innerHTML='<button id="pause">暂停观察</button> <button id="speed">1×</button>';let c=document.querySelector("#field");document.querySelector("#inspection").textContent="点选角色查看战况";document.querySelector("#pause").onclick=e=>{w.paused=!w.paused;e.target.textContent=w.paused?"继续战斗":"暂停观察"};document.querySelector("#speed").onclick=e=>{w.speed=3-w.speed;e.target.textContent=w.speed+"×"};const refreshBook=mountBattleBook(panel,w,true);const arena=createArena(c,w);c.onclick=e=>{let u=arena.pickUnit(e);if(!u)return;w.focus=u;let paused=w.paused;w.paused=true;pop(u.name,'<p>生命 '+Math.ceil(u.hp)+' / '+Math.ceil(u.max)+'　攻击 '+Math.round(u.atk)+'　射程 '+u.range+' 格</p>'+(u.h?'<p>'+hs(u.h)+'</p><p>'+talents[idOf(u.h)]+'</p>'+u.h.bs.map(skillTag).join(""):'<p>当前目标　'+(u.target?.name||"等待接敌")+'</p>'));modal.classList.add("battle-person");modal.addEventListener("close",()=>{w.paused=paused},{once:true})};
 let prev=performance.now();function frame(t){if(w!==world)return;refreshBook(t);let d=Math.min(.15,(t-prev)/1000);prev=t;if(!w.paused){w.acc+=d*w.speed;while(w.acc>=.05){w.acc-=.05;let r=step(w,.05);if(r){let last=t;function finishPose(now){if(world!==w)return;w.t+=Math.min(.08,(now-last)/1000);last=now;arena.paint(0);if(now-t<550){requestAnimationFrame(finishPose);return}arena.dispose();world=null;finishBattle(r)}requestAnimationFrame(finishPose);return}}}arena.paint(w.paused?0:d);if(w.focus){let u=w.focus;document.querySelector("#inspection").textContent=u.name+"　生命 "+Math.ceil(u.hp)+"/"+Math.ceil(u.max)+"　目标 "+(u.target?.name||"等待接敌")+(u.h?"　"+u.h.bs.map(b=>books[b.id]+"："+skillDescription(b)).join("　"):"")}raf=requestAnimationFrame(frame)}raf=requestAnimationFrame(frame)}

const talents=["桶盾：首次受击时减伤","壁垒：每三次受击获得护盾","黑棘：格挡时反伤","誓约：开战保护身后队友","追羽：连续射击同一目标增伤","霜羽：每三箭减速","夜潮：攻击受伤目标更强","月冕：首箭造成双倍伤害","火种：每第三击强化","雾衣：开战获得护盾","星纹：每三击治疗自身","雷印：每四击落雷","提灯：首次治疗量提高","银铃：治疗附带护盾","烛海：治疗队友时自疗","晨星：治疗使目标下次攻击增强"];
function innateAttack(a,b){if(!a.h)return 1;switch(idOf(a.h)){case 4:return a.streak>1?1.15:1;case 5:if(a.swings%3===0)b.slow=world.t+2;break;case 6:return b.hp<b.max*.65?1.35:1;case 7:return a.swings===1?2:1;case 10:if(a.swings%3===0)heal(a,a,a.atk*.4);break;case 11:return a.swings%4===0?1.8:1}return 1}




function passFlag(a,w){
 const next=w.allies.filter(u=>u!==a&&u.hp>0).sort((u,v)=>dist(a,u)-dist(a,v)||u.h.pos-v.h.pos)[0];
 a.flagHits=0;if(next){a.flag=false;next.flag=true;next.flagHits=0}
}
function onAttackContact(a,b,others,w){
 if(a.flag){a.flagHits=(a.flagHits||0)+1;if(a.flagHits>=2)passFlag(a,w)}
 if(a.h?.c===1&&w.syn[1]>=4&&!b.marks.includes(idOf(a.h))){b.marks.push(idOf(a.h));if(b.marks.length===4)b.armor-=5}
 const rank=mastery(a.h);
 if(rank>=2){
  a.masteryHits=(a.masteryHits||0)+1;
  const third=a.masteryHits%3===0,route=a.h.c*2+a.h.path;
  const nearby=()=>others.find(u=>u!==b&&u.hp>0&&dist(u,b)<=1.5);
  if(route===1){b.fracture=w.t+3;const other=rank>=3&&third&&nearby();if(other)hit(a,other,.7*a.atk)}
  if(route===2&&third&&b.hp>0)launchShot(a,b,a.atk*(rank>=3&&b.hp<b.max*.5?.9:.45),"#ffe09c",0);
  if(route===3&&rank>=3&&third){const other=others.find(u=>u!==b&&u.hp>0&&withinReach(a,u));if(other)launchShot(a,other,.6*a.atk,"#93efd9",2)}
  if(route===4)later(1,()=>{if(b.hp>0)hit(a,b,.25*a.atk,"#ff9463",true,false,4);const other=rank>=3&&nearby();if(other)hit(a,other,.4*a.atk,"#ff9463",true,false,4)});
  if(route===5){b.slow=w.t+2;if(rank>=3&&third)b.rooted=w.t+1}
 }
 attackSkills(a,b,others,w)
 
}

