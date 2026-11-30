'use strict';
const dashboardMotion=matchMedia('(prefers-reduced-motion: reduce)');
const dashboardSlug=name=>name.toLowerCase().replaceAll(' ','-');
const dashboardRoutes=opsContextNames.map(dashboardSlug);
const dashboardSiteSlugs=sites.map(s=>dashboardSlug(s[0]));
const dashboardScroll=new Map();
let dashboardEntry=history.state?.mgmEntry??Date.now(),dashboardSequence=0;
let dashboardRouting=false,dashboardPageAnimation=null,dashboardMapTransition=null;
function dashboardUrl(){
 const url=new URL(location.href),params=new URLSearchParams();
 params.set('site',dashboardSiteSlugs[site]);
 if(page===11&&packView==='dispatching')params.set('view','dispatching');
 if(opsContext.scope==='all')params.set('scope','all');
 if(opsContext.period)params.set('period',String(opsContext.period));
 url.hash=dashboardRoutes[page]+'?'+params.toString();
 return url;
}
function dashboardReadRoute(){
 const [slug,query]=location.hash.slice(1).split('?');
 const index=dashboardRoutes.indexOf(slug),params=new URLSearchParams(query);
 return {index:index<0?0:index,site:dashboardSiteSlugs.indexOf(params.get('site')),all:params.get('scope')==='all',packView:params.get('view')==='dispatching'?'dispatching':'packaging',period:['1','2'].includes(params.get('period'))?Number(params.get('period')):0};
}
function dashboardRecordScroll(){
 dashboardScroll.set(dashboardEntry,{windowY:window.scrollY,mainY:$('main').scrollTop});
}
function dashboardSetScroll(saved){
 window.scrollTo({top:saved?.windowY??0,behavior:'instant'});
 $('main').scrollTop=saved?.mainY??0;
}
function dashboardFocus(target){
 const main=$('main'),heading=main.querySelector('h1');
 if(target==='map'){
  $('egypt-pin-'+site)?.focus({preventScroll:true});
  return;
 }
 if(target==='tab'){
  $('nav').querySelector('[aria-current="page"]')?.focus({preventScroll:true});
  return;
 }
 if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}
}
function dashboardAnimate(next,from){
 dashboardPageAnimation?.cancel();
 if(dashboardMotion.matches)return;
 const main=$('main');
 if(!main.animate)return;
 const base={opacity:1,transform:'none'};
 let initial={opacity:0,transform:'translateY(6px)'},duration=175;
 if(next===0){initial={opacity:.35,transform:'scale(1.012)'};duration=220}
 else if(next===8&&from===0){initial={opacity:.22,transform:'scale(.975)'};duration=255}
 else if([1,2,9,10,11,12,14].includes(next)){initial={opacity:.25,transform:'translateX(10px)'}}
 else if([3,4,5,6,7,13,15].includes(next)){initial={opacity:.15,transform:'none'}}
 dashboardPageAnimation=main.animate([initial,base],{duration,easing:'cubic-bezier(.2,.68,.24,1)'});
}
function dashboardApply(index,options={}){
 const from=page,main=$('main'),focusedNav=$('nav').contains(document.activeElement);
 if(index===page&&!options.restore){render();return}
 if(!options.restore){
  dashboardRecordScroll();
  history.replaceState({...history.state,mgmEntry:dashboardEntry},'',dashboardUrl());
  dashboardEntry=Date.now()+(++dashboardSequence);
 }
 dashboardPageAnimation?.cancel();
 dashboardRouting=true;
 try{
  if(options.route){
   if(options.route.site>=0)opsSetScope(String(options.route.site));
   if(options.route.all)opsSetScope('all');
   opsContext.period=options.route.period;
   if(index===11)packView=options.route.packView;
  }
  page=index;
  if(options.restore)opsAlignPage();
  render();
  if(!options.restore)history.pushState({mgmEntry:dashboardEntry},'',dashboardUrl());
  dashboardSetScroll(options.saved);
  dashboardFocus(index===0?'map':focusedNav?'tab':'heading');
 }finally{dashboardRouting=false}
 if(!options.noMotion)dashboardAnimate(index,from);
}
function dashboardMarkMapSite(index){
 for(const control of $('main').querySelectorAll('.egypt-pin, .egypt-sites button')){
  control.setAttribute('aria-pressed',String(control.id.endsWith('-'+index)));
 }
}
function dashboardClearMapTransition(journey){
 if(dashboardMapTransition!==journey)return;
 dashboardMapTransition=null;
 journey.zoom.cancel();
 delete journey.map.dataset.factoryJourney;
 journey.frame.style.removeProperty('transform-origin');
 delete document.documentElement.dataset.dashboardTransition;
 if(page===0)dashboardMarkMapSite(site);
}
function dashboardCancelMapTransition(){
 const journey=dashboardMapTransition;
 if(!journey)return;
 dashboardClearMapTransition(journey);
 journey.handoff?.skipTransition();
}
function dashboardNavigate(index){
 if(!Number.isInteger(index)||!dashboardRoutes[index])return;
 if(index===8&&page===0){dashboardOpenFactory(site);return}
 dashboardCancelMapTransition();
 dashboardApply(index);
}
function dashboardCommitFactory(index,noMotion=false){
 opsSetScope(String(index));
 dashboardApply(8,{noMotion});
}
function dashboardHandOffToFactory(journey,index){
 if(dashboardMapTransition!==journey)return;
 if(dashboardMotion.matches||!document.startViewTransition){
  dashboardCommitFactory(index);
  dashboardClearMapTransition(journey);
  return;
 }
 document.documentElement.dataset.dashboardTransition='factory';
 journey.handoff=document.startViewTransition(()=>{
  if(dashboardMapTransition===journey)dashboardCommitFactory(index,true);
 });
 journey.handoff.finished.then(
  ()=>dashboardClearMapTransition(journey),
  ()=>dashboardClearMapTransition(journey)
 );
}
function dashboardOpenFactory(index){
 if(!sites[index])return;
 if(page!==0){opsSetScope(String(index));dashboardNavigate(8);return}
 if(dashboardMapTransition)return;
 const pin=$('egypt-pin-'+index),frame=pin?.parentElement,map=frame?.closest('.egypt-map');
 if(dashboardMotion.matches||!frame?.animate||!map){
  dashboardCommitFactory(index);
  return;
 }
 const bounds=frame.getBoundingClientRect(),marker=pin.getBoundingClientRect();
 const x=marker.left+marker.width/2-bounds.left;
 const y=marker.top+marker.height/2-bounds.top;
 const scale=bounds.width<600?1.52:1.8;
 // Pan toward the center while keeping the scaled map over the viewport.
 const pan=(origin,size,target)=>Math.min(origin*(scale-1),Math.max(-(size-origin)*(scale-1),size*target-origin));
 const dx=pan(x,bounds.width,.5),dy=pan(y,bounds.height,.43);
 const start='translate(0px, 0px) scale(1)';
 dashboardMarkMapSite(index);
 map.dataset.factoryJourney='zooming';
 frame.style.transformOrigin=x+'px '+y+'px';
 const zoom=frame.animate([
  {transform:start,offset:0},
  {transform:start,offset:.16,easing:'cubic-bezier(.25,.65,.25,1)'},
  {transform:'translate('+dx+'px, '+dy+'px) scale('+scale+')',offset:1}
 ],{duration:470,fill:'forwards'});
 const journey={map,frame,zoom,handoff:null};
 dashboardMapTransition=journey;
 zoom.finished.then(()=>dashboardHandOffToFactory(journey,index),()=>dashboardClearMapTransition(journey));
}
egyptSelect=function(index){dashboardOpenFactory(index)};
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&page===0)dashboardCancelMapTransition();
});
dashboardMotion.addEventListener('change',()=>{
 const journey=dashboardMapTransition;
 if(dashboardMotion.matches&&journey){journey.zoom.finish();journey.handoff?.skipTransition()}
});
const dashboardOriginalRefresh=opsRefreshLabel;
opsRefreshLabel=function(){
 dashboardOriginalRefresh();
 if(!dashboardRouting&&dashboardRoutes[page]){
  history.replaceState({...history.state,mgmEntry:dashboardEntry},'',dashboardUrl());
 }
};
window.addEventListener('popstate',()=>{
 dashboardCancelMapTransition();
 dashboardRecordScroll();
 dashboardEntry=history.state?.mgmEntry??Date.now()+(++dashboardSequence);
 const route=dashboardReadRoute();
 dashboardApply(route.index,{route,restore:true,saved:dashboardScroll.get(dashboardEntry)});
});
history.scrollRestoration='manual';
const dashboardFirstRoute=dashboardReadRoute();
dashboardApply(dashboardFirstRoute.index,{route:dashboardFirstRoute,restore:true,noMotion:true});
history.replaceState({...history.state,mgmEntry:dashboardEntry},'',dashboardUrl());
