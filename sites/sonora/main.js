import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import '@fontsource-variable/inter'
import './style.css'
gsap.registerPlugin(ScrollTrigger)
const $=s=>document.querySelector(s),pi=Math.PI
const renderer=new T.WebGLRenderer({canvas:$('canvas'),alpha:true,antialias:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,90)
scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture
scene.environmentIntensity=.53
renderer.toneMapping=T.NeutralToneMapping
const light=new T.DirectionalLight(0xfff7eb,1.75)
light.position.set(-4,7,4);scene.add(light)
renderer.shadowMap.enabled=true
light.castShadow=true;light.shadow.mapSize.set(2048,2048)
light.shadow.normalBias=.012;light.shadow.bias=-.00015;light.shadow.radius=4
function noise(){
 const data=Uint8Array.from({length:512*512},()=>Math.random()*256)
 const t=new T.DataTexture(data,512,512,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,2);t.needsUpdate=true;return t
}
const grain=noise(),brush=noise();brush.repeat.set(.07,4)
const mat=(color,metalness=0,roughness=.5,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
const leather=mat(0xe3d7c3,0,.79,{bumpMap:grain,bumpScale:.011}),shell=mat(0xefe6d3,.25,.36),metal=mat(0xd6cfc3,.86,.34,{bumpMap:brush,bumpScale:.002}),edge=mat(0xc0b6a6,.94,.2),black=mat(0x292723),orange=mat(0xf4560b,.18),cloth=mat(0xb63b09,0,.9,{bumpMap:grain,bumpScale:.04})
function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o}
function box(p,x,y,z,w,h,d,r,m){return mesh(p,new RoundedBoxGeometry(w,h,d,4,r),m,x,y,z)}
const folds=[]
const rig=group(scene),head=group(rig)
function surface(p,m,n,k,fn){
 const g=new T.PlaneGeometry(1,1,n,k),pos=g.attributes.position
 for(let j=0;j<=k;j++)for(let i=0;i<=n;i++)pos.setXYZ(j*(n+1)+i,...fn(i/n,j/k))
 g.computeVertexNormals();m.side=T.DoubleSide;return mesh(p,g,m)
}
const pow=a=>Math.sign(a)*Math.abs(a)**.55
function band(angle,w,h,r,m){
 surface(head,m,180,56,(u,v)=>{
 const a=(u-.5)*angle*2,b=v*2*pi,d=r+h*pow(Math.cos(b))
 return [Math.sin(a)*d,.29+Math.cos(a)*d*1.06,w*pow(Math.sin(b))]
 })
}
band(1.53,.29,.065,1.54,metal)
band(1.28,.35,.122,1.59,leather)
band(1.24,.334,.132,1.46,leather)
const layers=[]
function part(p,d){const g=group(p);layers.push([g,p.parent.parent.scale.x<0?0:d]);return g}
for(const sign of [-1,1]){
 const side=group(head);side.scale.x=sign
 const hinge=group(side,1.53,.35);hinge.rotation.z=-.09
 box(hinge,0,.49,0,.28,.18,.72,.065,shell)
 box(hinge,0,.377,0,.21,.036,.61,.014,orange)
 box(hinge,0,.18,0,.19,.36,.54,.06,metal)
 box(hinge,0,-.09,0,.25,.25,.56,.11,edge)
 box(hinge,0,-.31,0,.21,.34,.43,.07,shell)
 const fold=group(side,1.53,.26);folds.push([fold,sign]);const cup=group(fold,-.15,-1.23);cup.rotation.z=-.19
 function oval(p,m,profile,ratio=.83,wrinkle=false){
 const curve=new T.CatmullRomCurve3(profile.map(([x,r])=>new T.Vector3(x,r,0)))
 surface(p,m,wrinkle?384:128,profile.length*4,(u,v)=>{
 const a=u*2*pi,{x,y}=curve.getPoint(v)
 const r=y+(wrinkle?.006*Math.sin(a*93+x*4+Math.sin(a*21)*2)*Math.cos(a*37)*Math.sin(v*pi):0)
 return [x,r*Math.cos(a),r*ratio*Math.sin(a)]
 })
 }
 const pad=part(cup,-.71),body=part(cup,.57),cap=part(cup,1.24)
 oval(pad,leather,[[-.13,1],[-.24,1.04],[-.47,1.04],[-.62,.98],[-.675,.84],[-.66,.7],[-.58,.62],[-.34,.57],[-.14,.58],[-.13,1]],.83,true)
 oval(pad,leather,[[-.31,1.04],[-.32,1.055],[-.335,1.04]])
 oval(pad,cloth,[[-.22,0],[-.216,.58],[-.18,.67]])
 oval(pad,black,[[-.16,.99],[-.105,.99],[-.105,.6]])
 oval(body,shell,[[-.11,.01],[-.11,1],[-.065,1.027],[.127,1.025],[.22,.986],[.27,.91],[.27,.01]])
 oval(body,black,[[.22,.97],[.255,.965],[.29,.91]])
 oval(cap,edge,[[.25,.94],[.28,.965],[.31,.958],[.33,.93]])
 oval(cap,metal,[[.26,.001],[.26,.87],[.31,.952],[.36,.93],[.435,.77],[.49,.48],[.51,.001]])
 for(let i=-2;i<=2;i++)box(cap,.51-.003*i*i,0,i*.071,.019,.36-.119*Math.abs(i),.043,.009,orange)
 for(let i=-6;i<=6;i++){
 const a=i*.049+.48
 box(body,.054,-1.026*Math.cos(a),.85*Math.sin(a),.069,.024,.022,.01,black).rotation.x=-a
 }
 box(body,.04,-.04,.855,.11,.32,.043,.021,edge)
 box(body,.04,-.36,.801,.105,.125,.064,.03,orange).rotation.x=.32
 oval(cup,black,[[-.098,0],[-.098,.89],[.01,.89],[.01,0]])
 oval(cup,orange,[[0,.74],[.06,.75],[.08,.68],[.07,.52],[.01,.52]],1)
 oval(cup,metal,[[.04,.57],[.1,.45],[.074,.33],[.17,.17],[.18,0]],1)
 for(let j=0;j<3;j++)for(let i=0;i<36;i++){
 const a=i*pi/18,r=.55+j*.058
 mesh(cup,new T.SphereGeometry(.014,6,4),black,.078,r*Math.cos(a),r*Math.sin(a))
 }
}
const copy=[
 ['S–01   /   Wireless Headphones','Sonora<sup>®</sup>','Pure sound. Soft touch.'],
 ['01   /   Design','Made to fold.','Brushed aluminum hinges fold inward. Soft leather cushions rest gently around the ear.'],
 ['02   /   Acoustics','Inside the<br> sound.','A suspended 40 mm driver sits between the acoustic chamber and the cushion.'],
 ['03   /   Finishes','Your finish.','Choose a finish below. Drag the headphones to see them from every angle.']
]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let mobile,step=-1,progress=0,spin=0,drag=null
const intro={zoom:reduced?1:2.1}
function draw(){
 const t=reduced?step:progress,a=Math.min(t,1),e=Math.max(0,1-Math.abs(t-2)),f=Math.max(0,t-2)
 const width=innerWidth,height=innerHeight
 const scale=Math.min(mobile?.5:.718,(mobile?.995:.49)*width/height)*intro.zoom
 cam.position.z=4.65/(scale*.536)*(1+.28*e-(mobile?.12:.36)*(a-e-f))
 cam.setViewOffset(width,height,-width*(mobile?0:.197),-height*(mobile?.113:-.015),width,height)
 head.rotation.set(.11+.13*e,-.89-.37*a+.63*e+.37*f+spin,-.23+.35*a-.2*e,'ZXY')
 rig.position.y=-(a-e-f)*.32
 for(const [fold,sign] of folds)fold.rotation.z=-(sign<0?.91:.19)*(a-e-f)
 for(const [g,d] of layers)g.position.x=e*d
 light.position.x=-4+7*a-7*f
 renderer.render(scene,cam)
}
function resize(){
 mobile=innerWidth/innerHeight<=.9
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false)
 draw()
}
function update(v){
 progress=v
 const n=Math.round(v)
 if(n!==step){
 step=n;spin=0; document.querySelector("main").classList.toggle('close',n===1)
 const [tag,title,desc]=copy[n]
 $('small').textContent=tag;$('h1').innerHTML=title;$('p').textContent=desc
 $('article').classList.toggle('detail',!!n)
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===n))
 $('b').textContent=n===3?'Back to top':n?'Keep scrolling':'Scroll to explore'
 $('i').textContent=n===3?'↑':'↓'
 if(!reduced)gsap.fromTo('article',{opacity:0,y:12},{opacity:1,y:0,duration:.45,overwrite:true})
 }
 draw()
}
const lenis=new Lenis({autoRaf:true,smoothWheel:!reduced})
lenis.on('scroll',ScrollTrigger.update)
function go(n){lenis.scrollTo((document.documentElement.scrollHeight-innerHeight)*n/3,{immediate:reduced,duration:1.1})}
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step))
$('.next').onclick=()=>go((step+1)%4)
$('.spec').onclick=()=>{$('dialog').showModal();lenis.stop()}
$('dialog').onclose=()=>lenis.start()
$('dialog').onclick=ev=>{if(ev.target===$('dialog'))$('dialog').close()}
const finishes=[['Ivory','#e3d7c3','#efe6d3','#d6cfc3'],['Ember','#b64b20','#d96128','#ba714b'],['Graphite','#373735','#494947','#636361']]
finishes.forEach(([name,...colors],i)=>{
 const btn=document.createElement('button');btn.style.background=colors[0];btn.setAttribute('aria-label',name)
 $('aside div').append(btn)
 btn.onclick=()=>{
 $('label').textContent=name
 for(const b of $('aside div').children)b.setAttribute('aria-pressed',b===btn)
 ;[leather,shell,metal].forEach((m,j)=>{
 const {r,g,b}=new T.Color(colors[j])
 gsap.to(m.color,{r,g,b,duration:reduced?0:.48,overwrite:true,onUpdate:draw})
 })
 }
 btn.setAttribute('aria-pressed',!i)
})
$('label').textContent='Ivory'
const canvas=$('canvas')
canvas.style.touchAction='pan-y';canvas.style.cursor='grab'
canvas.onpointerdown=ev=>{drag=ev.clientX;canvas.setPointerCapture(ev.pointerId)}
canvas.onpointermove=ev=>{if(drag!==null){spin+=(ev.clientX-drag)*.012;drag=ev.clientX;draw()}}
canvas.onlostpointercapture=()=>drag=null
update(0);resize();window.addEventListener('resize',resize)
ScrollTrigger.create({start:0,end:'max',onUpdate:self=>update(self.progress*3)})
if(!reduced)gsap.to(intro,{zoom:1,duration:1.5,ease:'power3.out',onUpdate:draw})


