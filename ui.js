"use strict";
const $=q=>document.querySelector(q),modal=$("#modal"),page=$("#page");
const art=(n,i=0,cols=4,rows=4)=>cols===1?`<span class="art" style="background:url('assets/${n}.webp') center/contain no-repeat"></span>`:cols===8?`<span class="art" style="background:url('assets/portraits/${n}-${i}.webp') center 20%/cover no-repeat"></span>`:`<span class="art" style="background-image:url('assets/${n}.webp');background-size:${cols*100}% ${rows*100}%;background-position:${i%cols*100/(cols-1)}% ${Math.floor(i/cols)*100/(rows-1)}%"></span>`;
const btn=(label,fn,cl="")=>`<button class="${cl}" onclick="${fn}">${label}</button>`;
const card=(img,title,desc,fn)=>`<button class="card" onclick="${fn}">${img}<b>${title}</b><small>${desc}</small></button>`;
const cards=a=>'<div class="cards">'+a.join("")+'</div>',who=id=>s.heroes.find(h=>h.uid===id),hn=h=>names[idOf(h)];
const skillTag=b=>`<span style="color:${colors[quality[b.id]]}">${books[b.id]} · ${b.l}级</span><small class="skill-desc">${skillDescription(b)}</small>`;
const hs=h=>rarity[h.r]+" · "+roles[h.c]+" · Lv."+level(h)+(h.path!==null?" · "+paths[h.c][h.path]+" "+tier(h)+"转":"");
const roleOption=(role,r,fn)=>btn('<b>'+role+'</b><small>'+rarity[r]+'</small>',fn,'role-option');
const roleList=options=>'<div class="role-list">'+options.join("")+'</div>';

const hexIcon=i=>art("hex-"+Math.floor(i/20),i%20,4,5);
let selected=null,spinTimer=null,feedback="";
function msg(t){tavernAudio.play("warn");$("#toast").textContent=t;$("#toast").classList.add("on");clearTimeout(msg.timer);msg.timer=setTimeout(()=>$("#toast").classList.remove("on"),2100)}
modal.addEventListener("click",e=>{
 if(!e.target.isConnected)return;
 if(!modal.classList.contains("hero-open")&&!modal.classList.contains("battle-person"))return;
 const surfaces=modal.classList.contains("hero-open")?page.querySelectorAll(".hero-rail,.hero-imprint"):[page];
 const inside=Array.from(surfaces).some(el=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom});
 if(e.detail&& !inside)closePage()
});
let backPanel=null;
function closePage(){backPanel=null;modal.close()}function pop(title,body,closable=true){backPanel=null;modal.dataset.closable=String(closable);modal.classList.remove('hero-open','battle-person');page.style.setProperty('--frame',stationFrame(title));page.innerHTML='<div class="head"><h2>'+title+'</h2>'+(closable?btn("返回","backPanel?backPanel():closePage()"):"")+'</div>'+body;if(!modal.open)modal.showModal();modal.oncancel=e=>{if(!closable)e.preventDefault()}}
function update(){save();draw()}function done(){closePage();update()}
function wallet(){return [[4,s.gold,"金币"],[5,s.ticket,"酒馆券"],[6,s.bell,"摇铃券"]].map(([i,v,t])=>'<span class="currency" title="'+t+'">'+art("icons",i)+v+' <small>'+t+'</small></span>').join("")}
function reelSymbol(c){return (c===WILD?'<b class="wild-symbol" title="代替任意兵种">✦</b>':art("icons",c))}
function reels(g,anim=false,a=wins(g)){let hot=new Set(a.flatMap(i=>lines[i]));return g.map((c,i)=>'<div class="reel '+(hot.has(i)?"hit":"")+'" title="'+(roles[c]||'万能牌')+'"><span class="'+(anim?"slip":"")+'" style="display:contents">'+reelSymbol(c)+'</span></div>').join("")+'<svg viewBox="0 0 300 300" preserveAspectRatio="none">'+a.map(i=>{let [p,,q]=lines[i];return '<line x1="'+(p%3*100+50)+'" y1="'+(Math.floor(p/3)*100+50)+'" x2="'+(q%3*100+50)+'" y2="'+(Math.floor(q/3)*100+50)+'" stroke="#e8c178" stroke-opacity=".65" stroke-width="2"/>'}).join("")+'</svg>'}
function benchCard(h){
 const form=formKey(h),src=form?'assets/forms/'+form+'-card.webp':'assets/motion/'+idOf(h)+'.webp';
 const bg=form?'center/cover':'0 0/400% 400%';
 return '<span class="bench-face" style="background-image:url('+src+');background-position:'+bg.split('/')[0]+';background-size:'+bg.split('/')[1]+'"></span><span class="bench-caption"><b>'+hn(h)+'</b><small>'+rarity[h.r]+' · '+(h.path!=null?paths[h.c][h.path]+' '+tier(h)+'转':roles[h.c])+'</small></span>';
}
function spot(pos){let h=s.heroes.find(x=>x.pos===pos);return btn(h?(pos>=15?benchCard(h):art(...portrait(h))+'<label>'+hn(h)+'</label>'):pos<15?'<span class="empty">＋</span>':'空席','cellClick('+pos+')','cell '+(selected&&h?.uid===selected?'sel':''))}
function draw(){bindDevourDrag.cancel?.();let start=s.phase==="start";$("#wallet").innerHTML=wallet()+tavernAudio.button();$("#banner").innerHTML='<span class="k">THE STORMBOUND CHRONICLES</span><h2>'+(start?"雨夜 · 酒馆初会":"第 "+String(s.wave).padStart(2,"0")+" 波　"+(s.wave%5?"地窖来客":"首领之夜"))+'</h2><small>'+(start?"挑选同行者，开启这次远征。":"玩家等级 "+s.level+"　·　经验 "+s.xp+"　·　最高通关 "+profile.best+" 波")+'</small>';
 let counts=seq(4).map(c=>new Set(active().filter(h=>h.c===c).map(idOf)).size);
 $("#game").innerHTML='<div class="columns"><section class="panel"><div class="head"><h2>命运摇奖机</h2>'+btn("招募概率","prob()","mini")+'</div><div class="reels" id="reels">'+reels(s.grid)+'</div><p class="hint">保底油灯 '+(s.pity?"●":"○")+' '+(s.pity===2?"●":"○")+'　·　横、竖或斜向三个同兵种招募一人</p>'+btn("拉下摇杆　"+(s.free?"免费 ×"+s.free:"5 金币"),"spin()","gold wide")+'<p class="hint" id="reveal">'+(s.last?.length?"上盘招募　"+s.last.join("、"):"每盘转动全部九格")+'</p></section></div><nav>'+[["商店",12,"shop()"],["悬赏",15,"quest()"],["海克斯",6,"hexPage()"]].map(([n,i,f])=>btn(art("commands",({"商店":11,"悬赏":10,"海克斯":9})[n])+n,f)).join("")+'</nav><section class="panel head"><div><b>'+(s.q===null?"尚未接单":questNames[s.q])+'</b><p class="hint">'+(s.q===null?"从三张悬赏中挑选一张":questText[s.q]+"　·　"+rewards[s.q])+'　/　满分时限 '+limit()+' 秒</p></div>'+btn('敲钟开战　›'+(s.heroes.some(h=>h.pos===99)?"　临时区 "+s.heroes.filter(h=>h.pos===99).length+" 人":""),"begin()","gold")+'</section>';
 const rail=document.createElement("aside");rail.id="operations";const host=$("#game");rail.append(host.querySelector("nav"),host.querySelector(".columns"));host.prepend(rail);mountMap();rail.insertAdjacentHTML("beforeend",captainPanel());

}
function captainPortrait(id){return '<img class="captain-portrait" src="assets/captain-'+id+'.webp" alt="'+captains[id][0]+'">'}
function captainSelect(){
 pop("选择远征领队",'<div class="captain-choices">'+captains.map(([name,plus,minus,skill,effect],i)=>'<section>'+captainPortrait(i)+'<h3>'+name+'</h3><p>'+plus+'<br>'+minus+'</p><p>'+skill+' · '+effect+'</p>'+btn("选择"+name,"setCaptain("+i+")")+'</section>').join("")+'</div>',false);
}
function setCaptain(i){if(s.captain!=null||!captains[i])return;s.captain=i;tavernAudio.play("recruit");done();if(s.phase==="prep")prepOffer()}
function honorPage(index=profile.honors.at(-1)??0){
 const chapters=["雨夜的第一封家书","钟楼下的酒窖","通往下城的灯"];
 const stories=["点名时，每个名字都有人应。领队把第一封报平安的信挂在酒馆门外。","独眼酿酒师倒下后，失踪的送货人从空桶里爬了出来。他指向更深处的旧水道。","第十道闸门开启，避难的人们终于望见了下城的灯。"];
 const unlocked=profile.honors.includes(index),[name,goal,reward]=honors[index];
 const nodes=honors.map(([label],i)=>'<button aria-pressed="'+(i===index)+'" class="'+(profile.honors.includes(i)?'known':'')+'" onclick="honorPage('+i+')"><i></i>'+label+'</button>').join("");
 pop("远征纪事",'<nav class="epoch-track">'+nodes+'</nav><section class="epoch-fragment"><small>'+chapters[index]+' · '+(unlocked?'已见证':'尚待见证')+'</small><h3>'+name+'</h3><p>'+(unlocked?stories[index]:goal)+'</p><small>'+reward+'</small></section>');

}
function captainPanel(){
 if(s.captain==null)return btn("选择领队","captainSelect()");
 const [name,plus,minus,skill,effect]=captains[s.captain];
 return '<section class="captain-panel">'+captainPortrait(s.captain)+'<div><b>'+name+'</b><small>'+plus+' · '+minus+'</small><small>'+effect+'</small><b>'+orderStatus()+'</b>'+btn(skill,"captainOrder()")+' '+btn("成就","honorPage()")+'</div></section>';
}
function captainOrder(){
 if(s.phase!=="prep"||s.captain==null||s.pendingRoll)return;
 const merchant=s.captain===1;
 if(merchant&&s.wager!=null)return msg("已押"+roles[s.wager]+"，摇一次普通盘即可开奖");
 const options=merchant?roles.map((r,i)=>btn("押"+r,"pickOrder("+i+")")):active().map(h=>btn(hn(h)+" · "+roles[h.c],"pickOrder("+h.uid+")"));
 pop(captains[s.captain][3],'<p>'+captains[s.captain][4]+'</p>'+options.join(" "));
}
function pickOrder(value){
 if(s.phase!=="prep"||s.pendingRoll)return;
 if(s.captain===1){
  if(s.wager!=null||!roles[value])return;
  if(s.gold<2)return msg("开盘需要 2 金币");
  tavernAudio.play("coin");s.gold-=2;s.wager=value;s.wagerNote="";
 }else{
  if(!active().some(h=>h.uid===value))return;
  tavernAudio.play("skill");s.chosenBearer=value;
 }
 done();
}
function orderStatus(){
 if(s.captain===1)return s.wager!=null?"已押："+roles[s.wager]:s.wagerNote||"尚未开盘";
 const h=active().find(h=>h.uid===s.chosenBearer)||active()[0];
 return h?(s.captain===0?"开场持旗：":"护灯人：")+hn(h):"等待上阵";
}
function prepOffer(){
 if(s.openingGift&&s.wave===1){pop("启程赠抽",'<p>免费招募一名英雄，稀有度按当前玩家等级抽取。</p>'+btn("免费抽一次","claimOpening()","gold"),false);return}
 if(s.thirdOffer){pop("第三波 · 免费海克斯",cards(s.thirdOffer.map(i=>card(hexIcon(i),hexx[i],hexInfo[i],"gainHex("+i+")"))),false);return}
 if(s.q===null)quest();
}
function claimOpening(){if(spinTimer)return;const result=openingRoll();if(result)animateRoll(result)}
function prob(){pop("招募铭牌",'<p>玩家等级 '+s.level+'　·　每条线独立抽取</p>'+odds().map((n,i)=>'<p>'+rarity[i]+'　'+n.toFixed(1)+'%</p>').join("")+'<p>普通盘连续两盘落空，第三盘保底。特别招募独立保底。所有招募共用当前玩家等级的稀有度概率。</p>')}
function quest(){if(s.q!==null){pop("悬赏板",'<p>'+questNames[s.q]+" · "+questText[s.q]+'</p><p>交单奖励　'+rewards[s.q]+'</p>'+btn("换单 · 1 酒馆券","changeQuest()"));return}pop("挑选一张悬赏",cards(s.choices.map((q,i)=>card(art("quest-emblems",q,4,5),["稳妥","挑战","冒险"][i]+" · "+questNames[q],questText[q]+"<br>报酬　"+rewards[q],"takeQuest("+q+")"))))}
function changeQuest(){
 if(s.ticket<1)return msg("需要 1 张酒馆券");
 const old=s.q;
 if(!s.exchangeOffers||s.exchangeOffers.from!==old){
  quests();s.exchangeOffers={from:old,ids:s.choices.filter(q=>q!==old)};save();
 }
 const describe=q=>questNames[q]+" · "+questText[q]+"<br>奖励："+rewards[q];
 pop("更换悬赏 · 1 酒馆券",s.exchangeOffers.ids.map(q=>btn(compareEffects(describe(old),describe(q)),"exchangeQuest("+q+")")).join("")+btn("保留当前悬赏","quest()"));
}
function exchangeQuest(q){
 if(s.ticket<1||s.exchangeOffers?.from!==s.q||!s.exchangeOffers.ids.includes(q))return;
 s.ticket--;delete s.exchangeOffers;takeQuest(q);
}
function takeQuest(q){tavernAudio.play("quest");s.questBench=s.heroes.filter(h=>[15,16].includes(h.pos)).map(h=>h.uid);s.q=q;done()}
function spin(){if(spinTimer)return endSpin();const result=roll();if(!result)return msg("每盘需要 5 金币");animateRoll(result)}
function endSpin(){
 if(!spinTimer)return;
 if(spinTimer.revealing)return;
 const result=settleRoll(),token={revealing:true};spinTimer=token;draw();
 const board=$("#reels"),hint=$("#reveal"),won=wins(result.grid);
 let index=0;
 function next(){
  if(spinTimer!==token)return;
  if(index===won.length){spinTimer=null;draw();finishRecruitment(result);return}
  const h=result.recruited[index],line=won[index];index++;
  board.dataset.payout=String(index);
  board.style.setProperty("--line-glow",(3+index*1.5)+"px");
  board.innerHTML=reels(result.grid,false,[line]);
  hint.textContent="连线 "+index+" / "+won.length+"　·　"+rarity[h.r]+" "+names[idOf(h)]+" · Lv."+level(h);
  tavernAudio.play("recruit",[0,2,4,5,7,9,11,12][index-1]);
  setTimeout(next,720);
 }
 next();
}
function finishRecruitment(result){
 if(result.source==="reward")advance();
 if(result.source==="opening")pop("启程招募结果","<p>"+rarity[result.recruited[0].r]+" · "+s.last[0]+"</p>"+btn("继续备战","closePage();prepOffer()"),false);
 if(result.source==="writ")pop("精锐招募令",'<p>'+s.last.join("、")+'</p>'+btn("收下英雄","closePage();prepOffer()"),false);
}
function animateRoll(result){
 closePage();draw();tavernAudio.play("lever");
 const board=$("#reels"),token={};spinTimer=token;
 $("#reveal").textContent="转轮滚动中 · 点盘面跳过";
 board.onclick=endSpin;
 board.innerHTML=s.grid.map(()=>'<div class="reel spin-cell"><div class="spin-track"></div></div>').join("");
 // Each column shares one sequence, viewed through three adjacent windows.
 const tracks=[...board.querySelectorAll(".spin-track")];
 const animations=[];
 for(let col=0;col<3;col++){
  const symbols=[...seq(3).map(row=>s.grid[row*3+col]),...seq(8+col*3).map(()=>pick(seq(4))),...seq(3).map(row=>result.grid[row*3+col])];
  for(let row=0;row<3;row++){
   const track=tracks[row*3+col],steps=symbols.length-3;
   track.innerHTML=symbols.slice(row,row+steps+1).map(c=>'<div class="spin-face">'+reelSymbol(c)+'</div>').join("");
   const anim=track.animate([{transform:"translateY(0)"},{transform:"translateY(-"+steps*100+"%)"}],{duration:1500+col*350,easing:"cubic-bezier(.22,.6,.32,1)",fill:"forwards"});
   animations.push(anim.finished);
   if(row===0)anim.onfinish=()=>{if(spinTimer===token)tavernAudio.play("stop")};
  }
 }
 Promise.all(animations).then(()=>{if(spinTimer===token)endSpin()}).catch(()=>{});
}
function intel(){let fs=foes(),grid=seq(30).map(i=>{let y=Math.floor(i/3),x=i%3,f=fs.find(e=>e.x===x&&e.y===y),h=active().find(h=>h.pos===i-15);return '<div class="cell" style="text-align:center;height:46px">'+(f?(f.shooter?art("forms/crossbow-2",0,1,1):art("enemy",f.icon)):h?art(...portrait(h)):"")+'</div>'}).join("");pop("敌情与站位",'<p>'+ (s.wave%5?"地窖弩手优先瞄准暴露的后排；让前排挡住射线可截住弩箭。":"酒桶锁定人数最多的一排，并列时优先前排。")+'</p><div class="grid3" style="grid-template-columns:repeat(3,1fr)">'+grid+'</div>')}
function cellClick(p){let h=s.heroes.find(x=>x.pos===p);if(selected){let a=who(selected);if(!a){selected=null;return draw()}if(p<15&&a.pos>=15&&!h&&active().length>=6)return msg("上阵已满，请选择一名英雄交换");if(h)h.pos=a.pos;a.pos=p;tavernAudio.play("place");selected=null;update();return}if(h)heroPage(h.uid);else msg("先点英雄，选择调整位置")}
function heroPage(id, slot = -1) {
 const h = who(id);
 if (!h) return;
 const b = h.bs[slot];
 const rows = h.bs.map((book, i) => btn(art("books", book.id) + books[book.id] + " · " + book.l + "级",
   "heroPage("+id+","+ (i === slot ? -1 : i) +")", i === slot ? "hero-skill sel" : "hero-skill")).join("");
 const sidebar = '<section class="hero-rail"><header><b>'+hn(h)+'</b>'+btn("关闭","closePage()")+'</header>'+
   '<strong>Lv. '+level(h)+'</strong> <span style="color:'+colors[h.r]+'">'+rarity[h.r]+'</span><label class="hero-xp">经验 <progress max="2" value="'+h.xp%2+'"></progress> '+h.xp%2+'/2</label>'+
   rows+'<details><summary>角色特性</summary><small>'+hs(h)+' · '+talents[idOf(h)]+'</small>'+(h.path!==null?pathDetails(h,h.path):'')+'</details></section>';
 let popup = "";
 if(b)popup='<aside class="hero-imprint"><small>绑定技能</small><b>'+books[b.id]+' · '+b.l+'级</b><p>'+skillDescription(b)+'</p>'+btn("收起","heroPage("+id+")")+'</aside>';
 pop(hn(h), "");
 modal.classList.add("hero-open");if(slot>=0)backPanel=()=>heroPage(id);
 page.innerHTML = sidebar + popup;
}
function moveHero(id){s.dragMode="move";selected=id;done();msg("点击棋桌或候补席上的目标位置")}

function pathDetails(h,p){
 const t=tier(h);
 const types=[["防御 · 分摊","突击 · 群伤"],["输出 · 集火","输出 · 速射"],["爆发 · 周期强化","控制 · 减速"],["辅助 · 护盾","辅助 · 强化治疗"]];
 const passives=[
  ["同列后方友方受击时，为其分担 25% 的本次伤害。","每战首次接近密集敌群时，对目标周围 1 格造成 100% 攻击伤害，主目标受到的伤害提高 25%，持续 3 秒。"],
  ["连续普攻同一目标，从第 2 击起，本次普攻伤害额外提高 "+15*t+"%。","每次普通攻击出手后，下次普攻等待时间缩短 "+Number((.07*t).toFixed(2))+" 秒。"],
  ["每第 3 次普攻，本次伤害额外提高 "+20*t+"%。","普攻出手时让目标的攻击间隔延长 50%，持续 "+Number((1+.2*t).toFixed(1))+" 秒。"],
  ["周期治疗触发时，为所有受伤队友提供至少 "+2*t+" 点护盾。","周期治疗每个目标额外回复相当于攻击力 "+15*t+"% 的生命，享受治疗加成。"]
 ];
 return '<small>'+types[h.c][p]+'</small><p>普攻伤害 +'+(3.5*t*(p+1))+'%</p><p><b>转职被动</b>　'+passives[h.c][p]+'</p>'+masteryText[h.c*2+p].map((text,i)=>'<p><b>'+ (i+2)+' 转 · '+(t>=i+2?'生效':'自动解锁')+'</b>　'+text+'</p>').join('');
}
function compareEffects(before,after){
 return '<span class="effect-pair"><span><small>替换前</small>'+before+'</span><span><small>替换后</small>'+after+'</span></span>';
}
function gearChange(old,id){
 return compareEffects(gears[old.id]+' · '+gearInfo[old.id]+'（返还 '+Math.floor(old.price/2)+' 券）',gears[id]+' · '+gearInfo[id]);
}
function hexChange(old,id){
 return compareEffects(old==null?'空位':hexx[old]+' · '+hexInfo[old],id==null?'空位':hexx[id]+' · '+hexInfo[id]);
}
function promotionRoster(){
 pop("可转职英雄",s.heroes.filter(h=>tier(h)&&h.path===null).map(h=>btn(hn(h)+" · Lv."+level(h),"promote("+h.uid+")")).join(""));
}
function promote(id){
 const h=who(id);
 const options=paths[h.c].map((name,p)=>'<section><small>转职后</small>'+art(...portrait({...h,path:p}))+'<h3>'+name+'</h3>'+pathDetails(h,p)+btn("查看"+name,"previewPath("+id+","+p+")")+'</section>');
 pop("选择转职方向",'<p>'+hn(h)+' · '+rarity[h.r]+' · '+tier(h)+' 转</p><p><b>转职前</b>　普攻转职加成 0% · 保留固有被动</b>　'+talents[idOf(h)]+'</p><div class="promotion-options">'+options.join("")+'</div>');
 backPanel=promotionRoster;
}

function previewPath(id,p){
 const h=who(id);if(!h||h.path!=null||!tier(h)||!paths[h.c][p])return;
 pop("确认转职",'<h3>'+hn(h)+' → '+paths[h.c][p]+'</h3>'+pathDetails(h,p)+btn("确认转职","choosePath("+id+","+p+")","gold"));
 backPanel=()=>promote(id);
}
function choosePath(id,p){const h=who(id);if(s.phase!=="prep"||!h||h.path!=null||!tier(h)||!paths[h.c][p])return;tavernAudio.play("recruit");who(id).path=p;update();heroPage(id)}
const gearInfo=["前排护甲 +2","弓手普攻间隔缩短8%","全队主动治疗 +15%","每排1/2/3人获得12/6/0开场护盾","队友首次跌至半血，获得15%最大生命护盾4秒","集火命中3次，降甲2点5秒","首次接敌前移动加快","首次侧击，全队下次普攻增强"];
const gearArtCells=[6,7,8,9,10,11,12,13,14,15,16,17,22,23,24,30];
function gearIcon(id){return id<4?art("items",id):hexIcon(gearArtCells[id-4])}
function shop(){dockShop("酒馆柜台",'<p>酒馆券 '+s.ticket+'　·　每三波换货　·　免费预留一件</p>'+cards(s.stock.map((o,i)=>o?'<div class="card">'+(o.kind==="gear"?gearIcon(o.id):art("books",o.id))+'<b>'+(o.kind==="gear"?gears[o.id]:books[o.id])+'</b><small>'+(o.kind==="gear"?gearInfo[o.id]:skillTag({id:o.id,l:1}))+'</small>'+btn("买入 · "+o.price+" 券","buy("+i+")")+btn(s.held===i?"取消预留":"预留","reserve("+i+")")+'</div>':'<div class="card muted">已售出</div>'))+'<p>'+btn("敲铃换货 · 1 摇铃券","refreshShop()")+'</p><h3>共用装备架　'+s.equipment.length+'/4</h3>'+s.equipment.map((e,i)=>btn(gears[e.id]+" · 卖回 "+Math.floor(e.price/2)+" 券","sell("+i+")")).join(" "))}
function reserve(i){s.held=s.held===i?-1:i;update();shop()}
function refreshShop(){if(!s.bell)return msg("击败首领可得摇铃券");s.bell--;tavernAudio.play("bell");restock();update();shop()}
function sell(i){tavernAudio.play("coin");s.ticket+=Math.floor(s.equipment.splice(i,1)[0].price/2);update();shop()}
function buy(i,k=-1){let o=s.stock[i];if(!o)return;if(o.kind==="gear"&&s.equipment.length===4&&k<0){pop("选择折价换下的装备",s.equipment.map((e,k)=>btn(gearChange(e,o.id),"buy("+i+","+k+")")).join(" "));return}let refund=k<0?0:Math.floor(s.equipment[k].price/2);if(s.ticket+refund<o.price)return msg("酒馆券不足");if(k>=0)s.equipment.splice(k,1);tavernAudio.play("coin");s.ticket+=refund-o.price;s.equipment.push(o);s.stock[i]=null;if(s.held===i)s.held=-1;update();shop()}
function hexPage(){pop("海克斯徽章架",'<p>本波已储存：'+roles.map((name,i)=>name+' ×'+s.resonance[i]).join('　')+'</p>'+'<p>共用 '+(s.hex.length+(s.spare!==null?1:0))+'/5 个名额 · 生效组件 '+s.hex.filter(i=>i<2).length+'/4</p>'+cards(s.hex.map((i,k)=>card(hexIcon(i),hexx[i],hexInfo[i],i<2?"previewSpare("+k+")":"msg(\'已生效\')")))+'<p>备用位　'+(s.spare===null?"空":hexx[s.spare])+'</p>'+(s.spare!==null?btn("装上备用组件","previewSpare(-1)"):""))}
function previewSpare(k){
 if(k<0&&s.hex.filter(i=>i<2).length>=4)return msg("点选已安装组件进行交换");
 pop("调整生效组件",hexChange(k<0?null:s.hex[k],s.spare)+btn("确认调整","swapSpare("+k+")")+btn("返回徽章架","hexPage()"));
 backPanel=hexPage;
}
function swapSpare(k){if(k<0){if(s.hex.filter(i=>i<2).length>=4)return msg("点选已安装组件进行交换");s.hex.push(s.spare);s.spare=null}else{let old=s.hex[k];if(s.spare===null)s.hex.splice(k,1);else s.hex[k]=s.spare;s.spare=old}tavernAudio.play("gear");update();hexPage()}
function begin(){if(spinTimer)return endSpin();if(s.q===null)return quest();if(!active().length)return msg("至少派一名英雄上阵");let n=s.heroes.filter(h=>h.pos===99).length;if(n){pop("临时区还有 "+n+" 名人选",'<p>敲钟后，这些临时英雄及其技能将离开。</p>'+btn("返回布阵","closePage()")+" "+btn("确认敲钟","goFight()","gold"));return}goFight()}
function goFight(){tavernAudio.play(s.wave%5?"bell":"boss");selected=null;s.heroes=s.heroes.filter(h=>h.pos!==99);launchBattle()}
function report(){tavernAudio.setTheme("folk_round");let r=s.report;pop(r.win?"战后账本 · 胜利":"远征结束",'<p>第 '+s.wave+' 波　·　'+r.time+' 秒　·　存活 '+r.alive+'/'+r.total+'</p>'+(r.win?'<h3>'+r.score+' / 12 分</h3><p>用时 '+r.timePts+'/4　存活 '+r.lifePts+'/4　悬赏 '+r.qPts+'/4</p><p>玩家经验 +'+(r.xpGain??r.score+1)+'　·　胜利 +1 酒馆券　·　'+r.reward+'</p>'+((r.unlocked||[]).map(i=>'<p>解锁成就：'+honors[i][0]+' · '+honors[i][2]+'</p>').join('')):"<p>最高通关 "+profile.best+" 波</p>")+r.stats.map(a=>'<details class="ledger"><summary>'+a.name+'</summary>伤害 '+Math.round(a.dmg)+'　承伤 '+Math.round(a.taken)+'　治疗 '+Math.round(a.heal)+'<p>'+Object.entries(a.skills).map(([id,n])=>books[id]+' ×'+n).join("　")+'</p></details>').join("")+btn(r.win?"领取奖励并继续":"重新开局",r.win?"advance()":"restart()","wide gold"),false)}
function restart(){selected=null;startFresh()}
function advance(){let p=s.pending[0];if(!p){nextWave();done();prepOffer();return}
 if(p.type==="special"){pop("特别招募",'<p>红蜡招募令 · 至少获得一条线，稀有度按当前玩家等级抽取。</p>'+btn("免费拉杆","specialReward()","gold"),false);return}
 if(p.type==="revealed"){pop("特别招募 · 开奖",'<div class="reels">'+reels(s.grid)+'</div><p>'+s.last.join("、")+'</p>'+btn("收下英雄","takeReward()","gold"),false);return}
 if(p.type==="boss"){pop("首领战利品",'<p>已获得 1 张摇铃券。选择一件装备，或从三枚海克斯中领取一枚。</p>'+cards([card(gearIcon(p.eq),gears[p.eq],gearInfo[p.eq],"bossGear()"),...p.ids.map(i=>card(hexIcon(i),hexx[i],hexInfo[i],"gainHex("+i+")"))]),false)}}

function specialReward(){animateRoll(roll("reward"))}
function takeReward(){if(s.thirdOffer){delete s.thirdOffer;update();closePage();prepOffer();return}s.pending.shift();save();advance()}
function bossGear(k=-1){if(k===-1&&s.equipment.length===4){pop("换下哪件装备？",s.equipment.map((e,i)=>btn(gearChange(e,s.pending[0].eq),"bossGear("+i+")")).join("")+btn("返回选择","advance()"),false);return}if(k>=0)s.ticket+=Math.floor(s.equipment.splice(k,1)[0].price/2);tavernAudio.play("recruit");s.equipment.push({id:s.pending[0].eq,price:prices[s.pending[0].eq]});takeReward()}
function gainHex(i,k=-2){if(i>=2&&s.hex.includes(i)){msg("已持有该徽章");return s.thirdOffer?prepOffer():advance()}if(k===-2&&s.hex.length+(s.spare!==null)>=5){pop("徽章架已满 · 选择替换",s.hex.map((x,j)=>btn(hexChange(x,i),"gainHex("+i+","+j+")")).join("")+(s.spare!==null?btn("备用位"+hexChange(s.spare,i),"gainHex("+i+",-1)"):"")+btn("放弃新徽章","takeReward()"),false);return}tavernAudio.play("gear");if(k===-1)s.spare=null;if(k>=0)s.hex.splice(k,1);if(i<2&&s.hex.filter(x=>x<2).length>=4)s.spare=i;else s.hex.push(i);takeReward()}
showStartMenu();


function mountMap(){
 const host=$("#game");
 host.insertAdjacentHTML("afterbegin",'<section class="panel arena" id="mapPanel"><div class="head"><h2>第 '+s.wave+' 波 · 布阵</h2><div id="waveControls"></div></div><canvas id="field"></canvas><p class="hint" id="inspection"></p><div class="bench">'+[15,16].map(spot).join("")+'</div></section>');
 const panel=$("#mapPanel"),c=$("#field"),w=makeWorld();w.prep=true;mountBattleBook(panel,w,false);
 const bell=host.querySelector('button[onclick="begin()"]');if(bell)$("#waveControls").append(bell);
 const absorb=s.dragMode==="absorb";
 $("#waveControls").insertAdjacentHTML("afterbegin",'<button aria-label="切换拖动模式" aria-pressed="'+absorb+'" onclick="toggleDragMode()">拖动 · '+(absorb?"吸收":"调位")+'</button>');
 const eligible=s.heroes.filter(h=>tier(h)&&h.path===null);
 if(eligible.length)$("#waveControls").insertAdjacentHTML("beforeend",btn("转职","promotionRoster()"));
 const selectedHero=who(selected);$("#inspection").innerHTML=selectedHero?hn(selectedHero)+' · 点己方落脚圈换位　'+btn("英雄详情","heroPage("+selected+")"): absorb?"将材料英雄拖到接收英雄身上，预览吸收。":"拖到空位布阵，拖到队友身上交换位置。";
 const arena=createArena(c,w);function paint(){if(c.isConnected&&s.phase!=="battle")arena.paint(0)}
 mountMap.repaint=paint;paint();[...Object.values(battleSheets),...w.allies.concat(w.enemies).map(motionImage)].forEach(im=>{if(!im.complete)im.addEventListener("load",paint,{once:true})});
 if(mountMap.observer)mountMap.observer.disconnect();mountMap.observer=new ResizeObserver(paint);mountMap.observer.observe(c);
 bindDevourDrag(panel,c,arena);
 c.onclick=e=>{let p=arena.pickSlot(e),unit=arena.pickUnit(e);if(selected&&p!==null){cellClick(p);return}if(unit?.h){if(selected)cellClick(unit.h.pos);else heroPage(unit.h.uid)}else if(p!==null)cellClick(p)};
}


function toggleDragMode(){s.dragMode=s.dragMode==="absorb"?"move":"absorb";selected=null;update()}
function absorbPreview(material,receiver){
 const gain=material.r+1+Math.floor(material.xp*.75);
 const choices=[{label:"只获得经验",apply(){}}];
 for(const skill of material.bs){
  if(owners[skill.id]>=0&&owners[skill.id]!==receiver.c)continue;
  const same=receiver.bs.find(b=>b.id===skill.id);
  if(same){if(same.l<4)choices.push({skill:{...same,l:same.l+1},label:"升级"+books[skill.id]+"至 "+(same.l+1)+" 级",apply(){same.l++}});continue}
  const inherited={...skill},label="继承"+books[skill.id]+" "+skill.l+" 级";
  if(receiver.bs.length<receiver.r+1)choices.push({skill:inherited,label,apply(){receiver.bs.push(inherited)}});
  else receiver.bs.forEach((old,i)=>choices.push({skill:inherited,label:label+"，替换"+books[old.id],apply(){receiver.bs[i]=inherited}}));
 }
 const options=choices.map((choice,i)=>'<label class="devour-option"><input type="radio" name="absorbSkill" value="'+i+'" '+(i===0?'checked':'')+'>'+choice.label+(choice.skill?'<small>'+skillDescription(choice.skill)+'</small>':'')+'</label>').join("");
 pop("确认吸收",'<p>消耗 '+hn(material)+'，让 '+hn(receiver)+' 获得 '+gain+' 点培养经验。</p>'+options+'<p>未继承的技能随源英雄消失。</p><button id="confirm-absorb" class="gold">确认吸收</button>');
 $("#confirm-absorb").onclick=()=>{
  if(s.phase!=="prep"||who(material.uid)!==material||who(receiver.uid)!==receiver||material===receiver)return;
  choices[Number(page.querySelector('input[name="absorbSkill"]:checked').value)].apply();receiver.xp+=gain;s.heroes=s.heroes.filter(h=>h!==material);selected=null;done();
 };
}
function bindDevourDrag(panel,canvas,arena){
 const bench=[...panel.querySelectorAll(".bench button")];
 bench.forEach((el,i)=>{el.dataset.position=15+i});
 const overflow=s.heroes.filter(h=>h.pos===99);
 if(overflow.length)panel.insertAdjacentHTML("beforeend",'<div class="devour-reserves">临时区 '+overflow.map(h=>'<button onclick="heroPage('+h.uid+')" data-hero="'+h.uid+'">'+hn(h)+'</button>').join(" ")+'</div>');
 function at(e){
   const el=document.elementFromPoint(e.clientX,e.clientY);
   if(el===canvas){return arena.pickUnit(e)?.h??s.heroes.find(h=>h.pos===arena.pickSlot(e))}
   const button=el?.closest("[data-position],[data-hero]");
   if(button&&panel.contains(button))return button.dataset.hero?who(+button.dataset.hero):s.heroes.find(h=>h.pos===+button.dataset.position)
 }
 function dropAt(e){
   const el=document.elementFromPoint(e.clientX,e.clientY);
   if(el===canvas){
     const under=arena.pickUnit(e)?.h;
     if(under&&under!==drag.h)return {pos:under.pos,target:under};
     const foot={clientX:e.clientX,clientY:e.clientY+drag.footOffset};
     const pos=arena.pickSlot(e,.32)??arena.pickSlot(foot)??arena.pickSlot(e);
     return {pos,target:pos===null?null:s.heroes.find(h=>h.pos===pos)}
   }
   const seat=el?.closest("[data-position]");
   return {pos:seat&&panel.contains(seat)?Number(seat.dataset.position):null,target:at(e)}
 }
 let drag=null,ghost=null,suppress=false;
 function reset(){
   const hadGhost=!!ghost,source=drag?.source;
   ghost?.remove();ghost=null;drag=null;
   source?.classList.remove("lifted-source");
   window.removeEventListener("blur",reset);
   if(bindDevourDrag.cancel===reset)bindDevourDrag.cancel=null;
   if(hadGhost&&canvas.isConnected)arena.carry(null)
 }
 panel.addEventListener("pointerdown",e=>{
   if(s.phase!=="prep"||!e.isPrimary||e.button!==0)return;
   const h=at(e);if(h){bindDevourDrag.cancel?.();bindDevourDrag.cancel=reset;window.addEventListener("blur",reset);drag={h,id:e.pointerId,x:e.clientX,y:e.clientY,source:e.target.closest("button")};e.target.setPointerCapture(e.pointerId)}
 });
 panel.addEventListener("pointermove",e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
   if(!ghost){
    const h=drag.h,size=Math.max(48,Math.min(canvas.clientHeight*.255,canvas.clientWidth*.133)*(1+.06*(h.pos<15?h.pos%3:1)));
    drag.footOffset=size*.55;ghost=document.createElement("div");ghost.className="carried-hero";ghost.style.setProperty("--figure",size+"px");
    const figure=document.createElement("span");figure.className="carried-body";figure.style.backgroundImage="url('assets/motion/"+idOf(h)+".webp')";
    tavernAudio.play("lift");ghost.append(figure);document.body.append(ghost);arena.carry(h.uid);drag.source?.classList.add("lifted-source")
   }
   ghost.style.left=e.clientX+"px";ghost.style.top=e.clientY+"px";
   const dest=dropAt(e);ghost.classList.toggle("over-ally",!!dest.target&&dest.target!==drag.h);arena.preview(dest.pos)

 });
 panel.addEventListener("pointerup",e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!ghost){reset();return}
   suppress=true;setTimeout(()=>suppress=false,0);
   const hero=drag.h,{target,pos}=dropAt(e);
   reset();
   if(s.dragMode==="absorb"){if(target&&target!==hero)absorbPreview(hero,target);return}
   if(target&&target!==hero){if(target.pos===99){const old=hero.pos;hero.pos=99;target.pos=old;update()}else{selected=hero.uid;cellClick(target.pos)}}
   else if(!target&&pos!==null){selected=hero.uid;cellClick(pos);selected=null}

 });
 panel.addEventListener("pointercancel",reset);panel.addEventListener("lostpointercapture",reset);
 panel.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation()}},true)
}

function dockShop(title,body){
 closePage();const rail=$("#operations");if(!rail)return pop(title,body);
 rail.querySelector(".columns").hidden=true;
 let view=rail.querySelector("#shopView");if(!view){view=document.createElement("section");view.id="shopView";view.className="panel";rail.insertBefore(view,rail.querySelector(".columns"))}
 view.innerHTML='<div class="head"><h2>'+title+'</h2>'+btn("回摇奖机","returnToReels()")+'</div>'+body
}
function returnToReels(){const rail=$("#operations");rail.querySelector("#shopView")?.remove();rail.querySelector(".columns").hidden=false}



function musicCredits(){
 pop("音乐署名",'<p>Folk Round · Video Dungeon Crawl · Crossing the Chasm</p><p>Kevin MacLeod（incompetech.com） · CC BY 4.0</p><a href="assets/music/CREDITS.md" target="_blank">作品来源及许可详情</a>');
}
function showStartMenu(){tavernAudio.setTheme("folk_round");
 document.body.classList.add("title-screen");
 $("#game").innerHTML='<section class="title-menu"><small>THE ABYSS TAVERN</small><h2>深渊酒馆</h2>'+btn("新游戏","requestNewRun()","gold")+btn("远征成就","honorPage()")+'<button onclick="enterRun()" '+(s?'':'disabled')+'>继续游戏'+(s?' · 第 '+s.wave+' 波':'')+'</button>'+btn("退出游戏","exitGame()")+tavernAudio.button()+btn("音乐署名","musicCredits()")+'</section>'
}
function requestNewRun(){
 if(s){pop("开始新的远征？","<p>新游戏会替换当前远征。成就与最高通关记录保留。</p>"+btn("开始新游戏","startFresh()","gold"));return}startFresh()
}
function startFresh(){closePage();newRun();enterRun()}
window.addEventListener("keydown",event=>{
 if(event.key!=="Escape")return;
 event.preventDefault();event.stopImmediatePropagation();
 if(event.repeat)return;
 const dialog=document.querySelector("#menu-confirm");
 if(dialog.open){tavernAudio.play("back");dialog.close();return}
 if(modal.open&&modal.dataset.closable==="true"){tavernAudio.play("back");if(backPanel)backPanel();else closePage();return}
 if(document.body.classList.contains("title-screen"))return;
 if(!modal.open&&$("#shopView")){tavernAudio.play("back");returnToReels();return}
 if(!modal.open&&selected!=null){tavernAudio.play("back");selected=null;draw();return}
 const battle=world,wasPaused=battle?.paused;
 if(battle)battle.paused=true;
 dialog.addEventListener("close",()=>{
  if(dialog.returnValue==="menu")returnToMenu();
  else if(battle&&world===battle)battle.paused=wasPaused;
 },{once:true});
 dialog.returnValue="";dialog.showModal();
},true);
function returnToMenu(){spinTimer=null;cancelAnimationFrame(raf);world=null;selected=null;bindDevourDrag.cancel?.();closePage();save();showStartMenu()}
function enterRun(){document.body.classList.remove("title-screen");if(Number.isInteger(s.introStep)){openingScene();return}if(s.pendingRoll)return animateRoll(s.pendingRoll);draw();if(s.captain==null&&["start","prep"].includes(s.phase)){captainSelect();return}if(s.phase==="prep"&&(s.thirdOffer||s.openingGift)){prepOffer();return}if(s.phase==="battle")launchBattle();else if(s.phase==="report")report()}
function exitGame(){if(location.protocol==="file:"&&navigator.userAgent.includes("AbyssDesktop")){document.title="ABYSS_EXIT_REQUEST";return}window.close()}





function openingScene(){
 const lines=[
 ["门外的信使","掌柜，桥塌了。最后一车孩子还在河对岸。我们听见酒窖底下有人敲门，三短一长，是他们的求救号。"],
 ["酒馆掌柜","旧水道能通到对岸。我把酒窖钥匙给你。带人守住楼梯，我下去开闸。"],
 ["你","我来守。可店里只有我们几个人，援手从哪儿来？"],
 ["酒馆掌柜","看这台九格木轮。投五枚金币，拉下摇杆。三个相同兵种横、竖或斜着连成一线，就有一名同伴应召。"],
 ["门外的信使","我去敲钟。你先把人放好，楼梯口有五排，每排三处落脚点。最多六人一起守，盾兵往前，弓手留在后头。"],
 ["酒馆掌柜","布好阵，接一张悬赏，再敲钟迎敌。赢下第五波首领，我们就能进酒窖找人。"]];
 const i=s.introStep,[name,original]=lines[i];
 const line=i===3&&s.introReply===1?"好，你守第一班。先把这五枚金币投入木轮，拉下摇杆。横、竖或斜向连起三个相同兵种，就能叫来一名援手。":original;
 const actions=i===2?btn("我来守。援手从哪儿来？","replyIntro(0)")+" "+btn("把钥匙给我，我守第一班。","replyIntro(1)"):btn(i===lines.length-1?"选领队，去守楼梯":"继续对话","advanceIntro()","gold");
 let scene=$("#opening-film");
 if(!scene){
  $("#game").innerHTML='<section id="opening-film" aria-label="雨夜来信"><div class="film-tools">'+btn("跳过序章","advanceIntro(true)")+'</div><div class="film-caption" aria-live="polite"></div></section>';
  scene=$("#opening-film");
  scene.onclick=e=>{if(!e.target.closest("button")&&s.introStep!==2)advanceIntro()};
 }
 scene.querySelector(".film-caption").innerHTML='<b>'+name+'</b><p>'+(i===2?'（门外又传来三短一长的敲门声。）':line)+'</p><div class="film-actions">'+actions+'</div>';
 scene.querySelector(".film-actions button").focus({preventScroll:true});
}
function advanceIntro(skip=false){if(!Number.isInteger(s.introStep))return;if(skip||s.introStep===5){delete s.introStep;save();closePage();enterRun();return}s.introStep++;save();openingScene()}

function replyIntro(answer){if(s.introStep!==2)return;s.introReply=answer;advanceIntro()}
