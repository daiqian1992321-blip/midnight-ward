'use strict';
const root=document.querySelector('#game');
const cases=[...parts.p,...parts.a,...parts.b], evidence=Object.fromEntries(cases.flatMap(x=>x.clues.map(c=>[c.id,c])));
const locations={river:'南埠渡口',lobby:'影院大堂',booth:'放映室',office:'码头站',home:'家属宿舍',stage:'旧舞台',pump:'泵房检修廊'};
const points={river:[[76,43],[21,66]],lobby:[[22,52],[71,71]],booth:[[28,39],[54,71]],office:[[21,47],[71,66]],home:[[28,68],[70,41]],pump:[[28,45],[71,63]],stage:[[68,48],[29,72]]};
const chapters=[['序章','回声','river'],['第一章','离岸','booth'],['第二章','留声','stage']];
const starts=[0,3,7], chapter=i=>i<3?0:i<7?1:2, pad=n=>String(n).padStart(2,'0');
const opening=[
 ['','我叫沈禾，给电台修录音。今天送来的这盘，我听了二十年。','shen','tape'],
 ['邱岚','“小禾，我在船上等你。”','qiu','mic'],
 ['','〔一声船笛〕　“妈——”','river','horn'],
 ['我','喊妈的孩子，是八岁的我。那天夜里，母亲死在了江里。','shen'],
 ['我','我一直记得，是她先上了船。把我一个人留在岸上。','river'],
 ['','磁带上的附条写着——\n沈禾，明早重播。罗师傅来电，说你母亲那句有问题。','tape','paper'],
 ['罗师傅','小禾，你回来了就好。有盘东西，你爸没听过。','luo','door']
];
const chapterLines=[['','一九九八年七月十八日。那天我八岁。'],['','放映机还朝着银幕。镜头里有一只死掉的蛾子。'],['','最后一批移交的物件，沿着舞台边缘摆了一排。']];
const finalLines=choice=>[
 ['我','我叫沈禾。明天，江汀台要重播我父亲做的一段节目。','shen','mic'],
 ['我','里面有一段对话，从来没有发生过。','booth'],
 ['我','邱岚当晚留在南岸，救出了水电班的吴川。二十年后，我们才把这段录音送到他手里。','stage'],
 ...(choice==='public'?[['我','父亲在信里写，“我也怕，怕你往下问，爸，你怎么就带着我先走了？”','lin'],['','播完这句，我把话筒推远了一点。','mic']]:[['','我把信折好，留在口袋里。两处剪口和原声，一并交给了台里。','letter','paper']]),
 ['吴川','小禾，我想听听她喊我那句。能倒回去吗？','stage','phone'],
 ['','我倒回去。母亲的声音从喇叭里传出来。','qiu','rewind'],
 ['','这一次，等她说完，我才按停。','dawn','tape']
];
const iconPaths={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 quiet:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6',
 book:'M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1z M12 6v14',
 knob:'M4 7h7m5 0h4M4 17h3m5 0h8M16 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 back:'M15 4l-8 8 8 8',next:'M9 4l8 8-8 8',
 hint:'M5 10a7 7 0 1 1 14 0q0 3-4 6H9q-4-3-4-6 M9 20h6',
 pause:'M8 5v14 M16 5v14',travel:'M2 8h19l-4-4M22 16H3l4 4',
 wave:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
 talk:'M3 4h18v13H9l-6 4zM7 9h10m-10 4h6', check:'M3 12l6 6L21 5'
};
const icon=id=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconPaths[id]+'"/></svg>';
const button=(text,act,v='',cls='',attr='')=>'<button class="'+cls+'" data-act="'+act+'" data-v="'+v+'" '+attr+'>'+text+'</button>';
const ib=(id,label,act=id)=>button(icon(id),act,'','ib','aria-label="'+label+'"');
const img=(id,cls='still',alt='')=>'<img class="'+cls+'" src="'+(window.EMBEDDED_ART?.[id]||'art/'+id+(id==='title'?'.svg':'.webp'))+'" alt="'+alt+'" draggable="false">';
const frame=(id,overlay='shade')=>img(id,'still shot-'+id)+'<div class="'+overlay+'"></div>';
const action=(t,a,v='')=>button(t+icon('next'),a,v,'primary');
const panes={mix:true,mixed:true,tool:true,proof:true,scene:true,open:true,chapter:true,intro:true,outro:true,result:true,choice:true,close:true,end:true};
const blank=()=>({order:[],words:[],cites:[],offset:0});
const fresh=(i=0)=>({v:2,i,screen:i?'chapter':'open',line:0,room:cases[i].clues[0].room,seen:cases.slice(0,i).flatMap(g=>g.clues.map(c=>c.id)),draft:blank(),choice:'',extras:[{},{},{}],hints:{},asked:[]});
let offline=false;
function read(k){try{return JSON.parse(localStorage.getItem('fog.'+k))}catch{return null}}
function write(k,o){try{localStorage.setItem('fog.'+k,JSON.stringify(o))}catch{offline=true}}
function loadState(key){
 try{
 const o=read(key);
 if(!o||![1,2].includes(o.v)||!Number.isInteger(o.i)||!cases[o.i])return null;
 const z=o.v===1?{...fresh(o.i),...o,v:2}:o,c=cases[z.i],d=z.draft;
 if(!Object.hasOwn(panes,z.screen)||!c.clues.some(x=>x.room===z.room)||!Array.isArray(z.seen)||!z.seen.every(x=>Object.hasOwn(evidence,x))||fresh(z.i).seen.some(x=>!z.seen.includes(x)))return null;
 if(!Array.isArray(z.asked)||(!z.hints||typeof z.hints!=='object'||Array.isArray(z.hints))||!Array.isArray(z.extras)||z.extras.length!==3||!z.extras.every(o=>o&&typeof o==='object'))return null;
 if(!Number.isInteger(z.line)||z.line<0||!Number.isInteger(d.offset)||Math.abs(d.offset)>9||!Array.isArray(d.words)||!Array.isArray(d.cites)||!Array.isArray(d.order))return null;
 if(!d.words.every((w,i)=>!w||c.lines[i]?.[1].split('|').includes(w))||!d.cites.every(x=>!x||z.seen.includes(x))||!d.order.every(x=>instruments[c.id].slice(2).join('/').split('/').includes(x)))return null;
 if(['tool','proof','result','outro','choice','close','end'].includes(z.screen)&&c.clues.some(x=>!z.seen.includes(x.id)))return null;
 if(['mix','mixed'].includes(z.screen)&&(!validRails(c.id,z.rails)||validate(c,d)||(z.screen==='mixed'&&testMix(c.id,z.rails))))return null;
 if(['choice','close','end'].includes(z.screen)&&z.i!==cases.length-1)return null;
 if(z.line>=({open:opening.length,intro:c.intro.length,outro:c.outro.length,close:finalLines(z.choice).length}[z.screen]||1))return null;
 if(['end','close'].includes(z.screen)&&!['public','private'].includes(z.choice))return null;
 if(z.seen.some(x=>!cases.slice(0,z.i+1).some(k=>k.clues.some(clue=>clue.id===x))))return null;
 if(['result','outro','choice','close','end'].includes(z.screen)&&validate(c,d))return null;
 return z
 }catch{return null}
}
let s=loadState('save')||loadState('backup'),unlocked=Math.min(2,Math.max(chapter(s?.i||0),Number(read('unlocked'))||0));
let settings={music:.65,amb:.7,fx:.8,mute:false,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches};
const prior=read('options');
if(prior)for(const k of Object.keys(settings))if(typeof prior[k]===typeof settings[k]) settings[k]=typeof prior[k]==='boolean'?prior[k]:Math.max(0,Math.min(1,prior[k]));
function save(){
 write('save',s);write('backup',s);
 unlocked=Math.max(unlocked,chapter(s.i));write('unlocked',unlocked)
}
function prefs(){Sound.set(settings);document.body.classList.toggle('static',settings.reduced);write('options',settings)}
prefs();
let menu=true,stack=[],error='',pending='',page='',filter=-1,extraChapter=0;
const current=()=>cases[s?.i||0],panel=()=>stack.at(-1),layer=(name,v)=>{stack.push({name,v,y:0})};
const go=v=>{s.screen=v;s.line=0;stack=[];error='';save()};
const count=()=>current().clues.filter(x=>s.seen.includes(x.id)).length;
const head=(title,side='',act='back')=>'<header>'+ib('back','返回',act)+'<b>'+title+'</b><aside>'+side+'</aside></header>';
const slab=(body,foot='',cl='')=>'<div class="sheet '+cl+'"><article>'+body+'</article>'+ (foot?'<footer>'+foot+'</footer>':'')+'</div>';
function volume(){
 const quiet=settings.mute||!root.dataset.started;
 return button(icon(quiet?'quiet':'sound'),'toggle','','volume','aria-label="'+(quiet?'开启声音':'静音')+'"')
}
function cover(){
 const main=s?'继续调查':'开始游戏';
 return frame('cover','veil')+'<div class="corner">'+volume()+'</div><div class="cover-ui">'+img('title','logo','脑雾')+'<div class="subtitle">BRAIN FOG</div><div class="menu-actions">'+
 button('<i></i>'+main+'<i></i>',s?'resume':'new','','start')+
 (s?button('重新开始','new','','small'):'')+
 '<div class="subnav">'+button(icon('book')+'章节','chapters')+'<em></em>'+button(icon('knob')+'设置','settings')+'</div></div></div>'
}
function settingsHTML(){
 return head('设置')+slab('<h3>声音</h3>'+Object.entries({music:'音乐',amb:'环境声',fx:'交互音效'}).map(([k,t])=>'<label class="range">'+t+'<input aria-label="'+t+'" type="range" min="0" max="100" data-level="'+k+'" value="'+Math.round(settings[k]*100)+'"><output>'+Math.round(settings[k]*100)+'</output></label>').join('')+
 ['mute','reduced'].map((k,i)=>button((i?'减少动态效果':'全局静音')+'<i>'+(settings[k]?'开':'关')+'</i>',k,'','row','aria-pressed="'+settings[k]+'"')).join('')+
 '<h3>关于《脑雾》</h3><p>独立悬疑游戏　／　试玩版 1.0</p><p>涉及洪灾与亲人离世。所有关键声音均有文字提示，可全程静音。进度自动保存在本机浏览器。</p><p>原声与环境音由程序合成，人物对白以字幕呈现。角色、地点及事件均属虚构。</p>')
}
function story(){
 const c=current(),ch=chapter(s.i),scr=s.screen;
 const list={mixed:[['合轨回放',mixes[c.id]?.result,mixes[c.id]?.picture]],open:opening,intro:c.intro,outro:c.outro,close:finalLines(s.choice),chapter:[chapterLines[ch]],result:[['校听笔记',c.result]]}[scr];
 const [who,words,pic]=list[s.line]||list[0];
 let bg=pic||({'罗师傅':'luo','我':'shen','沈林':'lin','邱岚':'qiu','吴川':'phone'}[who])||(scr==='result'?c.clues[0].art:s.room);
 const chap=scr==='chapter',last=s.line===list.length-1;
 if(chap)bg=chapters[ch][2];
 if(scr==='result')bg=({p1:'river',p2:'aboard',p3:'aboard',a1:'booth',a2:'night',a3:'pump',a4:'flood',b1:'pump',b2:'flood',b3:'night',b4:'splice',b5:'lin'})[c.id];
 return frame(bg)+
 '<div class="top">'+(scr==='open'?'江汀　 ·　2018.07.18':chapters[ch][0]+'　 /　'+c.title)+ib('pause','暂停')+'</div>'+
 (chap?'<div class="chaptertitle"><small>'+chapters[ch][0]+'</small>'+chapters[ch][1]+'</div>':'')+
 '<div class="speech">'+(who?'<b>'+who+'</b>':'')+'<p>'+words+'</p>'+button((last&&scr==='intro'?'进入调查':last&&scr==='chapter'?'进入本章':'继续')+icon('next'),'next')+'</div>'
}
function advance(){
 const c=current(),scr=s.screen;
 const seq={open:opening,intro:c.intro,outro:c.outro,close:finalLines(s.choice)}[scr];
 if(seq&&s.line+1<seq.length){
 s.line++;Sound.hit(seq[s.line][3]||'tap');save();return
 }
 if(scr==='outro'&&mixes[c.id]){
 s.rails=[...mixes[c.id].defaults];go('mix');Sound.hit('rewind')
 }else if(scr==='outro'||scr==='mixed'){
 if(s.i===cases.length-1)go('choice');
 else{
 s.i++;if(!current().clues.some(x=>x.room===s.room))s.room=current().clues[0].room;s.draft=blank();
 go(starts.includes(s.i)?'chapter':'intro')
 }
 }else go({open:'chapter',chapter:'intro',intro:'scene',result:'outro',close:'end'}[scr])
}

function scene(){
 const c=current(),pair=c.clues.filter(x=>x.room===s.room),other=c.clues.find(x=>x.room!==s.room).room;
 const remain=c.clues.filter(x=>x.room===other&&!s.seen.includes(x.id)).length;
 const n=count();
 const guide=n===4?'原件已齐，点「校听」核对':remain===4-n?'去'+locations[other]+'，还差 '+remain+' 件':!n&&s.i===0?'点菱形，查看原件':'调查　'+pad(n)+' / 04';
 return frame(s.room,'area')+
 '<div class="top"><span>'+chapters[chapter(s.i)][0]+'　 /　'+c.title+'</span><div>'+ib('hint','提示')+ib('pause','暂停')+'</div></div>'+
 '<div class="location">'+locations[s.room]+'</div>'+
 '<div class="map">'+pair.map((x,i)=>{
 const [left,y]=points[s.room][i],done=s.seen.includes(x.id);
 return button('<span>'+(done?icon('check'):'')+'</span><b>'+x.name+'</b>','clue',x.id,'spot '+(done?'found':''),'style="left:'+left+'%;top:'+y+'%"')
 }).join('')+'</div>'+
 '<div class="scene-bottom">'+button(icon('travel')+locations[other]+(remain?' · '+remain:'　✓'),'travel','','travel')+
 '<div class="problem"><div class="caption">'+guide+'</div>'+c.question+'</div>'+
 '<nav>'+button(icon('book')+'卷宗','archive')+button(icon('talk')+'追问','ask')+button(icon('wave')+'校听','solve','','solve '+(n===4?'ready':''))+'</nav></div>'
}
function detail(item){
 const c=evidence[item.v],flipped=item.flip||s.seen.includes(c.id);
 return head(c.kind,flipped?ib('sound','重听','sound'):'')+slab(button(img(c.art,'object',c.name),'zoom',c.art,'photo','aria-label="查看特写"')+
 '<div class="doc"><small>NO. '+c.id.toUpperCase()+'</small><h2>'+c.name+'</h2><p>'+c.front+'</p>'+(flipped?'<hr><div class="reverse">'+c.back+'</div>':'')+'</div>',
 flipped?button(icon('check')+'已收入卷宗　·　返回','dismiss','','primary'):action(c.verb,'turn'),'paper document')
}
function archive(cite){
 const ch=chapter(s.i),active=filter<0?ch:filter;
 let sets=cases.slice(0,s.i+1).map((x,i)=>[x,i]).filter(x=>cite||chapter(x[1])===active).reverse();
 return head(cite?'选择出处':'随身卷宗')+
 (cite?(ch?'<div class="tabs">'+chapters.slice(0,ch+1).map(([t],i)=>button(t,'jump',i)).join('')+'</div>':''):'<div class="tabs">'+chapters.slice(0,ch+1).map(([t],i)=>button(t,'filter',i,i===active?'active':'')).join('')+'</div>')+
 slab((cite?'<p class="guide">'+current().lines[panel().v][0]+(s.draft.words[panel().v]||'……')+current().lines[panel().v][2]+'</p>':
 button('拾音　·　'+['食堂饭盒','连座票','被面'][active]+'<i>'+(s.extras[active]?.done?'已归档':'支线 ›')+'</i>','extra',active,'row extra'))+
 sets.map(([x,i])=>'<h3 data-section="'+chapter(i)+'">'+chapters[chapter(i)][0]+'　/　'+x.title+'</h3>'+
 (!cite&&i<s.i?'<p>'+x.result+'</p>':'')+
 x.clues.map(k=>s.seen.includes(k.id)?button('<span>'+k.name+'<small>'+k.note+'</small></span>'+icon('next'),cite?'source':'clue',k.id,'row ev'):cite?'':'<p class="missing">'+locations[k.room]+'　·　未核</p>').join('')).join(''),'','catalog')
}
function desk(proof){
 const c=current(),d=s.draft;
 const topbar=head(proof?'重构记忆':'校听台',ib('book','查卷宗','archive')+ib('hint','提示'),'leave');
 const note='<div class="memory"><small>我的印象</small>'+c.memory+'</div>';
 if(!proof)return topbar+slab(note+toolHTML(c.id,d)+(['p1','a3'].includes(c.id)?button(icon('sound')+(c.id==='p1'?'对听短铃 · 压缩间隔':'试听敲击'),'compare','','compare'):'')+
 (c.id==='p1'?'<p class="guide">只看试线这段。将两组短铃的尖峰重合，接下来再用原件核对判断。</p>':'')+err(),action('写下判断','deduce'),'paper tool');
 return topbar+slab('<p class="guide">补完每句话，再为这句话引一份原件。</p>'+c.lines.map(([l,,r],i)=>'<div class="claim">'+l+button(d.words[i]||'填入','word',i,'word')+r+
 button(icon('book')+(evidence[d.cites[i]]?.name||'选择出处')+icon('next'),'cite',i,'citation')+'</div>').join('')+err(),
 button('返回校具','leave')+action('核对推断','verify'),'paper proof')
}
function err(){return error?'<p class="error" role="alert">'+error+'</p>':''}
function overlay(t){
 const c=current(),v=t.v,ch=chapter(s?.i||0);
 switch(t.name){
 case 'settings':return settingsHTML();
 case 'chapters':return head('章节')+slab(chapters.map(([num,title,bg],i)=>button(img(bg)+'<span>'+num+'<b>'+title+'</b></span>'+(unlocked>=i?icon('next'):'未解锁'),'replay',i,'chapter-row',unlocked<i?'disabled':'')).join('')+
 '<p>已解锁章节可以重新进入。重玩时保留旧章证物和拾音记录。</p>');
 case 'pause':return head('暂停')+slab('<small>'+chapters[ch][0]+'</small><h2>'+c.title+'</h2><p>'+c.question+'</p>'+
 button('继续游戏','back','','row')+button('章节选择','chapters','','row')+button('声音与设置','settings','','row')+button('返回封面','menu','','row')+'<p>'+(offline?'本机无法写入存档':'进度已自动保存')+'</p>');
 case 'confirm':return head('确认')+slab('<h2>替换当前进度？</h2><p>已调查到「'+c.title+'」。'+(pending==='new'?'重新开始将清除调查进度和拾音记录。':'从「'+chapters[pending][0]+'」重玩，将覆盖当前调查进度。')+'已解锁章节会保留。</p>'+button('保留进度','back','','row'),action('确认替换','confirm'));
 case 'clue':return detail(t);
 case 'zoom':return head('物件特写')+'<div class="zoom">'+img(v,'magnify')+'</div>';
 case 'archive':return archive(false);
 case 'cite':return archive(true);
 case 'hint':return head('提示')+slab('<h2>'+(s.screen==='mix'?mixes[c.id].title:c.question)+'</h2>'+(s.screen==='mix'?mixes[c.id].hint:c.hints).slice(0,t.level+1).map((a,i)=>'<h3>'+['看哪里','如何关联','具体推理'][i]+'</h3><p>'+a+'</p>').join(''),t.level<2?action(t.level?'查看具体解法':'再给一点方向','more'):button('回到调查','back','','primary'));
 case 'ask':{
 const [name,q,a,q2,a2]=c.ask;
 return head('追问')+slab(img(name==='罗师傅'?'luo':'phone','ask-pic')+'<h3>沈禾</h3><p>'+q+'</p><h3>'+name+'</h3><p>'+a+'</p>'+(t.more?'<h3>沈禾</h3><p>'+q2+'</p><h3>'+name+'</h3><p>'+a2+'</p>':''),t.more?button('结束谈话','back','','primary'):action(q2,'askMore'))
 }
 case 'word':{
 const [left,terms,right]=c.lines[v];
 return head('选择判断')+slab('<h2>'+left+'……'+right+'</h2>'+terms.split('|').sort((a,b)=>a.localeCompare(b,'zh-CN')).map(x=>button(x,'pick',x,'row')).join(''))
 }
 case 'missing':return head('调查线索')+slab('<h2>'+c.question+'</h2><p>还需核对这些原件，翻到背面即可收入卷宗。</p>'+c.clues.filter(k=>!s.seen.includes(k.id)).map(k=>button(locations[k.room]+'　/　'+k.name+icon('next'),'locate',k.room,'row')).join(''));
 case 'extra':return head('拾音')+'<section id="extra"></section>'
 }
}
function ending(){
 if(s.screen==='choice')return frame('lin')+'<div class="speech decision"><b>明早的更正广播</b><p>两段原声都会播出。父亲没寄出的信，要不要读给听众？</p>'+button('读出他写下的缘由','choice','public','row')+button('只交原声，留下家信','choice','private','row')+'</div>';
 return frame('dawn')+'<div class="speech finale"><small>第二章　终</small><h2>雾散以后</h2><p>天亮了。第一班船靠了岸。\n我掏出手机，录了一分钟的江水。</p>'+button('重听尾声','reprise')+button('返回封面','menu')+'</div>'
}
function render(){
 const t=panel(),scr=t?.name||(menu?'menu':s.screen);
 const prev=page;
 page=scr;
 const body=t?overlay(t):menu?cover():scr==='scene'?scene():scr==='mix'?mixer():['proof','tool'].includes(scr)?desk(scr==='proof'):['choice','end'].includes(scr)?ending():story();
 root.innerHTML='<section class="view '+(prev!==scr?'enter':'')+'" data-screen="'+scr+'" data-case="'+current().id+'">'+body+'</section>';
 if(t?.name==='extra')Extra.render(extraChapter,s.extras[extraChapter],document.querySelector('#extra'),save);
 const article=root.querySelector('article');
 if(article){
 if(error&&['mix','tool','proof'].includes(scr)||t?.scrollEnd)article.scrollTop=article.scrollHeight;
 else article.scrollTop=t?.y||0;
 if(t)t.scrollEnd=false
 }
 if(offline)root.insertAdjacentHTML('beforeend','<div class="notice">浏览器禁止存档，关闭将丢失进度</div>');
 
 const mode=menu?'menu':['open','chapter'].includes(s.screen)?'intro':['mix','tool','proof'].includes(s.screen)?'tension':['result','mixed'].includes(s.screen)?'truth':['choice','close','end'].includes(s.screen)?'end':'explore';
 Sound.play(mode,menu||mode==='end'?'river':s.room)
}

function start(){
 const extras=s?.extras;
 s=fresh(pending==='new'?0:starts[pending]);
 if(pending!=='new'&&extras)s.extras=extras;
 menu=false;go(s.screen);Sound.hit('tape')
}
function setOffset(value){
 const d=s.draft;
 const input=document.querySelector('#offset');
 input.value=value; d.offset=+input.value;
 document.querySelector('#readout').textContent=readout(current().id,d.offset);
 document.querySelector('#meter').innerHTML=meter(current().id,d.offset);
 document.querySelector('.error')?.remove();error='';Sound.stop();save()
}
root.addEventListener('input',event=>{
 const f=event.target;
 if(f.dataset.rail!=null)shiftRail(+f.dataset.rail,+f.value);
 if(f.id==='offset')setOffset(+f.value);
 if(f.dataset.level){settings[f.dataset.level]=+f.value/100;f.nextSibling.textContent=f.value;prefs()}
});
function preheat(){
 const data=menu?['shen','qiu']:current().clues.map(k=>k.room);
 for(const id of new Set(data))if(!window.EMBEDDED_ART){const image=new Image();image.src='art/'+id+'.webp'}
}
root.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]');
 if(!target||!root.contains(target))return;
 const {act:a,v}=target.dataset,c=current(),t=panel();
 if(a!=='toggle')root.dataset.started=1;
 Sound.unlock();
 if(t)t.y=root.querySelector('article')?.scrollTop||0;
 if(a!=='compare')Sound.stop();
 const tone={clue:'paper',archive:'paper',travel:'step',verify:'stamp',source:'mark',pick:'mark',tool:c.id==='b4'?'splice':'tap',solve:'tape',more:'paper',ask:'phone'};
 if(!['next','sound','turn','compare','verify','new','toggle'].includes(a))Sound.hit(tone[a]||'tap');
 switch(a){
 case 'resume':menu=false;save();break;
 case 'new':case 'replay':pending=a==='new'?'new':+v;if(s)layer('confirm');else start();break;
 case 'confirm':start();break;
 case 'menu':stack=[];menu=true;error='';break;
 case 'next':advance();break;
 case 'hint':layer(a);panel().level=0;break;
 case 'more':t.level++;t.scrollEnd=true;s.hints[c.id]=t.level;save();break;
 case 'settings':case 'chapters':case 'pause':case 'ask':case 'zoom':case 'clue':layer(a,v);if(a==='ask'&&s.asked.includes(c.id))panel().more=true;break;
 case 'askMore':t.more=true;t.scrollEnd=true;if(!s.asked.includes(c.id))s.asked.push(c.id);save();break;
 case 'extra':extraChapter=+v;layer('extra');break;
 case 'jump':root.querySelector('[data-section="'+v+'"]').scrollIntoView({block:'start'});return;
 case 'archive':filter=-1;layer(a);break;
 case 'filter':filter=+v;t.y=0;break;
 case 'back':case 'dismiss':stack.pop();break;
 case 'leave':go(s.screen==='tool'?'scene':'tool');break;
 case 'travel':s.room=c.clues.find(k=>k.room!==s.room).room;save();break;
 case 'locate':s.room=v;stack.pop();save();break;
 case 'toggle':settings.mute=!!root.dataset.started&&!settings.mute;root.dataset.started=1;prefs();break;
 case 'mute':case 'reduced':settings[a]=!settings[a];prefs();break;
 case 'turn':Sound.hit(evidence[t.v].fx);t.flip=true;t.scrollEnd=true;if(!s.seen.includes(t.v))s.seen.push(t.v);save();break;
 case 'sound':Sound.hit(evidence[t.v].fx);return;
 case 'solve':if(count()===4)go('tool');else layer('missing');break;
 case 'adjust':{
 const [idx,delta]=v.split('/').map(Number);
 shiftRail(idx,s.rails[idx]+delta);return
 }
 case 'mixcheck':error=testMix(c.id,s.rails);if(!error){Sound.hit(mixes[c.id].fx);go('mixed')}else Sound.hit('wrong');break;
 case 'nudge':setOffset(s.draft.offset+(+v));return;
 case 'tool':error='';putTool(c.id,s.draft,v);save();break;
 case 'undo':error='';s.draft.order.pop();save();break;
 case 'compare':if(c.id==='p1')Sound.compare(s.draft.offset);else if(s.draft.order.length)Sound.rhythm(s.draft.order);else{error='先标出要试听的节拍。';render()}return;
 case 'deduce':go('proof');break;
 case 'word':case 'cite':layer(a,+v);break;
 case 'pick':case 'source':s.draft[a==='pick'?'words':'cites'][t.v]=v;stack.pop();error='';save();break;
 case 'verify':error=validate(c,s.draft);if(!error){Sound.hit('stamp');go('result')}else Sound.hit('wrong');break;
 case 'choice':s.choice=v;go('close');break;
 case 'reprise':go('choice');break
 }
 render();if(['resume','new','travel','confirm'].includes(a))preheat()
});
root.addEventListener('error',e=>{
 if(e.target.tagName!=='IMG'||root.querySelector('.retry'))return;
 root.insertAdjacentHTML('beforeend',button('图片未载入，轻触重试','retry','','retry'))
},true);
render();preheat();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});

