// Generate each possible payer/amount transition with a fresh recipient.
import {LiteSVM,FailedTransactionMetadata} from 'litesvm'
import {getTransferSolInstruction} from '@solana-program/system'
import * as k from '@solana/kit'
import fs from 'node:fs'
const vm=new LiteSVM(), source=await k.generateKeyPairSigner(), dest=await k.generateKeyPairSigner()
vm.withTransactionHistory(0n)
const table={}
for(let sol=1;sol<=15;sol++)for(let count=0;count<6;count++)for(let amount=1;amount<=10;amount++){
 const balance=sol*1e9-count*5000
 const base={programAddress:k.address("11111111111111111111111111111111"),data:new Uint8Array(),executable:false,space:0n}
 vm.setAccount({...base,address:source.address,lamports:k.lamports(BigInt(balance))})
 vm.setAccount({...base,address:dest.address,lamports:k.lamports(0n)})
 const ins=getTransferSolInstruction({source,destination:dest.address,amount:k.lamports(BigInt(amount*1e9))})
 const tx=await k.pipe(k.createTransactionMessage({version:0}),t=>k.setTransactionMessageFeePayerSigner(source,t),t=>vm.setTransactionMessageLifetimeUsingLatestBlockhash(t),t=>k.appendTransactionMessageInstruction(ins,t),t=>k.signTransactionMessageWithSigners(t))
 const r=vm.sendTransaction(tx),ok=!(r instanceof FailedTransactionMetadata)
 const after=Number(vm.getBalance(source.address)),credit=Number(vm.getBalance(dest.address))
 if(balance-after-credit!==5000||credit!==(ok?amount*1e9:0))throw Error("Invalid transition")
 table[balance]??=[]
 table[balance].push([after,credit,Number((ok?r:r.meta()).computeUnitsConsumed())])
}
fs.writeFileSync('steps.json',JSON.stringify(table))
