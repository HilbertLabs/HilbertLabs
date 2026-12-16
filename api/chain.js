const methods={
 block:()=>['getLatestBlockhash',[{commitment:'confirmed'}]],
 slot:()=>['getSlot',[{commitment:'finalized'}]],
 tx:id=>['getTransaction',[id,{encoding:'jsonParsed',commitment:'finalized',maxSupportedTransactionVersion:1}]],
 balance:id=>['getBalance',[id,{commitment:'confirmed'}]],
 fee:id=>['getFeeForMessage',[id,{commitment:'confirmed'}]]
}
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store')
 const {op}=req.query,id=op==='fee'?req.body?.id:req.query.id||''
 if(req.method!==(op==='fee'?'POST':'GET')||!Object.hasOwn(methods,op)||typeof id!=='string'||id.length>1700||
 (op==='tx'&&!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(id))||
 (op==='balance'&&!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(id))||
 (op==='fee'&&!/^[a-zA-Z0-9+/=]+$/.test(id)))return res.status(400).json({error:'Invalid request'})
 const [method,params]=methods[op](id)
 for(const endpoint of [process.env.SOLANA_RPC_URL,'https://api.mainnet-beta.solana.com','https://solana-rpc.publicnode.com'].filter(Boolean)){
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(4500)})
   if(!r.ok)continue
   const json=await r.json()
   if('result' in json)return res.json({result:json.result})
  }catch{}
 }
 return res.status(503).json({error:'Solana RPC unavailable. Retry shortly.'})
}
