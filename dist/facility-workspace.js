'use strict';
const facilityZones=['Batch House','Hot End','Lehr Aisle','Cold End','Warehouse'];
const facilityTemperatures=[42,832,185,59,38],facilityHumidity=[44,24,32,51,57];
const facilityRuntime=[88,95,93,86,78];
const facilityPressure=[1.36,1.42,1.32];
let facilityMap='Temperature',facilityMiddle=0,facilityBottom=0,facilityPressureRange=8,facilityRuntimeRange=24,facilityAlertScope='active';
const facilityFans=[
 ['Roof Fan 01','Running','94% · 9.4 kW','Auto · Ventilation'],
 ['Roof Fan 02','Running','90% · 9.0 kW','Auto · Temperature'],
 ['Louver 01','Open','86% open','Auto · Hot End'],
 ['Louver 02','Partially open','35% open','Auto · ΔP control']
];
const facilityAlerts=[
 ['High','Dust alarm · Baghouse B1','10:07',true],
 ['Medium','Hot-zone temperature high · Zone H2','09:52',true],
 ['Medium','Louver 02 below target','09:41',true],
 ['Low','Warehouse humidity review','09:19',false],
 ['Low','Routine fan inspection due','08:27',false],
 ['Low','Lehr aisle sensor review','08:05',false]
];
function facilityScope(){return '<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation · Illustrative readings</p>'}
function facilityZone(i){
 const rows=[['Temperature',facilityTemperatures[i]+(site-1)*2+' °C'],['Humidity',facilityHumidity[i]+(site-1)*2+'% RH'],['Ventilation runtime',facilityRuntime[i]+(site-1)+'%']];
 flatDrawer(facilityZones[i],facilityScope()+flatTable(['Measure','Reading'],rows));
}
function facilityFan(i){
 const rows=i===undefined?facilityFans:[facilityFans[i]];
 flatDrawer(i===undefined?'Fan & louver faceplate':facilityFans[i][0],facilityScope()+flatTable(['Equipment','State','Feedback','Mode'],rows));
}
function facilityAlert(i){
 const [severity,name,time,active]=facilityAlerts[i];
 flatDrawer(name,facilityScope()+flatTable(['Priority','Sample time','Status'],[[severity,time,active?'Active':'Resolved']]));
}
function facilityInspect(){
 flatDrawer('Open facility inspections',facilityScope()+flatTable(['Inspection','Area','Status'],[['Ventilation condition','Hot End','Open'],['Dust sensor verification','Batch House','Open'],['Louver position check','Lehr Aisle','Open']]));
}
function facilityChange(field,value){
 if(field==='map')facilityMap=value;
 if(field==='middle')facilityMiddle=Number(value);
 if(field==='bottom')facilityBottom=Number(value);
 if(field==='pressure')facilityPressureRange=Number(value);
 if(field==='runtime')facilityRuntimeRange=Number(value);
 if(field==='alert')facilityAlertScope=value;
 facilityMount();
 $('fac-'+field+'-'+value)?.focus({preventScroll:true});
}
function facilityBars(){
 const values=facilityRuntime.map(x=>x+site-1-(facilityRuntimeRange===8?2:0));
 return values.map((v,i)=>'<button data-chart-reading="'+flatSafe(facilityZones[i]+' · '+v+'% Running · '+(100-v)+'% Standby')+'" onclick="facilityZone('+i+')"><span>'+facilityZones[i]+'</span><span class="fac-bar" aria-hidden="true"><i style="width:'+v+'%"></i></span><b>'+v+'%</b></button>').join('');
}
function facilityPressureSamples(){
 const last=facilityPressure[site];
 return Array.from({length:facilityPressureRange===8?9:13},(_,i,a)=>i).map((i,_,a)=>Number((last-.22*(1-i/(a.length-1))+(i===a.length-1?0:((i*7)%5-2)*.008)).toFixed(2)));
}
function facilityPressureTable(){
 const values=facilityPressureSamples();
 flatDrawer('Baghouse differential pressure',facilityScope()+'<p>Illustrative warning limit 1.60 kPa · High limit 1.80 kPa</p>'+flatTable(['Sample','Differential pressure (kPa)'],values.map((v,i)=>['P'+(i+1),v.toFixed(2)])));
}
function facilityPaint(){
 const c=$('facility-pressure');if(!c)return;
 const w=c.clientWidth,h=c.clientHeight;if(w<45||h<36)return;
 const dp=Math.min(devicePixelRatio,2);c.width=w*dp;c.height=h*dp;const ctx=c.getContext('2d');ctx.scale(dp,dp);
 const l=35,r=w-9,t=9,b=h-19,values=facilityPressureSamples(),x=i=>l+(r-l)*i/(values.length-1),y=v=>b-(b-t)*(v-1);
 ctx.font='10px system-ui';ctx.textAlign='right';ctx.fillStyle='#bdd6e2';
 for(const v of [1,1.2,1.4,1.6,1.8,2]){ctx.beginPath();ctx.strokeStyle=v===1.8?'#f58583':v===1.6?'#f1bd67':'#355463';ctx.setLineDash(v===1.8||v===1.6?[5,4]:[]);ctx.moveTo(l,y(v));ctx.lineTo(r,y(v));ctx.stroke();ctx.fillText(v.toFixed(2),l-4,y(v)+3)}
 ctx.setLineDash([]);
 const trace=()=>{ctx.beginPath();values.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)))};
 trace();ctx.lineTo(r,b);ctx.lineTo(l,b);ctx.closePath();ctx.fillStyle='#17c6d42c';ctx.fill();
 trace();ctx.strokeStyle='#47edf2';ctx.lineWidth=2;ctx.stroke();
 ctx.textAlign='center';ctx.fillStyle='#bfd7e0';for(let i=0;i<values.length;i+=Math.max(1,Math.floor(values.length/5)))ctx.fillText('P'+(i+1),x(i),h-4);
 c.onpointermove=e=>{const i=Math.max(0,Math.min(values.length-1,Math.round((e.offsetX-l)*(values.length-1)/(r-l))));const reading='P'+(i+1)+' · '+values[i].toFixed(2)+' kPa';$('fac-tip').textContent=reading;chartHoverShow(e,reading)};
 c.onpointerleave=()=>{$('fac-tip').textContent='Measured · Warning 1.60 · High 1.80 kPa';chartHoverHide()};
 c.onclick=facilityPressureTable;
}
function facilityMount(){
 const root=$('facility-workspace');if(!root)return;
 const active=facilityAlerts.filter(a=>a[3]), shown=facilityAlerts.map((a,i)=>({a,i})).filter(({a})=>facilityAlertScope==='all'||a[3]);
 const choices=(field,values,current)=>values.map(([v,n])=>'<option value="'+v+'" '+(String(v)===String(current)?'selected':'')+'>'+n+'</option>').join('');
 const control=(field,values,current,label)=>'<select aria-label="'+label+'" onchange="facilityChange(\''+field+'\',this.value)">'+choices(field,values,current)+'</select>';
 const header='<div class="fac-head"><div class="fac-title"><strong>MISR GLASS</strong><h1>Facility</h1></div><div class="fac-links"><button class="active" onclick="facilityChange(\'middle\',0)">Facility</button><button onclick="facilityFan()">Ventilation</button><button onclick="facilityPressureTable()">Air Quality</button><button onclick="facilityInspect()">Inspections</button><button onclick="tab(15)">Reports</button></div><div class="fac-tools"><label>Site <select id="facility-site" onchange="selectSite(Number(this.value));document.getElementById(\'facility-site\').focus()">'+sites.map((s,i)=>'<option value="'+i+'" '+(i===site?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('')+'</select></label><span class="badge">Simulation</span></div></div>';
 const kpis=[['Ventilation available',site===1?'11 / 12':'12 / 12',site===1?'92% available':'100% available'],['Hot zones','2','Sample zones above target'],['Baghouse ΔP',facilityPressure[site].toFixed(2)+' kPa','High limit 1.80 kPa'],['Dust alarms',String(active.filter(a=>a[1].startsWith('Dust')).length),'Active sample alarms'],['Open inspections','3','Illustrative work items']];
 const metrics='<div class="fac-kpis">'+kpis.map(([name,value,note],i)=>'<div class="fac-kpi" data-warn="'+(i===1||i===3)+'"><span>'+name+'</span><strong>'+value+'</strong><small>'+note+'</small></div>').join('')+'</div>';
 const compact='<div class="fac-compact">'+[['middle','Floor plan',0],['middle','Fan matrix',1],['bottom','Baghouse',0],['bottom','Runtime',1],['bottom','Alerts',2]].map(([key,n,i])=>'<button id="fac-'+key+'-'+i+'" aria-pressed="'+((key==='middle'?facilityMiddle:facilityBottom)===i)+'" onclick="facilityChange(\''+key+'\','+i+')">'+n+'</button>').join('')+'</div>';
 const temp=facilityMap==='Temperature';
 const floor='<section class="fac-panel '+(facilityMiddle===0?'fac-mobile-show':'')+'"><div class="fac-panel-head"><h2>Facility floor plan · '+flatSafe(sites[site][0])+'</h2><div class="fac-actions">'+['Temperature','Humidity'].map(n=>'<button id="fac-map-'+n+'" class="'+(n===facilityMap?'active':'')+'" aria-pressed="'+(n===facilityMap)+'" onclick="facilityChange(\'map\',\''+n+'\')">'+n+'</button>').join('')+'</div></div><div class="fac-floor-body"><div class="fac-floor '+(temp?'is-temp':'is-humidity')+'" aria-label="'+facilityMap+' zone view"><div class="fac-zones">'+facilityZones.map((n,i)=>'<button style="--humidity:hsl('+(220-i*9)+' 50% '+(24+i*4)+'%)" onclick="facilityZone('+i+')" title="'+n+' · '+(temp?facilityTemperatures[i]+' °C':facilityHumidity[i]+'% RH')+'">'+(temp?'':n)+'<small>'+(temp?facilityTemperatures[i]+(site-1)*2+' °C':facilityHumidity[i]+(site-1)*2+'% RH')+'</small><span class="fac-zone-sr">'+(temp?n:'')+'</span></button>').join('')+'</div></div><div class="fac-scale '+(temp?'':'humidity')+'"><strong>'+facilityMap+' '+(temp?'(°C)':'(% RH)')+'</strong><i aria-hidden="true"></i><span>'+(temp?'20 · 100 · 400 · 800 · 1,200':'20 · 30 · 40 · 50 · 60')+'</span><small>Illustrative floor plan</small></div></div></section>';
 const matrix='<section class="fac-panel '+(facilityMiddle===1?'fac-mobile-show':'')+'"><div class="fac-panel-head"><h2>Fan &amp; louver matrix</h2></div><div class="fac-main-content"><table class="fac-matrix"><thead><tr><th>Equipment</th><th>State</th><th>Feedback</th><th>Mode</th></tr></thead><tbody>'+facilityFans.map(([name,state,value,mode],i)=>'<tr><td><button onclick="facilityFan('+i+')">'+name+'</button></td><td class="'+(i===3?'fac-warn':'fac-good')+'">● '+state+'</td><td>'+value+'</td><td>'+mode+'</td></tr>').join('')+'</tbody></table><div class="fac-actions"><button onclick="facilityFan()">Open faceplate</button></div></div></section>';
 const pressure='<section class="fac-panel '+(facilityBottom===0?'fac-mobile-show':'')+'"><div class="fac-panel-head"><h2>Baghouse differential pressure</h2>'+control('pressure',[[8,'Last 8 hours'],[24,'Last 24 hours']],facilityPressureRange,'Pressure time range')+'<button onclick="facilityPressureTable()">View data</button></div><div class="fac-time"><canvas id="facility-pressure" aria-hidden="true"></canvas><p class="fac-tip" id="fac-tip" role="status">Measured · Warning 1.60 · High 1.80 kPa</p></div></section>';
 const runtime='<section class="fac-panel '+(facilityBottom===1?'fac-mobile-show':'')+'"><div class="fac-panel-head"><h2>Ventilation runtime by zone</h2>'+control('runtime',[[24,'Last 24 hours'],[8,'Last 8 hours']],facilityRuntimeRange,'Ventilation runtime range')+'</div><div class="fac-main-content"><div class="fac-runtime">'+facilityBars()+'</div><small class="fg-sub">Running % · Remaining time in standby</small></div></section>';
 const alerts='<section class="fac-panel '+(facilityBottom===2?'fac-mobile-show':'')+'"><div class="fac-panel-head"><h2>Facility alerts by priority</h2>'+control('alert',[['active','Active only'],['all','All alerts']],facilityAlertScope,'Alert scope')+'</div><div class="fac-main-content"><div class="fac-alert-totals">'+['High','Medium','Low'].map((p,i)=>{const n=shown.filter(({a})=>a[0]===p).length;return '<div data-chart-reading="'+p+' · '+n+' Alerts"><span>'+p+'</span><span class="fac-bar" aria-hidden="true"><i style="width:'+n*33+'%;background:'+['#ed797e','#f4bc68','#668698'][i]+'"></i></span><b>'+n+'</b></div>'}).join('')+'</div><div class="fac-alerts">'+shown.map(({a,i})=>'<button onclick="facilityAlert('+i+')"><span class="'+(a[0]==='High'?'fac-high':a[0]==='Medium'?'fac-warn':'')+'">'+flatSafe(a[1])+'</span><span>'+a[2]+'</span></button>').join('')+'</div></div></section>';
 root.innerHTML=header+metrics+compact+'<div class="fac-middle">'+floor+matrix+'</div><div class="fac-bottom">'+pressure+runtime+alerts+'</div>';requestAnimationFrame(facilityPaint);
}
const facilityPreviousRender=render;
render=function(){
 document.body.classList.toggle('facility-viewport',page===9);
 if(page===9){
  const current=page;page=8;try{facilityPreviousRender()}finally{page=current}
  document.body.classList.remove('factory-viewport');
  $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(9)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  $('main').innerHTML='<div id="facility-workspace" class="fac-page"></div>';facilityMount();
 }else facilityPreviousRender();
 const workspace=page!==0;
 document.body.classList.toggle('workspace-top-nav',workspace);
 if(workspace){
  $('nav').hidden=false;
  const nav=$('nav'),active=nav.querySelector('[aria-current="page"]');
  if(active)nav.scrollLeft=Math.max(0,active.offsetLeft-nav.clientWidth/2);
 }
};
window.addEventListener('resize',facilityPaint);
render();
