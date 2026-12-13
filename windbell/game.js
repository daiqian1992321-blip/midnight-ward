'use strict';
const $ = id => document.getElementById(id);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo,n));
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const point = (x,y) => ({x,y});
const asset = path => window.embeddedAssets?.[path] || path;
const background = area => asset('assets/'+area+'.webp');
const icon = id => asset('assets/icons/'+id+'.png');
const art = id => asset('assets/'+id+'.png');
const pic = src => '<img src="'+src+'" alt="">';
const placeNames = {village:'风铃村', meadow:'微风草甸'};
const saveKey = 'windbell-village-1';
const initial = {
  area:'village', x:733, y:599, level:1, xp:0, hp:120, gold:1280, gems:60, potions:3,
  main:0, kills:0, side:0, picked:[], chest:false, well:false, cat:false,
  weapon:0, pet:false, music:false, sound:true, tracking:'main'
};
let s={...initial};
try { Object.assign(s,JSON.parse(localStorage.getItem(saveKey))); } catch {}
function save(){
  try { localStorage.setItem(saveKey,JSON.stringify(s)); } catch {}
}
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save(); release();}});
const maxHP = () => 100+20*s.level;
const attack = () => 15+s.level*3+s.weapon*7;
const need = () => 40+s.level*20;
const village = () => s.area==='village';
const weapon = () => ['旅行短剑','风铃长剑','风铃长剑 +1','风铃长剑 +2','风铃长剑 +3'][s.weapon];
const quests = [
  ['初来乍到','与村长奥林交谈','elder'],
  ['草甸的骚动','击败芽芽史莱姆','slime'],
  ['平安归来','向村长奥林复命','elder'],
  ['磨砺锋芒','拜访铁匠布鲁','smith'],
  ['遗迹的守卫','挑战史莱姆王','king'],
  ['风铃的祝福','向村长领取奖励','elder'],
  ['新的旅程','新手村主线已完成','journal']
];
const sideQuests = [
  ['春日花束','拜访花匠莉莉','florist'],
  ['春日花束','采集风铃花','flower'],
  ['春日花束','把花送给莉莉','florist'],
  ['春日花束','已送出花束','journal']
];
function task(side=s.tracking==='side'){
  let [title,goal,target] = side ? sideQuests[s.side] : quests[s.main];
  const progress = target==='slime'? s.kills : target==='flower'?s.picked.length:null;
  if(progress!==null) goal+=' <em>('+progress+'/3)</em>';
  return {title,goal,target};
}
let actors=[], hero=$('hero'), frameTime=0, time=0, lastSave=0;
let scale=1, ui=1, ox=0, oy=0, w=0,h=0, unit=1, compact=false;
let face=1, walking=false, lastFoot=0, dodgeUntil=0, dashEnd=0, dashVector=point(1,0);
let route=[], destination=null, travelTo=null, fighting=null, chain=false, hitAt=0, swipeAt=0, busy=false, pet=null;
let joy=point(0,0), padId=null, keys=new Set(), toastTimer;
const mark='<div class="mark"><svg viewBox="0 0 46 70"><defs><linearGradient id="questGold" x2="0" y2="1"><stop stop-color="#fffc9b"/><stop offset=".55" stop-color="#ffdd14"/><stop offset="1" stop-color="#ff9600"/></linearGradient></defs><path fill="url(#questGold)" stroke="#753113" stroke-width="4.5" stroke-linejoin="round" d="M15 39 10 10Q10 2 23 2T36 10L31 39Q23 44 15 39 M23 46a10.5 10.5 0 1 1-.1 0Z"/><path d="M15 18 14 10Q14 6 24 6 M18 55Q19 51 23 51" stroke="#fffde6" fill="none" stroke-width="4" stroke-linecap="round"/></svg></div>';
const base = {
  village:[
    ['smith',456,460,108,'铁匠·布鲁','npc'],
    ['elder',844,410,104,'村长·奥林','npc'],
    ['florist',1115,442,105,'花匠·莉莉','npc'],
    ['cat',577,703,59,'小花猫','cat'],
    ['chest',889,723,74,'村庄宝箱','loot'],
    ['well',264,723,136,'许愿井','well'],
    ['east',1371,508,66,'微风草甸','portal']
  ],
  meadow:[
    ['west',122,533,66,'风铃村','portal'],
    ['slime1',424,480,78,'芽芽史莱姆','mob'],
    ['slime2',683,651,75,'芽芽史莱姆','mob'],
    ['slime3',873,404,81,'芽芽史莱姆','mob'],
    ['slime4',1091,639,75,'芽芽史莱姆','mob'],
    ['slime5',449,762,76,'芽芽史莱姆','mob'],
    ['flower1',322,372,56,'风铃花','loot'],
    ['flower2',796,833,56,'风铃花','loot'],
    ['flower3',1270,599,56,'风铃花','loot'],
    ['king',1194,383,158,'史莱姆王','mob boss']
  ]
};
const imgFor = id => /chest|flower/.test(id)?icon(id.replace(/\d/g,'')):art(id.replace(/\d/g,''));
function available(id){
  if(id==='chest') return !s.chest;
  if(id.startsWith('flower'))return s.side===1&&!s.picked.includes(id);
  if(id==='king')return s.main===4 || s.main===6;
  return true;
}
function setPos(el,p){
  el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.zIndex=Math.round(p.y);
}
function spawn([id,x,y,size,name,kind]){
  const el=document.createElement('button');
  const a={id,x,y,size,name,kind,el};
  el.className='actor '+kind;el.dataset.id=id;
  el.setAttribute('aria-label',name);
  setPos(el,a);
  const quest=id===task().target;
  let inner='';
  if(kind==='npc') inner='<div class="tag '+(quest?'quest':'')+'">'+name+'</div>'+(quest?mark:'');
  if(kind==='cat'&&!s.cat)inner='<span class="talk">喵～</span>';
  if(kind==='portal'){
    inner='<span class="exit">'+name+'</span><div class="figure">'+(village()?'»':'«')+'</div>';
  } else if(kind!=='well'){
    if(kind.includes('mob')){
      a.hp=a.max=id==='king'?318:62;
      inner='<div class="tag">'+name+'<b><i></i></b></div>';
    }
    inner+='<div class="figure"><img class="sprite" src="'+imgFor(id)+'" alt=""></div>';
  }
  el.innerHTML=inner;
  if(['elder','florist','king','slime2','slime3','slime4'].includes(id))el.style.setProperty('--dir',-1);
  if(a.hp)el.querySelector('.figure').style.animationDelay=-(x%13)/7+'s';
  $('cast').append(el);actors.push(a);sizeActor(a);
  return a;
}
function sizeActor(a){
  a.el.style.setProperty('--size',a.size*(a.kind==='well'?1:unit)+'px');
}
function renderActors(){
  $('cast').replaceChildren();actors=[];
  for(const entry of base[s.area]) if(available(entry[0]))spawn(entry);
  pet=null;
  if(s.pet){
    pet=spawn(['slime',s.x-face*86,s.y+4,51,'芽芽','companion']);
    pet.el.disabled=true;
  }
  update();
}
function pins(area){
  let html='';
  for(const [id,x,y,,,kind] of base[area]){
    if(!available(id)||actors.some(a=>a.id===id&&a.dead))continue;
    if(kind==='well'||kind==='cat'||kind==='portal')continue;
    html+='<i class="pin '+(kind.includes('mob')?'enemy':'')+'" style="left:'+x/15.36+'%;top:'+y/10.24+'%"></i>';
  }
  if(area===s.area)html+='<i class="pin you" style="left:'+s.x/15.36+'%;top:'+s.y/10.24+'%"></i>';
  return html;
}
function update(){
  $('life').style.width=s.hp/maxHP()*100+'%';
  $('hpText').textContent=s.hp+' / '+maxHP();
  $('exp').style.width=s.xp/need()*100+'%';
  $('xpText').textContent='EXP '+s.xp+' / '+need();
  $('level').textContent='Lv.'+s.level;
  $('gold').textContent=s.gold.toLocaleString('en-US');
  $('gems').textContent=s.gems;
  $('count').textContent=s.potions;
  document.querySelector('.profession').textContent=s.main===6?'风铃守护者':'见习冒险家';
  const q=task();
  $('title').textContent=(s.tracking==='side'?'[支线] ':'[主线] ')+q.title;
  $('objective').innerHTML=q.goal;
  $('place').textContent=placeNames[s.area];
  $('mini').innerHTML=pins(s.area);
  save();
}
function loadArea(){
  const bg='url('+background(s.area)+')';
  $('ground').style.backgroundImage=bg;
  $('mini').style.backgroundImage=bg;
  audio.area(s.area);
  renderActors();resize();
}
function resize(){
  w=innerWidth;h=innerHeight;
  compact=w/h<.96;
  ui=compact ? Math.min(w/447,h/770,1.21) : Math.min(w/1230,h/734,1.09);
  $('hud').style.setProperty('--ui',ui);
  $('hud').classList.toggle('compact',compact);
  scale=Math.max(w/1536,h/1024,compact?Math.min(w/438,h/857):w/1500);
  unit=clamp((compact?92*ui:108*ui)/(108*scale),.92,1.31);
  $('world').style.setProperty('--txt',19*unit+'px');
  hero.style.setProperty('--size',112*unit+'px');
  actors.forEach(sizeActor);
  $('air').width=w;$('air').height=h;
  camera();
}
function camera(){
  // The camera follows on small screens and stops at the edge of the painted area.
  ox=clamp(w*.5-(compact?s.x:764+(s.x-733)*.55)*scale,w-1536*scale,0);
  oy=clamp(compact?h*.58-s.y*scale:h*.5-(508+(s.y-599)*.34)*scale,h-1024*scale,0);
  $('world').style.transform='translate('+ox+'px,'+oy+'px) scale('+scale+')';
  setPos(hero,s);
  const pin=$('mini').querySelector('.you');
  if(pin){pin.style.left=s.x/15.36+'%';pin.style.top=s.y/10.24+'%'}
}
function toast(msg,ms=1950){
  clearTimeout(toastTimer);$('toast').innerHTML=msg;$('toast').classList.add('show');
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),ms);
}
function effect(pos,text,color='#ffed74',cls='float'){
  let el=document.createElement('div');el.className=cls;el.textContent=text;
  el.style.color=color;setPos(el,pos);el.style.zIndex=1900;
  $('world').append(el);setTimeout(()=>el.remove(),1050);
}
function gain(gold,xp,gems=0,potions=0){
  s.gold+=gold;s.xp+=xp;s.gems+=gems;s.potions+=potions;
  let lvl=s.level;
  while(s.xp>=need()){
    s.xp-=need();s.level++;s.hp=maxHP();
  }
  if(s.level!==lvl){
    audio.play('level');effect(point(s.x,s.y-135*unit),'升级！ Lv.'+s.level,'#fff4a6');
  }else audio.play('coin');
  update();
}
function cancel(){
  route=[];destination=null;travelTo=null;fighting=null;chain=false;
  $('path').replaceChildren();$('route').style.display='none';
}
function release(){
  keys.clear();padId=null;joy=point(0,0);$('thumb').style.transform='';
}
// Ground boundaries in the original 1536 × 1024 art coordinates.
function walkable(x,y){
  if(village()){
    if(x>1298)return y>=474&&y<=528&&x<=1440;
    if(x<137||y>860||y<372)return false;
    if(x<245&&(y<454||y>553))return false;
    if(x<430&&y<412)return false;
    if(x>1000&&y<406)return false;
    if(x>1190&&(y<451||y>764))return false;
    if(y>785 && (x<365||x>1100))return false;
    return !(x<375 && y>606);
  }
  if(x<199)return x>=112&&y>=482&&y<=551;
  return x<1351&&y>310&&y<858&&!(x<330&&y>775)&&!(x>1140&&y>778);
}
function clearLine(p,q){
  const n=Math.ceil(dist(p,q)/10);
  for(let i=1;i<=n;i++) if(!walkable(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false;
  return true;
}
// Small grid search, then combine visible segments to keep tap-to-walk smooth.
function pathTo(q){
  if(clearLine(s,q))return [q];
  let queue=[point(s.x,s.y)],seen=new Set(),best=queue[0];
  const step=22;
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(dist(p,q)<dist(best,q))best=p;
    if(dist(p,q)<32&&clearLine(p,q)){best={...q,prev:p};break;}
    const x=Math.round(p.x/step)*step,y=Math.round(p.y/step)*step;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const b=point(x+dx*step,y+dy*step),k=b.y*1600+b.x;
      if(seen.has(k)||!walkable(b.x,b.y))continue;
      seen.add(k);b.prev=p;queue.push(b);
    }
  }
  const list=[];
  while(best.prev){
    list.unshift(point(best.x,best.y));
    let t=best.prev;
    while(t.prev&&clearLine(t.prev,best))t=t.prev;
    best=t;
  }
  return list;
}
function paintPath(){
  const parent=$('path');parent.replaceChildren();
  let p=s;
  for(let q of route){
    let n=dist(p,q)/35;
    for(let i=1;i<n;i++){
      let d=document.createElement('i');d.className='dot';
      setPos(d,point(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n));parent.append(d);
    }
    p=q;
  }
  if(route.length){
    let d=document.createElement('i');d.className='ripple';setPos(d,p);parent.append(d);
  }
}
function nearest(test){
  return actors.filter(a=>!a.dead&&a!==pet&&test(a)).sort((a,b)=>dist(s,a)-dist(s,b))[0];
}
function aim(id,auto=false){
  cancel();
  if(id==='journal')return journal();
  let area=base.village.some(e=>e[0]===id)?'village':'meadow';
  chain=auto;
  if(area!==s.area){
    travelTo=id;id=village()?'east':'west';
  }
  let a=nearest(v=>id==='slime'||id==='flower'?v.id.startsWith(id):v.id===id);
  if(!a){
    cancel();toast('附近的伙伴还没回来，稍等片刻');return;
  }
  let q=point(a.x,a.y);
  if(a.kind==='well')q=point(398,716);
  else if(a.kind!=='portal'){
    let dx=s.x-a.x,dy=s.y-a.y;
    let r=(a.size*.46+50)*unit;
    if(dist(a,s)<r+8){interact(a);return}
    // Approach from the side to keep the two characters legible.
    q=point(a.x+(dx>0?1:-1)*r,a.y+clamp(dy*.25,-22,48));
    if(!walkable(q.x,q.y))q=point(a.x+(dx>0?-1:1)*r,a.y+14);
  }
  destination=a;route=pathTo(q);paintPath();
  if(auto||travelTo)$('route').style.display='block';
  if(!route.length)interact(a);
}
function travel(){
  const next=travelTo,auto=chain;
  cancel();busy=true;audio.play('travel');$('fade').style.opacity=1;
  setTimeout(()=>{
    if(village()){s.area='meadow';s.x=239;s.y=521;face=1;}
    else{s.area='village';s.x=1210;s.y=508;face=-1;}
    loadArea();$('fade').style.opacity=0;
    toast(placeNames[s.area],1000);
    busy=false;if(next)aim(next,auto);
  },190);
}
function interact(a){
  destination=null;route=[];$('path').replaceChildren();$('route').style.display='none';
  face=s.x>a.x?-1:1;
  hero.style.setProperty('--dir',face);
  if(a.kind==='portal')return travel();
  if(a.hp){fighting=a;hitAt=time+1.12;return;}
  cancel();
  if(a.kind==='npc')audio.play('talk');
  switch(a.id){
    case 'elder':return elder();
    case 'smith':return smith();
    case 'florist':return florist();
    case 'cat':
      audio.play('cat');
      if(!s.cat){s.cat=true;gain(0,10,5);renderActors();toast('摸了摸小花猫，发现了 5 颗晶石！')}
      else toast('小花猫蹭了蹭你的手。');
      break;
    case 'chest':
      s.chest=true;gain(240,0,10,2);renderActors();
      return panel('村庄宝箱','<p>箱底压着一张字条：「愿每个出发的人，都能平安回家。」</p>'+rewards(240,0,10,2),[['close','收下礼物']],'chest');
    case 'well':
      s.hp=maxHP();audio.play('heal');
      if(!s.well){s.well=true;gain(0,0,0,1);toast('井水恢复了生命，获得药水 ×1')}
      else toast('清凉的井水恢复了全部生命');
      update();break;
    default:
      if(a.id.startsWith('flower')){
        s.picked.push(a.id);audio.play('coin');
        if(s.picked.length===3)s.side=2;
        renderActors();toast(s.side===2?'花束集齐了，去找莉莉吧！':'风铃花 +1');
      }
  }
}
function usePotion(){
  if(s.hp===maxHP())return toast('生命值已满');
  if(!s.potions)return toast('药水用完了，可以去找花匠莉莉购买');
  s.potions--;const n=Math.min(maxHP()-s.hp,80);s.hp+=n;
  audio.play('heal');effect(point(s.x,s.y-110),'+'+n,'#88ff91');update();
}
function swing(){
  if(time<swipeAt)return;
  swipeAt=time+.58;
  hero.classList.remove('strike');void hero.offsetWidth;hero.classList.add('strike');
  setTimeout(()=>hero.classList.remove('strike'),320);
  effect(point(s.x+face*59,s.y-61),'','','slash');
  audio.play('slash');
  if(!fighting)return;
  const a=fighting,dmg=attack()+Math.floor(Math.random()*5);
  a.hp=Math.max(0,a.hp-dmg);
  a.el.querySelector('.tag i').style.width=a.hp/a.max*100+'%';
  a.el.classList.add('hurt');setTimeout(()=>a.el.classList.remove('hurt'),290);
  effect(point(a.x,a.y-a.size),'-'+dmg);
  if(a.hp===0){
    const boss=a.id==='king',auto=chain;
    a.dead=true;a.respawn=time+(boss?35:13);
    a.el.hidden=true;
    cancel();audio.play('win');
    if(boss&&s.main===4)s.main=5;
    if(!boss&&s.main===1&&++s.kills>=3)s.main=2;
    gain(boss?260:45,boss?75:22,boss?8:0);
    toast(boss?'击败史莱姆王！ 金币 +260　经验 +75':'金币 +45　经验 +22'+(s.main===2?'　回村复命吧！':''),1450);
    if(auto&&s.main===1)aim('slime',true);
  }
}
function combat(){
  const a=fighting;
  swing();
  if(!fighting||time<hitAt)return;
  hitAt=time+1.25;
  const dmg=a.id==='king'?27:9;
  s.hp=Math.max(0,s.hp-dmg);
  audio.play('hit');effect(point(s.x,s.y-96),'-'+dmg,'#ff7968');
  if(s.hp===0){
    cancel();s.hp=maxHP();s.area='village';s.x=733;s.y=599;loadArea();
    panel('回到风铃村','<p>村长把你带回了村子。休息后生命已恢复，任务进度和物品都保留了。</p><small>在战斗中点红色药水可恢复 80 点生命，也可以找布鲁强化装备。</small>',[['close','重新出发']],'potion');
  }else update();
}
function action(){
  if(fighting)return swing();
  const a=nearest(o=>o.hp||dist(o,s)<(o.kind==='well'?165:125*unit));
  if(a)aim(a.id);
  else {cancel();swing();}
}
function movement(){
  let dx=joy.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
  let dy=joy.y+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
  let len=Math.hypot(dx,dy);
  if(len>1){dx/=len;dy/=len;}
  return point(dx,dy);
}
function dash(){
  if(time<dashEnd)return;
  let v=movement();
  if(!v.x&&!v.y&&route.length){
    const q=route[0],d=dist(s,q)||1;
    v=point((q.x-s.x)/d,(q.y-s.y)/d);
  }
  cancel();
  dashVector=v.x||v.y?v:point(face,0);dodgeUntil=time+.18;dashEnd=time+2.5;
  audio.play('dash');
}
function tick(dt){
  time+=dt;
  let v=movement(),speed=290;
  if(time<dodgeUntil){v=dashVector;speed=870;}
  const manual=v.x||v.y;
  if(manual&&(route.length||fighting||chain))cancel();
  if(route.length){
    let t=route[0],d=dist(s,t);
    if(d<speed*dt+1){
      s.x=t.x;s.y=t.y;route.shift();paintPath();
      if(!route.length&&destination)interact(destination);
    }else {
      v=point((t.x-s.x)/d,(t.y-s.y)/d);
      if($('path').firstChild?.className==='dot'){
        const dot=$('path').firstChild;
        if(Math.hypot(parseFloat(dot.style.left)-s.x,parseFloat(dot.style.top)-s.y)<14)dot.remove();
      }
    }
  }
  const moving=!!(v.x||v.y);
  if(moving!==walking){walking=moving;hero.classList.toggle('walk',moving);}
  if(moving){
    if(Math.abs(v.x)>.08)face=Math.sign(v.x);
    const x=s.x+v.x*speed*dt,y=s.y+v.y*speed*dt;
    if(!manual||walkable(x,s.y))s.x=x;
    if(!manual||walkable(s.x,y))s.y=y;
    if(time-lastFoot>.32){audio.play('step');lastFoot=time;}
    if(time-lastSave>1){save();lastSave=time;}
    if(manual&&(village()?s.x>=1423:s.x<140)&&!busy)travel();
  }
  hero.style.setProperty('--dir',face);
  if(fighting)combat();
  if(pet){
    const d=dist(s,pet);
    if(d>86){
      pet.x+=(s.x-pet.x)*dt*4;pet.y+=(s.y-pet.y)*dt*4;
      setPos(pet.el,pet);pet.el.style.setProperty('--dir',s.x>pet.x?1:-1);
    }
  }
  for(let a of actors){
    if(a.dead&&a.respawn<=time&&available(a.id)&&dist(a,s)>100){
      a.hp=a.max;a.el.hidden=false;a.dead=false;a.el.querySelector('.tag i').style.width='100%';update();
    }
  }
  const cd=$('dash').querySelector('b');
  if(cd.textContent||dashEnd>time)cd.textContent=time<dashEnd?(dashEnd-time).toFixed(1):'';
  camera();
}
// Sun motes and drifting blossom petals.
const air=$('air').getContext('2d');
const flecks=Array.from({length:78},(_,i)=>({u:Math.random(),v:Math.random(),r:Math.random(),petal:i%3===1}));
function weather(){
  air.clearRect(0,0,w,h);
  for(let i=0;i<(compact?31:78);i++){
    const f=flecks[i],t=time*(.45+f.r*.62);
    const x=(f.u*(w+60)+Math.sin(t+i)*17+t*23)%(w+60)-30;
    const y=(f.v*(h+60)+t*(f.petal?36:8)+18*Math.cos(t+i)+60)%(h+60)-30;
    air.save();air.translate(x,y);air.rotate(t*2+i);
    air.globalAlpha=f.petal?.78:.48+.4*Math.sin(t*2.6+i);
    air.fillStyle=f.petal?'#ffb6be':'#ffffbf';
    air.beginPath();
    if(f.petal)air.ellipse(0,0,(4+f.r*3)*ui,2.7*ui*Math.abs(Math.cos(i+t)),0,0,Math.PI*2);
    else{air.shadowBlur=7;air.shadowColor='#ffff54';air.arc(0,0,(f.r*2+1)*ui,0,Math.PI*2);}
    air.fill();air.restore();
  }
}
function loop(ms){
  let dt=Math.min(.05,(ms-frameTime)/1000);frameTime=ms;
  if($('modal').hidden&&!busy){tick(dt);weather();}
  requestAnimationFrame(loop);
}
function btn(action,label,cls=''){
  return '<button class="'+cls+'" data-act="'+action+'">'+label+'</button>';
}
function panel(title,html,buttons=[],image=''){
  release();hero.classList.remove('walk');walking=false;
  $('toast').classList.remove('show');
  $('paper').innerHTML='<h2>'+(image?pic(icon(image)):'')+title+'</h2>'+btn('close','×','close')+
    '<div class="content">'+html+'</div>'+(buttons.length?'<div class="choose">'+buttons.map(b=>btn(...b)).join('')+'</div>':'');
  $('modal').hidden=false;
}
function closePanel(){$('modal').hidden=true;}
function rewards(gold,xp,gems=0,bottles=0){
  const r=[['coin',gold],['gem',gems],['potion',bottles]];
  return '<div class="rewards">'+r.filter(([,n])=>n).map(([id,n])=>'<span>'+pic(icon(id))+'×'+n+'</span>').join('')+(xp?'<span>经验 +'+xp+'</span>':'')+'</div>';
}
function row(src,text,info='',action=''){
  return '<div class="row">'+(src?pic(src):'')+'<div>'+text+'<small>'+info+'</small></div>'+action+'</div>';
}
function speech(id,text){return '<div class="speaker">'+pic(art(id))+'<p>'+text+'</p></div>';}
function elder(){
  let text,extra='',buttons;
  switch(s.main){
    case 0:
      text='欢迎来到风铃村，小枫！桥那头的芽芽史莱姆最近总来偷吃花苗。能替我去草甸赶走三只吗？';
      extra='<small>前往微风草甸，击败 3 只芽芽史莱姆</small>'+rewards(300,45,10);
      buttons=[['close','再逛逛','alt minor'],['accept','接取任务']];break;
    case 2:
      text='好身手！花苗终于保住了。不过，草甸深处的石门还在发出怪声……去找布鲁，他有件礼物给你。';
      extra=rewards(300,45,10);buttons=[['report','领取奖励']];break;
    case 5:
      text='石门安静下来了，风铃声又传遍了山谷。瞧，这只小芽芽一路跟着你回来啦！今后就让它陪你旅行吧。';
      extra=rewards(500,100,30)+row(art('slime'),'跟随伙伴 · 芽芽','可在角色面板切换跟随');
      buttons=[['finish','成为风铃守护者']];break;
    case 6:
      text='多亏了你，村里人又能安心种花了。旅途累了就常回来看看，井边永远有一瓢清水等着你。';
      buttons=[['close','回头见']];break;
    default:
      text=['','点一下主线任务，就能循着小路前往草甸。战斗时别忘了喝药水！','','铁匠布鲁就在村子西边，去看看他为你准备的礼物吧。','史莱姆王守在草甸东北角的遗迹前。带上药水，小心些。'][s.main];
      buttons=[['main','前往任务地点']];
  }
  panel('村长·奥林',speech('elder',text)+extra,buttons);
}
function smith(){
  if(s.main===3){
    return panel('铁匠·布鲁',speech('smith','奥林都跟我说了！这把风铃长剑就交给你了。沿小路走到草甸的石门前，去会会那位史莱姆王吧！')+
      row(icon('sword'),'风铃长剑','攻击力 +7　·　立即装备'),[['equip','装备长剑']]);
  }
  if(!s.weapon)return panel('铁匠·布鲁',speech('smith','听，铁锤声是不是很像风铃？等你帮村长解决了草甸上的麻烦，我就送你一把新剑。'),[['main','查看主线']]);
  const cost=400*s.weapon;
  panel('铁匠·布鲁',speech('smith','把剑交给我吧！每次强化可以提升 7 点攻击力。')+row(icon('sword'),weapon(),s.weapon===4?'已强化至最高等级':'需要 '+cost+' 金币、5 晶石')+rewards(s.gold,0,s.gems),
  s.weapon<4?[['upgrade','强化装备']]:[['close','回头见']]);
}
function florist(){
  let text=['想给村长送一束花吗？草甸上有三丛粉红色风铃花，帮我摘来，我给你做些旅行用的药水！','花瓣带着星光的就是风铃花。还差 '+(3-s.picked.length)+' 丛！','好漂亮的花束！村长一定很喜欢。这些药水请收好，记得在战斗时用哦。','风铃花开得正好，来补充一点药水吧！'][s.side];
  let buttons=[[['sideAccept','接取委托']],[['side','去采花']],[['bouquet','交付花束']],[]][s.side];
  panel('花匠·莉莉',speech('florist',text)+(s.side===3?'':rewards(160,40,0,3))+row(icon('potion'),'生命药水','50 金币 / 瓶　·　持有 '+s.potions,btn('buy','购买','alt')),buttons);
}
function stats(){
  panel('角色','<div class="speaker">'+pic(art('hero'))+'<div><h3>小枫　Lv.'+s.level+'</h3><small>'+(s.main===6?'风铃守护者':'见习冒险家')+'</small>生命　'+s.hp+' / '+maxHP()+'<br>攻击　'+attack()+'<br>经验　'+s.xp+' / '+need()+'</div></div>'+
    row(icon('sword'),weapon(),s.weapon?'已装备　·　攻击力 +'+s.weapon*7:'已装备　·　初始装备',s.weapon?btn('go:smith','强化'):'')+
    (s.main===6?row(art('slime'),'芽芽','旅行伙伴',btn('pet',s.pet?'休息':'跟随')):''),[],'hero');
}
function bag(){
  panel('旅行背包',row(icon('coin'),'金币　× '+s.gold,'用于购买药水和强化装备')+row(icon('gem'),'晶石　× '+s.gems,'用于强化装备')+
    row(icon('potion'),'生命药水　× '+s.potions,'每瓶恢复 80 点生命',s.potions&&s.hp<maxHP()?btn('use','使用'):btn('go:florist','补给','alt'))+
    row(icon('sword'),weapon(),'已装备',btn('hero','查看','alt'))+
    (s.picked.length&&s.side!==3?row(icon('flower'),'风铃花　× '+s.picked.length,'莉莉的委托物品'):'')+
    (s.chest?'':'<small>听说村里的草地上藏着一个宝箱。</small>'),[],'bag');
}
function journal(){
  let a=task(false),b=task(true);
  panel('任务手册',row(icon('scroll'),'主线 · '+a.title,a.goal,s.main===6?'✓':btn('main','前往'))+
    row(icon('flower'),'支线 · '+b.title,b.goal,s.side===3?'✓':btn('side','前往','alt'))+
    '<h3>村庄探索　'+[s.chest,s.well,s.cat].filter(Boolean).length+'/3</h3>'+
    [['chest','打开村庄宝箱'],['well','在井边喝水'],['cat','摸摸小花猫']].map(([id,name])=>row('',name,'',s[id]?'✓':btn('go:'+id,'寻找','alt'))).join(''),[],'journal');
}
function atlas(area=s.area){
  const tabs=Object.keys(placeNames).map(a=>btn('map:'+a,placeNames[a],area===a?'':'alt')).join('');
  let targets=base[area].filter(([id,,,,,kind])=>available(id)&&kind!=='portal'&&(!id.startsWith('slime')||id==='slime1')&&(!id.startsWith('flower')||id===base.meadow.find(e=>e[0].startsWith('flower')&&available(e[0]))?.[0]));
  panel('区域地图','<div class="tabs">'+tabs+'</div><div class="atlas" style="background-image:url('+background(area)+')">'+pins(area)+'</div>'+
    '<small>蓝色箭头是你，选择下方地点自动寻路。</small><div class="maplist">'+targets.map(([id,,,,name])=>btn('go:'+id.replace(/\d/g,''),pic(id==='well'?icon('potion'):imgFor(id))+name)).join('')+'</div>',
    area!==s.area?[['go:'+(village()?'east':'west'),'前往'+placeNames[area]]]:[],'map');
}
function settings(){
  panel('游戏设置',row('','背景音乐','',btn('music',s.music?'开启':'关闭',s.music?'':'alt'))+row('','游戏音效','',btn('sound',s.sound?'开启':'关闭',s.sound?'':'alt'))+
    '<h3>冒险指南</h3><small>拖动摇杆或点地面移动。点角色交谈，点任务自动寻路。剑按钮可与附近目标互动，或追击最近的怪物。移动可中断战斗。<br>键盘支持 WASD / 方向键移动，空格互动，Shift 冲刺，Q 喝药。</small>'+
    row('','风铃物语','进度自动保存在此浏览器',btn('reset','重新开始','alt')));
}
function focusQuest(side){
  s.tracking=side?'side':'main';renderActors();aim(task().target,true);
}
function advance(step,msg){
  s.main=step;s.tracking='main';audio.play('quest');renderActors();toast(msg);
}
function act(id){
  if(busy)return;
  audio.unlock();
  if(!['action','heal','dash'].includes(id))audio.play('click');
  if(id.startsWith('map:'))return atlas(id.slice(4));
  if(id.startsWith('go:')){closePanel();aim(id.slice(3),true);return;}
  switch(id){
    case 'action':return action();
    case 'heal':return usePotion();
    case 'dash':return dash();
    case 'stop':return cancel();
    case 'hero':return stats();
    case 'bag':return bag();
    case 'journal':return journal();
    case 'map':return atlas();
    case 'track':return aim(task().target,true);
    case 'settings':return settings();
    case 'music':s.music=!s.music;audio.music(s.music);save();return settings();
    case 'sound':s.sound=!s.sound;audio.sound(s.sound);save();return settings();
    case 'reset':return panel('重新开始','清除本机的冒险进度，重新回到风铃村吗？此操作无法撤销。',[['settings','取消','alt'],['confirm','清除进度']]);
    case 'confirm':s={...initial,picked:[]};save();location.reload();return;
    case 'upgrade':
      if(s.gold<400*s.weapon||s.gems<5)return panel('材料不足','击败史莱姆可获得金币，击败史莱姆王还会掉落晶石。',[['close','知道了']]);
      s.gold-=400*s.weapon;s.gems-=5;s.weapon++;audio.play('level');update();return smith();
    case 'buy':
      if(s.gold<50)return panel('金币不足','在草甸击败史莱姆可以获得金币。',[['close','知道了']]);
      s.gold-=50;s.potions++;audio.play('coin');update();return florist();
    case 'pet':s.pet=!s.pet;renderActors();return stats();
    case 'use':usePotion();return bag();
  }
  closePanel();
  switch(id){
    case 'main':return focusQuest(false);
    case 'side':return focusQuest(true);
    case 'accept':advance(1,'任务已接取，点击左上角任务自动寻路');break;
    case 'report':gain(300,45,10);advance(3,'奖励已领取，去拜访铁匠布鲁吧！');break;
    case 'equip':s.weapon=1;s.hp=maxHP();advance(4,'已装备风铃长剑　攻击力 +7');break;
    case 'finish':
      s.pet=true;gain(500,100,30);advance(6,'新手村主线完成');
      panel('风铃村的守护者',speech('slime','芽芽加入了队伍！主线已完成，你还可以探索村庄、帮助花匠，或再去草甸挑战史莱姆王。'),[['close','自由探索'],['journal','任务手册','alt']],'journal');break;
    case 'sideAccept':s.side=1;s.tracking='side';audio.play('quest');renderActors();toast('已接取委托，前往草甸采花吧');break;
    case 'bouquet':s.side=3;s.tracking='main';gain(160,40,0,3);renderActors();toast('委托完成　药水 +3　金币 +160');break;
  }
}

$('world').addEventListener('click',e=>{
  if(busy||!$('modal').hidden)return;
  audio.unlock();
  const actor=e.target.closest('[data-id]');
  if(actor)return aim(actor.dataset.id);
  cancel();
  let q=point((e.clientX-ox)/scale,(e.clientY-oy)/scale);
  route=pathTo(q);paintPath();
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]');
  if(btn)act(btn.dataset.act);
  else if(e.target===$('modal'))closePanel();
});
function joystick(e){
  if(e.pointerId!==padId)return;
  const r=$('stick').getBoundingClientRect();
  const dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2;
  const m=Math.max(Math.hypot(dx,dy),r.width*.27);
  joy=point(dx/m,dy/m);
  $('thumb').style.transform='translate('+joy.x*40+'px,'+joy.y*40+'px)';
}
$('pad').onpointerdown=e=>{
  if(busy)return;
  audio.unlock();e.preventDefault();padId=e.pointerId;
  $('pad').setPointerCapture(padId);joystick(e);
};
$('pad').onpointermove=joystick;
$('pad').onlostpointercapture=e=>{if(e.pointerId===padId)release();};
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k==='escape'){if(!$('modal').hidden)closePanel();else cancel();return;}
  if(!$('modal').hidden||busy)return;
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  audio.unlock();
  if([' ','shift','q'].includes(k)){
    e.preventDefault();act(k===' '?'action':k==='shift'?'dash':'heal');
  }else keys.add(k);
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',release);
window.addEventListener('resize',resize);
window.addEventListener('contextmenu',e=>e.preventDefault());
audio.music(s.music);audio.sound(s.sound);
loadArea();
requestAnimationFrame(loop);
const preload=new Image();preload.src=background(village()?'meadow':'village');
