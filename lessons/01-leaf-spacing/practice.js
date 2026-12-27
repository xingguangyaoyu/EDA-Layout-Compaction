function sandbox(){
 self.onmessage=async({data:d})=>{
 let out='',values=[],err='';
 Sk.configure({output:s=>{if(out.length>12000)throw Error('Output limit exceeded');out+=s},__future__:Sk.python3,execLimit:2000,read:name=>{if(Sk.builtinFiles.files[name]!=null)return Sk.builtinFiles.files[name];throw Error('Only built-in functions are supported.')}});
 try{let pre=d.free?'grid = '+JSON.stringify(d.grid)+'\n':'';
 let body=pre+d.code+'\n\n'+d.calls.map((x,i)=>'lab_result_'+i+' = '+x).join('\n');
 let mod=await Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody('<stdin>',false,body,true));
 for(let i=0;i<d.calls.length;i++){let val=mod.$d['lab_result_'+i];values.push(Sk.ffi.remapToJs(val))}
 }catch(e){err=String(e)}
 self.postMessage({out,values,err})
 }
}

let py=0,worker=null
const exercises=[
['Bounds','包围盒','Return [width, height] for the enclosing box, including W.','计算包含 W 的包围盒，返回 [宽, 高]。','bounds(rows)','    return [max(x+w for x,y,w,h in rows) - min(r[0] for r in rows),\n            max(y+h for x,y,w,h in rows) - min(r[1] for r in rows)]',[
['bounds([[0,2,4,3],[8,2,4,3],[16,1,4,5],[4,7,12,0]])',[20,6]],['bounds([[5,4,3,2]])',[3,2]],['bounds([[1,2,4,2],[3,9,2,0]])',[4,7]],['bounds([[1,1,3,4],[6,1,4,3]])',[9,4]],['bounds([[2,2,4,0]])',[4,0]]]],
['Whitespace','空白面积','Return 240 minus the estimated area. Count zero height as one.','用 240 减去面积估值。高度为零时按 1 计。','free_area(rows)','    return 240 - sum(w*max(1,h) for x,y,w,h in rows)',[
['free_area([[0,2,4,3],[8,2,4,3],[16,1,4,5],[4,7,12,0]])',184],['free_area([])',240],['free_area([[0,0,12,0]])',228],['free_area([[0,0,4,3]])',228],['free_area([[0,0,24,10]])',0]]],
['Spacing','间距','Given nonnegative edge separations, return True if the cell pair passes.','给定非负的两轴净距，判断单元对是否合法。','legal(dx, dy, gap)','    return (dx > 0 and dy > 0) or max(dx, dy) >= gap',[
['legal(0,0,1)',false],['legal(1,0,1)',true],['legal(0,1,2)',false],['legal(1,1,3)',true],['legal(0,2,2)',true]]],
['Playground','自由编程','Use print() to inspect the current layout.','用 print() 查看实验中的当前布局。','','print(grid)\nfor x,y,w,h in grid:\n    print(x+w, y+h)',[]]]
function template(i,reveal){let p=exercises[i];return i===3?p[5]:'def '+p[4]+':\n'+(reveal?p[5]:'    # TODO\n    pass')}
function practiceWords(){set('pytitle','Python Lab','Python 实验');set('run','▶ Run','▶ 运行');set('starter','Reset code','重置代码');set('solution','Show solution','参考答案');set('outlabel','Console','运行结果');set('dataTitle','Live layout · grid','当前布局 · grid')}
function pyUI(){
 $('ptabs').innerHTML=exercises.map((q,i)=>btn(q[+zh],'py='+i+';pyUI()',py===i?'sel':'')).join('')
 $('prompt').textContent=exercises[py][2+Number(zh)]
 $('hint').textContent=L('Each row is [x, y, width, height]. The last row is W when included.','每行格式为 [x, y, 宽, 高]。计入导线时最后一行是 W。')
 $('live').textContent=JSON.stringify(objects.slice(0,layers[1]?4:3));$('code').value=localStorage.getItem('comp-code'+py)??template(py);$('solution').hidden=py===3
 $('output').textContent=py===3?'> print(grid)':exercises[py][6].map(([s,v])=>s+' → '+JSON.stringify(v)).join('\n\n')
}
$('code').oninput=()=>localStorage.setItem('comp-code'+py,$('code').value)
$('starter').onclick=$('solution').onclick=e=>{$('code').value=template(py,e.target.id==='solution');$('code').oninput()}
$('run').onclick=()=>{
 if(worker)worker.terminate()
 let id=py,tests=exercises[id][6],url=URL.createObjectURL(new Blob([PY_ENGINE,'\n;('+sandbox.toString()+')();'],{type:'application/javascript'})),w=worker=new Worker(url);URL.revokeObjectURL(url)
 $('output').textContent='…'
 let timer=setTimeout(()=>done('Timeout'),5000)
 function done(s){clearTimeout(timer);w.terminate();if(worker===w){worker=null;if(id===py)$('output').textContent=s}}
 w.onerror=e=>done(e.message)
 w.onmessage=({data:d})=>{let score=0,r=tests.map(([input,v],i)=>{let ok=JSON.stringify(v)===JSON.stringify(d.values[i]);if(ok)score++;return (ok?'✓ ':'× ')+input+' → '+JSON.stringify(d.values[i])})
 done(d.out+(d.err||(!tests.length?'':score+' / '+r.length+'\n\n'+r.join('\n\n'))))}
 w.postMessage({free:true,grid:objects.slice(0,layers[1]?4:3),code:$('code').value,calls:tests.map(t=>t[0])})
}
const questions=[
['How many objects are in the starting layout?','初始布局有多少个对象？',['3','4','5'],1,'Three cells and one wire.','三个单元加一根导线。'],
['What is the area of A?','A 的面积是多少？',['7','20','12'],2,'(4 − 0) × (5 − 2) = 12.','宽 4 乘高 3 得到 12。'],
['What sets the top of the bounding box?','哪个对象决定包围盒上边界？',['W','B','C'],0,'W reaches y = 7, one row above C.','W 位于 y = 7，比 C 顶端高一行。'],
['How tall is the box without W?','去掉 W 后包围盒多高？',['6','5','7'],1,'The vertical span is 6 − 1.','纵向跨度是 6 − 1。'],
['What is the original whitespace estimate?','原始布局的空白面积估值是多少？',['196','76','184'],2,'The solver uses 240 − 44 − 12.','参考算法计算 240 − 44 − 12。'],
['Y projections overlap. Which gap matters?','Y 投影重叠，检查哪个方向？',['X','Y','Z'],0,'Subtract facing edges along X.','沿 X 计算相向边的距离。'],
['A ends at 4 and B begins at 5. What is the gap?','A 终止于 4，B 起始于 5，间距是多少？',['0','1','5'],1,'5 − 4 = 1.','5 − 4 = 1。'],
['Which pair fails when the minimum is 2?','最小间距为 2，哪一对违规？',['dx=2, dy=0','dx=1, dy=1','dx=0, dy=1'],2,'A vertical gap of one is too small with no horizontal separation.','水平净距为零时，纵向间距 1 不足。'],
['Whose geometry does the cell spacing test skip?','单元间距检查跳过哪个对象？',['A','W','B'],1,'W only participates in bounds and the area proxy here.','W 在此只参与边界和面积估算。'],
['After moving B to 5 and C to 10, how wide is the full box?','将 B 移至 5、C 移至 10 后，完整包围盒有多宽？',['16','14','20'],0,'The cells end at 14, but W ends at 16.','单元最右端是 14，导线延伸至 16。']]
let answers=JSON.parse(localStorage.getItem('comp-q')||'{}'),qi=0
function choose(i){answers[qi]=i;localStorage.setItem('comp-q',JSON.stringify(answers));quizUI()}
function quizUI(){
 let q=questions[qi],a=answers[qi],s=questions.filter((v,i)=>answers[i]===v[3]).length
 $('questions').innerHTML='<small>LAB 0'+(qi<5?2:3)+'   /   '+(qi+1)+' of 10</small><div class="row"><h2>'+L('Knowledge check','选择题自测')+'</h2><span class="mono">'+L('Correct','答对')+' '+s+' / 10</span></div><article><div class="actions">'+questions.map((q,i)=>btn(i+1,'qi='+i+';quizUI()',i===qi?'sel':answers[i]===undefined?'':answers[i]===q[3]?'good':'bad')).join('')+'</div><h3>'+q[+zh]+'</h3>'+q[2].map((s,i)=>btn('ABC'[i]+'　'+s,'choose('+i+')','opt '+(a===undefined?'':q[3]===i?'good':i===a?'bad':''))).join('')+(a===undefined?'':'<p>'+(a===q[3]?'✓ ':'× ')+q[4+Number(zh)]+'</p>')+'</article><br><div class="row">'+btn(L('Restart','重新开始'),'restart()')+btn(qi===9?L('Review','回顾'):L('Next →','下一题 →'),'qi=(qi+1)%10;quizUI()','primary')+'</div>'
}
function restart(){answers={};localStorage.removeItem('comp-q');qi=0;quizUI()}
window.onhashchange=view;language()
