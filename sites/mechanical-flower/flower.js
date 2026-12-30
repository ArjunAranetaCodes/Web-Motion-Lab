import * as T from 'three'
const $=s=>document.querySelector(s), R=new T.WebGLRenderer({canvas:$('canvas'),alpha:true,antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,80)
camera.position.z=14
R.toneMapping=T.ACESFilmicToneMapping
const {sin,cos,PI,pow}=Math,tau=2*PI
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'))
 return new T.CanvasTexture(c)
}
scene.environment=texture(1024,512,c=>{
 c.fillStyle='#16121e';c.fillRect(0,0,1024,512)
 for(let [x,y,w,h,color] of [[80,180,110,300,'#ffcfac'],[260,140,125,115,'white'],[446,260,32,330,'#9eeaff'],[600,140,120,250,'#c2bcff'],[845,270,70,250,'white'],[950,320,15,350,'#ffa870'],[390,420,300,22,'#efaeff']]){
 c.fillStyle=color;c.fillRect(x-w/2,y-h/2,w,h)}
})
scene.environment.mapping=T.EquirectangularReflectionMapping
scene.environmentIntensity=1.45
const brush=texture(512,512,c=>{for(let j=0;j<512;j++)for(let i=0;i<512;i++){c.fillStyle='hsl(0 0% '+(50+Math.random()*48)+'%)';c.fillRect(i,j,1,1)}})
brush.wrapS=brush.wrapT=T.RepeatWrapping;brush.repeat.set(1,0.09);brush.anisotropy=8
function group(parent){let g=new T.Group();parent.add(g);return g}
const shells=[], grids=[] 
const lineMaterial=new T.LineBasicMaterial({color:0xffd1ad,transparent:true,opacity:.47})
const root=group(scene),flower=group(root),pivots=[],materials=[]
function metal(color,extra={}){return new T.MeshPhysicalMaterial({color,metalness:.91,roughness:.245,...extra})}
const gold=metal(0xf3aa70),black=metal(0x393249),lit=new T.MeshBasicMaterial({color:0xffbc78})
function mesh(parent,geo,mat){const m=new T.Mesh(geo,mat);parent.add(m);if(!materials.includes(mat))materials.push(mat);return m}
function ring(parent,r,y,t,mat){let m=mesh(parent,new T.TorusGeometry(r,t,10,96),mat);m.rotation.x=PI/2;m.position.y=y;return m}
for(let l=0;l<3;l++){
 const n=10-l,scale=1-l*.17
 const mat=metal([0xb9b4c6,0xe0bfae,0xaea5cf][l],{side:T.DoubleSide,map:brush,iridescence:.65,iridescenceIOR:1.47,iridescenceThicknessRange:[340,420]})
 function point(u,t){
 let s=pow(Math.max(0,sin(PI*t)),.76),r=.34*(1-t)+1.26*s+.026+.09*s*(1-Math.abs(u))-.12*s*u*u+.025*s*cos(u*PI*3)
 let a=.69*t+u*(PI/n)*1.09
 return new T.Vector3(r*cos(a)-.34,3.75*t,r*sin(a)).multiplyScalar(scale)
 }
 const pos=[],uv=[],idx=[],geo=new T.BufferGeometry()
 for(let j=0;j<=56;j++)for(let i=0;i<=32;i++){
 let k=j*33+i;pos.push(...point(i/16-1,j/56).toArray());uv.push(i/32,j/56)
 if(j*i)idx.push(k-34,k-1,k,k-34,k,k-33)}
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 const ribs=[-1,0,1].map(u=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:41},(_,i)=>point(u,i/40))),56,u?.014:.009,6))
 const lines=[]
 for(let j=0;j<=16;j++)for(let i=0;i<=6;i++){
 const u=i/3-1,t=j/16
 if(i)lines.push(point(u,t),point(u-1/3,t))
 if(j)lines.push(point(u,t),point(u,t-1/16))
 }
 const lattice=new T.BufferGeometry().setFromPoints(lines)
 for(let i=0;i<n;i++){
 let base=group(flower);base.rotation.y=tau*i/n+l*.31
 let pivot=group(base);pivot.position.set(.34*scale,l*.14,0);pivots.push({pivot,l,i})
 shells.push(mesh(pivot,geo,mat))
 let grid=new T.LineSegments(lattice,lineMaterial);grid.visible=false;pivot.add(grid);grids.push(grid)
 ribs.forEach((g,k)=>mesh(pivot,g,k===1?gold:k===0?lit:gold))
 let hinge=mesh(pivot,new T.CylinderGeometry(.102,.102,.21,20),gold);hinge.rotation.x=PI/2
 }}
for(let j=0;j<8;j++)ring(flower,.39+.075*sin(j*.55),-.27+j*.059,j%2?.022:.041,j===3?lit:j%2?black:gold)
mesh(flower,new T.SphereGeometry(.37,36,24),black).scale.y=1.19
const heart=group(flower)
mesh(heart,new T.IcosahedronGeometry(.405,2),lit)
for(let j=0;j<4;j++)ring(heart,.45+j*.076,-.1-j*.065,.031,j===2?lit:gold)
for(let j=0;j<36;j++){
 let b=group(heart);b.rotation.y=j*tau/36
 let m=mesh(b,new T.CylinderGeometry(.014,.034,.58,8),gold);m.position.set(.57,-.08,0);m.rotation.z=-.6
 mesh(b,new T.SphereGeometry(j%2?.045:.065,10,8),j%2?gold:lit).position.set(.735,.16,0)
}
const glow=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffad5980');g.addColorStop(1,'#ff792000');c.fillStyle=g;c.fillRect(0,0,128,128)})
const halo=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}));heart.add(halo);halo.position.y=.54;halo.scale.setScalar(3.3)
const dust=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:1100},()=>new T.Vector3((Math.random()-.5)*22,(Math.random()-.5)*14,Math.random()*9-6))),new T.PointsMaterial({map:glow,size:.064,transparent:true,opacity:.77,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust)
for(let [x,y,z,color,p] of [[-4,5,3,0xffe0ba,4],[4,2,-3,0xabbdff,6],[3,-3,3,0xff9168,2]]){
 let light=new T.DirectionalLight(color,p);light.position.set(x,y,z);scene.add(light)}
let mobile,unit,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,time=0,progress=0,last=0,stage=-1
function resize(){let a=camera.aspect=innerWidth/innerHeight;mobile=a<=1;camera.updateProjectionMatrix();R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.setSize(innerWidth,innerHeight);unit=8.03*Math.min(mobile?.39:.69,a*(mobile?.84:.51));root.position.set(mobile?0:a*1.38,mobile?.98:0,0)}
resize();onresize=resize
const buttons=[...document.querySelectorAll('nav button')]
function go(i){scrollTo({top:i*(document.documentElement.scrollHeight-innerHeight)/2,behavior:paused?'instant':'smooth'})}
buttons.forEach((b,i)=>b.onclick=()=>go(i))
$('#scroll').onclick=()=>go((stage+1)%3)
function icon(){$('#pause').setAttribute('aria-label',paused?'Play motion':'Pause motion');$('#pause path').setAttribute('d',paused?'M4 2L13 8L4 14Z':'M5 2V14M11 2V14')}
icon();$('#pause').onclick=()=>{paused=!paused;icon()}
$('#wire').onclick=()=>{let w=!gold.wireframe;materials.forEach(m=>m.wireframe=w);shells.forEach(m=>m.visible=!w);grids.forEach(m=>m.visible=w);halo.visible=!w;$('#wire').setAttribute('aria-pressed',w)}
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
function frame(now){
 let dt=Math.min(.12,(now-last)/1000);last=now;if(!paused)time+=dt
 let target=scrollY/(document.documentElement.scrollHeight-innerHeight)
 progress+=(target-progress)*(paused?1:1-Math.exp(-9*dt))
 let x=progress,k=Math.round(2*x)
 if(k!==stage){stage=k;buttons.forEach((b,i)=>b.classList.toggle('current',i===k))
 $('h1').innerHTML=['Seed','Unfold','Bloom'][k]+'<i>.</i>'
 $('p').textContent=['Twenty-seven brushed titanium petals lock together around a hidden core.','Three layers turn on individual hinges, opening from the outside in.','Light spills through the open petals as the sculpture turns.'][k]
 $('span').textContent=['Scroll to unfold','Scroll to bloom','Back to seed'][k];$('em').textContent=k===2?'↑':'↓'}
 $('output').textContent=String(Math.round(x*100)).padStart(3,'0')+'%';$('div').style.width=x*100+'%'
 for(let {pivot,l,i} of pivots)pivot.rotation.z=-(1.83-l*.34+.025*sin(time*1.3+i))*smooth(x,l*.19,.65+l*.175)
 let open=smooth(x,0,.76)
 root.rotation.set(.19+1.03*smooth(x,.14,1),0,-.24+.26*open)
 flower.rotation.y=time*.135+x*1.75
 flower.position.y=-1.67+1.31*open+.05*sin(time)
 root.scale.setScalar(unit/(4.25+3.95*smooth(x,.06,.61)))
 heart.position.y=.55+.62*open;heart.rotation.y=-time*.34;halo.material.opacity=smooth(x,.46,.92)*(.68+.14*sin(time*2))
 dust.rotation.z=time*.013
 R.render(scene,camera);requestAnimationFrame(frame)}
requestAnimationFrame(frame)

