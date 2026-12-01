'use strict';
const maintenanceParts=[
 {key:'motor',name:'Conveyor drive motor',short:'Motor',category:'Motors',tile:0,metric:'Vibration',unit:'mm/s',limit:4.5,base:2.5,spares:3,part:'MTR-REF'},
 {key:'vfd',name:'Variable-frequency drive',short:'Drive',category:'Drives',tile:1,metric:'Heatsink temperature',unit:'°C',limit:75,base:57,spares:2,part:'VFD-REF'},
 {key:'gear',name:'Reduction gearbox',short:'Gearbox',category:'Drive train',tile:0,metric:'Oil temperature',unit:'°C',limit:78,base:61,spares:1,part:'GBX-REF'},
 {key:'bearing',name:'Roller support bearing',short:'Bearing',category:'Drive train',tile:2,metric:'Vibration',unit:'mm/s',limit:4.5,base:3.2,spares:6,part:'BRG-REF'},
 {key:'coupling',name:'Drive shaft coupling',short:'Coupling',category:'Drive train',tile:0,metric:'Alignment offset',unit:'mm',limit:.22,base:.12,spares:2,part:'CPL-REF'},
 {key:'roller',name:'Conveyor support roller',short:'Roller',category:'Drive train',tile:2,metric:'Surface temperature',unit:'°C',limit:65,base:41,spares:4,part:'RLR-REF'},
 {key:'fan',name:'Cooling blower',short:'Blower',category:'Fans',tile:3,metric:'Vibration',unit:'mm/s',limit:4.5,base:3.8,spares:0,part:'FAN-REF'}
];
let maintenanceLine=0,maintenancePickKey='motor',maintenanceKind='All',maintenanceSearch='';
let maintenanceQueue={};
try{const saved=JSON.parse(localStorage.getItem('mgm-maintenance-queue'));if(saved&&typeof saved==='object'&&!Array.isArray(saved))maintenanceQueue=saved}catch{}
function maintenanceRecord(p){
 const scale=p.unit==='°C'?4:p.unit==='mm'?.035:.45;
 const latest=Number((p.base+scale*((maintenanceLine*3+maintenanceParts.indexOf(p)*2)%6)).toFixed(2));
 const ratio=latest/p.limit,level=ratio>=1?'Service':ratio>=.82?'Watch':'Healthy';
 return {...p,latest,level,id:'L'+String(maintenanceLine+1).padStart(2,'0')+'-'+p.key.toUpperCase(),health:Math.max(40,Math.min(99,Math.round(128-ratio*43))),hours:3760+maintenanceLine*315+maintenanceParts.indexOf(p)*230,samples:[.82,.88,.85,.91,.93,.96,1].map(f=>Number((latest*f).toFixed(2)))};
}
function maintenanceBadge(level){
 return '<span class="maint-status" data-level="'+level+'">'+({Healthy:'Healthy',Watch:'Inspection recommended',Service:'Service attention'})[level]+'</span>';
}
function maintenanceRowSearch(){
 const holder=$('maintenance-assets');if(!holder)return;
 const q=maintenanceSearch.trim().toLowerCase();
 const rows=maintenanceParts.map(maintenanceRecord).filter(p=>(maintenanceKind==='All'||p.category===maintenanceKind)&&(!q||(p.name+' '+p.id+' '+p.category+' '+p.part).toLowerCase().includes(q)));
 holder.innerHTML=rows.length?rows.map(p=>'<button id="maintenance-asset-'+p.key+'" aria-pressed="'+(p.key===maintenancePickKey)+'" onclick="maintenanceSelect(\''+p.key+'\',\'asset\')"><span class="maint-flex"><strong>'+p.name+'</strong><span>'+p.health+'%</span></span><small>'+p.id+' · '+p.category+'</small>'+maintenanceBadge(p.level)+'</button>').join(''):'<p class="fg-sub">No components match these filters.</p>';
 $('maintenance-count').textContent=rows.length+' shown';
}
function maintenanceFilter(k){maintenanceKind=k;maintenanceMount();$('maintenance-filter-'+k.replace(/ /g,'-'))?.focus({preventScroll:true})}
function maintenanceSelect(k,origin){if(!maintenanceParts.some(p=>p.key===k))return;maintenancePickKey=k;maintenanceMount();$('maintenance-'+origin+'-'+k)?.focus({preventScroll:true})}
function maintenanceRequest(){
 const p=maintenanceRecord(maintenanceParts.find(p=>p.key===maintenancePickKey));
 maintenanceQueue[p.id]=true;
 let stored=true;try{localStorage.setItem('mgm-maintenance-queue',JSON.stringify(maintenanceQueue))}catch{stored=false}
 maintenanceMount();$('maintenance-message').textContent=stored?'Inspection request recorded in this browser.':'Inspection requested for this session.';$('maintenance-queue')?.focus({preventScroll:true});
}
function maintenanceAnalysis(){
 const p=maintenanceRecord(maintenanceParts.find(p=>p.key===maintenancePickKey));
 flatDrawer(p.id+' · '+p.name,'<p>'+flatSafe(flatConfig[maintenanceLine].name)+' · Simulation</p>'+flatTable(['Measure','Reading'],[[p.metric,p.latest+' '+p.unit],['Reference limit',p.limit+' '+p.unit],['Condition score',p.health+'%'],['Run hours',p.hours+' h'],['Spare stock',p.spares]])+'<h3>Condition samples</h3>'+flatTable(['Sample','Reading ('+p.unit+')'],p.samples.map((v,i)=>['P'+(i+1),v])));
}
function maintenanceMount(){
 const root=$('maintenance-workspace');if(!root)return;
 const p=maintenanceRecord(maintenanceParts.find(p=>p.key===maintenancePickKey)),name=flatConfig[maintenanceLine].name;
 const action=p.level==='Service'?'Review the reading against the site procedure and arrange service.':p.level==='Watch'?'Schedule an inspection during the next available maintenance window.':'Continue routine condition monitoring.';
 const photos=[['motor','coupling','gear'],['vfd'],['bearing','roller'],['fan']];
 const pins=photos[p.tile].map((key,i)=>{const part=maintenanceParts.find(x=>x.key===key);return '<button class="maint-pin" id="maintenance-hotspot-'+key+'" style="left:'+([16,44,67][i])+'%;top:'+([45,60,39][i])+'%" aria-pressed="'+(key===p.key)+'" onclick="maintenanceSelect(\''+key+'\',\'hotspot\')">'+part.short+'</button>'}).join('');
 const categories=['All',...new Set(maintenanceParts.map(x=>x.category))];
 root.innerHTML='<div class="maint-row"><section class="maint-panel maint-register"><div class="maint-flex"><h1>Asset Register</h1><small id="maintenance-count"></small></div><label class="maint-line-control">Production line<select id="maintenance-line" onchange="maintenanceLine=Number(this.value);maintenanceMount();document.getElementById(\'maintenance-line\').focus()">'+flatConfig.map((l,i)=>'<option value="'+i+'" '+(i===maintenanceLine?'selected':'')+'>'+flatSafe(l.name)+'</option>').join('')+'</select></label><input type="search" aria-label="Search machine components" placeholder="Search component or part ID" value="'+flatSafe(maintenanceSearch)+'" oninput="maintenanceSearch=this.value;maintenanceRowSearch()"><div class="toolbar" aria-label="Component categories">'+categories.map(k=>'<button id="maintenance-filter-'+k.replace(/ /g,'-')+'" aria-pressed="'+(k===maintenanceKind)+'" class="'+(k===maintenanceKind?'active':'')+'" onclick="maintenanceFilter(\''+k+'\')">'+k+'</button>').join('')+'</div><div class="maint-assets" id="maintenance-assets"></div></section><section class="maint-panel maint-assembly-panel"><div class="maint-flex"><h2>'+p.id+' · '+p.name+'</h2>'+maintenanceBadge(p.level)+'</div><small>'+flatSafe(name)+' · Reference equipment</small><div class="maint-assembly-frame"><div class="maint-assembly" style="--m-x:'+(p.tile%2)*100+'%;--m-y:'+Math.floor(p.tile/2)*100+'%">'+pins+'</div></div><div class="maint-actions"><button onclick="line='+maintenanceLine+';flatState.selected='+maintenanceLine+';flatState.stage=0;flatState.mode=\'detail\';tab(2)">Open production line</button><button onclick="maintenanceAnalysis()">Component details</button></div></section><section class="maint-panel maint-conditions"><h2>Health &amp; Maintenance Impact</h2><div class="maint-kpis"><div><small>Condition score</small><strong>'+p.health+'%</strong></div><div><small>Service status</small><strong>'+({Healthy:'Routine',Watch:'Inspect',Service:'Service'})[p.level]+'</strong></div></div><div class="maint-readings"><div><small>'+p.metric+'</small><strong>'+p.latest+' '+p.unit+'</strong><small>Reference limit '+p.limit+' '+p.unit+'</small></div><div><small>Run hours</small><strong>'+p.hours.toLocaleString('en')+' h</strong></div></div><div class="maint-advice"><strong>'+maintenanceBadge(p.level)+'</strong>'+action+'</div><div class="maint-actions"><button id="maintenance-queue" '+(maintenanceQueue[p.id]?'disabled':'')+' onclick="maintenanceRequest()">'+(maintenanceQueue[p.id]?'Inspection requested':'Request inspection')+'</button><button onclick="maintenanceAnalysis()">Detailed analysis</button></div><p class="maint-announce" id="maintenance-message" role="status"></p></section></div><div class="maint-lower"><section class="maint-panel maint-trend"><h2>Condition Trend</h2><small>'+p.metric+' · '+p.unit+' · Simulation</small><canvas id="maintenance-trend" aria-hidden="true"></canvas><details><summary>View chart data</summary>'+flatTable(['Sample','Reading ('+p.unit+')'],p.samples.map((v,i)=>['P'+(i+1),v]))+'</details></section><section class="maint-panel"><h2>Maintenance History</h2><div class="maint-history"><div><strong>Last inspection</strong><br><small>1 week ago · Condition recorded</small></div><div><strong>Preventive service</strong><br><small>4 weeks ago · Routine check completed</small></div>'+(maintenanceQueue[p.id]?'<div><strong>Inspection requested</strong><br><small>Browser-local request</small></div>':'')+'</div></section><section class="maint-panel maint-parts"><h2>Parts &amp; Readiness</h2>'+flatTable(['Component','Demo part ID','Stock','Readiness'],[[p.short,p.part,p.spares,p.spares?'Available':'Reorder']])+'<small>Illustrative stock and condition records</small></section></div>';
 maintenanceRowSearch();requestAnimationFrame(maintenancePaint);
}
function maintenancePaint(){
 const c=$('maintenance-trend');if(!c)return;
 const p=maintenanceRecord(maintenanceParts.find(p=>p.key===maintenancePickKey)),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);
 const a=33,b=w-11,top=10,end=h-20,max=Math.max(p.limit,p.latest)*1.15;
 const px=i=>a+(b-a)*i/6,py=v=>end-v*(end-top)/max;
 x.font='10px system-ui';x.fillStyle='#a9c6da';x.textAlign='right';
 for(const v of [0,max/2,max]){const y=py(v);x.strokeStyle='#345269';x.beginPath();x.moveTo(a,y);x.lineTo(b,y);x.stroke();x.fillText(Number(v.toFixed(2)),a-4,y+3)}
 x.setLineDash([4,3]);x.strokeStyle='#eeb778';x.beginPath();x.moveTo(a,py(p.limit));x.lineTo(b,py(p.limit));x.stroke();x.setLineDash([]);
 x.strokeStyle='#82e2d6';x.lineWidth=2;x.beginPath();p.samples.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(px(i),py(v)));x.stroke();
 x.textAlign='center';p.samples.forEach((v,i)=>{x.fillStyle='#a1f5e1';x.beginPath();x.arc(px(i),py(v),2.7,0,Math.PI*2);x.fill();x.fillText('P'+(i+1),px(i),h-4)});
 c.onpointermove=e=>{
  const i=Math.max(0,Math.min(p.samples.length-1,Math.round((e.offsetX-a)*(p.samples.length-1)/(b-a))));
  chartHoverShow(e,'P'+(i+1)+' · '+chartReading(p.samples[i],p.unit)+' · Limit '+chartReading(p.limit,p.unit));
 };
 c.onpointerleave=chartHoverHide;
}
const maintenanceBeforeRender=render;
render=function(){
 document.body.classList.toggle('maint-viewport',page===12);
 if(page!==12){maintenanceBeforeRender();return}
 const original=page;page=8;try{maintenanceBeforeRender()}finally{page=original}
 $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(12)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 $('main').innerHTML='<div class="maint-page" id="maintenance-workspace"></div>';maintenanceMount();
};
window.addEventListener('resize',maintenancePaint);
render();

