import {FAR} from './jobs/generator'
import {markTie,tickTie} from './sim/market'
import {events,arrive,ride,environment,gateStops} from './sim/events'
import {board,bazar,chart,monthCard} from './ui/board'
import {Plan} from './jobs/types'
import {STREET,HELPER} from './tuning'
let fx=events(),plans:Plan[]=[],choice=0,pin=0
import {Room} from './render/room'
import {Night,batch,light,cook,tickNight,cover} from './sim/night'
import {roomUI} from './ui/night'
import {makePlans} from './jobs/generator'
import {pack} from './jobs/bhar'
import {BHAR,MILK,KARAI} from './tuning'
let room:Room,night:Night
const indoors=(p:string)=>['night','batch','cover','lift','dawn','load'].includes(p)
import {round,morning,market,serve,repair,tickMarket,closeDay,Receipt} from './sim/market'
import {act,summary} from './jobs/run'
import {makeDay} from './jobs/generator'
import type {Day,Kind} from './jobs/types'
import {slate,closeCard,past,ended} from './ui/screens'
import {backup,restore} from './ui/export'
import {TRADE} from './tuning'
let sale=market(),day:Day,receipt:Receipt,resumeS=0,paused='day'
import {Timer} from 'three'
import './ui/style.css'
import {panelCss} from './ui/pixel.js'
import {hud,title,setup,pause} from './ui/screens'
import {loadWorld} from './world'
import {View} from './render/view'
import {makeSaves,autosave} from './jobs/save'
import {newSeed} from './jobs/rng'
import {Walk,Run,walkState,walk,setDown} from './sim/street'
import {WALK} from './tuning'
const main=document.querySelector('main')!,notice=document.querySelector<HTMLElement>('#notice')!
const styles=document.createElement('style');styles.textContent=panelCss();document.head.append(styles)
const stick=document.createElement('div');stick.id='stick';stick.className='p-slot';stick.innerHTML='<span class="p-paper"></span>';document.body.append(stick)
const saves=makeSaves()
let page='title',who='m',season='spring',seed=newSeed(),r:Run,m:Walk,v:View,dirty=true
let toast=0
function pop(s:string){notice.className='p-ink';notice.textContent=s;clearTimeout(toast);toast=window.setTimeout(()=>{notice.className='';notice.textContent=''},WALK.tagS*1000)}
function paint(){
 const s=page==='board'?board(v.w.town,r,day,plans,choice):page==='bazar'?bazar(r):page==='month'?monthCard(r,receipt):page==='chart'?chart(v.w.town,r,pin):page==='ride'?rideCard():indoors(page)?roomUI(page,r,night,day,m):page==='title'?title(!!saves.loadRun(),saves.persistent):page==='new'?setup(who,season,seed):page==='runs'?past(saves.runs()):page==='closed'?closeCard(r,receipt):page==='over'?ended(r):page==='slate'?slate(r,sale,day):page==='pause'?pause(paused==='day'):hud(r,m,v,sale,day,fx,night?.reserve.length??0)
 if(s!==previous){main.innerHTML=s;previous=s}
 document.body.classList.toggle('touch',page==='day'&&!m.down&&matchMedia('(any-pointer:coarse)').matches)
 dirty=false
}
let previous=''
const save=autosave(saves,()=>r&&!['title','new','runs','over'].includes(page)?{run:r,screen:page==='pause'?paused:page,walk:m,sale,day,receipt,karai:night,fx,plans,choice,pin}:null)
let loading=false
async function start(resume:boolean){
 loading=true;pop('Opening the street…')
 try{
 const w=await world
 if(!v){v=new View(w);await v.init()}
 const data=resume?saves.loadRun():null
 if(data?.run?.plan!==undefined){night=data.karai;fx=data.fx??events();plans=data.plans??[];choice=data.choice??0;pin=data.pin??0;
 r=data.run;m=data.walk;sale=Object.assign(market(),data.sale);day=data.day;receipt=data.receipt;if(r.state==="day")repair(m,r)
 paused=data.screen;resumeS=TRADE.resumeS;page='pause'
 }else{
 r=round(w.town,data?.run?.who??who,data?.run?.season??season,data?.run?.seed??seed)
 m=walkState(r);sale=market();fx=events();resumeS=0;if(data){day=morning(r,w.town);r.pose=data.run.pose;m=walkState(r);page='day'}else evening(true)
 }
 if(r.state!=='day')v.change('','');room??=new Room(v.kit);await room.init(r)
 if(indoors(page==='pause'?paused:page))room.draw(v.renderer,r,night,page==='pause'?paused:page);else {await v.start(r);v.draw(r,m,1,0,sale,fx,day)}
 save.now();if(resume)pop('Ready to resume');else notice.textContent=''
 }catch(e){console.error(e);pop('Could not open the street. Reload to try again.')}
 finally{loading=false;dirty=true}
}
function action(a:string){
 if(loading||a==='k')return
 dirty=true
 if(a==='export'){backup(saves);return}
 if(a==='import'){restore(saves,t=>{pop(t);dirty=true});return}
 if(a==='runs'){page='runs';return}
 if(a==='title'){save.now();page='title';return}
 if(page==='over'&&a==='again'){seed=r.seed;season=r.season;who=r.who;void start(false);return}
 if(page==='runs'){if(a==='escape')page='title';return}
 if(page==='board'){
 if(a==='escape'){paused=page;page='pause'}
 if(a==='hire'){if(r.money<HELPER.wage&&!r.helper)pop('Not enough in the tin');else r.hired=r.helper=!r.helper}
 if(a==='beej')pop(act.buyBeej(r)?'Fresh beej':'Not enough in the tin')
 if(a==='bazar')page='bazar'
 if(+a>0&&+a<=plans.length)choice=+a-1
 if(a==='take'||a==='enter'||a==='own-way'){night=batch(r,day,plans[a==='own-way'?0:choice]);page='batch';save.now()}
 return}
 if(page==='bazar'){
 if(a==='escape'||a==='back')page='board'
 if(a.startsWith('buy-'))pop(act.own(r,a.slice(4))?'Bought':r.own.includes(a.slice(4))?'Already yours':'Not enough in the tin')
 return}
 if(page==='chart'){
 if(a==='m'||a==='escape')page='day'
 if(a.startsWith('pin-'))pin=+a.slice(4)
 if(a==='next'||a==='prev')pin=(pin+(a==='next'?1:56))%57
 if(a==='ride'&&r.mode!=='van'&&ride(v.w.town,r,m,sale,fx,pin,pop)){page='ride';save.now()}
 return}
 if(page==='ride'){if(a==='skip'&&(fx.rideTo===-2||fx.rideTotal-fx.rideS>=STREET.skipS))fx.rideS=0;return}
 if(page==='closed'||page==='month'){
 if(a==='next'||a==='enter'){
 if(page==='closed'&&receipt.month){page='month';save.now();return}
 if(r.over){saves.addRun(summary(r,Date.now()));saves.clearRun();page='over';return}
 evening();save.now()}
 return}
 if(indoors(page)){
 if(a==='escape'){paused=page;page='pause';save.now();return}
 const n=night
 if(page==='batch'){
 if(a==='float')n.refuse=!n.refuse
 if(a==='second'){
 if(n.kinds.length===1)n.kinds.push(n.kinds[0]==='lal'?'shada':'lal')
 else {n.kinds.length=1;n.litres=Math.min(KARAI.perChula,n.litres)}}
 if(a.startsWith('other-'))n.kinds[1]=a.slice(6) as Kind
 if(a.startsWith('kind-'))n.kinds[0]=a.slice(5) as Kind
 if(a==='less'||a==='more')n.litres=Math.min(n.max,KARAI.perChula*n.kinds.length,Math.max(KARAI.litres[0],n.litres+(a==='less'?-MILK.step:MILK.step)))
 if(a.startsWith('mix-'))n.mix=a==='mix-auto'?r.next!.batch.mix:{[a.slice(4)]:1}
 if(a==='light'||a==='enter'){light(n,r,day);page='night';save.now()}
 }else if(page==='night'){if(resumeS<=0)cook(n,a,pop)}
 else if(page==='cover'){
 if(a.startsWith('wrap-'))n.wrap=+a.slice(5)
 if(a==='cover'||a==='enter'){cover(n,r,day);page='lift';save.now()}
 }else if(page==='lift'){if(a==='lift'||a==='enter')page='dawn'}
 else if(page==='dawn'){
 if(a==='keep')n.keep=!n.keep
 if(a==='load'||a==='enter'){
 act.dawn(r,n.keep);r.stock.forEach((p,i)=>p.serial=i)
 m=walkState(r);rebalance();page='load';save.now()}
 }else if(page==='load'){
 if(a==='balance')rebalance()
 if((a==='foot'||a==='van'||a==='shop')&&!r.next?.order&&!r.next?.far){r.mode=a;rebalance()}
 if(a.startsWith('shift-')){
 const from=a==='shift-front'?m.bhar.front:m.bhar.back,to=from===m.bhar.front?m.bhar.back:m.bhar.front
 if(!from.length||to.length>=BHAR.perSide)pop('No room on the other tray');else to.push(from.pop()!)
 }
 if(a==='walk'||a==='enter')void depart()
 }
 return}
 if(page==='slate'){if(a==='c'||a==='escape')page='day'
 else if(/^(less|more)-/.test(a))act.chalk(r,a.split('-')[1] as Kind,a.startsWith('less')?-1:1)
 return}
 if(page==='title'){
 if(a==='new'){seed=newSeed();page='new'}
 if(a==='resume')void start(true)
 }else if(page==='new'){
 if(a.startsWith('who-'))who=a.slice(4)
 if(a.startsWith('season-'))season=a.slice(7)
 if(a==='seed')seed=newSeed()
 if(a==='start'||a==='enter')void start(false)
 if(a==='escape')page='title'
 }else if(page==='pause'){if(a==='play'||a==='escape')page=paused;else if(a==='close'&&paused==='day')finish()}
 else if(page==='day'){
 if(a==='escape'){paused=page;page='pause';save.now()}
 else if(resumeS>0)return
 else if(a==='m'||a==='chart'||a==='chart-map'){if(r.plan.far)pop(FAR[r.plan.far].name);else{pin=r.plan.pitch??r.pitch;page='chart'}}
 else if(a==='cha')pop(act.cha(r)?'Cha · Shoulders rested':'No more cha today')
 else if(a==='cover-pots')fx.covered=!fx.covered
 else if(a===' '&&fx.dog>0){fx.shoo=true;fx.dog=0;pop('The dog wandered off')}
 else if(a==='restock'&&night?.reserve.length&&Math.hypot(r.pose.x-v.w.town.home.x,r.pose.z-v.w.town.home.z)<10){rebalance();pop('Trays filled from the rack')}
 else if(sale.tie){if(a===' ')markTie(sale)}
 else if(a==='e'&&r.mode!=='shop')setDown(r,m,v.w,pop)
 else if(a==='c')page='slate'
 else if(a==='close')finish()
 else if(/^[1-9]$|^buyer-|^t$|^enter$|^h$|^deliver$/.test(a))serve(r,day,m,sale,pop,a)
 }
}
main.addEventListener('change',e=>{if(e.target instanceof HTMLSelectElement)action('pin-'+e.target.value)})
function rideCard(){
 if(fx.rideTo===-2){const f=FAR[r.plan.far!];return '<div class="service p-ink col g8">'+f.by.toUpperCase()+' to '+f.name+' · '+f.km+' km · '+Math.ceil(fx.rideS)+'s<button class="btn p-mustard" data-act="skip">Skip ride</button></div>'}
 return '<div class="service col g4 p-ink">Rickshaw to '+v.w.town.pitches[fx.rideTo].name+' · '+Math.ceil(fx.rideS)+'s'+(fx.rideTotal-fx.rideS>=STREET.skipS?'<button class="btn p-mustard" data-act="skip">Skip ride</button>':'')+'</div>'
}
function evening(first=false){
 v.change("","");const data=makePlans(v.w.town,r);day=data.day;plans=data.plans;choice=0;fx=events();sale=market();r.hired=r.helper=false;r.mode="foot"
 if(first){night=batch(r,day,plans[0]);page='batch'}else{r.state='evening';page='board'}
}
function rebalance(){
 const all=[...r.stock,...night.reserve]
 if(r.next?.order||r.next?.far){r.stock=all;night.reserve=[];m.bhar=pack(all).bhar;return}
 if(r.mode&&r.mode!=='foot'){const cap=r.mode==='van'?72:all.length;r.stock=all.slice(0,cap);night.reserve=all.slice(cap);m.bhar=pack(r.stock).bhar;return}
 const q=pack(all);m.bhar=q.bhar;night.reserve=q.left;r.stock=[...q.bhar.front,...q.bhar.back]
}
async function depart(){
 loading=true;resumeS=0
 try{
 act.begin(r);v.change(r.plan.far||'',r.plan.district);const home=r.mode==="shop"?v.w.pitch("nawabbari"):r.plan.big&&!r.plan.far?v.w.town.pitches[r.plan.pitch!]:v.w.town.home
 r.pose={x:home.x,z:home.z,yaw:-1.16};if(r.mode==='shop'){m.down=true;fx.covered=true}
 if(r.mode==='van'){const [x,z]=v.w.intoRoad(home.x,home.z);for(let i=0;i<14&&v.w.toKerb(r.pose.x,r.pose.z)<1;i++){r.pose.x+=x*.5;r.pose.z+=z*.5}}
 m.prev={...r.pose};sale=market()
 await v.start(r)
 if(r.plan.big)m.down=true
 sale.sec=(r.hour%1)*50;r.hour=Math.floor(r.hour)
 if(r.plan.far){page='ride';fx.rideS=fx.rideTotal=7;fx.rideTo=-2;v.draw(r,m,1,0,sale,fx,day)}
 else{page='day';pop(m.down?'Enter to serve':'E to set down · Enter to sell')}
 save.now()
 }finally{loading=false;dirty=true}
}
function finish(){
 if(r.plan.order&&!r.plan.order.done)act.settleOrder(r)
 if(night?.reserve.length){r.stock.push(...night.reserve);night.reserve=[]}
 r.stock=r.stock.filter(p=>!p.sweetH);for(const p of r.stock)p.sweetH=1
 receipt=closeDay(r,day);page='closed';dirty=true;save.now()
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
 if((k==='enter'||k===' ')&&e.target instanceof HTMLButtonElement&&page!=='day'&&page!=='night')return
 if((page==='night'&&k==='tab')||k===' '||k.startsWith('arrow'))e.preventDefault()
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
 if(loading){requestAnimationFrame(frame);return} if((page==='day'||page==='night')&&resumeS>0){resumeS-=dt;pop(resumeS>0?'Starting in '+Math.ceil(resumeS):'Go')}
 else if(indoors(page)){
 if(page==='night'){
 left+=dt
 while(left>=WALK.stepS){
 left-=WALK.stepS
 if(tickNight(night,r,held.has('g'),WALK.stepS,pop)){page='cover';dirty=true;save.now();break}}
 refresh-=dt;if(refresh<0){refresh=WALK.hudS;dirty=true}}
 if(page==='night'||dirty)room.draw(v.renderer,r,night,page)
 }
 else if(page==='ride'){
 fx.rideS-=dt;dirty=true
 if(fx.rideS<=0){if(fx.rideTo===-2)fx.rideTo=-1;else arrive(v.w.town,r,m,fx,sale,day);page='day';save.now()}}
 else if(page==='day'){
 input.x=dx+on('d','arrowright')-on('a','arrowleft');input.y=dy+on('s','arrowdown')-on('w','arrowup')
 input.lean=held.has('shift')||Math.hypot(dx,dy)>.96;input.steady=held.has(' ')
 left+=dt
 while(left>=WALK.stepS){
 walk(r,m,v.w,v.near,input,WALK.stepS,pop)
 environment(v.w,r,day,m,sale,fx,WALK.stepS,pop);gateStops(v.w,m,r,fx)
 v.people.move(r.pose,WALK.stepS,r,sale.district);v.traffic.tick(r,m,v.people,fx,WALK.stepS);left-=WALK.stepS
 tickTie(r,day,m,sale,WALK.stepS,pop)
 if(tickMarket(r,day,m,sale,v.w.town,WALK.stepS)){finish();break}
 }
 v.draw(r,m,left/WALK.stepS,dt,sale,fx,day)
 refresh-=dt;if(refresh<0){refresh=WALK.hudS;dirty=true}
 }
 if(dirty)paint()
 requestAnimationFrame(frame)
}
await Promise.all([document.fonts.load("700 20px 'Anek Bangla'",'দই পাতা'),document.fonts.load("27px 'Jersey 15'"),document.fonts.load("56px 'Jersey 10'")])
requestAnimationFrame(frame)
