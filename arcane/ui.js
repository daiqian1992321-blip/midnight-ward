'use strict';
let tab='gear',paused=false,dirty=true,selectedSlot=0,selectedSet=0,skillSlot=1,sortBy='score',toastTimer,noticeTimer,dropTimer;
const pages=['gear','skill','forge','rift','shop'];
const img=(url,cls='')=>'<img class="'+cls+'" src="'+url+'" alt="">';
const icon=(id,cls='')=>img(ico(id),cls);
const btn=(a,t,cls='')=>'<button class="'+cls+'" data-a="'+a+'">'+t+'</button>';
const gold=(a,t)=>btn(a,t,'gold'),blue=(a,t)=>btn(a,t,'blue');
const pay=(id,n)=>'<span class="pay">'+icon(id)+fmt(n)+'</span>';
const badge='<i class="dot"></i>';
const text=(t,cl='')=>'<span class="'+cl+'">'+t+'</span>';
const title=t=>'<h3>'+t+'</h3>';
const hint=t=>'<p class="hint">'+t+'</p>';
const qa=(q,t)=>'<span style="color:'+colors[q]+'">'+t+'</span>';
const viewSlot=(g,body,cls='')=>'<span class="slot q'+g.q+' '+cls+'" style="--q:'+colors[g.q]+'">'+icon(slots[g.slot])+body+'</span>';
function lootSlot(g,cl=''){
 return btn('item:'+g.id,viewSlot(g,'<i>Lv.'+g.lv+'</i>'+(better(g)?'<b class="up">↑</b>':'')+(g.lock?'<b class="locked">◆</b>':'')),cl);
}
function displayPower(){return icon('swords')+'<span>战力</span><strong>'+num(A.power)+'</strong>'}
function hpColor(old){
 if(old!==A.power){
  const gain=A.power-old;
  addFx('dmg',mx()+52*U,my()-64*U,gain>0?'#84ff92':'#ff9773',1.25,{text:'战力 '+(gain>0?'+':'')+fmt(gain),dx:0});
 }
}
function banner(t){
 clearTimeout(noticeTimer);$('notice').innerHTML='<span>'+t+'</span>';noticeTimer=setTimeout(()=>$('notice').innerHTML='',1850);
}
function toast(t){
 const o=$('toast');o.innerHTML=t;o.classList.add('on');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>o.classList.remove('on'),1900);
}
function showDrop(g){
 const r=$('recent');
 r.innerHTML=icon(slots[g.slot])+qa(g.q,itemName(g));r.classList.add('new');
 clearTimeout(dropTimer);dropTimer=setTimeout(()=>r.classList.remove('new'),1700);
}
function modal(t,body,footer=''){
 paused=true;$('mt').innerHTML=t;$('mc').innerHTML=body;$('mf').innerHTML=footer;
 $('mf').hidden=!footer;$('modal').hidden=false;$('mc').scrollTop=0;
}
function closeModal(){paused=false;$('modal').hidden=true;}
function stageUI(){
 const label=inRift()?'深渊秘境 · '+S.rift+' 层':chapter()+'-'+((S.stage-1)%5+1)+'　'+realms[realm()];
 $('stage').innerHTML='<b>'+label+'</b><div>'+(isBoss()?'首领挑战':[0,1,2].map(j=>'<i class="'+(j<=S.wave?'lit':'')+'"></i>').join(''))+'</div>';
 $('challenge').querySelector('span').textContent=inRift()?'离开秘境':isBoss()?'返回刷怪':'挑战首领';
 $('challenge').querySelector('img').src=pic(inRift()?'reaper':'dragon');
}
function casting(){
 $('casting').innerHTML=S.loadout.map((id,i)=>btn('cast:'+i,img(spell(id))+'<i></i><b></b>','cast')).join('');
 Array.from($('casting').children).forEach((el,i)=>el.setAttribute('aria-label',spells[S.loadout[i]][0]));
}
function hud(){
 $('hp').style.width=clamp(B.hp/A.hp*100,0,100)+'%';$('mp').style.width=B.mp+'%';
 $('xpbar').firstElementChild.style.width=S.xp/maxXP()*100+'%';
 const boss=alive().find(e=>e.boss);
 $('bossbar').hidden=!boss;
 if(boss){
   $('bossbar').firstElementChild.textContent=bossNames[boss.id]+' · '+Math.ceil(B.timeout)+'s';
   $('bossbar').querySelector('i i').style.width=boss.hp/boss.max*100+'%';
 }
 $('combo').hidden=B.combo<3;
 $('combo').firstElementChild.textContent=B.combo;
 for(let j=0;j<5;j++){
  const el=$('casting').children[j],left=B.cd[j];
  el.children[1].style.setProperty('--cd',clamp(left/cd(j)*360,0,360)+'deg');
  el.children[2].textContent=left>.18?(left>=1?Math.ceil(left):left.toFixed(1)):'';
  el.classList.toggle('ready',!el.children[2].textContent);
 }
}
function refreshHUD(){
 $('lv').textContent='Lv.'+S.lv;
 $('vip').querySelector('i').textContent='VIP '+vip();
 $('wallet').innerHTML=[['coin',S.gold,'forge'],['gem',S.gem,'shop'],['shard',S.shard,'forge']].map(([id,n,a])=>btn(a,pay(id,n))).join('');
 $('speed').textContent='×'+S.speed;$('auto').textContent=S.auto?'自动':'手动';$('auto').classList.toggle('on',S.auto);
 $('free').classList.toggle('red',hasGift());$('idle').classList.toggle('red',S.idle>60);
 document.querySelector('nav').innerHTML=pages.map((p,i)=>btn(p,icon(['armor','orb','anvil','portal','gift'][i])+
  text(['装备','技能','锻造','秘境','福利'][i])+(p==='shop'&&hasGift()||p==='gear'&&S.bag.some(better)?badge:''),p===tab?'sel':'')).join('');
}
function gearHTML(){
 const col=start=>'<div class="col">'+S.gear.slice(start,start+4).map((g,i)=>btn('item:'+g.id,viewSlot(g,'<i>+'+S.plus[g.slot]+'</i>'+(S.bag.some(b=>b.slot===g.slot&&better(b))?badge:'')))).join('')+'</div>';
 return '<div id="gearView"><div class="gearTop">'+btn('stats',displayPower(),'power')+btn('stats','属性详情 ›','link')+'</div>'+
 '<div class="wardrobe">'+col(0)+
 '<div id="doll"><div class="sigil"></div><div class="runeRing">✧</div>'+(vip()>=5?icon('wings','wings'):'')+img(pic('mage'),'mage')+
 btn('sets','<em>✦</em> 套装 '+A.n.filter(n=>n>=2).length+' <em>✦</em>','sets')+
 '</div>'+col(4)+'</div>'+
 '<div class="lineActions">'+blue('wear','一键穿戴')+gold('improve','一键强化')+'</div>'+
 '<div class="bagHead">'+btn('bag',icon('bag')+'背包 <small>'+S.bag.length+'</small> ›','bagLink')+btn('autoGear','自动设置','link')+btn('salvage','分解','link')+'</div>'+
 '<div class="preview">'+S.bag.slice(0,6).map(g=>lootSlot(g)).join('')+Array.from({length:Math.max(0,6-S.bag.length)},()=>btn('bag','<span class="slot empty">＋</span>')).join('')+'</div></div>';
}
function skillHTML(){
 const j=skillSlot,id=S.loadout[j],data=spells[id],cost=skillCost(j);
 return title('法术编排')+
  '<div class="skills">'+S.loadout.map((s,i)=>btn('skillSlot:'+i,img(spell(s))+text('Lv.'+S.levels[i])+'<small>'+skillTypes[i]+'</small>',j===i?'lit':'')).join('')+'</div>'+
  '<div class="tile"><div class="split"><strong>'+data[0]+'</strong><small>'+cd(j).toFixed(2)+' 秒　魔力 '+(data[2]*(S.runes[j]===2?.5:1))+'</small></div>'+
  hint(data[3])+(j===3&&id==='shield'?'':hint('系数 '+Math.round(spellPower(j)*100)+'%　·　预计伤害 '+fmt(A.atk*spellPower(j))))+
  '<div class="lineActions">'+(choices[j].length>1?blue('switch:'+j,'换为'+spells[choices[j].find(s=>s!==id)][0]):'')+gold('skillUp:'+j,'升级 '+pay('coin',cost))+'</div></div>'+
  title('镶嵌符文')+'<div class="lineActions">'+runes.map((r,i)=>btn('rune:'+i,r,i===S.runes[j]?'gold':'dim')).join('')+'</div>'+hint(runeDesc[S.runes[j]])+
  title('被动天赋')+S.passive.map((v,i)=>'<div class="row"><div>'+['魔力增幅','元素洞察','坚韧灵魂'][i]+'　Lv.'+v+hint(['攻击加成 +3.5%','暴击率 +1.5%','生命加成 +5%'][i]+' / 级')+'</div>'+blue('passive:'+i,v===20?'已满级':'提升 '+pay('gem',(v+1)*35))+'</div>').join('')+
  hint('自动模式会依次释放已就绪的法术。手动模式下仅自动普攻，点战斗区技能可以自行施法。');
}
const skillCost=j=>Math.floor(380*S.levels[j]**1.38);
function forgeHTML(){
 return title('星耀铸炉')+'<div class="tile chest">'+icon('chest')+'<div><strong>秘藏宝箱</strong>　'+pay('key',S.keys)+hint('十连至少一件神话。优先消耗钥匙，每缺一把消耗 100 钻石。')+'</div></div>'+
 '<div class="lineActions">'+blue('open:1','开一次')+gold('open:10','十连开箱')+'</div>'+
 title('定向打造')+'<div class="slotGrid">'+slots.map((id,i)=>btn('select:'+i,icon(id)+text(names[i]),selectedSlot===i?'chosen':'')).join('')+'</div>'+
 '<div class="lineActions">'+sets.map((t,i)=>btn('set:'+i,t,i===selectedSet?'blue':'dim')).join('')+'</div>'+
 hint('打造指定部位的套装装备，保底传说，30% 神话，5% 星耀。物品等级随角色和秘境成长。')+
 '<div class="lineActions">'+gold('craft','打造 '+sets[selectedSet]+names[selectedSlot]+'　'+pay('shard',150))+'</div>'+
 title('装备强化')+hint('强化保留在部位上。点装备可以单件强化、锁定和洗练词缀。')+
 '<div class="lineActions">'+blue('improve','全部 +1')+gold('ten','全部 +10')+'</div>';
}
function riftHTML(){
 const m=(S.rift+1)%3;
 return title('深渊秘境')+'<div class="riftScene" style="background-image:linear-gradient(90deg,#080e22d9,#0b184149),url('+scene(maps[m])+')">'+img(pic(['reaper','demon','dragon'][S.rift%3]))+'<div><b>第 '+S.rift+' 层</b>'+hint(realms[m]+'　限时 42 秒')+gold('enter',inRift()?'离开秘境':'进入挑战')+'</div></div>'+
 '<div class="tile">首通奖励<div class="prizes">'+pay('gem',100+S.rift*20)+pay('key',2)+pay('shard',100)+'</div>'+hint('击败首领必掉神话或更高品质的装备。通关后提高掉落装备的等级下限，并返回主线。')+'</div>'+
 title('契约伙伴')+'<div class="row pet">'+icon('pet')+'<div><b>星灵幼龙　'+(S.pet?S.pet+' 星':'未契约')+'</b>'+hint('每 3.3 秒释放雷击，每星提高 2.5% 攻击。')+'</div></div>'+
 '<div class="lineActions">'+(S.pet?blue('pet',S.petOn?'隐藏外观':'显示外观')+gold('petUp',S.pet>=20?'已满星':'升星 '+pay('gem',S.pet*100)):gold('shop','在福利领取幼龙'))+'</div>'+
 title('主线历程')+hint('第 '+chapter()+' 章　'+realms[realm()]+'　·　每章 4 关小怪和 1 关首领。可直接挑战当前章节首领，挑战失败会回到普通关卡继续刷装备。');
}
const sections={gear:gearHTML,skill:skillHTML,forge:forgeHTML,rift:riftHTML,shop:shopHTML};
function pageDraw(reset=false){
 const top=reset?0:$('page').scrollTop;
 $('page').dataset.page=tab;
 $('page').innerHTML=sections[tab]();
 $('page').scrollTop=top;
}
function sync(force=false){
 recalc();B.hp=Math.min(B.hp,A.hp);refreshHUD();
 if(force||['gear','rift','forge'].includes(tab))pageDraw();
 dirty=false;save();
}
function bag(){
 const sorted=S.bag.slice().sort((a,b)=>sortBy==='score'?score(b)-score(a):sortBy==='q'?b.q-a.q:b.id-a.id);
 modal('装备背包 · '+S.bag.length,'<div class="lineActions">'+['score','q','new'].map((s,i)=>btn('sort:'+s,['评分','品质','最新'][i],s===sortBy?'blue':'dim')).join('')+'</div>'+
 '<div class="inventory">'+sorted.map(g=>lootSlot(g)).join('')+'</div>'+hint('绿箭头代表评分更高。背包超出 150 件会自动回收低评分的非锁定普通装备，保留神话、星耀和各部位最高评分装备。'),
 blue('salvage','批量分解')+gold('wear','一键穿戴'));
}
function item(id){
 let g=S.gear.concat(S.bag).find(v=>v.id===id);if(!g)return closeModal();
 const is=S.gear.includes(g),idx=g.slot,old=S.gear[idx],delta=score(g)-score(old);
 const line=(t,v)=>'<div class="split">'+t+'<b>'+v+'</b></div>';
 modal(qa(g.q,quality[g.q]+' · '+itemName(g)),
 '<div class="itemHead">'+viewSlot(g,'<i>+'+S.plus[idx]+'</i>')+'<div>Lv.'+g.lv+'　'+(is?'已穿戴':'背包中')+hint('评分 '+num(score(g))+'　'+(is?'':text((delta>0?'+':'')+delta,delta>0?'green':'redText')))+'</div>'+btn('lock:'+id,g.lock?'已锁定':'锁定','dim')+'</div>'+
 '<div class="tile">'+line(offence(idx)?'攻击力':'生命值','+'+num(value(g)*(offence(idx)?1:8)))+(is?'':line('当前穿戴',qa(old.q,itemName(old))+' · '+score(old)))+'</div>'+
 (g.attrs.length?title('随机词缀')+g.attrs.map(([j,v],i)=>'<div class="row">'+traits[j]+' +'+v+(j===4?'':'%')+btn('reroll:'+g.id+':'+i,'洗练 '+pay('shard',18),'dim')+'</div>').join(''):'')+
 title(sets[g.set]+'套装 · '+A.n[g.set]+' 件')+setLines(g.set)+hint('强化绑定部位，每级提高基础属性 8.5%。洗练会替换选中的词缀。'),
 (is?blue('improve:'+idx,S.plus[idx]>=60?'已满级':'强化 '+pay('coin',upgradeCost(idx)))+gold('boost:'+idx,'强化 +10'):blue('break:'+id,'分解 '+pay('shard',breakdown(g)))+gold('equip:'+id,'穿戴')));
}
function setLines(i){
 return setsText[i].map((t,j)=>'<p class="'+(A.n[i]>=j*2+2?'green':'hint')+'">'+(j*2+2)+' 件 · '+t+'</p>').join('');
}
function setsPanel(){modal('套装共鸣',sets.map((name,i)=>title(name+' · '+A.n[i]+' 件')+setLines(i)).join(''),gold('forge','定向打造'))}
function stats(){
 let t=[['角色等级','Lv.'+S.lv],['升级经验',num(S.xp)+' / '+num(maxXP())],['攻击力',num(A.atk)],['最大生命',num(A.hp)],['暴击率',Math.round(A.crit*100)+'%'],['暴击伤害',Math.round(A.cdmg*100)+'%'],['技能急速',Math.round((A.haste-1)*100)+'%'],['击中回复',A.heal],['元素加成',Math.round((A.element-1)*100)+'%'],['最高伤害',num(S.stats.high)],['消灭敌人',num(S.stats.kills)],['传说以上掉落',num(S.stats.legend)]];
 modal('星渊法师','<div class="power">'+displayPower()+'</div><div class="tile">'+t.map(([k,v])=>'<div class="split">'+k+'<b>'+v+'</b></div>').join('')+'</div>',blue('sets','查看套装')+gold('skill','技能编排'));
}
const eligible=g=>!g.lock&&score(g)<=score(S.gear[g.slot])&&g.q<4;
function salvage(){
 const safe=S.bag.filter(eligible);
 modal('批量分解',hint('只分解评分不高于已穿戴装备的物品。保留锁定、神话和星耀装备，分解后无法复原。')+
 [0,1,2,3].map(q=>{
 const list=safe.filter(g=>g.q<=q);
 return '<div class="row">'+qa(q,quality[q]+'及以下')+'　'+list.length+' 件'+blue('salvageTo:'+q,'分解 '+pay('shard',list.reduce((n,g)=>n+breakdown(g),0)))+'</div>'
 }).join(''),gold('bag','查看背包'));
}
function settingRow(t,a,v){return '<div class="row">'+t+btn(a,v?'已开启':'已关闭',v?'blue':'dim')+'</div>'}
function autoGear(){
 modal('自动整理',settingRow('自动穿戴高评分掉落','toggle:wear',S.wear)+title('自动分解低评分掉落')+
 '<div class="lineActions">'+['关闭','精良','稀有','史诗'].map((t,i)=>btn('autoQ:'+i,t,i===S.salvage?'blue':'dim')).join('')+'</div>'+hint('分解所选品质及以下的低评分战斗掉落。手动开箱与定向打造不受影响。')+hint('自动穿戴和一键穿戴会选取提升评分且不降低总战力的装备，可能改变套装效果。'),gold('close','确定'));
}
function settings(){
 modal('游戏设置',settingRow('背景音乐','toggle:music',S.music)+settingRow('战斗音效','toggle:sound',S.sound)+settingRow('打击震动','toggle:shake',S.shake)+
 title('星渊法师 · 单机版')+hint('战斗全自动进行。先一键穿戴，再点福利领取星耀法杖与免费礼包。锻造可以十连开箱，秘境首领必掉神话装备。关闭自动后，点击技能手动释放。')+
 hint('所有礼包免费，无真实支付。'+(storageOK?'存档保存在此浏览器，清理站点数据会丢失进度。':'存档不可用，请检查浏览器是否允许本地存储。')),
 blue('export','导出存档')+blue('import','导入')+btn('reset','重置','dim'));
}
function idle(){
 const [g,x,d,n]=idleRewards(),t=Math.floor(S.idle);
 modal('挂机宝箱','<div class="center">'+icon('chest','bigIcon')+'<h3>已积累 '+Math.floor(t/3600)+' 时 '+Math.floor(t/60)%60+' 分 '+t%60+' 秒</h3></div>'+
 '<div class="prizes">'+pay('coin',g)+pay('shard',d)+'经验 '+fmt(x)+'　装备 ×'+n+'</div>'+hint('在线和离线均持续积累，最多 '+(8+vip()+(S.forever?16:0))+' 小时。每分钟增加一件装备，最多存放 20 件。'),gold('collect','全部领取'));
}
function openChest(n){
 let need=Math.max(0,n-S.keys)*100;
 if(S.gem<need)return shortage('钻石');
 S.gem-=need;S.keys=Math.max(0,S.keys-n);
 const arr=Array.from({length:n},(_,i)=>makeItem(Math.max(rollQ(),n===10&&i===n-1?4:2+rand(2)),rand(8),playerLevel()+rand(4)+1));
 rewardLoot(arr,'秘宝降临');
}
function rewardLoot(items,msg){
 items.forEach(g=>receive(g));sfx.play('rare');
 modal(msg,'<div class="drawList">'+items.map((g,i)=>'<div style="--i:'+i+'">'+lootSlot(g)+qa(g.q,quality[g.q])+'</div>').join('')+'</div>'+hint('轻触物品查看属性。已收入背包。'),blue('bag','查看背包')+gold('wear','一键穿戴'));
}
function shortage(what){toast(what+'不足，前往福利领取免费礼包')}
function restore(raw){
 let o=JSON.parse(raw),d=newGame();
 const finite=(n,max=1e14)=>Number.isFinite(n)&&n>=0&&n<=max;
 for(let k of Object.keys(d)){
  if(typeof d[k]==='number'&&!finite(o[k]))throw Error();
  if(typeof d[k]==='boolean'&&typeof o[k]!=='boolean')throw Error();
  if(Array.isArray(d[k])&&!Array.isArray(o[k]))throw Error();
  if(typeof d[k]==='string'&&typeof o[k]!=='string')throw Error();
  d[k]=o[k];
 }
 const valid=(n,max)=>Number.isInteger(n)&&finite(n,max);
 if(!d.lv||!d.stage||!d.rift||!valid(d.lv,500000)||!valid(d.stage,1e6)||!valid(d.rift,1e6)||d.xp>=maxXPFor(d.lv)||![1,2,3].includes(d.speed))throw Error();
 if(d.loadout.length!==5||d.loadout.some((v,i)=>!choices[i].includes(v)))throw Error();
 for(const [a,l,max] of [[d.plus,8,60],[d.passive,3,20],[d.levels,5,100],[d.runes,5,2]]){
  if(a.length!==l||a.some(n=>!valid(n,max)))throw Error();
 }
 if(d.gear.length!==8||d.gear.some((g,i)=>g.slot!==i))throw Error();
 for(let g of [...d.gear,...d.bag]){
  if(!valid(g.slot,7)||!valid(g.set,2)||!valid(g.id,1e14)||!valid(g.lv,1e7)||!valid(g.q,5)||!Array.isArray(g.attrs)||g.attrs.some(([i,v])=>!valid(i,6)||!valid(v,1e4)))throw Error();
 }
 if(!['kills','legend','high'].every(k=>finite(d.stats[k])))throw Error();
 d.log=[];d.monthDay=String(o.monthDay||'');d.permanentDay=String(o.permanentDay||'');
 localStorage.setItem(key,JSON.stringify(d));S=d;location.reload();
}
function maxXPFor(l){return 60+l*22}
function handle(code){
 const [a,b,z]=code.split(':'),n=Number(b),old=A.power;
 if(a==='cast'){cast(n,true);return}
 sfx.play('click');
 if(a==='shop'&&b){shopAction(b,Number(z));sync(true);hpColor(old);return;}
 if(pages.includes(a)){
   closeModal();tab=a;pageDraw(true);refreshHUD();return;
 }
 switch(a){
  case 'stats':return stats();
  case 'close':return closeModal();
  case 'settings':return settings();
  case 'sets':return setsPanel();
  case 'bag':return bag();
  case 'sort':sortBy=b;return bag();
  case 'item':return item(n);
  case 'autoGear':return autoGear();
  case 'idle':return idle();
  case 'salvage':return salvage();
  case 'drops':return modal('最近掉落',S.log.map(o=>'<div class="split">'+qa(o.q,o.name)+'<small>Lv.'+o.lv+'</small></div>').join('')||hint('正在等待第一次掉落…'),gold('bag','查看背包'));
  case 'toggle':
    S[b]=!S[b];sfx.sound(S.sound);sfx.music(S.music);save();return b==='wear'?autoGear():settings();
  case 'autoQ':S.salvage=n;save();return autoGear();
  case 'speed':S.speed=S.speed%3+1;toast('战斗速度 ×'+S.speed);break;
  case 'auto':S.auto=!S.auto;toast(S.auto?'自动施法已开启':'点技能图标施法，普通攻击仍然自动进行');break;
  case 'boss':
    if(inRift()){restartBattle();break;}
    S.stage=isBoss()?S.stage-1:chapter()*5;S.wave=0;restartBattle();break;
  case 'enter':
    restartBattle(inRift()?'story':'rift');toast(inRift()?'进入秘境 · 第 '+S.rift+' 层':'已返回主线');break;
  case 'pet':S.petOn=!S.petOn;break;
  case 'petUp':
   if(S.pet>=20)return toast('已满星');
   if(S.gem<S.pet*100)return shortage('钻石');
   S.gem-=S.pet*100;S.pet++;sfx.play('level');levelBurst('幼龙升星！');break;
  case 'skillSlot':skillSlot=n;break;
  case 'skillUp':
   if(S.levels[n]>=100)return toast('技能已满级');
   if(S.gold<skillCost(n))return shortage('金币');
   S.gold-=skillCost(n);S.levels[n]++;sfx.play('level');toast('法术提升至 Lv.'+S.levels[n]);break;
  case 'switch':
   S.loadout[n]=choices[n].find(id=>id!==S.loadout[n]);B.cd[n]=0;casting();break;
  case 'passive':
   if(S.passive[n]>=20)return toast('天赋已满级');
   if(S.gem<(S.passive[n]+1)*35)return shortage('钻石');
   S.gem-=(S.passive[n]+1)*35;S.passive[n]++;sfx.play('level');break;
  case 'rune':S.runes[skillSlot]=n;B.cd[skillSlot]=0;sfx.play('equip');break;
  case 'wear':{
    const count=bestGear();
    closeModal();if(!count)return toast('暂无能提升战力的高分装备');
    sfx.play('equip');levelBurst('穿戴 '+count+' 件装备');tab='gear';break;
  }
  case 'lock':case 'break':case 'equip':case 'reroll':{
   let g=S.gear.concat(S.bag).find(x=>x.id===n);if(!g)return;
   if(a==='lock'){g.lock=!g.lock;save();return item(n)}
   if(a==='reroll'){
    if(g.lock)return toast('请先解锁这件装备');
    if(S.shard<18)return shortage('碎片');
    const attr=rollTrait(g,g.attrs.filter((_,i)=>i!==Number(z)).map(v=>v[0]));
    S.shard-=18;g.attrs[Number(z)]=attr;sfx.play('forge');sync(true);item(n);toast('洗练获得 '+traits[attr[0]]+' +'+attr[1]+(attr[0]===4?'':'%'));return;
   }
   if(!S.bag.includes(g))return;
   if(a==='break'){
    if(g.lock)return toast('这件装备已锁定');
    if(better(g)||g.q>=3)return modal('确认分解',hint('这件装备评分较高或品质珍贵，分解后无法恢复。'),blue('item:'+n,'保留')+gold('confirmed:'+n,'确认分解'));
    recycle(g);S.bag.splice(S.bag.indexOf(g),1);sfx.play('gold');bag();
   }else{equip(g);sfx.play('equip');closeModal();}
   break;
  }
  case 'confirmed':{
   const g=S.bag.find(g=>g.id===n);
   if(g&&!g.lock){recycle(g);S.bag.splice(S.bag.indexOf(g),1);}
   bag();break;
  }
  case 'salvageTo':{
   let count=0,d=S.shard;
   S.bag=S.bag.filter(g=>{if(g.q<=n&&eligible(g)){count++;recycle(g);return false}return true});
   if(!count)return toast('暂无符合条件的装备');
   sfx.play('gold');toast('分解 '+count+' 件，碎片 +'+(S.shard-d));closeModal();break;
  }
  case 'improve':case 'ten':case 'boost':{
   let count=0;
   const targets=b===undefined?S.plus.map((_,i)=>i):[n];
   for(let step=0;step<(a==='improve'?1:10);step++){
    targets.sort((i,j)=>S.plus[i]-S.plus[j]);
    for(let i of targets)if(improve(i))count++;
   }
   if(!count)return targets.every(i=>S.plus[i]>=60)?toast('装备已满级'):shortage('金币');
   sfx.play('forge');toast('强化成功　累计提升 '+count+' 级');levelBurst('强化成功');
   if(b!==undefined)item(S.gear[n].id);break;
  }
  case 'collect':{
   const [g,x,d,count]=idleRewards();
   if(!g)return toast('稍后再来领取吧');
   S.idle=0;S.gold+=g;S.shard+=d;levelXP(x);
   if(count)rewardLoot(Array.from({length:count},()=>makeItem(rollQ(),rand(8),playerLevel())),'挂机收获');
   else closeModal();
   toast('金币 +'+fmt(g)+'　经验 +'+Math.floor(x*(1+vip()*.06))+'　碎片 +'+fmt(d));sfx.play('gold');break;
  }
  case 'open':openChest(n);break;
  case 'select':selectedSlot=n;break;
  case 'set':selectedSet=n;break;
  case 'craft':
   if(S.shard<150)return shortage('碎片');
   S.shard-=150;sfx.play('forge');
   {const p=Math.random();rewardLoot([makeItem(p<.05?5:p<.35?4:3,selectedSlot,playerLevel()+3,selectedSet)],'打造成功');}break;
  case 'export':{
   save();const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));
   link.download='星渊法师-Lv'+S.lv+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return;
  }
  case 'import':return modal('读取存档',hint('选择本游戏导出的 JSON 存档，确认后会替换此浏览器的进度。')+'<input id="importFile" type="file" accept=".json,application/json">',blue('settings','取消')+gold('read','确认导入'));
  case 'read':{
   let file=$('importFile').files[0];if(!file||file.size>10000000)return toast('请选择有效的存档文件');
   file.text().then(restore).catch(()=>toast('存档格式不正确，原进度已保留'));return;
  }
  case 'reset':return modal('重新冒险',hint('将永久清除这个浏览器里的法师进度、装备和礼包记录。可先在设置里导出存档。'),blue('settings','取消')+btn('confirm','确认重置','dim'));
  case 'confirm':S=newGame();localStorage.removeItem(key);resetting=true;location.reload();return;
 }
 sync(true);hpColor(old);
 if(['wear','improve','boost','ten','equip'].includes(a)){
  $('gearView')?.classList.add('upgraded');
 }
}
let resetting=false;
document.addEventListener('pointerdown',()=>sfx.unlock(),{passive:true});
document.addEventListener('click',ev=>{
 const button=ev.target.closest('[data-a]');
 if(button)handle(button.dataset.a);
 else if(ev.target===$('modal'))closeModal();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeModal();
 if(paused||e.repeat)return;
 if('12345'.includes(e.key))cast(Number(e.key)-1,true);
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hideTime=now();if(!resetting)save()}
 else{if(hideTime)idleFor((now()-hideTime)/1000);hideTime=0;prev=0;}
});
window.addEventListener('pagehide',()=>{if(!resetting)save()});
window.addEventListener('resize',sizeField);
setInterval(()=>{if(!document.hidden&&!resetting){save();refreshHUD()}},5000);
async function init(){
 sfx.sound(S.sound);sfx.music(S.music);
 sizeField();casting();spawn(true);sync(true);hud();
 $('recent').innerHTML=icon('bag')+text('掉落记录');
 await Promise.race([cacheArt(),new Promise(res=>setTimeout(res,5000))]);
 renderField(0);$('load').hidden=true;requestAnimationFrame(frame);
 if(!fresh&&S.idle>60)banner('欢迎归来 · 挂机宝箱可领取');
}
init();
