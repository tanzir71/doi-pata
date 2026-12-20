import * as P from './parts.js'
import {bangla,icon} from './pixel.js'
import {GAME} from './game.js'
import {text} from './text.en'
import {SEASONS,BHAR,WALK,DUES} from '../tuning'
import {Run,Walk,dist,nearest} from '../sim/street'
import {View} from '../render/view'
export const button=(act:string,label:string,kind='ink',ic='')=>P.btn(label,kind,ic,act)
export const row=(s:string)=>'<div class="row g8">'+s+'</div>'
export const card=(head:string,html:string)=>'<section class="cover"><div class="p-paper card col g12"><span class="t-head">'+head+'</span>'+html+'</div></section>'
export const title=(resume:boolean,persist:boolean)=>P.ground('title')+'<section class="home">'+bangla(GAME.native,20,3)+'<h1 aria-label="Doi Pata">'+P.logo(8)+'</h1>'+P.title(text.tagline)+'<nav class="col g8">'+(resume?button('resume','Resume','mustard','play'):'')+button('new','New run',resume?'ink':'mustard',resume?'':'play')+'</nav>'+(!persist?P.body(text.noSave,'must'):'')+'<div class="credit mut">© OpenStreetMap contributors</div></section>'
export function setup(who:string,season:string,seed:string){
 return P.ground('title')+card('New run',P.body(text.intro)+row(['m','f'].map((v,i)=>'<button class="choice col g4 p-'+(who===v?'pick':'line')+'" data-act="who-'+v+'">'+P.spr('who_doiwal'+(i?'i':'a'),116,120)+P.title(i?'Cotton sari':'Lungi, gamcha')+'</button>').join(''))+P.title('First month','teal')+row(SEASONS.map((s,i)=>button('season-'+s,s[0].toUpperCase()+s.slice(1),season===s?'pick':'line',['fog','star','sun','rain'][i])).join(''))+row(button('seed',seed,'slot','reload')+button('title','Back','line')+button('start','Walk your round','mustard','play')))
}
export const pause=()=>card('Paused',P.body('WASD to walk · Shift to lean · Space to steady · E to set down or lift')+row(button('title','Title')+button('play','Back to play','mustard','play')))
export function hud(r:Run,m:Walk,v:View){
 const p=r.pose,d=nearest(p,v.w.town.districts),b=m.bhar,small=innerWidth<=1120||innerHeight<550
 const clock='06:00',today=0,month={have:r.money,due:DUES.at(0),left:8,low:false},streak=r.streak.toFixed(2)
 const sign=small?P.phoneHud({name:d.name,native:d.bn,line:d.name+' · '+clock,today,streak,month:month.have/month.due}).replace(P.mark,''):P.place(d.name,clock+' · '+nearest(p,v.w.town.pitches).name,d.bn)+P.tin({today,streak,month})
 const controls=button('escape','Pause')+button('e',(m.down?'Lift':'Set down')+(m.wait?' '+Math.ceil(m.wait)+'s':'  E'),m.wait?'slot':'paper')
 let tags=''
 for(const h of v.near){
 const len=dist(h,p)
 if(!h.hit&&!m.down&&len<WALK.warningM)tags+=P.tag(P.body((h.type==='breaker'?'Breaker':'Pothole')+' · '+Math.min(3,Math.ceil(len/BHAR.mps))+'s','red'),v.project(h,.5))}
 return tags+sign+P.needs({shoulders:r.shoulders/100,beej:r.beej.strength,line:r.beej.line})+P.mini(p.x,p.z)+P.bharGauge({front:{n:b.front.length},back:{n:b.back.length},sway:b.a,limit:BHAR.limit,steady:m.steady})+'<div class="tools row g4">'+controls+'</div><div class="pads">'+(!m.down?button(' ','Steady · Space',m.steady?'mint':'ink'):'')+'</div>'
}
