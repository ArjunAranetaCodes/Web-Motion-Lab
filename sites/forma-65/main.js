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
const renderer=new T.WebGLRenderer({canvas:$('#studio'),antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.08,105)
const pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(new RoomEnvironment()).texture
scene.environmentIntensity=.55
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const sun=new T.DirectionalLight(0xfff8f0,2)
sun.position.set(-6,12,-6)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:40})
sun.shadow.normalBias=.014
sun.shadow.bias=-.00015
sun.shadow.radius=4
scene.add(sun,new T.HemisphereLight(0xffffff,0xe1d8ce,.32))
const mat=(color,metalness=0,roughness=.57)=>new T.MeshStandardMaterial({color,metalness,roughness})
function mesh(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o
}
const boxes=new Map()
function box(p,w,h,d,r,m,x,y,z){
 const id=[w,h,d,r].join()
 if(!boxes.has(id))boxes.set(id,new RoundedBoxGeometry(w,h,d,2,r))
 return mesh(p,boxes.get(id),m,x,y,z)
}
const palette=[
 ['#ebe8df','#838581','#ff5817','#babbb8','#efeee9','#212223'],
 ['#393b40','#202126','#ff5820','#515359','#232429','#faf9f4'],
 ['#c2d0bb','#567465','#ffb055','#84998a','#e1e8df','#1e3128']
].map(a=>a.map(c=>new T.Color(c)))
const parts=[],keys=[],metal=mat(0xbbbbbb,.72,.34),black=mat(0x17171a),pcb=mat(0x24433f,.35),led=mat(0xff6519)
led.emissive.set(0xff5010)
function part(x,y,z,lift,delay,spread=0){
 const g=new T.Group();scene.add(g)
 const n=Math.sin(parts.length*713.83)
 parts.push({g,x,y,z,lift,delay,spread,n});return g
}
const base=part(0,0,0,0,0)
box(base,16.65,.6,5.69,.19,metal,0,0,0)
box(base,16.32,.13,5.42,.06,black,0,.27,0)
const board=part(0,.36,0,1.32,.22)
box(board,16.1,.09,5.11,.04,pcb,0,0,0)
const plate=part(0,.46,0,2.46,.16)
box(plate,16.12,.12,5.12,.045,metal,0,0,0)
box(plate,16,.04,5,.02,black,0,.07,0)
const caps=new Map()
function cap(w){
 if(caps.has(w))return caps.get(w)
 const pos=[],uv=[],idx=[],N=36
 let j=0
 for(const [y,inset,r] of [[0,.018,.09],[.025,0,.1],[.078,0,.1],[.43,.068,.119],[.465,.078,.125],[.49,.098,.114],[.505,.13,.09],[.507,.16,.075],[.496,.24,.06],[.488,.34,.04],[.487,.44,.014]]){
 for(let k=0;k<N;k++){
 const q=Math.floor(k/9),a=(q+k%9/8)*Math.PI/2
 const x=(q===0||q===3?1:-1)*(w/2-inset-r)+r*Math.cos(a),z=(q<2?1:-1)*(.475-inset-r)+r*Math.sin(a)
 pos.push(x,y,z);uv.push(x/w+.5,.5-z/.95)
 const i=j*N+k,b=j*N+(k+1)%N
 if(j)idx.push(i-N,i,b,b,b-N,i-N)
 }j++}
 for(let k=1;k<N-1;k++)idx.push((j-1)*N,(j-1)*N+k+1,(j-1)*N+k)
 const g=new T.BufferGeometry()
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();caps.set(w,g);return g
}
function legend(name,w){
 const c=document.createElement('canvas');c.width=Math.round(w*256);c.height=256
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle'
 const labels=name.split('|')
 ctx.font='600 '+(labels.length>1?43:name.length>1?47:65)+'px Arial'
 labels.forEach((l,i)=>ctx.fillText(l,c.width/2,labels.length>1?99+i*60:131))
 const map=new T.CanvasTexture(c);map.anisotropy=8
 return new T.MeshBasicMaterial({map,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false})
}
const rows=[
 'Esc !|1 @|2 #|3 $|4 %|5 ^|6 &|7 *|8 (|9 )|0 _|- +|= Backspace:2 Del',
 'Tab:1.5 Q W E R T Y U I O P {|[ }|] ¦|\\:1.5 Home',
 'Caps:1.75 A S D F G H J K L :|; "|’ Enter:2.25 PgUp',
 'Shift:2.25 Z X C V B N M <|, >|. ?|/ Shift:1.75 ↑ PgDn',
 'Ctrl:1.25 Win:1.25 Alt:1.25 Space:6.25 Alt Fn Ctrl ← ↓ →'
]
rows.forEach((row,r)=>{
 let cursor=-8
 row.split(' ').forEach((token,col)=>{
 const [name,size]=token.startsWith(':')?[token]:token.split(':'),width=Number(size)||1,w=width-.05
 const x=cursor+width/2,z=r-2;cursor+=width
 const tone=name==='Esc'?2:((width>1&&name!=='Space')||x>6.95||r===4&&name!=='Space'?1:0)
 const delay=(x+8+r)*.012
 const sw=part(x,.555,z,3.74,delay+.09,.45)
 box(sw,.68,.25,.68,.05,black,0,.1,0)
 box(sw,.52,.15,.52,.04,led,0,.27,0)
 box(sw,.14,.18,.36,.02,black,0,.38,0)
 box(sw,.36,.18,.14,.02,black,0,.38,0)
 box(board,.61,.025,.62,.01,black,x,.055,z)
 const g=part(x,.69,z,5.6+Math.sin(col*7+r)*.56,delay,1.3)
 const m=mat(0xffffff),key=mesh(g,cap(w),m)
 let ink
 if(name!=='Space'){
 ink=legend(name,w)
 const print=mesh(g,key.geometry,ink);print.castShadow=false;print.receiveShadow=false
 }
 keys.push({g,m,ink,tone,delay})
 })
})
const floor=mesh(scene,new T.PlaneGeometry(190,190),new T.ShadowMaterial({opacity:.23}),0,-.31,0)
floor.rotation.x=-Math.PI/2;floor.castShadow=false
const wash=document.createElement('canvas');wash.width=wash.height=256
const ctx=wash.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128)
gradient.addColorStop(0,'#000b');gradient.addColorStop(.65,'#0006');gradient.addColorStop(1,'#0000')
ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
const shade=mesh(scene,new T.PlaneGeometry(23,8.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(wash),transparent:true,depthWrite:false}),0,-.305,0)
shade.rotation.x=-Math.PI/2;shade.castShadow=false
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
const rt=new T.WebGLRenderTarget(1,1,{samples:2,depthTexture:new T.DepthTexture(1,1)})
const uniforms={img:{value:rt.texture},depth:{value:rt.depthTexture},pixel:{value:new T.Vector2()},blur:{value:1},focus:{value:7.6},glow:{value:0}}
const quad=new FullScreenQuad(new T.ShaderMaterial({
 uniforms,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;
 uniform sampler2D img,depth;
 uniform vec2 pixel;
 uniform float blur,focus,glow;
 float dist(vec2 uv){return 8.4/(105.-texture2D(depth,uv).r*104.92);}
 void main(){
 float z=dist(v);
 float radius=blur*min(6.,max(0.,abs(z-focus)-.32)*3.);
 vec3 col=texture2D(img,v).rgb;
 vec3 sum=col,light=vec3(0.);
 float ao=0.;
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<12;i++){
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 vec2 delta=dir*pixel*sqrt((float(i)+1.)/12.);
 float diff=z-dist(v+delta*10.);
 ao+=smoothstep(.035,.18,diff)*(1.-smoothstep(.26,.96,diff));
 if(radius>.2)sum+=texture2D(img,v+delta*radius).rgb;
 if(glow>.01){
 vec3 l=texture2D(img,v+delta*15.).rgb;
 light+=l*smoothstep(.35,.93,l.r-l.g);
 }
 }
 if(radius>.2)col=sum/13.;
 col*=1.-ao*.047;
 col+=glow*light*.035;
 if(z<45.)col*=1.+.035*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))

const lenis=new Lenis({smoothWheel:!reduced,lerp:.12})
lenis.on('scroll',ScrollTrigger.update)
const state={p:0}
gsap.timeline({scrollTrigger:{start:0,end:'max',scrub:reduced?true:.42}}).to(state,{p:4,ease:'none',duration:4})
const clamp=v=>Math.min(1,Math.max(0,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
let aspect,mobile,chapter=0,choice=1,old=1,wave=1,audio,sound=false
function resize(){
 aspect=innerWidth/innerHeight;mobile=aspect<=1
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)
 rt.setSize(renderer.domElement.width,renderer.domElement.height)
 uniforms.pixel.value.set(1/rt.width,1/rt.height)
 camera.aspect=aspect;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
function clickSound(){
 if(!sound)return
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
 osc.type='triangle';osc.frequency.setValueAtTime(950,t);osc.frequency.exponentialRampToValueAtTime(130,t+.045)
 gain.gain.setValueAtTime(.16,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.08)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.08)
}
$('#sound').onclick=e=>{audio??=new AudioContext();audio.resume();sound=!sound;e.currentTarget.lastChild.nodeValue=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound);clickSound()}
function go(i){lenis.scrollTo(lenis.limit*((i+5)%5)/4,{duration:1.05,immediate:reduced})}
all('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go))
$('#next').onclick=()=>go(chapter+1)
$('#prev').onclick=()=>go(chapter-1)
let pending=null
const options=all('#options button')
function select(i){
 if(wave<1 && i!==choice){pending=i;return}
 if(i!==choice){
 old=choice;choice=i;wave=reduced?1:0;clickSound()
 }
 options.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('strong').textContent=options[i].ariaLabel
}
options.forEach((b,i)=>b.onclick=()=>select(i));select(1)
const sections=all('section'),nav=all('nav button'),bg=new T.Color(),ink=new T.Color()
scene.background=bg
function draw(time,dt){
 wave=clamp(wave+dt/1150);if(wave===1&&pending!==null){const index=pending;pending=null;select(index)}
 const p=reduced?Math.round(state.p):state.p,c=Math.round(p)
 if(chapter!==c){chapter=c;clickSound()}
 sections.forEach((el,i)=>{
 const f=1-smooth((Math.abs(p-i)-.09)/.31)
 el.style.opacity=f;el.style.translate='0 '+((i<p?-1:1)*(1-f)*24)+'px'
 el.style.clipPath='inset(0 -10% '+(1-f)*100+'% -10%)'
 el.classList.toggle('live',f>.5);el.inert=f<=.5
 })
 nav.forEach((el,i)=>el.classList.toggle('active',i===(c<2?0:c<4?1:2)))
 $('em').textContent='0'+(c+1);$('#meter i').style.width=(20+p*20)+'%'
 const night=smooth((p-2.15)/.8),finish=smooth((p-3.35)/.65)
 function tint(out,index,t=wave){
 out.copy(palette[0][index]).lerp(palette[1][index],night)
 if(finish)out.lerp(tmp.copy(palette[old][index]).lerp(palette[choice][index],smooth(t)),finish)
 }
 const tmp=new T.Color()
 tint(bg,4);tint(ink,5);tint(metal.color,3)
 document.body.style.setProperty('--ink','#'+(bg.r>.32?palette[0][5]:palette[1][5]).getHexString())
 const dark=1-bg.r
 sun.intensity=1.52-dark*.58;scene.environmentIntensity=.39-dark*.12
 led.emissiveIntensity=.08+dark*2.5
 const explode=smooth((p-1.13)/.85)*(1-smooth((p-3.02)/.86))
 for(const {g,x,y,z,lift,delay,spread,n} of parts){
 const a=smooth((p-1.08-delay)/.59)*(1-smooth((p-3.01-delay)/.61))
 g.position.set(x*(1+a*spread*.075),y+lift*a,z*(1+a*spread*.29))
 g.rotation.set(n*a*spread*.23,n*a*spread*.17,Math.cos(n*13)*a*spread*.13)
 }
 for(const {g,m,ink,tone,delay} of keys){
 const t=clamp((wave-delay*2.3)*2.25),rise=Math.sin(t*Math.PI)**2*finish
 g.position.y+=rise*.85;g.rotation.x+=rise*.38;g.rotation.z+=rise*.17
 tint(m.color,tone,t)
 if(ink){tint(ink.color,5,t);if(tone)ink.color.set(0xffffff)}
 }
 const fit=Math.max(1,1.64/aspect)
 const views=mobile?[
 [-6.9,1,-1.75,-.53,.92,9], [0,1,0,-.25,.98,29/aspect],[0,3,0,.27,.47,30/aspect],[0,3,0,.32,.69,29/aspect],[0,1,0,-.31,.88,29/aspect]
 ]:[
 [-8.28,1,-2.04,-.55,.87,7.6],[-4.35,1,-1,-.39,1.01,27*fit],[-5.6,3.5,0,.18,.39,32*fit],[-5.6,3,1,.42,.56,31*fit],[-4.8,1,0,-.31,.9,27*fit]]
 const i=Math.min(3,Math.floor(p)),u=smooth(p-i)
 let [x,y,z,az,el,d]=views[i].map((v,j)=>T.MathUtils.lerp(v,views[i+1][j],u))
 if(!reduced){
 const drift=Math.sin(time*.42)*(1-smooth(p*2))
 az+=drift*.026;x+=drift*.075
 }
 const pass=Math.sin(Math.PI*clamp(p-2))**4
 d=T.MathUtils.lerp(d,3.4,pass)
 x=T.MathUtils.lerp(x,0,pass);y=T.MathUtils.lerp(y,4.95,pass);el*=1-pass
 az+=Math.sin(u*Math.PI)*.23
 camera.position.set(x+d*Math.sin(az)*Math.cos(el),y+d*Math.sin(el),z+d*Math.cos(az)*Math.cos(el))
 camera.lookAt(x,y,z)
 camera.setViewOffset(innerWidth,innerHeight,0,mobile?-innerHeight*(.16+.04*(1-smooth(p)))*(1-pass):0,innerWidth,innerHeight)
 uniforms.blur.value=(1-smooth(p*1.8))*.9+pass*.6
 uniforms.focus.value=mobile?9.15:7.92
 if(pass>.01)uniforms.focus.value=d
 uniforms.glow.value=dark
 renderer.setRenderTarget(rt)
 renderer.render(scene,camera);renderer.setRenderTarget(null);quad.render(renderer)
}
let last=''
gsap.ticker.add((s,dt)=>{
 lenis.raf(s*1000)
 const id=[state.p,wave,choice,innerWidth,innerHeight].join()
 if(last===id&&(reduced||state.p>=.5))return
 last=id;draw(s,dt)
})
gsap.ticker.lagSmoothing(0)
