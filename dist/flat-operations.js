'use strict';
function chartReading(value,unit){
 return value.toLocaleString('en',{maximumFractionDigits:12})+(unit==='%'?'%':' '+unit);
}
function chartHoverHide(){
 const tooltip=$('dashboard-chart-hover');
 if(tooltip)tooltip.hidden=true;
}
function chartHoverShow(event,label){
 if(!label||event.pointerType==='touch'){chartHoverHide();return}
 let tooltip=$('dashboard-chart-hover');
 if(!tooltip){
  tooltip=document.createElement('div');
  tooltip.id='dashboard-chart-hover';
  tooltip.setAttribute('aria-hidden','true');
  tooltip.setAttribute('data-preserve-case','');
  document.body.append(tooltip);
 }
 if(tooltip.textContent!==label)tooltip.textContent=label;
 tooltip.hidden=false;
 const bounds=tooltip.getBoundingClientRect();
 tooltip.style.left=Math.max(8,Math.min(event.clientX+14,window.innerWidth-bounds.width-8))+'px';
 const above=event.clientY-bounds.height-12;
 tooltip.style.top=(above>=8?above:event.clientY+18)+'px';
}
document.addEventListener('pointermove',event=>{
 const reading=event.target.closest('[data-chart-reading]');
 if(reading)chartHoverShow(event,reading.dataset.chartReading);
});
document.addEventListener('pointerout',event=>{
 const reading=event.target.closest('[data-chart-reading]');
 if(reading&&!reading.contains(event.relatedTarget))chartHoverHide();
});
document.addEventListener('pointerdown',chartHoverHide,true);
document.addEventListener('scroll',chartHoverHide,true);
window.addEventListener('hashchange',chartHoverHide);
const sheetAssets={
  unassigned:{name:'Sheet handling',stages:['Reference equipment'],parts:['Conveyor frame','Support rollers','Glass sheet'],metric:'Sheet thickness',unit:'mm',target:4},
  float:{name:'Float forming',stages:['Tin bath','Annealing lehr'],parts:['Ribbon infeed','Thermal enclosure','Ribbon outfeed'],metric:'Ribbon thickness',unit:'mm',target:4},
  cutting:{name:'Cutting and breakout',stages:['Scoring table','Breakout conveyor'],parts:['Infeed rollers','Scoring bridge','Sheet outfeed'],metric:'Line speed',unit:'m/min',target:16},
  inspection:{name:'Optical inspection',stages:['Vision scanner','Defect tracking'],parts:['Sheet infeed','Optical bridge','Inspection outfeed'],metric:'First-pass yield',unit:'%',target:98},
  tempering:{name:'Tempering',stages:['Roller-hearth furnace','Quench'],parts:['Infeed rollers','Thermal chamber','Cooling outfeed'],metric:'First-pass yield',unit:'%',target:98},
  laminating:{name:'Lamination',stages:['Assembly table','Press rollers'],parts:['Sheet staging','Roller press','Laminate outfeed'],metric:'Line speed',unit:'m/min',target:8}
};
const flatSafe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flatDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const flatToday=flatDate(new Date());
const flatDefaults=Array.from({length:5},(_,i)=>({name:'Line '+String(i+1).padStart(2,'0'),role:'unassigned'}));
let flatConfig=flatDefaults.map(c=>({...c}));
try{
 const prior=JSON.parse(localStorage.getItem('mgm-flat-line-config'));
 if(Array.isArray(prior)&&prior.length===5)flatConfig=prior.map((c,i)=>({name:typeof c?.name==='string'&&c.name.trim()?c.name.trim().slice(0,45):flatDefaults[i].name,role:Object.hasOwn(sheetAssets,c?.role)?c.role:'unassigned'}));
}catch{}
const flatState={plant:'all',shift:'all',from:flatToday,to:flatToday,selected:0,stage:0,pillar:0,mode:'network',phase:'ready'};
const flatPillars=['Output Against Plan','Equipment Effectiveness','Capacity Utilization','Lost Production Time'];
const flatStatuses=['Running','Changeover','Running','Downtime','Idle'];
const flatColors=['#75ddeb','#7a87dd','#76d7ab','#f4bf78','#ef8a94'];
const flatShifts=['Shift A','Shift B','Shift C'];
const flatRound=(x,d=1)=>Number(x.toFixed(d));
const flatNumber=(x,d=0)=>x.toLocaleString('en',{maximumFractionDigits:d,minimumFractionDigits:d});
const flatDays=()=>Math.round((Date.parse(flatState.to)-Date.parse(flatState.from))/86400000)+1;
function flatRecords(){
 if(flatState.phase==='error'||flatState.phase==='empty')return [];
 const days=flatDays(),dateSeed=Math.floor(Date.parse(flatState.from)/86400000)%9,plant=flatState.plant==='all'?0:Number(flatState.plant)+1;
 return flatConfig.map((cfg,i)=>{
  const shifts=flatState.shift==='all'?[0,1,2]:[Number(flatState.shift)];
  const records=shifts.map(s=>{
   const plan=(620+i*73+plant*17)*days,ratio=(82+(i*9+s*7+dateSeed*2+plant)%19)/100;
   const actual=Math.round(plan*ratio),good=Math.round(actual*(.958+((i*5+s+dateSeed)%35)/1000));
   const downtime=(12+(i*11+s*8+dateSeed)%54)*days,change=(18+i*3)*days,idle=(16+s*7)*days;
   const running=480*days-downtime-change-idle;
   return {label:flatShifts[s],plan,actual,good,downtime,change,idle,running};
  });
  const sum=k=>records.reduce((n,r)=>n+r[k],0);
  const plan=sum('plan'),actual=sum('actual'),good=sum('good'),running=sum('running'),rated=Math.round(plan*1.12);
  return {cfg,i,records,plan,actual,good,running,rated,change:sum('change'),idle:sum('idle'),downtime:sum('downtime'),status:flatStatuses[(i+plant+(flatState.shift==='all'?0:Number(flatState.shift)))%5],oee:100*good/rated};
 });
}
function flatEvents(record){
 const issue=record.status==='Downtime'?'Interruption logged':record.status==='Changeover'?'Changeover recorded':'Inspection sample recorded';
 return [[flatState.from,'06:18',issue,record.status],[flatState.from,'10:42','Sheet alignment check','Inspection'],[flatState.to,'14:16','Shift record saved','Record']];
}
function flatValidate(){
 if(!flatState.from||!flatState.to||!Number.isFinite(flatDays())||flatDays()<1||flatDays()>92)return 'Enter a valid date range of 1–92 days.';
 if(flatState.from>flatToday)return 'There are no simulation records for future dates.';
 if(flatState.to>flatToday)return 'Set the end date to today or an earlier date.';
 return '';
}
let flatFilterTimer;
function flatApply(e){
 e.preventDefault();const data=new FormData(e.target);
 Object.assign(flatState,{plant:data.get('plant'),shift:data.get('shift'),from:data.get('from'),to:data.get('to')});
 clearTimeout(flatFilterTimer);flatState.phase='loading';flatUpdate('filters');
 flatFilterTimer=setTimeout(()=>{
  const msg=flatValidate();
  flatState.phase=msg?(flatState.from>flatToday?'empty':'error'):'ready';
  if(page===2)flatUpdate('filters');
 },120);
}
function flatPick(i){flatState.selected=i;flatState.stage=0;flatState.mode='detail';flatUpdate('line-'+i)}
function flatMode(mode){flatState.mode=mode;flatUpdate(mode)}
function flatPillar(i){flatState.pillar=i;flatUpdate('pillar-'+i)}
function flatStage(i){flatState.stage=i;flatUpdate('stage-'+i)}
function flatUpdate(focus){flatMount();const target=$('flat-workspace')?.querySelector('[data-focus="'+focus+'"]');target?.focus({preventScroll:true})}
function flatDrawer(title,content){
 let d=$('flat-drawer');
 if(!d){d=document.createElement('dialog');d.id='flat-drawer';d.className='fg-drawer';d.setAttribute('aria-labelledby','flat-drawer-title');document.body.append(d)}
 d.innerHTML='<div class="fg-section-head"><h2 id="flat-drawer-title">'+flatSafe(title)+'</h2><button aria-label="Close details" onclick="this.closest(\'dialog\').close()">Close</button></div>'+content;
 if(!d.open)d.showModal();
}
function flatEdit(){
 const i=flatState.selected,c=flatConfig[i];
 flatDrawer('Configure '+c.name,'<p class="fg-sub">Add the verified line name and select its equipment profile. Configuration stays in this browser.</p><form onsubmit="flatSave(event)"><label>Line name<input name="name" value="'+flatSafe(c.name)+'" maxlength="45" required></label><label>Equipment profile<select name="role">'+Object.entries(sheetAssets).map(([v,x])=>'<option value="'+v+'" '+(c.role===v?'selected':'')+'>'+(v==='unassigned'?'Unassigned · reference conveyor':x.name)+'</option>').join('')+'</select></label><footer><button>Save configuration</button></footer></form>');
}
function flatSave(e){
 e.preventDefault();const data=new FormData(e.target),name=String(data.get('name')).trim(),role=data.get('role');
 if(!name||!Object.hasOwn(sheetAssets,role))return;
 flatConfig[flatState.selected]={name,role};
 let saved=true;try{localStorage.setItem('mgm-flat-line-config',JSON.stringify(flatConfig))}catch{saved=false}
 $('flat-drawer').close();flatState.stage=0;flatUpdate('configure');
 if(!saved){const status=$('flat-status');if(status)status.textContent='Configuration applied for this session. Browser storage is unavailable.'}
}
function flatTable(columns,rows){
 return '<div class="table"><table><thead><tr>'+columns.map(c=>'<th scope="col">'+flatSafe(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+flatSafe(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function flatEvent(i){
 const r=flatRecords()[flatState.selected];if(!r)return;
 const item=flatEvents(r)[i];
 flatDrawer(item[2],flatTable(['Line','Date','Time','Record type'],[[r.cfg.name,item[0],item[1],item[3]]])+'<p class="fg-sub">Simulation event</p>');
}
function flatEquipment(i){
 const r=flatRecords()[flatState.selected];if(!r)return;
 const profile=sheetAssets[r.cfg.role],t=flatTrend(r,profile);
 flatDrawer(profile.parts[i],'<p class="fg-sub">'+flatSafe(r.cfg.name)+' · '+flatSafe(profile.stages[flatState.stage])+' · Simulation</p><h3>Current reading</h3><p>'+profile.metric+' <strong>'+flatNumber(t.at(-1),2)+' '+profile.unit+'</strong></p><h3>Recent history</h3>'+flatTable(['Sample','Reading ('+profile.unit+')'],t.map((v,j)=>['Sample '+(j+1),flatNumber(v,2)]))+'<h3>Events</h3>'+flatTable(['Date','Time','Event'],flatEvents(r).map(x=>x.slice(0,3))));
}
function flatTrend(r,p){return Array.from({length:7},(_,i)=>flatRound(Math.min(p.unit==='%'?100:Infinity,p.target*(.97+((i*7+r.actual)%8)/100)),2))}
function flatDrill(i){
 const rows=flatRecords(),r=flatState.mode==='detail'?rows[flatState.selected]:rows[i];if(!r)return;
 flatDrawer(r.cfg.name+' · '+flatPillars[flatState.pillar],flatTable(['Shift','Plan (m²)','Actual (m²)','Running (min)','Downtime (min)'],r.records.map(s=>[s.label,s.plan,s.actual,s.running,s.downtime]))+'<p class="fg-sub">Totals for the selected reporting range · Simulation</p>');
}
function flatChartSpec(rows){
 const selected=rows[flatState.selected],detail=flatState.mode==='detail',p=flatState.pillar;
 const input=detail?selected.records:rows,labels=detail?input.map(d=>d.label):input.map(d=>d.cfg.name);
 if(p===0)return {type:'group',unit:'m²',labels,series:[['Plan',input.map(d=>d.plan)],['Actual',input.map(d=>d.actual)]]};
 if(p===1)return {type:'group',unit:'%',labels,series:[['Effectiveness',input.map(d=>flatRound(d.oee??(100*d.good/(d.plan*1.12))))],['Demo target',labels.map(()=>85)]]};
 if(p===2)return {type:'stack',unit:'min',labels,series:[['Running',input.map(d=>d.running)],['Changeover',input.map(d=>d.change)],['Idle',input.map(d=>d.idle)],['Downtime',input.map(d=>d.downtime)]]};
 return {type:'heat',unit:'min',labels,series:detail?[['Downtime',input.map(d=>d.downtime)]]:flatShifts.filter((_,i)=>flatState.shift==='all'||String(i)===flatState.shift).map(label=>[label,input.map(d=>d.records.find(row=>row.label===label)?.downtime??0)])};
}
const flatChartData=new Map();
function flatChartHtml(id,spec){
 flatChartData.set(id,spec);
 return '<div class="fg-series">'+spec.series.map(([name],i)=>'<span style="--key:'+flatColors[i]+'">'+flatSafe(name)+'</span>').join('')+'</div><div class="fg-chart"><canvas id="'+id+'" aria-hidden="true"></canvas><p class="fg-chart-tip" id="'+id+'-tip" role="status"></p></div><details class="fg-view-data"><summary>View data · '+flatSafe(spec.unit)+'</summary>'+flatTable(['Category',...spec.series.map(([name])=>name)],spec.labels.map((label,i)=>[label,...spec.series.map(([,v])=>flatNumber(v[i],Number.isInteger(v[i])?0:2))]))+(spec.type==='trend'?'':'<div class="fg-tabs">'+spec.labels.map((label,i)=>'<button onclick="flatDrill('+i+')">Inspect '+flatSafe(label)+'</button>').join('')+'</div>')+'</details>';
}
function flatPaintChart(id,spec){
 const c=$(id);if(!c)return;
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;
 const x=c.getContext('2d');x.scale(d,d);x.font='12px system-ui';const left=54,right=w-14,top=18,bottom=h-34;
 const step=(right-left)/spec.labels.length,center=i=>left+step*(i+.5);
 const high=spec.type==='stack'?Math.max(...spec.labels.map((_,i)=>spec.series.reduce((n,[,v])=>n+v[i],0))):Math.max(...spec.series.flatMap(([,v])=>v),spec.band?.[1]??0);
 const low=spec.type==='trend'?Math.min(...spec.series[0][1],spec.band[0])*.985:0;
 const max=Math.max(low+.01,high*(spec.type==='trend'?1.015:1.07));
 const y=v=>bottom-(v-low)/(max-low)*(bottom-top);
 const fmt=v=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:spec.type==='trend'?2:0}).format(v);
 if(spec.type!=='heat'){
  x.textAlign='right';for(let i=0;i<=4;i++){const v=low+(max-low)*i/4,py=y(v);x.strokeStyle='#283c52';x.beginPath();x.moveTo(left,py);x.lineTo(right,py);x.stroke();x.fillStyle='#a5b7ca';x.fillText(fmt(v),left-7,py+4)}
 }
 if(spec.type==='trend'){
  const v=spec.series[0][1];x.fillStyle='#42aeaa30';x.fillRect(left,y(spec.band[1]),right-left,y(spec.band[0])-y(spec.band[1]));
  x.strokeStyle=flatColors[0];x.lineWidth=2;x.beginPath();v.forEach((n,i)=>i?x.lineTo(center(i),y(n)):x.moveTo(center(i),y(n)));x.stroke();
  x.fillStyle=flatColors[0];v.forEach((n,i)=>{x.beginPath();x.arc(center(i),y(n),3,0,Math.PI*2);x.fill()});
 }else if(spec.type==='heat'){
  const height=(bottom-top)/spec.series.length;
  spec.series.forEach(([name,v],j)=>{const yy=top+j*height;x.fillStyle='#a5b7ca';x.textAlign='right';x.fillText(dashboardTitleCase(name),left-5,yy+height*.52);v.forEach((n,i)=>{x.fillStyle='rgba(235,160,83,'+(.1+.7*n/Math.max(1,high))+')';x.fillRect(left+i*step+2,yy+2,step-4,height-4);x.fillStyle='#fff3df';x.textAlign='center';x.fillText(fmt(n),center(i),yy+height*.53)})});
 }else{
  spec.labels.forEach((_,i)=>{let base=0;const all=step*.65,bar=spec.type==='stack'?all:all/spec.series.length;
   spec.series.forEach(([name,v],j)=>{const from=spec.type==='stack'?base:0,to=from+v[i];x.fillStyle=spec.type==='stack'?['#76d7ab','#f4bf78','#7a87dd','#ef8a94'][j]:flatColors[j];x.fillRect(center(i)-all/2+(spec.type==='stack'?0:j*bar),y(to),Math.max(1,bar-2),y(from)-y(to));base=to});
  });
 }
 x.textAlign='center';x.fillStyle='#b8cadb';spec.labels.forEach((l,i)=>x.fillText(dashboardTitleCase(l.length>12?l.slice(0,11)+'…':l),center(i),h-13,step-3));
 const index=e=>Math.min(spec.labels.length-1,Math.max(0,Math.floor((e.offsetX-left)/step)));
 c.onpointermove=e=>{const i=index(e);$(id+'-tip').textContent=spec.labels[i]+' · '+spec.series.map(([name,v])=>name+' '+v[i]+' '+spec.unit).join(' · ')};
 c.onpointerleave=()=>{$(id+'-tip').textContent=''};
 c.onclick=spec.type==='trend'?null:e=>flatDrill(index(e));
}
const flatPhotoRoles=['float','cutting','inspection','tempering','laminating','unassigned'];
const flatPhotoTitles=['Float-glass ribbon on outfeed rollers','Glass cutting and breakout table','Optical sheet inspection gantry','Roller-hearth tempering furnace','Flat-glass laminating equipment','Flat-sheet transfer and storage'];
let flatPhotoMode='photo';
function flatLinePhoto(index,role,large){
 const tile=role==='unassigned'?index:flatPhotoRoles.indexOf(role);
 const title=flatPhotoTitles[tile];
 return '<div class="flat-line-photo'+(large?' flat-line-photo-large':'')+'" style="--photo-x:'+(tile%2)*100+'%;--photo-y:'+Math.floor(tile/2)*50+'%" role="img" aria-label="Illustrative reference: '+title+'"></div>';
}
function flatPhotoToggle(mode){flatPhotoMode=mode;flatUpdate('equipment-'+mode)}
function flatModelHtml(r){
 const p=sheetAssets[r.cfg.role];
 return '<div class="fg-panel"><div class="fg-section-head"><div><h2 class="fg-heading">Equipment Explorer</h2><small>'+flatSafe(r.cfg.name)+' · '+flatSafe(p.name)+'</small></div><button data-focus="configure" onclick="flatEdit()">Configure line</button></div><div class="fg-tabs" aria-label="Equipment stages">'+p.stages.map((s,i)=>'<button data-focus="stage-'+i+'" class="'+(i===flatState.stage?'active':'')+'" aria-pressed="'+(i===flatState.stage)+'" onclick="flatStage('+i+')">'+flatSafe(s)+'</button>').join('')+'</div><div class="fg-tabs" aria-label="Equipment view"><button data-focus="equipment-photo" aria-pressed="'+(flatPhotoMode==='photo')+'" class="'+(flatPhotoMode==='photo'?'active':'')+'" onclick="flatPhotoToggle(\'photo\')">Reference image</button><button data-focus="equipment-schematic" aria-pressed="'+(flatPhotoMode==='schematic')+'" class="'+(flatPhotoMode==='schematic'?'active':'')+'" onclick="flatPhotoToggle(\'schematic\')">Interactive schematic</button></div>'+(flatPhotoMode==='photo'?flatLinePhoto(r.i,r.cfg.role,true)+'<small>'+(r.cfg.role==='unassigned'?'Line equipment is unconfirmed.':'Follows the selected equipment profile.')+'</small>':'<div class="fg-stage"><canvas id="flat-model" role="img" aria-label="'+flatSafe(p.stages[flatState.stage])+' isometric sheet equipment"></canvas>'+p.parts.map((s,i)=>'<button class="fg-hotspot" style="left:'+(19+i*29)+'%;top:'+(i===1?31:53)+'%" onclick="flatEquipment('+i+')" aria-label="'+flatSafe(s)+'" title="'+flatSafe(s)+'">'+(i+1)+'</button>').join('')+'</div><small>'+(r.cfg.role==='unassigned'?'Reference conveyor. Assign a confirmed process to see its equipment stages.':'Reference illustration for the selected equipment profile.')+'</small>')+'</div>';
}
function flatDrawModel(){
 const c=$('flat-model');if(!c)return;
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;
 const x=c.getContext('2d');x.scale(d,d);const s=Math.min(w/9,h/5.5);
 const p=([a,b,z])=>[w*.49+(a-z*.57)*s,h*.76+(a*.28+z*.42-b)*s];
 function shape(points,fill,stroke='#214256'){
  x.beginPath();points.map(p).forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();
  if(fill){x.fillStyle=fill;x.fill()}x.strokeStyle=stroke;x.stroke();
 }
 function box(a,b,z,l,t,depth,colors){
  shape([[a,b,z+depth],[a+l,b,z+depth],[a+l,b+t,z+depth],[a,b+t,z+depth]],colors[0]);
  shape([[a+l,b,z],[a+l,b,z+depth],[a+l,b+t,z+depth],[a+l,b+t,z]],colors[1]);
  shape([[a,b+t,z],[a+l,b+t,z],[a+l,b+t,z+depth],[a,b+t,z+depth]],colors[2]);
 }
 const frame=['#416278','#2a475c','#6b8797'],metal=['#5c879a','#33556a','#9ab1b9'],glass=['#2b9aabbb','#2b9aab88','#73e8ed99'];
 for(let i=-5;i<=5;i++)shape([[i,0,-3],[i,0,3]],null,'#28495b66');
 for(let i=-3;i<=3;i++)shape([[-5,0,i],[5,0,i]],null,'#28495b66');
 for(let i=0;i<4;i++){const a=-3.2+i*2;box(a,0,-.78,.15,.85,.15,frame);box(a,0,.68,.15,.85,.15,frame)}
 box(-3.45,.75,-.88,6.9,.15,.16,frame);
 for(let i=0;i<19;i++)box(-3.35+i*.36,.78,-.79,.11,.15,1.58,metal);
 box(-3.45,.75,.73,6.9,.15,.16,frame);
 const role=flatConfig[flatState.selected].role;
 if(role==='float')box(-3,.95,-.65,6,.10,1.23,glass);
 else for(let i=0;i<3;i++)box(-2.95+i*2,.95,-.62,1.66,.075,1.21,glass);
 if(role==='float'||role==='tempering'){
  const hot=flatState.stage===0,outer=hot?['#6f5150','#523a43','#ae7863']:['#325c72','#254254','#6d9daf'];
  box(-1.44,.91,-.98,2.88,.98,.16,outer);box(-1.44,.91,.81,2.88,.98,.16,outer);box(-1.44,1.83,-.98,2.88,.19,1.95,outer);
  for(let i=0;i<5;i++)box(-1.13+i*.48,2.02,-.24,.20,.14,.43,metal);
 }else if(role!=='unassigned'){
  box(-.25,.92,-.89,.25,1.09,.22,frame);box(-.25,.92,.68,.25,1.09,.22,frame);box(-.25,1.97,-.89,.30,.19,1.80,metal);
  const attachment=role==='inspection'?['#277c92','#184a65','#57bed1']:['#8f775c','#655241','#ccac80'];
  box(-.13,1.67,-.20,.28,.30,.43,attachment);
  if(role==='cutting'&&flatState.stage===1)for(let i=0;i<3;i++)box(.24+i*.23,1.02,-.62,.025,.02,1.21,attachment);
 }
}
function flatMount(){
 let root=$('flat-workspace');
 if(!root)return;
 flatChartData.clear();
 const rows=flatState.phase==='loading'?[]:flatRecords(),r=rows[flatState.selected],days=flatDays();
 const options=(items,value)=>items.map(([k,v])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+flatSafe(v)+'</option>').join('');
 const stale=flatState.to<flatToday;
 const status=flatState.phase==='loading'?'Loading simulation records…':flatState.phase==='empty'?'No records for those dates.':flatState.phase==='error'?flatValidate():stale?'Historical snapshot · stale for current operations · ends '+flatState.to:'Simulation · Current sample';
 const header='<div class="fg-head"><div><span class="fg-kicker">MANUFACTURING OPERATIONS / FLAT GLASS</span><h1>Production Overview</h1></div><span class="badge">SIMULATION</span></div><form class="fg-filters" onsubmit="flatApply(event)"><label>Plant<select name="plant">'+options([['all','All sites'],...sites.map((s,i)=>[String(i),s[0]])],flatState.plant)+'</select></label><label>Shift<select name="shift">'+options([['all','All shifts'],...flatShifts.map((s,i)=>[String(i),s])],flatState.shift)+'</select></label><label>From<input type="date" name="from" value="'+flatSafe(flatState.from)+'" required></label><label>To<input type="date" name="to" value="'+flatSafe(flatState.to)+'" required></label><button data-focus="filters">Apply filters</button></form><p class="fg-status-line '+(stale||flatState.phase==='error'?'fg-warning':'')+'" id="flat-status" role="status">'+flatSafe(status)+'</p>';
 if(!r){root.innerHTML=header+'<div class="fg-panel" aria-busy="'+(flatState.phase==='loading')+'">'+flatSafe(status)+'</div>';return}
 const scope=flatState.mode==='detail'?[r]:rows,sum=k=>scope.reduce((n,l)=>n+l[k],0);
 const kpis=[['Output vs. plan',flatNumber(sum('actual'))+' m²','Plan '+flatNumber(sum('plan'))+' m²'],['First-pass yield',flatNumber(100*sum('good')/sum('actual'),1)+'%','Simulation target ≥98%'],['Equipment effectiveness',flatNumber(100*sum('good')/sum('rated'),1)+'%','Simulation target ≥85%'],['Rated capacity',flatNumber(sum('rated'))+' m²',days+'-day selected window'],['Downtime',flatNumber(sum('downtime'))+' min','Selected reporting window']];
 const band='<section aria-label="Production key performance indicators" class="fg-kpis">'+kpis.map(([label,val,note])=>'<div class="fg-kpi"><span>'+label+'</span><strong>'+val+'</strong><small>'+note+'</small></div>').join('')+'</section>';
 const cards='<div class="fg-section-head"><h2 class="fg-heading">Five-line comparison</h2><div class="fg-tabs" aria-label="Production view"><button data-focus="network" aria-pressed="'+(flatState.mode==='network')+'" class="'+(flatState.mode==='network'?'active':'')+'" onclick="flatMode(\'network\')">Network comparison</button><button data-focus="detail" aria-pressed="'+(flatState.mode==='detail')+'" class="'+(flatState.mode==='detail'?'active':'')+'" onclick="flatMode(\'detail\')">Selected line</button></div></div><div class="fg-lines">'+rows.map((l,i)=>{const p=sheetAssets[l.cfg.role],operating=l.cfg.role==='unassigned'?flatNumber(100*l.actual/l.plan,1)+'% of plan':p.metric+' · '+flatNumber(flatTrend(l,p).at(-1),p.unit==='mm'?2:1)+' '+p.unit;
 return '<button data-focus="line-'+i+'" class="fg-line" aria-pressed="'+(flatState.selected===i)+'" onclick="flatPick('+i+')">'+flatLinePhoto(i,l.cfg.role,false)+'<strong>'+flatSafe(l.cfg.name)+'</strong><small>'+flatSafe(l.cfg.role==='unassigned'?'Function unassigned':p.name)+'</small><span class="fg-status" data-state="'+l.status+'">● '+l.status+'</span><span>'+operating+'</span></button>'}).join('')+'</div>';
 const profile=sheetAssets[r.cfg.role],trend=flatTrend(r,profile),events=flatEvents(r);
 const trendSpec={type:'trend',unit:profile.unit,labels:trend.map((_,i)=>'S'+(i+1)),series:[[profile.metric,trend]],band:[profile.target*.98,profile.target*1.02]};
 const trendHtml='<div class="fg-panel"><h2 class="fg-heading">'+flatSafe(profile.metric)+' · '+flatSafe(r.cfg.name)+'</h2><small>Simulation samples · target band '+flatNumber(trendSpec.band[0],2)+'–'+flatNumber(trendSpec.band[1],2)+' '+profile.unit+'</small>'+flatChartHtml('flat-trend',trendSpec)+'<h3>Recent line events</h3>'+events.map(([date,time,title,type],i)=>'<div class="fg-event"><div><strong>'+title+'</strong><small>'+date+' · '+time+' · '+type+'</small></div><button onclick="flatEvent('+i+')">Inspect</button></div>').join('')+'</div>';
 const chartTitle=['Planned vs. actual output','Effectiveness against target','Line time by state','Downtime by line and shift'][flatState.pillar];
 const pillar='<section class="fg-panel"><h2 class="fg-heading">Operational Pillars</h2><div class="fg-tabs">'+flatPillars.map((p,i)=>'<button data-focus="pillar-'+i+'" aria-pressed="'+(flatState.pillar===i)+'" class="'+(flatState.pillar===i?'active':'')+'" onclick="flatPillar('+i+')">'+p+'</button>').join('')+'</div><h3>'+chartTitle+'</h3>'+flatChartHtml('flat-pillar',flatChartSpec(rows))+'</section>';
 root.innerHTML=header+band+cards+(flatState.mode==='network'?pillar+'<div class="fg-detail" style="margin-top:13px">'+flatModelHtml(r)+trendHtml+'</div>':'<div class="fg-detail">'+flatModelHtml(r)+trendHtml+'</div>'+pillar)+(flatState.mode==='detail'&&r.cfg.role==='inspection'?flatQualityMarkup():'');
 flatPaintAll();
}
function flatPaintAll(){flatChartData.forEach((spec,id)=>flatPaintChart(id,spec));flatDrawModel();flatPaintQuality()}
function flatQuality(){
 const names=['Scratches','Bubbles / seeds','Stones','Edge chips','Optical distortion'];
 const scope=page===2?flatState.selected:site;
 const counts=[19,13,9,6,3].map((n,i)=>n+(scope+i)%4),total=counts.reduce((a,b)=>a+b,0),cumulative=counts.map((_,i)=>100*counts.slice(0,i+1).reduce((a,b)=>a+b,0)/total);
 const defects=counts.flatMap((n,i)=>Array.from({length:n},(_,j)=>[i,70+(j*173+i*261)%1850,40+(j*307+i*135)%1100]));
 return {names,counts,cumulative,defects};
}
function flatQualityDrill(i){
 const q=flatQuality(),rows=q.defects.filter(d=>d[0]===i).map((d,j)=>['D-'+(j+1),d[1],d[2]]);
 flatDrawer(q.names[i],'<p class="fg-sub">Illustrative sheet inspection records · '+flatSafe(page===2?flatConfig[flatState.selected].name:sites[site][0])+'</p>'+flatTable(['Defect','X (mm)','Y (mm)'],rows));
}
function flatQualityMarkup(){
 const {names,counts,cumulative}=flatQuality();
 return '<section class="fg-detail" id="flat-quality"><div class="fg-panel"><h2 class="fg-heading">Defect Pareto</h2><div class="fg-series"><span style="--key:#75ddeb">Defects</span><span style="--key:#f4bf78">Cumulative share</span></div><div class="fg-chart"><canvas id="fg-pareto" aria-hidden="true"></canvas><p id="fg-pareto-tip" class="fg-chart-tip" role="status"></p></div><details class="fg-view-data"><summary>View data</summary>'+flatTable(['Defect','Count','Cumulative (%)'],names.map((n,i)=>[n,counts[i],flatNumber(cumulative[i],1)]))+'<div class="fg-tabs">'+names.map((n,i)=>'<button onclick="flatQualityDrill('+i+')">'+n+'</button>').join('')+'</div></details></div><div class="fg-panel"><h2 class="fg-heading">Sheet defect map</h2><small>Illustrative inspection coordinates · sample 2,000 × 1,200 mm</small><div class="fg-chart"><canvas id="fg-defects" aria-hidden="true"></canvas><p id="fg-defects-tip" class="fg-chart-tip" role="status"></p></div><details class="fg-view-data"><summary>View data</summary>'+flatTable(['Defect','X (mm)','Y (mm)'],flatQuality().defects.map(([i,x,y])=>[names[i],x,y]))+'</details></div></section>';
}
function flatPaintQuality(){
 const countChart=$('fg-pareto'),map=$('fg-defects');if(!countChart||!map)return;
 const {names,counts,cumulative,defects}=flatQuality();
 [countChart,map].forEach((c,k)=>{
  const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;
  const x=c.getContext('2d');x.scale(d,d);x.font='11px system-ui';x.fillStyle='#b4c9da';
  const left=43,right=w-40,top=17,bottom=h-37,step=(right-left)/names.length;
  const max=Math.ceil(Math.max(...counts)/5)*5,point=(a,b)=>[left+a*(right-left)/2000,bottom-b*(bottom-top)/1200];
  for(let j=0;j<=4;j++){const y=bottom-(bottom-top)*j/4;x.strokeStyle='#2c465b';x.beginPath();x.moveTo(left,y);x.lineTo(right,y);x.stroke();x.textAlign='right';x.fillStyle='#b4c9da';x.fillText(Math.round((k?1200:max)*j/4),left-5,y+4);if(!k){x.textAlign='left';x.fillText(j*25+'%',right+4,y+4)}}
  if(k){for(let j=0;j<=4;j++){const [px]=point(j*500,0);x.textAlign='center';x.fillText(j*500,px,h-14)}x.fillText('X (mm)',(left+right)/2,h-1);x.textAlign='left';x.fillText('Y (mm)',1,10);defects.forEach(([i,a,b])=>{const [px,py]=point(a,b);x.fillStyle=flatColors[i];x.beginPath();x.arc(px,py,3,0,Math.PI*2);x.fill()})}
  else{counts.forEach((n,i)=>{const hh=(bottom-top)*n/max,px=left+step*(i+.5);x.fillStyle=flatColors[0];x.fillRect(px-step*.28,bottom-hh,step*.56,hh);x.fillStyle='#b4c9da';x.textAlign='center';x.fillText(names[i].split(' ')[0],px,h-14,step-3)});x.beginPath();cumulative.forEach((n,i)=>{const a=left+step*(i+.5),b=bottom-(bottom-top)*n/100;i?x.lineTo(a,b):x.moveTo(a,b)});x.strokeStyle=flatColors[3];x.lineWidth=2;x.stroke()}
  function hit(e){if(!k)return Math.max(0,Math.min(names.length-1,Math.floor((e.offsetX-left)/step)));let best=null,min=13;for(const def of defects){const [a,b]=point(def[1],def[2]),distance=Math.hypot(e.offsetX-a,e.offsetY-b);if(distance<min){best=def;min=distance}}return best}
  c.onpointermove=e=>{
   const i=hit(e);
   const reading=k?(i?dashboardTitleCase(names[i[0]])+' · X '+i[1]+' mm · Y '+i[2]+' mm':''):(dashboardTitleCase(names[i])+' · '+counts[i]+' Defects · '+flatNumber(cumulative[i],1)+'% Cumulative');
   $(c.id+'-tip').textContent=reading;
   chartHoverShow(e,reading);
  };
  c.onpointerleave=()=>{$(c.id+'-tip').textContent='';chartHoverHide()};
  c.onclick=e=>{const i=hit(e);if(!k||i)flatQualityDrill(k?i[0]:i)};
 });
}
function flatJob(id){
 const o=schedule().find(x=>x.id===id);if(!o)return;
 flatDrawer('WO-'+id,flatTable(['Line','Quantity (m²)','Due day','Run day','Status'],[[flatConfig[o.l].name,o.q,o.d,o.day??'Unscheduled',o.status]])+'<div class="fg-tabs"><button onclick="this.closest(\'dialog\').close();selectedOrder='+id+';view=2;render()">Open SOP &amp; release</button></div>');
}
function flatGantt(){
 const work=schedule(),days=Array.from({length:7},(_,i)=>i+1);
 return '<section class="fg-panel" style="margin-bottom:14px"><h2 class="fg-heading">Seven-day job timeline</h2><small>Simulation · changeover is represented as a pre-run marker. Capacity and due dates are provisional.</small><div class="table"><div class="fg-job"><b>Line</b>'+days.map(d=>'<b>Day '+d+'</b>').join('')+flatConfig.map((c,i)=>'<b>'+flatSafe(c.name)+'</b>'+days.map(d=>{const o=work.find(x=>x.l===i&&x.day===d);if(o)return '<button class="'+(o.day>o.d?'late':'')+'" onclick="flatJob('+o.id+')" title="Changeover then WO-'+o.id+(o.day>o.d?' · late':'')+'">△ WO-'+o.id+(o.day>o.d?' · Late':'')+'</button>';return '<span>'+(i===2&&d===2?'Maintenance':'—')+'</span>'}).join('')).join('')+'</div></div><details class="fg-view-data"><summary>View data · includes unscheduled jobs</summary>'+flatTable(['Job','Line','Run day','Due day','Status'],work.map(o=>['WO-'+o.id,flatConfig[o.l].name,o.day??'Unscheduled',o.d,o.status]))+'<div class="fg-tabs">'+work.map(o=>'<button onclick="flatJob('+o.id+')">WO-'+o.id+'</button>').join('')+'</div></details></section>';
}
const renderFlatBefore=render;
render=function(){
 if(page===2){
  const selected=page;page=8;try{renderFlatBefore()}finally{page=selected}
  $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(2)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  $('main').innerHTML='<div class="fg-page" id="flat-workspace"></div>';
  flatMount();
  return;
 }
 renderFlatBefore();
 if(page===6){const marker=$('main').querySelector('.metric-band');marker?.insertAdjacentHTML('afterend',flatQualityMarkup())}
 if(page===1&&view===0){const marker=$('main').querySelector('.metric-band');marker?.insertAdjacentHTML('afterend',flatGantt())}
 requestAnimationFrame(flatPaintAll);
};
window.addEventListener('resize',flatPaintAll);
render();




