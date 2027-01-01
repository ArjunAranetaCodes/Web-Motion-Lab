import './style.css'
import * as T from 'three'
import {scene,watch,base,works,face,hands,glass,crown,casing,dial,band,tick} from './watch'
const $=id=>document.getElementById(id),canvas=$('stage')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.toneMapping=T.ACESFilmicToneMapping
const camera=new T.PerspectiveCamera(35,1,.05,100)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();onresize=resize
const palettes=[
 [['Emerald','#128967'],['Obsidian','#35363a'],['Champagne','#ebc38e']],
 [['Champagne gold','#efbf80'],['Steel','#ced2d7'],['Graphite','#505056']],
 [['Forest','#122e27'],['Black','#19191b'],['Cognac','#884229']]
]
const presets=[[0,0,0],[1,1,1],[2,2,2]],bg=['#adc4b9','#b4b9c3','#d9c5a9']
let config=[...presets[0]],edition=0,spin=0,bag=false,angle=0,time=610,drag
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function apply(){
 ;[dial,casing,band].forEach((m,i)=>m.color.set(palettes[i][config[i]][1]))
 document.querySelector('main').style.setProperty('--bg',bg[config[0]])
 $('num').textContent='0'+(edition+1)+'   /   03'
 $('name').textContent=config.join('')===presets[edition].join('')?palettes[0][edition][0]:'Custom'
 $('choices').innerHTML=palettes.map((a,i)=>'<div class="row"><div>'+['Dial','Case','Strap'][i]+' · '+a[config[i]][0]+'</div>'+a.map(([name,color],j)=>`<button class="swatch ${config[i]===j?'active':''}" style="background:${color}" aria-label="${name}" aria-pressed="${config[i]===j}" data-i="${i}" data-j="${j}"></button>`).join('')+'</div>').join('')
}
apply()
$('choices').onclick=e=>{
 const {i,j}=e.target.dataset;if(i==null)return
 config[i]=+j;apply();$('choices').querySelectorAll('button')[i*3+(+j)].focus()
}
function change(d){edition=(edition+d+3)%3;config=[...presets[edition]];spin=d*1.5;apply()}
$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1)
function wind(n){time+=n;crown.rotation.z+=n*.08}
$('wind').onclick=()=>wind(15)
canvas.onpointerdown=e=>{
 const r=new T.Raycaster();r.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
 drag={x:e.clientX,y:e.clientY,crown:r.intersectObject(crown).length>0}
 canvas.style.touchAction=drag.crown?'none':'pan-y';canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag)return
 if(drag.crown)wind(e.clientX-drag.x+drag.y-e.clientY)
 else angle=Math.max(-1.5,Math.min(1.5,angle+(e.clientX-drag.x)*.009))
 drag.x=e.clientX;drag.y=e.clientY
}
canvas.onlostpointercapture=()=>{drag=null;canvas.style.touchAction='pan-y'}
const nav=[...document.querySelectorAll('nav button')]
function openCart(v){bag=v;document.body.style.overflow=v?'hidden':'';renderBag()}
function go(i){openCart(false);window.scrollTo({top:[0,1.35,2.65,4][i]*(document.documentElement.scrollHeight-innerHeight)/4,behavior:reduced.matches?'instant':'smooth'})}
nav.forEach((b,i)=>b.onclick=()=>go(i))
for(const [id,i] of Object.entries({home:0,scroll:1,inside:2,finish:3,configure:3}))$(id).onclick=()=>go(i)
let items=JSON.parse(localStorage.getItem('auren-bag')||'{}')
function renderBag(){
 localStorage.setItem('auren-bag',JSON.stringify(items))
 let count=Object.values(items).reduce((a,b)=>a+b,0)
 $('count').textContent=count
 $('items').innerHTML=Object.entries(items).map(([k,q])=>`<div class="row"><div>Meridian · $${(2480*q).toLocaleString('en-US')}<br>${[...k].map((v,i)=>palettes[i][v][0]).join(' / ')}</div><button class="qty" aria-label="Decrease" data-k="${k}">−</button>${q}<button class="qty" aria-label="Increase" data-k="${k}">+</button></div>`).join('')||'Your bag is empty.'
 $('total').textContent='Subtotal   $'+(2480*count).toLocaleString('en-US')
}
renderBag()
$('items').onclick=e=>{
 let k=e.target.dataset.k;if(!k)return
 items[k]+=e.target.textContent==='+'?1:-1;if(!items[k])delete items[k];renderBag()
}
$('add').onclick=()=>{let k=config.join('');items[k]=(items[k]||0)+1;openCart(true)}
$('bag').onclick=()=>openCart(!bag);$('close').onclick=$('back').onclick=()=>openCart(false)
onkeydown=e=>{if(e.key==='Escape')openCart(false)}
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
let p=0,b=0,last=performance.now(),t=0,current=''
function frame(now){
 const dt=Math.min(.08,(now-last)/1000);last=now
 const still=reduced.matches,k=still?1:1-Math.exp(-dt*10)
 if(!still)t+=dt
 p=mix(p,4*scrollY/(document.documentElement.scrollHeight-innerHeight),k);b=mix(b,+bag,k)
 if(!drag)angle*=1-k*.45
 spin*=1-k*.55
 const mobile=innerWidth<=760
 let a=smooth(p,.54,1.24),d=smooth(p,1.55,2.48),c=smooth(p,2.85,3.88)
 let explode=(a-d)*(1-b),deep=(d-c)*(1-b),hero=(1-a)*(1-b),end=c*(1-b)
 const mode=bag?'cart':p<.27?'hero':p<.76?'detail':p<1.95?'craft':p<3.4?'movement':'options'
 if(mode!==current){
 if(mode==='hero' && current && config.join('')!==presets[edition].join('')){edition=config[0];apply()}current=mode;document.querySelector('main').dataset.mode=mode
 document.querySelectorAll('section').forEach(s=>s.classList.toggle('show',s.id===mode))
 nav.forEach((el,i)=>el.classList.toggle('active',['hero','craft','movement','options'][i]===mode))
 }
 $('title').style.opacity=hero**3
 const width=mobile?Math.max(10,6.75/camera.aspect):Math.max(9.35,8/camera.aspect)
 let h=width*hero+ (mobile?13:9.3)*explode+(mobile?7.6:4.15)*deep+(mobile?13.6:8.6)*end+(mobile?15:10)*b
 const macro=still?0:Math.sin(Math.PI*smooth(p,.04,.94))**2*(1-b);h*=1-.57*macro;camera.position.z=h/(2*Math.tan(35*Math.PI/360))
 watch.position.x=mobile?0:h*camera.aspect*(.145*explode+.246*deep-.215*end-.235*b)
 watch.position.y=h*(mobile?(.14*explode+.145*deep+.205*(end+b)):0)+hero*(.22+.045*Math.sin(t))-.43*macro
 watch.rotation.set(-.32*hero-1.13*explode-.14*deep-.16*end-.35*b,.38*hero+.19*explode+.2*deep+spin+angle-.36*b+Math.sin(t*.68)*.055,-.39*hero-.12*explode+.21*deep-.12*end+.49*b,'ZXY')
 base.position.z=-2.45*explode;works.position.z=-1.12*explode
 face.position.z=.16*explode+deep*6;hands.position.z=1.34*explode+deep*7;glass.position.z=2.55*explode+deep*8
 for(const obj of [face,hands,glass]){obj.visible=deep<.73;obj.position.y=7*smooth(deep,.05,.72)}
 tick(t,time);renderer.render(scene,camera);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)



