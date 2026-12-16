import {PublicKey,SystemProgram,Transaction,TransactionInstruction} from '@solana/web3.js'
import {Buffer} from 'buffer'
export const memo='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'
export function prepare(payer,blockhash,rows,digest){
 const feePayer=new PublicKey(payer)
 const tx=new Transaction({feePayer,recentBlockhash:blockhash})
 let total=0
 if(digest){
  if(!/^[a-f0-9]{64}$/.test(digest)||rows.length)throw Error('Choose one SHA-256 digest.')
  tx.add(new TransactionInstruction({programId:new PublicKey(memo),keys:[{pubkey:feePayer,isSigner:true,isWritable:false}],data:Buffer.from('superposition:v1:'+digest)}))
 }else{
  if(!rows.length||rows.length>6)throw Error('Enter 1–6 recipients.')
  const seen=new Set([payer])
  for(const [address,amount] of rows){
   let toPubkey
   try{toPubkey=new PublicKey(address)}catch{throw Error('Enter a valid recipient address.')}
   if(!PublicKey.isOnCurve(toPubkey.toBytes())||toPubkey.equals(SystemProgram.programId)||seen.has(toPubkey.toBase58()))throw Error('Use distinct on-curve wallet addresses other than your own.')
   seen.add(toPubkey.toBase58())
   if(!/^\d{1,8}(\.\d{1,9})?$/.test(amount))throw Error('Use a SOL amount with up to 9 decimals.')
   const [a,b='']=amount.split('.'),lamports=Number(a+b.padEnd(9,'0'))
   total+=lamports
   if(!lamports||!Number.isSafeInteger(total))throw Error('Invalid payment amount.')
   tx.add(SystemProgram.transfer({fromPubkey:feePayer,toPubkey,lamports}))
  }
 }
 return {tx,total}
}
export function inspect(r,id,digest){
 if(!r?.meta||r.transaction.signatures[0]!==id)throw Error('No finalized mainnet record yet. Check the signature or retry.')
 const {message}=r.transaction
 const signer=message.accountKeys[0].pubkey
 const matched=!!digest&&!r.meta.err&&message.instructions.some(i=>i.programId===memo&&i.parsed==='superposition:v1:'+digest)
 return {signature:id,slot:r.slot,signer,success:!r.meta.err,fee:r.meta.fee,compute:r.meta.computeUnitsConsumed??null,matched,programs:message.instructions.map(i=>i.program||i.programId),digest:digest||null}
}
