import {prepare,inspect,memo} from './chain.mjs'
import assert from 'node:assert/strict'
import {Keypair,SystemInstruction,Transaction} from '@solana/web3.js'
const key=()=>Keypair.generate().publicKey.toBase58()
const payer=key(),block=key(),rows=Array.from({length:6},()=>[key(),'0.010000001'])
const {tx,total}=prepare(payer,block,rows)
assert.equal(total,60000006)
const parsed=Transaction.from(tx.serialize({requireAllSignatures:false}))
assert.equal(parsed.instructions.length,6)
assert.equal(SystemInstruction.decodeTransfer(parsed.instructions[0]).lamports,10000001n)
for(const bad of [[],[...rows,rows[0]],[rows[0],rows[0]],[[payer,'1']],[[key(),'1e2']],[[key(),'0']],[[key(),'1.0000000011']]])assert.throws(()=>prepare(payer,block,bad))
const h='a'.repeat(64),m=prepare(payer,block,[],h)
assert.equal(m.total,0)
const r={slot:123,meta:{fee:5000},transaction:{signatures:['sig'],message:{accountKeys:[{pubkey:payer}],instructions:[{programId:memo,parsed:m.tx.instructions[0].data.toString()}]}}}
assert(inspect(r,'sig',h).matched);assert(!inspect(r,'sig','b'.repeat(64)).matched)
r.meta.err={};assert(!inspect(r,'sig',h).matched)
console.log('Batch serialization, amount validation and memo checks passed')
import {LiteSVM,FailedTransactionMetadata} from 'litesvm'
import {address,lamports,getTransactionDecoder} from '@solana/kit'
const vm=new LiteSVM(),sender=Keypair.generate(),id=sender.publicKey.toBase58()
vm.airdrop(address(id),lamports(1000000000n))
function execute(tx){
 tx.sign(sender)
 const result=vm.sendTransaction(getTransactionDecoder().decode(tx.serialize()))
 assert(!(result instanceof FailedTransactionMetadata),String(result))
}
execute(prepare(id,vm.latestBlockhash(),rows).tx)
for(const [recipient] of rows)assert.equal(vm.getBalance(address(recipient)),10000001n)
execute(prepare(id,vm.latestBlockhash(),[],h).tx)
console.log('Signed six-payment transaction and memo executed in local LiteSVM')
