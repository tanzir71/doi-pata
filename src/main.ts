import {Timer} from 'three'
import './ui/style.css'
import {panelCss} from './ui/pixel.js'
import {hud,title,setup,pause} from './ui/screens'
import {loadWorld} from './world'
import {View} from './render/view'
import {makeSaves,autosave} from './jobs/save'
import {newSeed} from './jobs/rng'
import {Walk,Run,walkState,round,walk,setDown} from './sim/street'
import {WALK} from './tuning'
const main=document.querySelector('main')!,notice=document.querySelector<HTMLElement>('#notice')!
const styles=document.createElement('style');styles.textContent=panelCss();document.head.append(styles)
const stick=document.createElement('div');stick.id='stick';stick.className='p-slot';stick.innerHTML='<span class="p-paper"></span>';document.body.append(stick)
const saves=makeSaves()
let page='title',who='m',season='spring',seed=newSeed(),r:Run,m:Walk,v:View,dirty=true
let toast=0
function pop(s:string){notice.className='p-ink';notice.textContent=s;clearTimeout(toast);toast=window.setTimeout(()=>{notice.className='';notice.textContent=''},WALK.tagS*1000)}
function paint(){
 const s=page==='title'?title(!!saves.loadRun(),saves.persistent):page==='new'?setup(who,season,seed):page==='pause'?pause():hud(r,m,v)
 if(s!==previous){main.innerHTML=s;previous=s}
 document.body.classList.toggle('touch',page==='day'&&!m.down&&matchMedia('(any-pointer:coarse)').matches)
 dirty=false
}
let previous=''
const save=autosave(saves,()=>r&&page!=='title'&&page!=='new'?{run:r,screen:'day',walk:m}:null)
let loading=false
async function start(resume:boolean){
 loading=true;pop('Opening the street…')
 try{
 const w=await world
 if(!v){v=new View(w);await v.init()}
 const data=resume?saves.loadRun():null
 r=data?.run??round(w,who,season,seed);m=data?.walk??walkState(r)
 await v.start(r)
 page='day';save.now();pop('WASD or arrows to walk · Space to steady')
 }catch(e){console.error(e);pop('Could not open the street. Reload to try again.')}
 finally{loading=false;dirty=true}
}
function action(a:string){
 if(loading||a==='k')return
 dirty=true
 if(a==='title'){save.now();page='title';return}
 if(page==='title'){
 if(a==='new'){seed=newSeed();page='new'}
 if(a==='resume')void start(true)
 }else if(page==='new'){
 if(a.startsWith('who-'))who=a.slice(4)
 if(a.startsWith('season-'))season=a.slice(7)
 if(a==='seed')seed=newSeed()
 if(a==='start'||a==='enter')void start(false)
 if(a==='escape')page='title'
 }else if(page==='pause'){if(a==='play'||a==='escape')page='day'}
 else if(a==='escape'){page='pause';save.now()}
 else if(a==='e')setDown(r,m,v.w,pop)
}
const held=new Set<string>(),pad=new Map<number,string>()
let dx=0,dy=0,stickId=-1
function drag(e:PointerEvent){if(stickId!==e.pointerId)return
 const q=stick.getBoundingClientRect(),x=e.clientX-q.left-q.width/2,y=e.clientY-q.top-q.height/2,d=Math.max(42,Math.hypot(x,y))
 dx=x/d;dy=y/d;stick.firstElementChild!.setAttribute('style','transform:translate('+dx*36+'px,'+dy*36+'px)')}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);drag(e)}
stick.onpointermove=drag
main.onpointerdown=e=>{
 const a=(e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act
 if(a===' '||a==='g'){held.add(a);pad.set(e.pointerId,a);action(a)}
}
main.onclick=e=>{const a=(e.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;if(a&&a!==' '&&a!=='g')action(a)}
window.onpointerup=window.onpointercancel=e=>{
 const a=pad.get(e.pointerId);if(a)held.delete(a);pad.delete(e.pointerId)
 if(e.pointerId===stickId){stickId=-1;dx=dy=0;stick.firstElementChild!.removeAttribute('style')}}
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase();if(k==='k')return
 if((k==='enter'||k===' ')&&e.target instanceof HTMLButtonElement&&page!=='day')return
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 held.add(k);if(!e.repeat)action(k)}
window.onkeyup=e=>held.delete(e.key.toLowerCase())
window.onblur=()=>{held.clear();dx=dy=0}
window.onresize=()=>{v?.resize();dirty=true}
const world=loadWorld('./world/')
const timer=new Timer();timer.connect(document)
let left=0,refresh=0
const input={x:0,y:0,lean:false,steady:false}
const on=(a:string,b:string)=>+(held.has(a)||held.has(b))
function frame(ms:number){
 timer.update(ms);const dt=Math.min(WALK.maxFrameS,timer.getDelta())
 if(page==='day'){
 input.x=dx+on('d','arrowright')-on('a','arrowleft');input.y=dy+on('s','arrowdown')-on('w','arrowup')
 input.lean=held.has('shift')||Math.hypot(dx,dy)>.96;input.steady=held.has(' ')
 left+=dt
 while(left>=WALK.stepS){
 walk(r,m,v.w,v.near,input,WALK.stepS,pop)
 v.people.move(r.pose,WALK.stepS);left-=WALK.stepS
 }
 v.draw(r,m,left/WALK.stepS,dt)
 refresh-=dt;if(refresh<0){refresh=WALK.hudS;dirty=true}
 }
 if(dirty)paint()
 requestAnimationFrame(frame)
}
await Promise.all([document.fonts.load("700 20px 'Anek Bangla'",'দই পাতা'),document.fonts.load("27px 'Jersey 15'"),document.fonts.load("56px 'Jersey 10'")])
requestAnimationFrame(frame)
