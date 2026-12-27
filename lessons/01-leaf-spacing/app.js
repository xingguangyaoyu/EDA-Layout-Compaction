const $=id=>document.getElementById(id),video=$('video'),{cut,duration,cues}=DATA
const _sp=new URLSearchParams(location.search),_qLang=_sp.get('lang'),_isEmbed=_sp.get('embed')==='1'
let zh=_qLang==='zh'||(_qLang!=='en'&&(location.search.includes('zh')||(!location.search.includes('en')&&(localStorage.getItem('lc-lang')==='zh'||localStorage.getItem('comp-lang')==='zh')))),L=(a,b)=>zh?b:a
window.addEventListener('message',e=>{if(e.data&&e.data.type==='lc-lang'){const next=e.data.lang==='en'?false:true;if(next!==zh){zh=next;language()}}})
const set=(id,a,b)=>$(id).textContent=L(a,b),clock=s=>[Math.floor(s/60),Math.floor(s%60)].map(x=>String(x).padStart(2,'0')).join(':'),btn=(s,act,cl='')=>'<button class="'+cl+'" onclick="'+act+'">'+s+'</button>'
const pages=[['home','Overview','概览'],['film','Lessons','课程'],['lab','Layout Lab','版图实验'],['python','Python','编程'],['quiz','Quiz','测验'],['resources','Resources','资料']]
let route='home',hand=false,prev=-1
function view(){
 let k=location.hash.slice(1)||new URLSearchParams(location.search).get('view')||'';route=pages.some(p=>p[0]===k)?k:'home'
 pages.forEach(([id])=>$(id).hidden=id!==route)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+route))
 if(route!=='film')video.pause()
 if(route==='home')progress()
 if(route==='lab')draw()
 if(route==='python')pyUI()
 if(route==='quiz')quizUI()
 if(!new URLSearchParams(location.search).get('embed'))scrollTo(0,0)
}
function progress(){let n=[2,3].filter(j=>localStorage.getItem('comp-watch'+j)).length;$('progress').textContent=n+' / 2 '+L('VIEWED','已观看')}
function icon(i){
 return '<svg viewBox="0 0 150 100"><defs><pattern id="d'+i+'" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#435971"/></pattern></defs><rect width="150" height="100" fill="url(#d'+i+')"/>'+(i?'<path d="M18 32h41v48H18z" fill="#15546c" stroke="#70dfff"/><path d="M91 32h41v48H91z" fill="#246251" stroke="#a5f6af"/><path d="M60 20h30m-30-7v14m30-14v14M60 56H90" fill="none" stroke="#ffcb70" stroke-width="2"/>':'<rect x="12" y="14" width="125" height="72" stroke="#78e4ff" stroke-dasharray="5 4" fill="#122936"/><path fill="#4dbacd" d="M13 46h32v26H13z"/><path fill="#70c8a2" d="M59 46h32v26H59z"/><path fill="#9283de" d="M105 33h31v52h-31z"/><path stroke="#fac67b" stroke-width="4" d="M45 14h60"/>')+'</svg>'
}
let titles,chap
function language(){
 document.documentElement.lang=zh?'zh-CN':'en'
 $('nav').innerHTML=pages.map(([k,a,b])=>'<a href="#'+k+'">'+L(a,b)+'</a>').join('')
 set('lang','中文','English');set('kicker','PHYSICAL DESIGN   /   LABS 02 + 03','芯片物理设计   /   实验 02 + 03')
 $('title').innerHTML=L('Layout<br><em>Compaction</em>','版图<em>压缩</em>')
 set('summary','How close can two cells get? Measure a layout, move its cells and find the smallest gaps that still pass the rules.','两个单元可以靠多近？从测量版图开始，移动单元，在满足间距规则的前提下压缩布局。')
 set('watch','▶   Start learning','▶   开始学习');set('explore','Open the lab   ↗','打开实验   ↗');if(!$('rotate').textContent)$('rotate').textContent='↘  2D'
 set('path','Two connected lessons','两节连续课程');set('credits','Sources & downloads ↗','来源与下载 ↗')
 titles=[L('Leaf cells & bounding boxes','叶单元与包围盒'),L('Spacing & gap rules','间距规则')]
 $('lessons').innerHTML=titles.map((s,i)=>'<button class="lesson" onclick="playAt('+(i?cut:0)+')">'+icon(i)+'<div><small>LAB 0'+(2+i)+' &nbsp; / &nbsp; '+clock(Math.round(i?duration-cut:cut))+' &nbsp; ▶</small><h3>'+s+'</h3><p>'+[L('Find the four limits and account for the wire.','计算四个边界，找出导线的影响。'),L('Project, measure and repair a tight layout.','观察投影，测量间距，修复违规布局。')][i]+'</p></div></button>').join('')
 set('transfer','Try this layout   ↗','试试当前布局   ↗');set('bridge','Replay transition','回看跨课运镜');set('noteslabel','Key ideas','概念速览');set('getnotes','Notes & slides ↗','讲义与课件 ↗')
 chap=[[-1,'What is compaction?','什么是版图压缩？'],[0,'Leaf cells','叶单元'],[4,'Two corners','对角坐标'],[10,'Wire model','导线模型'],[12,'Four limits','四个边界'],[17,'Whitespace','空白面积'],[20,'Raise the wire','上移导线'],[22,'Follow W','沿导线飞行'],[24,'Gap rule','最小间距'],[27,'Project onto Y','投影到 Y 轴'],[30,'Read the gap','测量间距'],[33,'Touch and overlap','接触与重叠'],[38,'Vertical test','纵向检查'],[41,'Diagonal pair','对角分离'],[44,'Compact the row','压缩布局'],[47,'Verify all pairs','检查全部单元对']].map(([i,a,b])=>[i===-1?0:i===0?DATA.intro:i===24?cut:cues[i].t-.1,L(a,b),i])
 $('chapters').innerHTML=chap.map(([s,n,i],j)=>([-1,24].includes(i)?'<small>LAB 0'+(i===24?3:2)+'</small>':'')+btn('<span class="mono">'+clock(s)+'</span>'+n,'playAt('+s+')')).join('')
 $('notes').innerHTML=[
 [L('What is layout compaction?','什么是版图压缩？'),L('Placement and routing can leave extra space. Compaction reduces the occupied span while preserving connections and respecting design rules. In the opening example each cell stays the same size and two gaps shrink from 4 to 1.','布局布线后可能留下多余的空间。版图压缩通过调整图形位置，在保持电路连接、遵守设计规则的前提下缩小占用范围。片头示例保持单元尺寸不变，把两处间距从 4 缩至 1。')],
 [L('Bounding box','包围盒'),L('Take the smallest lower coordinates and the largest upper coordinates over all objects. W raises the top to 7. Width is 20 and height is 6.','取所有对象左下坐标的最小值和右上坐标的最大值。W 把上界抬至 7。宽为 20，高为 6。')],
 [L('Whitespace estimate','空白面积估值'),L('Use the chip area, 240. The solver counts a zero-height wire as one row. Subtract 44 for cells and 12 for W to get 184. Overlaps are counted twice.','用芯片面积 240 减去单元 44 和导线 12，得到 184。参考算法将零高度导线按一行计，重叠部分会重复计算。')],
 [L('Spacing test','间距检查'),L('Skip W. For each cell pair, check X when Y intervals meet and vice versa. Contact on both axes fails. Two positive separations skip this toy rule.','跳过 W。若两单元的 Y 区间相交或接触，则检查 X 间距，反之亦然。两轴同时接触或重叠即违规。两轴都分离时跳过此简化规则。')]
 ].map(([a,b])=>'<article><h3>'+a+'</h3><p>'+b+'</p></article>').join('')
 prev=-1;sync();labWords();files();practiceWords();view()
}
function sync(){
 let s=video.currentTime,k=chap.findLastIndex(a=>a[0]<=s),i=s>=cut?1:0
 if(k!==prev){$('where').textContent='LAB 0'+(2+i)+'    /    '+chap[k][1];$('filmtitle').textContent=titles[i];document.querySelectorAll('#chapters button').forEach((b,n)=>{b.classList.toggle('sel',n===k);if(n===k&&route==='film')$('chapters').scrollTop=b.offsetTop-$('chapters').offsetTop-110});prev=k}
 $('stamp').textContent=clock(s)+' / '+clock(duration)
 if(!video.paused&&s>(i?cut:0)+2)localStorage.setItem('comp-watch'+(2+i),'1')
}
function playAt(s){location.hash='film';video.currentTime=s;video.play().catch(()=>{});sync()}
$('watch').onclick=()=>playAt(0);$('bridge').onclick=()=>playAt(cut-9);video.ontimeupdate=sync
$('speed').onchange=()=>video.playbackRate=Number($('speed').value);$('lang').onclick=()=>{zh=!zh;localStorage.setItem('comp-lang',zh?'zh':'en');language()}
const seed=()=>[[0,2,4,3],[8,2,4,3],[16,1,4,5],[4,7,12,0]]
let objects=seed(),gap=1,selected=0,layers=[true,true,true,true,false],historyLab=[],goal=0,angle=0
let colors=['#68e6ff','#9be9b2','#b1a1ff','#ffcc80'],names='ABCW'
const state=()=>JSON.stringify([objects,gap,selected,goal])
function save(){historyLab.push(state());if(historyLab.length>120)historyLab.shift()}
$('undo').onclick=()=>{if(historyLab.length){[objects,gap,selected,goal]=JSON.parse(historyLab.pop());draw()}}
function preset(k){save();objects=seed();gap=1;goal=k;selected=k===1?3:1
 if(k===2)objects[1][0]=4
 if(k===3){objects[1][0]=0;objects[1][1]=7;gap=2}
 if(k===4){objects[1][0]=5;objects[1][1]=6;gap=2}
 layers=[true,true,true,true,false];draw()}
$('reset').onclick=()=>preset(0)
$('transfer').onclick=()=>{
 video.pause();hand=true;let s=video.currentTime,idx=cues.findLastIndex(q=>s>=q.t)
 preset(0);if(s<DATA.intro){layers[1]=s>=38;if(s>=28&&s<37){objects[1][0]=5;objects[2][0]=10}}if(idx>=15&&idx<16)layers[1]=false
 if(idx>=20&&idx<22){selected=3;objects[3][1]=8}
 if(idx>=32&&idx<44){objects[1][0]=idx===33?4:idx===34?3:idx===37?6:5;if(idx>=36)gap=2;if(idx>=38)objects[1]=idx>=41?[5,6,4,3]:[0,7,4,3]}
 if(idx>=27&&idx<30||idx>=38&&idx<43)layers[4]=true; if(idx>=46){objects[1][0]=5;objects[2][0]=10}
 location.hash='lab'
}
$('resume').onclick=()=>playAt(video.currentTime)
function labWords(){
 set('labtop','02 + 03    /    INTERACTIVE','02 + 03    /    互动实验');set('labtitle','Layout Lab','版图实验');set('reset','Reset','重置');set('undo','Undo','撤销');set('resume','▶ Resume film','▶ 返回视频');set('drag','Drag a shape or edit its coordinates.','拖动图形或编辑坐标。');set('angleLabel','Tilt','倾角')
 $('presets').innerHTML=[L('Original','原始布局'),L('Raise W','上移 W'),L('Fix contact','修复接触'),L('Stack','纵向排列'),L('Diagonal','对角分离'),L('Compact','压缩挑战')].map((s,i)=>btn('<span class="st-idx">'+(i+1)+'</span>'+s,'preset('+i+')')).join('')
}
function check(a,b){
 let dx=Math.max(0,a[0]-b[0]-b[2],b[0]-a[0]-a[2]),dy=Math.max(0,a[1]-b[1]-b[3],b[1]-a[1]-a[3])
 return {dx,dy,pass:dx>0&&dy>0||Math.max(dx,dy)>=gap,axis:dx&&dy?'—':dx?'X':dy?'Y':'×'}
}
function stats(){
 let a=objects.slice(0,layers[1]?4:3),x=Math.min(...a.map(o=>o[0])),y=Math.min(...a.map(o=>o[1])),X=Math.max(...a.map(o=>o[0]+o[2])),Y=Math.max(...a.map(o=>o[1]+o[3])),area=a.reduce((s,o)=>s+o[2]*Math.max(1,o[3]),0)
 let pairs=[[0,1],[1,2],[0,2]].map(([i,j])=>({i,j,...check(a[i],a[j])}))
 return {x,y,X,Y,area,pairs,legal:pairs.every(p=>p.pass)}
}
function edit(i,v){
 save();let a=objects[selected];v=Math.round(Number(v))
 if(i===4)gap=Math.max(1,Math.min(6,v))
 else a[i]=Math.max(i<2?0:1,Math.min((i%2?10:24)-a[(i+2)%4],v))
 draw()
}
function draw(){
 let {x,y,X,Y,area,pairs,legal}=stats(),o=objects[selected]
 $('resume').hidden=!hand;$('undo').disabled=!historyLab.length
 document.querySelectorAll('#presets button').forEach((b,i)=>b.classList.toggle('sel',goal===i))
 $('layers').innerHTML=[L('Cells','单元'),L('Include W','计入 W'),L('Bounds','包围盒'),L('Measures','测量'),L('Projections','轴投影')].map((s,i)=>btn((layers[i]?'✓ ':'')+s,'layers['+i+']=!layers['+i+'];draw()',layers[i]?'sel':'')).join('')
 $('edit').innerHTML='<small>'+L('INSPECTOR','对象属性')+'</small><h3>'+L('Edit object','编辑对象')+'</h3><select aria-label="Object" onchange="selected=Number(this.value);draw()">'+[...names].map((s,i)=>'<option value="'+i+'" '+(selected===i?'selected':'')+'>'+s+' · '+(i===3?L('Wire','导线'):L('Cell','单元'))+'</option>').join('')+'</select><div class="field">'+['X','Y',L('Width','宽度'),L('Height','高度'),L('Min gap','最小间距')].map((s,i)=>'<label>'+s+'<input type="number" step="1" id="f'+i+'" value="'+(i===4?gap:o[i])+'" '+(selected===3&&i===3?'disabled':'')+' onchange="edit('+i+',this.value)"></label>').join('')+'</div><p>'+L('Bounds','边界')+' ('+x+', '+y+') → ('+X+', '+Y+')</p><p>'+L('Visibility of cells is visual only. Excluding W also changes the bounds and area.','隐藏单元仅影响显示。取消计入 W 会同时改变包围盒和面积。')+'</p>'
 $('metrics').innerHTML=[L('Box W × H','包围盒宽 × 高'),L('Area proxy','占用估值'),L('Whitespace','空白估值'),L('Cell spacing','单元间距')].map((s,i)=>'<div>'+s+'<b class="'+(i===3?legal?'good':'bad':'')+'">'+[X-x+' × '+(Y-y),area,240-area,legal?L('Pass','合法'):L('Fail','违规')][i]+'</b></div>').join('')
 $('pairs').innerHTML='<h3>'+L('All cell pairs','所有单元对')+'</h3><table><tr><th>'+L('Pair','单元对')+'</th><th>dx</th><th>dy</th><th>'+L('Test','检查轴')+'</th><th>'+L('Status','结果')+'</th></tr>'+pairs.map(p=>'<tr><td>'+names[p.i]+' / '+names[p.j]+'</td><td>'+p.dx+'</td><td>'+p.dy+'</td><td>'+p.axis+'</td><td class="'+(p.pass?'good':'bad')+'">'+(p.axis==='—'?L('Skip','跳过'):p.pass?L('Pass','通过'):L('Fail','违规'))+'</td></tr>').join('')+'</table>'
 if(layers[4])$('pairs').innerHTML+='<p>'+L('Each color marks a cell projection. Compare the strips on the left to test X, or the strips below to test Y.','各色线段表示对应单元的投影。检查 X 间距时看左边各线段，检查 Y 间距时看下方各线段。')+'</p>'
 let fixed=objects.every((v,i)=>v.slice(2).join()==seed()[i].slice(2).join()),base=objects.map(r=>r.slice(0,2).join()).join('|')
 let ok=fixed&&layers[1]&&legal&&[false,base==='0,2|8,2|16,1|4,8',base==='0,2|5,2|16,1|4,7'&&gap===1,base==='0,2|0,6|16,1|4,7'&&gap===1,base==='0,2|5,5|16,1|4,7'&&gap===1,base==='0,2|5,2|10,1|4,7'&&gap===1][goal]
 $('task').innerHTML='<small>'+L('CHALLENGE','挑战')+' '+goal+' / 5</small><h3>'+[L('Choose a challenge above','从上方选择挑战'),L('Move W to y = 8','将 W 移到 y = 8'),L('Leave B one unit from A','让 B 和 A 相距 1'),L('Change the vertical rule','修改纵向规则'),L('Test a touching projection','测试投影接触'),L('Tighten both gaps','压缩两处间距')][goal]+'</h3><p>'+[L('Compare the width of the box with the fixed chip width of 24. The table excludes W.','对比包围盒宽度与固定芯片宽 24。表格跳过 W。'),L('Leave other objects fixed. The height increases, but whitespace stays at 184.','只上移 W 一行。高度增加，空白估值仍为 184。'),L('Move only B along X. Keep the minimum at one.','仅沿 X 移动 B。最小间距保持 1。'),L('Set the minimum to 1. Lower B by one row.','将最小间距设为 1，再把 B 下移一行。'),L('Lower B by one row. See why the pair fails, then set the minimum to 1.','把 B 下移一行，观察为什么违规，再把最小间距改为 1。'),L('Move only B and C left. Keep W and the minimum unchanged. Reach gaps of 1 and 1.','仅将 B 和 C 向左移动。保持 W 和规则不变，使两处间距都等于 1。')][goal]+'</p>'+(ok?'<b class="good">✓ '+L('Solved','挑战完成')+'</b> ':'')+btn(L('Next challenge','下一挑战'),'preset('+(goal%5+1)+')')
 paint()
}
let point,dragging
function paint(){
 const a=angle*Math.PI/180,k=Math.sin(a),co=Math.cos(.36*k),sn=Math.sin(.36*k),v=Math.cos(a)*.76+.24
 point=(x,y,z=0)=>[550+38*((x-12)*co+(y-5)*sn),314-38*v*((y-5)*co-(x-12)*sn)-k*z]
 const lt=_isEmbed
 const poly=(pts,fill,edge,w=2,dash='')=>'<polygon points="'+pts.join(' ')+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>',plane=(x,y,w,h,z=0)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>point(...p,z))
 let s='',line=(p,q,col,w=2,d='')=>s+='<line x1="'+p[0]+'" x2="'+q[0]+'" y1="'+p[1]+'" y2="'+q[1]+'" stroke="'+col+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>',label=(text,[x,y],col=lt?'#5c706a':'#bdcddd',z=20)=>s+='<text text-anchor="middle" dominant-baseline="central" x="'+x+'" y="'+y+'" font-size="'+z+'" fill="'+col+'" style="font-family:Consolas,monospace;font-weight:600;pointer-events:none">'+text+'</text>'
 s+=poly(plane(0,0,24,10),lt?'#f6f8f3':'#0a1928',lt?'#bcc8bd':'#57798e',lt?1.8:2)
 for(let i=0;i<=24;i++){line(point(i,0),point(i,10),lt?'#e2e8e0':'#264154',lt?1.1:1.3);if(!(i%2))label(i,point(i,-.81))}
 for(let i=0;i<=10;i++){line(point(0,i),point(24,i),lt?'#e2e8e0':'#264154',lt?1.1:1.3);label(i,point(-.77,i))}
 let {x,y,X,Y,pairs}=stats()
 if(layers[2]){s+=poly(plane(x,y,X-x,Y-y,1),lt?'rgba(180,83,9,0.06)':'#fabe5909',lt?'#b45309':'#ffd079',lt?2.4:3,'8 6');label((X-x)+' × '+(Y-y),point((X+x)/2,Y+.86,1),lt?'#92400e':'#ffd079',23)}
 if(layers[4]&&layers[0]){
 const pcols=lt?['#2d685f','#3b6ea5','#6d52a8']:colors
 for(let i=0;i<3;i++){
 let [x,y,w,h]=objects[i],col=pcols[i],u=-(1.45+i*.32)
 for(let a of [x,x+w])line(point(a,y),point(a,u),col+'b8',1.6,'5 5')
 for(let a of [y,y+h])line(point(x,a),point(u,a),col+'b8',1.6,'5 5')
 line(point(x,u),point(x+w,u),col,7);line(point(u,y),point(u,y+h),col,7)
 }
 }
 if(layers[3]&&layers[0])for(let {i,j,axis,pass,dx,dy} of pairs){
 let [a,b,w,h]=objects[i],[r,t,W,H]=objects[j],col=pass?(lt?'#2d685f':'#a5f5b5'):(lt?'#9f1239':'#ff8472')
 if(axis==='X'&&!(i===0&&j===2&&pass)){let lo=Math.min(a+w,r+W),hi=Math.max(a,r),y1=Math.max(b,t),y2=Math.min(b+h,t+H);s+=poly(plane(lo,y1,hi-lo,y2-y1),col+(lt?'18':'22'),col,1);line(point(lo,(y1+y2)/2),point(hi,(y1+y2)/2),col,3);label(dx,point((lo+hi)/2,(y1+y2)/2+.46),col)}
 if(axis==='Y'){let y1=Math.min(b+h,t+H),y2=Math.max(b,t),m=(Math.max(a,r)+Math.min(a+w,r+W))/2;line(point(m,y1),point(m,y2),col,3);label(dy,point(m+.48,(y1+y2)/2),col)}
 }
 const cEdges=lt?['#2d685f','#3b6ea5','#6d52a8','#b45309']:colors
 const cFills=lt?['#d8ebe5','#dbe7f3','#e6e0f2']:['#155677','#20604e','#534887']
 for(let i of [0,1,2,3].filter(i=>i!==selected).concat(selected)){
 if(!layers[i===3?1:0])continue
 let [x,y,w,h]=objects[i],col=cEdges[i],z=i===3?85:43,base=plane(x,y,w,h),top=plane(x,y,w,h,z)
 s+='<g data-id="'+i+'" style="cursor:grab">'
 if(h){
 for(let n of [1,0])s+=poly([base[n],base[n+1],top[n+1],top[n]],lt?'#e6ece5':'#12293b',col,1)
 s+=poly(top,cFills[i],selected===i?(lt?'#172b29':'white'):col,selected===i?3.5:2)
 label(names[i],point(x+w/2,y+h/2,z),lt?'#172b29':'white',27)
 }else{for(let n of [0,1])line(base[n],top[n],col,1,'5 3');line(...top.slice(0,2),'transparent',28);line(top[0],top[1],selected===i?(lt?'#172b29':'#fff'):col,selected===i?9:6);line(top[0],top[1],col,5);label('W',point(x+w*.19,y+.5,z),col,23)}
 s+='</g>'
 }
 if(layers[3]&&layers[0])for(let {i,j,axis} of pairs)if(axis==='×'){s+='<g pointer-events="none">';
 let [x,y,w,h]=objects[i],[a,b,m,n]=objects[j];s+=poly(plane(Math.max(x,a),Math.max(y,b),Math.min(x+w,a+m)-Math.max(x,a),Math.min(y+h,b+n)-Math.max(y,b),44),lt?'rgba(159,18,57,0.28)':'#ff676578',lt?'#9f1239':'#ff7a70',4)+'</g>'}
 $('grid').innerHTML=s
}
$('angle').oninput=()=>{angle=+$('angle').value;paint()}
function pointer(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform($('grid').getScreenCTM().inverse())}
$('grid').onpointerdown=e=>{let r=e.target.closest('[data-id]');if(!r)return;save();selected=+r.dataset.id;dragging=[pointer(e),...objects[selected]];$('grid').setPointerCapture(e.pointerId);draw()}
$('grid').onpointermove=e=>{
 if(!dragging)return
 let [m,x,y,w,h]=dragging,n=pointer(e),a=point(0,0),b=point(1,0),d=point(0,1),A=b[0]-a[0],B=b[1]-a[1],C=d[0]-a[0],D=d[1]-a[1],u=n.x-m.x,v=n.y-m.y
 objects[selected]=[Math.min(24-w,Math.max(0,x+Math.round((u*D-v*C)/(A*D-B*C)))),Math.min(10-h,Math.max(0,y+Math.round((v*A-u*B)/(A*D-B*C)))),w,h];draw()
}
$('grid').onlostpointercapture=$('grid').onpointerup=$('grid').onpointercancel=()=>dragging=null
function files(){
 let base='https://yongfu-li.github.io/eda-learning/courses/learn_compaction/labs/'
 $('files').innerHTML='<small>EDA   /   02 + 03</small><h2>'+L('Course library','课程资料库')+'</h2><div class="cols">'+titles.map((s,i)=>{
 let name='Lab0'+(i+2)
 return '<article><h3>'+s+'</h3>'+[[name+'.md',L('Bilingual transcript','双语逐字稿')],[name+'.srt',L('Timed captions','双语字幕')],[name+'.pdf',L('Original slides · PDF','原版课件 · PDF')],[name+'.pptx',L('Original slides · PowerPoint','原版课件 · PowerPoint')]].map(([href,n])=>'<a download href="'+href+'">↓ '+n+'</a>').join('')+'<a target="_blank" rel="noopener" href="'+base+(i?'spacing-rules':'leaf-cells')+'/index.html">'+L('Original lesson ↗','原始课程 ↗')+'</a></article>'}).join('')+'</div><article><h3>'+L('Practice offline','离线学习')+'</h3><a href="tiny.json" download>↓ tiny_compact.json</a><a href="practice.py" download>↓ Python · '+L('Practice file','练习文件')+'</a><a href="lesson.mp4" download>↓ '+L('Continuous film','连续播放版')+' · MP4</a><p>'+L('The adapted films, interface, exercises and Chinese text build on ','新版动画、交互界面、练习及中文内容改编自 ')+'<a href="https://github.com/SJTU-YONGFU-RESEARCH-GRP/eda-learning/tree/main/courses/learn_compaction">learn_compaction · SJTU-YONGFU-RESEARCH-GRP</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. '+L('Original slides and example supplied unchanged. Progress is local to this browser.','原始课件和示例保持原样。进度保存在当前浏览器中。')+' <a href="skulpt-license.txt">Skulpt license</a></p></article>'
}
