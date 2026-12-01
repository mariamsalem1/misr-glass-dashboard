'use strict';
const utilityResources=[
 {name:'Water',label:'Water consumption',unit:'m³',icon:'◉',color:'#94dfff',totals:[720,792,665],budget:[850,900,800],reading:'Supply pressure',readingValues:['5.8 bar','6.2 bar','5.5 bar']},
 {name:'Gas',label:'Gas consumption',unit:'Nm³',icon:'◆',color:'#ffca83',totals:[4720,5460,4290],budget:[5650,6600,5200],reading:'Inlet pressure',readingValues:['2.6 bar','2.7 bar','2.5 bar']},
 {name:'Electricity',label:'Electricity consumption',unit:'MWh',icon:'ϟ',color:'#bbaaff',totals:[109.2,125.4,96.8],budget:[122,138,110],reading:'Sample peak demand',readingValues:['5.5 MW','6.2 MW','4.8 MW']},
 {name:'Renewable resources',label:'Renewable generation',unit:'MWh',icon:'✺',color:'#a2f3cf',totals:[19.7,25.2,15.6],reading:'Illustrative source',readingValues:['Solar PV','Solar PV','Solar PV']}
];
const utilityPeriods=[['Today',1],['Last 7 days',7],['Last 30 days',30]];
let utilitySelected=0,utilityPeriod=0;
const utilityFormat=(n,d=1)=>n.toLocaleString('en',{maximumFractionDigits:d});
function utilityData(index,which=site,period=utilityPeriod){
 const r=utilityResources[index],[periodName,days]=utilityPeriods[period],factors=[1,.96,.93];
 const amount=Number((r.totals[which]*days*factors[period]).toFixed(1));
 const denominator=index===3?utilityData(2,which,period).amount:r.budget[which]*days;
 const shape=[[.83,.94,.91,1.04,1,1.12,1.23],[.79,.98,.92,1.17,1.01,1.14,1.2],[.83,1,.94,1.09,1.02,1.17,1.22],[.81,.92,.99,1.04,1.1,1.17,1.25]][index];
 const sum=shape.reduce((a,b)=>a+b,0),scale=index<2?1:10,totalUnits=Math.round(amount*scale);
 const samples=shape.map((v,i,arr)=>Math.round(totalUnits*arr.slice(0,i+1).reduce((a,b)=>a+b,0)/sum)-Math.round(totalUnits*arr.slice(0,i).reduce((a,b)=>a+b,0)/sum)).map(v=>v/scale);
 const shownAmount=samples.reduce((a,b)=>a+b,0);
 const labels=samples.map((_,i)=>period===0?'Interval '+(i+1):period===1?'Day '+(i+1):'Bucket '+(i+1));
 return {...r,amount:shownAmount,denominator,ratio:100*shownAmount/denominator,samples,labels,periodName,readingValue:r.readingValues[which],siteName:sites[which][0]};
}
function utilityChoose(index,origin){utilitySelected=index;utilityMount();$('utility-'+origin+'-'+index)?.focus({preventScroll:true})}
function utilityTime(i){utilityPeriod=i;utilityMount();$('utility-period')?.focus({preventScroll:true})}
function utilityTable(columns,rows){
 return '<div class="table"><table><thead><tr>'+columns.map(c=>'<th scope="col">'+flatSafe(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function utilityInspect(point){
 const d=utilityData(utilitySelected),extra=point===undefined?'':('<h3>'+d.labels[point]+'</h3><p>'+utilityFormat(d.samples[point])+' '+d.unit+' · simulated interval total</p>');
 flatDrawer(d.name+' · resource detail','<p>'+flatSafe(d.siteName)+' · '+d.periodName+' · Simulation</p>'+extra+utilityTable(['Measure','Value'],[[d.label,utilityFormat(d.amount)+' '+d.unit],[utilitySelected===3?'Electricity demand':'Period budget',utilityFormat(d.denominator)+' '+d.unit],[d.reading,flatSafe(d.readingValue)]]));
}
function utilityBreakdown(){
 const d=utilityData(utilitySelected);
 flatDrawer(d.name+' · site breakdown','<p>'+d.periodName+' · Compare whole-factory totals · Simulation</p>'+utilityTable(['Site',d.label+' ('+d.unit+')',utilitySelected===3?'Share of electricity demand':'Budget used'],sites.map((s,i)=>{const row=utilityData(utilitySelected,i);return [flatSafe(s[0]),utilityFormat(row.amount),utilityFormat(row.ratio)+'%']})));
}
function utilityMount(){
 const root=$('utility-workspace');if(!root)return;
 const d=utilityData(utilitySelected),ratio=utilityFormat(d.ratio,0),renewable=utilitySelected===3;
 const filters='<div class="utility-top"><h1>Utilities</h1><label>Factory<select id="utility-site" onchange="selectSite(Number(this.value));document.getElementById(\'utility-site\').focus()">'+sites.map((s,i)=>'<option value="'+i+'" '+(i===site?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('')+'</select></label><label>Time frame<select id="utility-period" onchange="utilityTime(Number(this.value))">'+utilityPeriods.map(([name],i)=>'<option value="'+i+'" '+(i===utilityPeriod?'selected':'')+'>'+name+'</option>').join('')+'</select></label><button onclick="tab(0)">Overview map</button><span class="badge">SIMULATION</span></div>';
 function card(r,i,large){
  const type=large?'tile':'kpi',caption=i===3?'Share of electricity demand':'Of period budget';
  return '<button class="utility-'+type+'" id="utility-'+type+'-'+i+'" aria-pressed="'+(i===utilitySelected)+'" style="--u-color:'+r.color+'" onclick="utilityChoose('+i+',\''+type+'\')">'+(large?'<h2><span class="utility-icon" aria-hidden="true">'+r.icon+'</span>'+r.name+'</h2>':'<span>'+r.label+'</span>')+'<strong>'+utilityFormat(r.amount)+' <span class="utility-unit">'+r.unit+'</span></strong>'+(large?'<small>'+r.label+'</small><canvas id="utility-spark-'+i+'" aria-hidden="true"></canvas><small>'+utilityFormat(r.ratio,0)+'% · '+caption+'</small>':'<small>Whole factory · '+r.periodName+'</small>')+'</button>';
 }
 const resources=utilityResources.map((_,i)=>utilityData(i));
 root.innerHTML=filters+'<div class="utility-kpis" aria-label="Utility totals">'+resources.map((r,i)=>card(r,i,false)).join('')+'</div><div class="utility-strip"><strong>Utilities intelligence</strong><span>'+flatSafe(d.siteName)+' · '+d.periodName+' · Whole factory</span><button onclick="utilityBreakdown()">Usage breakdown</button></div><div class="utility-body"><section class="utility-selector" aria-label="Select a utility">'+resources.map((r,i)=>card(r,i,true)).join('')+'</section><section class="utility-detail" style="--u-color:'+d.color+'" aria-label="Selected utility outlook"><div class="utility-heading"><div><h2>'+d.name+' · Resource outlook</h2><small>Select a chart point to inspect its reading</small></div><button onclick="utilityInspect()">Inspect</button></div><div class="utility-meter"><div class="utility-ring" data-chart-reading="'+flatSafe((renewable?'Demand Share':'Budget Used')+' · '+chartReading(Number(d.ratio.toFixed(2)),'%'))+'" style="--u-ratio:'+Math.min(d.ratio,100)+'%"><div><strong>'+ratio+'%</strong><small>'+(renewable?'Demand share':'Budget used')+'</small></div></div><div class="utility-meter-data"><strong>'+utilityFormat(d.amount)+' <span class="utility-unit">'+d.unit+'</span></strong><div><small>'+(renewable?'Electricity demand':'Period budget')+' · '+utilityFormat(d.denominator)+' '+d.unit+'</small></div><div class="utility-reading"><span>'+d.reading+'</span><b>'+flatSafe(d.readingValue)+'</b></div></div></div><div class="utility-chart"><div class="utility-heading"><h2>'+d.name+' profile</h2><small>'+d.unit+' per interval</small></div><canvas id="utility-trend" aria-hidden="true"></canvas><p id="utility-tip" class="utility-tip" role="status"></p><details class="utility-table"><summary>View chart data</summary>'+utilityTable(['Interval','Total ('+d.unit+')','Details'],d.samples.map((v,i)=>[d.labels[i],utilityFormat(v),'<button onclick="utilityInspect('+i+')">Inspect '+d.labels[i]+'</button>']))+'</details></div><p class="utility-foot">Simulation data · Meter readings, budgets, and renewable capacity are illustrative.</p></section></div>';
 requestAnimationFrame(utilityPaint);
}
function utilityPaint(){
 if(!$('utility-workspace'))return;
 for(let i=0;i<4;i++)utilityDraw($('utility-spark-'+i),utilityData(i),false);
 utilityDraw($('utility-trend'),utilityData(utilitySelected),true);
}
function utilityDraw(c,d,full){
 if(!c)return;
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const dp=Math.min(devicePixelRatio,2);c.width=w*dp;c.height=h*dp;
 const ctx=c.getContext('2d');ctx.scale(dp,dp);ctx.font='11px system-ui';
 const left=full?43:5,right=w-10,top=13,base=h-(full?22:7);
 const max=Math.max(...d.samples)*1.16,min=full?0:Math.min(...d.samples)*.9;
 const x=i=>left+(right-left)*i/(d.samples.length-1),y=v=>base-(v-min)*(base-top)/(max-min);
 if(full){
  ctx.textAlign='right';
  for(let i=0;i<=4;i++){const v=max*i/4,py=y(v);ctx.strokeStyle='#3f576d';ctx.beginPath();ctx.moveTo(left,py);ctx.lineTo(right,py);ctx.stroke();ctx.fillStyle='#c4d5e7';ctx.fillText(utilityFormat(v,0),left-6,py+4)}
 }
 const line=()=>{ctx.beginPath();d.samples.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)))};
 if(full){const gradient=ctx.createLinearGradient(0,top,0,base);gradient.addColorStop(0,d.color+'77');gradient.addColorStop(1,d.color+'08');line();ctx.lineTo(right,base);ctx.lineTo(left,base);ctx.closePath();ctx.fillStyle=gradient;ctx.fill()}
 line();ctx.strokeStyle=d.color;ctx.lineWidth=2;ctx.stroke();
 ctx.textAlign='center';
 d.samples.forEach((v,i)=>{ctx.fillStyle=d.color;ctx.beginPath();ctx.arc(x(i),y(v),full?3.7:2.8,0,Math.PI*2);ctx.fill();if(full){ctx.fillStyle='#c4d5e7';ctx.fillText(d.labels[i].replace('Interval ','I').replace('Bucket ','B').replace('Day ','D'),x(i),h-4)}});
 const maxIndex=d.samples.length-1;
 const hit=e=>Math.round(Math.max(0,Math.min(maxIndex,(e.offsetX-left)*maxIndex/(right-left))));
 c.onpointermove=e=>{
  const i=hit(e);
  const reading=dashboardTitleCase(d.labels[i])+' · '+chartReading(d.samples[i],d.unit);
  if(full)$('utility-tip').textContent=reading;
  chartHoverShow(e,reading);
 };
 c.onpointerleave=()=>{if(full)$('utility-tip').textContent='';chartHoverHide()};
 if(full){c.style.cursor='pointer';c.onclick=e=>utilityInspect(hit(e))}
}
const utilityBeforeRender=render;
render=function(){
 if(page!==3){utilityBeforeRender();return}
 const current=page;page=8;try{utilityBeforeRender()}finally{page=current}
 $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(3)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 $('main').innerHTML='<div class="utility-workspace" id="utility-workspace"></div>';
 utilityMount();
};
window.addEventListener('resize',utilityPaint);
render();
