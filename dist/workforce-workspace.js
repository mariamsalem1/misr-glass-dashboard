'use strict';
const wfRoles={
 Production:['Operator','Shift supervisor','Line technician'],
 Quality:['Inspector','Lab technician','Quality supervisor'],
 Maintenance:['Maintenance technician','Electrical technician','Maintenance supervisor'],
 Packaging:['Packing operator','Dispatch coordinator','Packaging supervisor']
};
const wfCourses={
 Production:['Flat-glass process fundamentals','Equipment operation','Safety refresher'],
 Quality:['Sheet defect classification','Optical inspection','Quality hold and release'],
 Maintenance:['Equipment condition monitoring','Electrical isolation awareness','Preventive maintenance'],
 Packaging:['Glass handling and storage','Packaging verification','Safe dispatch']
};
const wfColors=['#9eeed4','#a8cdfa','#d3aff2','#ffcf9d'];
const wfPeriodOptions=['Today','Last 7 days','Last 30 days'];
const wfState={site:'all',period:0,department:'Production',role:'Operator',learner:'average',network:'employees'};
const wfChartData=new Map();
const wfEmployeeCounts=[38,46,27];
const wfQualifiedCounts=[31,39,21];
const wfFormat=n=>n.toLocaleString('en');
function wfScale(total,i){
 if(wfState.site==='all')return total;
 const idx=Number(wfState.site),first=Math.round(total*.34),second=Math.round(total*.42);
 return [first,second,total-first-second][idx]+(i??0);
}
function wfScope(){return wfState.site==='all'?'All sites':sites[Number(wfState.site)][0]}
function wfChange(name,value){
 wfState[name]=value;
 if(name==='department'){wfState.role=wfRoles[value][0];wfState.learner='average'}
 if(name==='role'||name==='site')wfState.learner='average';
 wfMount();
 $('wf-'+name)?.focus({preventScroll:true});
}
function wfLookup(){
 const dep=Object.keys(wfRoles).indexOf(wfState.department),role=wfRoles[wfState.department].indexOf(wfState.role);
 const person=wfState.learner==='average'?0:Number(wfState.learner.slice(-1));
 const end=Math.min(98,85+dep*2-role*3+person*2+(wfState.site==='all'?0:Number(wfState.site)-1)+Number(wfState.period));
 const completed=Math.max(0,Math.min(9,7-role+Number(person>0)+Number(dep===2)));
 const values=[end-43,end-34,end-25,end-16,end-8,end].map(n=>Math.max(0,n));
 return {end,completed,values,required:wfCourses[wfState.department]};
}
function wfSelect(field,label,items){
 return '<select id="wf-'+field+'" aria-label="'+label+'" onchange="wfChange(\''+field+'\',this.value)">'+items.map(([value,name])=>'<option value="'+flatSafe(value)+'" '+(String(wfState[field])===String(value)?'selected':'')+'>'+flatSafe(name)+'</option>').join('')+'</select>';
}
function wfRoster(which=wfState.site){
 const rows=sites.flatMap((s,i)=>which==='all'||Number(which)===i?[['WF-'+(i+1)+'01',s[0],wfState.department,wfState.role,'Qualified'],['WF-'+(i+1)+'02',s[0],wfState.department,wfState.role,'Training due']]:[]);
 flatDrawer('Qualified roster & assignments','<p class="fg-sub">Illustrative workforce records · '+flatSafe(wfState.department)+' · '+flatSafe(wfState.role)+'</p>'+flatTable(['Learner ID','Site','Department','Assignment','Qualification'],rows));
}
function wfCoursePlan(){
 const p=wfLookup();
 flatDrawer('Course plan · '+wfState.role,'<p class="fg-sub">'+flatSafe(wfState.department)+' · '+flatSafe(wfScope())+' · Simulation</p><p>Assessment score '+p.end+'% · Target 80% · '+p.completed+' of 9 courses complete</p><h3>Required courses</h3>'+flatTable(['Course','Plan status'],p.required.map((name,i)=>[name,i===2&&p.completed<8?'Due':'Complete']))+'<p class="fg-sub">The plan lists required courses for the selected role. The progress count includes elective courses.</p>');
}
function wfChart(id,kind,labels,series,target){
 wfChartData.set(id,{kind,labels,series,target});
 const data=flatTable(['Category',...series.map(([name])=>name+' (%)')],labels.map((l,i)=>[l,...series.map(([,v])=>v[i])]));
 const legend=series.length>1?'<div class="wf-legend">'+series.map(([n],i)=>'<span style="--wf-series:'+wfColors[i]+'">'+flatSafe(n)+'</span>').join('')+'</div>':'';
 return '<canvas id="'+id+'" aria-hidden="true"></canvas><p class="wf-tip" id="'+id+'-tip" role="status"></p>'+legend+'<details class="wf-chart-detail"><summary>View chart data</summary>'+data+'</details>';
}
function wfPaint(){
 wfChartData.forEach(({kind,labels,series,target},id)=>{
  const c=$(id);if(!c)return;
  const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;
  const x=c.getContext('2d');x.scale(d,d);x.font='10px system-ui';
  const left=28,right=w-12,top=13,bottom=h-23,step=(right-left)/labels.length;
  const y=n=>bottom-n*(bottom-top)/100,cx=i=>left+(i+.5)*step;
  x.textAlign='right';x.fillStyle='#a8bfd3';
  [0,50,100].forEach(n=>{const a=y(n);x.strokeStyle='#355065';x.beginPath();x.moveTo(left,a);x.lineTo(right,a);x.stroke();x.fillText(n,left-5,a+3)});
  if(target!==undefined){x.setLineDash([4,4]);x.strokeStyle='#edb77f';x.beginPath();x.moveTo(left,y(target));x.lineTo(right,y(target));x.stroke();x.setLineDash([]);x.fillStyle='#edc59e';x.fillText('Target '+target+'%',right,y(target)-4)}
  series.forEach(([,values],j)=>{
   x.strokeStyle=wfColors[j];x.fillStyle=wfColors[j];
   if(kind==='bars'){const bw=step*.63/series.length;values.forEach((n,i)=>x.fillRect(cx(i)-step*.315+j*bw,y(n),Math.max(1,bw-3),bottom-y(n)))}
   else{x.lineWidth=2;x.beginPath();values.forEach((n,i)=>i?x.lineTo(cx(i),y(n)):x.moveTo(cx(i),y(n)));x.stroke();values.forEach((n,i)=>{x.beginPath();x.arc(cx(i),y(n),2.8,0,Math.PI*2);x.fill()})}
  });
  x.textAlign='center';x.fillStyle='#bed4e4';
  labels.forEach((l,i)=>{if(labels.length<=7||w>340||i%2===0)x.fillText(dashboardTitleCase(l.length>15?l.slice(0,13)+'…':l),cx(i),h-6,Math.max(9,step-2))});
  c.onpointermove=e=>{const i=Math.max(0,Math.min(labels.length-1,Math.floor((e.offsetX-left)/step)));const reading=labels[i]+' · '+series.map(([n,v])=>n+' '+v[i]+'%').join(' · ');$(id+'-tip').textContent=reading;chartHoverShow(e,reading)};
  c.onpointerleave=()=>{$(id+'-tip').textContent='';chartHoverHide()};
 });
}
function wfMount(){
 const root=$('workforce-workspace');if(!root)return;
 wfChartData.clear();
 const p=wfLookup(),scope=wfScope(),period=wfPeriodOptions[wfState.period];
 const siteItems=[['all','All sites'],...sites.map((s,i)=>[i,s[0]])];
 const periodItems=wfPeriodOptions.map((s,i)=>[i,s]);
 const learnerItems=[['average','Role average'],['learner1','Learner 01'],['learner2','Learner 02'],['learner3','Learner 03']];
 const header='<div class="wf-heading"><div><div class="fg-kicker">COORDINATION / WORKFORCE</div><h1>Workforce</h1></div><div class="wf-filter"><label>Factory '+wfSelect('site','Factory',siteItems)+'</label><label>Time frame '+wfSelect('period','Time frame',periodItems)+'</label><span class="badge">SIMULATION</span></div></div>';
 const kpis='<div class="wf-kpis" aria-label="Standardization metrics">'+[['Work instructions',64],['Troubleshoots',26],['Forms',76],['Checklists',58]].map(([name,count])=>'<div class="wf-kpi"><span>'+name+'</span><strong>'+wfScale(count)+'</strong><small>Standardization inventory</small></div>').join('')+'</div>';
 const banner='<div class="wf-banner"><strong>Workforce intelligence</strong><span>'+flatSafe(scope)+' · Standardization, learning and engagement</span><button onclick="wfRoster()">Qualified roster &amp; assignments</button></div>';
 const categories=['Workplace organization','Quality improvement','Waste reduction','Continuous improvement'],offset=wfState.site==='all'?0:Number(wfState.site)-1;
 const adjust=rows=>rows.map(([label,values])=>[label,values.map(v=>Math.max(0,Math.min(100,v+offset)))]);
 const improvement='<section class="wf-panel"><h2>Improvement Categories · Last 3 Months</h2>'+wfChart('wf-categories','bars',categories,adjust([['Month 1',[98,82,92,88]],['Month 2',[81,83,82,95]],['Month 3',[90,71,88,52]]]))+'</section>';
 const learning='<section class="wf-panel wf-learning"><div class="wf-head"><h2>Role-Based Learning</h2><button onclick="wfCoursePlan()">Course Plan</button></div><div class="wf-learning-selects">'+wfSelect('department','Department',Object.keys(wfRoles).map(n=>[n,n]))+wfSelect('role','Role',wfRoles[wfState.department].map(n=>[n,n]))+wfSelect('learner','Learner or role average',learnerItems)+'</div><div class="wf-learning-progress"><span><b>'+p.end+'%</b> Assessment score</span><span><b>'+p.completed+'/9</b> Courses complete</span><small>'+flatSafe(scope)+'</small></div>'+wfChart('wf-learning','line',['W1','W2','W3','W4','W5','W6'],[['Assessment',p.values]],80)+'<small>Required: '+p.required.map(flatSafe).join(' · ')+'</small></section>';
 const engagement='<section class="wf-panel"><h2>Employee Engagement</h2><small>'+period+' · '+flatSafe(scope)+'</small><div class="wf-engagement">'+[['♧','User connections',438],['▤','New posts',302],['◉','Views',408],['☷','Comments',360],['♡','Likes',322]].map(([icon,name,v])=>'<div><span aria-hidden="true">'+icon+'</span><span>'+name+'</span><strong>'+wfFormat(wfScale(v)*(Number(wfState.period)+1))+'</strong></div>').join('')+'</div></section>';
 const trend='<section class="wf-panel"><h2>Improvement Trend · Last 12 Months</h2>'+wfChart('wf-improvement','line',['Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug'],adjust([['FY24',[58,67,61,57,65,68,62,70,65,69,61,70]],['FY25',[64,61,69,65,59,70,68,62,72,65,68,67]],['FY26',[60,64,60,70,65,61,72,68,63,73,67,76]]]))+'</section>';
 const performance='<section class="wf-panel"><h2>Performance Rate</h2><small>Workforce commitments met by area</small>'+wfChart('wf-performance','bars',['Production','Packaging','Quality','Maintenance'],adjust([['Commitments met',[95,90,94,93]]]))+'</section>';
 const network='<section class="wf-panel"><div class="wf-head"><h2>Factory Workforce Network</h2>'+wfSelect('network','Workforce network measure',[['employees','Employees'],['qualified','Qualified']])+'</div><div class="wf-network"><img class="wf-map" src="egypt-opening-map.png" alt="Egypt plant network map"><div class="wf-sites">'+sites.map((s,i)=>'<button onclick="wfRoster('+i+')">'+flatSafe(s[0])+'<b>'+(wfState.network==='employees'?wfEmployeeCounts:wfQualifiedCounts)[i]+'</b></button>').join('')+'</div></div><small>Select a site to view its illustrative roster.</small></section>';
 root.innerHTML=header+kpis+banner+'<div class="wf-grid">'+improvement+learning+engagement+trend+performance+network+'</div>';
 requestAnimationFrame(wfPaint);
}
const wfPrevRender=render;
render=function(){
 if(page!==13){wfPrevRender();return}
 const current=page;page=8;try{wfPrevRender()}finally{page=current}
 $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(13)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 $('main').innerHTML='<div class="wf-page" id="workforce-workspace"></div>';wfMount();
};
window.addEventListener('resize',wfPaint);
render();
