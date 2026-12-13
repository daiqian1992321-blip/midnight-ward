// 拾音 ｜ 独立口述史。每条校验只使用同一行印出的信息。
(() => {
  const neighbours = ['唐姐', '刘叔', '小何', '周姨'];
  const reels = [
    {
      title:'蒸箱里的一层', date:'1997.07.18', art:'desk',
      lead:'食堂给晚班热饭，三张姓名条被蒸汽洇糊了。那天省下来的半盘带子里，有人正往蒸箱里摆饭盒。',
      rows:['左格','中格','右格'], labels:['位置','饭盒主人','盒里的菜'],
      sets:[['宋婶','方伯','小禾'],['蒸蛋','豆角','腊肠']],
      records:[
        ['方伯','我就挨着一盒，隔壁那家蒸的蛋。', (p,d)=>p[1]!==1 && Math.abs(p[1]-d[0])===1],
        ['小禾','我挨着方伯。他两根筷子，都搁我盖儿上了。', p=>Math.abs(p[2]-p[1])===1],
        ['宋婶','从蒸箱门口往里看，我的盒子在腊肠饭右边。', (p,d)=>p[0]>d[2]]
      ],
      hints:[
        '先看蒸箱。哪一格只有一个邻居？',
        '方伯在边上。蒸蛋和小禾各自都跟他相邻。宋婶的右边、左边还能放什么？',
        '从左到右是方伯的腊肠、小禾的蒸蛋、宋婶的豆角。宋婶得给左边的腊肠留地方。'
      ],
      post:'带子末尾有个小嗓子说：“叔叔，蛋帮我切开，切得一样大。”\n\n我还记得那把铝勺。妈吃一半，我吃一半。她那半底下，总压着一枚我偷偷埋进去的虾仁。'
    },
    {
      title:'最后四张连座', date:'1997.12.31', art:'lobby',
      lead:'跨年夜，留给夜班工友的四张票在同一排，从四号到七号。检票员按进场先后穿起票根。线断了，得按原样穿回去。',
      rows:['第一','第二','第三','第四'], labels:['进场','持票人','座号'],
      sets:[neighbours,['四号','五号','六号','七号']],
      records:[
        ['票根','四号和七号粘在一块，四号先检，紧接着是七号。', (p,d)=>d[3]===d[0]+1],
        ['检票','检四号和检五号之间，恰好还检了一张票。', (p,d)=>Math.abs(d[0]-d[1])===2],
        ['小卖部','六号进场比五号早。六号替五号捎了瓶汽水。', (p,d)=>d[2]<d[1]],
        ['周姨','我前脚进门，刘叔紧跟在我身后。', p=>p[1]===p[3]+1],
        ['唐姐','坐下来才知道，我跟刘叔之间正好隔着一个座。', (p,d)=>Math.abs(d.indexOf(p[0])-d.indexOf(p[1]))===2]
      ],
      hints:[
        '票号跟进场次序是两回事。先把座号那一列还原出来。',
        '把四号和七号当一整段移动。五号隔一人，六号还要赶在五号前。再看哪两个座位隔了一把椅子。',
        '入场依次为小何六号、周姨四号、刘叔七号、唐姐五号。刘叔与唐姐座号差二，刘叔还得紧跟着周姨。'
      ],
      post:'没看完片尾，唐姐就把汽水瓶塞在小何手里，叫他去退押金。\n\n“就三步路，你怎么不去？”\n“我去，周姨就该往这儿坐了。”\n\n小何说那一毛钱揣了一路，回家才想明白。'
    },
    {
      title:'被角上的落款', date:'1998.05.01', art:'letter',
      lead:'影院给新婚的小两口缝百衲被。四位工友各送一片花布。收布簿和底片都在，二十年后的四句口述里，恰好一句记错了。',
      rows:['第一','第二','第三','第四'], labels:['送达','送布人','花样'],
      sets:[neighbours,['荷花','双鱼','喜鹊','牡丹']],
      records:[
        ['收布簿','小何送到，下一位就是唐姐。', p=>p[0]===p[2]+1],
        ['连拍','喜鹊之后紧接着收到双鱼。', (p,d)=>d[1]===d[2]+1],
        ['底片','唐姐送布和收到喜鹊之间，恰好还收了一片。', (p,d)=>Math.abs(p[0]-d[2])===2]
      ],
      voices:[
        ['唐姐','我送的牡丹。花开得比碗还大。', (p,d)=>p[0]===d[3]],
        ['刘叔','那两条鱼是我送去的。', (p,d)=>p[1]===d[1]],
        ['小何','我拿的那片，反正不是荷花。', (p,d)=>p[2]!==d[0]],
        ['周姨','轮到我送，唐姐早交过了。', p=>p[3]>p[0]]
      ],
      hints:[
        '前面三张原件都可信。将小何和唐姐、喜鹊和双鱼分别连成两段，看看能不能错开。',
        '唐姐只能排第三或第四。排第三，喜鹊第一、双鱼第二；排第四，喜鹊第二、双鱼第三。比较这两种情况下小何送的花样。',
        '依次为刘叔喜鹊、小何双鱼、唐姐牡丹、周姨荷花。两种排法双鱼都落在小何那一行，所以记错的是刘叔，其余三句得全成立。'
      ],
      post:'我把背面的针脚拍给刘叔。他笑了一声，问我那对喜鹊是不是都少了脚。\n\n“我家那口子剪布剪急了，把树枝剪掉了。我后来拿黑线给补上去的。”\n\n翻过来，天底下最细的一根树枝，还托着两只鸟。'
    }
  ];

  const checks = (rules, positions) => rules.map(rule => rule[2](...positions));
  function inspect(reel, rows, error) {
    const positions = reel.sets.map((list,j) => list.map((_,v) => rows.findIndex(row=>row[j]===v)));
    if (positions.some(list=>list.includes(-1))) return '还有空格。每列的名字或物件都只用一次。';
    const bad = checks(reel.records, positions).indexOf(false);
    if (bad!==-1) return '和「'+reel.records[bad][0]+'」的记录对不上。再看这句：'+reel.records[bad][1];
    if (reel.voices) {
      const misses = checks(reel.voices, positions).map((ok,i)=>ok?-1:i).filter(i=>i>=0);
      if (misses.length!==1) return '这张表有 '+misses.length+' 句口述对不上。已知只有一句记错，试着换个位置。';
      if (error!==misses[0]) return '把每个人说的话代回表里。请标出唯一记错的人。';
    }
    return '';
  }

  function render(chapter,state,root,onchange) {
    const reel = reels[chapter];
    if (!reel) return;
    // Only integer indices reach saved state or HTML.
    const n = reel.rows.length;
    const inRange = (v,max) => Number.isInteger(v)&&v>=0&&v<max;
    const rows = state.grid = reel.rows.map((_,i)=>reel.sets.map((set,j)=>{
      const v=state.grid?.[i]?.[j];
      return inRange(v,set.length)?v:-1;
    }));
    if (!inRange(state.error,n)) state.error=-1;
    if (!inRange(state.hint,4)) state.hint=0;
    if (!inRange(state.marks,128)) state.marks=0;
    state.done=!!state.done && !inspect(reel,rows,state.error);
    let active = -1, feedback='', showHint=state.hint>0;
    const signal = key=>window.Sound?.hit(key);
    const button = (cmd,val,label,cls='',attr='') => '<button type="button" class="x-'+cls+'" data-x="'+cmd+'" data-id="'+val+'" '+attr+'>'+label+'</button>';
    function lines(rules,offset) {
      return rules.map(([speaker,words],i)=>{
        const k=offset+i, marked=Boolean((1<<k)&state.marks);
        return button('mark',k,'<span>'+speaker+'</span><span>'+words+'</span>',marked?'line x-noted':'line','aria-pressed="'+marked+'"');
      }).join('');
    }
    function grid() {
      return '<table class="x-table"><thead><tr>'+reel.labels.map(l=>'<th scope="col">'+l+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>{
        const owner=Math.floor(active/2)===i, col=active%2;
        const cells=row.map((v,j)=>{
          const k=2*i+j, word=reel.sets[j][v]||'＋';
          return '<td>'+(state.done?word:button('slot',k,word,'slot'+(active===k?' x-active':'')+(v<0?' x-empty':''),'aria-label="'+reel.rows[i]+' '+reel.labels[j+1]+' '+word+'" aria-expanded="'+(active===k)+'"'))+'</td>';
        }).join('');
        let picker='';
        if(owner){
          const options=reel.sets[col].map((value,k)=>button('put',k,value,'pick','aria-pressed="'+(k===row[col])+'"')).join('');
          picker='<tr><td colspan="3"><div class="x-picker">'+options+button('put',-1,'擦除','clear')+'</div></td></tr>';
        }
        return '<tr><th scope="row">'+reel.rows[i]+'</th>'+cells+'</tr>'+picker;
      }).join('')+'</tbody></table>';
    }
    function draw(jump) {
      const old=root.scrollTop;
      const errata=reel.voices?'<div class="x-errata">勘误　谁记错了？</div><div class="x-errors">'+neighbours.map((v,i)=>button('error',i,v,'pick','aria-pressed="'+(state.error===i)+'" '+(state.done?'disabled':''))).join('')+'</div>':'';
      const buttons='<div class="x-actions">'+button('hint',0,showHint?'收起提示':state.hint?'查看提示':'提示','minor')+button('check',0,'核对原件','submit')+'</div>';
      const hint='<div class="x-hint"><b>提示　'+state.hint+' / 3</b><p>'+reel.hints[state.hint-1]+'</p>'+(state.hint<3?button('next',0,state.hint===2?'查看完整解法':'再给一点提示','next'):'')+'</div>';
      const ending='<div class="x-post"><b>核对无误　·　录音尾声</b><p>'+reel.post+'</p></div>';
      root.innerHTML='<div class="x-sheet"><div class="x-title" style="background-image:linear-gradient(90deg,#071b1bd6,#061a190d),url('+(window.EMBEDDED_ART?.[reel.art] || 'art/'+reel.art+'.webp')+')"><time>'+reel.date+'　 /　 0'+(chapter+1)+'</time><h2>'+reel.title+'</h2></div><div class="x-page"><p>'+reel.lead+'</p>'+
        '<div class="x-rubric">原件　<span>点句子可划记</span></div>'+lines(reel.records,0)+
        (reel.voices?'<div class="x-rubric">口述　<span>仅一句有误</span></div>'+lines(reel.voices,reel.records.length):'')+
        (state.done?'':'<p class="x-how">点格子填写。同列选到已用项，会交换位置。</p>')+grid()+errata+
        (state.done?ending:buttons+'<div role="status" class="x-feedback">'+feedback+'</div>'+(showHint?hint:''))+'</div></div>';
      root.scrollTop=old;
      if (jump) root.querySelector(jump)?.scrollIntoView({block:'nearest',inline:'nearest'});
      root.querySelector('.x-sheet').onclick=handle;
    }
    function handle(event) {
      const target=event.target.closest('button[data-x]');
      if (!target) return;
      const cmd=target.dataset.x, id=Number(target.dataset.id);
      if (state.done && cmd!=='mark')return;
      let jump, sound='mark', changed=true;
      if(cmd==='mark')state.marks ^= 1<<id;
      if(cmd==='slot'){
        active=active===id?-1:id;
        jump='.x-picker';changed=false;sound='tap';
      }
      if(cmd==='put' && active>=0){
        const i=Math.floor(active/2),j=active%2,prev=rows.findIndex(row=>row[j]===id);
        if(id!==-1&&prev!==-1) rows[prev][j]=rows[i][j];
        rows[i][j]=id;active=-1;feedback='';
      }
      if(cmd==='error'){state.error=id;feedback='';active=-1;}
      if(cmd==='hint'||cmd==='next'){
        active=-1;showHint=cmd==='next'||!showHint;
        if(!state.hint||cmd==='next') state.hint=Math.min(3,state.hint+1);
        jump=showHint?'.x-hint':'.x-actions';sound='paper';
      }
      if(cmd==='check'){
        active=-1;feedback=inspect(reel,rows,state.error);
        state.done=!feedback;
        jump=state.done?'.x-post':'.x-feedback';sound=state.done?'stamp':'wrong';
      }
      signal(sound);
      draw(jump);
      if(changed)onchange();
    }
    draw();
  }
  window.Extra={render};
})();
