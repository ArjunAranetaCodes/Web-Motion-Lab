import * as T from 'three'
const {PI,sin,cos,pow}=Math, q=s=>document.querySelector(s)
const renderer=new T.WebGLRenderer({canvas:q('canvas'),antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.1,240)
scene.fog=new T.FogExp2(0xefe6d7,.016)
let seed=37
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const sky=texture(4096,1024,(g,w,h)=>{
 const gradient=g.createLinearGradient(0,0,0,640)
 gradient.addColorStop(0,'#bfc7c8');gradient.addColorStop(.64,'#f4f1e9');gradient.addColorStop(1,'#fff1da')
 g.fillStyle=gradient;g.fillRect(0,0,w,h)
 for(let j=0;j<4;j++){
 g.beginPath();g.moveTo(0,h)
 for(let x=0;x<=w;x++){
 let y=525+j*39
 for(let k=0;k<9;k++)y+=48*pow(.57,k)*sin(x*.006*pow(2,k)+j*12.9+k*7)
 g.lineTo(x,y+random()*2)}
 g.lineTo(w,h);g.fillStyle=['#eae4da','#ded7cb','#cec5b6','#c4b9a8'][j];g.fill()
 }
})
sky.wrapT=T.ClampToEdgeWrapping
const horizon=new T.Mesh(new T.CylinderGeometry(95,95,110,128,1,true),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}))
scene.add(horizon)
const light=new T.DirectionalLight(0xffe2b9,3.1)
light.position.set(-14,13,9);light.castShadow=true
Object.assign(light.shadow.camera,{left:-17,right:17,top:16,bottom:-16,near:.1,far:60})
light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.016;light.shadow.bias=-.00015
scene.add(light,new T.HemisphereLight(0xfffaff,0xe1c5a9,1.07))
function grain(wood){
 return texture(512,512,(g,w,h)=>{
 const im=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const a=y+4*sin(x*.014+y*.05)+2*cos(x*.025)
 const v=wood?202+16*sin(a*.7)+13*sin(a*3)+9*cos(a*.13)+random()*20:175+random()*76
 im.data.set([v,v,v,255],(x+y*w)*4)}
 g.putImageData(im,0,0)
 })
}
const sand=grain(false),oak=grain(true)
sand.repeat.set(50,50);oak.repeat.set(2,.22)
function material(color,map=null){return new T.MeshStandardMaterial({color,map,roughness:.78,bumpMap:map,bumpScale:.012})}
function mesh(geometry,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);o.receiveShadow=o.castShadow=true;scene.add(o);return o
}
const land=new T.PlaneGeometry(180,180,180,180);land.rotateX(-PI/2)
const pos=land.attributes.position
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i)
 pos.setY(i,T.MathUtils.smoothstep(Math.hypot(x,z),12,40)*(1.3*sin(x*.25+z*.15)+.5*cos(z*.4)+random()*.18))
}
land.computeVertexNormals()
mesh(land,material(0xe3d5bd,sand)).castShadow=false
const stone=material(0xeadcc3,sand)
mesh(new T.BoxGeometry(20,.21,9),stone,0,.25)
mesh(new T.BoxGeometry(19.6,.16,8.6),material(0x766049),0,.08)
for(let side of [-1,1])mesh(new T.BoxGeometry(19,.09,.23),material(0x523529),0,.39,side*3.8)
// Sparse clumps of dry grass
const grass=[]
for(let i=0;i<2300;i++){
 const x=random()*64-32,z=random()*56-28
 if(Math.abs(x)<11&&Math.abs(z)<5.5||sin(x*.7)+cos(z)<.25)continue
 const h=.06+random()**3*.42
 for(let b=0;b<16;b++){
 const u=x+random()*.3,v=z+random()*.3
 grass.push(u,0,v,u+.025,0,v+.012,u+(random()-.4)*h,h*random(),v+(random()-.5)*h)
 }}
const tufts=new T.BufferGeometry();tufts.setAttribute('position',new T.Float32BufferAttribute(grass,3));tufts.computeVertexNormals()
mesh(tufts,new T.MeshStandardMaterial({color:0xb39968,side:T.DoubleSide}))
const count=204,steps=48
const wood=material(0xcb8142,oak),line=new T.MeshBasicMaterial({color:0x593520,wireframe:true})
const ribs=[]
// Four independent faces keep the arrises sharp along each curved beam.
for(let i=0;i<count;i++){
 const geometry=new T.BufferGeometry(),uv=[],idx=[]
 for(let j=0;j<=steps;j++)for(let f=0;f<4;f++){
 const n=j*8+f*2
 uv.push(j/steps,0,j/steps,1)
 if(j)idx.push(n-8,n,n-7,n,n+1,n-7)
 }
 geometry.setIndex(idx);geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(uv.length*1.5),3))
 const mat=wood.clone();mat.color.multiplyScalar(.72+random()*.38)
 const o=mesh(geometry,mat);o.frustumCulled=false;o.userData.mat=mat;ribs.push(o)
 if(i%4===0||i===count-1){
 const guide=new T.BufferGeometry()
 guide.setAttribute("position",geometry.attributes.position)
 guide.setIndex(Array.from({length:steps+1},(_,j)=>8*j))
 const stroke=new T.Line(guide,new T.LineBasicMaterial({color:0x553422}))
 stroke.frustumCulled=false;stroke.visible=false;scene.add(stroke);o.userData.stroke=stroke
 }
}
const smooth=T.MathUtils.smoothstep
function form(p){
 ribs.forEach(({geometry:g},i)=>{
 const u=i/(count-1),x=18.6*(u-.5),rise=smooth(p,.04+u*.29,.45+u*.28),turn=smooth(p,.33+u*.18,.73)
 const height=(.38+.31*cos(u*PI*3))*(1-rise)+rise*(4.9+1.3*cos(u*PI*2.3-.4)+.55*sin(u*PI*4))
 const a=g.attributes.position
 for(let j=0;j<=steps;j++){
 const t=j/steps*PI,arch=sin(t),c=cos(t)
 const X=x+turn*arch*(1.45*sin(u*5)+c*1.1)
 const lift=turn*3.1*sin(PI*u)**4; const Y=lift*(1-c)*.5+.46+height*arch+turn*1.55*sin(u*6-1)*arch*c
 const Z=-3.8*c+turn*arch*1.65*cos(u*5)
 const dy=lift*arch*.5+height*c+turn*1.55*sin(u*6-1)*cos(2*t),dz=3.8*arch+turn*c*1.65*cos(u*5)
 const scale=.125/Math.hypot(dy,dz)
 for(let k=0;k<8;k++){
 const corner=((k+1)>>1)%4,d=corner<2?1:-1
 a.setXYZ(j*8+k,X+(corner===0||corner===3?-.023:.023),Y+d*dz*scale,Z-d*dy*scale)
 }}
 a.needsUpdate=true;g.computeVertexNormals()
 })
}
const joins=[]
for(let k=1;k<=5;k++){
 const points=ribs.map(({geometry})=>new T.Vector3().fromBufferAttribute(geometry.attributes.position,8*k*8+3))
 joins.push(points)
}
form(1)
joins.forEach((points,k)=>{
 points.forEach((v,i)=>v.fromBufferAttribute(ribs[i].geometry.attributes.position,64*(k+1)+3))
 const rail=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),144,.058,8,false),material(0x583626))
 joins[k]=rail
})
const labels=['Terrain','Ascent','Rotation','Connection','Pavilion']
const descriptions=[
 '204 timber ribs lie side by side on a stone platform. Their shallow curves trace the outline of the roof.',
 'The ribs rise in sequence from one end of the platform to the other, forming a series of arches.',
 'The arches twist as they rise. One edge lifts away from the platform to open a side entrance.',
 'Five rails extend along the underside of the roof, linking the individual ribs into a continuous canopy.',
 'The finished canopy shelters a central passage. Narrow gaps between the ribs let sunlight filter through.'
]
let currentStage=-1
let p=0,paused=false,wire=false,dirty=true,last=-1
const buttons=labels.map((label,i)=>{
 const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label)
 b.onclick=()=>{if(paused)q('#pause').click();scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*i/4,behavior:'smooth'})}
 q('.track').append(b);return b
})
const pause=q('#pause'),icon=pause.innerHTML
pause.onclick=()=>{
 paused=!paused;pause.setAttribute('aria-pressed',paused);pause.title=paused?'Resume motion':'Pause motion';pause.setAttribute('aria-label',pause.title)
 pause.innerHTML=paused?'<svg viewBox="0 0 20 20"><path d="M5 3v14l12-7z"/></svg>':icon;dirty=true
}
q('#wire').onclick=e=>{
 wire=!wire;e.currentTarget.setAttribute('aria-pressed',wire)
 ribs.forEach(o=>{o.visible=!wire;if(o.userData.stroke)o.userData.stroke.visible=wire})
 joins.forEach(o=>o.material.wireframe=wire);dirty=true
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);dirty=true
}
resize();addEventListener('resize',resize)
let prev=0
function frame(time){
 requestAnimationFrame(frame)
 const target=T.MathUtils.clamp(scrollY/(document.documentElement.scrollHeight-innerHeight),0,1)
 const delta=Math.min(80,time-prev);prev=time
 if(!paused)p+= (target-p)*(1-Math.exp(-delta/115))
 if(!paused&&Math.abs(target-p)<.0001)p=target
 if(last===p&&!dirty)return
 dirty=false
 if(last!==p&&Math.min(last,p)<.82)form(p)
 last=p
 joins.forEach((o,i)=>o.geometry.setDrawRange(0,48*Math.floor(144*smooth(p,.73+i*.022,.94))))
 const angle=.64-.96*p+1.08*smooth(p,.66,1)
 const dist=Math.max(29,40/camera.aspect)*(1-.05*sin(p*PI))
 const y=dist*(.34-.245*smooth(p,0,.77))
 camera.position.set(dist*sin(angle),y,dist*cos(angle))
 camera.lookAt(0,2.25+.85*sin(PI*p)+2.95*smooth(p,.1,.85),0)
 scene.fog.density=.31/dist; horizon.position.copy(camera.position);horizon.position.y-=camera.position.y*.45
 const index=p>=.94?4:p>=.73?3:p>=.38?2:p>=.1?1:0
 if(index!==currentStage){
 currentStage=index
 q('#description').textContent=descriptions[index]
 q('#name').textContent=labels[index];q('#number').textContent='0'+(index+1)
 buttons.forEach((b,i)=>b.style.setProperty('--fill',i<=index?'100%':'0%'))
 } q('.cue span').textContent=paused?'Motion paused':p>.96?'Scroll to rewind':'Scroll to unfold'
 q('.cue svg').style.transform=p>.96?'rotate(180deg)':''
 renderer.render(scene,camera)
}
requestAnimationFrame(frame)





