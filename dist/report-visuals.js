'use strict';
const reportVisualCss=`
.report-viz{--rv-border:#58758c;--rv-bg:#102437;--rv-text:#e6f3f9;--rv-muted:#b6ccdb;--rv-track:#243e50;display:grid;gap:9px;padding:0 13px 13px;color:var(--rv-text)}
.report-viz-kpis,.report-viz-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:8px}
.report-viz-kpi,.report-viz-chart{min-width:0;border:1px solid var(--rv-border);border-radius:8px;background:var(--rv-bg);padding:9px;margin:0}
.report-viz-kpi span,.report-viz-kpi small,.report-viz-chart small{display:block;color:var(--rv-muted);font-size:12px}.report-viz-kpi strong{font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}.report-viz-chart figcaption{font-weight:600;margin-bottom:6px}.report-viz-row{display:grid;grid-template-columns:minmax(58px,1fr) minmax(32px,1.4fr) auto;align-items:center;gap:6px;margin:5px 0;font-size:12px}.report-viz-row strong{font-variant-numeric:tabular-nums;font-size:11px}.report-viz-track{height:8px;background:var(--rv-track);border-radius:5px;overflow:hidden}.report-viz-track i{display:block;height:100%;border-radius:5px;background:var(--rv-series)}
.report-viz-ring{width:92px;aspect-ratio:1;display:grid;place-items:center;border-radius:50%;margin:8px auto;background:var(--rv-ring)}.report-viz-ring span{width:73%;aspect-ratio:1;border-radius:50%;display:grid;place-content:center;background:var(--rv-bg);font-size:16px;font-weight:600;text-align:center}
.report-viz-export .report-viz{--rv-border:#cad8e0;--rv-bg:#f1f7fa;--rv-text:#162e41;--rv-muted:#486475;--rv-track:#d9e7ee;padding:0 0 15px}
@media print{.report-viz-chart,.report-viz-kpi{break-inside:avoid}.report-viz{-webkit-print-color-adjust:exact;print-color-adjust:exact}.report-viz-track,.report-viz-ring{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;
const reportVisualColors=['#52b9d6','#63cba8','#a58add','#ebad6f','#d986ac'];
const reportVisualBase=makeReport;
makeReport=function(kind=reportKind,scope=reportScope){
 const report=reportVisualBase(kind,scope);
 if(kind!=='utilities')return report;
 const ids=sites.flatMap((_,i)=>scope==='all'||scope===String(i)?[i]:[]);
 const periodName=utilityPeriods[utilityPeriod][0];
 return {...report,periodName,columns:[...report.columns,'Water consumption (m³)','Gas consumption (Nm³)','Electricity consumption (MWh)','Renewable generation (MWh)'],rows:report.rows.map((row,j)=>[...row,...[0,1,2,3].map(i=>Number(utilityData(i,ids[j],utilityPeriod).amount.toFixed(1)))])};
};
const rvNum=(n,d=0)=>n.toLocaleString('en',{maximumFractionDigits:d});
const rvSum=values=>values.reduce((n,v)=>n+Number(v||0),0);
const rvEscape=reportEscape;
function rvAggregate(rows,key,value){
 const data=new Map();
 rows.forEach(r=>data.set(r[key],(data.get(r[key])??0)+Number(r[value]??0)));
 return [...data];
}
function rvKpi(label,value,note){
 return '<div class="report-viz-kpi"><span>'+rvEscape(label)+'</span><strong>'+rvEscape(value)+'</strong><small>'+rvEscape(note)+'</small></div>';
}
function rvChart(title,rows,unit,digits=0,ring=false){
 if(!rows.length)return '<figure class="report-viz-chart"><figcaption>'+rvEscape(title)+'</figcaption><small>No data in this scope.</small></figure>';
 const total=rvSum(rows.map(r=>r[1])),max=Math.max(1,...rows.map(r=>r[1]));
 let start=0;
 const stops=rows.flatMap((r,i)=>{if(!r[1]||!total)return [];const from=start;start+=100*r[1]/total;return [reportVisualColors[i%reportVisualColors.length]+' '+from+'% '+start+'%']});
 const donut=ring&&total?'<div class="report-viz-ring" data-chart-segments="'+encodeURIComponent(JSON.stringify(rows.map(([label,value])=>[value,label+' · '+chartReading(value,unit)])))+'" aria-hidden="true" style="--rv-ring:conic-gradient('+stops.join(',')+')"><span>'+rvNum(total,digits)+'</span></div>':'';
 const bars=rows.map(([label,v],i)=>'<div class="report-viz-row" data-chart-reading="'+rvEscape(label+' · '+chartReading(v,unit))+'"><span>'+rvEscape(label)+'</span><span class="report-viz-track" aria-hidden="true"><i style="--rv-series:'+reportVisualColors[i%reportVisualColors.length]+';width:'+100*v/max+'%"></i></span><strong>'+rvNum(v,digits)+' '+rvEscape(unit)+'</strong></div>').join('');
 return '<figure class="report-viz-chart"><figcaption>'+rvEscape(title)+'</figcaption>'+donut+bars+'</figure>';
}
function reportVisuals(report){
 const rows=report.rows;let kpis=[],charts=[];
 if(reportKind==='schedule'){
  const statuses=['Feasible','Due date at risk','Split lot required','Outside horizon'];
  const scheduled=rows.filter(r=>r[7]!=='');
  const daily=Array.from({length:7},(_,i)=>['Day '+(i+1),rvSum(scheduled.filter(r=>Number(r[7])===i+1).map(r=>r[5]))]);
  kpis=[['Work orders',rvNum(rows.length),'All records in selection'],['Requested area',rvNum(rvSum(rows.map(r=>r[5])))+' m²','All demand modes'],['Schedule exceptions',rvNum(rows.filter(r=>r[8]!=='Feasible').length),'Late or unscheduled']];
  charts=[rvChart('Schedule status',statuses.map(s=>[s,rows.filter(r=>r[8]===s).length]),'orders',0,true),rvChart('Scheduled output by day',daily,'m²'),rvChart('Demand by mode',rvAggregate(rows,4,5),'m²')];
 }else if(reportKind==='quality'){
  const inspected=rvSum(rows.map(r=>r[3])),accepted=rvSum(rows.map(r=>r[4])),rejected=rvSum(rows.map(r=>r[5]));
  kpis=[['Overall first-pass yield',inspected?rvNum(100*accepted/inspected,2)+'%':'—','Accepted ÷ inspected'],['Inspected',rvNum(inspected),'Sample records in selection'],['Rejected',rvNum(rejected),'First-pass rejects']];
  charts=[rvChart('Inspection outcome',[['Accepted',accepted],['Rejected',rejected]],'records',0,true),rvChart('First-pass yield by line',rows.map(r=>[r[1],Number(r[6])]),'%',2),rvChart('Reject count by line',rows.map(r=>[r[1],Number(r[5])]),'records')];
 }else{
  const water=rvSum(rows.map(r=>r[5])),gas=rvSum(rows.map(r=>r[6])),power=rvSum(rows.map(r=>r[7])),ren=rvSum(rows.map(r=>r[8]));
  kpis=[['Water consumption',rvNum(water,1)+' m³',report.periodName],['Gas consumption',rvNum(gas,1)+' Nm³',report.periodName],['Electricity consumption',rvNum(power,1)+' MWh',report.periodName],['Renewable generation',rvNum(ren,1)+' MWh',power?rvNum(100*ren/power,1)+'% of electricity demand':'No electricity demand in scope']];
  charts=[rvChart('Water consumption by site',rows.map(r=>[r[0],Number(r[5])]),'m³',1),rvChart('Gas consumption by site',rows.map(r=>[r[0],Number(r[6])]),'Nm³',1),rvChart('Electricity consumption by site',rows.map(r=>[r[0],Number(r[7])]),'MWh',1),rvChart('Renewable generation by site',rows.map(r=>[r[0],Number(r[8])]),'MWh',1)];
 }
 return '<section class="report-viz" aria-label="Report analytics"><div class="report-viz-kpis">'+kpis.map(r=>rvKpi(...r)).join('')+'</div><div class="report-viz-charts">'+charts.join('')+'</div></section>';
}
function rvMeta(report){return rvEscape(report.scopeName)+(report.periodName?' · '+rvEscape(report.periodName):'')+' · Simulation data'}
reportPreview=function(){
 const report=makeReport();
 return '<div class="report-meta"><div><h2>'+rvEscape(reportKinds[reportKind])+'</h2><p class="muted">'+rvMeta(report)+'</p></div><span class="badge">'+report.rows.length+' '+(report.rows.length===1?'record':'records')+'</span></div>'+reportVisuals(report)+'<div class="table">'+reportTable(report)+'</div>';
};
reportHtml=function(report){
 const title=rvEscape(reportKinds[reportKind]);
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' | MGM</title><style>body{font:14px system-ui;color:#162e41;max-width:1100px;margin:25px auto;padding:0 16px}h1{margin-bottom:4px}p{color:#486475}table{border-collapse:collapse;width:100%}.table{overflow:auto}th,td{text-align:left;padding:7px;border-bottom:1px solid #cad8e0}th{background:#e7f0f5}@media print{body{margin:5mm;padding:0}tr{break-inside:avoid}}</style><style>'+reportVisualCss+'</style><body class="report-viz-export"><h1>'+title+'</h1><p>Misr Glass Manufacturing · '+rvMeta(report)+'</p>'+reportVisuals(report)+'<h2>Report data</h2><div class="table">'+reportTable(report)+'</div></body></html>';
};
const reportVisualStyle=document.createElement('style');
reportVisualStyle.textContent=reportVisualCss;
document.head.append(reportVisualStyle);
render();
