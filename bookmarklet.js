void (async()=>{
'use strict';
const base='https://www.dijnet.hu/ekonto/control/',key='dijnet-local-pdf-2';
if(window!==top||!location.href.startsWith(base)||document.querySelector('input[type=password]'))return alert('Előbb nyisd meg a Díjneten a Számlák keresése találati listáját.');
if(document.getElementById(key))return alert('A mentőpanel már nyitva van.');
const table=document.querySelector('table thead th#szl')?.closest('table');
const headers=table?[...table.querySelectorAll('thead th')].map(h=>h.id):[];
const rows=table?[...table.querySelectorAll('tbody tr[id^="r_"]')].filter(r=>/^r_\d+$/.test(r.id)&&r.getClientRects().length):[];
if(!rows.length)return alert('Nem találtam számlasorokat. Futtasd a Számlák keresése menüben a keresést, majd a találati listán kattints újra a könyvjelzőre. (L1)');
const bills=rows.map(r=>[r.id.slice(2),...['szn','bdt','szl'].map(id=>r.cells[headers.indexOf(id)]?.textContent.trim()||'')]);
if(bills.some(b=>!b[3])||new Set(bills.map(b=>b[0])).size!==bills.length)return alert('A lista szerkezete eltér a várttól. (L2)');
// Stable keys: provider, date and invoice number; the table row number is NOT stable.
const storageKey='dijnet-local-pdf-public-v1';
let stored=new Set(),storageOK=true;
function readStored(){
 try{
  const v=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(!Array.isArray(v)||v.some(x=>typeof x!=='string'||!/^[0-9a-f]{32}$/.test(x)))throw Error('invalid');
  return new Set(v);
 }catch(e){storageOK=false;return new Set()}
}
stored=readStored();
async function billKey(b){
 const input=JSON.stringify(b.slice(1).map(clean));
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input));
 return [...new Uint8Array(digest).slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
let keys;
try{keys=await Promise.all(bills.map(billKey))}catch(e){return alert('Nem sikerült a számlák azonosítóit kiszámítani. Nem indult letöltés.')}
const pending=bills.filter((b,i)=>!stored.has(keys[i]));
const box=document.createElement('dialog');box.id=key;
box.style.cssText='padding:26px;border:1px solid #aacaca;border-radius:20px;background:white;color:#163738;width:min(410px,80vw);font:16px/1.5 system-ui;box-shadow:0 12px 65px #11333333';
const el=(tag,s)=>{let a=document.createElement(tag);a.textContent=s;box.append(a);return a};
el('strong','Díjnet v2 · Csak új számlák');
const msg=el('p',bills.length+' számla a listán · '+(bills.length-pending.length)+' már archiválva · '+pending.length+' új. '+(storageOK?'':'Figyelem: a helyi előzmények nem olvashatók. ')+(pending.length?'A mentés alatt ne frissítsd az oldalt.':'Nincs új számla ezen az oldalon.'));
function button(label,fn){let a=el('button',label);a.type='button';a.style.cssText='font:600 14px system-ui;background:#00695e;color:white;border:0;border-radius:9px;padding:11px 14px;margin:4px;cursor:pointer';a.onclick=fn;return a}
let running=false,stop=false;
const one=button('Első új számla',()=>run(pending.slice(0,1))),all=button('Új számlák ('+pending.length+')',()=>run(pending));
one.disabled=all.disabled=!pending.length;
const again=button('Mind újra',()=>{if(confirm('Biztosan újra letöltöd az összes látható számlát?'))run(bills)});
const close=button('Bezárás',()=>{if(!running)return box.remove();stop=true;close.disabled=true;msg.textContent='Megállás az aktuális kérés után…'});
box.oncancel=e=>{e.preventDefault();close.click()};
document.body.append(box);box.showModal();
const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
function zip(files){
 const data=[],dir=[],crcTable=Array.from({length:256},(_,c)=>{for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0});
 let offset=0,size=0;const now=new Date(),date=(now.getFullYear()-1980)*512+(now.getMonth()+1)*32+now.getDate();
 for(let [path,bytes] of files){
 const name=new TextEncoder().encode(path),n=bytes.length;
 let c=-1;for(let x of bytes)c=(c>>>8)^crcTable[(c^x)&255];
 const h=[20,0,0,8,0,0,0,0,...u16(date),...u32(~c),...u32(n),...u32(n),...u16(name.length),0,0];
 data.push(new Uint8Array([80,75,3,4,...h]),name,bytes);
 dir.push(new Uint8Array([80,75,1,2,20,0,...h,...Array(10).fill(0),...u32(offset)]),name);
 offset+=30+name.length+n;size+=46+name.length;
 }
 return new Blob([...data,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(size),...u32(offset),0,0])],{type:'application/zip'});
}
function clean(s){return s.replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,48)||'Dijnet'}
let last=0;
async function get(path,pdf=false){
 const u=new URL(path,base);
 if(!u.href.startsWith(base)||u.origin!==location.origin)throw Error('C1');
 await new Promise(ok=>setTimeout(ok,Math.max(0,last+3100-Date.now())));
 if(stop)throw Error('STOP');
 last=Date.now();
 const r=await fetch(u.href,{credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 if(Number(r.headers.get('content-length'))>32000000)throw Error('M1');
 const b=new Uint8Array(await r.arrayBuffer());
 if(pdf&&String.fromCharCode(...b.slice(0,5))==='%PDF-')return b;
 if(pdf&&!/html/i.test(r.headers.get('content-type')||''))return null;
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(b),'text/html');
 if(doc.querySelector('input[type=password]'))throw Error('B1');
 return pdf?null:doc;
}
function pdfLink(a){
 const u=new URL(a.getAttribute('href'),base),p=u.pathname.slice(new URL(base).pathname.length);
 return u.href.startsWith(base)&&/^[a-z0-9_-]+(?:\.[a-z0-9]+)?$/i.test(p)&&/pdf|letolt|download|szamlakep|szamla_kep|dokumentum|csatolmany|fajl|_file/i.test(p)&&!(/fizet|pay|torol|delete|logout|modosit|send|kuld|regisztr|cancel/i.test(u.pathname+u.search))&&(p!=='szamla_letolt'||u.search.length>1)?u.href:null
}
async function run(list){
 if(running)return;
 running=true;one.remove();all.remove();again.remove();close.textContent='Leállítás';
 const files=[],completed=[];let total=0,done=0,missing=0,phase='K',reason='';
 try{
 for(const [id,provider,date,num] of list){
 if(stop)break;
 msg.textContent=(done+1)+' / '+list.length+'  ·  '+provider+'  ·  '+files.length+' PDF kész';
 let opened=false,issue;
 try{
 phase='Kiválasztás';
 const detail=await get('szamla_select?vfw_coll=szamla_list&vfw_rowid='+id);opened=true;
 if(!detail.querySelector('a[href*="szamla_letolt"]'))throw Error('S1');
 phase='Letöltési lista';
 const doc=await get('szamla_letolt');
 const links=[...new Set([...doc.querySelectorAll('.panel_bs a[href]')].map(pdfLink).filter(Boolean))];
 if(!links.length)throw Error('L3');
 phase='PDF';let i=0;
 for(const link of links){
 const bytes=await get(link,true);if(!bytes)continue;
 if(total+bytes.length>150000000||files.length>=1000)throw Error('M2');
 total+=bytes.length;
 files.push([clean(provider)+'/'+clean(date)+'_'+clean(num)+'_'+id+'_'+(++i)+'.pdf',bytes]);
 }
 if(!i){missing++;if(list.length===1||!files.length)throw Error('P1')}
 if(i===links.length)completed.push(await billKey([id,provider,date,num]));
 else if(i)missing++;
 done++;
 }catch(e){issue=e}
 if(opened&&!stop&&!issue){phase='Visszatérés';await get('szamla_list')}
 if(issue)throw issue;
 }
 }catch(e){reason=phase+' · '+(/^(S1|L3|P1|M[12]|C1|B1|HTTP \d{3})$/.test(e.message)?e.message:'kapcsolati vagy oldalhiba')}
 running=false;close.disabled=false;close.textContent='Bezárás';
 msg.textContent=(stop?'Leállítva. ':reason?'Megállt. '+reason+'. ':'Kész. ')+done+' / '+list.length+' feldolgozva, '+files.length+' PDF, '+missing+' hiányos vagy PDF nélküli számla.'+((stop||reason)?' Új próba előtt futtasd újra a számlakeresést.':'');
 if(files.length){
 const blob=zip(files);
 const mark=button('ZIP megérkezett – megjegyzés',()=>{
 if(!confirm('Ellenőrizted, hogy a ZIP sikeresen letöltődött és megnyitható?'))return;
 try{
  const latest=readStored();
  // Never overwrite unreadable history.
  if(!storageOK)throw Error('storage');
  completed.forEach(k=>latest.add(k));
  localStorage.setItem(storageKey,JSON.stringify([...latest]));
  const check=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(!completed.every(k=>check.includes(k)))throw Error('storage');
  stored=latest;mark.disabled=true;
  msg.textContent+=' '+completed.length+' teljesen feldolgozott számla megjegyezve.';
 }catch(e){alert('A ZIP megmarad, de a böngésző nem tudta elmenteni az előzményeket. A következő futásban ezek újra megjelenhetnek.')}
 });
 mark.disabled=true;
 const dl=button('ZIP mentése',()=>{
 const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='Dijnet-'+Date.now()+'.zip';box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 if(completed.length)mark.disabled=false;
 });
 box.insertBefore(dl,mark);
 }
}
})();
