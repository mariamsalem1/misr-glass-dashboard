'use strict';
const opsContext={scope:String(site),lastSite:site,period:utilityPeriod,previousPage:page};
const opsContextNames=['Overview','Production Planning','Production Overview','Utilities','CCTV','Access Control','Quality','Sustainability','Factory Overview','Facility','Process','Packaging','Maintenance','Workforce','Supply Chain','Reports'];
function opsSetScope(value){
 if(value!=='all'&&!sites[Number(value)])return;
 opsContext.scope=String(value);
 if(value!=='all'){site=Number(value);opsContext.lastSite=site}
}
function opsScopeForPage(){
 const networkPages=[2,6,7,13,15];
 return opsContext.scope==='all'&&networkPages.includes(page)?'All sites':sites[site][0];
}
function opsSelectedPeriod(){
 if(page===3||page===6||page===13||(page===15&&reportKind==='utilities'))return utilityPeriods[opsContext.period][0];
 if(page===7)return susPeriods[susPeriod];
 if(page===2)return flatState.from===flatState.to?flatState.from:flatState.from+' – '+flatState.to;
 return '';
}
function opsAlignPage(){
 if(page===6){qxSite=opsContext.scope;qxPeriod=opsContext.period}
 if(page===7)susSite=opsContext.scope;
 if(page===13){if(wfState.site!==opsContext.scope)wfState.learner='average';wfState.site=opsContext.scope;wfState.period=opsContext.period}
 if(page===15)reportScope=opsContext.scope;
 if(page===2)flatState.plant=opsContext.scope;
 utilityPeriod=opsContext.period;
}
function opsRefreshLabel(){
 const label=$('operations-context-label');if(!label)return;
 const time=opsSelectedPeriod();
 const line=page===2&&flatState.mode==='detail'?flatConfig[flatState.selected]?.name:'';
 label.textContent=[opsScopeForPage(),line,time,'Simulation'].filter(Boolean).join(' · ');
 label.title=label.textContent;
}
function opsBuildNavigation(){
 if(page===0)return;
 const nav=$('nav');
 nav.classList.add('context-navigation');
 nav.setAttribute('aria-label','Dashboard tabs');
 const buttons=corePages.map(id=>'<button '+(id===page?'class="active" aria-current="page" ':'')+'onclick="tab('+id+')">'+flatSafe(opsContextNames[id])+'</button>');
 nav.innerHTML='<div class="context-primary">'+buttons.join('')+'</div><div class="context-tools"><span id="operations-context-label" class="context-current"></span></div>';
 nav.scrollLeft=0;
 opsRefreshLabel();
}
function opsPressureAlert(){return site===1&&!state.actions.air}
function opsPressureDetail(){
 flatDrawer('Mostorod · Low compressed-air pressure','<p class="fg-sub">Utilities · '+utilityPeriods[opsContext.period][0]+' · Simulation</p>'+flatTable(['Measure','Reading'],[['Current pressure','5.9 bar'],['Demo threshold','6.5 bar'],['Below threshold by','0.6 bar'],['Alert status',opsPressureAlert()?'Open':'Acknowledged']])+'<div class="fg-tabs"><button onclick="this.closest(\'dialog\').close();tab(0)">Return to Mostorod map</button></div>');
}
function opsOpenAir(){
 opsSetScope('1');tab(3);
 $('operations-air-detail')?.focus({preventScroll:true});
 opsPressureDetail();
}
const opsEgyptMap=egyptMap;
egyptMap=function(){
 const markup=opsEgyptMap();
 if(!opsPressureAlert())return markup;
 return markup.replace('<span class="warn">Utility alert · Simulation</span>','<button class="context-alert-button" onclick="opsOpenAir()">Inspect compressed-air alert</button>');
};
const opsEgyptSelect=egyptSelect;
egyptSelect=function(i,control){opsSetScope(String(i));opsEgyptSelect(i,control)};
const opsFactoryChoose=factoryChoose;
factoryChoose=function(i){opsSetScope(String(i));opsFactoryChoose(i);opsRefreshLabel()};
const opsPackSetSite=packSetSite;
packSetSite=function(i){opsSetScope(String(i));opsPackSetSite(i);opsRefreshLabel()};
const opsQxChange=qxChange;
qxChange=function(k,v){if(k==='site')opsSetScope(v);else opsContext.period=Number(v);opsQxChange(k,v);opsRefreshLabel()};
const opsSusChange=susChange;
susChange=function(k,v){if(k==='site')opsSetScope(v);opsSusChange(k,v);opsRefreshLabel()};
const opsWfChange=wfChange;
wfChange=function(k,v){if(k==='site')opsSetScope(v);if(k==='period')opsContext.period=Number(v);opsWfChange(k,v);opsRefreshLabel()};
const opsReportChange=reportChange;
reportChange=function(k,v){if(k==='scope')opsSetScope(v);utilityPeriod=opsContext.period;opsReportChange(k,v);opsRefreshLabel()};
const opsUtilityTime=utilityTime;
utilityTime=function(v){opsContext.period=v;opsUtilityTime(v);opsRefreshLabel()};
const opsUtilityMount=utilityMount;
utilityMount=function(){
 opsUtilityMount();
 const root=$('utility-workspace');if(!root)return;
 root.classList.toggle('context-has-alert',opsPressureAlert());
 if(opsPressureAlert())root.querySelector('.utility-strip').insertAdjacentHTML('afterend','<div class="context-alert-strip"><strong>Compressed air · 5.9 bar · 0.6 bar below demo threshold</strong><button id="operations-air-detail" onclick="opsPressureDetail()">Inspect reading</button></div>');
};
const opsFlatUpdate=flatUpdate;
flatUpdate=function(key){
 opsFlatUpdate(key);
 if(key==='filters'&&flatState.phase!=='loading'&&flatState.phase==='ready')opsSetScope(flatState.plant);
 opsRefreshLabel();
};
const opsPreviousRender=render;
render=function(){
 if(site!==opsContext.lastSite)opsSetScope(String(site));
 if(page!==opsContext.previousPage){opsAlignPage();opsContext.previousPage=page}
 if(page===2&&flatState.plant!==opsContext.scope)flatState.plant=opsContext.scope;
 const restoreNavigationFocus=$('nav').contains(document.activeElement);
 opsPreviousRender();
 if(page===0){$('nav').classList.remove('context-navigation');return}
 opsBuildNavigation();
 if(restoreNavigationFocus)$('nav').querySelector('[aria-current="page"]')?.focus({preventScroll:true});
};
render();


