'use strict';
const packSites=[
 {pallets:[33,25,19,28,22],holds:3,occupied:52,open:2,due:6,prefix:203,dest:['Giza','Beni Suef','Tanta']},
 {pallets:[38,31,22,34,27],holds:6,occupied:64,open:2,due:8,prefix:104,dest:['Alexandria','6th of October','New Cairo']},
 {pallets:[27,23,15,26,20],holds:4,occupied:58,open:2,due:5,prefix:304,dest:['Heliopolis','Obour','New Cairo']}
];
const packDockSlots=[
 {dock:'D01',from:0,to:3.5,job:0,state:'Loading'},
 {dock:'D02',from:3.5,to:6.5,job:1,state:'Reserved'},
 {dock:'D03',from:0,to:3,job:null,state:'Open'},
 {dock:'D04',from:5.85,to:8,job:2,state:'Reserved'}
];
let packSelection=2;
function packJobs(i=site){
 const sample=packSites[i];
 return ['Loading','Ready','Docs hold'].map((state,j)=>({id:'DL-'+(sample.prefix+j),destination:sample.dest[j],state,dock:['D01','D02','D04'][j],etd:['11:30','14:30','16:00'][j],checks:[true,true,true,j!==2]}));
}
function packSetSite(i){site=i;packSelection=2;packMount();$('pack-site-'+i)?.focus({preventScroll:true})}
function packJob(i,source){
 packSelection=i;packMount();$(source+'-pack-job-'+i)?.focus({preventScroll:true});
}
function packTimelineInfo(){
 flatDrawer('Dock D03 · Open','<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation</p>'+flatTable(['Dock','Status','Sample window'],[['D03','Open','08:00–11:00']]));
}
function packPallet(i){
 const count=packSites[site].pallets[i];
 flatDrawer(flatConfig[i].name+' · Pallet output','<p class="fg-sub">'+flatSafe(sites[site][0])+' · 08:00–16:00 · Simulation</p>'+flatTable(['Measure','Value'],[['Flat-glass packs',count+' pallets']]));
}
function packDetails(){
 const j=packJobs()[packSelection];
 flatDrawer(j.id+' · Shipment details','<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation</p>'+flatTable(['Destination','Dock','ETD','Release'],[[j.destination,j.dock,j.etd,j.state]])+'<h3>Release checks</h3>'+flatTable(['Check','Status'],['Label verified','Quality release','Load securement','Shipping documents'].map((label,i)=>[label,j.checks[i]?'Complete':'On hold'])));
}

const packCheckNames=['Label Verified','Quality Release','Load Securement','Shipping Documents'];
const packStaging=[[58,43,55],[72,55,88],[62,49,63]];
const packDeparted=[2,3,2];
const packHours=Array.from({length:9},(_,i)=>String(i+8).padStart(2,'0')+':00');

function packDepartureData(){
 const planned=[0,1,2,3,4,5,6,7,8].map(value=>Math.round(value*packSites[site].due/8));
 const measured=packHours.map((_,i)=>Math.min(i,packDeparted[site]));
 return {planned,measured};
}
function packDepartureDetails(){
 const {planned,measured}=packDepartureData();
 flatDrawer('Cumulative Departures',flatTable(['Time','Planned','Measured'],packHours.map((time,i)=>[time,planned[i],measured[i]])));
}
function packDrawDepartures(){
 const canvas=$('pack-departure-chart');
 if(!canvas||!canvas.clientWidth||!canvas.clientHeight)return;
 const width=canvas.clientWidth,height=canvas.clientHeight,ratio=Math.min(devicePixelRatio,2);
 canvas.width=width*ratio;
 canvas.height=height*ratio;
 const context=canvas.getContext('2d');
 context.scale(ratio,ratio);
 const left=29,right=width-22,top=10,bottom=height-25;
 const projectX=i=>left+(right-left)*i/8,projectY=value=>bottom-(bottom-top)*value/10;
 context.font='11px system-ui';
 context.strokeStyle='#23495e';
 context.fillStyle='#c5deeb';
 context.setLineDash([3,3]);
 for(let i=0;i<=8;i++){
  const x=projectX(i);
  context.beginPath();context.moveTo(x,top);context.lineTo(x,bottom);context.stroke();
  if(width>=450||i%2===0){context.textAlign='center';context.fillText(packHours[i],x,height-7)}
 }
 for(let value=0;value<=10;value+=2){
  const y=projectY(value);
  context.beginPath();context.moveTo(left,y);context.lineTo(right,y);context.stroke();
  context.textAlign='right';context.fillText(value,left-7,y+4);
 }
 const {planned,measured}=packDepartureData();
 for(const [values,color,dash] of [[planned,'#d4e6f3',[6,4]],[measured,'#41e8f5',[]]]){
  context.strokeStyle=color;context.lineWidth=2;context.setLineDash(dash);
  context.beginPath();context.moveTo(left,projectY(values[0]));
  for(let i=1;i<values.length;i++){
   context.lineTo(projectX(i),projectY(values[i-1]));
   context.lineTo(projectX(i),projectY(values[i]));
  }
  context.stroke();
 }
 canvas.onpointermove=event=>{
  const i=Math.max(0,Math.min(8,Math.round((event.offsetX-left)*8/(right-left))));
  chartHoverShow(event,packHours[i]+' · Planned '+planned[i]+' · Measured '+measured[i]+' Departures');
 };
 canvas.onpointerleave=chartHoverHide;
}

function packSlotTime(hours){
 const minutes=480+Math.round(hours*60);
 return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function packSchedule(jobs){
 const slots=packDockSlots.map(slot=>{
  const load=jobs[slot.job];
  const name=load?load.id:'Open';
  const control=load?'id="timeline-pack-job-'+slot.job+'" aria-pressed="'+(packSelection===slot.job)+'" onclick="packJob('+slot.job+',\'timeline\')"':'onclick="packTimelineInfo()"';
  return '<span class="pack-dock-label">'+slot.dock+'</span><div class="pack-track">'+
   '<button '+control+' data-status="'+(load?.state??'Open')+'" data-chart-reading="'+slot.dock+' · '+name+' · '+packSlotTime(slot.from)+'–'+packSlotTime(slot.to)+'" aria-label="'+slot.dock+' · '+name+'" style="left:'+slot.from/8*100+'%;width:'+(slot.to-slot.from)/8*100+'%">'+name+'</button></div>';
 }).join('');
 return '<section class="pack-panel pack-schedule"><h2><span aria-hidden="true">▦</span> Dock Schedule</h2><div class="pack-timeline"><div class="pack-dock-grid"><span></span><div class="pack-clock">'+
  packHours.filter((_,i)=>i%2===0).map(time=>'<span>'+time+'</span>').join('')+
  '</div>'+slots+'</div></div></section>';
}
function packYard(jobs){
 const callouts=[0,2].map(index=>{
  const load=jobs[index];
  return '<button class="pack-yard-tag" data-bay="'+load.dock+'" data-status="'+load.state+'" id="yard-pack-job-'+index+'" aria-pressed="'+(packSelection===index)+'" onclick="packJob('+index+',\'yard\')">'+load.dock+' '+load.state+'</button>';
 }).join('');
 return '<section class="pack-panel pack-yard" aria-label="Illustrative Dispatch Yard"><h2>'+flatSafe(sites[site][0])+' · Dispatch Yard</h2>'+
  ['D01','D02','D03','D04'].map((dock,index)=>'<span class="pack-bay" style="--bay:'+index+'">'+dock+'</span>').join('')+
  callouts+'<small>Illustrative Yard Model</small></section>';
}
function packQueue(jobs){
 const rows=jobs.map((load,i)=>'<tr data-selected="'+(i===packSelection)+'" data-status="'+load.state+'">'+
  '<th scope="row"><button id="queue-pack-job-'+i+'" aria-pressed="'+(i===packSelection)+'" onclick="packJob('+i+',\'queue\')">'+load.id+'</button></th>'+
  '<td>'+load.dock+'</td><td>'+load.etd+'</td><td><span class="pack-pill" data-status="'+load.state+'">'+load.state+'</span></td></tr>').join('');
 return '<section class="pack-panel pack-queue"><h2><span aria-hidden="true">▣</span> Next Departures</h2><table><thead><tr><th scope="col">Load</th><th scope="col">Dock</th><th scope="col">ETD</th><th scope="col">Status</th></tr></thead><tbody>'+rows+'</tbody></table></section>';
}
function packRelease(job){
 const rows=packCheckNames.map((name,i)=>'<li data-passed="'+job.checks[i]+'"><span aria-hidden="true">'+(job.checks[i]?'✓':'!')+'</span>'+name+
  '<strong>'+ (job.checks[i]?'Cleared':'Pending')+'</strong></li>').join('');
 return '<section class="pack-panel pack-release"><h2><span aria-hidden="true">▤</span> '+job.id+' · Release Checks</h2><ul>'+rows+'</ul>'+
  '<button onclick="packDetails()">Load Details</button></section>';
}

let packView='packaging';
function packSubnav(){
 const links=[['packaging','Packaging'],['dispatching','Dispatching']];
 return '<nav class="pack-subnav" aria-label="Packaging Views">'+links.map(([view,label])=>{
  const params=new URLSearchParams({site:dashboardSiteSlugs[site]});
  if(view==='dispatching')params.set('view',view);
  return '<a href="#packaging?'+params+'"'+(packView===view?' aria-current="page"':'')+'>'+label+'</a>';
 }).join('')+'</nav>';
}
function packProductionView(sample,jobs,job,staging){
 const total=sample.pallets.reduce((sum,count)=>sum+count,0);
 const metrics=[['Pallet Output',total,'Pallets This Shift'],['Release Holds',sample.holds,'Packaging Holds'],['Staging Occupied',sample.occupied+'%','Site Occupancy'],['Loads Due',sample.due,'This Shift']];
 const tiles='<section class="pack-production-metrics" aria-label="Packaging KPIs">'+metrics.map(([label,value,note],i)=>
  '<div class="pack-panel pack-production-metric" data-warn="'+(i===1&&value>0)+'"><span>'+label+'</span><strong>'+value+'</strong><small>'+note+'</small></div>'
 ).join('')+'</section>';
 const peak=Math.max(1,...sample.pallets);
 const chart='<section class="pack-panel pack-production-chart"><h2>Pallet Output By Line</h2><small>Flat-Glass Packs · Pallets This Shift</small><div>'+
  sample.pallets.map((count,i)=>'<button data-chart-reading="'+flatSafe(flatConfig[i].name+' · '+count+' Pallets')+'" onclick="packPallet('+i+')" aria-label="'+flatSafe(flatConfig[i].name)+' · '+count+' Pallets"><span>'+flatSafe(flatConfig[i].name)+'</span><span class="pack-output-track" aria-hidden="true"><i style="width:'+count/peak*100+'%"></i></span><strong>'+count+'</strong></button>').join('')+
  '</div></section>';
 const art='<figure class="pack-panel pack-staging-view"><figcaption><h2>'+flatSafe(sites[site][0])+' · Staging Area</h2></figcaption><div role="img" aria-label="Illustrative flat-glass packs secured on A-frames"></div></figure>';
 const loads='<section class="pack-panel pack-ready-loads"><h2>Shipment Readiness</h2><div>'+jobs.map((load,i)=>
  '<button class="pack-ready-load" id="packaging-pack-job-'+i+'" aria-pressed="'+(i===packSelection)+'" onclick="packJob('+i+',\'packaging\')"><strong>'+load.id+'</strong><span>'+flatSafe(load.destination)+'</span><span>'+load.dock+' · '+load.etd+'</span><span class="pack-pill" data-status="'+load.state+'">'+load.state+'</span></button>'
 ).join('')+'</div></section>';
 return tiles+'<div class="pack-production-grid">'+chart+art+staging+loads+packRelease(job)+'</div>';
}

function packMount(){
 const root=$('packaging-workspace');
 if(!root)return;
 const sample=packSites[site],jobs=packJobs(),job=jobs[packSelection];
 const heading='<div class="pack-head"><div class="pack-brand"><strong><span class="pack-logo" aria-hidden="true"><i></i><i></i><i></i></span> MISR GLASS</strong><h1>'+(packView==='dispatching'?'Dispatching':'Packaging')+'</h1></div>'+
  '<span class="pack-simulation"><span aria-hidden="true">▶</span> Simulation</span><div class="pack-switches" aria-label="Dispatch Site"><span>Site</span>'+sites.map((entry,i)=>'<button id="pack-site-'+i+'" aria-pressed="'+(site===i)+'" onclick="packSetSite('+i+')">'+flatSafe(entry[0])+'</button>').join('')+'</div></div>';
 const metrics=[['Due This Shift',sample.due,'▣'],['Departed',packDeparted[site],'→'],['Open Docks',sample.open,'▥'],['Release Holds',jobs.filter(load=>load.state==='Docs hold').length,'▤']];
 const kpis='<div class="pack-kpis pack-panel">'+metrics.map(([name,value,icon],i)=>'<div class="pack-kpi-item" data-warn="'+(i===3&&value>0)+'"><i aria-hidden="true">'+icon+'</i><span>'+name+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
 const staging='<section class="pack-panel pack-occupancy"><h2><span aria-hidden="true">▱</span> Staging Occupancy</h2><div class="pack-occupancy-list">'+packStaging[site].map((percent,i)=>'<div data-chart-reading="Staging Zone '+(i+1)+' · '+percent+'% Occupied"><span>S'+(i+1)+'</span><meter min="0" max="100" value="'+percent+'" aria-label="Staging Zone '+(i+1)+' Occupancy"></meter><strong>'+percent+'%</strong></div>').join('')+'</div></section>';
 const departures='<section class="pack-panel pack-departures"><div class="pack-departure-head"><h2><span aria-hidden="true">▥</span> Cumulative Departures</h2><button onclick="packDepartureDetails()">View Data</button></div><div class="pack-departure-body">'+
  '<canvas id="pack-departure-chart" role="img" aria-label="Cumulative planned and measured departures by hour"></canvas>'+
  '<div class="pack-series"><span>Planned Departures</span><span>Measured Departures</span></div></div></section>';
 const pallet='<details class="pack-panel pack-pallet"><summary>Pallet Output By Line · '+sample.pallets.reduce((a,b)=>a+b,0)+' Pallets</summary><div>'+sample.pallets.map((count,i)=>'<button data-chart-reading="'+flatSafe(flatConfig[i].name+' · '+count+' Pallets')+'" onclick="packPallet('+i+')">'+flatSafe(flatConfig[i].name)+' · '+count+' Pallets</button>').join('')+'</div></details>';
 root.innerHTML=heading+packSubnav();
 if(packView==='packaging'){
  root.insertAdjacentHTML('beforeend',packProductionView(sample,jobs,job,staging));
  return;
 }
 root.insertAdjacentHTML('beforeend','<div class="pack-dispatch-grid"><div class="pack-dispatch-left">'+packSchedule(jobs)+staging+'</div><div class="pack-dispatch-center">'+kpis+packYard(jobs)+'</div><div class="pack-dispatch-right">'+packQueue(jobs)+packRelease(job)+'</div></div>'+departures+pallet);
 requestAnimationFrame(packDrawDepartures);
}
window.addEventListener('resize',packDrawDepartures);

const packPreviousRender=render;
render=function(){
 document.body.classList.toggle('pack-viewport',page===11);
 packPreviousRender();
 if(page!==11)return;
 $('main').innerHTML='<div class="pack-page" id="packaging-workspace"></div>';packMount();
};
render();
