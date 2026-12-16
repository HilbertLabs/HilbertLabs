const {urls}=require('./providers.js')
async function query(provider,method,params){
 for(const endpoint of provider==='auto'?[process.env.SOLANA_RPC_URL,...Object.values(urls)].filter(Boolean):[urls[provider]]){
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(3500)})
   if(response.ok){
    const {result}=await response.json()
    if(result!=null)return result
   }
  }catch{}
 }
 throw Error('RPC unavailable')
}
function profile(block,slot){
 const rows=block.transactions.filter(t=>Number.isSafeInteger(t.meta?.computeUnitsConsumed))
 if(!rows.length||!block.blockTime)throw Error('Missing block data')
 const costs=rows.map(t=>t.meta.computeUnitsConsumed)
 const bins=Array.from({length:Math.min(40,rows.length)},()=>[0,0])
 let peak=0
 rows.forEach((t,i)=>{
  if(costs[i]>costs[peak])peak=i
  bins[Math.floor(i*bins.length/rows.length)][t.meta.err?1:0]+=costs[i]
 })
 const sorted=costs.slice().sort((a,b)=>a-b)
 return {slot,time:block.blockTime,transactions:block.transactions.length,measured:rows.length,
  cu:costs.reduce((a,b)=>a+b,0),failedCU:bins.reduce((a,b)=>a+b[1],0),
  p95:sorted[Math.ceil(sorted.length*.95)-1],peak:costs[peak],signature:rows[peak].transaction.signatures[0],bins}
}
module.exports=async function(req,res){
 if(req.method!=='GET')return res.status(405).end()
 const provider=req.query.provider||'auto'
 if(typeof provider!=='string'||(provider!=='auto'&&!Object.hasOwn(urls,provider)))return res.status(400).end()
 const rpc=(method,params)=>query(provider,method,params)
 const [block,samples]=await Promise.allSettled([
  (async()=>{
   const slot=await rpc('getSlot',[{commitment:'finalized'}])
   const data=await rpc('getBlock',[slot,{commitment:'finalized',encoding:'json',rewards:false,transactionDetails:'full',maxSupportedTransactionVersion:1}])
   return profile(data,slot)
  })(),rpc('getRecentPerformanceSamples',[30])])
 const history=(samples.value||[]).filter(x=>x.samplePeriodSecs>0&&x.numSlots>0&&Number.isFinite(x.numNonVoteTransactions)).map(x=>({slot:x.slot,tps:x.numNonVoteTransactions/x.samplePeriodSecs,ms:1000*x.samplePeriodSecs/x.numSlots,secs:x.samplePeriodSecs}))
 if(!block.value&&!history.length)return res.status(503).json({error:'No samples'})
 res.setHeader('Cache-Control','public, s-maxage=10, stale-while-revalidate=5')
 res.json({at:Date.now(),block:block.value||null,history})
}
module.exports.profile=profile
