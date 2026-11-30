'use strict';
const cctvZones={
 Production:['Line 01 overview','Line 02 overview','Line 03 overview','Line 04 overview','Line 05 overview','Production hall'],
 Utilities:['Electrical room','Water treatment','Compressor room','Utility corridor'],
 Quality:['Inspection station','Quality lab','Finishing area'],
 Logistics:['Packing area','Finished goods warehouse','Loading bay'],
 Facility:['Main entrance','Internal goods corridor','Maintenance workshop','Staff entrance','Operations control room']
};
const cctvCameras=Object.entries(cctvZones).flatMap(([zone,names])=>names.map(name=>({zone,name})));
const cctvReferences={
 'Line 01 overview':['https://www.acht.com.cn/d/file/p/2022/05-06/ee095109afe0eb2740bf66a9dee16c84.jpg','https://www.acht.com.cn/product/ffbl/','Henan AnCai High-Tech · Float-glass production'],
 'Line 02 overview':['https://aydglass.com/wp-content/uploads/2024/05/U%CC%88retim-Bandi-Desenli-2-768x1148.jpg','https://aydglass.com/production/','AYD Glass · Production line'],
 'Line 03 overview':['https://www.chinaglassholding.com/uploads/20241109/4859763080dd01ef2de0bc369c738a36.jpg','https://www.chinaglassholding.com/ClearFloatGlassProductionLine.html','China Glass Holding · Clear float-glass line'],
 'Line 04 overview':['https://www.glassfurnaceengineering.com/photo/ps208702705-customized_clear_float_glass_production_line_with_tin_bath_for_construction.jpg','https://www.glassfurnaceengineering.com/sale-54036094-customized-clear-float-glass-production-line-with-tin-bath-for-construction.html','Glass Furnace Engineering · Float-glass equipment'],
 'Production hall':['https://image.made-in-china.com/202f0j00GgBcrZRHbWbw/Float-Glass-Production-Line.webp','https://m.made-in-china.com/product/Float-Glass-Production-Line-2032104485.html','Nanjing Baisheng Glass Technology · Production hall'],
 'Electrical room':['https://www.daitoku-d.com/business/works-img/furugo-wplant_3.JPG','https://www.daitoku-d.com/business/work/engineering/furugo-wplant.html','Daitoku Electric · Electrical room'],
 'Water treatment':['https://www.devb.gov.hk/filemanager/en/content_1044/20240915_13L.jpg','https://www.devb.gov.hk/filemanager/en/content_1044/20240915_13.html','Hong Kong Development Bureau · Water reclamation plant'],
 'Operations control room':['https://www.lafayette.in.gov/ImageRepository/Document?documentID=6417','https://www.lafayette.in.gov/2195/Treatment-Process','City of Lafayette · Treatment facility control room']
};
Object.assign(cctvReferences,{"Line 02 overview":["https://www.hopsonglass.com/uploadfile/2017/0922/20170922095303270.jpg","https://www.hopsonglass.com/equipment/","Hopson Glass · Glass processing line"],"Line 05 overview":["https://cdn.cloudbf.com/thumb/format/mini_xsize/upfile/126/product_o/China-5mm-Bronze-Tinted-Float-Glass-Price-5mm-Bronze-Float-Glass-Supplier-Tinted-Float-Glass-Manufacturer_2.jpg.webp","https://www.glassmanufacturerchina.com/products/China-5mm-Bronze-Tinted-Float-Glass-Price-5mm-Bronze-Float-Glass-Supplier-Tinted-Float-Glass-Manufac.html","Glass Manufacturer China · Float-glass production"],"Compressor room":["https://isjv.cz/storage/chlazeni/IMG_20210325_155557.jpg","https://isjv.cz/tzb-prumysl/vzduch","iSJV · Industrial compressor room"],"Utility corridor":["https://www.tntindustrial.com/construction/images/projects/stockton/3stockton.jpg","https://www.tntindustrial.com/project-Stockton-East-Water.html","TNT Industrial · Water treatment utility area"],"Inspection station":["https://www.emergeglass.in/_next/static/media/ccp.7a8dc80e.jpg","https://www.emergeglass.in/","Emerge Glass · Inspection station"],"Quality lab":["https://glassprocess-cn.com/upload/3949/o/11_d-quality-inspection_01.jpg","https://glassprocess-cn.com/","Glass Process · Quality inspection lab"],"Finishing area":["https://www.erdemcam.com.tr/assets/uploads/images/m/rodaj-hatti-1-20211022-185823.webp","https://www.erdemcam.com.tr/tr/galeri/","Erdem Cam · Glass edge finishing line"],"Packing area":["https://mecaluxcl.cdnwm.com/blog/img/expedicion-mercancias-orden-limpieza.1.6.jpg","https://www.mecalux.cl/blog/expedicion-mercaderias","Mecalux · Warehouse dispatch preparation"],"Finished goods warehouse":["https://coresteel.co.nz/wp-content/uploads/2016/03/IMG_8572-1920x512.jpg","https://coresteel.co.nz/","Coresteel Buildings · Industrial warehouse interior"],"Loading bay":["https://api.awlindia.com/location_page/2326518598.webp","https://www.awlindia.com/locations-warehouse-in-guwahati","AWL India · Warehouse loading dock"],"Main entrance":["https://a2.elespanol.com/cronicavasca/2025/01/24/empresas/918918196_14018992_1706x960.jpg","https://cronicavasca.elespanol.com/opinion/20250127/ahora-que-hacemos/918908182_0.html","Crónica Vasca · Guardian Glass plant entrance"],"Internal goods corridor":["https://www.upassfilm.com/photo/cd154026063-upass_material_technology_shanghai_co_ltd.jpg","https://www.upassfilm.com/factory.html","Upass Material Technology · Factory corridor"],"Maintenance workshop":["https://vekaprod-media.e-spirit.cloud/5d135fa1-83eb-4be3-b7b3-b6ca3cb398da/editorial_media/site-usine-veka-france/atelier-maintenance_res_21_9_w2205.jpg","https://www.veka.fr/recrutement/travailler-chez-veka-france/technicien-de-maintenance-industrielle/","VEKA France · Maintenance workshop"],"Staff entrance":["https://www.naiz.eus/media/asset_publics/resources/001/204/036/article_main_landscape/guardian_laudio.jpg","https://www.naiz.eus/es/info/noticia/20250206/guardian-confirma-al-comite-que-en-marzo-comenzara-la-negociacion-del-ere","Naiz · Guardian Glass site access"]});
function cctvPhotoFallback(img){
 const fallback=cctvReferences['Production hall'];
 if(img.dataset.photoSource===fallback[1]){img.replaceWith(document.createTextNode('Reference photo unavailable'));return}
 img.dataset.photoSource=fallback[1];img.alt=fallback[2];
 const credit=img.nextElementSibling?.querySelector('a');
 if(credit){credit.href=fallback[1];credit.textContent=fallback[2]}
 img.src=fallback[0];
}
function cctvReferenceImage(ref,detailed=false){
 return '<img '+(detailed?'class="cctv-drawer-image" ':'')+'src="'+ref[0]+'" alt="'+flatSafe(ref[2])+'" loading="lazy" referrerpolicy="no-referrer" data-photo-source="'+ref[1]+'" onerror="cctvPhotoFallback(this)">';
}
let cctvZone='All',cctvStills=new Map(),cctvDbPromise;
function cctvDb(){
 if(!cctvDbPromise)cctvDbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('mgm-cctv-stills',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('stills');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 }).catch(err=>{cctvDbPromise=null;throw err});
 return cctvDbPromise;
}
async function cctvStorage(mode,fn){
 const db=await cctvDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('stills',mode),request=fn(tx.objectStore('stills'));
  tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
 });
}
const cctvKey=(a,i)=>a+'-'+i;
function cctvSetStill(key,record){
 const existing=cctvStills.get(key);if(existing)URL.revokeObjectURL(existing.url);
 if(record)cctvStills.set(key,{...record,url:URL.createObjectURL(record.blob)});else cctvStills.delete(key);
}
async function cctvLoad(which){
 try{
  const list=await Promise.all(cctvCameras.map((_,i)=>cctvStorage('readonly',store=>store.get(cctvKey(which,i)))));
  if(page!==4||site!==which)return;
  list.forEach((r,i)=>cctvSetStill(cctvKey(which,i),r));cctvMount();
 }catch{if(page===4&&site===which&&$('cctv-status'))$('cctv-status').textContent='Browser photo storage is unavailable.'}
}
function cctvChange(zone){cctvZone=zone;cctvMount();$('cctv-zone')?.focus()}
function cctvMount(){
 const root=$('cctv-workspace');if(!root)return;
 const cards=cctvCameras.map((c,i)=>({...c,i,still:cctvStills.get(cctvKey(site,i)),reference:cctvReferences[c.name]})).filter(c=>cctvZone==='All'||c.zone===cctvZone);
 const count=cards.filter(c=>c.still).length;
 root.innerHTML='<div class="cctv-head"><div><span class="fg-kicker">SECURITY / SITE COVERAGE</span><h1>CCTV</h1></div><span class="badge">CAMERA PLAN</span></div><div class="cctv-tools"><label>Site<select onchange="selectSite(Number(this.value))">'+sites.map((s,i)=>'<option value="'+i+'" '+(i===site?'selected':'')+'>'+flatSafe(s[0])+'</option>').join('')+'</select></label><label>Zone<select id="cctv-zone" onchange="cctvChange(this.value)">'+['All',...Object.keys(cctvZones)].map(s=>'<option '+(s===cctvZone?'selected':'')+'>'+s+'</option>').join('')+'</select></label><span class="cctv-summary">'+cards.length+' planned views · '+count+' saved '+(count===1?'still':'stills')+'</span></div><p class="cctv-summary" id="cctv-status" role="status">Reference photos show other facilities. Open any tile to attach a site photo or exported CCTV snapshot.</p><div class="cctv-grid">'+cards.map(c=>'<button class="cctv-card" onclick="cctvOpen('+c.i+')"><div class="cctv-image">'+(c.still?'<img src="'+c.still.url+'" alt="Saved still for '+flatSafe(c.name)+'" loading="lazy">':c.reference?cctvReferenceImage(c.reference):'<span>No still attached</span>')+'</div><div class="cctv-card-footer"><strong>CAM '+String(c.i+1).padStart(2,'0')+' · '+flatSafe(c.name)+'</strong><small class="'+(c.still?'cctv-still':'')+'">'+c.zone+' · '+(c.still?'Saved still':c.reference?'Reference photo':'Planned view')+'</small></div></button>').join('')+'</div>';
}
function cctvOpen(i){
 const c=cctvCameras[i],still=cctvStills.get(cctvKey(site,i)),ref=cctvReferences[c.name];
 flatDrawer('CAM '+String(i+1).padStart(2,'0')+' · '+c.name,'<p>'+flatSafe(sites[site][0])+' · '+c.zone+' · Planned camera view</p>'+(still?'<img class="cctv-drawer-image" src="'+still.url+'" alt="Saved plant still"><p class="fg-sub">Saved still · '+flatSafe(still.name)+'</p>':ref?cctvReferenceImage(ref,true)+'<p class="fg-sub">Reference photo from another facility. <a href="'+ref[1]+'" target="_blank" rel="noopener noreferrer">'+flatSafe(ref[2])+'</a></p>':'<p class="fg-sub">No still attached for this camera.</p>')+'<label class="cctv-upload">'+(still?'Replace plant still':'Attach plant still')+'<input type="file" accept="image/jpeg,image/png,image/webp" onchange="cctvSave('+i+',this.files[0])"></label><p class="fg-sub">JPEG, PNG or WebP up to 10 MB. Stills stay in this browser.</p><p class="fg-sub" id="cctv-upload-status" role="status"></p>'+(still?'<button onclick="cctvRemove('+i+')">Remove still</button>':''));
}
async function cctvSave(i,file){
 if(!file)return;
 const status=$('cctv-upload-status');
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){status.textContent='Choose a JPEG, PNG or WebP image up to 10 MB.';return}
 const which=site,key=cctvKey(which,i),record={blob:file,name:file.name};
 try{await cctvStorage('readwrite',store=>store.put(record,key));cctvSetStill(key,record);if(page===4&&site===which){cctvMount();if($('flat-drawer')?.open)cctvOpen(i)}}
 catch{if(status)status.textContent='The still could not be saved in this browser.'}
}
async function cctvRemove(i){
 const which=site,key=cctvKey(which,i);
 try{await cctvStorage('readwrite',store=>store.delete(key));cctvSetStill(key,null);if(page===4&&site===which){cctvMount();if($('flat-drawer')?.open)cctvOpen(i)}}
 catch{if($('cctv-upload-status'))$('cctv-upload-status').textContent='The still could not be removed.'}
}
const cctvBeforeRender=render;
render=function(){
 if(page!==4){cctvBeforeRender();return}
 const previous=page;page=8;try{cctvBeforeRender()}finally{page=previous}
 $('nav').querySelectorAll('button').forEach(b=>{const active=b.getAttribute('onclick')==='tab(4)';b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 $('main').innerHTML='<div id="cctv-workspace" class="cctv-workspace"></div>';cctvMount();cctvLoad(site);
};
render();


