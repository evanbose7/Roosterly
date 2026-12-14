const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8')
fs.writeFileSync('index.html',read('template.html').replace('/*ENGINE*/',()=>read('engine.js')).replace('/*APP*/',()=>read('practice.js')+'\n'+read('app.js')))
