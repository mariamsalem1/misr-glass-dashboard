'use strict';
const qxPeriods=['Today','Last 7 days','Last 30 days'];
let qxSite='all',qxPeriod=0,qxInspectionOpen=false;
const qxProducts=['Clear float','Tinted float','Low-E','Tempered','Laminated','Mirror glass','Cut-to-size'];
const qxColors=['#75eddd','#83bdf1','#bea7ff','#ffcb88','#f399c6'];
const qxCharts=new Map(),qxDetails=new Map();
const qxFmt=(n,d=0)=>n.toLocaleString('en',{minimumFractionDigits:d,maximumFractionDigits:d});
function qxScope(){return qxSite==='all'?'All sites':sites[Number(qxSite)][0]}
function qxData(){
 const siteIdx=qxSite==='all'?null:Number(qxSite),idx=siteIdx===null?[0,1,2,3,4]:lines.flatMap((l,i)=>l[2]===sites[siteIdx][0]?[i]:[]);
 const factor=(siteIdx===null?1:[.28,.49,.23][siteIdx])*[1,5,20][qxPeriod],delta=siteIdx===null?0:siteIdx-1;
 const count=n=>Math.max(0,Math.round(n*factor)),lineYield=idx.map(i=>100*qualityAccepted[i]/qualityInspected[i]);
 const inspected=idx.reduce((n,i)=>n+qualityInspected[i],0),accepted=idx.reduce((n,i)=>n+qualityAccepted[i],0);
 const onTime=count(477),late=count(23);
 return {idx,lineYield,inspected,accepted,yield:inspected?100*accepted/inspected:0,onTime,late,delivery:onTime+late?100*onTime/(onTime+late):0,
 satisfaction:92+delta,segments:[8-delta,14,42,36+delta],
 ratings:[4.8,4.7,4.9,4.6,4.5,4.8,4.6].map((v,i)=>[v,count([650,1980,4560,1771,3590,940,1220][i])]),
 compliance:96+delta,recall:.1,issues:count(2),claims:[5,3,3,2,1].map(count),complaints:[3,9,7,6,4].map(count),
 supplier:[2.4,2.2,2.3,2,1.8,1.9].map(v=>Number((v+delta*.1).toFixed(1))),
 costs:[12,10,6,4].map(n=>Number((n*factor).toFixed(1))),downtime:[1.8,1.1,.5,.3,.2].map(n=>Number((n*factor).toFixed(1)))};
}
function qxChange(field,value){
 if(field==='site'){qxSite=value;if(value!=='all')site=Number(value)}
 else qxPeriod=Number(value);
 qxMount();$('qx-'+field)?.focus({preventScroll:true});
}
function qxOpen(key){
 const entry=qxDetails.get(key);if(!entry)return;
 flatDrawer(entry[0],'<p class="fg-sub">'+flatSafe(qxScope())+' · '+qxPeriods[qxPeriod]+' · Simulation</p>'+flatTable(entry[1],entry[2])+(entry[3]?'<p class="fg-sub">'+flatSafe(entry[3])+'</p>':''));
}
function qxRegister(key,title,cols,rows,note){qxDetails.set(key,[title,cols,rows,note])}
function qxRing(value,text,label,mini=false,color){
 return '<div data-chart-reading="'+flatSafe(label?dashboardTitleCase(label)+' · '+text:text)+'" class="qx-ring '+(mini?'qx-mini-ring':'')+'" style="--qv:'+Math.max(0,Math.min(100,value))+'%;--qc:'+(color||'#79e9dc')+'"><div><span>'+flatSafe(text)+(label?'<small>'+flatSafe(label)+'</small>':'')+'</span></div></div>';
}
function qxCard(title,value,key,body,wide=false){
 return '<section class="qx-card '+(wide?'qx-wide':'')+'"><div class="qx-card-head"><h2>'+flatSafe(title)+'</h2><span class="qx-value">'+flatSafe(value)+'</span><button onclick="qxOpen(\''+key+'\')" aria-label="Details for '+flatSafe(title)+'">Details</button></div>'+body+'</section>';
}
function qxChart(key,spec){
 qxCharts.set(key,spec);
 return '<canvas id="qx-chart-'+key+'" class="qx-chart" aria-hidden="true"></canvas><p class="qx-tip" id="qx-tip-'+key+'" role="status">'+(spec.target!==undefined?'Target '+spec.target+' '+spec.unit:spec.type==='pareto'?'Hours · Cyan line is cumulative share (%)':spec.unit)+'</p>';
}
function qxChartPaint(){
 qxCharts.forEach((s,key)=>{
  const c=$('qx-chart-'+key);if(!c)return;
  const w=c.clientWidth,h=c.clientHeight;if(w<40||h<35)return;
  const dp=Math.min(devicePixelRatio,2);c.width=w*dp;c.height=h*dp;
  const x=c.getContext('2d');x.scale(dp,dp);x.font='10px system-ui';x.fillStyle='#c1dae8';
  const left=30,right=w-(s.type==='pareto'?31:12),top=10,bottom=h-21,steps=s.values.length;
  const sum=s.values.reduce((a,b)=>a+b,0),max=Math.max(...s.values,s.target??0,1)*1.12;
  const y=v=>bottom-(bottom-top)*v/max,u=i=>left+(right-left)*(i+.5)/steps;
  x.textAlign='right';
  for(let i=0;i<=3;i++){const v=max*i/3,py=y(v);x.beginPath();x.strokeStyle='#355770';x.moveTo(left,py);x.lineTo(right,py);x.stroke();x.fillText(Number(v.toFixed(v<10?1:0)),left-4,py+3)}
  if(s.target!==undefined){x.strokeStyle='#f3bf85';x.setLineDash([4,3]);x.beginPath();x.moveTo(left,y(s.target));x.lineTo(right,y(s.target));x.stroke();x.setLineDash([])}
  const line=(values,project,color)=>{x.beginPath();x.strokeStyle=color;x.lineWidth=2;values.forEach((v,i)=>i?x.lineTo(u(i),project(v)):x.moveTo(u(i),project(v)));x.stroke();x.fillStyle=color;values.forEach((v,i)=>{x.beginPath();x.arc(u(i),project(v),2.6,0,Math.PI*2);x.fill()})};
  let running=0;
  if(s.type==='line')line(s.values,y,qxColors[0]);
  else{s.values.forEach((v,i)=>{const baseline=s.type==='cascade'&&i<steps-1?running:0;const bar=(right-left)/steps*.56;x.fillStyle=qxColors[i%qxColors.length];x.fillRect(u(i)-bar/2,y(baseline+v),bar,y(baseline)-y(baseline+v));running+=v})}
  if(s.type==='pareto'){
   line(s.values.map((_,i)=>sum?s.values.slice(0,i+1).reduce((n,v)=>n+v,0)/sum:0),v=>bottom-(bottom-top)*v,qxColors[0]);
   x.fillStyle='#a7e5e7';x.textAlign='left';
   [0,50,100].forEach(v=>x.fillText(v+'%',right+2,bottom-(bottom-top)*v/100+3));
  }
  x.textAlign='center';x.fillStyle='#bfd7e5';s.labels.forEach((name,i)=>{const short=name.length>12?name.slice(0,10)+'…':name;x.fillText(dashboardTitleCase(short),u(i),h-6,(right-left)/steps-2)});
  const hit=e=>Math.max(0,Math.min(steps-1,Math.floor((e.offsetX-left)*steps/(right-left))));
  const tip=$('qx-tip-'+key),label=tip.textContent;
  c.onpointermove=e=>{
   const i=hit(e);
   const cumulative=s.type==='pareto'&&sum?' · '+qxFmt(100*s.values.slice(0,i+1).reduce((n,v)=>n+v,0)/sum,1)+'% Cumulative':'';
   const reading=dashboardTitleCase(s.labels[i])+' · '+chartReading(s.values[i],s.unit)+cumulative;
   tip.textContent=reading;
   chartHoverShow(e,reading);
  };
  c.onpointerleave=()=>{tip.textContent=label;chartHoverHide()};
  c.onclick=e=>{const i=hit(e);flatDrawer(s.labels[i]+' · '+s.title,'<p class="fg-sub">'+flatSafe(qxScope())+' · Simulation</p>'+flatTable(['Measure','Value'],[[s.title,s.values[i]+' '+s.unit],...(s.target===undefined?[]:[['Target',s.target+' '+s.unit]])]));};
 });
}
function qxMount(){
 const root=$('quality-workspace');if(!root)return;
 qxCharts.clear();qxDetails.clear();
 const d=qxData(),siteOptions=[['all','All sites'],...sites.map((s,i)=>[String(i),s[0]])],sum=a=>a.reduce((n,v)=>n+v,0);
 const select=(id,items,current)=>'<select id="qx-'+id+'" onchange="qxChange(\''+id+'\',this.value)">'+items.map(([key,name])=>'<option value="'+key+'" '+(String(current)===key?'selected':'')+'>'+flatSafe(name)+'</option>').join('')+'</select>';
 const head='<div class="qx-head"><div><div class="fg-kicker">QUALITY / FLAT GLASS</div><h1>Quality</h1></div><div class="qx-tools"><label>Factory '+select('site',siteOptions,qxSite)+'</label><label>Time frame '+select('period',qxPeriods.map((v,i)=>[String(i),v]),qxPeriod)+'</label><span class="badge">SIMULATION</span></div></div>';
 const lineNames=d.idx.map(i=>flatConfig[i].name),lineShort=d.idx.map(i=>lines[i][0]);
 qxRegister('quality','Overall quality',['Line','Inspected','Accepted','First-pass yield (%)'],d.idx.map((i,j)=>[lineNames[j],qualityInspected[i],qualityAccepted[i],qxFmt(d.lineYield[j],2)]),'Overall quality = first-pass accepted ÷ inspected. Quality uses the selected-site inspection snapshot.');
 const quality=qxCard('Overall quality','','quality','<div class="qx-summary">'+qxRing(d.yield,qxFmt(d.yield,1)+'%','First-pass yield')+'<div class="qx-chart-small">'+qxChart('quality',{type:'bars',title:'First-pass yield',labels:lineShort,values:d.lineYield.map(n=>Number(n.toFixed(1))),unit:'%',target:98})+'</div></div>');
 const segments=['Dissatisfied','Neutral','Satisfied','Very satisfied'];
 qxRegister('satisfaction','Customer satisfaction',['Category','Share (%)'],segments.map((s,i)=>[s,d.segments[i]]),'The overall survey score is an illustrative index. The response distribution is shown separately.');
 const satisfaction=qxCard('Customer satisfaction',d.satisfaction+'%','satisfaction','<div class="qx-summary">'+qxRing(d.satisfaction,d.satisfaction+'%','Survey score')+'<div class="qx-subgrid">'+segments.map((s,i)=>'<button onclick="qxOpen(\'satisfaction\')">'+s+' <strong>'+d.segments[i]+'%</strong></button>').join('')+'</div></div>');
 const avg=d.ratings.reduce((n,[v,c])=>n+v*c,0)/Math.max(1,d.ratings.reduce((n,[,c])=>n+c,0));
 qxRegister('ratings','Product ratings',['Product family','Rating / 5','Reviews'],qxProducts.map((p,i)=>[p,...d.ratings[i]]),'Product families are illustrative examples.');
 const ratings=qxCard('Top 7 product ratings',qxFmt(avg,1)+' / 5','ratings','<div class="qx-ratings">'+qxProducts.map((p,i)=>{qxRegister('rating-'+i,p+' · Customer ratings',['Rating / 5','Reviews'],[[...d.ratings[i]]]);return '<button onclick="qxOpen(\'rating-'+i+'\')"><span>'+p+'</span><i aria-hidden="true">★</i><b>'+qxFmt(d.ratings[i][0],1)+'</b><small>'+qxFmt(d.ratings[i][1])+' reviews</small></button>'}).join('')+'</div>',true);
 const complianceItems=[['Compliance',d.compliance+'%',d.compliance,'#70eadb'],['Recall rate',d.recall+'%',d.recall,'#96a6e9'],['Open legal issues',d.issues+' open',d.issues?100:0,'#ffc383']];
 qxRegister('compliance','Regulatory and quality compliance',['Indicator','Sample value'],complianceItems.map(r=>r.slice(0,2)),'Illustrative indicators. Company compliance records and legal disclosures are not connected.');
 const compliance=qxCard('Regulatory compliance','','compliance','<div class="qx-compliance">'+complianceItems.map(([name,value,percent,color])=>'<button onclick="qxOpen(\'compliance\')">'+qxRing(percent,value,'',true,color)+'<span>'+name+'</span></button>').join('')+'</div>');
 qxRegister('delivery','Delivery status',['Order status','Count'],[['On time',d.onTime],['Late',d.late]]);
 const delivery=qxCard('Delivery status',qxFmt(d.delivery,1)+'%','delivery','<div class="qx-summary">'+qxRing(d.delivery,qxFmt(d.delivery,1)+'%','On time')+'<div class="qx-subgrid"><button onclick="qxOpen(\'delivery\')">On-time orders <strong>'+d.onTime+'</strong></button><button onclick="qxOpen(\'delivery\')">Late orders <strong>'+d.late+'</strong></button></div></div>');
 const chartCard=(key,title,value,type,labels,values,unit,target)=>{
  qxRegister(key,title,['Category','Value ('+unit+')'],labels.map((l,i)=>[l,values[i]]),target===undefined?'':'Simulation target '+target+' '+unit);
  return qxCard(title,value,key,qxChart(key,{type,title,labels,values,unit,target}));
 };
 const claims=chartCard('claims','Top 5 warranty claim products',sum(d.claims)+' claims','bars',qxProducts.slice(0,5),d.claims,'claims');
 const complaintNames=['Customer service','Product','Delivery','Quality','Support'];
 qxRegister('complaints','Consumer complaints',['Category','Cases'],complaintNames.map((l,i)=>[l,d.complaints[i]]));
 const complaints=qxCard('Consumer complaints',sum(d.complaints)+' cases','complaints','<div class="qx-tiles">'+complaintNames.map((l,i)=>{qxRegister('complaint-'+i,l+' complaints',['Category','Cases'],[[l,d.complaints[i]]]);return '<button onclick="qxOpen(\'complaint-'+i+'\')">'+l+'<b>'+d.complaints[i]+'</b></button>'}).join('')+'</div>');
 const supplier=chartCard('supplier','Supplier defect rate',qxFmt(d.supplier.at(-1),1)+'%','line',d.supplier.map((_,i)=>'P'+(i+1)),d.supplier,'%',2);
 const defects=chartCard('defects','Defect rate',qxFmt(100-d.yield,1)+'%','bars',lineShort,d.lineYield.map(n=>Number((100-n).toFixed(2))),'%',2);
 const costs=chartCard('cost','Cost of poor quality','EGP '+qxFmt(sum(d.costs),sum(d.costs)%1?1:0)+'k','cascade',['Scrap','Rework','Returns','Inspection','Total'],[...d.costs,Number(sum(d.costs).toFixed(1))],'EGP k');
 const downtime=chartCard('downtime','Top 5 downtime causes',qxFmt(sum(d.downtime),1)+' h','pareto',['Changeover','Stops','Material','QA hold','Other'],d.downtime,'h');
 const inspection='<details class="qx-inspection" '+(qxInspectionOpen?'open':'')+' ontoggle="qxInspectionOpen=this.open;requestAnimationFrame(flatPaintQuality)"><summary>Inspection details · Defect Pareto and sheet map</summary>'+(qxSite==='all'?'<p class="fg-sub">Inspection map sample · '+flatSafe(sites[site][0])+'</p>':'')+flatQualityMarkup()+'</details>';
 root.innerHTML=head+'<div class="qx-grid">'+quality+satisfaction+ratings+compliance+delivery+claims+complaints+supplier+defects+costs+downtime+'</div><div class="qx-foot"><span>'+flatSafe(qxScope())+' · '+qxPeriods[qxPeriod]+' · Illustrative quality measures</span><button onclick="document.querySelector(\'.qx-inspection\').open=true;document.querySelector(\'.qx-inspection\').scrollIntoView({block:\'nearest\'})">Inspection details</button></div>'+inspection;
 requestAnimationFrame(qxChartPaint);
}
const qxPreviousRender=render;
render=function(){
 if(page!==6){qxPreviousRender();return}
 const current=page;page=8;try{qxPreviousRender()}finally{page=current}
 document.body.classList.remove('factory-viewport');
 const nav=$('nav');nav.hidden=false;
 nav.querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(6)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const a=nav.querySelector('[aria-current="page"]');if(a)nav.scrollLeft=Math.max(0,a.offsetLeft-nav.clientWidth/2);
 $('main').innerHTML='<div class="qx-page" id="quality-workspace"></div>';qxMount();
};
window.addEventListener('resize',qxChartPaint);
render();

