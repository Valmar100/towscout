'use strict';
const $=s=>document.querySelector(s);
const shapes={
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 save:'<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z"/>',
 map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
 filter:'<path d="M3 7h6m4 0h8M3 17h12m4 0h2"/><circle cx="11" cy="7" r="2.4"/><circle cx="17" cy="17" r="2.4"/>',
 down:'<path d="m6 9 6 6 6-6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 City:'<path d="M2 21h20M4 21V8h6m0 13V3h9v18M7 12v1m0 3v1m6-10h.5M16 7h.5M13 11h.5m2.5 0h.5M13 15h.5m2.5 0h.5M14 21v-2"/>',
 County:'<path d="M2 9h20L12 3zM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18"/>',
 Statewide:'<path d="M3 6q5-4 9-2t9-1v11q-5 3-9 1t-9 1M3 3v18"/>',
 Provider:'<path d="M2 17V6h12v11H9m5-8h4l4 5v3h-2M2 17h2m10 0h1"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 link:'<path d="m10 13 4-4m-5 1 4-4a4 4 0 1 1 6 6l-3 3m-1-1-4 4a4 4 0 1 1-6-6l3-3"/>',
 phone:'<path d="M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 1C9 20 4 15 3 6q0-3 1-3Z"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[n]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));
const states=Object.fromEntries('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map(s=>[s.slice(0,2),s.slice(3)]));
const clean=s=>s.toLowerCase().replace(/[.’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const external=(url,label,cls='')=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" class="'+cls+'">'+(cls?'':icon('link'))+esc(label)+'</a>';
let data=[],saved=new Set(),recentOnly=false,savedOnly=false,limit=9,term='',suggestions=[],choice=-1,request;
try{saved=new Set(JSON.parse(localStorage.getItem('TowScout.saved')||'[]'))}catch{}
const q=$('#q'),box=$('#suggest'),dialog=$('dialog'),cards=$('#cards'),panel=$('#panel'),filters=[$('#state'),$('#type'),$('#access')];
const byId=id=>data.find(x=>x.id===id);
function match(r,str){
 const v=clean(str);if(!v)return true;if(v==='washington')return r.state==='DC'||r.state==='WA';
 const st=clean(r.state),state=clean(states[r.state]);
 if(states[v.toUpperCase()])return st===v;
 if(Object.values(states).some(s=>clean(s)===v)&&v!=='new york'&&v!=='washington')return state===v;
 const all=clean([r.name,r.alias,r.label,r.provider,r.contacts.map(c=>c[0]).join(' '),state,st,r.group].join(' '));
 return v.split(' ').every(w=>all.split(' ').some(t=>t.startsWith(w)));
}
const meta=r=>'<div class="meta"><span class="symbol">'+icon(r.group==='Township'?'County':r.group)+'</span>'+esc(r.group==='Provider'?'Private provider':r.group==='Statewide'?'Statewide':r.group+' agency')+'</div>';
const bookmark=r=>'<button class="bookmark" aria-label="Save '+esc(r.name+' '+r.label)+'" aria-pressed="'+saved.has(r.id)+'" data-save="'+r.id+'">'+icon('save')+'</button>';
const status=r=>'<span class="tag '+(r.status==='Public lookup'?'good':'')+'">'+icon(r.status==='Public lookup'?'check':'info')+r.status+'</span>';
const titleFor=r=>data.some(x=>x.name===r.name&&x.state===r.state&&x.id!==r.id)?'<strong class="subtitle">'+esc(r.label)+'</strong>':'';
const card=r=>`<article class="card ${r.group}"><div class="cardtop">${meta(r)}${bookmark(r)}</div><h3><button data-id="${r.id}">${esc(r.name)}<span>, ${r.state}</span></button></h3>${titleFor(r)}<p>${esc(r.scope)}</p><div class="foot">${status(r)}<span class="view">View details</span></div></article>`;
function render(){
 const [s,g,a]=filters.map(x=>x.value);
 const latest=data.reduce((d,r)=>r.added>d?r.added:d,'');
 $('#recent').hidden=!latest;$('#recent').setAttribute('aria-pressed',recentOnly);
 const list=data.filter(r=>(!recentOnly||r.added===latest)&&(!savedOnly||saved.has(r.id))&&(!s||r.state===s)&&(!g||r.group===g)&&(!a||r.status===a)&&match(r,term));
 const active=recentOnly||s||g||a||term||savedOnly;
 $('#title').textContent=savedOnly?'Saved sources':recentOnly?'Recently added':term?'Search results':'Source directory';
 const regions=new Set(list.map(r=>r.state)),dc=regions.delete('DC'),n=regions.size;
 $('#count').textContent=list.length+' source'+(list.length===1?'':'s')+(n?' across '+n+' state'+(n===1?'':'s')+(dc?' and D.C.':''):dc?' in D.C.':'');
 $('#active').innerHTML=active?(term?'<span>Matching “'+esc(term)+'”</span>':'')+'<button data-clear>Clear all filters</button>':'';
 $('#savedCount').textContent=saved.size;$('#saved').setAttribute('aria-pressed',savedOnly);
 cards.innerHTML=list.slice(0,limit).map(card).join('')||`<div class="empty"><h3>${savedOnly&&!saved.size?'No saved sources yet':'No matching sources'}</h3><p>${savedOnly&&!saved.size?'Use the bookmark on any listing to keep it on this device.':'Try a county or state instead. If your area isn’t listed, contact local police or the company on the posted parking sign. This directory does not cover every tow.'}</p><button class="lined" data-clear>Browse all sources</button></div>`;
 $('#more').hidden=list.length<=limit;
}
function clear(){filters.forEach(x=>x.value='');recentOnly=savedOnly=false;term=q.value='';limit=9;hide()}
function showDirectory(){render();$('#directory').scrollIntoView({block:'start'});$('nav').classList.remove('open');$('#mobile').setAttribute('aria-expanded','false')}
function search(value){clear();term=q.value=value.trim();showDirectory()}
function hide(){box.hidden=true;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant');choice=-1}
function suggest(){
 hide();if(!q.value.trim())return;
 suggestions=data.filter(r=>match(r,q.value)).sort((a,b)=>Number(clean(b.name).startsWith(clean(q.value)))-Number(clean(a.name).startsWith(clean(q.value)))).slice(0,5);
 if(!suggestions.length)return;
 box.innerHTML=suggestions.map((r,i)=>`<button type="button" role="option" tabindex="-1" id="opt${i}" aria-selected="false" data-id="${r.id}">${icon('pin')}${esc(r.name)}, ${r.state}<small>${esc(r.label)}</small></button>`).join('');
 box.hidden=false;q.setAttribute('aria-expanded','true');
}
q.oninput=suggest;q.onfocus=suggest;q.onclick=suggest;
q.onkeydown=e=>{
 if(e.key==='Escape'&&!box.hidden){e.preventDefault();hide();return}
 if(box.hidden||!['ArrowDown','ArrowUp'].includes(e.key))return;
 e.preventDefault();choice=choice<0?(e.key==='ArrowDown'?0:suggestions.length-1):(choice+(e.key==='ArrowDown'?1:-1)+suggestions.length)%suggestions.length;
 [...box.children].forEach((el,i)=>el.setAttribute('aria-selected',choice===i));q.setAttribute('aria-activedescendant','opt'+choice);box.children[choice].scrollIntoView({block:'nearest'});
}
$('#search').onsubmit=e=>{e.preventDefault();if(choice>=0){openRecord(suggestions[choice]);return}search(q.value)};
$('#search').onfocusout=e=>{if(!e.currentTarget.contains(e.relatedTarget))hide()};
box.onmousedown=e=>e.preventDefault();
filters.forEach(x=>x.onchange=()=>{limit=9;render()});
$('#more').onclick=()=>{const old=limit;limit+=9;render();cards.children[old]?.querySelector('h3 button').focus({preventScroll:true})};
$('#recent').onclick=()=>{const next=!recentOnly;clear();recentOnly=next;showDirectory()};
$('#saved').onclick=()=>{const next=!savedOnly;clear();savedOnly=next;showDirectory()};
$('#browse').onclick=e=>{e.preventDefault();clear();showDirectory()};
$('#mobile').onclick=e=>{const open=$('nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',open)};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!e.target.closest('#search'))hide();
 if(!e.target.closest('nav,#mobile')){$('nav').classList.remove('open');$('#mobile').setAttribute('aria-expanded','false')}
 if(!b)return;
 if(b.dataset.id)openRecord(byId(b.dataset.id));
 if(b.hasAttribute('data-clear')){clear();showDirectory()}
 if(b.closest('.quick'))search(b.textContent);
 if(b.dataset.save){
  const id=b.dataset.save; saved.has(id)?saved.delete(id):saved.add(id);
  try{localStorage.setItem('TowScout.saved',JSON.stringify([...saved]))}catch{}
  render();if(dialog.open)b.setAttribute('aria-pressed',saved.has(id));else document.querySelector('[data-save="'+id+'"]')?.focus({preventScroll:true});
 }
 if(b.hasAttribute('data-close'))dialog.close()
});
const closeBtn='<button data-close aria-label="Close" class="close">'+icon('close')+'</button>';
function show(html){hide();q.blur();panel.innerHTML=html;dialog.showModal();dialog.scrollTop=0;panel.querySelector('.close').focus({preventScroll:true})}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{request?.abort();panel.innerHTML=''};
function info(title,body){show('<div class="act"><strong class="meta">TowScout</strong>'+closeBtn+'</div><h2 id="modalTitle">'+title+'</h2>'+body+'<button class="primary" data-close>Got it</button>')}
$('#how').onclick=()=>info('How it works','<div class="steps">'+[
 ['pin','Start where you parked','Search the city, county or state where the vehicle went missing. You can also search by provider name.'],
 ['search','Choose the right source','Check the coverage notes. Use the linked lookup for your plate or VIN, or search Chicago and Norfolk records here. Some services only offer guidance or phone support.'],
 ['phone','Call before traveling','Verify current custody, pickup address, release requirements and fees. A missing result does not rule out a tow.']
].map(([i,t,p])=>'<div><span class="symbol">'+icon(i)+'</span><div><h3>'+t+'</h3><p>'+p+'</p></div></div>').join('')+'</div>');
$('#privacy').onclick=()=>info('Privacy & sources','<p>TowScout is an independent directory of government and provider resources. Listings reflect information reviewed through December 15, 2026. Coverage and access can change.</p><p>Location searches stay in this page. Saved sources are kept in this browser if storage is available. We do not store plates or VINs.</p><p>Direct record searches send the identifier to the selected city’s public data service. External sites have their own privacy and use terms.</p><p>Public lookup means a search or dataset is listed, not that every vehicle is reported. Pending and unverified services should not be relied on to rule out a tow.</p>');
function openRecord(r){
 const button= r.status==='Sign-in'?'Open DMV Online':r.status==='Notices'?'Open notice search':r.status==='Unverified'?'Try linked service':r.status==='Access limited'?'Try linked service':r.api?'Open city dataset':'Open vehicle lookup';
 const contact=r.contacts.map(([label,p,address])=>`<div class="contact"><div>${esc(label)}${address?'<small>'+esc(address)+'</small>':''}</div>${p?'<a href="'+(p.includes('@')?'mailto:'+esc(p):'tel:+1'+p.replace(/\D/g,''))+'">'+icon(p.includes('@')?'mail':'phone')+esc(p)+'</a>':''}</div>`).join('');
 const links=[...(r.id==='us-ga-sandy-springs-atow-pending'?[['A-Tow login · restricted',r.url]]:[]),...(r.agency!==r.url?[[r.agency.includes('cga.ct.gov/')?'Connecticut Public Act 26-24':r.label==='Expanded city database'?'City legislation':r.group==='Provider'?'Provider information':'Agency guidance',r.agency]]:[]),...r.links];
 show(`<div class="act ${r.group}">${meta(r)}${bookmark(r)}${closeBtn}</div><h2 id="modalTitle">${esc(r.name)}, ${r.state}</h2>${status(r)}<h3>${esc(r.label)}</h3><p>${esc(r.scope)} ${esc(r.note)}</p>
 ${r.url?'<div class="facts"><b>'+esc(r.provider)+'</b><span>'+esc(r.inputs)+'</span></div>':''}
 ${r.api?directForm(r):''}
 ${r.url&&r.id!=='us-ga-sandy-springs-atow-pending'?external(r.url,button,'primary'):''}
 ${contact?'<h3>Contact before pickup</h3>'+contact+'<p>Call to confirm custody, the pickup address and fees.</p>':''}
 ${links.length?'<div class="links">'+links.map(([t,u])=>external(u,t)).join('')+'</div>':''}`);
 if(r.api)$('#record').onsubmit=e=>queryCity(e,r)
}
function directForm(r){
 return `<div class="direct"><h3>Search city records</h3><p>Send an exact match request to ${r.name}’s public dataset.</p><form id="record">${r.state==='VA'?'<select name="field" aria-label="Identifier"><option value="license_plate">Plate</option><option value="vin_number">VIN</option></select>':''}<input name="value" aria-label="Vehicle identifier" placeholder="${r.state==='VA'?'Plate or VIN':'Plate number'}" required autocomplete="off" minlength="1" maxlength="20" pattern="[a-zA-Z0-9 \\-]+" title="Use letters, numbers, spaces or hyphens"><button class="primary">Search</button></form><small>Recent tows can be missing. Records do not prove current custody.</small><div class="results" aria-live="polite"></div></div>`
}
async function queryCity(e,r){
 e.preventDefault();const form=e.target,params=new FormData(form),field=params.get('field')||'plate',value=params.get('value').trim().toUpperCase(),result=$('.results');
 if(!/^[A-Z0-9 -]{1,20}$/.test(value)||!['plate','license_plate','vin_number'].includes(field)){result.textContent='Enter a valid plate or VIN.';return}
 const chicago=r.state==='IL',date=chicago?'tow_date':'gate_arrived_date',url=new URL(r.api);
 url.searchParams.set('$where',"upper("+field+")='"+value+"'");
 url.searchParams.set('$order',date+' DESC');url.searchParams.set('$limit','10');
 url.searchParams.set('$select',chicago?'tow_date,make,model,color,state,towed_to_address,tow_facility_phone,inventory_number':'gate_arrived_date,vehicle_year,vehicle_make,vehicle_model,vehicle_color,storage_lot,release_status,released_date,extended_hold');
 const controller=request=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 form.querySelector('button').disabled=true;result.textContent='Checking city records…';
 try{
  const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error();const rows=await response.json();if(!Array.isArray(rows)||rows.some(x=>!x||typeof x!=='object'||!Object.keys(x).length))throw Error();
  if(!rows.length){result.textContent='No exact match in this dataset. Check spelling and try the official source or call the agency. A tow is still possible.';return}
  result.innerHTML='<b>Latest matching records (up to 10)</b>'+rows.map(x=>{
   const desc=[x.vehicle_year,x.make||x.vehicle_make,x.model||x.vehicle_model,x.color||x.vehicle_color,x.state].filter(Boolean).join(' ');
   const list=chicago?[['Tow date',x.tow_date?.slice(0,10)],['Destination',x.towed_to_address],['Facility phone',x.tow_facility_phone],['Inventory',x.inventory_number]]:[['Arrival',x.gate_arrived_date?.slice(0,10)],['Storage lot',x.storage_lot?.trim()],['Reported status',x.release_status],['Released',x.released_date?.slice(0,10)],['Extended hold',x.extended_hold]];
   return '<section><b>'+esc(desc||'Vehicle record')+'</b>'+list.filter(([k,v])=>v!=null&&v!=='').map(([k,v])=>'<p>'+k+': '+esc(v)+'</p>').join('')+'</section>'
  }).join('')+'Confirm the vehicle and current custody with the facility before traveling.';
 }catch{result.textContent='City search unavailable. No records could be checked. Try the city dataset below or contact the agency.'}
 finally{clearTimeout(timer);form.querySelector('button').disabled=false}
}
fetch('sources.json').then(r=>r.json()).then(rows=>{
 const featured=['Saint Paul','Chicago','Seattle','Philadelphia','North Carolina','Rochester'];
 const rank=x=>featured.includes(x.name)?featured.indexOf(x.name):99;
 data=rows.sort((a,b)=>rank(a)-rank(b)||(a.name===b.name?Number(!!a.added)-Number(!!b.added):0)||a.name.localeCompare(b.name)||a.status.localeCompare(b.status));
 for(const key of saved)if(!byId(key))saved.delete(key);
 Object.entries(states).filter(([k])=>data.some(r=>r.state===k)).sort((a,b)=>a[1].localeCompare(b[1])).forEach(([k,n])=>$('#state').add(new Option(n,k)));
 render()
}).catch(()=>{$('#count').textContent='Directory unavailable. Please reload to try again.'});
