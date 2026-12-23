const fs=require('fs'),vm=require('vm'),assert=require('assert'),{webcrypto}=require('crypto');
const seed=[],newBill=['Teszt Szolgáltató','2026.12.23.','NEW-2026-001'];
const all=seed.concat([newBill]),code=fs.readFileSync('bookmarklet.js','utf8');
const calls=[],storage=new Map();let downloaded,fail=false;
const base='https://www.dijnet.hu/ekonto/control/';
class El {
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.textContent='';this.disabled=false}
 append(e){e.parent=this;this.children.push(e)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 showModal(){}
 insertBefore(a,b){this.children=this.children.filter(x=>x!==a);this.children.splice(this.children.indexOf(b),0,a)}
 click(){if(!this.disabled)return this.onclick?.()}
}
let runNumber=0;
function testRun(items){
 runNumber++;
 const body=new El('body'), context={};
 const rows=items.map((b,i)=>({id:'r_'+(i+500+100*runNumber),cells:b.map(textContent=>({textContent})),getClientRects:()=>[1]}))
 const table={querySelectorAll:s=>s.includes('thead')?['szn','bdt','szl'].map(id=>({id})):rows}
 const doc={body,querySelector:s=>s.includes('th#szl')?{closest:()=>table}:null,getElementById:()=>null,createElement:t=>new El(t)};
 class MockParser{parseFromString(s){return {querySelector:x=>x.includes('szamla_letolt')&&s==='detail'?{}:null,querySelectorAll:()=>s==='links'?[{getAttribute:()=> 'pdf_download?file=1'}]:[]}}}
 class MockURL extends URL{static createObjectURL(blob){downloaded=blob;return 'blob:fake'}static revokeObjectURL(){}}
 Object.assign(context,{window:context,top:context,location:new URL(base+'szamla_list'),document:doc,crypto:webcrypto,TextEncoder,TextDecoder,URL:MockURL,Blob,DOMParser:MockParser,setTimeout:fn=>{fn()},alert:m=>{throw Error(m)},confirm:()=>true,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},AbortSignal,fetch:async(url)=>{calls.push(url);const p=new URL(url).pathname.split('/').pop();if(p==='pdf_download'&&fail)throw Error('network');const str=p==='szamla_select'?'detail':p==='szamla_letolt'?'links':p==='pdf_download'?'%PDF-1.4\n%%EOF':'list';const bytes=new TextEncoder().encode(str);return {ok:true,headers:new Map([['content-type',p==='pdf_download'?'application/pdf':'text/html']]),arrayBuffer:async()=>bytes.buffer}},console});
 // void IIFE returns undefined; wait until dialog is rendered.
 vm.runInNewContext(code,context);
 return new Promise((resolve,reject)=>{let n=0;const check=()=>{if(body.children.length)resolve(body.children[0]);else if(n++>100)reject(Error('timeout'));else setTimeout(check,10)};check()});
}
function btn(box,label){let b=box.children.find(e=>e.textContent===label);assert(b,label);return b}
function msg(box){return box.children.find(e=>e.tagName==='p').textContent}
(async()=>{
 let box=await testRun(all);assert(msg(box).includes('1 számla a listán · 0 már archiválva · 1 új.'),msg(box));assert.equal(calls.length,0);
 await btn(box,'Új számlák (1)').click();assert.equal(calls.length,4);assert(!storage.size);assert(btn(box,'ZIP megérkezett – megjegyzés').disabled);
 btn(box,'ZIP mentése').click();assert(downloaded);assert(!storage.size);fs.writeFileSync('test-download.zip',Buffer.from(await downloaded.arrayBuffer()));
 btn(box,'ZIP megérkezett – megjegyzés').click();assert.equal(JSON.parse(storage.values().next().value).length,1);
 box=await testRun(all);assert(msg(box).includes('1 számla a listán · 1 már archiválva · 0 új.'));assert(btn(box,'Új számlák (0)').disabled);
 fail=true;box=await testRun(all.concat([['Teszt','2026.12.24.','FAIL']]));await btn(box,'Új számlák (1)').click();assert(!box.children.some(e=>e.textContent==='ZIP mentése'));assert.equal(JSON.parse(storage.values().next().value).length,1);
 console.log('PASS: First run starts empty; saved key skipped, only new invoice requested, save confirmation required, persisted on next run, failed invoice not marked.');
})().catch(e=>{console.error(e);process.exit(1)});
