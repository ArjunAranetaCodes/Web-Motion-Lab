import * as T from 'three'
import '@fontsource-variable/manrope'
import './style.css'
const $=s=>document.querySelector(s), canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setClearColor(0x07070a)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
camera.position.z=10
const uniforms={hue:{value:0},depth:{value:.58},time:{value:0}}
const material=new T.ShaderMaterial({uniforms,
vertexShader:`
varying vec3 N,A;
varying vec2 U;
void main(){
 N=normalMatrix*normal;
 A=normalMatrix*normalize(cross(normal,vec3(0.,0.,1.)));
 U=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,
fragmentShader:`
varying vec3 N,A;
varying vec2 U;
uniform float hue,depth,time;
void main(){
 vec3 n=normalize(N);
 float phase=6.283185*(U.x*154.+U.y*3.);
 float k=1.-smoothstep(1.,4.,fwidth(phase));
 vec3 tangent=normalize(dFdx(U.x)*dFdx(n)+dFdy(U.x)*dFdy(n));
 n=normalize(n+depth*.24*k*sin(phase)*tangent);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float f=1.-abs(n.z);
 float a=dot(r,vec3(.31,.72,-.38))+.18*sin(4.*r.x+time);
 float b=dot(r,vec3(-.63,.21,.58));
 float h=hue+4.12+1.55*a+1.12*b+1.5*f+.5*sin(time+U.x*12.566);
 vec3 film=.52+.48*cos(h+vec3(0.,-2.094,2.094));
 film=pow(film,vec3(1.15))*.84+vec3(.12,.105,.15);
 float light=.12+.74*pow(.5+.5*sin(6.*a),2.)+.47*pow(.5+.5*cos(8.*b),4.);
 vec3 col=(film+vec3(.05,.07,.16))*light;
 col+=vec3(.87,.96,1.)*(.78*exp(-160.*pow(abs(a-.36),2.))+.67*exp(-230.*pow(abs(b+.34),2.))+pow(f,4.));
 col*=1.-depth*k*.54*(.5+.5*cos(phase));
 gl_FragColor=vec4(col,1.);
}`})
class Loop extends T.Curve{
 constructor(id){super();this.id=id}
 getPoint(t,v=new T.Vector3()){
 const a=t*Math.PI*2,c=Math.cos,s=Math.sin
 if(this.id===0)return v.set(s(a)+2*s(2*a),c(a)-2*c(2*a),-s(3*a))
 if(this.id===1)return v.set(2.2*c(a),2.2*s(a),1.25*s(3*a))
 if(this.id===2)return v.set(2.65*c(a),1.55*s(2*a),1.25*s(a))
 if(this.id===3)return v.set(2.48*c(a),2.48*s(a),.42*s(2*a))
 if(this.id===4)return v.set(2.42*c(a),1.72*s(a),1.36*s(4*a))
 const r=2.1+.77*c(5*a)
 return v.set(r*c(a),r*s(a),.66*s(5*a))
 }}
// Interpolate the spine, then rebuild circular sections to preserve tube thickness.
const rings=720,sides=88
const names=['Helix','Bloom','Flux','Halo','Tide','Astra']
const count=names.length
const tint=[0,0,0,-1.45,.88,2.25]
document.body.style.setProperty('--gallery-height',count*100+'dvh')
const paths=names.map((_,i)=>new Loop(i))
const spines=paths.map(path=>path.getSpacedPoints(rings))
const radii=[.81,.98,.88,1.06,.66,.54]
const tube=new T.TubeGeometry(paths[0],rings,radii[0],sides,true)
const mesh=new T.Mesh(tube,material)
const {position,normal}=tube.attributes
position.setUsage(T.DynamicDrawUsage)
normal.setUsage(T.DynamicDrawUsage)
mesh.frustumCulled=false
const centers=spines[0].map(v=>v.clone())
const circle=Array.from({length:sides+1},(_,j)=>{
 const a=j*2*Math.PI/sides
 return [-Math.cos(a),Math.sin(a)]
})
const spine=new T.Curve()
spine.getTangentAt=(u,out=new T.Vector3())=>{
 const i=Math.round(u*rings)
 return out.subVectors(centers[(i+1)%rings],centers[(i+rings-1)%rings]).normalize()
}
const dir=new T.Vector3()
function morph(progress){
 const a=Math.min(count-2,Math.floor(progress)),b=a+1,t=progress-a
 const bulge=Math.sin(Math.PI*t)
 const radius=T.MathUtils.lerp(radii[a],radii[b],t)*(1-.16*bulge)
 for(let i=0;i<=rings;i++){
  const center=centers[i].lerpVectors(spines[a][i],spines[b][i],t)
  center.multiplyScalar(1+(a===0?.32:.09)*bulge)
 }
 const {normals,binormals}=spine.computeFrenetFrames(rings,true)
 let idx=0
 for(let i=0;i<=rings;i++){
  const c=centers[i]
  for(let j=0;j<=sides;j++){
   dir.copy(normals[i]).multiplyScalar(circle[j][0]).addScaledVector(binormals[i],circle[j][1])
   normal.setXYZ(idx,dir.x,dir.y,dir.z)
   position.setXYZ(idx++,c.x+radius*dir.x,c.y+radius*dir.y,c.z+radius*dir.z)
  }
 }
 position.needsUpdate=normal.needsUpdate=true
}
scene.add(mesh)
let id=0,x=0,y=0,clock=0,last=0,drag=false
const inputs=[...document.querySelectorAll('input')]
function resize(){
 const w=innerWidth,h=innerHeight,m=w<=700
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(w,h)
 Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2,far:5000})
 camera.position.z=2000
 camera.updateProjectionMatrix()
 mesh.scale.setScalar(Math.min(w*(m?.118:.081),h*(m?.070:.104)))
 mesh.position.set(m?0:w*.126,m?h*.108:0,0)
}
resize();addEventListener('resize',resize)
let progress=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function slideHeight(){return (document.documentElement.scrollHeight-innerHeight)/(count-1)}
function change(d){
 const current=scrollY/slideHeight()
 const next=d>0?Math.floor(current+.001)+1:Math.ceil(current-.001)-1
 scrollTo({top:((next+count)%count)*slideHeight(),behavior:reduced.matches?'instant':'smooth'})
}
function updateSlide(dt){
 const target=T.MathUtils.clamp(scrollY/slideHeight(),0,count-1)
 if(progress===target)return
 progress=reduced.matches||Math.abs(target-progress)<.0002?target:T.MathUtils.damp(progress,target,14,dt)
 morph(progress)
 $('em').style.setProperty('--progress',progress*100/(count-1)+'%')
 const nearest=Math.round(progress)
 if(nearest!==id){
  if(!reduced.matches)$("h1").animate([{opacity:.35,transform:"translateY("+Math.sign(nearest-id)*14+"px)"},{opacity:1,transform:"none"}],260)
  id=nearest
  $('b').textContent='0'+(id+1)
  $('h1').textContent=names[id]
 }
}
$('nav button').onclick=()=>change(-1)
$('nav button:last-child').onclick=()=>change(1)
onkeydown=e=>{if(!$('dialog[open]')&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowLeft'?-1:1)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=true}
canvas.onlostpointercapture=()=>drag=false
canvas.onpointermove=e=>{if(drag){if(e.pointerType!=="touch")x+=e.movementY*.008;y+=e.movementX*.008}}
$('#about').onclick=()=>$('#info').showModal()
$('#tune').onclick=()=>$('#settings').showModal()
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('button').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d&&!d.matches(':hover'))d.close()}
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)inputs[2].defaultValue=0
$('#reset').onclick=()=>{inputs.forEach(i=>i.value=i.defaultValue);x=y=clock=0}
let audio
$('#sound').onclick=async()=>{
 if(!audio){
 audio=new AudioContext()
 for(const frequency of [110,164.81,220.4,329.63]){
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.value=frequency;gain.gain.value=.024
 osc.connect(gain).connect(audio.destination);osc.start()
 }
 }else if(audio.state==='running')await audio.suspend()
 else await audio.resume()
 const on=audio.state==='running'
 $('#sound span').textContent=on?'Sound on':'Sound off'
 $('#sound').classList.toggle('on',on)
}
renderer.setAnimationLoop(t=>{
 updateSlide(Math.min(t-last,100)/1000)
 if(!drag)clock+=Math.min(t-last,50)*inputs[2].value*.000008
 last=t
 mesh.rotation.set(x+.32+.24*Math.sin(clock),y-.24+.38*Math.sin(clock*.7),-.52+clock*.18,'YXZ')
 const base=Math.min(count-2,Math.floor(progress))
 uniforms.hue.value=T.MathUtils.lerp(tint[base],tint[base+1],progress-base)+inputs[0].value*Math.PI/180
 uniforms.depth.value=inputs[1].value/100
 uniforms.time.value=clock
 renderer.render(scene,camera)
})


