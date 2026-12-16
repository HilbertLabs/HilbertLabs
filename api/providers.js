const urls={solana:'https://api.mainnet-beta.solana.com',publicnode:'https://solana-rpc.publicnode.com',tatum:'https://solana-mainnet.gateway.tatum.io'}
async function measure([id,url]){
 const start=Date.now()
 try{
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getSlot',params:[{commitment:'finalized'}]}),signal:AbortSignal.timeout(4500)})
 const {result}=await r.json()
 if(r.ok&&Number.isSafeInteger(result)&&result>0)return {id,slot:result,ms:Date.now()-start}
 }catch{}
 return {id,slot:null,ms:null}
}
module.exports=async function(req,res){
 if(req.method!=='GET')return res.status(405).end()
 const rows=await Promise.all(Object.entries(urls).map(measure))
 res.setHeader('Cache-Control','public, s-maxage=12')
 res.json(rows)
}
module.exports.urls=urls
