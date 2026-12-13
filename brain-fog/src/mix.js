// Align the original excerpts in physical time, then recreate the edit.
const mixes={
 p3:{
  title:'离岸的七秒',picture:'aboard',fx:'horn',
  prompt:'同一班船，三个录音开头不同。以岸台为准，移动另外两段，让同一声响的起点、尾音各自重合。',
  marks:['岸台原声','右轨回送','乙舱采访'],labels:['右轨片头','乙舱片头'],limits:[[0,5],[0,4]],defaults:[0,0],
  hint:['笛声有头有尾。先看岸台在哪一秒开始收音。','右轨留下了笛头，乙舱只截到笛尾。两处都对准岸台。','岸台第 4 秒起笛，右轨第 2 秒起笛，所以右轨片头放在 2 秒。岸台第 6 秒收笛，乙舱第 3 秒收笛，片头放在 3 秒。'],
  result:'三段叠到一起，笛声刚落，船上的孩子就伸手去拍那扇窗。我一直以为那是敲门声。现在，我能把手放回玻璃上。'
 },
 a4:{
  title:'被错放的一分钟',picture:'night',fx:'knock',
  prompt:'从 21:03 开始，每格一分钟。移动两张无表头的摘录，用领灯票与断电记录，找出管响和回话隔了多久。',
  marks:['码头标准时','机房摘录','换线摘录'],labels:['机房记录起点','换线记录起点'],limits:[[0,6],[0,6]],defaults:[1,2],
  hint:['从卷宗找出机房签票的标准时，以及地面层断电的时刻。','灯票比摘录片头晚一分钟。蓝键回送消失时，正是地面层断电的那一分钟。','21:11 的灯票校成 21:07，机房记录从 21:06 开始，第 3 格。蓝键在 21:08 断，换线从第 5 格开始，下一格就是 21:09。'],
  result:'蓝键断掉的一分钟里，母亲的话筒静了。再接通的，是吴川的电话。从她回我的话，到他喊救命，只过了两分钟。'
 },
 b5:{
  title:'剪辑室的十秒',picture:'splice',fx:'splice',
  prompt:'试着复制父亲的剪法。保留开头和另一段直到第 8 秒，截去最后两秒，再把船笛推到「你」字开头。原带每格一秒。',
  labels:['第一刀 · 保留至','第二刀 · 从此接回','成片 · 笛头'],limits:[[1,5],[4,7],[0,6]],defaults:[1,5,0],
  hint:['看甲盘的废片和合成台本。两刀之间的部分舍去，船笛放在剪完后的时间线上。','第一段保留到“在”。第二段从“船”开始。“你”占最后一秒，要从零重数成片。','第一刀到 2 秒，第二刀从 6 秒起，接到 8 秒。成片 4 秒，“你”从第 3 秒开始，把笛头放在 3 秒。'],
  result:'我也能让她说出这句话。只要拿走六秒钟。\n我把剪下来的声音接了回去，把船笛挪回十六分钟以后。'
 }
};
function validRails(id,values){
 const m=mixes[id];
 return m&&Array.isArray(values)&&values.length===m.limits.length&&values.every((v,i)=>Number.isInteger(v)&&v>=m.limits[i][0]&&v<=m.limits[i][1])
}
function testMix(id,[a,b,h]){
 if(id==='p3')return a+2!==4?'同一声笛在两路里先后响了。对齐笛头。':b+3!==6?'听到的是笛尾。乙舱里笛声停得和岸台不在同一秒。':'';
 if(id==='a4')return a+1!==11-4-3?'签灯和应答都在放映室。用校过的时间去定位。':b+1!==9-3?'蓝键放大器断电后，下一分钟就来了管响。':'';
 return a!==2||b!==6?'和旧节目说的不是同一句。把原声和剪下的两截对照。':h!==a+(8-b)-1?'笛头压错了字。数剪完后还剩几秒。':''
}
function mixDiagram(id,values){
 const [a,b,h]=values,m=mixes[id];
 const bar=(name,events,kind='')=>'<div class="lane '+kind+'"><small>'+name+'</small><div>'+events.map(([x,w,word,cls=''])=>'<b style="left:'+x*10+'%;width:'+w*10+'%" class="'+cls+'">'+word+'</b>').join('')+'</div></div>';
 let lines='',caption='';
 if(id==='p3'){
 lines=bar(m.marks[0],[[0,2,'江风'],[4,2,'笛起'],[6,2,'笛落']])+bar(m.marks[1],[[a,2,'回送'],[a+2,2,'笛起']])+bar(m.marks[2],[[b,3,'舱内'],[b+3,2,'笛落'],[b+5,1,'拍']]);
 caption='岸台长笛持续两秒。第二段只截到笛头，第三段留有笛尾。'
 }else if(id==='a4'){
 lines=bar(m.marks[0],[[0,2,'预警'],[3,2,'离岸'],[5,2,'断电']])+bar(m.marks[1],[[a,1,'始'],[a+1,3,'签灯 / 回话']])+bar(m.marks[2],[[b,1,'断'],[b+1,2,'管响']]);
 caption='机打 21:11 签灯。换线摘录起点为蓝键回送断开。'
 }else{
 const text=['小禾','我在','放映','室。','跟罗','伯伯走','船上等','你','的是','爸爸。'];
 const selected=text.filter((x,i)=>i<a||(i>=b&&i<8));
 lines=bar('甲盘 · 母亲的留言',text.map((x,i)=>[i,1,x,!(i<a||(i>=b&&i<8))?'cut':'']),'words')+bar('合成 · 保留的人声',selected.map((x,i)=>[i,1,x]),'words')+bar('乙盘 · 随船实况',[[h,2,'长笛'],[h+2,2,'喊声']]);
 caption=a>=b?'两刀交叉，重新选取片段。':'“'+selected.join('')+'”　/　成片 '+selected.length+' 秒'
 }
 return '<div class="timeline-tape"><div class="scale">'+Array.from({length:10},(_,i)=>'<i>'+(id==='a4'?pad(i+3):i)+'</i>').join('')+'</div>'+lines+'</div><div class="mixcap">'+caption+'</div>'
}
function railText(id,n){return id==='a4'?'21:'+pad(n+3):n+' 秒'}
function mixer(){
 const id=current().id,m=mixes[id],r=s.rails;
 const strips=m.labels.map((label,i)=>'<div class="railrow"><label class="rail">'+label+'<output id="output'+i+'">'+railText(id,r[i])+'</output></label><div class="slide">'+button('−','adjust',i+'/-1')+'<input type="range" id="rail'+i+'" data-rail="'+i+'" aria-label="'+label+'" min="'+m.limits[i][0]+'" max="'+m.limits[i][1]+'" value="'+r[i]+'">'+button('＋','adjust',i+'/1')+'</div></div>').join('');
 return head('合轨',ib('book','查卷宗','archive')+ib('hint','提示'),'pause')+
 slab('<h2>'+m.title+'</h2><p>'+m.prompt+'</p><div id="joined">'+mixDiagram(id,r)+'</div>'+strips+err(),action('核对合轨','mixcheck'),'paper mixer')
}
function shiftRail(i,n){
 const f=root.querySelector('#rail'+i),id=current().id;
 f.value=n;
 s.rails[i]=+f.value;
 root.querySelector('#joined').innerHTML=mixDiagram(id,s.rails);
 root.querySelector('#output'+i).textContent=railText(id,+f.value);
 error='';root.querySelector('.error')?.remove();save()
}
