'use strict';
const $=id=>document.getElementById(id),root=$('game'),dialog=$('overlay');
const icons={
  audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  settings:'<path d="M9.5 4l.6-2h3.8l.6 2 2.3 1.3 2.1-.5 2 3.4-1.5 1.6v4.4l1.5 1.6-2 3.4-2.1-.5-2.3 1.3-.6 2h-3.8l-.6-2-2.3-1.3-2.1.5-2-3.4 1.5-1.6V9.8L3.1 8.2l2-3.4 2.1.5z"/><circle cx="12" cy="12" r="3.4"/>',
  headphones:'<path d="M3 17v-5a9 9 0 0 1 18 0v5M3 13h4v8H5q-2 0-2-2zm18 0h-4v8h2q2 0 2-2z"/>',
  book:'<path d="M12 6Q8 3 2 5v15q5-2 10 1 5-3 10-1V5Q16 3 12 6v15"/>',
  files:'<path d="M3 6h18v4H3zM5 10v11h14V10m-10 4h6M5 3h14"/>',
  go:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',
  arrow:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  eye:'<path d="M1.5 12Q12-3 22.5 12 12 27 1.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v3"/>',
  door:'<path d="M3 21h18M5 21V3h14v18M12 3v18m-4-9h1m6 0h1"/>',
  cross:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  bed:'<path d="M2 5v15m20 0v-5H2m8 0V9h9q3 0 3 3v3"/><circle cx="6" cy="11" r="2"/>',
  screen:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-5 0h10"/>',
  back:'<path d="M4 12h16M4 12l7 7M4 12l7-7"/>',
  bulb:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 4h4"/>'
};
const icon=(k)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
const button=(a,t,c='',label='')=>'<button class="'+c+'" data-act="'+a+'" '+(label?'aria-label="'+label+'"':'')+'>'+t+'</button>';
const circle=(a,k,l)=>button(a,icon(k),'round',l);
const logo='<div class="brand"><svg viewBox="0 0 52 50" stroke="none" style="stroke:none;fill:currentColor"><path d="M26 0 2 42h6L26 10l12 21H26l3-5h2l-5-9L12 42h38L31 9l-3 5 13 23H21l2-3h20z" fill-rule="evenodd"/><path d="M1 46h42l-3 3H6z"/></svg><div>无限回廊<small>INFINITE LOOP</small></div></div>';
const key='ward.midnight.v1';
let data={sound:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,run:null,records:[],points:0,loops:0};
try{Object.assign(data,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
let r=data.run,scene='home',mutedWarning=false;
function save(){
  data.run=r;
  try{localStorage.setItem(key,JSON.stringify(data))}catch{if(!mutedWarning){toast('存档不可用，请勿关闭页面');mutedWarning=true}}
}
let toastID;
function toast(t){
  const el=$('toast'); el.textContent=t;el.classList.add('show');clearTimeout(toastID);
  toastID=setTimeout(()=>el.classList.remove('show'),2100);
}
const soundButton=()=>circle('sound',data.sound?'audio':'mute',data.sound?'关闭声音':'开启声音');
const tools=()=>'<div class="tools">'+soundButton()+circle('settings','settings','设置')+'</div>';
const brush=(action,t)=>button(action,t+icon('go'),'brush');
function home(){
  scene='home';root.scrollTop=0;
  const resume=r&&r.phase!=='done';
  root.innerHTML='<section class="home"><div class="hall"></div><header>'+logo+tools()+'</header><div class="menu"><div class="logotype"><div class="kicker"><i class="rule"></i>副本 01 · 废弃病院<i class="rule"></i></div><h1><img src="art/chars.webp" alt="零点查房"><span class="seal">试<br>玩</span></h1><p class="tagline">零点前，找出队伍里多出来的那个人。</p></div><div class="actions">'+brush(resume?'resume':'start',resume?'继续轮回':'进入轮回')+'<div class="links">'+button('records',icon('files')+'轮回档案')+'<i></i>'+button('guide',icon('book')+'生存指南')+'</div></div></div><footer><span class="hint">'+icon('headphones')+'建议佩戴耳机体验</span><span>DEMO &nbsp;V1.0</span></footer></section>';
}
function popup(title,html,eyebrow='无限回廊',back='close',cls=''){
  dialog.className=cls;
  dialog.innerHTML='<div class="panel"><div class="row"><div class="eyebrow">'+eyebrow+'</div>'+circle(back,'close','关闭')+'</div><h2>'+title+'</h2>'+html+'</div>';
  dialog.dataset.back=back;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function guide(){
  popup('生存指南','<div class="copy"><h3>先认清你的队友</h3><p>四个人里，只有三个人还活着。核对登记顺序和死亡记录，在电梯口留下那个冒牌货。</p><h3>把时间花在调查上</h3><p>切换地点，点发光的菱形查看物件。每调查一件新物品消耗 3 分钟。阅读、移动、开锁和翻看笔记不消耗时间。</p><h3>赶上最后一班电梯</h3><p>还要查清该去的楼层。可提前去电梯，零点会自动前往。笔记里有床位推演板，提交前仍能查看。卡住时，点笔记里的「提示」。</p><h3>轮回与奖励</h3><p>找回遗物可改变结局。结算后用奖励点兑换额外时间。新一轮的遇害者和入院顺序会重新抽取。</p></div>'+button('close','明白了','primary'))
}
const endings=['第四个人','地下长廊','生还者','带我回家'];
function records(){
  const unlocked=endings.filter((_,i)=>data.records.includes(i));
  popup('轮回档案','<div class="stats"><div>经历轮回<strong>'+data.loops+'</strong></div><div>收集结局<strong>'+unlocked.length+' / 4</strong></div><div>奖励点<strong>'+data.points+'</strong></div></div><div class="list">'+endings.map((e,i)=>'<div class="row"><span class="sub">0'+(i+1)+'</span><span>'+(data.records.includes(i)?e:'未解锁')+'</span>'+icon(data.records.includes(i)?'check':'lock')+'</div>').join('')+'</div>'+(r&&r.phase!=='done'?'<p class="sub">当前存档 · '+time()+'</p>'+button('restart','放弃本轮，重新开始','outline'):r?button('resume','查看上次结算','outline'):''));
}
function toggle(k,t){return button(k,t+'<span class="switch '+(data[k]?'on':'')+'"></span>','row setting')}
function settings(){
  popup('设置',toggle('sound','环境音与音效')+toggle('motion','动态光影与粒子')+'<p class="sub">游戏进度自动保存在当前浏览器中。</p>'+(scene!=='home'?button('home','保存并返回标题','outline'):'')+(r&&r.phase!=='done'?button('restart','重新开始','outline'):'')+button('close','返回游戏','primary'));
}
function act(a){
  const [cmd,arg]=a.split(':');
  if(cmd!=='sound')sfx.play('tap');
  if(['guide','settings','records'].includes(cmd))return ({guide,settings,records})[cmd]();
  if(cmd==='sound'||cmd==='motion'){
    data[cmd]=!data[cmd];save();
    if(cmd==='sound'){
      sfx.set(data.sound);sfx.play('tap');
      document.querySelectorAll('.round[data-act=sound]').forEach(el=>el.outerHTML=soundButton());
    }else applyMotion();
    if(dialog.open)settings();else toast(data.sound?'声音已开启':'声音已关闭');
    return;
  }
  if(cmd==='restart')return popup('重新开始？','<p>本轮调查进度将被清除。已收集的结局和剩余奖励点会保留。</p>'+button('start','确认重新开始','primary')+button('close','取消','outline'));
  if(cmd==="key")return keypress(arg);
  dialog.close();
  if(cmd==='home')return home();
  if(cmd!=='close')gameAction(cmd,arg);
}
let touched=false;
document.addEventListener('click',e=>{
  if(!touched){sfx.set(data.sound);touched=true}
  let el=e.target.closest('[data-act]');
  if(el)act(el.dataset.act);
  else if(e.target===dialog)act(dialog.dataset.back);
});
dialog.addEventListener('cancel',e=>{e.preventDefault();act(dialog.dataset.back)});
let animFrame;
function applyMotion(){
  document.body.classList.toggle('still',!data.motion);
  const canvas=$('dust'),ctx=canvas.getContext('2d');
  cancelAnimationFrame(animFrame);ctx.clearRect(0,0,canvas.width,canvas.height);if(!data.motion)return;
  canvas.width=innerWidth;canvas.height=innerHeight;
  const dots=Array.from({length:Math.min(106,innerWidth/12)},()=>[Math.random(),Math.random(),Math.random()*1.2+.3,Math.random()*6]);
  let last=0;
  function float(t){
    animFrame=requestAnimationFrame(float);if(t-last<41)return;last=t;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const [x,y,size,offset] of dots){
      ctx.beginPath();ctx.arc(x*canvas.width+16*Math.sin(offset+t/5018),(y*canvas.height+t*size*.005)%canvas.height,size,0,Math.PI*2);
      ctx.fillStyle='rgba(212,224,208,'+(.17+.14*Math.cos(offset+t/1354))+')';ctx.fill();
    }
  }animFrame=requestAnimationFrame(float)
}
addEventListener('resize',applyMotion);applyMotion();home();

const cast=['林栀','陈默','周远'],bands=[2,5,7];
const places=[
  {name:'护士站',art:'station',icon:'cross',text:'停电十年的护士站，电话听筒还是温的。'},
  {name:'病房',art:'ward',icon:'bed',text:'病房里没有风，白布下却有东西在起伏。'},
  {name:'监控室',art:'monitor',icon:'screen',text:'你刚走进来，所有屏幕上的人同时抬起了头。'}
];
const spots=[
 ['红色电话',20,63,'phone'],['入院登记簿',50,71,'clue'],['密码箱',78,57,'digit'],
 ['白布下方',24,53,'scare'],['输液袋',51,25,'clue'],['落地镜',81,40,'knock'],
 ['监控回放',28,32,'clue'],['录音机',50,70,'knock'],['楼层索引',87,36,'clue']
];
const departments=()=>r.map||['门诊大厅','检验科','住院部','档案室'];
const time=()=>r.left?'23:'+String(60-r.left*3).padStart(2,'0'):'00:00';
const victim=()=>r.order[r.bed];
const code=()=>r.order.map(n=>bands[n]).join('');
const seen=i=>r.clues.includes(i);
const face=i=>'<i class="face" style="background-position:'+i*50+'% center"></i>';
const team=(choose=false)=>'<div class="team">'+cast.map((n,i)=>button(choose?'suspect:'+i:'person:'+i,face(i)+'<strong>'+n+'</strong><small>腕带 0'+bands[i]+'</small>',choose&&r.suspect===i?'selected':'')).join('')+'</div>';
function begin(){
  const order=[0,1,2];
  for(let i=2;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  r={phase:'intro',left:7,order,bed:Math.floor(Math.random()*3),room:0,clues:[],floor:Math.random()<.5?2:4,suspect:null,target:null,event:false};
  const wings=['检验科','档案室','放射科','药房'];
  const take=()=>wings.splice(Math.floor(Math.random()*wings.length),1)[0];
  r.map=['门诊大厅',take(),'住院部',take()];
  save();sfx.play('enter');render();
}
function render(){
  scene=r.phase;root.scrollTop=0;
  if(scene==='play')explore();
  else if(scene==='end')elevator();
  else if(scene==='done')result();
  else intro();
}
function frame(content,bg='lift'){
  root.innerHTML='<section class="cover story"><div class="hall" style="background-image:url(art/'+bg+'.webp)"></div><header>'+logo+tools()+'</header><article class="storybody">'+content+'</article></section>'
}
function intro(){
  frame('<div class="eyebrow">第 '+String(data.loops+1).padStart(2,'0')+' 轮　/　'+time()+'</div><h2>电梯里有四个人</h2><p>你从一摊冷水里醒来，三张陌生的脸正俯视着你。手腕上多了一块摘不下来的黑表。表盘亮了。</p><blockquote>“轮回者 09，今晚由你查房。三名病人中，有一人已于 23:37 死亡。请勿将替身带出病院。”</blockquote>'+team()+'<div class="mission"><b>主线任务</b> 查出替身，带两名活人去指定楼层。<br><b>支线任务</b> 找回遇害者的遗物。</div>'+(data.points>=100&&!r.boost?button('boost','兑换 3 分钟　·　100 奖励点（持有 '+data.points+'）','outline'):r.boost?'<p class="sub">已兑换额外 3 分钟</p>':'')+button('explore','走出电梯　·　可调查 '+r.left+' 次'+icon('arrow'),'primary'));
}
function person(i){
  const lines=['“我记得进门前有个女人一直在数我们。数到四，她就笑了。”','“别去看镜子。刚才我转身的时候，镜子里的我还在看你。”','“手机没信号，可我妈刚发了条消息，问我什么时候下葬。”'];
  popup(cast[i]+'　·　0'+bands[i],'<div class="profile">'+face(i)+'<p>'+lines[i]+'</p></div><p class="sub">腕带 0'+bands[i]+' · '+['实习记者','夜班司机','医学院学生'][i]+'</p>'+button('close','记住了','primary'),'同行者');
}
function hud(){
  return '<header><div class="counter">'+icon('clock')+time()+'<small>'+(r.left?'剩余 '+r.left+' 次调查':'零点查房')+'</small></div><div class="tools">'+button('notes',icon('book')+'<span>笔记</span><sup>'+r.clues.length+'</sup>','noteBtn','调查笔记')+circle('settings','settings','设置')+'</div></header>'
}
function explore(){
  const p=places[r.room];
  let nav=places.map((pl,i)=>button('room:'+i,icon(pl.icon)+pl.name,'tab '+(i===r.room?'active':''))).join('');
  let targets=spots.map(([name,x,y],i)=>Math.floor(i/3)===r.room?'<button class="spot '+(seen(i)?'found':'')+'" style="left:'+x+'%;top:'+y+'%" data-act="find:'+i+'"><span class="pin">'+(seen(i)?icon('check'):i===2?icon('lock'):'<i></i>')+'</span><span class="label">'+name+'</span></button>':'').join('');
  root.innerHTML='<section class="explore" style="--pic:url(art/'+p.art+'.webp)">'+hud()+'<div class="stage"><div class="photo">'+targets+'</div></div><div class="location"><div class="eyebrow">住院部　/　3F</div><h2>'+p.name+'</h2><p>'+p.text+'</p></div><div class="dock"><div class="help">'+(r.event?'门外似乎还有人在等你。':'点击光点调查新物件，每次消耗 3 分钟。')+'</div><nav>'+nav+button('leave',icon('door')+'去电梯','tab exit')+'</nav></div></section>';
  if(r.read!=null)return showClue(r.read);
  if(r.pending)return knock();
}
function clue(i){
  const [a,b,c]=r.order.map(n=>cast[n]),bed=r.bed+1,dest=departments()[r.floor-1];
  const living=r.order[(r.bed+1)%3];
  return [
    ['值班通知','你刚把听筒贴到耳边，里面就传来你自己的声音。每一个字，都混着水下的气泡声。','“交班地点又改了。零点，带活人去<b>'+dest+'</b>。别按大厅……我在大厅等了你十年。”'],
    ['入院规则','登记簿的最后一页还没干。三个人名都被指甲刮穿了，只剩一行印刷体。','今晚收治三人，<b>按登记先后</b>依次分配 <b>1、2、3 号床</b>。腕带是个人编号，与床号无关。'],
    ['遗物 · 旧车票','箱盖弹开。里面躺着半张被水泡烂的车票，背面写着“回家”。你把它放进口袋。','车票的日期是明天。很远的地方，有个人对你说，<b>“这次，别把我留在这里。”</b>'],
    ['死亡记录','白布下面只有一个人形的凹陷。你摸到一张冰冷的硬纸卡。读到最后一行时，白布紧紧裹住了你的手。','<b>0'+bed+' 床</b>　·　23:37 宣告死亡。<br>23:38，遗体自行坐起。请值班医生识别替身。'],
    ['血袋标签','滴管里的血正往上流。袋上贴了一张检验回执，下方盖着鲜红的指印。','23:38 采样，腕带 <b>0'+bands[living]+'</b> 号，心跳正常。标签上的名字是<b>'+cast[living]+'</b>。'],
    ['镜中床位','镜子里，三名病人各自坐在床沿。你擦开一小片水汽，看清了其中一人的脸。','床尾挂着 <b>0'+((r.bed+2)%3+1)+' 床</b> 的牌子。坐在那里的，是<b>'+cast[r.order[(r.bed+2)%3]]+'</b>。另外两张脸已经贴到了镜面上。'],
    ['登记录像','你倒回停电前的画面。三个人轮流在护士站登记。镜头里，柜台后明明空无一人，笔却自己在动。','<b>'+c+'</b> 是最后一个签字的。<br>放慢画面，你确认<b>'+b+'</b> 在<b>'+a+'</b> 签完以后才接过笔。'],
    ['前任的留言','磁带上贴着你的工号。按下播放，一个沙哑的声音断断续续地说着话。','“门响三声，<b>千万别回应</b>。它会偷走三分钟。要找死人，先看<b>病床上的白布</b>。记得把护士站的车票带上。”'],
    ['楼层索引','你揭开一层层讣告，露出旧的楼层索引。最下面还有人添了一句，字迹像极了你自己。',departments().map((d,j)=>'<b>'+(j+1)+'F</b> '+d).join('　')+'<br>“别凭记忆走。每一轮的<b>电话通知</b>都不一样。”']
  ][i]
}
function investigate(i){
  if(!seen(i)){
    if(i===2)return keypad();
    r.left--;r.clues.push(i);r.read=i;
    if(r.clues.filter(n=>n!==2).length===4&&!r.event)r.pending=true;
    save();sfx.play(spots[i][3]);explore();
  }else showClue(i);
}
function showClue(i){
  const [title,story,entry]=clue(i);
  const [what,x,y]=spots[i],pl=places[Math.floor(i/3)];
  const action=r.read!=null?'next':'close';
  popup(title,'<div class="detail" style="background-image:url(art/'+pl.art+'.webp);background-position:'+x+'% '+y+'%"></div><p>'+story+'</p><blockquote>'+entry+'</blockquote>'+button(action,r.read==null?'关闭':r.left?'收起线索':'前往电梯','primary'),pl.name+' / '+what+(r.read!=null&&i!==2?' · −3 分钟':''),action)
}
let digits='';
function keypad(){
  digits='';
  popup('遗物保管箱','<p>按床号从 1 到 3，依次输入三名病人的腕带末位，领取遗物。</p><div class="bandline">'+cast.map((name,j)=>name+' 0'+bands[j]).join('　')+'</div><div id="digits">– – –</div><div class="keys">'+[1,2,3,4,5,6,7,8,9,'清除',0,'确认'].map(n=>button('key:'+n,n,'boxbtn')).join('')+'</div>'+button('notes',icon('book')+'查看笔记','outline'),'护士站　/　开锁不消耗时间');
}
function keypress(n){
  sfx.play('digit');
  if(n==='确认'){
    if(digits===code()){
      r.clues.push(2);r.read=2;save();sfx.play('success');return explore();
    }
    $('digits').textContent=digits.length===3?'密码错误':'请输入三位数';digits='';return;
  }
  digits=n==='清除'?'':(digits+n).slice(0,3);
  $('digits').textContent=digits.padEnd(3,'–').split('').join(' ');
}
function knock(){
  sfx.play('knock');
  popup('咚。咚。咚。','<div class="knockArt"></div><p>身后的门响了三声。三个队友都站在你身旁，门外却有人用你的声音喊。</p><blockquote>“医生，我的车票在你那里吗？回答我，我就告诉你谁死了。”</blockquote>'+button('answer','出声回应','primary')+button('ignore','捂住嘴，等它离开','outline'),'突发事件　/　'+time(),'ignore','eerie');
}
function board(){
  const guess=r.guess||[];
  const cards=[0,1,2].map((slot)=>{
    const id=guess[slot],marked=seen(3)&&r.bed===slot;
    return button('unpin:'+slot,'<small>0'+(slot+1)+' 床</small>'+(id==null?'<span class="vacant">?</span>':face(id))+'<strong>'+(id==null?'待定':cast[id])+'</strong><small>'+(marked?'死亡记录':id==null?'—':'腕带 0'+bands[id])+'</small>',marked?'marked':'');
  }).join('');
  const options=cast.map((who,i)=>button('pin:'+i,(guess.includes(i)?icon('check'):'')+who,guess.includes(i)?'assigned':'')).join('');
  const refs=[1,6,3,4,5].filter(seen).map(i=>'<div class="entry"><h3>'+clue(i)[0]+'</h3><p>'+clue(i)[2]+'</p></div>').join('');
  popup('床位推演','<p class="sub">点姓名依次填入空床，点床位移除。这里只记录你的推测，结算前不会判定正误。</p><div class="team board">'+cards+'</div><div class="choices">'+options+'</div>'+button('notes',icon('back')+'返回笔记','outline')+(refs||'<p class="sub">找到的床位线索会显示在这里。</p>'),'调查笔记　/　个人推测','notes')
}
function arrange(cmd,i){
  if(!r.guess)r.guess=[null,null,null];
  const g=r.guess;
  if(cmd==='unpin')g[i]=null;
  else if(g.includes(i))g[g.indexOf(i)]=null;
  else if(g.includes(null))g[g.indexOf(null)]=i;
  save();board();
}
function notes(){
  const list=r.clues.map(i=>'<div class="entry"><h3>'+spots[i][0]+' · '+clue(i)[0]+'</h3><p>'+clue(i)[2]+'</p></div>').join('');
  popup('调查笔记','<p>找出已死的病人，带其余两人乘电梯去指定楼层。'+(seen(2)?'已取回遗物。':'遗物尚未取回。')+'</p>'+'<div class="noteTools">'+button('board',icon('bed')+'床位推演','outline')+button('hint',icon('bulb')+'查看提示','outline')+'</div>'+(r.guess&&r.guess.some(x=>x!=null)?'<p class="sub">推测　'+r.guess.map((id,i)=>(i+1)+' 床 '+(cast[id]||'？')).join('　')+'</p>':team())+(list||'<p class="sub">还没有线索。点场景中的菱形开始调查。</p>')+button('close','返回现场','primary'),'副本 01　/　'+time())
}
function hints(){
  const routes=[
    [6,'去监控室看登记录像，写下三个人的先后顺序。'],
    [1,'护士站的登记簿里有分配床位的规则。'],
    [3,'掀开病房里的白布，确认死亡的是哪张床的病人。'],
    [0,'接起护士站的红色电话，听清交班地点。'],
    [8,'监控室墙上的楼层索引能把科室名换成楼层。'],
    [2,'有了床位顺序，试试护士站的密码箱。用腕带末位，不用床号。']
  ];
  const remaining=routes.filter(([i])=>!seen(i));
  const list=!r.left?'已经零点，只能根据笔记中收集的线索推断。':remaining.length?remaining[0][1]:'关键线索已经齐全。去电梯做最后的决定。';
  popup('推理提示','<p>'+list+'</p><blockquote>把三个人按登记顺序排成一列。再对照入院规则和死亡记录，留下对应床位的人。<br><br>如果时间不够，用血袋和镜子的记录排除人选。</blockquote>'+button('notes','返回笔记','primary'),'调查笔记','notes')
}
function afterClue(){
  delete r.read;
  if(!r.left){r.phase='end';sfx.play('door')}
  save();render()
}
function elevator(){
  const suspects=team(true);
  const floors=departments().map((_,i)=>button('floor:'+(i+1),i+1+'F','boxbtn '+(r.target===i+1?'selected':''))).join('');
  root.innerHTML='<section class="cover story"><div class="hall" style="background-image:url(art/lift.webp)"></div>'+hud()+'<article class="storybody"><div class="eyebrow">最终抉择　/　住院部 3F</div><h2>零点查房</h2><p>三个人同时伸出手，等你把他们拉进电梯。你只有两个位置。</p><h3>01　谁是要留在门外的替身？</h3>'+suspects+'<h3>02　带生还者前往几楼？</h3><div class="floors">'+floors+'</div>'+button('decide','关上电梯门'+icon('go'),'primary')+(r.left?button('explore',icon('back')+'返回调查','outline'):'<p class="sub">时间已到，仍可查看笔记。</p>')+'</article></section>';
}
function finish(){
  if(r.phase!=='end')return;
  const e=r.suspect!==victim()?0:r.target!==r.floor?1:seen(2)?3:2;
  r.ending=e;r.phase='done';r.reward=[50,100,200,300][e];
  data.points+=r.reward;data.loops++;if(!data.records.includes(e))data.records.push(e);
  save();sfx.play(e<2?'fail':'success');render();
}
function result(){
  const name=cast[victim()],e=r.ending;
  const descriptions=[
    '门外的'+cast[r.suspect]+'还在哭喊。电梯里，'+name+'的脖子却慢慢转了一整圈。你看见门上的倒影里，一只手从你背后伸出来，按下了不存在的负四层。',
    '门外的'+name+'化成了一摊黑水。你按下 '+r.target+'F，电梯却一路向下。门开了，外面又是那条走廊。走廊尽头，你正从一摊冷水里醒来。',
    '电梯越过黑暗，停在'+departments()[r.floor-1]+'。你和两名队友回到了回廊。身后传来很轻的一声叹息。“我的车票呢？” 那声音属于'+name+'。',
    '你把车票从门缝里递了出去。替身融化了，'+name+'站在原地，向你挥了挥手。远处响起列车的汽笛。三个人回到回廊，还有一个人，终于回了家。'
  ];
  frame('<div class="eyebrow">结局 0'+(e+1)+' / 04　·　'+['任务失败','任务失败','任务完成','隐藏结局'][e]+'</div><h2>'+endings[e]+'</h2><p>'+descriptions[e]+'</p><div class="mission"><b>本轮结算</b> +'+r.reward+' 奖励点　·　持有 '+data.points+' 点</div><details><summary>查看本轮真相</summary><p>登记及床位顺序为 '+r.order.map(i=>cast[i]).join('、')+'。'+(r.bed+1)+' 床的'+name+'已在 23:37 死亡。电话指定去'+departments()[r.floor-1]+'（'+r.floor+'F）。密码箱需依次输入三人的腕带末位 '+code()+'。</p></details>'+button('start','再入轮回'+icon('go'),'primary')+button('home','返回标题','outline'),e<2?'hall':'lift');
}
function gameAction(cmd,arg){
  const i=Number(arg);
  switch(cmd){
    case 'start':return begin();
    case 'resume':sfx.play('enter');return render();
    case 'person':return person(i);
    case 'boost':
      if(!r.boost&&data.points>=100){r.boost=true;r.left++;data.points-=100;sfx.play('clue')}break;
    case 'explore':r.phase='play';sfx.play('door');break;
    case 'room':if(i===r.room)return;r.room=i;sfx.play('door');break;
    case 'find':return investigate(i);

    case 'next':return afterClue();
    case 'answer':case 'ignore':
      r.event=true;delete r.pending;
      if(cmd==='answer'){r.left--;sfx.play('scare')}else sfx.play('door');
      save();
      return popup(cmd==='answer'?'“是你啊。”':'门外安静了',(cmd==='answer'?'<p>门外的东西笑了。你的表跳过了整整三分钟。门上的玻璃里，你的倒影还在说话。</p>':'<p>脚步声渐渐远去。门下挤进来半截影子，犹豫了一会儿，也跟着缩了回去。</p>')+button('next','继续调查','primary'),cmd==='answer'?'时间丢失　/　−3 分钟':'危机解除　/　时间未变','next');
    case 'notes':return notes();
    case 'board':return board();
    case 'pin':case 'unpin':return arrange(cmd,i);
    case 'hint':return hints();
    case 'leave':r.phase='end';sfx.play('door');break;
    case 'suspect':case 'floor':{
      if(cmd==='suspect')r.suspect=i;else r.target=i;
      const scroll=root.scrollTop;save();elevator();root.scrollTop=scroll;return;
    }
    case 'decide':
      if(r.suspect===null||!r.target)return toast('请先选择替身和目的楼层');
      return popup('确认关门？','<p>留下<b>'+cast[r.suspect]+'</b>，带其余队友前往 <b>'+r.target+'F</b>。关门后无法返回。</p>'+button('finish','确认关门','primary')+button('close','再想想','outline'),'最终抉择');
    case 'finish':return finish();
    default:return;
  }
  save();render();
}
