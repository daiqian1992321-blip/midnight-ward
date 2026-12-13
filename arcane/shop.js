'use strict';
// The gift hall is entirely local. Each tier grants the simulated face value
// as VIP points, even when the gem payout is doubled on its first claim.
const giftHall = (() => {
  let tab = 0;
  const cap = vipNeed.length - 1;
  const vipGear = {3:2, 6:5, 9:6, 12:3, 15:4};
  const img = (id, cls='') => '<img class="'+cls+'" src="'+ico(id)+'" alt="">';
  const line = (id, count) => '<span class="hallLoot">'+img(id)+num(count)+'</span>';
  const button = (action, text, cls='hallGold', off=false) =>
    '<button type="button" class="'+cls+'" data-a="shop:'+action+'"'+(off?' disabled':'')+'>'+text+'</button>';
  const month = {gem:500,keys:2}, permanent = {gem:888,keys:3};
  const offer = v => ({gem:v*(S.packs.includes(v)?10:20),keys:Math.ceil(v/128)});
  const all = () => tiers.reduce((sum,v)=>{
    const r=offer(v);return {gem:sum.gem+r.gem,keys:sum.keys+r.keys,p:sum.p+v};
  },{gem:0,keys:0,p:0});
  const bundle = () => ({gem:offer(648).gem+9*6480,keys:60,p:6480});
  const vipGift = i => ({gem:200*i,keys:i,shard:100*i,slot:vipGear[i]});

  function hallHTML(){
    const v=vip(), need=vipNeed[v+1], left=vipNeed[v];
    const pending=v-S.claimed;
    const pct=v===cap?100:(S.points-left)*100/(need-left);
    const status=v===cap?'已满级 · '+fmt(S.points)+' 积分':num(S.points)+' / '+num(need)+' 积分';
    const claim=pending>0?button('vip','领 '+pending+' 档奖励'):button('tab:2','查看礼遇','hallNavy');
    return '<div class="shop">'+
      '<div class="hallBanner">'+img('crown','hallCrown')+
        '<div class="hallProgress"><div><strong>VIP '+v+'</strong><small>'+status+'</small></div>'+
        '<span><b style="width:'+pct+'%"></b></span></div>'+claim+
      '</div>'+
      '<div class="hallTabs">'+['钻石礼包','双卡特权','VIP 礼遇'].map((label,i)=>
        button('tab:'+i,label+((i===0&&!S.first||i===1&&dailyDue()||i===2&&pending)?'<i></i>':''),i===tab?'hallSelected':'')
      ).join('')+'</div>'+
      (tab===0?packsHTML():tab===1?cardsHTML():vipHTML(v,pending))+'</div>';
  }
  function packsHTML(){
    const initial=!S.points;
    const first=S.first?'':'<div class="hallPromo">'+img('staff')+
      '<div><b>首次领取 · 星耀雷鸣法杖</b><small>'+(initial?'含 6 档礼包 · ':'')+'高评分自动装备</small></div>'+
      button('first','免费领')+'</div>';
    const bulk=(a,title,r)=>button(a,img(a==='multi'?'chest':'gift')+
      '<span>'+title+'<small>钻石 +'+num(r.gem)+'</small><small>钥匙 '+r.keys+' · '+num(r.p)+' 分</small></span>','hallBulk');
    return first+
      '<div class="hallNote">单机免费模拟 · 无需支付 · 可无限领取</div>'+
      '<div class="hallTwo">'+bulk('all','全档各领一次',all())+bulk('multi','648 档 × 10',bundle())+'</div>'+
      '<div class="hallHint">每档首次钻石翻倍，档位数同时计入 VIP 积分。<br>每点积分送 100 金币，首次领礼包解锁幼龙。</div>'+
      '<div class="hallTwo">'+tiers.map(v=>{
        const r=offer(v),twice=!S.packs.includes(v);
        return button('pack:'+v,
          '<span class="hallTier">'+v+' 档'+(twice?'<em>首次双倍</em>':'')+'</span>'+
          '<span class="hallAmount">'+line('gem',r.gem)+line('key',r.keys)+'</span>'+
          '<span class="hallTake">免费领取</span>','hallPack');
      }).join('')+'</div>';
  }
  function cardsHTML(){
    const active=cardActive();
    const due=dailyDue();
    const days=active?Math.ceil((S.card-now())/86400000):0;
    const card=(icon,title,desc,r,act,label,has)=>
      '<div class="hallCard">'+img(icon)+'<div><b>'+title+'</b><small>'+desc+'</small>'+
      '<div class="hallDaily">每日 '+line('gem',r.gem)+line('key',r.keys)+'</div></div>'+
      button(act,label,'hallGold',has)+'</div>';
    return '<div class="hallNote">双卡免费激活 · 叠加生效 · 到期可再领</div>'+
      card('star','星辰月卡','战斗金币 +35%',month,'month',active?'剩 '+days+' 天':'领 30 天',active)+
      card('wings','永恒祝福','攻击 +12% · 离线 +16 小时',permanent,'forever',S.forever?'已永久生效':'永久激活',S.forever)+
      button('daily',due?'领取今日福利':(active||S.forever?'今日已领取':'先激活任一张卡'),'hallGold hallFull',!due)+
      '<div class="hallHint">每日零点按本机时间刷新。钥匙可开装备宝箱。<br>月卡从领取当天算起，无自动续期。</div>';
  }
  function vipHTML(v,pending){
    return '<div class="hallNote">每升一级，以下加成叠加一层</div>'+
      '<div class="hallPerks">'+[['攻击',6,'%'],['生命',4,'%'],['战斗经验',6,'%'],['战斗金币',8,'%'],['离线收益',10,'%'],['离线时长',1,'小时']].map(([label,inc,unit])=>
        '<span>'+label+'<b>+'+inc+unit+'</b></span>').join('')+'</div>'+
      '<div class="hallHint">当前共 '+v+' 层，每 3 级送一件星耀雷鸣套装部件。<br>星耀装备按领取时的等级生成，高评分自动装备。</div>'+
      button('vip',pending?'一键领取 '+pending+' 档奖励':'暂无可领取奖励','hallGold hallFull',!pending)+
      '<div class="hallList">'+vipNeed.slice(1).map((need,j)=>{
        const i=j+1,g=vipGift(i);
        return '<div class="hallRow'+(v>=i&&S.claimed<i?' hallReady':'')+'"><div><b>VIP '+i+'</b><small>'+num(need)+' 分</small></div>'+
          '<div><div class="hallDaily">'+line('gem',g.gem)+line('key',g.keys)+line('shard',g.shard)+'</div>'+
          (g.slot?'<div class="hallGear">'+img(slots[g.slot])+'星耀 · 雷鸣'+names[g.slot]+'</div>':'')+'</div>'+
          '<small>'+(S.claimed>=i?'已领取':v>=i?'可领取':'未达成')+'</small></div>';
      }).join('')+'</div>';
  }

  function rewardModal(title,lines,details=''){
    modal(title,'<div class="shop hallReward">'+img('gift','hallRewardIcon')+
      '<div class="hallSummary">'+lines.join('')+'</div>'+details+'</div>',
      '<button data-a="close">收下</button>');
  }
  function giveGear(slot){
    const item=makeItem(5,slot,playerLevel(),0);
    receive(item);
    const equipped=better(item)&&equip(item);
    return '<div class="hallGear">'+img(slots[slot])+'星耀 · '+itemName(item)+'<small>'+(equipped?'已装备':'已入背包')+'</small></div>';
  }
  function claimPacks(list,first=false){
    const old=vip(),unlock=!S.points;
    let gems=0,keys=0,points=0;
    for(const val of list){
      const [g,k]=pack(val);
      gems+=g;keys+=k;points+=val;
    }
    const gains=[line('gem',gems),line('key',keys),line('coin',points*100)];
    let extra=unlock?'<div class="hallGear">'+img('pet')+'幼龙伙伴已解锁</div>':'';
    if(first){S.first=true;extra+=giveGear(0);}
    if(list.length===1&&!first&&!unlock&&vip()===old){
      toast('钻石 +'+num(gems)+'　宝箱钥匙 +'+keys+'　积分 +'+points);return;
    }
    if(!list.length)gains.length=0;
    const promotion=vip()>old?'VIP '+old+' → VIP '+vip():points?'VIP 积分 +'+num(points):'';
    if(promotion)extra+='<div class="hallNote">'+promotion+'</div>';
    rewardModal(first?'星耀法杖降临':'礼包已到账',gains,extra);
  }
  function claimVIP(){
    const v=vip();
    if(v<=S.claimed)return;
    let gem=0,keys=0,shard=0,extra='';
    const count=v-S.claimed;
    while(S.claimed<v){
      const g=vipGift(++S.claimed);
      gem+=g.gem;keys+=g.keys;shard+=g.shard;
      if(g.slot)extra+=giveGear(g.slot);
    }
    S.gem+=gem;S.keys+=keys;S.shard+=shard;
    rewardModal('领取 '+count+' 档 VIP 礼遇',[line('gem',gem),line('key',keys),line('shard',shard)],extra);
  }
  // Keep each daily entitlement separate when the second card is activated
  // after today's first claim. S.daily also drives the shared HUD indicator.
  function claimDaily(){
    if(!dailyDue())return;
    const today=day();
    let gem=0,keys=0;
    if(cardActive()&&S.monthDay!==today){gem+=month.gem;keys+=month.keys;S.monthDay=today;}
    if(S.forever&&S.permanentDay!==today){gem+=permanent.gem;keys+=permanent.keys;S.permanentDay=today;}
    S.daily=today;
    S.gem+=gem;S.keys+=keys;
    if(gem)rewardModal('每日福利已到账',[line('gem',gem),line('key',keys)]);
  }
  function act(a,n){
    if(a==='tab'){if([0,1,2].includes(n))tab=n;return;}
    switch(a){
      case 'pack':if(!tiers.includes(n))return;claimPacks([n]);break;
      case 'multi':claimPacks(Array(10).fill(648));break;
      case 'all':claimPacks(tiers);break;
      case 'first':if(S.first)return;claimPacks(S.points?[]:[6],true);break;
      case 'vip':if(vip()<=S.claimed)return;claimVIP();break;
      case 'month':{
        if(cardActive())return;
        const end=new Date(now());end.setHours(0,0,0,0);end.setDate(end.getDate()+30);
        S.card=end.getTime();S.daily='';toast('月卡已激活，战斗金币 +35%');break;
      }
      case 'forever':
        if(S.forever)return;
        S.forever=true;S.daily='';toast('永恒祝福已激活，攻击加成 +12%');break;
      case 'daily':if(!dailyDue())return;claimDaily();break;
      default:return;
    }
    sfx.play('claim');
  }
  return {html:hallHTML,act};
})();
function shopHTML(){return giftHall.html();}
function shopAction(a,n){giftHall.act(a,Number(n));}
