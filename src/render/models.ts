import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {propMat} from './look.js'
import {levels} from './detail'
type Entry={name:string,file:string,group:string}
const dummy=new T.Object3D()
export class Models{
 loader=new GLTFLoader()
 info=new Map<string,Entry>()
 roots=new Map<string,T.Group>()
 pending=new Map<string,Promise<T.Group>>()
 pools=new Map<string,T.InstancedMesh>()
 geometry=new Map<string,T.BufferGeometry[]>()
 constructor(public scene:T.Scene){}
 async init(){for(const e of await (await fetch('./models/manifest.json')).json())this.info.set(e.name,e)}
 load(name:string):Promise<T.Group>{
 let job=this.pending.get(name)
 if(!job){
 if(name==='rail_gate_open'){
 job=this.load('rail_gate').then(source=>{
 const o=source.clone(true);o.getObjectByName('arm')!.rotation.z=-1.4;o.updateMatrixWorld(true)
 const pieces:T.BufferGeometry[]=[]
 o.traverse(q=>{if(q instanceof T.Mesh)pieces.push(q.geometry.clone().applyMatrix4(q.matrixWorld))})
 this.geometry.set(name,levels(mergeGeometries(pieces),false,false));return o})
 this.pending.set(name,job);return job}
 const entry=this.info.get(name)!
 job=this.loader.loadAsync('./models/'+entry.file).then(({scene})=>{
 scene.updateMatrixWorld(true)
 const parts:T.BufferGeometry[]=[]
 scene.traverse(o=>{if(o instanceof T.Mesh){o.material=propMat;o.castShadow=o.receiveShadow=true
 parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld))}})
 this.roots.set(name,scene)
 const g=parts.length===1?parts[0]:mergeGeometries(parts)
 this.geometry.set(name,levels(g,entry.group==='people',entry.group==='buildings'))
 return scene})
 this.pending.set(name,job)}
 return job
 }
 begin(){for(const m of this.pools.values())m.count=0}
 add(name:string,x:number,z:number,ry=0,s=1,sy=s,y=0,lod=0,tint=0xffffff){
 const geom=this.geometry.get(name)
 if(!geom){if(!this.pending.has(name))void this.load(name);return}
 const key=name+':'+lod
 let mesh=this.pools.get(key)
 if(!mesh){
 mesh=new T.InstancedMesh(geom[lod],propMat,256)
 mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=lod===0;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 this.scene.add(mesh);this.pools.set(key,mesh)}
 if(mesh.count>=256)return
 dummy.position.set(x,y,z);dummy.rotation.set(0,ry,0);dummy.scale.set(s,sy,s);dummy.updateMatrix()
 mesh.setMatrixAt(mesh.count,dummy.matrix)
 if(tint!==0xffffff||mesh.instanceColor)mesh.setColorAt(mesh.count,this.color.setHex(tint))
 mesh.count++
 }
 color=new T.Color()
 finish(){for(const m of this.pools.values()){m.visible=m.count>0;if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}
}
