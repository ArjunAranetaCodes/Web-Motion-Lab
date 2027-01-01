import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import '@fontsource-variable/manrope'
import './style.css'
const $=s=>document.querySelector(s), canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.01,100)
cam.position.z=20
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
scene.environmentIntensity=.72
function light(x,y,z,n){const l=new T.DirectionalLight(0xfff6ed,n);l.position.set(x,y,z);scene.add(l)}
light(-4,6,4,2);light(2,3,-4,3)
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const pose=group(scene), model=group(pose)
function mat(color,metalness=0,roughness=.5,extra={}){return new T.MeshStandardMaterial({color,metalness,roughness,...extra})}
function grain(line){let a=new Uint8Array(256*256);for(let i=0;i<a.length;i++)a[i]=line&&i%256?a[i-1]:Math.random()*255
let t=new T.DataTexture(a,256,256,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,3);t.needsUpdate=true;return t}
const hide=mat('#541527',0,.56,{bumpMap:grain(false),bumpScale:.003}),shell=mat('#762336',.34,.35),metal=mat('#d7bbaa',.88,.28,{bumpMap:grain(true),bumpScale:.001}),dark=mat('#24171b'),gold=mat('#f4cf9d',.7),copper=mat('#c47146',.65),pcb=mat('#26534b')
function mesh(p,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
function box(p,m,x,y,z,w,h,d,r=.03){return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)}
// Swept padded headband with inset seams
function arc(p,m,r,w,d,a,b,z=0,n=96){
let v=[],idx=[],uv=[]
for(let i=0;i<=n;i++){
let t=a+(b-a)*i/n
for(let j=0;j<=32;j++){
let q=j*Math.PI/16,f=x=>Math.sign(x)*Math.abs(x)**.54,R=r+w*f(Math.cos(q))
v.push(R*Math.sin(t),.42+R*Math.cos(t),z+d*f(Math.sin(q)));uv.push(i/n,j/32)
let k=i*33+j;if(i*j)idx.push(k-34,k-1,k,k-34,k,k-33)
}}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();m.side=T.DoubleSide;mesh(p,g,m)}
arc(model,metal,1.68,.062,.245,-1.62,1.62)
arc(model,hide,1.67,.15,.346,-1.26,1.26)
arc(model,shell,1.79,.045,.33,-1.25,1.25)
for(let s of [-1,1]){
for(let i=-55;i<56;i++)arc(model,gold,1.705,.006,.007,i*.022,i*.022+.013,s*.347,1)
arc(model,metal,1.69,.16,.358,s*1.24,s*1.31)
}
const hinges=[],layers=[]
function disc(p,m,x,r,h,oval=.84,bevel=.025){
let b=Math.min(bevel,h*.48,r*.48),pts=[]
for(let s of [-1,1])for(let j=0;j<=8;j++){
let t=(s<0?j-8:j)*Math.PI/16
pts.push(new T.Vector2(r-b+b*Math.cos(t),s*(h/2-b)+b*Math.sin(t)))}
pts.unshift(new T.Vector2(0,-h/2));pts.push(new T.Vector2(0,h/2))
let o=mesh(p,new T.LatheGeometry(pts,96),m,x);o.rotation.z=-Math.PI/2;o.scale.z=oval;return o}
function ring(p,m,x,r,t,oval=1){let o=mesh(p,new T.TorusGeometry(r,t,20,100),m,x);o.rotation.y=Math.PI/2;o.scale.x=oval;return o}
for(let s of [-1,1]){
let root=group(model,1.68*s,.36);root.scale.x=s
let hinge=group(root);hinges.push(hinge)
box(hinge,shell,0,-.25,0,.24,.61,.54,.09)
disc(root,metal,.1,.185,.12,1);disc(root,dark,.163,.122,.01,1);disc(root,metal,.17,.106,.02,1)
let cup=group(hinge,0,-1.34)
disc(cup,shell,0,1.12,.51,.85,.18)
disc(cup,dark,.23,1,.04)
disc(cup,metal,.26,.993,.065)
disc(cup,shell,.297,.96,.08,.84,.038)
disc(cup,hide,.339,.873,.014)
disc(cup,shell,.35,.855,.034)
for(let i=0;i<4;i++)box(cup,gold,.371,Math.sin(i*2)*.045,(i-1.5)*.073,.012,.24,.042,.006).rotation.x=.23
for(let i=-4;i<=4;i++)disc(cup,dark,.302,-0+ .016,.07,1).position.set(.34,-.73,i*.046)
box(cup,metal,0,-.28,.92,.11,.36,.07)
function layer(x,d){let g=group(cup,x);layers.push({g,x,d});return g}
let board=layer(-.27,.62)
disc(board,pcb,0,.89,.055)
for(let i=0;i<12;i++){let a=i*Math.PI/6;box(board,dark,-.04,.61*Math.sin(a),.53*Math.cos(a),.045,.15,.11,.005).rotation.x=-a;ring(board,gold,-.032,.32+i*.016,.004)}
let driver=layer(-.34,1.38)
disc(driver,metal,0,.98,.08);disc(driver,dark,-.05,.74,.04,1)
for(let i=0;i<9;i++)ring(driver,copper,-.077,.45+i*.022,.009)
disc(driver,shell,-.08,.41,.08,1)
ring(driver,gold,-.12,.32,.015)
let pad=layer(-.48,2.18)
disc(pad,dark,.035,1.095,.12)
disc(pad,metal,.101,1.09,.034)
let cushion=ring(pad,hide,-.22,.83,.297,.84);cushion.scale.z=1.15
ring(pad,shell,-.24,1.127,.011,.84)
}
const waves=group(scene),lines=[]
for(let i=0;i<44;i++){
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(241*3),3))
let line=new T.Line(geo,new T.LineBasicMaterial({color:i%4?'#ad4761':'#ffb581',transparent:true,opacity:.61}));line.frustumCulled=false;waves.add(line);lines.push(line)}
const finishes=[['Burgundy','#eddbda','#451421','#541527','#762336'],['Cream','#e8e1d5','#49392f','#cebca5','#f4e5cf'],['Graphite','#d2d5d9','#21232a','#25252b','#42454b']]
let selected=0,bag=JSON.parse(localStorage.vela||'[0,0,0]'),dialog=$('dialog'),quiet=false
const swatches=[...document.querySelectorAll('#colors button')]
function choose(i){
selected=(i+3)%3;let [name,bg,ink,a,b]=finishes[selected]
document.body.style.backgroundColor=bg;document.body.style.setProperty('--ink',ink)
hide.color.set(a);shell.color.set(b);$('#colors span').textContent=name
swatches.forEach((el,j)=>el.setAttribute('aria-pressed',j===selected))}
swatches.forEach((el,i)=>el.onclick=()=>choose(i));choose(0)
$('#arrows button').onclick=()=>choose(selected-1);$('#arrows button:last-child').onclick=()=>choose(selected+1)
function cart(){
localStorage.vela=JSON.stringify(bag)
let count=bag.reduce((a,b)=>a+b,0)
$('#bag').textContent='Bag ('+count+')'
$('#items').innerHTML=count?'':'<p>Your bag is empty.</p>'
bag.forEach((n,i)=>{if(!n)return
let row=document.createElement('article');row.innerHTML='<div>Forma · '+finishes[i][0]+'<br>$'+349*n+'</div><div><button aria-label="Decrease quantity">−</button>'+n+'<button aria-label="Increase quantity">+</button></div>'
row.querySelectorAll('button').forEach((el,j)=>el.onclick=()=>{bag[i]+=j?1:-1;cart()});$('#items').append(row)})
$('#total').textContent='Subtotal　$'+count*349}
cart();$('#bag').onclick=()=>dialog.showModal();$('#add').onclick=()=>{bag[selected]++;cart();dialog.showModal()}
$('#close').onclick=$('#back').onclick=()=>dialog.close()
$('#anc').onclick=()=>{quiet=!quiet;$('#anc b').textContent=quiet?'On':'Off';$('#anc').setAttribute('aria-pressed',quiet)}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let drag=0,start=null,angle=0
canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(start!==null){drag+=(e.clientX-start)*.009;start=e.clientX}}
canvas.onpointerup=canvas.onpointercancel=()=>start=null
function progress(){return 5*scrollY/(document.documentElement.scrollHeight-innerHeight)}
function go(n){scrollTo({top:n*(document.documentElement.scrollHeight-innerHeight)/5,behavior:reduced?'instant':'smooth'})}
$('#home').onclick=()=>{drag=0;go(0)};$('#story').onclick=()=>go(1);$('#config').onclick=()=>go(5)
$('#next').onclick=()=>go((Math.round(progress())+1)%6)
const copy=[[],['01 / Leather','Every stitch','A soft leather band follows the curve of your head.'],['02 / Hinges','Fold inward','Aluminum pivots tuck the cups inside the band for travel.'],['03 / Acoustics','Layer by layer','Behind each cushion sits a 40 mm driver and a dedicated noise control board.'],['04 / Silence','Find quiet','Switch on noise cancellation to settle the waves.'],[]]
let p=progress(),last=-1,bagShift=0,calm=0
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x)
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
function draw(ms){
let time=reduced?0:ms*.001,k=reduced?1:.13
p+=(progress()-p)*k;angle+=(drag-angle)*k;bagShift+=(+dialog.open-bagShift)*k;calm+=(+quiet-calm)*k
const ratio=innerWidth/innerHeight,mobile=innerWidth<=720,w=Math.max(6.45,5.6/ratio)
let frames=[
[w,0,0,-.69,.14,-.23,0,0],
[2.35,1.27,1.55,-.22,.22,-.42,0,0],
[w*1.08,0,0,-.48,.29,.1,1,0],
[Math.max(5.9,6/ratio),.32,-.91,.46,.26,-.17,0,1],
[.21,-.04,-.98,1.57,0,0,0,1],
[w,0,0,-.91,-.08,.19,0,0]]
let a=Math.min(4,Math.floor(p)),u=ease(p-a)
let [h,x,y,ry,rx,rz,fold,exp]=frames[a].map((v,i)=>T.MathUtils.lerp(v,frames[a+1][i],u))
let hero=clamp(1-p)+clamp(p-4),fade=clamp(1-Math.min(p,5-p)*2.6)*(1-bagShift)
let wave=clamp(1-Math.abs(p-4)*3.2)
cam.left=-(cam.right=h*ratio/2);cam.bottom=-(cam.top=h/2);cam.updateProjectionMatrix()
pose.position.set(h*ratio*((mobile?0:.193)*(1-hero)-(mobile?0:.20)*bagShift),h*((mobile?.084*hero-.08*(1-hero):-.005)+.009*Math.sin(time*1.4)+bagShift*(mobile?.18:0)),0)
pose.rotation.set(rx,ry+angle*hero+bagShift*.48,rz,'ZXY')
pose.scale.setScalar((1-bagShift*.28)*(1-wave**5))
model.position.set(-x,-y,0)
hinges.forEach((g,i)=>{g.rotation.z=-fold*(i?1.02:1.91);g.parent.visible=i===1||p<2.6||p>=4})
layers.forEach(({g,x,d})=>{g.position.x=x-d*exp;g.position.z=d>2?3*ease(clamp((p-3)*1.8))*(1-hero):0})
pose.visible=wave<.99
waves.visible=wave>.01;waves.scale.setScalar(h);waves.position.z=10;waves.position.y=mobile?-.06*h:0
if(waves.visible)lines.forEach((l,i)=>{
let b=l.geometry.attributes.position;l.material.opacity=wave*.72
for(let j=0;j<=240;j++){let q=(j/240-.5)*ratio,r=i/44, gain=mobile?.68:ease(clamp(q/ratio*2.9+.46));b.setXYZ(j,q,gain*((r-.5)*.32+(.22-.20*calm)*Math.cos(q*7+r*5+time)*Math.sin(q*4-r*3-time*.7)),0)}b.needsUpdate=true})
let n=Math.round(p)
if(n!==last){last=n;$('#copy small').textContent=copy[n][0]||'';$('h2').textContent=copy[n][1]||'';$('#copy p').textContent=copy[n][2]||'';$('#anc').hidden=n!==4;$('#next').textContent=n===5?'Back to top ↑':n?'Continue ↓':'Scroll to explore ↓'}
$('h1').style.opacity=fade;$('#arrows').style.visibility=fade>.3?'visible':'hidden'
$('#copy').style.opacity=clamp(1-Math.abs(n-p)*2.6)*(1-bagShift)
$('footer>div').style.visibility=fade>.3?'visible':'hidden'
document.body.style.setProperty('--shadow',fade*.29);renderer.render(scene,cam)
}
renderer.setAnimationLoop(draw)


