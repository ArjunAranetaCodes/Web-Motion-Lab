import * as T from 'three'
import '@fontsource-variable/manrope'
import './style.css'
const $=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({canvas:$('canvas'),alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.Camera()
const uniforms={time:{value:0},aspect:{value:1},power:{value:1},mode:{value:0},mouse:{value:new T.Vector2(-5,-5)}}
const geometry=new T.BufferGeometry(),data=[]
const random=Math.random
for(let i=0;i<1550;i++){
 const u=random()*2-1,z=(random()-.5)*(i%5===0?2:.32),light=.035+.28*random()**5
 for(let j=0;j<=320;j++)data.push(j/320,u,z,light)
}
geometry.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(data),4),3,0))
geometry.setAttribute('strength',new T.InterleavedBufferAttribute(geometry.attributes.position.data,1,3))
const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,blending:T.AdditiveBlending,
vertexShader:`
uniform float time,aspect,power,mode;
uniform vec2 mouse;
attribute float strength;
varying vec4 tint;
// Rotated gradient of a smooth sum of plane waves
vec2 curl(vec2 p,float t){
 vec3 phase=vec3(dot(p,vec2(3.,2.)),dot(p,vec2(-2.,4.)),dot(p,vec2(6.,-3.)));
 vec3 c=cos(phase+vec3(t,-t*.8,t*.6))*vec3(.55,.4,.15);
 return vec2(dot(c,vec3(2.,4.,-3.)),dot(c,vec3(-3.,2.,-6.)));
}
void main(){
 float t=time*.32,u=position.y,z=position.z;
 float s=position.x*3.8-1.9;
 float a=s*3.6+u*1.7+t;
 float x=.46+.34*s+.24*sin(s*4.-t*.6)+.44*u*cos(a)+.25*z;
 float y=s+.31*u*sin(a)+.26*z*cos(a);
 if(mode>.5){x=.4+.65*cos(s*2.5+t*.5+u)*(.95+u*.42)+z*.3;y=s*.72+.42*sin(s*3.+u+t);}
 if(mode>1.5){x=.45+s*.95;y=.48*sin(s*3.+t+u)+u*.39+z*.5;}
 vec2 p=vec2(x,y);
 for(int i=0;i<4;i++)p+=.034*power*curl(p+vec2(z,u*.22),t);
 p.x=p.x/aspect+.18;
 if(aspect<1.)p=vec2((p.x-.55)*aspect*1.65,p.y*.68-.47);
 vec2 d=(p-mouse)*vec2(aspect,1.);
 p+=vec2(-d.y,d.x)*exp(-dot(d,d)*6.)*1.9/vec2(aspect,1.);
 float shine=.48+.52*sin(9.*s-3.*t+u*4.+z);
 vec3 col=mix(vec3(.026,.19,.61),vec3(.13,1.,.69),.5+.5*cos(a+1.4));
 if(mode>.5)col=mix(vec3(.31,.09,.9),vec3(1.,.39,.58),shine);
 if(mode>1.5)col=mix(vec3(.8,.08,.015),vec3(1.,.82,.35),shine);
 tint=vec4(col,strength*(.2+.8*shine)*exp(-abs(z)*1.7)*smoothstep(0.,.22,1.9-abs(s)));
 gl_Position=vec4(p,0.,1.);
}`,fragmentShader:'varying vec4 tint;void main(){gl_FragColor=tint;}'})
const indices=[]
for(let i=0;i<data.length/4-1;i++)if(i%321!==320)indices.push(i,i+1)
geometry.setIndex(indices)
const lines=new T.LineSegments(geometry,mat)
lines.frustumCulled=false
scene.add(lines)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight)
 uniforms.aspect.value=innerWidth/innerHeight
}
resize()
window.onresize=resize
const target=new T.Vector2(-5,-5)
window.onpointermove=e=>target.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
const [speed,turb]=document.querySelectorAll('input')
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=0
function updatePause(){
 $('#pause').textContent=paused?'▶':'Ⅱ'
 $('#pause').ariaLabel=paused?'Play':'Pause'
}
updatePause()
$('#pause').onclick=()=>{paused=!paused;updatePause()}
$('#about').onclick=()=>$('dialog').showModal()
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').style.display='none'
const panel=$('section')
$('#tune').onclick=()=>panel.hidden=false
$('#reset').onclick=()=>speed.value=turb.value=1
window.addEventListener('pointerdown',e=>{if(!e.target.closest('main'))panel.hidden=true})
function change(delta){
 const n=uniforms.mode.value=(uniforms.mode.value+delta+3)%3
 $('h1').textContent=['Curl Noise','Orbit','Sine Drift'][n]
 $('output').textContent='0'+(n+1)
 $('main small').lastChild.textContent=' Interactive field   /   0'+(n+1)
 document.body.style.setProperty('--accent',['#91ffe1','#ff99de','#ffc681'][n])
 panel.hidden=true
}
$('#prev').onclick=()=>change(-1)
$('#next').onclick=()=>change(1)
window.onkeydown=e=>{
 if(e.key==='Escape')panel.hidden=true
 if(e.target.matches('input')||$('dialog').open)return
 if(e.key==='ArrowLeft')change(-1)
 if(e.key==='ArrowRight')change(1)
}
renderer.setAnimationLoop(now=>{
 if(!paused)uniforms.time.value+=Math.min(.05,(now-last)/1000)*speed.value
 last=now
 uniforms.mouse.value.lerp(target,.12)
 uniforms.power.value=+turb.value
 renderer.render(scene,camera)
})
$('#done').onclick=()=>panel.hidden=true
