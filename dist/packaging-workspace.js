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
let packSelection=0;
function packJobs(i=site){
 const sample=packSites[i];
 return ['Loading','Ready','Docs hold'].map((state,j)=>({id:'DL-'+(sample.prefix+j),destination:sample.dest[j],state,dock:['D01','D02','D04'][j],etd:['11:30','14:30','16:00'][j],checks:[true,true,true,j!==2]}));
}
function packSetSite(i){site=i;packSelection=0;packMount();$('pack-site-'+i)?.focus({preventScroll:true})}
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
function packMount(){
 const root=$('packaging-workspace');if(!root)return;
 const sample=packSites[site],jobs=packJobs(),job=jobs[packSelection];
 const heading='<div class="pack-head"><div class="pack-brand"><strong><span aria-hidden="true">▱▱</span> MISR GLASS</strong><h1>Packaging &amp; Dispatch</h1></div><div class="pack-controls"><span class="badge">Simulation</span><label>Site <select id="pack-site-select" onchange="packSetSite(Number(this.value));document.getElementById(\'pack-site-select\').focus()">'+sites.map((s,i)=>'<option value="'+i+'" '+(site===i?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('')+'</select></label><div class="pack-switches">'+sites.map((s,i)=>'<button id="pack-site-'+i+'" aria-pressed="'+(site===i)+'" onclick="packSetSite('+i+')">'+flatSafe(s[0])+'</button>').join('')+'</div></div></div>';
 const kpis=[['Pallet output',sample.pallets.reduce((a,b)=>a+b,0),'▱'],['Release holds',sample.holds,'⚠'],['Staging occupied',sample.occupied+'%','▥'],['Dispatch lanes open',sample.open,'▣'],['Loads due this shift',sample.due,'◷']];
 const metrics='<div class="pack-kpis">'+kpis.map(([name,value,icon],i)=>'<div class="pack-kpi" data-warn="'+(i===1)+'"><span>'+name+'</span><strong>'+value+'</strong><i aria-hidden="true">'+icon+'</i></div>').join('')+'</div>';
 const chart=sample.pallets.map((value,i)=>'<button class="pack-bar-row" onclick="packPallet('+i+')" aria-label="'+flatSafe(flatConfig[i].name)+' · '+value+' pallets"><span>'+flatSafe(flatConfig[i].name)+'</span><span class="pack-bar" aria-hidden="true"><i style="width:'+value/40*100+'%"></i></span><b>'+value+'</b></button>').join('');
 const left='<section class="pack-panel pack-left"><h2>Pallet output by line</h2><div class="pack-line-chart">'+chart+'<div class="pack-axis"><span></span><span class="pack-axis-scale">'+[0,5,10,15,20,25,30,35,40].map(i=>'<span>'+i+'</span>').join('')+'</span><span></span></div><small>Pallets · Flat-glass packs</small></div><h2 class="pack-subtitle">Staging area · '+flatSafe(sites[site][0])+'</h2><div class="pack-art pack-staging" role="img" aria-label="Illustrative staging area with flat-glass packs secured on A-frames"></div></section>';
 const clock=Array.from({length:9},(_,i)=>String(i+8).padStart(2,'0')+':00');
 const timeline='<div class="pack-timeline"><div class="pack-dock-grid"><span>Dock</span><div class="pack-clock">'+clock.map(t=>'<span>'+t+'</span>').join('')+'</div>'+packDockSlots.map(slot=>'<span class="pack-dock-label">'+slot.dock+'</span><div class="pack-track"><button '+(slot.job===null?'onclick="packTimelineInfo()"':'id="timeline-pack-job-'+slot.job+'" onclick="packJob('+slot.job+',\'timeline\')" aria-pressed="'+(packSelection===slot.job)+'"')+' data-state="'+slot.state+'" title="'+slot.state+(slot.job===null?'':' · '+jobs[slot.job].id)+'" style="left:'+slot.from/8*100+'%;width:'+(slot.to-slot.from)/8*100+'%">'+slot.state+(slot.job===null?'':' ('+jobs[slot.job].id+')')+'</button></div>').join('')+'</div></div>';
 const queueCards=jobs.map((load,index)=>{
  const selected=index===packSelection;
  return '<button class="pack-load-card" id="queue-pack-job-'+index+'" aria-pressed="'+selected+'" onclick="packJob('+index+',\'queue\')">'+
   '<span class="pack-load-top"><strong>'+load.id+'</strong><span class="pack-pill" data-status="'+load.state+'">'+load.state+'</span></span>'+
   '<span class="pack-load-destination">'+flatSafe(load.destination)+'</span>'+
   '<span class="pack-load-meta"><span>Dock <b>'+load.dock+'</b></span><span>ETD <b>'+load.etd+'</b></span></span>'+
   '</button>';
 }).join('');
 const queue='<section class="pack-queue" aria-labelledby="pack-queue-title">'+
  '<div class="pack-title"><h2 id="pack-queue-title">Shipment Queue</h2><button class="pack-details-button" onclick="packDetails()">Details · '+job.id+'</button></div>'+
  '<div class="pack-load-grid">'+queueCards+'</div></section>'+
  '<div class="pack-art pack-dock" role="img" aria-label="Illustrative loading dock and flat-glass shipment"></div>';
 const checks='<section class="pack-checks" aria-label="Release checks for '+job.id+'"><h2>Release checks · '+job.id+'</h2>'+['Label verified','Quality release','Load securement','Shipping documents'].map((name,i)=>'<span class="pack-check" data-passed="'+job.checks[i]+'"><b aria-hidden="true">'+(job.checks[i]?'✓':'⚠')+'</b>'+name+' · '+(job.checks[i]?'Complete':'On hold')+'</span>').join('')+'</section>';
 root.innerHTML=heading+metrics+'<div class="pack-body">'+left+'<section class="pack-panel pack-right"><div class="pack-title pack-dispatch-title"><h2>Dispatch Monitor</h2><span>08:00–16:00 Shift</span></div>'+timeline+queue+'</section></div>'+checks;
}
const packPreviousRender=render;
render=function(){
 document.body.classList.toggle('pack-viewport',page===11);
 packPreviousRender();
 if(page!==11)return;
 $('main').innerHTML='<div class="pack-page" id="packaging-workspace"></div>';packMount();
};
render();
