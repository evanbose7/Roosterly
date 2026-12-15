const test=require('node:test'),assert=require('node:assert/strict')
const {fork}=require('node:child_process')
const {randomBytes}=require('node:crypto')
const gateway=require('./api/state')
test('hosted API requires a server key, isolates browsers and preserves versions',async t=>{
 const key=randomBytes(32).toString('hex')
 const backend=fork(require.resolve('./server'),[],{env:{...process.env,PORT:'3279',ROSTERLY_API_KEY:key,DB_PATH:':memory:'}})
 t.after(()=>backend.kill())
 const root='http://127.0.0.1:3279'
 for(let n=0;n<60;n++){
  try{if((await fetch(root+'/health')).ok)break}catch{}
  await new Promise(done=>setTimeout(done,50))
 }
 const url=root+'/api/state'
 assert.equal((await fetch(url)).status,401)
 assert.equal((await fetch(url,{method:'PUT'})).status,401)
 process.env.RAILWAY_API_URL='https://api.example.org'
 process.env.ROSTERLY_API_KEY=key
 const request=global.fetch
 t.mock.method(global,'fetch',(u,o)=>request(root+u.pathname,o))
 async function visit(cookie,body,origin='https://app.example.org'){
  const response={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},end(raw){this.data=raw&&JSON.parse(raw)}}
  await gateway({headers:{cookie,origin,host:'app.example.org','content-type':'application/json'},method:body?'PUT':'GET',body},response)
  return response
 }
 const first=await visit(),cookie=first['Set-Cookie'].split(';')[0]
 assert.equal(first.code,200)
 assert.equal(first.data.db.staff.length,38)
 first.data.db.staff[0].name='Example'
 assert.equal((await visit(cookie,first.data,'https://other.example.org')).code,403)
 assert.equal((await visit(cookie,first.data)).code,204)
 assert.equal((await visit(cookie,first.data)).code,409)
 assert.equal((await visit(cookie)).data.db.staff[0].name,'Example')
 assert.equal((await visit()).data.db.staff[0].name,'Aarav Mehta')
})
