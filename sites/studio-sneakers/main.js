import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource-variable/manrope'
import './style.css'
import * as T from 'three'
import {shoe,parts,laces,dyes} from './shoe'
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const palette=[['Electric Blue','#1044ff','#aecaff','#1747ef'],['Acid Green','#b2fc0a','#ddf498','#639505'],['Solar Orange','#ff5009','#ffbea0','#ea490b']]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})

const reflection=document.createElement("canvas")
reflection.id="reflection"
canvas.after(reflection)
const ctx=reflection.getContext("2d")
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,120)
scene.add(shoe,new T.HemisphereLight(0xffffff,0xb9c9ef,1.48))
function light(x,y,z,p){const l=new T.DirectionalLight(0xffffff,p);l.position.set(x,y,z);scene.add(l);return l}
light(-4,6,3,2.1);light(3,3,-4,3.2)
const fill=light(4,1,3,.85)
const waves=new T.Group();scene.add(waves)
for(let j=0;j<48;j++){
 const path=[]
 for(let i=-100;i<=100;i++){let x=i*.15;path.push(new T.Vector3(x,Math.sin(x*.95+j*.087)*1.25+(j-24)*.094,-j*.12))}
 waves.add(new T.Line(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({transparent:true})))
}
let mobile,w,h
function resize(){w=innerWidth;h=innerHeight;mobile=w<=760&&h>570;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(w,h);reflection.width=w/3;reflection.height=h/3}
resize();addEventListener('resize',resize)
let color=0,size=0,turn=0,drag=0,tilt=0,hold,progress=0,bagged=0,stamp=-10000
let cart=JSON.parse(localStorage.getItem('vyra-flux')||'[]')
const pad=n=>String(n).padStart(2,'0')
function choose(n){
 color=(n+3)%3;stamp=performance.now()
 const [name,c,b,a]=palette[color]
 document.body.style.setProperty('--bg',b);document.body.style.setProperty('--accent',a)
 $('#edition').textContent='Performance running'
 $('#name').textContent=name+' / Silver'
 $('#pager strong').textContent=pad(color+1)
 all('#colors button').forEach((el,i)=>{el.classList.toggle('active',i===color);el.setAttribute('aria-pressed',i===color)})
 if(!motion.matches)turn=.48
}
palette.forEach(([name,c],i)=>{let el=document.createElement('button');el.style.setProperty('--c',c);el.title=name;el.setAttribute('aria-label',name);el.onclick=()=>choose(i);$('#colors').append(el)})
choose(0);stamp=-5000;turn=0
all('#pager button').forEach((el,i)=>el.onclick=()=>choose(color+2*i-1))
const sizes=$('#sizes'),dialog=$('dialog')
function toggle(open){sizes.hidden=!open;$('#size').setAttribute('aria-expanded',open)}
$('#size').onclick=()=>toggle(sizes.hidden)
for(let i=5;i<=13;i+=.5){
 let b=document.createElement('button');b.textContent=i
 b.onclick=()=>{size=i;$('#size').textContent='US '+i+' ＋';toggle(false);all('#sizes button').forEach(el=>el.classList.toggle('active',el===b));$('#add').focus()}
 $('#sizes div').append(b)
}
document.addEventListener('click',e=>{if(!e.target.closest('#buy'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
function update(){
 cart=cart.filter(x=>x.q>0)
 localStorage.setItem('vyra-flux',JSON.stringify(cart))
 let count=cart.reduce((a,x)=>a+x.q,0)
 $('#count').textContent=count;$('#total').textContent='$'+count*180
 $('article').textContent=count?'':'Your bag is empty.'
 cart.forEach(x=>{
 let line=document.createElement('div')
 line.innerHTML='<strong>Flux 01 · '+palette[x.c][0]+'</strong><p></p><div class="row"><div><button aria-label="Decrease quantity">−</button>'+Number(x.q)+'<button aria-label="Increase quantity">+</button></div><strong>$'+x.q*180+'</strong></div>'
 line.querySelector('p').textContent='US '+x.size
 line.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{x.q+=2*i-1;update()})
 $('article').append(line)
 })
}
update()
function open(){toggle(false);dialog.showModal();document.body.style.overflow='hidden'}
dialog.onclose=()=>document.body.style.overflow=''
$('#bag').onclick=open;$('#close').onclick=$('#back').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
$('#add').onclick=()=>{
 if(!size){toggle(true);return}
 const x=cart.find(x=>x.c===color&&x.size===size)
 if(x)x.q++;else cart.push({size,c:color,q:1})
 update();open()
}
function go(n){scrollTo({top:(document.body.scrollHeight-h)*n/5,behavior:motion.matches?'instant':'smooth'});drag=tilt=0}
$('#home').onclick=()=>go(0)
all('nav button').forEach(el=>el.onclick=()=>go(+el.dataset.go))
$('#explore').onclick=()=>go((Math.round(progress)+1)%6)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);hold=[e.clientX,e.clientY,drag,tilt]}
canvas.onpointermove=e=>{if(hold){drag=hold[2]+(e.clientX-hold[0])*.009;tilt=T.MathUtils.clamp(hold[3]+(e.clientY-hold[1])*.006,-1,1)}}
canvas.onlostpointercapture=()=>hold=null
addEventListener('scroll',()=>{drag=tilt=0})
const stories=[null,['Air knit','Follow the open weave from the toe to the reinforced lace loops.'],['Soft landing','Watch the foam compress and rebound under the forefoot.'],['Inside Flux','A flexible plate sits between the sculpted foam and the rubber tread.'],['Energy return','The plate springs back as you roll forward into toe-off.'],null]
const clamp=x=>Math.min(1,Math.max(0,x)),mix=T.MathUtils.lerp
let last=performance.now(),chapter=-1
function frame(now){
 let reduced=motion.matches,dt=Math.min(.1,(now-last)*.001),k=reduced?1:1-Math.exp(-9*dt);last=now
 let target=clamp(scrollY/(document.body.scrollHeight-h))*5
 progress=mix(progress,target,k);bagged=mix(bagged,+dialog.open,k);turn*=1-k
 let p=progress,n=Math.round(p),j=Math.min(4,Math.floor(p)),t=T.MathUtils.smoothstep(p-j,0,1)
 const key=(...a)=>mix(a[j],a[j+1],t)
 if(chapter!==n){
 chapter=n
 $('#rail span').textContent=pad(n+1)+' / 06'
 $('#explore').textContent=n===5?'↑　 Back to top':'↓　 Scroll to explore'
 $('#story').hidden=!stories[n]
 if(stories[n]){ $('#story small').textContent='Technology / '+pad(n);$('#story h2').textContent=stories[n][0];$('#story p').textContent=stories[n][1]}
 all('nav button').forEach((el,i)=>el.classList.toggle('active',i===(n===0?0:n===5?2:1)))
 }
 $('#rail i').style.width=(p+1)*100/6+'%'
 $('h1').style.opacity=key(1,0,0,0,0,1)*(1-bagged)
 $('#story').style.opacity=clamp(1.7-Math.abs(p-n)*3.4)*(1-bagged)
 $('#shadow').style.opacity=key(1,0,1,.4,0,1)*(1-bagged)
 const explode=key(0,0,0,1,.25,0),wave=key(0,0,0,0,1,0)
 const bounce=reduced?0:Math.sin(now*.0016)
 const compress=key(0,0,1,0,0,0)*(reduced?.25:.2+.16*Math.sin(now*.004))
 parts.forEach((g,i)=>g.position.y=[.7*explode-compress,0,-.67*explode,-1.28*explode][i])
 parts[1].scale.y=1-compress
 laces.forEach((l,i)=>l.morphTargetInfluences[0]=reduced?0:key(0,0,0,.45,1,1-T.MathUtils.smoothstep(p,4+i%6*.09,4.54+i%6*.09)))
 let tint=new T.Color(palette[color][1])
 dyes.forEach(({m,delay,factor})=>{
 if(reduced||now-stamp>delay*800)m.color.lerp(tint.clone().multiplyScalar(factor),k)
 })
 fill.color.copy(tint).lerp(new T.Color('white'),.67)
 const span=mobile?7.1:Math.min(10.1,cam.aspect*11.25)
 let scale=key(1,reduced?1:mobile?1.42:1.63,.91,.69,reduced?.74:.59,1)
 let view=span/mix(scale,.62,bagged),vh=view/cam.aspect
 cam.position.z=vh/(2*Math.tan(16*Math.PI/180))
 shoe.position.set(view*mix(mobile?0:key(0,.32,.113,.1,.11,0),-.19,bagged),vh*((mobile?.045:-.015)+.008*bounce)+.09+explode*.24,0)
 shoe.rotation.order='YXZ'
 shoe.rotation.set(key(.24,.86,.08,.39,.65,.26)+tilt,key(-.32,.42,.03,-.38,-1.5,-.3)+drag+turn+bagged*.96,key(.22,-.27,0,.045,-.45,.21)+bounce*.012)
 waves.visible=wave>.001;waves.position.z=mix(-6,1,wave);waves.rotation.z=.23
 if(waves.visible)waves.children.forEach((line,i)=>{line.material.color.copy(tint);line.material.opacity=wave*.48;line.position.y=(reduced?0:.32*Math.sin(now*.003+i*.12))})
 renderer.render(scene,cam)
 reflection.style.opacity=.145*key(1,0,1,0,0,1)*(1-bagged)
 if(+reflection.style.opacity>0){
 ctx.clearRect(0,0,reflection.width,reflection.height)
 ctx.drawImage(canvas,0,0,reflection.width,reflection.height)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)


