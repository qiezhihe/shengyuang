"use strict";
const roles=["盾兵","弓手","法师","牧师"],rarity=["普通","稀有","史诗","传说"];
const names=["桶盾门卫","灰塔守望","黑棘侯爵","彩窗骑士","渡鸦猎手","霜羽游侠","夜潮弓手","月冕射手","余烬学徒","雾语术士","寒星织者","雷庭贤者","提灯侍者","银铃修士","烛海祭司","晨星圣使"];
const paths=[["塔盾卫士","破阵先锋"],["鹰眼猎师","风羽射手"],["灰烬术士","寒潮术士"],["守夜人","巡灯人"]];
const books=["追猎箭","穿透箭","分叉箭","盾击","余烬","冰环","急救","连锁雷","续灯","稳手","截击","破阵撞击","守命灯","蓄势","应变","再起"];
const owners=[1,1,1,0,2,2,3,2,3,-1,0,0,3,-1,-1,-1],quality=[0,1,2,0,0,1,1,2,0,0,1,2,2,2,1,3],colors=["#89ba89","#82b6dd","#d4b26c","#d88179"];
const branches=[["猎首","紧追"],["贯阵","破甲"],["散羽","归羽"],["震荡","架盾"],["灼心","飞火"],["深寒","余霜"],["抢救","包扎"],["引雷","孤雷"],["双芯","守灯"],["重击","抢拍"],["掩护","钉足"],["开路","重撞"],["长明","分灯"],["深蓄","先机"],["厚盾","反扑"],["站稳","反击"]];
const gears=["铁壁旗","鹰羽旗","守夜灯","橡桶护箍","救援旗","破甲钉","行军靴架","裂阵战鼓"],prices=[4,4,4,6,6,6,4,6];
const hexx=["单线齿轮","多线齿轮","酒馆金库","酒馆招待券","盾纹共鸣","鹰羽共鸣","星纹共鸣","灯纹共鸣","百搭刻印","交错回响"];
const hexInfo=["空盘时独立以30%概率补线","已有连线时独立以15%概率再补一条","利息上限增加2","每波免费摇奖一次","每条盾兵线使下场前排护盾+4","每条弓手线储存一支6伤害援护箭","每条法师线储存一次弱化魔弹","每条牧师线储存一次治疗护盾","每盘有12%机会生成一张万能牌，可替代任意兵种","两条中奖线共用一格时，各为对应的已装备共鸣多充能一次"];
const questNames=["正面迎敌","留点家底","拉满两盘","守住后排","速战速决","全员凯旋","轮换上阵","强敌试锋"];
const questText=["至少一人与敌人同列获胜","保留5金币获胜","本波普通摇奖两次并获胜","至少一人从后排出战且后排全员存活","时限内获胜且至少75%英雄存活","全员存活击败下一位首领","接单时的候补上阵并存活获胜","击败首领且一名英雄的专属技能发动两次"];
const rewards=["1酒馆券","3金币","2酒馆券","1酒馆券＋3金币","1次特别招募","1次特别招募＋3金币","2酒馆券","1次特别招募＋2金币"];
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const pick=a=>a[Math.floor(Math.random()*a.length)],seq=n=>Array.from({length:n},(_,i)=>i),shuffle=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const count=(a,v)=>a.filter(x=>x===v).length;
const WILD=4;
function lineRole(g,line){
 const role=line.map(j=>g[j]).find(c=>c!==WILD);
 return role!==undefined&&line.every(j=>g[j]===WILD||g[j]===role)?role:-1
}
const wins=g=>lines.map((line,i)=>lineRole(g,line)>=0?i:-1).filter(i=>i>=0);

let profile=JSON.parse(runStorage.getItem("abyss.codex.v1")||'{"best":0,"seen":[],"barrel":false}'),s;
const captains=[
 ["烬锋团长","全队攻击 +15%","全队生命 −10%","传火战旗","点将持旗。持旗者普攻 +30%，命中两次后把旗传给最近队友；同距离按站位优先。"],
 ["雾港掌柜","每波收入 +3 金币","全队攻击 −8%","开盘做东","押 2 金币猜下一次普通摇奖的中心兵种。猜中返 7 金币和 1 券，万能牌也算中。"],
 ["青灯司祭","全队生命 +18%","每波收入 −2 金币","借命灯","指定护灯人。其他队友首次跌破半血时，护灯人献出当前生命的 15% 为其治疗，至少保留 1 生命。"]
];
const honors=[
 ["初露锋芒","无阵亡赢得一场战斗","行军物资：新远征开局 +3 金币"],
 ["破桶之夜","击败第 5 波首领","首领战利品：解锁橡桶护箍"],
 ["深渊远征者","通过第 10 波","秘银储备：新远征开局 +3 酒馆券"]
];
profile.honors??=[];
function unlockHonors(r){
 const passed=[r.alive===r.total,s.wave===5,s.wave===10];
 r.unlocked=passed.flatMap((ok,i)=>ok&&!profile.honors.includes(i)?[i]:[]);
 profile.honors.push(...r.unlocked);
}
function save(){runStorage.setItem("abyss.run.v1",JSON.stringify(s));runStorage.setItem("abyss.codex.v1",JSON.stringify(profile))}
function newRun(){s={formationCols:3,introStep:0,rules:2,resonance:[0,0,0,0],phase:"prep",wave:1,level:1,xp:0,gold:10,ticket:0,bell:0,free:0,pity:0,rolls:0,uid:0,heroes:[],hex:[],spare:null,equipment:[],stock:[],held:-1,grid:[0,1,2,3,2,0,1,3,1],q:null,choices:[],report:null,pending:[],start:[],events:[],rng:1};s.openingGift=true;s.captain=null;s.gold+=profile.honors.includes(0)?3:0;s.ticket+=profile.honors.includes(2)?3:0;restock();quests();save()}
function hero(c,r){let pool=seq(16).filter(i=>owners[i]===-1||owners[i]===c),bs=[];const slots=r===0?1:1+Number(Math.random()<.5);for(let j=0;j<slots;j++){let q=weighted([53,29,14,4].map((w,q)=>pool.some(i=>quality[i]===q)?w:0));let a=pool.filter(i=>quality[i]===q);let id=pick(a.length?a:pool);bs.push({id,l:1});pool=pool.filter(i=>i!==id)}return {uid:++s.uid,c,r,xp:0,path:null,pos:99,bs}}
function weighted(weights){let v=Math.random()*weights.reduce((a,b)=>a+b,0);return weights.findIndex(w=>(v-=w)<0)}
function odds(){let k=Math.min(12,s.level-1);const rare=20+.35*k,epic=7+1.6*k,legendary=.9+.67*k;return [100-rare-epic-legendary,rare,epic,legendary]}
const level=h=>1+Math.floor(h.xp/2),tier=h=>Math.min(4,Math.floor(level(h)/4)),idOf=h=>h.c*4+h.r,active=()=>s.heroes.filter(h=>h.pos<15),hexN=n=>count(s.hex,n);
const masteryText=[
 ["铁壁：开场获得最大生命 15% 护盾","壁垒阵：全队开场获得 8 点护盾"],
 ["破甲：普攻命中削减目标 2 点护甲，持续 3 秒","横扫：每第三击对附近另一敌人造成 70% 攻击伤害"],
 ["猎印：每第三次命中追加 45% 攻击的箭矢","贯星：追加箭对半血以下目标伤害翻倍"],
 ["疾羽：普攻间隔缩短 12%","双翼：每第三击向另一敌人分射 60% 攻击的箭矢"],
 ["余火：普攻命中一秒后灼烧目标，造成 25% 攻击伤害","爆燃：灼烧时溅射附近另一敌人，造成 40% 攻击伤害"],
 ["寒印：普攻使命中目标减速 2 秒","冰牢：每第三击定身目标 1 秒"],
 ["灯罩：有效治疗为目标附加 6 点护盾","长明：每次有效治疗令施法者获得 4 点护盾"],
 ["引星：对半血以下队友的治疗提高 25%","星渡：有效治疗时，另一名受伤队友回复 30% 攻击力的生命"]
];
function mastery(h){return h?.path!=null?tier(h):0}
function formKey(h){const t=tier(h);return h.path!=null && (t===2||t===3)?"rank"+t+"-"+(h.c*2+h.path):null}
function portrait(h){if(formKey(h))return ["forms/"+formKey(h),0,1,1];return tier(h)&&h.path!==null?[["shield","bow","mage","priest"][h.c],h.r*8+h.path*4+tier(h)-1,8,4]:["heroes",idOf(h),4,4]}
function place(h){let used=s.heroes.map(x=>x.pos);let p=(active().length<6?seq(15):[]).concat([15,16]).find(i=>!used.includes(i));h.pos=p??99;s.heroes.push(h)}
function forceLine(g){let fixed=new Set(wins(g).flatMap(i=>lines[i])),choices=[];for(let a of lines)for(let c=0;c<4;c++){if(lineRole(g,a)>=0||a.some(j=>fixed.has(j)&&g[j]!==WILD&&g[j]!==c))continue;choices.push({a,c,cost:a.filter(j=>g[j]!==WILD&&g[j]!==c).length})}if(!choices.length)return false;let cost=Math.min(...choices.map(x=>x.cost)),x=pick(choices.filter(y=>y.cost===cost));x.a.forEach(j=>{if(g[j]!==WILD)g[j]=x.c});return true}
function openingRoll(){
 if(s.pendingRoll)return s.pendingRoll;
 if(!s.openingGift||s.phase!=="prep"||s.wave!==1)return null;
 const role=pick(seq(4)),others=shuffle(seq(4).filter(c=>c!==role));
 const grid=[role,role,role,...others,others[1],others[2],others[0]];
 const recruit=hero(role,weighted(odds()));
 s.openingGift=false;
 s.pendingRoll={source:"opening",grid,recruited:[recruit],resonance:[0,0,0,0]};
 save();return s.pendingRoll;
}
function roll(source="normal"){if(s.pendingRoll)return s.pendingRoll;const special=source!=="normal";if(!special&&s.free===0&&s.gold<5)return null;if(!special){if(s.free)s.free--;else s.gold-=5;s.rolls++}let g=seq(9).map(()=>pick(seq(4)));if(hexN(8)&&Math.random()<.12)g[pick(seq(9))]=WILD;let events=[{g:g.slice(),t:"木轮停稳"}];function add(t){if(forceLine(g))events.push({g:g.slice(),t})}if(!wins(g).length){if(special||s.pity===2)add("保底连线");else for(let i=0;i<hexN(0)&&!wins(g).length;i++)if(Math.random()<.3)add("单线齿轮启动")}if(wins(g).length)for(let i=0;i<hexN(1);i++)if(Math.random()<.15)add("多线齿轮启动");let won=wins(g);if(!special)s.pity=won.length?0:Math.min(2,s.pity+1);let recruited=won.map(i=>hero(lineRole(g,lines[i]),weighted(odds())));const resonance=seq(4).map(()=>0);recruited.forEach((h,i)=>{if(hexN(4+h.c)){const crosses=won.some((j,k)=>k!==i&&lines[j].some(cell=>lines[won[i]].includes(cell)));resonance[h.c]+=1+(crosses&&hexN(9)?1:0)}});
 s.pendingRoll={source,grid:g,recruited,resonance};save();return s.pendingRoll}
function settleRoll(){
 const result=s.pendingRoll;if(!result)return;
 if(result.source==="normal"&&s.captain===1&&s.wager!=null){
  const won=result.grid[4]===s.wager||result.grid[4]===WILD;
  if(won){s.gold+=7;s.ticket++}
  s.wagerNote="押"+roles[s.wager]+" · "+(won?"命中，返 7 金币＋1 券":"落空，损失 2 金币");
  delete s.wager;
 }
 result.recruited.forEach(place);result.resonance.forEach((n,i)=>s.resonance[i]+=n);
 s.grid=result.grid;s.last=result.recruited.map(h=>names[idOf(h)]);
 if(result.source==="reward")s.pending[0].type="revealed";
 delete s.pendingRoll;save();return result
}

function offer(){const id=pick(seq(8).filter(i=>i!==3||profile.barrel));return {kind:"gear",id,price:prices[id]}}
function restock(){s.stock=seq(6).map(i=>i===s.held&&s.stock[i]?s.stock[i]:offer())}
function quests(){s.choices=[pick([0,1]),pick(s.heroes.some(h=>h.pos===15||h.pos===16)?[2,3,6]:[2,3]),pick(s.wave===1?[5]:[4,5,7])]}
function questPass(q,r){const rear=r.stats.filter(a=>a.pos>=12);return [active().some(h=>foes().some(f=>f.x===h.pos%3)),s.gold>=5,s.rolls>=2,rear.length>0&&rear.every(a=>a.survived),r.time<=limit()&&r.alive/r.total>=.75,r.alive===r.total,r.stats.some(a=>a.survived&&s.questBench?.includes(a.uid)),r.stats.some(a=>Object.entries(a.skills).some(([i,n])=>owners[i]>=0&&n>=2))][q]}
function limit(){return s.wave%5?15+Math.min(10,s.wave):30}
function foes(){let boss=s.wave%5===0,n=boss?1:Math.min(6,Math.ceil(s.wave/2));return seq(n).map((i)=>({x:(i+s.wave)%3,y:2-Math.floor(i/3),shooter:!boss&&s.wave>=3&&i%3===1,icon:boss?8+(Math.floor(s.wave/5)-1)%8:(s.wave+i-1)%8,boss}))}
function freshHex(){const pool=shuffle(seq(hexx.length).filter(i=>i<2||!s.hex.includes(i)));return pool.slice(0,3)}
function finishBattle(r){tavernAudio.play(r.win?"win":"loss");s.report=r;s.phase="report";let win=r.win;if(win){unlockHonors(r);let q=questPass(s.q,r),done=q&&((s.q!==5&&s.q!==7)||s.wave%5===0);r.timePts=Math.max(0,4-Math.ceil(Math.max(0,r.time-limit())/5));r.lifePts=Math.round(4*r.alive/r.total);r.qPts=q?4:0;r.score=r.timePts+r.lifePts+r.qPts;r.reward=done?rewards[s.q]:"悬赏保留";s.ticket++;r.xpGain=r.score+1;s.xp+=r.xpGain;
while(s.xp>=(s.level===1?11:14+s.level*3)||(s.level===1&&s.wave>=2)){s.xp=Math.max(0,s.xp-(s.level===1?11:14+s.level*3));s.level++}
if(done){let q=s.q;s.gold+=[0,3,0,3,0,3,0,2][q];s.ticket+=[1,0,2,1,0,0,2,0][q];s.q=null;if([4,5,7].includes(q))s.pending.push({type:"special"})}
if(s.wave%5===0){profile.barrel=true;s.bell++;s.pending.push({type:"boss",eq:pick(seq(gears.length)),ids:freshHex()})}profile.best=Math.max(profile.best,s.wave)}save();draw();report()}
function nextWave(){s.order=null;s.wave++;if(s.wave===3)s.thirdOffer=freshHex();s.resonance=[0,0,0,0];s.rolls=0;let interest=Math.min(5+2*hexN(2),Math.floor(s.gold/10));s.gold+=10+interest+(s.captain===1?3:s.captain===2?-2:0);s.income=interest;s.free=hexN(3);if((s.wave-1)%3===0)restock();if(s.q===null)quests();s.phase="prep";save()}
let saved=runStorage.getItem("abyss.run.v1");if(saved){s=JSON.parse(saved);if(s.phase==="start"){s.phase="prep";s.start=[];s.openingGift=true;save()}if("shelf" in s){delete s.shelf;s.stock=s.stock.map((item,i)=>{if(item?.kind!=="book")return item;if(s.held===i)s.held=-1;return offer()});save()}}


if(s&&s.rules!==2){
 runStorage.setItem("abyss.preExpansion.v1",saved);
 s.rules=2;s.resonance=[0,0,0,0];
 s.hex=s.hex.map(i=>i<4?i:4+(i%4)).filter((v,i,a)=>v<2||a.indexOf(v)===i);
 for(const h of [...s.heroes,...s.start]){for(const skill of h.bs){if(owners[skill.id]>=0&&owners[skill.id]!==h.c)skill.id=[9,14,13,15].find(i=>!h.bs.some(b=>b.id===i));if(skill.l===4)skill.branch??=0}}
 for(const gear of [...s.equipment,...s.stock.filter(Boolean)]){gear.id=gear.id%8;if(s.stock.includes(gear))gear.price=prices[gear.id]}
 if(s.q>=6)s.q=null;delete s.exchangeOffers;quests();for(const item of s.pending){if(item.type==="hex")item.ids=freshHex();if(item.type==="boss"){item.eq%=8;item.hex=pick(freshHex())}}
 save()
}


if(s){s.pending=s.pending.filter(p=>p.type!=="hex");for(const p of s.pending)if(p.type==="boss"&&!p.ids)p.ids=freshHex();save()}

if(s && !s.formationCols){
 const migrate=p=>p<9?Math.floor(p/3)*5+p%3+1:p===9||p===10?p+6:p;
 for(const h of [...s.heroes,...(s.report?.stats||[])])if(Number.isInteger(h.pos))h.pos=migrate(h.pos);
 s.formationCols=5;save();
}

if(s?.formationCols===5){
 for(const h of [...s.heroes,...(s.report?.stats||[])])if(h.pos>=0&&h.pos<15)h.pos=h.pos%5*3+Math.floor(h.pos/5);
 s.formationCols=3;save();
}
