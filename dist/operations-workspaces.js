'use strict';
const opsWorkspaces={5:'Access Control',9:'Facility',14:'Supply Chain'};
const opsChartPalette=['#6ddec9','#ffbf79','#8fb8fa'];
const opsN=(n,d=0)=>n.toLocaleString('en',{maximumFractionDigits:d});
let accessEventFilter='All',supplyMode='all',facilityZoneMode='Temperature';
function opsNewSiteOptions(){
 return sites.map((s,i)=>'<option value="'+i+'" '+(site===i?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('');
}
function opsNewHead(title,kicker,controls=''){
 return '<div class="ops-focus-title"><div><span class="fg-kicker">'+kicker+'</span><h1>'+title+'</h1></div><div class="ops-focus-controls"><label>Site <select id="ops-workspace-site" onchange="opsSetScope(this.value);selectSite(Number(this.value));document.getElementById(\'ops-workspace-site\').focus()">'+opsNewSiteOptions()+'</select></label>'+controls+'<span class="badge">Simulation</span></div></div>';
}
function opsNewKpis(kpis){
 return '<div class="ops-focus-kpis">'+kpis.map(([label,value,note,flag])=>'<div class="ops-focus-kpi" data-attention="'+Boolean(flag)+'"><span>'+flatSafe(label)+'</span><strong>'+flatSafe(value)+'</strong><span>'+flatSafe(note)+'</span></div>').join('')+'</div>';
}
function opsPanel(title,content,action=''){
 return '<section class="ops-panel"><div class="ops-panel-head"><h2>'+title+'</h2>'+action+'</div>'+content+'</section>';
}
function opsTag(label,tone){return '<span class="ops-chip" data-tone="'+tone+'">'+flatSafe(label)+'</span>'}
function opsTable(head,rows){
 return '<div class="ops-focus-table"><table><thead><tr>'+head.map(x=>'<th scope="col">'+flatSafe(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function opsBars(rows,legend,handler,max=Math.max(1,...rows.map(r=>r[1].reduce((a,b)=>a+b,0))),unit='Events'){
 return '<div class="ops-bars">'+rows.map(([label,values,total],i)=>'<button onclick="'+handler+'('+i+')"><span>'+flatSafe(label)+'</span><span class="ops-track" aria-hidden="true">'+values.map((v,j)=>'<i data-chart-reading="'+flatSafe(label+' · '+legend[j]+' '+chartReading(v,unit))+'" style="width:'+100*v/max+'%;--ops-fill:'+opsChartPalette[j]+'"></i>').join('')+'</span><b>'+flatSafe(total)+'</b></button>').join('')+'</div><div class="ops-legend">'+legend.map((n,i)=>'<span><i style="--ops-fill:'+opsChartPalette[i]+'"></i>'+n+'</span>').join('')+'</div>';
}
function accessRecords(){
 const log=[['09:42','Staff entrance','Credential accepted','Granted'],['09:18','Dispatch gate','Visitor checked in','Visitor'],['08:56','Service entrance','Door held open','Alert'],['08:40','Workshop entrance','Credential accepted','Granted'],['08:16','Packing gate','Credential denied','Denied'],['07:51','Staff entrance','Credential accepted','Granted'],['07:31','Dispatch gate','Visitor checked in','Visitor'],['07:12','Workshop entrance','Credential accepted','Granted']];
 return log.map((r,i)=>({i,time:r[0],door:r[1],message:r[2],kind:r[3]}));
}
function accessDetail(i){
 const e=accessRecords()[i];if(!e)return;
 const acknowledged=Boolean(state.actions['door'+site]);
 flatDrawer(e.message,'<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation</p>'+flatTable(['Time','Location','Classification','Status'],[[e.time,e.door,e.kind,e.kind==='Alert'?(acknowledged?'Acknowledged':'Open'):'Recorded']])+(e.kind==='Alert'&&!acknowledged?'<button onclick="this.closest(\'dialog\').close();accessAcknowledge()">Acknowledge alert</button>':''));
}
function accessAcknowledge(){if(!state.actions['door'+site])mark('door'+site);$('ops-access-alert')?.focus({preventScroll:true})}
function accessFilter(value){accessEventFilter=value;opsNewMount();$('ops-access-filter')?.focus({preventScroll:true})}
function accessHour(i){
 const hour=['07','08','09'][i];
 flatDrawer(hour+':00 · Access activity',flatTable(['Time','Door','Outcome'],accessRecords().filter(e=>e.time.startsWith(hour)).map(e=>[e.time,e.door,e.message])));
}
function opsAccessView(){
 const records=accessRecords(),acknowledged=Boolean(state.actions['door'+site]);
 const count=k=>records.filter(e=>e.kind===k).length;
 const options=['All','Granted','Visitor','Denied','Alert'];
 const control='<label>Event type <select id="ops-access-filter" onchange="accessFilter(this.value)">'+options.map(n=>'<option '+(n===accessEventFilter?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const activity=['07','08','09'].map(h=>{const entries=records.filter(e=>e.time.startsWith(h));return [h+':00',[entries.filter(e=>e.kind==='Granted').length,entries.filter(e=>['Denied','Alert'].includes(e.kind)).length,entries.filter(e=>e.kind==='Visitor').length],entries.length+' events']});
 const alert='<p>'+opsTag(acknowledged?'Acknowledged':'Needs review',acknowledged?'good':'warn')+'</p><p><strong>Service entrance · Door held open</strong></p><p class="fg-sub">08:56 · '+flatSafe(sites[site][0])+'</p><button id="ops-access-alert" onclick="accessDetail(2)">Inspect door event</button>';
 const rows=records.filter(e=>accessEventFilter==='All'||e.kind===accessEventFilter).map(e=>['<button onclick="accessDetail('+e.i+')">'+e.time+'</button>',flatSafe(e.door),flatSafe(e.message),opsTag(e.kind==='Alert'&&acknowledged?'Acknowledged':e.kind,e.kind==='Granted'||(e.kind==='Alert'&&acknowledged)?'good':e.kind==='Denied'?'high':e.kind==='Alert'?'warn':'info')]);
 return opsNewHead('Access Control','SECURITY / ENTRY MONITORING',control)+opsNewKpis([['Events recorded',records.length,'Sample log'],['Credentials granted',count('Granted'),'Recorded entries'],['Visitor check-ins',count('Visitor'),'Dispatch gate'],['Open door alerts',Number(!acknowledged),'Service entrance',!acknowledged]])+'<div class="ops-focus-grid">'+opsPanel('Access activity by hour',opsBars(activity,['Granted','Denied or alert','Visitor'],'accessHour'))+opsPanel('Door alert',alert)+'</div>'+opsPanel('Access event ledger',opsTable(['Time','Door','Event','Status'],rows));
}
const opsStock=[
 ['Silica sand',22,14,98],['Cullet',17,14,96],['Soda ash',24,18,99],['Packaging',19,14,97]
];
function supplyStock(){
 return opsStock.map(([name,days,target,supplier],i)=>[name,Math.max(1,days+(site-1)*(i===1?3:2)),target,supplier]);
}
function supplyDemand(){
 return schedule().filter(o=>lines[o.l]?.[2]===sites[site][0]&&(supplyMode==='all'||o.m===supplyMode));
}
function supplyDetail(i){
 const [material,days,target,accept]=supplyStock()[i];
 flatDrawer(material+' · Supply position','<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation</p>'+flatTable(['Measure','Value'],[['Stock coverage',days+' days'],['Demo target',target+' days'],['Supplier acceptance',accept+'%']]));
}
function supplyModeChange(value){supplyMode=value;opsNewMount();$('ops-supply-mode')?.focus({preventScroll:true})}
function supplyWorkOrder(id){
 const item=supplyDemand().find(o=>o.id===id);if(!item)return;
 flatDrawer('WO-'+id+' · Customer commitment','<p class="fg-sub">'+flatSafe(sites[site][0])+' · Simulation</p>'+flatTable(['Measure','Value'],[['SKU',lines[item.l][6]],['Demand',opsN(item.q)+' m²'],['Due day',item.d],['Run day',item.day??'Unscheduled'],['Schedule status',item.status]]));
}
function opsSupplyView(){
 const stock=supplyStock(),orders=supplyDemand(),coverage=stock.filter(([,days,target])=>days<target).length;
 const qty=orders.reduce((n,o)=>n+o.q,0),risk=orders.filter(o=>o.status!=='Feasible').length;
 const control='<label>Demand mode <select id="ops-supply-mode" onchange="supplyModeChange(this.value)">'+[['all','All demand'],['Make to order','Make to order'],['Make to stock','Make to stock']].map(([v,n])=>'<option value="'+v+'" '+(supplyMode===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const bars=opsBars(stock.map(([n,days,target])=>[n,[Math.min(days,target),Math.max(0,days-target)],days+' / '+target+' days']),['Coverage to target','Above target'],'supplyDetail',undefined,'Days');
 const suppliers=opsTable(['Material','Acceptance','Coverage state'],stock.map(([n,days,t,p],i)=>['<button onclick="supplyDetail('+i+')">'+n+'</button>',p+'%',opsTag(days<t?'Below target':'At or above target',days<t?'warn':'good')]));
 const demand=orders.length?opsTable(['Work order','Demand mode','Requested','Due / run','Status'],orders.map(o=>['<button onclick="supplyWorkOrder('+o.id+')">WO-'+o.id+'</button>',flatSafe(o.m),opsN(o.q)+' m²',o.d+' / '+(o.day??'—'),opsTag(o.status,o.status==='Feasible'?'good':'warn')])):'<p class="fg-sub">No work orders match this site and demand filter.</p>';
 return opsNewHead('Supply Chain','COORDINATION / MATERIAL AND ORDER FLOW',control)+opsNewKpis([['Demand in scope',opsN(qty)+' m²','Requested glass area'],['Work orders',orders.length,'Current planning scenario'],['Schedule exceptions',risk,'Late or unscheduled',risk],['Materials below target',coverage,'Sample coverage limits',coverage]])+'<div class="ops-focus-grid">'+opsPanel('Raw material coverage',bars)+opsPanel('Supplier acceptance',suppliers)+'</div>'+opsPanel('Customer commitments',demand);
}
function facilityZoneModeChange(value){facilityZoneMode=value;opsNewMount();$('ops-facility-mode')?.focus({preventScroll:true})}
function opsFacilityView(){
 const hot=facilityZoneMode==='Temperature',ready=site===1?11:12;
 const controls='<label>Zone readings <select id="ops-facility-mode" onchange="facilityZoneModeChange(this.value)"><option '+(hot?'selected':'')+'>Temperature</option><option '+(!hot?'selected':'')+'>Humidity</option></select></label>';
 const zones='<div class="ops-zones">'+facilityZones.map((n,i)=>{const v=(hot?facilityTemperatures:facilityHumidity)[i]+(site-1)*2;const accent=hot?(i===1?'#69372c':i===2?'#634826':'#1b5866'):'#264b7c';return '<button style="--ops-zone:'+accent+'" onclick="facilityZone('+i+')"><small>'+n+'</small><strong>'+v+(hot?' °C':'% RH')+'</strong><small>Inspect zone</small></button>'}).join('')+'</div>';
 const runtime=opsBars(facilityZones.map((n,i)=>{const v=facilityRuntime[i]+site-1;return [n,[v,100-v],v+'%']}),['Running','Standby'],'facilityZone',100,'%');
 const alerts='<div class="ops-event-list">'+facilityAlerts.flatMap(([level,name,time,active],i)=>active?['<button onclick="facilityAlert('+i+')"><span><strong>'+flatSafe(name)+'</strong><small>'+time+'</small></span>'+opsTag(level,level==='High'?'high':'warn')+'</button>']:[]).join('')+'</div>';

 const pressure='<div class="ops-pressure-chart"><canvas id="facility-pressure" role="img" aria-label="Baghouse differential pressure samples"></canvas><small class="fac-tip" id="fac-tip" role="status">Measured · Warning 1.60 · High 1.80 kPa</small></div>';
 const devices=opsTable(['Equipment','State','Feedback','Mode'],facilityFans.map(([name,status,value,mode],i)=>[
  '<button onclick="facilityFan('+i+')">'+flatSafe(name)+'</button>',flatSafe(status),flatSafe(value),flatSafe(mode)
 ]));

 return opsNewHead('Facility','PLANT OPERATIONS / ENVIRONMENT',controls)+opsNewKpis([['Ventilation available',ready+' / 12','Sample equipment'],['Hot zones',2,'Above sample target',true],['Baghouse ΔP',facilityPressure[site].toFixed(2)+' kPa','High demo limit 1.80 kPa'],['Open inspections',3,'Sample work items']])+opsPanel('Zone conditions',zones,'<button onclick="facilityInspect()">Inspections</button>')+'<div class="ops-focus-grid">'+opsPanel('Ventilation runtime',runtime,'<button onclick="facilityFan()">Fan &amp; louver faceplate</button>')+opsPanel('Active facility alerts',alerts)+'</div><div class="ops-focus-grid">'+opsPanel('Baghouse Pressure Trend',pressure,'<button onclick="facilityPressureTable()">View Data</button>')+opsPanel('Ventilation Equipment',devices)+'</div>';
}
function opsNewMount(){
 const root=$('ops-focus-page');if(!root)return;
 root.innerHTML=page===5?opsAccessView():page===9?opsFacilityView():opsSupplyView();
 if(page===9)requestAnimationFrame(facilityPaint);
}
const opsWorkspacePreviousRender=render;
render=function(){
 const redesigned=Object.hasOwn(opsWorkspaces,page);
 opsWorkspacePreviousRender();
 document.body.classList.toggle('ops-focus',redesigned);
 if(page===9)document.body.classList.remove('facility-viewport');
 if(!redesigned)return;
 $('main').innerHTML='<div class="ops-focus-page" id="ops-focus-page"></div>';
 opsNewMount();
};
render();
