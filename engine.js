const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const calendars=['Every day','Except holidays','Except Sundays & holidays']
const pad=n=>String(n).padStart(2,'0')
const dates=m=>Array.from({length:new Date(+m.slice(0,4),+m.slice(5),0).getDate()},(_,i)=>m+'-'+pad(i+1))
const weekday=d=>new Date(d+'T12:00').getDay()
function sample(){
 const names='Aarav Mehta|Priya Sharma|Kabir Shah|Ananya Rao|Rohan Kapoor|Isha Patel|Neel Gupta|Meera Joshi|Vikram Das|Diya Nair|Aditya Jain|Tara Roy|Nikhil Verma|Sara Khan|Dev Malhotra|Nisha Singh|Arjun Bhat|Kavya Reddy|Yash Jain|Aditi Sen|Zoya Ali|Dhruv Anand|Sana Iyer|Aryan Sethi|Maya Bose|Rahul Deo|Sia Paul|Kiran Rao|Samir Gill|Riya Dutt|Avni Kumar|Ishaan Raj|Leena Shah|Varun Pillai|Ria George|Amit Bansal|Tanya Kaur|Om Prakash'.split('|')
 const processes=['Customer Support','Abandoned Cart','NDR','Retention'].map((name,id)=>({id,name}))
 const pods=['Atlas','Orbit','Nova','Pulse','Zenith'].map((name,id)=>({id,name,lead:id*4}))
 const brands='Bloom & Co|Urban Nest|Bare Roots|Cloud Nine|Fable|Salt Studio|Kora|Daily Grind|Modo|Earthkind|Thread Lab|Veda|Luna Home|Oak & Ivy|June Skin|Freshly|Mellow|Good Ritual|Casa|Sole Street|Peak Fit|Glow Theory|Wildcrafts|Nutri Box|Go Active'.split('|').map((name,id)=>{
 const multi=id>=20
 return {id,name,rules:[0,1+id%3].map((p,j)=>({p,cal:multi&&!j?id%2:2,min:1,high:multi&&!j&&id===20?1:-1,need:2}))}
 })
 const staff=names.map((name,id)=>{
 const b=id<20?id:20+Math.floor((id-20)/3),k=(id-20)%3
 const jobs=b>=25?[]:brands[b].rules.filter((r,i)=>id<20||k===2||i===k).map(r=>({b,p:r.p}))
 if(id===34)jobs.push({b:23,p:0})
 return {id,name,pod:id<20?Math.floor(id/4):(b-20)%5,off:id<20||id>=35?0:[2,0,4][k],pref:id===22?6:-1,jobs,skills:id>=35?[0,1,2,3]:[]}
 })
 return {staff,brands,pods,processes,holidays:{'2026-12-25':'Christmas','2027-01-01':'New Year'},events:{'2026-12-08':{0:'PL'},'2026-12-17':{2:'CO'},'2026-12-11':{6:'PL'},'2026-12-03':{21:'PL'},'2026-12-19':{25:'CO'},'2026-12-22':{30:'PL'}},pins:{},months:{'2026-12':'Draft'}}
}
function schedule(db,date){
 const day=weekday(date), holiday=db.holidays[date], issues=[], rows={}, slots=[]
 for(const b of db.brands)for(const r of b.rules){
 const need=(r.cal>0&&holiday||r.cal===2&&day===0)?0:r.high===day?r.need:r.min
 slots.push({b:b.id,p:r.p,need,ids:[]})
 }
 const pins=db.pins[date]||{}, events=db.events[date]||{}
 const covers=(e,s)=>e.jobs.some(j=>j.b===s.b&&j.p===s.p)||e.skills.includes(s.p)
 const assign=(e,b)=>{
 rows[e.id]={code:'W',b}
 for(const s of slots)if(s.need&&s.b===b&&covers(e,s))s.ids.push(e.id)
 if(e.pref===day)issues.push({type:'Preference',id:e.id,b,why:e.name+' works on a preferred day off.'})
 }
 const available=[]
 for(const e of db.staff){
 const pin=pins[e.id], code=events[e.id]||(e.off===day?'OFF':null)
 rows[e.id]={code:code||'OFF'}
 if(code||pin==='OFF'){
 if(typeof pin==='number')issues.push({type:'Clash',id:e.id,b:pin,why:e.name+' has a manual assignment during '+code+'.'})
 }else if(typeof pin==='number'){
 if(slots.some(s=>s.b===pin&&s.need&&covers(e,s)))assign(e,pin)
 else issues.push({type:'Clash',id:e.id,b:pin,why:e.name+' has no eligible open process for this assignment.'})
 }else{
 const options=[...new Set(e.jobs.filter(j=>slots.some(s=>s.need&&s.b===j.b&&s.p===j.p)).map(j=>j.b))]
 if(!options.length)rows[e.id].code=holiday?'PH':e.jobs.length?'OFF':'R'
 else if(options.length===1&&e.pref!==day)assign(e,options[0])
 else available.push({e,options})
 }
 }
 // Enumerate flexible choices per connected group. Minimize deficits before soft costs.
 while(available.length){
 const group=[available.pop()],brands=new Set(group[0].options)
 for(let i=0;i<group.length;i++)for(let j=available.length-1;j>=0;j--){
 const a=available[j]
 if(a.options.some(b=>brands.has(b))){group.push(...available.splice(j,1));a.options.forEach(b=>brands.add(b))}
 }
 const targets=slots.filter(s=>brands.has(s.b)&&s.need)
 let best=Infinity,plan=[],budget=30000
 function search(i,choices,cost){
 if(--budget<0)return
 if(i===group.length){
 const score=targets.reduce((n,s)=>n+Math.max(0,s.need-s.ids.length),0)*(group.length+1)+cost
 if(score<best){best=score;plan=choices}
 return
 }
 const {e,options}=group[i]
 for(const b of e.pref===day?[null,...options]:options){
 const hit=targets.filter(s=>s.b===b&&covers(e,s))
 hit.forEach(s=>s.ids.push(e.id))
 search(i+1,[...choices,b],cost+Number(e.pref===day&&b!==null))
 hit.forEach(s=>s.ids.pop())
 if(best===0||budget<0)break
 }
 }
 search(0,[],0)
 plan.forEach((b,i)=>{if(b!==null)assign(group[i].e,b)})
 }
 for(const s of slots)if(s.ids.length<s.need){
 const owners=db.staff.filter(e=>e.jobs.some(j=>j.b===s.b&&j.p===s.p)&&!s.ids.includes(e.id))
 issues.push({type:'Gap',...s,affected:owners.map(e=>e.id),why:owners.map(e=>e.name+' · '+(rows[e.id].code==='W'?'working elsewhere':rows[e.id].code)).join(', ')||'No further primary staff assigned.'})
 }
 return {date,rows,slots,issues,holiday}
}
// Compare persisted and proposed assignments. Leave approval may retain a
// previous work pin for review, but cannot create or move one.
function validAbsenceChange(previous,next,cancellation){
 const datesToCheck=new Set([...Object.keys(previous.events),...Object.keys(next.events)])
 for(const date of datesToCheck){
  const before=previous.events[date]||{},after=next.events[date]||{}
  for(const id of new Set([...Object.keys(before),...Object.keys(after)])){
   const oldPin=previous.pins[date]?.[id],newPin=next.pins[date]?.[id]
   if(typeof newPin==='number'&&oldPin!==newPin)return false
   if(before[id]!==undefined&&before[id]!==after[id]){
    if(after[id]!==undefined||cancellation?.date!==date||String(cancellation.id)!==id||cancellation.code!==before[id])return false
   }
  }
 }
 return true
}
if(typeof module!=='undefined')module.exports={sample,schedule,dates,validAbsenceChange}
