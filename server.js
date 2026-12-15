const http=require('node:http'),fs=require('node:fs')
const {DatabaseSync}=require('node:sqlite')
const {createHash,timingSafeEqual}=require('node:crypto')
const {sample,validAbsenceChange}=require('./engine')
const key=process.env.ROSTERLY_API_KEY
const hosted=Boolean(process.env.RAILWAY_PROJECT_ID||key)
if(hosted&&(!key||key.length<32))throw Error('Set a strong ROSTERLY_API_KEY before hosting')
const sql=new DatabaseSync(process.env.DB_PATH||'roster.sqlite')
const initial=JSON.stringify(sample())
if(hosted){
 sql.exec('CREATE TABLE IF NOT EXISTS demos (id TEXT PRIMARY KEY, version INTEGER, data TEXT, updated INTEGER)')
 const cleanup=()=>sql.prepare('DELETE FROM demos WHERE updated < ?').run(Date.now()-30*86400000)
 cleanup()
 setInterval(cleanup,3600000).unref()
}else{
 sql.exec('CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, version INTEGER, data TEXT)')
 sql.prepare('INSERT OR IGNORE INTO workspace VALUES (1,0,?)').run(initial)
}
function allowed(req){
 const supplied=Buffer.from(req.headers.authorization||'')
 const expected=Buffer.from('Bearer '+key)
 return supplied.length===expected.length&&timingSafeEqual(supplied,expected)
}
function read(id){
 if(!hosted)return sql.prepare('SELECT version,data FROM workspace WHERE id=1').get()
 return sql.prepare('SELECT version,data FROM demos WHERE id=?').get(id)||{version:0,data:initial}
}
const server=http.createServer(async(req,res)=>{
 const send=(code,body='',mime='application/json')=>{
 res.writeHead(code,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body)
 }
 try{
 if(req.method==='GET'&&req.url==='/health')return send(200,'{"ok":true}')
 if(!hosted&&req.method==='GET'&&['/','/index.html'].includes(req.url))return send(200,fs.readFileSync(__dirname+'/index.html'),'text/html; charset=utf-8')
 if(req.url!=='/api/state')return send(404)
 if(hosted&&(!allowed(req)||!/^[a-f0-9]{64}$/.test(req.headers['x-workspace']||'')))return send(401)
 const id=hosted?createHash('sha256').update(req.headers['x-workspace']).digest('hex'):1
 if(req.method==='GET'){
 const {version,data}=read(id)
 return send(200,JSON.stringify({version,db:JSON.parse(data)}))
 }
 if(req.method!=='PUT'||req.headers['content-type']!=='application/json'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return send(403)
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>(hosted?250000:4000000))return send(413)}
 const {db,version,cancellation}=JSON.parse(body)
 if(!['staff','pods','brands','processes'].every(k=>Array.isArray(db[k]))||!['months','pins','events','holidays'].every(k=>db[k]&&typeof db[k]==='object'))return send(400)
 const current=read(id)
 if(version!==current.version)return send(409)
 if(!validAbsenceChange(JSON.parse(current.data),db,cancellation))return send(422,JSON.stringify({error:'Cancel the absence separately before assigning work.'}))
 const data=JSON.stringify(db)
 if(hosted){
 if(!version&&sql.prepare('SELECT count(*) AS n FROM demos').get().n>=2000)return send(503)
 sql.prepare('INSERT OR REPLACE INTO demos VALUES (?,?,?,?)').run(id,version+1,data,Date.now())
 }else sql.prepare('UPDATE workspace SET version=version+1,data=? WHERE id=1').run(data)
 send(204)
 }catch{send(400)}
})
server.listen(Number(process.env.PORT||3000),hosted?'0.0.0.0':'127.0.0.1')
