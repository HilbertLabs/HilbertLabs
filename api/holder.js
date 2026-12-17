const mint='PNqkuM4Jfapci6AE2x3uwezbotgfG9HJU4rAcryGsvm'
function validKey(value){
 if(typeof value!=='string'||value.length<32||value.length>44)return false
 let n=0n
 for(const ch of value){
  const digit='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(ch)
  if(digit<0)return false
  n=n*58n+BigInt(digit)
 }
 return value.match(/^1*/)[0].length+(n===0n?0:Math.ceil(n.toString(2).length/8))===32
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const owner=req.query.owner
 try{
  if(req.method!=='GET'||!validKey(owner))throw Error()
 }catch{return res.status(400).json({error:'Invalid wallet'})}
 for(const endpoint of [process.env.SOLANA_RPC_URL,'https://solana-rpc.publicnode.com','https://api.mainnet-beta.solana.com','https://solana.api.pocket.network'].filter(Boolean)){
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(3800),redirect:'error',
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTokenAccountsByOwner',params:[owner,{mint},{encoding:'jsonParsed',commitment:'finalized'}]})})
   if(!response.ok)continue
   const {result}=await response.json()
   if(!Number.isSafeInteger(result?.context?.slot)||!Array.isArray(result.value))continue
   let raw=0n
   for(const {account} of result.value){
    const info=account.data.parsed.info
    if(info.owner!==owner||info.mint!==mint||info.tokenAmount.decimals!==6||!/^\d+$/.test(info.tokenAmount.amount))throw Error()
    raw+=BigInt(info.tokenAmount.amount)
   }
   return res.json({owner,mint,raw:String(raw),slot:result.context.slot})
  }catch{}
 }
 return res.status(503).json({error:'Balance unavailable'})
}
