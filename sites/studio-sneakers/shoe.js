import * as T from 'three'
const V=T.Vector3, {sin,cos,PI,exp,pow}=Math
export const shoe=new T.Group(), parts=[], dyes=[],laces=[]
for(let i=0;i<4;i++){const g=new T.Group();parts.push(g);shoe.add(g)}
const [up,foam,plate,sole]=parts
function fabric(){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d');ctx.fillStyle='#555';ctx.fillRect(0,0,512,512)
 for(let i=-1;i<65;i++)for(let j=-1;j<65;j++){
 let x=i*8+(j%2)*4,y=j*8
 ctx.strokeStyle='rgba(255,255,255,'+(.55+Math.random()*.43)+')';ctx.lineWidth=2.8
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3,y+6);ctx.lineTo(x+6,y);ctx.stroke()
 if(i%5===0&&j%3===0){ctx.fillStyle='#333';ctx.fillRect(x,y,5,5)}
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,3);t.anisotropy=8;return t
}
const knit=fabric()
function mat(color,roughness=.45,metalness=.04,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extra})}
function tint(factor,options={},delay=0){const m=mat(0xffffff,.36,.12,options);dyes.push({m,factor,delay});return m}
const mesh=tint(1.4,{map:knit,bumpMap:knit,bumpScale:.018,roughness:.78}),trim=tint(.5),dark=mat(0x091026),silver=mat(0xd8e4f4,.26,.45),white=mat(0xf7faff),rubber=tint(1.1,{},.15),mid=tint(.88,{roughness:.52},.29),lace=tint(1.7,{map:knit},.21)
function add(g,geo,m){const obj=new T.Mesh(geo,m);g.add(obj);return obj}
function surface(g,m,fn,n=100,k=12){
 const pos=[],uv=[],idx=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
 const u=i/n,v=j/k,a=i*(k+1)+j,b=a+k+1
 pos.push(...fn(u,v).toArray());uv.push(u,v)
 if(i<n&&j<k)idx.push(a,b,b+1,a,b+1,a+1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return add(g,geo,m)
}
function tube(g,m,r,fn,n=55){
 const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)))
 return add(g,new T.TubeGeometry(path,n,r,8,false),m)
}
function profile(values,x){
 let t=T.MathUtils.clamp((x+3)/6,0,.999999)*(values.length-1),i=Math.floor(t),f=t-i
 let a=values[i],b=values[i+1],l=values[i-1]??a,r=values[i+2]??b
 return a+(b-l)*.5*f+(l-2.5*a+2*b-.5*r)*f*f+(.5*(r-l)+1.5*(a-b))*f**3
}
const width=x=>profile([.006,.62,.81,.89,.88,.83,.76,.7,.71,.75,.74,.61,.006],x)
const base=x=>profile([-.04,-.35,-.49,-.51,-.47,-.4,-.3,-.22,-.18,-.13,-.08,.04,.18],x)
const height=x=>profile([.03,.44,.59,.64,.77,1.02,1.33,1.61,1.27,1.07,1.13,1.24,.04],x)
const opening=(x,z)=>Math.hypot((x-1.76)/.925,z/.465)
function upper(x,t,d=0){
 let a=t*PI/2,z=width(x)*cos(a)*(1+.12*sin(2*a)),h=sin(a)**.86
 let q=opening(x,z)
 return new V(x-.17*h*Math.max(0,-x-2)*-1-.17*h*Math.max(0,x-2),base(x)+height(x)*h+d*sin(a)-.75*Math.max(0,Math.min(1,(1-q)*6))*h**4,z+d*cos(a))
}
surface(up,mesh,(u,v)=>upper(u*6-3,v*2),180,96)
for(let s of [1,-1]){
 const at=(x,t,d=.015)=>upper(x,t,d).multiply(new V(1,1,s))
 function band(m,a,b,f,w,d=.024){surface(up,m,(u,v)=>at(a+(b-a)*u,f(u)+w(u)*v,d),70,8)}
 band(trim,-2.98,2.98,u=>0,u=>.07+.24*Math.abs(2*u-1)**6)
 tube(up,silver,.009,u=>at(u*5.86-2.93,.085+.24*Math.abs(2*u-1)**6,.035))
 for(let i=0;i<50;i++)tube(up,trim,.009,u=>at(-2.75+(i+u*.62)*.11,.12+.19*Math.abs((i-25)/25)**6,.028),3)
 // heel counter and molded ribs
 band(trim,1.1,2.97,u=>0,u=>.12+.42*u**1.6)
 for(let i=0;i<6;i++)band(rubber,1.17+i*.19,2.91,u=>.04+.057*i+u*.135,u=>.03*sin(PI*u),.045)
 for(let i=0;i<6;i++){
 let x=-1.02+i*.275
 tube(up,trim,.035,u=>at(x+.31*(1-u)**2,.1+u*.57,.014))
 tube(up,rubber,.018,u=>at(x+.31*(1-u)**2-.045,.1+u*.57,.036))
 }
 band(trim,-1.21,.66,u=>.535+.04*cos(PI*u),u=>.18,.04)
 tube(up,rubber,.023,u=>at(-1.2+1.85*u,.543+.04*cos(PI*u),.063))
 // split swept insignia
 band(silver,-1.68,1.8,u=>.235-.115*sin(PI*u)+.17*u*u,u=>.132*sin(PI*u)**.6,.094)
 band(white,-.74,1.32,u=>.305+.143*u**1.8,u=>.086*sin(PI*u)**.65,.096)
 for(let i=0;i<6;i++){
 let x=-1.05+i*.277
 tube(up,dark,.041,u=>at(x+.065*cos(2*PI*u),.66+.045*sin(2*PI*u),.066),18)
 const path=u=>at(x+.26*u,.66+.68*u,.095+.045*sin(PI*u)+(s===1?.04:0))
 
 const cord=tube(up,lace,.047,path,28)
 const pos=cord.geometry.attributes.position,loose=pos.clone()
 for(let j=0;j<pos.count;j++){
 const amount=sin(PI*Math.floor(j/9)/28)
 loose.setY(j,pos.getY(j)+amount*.28)
 loose.setX(j,pos.getX(j)+s*amount*.08)
 }
 cord.geometry.morphAttributes.position=[loose]
 cord.updateMorphTargets()
 laces.push(cord)
 }
}
const collar=(u,v)=>{let a=u*2*PI,x=1.76+(.88+v*.105)*cos(a),z=(.43+v*.071)*sin(a)
return new V(x-.115*Math.max(0,x-2),base(x)+height(x)*(1-.19*sin(a)**2)-.68*Math.max(0,-v),z)}
surface(up,dark,(u,v)=>collar(u,v-1))
surface(up,dark,(u,v)=>collar(u,-1).lerp(new V(1.7,.06,0),v))
tube(up,trim,.098,u=>collar(u,0),100)
tube(up,rubber,.026,u=>collar(u,.65).add(new V(0,.07,0)))
tube(up,trim,.058,u=>new V(2.58+.26*sin(PI*u),.91+.48*sin(PI*u),.17*cos(PI*u)))
tube(up,dark,.048,u=>new V(.57+.19*sin(PI*u),1.32+.24*sin(PI*u),.17*cos(PI*u)))
const depth=x=>profile([.24,.4,.49,.51,.56,.61,.61,.73,.87,.94,.94,.85,.59],x)
function bottom(x,t,s,extra=0){
 let z=width(x)*(1.055+.102*sin(t*PI)+.043*sin(3*PI*t))*(1-.17*t**9)
 return new V(x*(1.015+.019*sin(PI*t)),base(x)+.045-depth(x)*t+.066*sin(2*x+t*3)*sin(t*PI),s*(z+extra))
}
for(let s of [-1,1]){
 for(let [g,m,a,b] of [[foam,mid,0,.68],[plate,dark,.68,.76],[sole,rubber,.76,.93],[sole,dark,.93,1]]){
 surface(g,m,(u,v)=>bottom(6*u-3,a+v*(b-a),s),140,18)
 for(let t of [a,b]) surface(g,m,(u,v)=>bottom(6*u-3,t,s).multiply(new V(1,1,v)),140,1)
 }
 for(let i=0;i<4;i++)tube(foam,i===0?trim:rubber,.013,u=>bottom(5.94*u-2.97,.065+i*.045,s,.005),100)
 for(let i=0;i<31;i++){
 let x=-2.83+.186*i
 tube(foam,trim,.009,u=>bottom(x+.16*u,.33+.28*u,s,.002),6)
 }
 for(let i=0;i<24;i++)surface(sole,dark,(u,v)=>bottom(-2.91+.24*i+.177*u,1,s).multiply(new V(1,1,v)).add(new V(0,-.047*sin(PI*u)**.3,0)),8,2)
}

