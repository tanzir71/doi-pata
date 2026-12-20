import type {Market} from '../sim/market'
import * as T from 'three'
import {MOOD,U,C,setLamps} from './look.js'
import {terrain} from './terrain.js'
import {modelFor,pose} from './pose.js'
import {Models} from './models'
import {scatter} from '../world/scatter.js'
import {World,Point} from '../world'
import {People,Hazard,dist,hazards,Run,Walk} from '../sim/street'
import {WALK} from '../tuning'
const mix=T.MathUtils.lerp
type Thing=Point&{model:string,yaw:number,s:number,sy:number,y:number}
const sockets=['front','back'] as const
export class View{
 scene=new T.Scene()
 renderer=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas')!})
 cam=new T.OrthographicCamera(-1,1,1,-1,1,500)
 sun=new T.DirectionalLight(C(MOOD.day.sun),MOOD.day.sunI)
 hemi=new T.HemisphereLight(C(MOOD.day.sky),C(MOOD.day.ground),MOOD.day.hemiI)
 kit=new Models(this.scene)
 person!:T.Group
 pole!:T.Group
 ref=new T.Vector3()
 center={x:Infinity,z:0}
 target={x:0,z:0}
 patch={x:Infinity,z:0}
 props:Thing[]=[]
 near:Hazard[]=[]
 obstacles:Hazard[]
 people:People
 size=WALK.viewM
 constructor(public w:World){
 const r=this.renderer,L=this.sun,R=WALK.shadowM
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 this.resize()
 L.castShadow=true;Object.assign(L.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:320})
 L.shadow.mapSize.set(1024,1024);L.shadow.bias=-.0006;L.shadow.normalBias=.06
 this.scene.add(L,L.target,this.hemi)
 this.scene.background=C(MOOD.day.fog)
 terrain(this.scene,w)
 this.obstacles=hazards(w);this.people=new People(w)
 }
 resize(){this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setSize(innerWidth,innerHeight)}
 async init(){await this.kit.init();this.pole=await this.kit.load('bhar');this.scene.add(this.pole)}
 async start(r:Run){
 if(this.person)this.scene.remove(this.person)
 this.person=await this.kit.load(r.who==='m'?'doiwala':'doiwali');this.scene.add(this.person)
 this.rebuild(r.pose);this.focus(r.pose)
 Object.assign(this.center,this.target)
 await Promise.all([this.kit.load('sora_lal'),this.kit.load('sora_shada'),...this.props.filter(q=>dist(q,r.pose)<18).map(q=>this.kit.load(q.model))])
 }
 rebuild(p:Point){
 const w=this.w,L=this.props,lamps:number[][]=[]
 Object.assign(this.patch,p);L.length=0
 const add=(model:string,x:number,z:number,yaw=0,s=1,sy=s,y=0)=>{if(Math.hypot(x-p.x,z-p.z)<60)L.push({model,x,z,yaw,s,sy,y})}
 for(const l of w.lots)if(dist(p,l)<60)add(modelFor(l),l.x,l.z,l.ry,1,l.ring&&!l.cut?.74:1)
 scatter(w,Math.floor(p.x/12)*12,Math.floor(p.z/12)*12,60,add,lamps)
 setLamps(lamps.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z)))
 this.near=this.obstacles.filter(h=>dist(p,h)<48)
 for(const h of this.near)add(h.type==='breaker'?'speed_breaker':'pothole',h.x,h.z,h.yaw)
 for(const b of w.town.bridges){
 const t=b.turn*Math.PI/180,a=Math.cos(t),c=Math.sin(t)
 for(const j of [1,-1])for(let u=-b.long/2+2;u<b.long/2-1;u+=4)add('bridge_rail',b.x+a*u-c*j*(b.wide/2-.2),b.z+c*u+a*j*(b.wide/2-.2),-t)}
 add('ghat_steps',53,-61,Math.PI/2);add('pickup_water',55,-61)
 const rail=w.town.rail
 for(let i=1;i<rail.length;i++){
 const [x,z]=rail[i-1],dx=rail[i][0]-x,dz=rail[i][1]-z,d=Math.hypot(dx,dz)
 for(let u=0;u<d;u+=8){const len=Math.min(d-u,8),a=(u+len/2)/d;add('rail_track',x+dx*a,z+dz*a,Math.atan2(dx,dz),len/8,1,-.14)}}
 for(const [x,z] of w.town.gates){
 const [a,b]=w.intoRoad(x,z)
 for(const n of [1,-1])add('rail_gate',x+a*n*6,z+b*n*6,Math.atan2(a*n,b*n))}
 }
 focus(p:Point){
 let best=-Infinity
 const aspect=innerWidth/innerHeight
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
 if(Math.hypot(i,j)>3)continue
 const x=p.x+i*WALK.leanM/3,z=p.z+j*WALK.leanM/3
 let score=-Math.hypot(i,j)*2
 for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
 const h=a*this.size*aspect*.064,v=b*this.size*.111
 if(this.w.open(x+h+v,z-h+v))score++}
 if(score>best){best=score;this.target.x=x;this.target.z=z}}
 }
 project(p:Point,y=2){const v=this.ref.set(p.x,y,p.z).project(this.cam);return 'left:'+((1+v.x)*50)+'%;top:'+((1-v.y)*50)+'%;transform:translate(-50%,-100%)'}
 draw(r:Run,m:Walk,f:number,dt:number,market:Market){
 const p=r.pose,k=this.kit,c=this.center,cam=this.cam
 if(dist(this.patch,p)>9)this.rebuild(p)
 if(dist(this.lastFocus,p)>1.5){this.focus(p);Object.assign(this.lastFocus,p)}
 const a=Math.min(1,dt*WALK.camHz)
 c.x=mix(c.x,this.target.x,a);c.z=mix(c.z,this.target.z,a)
 this.size=mix(this.size,m.down?WALK.sellViewM:WALK.viewM,a)
 cam.top=this.size/2;cam.bottom=-cam.top;cam.right=cam.top*innerWidth/innerHeight;cam.left=-cam.right
 cam.position.set(c.x+90,90,c.z+90);cam.lookAt(c.x,0,c.z);cam.updateProjectionMatrix()
 const tx=Math.round(c.x*16)/16,tz=Math.round(c.z*16)/16,d=MOOD.day.dir
 this.sun.position.set(tx+d[0]*120,d[1]*120,tz+d[2]*120);this.sun.target.position.set(tx,0,tz)
 U.uFocus.value.set(c.x,0,c.z);U.uFog.value.set(this.size*1.5,this.size*2.6);U.uTime.value=m.clock
 U.uFogA.value=1;U.uTint.value.set(1,1,1);U.uNight.value=0;k.begin()
 for(const o of this.props){
 const h=o.x-c.x,v=o.z-c.z
 if(Math.abs(h-v)*.707>cam.right+9||Math.abs(h+v)*.408>cam.top+11)continue
 const len=Math.hypot(h,v)
 k.add(o.model,o.x,o.z,o.yaw,o.s,o.sy,o.y,len>29?2:len>20?1:0)}
 for(const o of this.people.walkers){const len=dist(o,c);if(len<32)k.add(o.model,o.x,o.z,o.yaw,1,1,Math.abs(Math.sin(m.clock*5+o.offset))*.045,len>24?2:len>15?1:0)}
 const x=mix(m.prev.x,p.x,f),z=mix(m.prev.z,p.z,f),yaw=mix(m.prev.yaw,p.yaw,f)
 const seller=this.person,pole=this.pole
 seller.position.set(x+(m.down?.62:0),0,z+(m.down?.62:0))
 seller.rotation.y=m.down?-Math.PI*.75:yaw
 pose(seller,m.down?'serve':'carry',m.speed>.05?r.stats.metres/WALK.stepM:0)
 pole.position.set(x,m.down?-.42:0,z);pole.rotation.y=m.down?-Math.PI/4:yaw
 for(const side of sockets)pole.getObjectByName(side)!.rotation.x=m.down?0:mix(m.prevA,m.bhar.a,f)*(side==='front'?1:.8)
 pole.updateMatrixWorld()
 for(const side of sockets){
 const list=m.bhar[side]
 for(let i=0;i<list.length;i++){
 const q=list[i],spot=pole.getObjectByName(side+'_'+i)
 if(!spot)continue
 const v=this.ref.setFromMatrixPosition(spot.matrixWorld)
 k.add(q.size+'_'+(q.tied?'tied':q.kind==='tok'&&q.size!=='sora'?'shada':q.kind),v.x,v.z,yaw,1,1,v.y,0,q.state==="turning"?0xffc26a:q.state==="sour"?0x88bfea:0xffffff)}}
 for(const q of market.queue){
 k.add(q.who,q.x,q.z,q.status==='leaving'?Math.PI:q.status==='unsure'?Math.sin(q.time*8)*.4+.8:.8)
 if(q.status==='eating')k.add('cup_lal',q.x+.24,q.z+.28,0,1,1,1.35)
 }
 k.finish();this.renderer.render(this.scene,cam)
 }
 lastFocus={x:Infinity,z:0}
}
