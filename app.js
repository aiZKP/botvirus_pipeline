"use strict";
const $ = selector => document.querySelector(selector);
const paths = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pulse:'M2 12h5l3-9 4 18 3-9h5',
  refresh:'M20 10a8 8 0 1 0-1.6 7M20 4v6h-6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  filter:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0zM17 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0z',
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', left:'m15 6-6 6 6 6',
  arrow:'M4 12h16m-6-6 6 6-6 6', close:'M6 6l12 12M6 18 18 6',
  design:'M15 5l4 4M4 20l4-1L21 6a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 15zM12 20h9',
  bolt:'m14 2-11 12h8l-1 8 11-13h-8z',
  layers:'M2 7l10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5',
  graph:'M4 20v-7m7 7V4m7 16V9',
  shield:'M12 2l8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8.5 11l2.5 2.5 5-5',
  tick:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM8 12l3 3 5-6',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM12 6v6l4 2',
  box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
  users:'M14 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 3a4 4 0 0 1 0 8m1 3a5 5 0 0 1 5 5v1',
  sort:'M7 20V4L3 8M17 4v16l4-4', up:'m5 12 7-7 7 7m-7-7v15',
  desc:'m5 12 7 7 7-7m-7 7V4', fail:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM8.5 8.5l7 7m-7 0 7-7'
};
function icon(name,size=17) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
document.querySelectorAll('[data-i]').forEach(el => el.innerHTML=icon(el.dataset.i));
const stageList=[
 ['Design','Codex','design','#794acf','#f0eaff'],
 ['Fast_Test','ClaudeA','bolt','#2369d5','#e5f0ff'],
 ['Mid_Test','ClaudeA','layers','#ab680c','#fff1d9'],
 ['Score_Test','ClaudeB','graph','#0b8068','#dff7ef'],
 ['Hard_Test','ClaudeB','shield','#cc4b39','#ffeae6']
];
const names={queued:'Queued',reviewing:'In review',blocked:'Blocked',ready:'Ready',reported:'Passed',passed:'Passed',failed:'Failed'};
const categories=[
 ['all','All statuses','Total versions'],['active','Active','Active','#85b4ff'],
 ['Ready','Ready','Ready','#c3a1ff'],['Pass','Passed','Passed','#baf77a'],['Fail','Failed','Failed','#ff8876']
];
const stageIds=stageList.map(s=>s[0]);
const reviewCheckpoint = {
  Design: 'Verify both files, lint, launch and result rules. Similarity limit 0.50; aim for 0.40.',
  Fast_Test: '11 required pages and 2 fixtures. Confirm native Submit and the server result within 60 seconds. Report extra cases.',
  Mid_Test: '30 required pages plus repeats. Successful runs may take up to 80 seconds. Run and report the other cases.',
  Score_Test: 'Review similarity and recorded behavior: 18–90 WPM and at least 40 pointer moves. Keep official results separate.',
  Hard_Test: 'Verify production runs, resource pressure, interruption, cleanup and quiet builds. Normal successful runs must finish within 60 seconds.'
};
const human=s=>s.replaceAll('_',' ');
const options=entries=>entries.map(([val,label])=>`<option value="${val}">${human(label)}</option>`).join('');
$('#filter').innerHTML=options(categories)+options([['blocked','Blocked'],['reviewing','In review'],['queued','Queued']])+`<optgroup label="Stages">${options(stageIds.map(id=>[id,id]))}</optgroup>`;
const owner = stage => stageList.find(s=>s[0]===stage)?.[1] || (stage==='Ready'?'ClaudeB':'Owner');
const format = iso => new Date(iso).toLocaleString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pill = status => {
 const symbol={passed:'tick',reported:'tick',failed:'fail',blocked:'fail',reviewing:'pulse',ready:'tick'}[status]||'time';
 return `<span class="badge ${esc(status)}">${icon(symbol,14)}${names[status]}</span>`;
};
const badgeName = e => e.status==='reported'?'Owner reported':e.stage==='Pass'||e.stage==='Fail'?'Owner feedback':owner(e.stage);
const stageText=e=>e.stage==='Pass'||e.stage==='Fail'?'Completed':human(e.stage);
let data=window.BOARD, activity=false, page=1, order='id', sign=1, visible=[];
const pageSize=10;
function renderWaves(){
 const svg=$('#waves');
 for (let i=0;i<46;i++){
  const p=document.createElementNS(svg.namespaceURI,'path');
  const t=i/45;
  p.setAttribute('d',`M -10 ${115-75*t} C 105 ${30-25*t} 145 ${55+175*t} 242 ${95+25*t} S 360 ${-42+204*t} 426 ${29+8*t} S 536 ${167-310*t} 565 ${72-88*t}`);
  p.setAttribute('stroke','url(#ink)');p.setAttribute('stroke-width','.95');p.setAttribute('fill','none');
  p.setAttribute('opacity',String(.21+.65*Math.pow(1-t,1.5)));
  svg.append(p);
 }
}
function matches(e,key){
 if(key==='all') return true;
 if(key==='active') return stageIds.includes(e.stage);
 return e.stage===key || e.status===key;
}
const count=key=>data.versions.filter(v=>matches(v,key)).length;
function filterBy(key){
 $('#filter').value=key;$('#search').value='';page=1;render();
}
function render(){
 const filter=$('#filter').value;
 $('#stamp').textContent='Updated '+format(data.updatedAt)+' UTC';
 $('#totals').innerHTML=categories.map(([key,,label,color])=>`<button class="metric ${key===filter?'on':''}" data-key="${key}" aria-pressed="${key===filter}"><span>${color?`<i class="dot" style="--color:${color}"></i>`:''}${label}</span><b>${count(key)}</b></button>`).join('');
 $('#workload').innerHTML=icon('users',16)+'3 assigned roles';
 const checkpoint=$('#stageCheckpoint');
 checkpoint.textContent=reviewCheckpoint[filter]||'';
 checkpoint.hidden=!checkpoint.textContent;
 $('#stages').innerHTML=stageList.map(([id,who,symbol,tone,tint],i)=>`<button data-key="${id}" class="stage ${filter===id?'chosen':''}" aria-pressed="${filter===id}" style="--tone:${tone};--tint:${tint}">
 <span class="stage-top"><span class="stage-name"><i>${icon(symbol,18)}</i>${human(id)}</span><span class="step">0${i+1}</span></span>
 <span class="card-bottom"><b>${count(id)}</b>${who}</span>${i<4?`<i class="next">${icon('arrow',13)}</i>`:''}</button>`).join('');
 document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>filterBy(b.dataset.key===filter?'all':b.dataset.key));
 renderRows();
}
function renderRows(){
 const q=$('#search').value.trim().toLowerCase(), filter=$('#filter').value;
 let all=data.versions;
 if(activity) all=all.flatMap(v=>v.history.map(e=>({...e,id:v.id,label:v.label,updatedAt:e.at})));
 visible=all.filter(e=>matches(e,filter) && [e.id,e.label,human(e.stage),badgeName(e),names[e.status]].join(' ').toLowerCase().includes(q));
 visible.sort((a,b)=>sign*String(a[order]).localeCompare(String(b[order]),'en',{numeric:true}));
 const n=visible.length, pages=Math.max(1,Math.ceil(n/pageSize));
 page=Math.min(pages,page);
 const start=(page-1)*pageSize;
 const rows=visible.slice(start,start+pageSize);
 $('#export').disabled=n===0;
 $('#count').textContent=n;
 const cols=[['id','Version',''],['status','Status',''],['stage','Stage','where'],['','Source','source'],['updatedAt',activity?'Time (UTC)':'Updated (UTC)','time']];
 const header=cols.map(([key,label,cls])=>`<th scope="col" class="${cls}" ${key===order?`aria-sort="${sign===1?'ascending':'descending'}"`:''}>${key?`<button data-sort="${key}">${label}${icon(key===order?(sign===1?'up':'desc'):'sort',13)}</button>`:label}</th>`).join('');
 $('#results').innerHTML=n?`<table><thead><tr>${header}<th aria-label="Open"></th></tr></thead><tbody>${rows.map(e=>`<tr data-id="${esc(e.id)}">
 <td><button class="row-title" aria-label="Details for ${esc(e.id)}">${icon('box',17)}${esc(e.id)}<small>${esc(e.label)}</small></button></td>
 <td>${pill(e.status)}</td><td class="where">${esc(activity?human(e.stage):stageText(e))}</td><td class="source">${esc(badgeName(e))}</td>
 <td class="time">${format(e.updatedAt)}</td><td>${icon('right',16)}</td></tr>`).join('')}</tbody></table>`:
 `<div class="empty">${icon(q?'search':'layers',26)}<h3>${q?'No matching versions':'No '+(activity?'events':'versions')+' here'}</h3><p>${q?'Try another ID or version number.':'There are no records for this selection.'}</p><button class="outline" id="clear">Clear filters</button></div>`;
 if($('#clear')) $('#clear').onclick=()=>filterBy('all');
 document.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>openVersion(el.dataset.id));
 document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{
   sign=order===b.dataset.sort?-sign:1;order=b.dataset.sort;page=1;renderRows();
 });
 $('.pagination').hidden=!n;
 $('#showing').textContent=`Showing ${start+1}–${start+rows.length} of ${n}`;
 const pager=(num,content,label)=>`<button data-page="${num}" aria-label="${label}" ${page===num?'aria-current="page"':''} ${num<1||num>pages?'disabled':''}>${content}</button>`;
 const first=Math.max(1,Math.min(page-1,pages-2));
 let nav=pager(page-1,icon('left',15),'Previous page');
 for(let i=first;i<=Math.min(first+2,pages);i++)nav+=pager(i,i,'Page '+i);
 $('#pages').innerHTML=nav+pager(page+1,icon('right',15),'Next page');
 document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
   page=Number(b.dataset.page);renderRows();
   if($('#records').getBoundingClientRect().top<0) $('#records').scrollIntoView();
 });
}
function openVersion(id){
 const v=data.versions.find(v=>v.id===id);
 const row=(label,text)=>`<div class="detail-row"><span>${esc(label)}</span><small>${esc(text)}</small></div>`;
 let stages='';
 const lastStart=v.history.findLastIndex(e=>e.stage==='Design' && e.status==='queued');
 const current=v.history.slice(Math.max(0,lastStart));
 for(const stage of stageIds){
   const match=current.findLast(e=>e.stage===stage);
   const missing=v.status==='reported'?'No record':'Pending';
   stages+=row(human(stage),match?names[match.status]:missing);
 }
 $('#detailContent').innerHTML=`<div class="dhead"><h2>${esc(v.id)} <small>${esc(v.label)}</small></h2>
 <button class="square" id="close" aria-label="Close details">${icon('close')}</button></div>${pill(v.status)}
 <p>${v.status==='reported'?'The owner reported this version passed and scored. The date records the import. Earlier reviews and individual scores are unavailable.':`${esc(human(v.stage))} · ${esc(badgeName(v))} · ${format(v.updatedAt)} UTC`}</p>
 <h3>Stage history</h3>${stages}<h3>Activity</h3>
 ${v.history.slice().reverse().map(e=>row(e.status==='reported'?'Owner report imported':human(e.stage)+' · '+names[e.status],format(e.at)+' UTC')).join('')}`;
 $('#close').onclick=()=>$('#details').close();
 $('#details').showModal();
}
$('#details').onclick=e=>{if(e.target===$('#details')&&!$('#detailContent').contains(e.target))$('#details').close()};
function setView(){
 activity=location.hash==='#activity';
 $('#workflow').hidden=activity;$('.banner').hidden=activity;
 $('h1').textContent=activity?'Pipeline activity':'Pipeline overview';
 $('#recordsTitle').textContent=activity?'Events':'Versions';
 for(const tab of document.querySelectorAll('nav a')){
  if((tab.id==='activity')===activity)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
 }
 page=1;order=activity?'updatedAt':'id';sign=activity?-1:1;filterBy('all');
 window.scrollTo(0,0);
}
let noticeTimer;
function notice(txt){
 $('#notice').textContent=txt;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('#notice').textContent='',3000);
}
$('#export').onclick=()=>{
 const lines=[['Version ID','Release','Stage','Status','Source','Recorded UTC'],...visible.map(e=>[e.id,e.label||'',e.stage,e.status,badgeName(e),e.updatedAt])];
 const csv=lines.map(line=>line.map(f=>'"'+String(f).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 link.download=activity?'pipeline-activity.csv':'pipeline-versions.csv';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
$('#refresh').onclick=async()=>{
 if(location.protocol==='file:'){location.reload();return}
 $('#refresh').disabled=true;
 try{
  const r=await fetch('./snapshot.js?t='+Date.now(),{cache:'no-store'});
  if(!r.ok)throw Error();
  const next=JSON.parse((await r.text()).replace(/^window\.BOARD\s*=\s*/,'').replace(/;\s*$/,''));
  if(!Array.isArray(next.versions))throw Error();
  const unchanged=data.updatedAt===next.updatedAt;
  data=next;render();notice(unchanged?'Showing the latest published snapshot':'Updated to the latest snapshot');
 }catch{notice('Refresh failed. Showing the previous snapshot.')}
 finally{$('#refresh').disabled=false;}
};
window.addEventListener('hashchange',setView);
$('#filter').onchange=()=>{page=1;render()};
$('#search').oninput=()=>{page=1;renderRows()};
renderWaves();
if(data)setView();else $('#results').textContent='Could not load this snapshot. Reload the page to try again.';
