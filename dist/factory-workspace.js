'use strict';
let factoryMenu=false;
const factoryRegions=['Monufia','Qalyubia','Cairo'];
const factorySpots=[
 [[22,29],[72,23],[65,65]],
 [[17,30],[72,22],[70,69]],
 [[24,26],[65,24],[64,67]]
];
function factoryTileStyle(i){return '--factory-x:'+(i%2)*100+'%;--factory-y:'+Math.floor(i/2)*100+'%'}
function factoryLines(index=site){return lines.flatMap((l,i)=>l[2]===sites[index][0]?[{id:l[0],name:flatConfig[i].name,capacity:l[9],index:i}]:[])}
function factoryOpenProduction(index){
 const matching=factoryLines();
 flatState.plant=String(site);
 flatState.selected=Number.isInteger(index)?index:(matching[0]?.index??0);
 flatState.stage=0;
 flatState.mode=Number.isInteger(index)?'detail':'network';
 tab(2);
}
function factoryJump(target){
 if(target===2){factoryOpenProduction();return}
 tab(target);
}
function factoryChoose(i){
 site=i;
 factoryMount();
 $('factory-site-'+i)?.focus({preventScroll:true});
}
function factoryToggle(force){
 factoryMenu=force??!factoryMenu;
 const nav=$('nav'),button=$('factory-menu');
 nav.hidden=!factoryMenu;
 button.setAttribute('aria-expanded',String(factoryMenu));
 button.textContent=factoryMenu?'Close navigation':'☰ Navigation';
 if(factoryMenu)nav.querySelector('button[aria-current="page"]')?.focus();else button.focus();
}
function factoryMount(){
 const root=$('factory-workspace');if(!root)return;
 const selected=sites[site],items=factoryLines(),capacity=items.reduce((total,l)=>total+l.capacity,0);
 const alerts=Number(site===1&&!state.actions.air),max=Math.max(1,...items.map(l=>l.capacity));
 const head='<div class="factory-title"><div><div class="factory-brand"><button id="factory-menu" aria-controls="nav" aria-expanded="'+factoryMenu+'" onclick="factoryToggle()">'+(factoryMenu?'Close navigation':'☰ Navigation')+'</button><strong><span aria-hidden="true">◢◢</span> MISR GLASS</strong><small class="fg-kicker">MEG GROUP NETWORK / EGYPT</small></div><h1>Factory Overview</h1></div><span class="badge">Simulation</span></div>';
 const list='<section class="factory-glass factory-sites"><h2>Factory network</h2><div class="factory-site-buttons">'+sites.map((s,i)=>'<button id="factory-site-'+i+'" aria-pressed="'+(site===i)+'" onclick="factoryChoose('+i+')"><span class="factory-thumb" style="'+factoryTileStyle(i)+'" aria-hidden="true"></span><strong>'+flatSafe(s[0])+'</strong></button>').join('')+'</div></section>';
 const spots=[['Production hall',2],['Utilities',3],['Dispatch',11]];
 const model='<section class="factory-glass factory-model"><div class="factory-model-head"><h2>'+flatSafe(selected[0])+'</h2><span>'+factoryRegions[site]+'</span><small>Illustrative model</small></div><div class="factory-model-frame"><div class="factory-artwork" style="'+factoryTileStyle(site)+'" aria-label="Illustrative model of '+flatSafe(selected[0])+'">'+spots.map(([label,target],i)=>'<button class="factory-hotspot" style="left:'+factorySpots[site][i][0]+'%;top:'+factorySpots[site][i][1]+'%" onclick="factoryJump('+target+')">'+label+'</button>').join('')+'</div></div></section>';
 const summary='<aside class="factory-aside"><section class="factory-glass factory-metrics" aria-label="Factory indicators"><div class="factory-card-line"><span>Site lines</span><strong>'+items.length+'</strong></div><div class="factory-card-line"><span>Daily rated capacity</span><strong>'+capacity.toLocaleString('en')+' m²/day</strong></div><button class="factory-card-line" onclick="factoryJump(3)"><span>Utility alerts</span><strong class="'+(alerts?'factory-alert':'')+'">'+alerts+'</strong></button></section><section class="factory-glass factory-capacity"><h2>Capacity by line</h2>'+(items.length?items.map(l=>'<button class="factory-cap-row" onclick="factoryOpenProduction('+l.index+')" aria-label="'+flatSafe(l.name)+' · '+l.capacity.toLocaleString('en')+' square metres per day"><span>'+l.id+'</span><span class="factory-cap-track" aria-hidden="true"><i style="width:'+100*l.capacity/max+'%"></i></span><span>'+l.capacity.toLocaleString('en')+' m²/day</span></button>').join(''):'<p class="fg-sub">No demo lines assigned to this site.</p>')+'</section></aside>';
 const shortcuts='<section class="factory-glass factory-shortcuts" aria-label="Factory shortcuts">'+[['▱','Production Overview',2],['⛭','Utilities',3],['◉','CCTV',4],['⊞','Access Control',5]].map(([icon,label,target])=>'<button onclick="factoryJump('+target+')"><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</section>';
 root.innerHTML=head+'<div class="factory-grid">'+list+model+summary+shortcuts+'</div>';
}
const factoryBeforeRender=render;
render=function(){
 document.body.classList.toggle('factory-viewport',page===8);
 if(page!==8){factoryMenu=false;factoryBeforeRender();return}
 factoryBeforeRender();
 $('nav').hidden=!factoryMenu;
 $('main').innerHTML='<div id="factory-workspace" class="factory-workspace"></div>';factoryMount();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&page===8&&factoryMenu){e.preventDefault();factoryToggle(false)}});
render();
