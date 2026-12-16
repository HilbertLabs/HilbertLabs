import {script,endpoints} from './analysis.mjs'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
for (const id of [...Object.keys(endpoints),'codex']){
 const source=script(id,"test\n'bench' `42`")
 const test=spawnSync(process.execPath,['--input-type=module','--check'],{input:source})
 assert.equal(test.status,0,test.stderr.toString())
 if(id!=='codex'){
 const mock="global.fetch=async(url,opts)=>{if(!url.startsWith('"+endpoints[id][1]+"')||!opts.body.includes('bench')) throw Error('bad payload');return {ok:true,json:async()=>({})}};"
 const res=spawnSync(process.execPath,['--input-type=module'],{input:mock+source,env:{MODEL:'mock',[endpoints[id][0]]:'test'}})
 assert.equal(res.status,0,res.stderr.toString())
 }
}
console.log('8 script syntax checks and 7 mocked API requests passed')
