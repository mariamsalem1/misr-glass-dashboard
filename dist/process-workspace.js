'use strict';
let procPillar=2,procMobileChart=0,procMenu=false;
const procStages=[
 ['Batch & melt','Batch feed is blended and melted into a continuous supply of glass.','Furnace pull','Crown temperature'],
 ['Tin bath','The ribbon floats on molten tin as it is formed to the required thickness.','Ribbon speed','Mean thickness'],
 ['Annealing lehr','Temperature zones gradually cool the ribbon to reduce residual stress.','Lehr exit temperature','Cooling profile'],
 ['Optical inspection','Scanners inspect the ribbon for optical and surface defects.','Mean thickness','Quality records'],
 ['Scoring & breakout','The ribbon is scored and separated into sheets.','Ribbon speed','Schedule status'],
 ['Sheet stacking','Finished sheets are transferred to racks for staging.','Schedule status','Finished sheets']
];
const procMetrics=[['Furnace pull','t/day',[612,650,592],0],['Crown temperature','°C',[1562,1580,1569],0],['Ribbon speed','m/min',[13.9,14.5,13.6],1],['Mean thickness','mm',[4.01,4.02,4.03],2],['Lehr exit temperature','°C',[94,92,96],0]];
const procFormat=(n,d=0)=>n.toLocaleString('en',{minimumFractionDigits:d,maximumFractionDigits:d});
const procStatuses=['Feasible','Due date at risk','Split lot required','Outside horizon'];
const procColors=['#29e5f5','#79e8df','#a3a1ff','#ffc66b'];
function procSeries(which=site){
 const thickness=procMetrics[3][2][which],exit=procMetrics[4][2][which];
 return [
  {name:'Ribbon thickness trend',unit:'mm',labels:['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'],values:[-.02,-.005,-.017,.006,-.010,-.016,.009,-.011,0].map(v=>Number((thickness+v).toFixed(3))),target:Array(9).fill(4),min:3.9,max:4.1,band:[3.95,4.05]},
  {name:'Lehr cooling profile',unit:'°C',labels:['Zone A','Zone B','Zone C','Zone D','Zone E','Zone F'],values:[557,451,367,270,174,exit],target:[550,444,355,265,165,90],min:60,max:620}
 ];
}
function procOrders(){return schedule().filter(o=>lines[o.l]?.[2]===sites[site][0])}
function procStage(i){
 const [name,desc]=procStages[i];
 const readings=procMetrics.filter(([n])=>procStages[i].slice(2).includes(n)).map(([n,u,v,d])=>[n,procFormat(v[site],d)+' '+u]);
 if(i===2)readings.push(['Cooling zones',String(procSeries()[1].labels.length)]);
 if(i===3)readings.push(['Inspection records','Open Quality']);
 if(i>=4)readings.push(['Scheduled jobs',String(procOrders().filter(o=>o.day).length)]);
 if(i===5)readings.push(['Scheduled glass area',procFormat(procOrders().filter(o=>o.day).reduce((n,o)=>n+o.q,0))+' m²']);
 flatDrawer(name,'<p class="fg-sub">'+flatSafe(sites[site][0])+' · Float-glass process reference · Simulation</p><p>'+flatSafe(desc)+'</p><h3>Process readings</h3>'+flatTable(['Measure','Value'],readings)+(i>=3?'<div class="fg-tabs"><button onclick="this.closest(\'dialog\').close();tab(6)">Quality</button><button onclick="this.closest(\'dialog\').close();view=0;tab(1)">Production planning</button></div>':''));
}
function procPillarOpen(i){
 procPillar=i;procMount();
 if(i===0){flatDrawer('Batch execution','<p class="fg-sub">Float-process simulation · '+flatSafe(sites[site][0])+'</p>'+flatTable(['Stage','Measure','Sample'],[['Batch & melt','Furnace pull',procMetrics[0][2][site]+' t/day'],['Batch & melt','Crown temperature',procMetrics[1][2][site]+' °C'],['Tin bath','Ribbon speed',procMetrics[2][2][site]+' m/min']]));}
 if(i===1){flatDrawer('Flow constraints & handover','<p class="fg-sub">Review current demo orders and document line constraints in the work-order SOP.</p>'+flatTable(['Order','Run day','Schedule status'],procOrders().map(o=>['WO-'+o.id,o.day??'Unscheduled',o.status]))+'<div class="fg-tabs"><button onclick="this.closest(\'dialog\').close();view=0;tab(1)">Open production planning</button></div>');}
}
function procDetails(i){
 if(i===2){
  const rows=procOrders().map(o=>['WO-'+o.id,o.d,o.day??'Unscheduled',o.status]);
  flatDrawer('Schedule status · '+sites[site][0],(rows.length?flatTable(['Order','Due day','Run day','Status'],rows):'<p>No simulated work orders for this site.</p>')+'<div class="fg-tabs"><button onclick="this.closest(\'dialog\').close();view=0;tab(1)">Open production planning</button></div>');
  return;
 }
 const s=procSeries()[i];flatDrawer(s.name,flatTable(['Sample','Measured ('+s.unit+')','Target ('+s.unit+')'],s.labels.map((l,j)=>[l,s.values[j],s.target[j]])));
}
function procChartTab(i){procMobileChart=i;procMount();$('proc-chart-tab-'+i)?.focus({preventScroll:true})}
function procToggle(force){
 procMenu=force??!procMenu;
 const nav=$('nav'),button=$('proc-menu');nav.hidden=!procMenu;
 button.setAttribute('aria-expanded',String(procMenu));
 button.textContent=procMenu?'Close navigation':'☰ Navigation';
 if(procMenu)nav.querySelector('button[aria-current="page"]')?.focus();else button.focus();
}
function procMount(){
 const root=$('process-workspace');if(!root)return;
 const orders=procOrders(),counts=procStatuses.map(s=>orders.filter(o=>o.status===s).length),total=orders.length;let n=0;
 const conic=total?'conic-gradient('+counts.map((v,i)=>{const start=n;n+=100*v/total;return procColors[i]+' '+start+'% '+n+'%'}).join(',')+')':'#355469';
 const top='<div class="proc-head"><div class="proc-tools"><button id="proc-menu" aria-controls="nav" aria-expanded="'+procMenu+'" onclick="procToggle()">'+(procMenu?'Close navigation':'☰ Navigation')+'</button><span class="proc-brand"><span aria-hidden="true">◢◢</span> MISR GLASS</span><h1>Process</h1><select id="proc-site" aria-label="Site" onchange="selectSite(Number(this.value));document.getElementById(\'proc-site\').focus()">'+sites.map((s,i)=>'<option value="'+i+'" '+(i===site?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('')+'</select><span class="badge">Simulation</span></div><small class="proc-type">Flat Float Glass Sheets (ألواح زجاج مسطح)</small></div>';
 const kpis='<div class="proc-kpis" aria-label="Process readings">'+procMetrics.map(([name,unit,values,d])=>'<div class="proc-kpi"><span>'+name+'</span><strong>'+procFormat(values[site],d)+' '+unit+'</strong></div>').join('')+'</div>';
 const tabs='<div class="proc-tabs" aria-label="Process pillars">'+['Batch execution','Flow constraints & handover','Process quality'].map((label,i)=>'<button class="'+(i===procPillar?'active':'')+'" aria-pressed="'+(i===procPillar)+'" onclick="procPillarOpen('+i+')">'+flatSafe(label)+'</button>').join('')+'</div>';
 const hero='<section class="proc-hero" aria-label="Float line process"><div class="proc-art" role="img" aria-label="Illustrative float-glass production equipment, from furnace to sheet stacking"></div><h2>Float line process</h2><div class="proc-stage-controls">'+procStages.map(([label],i)=>'<button onclick="procStage('+i+')">'+(i+1)+' · '+flatSafe(label)+'</button>').join('')+'</div></section>';
 const names=[...procSeries().map(s=>s.name),'Schedule status'];
 const mobile='<div class="proc-compact-tabs" aria-label="Process charts">'+['Thickness','Lehr cooling','Schedule'].map((s,i)=>'<button id="proc-chart-tab-'+i+'" class="'+(procMobileChart===i?'active':'')+'" aria-pressed="'+(procMobileChart===i)+'" onclick="procChartTab('+i+')">'+s+'</button>').join('')+'</div>';
 const chartHead=i=>'<div class="proc-chart-head"><h2>'+names[i]+'</h2><button onclick="procDetails('+i+')">View data</button></div>';
 const trend=names.slice(0,2).map((_,i)=>'<section class="proc-chart '+(procMobileChart===i?'proc-current':'')+'">'+chartHead(i)+'<canvas id="proc-chart-'+i+'" aria-hidden="true"></canvas><small id="proc-tip-'+i+'" role="status">'+(i===0?'Measured · Target 4.00 mm · Tolerance ±0.05 mm':'Measured · Dashed target')+'</small></section>').join('');
 const status='<section class="proc-chart '+(procMobileChart===2?'proc-current':'')+'">'+chartHead(2)+'<div class="proc-status"><div class="proc-ring" data-chart-reading="'+flatSafe(procStatuses.map((name,i)=>dashboardTitleCase(name)+' '+counts[i]).join(' · '))+'" style="background:'+conic+'"><div><strong>'+counts[0]+'</strong>Feasible</div></div><div class="proc-legend">'+procStatuses.map((s,i)=>'<span><i class="proc-dot" style="--dot:'+procColors[i]+'"></i>'+s+' · '+counts[i]+'</span>').join('')+'</div></div></section>';
 root.innerHTML=top+kpis+tabs+hero+mobile+'<div class="proc-bottom">'+trend+status+'</div>';
 requestAnimationFrame(procPaint);
}
function procPaint(){
 procSeries().forEach((s,i)=>{
  const c=$('proc-chart-'+i);if(!c)return;
  const w=c.clientWidth,h=c.clientHeight;if(w<40||h<32)return;
  const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);x.font='10px system-ui';
  const left=39,right=w-10,top=8,end=h-21;
  const px=j=>left+(right-left)*j/(s.labels.length-1),py=v=>end-(v-s.min)*(end-top)/(s.max-s.min);
  if(s.band){x.fillStyle='#3c93a754';x.fillRect(left,py(s.band[1]),right-left,py(s.band[0])-py(s.band[1]))}
  x.textAlign='right';x.fillStyle='#c5dce4';
  for(let j=0;j<=4;j++){const v=s.min+(s.max-s.min)*j/4,y=py(v);x.strokeStyle='#345666';x.beginPath();x.moveTo(left,y);x.lineTo(right,y);x.stroke();x.fillText(procFormat(v,i===0?2:0),left-5,y+3)}
  function plot(values,color,dash){x.strokeStyle=color;x.lineWidth=2;x.setLineDash(dash);x.beginPath();values.forEach((v,j)=>j?x.lineTo(px(j),py(v)):x.moveTo(px(j),py(v)));x.stroke();x.setLineDash([])}
  plot(s.target,'#c4d3dc',[4,4]);plot(s.values,'#28e2f1',[]);
  x.fillStyle='#c5dce4';x.textAlign='center';s.labels.forEach((l,j)=>{if(w>330||j%2===0)x.fillText(dashboardTitleCase(l),px(j),h-6)});
  c.onpointermove=e=>{const j=Math.min(s.labels.length-1,Math.max(0,Math.round((e.offsetX-left)*(s.labels.length-1)/(right-left))));const reading=s.labels[j]+' · Measured '+s.values[j]+' '+s.unit+' · Target '+s.target[j]+' '+s.unit;$('proc-tip-'+i).textContent=reading;chartHoverShow(e,reading)};
  c.onpointerleave=()=>{$('proc-tip-'+i).textContent=i===0?'Measured · Target 4.00 mm · Tolerance ±0.05 mm':'Measured · Dashed target';chartHoverHide()};
 });
}
const processBeforeRender=render;
render=function(){
 document.body.classList.toggle('process-viewport',page===10);
 if(page!==10){procMenu=false;processBeforeRender();return}
 const current=page;page=8;try{processBeforeRender()}finally{page=current}
 const nav=$('nav');
 nav.querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(10)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 nav.hidden=!procMenu;
 $('main').innerHTML='<div id="process-workspace" class="proc-page"></div>';procMount();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&page===10&&procMenu&&!$('flat-drawer')?.open){e.preventDefault();procToggle(false)}});
window.addEventListener('resize',procPaint);
render();

