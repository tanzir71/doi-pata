// Adapted from Garam Tawa. Only completed scores can be merged.
import {makeSaves} from '../jobs/save'
type Saves=ReturnType<typeof makeSaves>
export function download(data:string,name:string){const a=document.createElement('a');a.download=name;a.href=data;a.click()}
export function backup(s:Saves){download('data:text/plain;charset=utf-8,'+encodeURIComponent(s.exportAll()),'doi-pata.txt')}
export function restore(s:Saves,show:(s:string)=>void){
 const file=document.createElement('input');file.type='file';file.accept='.txt'
 file.onchange=async()=>{try{const f=file.files?.[0];if(!f||f.size>2000000)throw Error()
 const result=s.importAll(await f.text());if(!result.ok)throw Error()
 show(result.added+' runs added')}catch{show('Could not read this backup')}}
 file.click()
}
