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
 return '<section class="egypt-map" aria-label="Egypt site map"><div class="egypt-title"><h1>Egypt operations map</h1><small>Misr Glass Manufacturing</small></div><div class="egypt-map-frame"><img src="egypt-opening-map.png" alt="Egypt terrain map showing the Mediterranean coast, the Nile, Sinai and the Red Sea">'+pins+'</div><aside class="egypt-panel" aria-label="Selected site"><div class="egypt-sites">'+siteButtons+'</div><div aria-live="polite"><h2>'+flatSafe(selected[0])+'</h2><p>'+flatSafe(selected[1])+'</p><p>'+status+'</p></div><div class="egypt-actions"><button onclick="openSite(site)">Factory Overview</button><button onclick="tab(2)">Production Overview</button><button onclick="tab(3)">Utilities</button></div></aside><small class="egypt-attribution">Site markers are approximate</small></section>';
}
function egyptToggleRegional(open=$('egypt-regional-panel').hidden,restoreFocus=true){
 const panel=$('egypt-regional-panel'),button=$('egypt-regional-toggle');
 if(open){
  if(egyptMenuOpen)egyptToggle(false);
  const format=new Intl.NumberFormat('en');
  $('egypt-regional-rows').innerHTML=sites.map(([name],index)=>{
   const items=factoryLines(index);
   const capacity=items.reduce((total,item)=>total+item.capacity,0);
   return '<tr><th scope="row">'+flatSafe(name)+'</th><td>'+items.length+'</td><td>'+format.format(capacity)+'</td></tr>';
  }).join('');
 }
 panel.hidden=!open;
 button.setAttribute('aria-expanded',String(open));
 if(open)$('egypt-regional-close').focus({preventScroll:true});
 else if(restoreFocus)button.focus({preventScroll:true});
}
function egyptUpdateRegional(opening){
 if(!$('egypt-regional')){
  const region=document.createElement('div');
  region.id='egypt-regional';
  region.innerHTML='<button id="egypt-regional-toggle" aria-controls="egypt-regional-panel" aria-expanded="false" onclick="egyptToggleRegional()">Regional Performance</button><aside id="egypt-regional-panel" aria-labelledby="egypt-regional-title" hidden><div class="egypt-regional-heading"><h2 id="egypt-regional-title">Regional Performance</h2><button id="egypt-regional-close" aria-label="Close Regional Performance" onclick="egyptToggleRegional(false)">×</button></div><table><thead><tr><th scope="col">Site</th><th scope="col">Lines</th><th scope="col">Rated m²/day</th></tr></thead><tbody id="egypt-regional-rows"></tbody></table><small>Simulation</small></aside>';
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



