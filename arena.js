"use strict";
const battleSheets={};
for(const key of ["fighters","monsters","strike-fx","hurt-fx"]){const im=new Image();im.src="assets/"+key+".webp";battleSheets[key]=im}
const motionImages=new Map();
function formImage(key){
 if(!motionImages.has(key)){const im=new Image();im.src="assets/forms/"+key+".webp";motionImages.set(key,im)}
 return motionImages.get(key);
}
function motionImage(u){
 if(u.shooter)return formImage("crossbow-0");
 if(u.h&&formKey(u.h))return formImage(formKey(u.h)+"-motion");
 const id=u.h?idOf(u.h):16+u.icon;
 if(!motionImages.has(id)){const im=new Image();im.src="assets/motion/"+id+".webp";motionImages.set(id,im)}
 return motionImages.get(id)
}
function actionFrame(u,t,attack,impact,moving){
 if(u.hp<=0)return t-u.fellAt<.2?14:15;
 const hit=t-impact,cast=t-(u.castAt??-10),guard=t-(u.guardAt??-10);
 if(hit<.28)return hit<.09?9:hit<.19?10:11;
 if(guard<.16)return 8;
 if(cast<.48)return cast<.16?12:13;
 const swing=t-attack;
 if(swing<.56)return 4+Math.min(3,Math.floor(swing/.14));
 if(moving)return 2+Math.floor(t*8)%2;
 return Math.floor(t*2)%2
}
// Pixel coordinates in a 96x96 reference cell: rest, attack 4–7, cast 12–13.
const weaponSockets=[
 [[58,56],[71,67],[84,40],[85,40],[75,67],[84,43],[84,43]],
 [[76,36],[77,42],[75,35],[72,29],[75,29],[76,31],[79,30]],
 [[65,53],[70,38],[44,10],[69,39],[66,40],[77,37],[81,36]],
 [[68,51],[75,35],[73,31],[75,27],[76,29],[56,30],[57,31]],
 [[70,21],[20,17],[51,7],[40,7],[79,32],[54,9],[80,35]],
 [[65,17],[78,22],[77,11],[25,14],[86,25],[58,35],[74,38]],
 [[62,33],[83,50],[73,11],[67,11],[87,28],[76,21],[84,34]],
 [[67,13],[25,21],[61,10],[70,9],[90,37],[62,12],[83,36]],
 [[65,65],[72,44],[65,30],[79,30],[78,56],[17,48],[69,27]],
 [[54,67],[73,46],[84,33],[81,35],[69,64],[70,40],[79,19]],
 [[65,56],[67,57],[69,25],[79,31],[75,65],[51,15],[72,16]],
 [[66,65],[75,22],[76,17],[80,28],[79,49],[59,39],[78,35]]
];
function weaponSocket(id,frame){
 const poses=weaponSockets[id-4];
 return poses?.[frame>=4 && frame<=7 ? frame-3 : frame===12 || frame===13 ? frame-7 : 0];
}
// Each projectile and its contact burst share a silhouette and palette.
const rangedMotifs=[
 ["feather","#bdccd8"],["ice","#9ee6ff"],["crescent","#9b9ae4"],["star","#ffd683"],
 ["ember","#ff975b"],["mist","#ceb5f1"],["crystal","#87dffa"],["bolt","#91afff"],
 ["lantern","#ffe49b"],["ring","#cbdeed"],["flame","#ffb76c"],["sun","#fff1ba"]
];
function drawMotif(ctx,shape){
 ctx.beginPath();
 switch(shape){
 case "feather":ctx.moveTo(-10,0);ctx.lineTo(5,0);ctx.lineTo(1,-2);ctx.moveTo(-5,0);ctx.lineTo(-9,-3);break;
 case "ice":case "crystal":
  ctx.moveTo(shape==="ice"?8:4,0);ctx.lineTo(-1,-4);ctx.lineTo(-7,0);ctx.lineTo(-1,4);ctx.closePath();break;
 case "crescent":ctx.arc(0,0,5,-1.35,1.35);ctx.quadraticCurveTo(1,0,1,-5);break;
 case "star":case "sun":
  for(let n=0;n<(shape==="sun"?16:8);n++){let angle=n*Math.PI/(shape==="sun"?8:4),r=n%2?2:6;ctx.lineTo(r*Math.cos(angle),r*Math.sin(angle))}ctx.closePath();break;
 case "ember":case "flame":ctx.moveTo(-9,-2);ctx.quadraticCurveTo(7,-6,5,1);ctx.quadraticCurveTo(3,7,-9,-2);if(shape==="flame"){ctx.moveTo(-5,1);ctx.lineTo(-9,4)}break;
 case "mist":ctx.moveTo(-10,1);ctx.bezierCurveTo(-4,-9,2,8,7,-2);break;
 case "bolt":ctx.moveTo(-10,2);ctx.lineTo(-2,-3);ctx.lineTo(-3,2);ctx.lineTo(7,-2);break;
 case "lantern":ctx.moveTo(-4,0);ctx.lineTo(0,-5);ctx.lineTo(4,0);ctx.lineTo(0,5);ctx.closePath();break;
 case "ring":ctx.ellipse(0,0,3,5,0,0,Math.PI*2);break;
 }
 ctx.stroke();
}
function drawSpellFlight(ctx,origin,tip,t,motif,priest,radius){
 const dx=tip.x-origin.x,dy=tip.y-origin.y,len=Math.hypot(dx,dy);
 ctx.save();ctx.translate(origin.x+dx*t,origin.y+dy*t);ctx.rotate(Math.atan2(dy,dx));
 const tail=Math.min(len*t,radius*(priest?7:5));
 const ribbon=ctx.createLinearGradient(-Math.max(1,tail),0,0,0);
 ribbon.addColorStop(0,"transparent");ribbon.addColorStop(.7,motif[1]);ribbon.addColorStop(1,"#ffffed");
 ctx.fillStyle=ribbon;ctx.beginPath();ctx.moveTo(-tail,0);ctx.quadraticCurveTo(-tail*.3,-radius*.9,0,-radius*.55);
 ctx.lineTo(0,radius*.55);ctx.quadraticCurveTo(-tail*.4,radius*.35,-tail,0);ctx.fill();
 ctx.shadowColor=motif[1];ctx.shadowBlur=radius;ctx.fillStyle=motif[1];ctx.beginPath();ctx.arc(0,0,radius*.7,0,Math.PI*2);ctx.fill();
 ctx.shadowBlur=0;ctx.fillStyle="#fff9e4";ctx.beginPath();ctx.arc(0,0,radius*.34,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=motif[1];ctx.lineWidth=1.6;ctx.scale(radius/6,radius/6);
 if(priest){ctx.beginPath();ctx.ellipse(0,0,4,8,0,0,Math.PI*2);ctx.stroke()}drawMotif(ctx,motif[0]);ctx.restore()
}
function drawContact(ctx,e,center,now,motif){
 const t=(now-e.start)/(e.end-e.start);
 if(t<0||t>=1)return;
 const healing=e.kind==="heal";
 ctx.save();ctx.translate(center.x,center.y);ctx.globalAlpha=1-t*t;
 ctx.strokeStyle=healing?"#a5f3c3":motif[1];ctx.lineWidth=1.6;
 if(healing){
  ctx.beginPath();ctx.ellipse(0,7-t*12,8+t*10,3+t*3,0,0,Math.PI*2);ctx.stroke();
  for(const dx of [-9,7]){const y=8-t*21+dx*.3;ctx.beginPath();ctx.moveTo(dx-3,y);ctx.lineTo(dx+3,y);ctx.moveTo(dx,y-3);ctx.lineTo(dx,y+3);ctx.stroke()}
 }
 ctx.strokeStyle=motif[1];
 for(let k=0;k<(healing?1:5);k++){
  ctx.save();
  if(healing)ctx.translate(0,-5-t*12);
  else{ctx.rotate(k*Math.PI*2/5);ctx.translate(3+10*t,0);ctx.scale(.55,.55)}
  drawMotif(ctx,motif[0]);ctx.restore();
 }
 ctx.restore();
}
const groundLines=[[0.9531,0.9531,0.9323,0.9323,0.9219,0.9219,0.8906,0.901,0.9167,0.9219,0.9219,0.9062,0.9167,0.8906,0.9115,0.8646],[0.9375,0.9375,0.9219,0.9219,0.9167,0.9167,0.8854,0.8594,0.9167,0.9167,0.9219,0.9219,0.9219,0.9167,0.8438,0.875],[0.9479,0.9479,0.9375,0.9375,0.9115,0.9115,0.8854,0.8906,0.9167,0.9219,0.9167,0.9167,0.9115,0.9115,0.8438,0.8229],[0.9375,0.9375,0.9271,0.9323,0.9167,0.9167,0.901,0.8906,0.9167,0.9271,0.9219,0.9219,0.9323,0.9271,0.8594,0.8125],[0.9688,0.9688,0.9583,0.9583,0.9583,0.9583,0.9583,0.9583,0.9531,0.9583,0.9583,0.9583,0.9375,0.9375,0.875,0.8854],[0.9115,0.9115,0.9062,0.9115,0.9115,0.9167,0.9115,0.9219,0.8854,0.8906,0.8906,0.901,0.901,0.901,0.8281,0.875],[0.9375,0.9375,0.9323,0.9323,0.9531,0.9531,0.9531,0.9531,0.9427,0.9427,0.9427,0.9427,0.8646,0.8594,0.8542,0.8646],[0.9115,0.9115,0.8958,0.8906,0.901,0.901,0.901,0.901,0.901,0.901,0.901,0.901,0.9062,0.9062,0.8229,0.8646],[0.9323,0.9323,0.9115,0.9167,0.9375,0.9375,0.9375,0.9271,0.9323,0.9375,0.9271,0.9531,0.9115,0.9062,0.8385,0.849],[0.9375,0.9375,0.9219,0.9323,0.9167,0.9167,0.9167,0.9167,0.9167,0.9375,0.9375,0.9115,0.9115,0.9115,0.8698,0.875],[0.9375,0.9375,0.9271,0.9271,0.9271,0.9271,0.9323,0.9323,0.9167,0.9271,0.9375,0.9219,0.9062,0.9115,0.8698,0.8125],[0.9167,0.9167,0.9062,0.9062,0.9167,0.9167,0.9167,0.9062,0.9062,0.9115,0.9062,0.9115,0.8958,0.8906,0.875,0.849],[0.9583,0.9583,0.9479,0.9479,0.9375,0.9375,0.9375,0.9375,0.9271,0.9323,0.9271,0.9167,0.8906,0.9062,0.8958,0.8594],[0.9583,0.9583,0.9427,0.9479,0.9583,0.9427,0.9427,0.9427,0.9271,0.9427,0.9167,0.9271,0.8646,0.9375,0.8542,0.8177],[0.9375,0.9427,0.9219,0.9323,0.9427,0.9323,0.9323,0.9323,0.9219,0.9427,0.9427,0.9323,0.9062,0.8958,0.8802,0.8542],[0.9271,0.9271,0.9271,0.9271,0.9271,0.9271,0.9271,0.9219,0.9219,0.9219,0.9427,0.9219,0.9167,0.9167,0.8698,0.875],[0.9167,0.9167,0.9115,0.9062,0.8906,0.8906,0.8906,0.8906,0.9115,0.9115,0.9115,0.9115,0.8958,0.8958,0.8542,0.875],[0.9531,0.9479,0.9479,0.9531,0.9062,0.9115,0.9323,0.9323,0.9219,0.9479,0.9479,0.9323,0.9375,0.9323,0.8177,0.8021],[0.9635,0.9531,0.9531,0.9375,0.901,0.8958,0.8906,0.9062,0.9323,0.9427,0.9479,0.9271,0.9271,0.9323,0.8854,0.8281],[0.9583,0.9583,0.9583,0.9271,0.9167,0.9167,0.9219,0.9271,0.9427,0.9479,0.9531,0.9479,0.9375,0.9375,0.776,0.7708],[0.9375,0.9375,0.9323,0.9323,0.9062,0.9062,0.9323,0.9323,0.9375,0.9323,0.9323,0.9323,0.901,0.8854,0.8229,0.8125],[0.9688,0.9635,0.9531,0.9219,0.8906,0.8333,0.9115,0.9427,0.9271,0.901,0.8958,0.9271,0.9427,0.9062,0.8125,0.8073],[0.9635,0.9635,0.9479,0.9479,0.8958,0.8958,0.9167,0.9271,0.9271,0.9271,0.9375,0.9271,0.9323,0.9271,0.8021,0.8177],[0.974,0.974,0.9688,0.9531,0.9271,0.9219,0.9271,0.9219,0.9323,0.9531,0.9323,0.9531,0.9271,0.9271,0.8281,0.8542],[0.9062,0.9062,0.8854,0.8854,0.9115,0.9375,0.9219,0.9062,0.9115,0.9219,0.9167,0.9167,0.8854,0.8594,0.8542,0.8542],[0.9323,0.9323,0.9323,0.9323,0.9115,0.9115,0.9115,0.9115,0.9167,0.9167,0.9167,0.9167,0.9115,0.9115,0.8698,0.8438],[0.9635,0.9635,0.9427,0.9427,0.9271,0.9271,0.9271,0.9271,0.9323,0.9323,0.9531,0.9323,0.9219,0.9219,0.8698,0.8646],[0.9167,0.9219,0.8802,0.8802,0.8802,0.8802,0.8802,0.8802,0.8854,0.8854,0.8802,0.8802,0.8802,0.9219,0.8073,0.8177],[0.9115,0.9115,0.901,0.9062,0.875,0.875,0.8594,0.9062,0.8802,0.8906,0.8958,0.8854,0.8698,0.8698,0.8021,0.776],[0.9635,0.9635,0.9479,0.9479,0.849,0.8438,0.8854,0.8958,0.8958,0.9271,0.8958,0.901,0.901,0.8854,0.8177,0.8229],[0.9323,0.9323,0.9271,0.9271,0.9271,0.9271,0.9219,0.9271,0.9219,0.9219,0.9219,0.9167,0.8958,0.8958,0.8073,0.8229],[0.9375,0.9375,0.9062,0.9062,0.9062,0.8802,0.8958,0.901,0.9062,0.9062,0.8854,0.901,0.901,0.901,0.8073,0.8229]];
const pathColors=[["#85c9ff","#ff905d"],["#e2bd70","#79efd3"],["#ff9163","#8dcaed"],["#ffcb70","#cca7ff"]];
const pathSigils=[["shield","bolt"],["feather","crescent"],["ember","crystal"],["lantern","star"]];
const spellMotifs=[["feather","#becfde"],["ice","#c6f2ff"],["feather","#91eabf"],null,["ember","#ff7938"],["crystal","#b9edff"],null,["bolt","#a1b7ff"],null,["crescent","#aade74"],["crystal","#9ccb85"],["sun","#ffc18e"],null,["star","#fff0a4"],["crescent","#d2b6ff"]];
function drawPathSigil(ctx,h){
 const shape=pathSigils[h.c][h.path];
 if(shape==="shield"){
  ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(4,-5);ctx.lineTo(3,1);ctx.lineTo(0,5);ctx.lineTo(-3,1);ctx.closePath();ctx.stroke();
 }else drawMotif(ctx,shape);
}
function promotionAura(ctx,h,x,y,size,time){
 const rank=tier(h),color=pathColors[h.c][h.path];
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.strokeStyle=color;ctx.fillStyle=color;
 ctx.globalAlpha=.45+.07*rank;ctx.lineWidth=.009;ctx.shadowColor=color;ctx.shadowBlur=rank;
 ctx.beginPath();ctx.ellipse(0,-.02,.21+.012*rank,.047,0,0,Math.PI*2);ctx.stroke();
 for(let n=0;n<rank;n++){
  const angle=time*.9+n*2*Math.PI/rank,dx=Math.cos(angle)*.29,dy=-.42+Math.sin(angle)*.22;
  ctx.save();ctx.translate(dx,dy);ctx.beginPath();
  ctx.scale(.009,.009);ctx.lineWidth=1.3;drawPathSigil(ctx,h);
  ctx.restore();
 }
 ctx.restore();
}
const formSockets=[
 [[34,55],[85,76],[78,51],[80,52],[19,18],[74,16],[75,15],[78,18]],
 [[69,53],[85,79],[80,54],[84,48],[80,17],[74,14],[76,15],[75,16]]
];
function masteryFrame(u,time,attack,impact,moving){
 if(u.hp<=0)return 11;
 const hit=time-impact,swing=time-attack,cast=time-(u.castAt??-10);
 if(hit>=0&&hit<.32)return 8+Math.min(3,Math.floor(hit/.08));
 const action=Math.min(swing,cast);
 if(action>=0&&action<.52)return 4+Math.min(3,Math.floor(action/.13));
 return (moving?0:12)+Math.floor(time*(moving?9:3))%4;
}
function createArena(canvas,w){
 const spriteCache=new Map();
 const ctx=canvas.getContext("2d"),units=w.allies.concat(w.enemies).map(u=>({u,swings:u.swings,hp:u.hp,attack:-2,impact:-2,box:null,motion:motionImage(u)}));
 let width=0,height=0,density=1,carried=null,previewSlot=null;
 function point(x,y){return {x:width*(.085+.82*(9-y)/9+.03*(x-1)),y:height*(.52+.175*x)}}
 function drawUnit(a,d){
  const u=a.u,moving=w.t<(u.walkUntil??0);
  const blend=w.prep?1:Math.min(1,w.acc/.05);
  u.px=(u.prevX??u.x)*(1-blend)+u.x*blend;u.py=(u.prevY??u.y)*(1-blend)+u.y*blend;
  if(a.swings!==u.swings){a.swings=u.swings;a.attack=u.swingAt??w.t}
  if(u.hp<a.hp)a.impact=u.impactAt??w.t;a.hp=u.hp;
  const p=point(u.px,u.py),side=u.h?1:-1,step=moving?Math.sin(w.t*14):0;
  const age=w.t-a.attack,hitAge=w.t-a.impact,phase=Math.min(1,Math.max(0,age/.52));
  const thrust=phase<.21?-Math.sin(phase/.21*Math.PI/2)*.48:phase<.46?-.48+1.48*Math.sin((phase-.21)/.25*Math.PI/2):Math.pow((1-phase)/.54,2);
  const recoil=hitAge<.1?Math.sin(hitAge/.1*Math.PI/2):Math.max(0,1-(hitAge-.1)/.29);
  const size=Math.min(height*.255,width*.133)*(1+.06*u.px)*(u.boss?1.24:1);
  ctx.fillStyle="#0a101c64";ctx.beginPath();ctx.ellipse(p.x,p.y,size*.19,size*.038,0,0,Math.PI*2);ctx.fill();
  const vector=u.strikeVector;
  const aim=vector?point(u.px+vector.x,u.py+vector.y):null;
  const dx=aim?aim.x-p.x:side,dy=aim?aim.y-p.y:0;
  const length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
  const facing=Math.sign(dx)||side,angle=Math.atan2(uy,ux);
  const x=p.x+size*(.12*thrust*ux-.05*recoil*facing),y=p.y+size*.12*thrust*uy;
  const custom=u.shooter||(u.h&&formKey(u.h));
  const pose=u.shooter?formImage("crossbow-"+(u.windup?2:age>=.65&&age<.9?3:moving?1:0)):a.motion;
  const ready=pose.naturalWidth>0,im=ready?pose:battleSheets[u.h?"fighters":"monsters"];
  const promoted=ready&&u.h&&formKey(u.h);
  const i=promoted?masteryFrame(u,w.t,a.attack,a.impact,moving):ready?actionFrame(u,w.t,a.attack,a.impact,moving):u.h?idOf(u.h):u.icon;
  if(im.naturalWidth){const single=u.shooter&&ready;let sw=single?im.width:im.width/4,sh=single?im.height:im.height/4;
   const pixels=Math.max(1,Math.round(size*density));
   const key=[im.src,i,pixels].join("|");
   let sprite=spriteCache.get(key);
   if(!sprite){
    sprite=document.createElement("canvas");
    sprite.width=sprite.height=pixels;
    const raster=sprite.getContext("2d");
    raster.imageSmoothingQuality="high";
    raster.drawImage(im,single?0:i%4*sw,single?0:Math.floor(i/4)*sh,sw,sh,0,0,pixels,pixels);
    // Moving between rows changes the projected size continuously.
    if(spriteCache.size>=96)spriteCache.delete(spriteCache.keys().next().value);
    spriteCache.set(key,sprite);
   }
   ctx.save();
   const extent=pixels/density;
   const ground=single||promoted?250/256:ready?groundLines[u.h?idOf(u.h):16+u.icon][i]:1;
   const deathRoll=!u.h&&u.hp<=0?side*Math.min(1,(w.t-u.fellAt)/.34)*1.42:0;
   const tilt=deathRoll+facing*(.08*thrust-.07*recoil+.32*uy*Math.max(0,thrust));
   a.chest={x:x+extent*.62*Math.sin(tilt),y:y-extent*(ground-.38)*Math.cos(tilt)};
   const tip=single?[12,40]:promoted?formSockets[tier(u.h)-2][u.h.c*2+u.h.path]:u.h && weaponSocket(idOf(u.h),ready ? i : 0);
   if(tip){
    const localX=(tip[0]/96-.5)*extent*facing*side,localY=(tip[1]/96-ground)*extent;
    a.weapon={x:x+localX*Math.cos(tilt)-localY*Math.sin(tilt),y:y+localX*Math.sin(tilt)+localY*Math.cos(tilt)};
   }
   if(u.h && u.h.path!=null && tier(u.h)){
    promotionAura(ctx,u.h,x,y,extent,w.t);
    ctx.shadowColor=pathColors[u.h.c][u.h.path];ctx.shadowBlur=2+tier(u.h);
   }
   if(!u.h&&u.hp<=0)ctx.globalAlpha=Math.min(1,Math.max(0,(.55-(w.t-u.fellAt))/.16));
   if(Math.abs(tilt)>.001||facing!==side){
    ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(facing*side,1);
    ctx.drawImage(sprite,-extent/2,-extent*ground,extent,extent);
   }else{
    const left=Math.round(x*density-pixels/2)/density;
    const top=Math.round(y*density-pixels*ground)/density;
    ctx.drawImage(sprite,left,top,extent,extent);
   }
   ctx.restore()}

  for(const [sheet,elapsed,offset] of [["strike-fx",w.t-(u.contactAt??-10),.34],["hurt-fx",u.styledHitAt===a.impact?9:hitAge,0]]){const fx=battleSheets[sheet];if(elapsed<0||elapsed>=.42||!fx.naturalWidth)continue;let frame=Math.min(15,Math.floor(elapsed/.42*16)),sw=fx.width/4,sh=fx.height/4,z=size*.72;ctx.save();ctx.globalCompositeOperation="lighter";if(sheet==="strike-fx" && u.contactTarget){
   const victim=u.contactTarget,where=point(victim.x,victim.y);
   ctx.translate(where.x,where.y-Math.min(height*.255,width*.133)*(1+.06*victim.x)*(victim.boss?1.24:1)*.5);
  }else ctx.translate(x+ux*size*offset,y-size*.5+uy*size*offset);if(sheet==="strike-fx")ctx.rotate(angle);ctx.drawImage(fx,frame%4*sw,Math.floor(frame/4)*sh,sw,sh,-z/2,-z/2,z,z);ctx.restore()}
  if(u.shooter&&u.windup&&a.weapon){
   const mark=point(u.windup.target.x,u.windup.target.y);
   ctx.save();ctx.strokeStyle="#ff8c78";ctx.globalAlpha=.65;ctx.setLineDash([4,5]);
   ctx.beginPath();ctx.moveTo(a.weapon.x,a.weapon.y);ctx.lineTo(mark.x,mark.y-size*.5);ctx.stroke();ctx.restore();
  }
  if(u.hp<=0){a.box=null;return}
  let bar=Math.max(20,size*.32),top=y-size*.97;ctx.fillStyle="#11191ed9";ctx.fillRect(x-bar/2-1,top-1,bar+2,5);ctx.fillStyle=u.h?"#a4cfbe":"#dfa08c";ctx.fillRect(x-bar/2,top,bar*u.hp/u.max,3);
  if(w.focus===u){ctx.strokeStyle="#f6d89a";ctx.beginPath();ctx.ellipse(p.x,p.y,size*.21,size*.042,0,0,Math.PI*2);ctx.stroke()}
  if(u.flag||u.lamp){ctx.fillStyle=u.flag?"#ffad76":"#a9efd7";ctx.font="bold 12px sans-serif";ctx.fillText(u.flag?"旗":"灯",x+bar/2+3,top+5)}
  a.box=[x-size*.36,top,size*.72,size]
 }
 function paint(d){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  let r=(devicePixelRatio||1)*canvas.getBoundingClientRect().width/cw;if(cw!==width||ch!==height||density!==r){width=cw;height=ch;density=r;spriteCache.clear();canvas.width=Math.round(width*r);canvas.height=Math.round(height*r);ctx.setTransform(r,0,0,r,0,0);ctx.imageSmoothingQuality="high"}
  ctx.clearRect(0,0,width,height);if(w.prep){for(let i=0;i<15;i++){const p=point(i%3,5+Math.floor(i/3));ctx.strokeStyle=i===previewSlot?"#ffe19b":"#ddd3a8";ctx.beginPath();ctx.ellipse(p.x,p.y,width*.038,height*.018,0,0,Math.PI*2);if(i===previewSlot){ctx.fillStyle="#eac77488";ctx.fill()}ctx.stroke()}}
  units.sort((a,b)=>a.u.px-b.u.px);for(let a of units){if(carried!=null&&a.u.h?.uid===carried){a.box=null;continue}if(a.u.hp<=0)a.u.fellAt??=w.t;if(a.u.hp>0||w.t-a.u.fellAt<.55)drawUnit(a,d)}
  w.effects=w.effects.filter(e=>e.end>w.t);
  for(const e of w.effects.concat(w.shots||[])){
   const source=units.find(actor=>actor.u===(e.originUnit||e.source));
   const target=units.find(actor=>actor.u===e.target);
   const motif=spellMotifs[e.skill] || (e.source?.shooter?["feather","#ff8476"]:null) || (e.source?.h && rangedMotifs[idOf(e.source.h)-4]);
   if(e.kind){
    if(target?.chest)drawContact(ctx,e,target.chest,w.t,motif||["star","#beefcb"]);
    continue;
   }
   if(!e.origin){
    const launch=(e.originUnit && e.originUnit!==e.source ? source?.chest : source?.weapon)||source?.chest||point(e.x,e.y);
    e.origin={x:launch.x/width,y:launch.y/height};
   }
   const a={x:e.origin.x*width,y:e.origin.y*height};
   const b=target?.chest||point(e.target?.x??e.tx,e.target?.y??e.ty);
   const renderTime=w.t+(w.acc||0);
   // At contact range a long weapon may already overlap the target.
   // Keep the effect at contact instead of sending it backwards into the caster.
   const caster=source?.chest;
   if(e.launched!=null&&caster){
    const forward=(b.x-caster.x)*(b.x-a.x)+(b.y-caster.y)*(b.y-a.y);
    if(forward<=0){a.x=b.x;a.y=b.y}
   }
   const flightScale=Math.max(.22,Math.min(1,Math.hypot(b.x-a.x,b.y-a.y)/28));
   if(e.firstDraw==null)e.firstDraw=renderTime;
   const t=Math.max(0,Math.min(1,(renderTime-e.firstDraw)/Math.max(.001,e.end-e.firstDraw)));
  let x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.lineWidth=2;
  if(e.launched!==undefined&&e.source.h?.c>=2&&motif){
   const hero=e.source.h,rank=hero.path==null?0:tier(hero);
   if(motif[0]==="ember" || motif[0]==="flame"){
    drawSpellFlight(ctx,a,b,t,motif,false,Math.max(5,Math.min(11,width*.015))*(1+.09*rank)*flightScale);
   }else{
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    ctx.strokeStyle=motif[1];ctx.shadowColor=motif[1];ctx.shadowBlur=4;
    ctx.scale((1.25+.12*rank)*flightScale,(1.25+.12*rank)*flightScale);drawMotif(ctx,motif[0]);ctx.restore();
   }
   if(rank){
    ctx.save();ctx.translate(x,y);ctx.strokeStyle=pathColors[hero.c][hero.path];ctx.lineWidth=1.2;
    for(let n=0;n<rank;n++){const angle=w.t*5+2*Math.PI*n/rank;ctx.save();ctx.translate(Math.cos(angle)*9,Math.sin(angle)*6);ctx.scale(.6,.6);drawPathSigil(ctx,hero);ctx.restore()}
    ctx.restore();
   }
   continue
  }
  if(motif && e.color!=="#f4e9b1" && e.color!=="#ffe1a4"){
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
   ctx.scale(flightScale,flightScale);ctx.strokeStyle=motif[1];ctx.shadowColor=motif[1];ctx.shadowBlur=3;ctx.lineWidth=1.6;
   const hero=e.source.h;
   if(hero?.path!=null){
    const rank=tier(hero);
    ctx.strokeStyle=pathColors[hero.c][hero.path];ctx.shadowColor=ctx.strokeStyle;
    for(let n=1;n<=rank;n++){ctx.beginPath();ctx.arc(-5*n,Math.sin(w.t*12+n)*2,1.6,0,2*Math.PI);ctx.stroke()}
    ctx.scale(1+.12*rank,1+.12*rank);ctx.strokeStyle=motif[1];
   }
   drawMotif(ctx,motif[0]);ctx.restore();continue;
  }
  ctx.beginPath();if(e.color==="#aee9ca"){ctx.arc(x,y,4+6*t,0,Math.PI*2)}else{ctx.moveTo(x-(b.x-a.x)*Math.min(t,.16),y-(b.y-a.y)*Math.min(t,.16));ctx.lineTo(x,y)}ctx.stroke();ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fill()}
 }
 function pickUnit(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*width/r.width,y=(e.clientY-r.top)*height/r.height;return units.slice().reverse().find(a=>{if(!a.box||a.u.hp<=0)return false;let [l,t,b,h]=a.box;return x>=l&&x<=l+b&&y>=t&&y<=t+h})?.u}
 function pickSlot(e,threshold=1.85){let rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*width/rect.width,y=(e.clientY-rect.top)*height/rect.height,nearest=null,best=threshold;for(let i=0;i<15;i++){let p=point(i%3,5+Math.floor(i/3));let score=((x-p.x)/(width*.056))**2+((y-p.y)/(height*.081))**2;if(score<best){best=score;nearest=i}}return nearest}
 return {paint,pickUnit,pickSlot,preview(pos){if(pos!==previewSlot){previewSlot=pos;paint(0)}},carry(id){carried=id;previewSlot=null;paint(0)},dispose(){}}
}



