'use strict';
const field=$('field'), C=field.getContext('2d',{alpha:false}), frames={};
const foes=['wolf','eye','ghoul','reaper','golem','dragon','demon'];
const realms=['月影长桥','熔火王城','翡翠森庭'], maps=['moon','lava','forest'];
const bossNames={demon:'噬星魔君',dragon:'赤焰龙皇',reaper:'幽冥执刑者',golem:'熔岩巨像'};
const spellColors={fire:'#ff8729',zap:'#5dcaff',ice:'#87f5ff',void:'#b272ff',meteor:'#ff5d22',nova:'#ffdf7a',shield:'#5fffe2',storm:'#56ffc8'};
const battle={hp:A.hp,mp:65,cd:[.4,1.5,3.1,4.7,6],mobs:[],mode:'story',wait:0,combo:0,comboTTL:0,cast:0,lock:0,clock:0,barrier:0,scroll:0,direction:1,shake:0,petCD:0,timeout:0,killCount:0};
const B=battle,fx=[],jobs=[];
let W=1,H=1,U=1,DPR=1,T=0,anim=0,prev=0,updateTime=0,lastHUD=0,stepID=0,hideTime=0;
const realm=()=>Math.floor((S.stage-1)/5)%3;
const chapter=()=>Math.ceil(S.stage/5);
const inRift=()=>B.mode==='rift';
const isBoss=()=>inRift()||S.stage%5===0;
const floorY=()=>H*.705;
const mx=()=>W*.208;
const my=()=>floorY()-51*U;
const alive=()=>B.mobs.filter(e=>e.hp>0);
function sizeField(){
 const r=field.getBoundingClientRect();
 W=r.width;H=r.height;
 DPR=Math.min(devicePixelRatio,2,1920/W);
 U=Math.min(2.3,W/433,H/378);
 field.width=Math.floor(W*DPR);field.height=Math.floor(H*DPR);
 C.setTransform(DPR,0,0,DPR,0,0);fx.length=0;
}
function cacheArt(){
 const src={mage:pic('mage'),pet:ico('pet'),wings:ico('wings'),coin:ico('coin')};
 slots.forEach(id=>src[id]=ico(id));foes.forEach(id=>src[id]=pic(id));maps.forEach(k=>src[k]=scene(k));
 const first=[maps[realm()],'mage','wolf','eye','ghoul','dragon','demon'];
 return Promise.all(Object.keys(src).map(k=>{
  const img=frames[k]=new Image();
  const ready=new Promise(resolve=>{img.onload=img.onerror=resolve});
  img.src=src[k];
  return first.includes(k)?ready:Promise.resolve();
 }));
}
function blit(id,x,y,w,h=w,angle=0){
 const img=frames[id];if(!img?.naturalWidth)return;
 let z=Math.min(w/img.naturalWidth,h/img.naturalHeight);
 C.save();C.translate(x,y);if(angle)C.rotate(angle);
 C.drawImage(img,-img.naturalWidth*z/2,-img.naturalHeight*z/2,img.naturalWidth*z,img.naturalHeight*z);C.restore();
}
function addFx(type,x,y,color,dur,extra={}){
 if(fx.length>240)fx.splice(0,16);
 fx.push({type,x,y,color,dur,age:0,...extra});
}
function after(t,fn){jobs.push({t,fn,step:stepID})}
function burst(x,y,color,count=10,force=1){
 for(let i=0;i<count;i++){
  let a=Math.random()*6.28,s=(34+Math.random()*130)*U*force;
  addFx('spark',x,y,color,.24+Math.random()*.28,{dx:Math.cos(a)*s,dy:Math.sin(a)*s-55*U});
 }
}
const shake=n=>{if(S.shake)B.shake=Math.max(B.shake,n)};
function levelBurst(t){
 addFx('level',mx(),floorY(),'#ffe082',1.45,{text:t});
 burst(mx(),my(),'#ffec86',21);
}
const ex=e=>e.x*W,ey=e=>floorY()+e.lane*U-e.size*U*.45;
function spawn(initial=false){
 const boss=isBoss(),r=inRift()?(S.rift+1)%3:realm(),l=inRift()?S.rift*3+2:S.stage;
 const growth=1+.24*(l-1)+.021*(l-1)**2+.00034*(l-1)**3;
 const groups=[['wolf','eye','ghoul'],['golem','eye','ghoul'],['reaper','wolf','eye']];
 const count=boss?1:4+(S.stage>2?rand(3):0);
 B.mobs=[];B.wait=0;B.timeout=inRift()?42:boss?60:0;
 B.clock=0;B.killCount=0;B.lock=initial?.14:.54;
 for(let i=0;i<count;i++){
  const id=boss?(inRift()?['reaper','demon','dragon'][S.rift%3]:['dragon','golem','demon'][r]):groups[r][(i+S.wave)%3];
  const hp=Math.round(growth*(boss?(inRift()?4100:2500):520+rand(235)));
  const lane=boss?0:[10,-20,13,-16,12,-12][i];
  B.mobs.push({id,boss,x:initial?.54+i*.119:.96+i*.045,target:boss?.685:.405+i*(.474/(count-1)),
    lane:lane-(id==='eye'?32:0),size:boss?150:id==='eye'?55:id==='wolf'?89:77, hp,max:hp,
    dmg:Math.round((boss?60:13)*(1+.085*(l-1)+.0024*l*l)),hit:0,stun:0,burn:0,tick:0,weak:0,swing:0,dead:0,delay:1.4+Math.random()*2.4,seed:Math.random()*5});
 }
 if(boss){sfx.play('boss');B.hp=A.hp;B.mp=100;B.cd=B.cd.map(t=>Math.min(t,2));}
 stageUI();
}
function restartBattle(mode='story'){
 stepID++;jobs.length=0;fx.length=0;
 Object.assign(B,{mode,hp:A.hp,mp:100,wait:0,combo:0,comboTTL:0,cd:[.35,1.2,2.3,3,4.8],barrier:0,cast:0});
 spawn();save();
}
function loot(e){
 const x=ex(e),y=floorY()+(e.id==='eye'?6:e.lane)*U;
 const n=1+Math.floor(S.stage*.16);
 recordGold((e.boss?800:110)*n);S.stats.kills++;
 levelXP((e.boss?50:8)+Math.floor(S.stage*.8));
 for(let i=0;i<4;i++)addFx('coin',x,y,'#ffda60',.85+Math.random()*.35,{dx:(rand(68)-34)*U,h:(40+rand(75))*U});
 if(!e.boss&&Math.random()>.39+vip()*.016&&B.killCount>1)return;
 const count=e.boss?4:1;
 for(let i=0;i<count;i++){
  let q=rollQ();
  if(e.boss&&i===0)q=Math.max(q,inRift()?4:3);
  if(S.stats.kills===1)q=3;
  if(++S.pity>=24)q=Math.max(3,q);
  if(q>=3)S.pity=0;
  let g=makeItem(q,rand(8),playerLevel()+rand(3));
  receive(g,true);
  const xx=x+(i-(count-1)*.5)*U*50;
  addFx('drop',xx,y,colors[q],q>=3?2.1:1.45,{slot:slots[g.slot],rare:q>=3,age:-i*.08});
  showDrop(g);
  sfx.play(q>=3?'rare':'drop');
 }
 if(S.wear)recalc();dirty=true;
}
function damage(e,mult,color,critForce=false,soft=false){
 if(e.hp<=0)return;
 const crit=critForce||Math.random()<A.crit;
 let d=Math.max(1,Math.round(A.atk*mult*(.92+Math.random()*.16)*(crit?A.cdmg:1)*(e.weak>0?1.35:1)));
 e.hp=Math.max(0,e.hp-d);e.hit=.14;
 if(!soft&&!e.boss)e.x=Math.min(.92,e.x+.018);
 B.combo++;B.comboTTL=4;S.stats.high=Math.max(S.stats.high,d);
 B.hp=Math.min(A.hp,B.hp+A.heal);
 const x=ex(e),y=ey(e);
 let ty=y-(e.size*.34+rand(10))*U;
 for(let j=0;j<3;j++){
  if(!fx.some(f=>f.type==='dmg'&&f.age<.42&&Math.abs(x-f.x)<64*U&&Math.abs(ty-(f.y-f.age*65*U))<17*U))break;
  ty-=21*U;
 }
 if(!soft||!B.mobs.some(t=>t!==e&&t.hit>.08))addFx('dmg',x+(rand(16)-8)*U,ty,crit?'#ffdf43':'#ffffff',.68,{text:(crit?'暴击 ':'')+fmt(d),crit,dx:(rand(28)-14)*U});
 burst(x,y,color,soft?2:crit?11:6);
 if(crit&&!soft)shake(3);
 if(!soft)sfx.play('hit');
 if(e.hp===0){
  e.dead=.38;B.killCount++;burst(x,y,color,13,1.25);loot(e);
 }
}
function cast(i,manual=false){
 const targets=alive().filter(e=>e.x<1.04);
 if(B.wait||!targets.length||B.cd[i]>.01){if(manual)toast(B.cd[i]>0?'技能冷却中':'正在寻找目标');return;}
 const id=S.loadout[i],cost=spells[id][2]*(S.runes[i]===2?.5:1);
 if(B.mp<cost){if(manual)toast('魔力不足，使用炽焰弹回蓝');return}
 B.cd[i]=cd(i);B.lock=.23;B.mp-=cost;B.cast=.36;B.last=id;
 const k=spellPower(i),rune=S.runes[i];
 perform(id,k,rune);
 if(rune===1)after(.34,()=>perform(id,k*.7,rune,true));
}
function perform(id,k,rune,echo=false){
 const ts=alive().filter(e=>e.x<=1.08);
 if(!ts.length)return;
 const e=ts[0],c=spellColors[id],x=mx()+36*U,y=my()-29*U;
 const area=(m,crit=false)=>ts.forEach(t=>damage(t,m,c,crit));
 if(!echo)sfx.play(['meteor','nova'].includes(id)?'ultimate':id==='storm'?'void':id==='shield'?'ice':id);
 switch(id){
  case 'fire':{
    B.mp=Math.min(100,B.mp+16);
    let balls=A.n[1]>=4?3:1;
    for(let j=0;j<balls;j++){
     let t=ts[j%ts.length];
     addFx('bolt',x,y,c,.28,{target:t,arc:20+j*22});
     after(.28,()=>{if(t.hp<=0)return;t.burn=3;damage(t,k*(j?.65:1),c);addFx('blast',ex(t),ey(t),c,.32)});
    }break;
  }
  case 'zap':{
    let px=x,py=y;
    for(let t of ts){
     addFx('arc',px,py,c,.38,{tx:ex(t),ty:ey(t)});px=ex(t);py=ey(t);
     addFx('arc',px+rand(130)-65,-5,c,.28,{tx:px,ty:py});
    }
    area(k);
    if(ts.length===1||A.n[0]>=4)after(.23,()=>{area(k*.65);ts.forEach(t=>addFx('arc',ex(t)-30,0,c,.29,{tx:ex(t),ty:ey(t)}))});
    if(A.n[0]>=6)B.mp=Math.min(100,B.mp+15);shake(4);break;
  }
  case 'ice':{
    for(const t of ts){
     t.stun=t.boss?.6:1.5;
     addFx('ice',ex(t),ey(t)+28*U,c,1.1);
    }
    area(k);if(A.n[2]>=4)after(.4,()=>{area(k*.8);ts.forEach(t=>addFx('blast',ex(t),ey(t),c,.5))});break;
  }
  case 'shield':
    B.hp=Math.min(A.hp,B.hp+A.hp*(echo?.14:rune===0?.3:.2));B.barrier=3;break;
  case 'void':
    addFx('vortex',W*.66,my(),c,1.22);
    for(let t of ts){t.pull=.82;t.weak=4;}
    after(.57,()=>area(k));break;
  case 'meteor':
    shake(4);for(let j=0;j<6;j++){
      const t=ts[j%ts.length],xx=ex(t)+(rand(96)-48)*U,yy=floorY();
      addFx('meteor',xx,yy,c,.52,{age:-j*.095});
      after(.48+j*.095,()=>{addFx('blast',xx,yy-14*U,c,.46,{big:true});shake(5);burst(xx,yy-18*U,c,14,2)});
    }
    after(.55,()=>{ts.forEach(t=>t.burn=4);area(k)});break;
  case 'nova':
    addFx('beam',x,y,c,.77);shake(7);after(.2,()=>area(k,true));break;
  case 'storm':
    for(let j=0;j<3;j++)after(j*.26,()=>{
      addFx('vortex',W*(.53+j*.11),my(),c,.75);area(k/3);
      ts.forEach(t=>{if(!t.boss)t.x=Math.min(.92,t.x+.05)});
    });break;
 }
}
function clearWave(){
 B.wait=.78;
 const boss=isBoss();
 if(inRift()){
  S.gem+=100+S.rift*20;S.shard+=100;S.keys+=2;
  banner('秘境 '+S.rift+' 层通关　钥匙 +2');S.rift++;B.mode='story';B.wait=2.3;
 }else if(boss||++S.wave>=3){
   if(boss){S.gem+=160;S.keys+=1;S.shard+=60;}
   banner(boss?'首领击破　钻石 +160':'关卡通过　'+chapter()+'-'+((S.stage-1)%5+1));
   S.stage++;S.wave=0;B.wait=boss?1.6:1.15;
 }
 if(boss){sfx.play('clear');shake(6);}
 stageUI();
 B.hp=Math.min(A.hp,B.hp+A.hp*.38);B.mp=Math.min(100,B.mp+26);dirty=true;save();
}
function fall(){
 const rift=inRift();S.fallen++;
 if(!rift&&isBoss()){S.stage=Math.max(1,S.stage-1);S.wave=0}
 restartBattle();sfx.play('fail');
 banner(rift?'秘境挑战结束 · 已返回主线':'重整旗鼓 · 强化装备后再战');
}
function simulate(dt){
 T+=dt;B.clock+=dt;B.cast-=dt;B.barrier-=dt;B.lock-=dt;B.comboTTL-=dt;
 if(B.comboTTL<0)B.combo=0;
 B.shake=Math.max(0,B.shake-27*dt);
 B.mp=Math.min(100,B.mp+dt*4);
 for(let j=0;j<5;j++)B.cd[j]=Math.max(0,B.cd[j]-dt);
 for(let j=jobs.length-1;j>=0;j--){
  let o=jobs[j];o.t-=dt;if(o.t<=0){jobs.splice(j,1);if(o.step===stepID)o.fn();}
 }
 for(let e of B.mobs){
   if(e.hp<=0){e.dead-=dt;continue}
   e.hit-=dt;e.stun-=dt;e.weak-=dt;e.swing-=dt;e.tick-=dt;
   if(e.burn>0){e.burn-=dt;if(e.tick<=0){damage(e,.2*A.element,'#ff8a29',false,true);e.tick=.75;}}
   if(e.hp<=0)continue;
   if(e.pull>0){e.pull-=dt;e.x+=(.66-e.x)*dt*6;continue}
   if(e.stun>0)continue;
   if(e.x<e.target-.006)e.x=Math.min(e.target,e.x+.1*dt);
   if(e.x>e.target)e.x=Math.max(e.target,e.x-dt*(e.x>.85||B.clock<.55?.68:.102));
   if((e.delay-=dt)<0&&e.x<.88){
    e.delay=e.boss?1.7:2.6;e.swing=.42;
    addFx('enemy',ex(e),ey(e),'#fc527f',.36,{target:null,arc:25});
    after(.36,()=>{
     if(e.hp<=0||B.wait||B.barrier>0)return;
     B.hp=Math.max(0,B.hp-e.dmg);
     addFx('dmg',mx(),my()-40*U,'#ff7d7a',.65,{text:'−'+e.dmg,dx:-24*U});
     burst(mx(),my(),'#ff765a',5);
    });
   }
 }
 if(B.wait>0){
   B.scroll+=dt*.45;
   if((B.wait-=dt)<=0){stepID++;jobs.length=0;spawn()}
   return;
 }
 if(B.hp<=0||(isBoss()&&(B.timeout-=dt)<=0)){fall();return;}
 if(!alive().length){clearWave();return}
 if(S.pet>0&&(B.petCD-=dt)<=0){
   let t=alive()[0];B.petCD=3.3;
   if(t.x<1.05){
    addFx('arc',mx()-40*U,my()-50*U,'#e399ff',.4,{tx:ex(t),ty:ey(t)});
    damage(t,.65+S.pet*.38,'#e399ff');
   }
 }
 if(B.lock<=0&&alive().some(e=>e.x<.94)){
  for(let j of S.auto?[4,3,2,1,0]:[0]){
    if(B.cd[j]<=0)cast(j);
    if(B.lock>0)break;
  }
 }
}
function oval(x,y,r,h,c){
 C.beginPath();C.ellipse(x,y,Math.max(0,r),Math.max(0,h),0,0,6.29);C.fillStyle=c;C.fill();
}
function glow(x,y,r,c,inner='#ffffff'){
 if(r<.1)return;
 let g=C.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,inner);g.addColorStop(.28,c+'c4');g.addColorStop(1,c+'00');
 C.fillStyle=g;C.fillRect(x-r,y-r,r*2,r*2);
}
function stroke(c,width){
 C.lineWidth=width;C.strokeStyle=c;C.stroke();
}
function textAt(txt,x,y,size,c,italic=false){
 C.font=(italic?'italic ':'')+'900 '+size+'px "Trebuchet MS",Arial,"Noto Sans CJK SC",sans-serif';C.textAlign='center';C.lineJoin='round';
 C.strokeStyle='#200f22';C.lineWidth=Math.max(2,size*.18);C.strokeText(txt,x,y);C.fillStyle=c;C.fillText(txt,x,y);
}
function ground(){
 const r=inRift()?(S.rift+1)%3:realm(),img=frames[maps[r]];
 C.fillStyle='#102241';C.fillRect(0,0,W,H);
 if(img.naturalWidth){
   const w=Math.max(H*1.5,W*1.07),h=Math.min(H*1.3,w/1.5);
   const offset=(w-W)*(.5+.30*Math.sin(B.scroll+T*.019));
   C.drawImage(img,-offset,-(h-H)*.59,w,h);
 }
 const grad=C.createLinearGradient(0,0,0,H);
 grad.addColorStop(0,'#0b1027bc');grad.addColorStop(.48,'#0a143000');
 grad.addColorStop(.77,'#080e2400');grad.addColorStop(1,'#060b1dcb');
 C.fillStyle=grad;C.fillRect(0,0,W,H);
 for(let j=0;j<42;j++){
  const x=(W*(j*.754+1)+Math.sin(T*.6+j)*14)%W,y=H*(.86-((j*.482+T*.037)%1)*.8);
  C.globalAlpha=.5+.4*Math.sin(j+T*2.4);oval(x,y,(1+j%2)*U,1.8*U,['#a6ffff','#ff9642','#fff99e'][r]);
 }C.globalAlpha=1;
}
function circleGlyph(x,y,size,t,c,flat=1){
 C.save();C.translate(x,y);C.scale(1,flat);C.rotate(t);
 for(let j of [1,.91,.64]){C.beginPath();C.arc(0,0,size*j,0,6.29);stroke(c,1.3*U)}
 for(let j=0;j<12;j++){
  C.rotate(Math.PI/6);C.beginPath();C.moveTo(-.5*size,-.48*size);C.lineTo(0,-size*.87);C.lineTo(.5*size,-.48*size);stroke(c,U);
 }C.restore();
}
function drawMage(){
 let x=mx(),y=floorY(),z=U*(1+Math.min(.11,S.lv*.002));
 const casting=Math.max(0,B.cast)/.36;
 let bounce=Math.sin(anim*3)*3*U+Math.max(B.wait,0)*Math.cos(T*15)*1.25*U;
 oval(x,y,51*z,10*z,'#04052092');
 C.save();C.globalCompositeOperation='lighter';
 circleGlyph(x,y,54*z,T*.4,'#42caffbf',.24);
 glow(x,y-18*z,47*z,'#309dff','#96edff');
 C.restore();
 if(vip()>=5)blit('wings',x-7*z,y-68*z+bounce,168*z,127*z,Math.sin(T*3)*.055);
 if(S.pet&&S.petOn)blit('pet',x-50*z,y-94*z+Math.sin(anim*4)*7*z,47*z,47*z,Math.sin(anim*4)*.11);
 blit('mage',x+casting*5*z,y-54*z+bounce,113*z,113*z,casting*.10);
 C.save();C.globalCompositeOperation='lighter';
 glow(x+39*z,y-84*z+bounce,(10+casting*20)*z,spellColors[B.last]||'#369bff');
 if(B.barrier>0){
  C.beginPath();C.arc(x,my(),62*z,0,6.29);stroke('#6cfff7',2*z);circleGlyph(x,my(),63*z,-T,'#36fff4bb');
 }
 C.restore();
}
function drawFoe(e){
 if(e.hp<=0&&e.dead<=0)return;
 const d=e.size*U,dead=e.hp<=0?1-e.dead/.38:0;
 let x=ex(e)-(e.swing>0?Math.sin(e.swing/.42*Math.PI)*24*U:0)+dead*36*U;
 let y=ey(e)+Math.sin(anim*3.8+e.seed)*(e.boss||e.id==='eye'?5:1.5)*U-dead*25*U;
 if(e.hit>0)x+=Math.sin(e.hit*52)*5*U;
 C.save();C.globalAlpha=1-dead;
 oval(x,floorY()+(e.id==='eye'?0:e.lane)*U,d*.41,d*.095,'#04061c9c');
 if(e.stun>0)glow(x,y,d*.66,'#75eeff');
 if(e.hit>.06)C.filter='brightness(1.8)';
 blit(e.id,x,y,d,d,dead*.5+Math.sin(anim*3+e.seed)*.024);
 C.filter='none';
 if(e.burn>0){for(let i=-2;i<=2;i++)glow(x+d*i*.1,y+d*(.28+.04*Math.sin(T*18+i)),d*.13,'#ff5209','#ffd762')}
 if(!e.boss&&!dead){
   let w=44*U,hy=y-d*.55;
   C.fillStyle='#230e1e';C.fillRect(x-w/2-U,hy-U,w+U*2,U*6);
   C.fillStyle=e.stun>0?'#83e9ff':e.weak>0?'#e384ff':'#ff495a';C.fillRect(x-w/2,hy,w*e.hp/e.max,4*U);
   C.fillStyle='#ffffff70';C.fillRect(x-w/2,hy,w*e.hp/e.max,U);
 }
 C.restore();
}
function boltLine(x,y,tx,ty,c){
 C.beginPath();C.moveTo(x,y);
 for(let j=1;j<12;j++){
   const k=j/12;C.lineTo(x+(tx-x)*k+(rand(23)-11)*U,y+(ty-y)*k+(rand(29)-14)*U);
 }
 C.lineTo(tx,ty);stroke(c+'48',11*U);stroke(c,4*U);stroke('#fff',1.8*U);
}
function drawEffect(f){
 let {type,x,y,color:c}=f,p=f.age/f.dur;
 if(p<0||p>=1)return;
 let a=(1-p),u=U;
 C.save();C.globalAlpha=Math.min(1,a*2.25);
 if(!['coin','drop','dmg','level'].includes(type))C.globalCompositeOperation='lighter';
 switch(type){
 case 'dmg':{
  let size=(f.crit?24:18)*u*(1+.27*Math.sin(Math.min(1,p*4)*Math.PI));
  let half=Math.min(W*.33,(f.text.length*(f.crit?.42:.31)+.28)*size);
  textAt(f.text,clamp(x+f.dx*p,half,W-half),y-(1-Math.pow(a,3))*41*u,size,c,true);break;
 }
 case 'arc':boltLine(x,y,f.tx,f.ty,c);glow(f.tx,f.ty,40*u,c);break;
 case 'spark':{
   let dx=f.dx*p,dy=f.dy*p;
   C.beginPath();C.moveTo(x+dx,y+dy+120*p*p*u);C.lineTo(x+dx*.83,y+dy*.83+120*p*p*u);stroke(c,2.6*u*a);break;
 }
 case 'enemy':case 'bolt':{
   const tx=f.target?ex(f.target):mx(),ty=f.target?ey(f.target):my();
   for(let j=5;j>=0;j--){
    let t=clamp(p-j*.04,0,1);
    glow(x+(tx-x)*t,y+(ty-y)*t-f.arc*u*Math.sin(t*Math.PI),(type==='bolt'?21:13)*u*(1-j*.12),c,'#ffec8a');
   }break;
 }
 case 'ice':{
   let h=Math.min(1,p*6)*77*u;
   C.translate(x,y);
   for(let j=-1;j<=1;j++){
    C.save();C.rotate(j*.48);
    C.beginPath();C.moveTo(-11*u,0);C.lineTo(2*u,-h);C.lineTo(11*u,0);C.closePath();
    let g=C.createLinearGradient(-11*u,0,11*u,0);
    g.addColorStop(0,'#249effcc');g.addColorStop(.45,'#d7ffff');g.addColorStop(.5,'#37c3eeaa');g.addColorStop(1,'#2587d2');
    C.fillStyle=g;C.fill();stroke('#8afaff',1.5*u);C.restore();
   }break;
 }
 case 'vortex':{
   C.translate(x,y);C.rotate(T*7);
   let size=93*u*Math.min(1,p*5);
   glow(0,0,size,c);
   C.globalCompositeOperation='source-over';oval(0,0,.31*size,.31*size,'#0e022b');
   for(let j=0;j<9;j++){
    C.rotate(.698);C.beginPath();C.moveTo(size,0);C.quadraticCurveTo(size*.22,-size*.73,0,-size*.3);C.quadraticCurveTo(size*.3,-size*.4,size,0);
    C.fillStyle=j%2?c:'#fff';C.fill();
   }break;
 }
 case 'meteor':{
   const xx=x+a*H*.6,yy=y-a*H*.88;
   for(let j=8;j>=0;j--)glow(xx+j*7*u,yy-j*10*u,(32-j*3)*u,c,'#ffde65');break;
 }
 case 'beam':{
   let sw=85*u*Math.sin(p*Math.PI);
   let g=C.createLinearGradient(0,y-sw,0,y+sw);
   g.addColorStop(0,c+'00');g.addColorStop(.36,c);g.addColorStop(.5,'#ffffff');g.addColorStop(.6,c);g.addColorStop(1,c+'00');
   C.fillStyle=g;C.fillRect(x,y-sw,W,2*sw);circleGlyph(x,y,sw,T*5,c);break;
 }
 case 'blast':{
   let r=(f.big?103:57)*u;
   glow(x,y,r*(.4+.65*p),c);
   C.beginPath();C.arc(x,y,r*p,0,6.29);stroke(c,6*a*u);break;
 }
 case 'coin':{
  const t=clamp((p-.65)/.35,0,1)**2;
  blit('coin',x+p*f.dx+(W*.7-x)*t,y-(f.h*Math.sin(Math.min(1,p/.6)*Math.PI))-(y-28)*t,14*u,14*u,p*7);break;
 }
 case 'level':case 'drop':{
   const h=(type==='level'?225:f.rare?156:86)*u,w=(type==='level'?58:f.rare?22:13)*u;
   const g=C.createLinearGradient(x,y-h,x,y);
   g.addColorStop(0,c+'00');g.addColorStop(.82,c+'a8');g.addColorStop(1,'#fffbdc');
   C.fillStyle=g;C.beginPath();C.moveTo(x-w,y-h);C.lineTo(x+w,y-h);C.lineTo(x+w*.34,y);C.lineTo(x-w*.34,y);C.fill();
   C.fillRect(x-u,y-h,2*u,h);glow(x,y,30*u,c);
   if(type==='level')textAt(f.text,x+16*u,y-132*u-p*27*u,17*u,c);
   else{
    let t=clamp((p-.72)/.28,0,1)**2;
    const xx=x+(W*.94-x)*t,yy=y-19*u-Math.sin(Math.min(1,p*3)*Math.PI)*40*u+t*(H-y);
    C.shadowColor=c;C.shadowBlur=8*u;blit(f.slot,xx,yy,32*u,32*u,t*5);
   }break;
 }
 }
 C.restore();
}
function renderField(dt){
 C.save();
 if(B.shake>0)C.translate((Math.random()-.5)*B.shake*U,(Math.random()-.5)*B.shake*U);
 ground();
 drawMage();B.mobs.slice().sort((a,b)=>a.lane-b.lane).forEach(drawFoe);
 for(let i=fx.length-1;i>=0;i--){let f=fx[i];f.age+=dt*(f.type==='dmg'||f.type==='drop'||f.type==='level'?1:Math.min(2,S.speed));if(f.age>f.dur)fx.splice(i,1)}
 for(let f of fx)if(f.type!=='dmg')drawEffect(f);
 for(let f of fx)if(f.type==='dmg')drawEffect(f);
 C.restore();
}
function frame(ms){
 const dt=prev?Math.min((ms-prev)/1000,.085):0;prev=ms;
 if(!document.hidden){
  anim+=dt;idleFor(dt);
  if(!paused){
   let rest=dt*S.speed;
   while(rest>0){let t=Math.min(.03,rest);simulate(t);rest-=t}
   renderField(dt);
  }
  if(ms-lastHUD>65){hud();lastHUD=ms;}
  if(ms-updateTime>550){if(dirty)sync();updateTime=ms;}
 }
 requestAnimationFrame(frame);
}
