import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const scene=new T.Scene()
function texture(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const env=texture(512,(c,s)=>{
 c.fillStyle='#212525';c.fillRect(0,0,s,s)
 for(let [x,w,y,h] of [[0,90,40,200],[104,14,0,400],[170,120,190,90],[330,60,0,310],[410,25,0,500],[20,380,360,80]]){
 let g=c.createLinearGradient(x,y,x+w,y);g.addColorStop(0,'white');g.addColorStop(1,'#777');c.fillStyle=g;c.fillRect(x,y,w,h)}
})
env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=1.65
const key=new T.DirectionalLight(0xfff6e5,2.4);key.position.set(-4,6,4);scene.add(key)
function group(parent){let g=new T.Group();parent.add(g);return g}
export const watch=group(scene),base=group(watch),works=group(watch),face=group(watch),hands=group(watch),glass=group(watch),crown=group(base)
const metal=(color,roughness=.22,metalness=.92)=>new T.MeshStandardMaterial({color,roughness,metalness})
export const casing=metal(0xefc284,.18),band=metal(0x10221d,.52,.08)
const gold=metal(0xffd393),steel=metal(0xb2b6ba),black=metal(0x101412,.32,.5),lume=metal(0xfff6db,.4,.2)
function mesh(p,g,m,x=0,y=0,z=0){const a=new T.Mesh(g,m);p.add(a);a.position.set(x,y,z);return a}
function disc(p,m,r,h,z,x=0,y=0){return mesh(p,new T.CylinderGeometry(r,r,h,128).rotateX(Math.PI/2),m,x,y,z)}
function ring(p,m,r,t,z){return mesh(p,new T.TorusGeometry(r,t,12,160),m,0,0,z)}
function box(p,m,w,h,d,x,y,z,r=.01){return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)}
function radial(p,m,n,r,z,w,h,d,skip=()=>false){
 let parts=[]
 for(let i=0;i<n;i++)if(!skip(i))parts.push(new T.BoxGeometry(w,h,d).translate(0,r,0).rotateZ(i*Math.PI*2/n))
 mesh(p,mergeGeometries(parts),m,0,0,z)
}
disc(base,black,1.94,.46,-.23)
for(let [r,t,z,m] of [[1.91,.09,-.39,casing],[1.97,.063,-.09,casing],[1.915,.095,.015,casing],[1.82,.036,.09,black],[1.78,.034,.115,casing]])ring(base,m,r,t,z)
radial(base,casing,180,1.976,-.19,.036,.064,.22)
for(let sign of [-1,1]){
 for(let x of [-1,1])box(base,casing,.34,1.05,.44,x*1.09,sign*1.85,-.23,.11).rotation.z=sign*x*.11
 const strap=group(base);strap.rotation.z=sign<0?Math.PI:0
 const ribs=[]
 for(let i=0;i<26;i++){
 let a=i*.106,y=2.08+1.75*Math.sin(a),z=-1.94+1.75*Math.cos(a)
 box(strap,band,1.88,.22,.26,0,y,z,.055).rotation.x=-a
 for(let j=-10;j<=10;j++)ribs.push(new T.BoxGeometry(.046,.206,.028).translate(j*.082,0,1.886).rotateX(-a).translate(0,2.08,-1.94))
 }
 mesh(strap,mergeGeometries(ribs),band)
 box(strap,casing,1.91,.098,.29,0,2.25,-.18,.03)
}
crown.position.set(2.11,0,-.19);crown.rotation.y=Math.PI/2
disc(crown,casing,.232,.35,0);radial(crown,casing,32,.237,0,.028,.038,.29);disc(crown,black,.165,.02,.18);ring(crown,gold,.15,.016,.2)
const map=texture(1536,(c,s)=>{
 c.translate(s/2,s/2)
 let g=c.createRadialGradient(-160,-230,2,0,0,770);g.addColorStop(0,'white');g.addColorStop(1,'#484848');c.fillStyle=g;c.fillRect(-768,-768,s,s)
 for(let i=0;i<3600;i++){c.rotate(Math.PI/1800);c.fillStyle='rgba(0,0,0,'+Math.random()*.24+')';c.fillRect(0,0,1,740)}
 for(let i=10;i<600;i+=5){c.strokeStyle='#0004';c.beginPath();c.arc(0,0,i,0,7);c.stroke()}
})
export const dial=metal(0x139572,.38,.36);dial.map=map;dial.bumpMap=map;dial.bumpScale=.003
disc(face,dial,1.77,.042,.098)
radial(face,lume,60,1.67,.125,.012,.075,.013,i=>i%5===0)
ring(face,gold,1.74,.011,.135);ring(face,gold,1.36,.004,.121)
for(let i=0;i<12;i++){
 let marker=group(face);marker.rotation.z=i*Math.PI/6
 for(let x of i?[0]:[-.065,.065]){
 box(marker,gold,.092,.34,.07,x,1.52,.153)
 box(marker,lume,.043,.24,.01,x,1.52,.19)
 }}
const print=texture(1024,c=>{
 c.fillStyle='#ffebc0';c.textAlign='center'
 c.font='bold 47px Arial';c.fillText('A U R E N',512,325)
 c.font='24px Arial';c.fillText('A U T O M A T I C',512,729);c.fillText('100 M',512,766)
 c.strokeStyle=c.fillStyle;c.lineWidth=5;c.beginPath();c.moveTo(474,256);c.lineTo(504,200);c.lineTo(534,256);c.closePath();c.moveTo(490,256);c.lineTo(520,200);c.lineTo(550,256);c.closePath();c.stroke()
})
mesh(face,new T.PlaneGeometry(3.5,3.5),new T.MeshBasicMaterial({map:print,transparent:true,depthWrite:false}),0,0,.123)
export const hour=group(hands),minute=group(hands),second=group(hands)
for(let [p,l,w,z] of [[hour,1.05,.134,.221],[minute,1.49,.092,.265],[second,1.64,.024,.305]]){
 box(p,gold,w,l+.29,.036,0,(l-.29)/2,z)
 if(p!==second)box(p,lume,w*.52,l-.25,.01,0,l/2,z+.02)
}
disc(hands,gold,.11,.14,.267);disc(hands,black,.058,.02,.342)
disc(glass,new T.MeshPhysicalMaterial({transparent:true,opacity:.078,metalness:1,roughness:.15,depthWrite:false}),1.8,.05,.4)
ring(glass,casing,1.814,.028,.39)
disc(works,black,1.76,.04,.026)
radial(works,steel,100,1.61,.053,.018,.18,.012)
const gears=[]
for(let [x,y,n,phase] of [[0,0,32,0],[1,0,18,1],[-1.08,0,22,1],[0,1.12,24,1],[0,-1.04,20,1]]){
 let p=group(works),r=n*.02;p.position.set(x,y,.062);gears.push({p,n,phase})
 ring(p,gold,r-.048,.044,0);radial(p,gold,n,r,0,.052,.099,.049)
 radial(p,gold,6,r/2,0,.066,r-.076,.05)
 disc(p,steel,.145,.052,0);disc(p,black,.106,.012,.03);disc(p,metal(0x970f40,.12,.3),.068,.018,.042)
}
export function tick(t,time){
 hour.rotation.z=-time*Math.PI/360;minute.rotation.z=-time*Math.PI/30;second.rotation.z=-t*Math.PI/30-2.7
 for(let {p,n,phase} of gears)p.rotation.z=((phase?-1:1)*t*5+phase*Math.PI)/n
 key.position.x=-4+Math.sin(t*.5)
}
