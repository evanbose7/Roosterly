// Vercel gateway. Keep Railway credentials and session IDs out of client JavaScript.
const {randomBytes}=require('node:crypto')
module.exports=async function state(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const key=process.env.ROSTERLY_API_KEY,base=process.env.RAILWAY_API_URL
 if(!key||!base||!base.startsWith('https://'))return res.status(503).end()
 if(!['GET','PUT'].includes(req.method))return res.status(405).end()
 if(req.headers['sec-fetch-site']==='cross-site')return res.status(403).end()
 const write=req.method==='PUT'
 if(write&&(req.headers['content-type']!=='application/json'||req.headers.origin!=='https://'+req.headers.host))return res.status(403).end()
 let id=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-rosterly=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(!id){
  if(write)return res.status(401).end()
  id=randomBytes(32).toString('hex')
  res.setHeader('Set-Cookie','__Host-rosterly='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000')
 }
 try{
  const r=await fetch(new URL('/api/state',base),{
   method:req.method,redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Authorization:'Bearer '+key,'X-Workspace':id,'Content-Type':'application/json'},
   body:write?JSON.stringify(req.body):undefined
  })
  res.setHeader('Content-Type','application/json')
  res.status(r.status).end(await r.text())
 }catch{res.status(502).end()}
}
