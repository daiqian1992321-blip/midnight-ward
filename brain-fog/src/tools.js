const instruments={
 p1:['同一秒','移动右轨，让同时录下的声音重合。',3],
 p2:['窗外的纵深','按视线从近到远，点出三处景物。','蓝角玻璃/缆桩/影院顶灯','船尾旗'],
 p3:['北岸点验','圈出被送到北岸的人。顺序不限。','沈禾/沈林/罗师傅','邱岚'],
 a1:['子钟校准','拨回或拨快签单上的时间，换算成标准时。',-4],
 a2:['一问一答','从船的声音进入岸台开始，接到放映室回话。','码头回送/蓝键/桌麦/白键','小盒带/黑键'],
 a3:['管壁上的节拍','四拍为一组，标出敲击，空出停顿。','1/2/4','3'],
 a4:['胶衣的去向','依次标明原主、借衣人、被救者。','罗师傅/邱岚/吴川','沈林'],
 b1:['穿过水线','从放映室出发，到救援位置为止。','西连廊/泵房上层/吊笼口','东门/南梯/泵房下层'],
 b2:['三个位置','依次安排下层拉绳、上层摇柄、天窗接应。','吴川/邱岚/消防员','罗师傅/沈林'],
 b3:['失联前后','按发生次序点选，复原救援经过。','签出灯/手摇呼救/吊笼到顶/消防接走吴川/二次涌水'],
 b4:['还原剪口','按原句顺序接回四段话。','小禾，我在/放映室。跟罗伯伯走。/船上等你/的是爸爸。'],
 b5:['重排声源','按实际发生时间排出五项，留意录制日期。','留言/开映铃/离岸笛/泵房求救/节目剪接']
};
const setMode=id=>['p3','a3'].includes(id);
const repeatMode=id=>['a4','b2'].includes(id);
function toolOK(id,d){
 const a=instruments[id][2];
 if(typeof a==='number')return d.offset===a;
 return setMode(id)?[...d.order].sort().join('/')===a.split('/').sort().join('/'):d.order.join('/')===a
}
function putTool(id,d,v){
 const list=d.order;
 if(setMode(id)){if(list.includes(v))list.splice(list.indexOf(v),1);else list.push(v)}
 else if(list.length<instruments[id][2].split('/').length&&(repeatMode(id)||!list.includes(v)))list.push(v)
}
function peaks(second,right){
 let path='';
 for(let x=0;x<300;x+=2){
 let t=x/20, ring=Math.min(Math.abs(t-second),Math.abs(t-second-.6));
 let h=(1.2+Math.pow(Math.sin(9*x),2)*2+ (ring<.23?18*Math.exp(-ring*5):0))*(.8+.2*Math.cos(x*4));
 path+='M'+x+' '+(22-h)+'v'+(h*2)
 }
 return '<svg viewBox="0 0 300 44" width="100%" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="1.4"/></svg>'
}
function meter(id,n){
 return id==='p1'?'<div class="wave">左轨　桌麦　 ·　短铃 5 s'+peaks(5,false)+'<div class="rust">右轨　外线　 ·　短铃 '+(2+n)+' s<div style="overflow:hidden"><div style="transform:translateX('+n*100/15+'%)">'+peaks(2,true)+'</div></div></div></div>':'<div class="clock"><small>机打　21:11　 →　 标准时</small>21 : '+String(11+n).padStart(2,'0')+'</div>'
}
function toolHTML(id,d){
 const [title,tip,solved,extra]=instruments[id];
 let body;
 if(typeof solved==='number'){
 body='<div id="meter">'+meter(id,d.offset)+'</div><div class="slide">'+button('−','nudge','-1')+'<input id="offset" type="range" aria-label="偏移" min="'+(id==='p1'?-2:-9)+'" max="'+(id==='p1'?7:9)+'" step="1" value="'+d.offset+'">'+button('＋','nudge','1')+'</div><div id="readout">'+readout(id,d.offset)+'</div>'
 }else{
 const count=solved.split('/').length, pool=(solved+(extra?'/'+extra:'')).split('/').sort((a,b)=>a.localeCompare(b,'zh-CN'));
 body=instrumentPanel(id,d,pool,count)
 }
 return '<h2>'+title+'</h2><p>'+tip+'</p>'+body
}
function readout(id,n){return (n>0?'+':'')+n+(id==='p1'?' 秒':' 分钟')}
function validate(item,d){
 if(!toolOK(item.id,d))return '校具记录与原件有出入。'+instruments[item.id][1];
 for(let i=0;i<item.lines.length;i++){
 const l=item.lines[i];
 if(!d.words[i]||!d.cites[i])return '第 '+(i+1)+' 句还缺判断或出处。';
 if(d.words[i]!==l[1].split('|')[0]||!l[3].split('|').includes(d.cites[i]))return '第 '+(i+1)+' 句存疑。'+l[4]
 }
 return ''
}

// The same draft drives each reconstruction and the record the player sees.
function instrumentPanel(id,d,pool,count) {
 const order=d.order;
 const controls=(name,label=name)=>button(label,'tool',name,(!repeatMode(id)&&order.includes(name))?'selected':'','aria-pressed="'+order.includes(name)+'"');
 const choices=()=>'<div class="pool '+id+'">'+pool.map(k=>controls(k)).join('')+'</div>';
 const visual=(id,html)=>'<div class="reel">'+img(id,'detailbg')+html+'</div>';
 const track=(labels,type='')=>'<ol class="pathway '+type+'">'+labels.map((x,i)=>
 '<li class="'+(order[i]?'written':i===order.length?'writing':'')+'"><small>'+x+'</small>'+(order[i]||'…')+'</li>').join('')+'</ol>';
 let markup;
 switch(id){
 case 'p2':markup=visual('window',track(['近景','中景','远景']))+choices();break;
 case 'p3':markup='<div class="manifest"><div>江燕　/　北岸 <b>实收　'+order.length+' 人</b></div>'+pool.map(x=>controls(x,x+'<span>'+(order.includes(x)?'收讫':'待核')+'</span>')).join('')+'</div>';break;
 case 'a2':markup=visual('radio',track(['输入','接收','回话','送出']))+choices();break;
 case 'a3':markup=visual('bell','<div class="bars">'+pool.map(k=>controls(k,'<i></i>第 '+k+' 拍')).join('')+'</div>');break;
 case 'a4':markup=visual('coat',track(['原主','借用者','被救者']))+choices();break;
 case 'b1':{
 const nodes=['放映室','西连廊','东门','南梯','泵房上层','泵房下层','吊笼口'];
 const edges=[[0,1],[0,2],[0,3],[1,4],[2,4],[3,5],[4,6]];
 const coords=[[50,10],[17,36],[50,36],[83,36],[34,63],[83,63],[34,89]];
 const mapLink=(i,j)=>'<line x1="'+coords[i][0]+'" x2="'+coords[j][0]+'" y1="'+coords[i][1]+'" y2="'+coords[j][1]+'"/>';
 markup='<div class="plan"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>'+edges.map(([i,j])=>mapLink(i,j)).join('')+'</g><g class="pencil">'+order.map((n,i)=>mapLink(i?nodes.indexOf(order[i-1]):0,nodes.indexOf(n))).join('')+'</g></svg>'+
 nodes.map((x,i)=>'<div style="left:'+coords[i][0]+'%;top:'+coords[i][1]+'%">'+(i?controls(x):x)+'</div>').join('')+'</div><div class="traceline">'+['放映室',...order].join(' → ')+'</div>';break
 }
 case 'b2':markup=visual('gear',track(['下层 · 拉绳','上层 · 摇柄','天窗 · 接应'],'stations'))+choices();break;
 case 'b4':markup='<div class="splicing">'+img('splice','detailbg')+'<small>原带　/　00 — 10 秒</small><p>'+Array.from({length:count},(_,i)=>'<span class="'+([0,2].includes(i)?'keep':'')+'">'+(order[i]||'〔　〕')+'</span>').join('')+'</p><small>只留第 1、3 段　/　试听文本</small><div>'+[order[0],order[2]].filter(Boolean).join('')+'▏</div></div>'+choices();break;
 default:markup='<div class="timeline">'+track(Array.from({length:count},(_,i)=>pad(i+1)))+'</div>'+choices()
 }
 return markup+(!setMode(id)?button('撤回上一步','undo','','undo',order.length?'':'disabled'):'')
}
