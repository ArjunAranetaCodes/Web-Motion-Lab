import './style.css'
import '@fontsource-variable/inter'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
gsap.registerPlugin(ScrollTrigger)
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.08,105)
const pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(new RoomEnvironment()).texture

const tau=Math.PI*2, rig=new T.Group()
scene.add(rig)
const key=new T.DirectionalLight(0xfffaff,2.1)
key.position.set(-4,7,4);scene.add(key)
scene.environmentIntensity=.72
function texture(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size
 paint(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t
}
const grain=texture(512,(c,n)=>{
 for(let i=0;i<n*n;i++){c.fillStyle='hsl(0 0% '+Math.random()*95+'%)';c.fillRect(i%n,i>>9,1,1)}
})
grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(1,.45)
const mat=(color,metalness=.6,roughness=.34,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts})
const silver=mat(0xd4d2cd,.8,.31,{bumpMap:grain,bumpScale:.002}),chrome=mat(0xdcdcdc,.94,.2),black=mat(0x141416),edge=mat(0x343435,.85,.25),leather=mat(0x303031,.14,.75,{map:grain,bumpMap:grain,bumpScale:.13}),ink=mat(0x050506),red=mat(0xff4210,0)
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const box=(p,w,h,d,r,m,...pos)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,...pos)
function tube(p,r,d,m,x,y,z,up=false){
 const o=mesh(p,new T.CylinderGeometry(r,r,d,112),m,x,y,z)
 if(!up)o.rotation.x=Math.PI/2
 return o
}
function ring(p,r,t,m,z){return mesh(p,new T.TorusGeometry(r,t,10,144),m,0,0,z)}
function teeth(p,r,h,n,m,x,y,z,up=false){
 const o=new T.InstancedMesh(new T.BoxGeometry(.014,h,.016),m,n),a=new T.Object3D()
 for(let i=0;i<n;i++){a.rotation.y=tau*i/n;a.position.set(Math.sin(a.rotation.y)*r,0,Math.cos(a.rotation.y)*r);a.updateMatrix();o.setMatrixAt(i,a.matrix)}
 if(!up)o.rotation.x=Math.PI/2;o.position.set(x,y,z);p.add(o)
}
function label(str,w,x,y,z,color='#171717'){
 const map=texture(512,c=>{c.fillStyle=color;c.font='bold 90px Arial';c.textAlign='center';c.fillText(str,256,280,500)})
 mesh(rig,new T.PlaneGeometry(w,w),new T.MeshBasicMaterial({map,transparent:true}),x,y,z)
}
box(rig,5.4,3.13,1.46,.19,black,0,0,0)
box(rig,5.43,2.28,1.5,.16,leather,0,-.235,0)
box(rig,5.44,.69,1.51,.12,silver,0,1.239,0)
box(rig,5.43,.215,1.5,.09,silver,0,-1.485,0)
box(rig,.85,2.24,.44,.2,leather,-2.2,-.23,.733)
label('L U M E N',1.09,-1.95,1.24,.76)
label('L-01',.55,1.12,1.24,.76)
box(rig,.93,.51,.08,.075,edge,2.01,1.235,.767)
box(rig,.82,.408,.07,.06,ink,2.01,1.235,.79)
box(rig,.66,.33,.04,.055,mat(0x182129,.92,.09),2.01,1.235,.817)
for(let x of [-.98,.79])tube(rig,.067,.04,ink,x,1.23,.76)
tube(rig,.11,.045,red,1.99,.55,.76)
for(let x of [-2.75,2.75])tube(rig,.13,.24,chrome,x,.66,0).rotation.z=Math.PI/2
for(let [x,r,h] of [[-2.12,.45,.24],[-1.17,.33,.16],[1.95,.39,.22]]){
 tube(rig,r+.02,.05,black,x,1.595,0,true)
 tube(rig,r,h,silver,x,1.62+h/2,0,true)
 teeth(rig,r,h*.8,90,silver,x,1.62+h/2,0,true)
 tube(rig,r*.77,.018,chrome,x,1.62+h,0,true)
 tube(rig,r*.74,.025,silver,x,1.62+h,0,true)
 for(let i=0;i<24;i++){let a=i*tau/24;box(rig,.016,.01,.05,0,black,x+r*.87*Math.sin(a),1.622+h,r*.87*Math.cos(a)).rotation.y=a}
}
tube(rig,.21,.15,chrome,-1.17,1.85,0,true)
box(rig,.82,.05,.83,.02,edge,0,1.6,0)
for(let x of [-.34,.34])box(rig,.14,.1,.8,.02,silver,x,1.65,0)

const parts=[],blades=[]
for(let j=0;j<5;j++){
 const p=new T.Group();parts.push(p);rig.add(p)
 const r=[1.22,1.17,1.13,1.115,1.1][j]
 const profile=[[.64,0],[r-.02,0],[r,.02],[r,.26],[r-.025,.28],[.64,.28],[.64,0]]
 mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),144),j===0?chrome:black).rotation.x=Math.PI/2
 ring(p,r-.012,.014,edge,.278)
 if(j===1||j===3)teeth(p,r,.225,224,edge,0,0,.14)
 if(j===0)tube(p,.7,.16,ink,0,0,0)
 if(j===2||j===1){
 const glass=mesh(p,new T.SphereGeometry(.69,64,32),mat(0x243048,.7,.09,{transparent:true,opacity:.53}),0,0,.13);glass.scale.z=.32
 }
}
const front=parts[4]
for(let i=0;i<10;i++)ring(front,.65+i*.018,.009,i%3?black:edge,.286)
ring(front,1.06,.008,chrome,.282)
const lettering=texture(1024,c=>{
 c.translate(512,512);c.fillStyle='#e3e1da';c.font='500 34px Arial';c.textAlign='center'
 for(let [s,a] of [['L U M E N    •    A S P H E R I C A L',0],['35 mm     1 : 1.8     Ø 49',Math.PI]]){
 Array.from(s).forEach((l,i)=>{c.save();c.rotate(a+(i-(s.length-1)/2)*.058);c.fillText(l,0,-424);c.restore()})
 }
})
mesh(front,new T.PlaneGeometry(2.2,2.2),new T.MeshBasicMaterial({map:lettering,transparent:true}),0,0,.29)
tube(front,.65,.01,ink,0,0,.215)
for(let i=0;i<9;i++){
 const pivot=new T.Group();front.add(pivot);pivot.rotation.z=i*tau/9
 const shape=new T.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(.4,.08,.67,.42);shape.lineTo(.72,-.26);shape.lineTo(.36,-.26);shape.closePath()
 blades.push(mesh(pivot,new T.ShapeGeometry(shape),mat(0x24252b,.44,.5),0,0,.22+i*.001))
}
const shine=texture(512,c=>{
 c.translate(256,256)
 let g=c.createRadialGradient(0,0,18,0,0,255)
 ;['#00000000','#34447265','#04041c77','#41537699','#060719dd'].forEach((s,i)=>g.addColorStop(i/4,s))
 c.fillStyle=g;c.fillRect(-256,-256,512,512)
 for(let [x,y,r,b,col] of [[-90,-124,99,40,'#b7ccff62'],[-54,-88,42,19,'#afffffa0'],[130,102,51,21,'#bb80ff77'],[60,53,10,8,'#fff9']]){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,b,-.58,0,tau);c.fill()}
})
shine.colorSpace=T.SRGBColorSpace
mesh(front,new T.CircleGeometry(.645,100),new T.MeshBasicMaterial({transparent:true,map:shine}),0,0,.31)

$('svg').innerHTML=Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+' 16 16)" d="M2.1 10 A15.2 15.2 0 0 1 13.3 1 L19 10 Z"/>').join('')
const state={v:0,intro:0},lenis=reduced?null:new Lenis({autoRaf:true})
lenis?.on('scroll',ScrollTrigger.update)
let mobile,aspect,dirty=true,current=0,pastShutter=false
function resize(){
 aspect=innerWidth/innerHeight;mobile=aspect<=.8||innerWidth<=700
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=aspect;camera.updateProjectionMatrix();dirty=true
}
resize();addEventListener('resize',resize)
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
function draw(){
 dirty=false
 const v=reduced?Math.round(state.v):state.v,a=smooth(v),e=smooth(v-1),f=smooth(v-2),split=e-f
 current=Math.round(v)
 let w=mobile?Math.max(6.8,12*aspect):Math.max(9.3,9.4*aspect)
 w=w*(1-a)+(mobile?Math.max(7.3,14*aspect):Math.max(11,8*aspect))*a+split*3+f*(mobile?.45:2)
 camera.position.z=w/(2*Math.tan(17.5*Math.PI/180)*aspect)
 rig.rotation.set(.26-.21*a+.18*e,-.4+.36*a-.97*e+.48*f,-.115+.115*a+.09*split)
 rig.position.set(w*(mobile?.025*(1-a)+.12*split:.025+.19*a+.074*split),w/aspect*(mobile?-.043-.09*a:-.046+.076*a),-.48)
 parts.forEach((p,j)=>p.position.set(.16,-.19,.75+j*(.287+.87*split)))
 blades.forEach(o=>{o.position.x=.11+.18*a-.09*e;o.rotation.z=.08+.48*a-.27*f})
 key.intensity=2.1-a+e
 gsap.set('h1',{autoAlpha:1-smooth(v*2),scale:1+.45*a})
 gsap.set('#shadow',{opacity:1-.75*split,x:mobile?0:innerWidth*.19*a})
 all('article').forEach((el,i)=>gsap.set(el,{autoAlpha:smooth(1.7-2.7*Math.abs(v-i-1))}))
 $('strong').textContent='0'+(current+1)
 $('main').style.setProperty('--progress',25*(current+1)+'%')
 all('nav button').forEach((el,i)=>el.setAttribute('aria-current',current===i))
 $('#next small').textContent=current===3?'Back to top':'Scroll to explore'
 $('#next span').textContent=current===3?'↑':'↓'
 const intro=state.intro*(1-a)
 camera.zoom=1+intro*5
 camera.updateProjectionMatrix()
 rig.position.x+=(.69-rig.position.x)*intro
 rig.position.y+=(.73-rig.position.y)*intro
 if(!reduced && pastShutter!==(v>.51)){
   pastShutter=v>.51
   $("main").animate([{clipPath:"circle(74% at center)"},{clipPath:"circle(0% at center)"},{clipPath:"circle(74% at center)"}],{duration:400,easing:"ease-in-out"})
 }

 renderer.render(scene,camera)
}
ScrollTrigger.create({start:0,end:'max',onUpdate:t=>{state.v=t.progress*3;dirty=true}})
function go(i){
 const top=(document.documentElement.scrollHeight-innerHeight)*i/3
 if(lenis)lenis.scrollTo(top,{duration:1.1});else window.scrollTo(0,top)
}
all('[data-i]').forEach(b=>b.onclick=()=>go(+b.dataset.i))
$('#next').onclick=()=>go((current+1)%4)
all('section button').forEach((b,i)=>b.onclick=()=>{
 all('section button').forEach(el=>el.setAttribute('aria-pressed',el===b))
 $('output').textContent=b.ariaLabel
 const c=new T.Color([0xd4d2cd,0x414145,0x80836b][i])
 gsap.to(silver.color,{r:c.r,g:c.g,b:c.b,duration:reduced?0:.5,onUpdate:()=>dirty=true,overwrite:true})
})
$('section button').click()
gsap.ticker.add(()=>{if(dirty)draw()})
draw()

if(!reduced&&!scrollY)gsap.fromTo(state,{intro:1},{intro:0,duration:1.55,ease:'power2.inOut',onUpdate:()=>dirty=true})

