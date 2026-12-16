const data=require('./runs.json'),assert=require('node:assert')
assert.equal(Object.keys(data).length,1500)
for(let [key,rows] of Object.entries(data)){
 const [b,a,c]=key.split('-').map(Number)
 rows.forEach((r,k)=>{let n=b*1e9;r.steps.forEach((s,j)=>{let x=(k^j?c:a)*1e9;n-=5000;assert.equal(s.ok,n>=x);if(s.ok)n-=x;assert.equal(s.balance,n)});assert.equal(r.balance,n)})
}
console.log('3000 branches passed')
