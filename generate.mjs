import {LiteSVM,FailedTransactionMetadata} from 'litesvm'
import {getTransferSolInstruction} from '@solana-program/system'
import * as k from '@solana/kit'
import fs from 'node:fs'
const [p,...dest]=await Promise.all([0,1,2].map(()=>k.generateKeyPairSigner()))
const out={},vm=new LiteSVM();vm.withTransactionHistory(0n)
for(let b=1;b<=15;b++)for(let a=1;a<=10;a++)for(let c=1;c<=10;c++){
 const rows=out[[b,a,c].join('-')]=[]
 for(let i of [0,1]){
 vm.expireBlockhash();
 vm.setAccount({address:p.address,programAddress:k.address("11111111111111111111111111111111"),data:new Uint8Array(),lamports:k.lamports(BigInt(b*1e9)),executable:false,space:0n}); for(const d of dest)vm.setAccount({...vm.getAccount(p.address),address:d.address,lamports:k.lamports(0n)})
 const steps=[]
 for(let j of [i,1-i]){
 let ins=getTransferSolInstruction({source:p,destination:dest[j].address,amount:k.lamports(BigInt([a,c][j]*1e9))})
 let tx=await k.pipe(k.createTransactionMessage({version:0}),t=>k.setTransactionMessageFeePayerSigner(p,t),t=>vm.setTransactionMessageLifetimeUsingLatestBlockhash(t),t=>k.appendTransactionMessageInstruction(ins,t),t=>k.signTransactionMessageWithSigners(t))
 let r=vm.sendTransaction(tx),ok=!(r instanceof FailedTransactionMetadata),m=ok?r:r.meta()
 steps.push({ok,balance:Number(vm.getBalance(p.address)),cu:Number(m.computeUnitsConsumed()),error:ok?'':'Insufficient SOL',logs:m.logs()})
 }
 rows.push({balance:steps[1].balance,steps})
 }
 if(b===1&&a===1&&c===1)console.log(rows[0])
}
fs.writeFileSync('runs.json',JSON.stringify(out))
