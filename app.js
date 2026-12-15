const $=s=>document.querySelector(s),dlg=$('dialog'),main=$('main')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const paths={
Roster:'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 14h1 M13 14h3 M8 17h1',
Team:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4q6 3 0 7 M18 15q4 1 4 6',
Brands:'M4 21V3h11v18M15 9h5v12M2 21h20M8 7h3M8 11h3M8 15h3',
'Time off':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
Conflicts:'M10 4Q12 1 14 4L22 19Q23 21 20 21H4Q1 21 2 19Z M12 9v5M12 17v.1',
down:'M4 15v5h16v-5M12 3v12M7 10l5 5 5-5',next:'M9 6l6 6-6 6',prev:'M15 6l-6 6 6 6',spark:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4M19 2v6M16 5h6',check:'M12 2l9 4v6q-1 7-9 10Q4 19 3 12V6z M8 12l3 3 5-6',close:'M6 6l12 12M6 18L18 6',plus:'M12 5v14M5 12h14'}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const btn=(label,action,cls='',title='')=>`<button type="button" class="${cls}" onclick="${action}" title="${esc(title)}">${label}</button>`
const opts=(arr,val)=>arr.map(([v,n])=>`<option value="${esc(v)}" ${String(val)===String(v)?'selected':''}>${esc(n)}</option>`).join('')
const select=(key,a,v,change='')=>`<select aria-label="${key}" name="${key}" onchange="${change}">${opts(a,v)}</select>`
const pairs=a=>a.map(x=>[x.id,x.name]),enumPairs=a=>a.map((x,i)=>[i,x])
const get=(t,id)=>db[t].find(e=>e.id==id),nameOf=(t,id)=>esc(get(t,id)?.name||'Unassigned')
const uniq=a=>[...new Set(a)],monthName=m=>new Date(m+'-01T12:00').toLocaleString('en-US',{month:'long',year:'numeric'})
const codes={W:'Working',OFF:'Weekly off',PL:'Planned leave',CO:'Comp-off',PH:'Public holiday',NA:'Unavailable',R:'Reserve'}
let db,version,shared=false,month='2026-12',page='Roster',tab='',filters={},collapsed={},plan,issues,hard,statusNow,timer
function toast(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',3600)}
async function init(){
 if(location.protocol.startsWith('http')){
 try{let r=await fetch('/api/state',{cache:'no-store'});if(r.status>=500)throw Error();if(r.ok&&r.headers.get('content-type')?.includes('application/json')){let data=await r.json();version=data.version;db=data.db;shared=true}}catch{main.innerHTML='<p>Cannot load the shared workspace. Check the server and reload.</p>';return}
 }
 if(!shared)try{db=JSON.parse(localStorage.getItem('rosterly-v1')||'null')}catch{toast('Storage unavailable · session only')}
 db??=sample();render()
}
async function save(msg='Changes saved',invalidate=true,cancellation){
 if(invalidate)for(let k in db.months)if(invalidate===true||invalidate.includes(k))db.months[k]='Draft'
 dlg.close()
 try{
 if(shared){let r=await fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({db,version,cancellation})});if(!r.ok)throw Error();version++}
 else try{localStorage.setItem('rosterly-v1',JSON.stringify(db))}catch{msg='Storage unavailable · session only'}
 render();toast(msg)
 }catch{alert('Save failed or another manager updated the roster. Reloading the last saved version.');location.reload()}
}
function go(p,t=''){
 if(page==='Practice'&&p!=='Practice'&&location.hash==='#practice')history.replaceState(null,'',location.pathname+location.search)
 page=p;tab=t;filters={};collapsed={};dlg.close();render()}
function render(){
 plan=dates(month).map(d=>schedule(db,d))
 issues=plan.flatMap(d=>d.issues.map(i=>({...i,date:d.date})))
 hard=issues.filter(i=>i.type!=='Preference')
 statusNow=db.months[month]||'Preview'
 $('header').innerHTML=`<div class="row logo"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#08765f"/><path fill="white" d="M7 8h18v4H7zm0 6h13v4H7zm0 6h8v4H7z"/><path fill="#94efd2" d="M22 16h4v8h-4z"/></svg>Rosterly</div><nav>`+['Roster','Team','Brands','Time off','Conflicts'].map(p=>btn(icon(p)+p+(p==='Conflicts'&&issues.length?' <span class="badge">'+issues.length+'</span>':''),`go('${p}')`,page===p?'active':'')).join('')+`</nav><div class="row user"><span class="avatar">EB</span><div><b>Evan Bose</b><br><small>Operations Manager</small></div></div>`
 if(page==='Practice')practiceView()
 else if(page==='Roster')roster()
 else if(page==='Conflicts')conflicts()
 else directory()
}
function title(h,sub,actions){return `<div class="title"><div><h1>${h}</h1><p>${sub}</p></div><div class="row">${actions}</div></div>`}
function shift(n){let d=new Date(month+'-01T12:00');d.setMonth(d.getMonth()+n);month=d.getFullYear()+'-'+pad(d.getMonth()+1);render()}
function picker(){return btn(icon('prev'),'shift(-1)','square','Previous month')+btn(monthName(month),'chooseMonth()','month','Select month')+btn(icon('next'),'shift(1)','square','Next month')}
function chooseMonth(){modal('Select month',field('Month',`<input name="m" type="month" min="1900-01" max="9999-12" required value="${month}">`),f=>{month=f.get('m');dlg.close();render()},'View roster')}
function roster(){
 const slots=plan.flatMap(d=>d.slots),total=slots.reduce((v,s)=>v+s.need,0),missing=slots.reduce((v,s)=>v+Math.max(0,s.need-s.ids.length),0)
 const leave=plan.flatMap(d=>Object.values(d.rows)).filter(r=>['PL','CO'].includes(r.code)).length
 main.innerHTML=title(`Monthly roster <span style="vertical-align:middle" class="draft ${statusNow==='Published'?'published':''}">${statusNow}</span>`,'Plan schedules and monitor coverage across your teams.',btn('Test conflicts','practice()')+btn(icon('down')+' Export CSV','exportCSV()')+btn(icon('spark')+' Generate roster','generate()','primary'))+
 '<div class="stats">'+[['Team','Total employees',db.staff.length,'','Team'],['check','Staffing coverage',total?+(100*(1-missing/total)).toFixed(2)+'%':'—','CO','coverage'],['Time off','Leave & comp-off days',leave,'PL','Time off'],['Conflicts','Open conflicts',hard.length,'error','Conflicts']].map(([i,l,v,c,t])=>btn(`<span class="tile ${c}">${icon(i)}</span><div><small>${l}</small><strong>${v}</strong></div>`+icon('next'),t==='coverage'?"coverage()":`go('${t}')`,'stat')).join('')+'</div>'+
 `<section class="panel"><div class="tools">${picker()}<div class="spacer"></div>`+
 [['pods','All pods'],['brands','All brands'],['processes','All processes']].map(([k,n])=>select(k,[['',n],...pairs(db[k])],filters[k],`filters.${k}=this.value;grid()`)).join('')+`<input type="search" placeholder="Search employee" aria-label="Search employee" value="${esc(filters.q)}" oninput="filters.q=this.value;grid()"></div><div class="legend">`+Object.entries(codes).map(([c,n])=>`<span><i class="cell ${c}">${c}</i>${n}</span>`).join('')+`<span><i class="cell gap error"></i>Coverage gap</span></div><div id="grid" class="scroll"></div><div class="row spread footer"><small id="count"></small><div class="row">${btn('Review conflicts','go(\'Conflicts\')')}${btn(statusNow==='Published'?'Reopen draft':'Publish roster','publish()','primary')}</div></div></section>`
 grid()
}
const hue=id=>['','PL','CO','PH','error','R'][id%6]
const avatar=e=>`<span class="avatar ${hue(e.id)}">${esc(e.name.split(' ').map(x=>x[0]).slice(0,2).join(''))}</span>`
const person=(e,sub)=>btn(avatar(e)+`<span>${esc(e.name)}<small>${sub}</small></span>`,`edit('staff',${e.id})`,'plain person')
const match=(k,v)=>!filters[k]||+filters[k]===v
function grid(){
 const target=s=>match('brands',s.b)&&match('processes',s.p)
 let body='',count=0
 const focus=filters.brands||filters.processes
 if(focus)for(const b of db.brands)for(const r of b.rules)if(target({b:b.id,p:r.p})){
 body+=`<tr><td class="first"><b>${esc(b.name)}</b><br><small>${nameOf('processes',r.p)} · all pods</small></td>`+plan.map(d=>{
 const s=d.slots.find(s=>s.b===b.id&&s.p===r.p)
 return '<td>'+btn(s.need?s.ids.length+'/'+s.need:'–',`detail('${d.date}',${b.id})`,'cell '+(!s.need?'closed':s.ids.length<s.need?'error':''),'Actual / required')+'</td>'
 }).join('')+'</tr>'
 }
 for(const pod of db.pods){
 const team=db.staff.filter(e=>e.pod===pod.id&&match('pods',e.pod)&&e.name.toLowerCase().includes((filters.q||'').toLowerCase())&&(!focus||e.jobs.some(target)||plan.some(d=>d.slots.some(s=>target(s)&&s.ids.includes(e.id)))))
 if(!team.length)continue
 count+=team.length
 body+=`<tr><td class="group" colspan="${plan.length+1}">`+btn((collapsed[pod.id]?'▸':'▾')+' '+esc(pod.name)+' Pod <small> · '+team.length+' employees &nbsp; | &nbsp; Lead '+nameOf('staff',pod.lead)+'</small>',`collapsed[${pod.id}]=!collapsed[${pod.id}];grid()`,'plain')+'</td></tr>'
 if(collapsed[pod.id])continue
 for(const e of team){
 const bs=uniq(e.jobs.map(j=>j.b))
 body+='<tr><td class="first">'+person(e,bs.length?nameOf('brands',bs[0])+(bs.length>1?' +'+(bs.length-1):''):'Reserve')+'</td>'+plan.map(d=>{
 const r=d.rows[e.id],gap=d.issues.some(i=>i.affected?.includes(e.id)&&target(i)),code=focus&&r.code==='W'&&!d.slots.some(s=>target(s)&&s.ids.includes(e.id))?'–':r.code
 return `<td class="${dayClass(d)}">`+btn(code,`dayEdit(${e.id},'${d.date}')`,'cell '+(code==='–'?'closed':code)+(gap?' gap':''),e.name+' · '+d.date+' · '+codes[r.code]+' '+(get('brands',r.b)?.name||''))+'</td>'
 }).join('')+'</tr>'
 }
 }
 $('#grid').innerHTML=`<table class="grid"><thead><tr><th class="first">Employee</th>`+plan.map(d=>`<th class="${dayClass(d)}" title="${esc(d.holiday)}"><small>${days[weekday(d.date)]}</small>${d.date.slice(-2)}</th>`).join('')+'</tr></thead><tbody>'+body+'</tbody></table>'+(!count?'<div class="empty">No matching employees</div>':'')
 $('#count').textContent=count+' employees · Select a day to edit'+(focus?' · – means closed or working elsewhere':'')
}
function dayClass(d){return d.holiday?'holiday':weekday(d.date)===0?'sun':''}

function field(label,html){return '<label>'+label+html+'</label>'}
function modal(h,body,submit,label='Save changes',extra=''){
 dlg.innerHTML=`<form><div class="row spread"><h2>${h}</h2>${btn(icon('close'),'dlg.close()','plain','Close')}</div>${body}<div class="row">${extra}<div class="spacer"></div>${btn(submit?'Cancel':'Done','dlg.close()')}${submit?'<button class="primary">'+label+'</button>':''}</div></form>`
 $('form').onsubmit=e=>{e.preventDefault();if(submit)submit(new FormData(e.target))}
 dlg.showModal()
}
function generate(){
 modal('Generate roster',field('Planning month',`<input name="m" type="month" value="${month}" min="1900-01" max="9999-12" required>`)+`<div class="box">${db.staff.length} employees · ${db.brands.length} brands · ${db.pods.length} pods<p>Build a draft using current rules, approved leave and manual assignments. Existing published schedules for this month will return to draft.</p></div>`,f=>{
 month=f.get('m');filters={};db.months[month]='Draft';save('Draft generated',false)
 modal(monthName(month)+' draft',`<div class="box">${plan.length} days scheduled for ${db.staff.length} employees.<p>${hard.length} blocking conflicts · ${issues.length-hard.length} preference warnings</p></div>`,null,'',btn('Review conflicts',"go('Conflicts')",'primary'))
 },'Generate draft')
}
function publish(){
 if(statusNow==='Preview')return generate()
 if(statusNow==='Published'){db.months[month]='Draft';return save('Draft reopened',false)}
 if(hard.length){go('Conflicts');return toast('Resolve blocking conflicts before publishing')}
 modal('Publish '+monthName(month)+'?',`<p>All minimums met. ${issues.length} preference warnings. Publishing marks the current plan as approved in this workspace. Changes reopen it for review.</p>`,()=>{db.months[month]='Published';save('Roster published',false)},'Publish')
}
function coverage(){
 modal('Staffing coverage',`<p>Filled required positions divided by required positions across all process days. Extra staff cannot offset a shortage elsewhere.</p>`+db.brands.map(b=>{
 const ss=plan.flatMap(d=>d.slots.filter(s=>s.b===b.id)),need=ss.reduce((n,s)=>n+s.need,0),gap=ss.reduce((n,s)=>n+Math.max(0,s.need-s.ids.length),0)
 return btn(esc(b.name)+' · '+(need-gap)+' / '+need,`filterBrand(${b.id})`,gap?'red':'')
 }).join(''))
}
function filterBrand(b){dlg.close();filters={brands:String(b)};collapsed={};render()}
function table(headers,rows){return '<div class="panel list"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(!rows.length?'<div class="empty">No records for this view.</div>':'')+'</div>'}
function conflicts(){
 main.innerHTML=title('Conflicts',hard.length+' blocking conflicts · '+(issues.length-hard.length)+' preference warnings',btn('Test conflicts','practice()','primary')+picker())+
 (issues.length?table(['Date','Issue','Brand / Process','Coverage','Cause',''],issues.map(i=>[i.date,`<span class="draft ${i.type==='Preference'?'':'error'}">${i.type}</span>`,nameOf('brands',i.b)+'<br><small>'+(i.p==null?'':nameOf('processes',i.p))+'</small>',i.ids?i.ids.length+' of '+i.need:'—',esc(i.why),i.type==='Gap'?btn('Find backup',`detail('${i.date}',${i.b},${i.p})`):btn('Edit day',`dayEdit(${i.id},'${i.date}')`)])):'<div class="panel list empty">All requirements met for '+monthName(month)+'.</div>')+`<div class="row footer">${btn('Back to roster',"go('Roster')")}</div>`
}
function detail(date,b,p){
 const d=schedule(db,date),ss=d.slots.filter(s=>s.b===b),gap=ss.find(s=>s.need>s.ids.length&&(p==null||s.p===p))
 const backups=gap?reserves(db,d,gap.p):[]
 modal(nameOf('brands',b),`<b>${date} · ${esc(d.holiday||days[weekday(date)])}</b>`+ss.map(s=>`<div class="${s.need>s.ids.length?'notice':'box'}">${nameOf('processes',s.p)} · ${s.need?s.ids.length+' / '+s.need:'Closed'}<br>${s.ids.map(id=>nameOf('staff',id)).join(', ')}</div>`).join('')+(gap?'<h3>Available backups for '+nameOf('processes',gap.p)+'</h3><p>One reserve can cover all qualified processes at this brand for the day.</p>'+(backups.length?backups.map(e=>btn('Assign '+esc(e.name),`pin(${e.id},'${date}',${b})`)).join(''):'<p>No free qualified reserve. Review assignments or add capacity.</p>'):''),null,'',btn('Edit brand',`edit('brands',${b})`))
}
function put(map,date,id,value){
 map[date]??={}
 if(value==null)delete map[date][id];else map[date][id]=value
}
function pin(id,date,b){
 if(db.events[date]?.[id])return alert('Cancel the absence before assigning work.')
 put(db.pins,date,id,b);save('Backup assigned · coverage recalculated',[month])}
function reviewAbsence(id,date){
 const code=db.events[date][id],b=db.pins[date]?.[id]
 const clash=typeof b==='number'
 const label=code==='PL'?'Cancel leave':code==='CO'?'Cancel comp-off':'Remove unavailability'
 const info='<div class="box">'+nameOf('staff',id)+' · '+date+'<br><b>'+codes[code]+'</b></div>'
 const message=clash?'<div class="notice">The earlier assignment to '+nameOf('brands',b)+' conflicts with this absence. Remove the assignment to keep the absence and clear the conflict.</div>':''
 modal('Work assignment locked',info+message+'<p>To assign work, first cancel this absence. To change the date or type, cancel it and add a new entry.</p>',
 null,'', (clash?btn('Remove assignment','clearWork()','primary'):'')+btn(label,'confirmAbsence()','red'))
 window.clearWork=()=>{
  put(db.pins,date,id,null)
  save('Assignment removed · absence kept',[date.slice(0,7)])
 }
 window.confirmAbsence=()=>{
  const preview=structuredClone(db)
  put(preview.events,date,id,null)
  const r=schedule(preview,date).rows[id]
  const result=r.code==='W'?'Will work at '+nameOf('brands',r.b):codes[r.code]
  modal(label+'?',info+'<div class="notice">After cancellation · '+result+'</div><p>The schedule will be recalculated immediately. Any existing manual assignment will be checked again.</p>',()=>{
   put(db.events,date,id,null)
   save('Absence cancelled · roster updated',[date.slice(0,7)],{id,date,code})
  },'Confirm cancellation')
 }
}
function dayEdit(id,date){
 if(db.events[date]?.[id])return reviewAbsence(id,date)
 const e=get('staff',id),d=schedule(db,date),r=d.rows[id]
 const options=db.brands.filter(b=>b.rules.some(s=>e.skills.includes(s.p)||e.jobs.some(j=>j.b===b.id&&j.p===s.p)))
 const current=db.events[date]?.[id]??db.pins[date]?.[id]??''
 if(typeof current==='number'&&!options.some(b=>b.id===current))options.push({id:current,name:'Ineligible assignment'})
 modal(esc(e.name),`<div class="box">${date} · ${esc(d.holiday||days[weekday(date)])}<br><b>${codes[r.code]} ${r.b!=null?' · '+nameOf('brands',r.b):''}</b></div>`+
 field('Schedule override',select('choice',[['','Automatic'],['OFF','Additional day off'],['PL','Planned leave'],['CO','Comp-off'],['NA','Unavailable'],...options.map(b=>[b.id,'Work · '+b.name])],current,'impact()'))+'<div id="impact"></div>',f=>{
 const choice=f.get('choice')
 applyDay(db,id,date,choice);save('Day updated · coverage recalculated',[month])
 })
 function preview(){
 let copy=structuredClone(db);applyDay(copy,id,date,$('[name=choice]').value)
 let next=schedule(copy,date)
 $('#impact').innerHTML='<b>Day after edit · '+codes[next.rows[id].code]+'</b>'+next.issues.map(i=>`<p class="notice">${nameOf('brands',i.b)} · ${i.p!=null?nameOf('processes',i.p)+' · ':''}${esc(i.why)}</p>`).join('')+(!next.issues.length?'<p>All requirements met.</p>':'')
 }
 window.impact=preview;preview()
}
function applyDay(state,id,date,v){
 if(state.events[date]?.[id])throw new Error('Cancel the absence before assigning work.')
 if(['PL','CO','NA'].includes(v)){
  put(state.events,date,id,v)
  return
 }
 put(state.pins,date,id,v==='OFF'?v:v!==''&&Number.isInteger(+v)?+v:null)
}
function exportCSV(){
 const lines=[['Date','Employee','Pod','Status','Brand','Processes','Roster','Holiday']]
 for(const d of plan)for(const e of db.staff){const r=d.rows[e.id];lines.push([d.date,e.name,get('pods',e.pod).name,codes[r.code],get('brands',r.b)?.name,d.slots.filter(s=>s.ids.includes(e.id)).map(s=>get('processes',s.p).name).join(' / '),statusNow,d.holiday])}
 lines.push([],['Date','Brand','Process','Required','Assigned','Shortfall'])
 for(const d of plan)for(const s of d.slots)lines.push([d.date,get('brands',s.b).name,get('processes',s.p).name,s.need,s.ids.length,Math.max(0,s.need-s.ids.length)])
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}));a.download='Rosterly-'+month+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

const labels={staff:'Employee',pods:'Pod',brands:'Brand',processes:'Process',events:'Time off',holidays:'Holiday'}
function directory(){
 const keys=page==='Team'?['staff','pods']:page==='Brands'?['brands','processes']:['events','holidays']
 const k=tab||keys[0],time=page==='Time off'
 main.innerHTML=title(page,time?'Approved absences and company holidays.':'Manage '+(page==='Team'?'employees, assignments and pod leads.':'operating calendars and staffing requirements.'),(time?picker():'')+btn(icon('plus')+' Add '+labels[k].toLowerCase(),time?`absence('${k}')`:`edit('${k}')`,'primary'))+
 '<div class="tabs row">'+keys.map((t,i)=>btn((time?['Absences','Public holidays']:page==='Team'?['Employees','Pods']:['Brands','Processes'])[i],`go('${page}','${t}')`,t===k?'active':'')).join('')+'</div>'
 const action=id=>btn('Edit',`edit('${k}',${id})`)
 if(k==='staff')main.innerHTML+=table(['Employee','Pod','Brand · Process','Weekly off','Preferred off',''],db.staff.map(e=>[person(e,''),nameOf('pods',e.pod),e.jobs.map(j=>nameOf('brands',j.b)+' · '+nameOf('processes',j.p)).join('<br>')||'Reserve',days[e.off],days[e.pref]||'—',action(e.id)]))
 if(k==='pods')main.innerHTML+=table(['Pod','Lead','Employees',''],db.pods.map(p=>[esc(p.name),nameOf('staff',p.lead),db.staff.filter(e=>e.pod===p.id).length,action(p.id)]))
 if(k==='brands')main.innerHTML+=table(['Brand','Process','Operating days','Minimum','Primary staff',''],db.brands.flatMap(b=>b.rules.map((r,i)=>[i?'':esc(b.name),nameOf('processes',r.p),calendars[r.cal],r.min+(r.high>=0?' · '+days[r.high]+' '+r.need:''),db.staff.filter(e=>e.jobs.some(j=>j.b===b.id&&j.p===r.p)).map(e=>esc(e.name)).join(', ')||'<span class="red">No staff</span>',action(b.id)])))
 if(k==='processes')main.innerHTML+=table(['Process','Brands',''],db.processes.map(p=>[esc(p.name),db.brands.filter(b=>b.rules.some(r=>r.p===p.id)).length,action(p.id)]))
 if(time)main.innerHTML+=table(['Date','Details',''],plan.flatMap(d=>(k==='events'?Object.entries(db.events[d.date]||{}).map(([id,v])=>[id,nameOf('staff',id)+' · '+codes[v]]):d.holiday?[[-1,esc(d.holiday)]]:[]).map(([id,n])=>[d.date,n,btn('Edit',`absence('${k}','${d.date}',${id})`)])))
}
function absence(k,date,id){
 if(k==='events'&&date)return reviewAbsence(id,date)
 const holiday=k==='holidays',start=date||month+'-01'
 function clear(){if(holiday)delete db.holidays[date];else put(db.events,date,id,null)}
 modal((date?'Edit ':'Add ')+labels[k].toLowerCase(),field('Date',`<input type="date" name="date" required value="${start}">`)+(holiday?field('Holiday name',input(db.holidays[start]||'')):field('Employee',select('staff',pairs(db.staff),id))+field('Type',select('type',['PL','CO','NA'].map(x=>[x,codes[x]]),db.events[start]?.[id])))+'<p>Existing work assignments that conflict with an absence will be flagged.</p>',f=>{
 const d=f.get('date')
 if(!holiday&&db.events[d]?.[f.get('staff')])return alert('An absence already exists. Cancel it in Time off before replacing it.')
 if(date)clear()
 if(holiday)db.holidays[d]=f.get('name').trim();else put(db.events,d,f.get('staff'),f.get('type'))
 month=d.slice(0,7);save('Calendar updated',[month,date?.slice(0,7)])
 },'Save changes',date?btn('Remove','removeEntry()','red'):'')
 window.removeEntry=()=>{clear();save('Entry removed',[month])}
}
const input=v=>`<input name="name" required pattern=".*\\S.*" maxlength="50" value="${esc(v)}">`
const dayOptions=[[-1,'None'],...enumPairs(days)]
const checks=(k,arr,selected)=>'<div class="checks">'+arr.map(([v,n])=>`<label><input type="checkbox" name="${k}" value="${v}" ${selected.includes(v)?'checked':''}>${esc(n)}</label>`).join('')+'</div>'
function ruleRow(r={cal:2,min:1,high:-1,need:1}){
 return `<div class="box stack rule"><div class="row">${field('Process',select('p',pairs(db.processes),r.p))}${btn(icon('close'),'this.closest(\'.rule\').remove()','plain red','Remove process')}</div>${field('Operating days',select('cal',enumPairs(calendars),r.cal))}<div class="row">${field('Minimum',num('min',r.min))}${field('Override day',select('high',dayOptions,r.high))}${field('Day minimum',num('need',r.need))}</div></div>`
}
const num=(k,v)=>`<input required type="number" min="1" max="999" name="${k}" value="${v}">`
function edit(k,id){
 const old=get(k,id),e=old||{id:Math.max(-1,...db[k].map(x=>x.id))+1,name:'',off:0,pref:-1,jobs:[],skills:[],rules:[undefined]}
 let body=field(labels[k]+' name',input(e.name))
 if(k==='staff')body+=field('Pod',select('pod',pairs(db.pods),e.pod))+'<div class="row">'+field('Weekly off',select('off',enumPairs(days),e.off))+field('Preferred off',select('pref',dayOptions,e.pref))+'</div><h3>Primary assignments</h3><p>One brand per day. Select all processes this employee can handle together.</p><div class="box" style="max-height:210px;overflow:auto">'+db.brands.map(b=>'<b>'+esc(b.name)+'</b>'+checks('jobs',b.rules.map(r=>[b.id+'-'+r.p,get('processes',r.p).name]),e.jobs.map(j=>j.b+'-'+j.p))+'<hr style="border:0;border-bottom:1px solid #dde6e5">').join('')+'</div><h3>Backup qualifications</h3>'+checks('skills',pairs(db.processes),e.skills)
 if(k==='pods')body+=field('Pod lead',select('lead',[[-1,'Unassigned'],...pairs(db.staff.filter(s=>s.pod===id))],e.lead))+'<small>Assign employees to a new pod before selecting its lead.</small>'
 if(k==='brands')body+='<p>Removing a process also removes its primary assignments. Day minimum applies only on the selected open weekday.</p><div class="stack" id="rules">'+e.rules.map(ruleRow).join('')+'</div>'+btn('+ Add process',"$('#rules').insertAdjacentHTML('beforeend',ruleRow())")
 modal((old?'Edit ':'Add ')+labels[k].toLowerCase(),body+'<small>Configuration changes recalculate schedules and reopen published months.</small>',f=>{
 const obj={id:e.id,name:f.get('name').trim()}
 if(db[k].some(a=>a.id!==id&&a.name.toLowerCase()===obj.name.toLowerCase()))return alert('Name already in use.')
 if(k==='staff'){
 Object.assign(obj,{pod:+f.get('pod'),off:+f.get('off'),pref:+f.get('pref'),skills:f.getAll('skills').map(Number),jobs:f.getAll('jobs').map(v=>{let [b,p]=v.split('-').map(Number);return {b,p}})})
 if(db.pods.some(p=>p.lead===id&&p.id!==obj.pod))return alert('Change the pod lead before moving this employee.')
 }
 if(k==='pods')obj.lead=+f.get('lead')
 if(k==='brands'){
 obj.rules=f.getAll('p').map((_,i)=>Object.fromEntries(['p','cal','min','high','need'].map(key=>[key,+f.getAll(key)[i]])))
 if(!obj.rules.length||uniq(obj.rules.map(r=>r.p)).length!==obj.rules.length)return alert('Choose at least one process and avoid duplicates.')
 for(const s of db.staff)s.jobs=s.jobs.filter(j=>j.b!==id||obj.rules.some(r=>r.p===j.p))
 }
 if(old)Object.assign(old,obj);else db[k].push(obj)
 save(labels[k]+' saved · schedules recalculated')
 })
}
function routePractice(){
 if(location.hash==='#practice')practice()
 else if(page==='Practice')go('Roster')
}
init().then(routePractice)
window.addEventListener('hashchange',routePractice)

