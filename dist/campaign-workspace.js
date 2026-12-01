'use strict';
const cpHorizon=42,cpPull=745,cpYield=.846,cpDensity=2.5;
const cpLanes=['Hot-End / Tin Bath Ribbon','Offline Coater / Cutting Line'];
const cpSpecs=[['Clear',4,240000,380],['Clear',6,268000,330],['Low-Iron',8,235000,140],['Euro Grey',6,345000,240]];
const cpBase=[
 {id:'C01',lane:0,start:0,duration:5,tint:'Clear',mm:4},
 {id:'T01',lane:0,start:5,duration:.25,tint:'Clear',mm:6,title:'Thickness Transition: 4mm → 6mm',scrap:185},
 {id:'C02',lane:0,start:5.25,duration:6,tint:'Clear',mm:6},
 {id:'T02',lane:0,start:11.25,duration:1.5,tint:'Euro Grey',mm:6,title:'Color Flush: Clear → Euro Grey',scrap:1120},
 {id:'C03',lane:0,start:12.75,duration:5,tint:'Euro Grey',mm:6},
 {id:'C04',lane:0,start:17.75,duration:6,tint:'Euro Grey',mm:6},
 {id:'T03',lane:0,start:23.75,duration:1.5,tint:'Clear',mm:8,title:'Color Flush: Euro Grey → Clear',scrap:1120},
 {id:'C05',lane:0,start:25.25,duration:7,tint:'Clear',mm:8},
 {id:'T04',lane:0,start:32.25,duration:1.5,tint:'Low-Iron',mm:8,title:'Substrate Flush: Clear → Low-Iron',scrap:1120},
 {id:'C06',lane:0,start:33.75,duration:7,tint:'Low-Iron',mm:8},
 {id:'O01',lane:1,start:2,duration:4,tint:'Clear',mm:4,title:'Cutting · Clear 4mm',offline:24600},
 {id:'O02',lane:1,start:8,duration:5,tint:'Clear',mm:6,title:'Coating · Clear 6mm',offline:31500},
 {id:'O03',lane:1,start:16,duration:5,tint:'Euro Grey',mm:6,title:'Cutting · Euro Grey 6mm',offline:25800},
 {id:'O04',lane:1,start:35,duration:5,tint:'Low-Iron',mm:8,title:'Coating · Low-Iron 8mm',offline:21600}
];
const cpAllocation=[[84.6,7.1,6,2.3],[85.2,7,5.5,2.3],[82.9,7.3,5.8,4],[84.4,7.2,6,2.4],[85.6,6.8,5.8,1.8],[84.9,7,6,2.1]];
const cpLossNames=['Prime packed jumbo (PLF/DLF)','Edge trim cullet','Optical scanner rejects','Transition scrap'],cpPalette=['#207894','#64a4ba','#7987b5','#d7a35d'];
const cpState={date:'all',tint:'all',thickness:'all',whatIf:false,plan:cpBase.map(b=>({...b})),scenario:null,note:'',next:1};
const cpStart=new Date();cpStart.setHours(12,0,0,0);cpStart.setDate(cpStart.getDate()-2);
const cpFmt=(n,d=0)=>n.toLocaleString('en',{maximumFractionDigits:d});
const cpSpec=b=>b.tint+' '+b.mm+'mm';
const cpActive=()=>cpState.whatIf?cpState.scenario:cpState.plan;
const cpTitle=b=>b.title??cpSpec(b);
const cpMatches=b=>(cpState.tint==='all'||b.tint===cpState.tint)&&(cpState.thickness==='all'||b.mm===Number(cpState.thickness));
const cpPrime=b=>b.scrap?0:b.offline??Math.round(b.duration*cpPull*1000*cpYield/(cpDensity*b.mm));
const cpQty=b=>cpFmt(Math.round(cpPull*b.duration))+' t';
const cpDuration=b=>b.duration<2?cpFmt(b.duration*24,1)+' hrs':cpFmt(b.duration,2)+' days';
const cpDate=n=>{const d=new Date(cpStart);d.setDate(d.getDate()+Math.floor(n));return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
function cpFiltered(){const days=Number(cpState.date)||cpHorizon,offset=cpHorizon-days;return cpActive().filter(b=>cpMatches(b)&&b.start<cpHorizon&&b.start+b.duration>offset)}
function cpFilter(key,value){cpState[key]=value;cpRender();$('cp-'+key)?.focus({preventScroll:true})}
function cpWhatIf(on){
 if(on&&!cpState.scenario)cpState.scenario=cpState.plan.map(b=>({...b}));
 cpState.whatIf=on;cpState.note=on?'Scenario changes are isolated from the working plan.':'Working plan active. Your scenario is retained for this session.';
 cpRender();$('cp-what-if')?.focus({preventScroll:true});
}
function cpBalance(){
 return cpSpecs.filter(([tint,mm])=>cpMatches({tint,mm})).map(([tint,mm,demand,racks])=>{
  const output=cpFiltered().filter(b=>b.lane===0&&!b.scrap&&b.tint===tint&&b.mm===mm).reduce((n,b)=>{const offset=cpHorizon-(Number(cpState.date)||cpHorizon);const included=Math.min(b.start+b.duration,cpHorizon)-Math.max(b.start,offset);return n+Math.round(cpPrime(b)*included/b.duration)},0);
  const delta=output-demand,room=racks*370;
  return {spec:cpSpec({tint,mm}),demand,output,delta,racks,status:delta<0?'Low Stock Risk':delta>room?'Rack Bottleneck':'Balanced'};
 });
}
function cpCoverage(b){
 const demand=cpSpecs.find(([t,m])=>t===b.tint&&m===b.mm)?.[2];
 return demand&&cpPrime(b)?cpFmt(Math.min(100,100*cpPrime(b)/demand),1)+'% of sample open orders':'—';
}
function cpTooltip(b){
 return cpTitle(b)+' · '+cpDuration(b)+(b.scrap?' · ~'+cpFmt(b.scrap)+' t cullet':'')+' · '+cpFmt(cpPrime(b))+' projected prime m² · '+(b.scrap?'EGP '+cpFmt(b.scrap*850)+' transition scrap cost':'No transition scrap allocated')+' · Order coverage '+cpCoverage(b);
}
function cpBlockOpen(id){
 const b=cpActive().find(b=>b.id===id);
 if(!b)return;
 flatDrawer(cpTitle(b),'<p class="fg-sub">'+cpLanes[b.lane]+' · '+(cpState.whatIf?'What-if scenario':'Working plan')+' · Simulation</p>'+flatTable(['Measure','Value'],[['Start',cpDate(b.start)+' · day '+cpFmt(b.start+1,2)],['Duration',cpDuration(b)],['Melt / allocation',b.scrap?cpFmt(b.scrap)+' t cullet':b.lane===0?cpQty(b):cpFmt(cpPrime(b))+' m² offline'],['Projected prime',cpFmt(cpPrime(b))+' m²'],['Transition scrap cost',b.scrap?'EGP '+cpFmt(b.scrap*850):'—'],['Order coverage',cpCoverage(b)]]));
}
function cpBalanceOpen(i){
 const row=cpBalance()[i];if(!row)return;
 flatDrawer(row.spec+' · Inventory balance','<p class="fg-sub">Simulation · Demand snapshot compared with output in the selected horizon</p>'+flatTable(['Measure','Value'],[['Open orders',cpFmt(row.demand)+' m²'],['Scheduled output',cpFmt(row.output)+' m²'],['Net inventory delta',cpFmt(row.delta)+' m²'],['A-frame racks available',row.racks],['Status',row.status]]));
}
function cpLossOpen(i){
 flatDrawer('Week '+(i+1)+' · Ribbon utilization','<p class="fg-sub">Simulation · Share of melted glass</p>'+flatTable(['Outcome','Share (%)'],cpLossNames.map((n,j)=>[n,cpAllocation[i][j]])));
}
function cpAdd(){
 flatDrawer('Add campaign block','<p class="fg-sub">'+(cpState.whatIf?'What-if scenario':'Working plan')+' · Browser session only</p><form id="cp-add-form" onsubmit="cpSave(event)"><label>Swimlane<select name="lane"><option value="0">Hot-End / Tin Bath Ribbon</option><option value="1">Offline Coater / Cutting Line</option></select></label><label>Substrate / tint<select name="tint"><option>Clear</option><option>Euro Grey</option><option>Low-Iron</option></select></label><label>Thickness (mm)<input name="mm" type="number" min="2" max="19" step="1" value="4" required></label><label>Start day (1–42)<input name="day" type="number" min="1" max="42" step=".25" value="41.75" required></label><label>Duration (days)<input name="duration" type="number" min=".25" max="42" step=".25" value=".25" required></label><p class="warn" id="cp-add-error" role="alert"></p><button type="submit">Add block</button></form>');
}
function cpSave(e){
 e.preventDefault();const f=new FormData(e.target),lane=Number(f.get('lane')),tint=f.get('tint'),mm=Number(f.get('mm')),start=Number(f.get('day'))-1,duration=Number(f.get('duration'));
 let error='';
 if(![0,1].includes(lane)||!['Clear','Euro Grey','Low-Iron'].includes(tint)||!Number.isInteger(mm)||mm<2||mm>19||!Number.isFinite(start)||!Number.isFinite(duration)||start<0||duration<.25||start+duration>cpHorizon)error='Enter a valid specification and a block within the six-week horizon.';
 else if(cpActive().some(b=>b.lane===lane&&start<b.start+b.duration&&start+duration>b.start))error='This block overlaps an existing campaign in the selected swimlane.';
 if(error){$('cp-add-error').textContent=error;return}
 const id='NEW-'+cpState.next++;
 cpActive().push({id,lane,tint,mm,start,duration,...(lane===1?{offline:Math.round(duration*5000)}:{})});
 $('flat-drawer').close();
 cpState.note=id+' added to the '+(cpState.whatIf?'what-if scenario':'working plan')+'.';
 cpRender();$('cp-add')?.focus({preventScroll:true});
}
function cpWorkOrders(){cpLegacy=true;view=0;render()}
let cpLegacy=false;
function cpBack(){cpLegacy=false;view=0;render()}
function cpPlanningBasis(){
 const placed=cpActive().filter(b=>b.lane===0).sort((a,b)=>a.start-b.start);
 const unallocated=Math.max(0,cpHorizon-placed.reduce((n,b)=>n+b.duration,0));
 const missing=placed.filter((b,i)=>i>0&&!b.scrap&&!placed[i-1].scrap&&(placed[i-1].tint!==b.tint||placed[i-1].mm!==b.mm));
 return '<details class="cp-card cp-data planning-basis"><summary>Planning basis &amp; assumptions</summary><ul><li>Continuous hot-end ribbon and offline work are shown separately. '+cpFmt(unallocated,2)+' unallocated hot-end days still require a production or transition assignment.</li><li>'+missing.length+' adjacent specification changes without an explicit transition block. Confirm sequence, transition duration, and material disposition using site history.</li><li>Projected prime area = nominal pull × run duration × 84.6% pack-to-melt yield ÷ sheet mass per m². Sheet mass uses approximately 2.5 kg/m² per mm. Transition cullet and scrap cost are sample assumptions.</li><li>Open-order coverage compares potential output with sample demand. Verify cutting and coating capacity, available stock, pack dimensions and rated rack payload before committing delivery.</li></ul><p><a href="https://www.pilkington.com/nb-no/norge/kunnskapssenter/kunnskapsbase-for-arkitektonisk-og-teknisk-glass/glassary">Pilkington flat-glass mass</a> · <a href="https://www.isye.gatech.edu/~sahmed/glass.pdf">Float-line scheduling study</a> · <a href="https://www.vitroglazings.com/media/ksdcz5mn/vitro-td-112.pdf">Vitro rack and handling guidance</a></p></details>';
}
function cpRender(){
 const root=$('campaign-workspace');if(!root)return;
 const date=Number(cpState.date)||cpHorizon,offset=cpHorizon-date,weeks=date/7,blocks=cpFiltered();
 const pick=(field,label,options)=>'<label>'+label+' <select id="cp-'+field+'" onchange="cpFilter(\''+field+'\',this.value)">'+options.map(([v,n])=>'<option value="'+v+'" '+(cpState[field]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const nav='<div class="cp-nav"><nav aria-label="Planning navigation"><a href="#" onclick="event.preventDefault();tab(2)">Executive Overview</a><span aria-current="page">Production Planning</span><a href="#" onclick="event.preventDefault();tab(10)">Furnace &amp; Tin Bath</a><a href="#" onclick="event.preventDefault();tab(6)">Cold-End &amp; Quality</a></nav><div class="cp-controls">'+pick('date','Date range',[['all','Rolling 6 Weeks'],['28','Last 4 scheduled weeks'],['14','Last 2 scheduled weeks']])+'<label>Line <select aria-label="Line"><option>Float Line 1</option></select></label>'+pick('tint','Substrate / Tint',[['all','All'],['Clear','Clear'],['Euro Grey','Euro Grey'],['Low-Iron','Low-Iron']])+pick('thickness','Thickness',[['all','All'],...Array.from(new Set([...cpSpecs.map(c=>c[1]),...cpActive().map(c=>c.mm)])).sort((a,b)=>a-b).map(m=>[String(m),m+' mm'])])+'</div></div>';
 const kpis=[['Net Ribbon Yield (Pack-to-Melt)','84.6%','+1.2 pp vs target','cp-good'],['Furnace Pull Rate','745 TPD','Nominal 750 TPD · Steady',''],['Transition & Trim Loss','9.4%','−0.8 pp vs prior period','cp-good'],['Energy Intensity','5.8 GJ/t melted','Cullet ratio 28%',''],['OTIF & Stillage Capacity','96.2% OTIF','Warehouse racks 78% full','']];
 const executive='<div class="cp-kpis">'+kpis.map(([label,value,note,style],i)=>'<section class="cp-kpi"><span>'+label+'</span><strong>'+value+'</strong><small class="'+style+'">'+note+'</small>'+(i===0?'<canvas id="cp-yield-spark" class="cp-spark" aria-hidden="true"></canvas>':'')+'</section>').join('')+'</div>';
 const weekHeader='<div class="cp-week" style="grid-template-columns:repeat('+weeks+',1fr)">'+Array.from({length:weeks},(_,i)=>'<span>Week '+(offset/7+i+1)+' · '+cpDate(offset+i*7)+'</span>').join('')+'</div>';
 const today=2-offset;
 const lanes=cpLanes.map((name,i)=>'<div class="cp-lane-label">'+name+'</div><div class="cp-lane" style="background-size:'+(100*cpHorizon/date)+'% 100%">'+blocks.filter(b=>b.lane===i).map(b=>{
  const first=Math.max(b.start,offset),end=Math.min(b.start+b.duration,cpHorizon),left=100*(first-offset)/date,width=100*(end-first)/date;
  const kind=b.scrap?'transition':i===1?'offline':b.tint==='Clear'?'clear':'tint';
  return '<button class="cp-block" data-kind="'+kind+'" style="left:'+left+'%;width:max(6px,'+width+'%)" aria-label="'+flatSafe(cpTooltip(b))+'" title="'+flatSafe(cpTooltip(b))+'" onclick="cpBlockOpen(\''+b.id+'\')" onmouseenter="document.getElementById(\'cp-tooltip\').textContent=this.title" onfocus="document.getElementById(\'cp-tooltip\').textContent=this.title">'+flatSafe(cpTitle(b))+(b.scrap?' ('+cpDuration(b)+' | ~'+cpFmt(b.scrap)+' t cullet)':i===0?' ('+cpDuration(b)+' | '+cpQty(b)+')':'')+'</button>';
 }).join('')+(today>=0?'<i class="cp-today" style="left:'+100*today/date+'%"><span>Today</span></i>':'')+'</div>').join('');
 const timeline='<section class="cp-card"><div class="cp-section-head"><div><h2>Float Ribbon Campaign Schedule</h2><small>Float Line 1 · '+cpDate(offset)+'–'+cpDate(cpHorizon-1)+'</small></div><div class="cp-controls"><label class="cp-switch-label"><input type="checkbox" role="switch" id="cp-what-if" '+(cpState.whatIf?'checked':'')+' onchange="cpWhatIf(this.checked)"> What-If Simulation Mode</label><button class="cp-primary" id="cp-add" onclick="cpAdd()">+ Add Campaign Block</button></div></div><div class="cp-timeline-scroll"><div class="cp-timeline"><div class="cp-lane-label">Production stream</div>'+weekHeader+lanes+'</div></div>'+(!blocks.length?'<p class="cp-empty">No campaign blocks match the selected filters.</p>':'')+'<div class="cp-status-line"><p id="cp-tooltip" class="cp-tooltip" role="status">Select a block for projected prime area, scrap cost, and order coverage.</p><span class="cp-badge">'+(cpState.whatIf?'What-if scenario':'Working plan')+'</span></div><p class="cp-tooltip" role="status">'+flatSafe(cpState.note)+'</p></section>';
 const rows=cpAllocation.slice(offset/7).map((row,i)=>'<span>W'+(offset/7+i+1)+'</span><div class="cp-stack-track">'+row.map((value,j)=>'<button class="cp-stack-seg" data-chart-reading="'+flatSafe('Week '+(offset/7+i+1)+' · '+cpLossNames[j]+' '+chartReading(value,'%'))+'" style="width:'+value+'%;--cp-fill:'+cpPalette[j]+'" title="'+cpLossNames[j]+': '+value+'%" aria-label="Week '+(offset/7+i+1)+' · '+cpLossNames[j]+': '+value+'%" onclick="cpLossOpen('+(offset/7+i)+')"></button>').join('')+'</div>').join('');
 const allocation='<section class="cp-card"><h2>Ribbon Utilization &amp; Loss Breakdown</h2><small>Share of melted glass · weekly simulation baseline</small><div class="cp-stack">'+rows+'</div><div class="cp-legend">'+cpLossNames.map((name,i)=>'<span><i style="--cp-color:'+cpPalette[i]+'"></i>'+name+'</span>').join('')+'</div><details class="cp-data"><summary>View weekly data</summary>'+cpTable(['Week',...cpLossNames],cpAllocation.slice(offset/7).map((row,i)=>['W'+(offset/7+i+1),...row.map(v=>v+'%')]))+'</details></section>';
 const balance=cpBalance();
 const inventory='<section class="cp-card"><h2>Thickness Demand vs. Warehouse Stillage Balance</h2><small>Scheduled output minus open orders. Rack flags use a demo allowance of 370 m² per rack.</small><div class="cp-table"><table><thead><tr>'+['Glass Spec','Open Orders (m²)','Scheduled Output (m²)','Net Inventory Delta','Available A-Frame Racks','Status'].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+balance.map((r,i)=>'<tr><td><button onclick="cpBalanceOpen('+i+')">'+flatSafe(r.spec)+'</button></td><td>'+cpFmt(r.demand)+'</td><td>'+cpFmt(r.output)+'</td><td>'+(r.delta>0?'+':'')+cpFmt(r.delta)+' m²</td><td>'+r.racks+'</td><td><span class="cp-badge" data-state="'+r.status+'">'+r.status+'</span></td></tr>').join('')+(balance.length?'':'<tr><td colspan="6">No demand rows for these filters.</td></tr>')+'</tbody></table></div></section>';
 root.innerHTML=nav+'<div class="cp-shell"><div class="cp-head"><div><h1>Production Planning &amp; Campaign Schedule</h1><small>Float-glass manufacturing · Simulation baseline</small></div><button onclick="cpWorkOrders()">Work Orders &amp; SOP</button></div>'+executive+timeline+'<div class="cp-bottom">'+allocation+inventory+'</div>'+cpPlanningBasis()+'</div>';
 requestAnimationFrame(cpPaint);
}
function cpTable(head,rows){return '<div class="cp-table"><table><thead><tr>'+head.map(h=>'<th scope="col">'+flatSafe(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+flatSafe(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function cpPaint(){
 const c=$('cp-yield-spark');if(!c)return;const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;c.width=w;c.height=h;
 const values=[81,82,81.7,83,83.5,84.6];
 const ctx=c.getContext('2d');ctx.beginPath();values.forEach((v,i)=>{const x=2+i*(w-4)/5,y=h-2-(v-80)*(h-3)/6;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle='#258c60';ctx.lineWidth=2;ctx.stroke();
 c.onpointermove=e=>{
  const i=Math.max(0,Math.min(5,Math.round((e.offsetX-2)*5/(w-4))));
  chartHoverShow(e,'Sample '+(i+1)+' · Net Ribbon Yield '+chartReading(values[i],'%'));
 };
 c.onpointerleave=chartHoverHide;
}
const cpPreviousRender=render;
render=function(){
 const show=page===1&&!cpLegacy&&view===0;
 document.body.classList.toggle('campaign-workspace',show);
 cpPreviousRender();
 if(page!==1){cpLegacy=false;return}
 if(show){$('main').innerHTML='<div class="campaign-page" id="campaign-workspace"></div>';cpRender()}
 else $('main').insertAdjacentHTML('afterbegin','<div class="toolbar"><button onclick="cpBack()">Back to Campaign Schedule</button></div>');
};
window.addEventListener('resize',cpPaint);
render();


