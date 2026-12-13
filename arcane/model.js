'use strict';
const $=id=>document.getElementById(id);
const pathOf=p=>window.resources?.[p]||p;
const pic=p=>pathOf('art/'+p+'.png');
const ico=p=>pic('ico/'+p);
const spell=p=>pathOf('art/spells/'+p+'.webp');
const scene=p=>pathOf('art/'+p+'.webp');
const clamp=(n,x,y)=>Math.max(x,Math.min(y,n)),rand=n=>Math.floor(Math.random()*n),pick=a=>a[rand(a.length)];
const num=n=>Math.floor(n).toLocaleString('en-US');
const fmt=n=>n>=1e8?(n/1e8).toFixed(2)+'亿':n>=1e4?(n/1e4).toFixed(n>=1e6?0:2)+'万':num(n);
const slots=['staff','hat','robe','gloves','tome','amulet','ring','boots'];
const names=['法杖','法帽','法袍','护手','魔典','吊坠','指环','长靴'];
const quality=['精良','稀有','史诗','传说','神话','星耀'];
const colors=['#58e897','#4db6ff','#c282ff','#ffb63e','#ff5967','#ffe986'];
const sets=['雷鸣','烬火','凛冬'];
const setsText=[
 ['闪电伤害提高 45%','每次闪电攻击追加一次连锁落雷','雷击时恢复 15 点魔力'],
 ['火焰伤害提高 45%','火弹额外分裂成两枚','陨星造成双倍伤害'],
 ['冰霜伤害提高 45%','每次冰锥命中触发范围冰爆','所有技能冷却缩短 25%']
];
const traits=['暴击率','暴击伤害','攻击加成','技能急速','击中回复','生命加成','元素增伤'];
const spells={
 fire:['炽焰弹',.82,0,'发射火弹，命中回复 16 魔力并点燃敌人。',1.05],
 zap:['连锁雷霆',2.8,30,'雷电在敌人间跳跃，对同一目标最多再弹射一次。',2.45],
 ice:['极寒冰锥',5.3,0,'穿刺全部敌人，使其冻结 1.5 秒。',2.9],
 void:['引力黑洞',7.6,0,'吸拢全场敌人，施加 4 秒易伤，使其多承受 35% 伤害。',2.6],
 meteor:['末日星落',12,0,'陨石雨轰击全场，留下持续燃烧的余烬。',7.5],
 nova:['天穹裁决',10,0,'召唤圣光贯穿战场，必定暴击。',5.1],
 storm:['风暴之眼',2.5,25,'召唤飓风，造成三段范围伤害并击退敌人。',2.4],
 shield:['寒星护体',7,0,'冰盾环绕，回复 20% 生命并获得 3 秒无敌。',0]
};
const choices=[['fire'],['zap','storm'],['ice'],['void','shield'],['meteor','nova']];
const skillTypes=['基础','核心','掌控','掌控','终极'];
const runes=['强击','回响','迅捷'], runeDesc=['伤害提高 50%，护盾额外回复 10%','追加一次 70% 效果的施法','冷却缩短 32%，魔力消耗减半'];
const tiers=[6,12,18,30,68,98,128,198,328,648];
const vipNeed=[0,6,30,68,128,198,328,648,998,1500,2200,3200,4800,6800,9800,12800];
const key='astral-mage-local-v1';
const now=()=>Date.now();
function newGame(){
 return {lv:1,xp:0,gold:26800,gem:1280,shard:360,stage:1,wave:0,rift:1,fallen:0,
  bag:[],gear:[],plus:Array(8).fill(0),id:0,loadout:choices.map(a=>a[0]),runes:[0,0,0,0,0],levels:[1,1,1,1,1],passive:[0,0,0],
  points:0,packs:[],claimed:0,first:false,card:0,forever:false,daily:'',pet:0,petOn:true,keys:3,
  speed:1,auto:true,wear:false,salvage:0,sound:true,music:false,shake:true,
  last:now(),idle:0,idleDrop:0,log:[],seen:false,pity:0,stats:{kills:0,legend:0,high:0}};
}
let S=newGame(),fresh=true;
try{let data=localStorage.getItem(key);if(data){Object.assign(S,JSON.parse(data));fresh=false;}}catch{}
let storageOK=true;
function save(){S.last=now();try{localStorage.setItem(key,JSON.stringify(S))}catch{storageOK=false}}
const vip=()=>vipNeed.filter(n=>S.points>=n).length-1;
const maxXP=()=>60+S.lv*22;
const powerScale=l=>1+.16*(l-1)+.002*(l-1)**2;
const baseItem=g=>Math.floor([16,10,13,11,14,9,11,8][g.slot]*powerScale(g.lv)*[1,1.4,2,3,4.4,6][g.q]);
const offence=i=>[0,3,4,6].includes(i);
const itemName=g=>sets[g.set]+'·'+names[g.slot];
const value=g=>Math.round(baseItem(g)*(1+.085*S.plus[g.slot]));
const breakdown=g=>[2,5,13,32,75,140][g.q];
function rollTrait(g,exclude=[]){
 let id=pick(traits.map((_,i)=>i).filter(i=>!exclude.includes(i)));
 let v=Math.round([1,4,1,1,2,2,1][id]*(1+g.q*.65)*(1+Math.random()*.65));
 return [id,v];
}
function rollQ(){
 const p=Math.random()*100;
 return p<.24?5:p<1.3?4:p<7?3:p<28?2:p<68?1:0;
}
function makeItem(q=rollQ(),slot=rand(8),lv=S.lv,set=rand(3)){
 let g={id:++S.id,q,slot,lv,set,attrs:[],lock:false};
 for(let j=0;j<Math.min(3,Math.floor((q+1)/2));j++)g.attrs.push(rollTrait(g,g.attrs.map(a=>a[0])));
 return g;
}
if(fresh){
 S.gear=[2,1,1,0,2,1,0,1].map((q,i)=>makeItem(q,i,1,i%3));
 S.bag=[makeItem(3,0,2,0),makeItem(2,5,2,0),makeItem(1,2,1,1),makeItem(2,6,2,0),makeItem(1,3,1,1)];
}
function score(g){return Math.round(value(g)*6+g.attrs.reduce((n,[id,v])=>n+v*[3,.7,2,2,.5,1,2][id],0))}
function better(g){
 const old=S.gear[g.slot];
 if(score(g)<=score(old))return false;
 const prev=A;
 S.gear[g.slot]=g;recalc();const change=A.power-prev.power;
 S.gear[g.slot]=old;A=prev;
 return change>=0;
}
let A;
function recalc(){
 const t=Array(7).fill(0),n=[0,0,0];let atk=27+S.lv*6,hp=370+S.lv*65;
 for(let g of S.gear){
   if(offence(g.slot))atk+=value(g);else hp+=value(g)*8;
   n[g.set]++;g.attrs.forEach(([i,v])=>t[i]+=v);
 }
 const bonus=1+vip()*.06+S.passive[0]*.035+S.pet*.025+(S.forever?.12:0);
 atk=Math.round(atk*(1+t[2]/100)*bonus);
 hp=Math.round(hp*(1+t[5]/100)*(1+vip()*.04+S.passive[2]*.05));
 const crit=Math.min(.95,.19+t[0]/100+.015*S.passive[1]),cdmg=1.85+t[1]/100;
 const haste=1+Math.min(.85,t[3]/100),element=1+t[6]/100;
 const power=Math.floor((atk*13+hp*.54)*(1+crit*(cdmg-1))*haste*element*(1+S.levels.reduce((a,b)=>a+b-1,0)*.024+n.reduce((a,b)=>a+Math.floor(b/2),0)*.05));
 A={atk,hp,crit,cdmg,haste,element,heal:t[4],n,power};
}
recalc();
function levelXP(x){
 S.xp+=Math.floor(x*(1+vip()*.06));const old=S.lv;
 while(S.xp>=maxXP()){S.xp-=maxXP();S.lv++;}
 if(S.lv>old){
   recalc();battle.hp=A.hp;battle.mp=100;
   levelBurst('等级提升  Lv.'+S.lv);sfx.play('level');
 }
}
function idleFor(sec){
 const cap=(8+vip()+(S.forever?16:0))*3600;
 S.idle=Math.min(cap,S.idle+Math.max(0,sec));
}
if(!fresh)idleFor((now()-S.last)/1000);
const idleRewards=()=>{let v=Math.floor(S.idle*(1+S.stage*.055)*(1+vip()*.1));return [Math.floor(v*1.8),Math.floor(v*.12),Math.floor(v*.045),Math.min(20,Math.floor(S.idle/60))]};
function recycle(g){S.shard+=breakdown(g);S.gold+=g.lv*10+80*(1+g.q);}
function equip(g){
 const index=S.bag.indexOf(g);
 if(index<0)return false;
 S.bag[index]=S.gear[g.slot];S.gear[g.slot]=g;recalc();return true;
}
function bestGear(){
 let count=0;
 for(let i=0;i<8;i++){
  let g=S.bag.filter(x=>x.slot===i).sort((a,b)=>score(b)-score(a)).find(better);
  if(g&&better(g)){equip(g);count++;}
 }
 return count;
}
function receive(g,auto=false){
 S.log.unshift({q:g.q,name:itemName(g),lv:g.lv});S.log.length=Math.min(24,S.log.length);
 if(g.q>=3)S.stats.legend++;
 if(auto&&g.q<S.salvage&&score(g)<=score(S.gear[g.slot])){recycle(g);return;}
 S.bag.unshift(g);
 if(auto&&S.wear&&better(g))equip(g);
 if(S.bag.length>150){
  const best=S.gear.slice();
  for(const x of S.bag)if(score(x)>score(best[x.slot]))best[x.slot]=x;
  const safe=S.bag.filter(x=>!x.lock&&!best.includes(x)&&x.q<4).sort((a,b)=>score(a)-score(b));
  const removed=new Set(safe.slice(0,S.bag.length-150));
  if(removed.size){removed.forEach(recycle);S.bag=S.bag.filter(x=>!removed.has(x))}
 }
}
const upgradeCost=i=>Math.floor((S.plus[i]+1)**1.4*220);
function improve(i){
 const cost=upgradeCost(i);
 if(S.plus[i]>=60||S.gold<cost)return false;
 S.gold-=cost;S.plus[i]++;return true;
}
function cd(i){
 const id=S.loadout[i];
 return spells[id][1]/A.haste*(S.runes[i]===2?.68:1)*(A.n[2]>=6?.75:1);
}
function spellPower(i){
 let id=S.loadout[i],mult=1;
 if(id==='zap'&&A.n[0]>=2||['fire','meteor'].includes(id)&&A.n[1]>=2||id==='ice'&&A.n[2]>=2)mult=1.45;
 if(id==='meteor'&&A.n[1]>=6)mult*=2;
 return spells[id][4]*mult*(S.runes[i]===0?1.5:1)*(1+.13*(S.levels[i]-1))*A.element;
}
const cardActive=()=>S.card>now(),day=()=>new Date().toLocaleDateString('sv-SE');
const dailyDue=()=>S.daily!==day()&&(cardActive()||S.forever);
const hasGift=()=>vip()>S.claimed||(!S.first&&S.points>0)||dailyDue()||!S.points;
function pack(v){
 let twice=!S.packs.includes(v);if(twice)S.packs.push(v);
 let gems=v*(twice?20:10),keys=Math.ceil(v/128);
 S.points+=v;S.gem+=gems;S.keys+=keys;S.gold+=v*100;
 S.pet=Math.max(S.pet,1);
 return [gems,keys];
}
function recordGold(n){S.gold+=Math.round(n*(1+vip()*.08+(cardActive()?.35:0)));}
function playerLevel(){return Math.max(S.lv,1+Math.floor(S.stage*.68),S.rift*2-1)}
