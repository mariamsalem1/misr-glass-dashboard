'use strict';
let egyptMenuOpen=false;
const egyptAnchors=[[48.3,23.0],[52.7,24.2],[53.1,28.0]];
function egyptToggle(open=!egyptMenuOpen){
 egyptMenuOpen=open;
 if(open&&$('egypt-regional-panel'))egyptToggleRegional(false,false);
 const nav=$('nav'),button=$('egypt-navigation');
 if(!button)return;
 nav.hidden=page===0&&!open;
 button.setAttribute('aria-expanded',String(open));
 button.textContent=open?'✕ Close navigation':'☰ Navigation';
 if(open)nav.querySelector('button[aria-current="page"]')?.focus();
 else button.focus();
}
function egyptSelect(index,control){
 site=index;
 render();
 $('egypt-'+control+'-'+index)?.focus({preventScroll:true});
}
function egyptNumber(i){return '<span class="egypt-pin-number" aria-hidden="true">'+(i+1)+'</span>'}
function egyptMap(){
 const selected=sites[site];
 const pins=sites.map((s,i)=>{
  const [left,top]=egyptAnchors[i];
  return '<button id="egypt-pin-'+i+'" class="egypt-pin" style="left:'+left+'%;top:'+top+'%" aria-label="'+flatSafe(s[0])+'" aria-pressed="'+(i===site)+'" data-location="'+flatSafe(s[0])+'" onclick="egyptSelect('+i+',\'pin\')">'+egyptNumber(i)+'<span class="egypt-pin-leader" aria-hidden="true"></span><span class="egypt-pin-label" aria-hidden="true">'+flatSafe(s[0])+'</span></button>';
 }).join('');
 const siteButtons=sites.map((s,i)=>'<button id="egypt-site-'+i+'" aria-pressed="'+(site===i)+'" onclick="egyptSelect('+i+',\'site\')">'+egyptNumber(i)+flatSafe(s[0])+'</button>').join('');
 const status=site===1&&!state.actions.air?'<span class="warn">Utility alert · Simulation</span>':'<span class="badge">Operational · Simulation</span>';
 return '<section class="egypt-map" aria-label="Egypt site map"><div class="egypt-title"><h1>Egypt operations map</h1><small>Misr Glass Manufacturing</small></div><div class="egypt-map-frame"><img src="egypt-opening-map.png" alt="Egypt terrain map showing the Mediterranean coast, the Nile, Sinai and the Red Sea">'+pins+'</div><aside class="egypt-panel" aria-label="Selected site"><div class="egypt-sites">'+siteButtons+'</div><div aria-live="polite"><h2>'+flatSafe(selected[0])+'</h2><p>'+flatSafe(selected[1])+'</p><p>'+status+'</p></div><div class="egypt-actions"><button onclick="openSite(site)">'+(site===2?'Head Office Overview':'Factory Overview')+'</button>'+(site===2?'':'<button onclick="tab(2)">Production Overview</button><button onclick="tab(3)">Utilities</button>')+'</div></aside><small class="egypt-attribution">Site markers are approximate</small></section>';
}

const egyptManufacturingSites=[0,1];
function egyptRegionalCharts(){
 const records=egyptManufacturingSites.map(index=>fcStats(index));
 const sum=(get)=>records.reduce((total,record)=>total+get(record),0);
 const resource=(type,field)=>egyptManufacturingSites.reduce((total,index)=>total+utilityData(type,index,0)[field],0);
 const fmt=(value,unit)=>chartReading(Number(value.toFixed(1)),unit);
 const rate=(value,base)=>base?100*value/base:0;
 function gauge(title,value,base,unit,caption,color){
  const percent=rate(value,base),detail=fmt(value,unit)+' / '+fmt(base,unit);
  return '<article class="regional-gauge" tabindex="0" data-chart-reading="'+flatSafe(detail)+'" aria-label="'+flatSafe(title+' · '+detail)+'">'+
   '<h3>'+title+'</h3><div class="regional-dial" style="--dial-fill:'+Math.min(100,Math.max(0,percent))*2.7+'deg;--dial-color:'+color+'"><strong>'+fmt(percent,'%')+'</strong></div><small>'+caption+'</small></article>';
 }
 const lineIds=records.flatMap(record=>record.items.map(line=>line.index));
 const sitesCard='<article class="regional-sites"><h3>Manufacturing Sites</h3>'+egyptManufacturingSites.map((index,i)=>{
  const actual=records[i].measured.at(-1),plan=records[i].planned.at(-1),share=rate(actual,plan);
  return '<button data-chart-reading="'+flatSafe(fmt(actual,'m²')+' Measured · '+fmt(plan,'m²')+' Planned')+'" onclick="openSite('+index+')"><span>'+flatSafe(sites[index][0])+'</span><strong>'+fmt(share,'%')+'</strong><i style="--site-fill:'+Math.min(100,share)+'%"></i></button>';
 }).join('')+'<small>'+lineIds.length+' Lines · '+fmt(sum(record=>record.capacity),'m²/day')+' Rated</small></article>';
 return sitesCard+
  gauge('Output Vs Plan',sum(record=>record.measured.at(-1)),sum(record=>record.planned.at(-1)),'m²','Measured / Planned','#52e6f2')+
  gauge('First-Pass Yield',lineIds.reduce((n,i)=>n+qualityAccepted[i],0),lineIds.reduce((n,i)=>n+qualityInspected[i],0),'Sheets','Accepted / Inspected','#7fecc2')+
  gauge('Renewable Share',resource(3,'amount'),resource(2,'amount'),'MWh','Generated / Demand','#9d9bff')+
  gauge('Electricity Budget',resource(2,'amount'),resource(2,'denominator'),'MWh','Used / Budget','#7fb8ff')+
  gauge('Gas Budget',resource(1,'amount'),resource(1,'denominator'),'Nm³','Used / Budget','#ffc080')+
  gauge('Water Budget',resource(0,'amount'),resource(0,'denominator'),'m³','Used / Budget','#62dffe');
}

function egyptToggleRegional(open=$('egypt-regional-panel').hidden,restoreFocus=true){
 const panel=$('egypt-regional-panel'),button=$('egypt-regional-toggle');
 if(open){
  if(egyptMenuOpen)egyptToggle(false);
  $('egypt-regional-charts').innerHTML=egyptRegionalCharts();
 }
 panel.hidden=!open;
 document.body.classList.toggle('egypt-regional-open',open);
 button.setAttribute('aria-expanded',String(open));
 if(open)$('egypt-regional-close').focus({preventScroll:true});
 else if(restoreFocus)button.focus({preventScroll:true});
}
function egyptUpdateRegional(opening){
 if(!$('egypt-regional')){
  const region=document.createElement('div');
  region.id='egypt-regional';
  region.innerHTML='<button id="egypt-regional-toggle" aria-controls="egypt-regional-panel" aria-expanded="false" onclick="egyptToggleRegional()">Regional Performance</button><aside id="egypt-regional-panel" aria-labelledby="egypt-regional-title" hidden><div class="egypt-regional-heading"><h2 id="egypt-regional-title">Regional Performance</h2><button id="egypt-regional-close" aria-label="Close Regional Performance" onclick="egyptToggleRegional(false)">×</button></div><p class="regional-scope">Sadat City &amp; Mostorod · Simulated Plant Performance</p><div id="egypt-regional-charts" class="regional-charts"></div></aside>';
  document.body.append(region);
 }
 $('egypt-regional').hidden=!opening;
 if(!opening)egyptToggleRegional(false,false);
}
const egyptBeforeRender=render;
render=function(){
 egyptBeforeRender();
 const opening=page===0;
 document.body.classList.toggle('egypt-opening',opening);
 const nav=$('nav');
 let button=$('egypt-navigation');
 if(!button){
  button=document.createElement('button');button.id='egypt-navigation';button.className='egypt-navigation';
  button.setAttribute('aria-controls','nav');button.addEventListener('click',()=>egyptToggle());document.body.append(button);
 }
 egyptUpdateRegional(opening);
 if(!opening)egyptMenuOpen=false;
 nav.hidden=opening&&!egyptMenuOpen;
 button.setAttribute('aria-expanded',String(opening&&egyptMenuOpen));
 button.textContent=egyptMenuOpen?'✕ Close navigation':'☰ Navigation';
 if(opening)$('main').innerHTML=egyptMap();
};
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||page!==0)return;
 if(!$('egypt-regional-panel').hidden){event.preventDefault();egyptToggleRegional(false)}
 else if(egyptMenuOpen){event.preventDefault();egyptToggle(false)}
});
render();



