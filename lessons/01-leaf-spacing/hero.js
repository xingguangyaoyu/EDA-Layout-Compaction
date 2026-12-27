(()=>{
let canvas=document.getElementById('diagram'),c=canvas.getContext('2d'),flat=0,target=0;
c.scale(2,2)
function path(ps,k,w=1,fill){c.beginPath();ps.forEach(p=>c.lineTo(...p));if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke()}}
function text(v,p,col,z=14){c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font='bold '+z+'px Consolas,monospace';c.fillText(v,...p)}
function dot(p,r,col){c.fillStyle=col;c.beginPath();c.arc(...p,r,0,Math.PI*2);c.fill()}
let last=0
function draw(ms){
 requestAnimationFrame(draw);if(document.getElementById('home').hidden||ms-last<31)return;last=ms
 flat+=(target-flat)*.093;let t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms/1000
 let h=1-flat,rot=h*(-.42+.044*Math.sin(t*.46)),co=Math.cos(rot),sn=Math.sin(rot)
 c.clearRect(0,0,740,540)
 let proj=(x,y,z=0)=>{x-=12;y-=5;return [380+23*(x*co-y*sn),283-(23-9*h)*(x*sn+y*co)-z*h]},line=(a,b,col,w)=>path([a,b],col,w)
 function plane(x,y,w,d,z){return [[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(q=>proj(...q,z))}
 function slab(x,y,w,d,z,depth,stroke,top,sides){
 let a=plane(x,y,w,d,z),b=plane(x,y,w,d,z-depth)
 for(let i of [1,0])path([a[i],a[i+1],b[i+1],b[i]],stroke,1,sides[i])
 path(a,stroke,1.55,top)
 }
 let g=c.createRadialGradient(390,282,40,390,282,335);g.addColorStop(0,'#13668170');g.addColorStop(1,'#09213e00');c.fillStyle=g;c.fillRect(0,0,740,540)
 for(let i=-5;i<30;i++)for(let j=-6;j<=16;j++)dot(proj(i,j,-57),1.1,'#83e5ff46')
 for(let i of [2,1,0])slab(-.6,-.6,25.2,11.2,-i*16,10,'#327493',i?'#0c3044':'#103249',['#10263b','#154361'])
 for(let x=0;x<=24;x++)line(proj(x,0),proj(x,10),'#346382')
 for(let y=0;y<=10;y++)line(proj(0,y),proj(24,y),'#346382')
 for(let i=0;i<24;i++){line(proj(i,-.5,-3),proj(i,-.5,-9),i%5?'#5187a1':'#86eaf1',2);for(let j=0;j<=10;j++)dot(proj(i,j),1.45,'#6db2c8')}
 let f=plane(0,1,20,6,4);c.setLineDash([6,5]);path([...f,f[0]],'#ffd688',1.6);c.setLineDash([]);f.forEach(m=>dot(m,3.6,'#ffcf87'))
 let z=56+Math.sin(t*.91)*5
 for(let [x,y,d,id,col,fill,front,side] of [[0,2,3,'A','#74f1ff','#158197','#0d506c','#146a7a'],[8,2,3,'B','#acffc7','#328476','#185246','#206c5d'],[16,1,5,'C','#c6b4ff','#765fc2','#49397c','#604b9f']]){
 path(plane(x,y,4,d,2),col,1.2,front)
 for(let v of [x,x+4]){c.setLineDash([3,4]);line(proj(v,y,3),proj(v,y,z),col);c.setLineDash([])}
 slab(x,y,4,d,z,29,col,fill,[front,side])
 for(let k=0;k<10;k++){let X=x+.25+k*.38
 line(proj(X,y,z-7),proj(X,y,z-21),col+'90',1.8);line(proj(X,y+.16,z),proj(X,y+.37,z),col,2)}
 for(let j=1;j<d*3;j++)line(proj(x+4,y+j/3,z-5),proj(x+4,y+j/3,z-23),col+'80',1.4)
 let m=proj(x+2,y+d/2,z);dot(m,15,'#071c30cc');text(id,m,'#fff',18)
 }
 let w=z+33;for(let k of [4,16]){line(proj(k,7),proj(k,7,w),'#ffcd7385');dot(proj(k,7,w),6,'#ffcd73')}
 c.shadowBlur=16;c.shadowColor='#ffbd41';line(proj(4,7,w),proj(16,7,w),'#ffd073',4);c.shadowBlur=0;dot(proj(4+(t*3)%12,7,w),4,'white')
 text('W',proj(10,7.9,w+6),'#ffd073',17)
 let a=proj(0,-1,-62),b=proj(20,-1,-62);line(a,b,'#84d8f1')
 for(let p of [a,b])line([p[0]-3,p[1]+7],[p[0]+3,p[1]-7],'#84d8f1',2)
 let mid=proj(10,-1,-62);text('20 u',[mid[0],mid[1]+22],'#89e9ff',16)
}
document.getElementById('rotate').onclick=()=>{target=1-target;document.getElementById('rotate').textContent=target?'↗  2.5D':'↘  2D'}
requestAnimationFrame(draw)
})()
