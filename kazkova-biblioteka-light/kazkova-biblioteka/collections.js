'use strict';
(()=>{
const $=id=>document.getElementById(id);
const grid=$('series-grid'),storygrid=$('story-grid'),legacygrid=$('legacy-grid'),query=$('search');
const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`]/g,"'").trim();
function safePath(s){return typeof s==='string'&&/^[a-zA-Z0-9_./-]+$/.test(s)&&!s.startsWith('/')&&!s.includes('//')&&!s.split('/').some(x=>x==='..'||x==='.')&&s.length<=200;}
function validate(rows){if(!Array.isArray(rows)||!rows.length||rows.length>250)throw Error('invalid collections');const ids=new Set(),urls=new Set();return rows.map(r=>{if(!r||typeof r.id!=='string'||!/^[a-z0-9_-]+$/.test(r.id)||ids.has(r.id)||urls.has(r.url)||typeof r.title!=='string'||!r.title.trim()||!safePath(r.url)||!safePath(r.cover)||!['collection','story','morphology'].includes(r.kind||'collection'))throw Error('invalid entry');ids.add(r.id);urls.add(r.url);return {...r,kind:r.kind||'collection'};});}
function node(tag,txt,cls){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function card(r){
 const a=node('article',null,r.kind==='morphology'?'extra-morphology':'series-card');
 if(r.id==='marichka')a.classList.add('series-marichka');
 a.dataset.search=[r.title,r.audience,r.details,r.description,r.keywords].join(' ');
 const cover=node('a',null,'series-cover');cover.href=r.url;
 const img=node('img');img.src=r.cover;img.alt=r.alt||'Ілюстрація до «'+r.title+'»';img.loading='lazy';cover.append(img);
 let meta=[r.audience,r.details].filter(Boolean).join(' · ');
 if(r.kind==='morphology'){
  a.append(cover,node('h2',r.title));if(r.description)a.append(node('p',r.description));if(meta)a.append(node('p',meta));
  let link=node('a','Читати книжку','read');link.href=r.url;a.append(link);
 }else{
  const body=node('div',null,'series-info');if(meta)body.append(node('span',meta,'series-meta'));if(r.id!=='marichka')body.append(node('h3',r.title));if(r.description)body.append(node('p',r.description));
  let link=node('a',r.kind==='story'?'Читати казку →':'Читати серію →','read');link.href=r.url;body.append(link);a.append(cover,body);
 }return a;
}
function matches(text,q){return q.split(/\s+/).every(word=>norm(text).includes(word));}
function filter(){
 const q=norm(query.value),legacy=[...legacygrid.querySelectorAll('article')],rows=[...grid.querySelectorAll('.series-card')],stories=[...storygrid.querySelectorAll('.series-card')];
 function count(items){let n=0;for(const x of items){x.hidden=!matches(x.dataset.search||x.textContent,q);if(!x.hidden)n++;}return n}
 const a=count(legacy),b=count(rows),c=count(stories);
 $('morphology').hidden=!!q&&a===0;$('collections').hidden=!!q&&b===0;$('stories').hidden=!stories.length||!!q&&c===0;$('stories-nav').hidden=!stories.length;
 $('empty').hidden=a+b+c!==0;$('search-status').hidden=!q;$('search-status').textContent=q?'Знайдено: '+(a+c)+' книжок і казок, '+b+' серій':'';
}
$('searchbar').hidden=false;query.addEventListener('input',filter);$('clear').onclick=()=>{query.value='';filter();query.focus()};
fetch('collections.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('unavailable');return r.json()}).then(validate).then(rows=>{
 const collectionRows=rows.filter(r=>r.kind==='collection');
 // Preserve the static known collection if a future malformed/incomplete manifest omits it.
 if(!collectionRows.some(r=>r.id==='marichka'))throw Error('missing previous collection');
 const existingURLs=new Set([...legacygrid.querySelectorAll('article a.read')].map(a=>a.getAttribute('href')));
 grid.replaceChildren(...collectionRows.map(card));storygrid.replaceChildren(...rows.filter(r=>r.kind==='story').map(card));
 for(const r of rows.filter(r=>r.kind==='morphology'&&!existingURLs.has(r.url)))legacygrid.append(card(r));
 filter();
}).catch(()=>{filter()});
})();
