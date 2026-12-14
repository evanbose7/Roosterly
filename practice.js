// Each scenario runs on an independent sample. Never pass the saved workspace here.
function reserves(state,day,process){
 return state.staff.filter(e=>day.rows[e.id].code==='R'&&e.skills.includes(process)&&e.pref!==weekday(day.date))
}
const lessons=[
 ['No coverage',10,[0],'Aarav is the only primary employee at Bloom & Co. He handles two processes.','Give Aarav planned leave','One absence leaves both processes uncovered. A trained reserve can cover both at this brand.','Assign Amit to Bloom & Co'],
 ['Insufficient staffing',7,[20],'Peak Fit requires two support agents on Mondays. Zoya and Sana normally cover support.','Mark Zoya unavailable','Sana still covers support, but one agent cannot meet the Monday minimum of two. Retention is still covered.','Assign Amit to Peak Fit'],
 ['Double booking',10,[0,1],'Priya is away. Aarav is trained for both brands and assigned to Bloom & Co. Amit is covering Urban Nest.','Replace Amit with Aarav','Aarav moves to Urban Nest. The scheduler prevents double booking by replacing his old assignment. Bloom & Co now has two gaps.','Assign Amit to Bloom & Co'],
 ['Leave conflict',10,[0],'Amit has a manual assignment at Bloom & Co. Aarav is already covering both processes.','Approve leave for Amit','The assignment conflicts with approved leave. Amit stays off. Even with enough coverage, the conflicting assignment must be cleared.','Remove the assignment'],
 ['Weekly-off conflict',10,[20],'Thursday is Sana’s mandatory weekly off. Peak Fit has other staff available.','Assign Sana to Peak Fit','The scheduler keeps Sana off and flags the invalid assignment. Zoya and Dhruv maintain coverage.','Remove the assignment'],
 ['Preference warning',10,[0],'Aarav is the only primary employee at Bloom & Co. Thursday is normally a working day.','Set Thursday as preferred off','Required coverage takes priority. Aarav works and receives a warning. You can accept it or add a reserve so he can rest.','Assign Amit to honor preference'],
 ['No qualified backup',10,[0],'Amit is unavailable, Tanya has a comp-off and Om is on leave. Aarav is still working.','Mark Aarav unavailable','Both processes need coverage. No qualified reserve is free. The manager must arrange additional staffing. The next step simulates bringing in a trained relief worker.','Add and assign relief worker']
]
function scenario(n,step){
 const state=sample(),date='2026-12-'+pad(lessons[n][1])
 state.events={[date]:{}}
 const events=state.events[date],pins=state.pins[date]={}
 if(n===2){
  events[1]='NA'
  state.staff[0].jobs.push(...state.staff[1].jobs)
  pins[0]=0;pins[35]=1
 }
 if(n===3)pins[35]=0
 if(n===6)Object.assign(events,{35:'NA',36:'CO',37:'PL'})
 if(step){
  switch(n){
   case 0:events[0]='PL';break
   case 1:events[20]='NA';break
   case 2:delete pins[35];pins[0]=1;break
   case 3:events[35]='PL';break
   case 4:pins[22]=20;break
   case 5:state.staff[0].pref=4;break
   case 6:events[0]='NA';break
  }
 }
 if(step===2){
  if(n===3)delete pins[35]
  else if(n===4)delete pins[22]
  else if(n===6){
   state.staff.push({...state.staff[35],id:38,name:'Ritu Das'})
   pins[38]=0
  }else pins[35]=n===1?20:0
 }
 return {state,day:schedule(state,date)}
}
let lessonIndex=0,phase=0
function practice(n=0,s=0){
 lessonIndex=n;phase=s;go('Practice')
}
function practiceView(){
 const n=lessonIndex,s=phase,[heading,num,brands,setup,trigger,reason,fix]=lessons[n]
 const {state,day}=scenario(n,s),before=scenario(n,0).day
 const blockers=day.issues.filter(i=>i.type!=='Preference').length
 const warnings=day.issues.length-blockers
 const personName=id=>esc(state.staff[id].name)
 const coverage=slot=>slot.ids.length+' / '+slot.need
 const rows=day.slots.flatMap((slot,k)=>brands.includes(slot.b)&&slot.need?[[esc(state.brands[slot.b].name)+'<br><small>'+esc(state.processes[slot.p].name)+'</small>',coverage(before.slots[k]),'<b class="'+(slot.ids.length<slot.need?'red':'')+'">'+coverage(slot)+'</b>',slot.ids.map(personName).join(', ')||'Nobody']]:[])
 const relevant=[[0,35],[20,22,35],[0,1,35],[35],[22],[0,35],[0,35,36,37,38]][n]
 const statuses=relevant.filter(id=>day.rows[id]).map(id=>{
  const r=day.rows[id]
  return '<span>'+personName(id)+' · <b>'+(r.code==='W'?esc(state.brands[r.b].name):codes[r.code])+'</b></span>'
 }).join('')
 const gap=day.issues.find(i=>i.type==='Gap')
 const candidates=gap?reserves(state,day,gap.p).map(e=>esc(e.name)).join(', '):''
 main.innerHTML=title('Test conflicts','Practice on one sample day. Your saved roster stays unchanged.',btn('Exit practice',"go('Roster')"))+
 '<div class="lab"><div class="panel cases">'+lessons.map(([h],i)=>btn((i+1)+'. '+h,'practice('+i+')',i===n?'chosen':'plain')).join('')+
 '</div><section class="panel stack experiment"><div class="row spread"><small>CASE '+(n+1)+' OF 7 · '+days[weekday(day.date)]+' '+num+' Dec 2026</small><span class="draft '+(blockers?'error':warnings?'':'published')+'">'+['Starting roster','After change','After fix'][s]+'</span></div>'+
 '<div><h2>'+heading+'</h2><p>'+(s===0?setup:s===1?reason:'Applied fix — '+fix+'. Check the staffing and validation results below.')+'</p></div>'+
 '<div class="row">'+btn(s===0?trigger:s===1?fix:n===6?'Finish practice':'Next case →',s<2?'practice('+n+','+(s+1)+')':n===6?"go('Roster')":'practice('+(n+1)+')','primary')+btn('Reset case','practice('+n+')')+'</div>'+
 '<div class="'+(blockers||warnings?'notice':'box')+'" aria-live="polite"><b>'+blockers+' blocking · '+warnings+' warnings</b> &nbsp; '+(blockers?'Would block publication':warnings?'Publication allowed with warning':'Day passes validation')+
 day.issues.filter(i=>i.type!=='Gap').map(i=>'<div>'+esc(i.why)+'</div>').join('')+
 (gap?'<div>Available backups for '+esc(state.processes[gap.p].name)+' · '+(candidates||'No free qualified reserve')+'</div>':'')+'</div>'+
 '<div><h3>Staff assigned / required</h3>'+table(['Brand and process','Before','Now','Working now'],rows)+'</div><div class="row box people">'+statuses+'</div></section></div>'
}
if(typeof module!=='undefined')module.exports={lessons,scenario,reserves}
