// Trusted local deployment only. Use a reverse proxy with authentication for a team.
const http=require('node:http'),fs=require('node:fs')
const {DatabaseSync}=require('node:sqlite')
const {sample,validAbsenceChange}=require('./engine')
const sql=new DatabaseSync(process.env.DB_PATH||'roster.sqlite')
sql.exec('CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, version INTEGER, data TEXT)')
sql.prepare('INSERT OR IGNORE INTO workspace VALUES (1,0,?)').run(JSON.stringify(sample()))
const server=http.createServer(async(req,res)=>{
 const send=(code,body='',mime='application/json')=>{
 res.writeHead(code,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body)
 }
 try{
 if(req.method==='GET'&&['/','/index.html'].includes(req.url))return send(200,fs.readFileSync(__dirname+'/index.html'),'text/html; charset=utf-8')
 if(req.url!=='/api/state')return send(404)
 if(req.method==='GET'){
 const {version,data}=sql.prepare('SELECT * FROM workspace WHERE id=1').get()
 return send(200,JSON.stringify({version,db:JSON.parse(data)}))
 }
 if(req.method!=='PUT'||req.headers['content-type']!=='application/json'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return send(403)
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>4000000)return send(413)}
 const {db,version,cancellation}=JSON.parse(body)
 if(!['staff','pods','brands','processes'].every(k=>Array.isArray(db[k]))||!['months','pins','events','holidays'].every(k=>db[k]&&typeof db[k]==='object'))return send(400)
 const current=sql.prepare('SELECT version,data FROM workspace WHERE id=1').get()
 if(version!==current.version)return send(409)
 if(!validAbsenceChange(JSON.parse(current.data),db,cancellation))return send(422,JSON.stringify({error:'Cancel the absence separately before assigning work.'}))
 const result=sql.prepare('UPDATE workspace SET version=version+1,data=? WHERE id=1 AND version=?').run(JSON.stringify(db),version)
 send(result.changes?204:409)
 }catch{send(400)}
})
server.listen(Number(process.env.PORT||3000),'127.0.0.1')
