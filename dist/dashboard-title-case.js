'use strict';
const dashboardUnits=new Set([
 'mm','cm','m','m²','m³','ms','s','min','h','kg','t','rpm','ppm',
 'kPa','Pa','kW','kWh','MW','MWh','GJ','Nm³','tCO₂e','kgCO₂e','°C',
 'mm/s','m/min','m²/day','t/day','GJ/t','kWh/t','m³/t','tCO₂e/t','kgCO₂e/t'
]);
function dashboardTitleCase(text){
 return text.replace(/(?:https?:\/\/|www\.)[^\s<>]+|[\p{L}\p{N}_.-]+\.(?:html?|csv|pdf|jpe?g|png|webp|xlsx)\b|°?[\p{L}\p{N}]+(?:\/[\p{L}\p{N}]+)?(?:['’][\p{L}\p{N}]+)?/gu,(word,index,source)=>{
  if(dashboardUnits.has(word)||/^(?:https?:\/\/|www\.)/.test(word))return word;
  if(word==='bar'&&(source.trim()==='bar'||/[\d(]\s*$/.test(source.slice(0,index))))return word;
  if(word.includes('/')){
   return word.split('/').map(dashboardTitleCase).join('/');
  }
  if(word.includes('.'))return word;
  return word.replace(/^\p{Ll}/u,initial=>initial.toUpperCase());
 });
}
const dashboardCaseAttributes=['aria-label','title','placeholder','alt','data-location'];
const dashboardCaseSkip='script,style,textarea,pre,code,[contenteditable],[data-preserve-case]';

function dashboardCaseText(node){
 const parent=node.parentElement;
 if(!parent||parent.closest(dashboardCaseSkip))return;
 const label=dashboardTitleCase(node.data);
 if(label===node.data)return;
 // Selects without an explicit value submit their original option text.
 const option=parent.closest('option');
 if(option&&!option.hasAttribute('value'))option.value=option.value;
 node.data=label;
}
function dashboardCaseAttribute(node,name){
 const value=node.getAttribute(name);
 if(value===null||node.closest(dashboardCaseSkip))return;
 const label=dashboardTitleCase(value);
 if(label!==value)node.setAttribute(name,label);
}
function dashboardCaseTree(root){
 if(root.nodeType===Node.TEXT_NODE){dashboardCaseText(root);return}
 if(root.nodeType!==Node.ELEMENT_NODE||root.closest(dashboardCaseSkip))return;
 for(const name of dashboardCaseAttributes)dashboardCaseAttribute(root,name);
 for(const child of root.childNodes)dashboardCaseTree(child);
}
function dashboardStartTitleCase(){
 dashboardCaseTree(document.body);
 new MutationObserver(records=>{
  for(const record of records){
   if(record.type==='attributes')dashboardCaseAttribute(record.target,record.attributeName);
   else if(record.type==='characterData')dashboardCaseText(record.target);
   else for(const node of record.addedNodes){if(node.isConnected)dashboardCaseTree(node)}
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:dashboardCaseAttributes});
}
document.addEventListener('DOMContentLoaded',dashboardStartTitleCase,{once:true});