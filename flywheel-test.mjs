import assert from 'node:assert/strict'
import {mint,daily,award,candidate} from './flywheel.mjs'
import holder from './api/holder.js'
const owner='11111111111111111111111111111111'
const tasks=[0,1,2].map(i=>daily(owner,'2026-12-17',i))
assert.equal(new Set(tasks.map(t=>t.order)).size,3)
const p={leaf:{balances:[3,4]}}
assert.deepEqual(candidate(p,2).leaf.balances,[3,5])
assert.deepEqual(p.leaf.balances,[3,4])
let log={}
for(const {fault,id} of tasks){
 assert.equal(award(log,id,(fault+1)%3,fault),log)
 log=award(log,id,fault,fault)
 assert.equal(award(log,id,fault,fault),log)
}
assert.equal(Object.keys(log).length,3)
const res={setHeader(){},status(n){this.code=n;return this},json(r){return r}}
const req={method:'GET',query:{owner}}
const row=amount=>({account:{data:{parsed:{info:{owner,mint,tokenAmount:{amount,decimals:6}}}}}})
for(const [value,raw] of [[[],'0'],[[row('1'),row('2500000')],'2500001']]){
 global.fetch=async(u,o)=>{assert.equal(JSON.parse(o.body).params[1].mint,mint);return {ok:true,json:()=>({result:{context:{slot:123},value}})}}
 assert.equal((await holder(req,res)).raw,raw)
}
global.fetch=async()=>({ok:false})
await holder(req,res);assert.equal(res.code,503)
await holder({...req,query:{owner:'bad'}},res);assert.equal(res.code,400)
console.log('Flywheel challenge, deduplication and RPC tests passed')
