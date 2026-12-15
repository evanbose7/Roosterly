const test=require('node:test'),assert=require('node:assert/strict')
const {sample,dates,schedule}=require('./engine')
const d='2026-12-10'
const gaps=(db,day=d)=>schedule(db,day).issues.filter(i=>i.type==='Gap')
test('sample shape and leap month',()=>{
 const db=sample()
 assert.equal(db.staff.length,38)
 assert.equal(db.brands.filter(b=>db.staff.filter(e=>e.jobs.some(j=>j.b===b.id)).length===1).length,20)
 assert.equal(dates('2028-02').length,29)
 assert.equal(dates('2026-12').flatMap(date=>gaps(db,date)).length,7)
})
test('single owner leave and trained backup',()=>{
 const db=sample()
 db.events[d]={0:'PL'}
 assert.deepEqual(gaps(db).map(i=>i.p),[0,1])
 db.pins[d]={35:0}
 assert.equal(gaps(db).length,0)
 db.staff[35].skills=[0]
 assert.deepEqual(gaps(db).map(i=>i.p),[1])
})
test('shared capacity absorbs leave unless Monday needs two',()=>{
 const db=sample()
 for(const day of ['2026-12-09','2026-12-07'])db.events[day]={20:'PL'}
 assert.equal(gaps(db,'2026-12-09').length,0)
 assert.equal(gaps(db,'2026-12-07')[0].need,2)
})
test('mandatory day off and absence defeat manual work',()=>{
 const db=sample()
 db.pins[d]={22:20,0:0};db.events[d]={0:'CO'}
 const result=schedule(db,d)
 assert.equal(result.rows[0].code,'CO')
 assert.equal(result.rows[22].code,'OFF')
 assert.equal(result.issues.filter(i=>i.type==='Clash').length,2)
})
test('holidays and Sundays close only applicable processes',()=>{
 const db=sample()
 const open=date=>schedule(db,date).slots.filter(s=>s.need).map(s=>s.b)
 assert.deepEqual(open('2026-12-25'),[20,22,24])
 assert.deepEqual(open('2026-12-06'),[20,21,22,23,24])
})
test('preference yields to staffing',()=>{
 const db=sample()
 db.staff[0].pref=4
 assert.equal(schedule(db,d).rows[0].code,'W')
 assert(schedule(db,d).issues.some(i=>i.type==='Preference'))
 assert.equal(schedule(db,'2026-12-12').rows[22].code,'OFF')
})
test('one person cannot serve two brands at once',()=>{
 const db=sample()
 db.staff[0].jobs.push(...db.staff[1].jobs)
 db.events[d]={1:'NA'}
 assert.equal(gaps(db).length,2)
 db.pins[d]={0:1}
 assert(gaps(db).every(i=>i.b===0))
})
test('full month can be repaired with four backup days',()=>{
 const db=sample()
 for(const [n,b] of [[3,20],[8,0],[11,6],[17,2]])db.pins[dates('2026-12')[n-1]]={35:b}
 assert.deepEqual(dates('2026-12').flatMap(date=>schedule(db,date).issues),[])
})
test('all practice scenarios start and end clean, with expected issues in between',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 const context={module:{}}
 vm.runInNewContext(['engine.js','practice.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n'),context)
 const {scenario,reserves}=context.module.exports
 for(const [n,count] of [2,1,2,1,1,1,2].entries()){
  assert.equal(scenario(n,0).day.issues.length,0)
  const {day,state}=scenario(n,1)
  assert.equal(day.issues.length,count)
  assert.equal(day.issues[0].type,['Gap','Gap','Gap','Clash','Clash','Preference','Gap'][n])
  if(n===6)assert.equal(reserves(state,day,0).length,0)
  assert.equal(scenario(n,2).day.issues.length,0)
 }
})
const {validAbsenceChange}=require('./engine')
for(const code of ['PL','CO','NA']){
 test(code+' locks work until a separate confirmed cancellation',()=>{
  const saved=sample()
  saved.events[d]={35:code}
  const next=structuredClone(saved)
  next.pins[d]={35:0}
  assert.equal(validAbsenceChange(saved,next),false)
  delete next.events[d][35]
  const cancel={date:d,id:35,code}
  assert.equal(validAbsenceChange(saved,next,cancel),false)
  delete next.pins[d][35]
  assert.equal(validAbsenceChange(saved,next),false)
  assert.equal(validAbsenceChange(saved,next,cancel),true)
  const work=structuredClone(next)
  work.pins[d][35]=0
  assert.equal(validAbsenceChange(next,work),true)
 })
}
test('late approval keeps a clash until the earlier assignment is removed',()=>{
 const saved=sample()
 saved.pins[d]={35:0}
 const late=structuredClone(saved)
 late.events[d]={35:'PL'}
 assert(validAbsenceChange(saved,late))
 assert.equal(schedule(late,d).issues[0].type,'Clash')
 const clear=structuredClone(late)
 delete clear.pins[d][35]
 assert(validAbsenceChange(late,clear))
 assert.equal(schedule(clear,d).issues.length,0)
 assert.equal(schedule(clear,d).rows[35].code,'PL')
})
