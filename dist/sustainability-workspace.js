'use strict';
let susSite='all',susPeriod=1;
const susPeriods=['Last 4 weeks','Last 6 weeks','Last 8 weeks'];
const susColors=['#50deed','#a291ff','#ff7fb1','#6ce4ae'];
const susChartStore=new Map();
const susFormat=(n,d=1)=>n.toLocaleString('en',{maximumFractionDigits:d});
function susScope(){return susSite==='all'?'All sites':sites[Number(susSite)][0]}
function susData(){
 const index=susSite==='all'?null:Number(susSite),offset=index===null?0:index-1;
 const start=[4,2,0][susPeriod],weeks=Array.from({length:8-start},(_,i)=>'W'+(start+i+1));
 const series=(values,scale)=>values.slice(start).map(n=>Number((n+offset*scale).toFixed(2)));
 const chosen=index===null?[0,1,2]:[index],totals=i=>chosen.reduce((n,j)=>n+utilityData(i,j,2).amount,0);
 const renew=100*totals(3)/totals(2);
 return {weeks,renew,energy:series([4.69,4.58,4.61,4.48,4.43,4.49,4.38,4.3],.08),emissions:series([.49,.48,.475,.47,.46,.45,.45,.44],.01),
 water:series([63,66,65,70,68,72,74,76],2),cullet:series([36,38,37,39,40,39,41,42],2),
 intake:[420,100,145].map(v=>v+offset*11),waste:[7.4,2.1,.9].map(v=>Number((v+offset*.2).toFixed(1))),renewSites:chosen.map(i=>[sites[i][0],Number(utilityData(3,i,2).amount.toFixed(1)),Number(utilityData(2,i,2).amount.toFixed(1))]),
 stack:[71,52,47].map(n=>n+offset*4)};
}
function susChange(field,value){if(field==='site')susSite=value;else susPeriod=Number(value);susMount();$('sus-'+field)?.focus({preventScroll:true})}
function susRing(value,name,key,desc){
 const percent=susFormat(value,0);
 return '<div class="sus-metric"><div class="sus-ring" data-chart-reading="'+flatSafe(dashboardTitleCase(name)+' · '+chartReading(Number(value.toFixed(2)),'%'))+'" style="--sus-value:'+Math.max(0,Math.min(100,value))+'%;--sus-key:'+key+'"><span>'+percent+'%</span></div><div><h2>'+name+'</h2><strong>'+percent+'%</strong><small>'+desc+'</small></div></div>';
}
function susDetail(id){
 const s=susChartStore.get(id);if(!s)return;
 flatDrawer(s.title,'<p class="fg-sub">'+flatSafe(susScope())+' · '+flatSafe(s.context??susPeriods[susPeriod])+' · Simulation</p>'+flatTable(['Category',...s.series.map(([name])=>name+' ('+s.unit+')')],s.labels.map((label,i)=>[label,...s.series.map(([,v])=>susFormat(v[i],2))])));
}
function susCard(id,title,kind,unit,labels,series,context){
 const s={title,kind,unit,labels,series,context};susChartStore.set(id,s);
 return '<section class="sus-card '+(kind==='area'||kind==='line'?'sus-trend':'')+'"><div class="sus-card-head"><h2>'+title+'</h2><button onclick="susDetail(\''+id+'\')">View data</button></div><div class="sus-legend">'+series.map(([n],i)=>'<span style="--sus-key:'+susColors[i]+'">'+n+'</span>').join('')+'</div><canvas id="sus-chart-'+id+'" aria-hidden="true"></canvas><p id="sus-tip-'+id+'" class="sus-tip" role="status">'+flatSafe(context??unit)+'</p></section>';
}
function susPaint(){
 susChartStore.forEach((s,id)=>{
  const c=$('sus-chart-'+id);if(!c)return;
  const w=c.clientWidth,h=c.clientHeight;if(w<50||h<35)return;
  const dp=Math.min(devicePixelRatio,2);c.width=w*dp;c.height=h*dp;const x=c.getContext('2d');x.scale(dp,dp);x.font='11px system-ui';
  const left=36,right=w-8,top=9,bottom=h-20,count=s.labels.length;
  const all=s.series.flatMap(([,v])=>v),maximum=Math.max(...all,0.01),minimum=Math.min(...all);
  const trend=s.kind==='line'||s.kind==='area',low=trend?Math.max(0,minimum-(maximum-minimum)*.28):0,high=maximum+Math.max((maximum-low)*.12,.01);
  const step=(right-left)/count,px=i=>left+step*(i+.5),py=n=>bottom-(n-low)*(bottom-top)/(high-low);
  x.textAlign='right';x.fillStyle='#b8cbe5';
  for(let i=0;i<=3;i++){const v=low+(high-low)*i/3,y=py(v);x.strokeStyle='#47668470';x.beginPath();x.moveTo(left,y);x.lineTo(right,y);x.stroke();x.fillText(susFormat(v,high<10?2:0),left-4,y+3)}
  s.series.forEach(([,values],j)=>{
   const color=susColors[j],trace=()=>{x.beginPath();values.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(px(i),py(v)))};
   if(trend){
    if(s.kind==='area'){const g=x.createLinearGradient(0,top,0,bottom);g.addColorStop(0,color+'65');g.addColorStop(1,color+'05');trace();x.lineTo(px(count-1),bottom);x.lineTo(px(0),bottom);x.closePath();x.fillStyle=g;x.fill()}
    trace();x.strokeStyle=color;x.lineWidth=2;x.stroke();x.fillStyle=color;values.forEach((v,i)=>{x.beginPath();x.arc(px(i),py(v),2.8,0,Math.PI*2);x.fill()});
   }else{
    const width=step*.67/s.series.length,g=x.createLinearGradient(0,top,0,bottom);g.addColorStop(0,color);g.addColorStop(1,color+'55');x.fillStyle=g;
    values.forEach((v,i)=>x.fillRect(px(i)-step*.335+j*width,py(v),Math.max(2,width-3),bottom-py(v)));
   }
  });
  x.textAlign='center';x.fillStyle='#bfd3e8';
  s.labels.forEach((l,i)=>{if(count<5||w>250||i%2===0)x.fillText(dashboardTitleCase(l),px(i),h-5,Math.max(10,step-3))});
  const tip=$('sus-tip-'+id);c.style.cursor='pointer';
  c.onpointermove=e=>{
   const i=Math.max(0,Math.min(count-1,Math.floor((e.offsetX-left)/step)));
   const reading=s.labels[i]+' · '+s.series.map(([name,values])=>dashboardTitleCase(name)+' '+chartReading(values[i],s.unit)).join(' · ');
   tip.textContent=reading;
   chartHoverShow(e,reading);
  };
  c.onpointerleave=()=>{tip.textContent=s.context??s.unit;chartHoverHide()};
  c.onclick=()=>susDetail(id);
 });
}
function susMount(){
 const root=$('sustainability-workspace');if(!root)return;
 susChartStore.clear();
 const d=susData(),last=v=>v.at(-1),select=(id,items,val)=>'<select id="sus-'+id+'" onchange="susChange(\''+id+'\',this.value)">'+items.map(([key,name])=>'<option value="'+key+'" '+(String(val)===String(key)?'selected':'')+'>'+flatSafe(name)+'</option>').join('')+'</select>';
 const head='<div class="sus-head"><div><span class="fg-kicker">NETWORK / RESOURCE PERFORMANCE</span><h1>Sustainability</h1></div><div class="sus-filters"><label>Site '+select('site',[['all','All sites'],...sites.map((s,i)=>[i,s[0]])],susSite)+'</label><label>Trend window '+select('period',susPeriods.map((n,i)=>[i,n]),susPeriod)+'</label><span class="badge">SIMULATION</span></div></div>';
 const kpis='<div class="sus-top">'+susRing(last(d.water),'Water recovered',susColors[0],'Share reused')+susRing(last(d.cullet),'Cullet in batch',susColors[1],'Share of batch input')+susRing(d.renew,'Renewable electricity',susColors[3],'30-day share of demand')+'<div class="sus-metric"><div><h2>Carbon intensity</h2><strong>'+susFormat(last(d.emissions),2)+' tCO₂e/t</strong><small>Per tonne of saleable glass</small></div></div></div>';
 const cards=[
  susCard('energy','Furnace energy intensity','area','GJ/t',d.weeks,[['Energy intensity',d.energy]]),
  susCard('carbon','Carbon intensity trend','line','tCO₂e/t',d.weeks,[['Emissions intensity',d.emissions]]),
  susCard('recovery','Water reuse & cullet share','line','%',d.weeks,[['Water recovered',d.water],['Cullet input',d.cullet]]),
  susCard('intake','Water withdrawal by area','bars','m³',['Cooling','Batch house','Utilities'],[['Withdrawal',d.intake]],'Illustrative daily withdrawal'),
  susCard('renewable','Electricity and renewable generation','bars','MWh',d.renewSites.map(r=>r[0]),[['Electricity demand',d.renewSites.map(r=>r[2])],['Renewable generation',d.renewSites.map(r=>r[1])]],'Last 30 days · Simulated energy totals'),
  susCard('waste','Waste streams','bars','t/week',['Cullet returned','Packaging recovered','Disposal'],[['Material',d.waste]],'Illustrative weekly material flow')
 ];
 const stackLabels=['NOₓ','SOₓ','Particulate'];
 susChartStore.set('stack',{title:'Stack readings against example limits',unit:'% of limit',labels:stackLabels,series:[['Measured',d.stack],['Example limit',[100,100,100]]],context:'Simulated stack sample'});
 const stack='<section class="sus-card"><div class="sus-card-head"><h2>Stack readings against limits</h2><button onclick="susDetail(\'stack\')">View data</button></div><div class="sus-track-list">'+stackLabels.map((p,i)=>'<div class="sus-track-row" data-chart-reading="'+flatSafe(p+' · '+chartReading(d.stack[i],'%')+' Of Example Limit')+'"><span>'+p+'</span><b>'+d.stack[i]+'% of limit</b><i aria-hidden="true" style="--sus-key:'+susColors[i]+'"><span style="width:'+d.stack[i]+'%"></span></i></div>').join('')+'</div><small>Simulation limits · For comparison only</small></section>';
 root.innerHTML=head+kpis+'<div class="sus-grid">'+cards.join('')+stack+'</div><p class="sus-foot">'+flatSafe(susScope())+' · Illustrated factory sustainability data</p>';
 requestAnimationFrame(susPaint);
}
const susPrevious=render;
render=function(){
 if(page!==7){susPrevious();return}
 const old=page;page=8;try{susPrevious()}finally{page=old}
 document.body.classList.remove('factory-viewport');
 const nav=$('nav');nav.hidden=false;
 nav.querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(7)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const active=nav.querySelector('[aria-current="page"]');if(active)nav.scrollLeft=Math.max(0,active.offsetLeft-nav.clientWidth/2);
 $('main').innerHTML='<div id="sustainability-workspace" class="sus-page"></div>';susMount();
};
window.addEventListener('resize',susPaint);
render();
