import {Platform,NativeModules} from 'react-native'
import {checkMultiple,requestMultiple,PERMISSIONS,RESULTS} from 'react-native-permissions'
import {rows,run} from '@core/database/library'
import {withTransaction} from '@core/database'

export const media=NativeModules.LocalLibrary
export async function access(prompt=false){
 const p=PERMISSIONS.ANDROID
 const full=Number(Platform.Version)>=33?p.READ_MEDIA_IMAGES:p.READ_EXTERNAL_STORAGE
 const selected=p.READ_MEDIA_VISUAL_USER_SELECTED
 const permissions=Number(Platform.Version)>=34?[full,selected]:[full]
 const result=await (prompt?requestMultiple:checkMultiple)(permissions)
 return result[full]===RESULTS.GRANTED?'full':result[selected]===RESULTS.GRANTED?'partial':'none'
}
export async function reconcile(){
 const grant=await access()
 const visible=new Set<string>(grant==='none'?[]:await media.visible())
 if(await access()!==grant)return
 withTransaction(()=>{
 for(const item of rows<{id:string;uri:string;available:number}>('SELECT id,uri,available FROM screenshots')){
 const available=Number(visible.has(item.uri.split('/').pop()!))
 if(available!==item.available)run('UPDATE screenshots SET available=? WHERE id=?',[available,item.id])
 }
 })
}
