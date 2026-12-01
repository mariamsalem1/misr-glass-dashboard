'use strict';
const fcColors=['#4beaf0','#f8c378','#91a9bb'];
const fcTimes=Array.from({length:9},(_,i)=>String(i+8).padStart(2,'0')+':00');
function fcPercent(minutes){return minutes/480*100}
function fcStats(index=site){
 const items=factoryLines(index),capacity=items.reduce((n,l)=>n+l.capacity,0);
 const last=[.97,31/30,.95][index],progress=[.06,.19,.33,.49,.62,.72,.82,.93,last];
 const planned=fcTimes.map((_,i)=>Math.round(capacity*i/8)),measured=progress.map(n=>Math.round(capacity*n));
 const timing=[[400,35,45],[410,70,0],[388,60,32]];
 return {items,capacity,planned,measured,availability:items.map((item,i)=>({item,times:timing[i%timing.length]}))};
}
function fcOutputDetails(){
 const {planned,measured}=fcStats();
 flatDrawer('Output vs plan','<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulated shift output</p>'+flatTable(['Time','Measured (m²)','Plan (m²)','Variance (m²)'],fcTimes.map((time,i)=>[time,opsN(measured[i]),opsN(planned[i]),opsN(measured[i]-planned[i])])));
}
function fcAvailabilityDetails(i){
 const row=fcStats().availability[i];if(!row)return;
 flatDrawer(row.item.name+' · Availability','<p class="fg-sub">Day shift · Simulation</p>'+flatTable(['State','Minutes','Share of shift'],['Running','Changeover','Idle'].map((n,j)=>[n,row.times[j],opsN(fcPercent(row.times[j]),1)+'%'])));
}
function fcShiftDetail(i){
 if(i===2&&opsPressureAlert()){opsOpenAir();return}
 if(i===4){factoryJump(11);return}
 const labels=['Shift start','Planned changeover','Utilities check','Mid-shift check','Dispatch window','Shift end'];
 const times=['08:00','10:00',opsPressureAlert()?'10:24':'11:00','12:00','14:00','16:00'];
 flatDrawer(labels[i],flatTable(['Time','Site','Record'],[[times[i],sites[site][0],'Simulation']]));
}
function fcDraw(){
 const c=$('fc-output');if(!c)return;
 const w=c.clientWidth,h=c.clientHeight;if(w<60||h<40)return;
 const dp=Math.min(devicePixelRatio,2);c.width=w*dp;c.height=h*dp;const ctx=c.getContext('2d');ctx.scale(dp,dp);
 const stats=fcStats(),max=Math.max(1,stats.capacity,stats.measured.at(-1))*1.09,L=39,R=w-19,T=9,B=h-19;
 const x=i=>L+(R-L)*i/8,y=v=>B-v/max*(B-T);
 ctx.font='10px system-ui';ctx.fillStyle='#c9e3eb';ctx.textAlign='right';
 for(let i=0;i<=4;i++){const t=max*i/4,py=y(t);ctx.beginPath();ctx.strokeStyle='#426171';ctx.moveTo(L,py);ctx.lineTo(R,py);ctx.stroke();ctx.fillText(t?Math.round(t/1000)+'k':'0',L-4,py+3)}
 function plot(values,color,dashes){
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.setLineDash(dashes);ctx.beginPath();values.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)));ctx.stroke();ctx.setLineDash([]);
  if(!dashes.length)values.forEach((v,i)=>{ctx.beginPath();ctx.arc(x(i),y(v),2.7,0,Math.PI*2);ctx.fill()});
 }
 plot(stats.planned,'#b2d7e4',[4,4]);plot(stats.measured,'#54e9ee',[]);
 ctx.fillStyle='#c9e3eb';ctx.textAlign='center';fcTimes.forEach((v,i)=>{if(i%2===0)ctx.fillText(v,x(i),h-4)});
 const tip=$('fc-output-tip'),original=tip.textContent;
 c.onpointermove=e=>{const i=Math.max(0,Math.min(8,Math.round((e.offsetX-L)*8/(R-L))));const reading=fcTimes[i]+' · '+opsN(stats.measured[i])+' measured / '+opsN(stats.planned[i])+' planned m²';tip.textContent=reading;chartHoverShow(e,reading)};
 c.onpointerleave=()=>{tip.textContent=original;chartHoverHide()};
 c.onclick=fcOutputDetails;
}

const hqZones=[['Administration',42,60],['Sales & Distribution',28,36],['Shared Services',21,32],['Meeting Suites',12,24]];
const hqTickets=[
 ['HVAC Comfort Check','Facilities','In Progress','Normal'],['Guest Wi-Fi Coverage','IT Services','Open','Normal'],
 ['Reception Reader Check','Security','In Progress','High'],['Meeting Room Display','IT Services','Open','Normal']
];
const hqEnergy=[['HVAC',438],['Lighting',180],['IT & Plug Loads',162],['Other Building Loads',65]];
function hqDetail(section){
 const views={
  workplace:['Workplace Occupancy',['Office Area','Occupied Seats','Seat Capacity'],hqZones],
  service:['Office Service Desk',['Request','Team','Status','Priority'],hqTickets],
  energy:['Office Electricity Today',['End Use','Consumption (kWh)'],hqEnergy],
  plants:['Plant Coordination',['Site','Dashboard Role'],egyptManufacturingSites.map(index=>[sites[index][0],'Manufacturing Site'])]
 };
 const [heading,columns,rows]=views[section];
 flatDrawer(heading,'<p class="fg-sub">Nasr City Head Office · Simulation</p>'+flatTable(columns,rows));
}
function hqOverview(switcher){
 const used=hqZones.reduce((sum,[,count])=>sum+count,0),seats=hqZones.reduce((sum,[,,count])=>sum+count,0);
 const energy=hqEnergy.reduce((sum,[,value])=>sum+value,0);
 const metric=(label,value,unit='')=>'<div><small>'+label+'</small><strong>'+value+'</strong><small>'+unit+'</small></div>';
 const panel=(title,content,key)=>'<section class="fc-panel"><div class="fc-panel-title"><h2>'+title+'</h2><button onclick="hqDetail(\''+key+'\')">View Data</button></div>'+content+'</section>';
 const bars=(rows,max,unit)=>'<div class="hq-bars">'+rows.map(([label,value,detail])=>'<div data-chart-reading="'+flatSafe(label+' · '+detail)+'"><span>'+flatSafe(label)+'</span><strong>'+chartReading(value,unit)+'</strong><i style="--hq-fill:'+100*value/max+'%"></i></div>').join('')+'</div>';
 const workplace=panel('Workplace Occupancy',bars(hqZones.map(([area,count,cap])=>[area,Math.round(100*count/cap),count+' / '+cap+' Seats']),100,'%'),'workplace');
 const service=panel('Open Service Requests','<div class="fc-alerts">'+hqTickets.map(([name,team,status,priority])=>'<button data-warning="'+(priority==='High')+'" onclick="hqDetail(\'service\')"><b>'+name+'</b><small>'+team+' · '+status+' · '+priority+' Priority</small></button>').join('')+'</div>','service');
 const power=panel('Office Electricity Today',bars(hqEnergy.map(([name,value])=>[name,value,chartReading(value,'kWh')]),energy,'kWh'),'energy');
 const plants=panel('Plant Coordination','<div class="fc-alerts">'+egyptManufacturingSites.map(index=>'<button onclick="factoryChoose('+index+')"><b>'+flatSafe(sites[index][0])+'</b><small>Open Plant Overview</small></button>').join('')+'</div>','plants');
 const art='<figure class="fc-art-wrap"><div class="fc-art" data-site="2" aria-label="Illustrative Nasr City Head Office"><button class="fc-hall-pin" style="left:25%;top:8%" onclick="hqDetail(\'workplace\')">Workplace</button><button class="fc-utility-pin" style="left:87%;top:11%" onclick="hqDetail(\'energy\')">Building Energy</button></div><figcaption><strong>Nasr City Head Office</strong> · Illustrative Site Model</figcaption></figure>';
 return '<div class="fc-heading"><strong>MISR GLASS <small> / CORPORATE</small></strong><h1>Head Office Overview</h1><span class="badge">Simulation</span></div>'+switcher+
   '<div class="fc-layout"><div class="fc-column">'+workplace+service+'</div><div class="fc-center hq-center"><div class="fc-status" aria-label="Head Office KPIs">'+
   metric('Occupied Seats',used+' / '+seats)+metric('Open Requests',hqTickets.length)+metric('Electricity Today',opsN(energy),'kWh')+'</div>'+art+
   '<div class="fc-actions">'+[['Workplace','workplace'],['Service Desk','service'],['Building Energy','energy']].map(([label,key])=>'<button onclick="hqDetail(\''+key+'\')">'+label+'</button>').join('')+
   '</div></div><div class="fc-column">'+power+plants+'</div></div>';
}

factoryMount=function(){
 const root=$('factory-workspace');if(!root)return;
 const switcher='<div class="fc-sites" aria-label="Dashboard sites">'+sites.map((x,i)=>'<button id="factory-site-'+i+'" aria-pressed="'+(site===i)+'" onclick="factoryChoose('+i+')">'+flatSafe(x[0])+'</button>').join('')+'</div>';
 if(site===2){root.className='factory-console';root.innerHTML=hqOverview(switcher);return}
 const s=sites[site],stats=fcStats(),alert=opsPressureAlert();
 const area=flatSafe(s[0]),capacityMax=Math.max(1,...stats.items.map(l=>l.capacity)),variance=stats.capacity?100*(stats.measured.at(-1)/stats.capacity-1):0;
 const title='<div class="fc-heading"><strong>MISR GLASS <small> / FLAT GLASS</small></strong><h1>Factory Overview</h1><span class="badge">Simulation</span></div>';
 const capacity='<section class="fc-panel"><div class="fc-panel-title"><h2>Capacity by line</h2><small>m²/day</small></div><div class="fc-capacity">'+stats.items.map(l=>'<button data-chart-reading="'+flatSafe(l.name+' · '+chartReading(l.capacity,'m²/day'))+'" onclick="factoryOpenProduction('+l.index+')" aria-label="'+flatSafe(l.name)+' · '+opsN(l.capacity)+' m²/day"><span>'+flatSafe(l.id)+'</span><span class="fc-capacity-track" aria-hidden="true"><i style="width:'+l.capacity/capacityMax*100+'%"></i></span><b>'+opsN(l.capacity)+'</b></button>').join('')+'</div></section>';
 const alerts='<section class="fc-panel"><div class="fc-panel-title"><h2>Operational alerts</h2></div><div class="fc-alerts">'+(alert?'<button data-warning="true" onclick="opsOpenAir()"><b>⚠ Utilities · Low compressed-air pressure</b><small>5.9 bar · 0.6 below demo threshold</small></button>':'<p class="fg-sub">No open simulated utility alerts.</p>')+'<button onclick="fcShiftDetail(1)"><b>Planned changeover</b><small>10:00 · Sample shift event</small></button><button onclick="fcShiftDetail(3)"><b>Mid-shift check</b><small>12:00 · Sample shift event</small></button></div></section>';
 const centerKpis='<div class="fc-status" aria-label="Selected site indicators"><div><small>Site lines</small><strong>'+stats.items.length+'</strong></div><div><small>Rated capacity</small><strong>'+opsN(stats.capacity)+'</strong><small>m²/day</small></div><div><small>Utility alerts</small><strong class="'+(alert?'fc-warn':'')+'">'+Number(alert)+'</strong></div></div>';
 const productionPin=site===1?'left:23.5%;top:7.5%;width:18%;height:8%':'left:25%;top:8%',utilsPin=site===1?'left:89.3%;top:10.8%;width:12%;height:8%':'left:87%;top:11%';
 const art='<figure class="fc-art-wrap"><div class="fc-art" data-site="'+site+'" style="'+factoryTileStyle(site)+'" aria-label="'+area+' Illustrative Site Model"><button class="fc-hall-pin" style="'+productionPin+'" onclick="factoryJump('+(site===2?9:2)+')">'+(site===2?'Head Office':'Production Hall')+'</button><button class="fc-utility-pin" style="'+utilsPin+'" onclick="factoryJump(3)">Utilities</button></div><figcaption><strong>'+area+'</strong> · Illustrative Site Model</figcaption></figure>';
 const shiftLabels=['Shift start','Changeover',alert?'Utility alert':'Utilities check','Mid-shift check','Dispatch window','Shift end'];
 const shiftTimes=['08:00','10:00',alert?'10:24':'11:00','12:00','14:00','16:00'];
 const shift='<section class="fc-panel"><div class="fc-panel-title"><h2>Shift timeline</h2><small>Day shift · 08:00–16:00</small></div><div class="fc-time">'+shiftLabels.map((label,i)=>'<button data-warning="'+(i===2&&alert)+'" onclick="fcShiftDetail('+i+')"><b>'+shiftTimes[i]+'</b><span>'+label+'</span></button>').join('')+'</div></section>';
 const actions='<div class="fc-actions">'+[['Production',2],['Utilities',3],['Dispatch',11]].map(([label,id])=>'<button onclick="factoryJump('+id+')">'+label+'</button>').join('')+'</div>';
 const output='<section class="fc-panel"><div class="fc-panel-title"><h2>Output vs plan</h2><button onclick="fcOutputDetails()">View data</button></div><div class="fc-legend"><span><i style="--fc-color:#54e9ee"></i>Measured output</span><span><i style="--fc-color:#b2d7e4"></i>Planned output</span></div><canvas class="fc-output" id="fc-output" aria-hidden="true"></canvas><p class="fc-output-tip" id="fc-output-tip" role="status">'+opsN(stats.measured.at(-1))+' measured / '+opsN(stats.capacity)+' planned m² · '+(variance>0?'+':'')+opsN(variance,1)+'%</p></section>';
 const availability='<section class="fc-panel"><div class="fc-panel-title"><h2>Line availability</h2><small>08:00–16:00</small></div><div class="fc-legend">'+['Running','Changeover','Idle'].map((n,i)=>'<span><i style="--fc-color:'+fcColors[i]+'"></i>'+n+'</span>').join('')+'</div><div class="fc-availability">'+stats.availability.map(({item,times},i)=>'<button onclick="fcAvailabilityDetails('+i+')" aria-label="'+flatSafe(item.name)+' · '+times[0]+' minutes running"><b>'+flatSafe(item.id)+'</b><span class="fc-availability-bar" aria-hidden="true">'+times.map((t,j)=>'<i data-chart-reading="'+flatSafe(item.name+' · '+['Running','Changeover','Idle'][j]+' '+chartReading(t,'min'))+'" style="width:'+fcPercent(t)+'%;--fc-color:'+fcColors[j]+'"></i>').join('')+'</span></button>').join('')+'</div></section>';
 root.className='factory-console';
 root.innerHTML=title+switcher+'<div class="fc-layout"><div class="fc-column">'+capacity+alerts+'</div><div class="fc-center">'+centerKpis+art+shift+actions+'</div><div class="fc-column">'+output+availability+'</div></div>';
 requestAnimationFrame(fcDraw);
};
function supplyScrollTo(id){$(id)?.scrollIntoView({block:'nearest',behavior:'auto'});$(id)?.focus({preventScroll:true})}
opsSupplyView=function(){
 const stock=supplyStock(),orders=supplyDemand(),scheduled=orders.filter(o=>o.day),short=stock.filter(([,d,t])=>d<t).length;
 const requested=orders.reduce((n,o)=>n+o.q,0),planned=scheduled.reduce((n,o)=>n+o.q,0);
 const mode='<label>Demand mode <select id="ops-supply-mode" onchange="supplyModeChange(this.value)">'+[['all','All demand'],['Make to order','Make to order'],['Make to stock','Make to stock']].map(([v,n])=>'<option value="'+v+'" '+(supplyMode===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const stages=[['Inbound materials','01',stock.length+' material groups',short?short+' below coverage target':'All groups at or above stock coverage target','Review stock','supply-stock'],['Production allocation','02',opsN(planned)+' m² scheduled',scheduled.length+' of '+orders.length+' work orders scheduled','Review commitments','supply-orders'],['Customer demand','03',opsN(requested)+' m² requested','Glass area requested across the selected demand mode','Open dispatch','dispatch']];
 const route='<div class="supply-route">'+stages.map(([n,step,kpi,note,btn,id])=>'<section class="supply-stage"><small>'+step+'</small><h2>'+n+'</h2><strong>'+kpi+'</strong><p>'+note+'</p><button onclick="'+(id==='dispatch'?'tab(11)':'supplyScrollTo(\''+id+'\')')+'">'+btn+'</button></section>').join('')+'</div>';
 const stockCards='<section class="supply-panel" id="supply-stock" tabindex="-1"><h2>Stock coverage and supplier acceptance</h2><div class="supply-stock-grid">'+stock.map(([n,d,t,p],i)=>'<button onclick="supplyDetail('+i+')"><strong>'+n+'</strong><b>'+d+' days</b><span class="supply-meter"><progress data-chart-reading="'+flatSafe(n+' · '+d+' Days · Target '+t+' Days')+'" max="30" value="'+d+'" aria-label="'+n+' coverage '+d+' days on a 30-day scale"></progress><i style="left:'+t/30*100+'%" aria-hidden="true"></i></span><small>Target '+t+' days · '+p+'% supplier acceptance</small></button>').join('')+'</div></section>';
 const list=orders.length?opsTable(['Work order','Demand mode','Requested','Due / run','Schedule status'],orders.map(o=>['<button onclick="supplyWorkOrder('+o.id+')">WO-'+o.id+'</button>',flatSafe(o.m),opsN(o.q)+' m²',o.d+' / '+(o.day??'—'),opsTag(o.status,o.status==='Feasible'?'good':'warn')])):'<p class="fg-sub">No work orders match these filters.</p>';

 const dueDays=[...new Set(orders.map(order=>order.d))].sort((a,b)=>a-b);
 const commitments=dueDays.map(day=>{
  const due=orders.filter(order=>order.d===day);
  const covered=due.filter(order=>order.day&&order.day<=day).reduce((sum,order)=>sum+order.q,0);
  return [day,covered,due.reduce((sum,order)=>sum+order.q,0)-covered];
 });
 const demandMax=Math.max(1,...commitments.map(([,covered,risk])=>covered+risk));
 const demandByDay=commitments.length?'<div class="supply-due-list">'+commitments.map(([day,covered,risk])=>
  '<div class="supply-due-row"><strong>Day '+day+'</strong><span class="supply-due-track">'+
  [[covered,'Covered'],[risk,'At Risk']].map(([value,label])=>'<i data-chart-reading="Day '+day+' · '+label+' '+chartReading(value,'m²')+'" style="width:'+100*value/demandMax+'%"></i>').join('')+
  '</span><b>'+chartReading(covered+risk,'m²')+'</b></div>'
 ).join('')+'</div><div class="supply-due-legend"><span>Covered By Due Day</span><span>At Risk</span></div>':'<p class="fg-sub">No demand in the selected scope.</p>';

 return opsNewHead('Supply Chain','COORDINATION / MATERIAL TO DISPATCH',mode)+route+stockCards+'<section class="supply-panel" id="supply-orders" tabindex="-1"><h2>Order commitments</h2>'+list+'</section><section class="supply-panel"><h2>Demand Coverage By Due Day</h2>'+demandByDay+'</section>';
};
window.addEventListener('resize',fcDraw);
render();

