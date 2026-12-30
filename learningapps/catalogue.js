'use strict';
// Catalog is public on GitHub Pages; editing never transmits data or needs credentials.
const aliases={p7emfyogn26:'56464092',p6zhvvzna26:'56465942',pgzazddda26:'56465705',p2meytaok26:'56466137',pbspda7jk26:'56466394',pnyaqztkc26:'56467513',p8gerenmn26:'56468613',pu9xmcxkj26:'56467809'};
const safeId=id=>{
  const value=String(id??'').trim().toLowerCase();
  if(!/^(?:[1-9]\d{0,14}|p[a-z0-9]{5,30})$/.test(value))throw Error('Некоректний код LearningApps.');
  return aliases[value]||value;
};
function parseLink(input){
 const raw=String(input??'').trim(); if(!raw)throw Error('Встав посилання на вправу LearningApps.');
 if(/^(?:[1-9]\d{0,14}|p[a-z0-9]{5,30})$/i.test(raw))return safeId(raw);
 let u;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{throw Error('Встав коректне посилання LearningApps.')}
 if(!['https:','http:'].includes(u.protocol)||!['learningapps.org','www.learningapps.org'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Дозволено лише посилання з learningapps.org.');
 let id;
 if(/^\/(?:watch|display)\/?$/i.test(u.pathname)) id=u.searchParams.get('app')||u.searchParams.get('v');
 else if(/^\/(?:view)?[1-9]\d{0,14}\/?$/i.test(u.pathname))id=u.pathname.replace(/^\/(?:view)?/i,'').replace(/\/$/,'');
 else if(/^\/p[a-z0-9]{5,30}\/?$/i.test(u.pathname))id=u.pathname.slice(1).replace(/\/$/,'');
 if(!id)throw Error('Це не пряме посилання на гру. Скопіюй посилання з відкритої вправи.');
 return safeId(id);
}
function gameUrl(id){id=safeId(id);return 'https://learningapps.org/watch?'+(/^\d+$/.test(id)?'app=':'v=')+encodeURIComponent(id)}
function cleanText(value,max,name,required=true){
 if(typeof value!=='string')throw Error('Поле «'+name+'» має бути текстом.');
 const s=value.trim().replace(/\s+/g,' ');if(required&&!s)throw Error('Заповни поле «'+name+'».');if(s.length>max)throw Error('Поле «'+name+'» задовге.');return s;
}
function sanitize(g){
 if(!g||typeof g!=='object'||Array.isArray(g))throw Error('Некоректний запис гри.');
 const grade=Number(g.grade);if(![5,6,7,8,9].includes(grade))throw Error('Вибери клас від 5 до 9.');
 return {id:safeId(g.id),grade,topic:cleanText(g.topic,100,'Тема'),title:cleanText(g.title,140,'Назва гри'),description:cleanText(g.description??'',400,'Опис',false)};
}
function validateList(raw){
 if(!Array.isArray(raw)||raw.length>1000)throw Error('Файл має містити список до 1000 ігор.');
 const list=raw.map(sanitize),ids=new Set();for(const g of list){if(ids.has(g.id))throw Error('У каталозі повторюється посилання '+g.id+'.');ids.add(g.id)}return list;
}
function upsert(list,g,old=null){
 g=sanitize(g);if(list.some(x=>x.id===g.id&&x.id!==old))throw Error('Ця гра вже є в каталозі.');
 if(old!==null&&!list.some(x=>x.id===old))throw Error('Гру не знайдено. Онови каталог.');
 return validateList(old===null?[...list,g]:list.map(x=>x.id===old?g:x));
}
const norm=s=>String(s).normalize('NFC').toLocaleLowerCase('uk-UA').replace(/[’ʼ‘`]/g,"'");
function filtered(list,grade,query){const terms=norm(query).trim().split(/\s+/).filter(Boolean);return list.filter(g=>(!grade||g.grade===grade)&&terms.every(t=>norm([g.title,g.topic,g.description,g.grade+' клас'].join(' ')).includes(t))).sort((a,b)=>a.grade-b.grade||a.title.localeCompare(b.title,'uk-UA'));}
function equalList(a,b){return JSON.stringify(a)===JSON.stringify(b)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Export pure functions for automated tests, no browser UI in Node.
if(typeof module!=='undefined'&&module.exports)module.exports={parseLink,gameUrl,sanitize,validateList,upsert,filtered,equalList,esc};
else (()=>{
 const $=id=>document.getElementById(id);
 const STORE='movosvit-learningapps-catalogue-draft-v2';
 const base=validateList(JSON.parse($('initialGames').textContent));let published=base, games=base, draft=null, editId=null, loaded=false, remoteOK=false, storageOK=true, grade=0,query='',opened=null;
 const localFile=location.protocol==='file:';
 const message=(s,bad=false)=>{$('editStatus').textContent=s;$('editStatus').dataset.bad=bad?'true':'false'};
 function setDraft(next){
   draft=validateList(next);games=draft;
   try{localStorage.setItem(STORE,JSON.stringify(draft));storageOK=true}catch{storageOK=false}
   draw();status();
 }
 function discard(){draft=null;games=published;try{localStorage.removeItem(STORE);storageOK=true}catch{storageOK=false}resetForm();close();draw();status()}
 function status(){
  $('catalogueStatus').textContent=!loaded?'Завантаження каталогу…':(draft?'Чернетка на цьому пристрої. Для учнів зміни з’являться після завантаження games.json у GitHub.':(remoteOK?'Опублікований каталог':'Резервний каталог: файл games.json не вдалося завантажити.'))+(!storageOK?' Браузер не зберігає чернетку — завантаж файл до закриття сторінки.':'');
  $('exportGames').disabled=!loaded||(!remoteOK&&!localFile);
  $('discardDraft').disabled=!draft;
  $('gameForm').querySelector('button[type="submit"]').disabled=!loaded;
  $('importFile').disabled=!loaded;
 }
 function draw(){
   $('filters').innerHTML=[0,5,6,7,8,9].map(n=>'<button type="button" aria-pressed="'+(n===grade)+'" data-grade="'+n+'">'+(n?n+' клас':'Усі класи')+'</button>').join('');
   const list=filtered(games,grade,query);
   $('count').textContent='Знайдено: '+list.length+' із '+games.length+' ігор';
   $('list').innerHTML=list.length?list.map(g=>'<article class="card"><span class="tag">'+g.grade+' клас · '+esc(g.topic)+'</span><h2>'+esc(g.title)+'</h2><p>'+esc(g.description||'')+'</p><button type="button" data-play="'+g.id+'">▶ Розпочати вправу</button><a class="external-card" href="'+gameUrl(g.id)+'" target="_blank" rel="noopener noreferrer">Відкрити в LearningApps ↗</a><div class="manage-actions" '+($('editor').open?'':'hidden')+'><button type="button" data-edit="'+g.id+'">Редагувати</button><button type="button" data-delete="'+g.id+'">Видалити</button></div></article>').join(''):'<p class="empty">Ігор за цим фільтром не знайдено. Зміни пошук або вибери «Усі класи».</p>';
 }
 function close(){opened=null;$('frame').removeAttribute('src');$('player').hidden=true;$('list').hidden=false;$('title').textContent='';}
 function showGame(g){opened=g.id;$('title').textContent=g.title;$('external').href=gameUrl(g.id);$('frame').title='Вправа: '+g.title;$('frame').src=gameUrl(g.id);$('list').hidden=true;$('player').hidden=false;$('player').scrollIntoView({block:'start',behavior:'smooth'});$('back').focus({preventScroll:true})}
 function resetForm(){editId=null;$('gameForm').reset();$('saveGame').textContent='Додати гру';$('cancelEdit').hidden=true}
 function edit(g){editId=g.id;$('editor').open=true;$('gameLink').value=gameUrl(g.id);$('gameGrade').value=String(g.grade);$('gameTopic').value=g.topic;$('gameTitle').value=g.title;$('gameDescription').value=g.description;$('saveGame').textContent='Зберегти зміни';$('cancelEdit').hidden=false;message('Редагування гри: '+g.title);$('editor').scrollIntoView({behavior:'smooth',block:'start'});$('gameTitle').focus({preventScroll:true});}
 $('filters').addEventListener('click',e=>{const b=e.target.closest('[data-grade]');if(!b)return;grade=Number(b.dataset.grade);close();draw()});
 $('appSearch').addEventListener('input',e=>{query=e.target.value.trim();close();draw()});
 $('clearSearch').addEventListener('click',()=>{grade=0;query='';$('appSearch').value='';close();draw()});
 $('list').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const g=games.find(x=>x.id===(b.dataset.play||b.dataset.edit||b.dataset.delete));if(!g)return;
   if(b.dataset.play)showGame(g);
   if(b.dataset.edit&&$('editor').open&&loaded)edit(g);
   if(b.dataset.delete&&$('editor').open&&loaded&&confirm('Видалити «'+g.title+'» з чернетки каталогу? Опублікований сайт поки не зміниться.')){if(editId===g.id)resetForm();setDraft(games.filter(x=>x.id!==g.id));message('Гру вилучено з чернетки.')}
 });
 $('back').addEventListener('click',()=>{let id=opened;close();$('list').scrollIntoView({behavior:'smooth',block:'start'});if(id)$('list').querySelector('[data-play="'+id+'"]')?.focus({preventScroll:true})});
 $('editor').addEventListener('toggle',draw);
 $('addGame').addEventListener('click',()=>{$('editor').open=true;$('editor').scrollIntoView({behavior:'smooth',block:'start'});$('gameLink').focus({preventScroll:true})});
 $('cancelEdit').addEventListener('click',()=>{resetForm();message('Редагування скасовано.')});
 $('previewLink').addEventListener('click',()=>{try{const u=gameUrl(parseLink($('gameLink').value));window.open(u,'_blank','noopener,noreferrer');message('Перевір вправу в новій вкладці.')}catch(e){message(e.message,true)}});
 $('gameForm').addEventListener('submit',e=>{
   e.preventDefault();if(!loaded)return;
   try{
    const g={id:parseLink($('gameLink').value),grade:Number($('gameGrade').value),topic:$('gameTopic').value,title:$('gameTitle').value,description:$('gameDescription').value};
    const next=upsert(games,g,editId);const wasEdit=editId!==null;setDraft(next);resetForm();
    grade=0;query='';$('appSearch').value='';close();draw();message(wasEdit?'Зміни збережено в чернетці.':'Гру додано до чернетки. Вона вже доступна на цьому пристрої.');
   }catch(e){message(e.message,true)}
 });
 $('exportGames').addEventListener('click',()=>{
   if($('exportGames').disabled)return;
   const blob=new Blob([JSON.stringify(games,null,2)+'\n'],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='games.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   message('Файл games.json завантажено. У GitHub заміни ним файл learningapps/games.json.');
 });
 $('importFile').addEventListener('change',async e=>{
   const f=e.target.files[0];e.target.value='';if(!f||!loaded)return;
   try{if(f.size>2_000_000)throw Error('Файл завеликий.');const list=validateList(JSON.parse(await f.text()));if(!confirm('Замінити поточну чернетку каталогом із файлу ('+list.length+' ігор)?'))return;resetForm();close();setDraft(list);message('Каталог завантажено в чернетку.')}catch(err){message('Імпорт не виконано: '+err.message,true)}
 });
 $('discardDraft').addEventListener('click',()=>{if(confirm('Відкинути локальні зміни та повернутися до опублікованого каталогу?')){discard();message('Відновлено опублікований каталог.')}});
 // No fallback is silently exported on a deployed website if the public file failed to load.
 async function init(){
   try{let r=await fetch('./games.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);published=validateList(await r.json());remoteOK=true}catch{published=base;remoteOK=false}
   try{const raw=localStorage.getItem(STORE);if(raw){const d=validateList(JSON.parse(raw));if(equalList(d,published)){localStorage.removeItem(STORE)}else draft=d}}catch{storageOK=false}
   games=draft||published;loaded=true;draw();status();
 }
 draw();status();init();
})();
