'use strict';
const CATS={worksheets:['Робочі аркуші','📄','Індивідуальна та самостійна робота','#69cfcb'],cards:['Дидактичні картки','🗂️','Парна, групова й різнорівнева робота','#8cb7ec'],visuals:['Навчальна наочність','🎨','Плакати, схеми, таблиці, інфографіка','#f1ca73'],memos:['Мовні пам’ятки','📌','Правила, алгоритми й підказки','#cb9de6'],games:['Дидактичні ігри','🎲','Лото, доміно, бінго та ігри для друку','#efab84'],lessons:['Розробки уроків','📚','Конспекти, презентації й методичні матеріали','#9dd5a0']};
const SUB=['Плакат','Схема','Таблиця','Інфографіка','Інтелект-карта'];
const validID=id=>/^[a-zA-Z0-9_-]{1,100}$/.test(String(id));
const ext=name=>(String(name).match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()||'';
const allowed=['pdf','doc','docx','ppt','pptx','xlsx','xls','zip','png','webp','jpg','jpeg','txt'];
const typeOf=s=>['png','webp','jpg','jpeg'].includes(ext(s))?'image':ext(s)==='pdf'?'pdf':'file';
function external(s){let u=new URL(s);if(u.protocol!=='https:'||u.username||u.password)throw Error('Потрібне безпечне посилання https://.');return u.href}
function safePath(s){if(typeof s!=='string'||! /^(materials|worksheets|starter|uploads)\/[a-zA-Z0-9_./-]+$/.test(s)||s.split('/').includes('..')||s.includes('//'))throw Error('Некоректний шлях до матеріалу.');return s}
const GAME_URL='https://muklara8-maker.github.io/movosvit/mandrivka-krainoiu-sliv/';
const FORMATS=['auto','image','pdf','document','presentation','spreadsheet','archive','web','other'];
const IMG=['png','jpg','jpeg','webp'];
function coverPath(s){return /^https:/i.test(s)?external(s):safePath(s)}
function fileFormat(filename){const e=ext(filename);return IMG.includes(e)?'image':e==='pdf'?'pdf':['doc','docx','txt'].includes(e)?'document':['ppt','pptx'].includes(e)?'presentation':['xls','xlsx'].includes(e)?'spreadsheet':e==='zip'?'archive':'other'}
function validate(x){if(!x||!validID(x.id)||!CATS[x.kind]||![5,6,7,8,9].includes(Number(x.grade))||typeof x.title!=='string'||!x.title.trim()||x.title.length>150||typeof x.topic!=='string'||!x.topic.trim()||x.topic.length>100)throw Error('Некоректні дані матеріалу.');
 const types=['image','pdf','file','html','collection','link'];if(!types.includes(x.type))throw Error('Невідомий формат матеріалу.');
 let url=x.type==='link'?external(x.url):safePath(x.url);
 if(x.type==='html'&&!url.startsWith('starter/'))throw Error('Некоректний шлях HTML.');
 return {id:String(x.id),kind:x.kind,grade:Number(x.grade),title:x.title.trim(),topic:x.topic.trim(),description:String(x.description||'').slice(0,450),subtype:x.kind==='visuals'&&SUB.includes(x.subtype)?x.subtype:'',type:x.type,url,preview:x.preview?coverPath(x.preview):(url===GAME_URL&&!x.coverDisabled?'uploads/mandrivka-cover.png':''),...(x.coverDisabled?{coverDisabled:true}:{}),...(x.format&&x.format!=='auto'&&FORMATS.includes(x.format)?{format:x.format}:{}),...(x.pdf?{pdf:safePath(x.pdf)}:{}),...(x.keyPdf?{keyPdf:safePath(x.keyPdf)}:{})};
}
function validateList(list){if(!Array.isArray(list)||list.length>3000)throw Error('Некоректний каталог.');const out=list.map(validate);if(new Set(out.map(x=>x.id)).size!==out.length)throw Error('Повторний ідентифікатор.');return out}
const norm=s=>String(s).normalize('NFC').toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`]/g,"'");
function filterRows(rows,kind,grade,query,sub){return rows.filter(x=>(!kind||x.kind===kind)&&(!grade||x.grade===Number(grade))&&(!sub||x.subtype===sub)&&norm(query).trim().split(/\s+/).every(t=>norm(x.title+' '+x.topic+' '+x.description).includes(t)))}
function fromLocal(x){
 if(!validID(x.id))throw Error('Некоректний ідентифікатор.');
 if(x.deleted)return {id:x.id,deleted:true,local:true,source:x};
 if(x.row){const row=validate(x.row);if(row.id!==x.id)throw Error('Невідповідний ідентифікатор чернетки.');return {...row,local:true,source:x}}
 const kind=CATS[x.kind]?x.kind:'worksheets',id=String(x.id),filename=x.filename||'material.pdf',format=ext(filename);
 const base={id,kind,grade:x.grade,title:x.title,topic:x.topic||'Власні матеріали',description:x.description,subtype:x.subtype};
 if(x.link)return {...validate({...base,type:'link',url:x.link}),local:true,source:x};
 if(!x.file||!allowed.includes(format))return {...validate({...base,type:'file',url:'uploads/'+id+'.bin'}),local:true,source:x,unsupported:true};
 return {...validate({...base,type:typeOf(filename),url:'uploads/'+id+'.'+format}),local:true,source:x};
}
function equalRows(a,b){return (!a&&!b)||(!!a&&!!b&&JSON.stringify(validate(a))===JSON.stringify(validate(b)))}
function planRows(publicRows,locals){
 const original=new Map(publicRows.map(x=>[x.id,x])),m=new Map(original),pending=[],conflicts=[];
 for(const x of locals){const pub=original.get(x.id),src=x.source;if(src.archived)continue;
   if(x.deleted){if(!pub)continue;if(!equalRows(pub,src.base)){conflicts.push(x);continue}m.delete(x.id);pending.push(x);continue}
   if(pub&&equalRows(pub,x))continue;
   // A legacy local record with the same ID as a public record must never silently overwrite it.
   if((src.row&&!equalRows(pub,src.base))||(!src.row&&pub)){conflicts.push(x);continue}
   m.set(x.id,x);pending.push(x);
 }
 return {rows:[...m.values()],pending,conflicts}
}
function mergeRows(publicRows,locals){return planRows(publicRows,locals).rows}
async function exportEntries(publicRows,locals){
 const plan=planRows(publicRows,locals);
 if(plan.conflicts.length)throw Error('Є конфлікти з опублікованим каталогом. Переглянь їх перед публікацією.');
 if(plan.pending.some(x=>x.unsupported))throw Error('Є старі файли з непідтримуваним форматом. Збережи їх окремо.');
 let size=0,entries=[['movna-skarbnytsia/materials.json',JSON.stringify(plan.rows.map(validate),null,2)+'\n']];
 for(const x of plan.pending){if(x.deleted)continue;for(const [file,path] of [[x.source.file,x.url],[x.source.coverFile,x.preview]])if(file){
   if(!path.startsWith('uploads/'))throw Error('Некоректний шлях нового файлу.');
   size+=file.size;if(size>80*1024*1024)throw Error('Архів понад 80 МБ. Опублікуй матеріали невеликими пакетами.');
   entries.push(['movna-skarbnytsia/'+safePath(path),new Uint8Array(await file.arrayBuffer())]);
 }}
 if(new Set(entries.map(x=>x[0])).size!==entries.length)throw Error('Повторний шлях файлу. Виправ чернетки.');
 return entries;
}
const enc=new TextEncoder();
function crc32(a){let c=~0;for(let b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (~c)>>>0}
function zipStore(entries){let chunks=[],central=[],offset=0,cs=0;for(const [name,content] of entries){const n=enc.encode(name),b=content instanceof Uint8Array?content:enc.encode(content),crc=crc32(b);let h=new Uint8Array(30+n.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);h.set(n,30);chunks.push(h,b);let d=new Uint8Array(46+n.length),w=new DataView(d.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint32(16,crc,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);d.set(n,46);central.push(d);offset+=h.length+b.length;cs+=d.length}let end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,cs,true);v.setUint32(16,offset,true);return new Blob([...chunks,...central,end],{type:'application/zip'})}
if(typeof module!=='undefined'&&module.exports)module.exports={validate,validateList,filterRows,fromLocal,mergeRows,planRows,exportEntries,equalRows,zipStore,crc32,CATS,fileFormat,coverPath};
else (async()=>{
const $=id=>document.getElementById(id);const seed=validateList(JSON.parse($('seed').textContent));let published=seed,remoteOK=false,local=[],db=null,loaded=false,editing=null,invalidLocal=0,formObjectUrls=[],objectUrls=[],previewURL=null,kind='',grade='',query='',sub='';const status=s=>$('message').textContent=s;const params=new URLSearchParams(location.search);if(CATS[params.get('kind')])kind=params.get('kind');if(!kind){const legacy={'Аркуші':'worksheets','Картки':'cards','Плакати':'visuals','Ігри':'games','Плани уроків':'lessons'};kind=legacy[params.get('folder')]||''}if(['5','6','7','8','9'].includes(params.get('grade')))grade=params.get('grade');
const element=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};const btn=(txt,fn)=>{let b=element('button',txt);b.type='button';b.onclick=fn;return b};
const link=(txt,url,dl=false)=>{let a=element('a',txt,'button');a.href=url;if(dl)a.download=typeof dl==='string'?dl:'';else{a.target='_blank';a.rel='noopener noreferrer'}return a};
function displayURL(x){if(x.local&&x.source.file){let u=URL.createObjectURL(x.source.file);objectUrls.push(u);return u}return x.url}
function rows(){return mergeRows(published,local)}
function displayCover(x,url){if(x.local&&x.source.coverFile){let u=URL.createObjectURL(x.source.coverFile);objectUrls.push(u);return u}return x.preview||(x.type==='image'?url:'')}
function pubRow(id){return published.find(x=>x.id===id)||null}
function drawIssues(){const box=$('draftIssues');box.replaceChildren();const plan=planRows(published,local);
 for(const x of plan.conflicts){const e=element('div',null,'mv-issue');e.append(element('p','Потрібно узгодити чернетку: '+(x.title||x.source.base?.title||x.id)+'. Опублікований запис не замінено.'));const a=element('div',null,'actions');if(!x.deleted)a.append(btn('Переглянути й узгодити',()=>edit(x)));a.append(btn('Зберегти опублікований запис',()=>discard(x)));e.append(a);box.append(e)}
 for(const x of plan.pending.filter(x=>x.deleted)){const e=element('div',null,'mv-issue');e.append(element('p','Заплановано вилучення: '+(x.source.base?.title||x.id)),btn('Скасувати вилучення',()=>discard(x)));box.append(e)}
}
function draw(){for(let u of objectUrls)URL.revokeObjectURL(u);objectUrls=[];const all=rows();$('categories').replaceChildren();Object.entries(CATS).forEach(([id,c])=>{let b=btn('',()=>{kind=id;sub='';draw();$('catalogue').scrollIntoView({block:'start',behavior:'smooth'})});b.className='category';b.style.setProperty('--accent',c[3]);b.setAttribute('aria-pressed',String(id===kind));b.append(element('span',c[1],'symbol'),element('strong',c[0]),element('span',c[2]),element('small',all.filter(x=>x.kind===id&&(!grade||x.grade===Number(grade))).length+' матеріалів / добірок'));$('categories').append(b)});
 $('grades').replaceChildren();['','5','6','7','8','9'].forEach(g=>{let b=btn(g?g+' клас':'Усі класи',()=>{grade=g;draw()});b.setAttribute('aria-pressed',String(g===grade));$('grades').append(b)});
 $('sectionTitle').textContent=kind?CATS[kind][0]:'Усі матеріали';$('subtypeLabel').hidden=kind!=='visuals';$('subtype').value=sub;let list=filterRows(all,kind,grade,query,kind==='visuals'?sub:'');$('count').textContent='Знайдено '+list.length+' із '+all.length+' матеріалів і добірок';$('list').replaceChildren();
 if(!list.length)$('list').append(element('p','У цій рубриці за вибраним фільтром поки немає матеріалів.','empty'));
 for(const x of list){const a=element('article',null,'resource'),t=element('div',null,'thumb'),body=element('div',null,'resource-body'),actions=element('div',null,'actions');let url=displayURL(x),im=displayCover(x,url);
 if(im){const img=element('img');img.src=im;img.alt=x.title;img.loading='lazy';img.onerror=()=>{t.replaceChildren(element('span',CATS[x.kind][1]));t.classList.add('placeholder')};t.append(img)}else{t.classList.add('placeholder');t.textContent=CATS[x.kind][1]}
 body.append(element('div',x.grade+' клас · '+x.topic+(x.subtype?' · '+x.subtype:'')+(x.local?(pubRow(x.id)?' · Зміни не опубліковано':' · Чернетка'):''),'tag'),element('h3',x.title),element('p',x.description));
 if(x.type==='image'||x.type==='pdf'){actions.append(btn('Переглянути',()=>preview(x)),link('Завантажити',url,x.source?.filename||x.url.split('/').pop()))}
 else if(x.type==='collection')actions.append(link('Відкрити добірку',url));
 else if(x.type==='html')actions.append(link('Перегляд і друк',url),x.pdf?link('Завантажити PDF',x.pdf,true):link('Завантажити HTML',url,true));
 else if(x.type==='link')actions.append(link('Відкрити матеріал ↗',url));
 else actions.append(link('Завантажити файл',url,x.source?.filename||x.url.split('/').pop()));
 if($('editor').open&&db){actions.append(btn('Редагувати',()=>edit(x)),btn('Видалити',()=>remove(x)));if(x.local&&pubRow(x.id))actions.append(btn('Скасувати зміни',()=>discard(x)))}
 body.append(actions);a.append(t,body);$('list').append(a)}
 drawIssues();try{const p=new URLSearchParams();if(kind)p.set('kind',kind);if(grade)p.set('grade',grade);history.replaceState(null,'',location.pathname+(p.size?'?'+p:''))}catch{}
}
function preview(x){if(previewURL)URL.revokeObjectURL(previewURL);let url=x.url;if(x.local&&x.source.file){previewURL=URL.createObjectURL(x.source.file);url=previewURL}$('previewTitle').textContent=x.title;$('previewImage').hidden=x.type!=='image';$('previewPdf').hidden=x.type!=='pdf';$('previewImage').src=x.type==='image'?url:'';$('previewPdf').src=x.type==='pdf'?url:'about:blank';$('previewDownload').href=url;$('previewDownload').download=x.source?.filename||x.url.split('/').pop();$('print').hidden=x.type!=='image';$('preview').showModal()}
$('preview').addEventListener('close',()=>{if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;$('previewImage').removeAttribute('src');$('previewPdf').src='about:blank'});$('close').onclick=()=>$('preview').close();$('print').onclick=()=>{document.body.classList.add('print-image');window.print();document.body.classList.remove('print-image')};
$('all').onclick=()=>{kind='';sub='';draw()};$('clear').onclick=()=>{kind=grade=query=sub='';$('search').value='';draw()};$('search').oninput=e=>{query=e.target.value;draw()};$('subtype').onchange=e=>{sub=e.target.value;draw()};$('editor').ontoggle=draw;$('add').onclick=()=>{$('editor').open=true;$('editor').scrollIntoView({behavior:'smooth'});$('title').focus()};
$('kind').replaceChildren(...Object.entries(CATS).map(([k,c])=>new Option(c[0],k)));$('kind').onchange=()=>{$('editSubtype').hidden=$('kind').value!=='visuals'};
function clearFormPreview(){for(const u of formObjectUrls)URL.revokeObjectURL(u);formObjectUrls=[];$('draftCard').replaceChildren();$('draftPreview').hidden=true}
function reset(){editing=null;$('form').reset();$('kind').value=kind||'worksheets';$('grade').value=grade||'5';$('kind').onchange();$('cancel').hidden=true;$('fileHint').textContent='Вибери файл або встав посилання; один матеріал — один запис.';$('coverHint').textContent='PNG, JPG, WEBP. Для зовнішнього URL потрібен публічний доступ.';clearFormPreview()}
$('cancel').onclick=reset;
function edit(x){clearFormPreview();editing=x;$('editor').open=true;$('kind').value=x.kind;$('kind').onchange();$('grade').value=x.grade;$('formSubtype').value=x.subtype||SUB[0];$('title').value=x.title;$('topic').value=x.topic;$('desc').value=x.description;$('format').value=x.format||'auto';$('url').value=x.type==='link'?x.url:'';$('file').value='';$('coverFile').value='';$('coverUrl').value='';$('clearCover').checked=false;$('cancel').hidden=false;$('fileHint').textContent='Поточний матеріал: '+(x.source?.filename||x.url)+'. Залиш без нового файлу або посилання, щоб зберегти поточний.';$('coverHint').textContent=x.preview?'Поточна обкладинка збережеться, якщо не вибрати нову.':'Обкладинка ще не додана.';$('editor').scrollIntoView({behavior:'smooth'})}
function buildDraft(){
 const old=editing,src=old?.local?old.source:null,id=old?.id||('local-'+crypto.randomUUID()),base=pubRow(id);
 let file=$('file').files[0],u=$('url').value.trim(),coverFile=$('coverFile').files[0],coverUrl=$('coverUrl').value.trim();
 if(file&&u&&!(old?.type==='link'&&u===old.url))throw Error('Вибери файл або посилання, не обидва.');
 if(coverFile&&coverUrl)throw Error('Вибери один спосіб додавання обкладинки.');
 if($('clearCover').checked&&(coverFile||coverUrl))throw Error('Зніми позначку вилучення обкладинки перед додаванням нової.');
 let url,type,filename='',preview=old?.preview||'',materialChanged=false,coverDisabled=!!old?.coverDisabled;
 if(file){filename=file.name;if(file.size>24*1024*1024||!allowed.includes(ext(filename)))throw Error('Файл завеликий або не підтримується (до 24 МБ).');url='uploads/'+id+'-'+crypto.randomUUID()+'.'+ext(filename);type=typeOf(filename);materialChanged=true}
 else if(u){url=external(u);type='link';materialChanged=!old||url!==old.url}
 else if(old){url=old.url;type=old.type;file=src?.file||null;filename=src?.filename||''}
 else throw Error('Додай файл або посилання.');
 if(coverFile){coverDisabled=false;if(coverFile.size>8*1024*1024||!IMG.includes(ext(coverFile.name)))throw Error('Обкладинка має бути PNG, JPG або WEBP до 8 МБ.');preview='uploads/cover-'+id+'-'+crypto.randomUUID()+'.'+ext(coverFile.name)}
 else if(coverUrl){coverDisabled=false;preview=external(coverUrl)}
 else if($('clearCover').checked){preview='';coverDisabled=true;}
 else coverFile=src?.coverFile||null;
 const format=$('format').value;
 if(format!=='auto'&&type!=='link'&&type!=='collection'&&type!=='html'&&format!==fileFormat(filename||url))throw Error('Вибраний тип не відповідає файлу.');
 if(format==='web'&&type!=='link'&&type!=='html'&&type!=='collection')throw Error('Для вебсторінки введи HTTPS-посилання.');
 const row=validate({id,kind:$('kind').value,grade:$('grade').value,title:$('title').value.trim(),topic:$('topic').value.trim(),description:$('desc').value.trim(),subtype:$('formSubtype').value,type,url,preview,format,coverDisabled,...(!materialChanged&&old?.pdf?{pdf:old.pdf}:{}),...(!materialChanged&&old?.keyPdf?{keyPdf:old.keyPdf}:{})});
 return {id,row,base,file:file||null,filename,coverFile:coverFile||null}
}
$('previewDraft').onclick=()=>{try{const item=buildDraft();clearFormPreview();const x=item.row,a=element('article',null,'resource'),thumb=element('div',null,'thumb'),body=element('div',null,'resource-body');let im=x.preview||(x.type==='image'?x.url:'');if(item.coverFile){im=URL.createObjectURL(item.coverFile);formObjectUrls.push(im)}else if(!x.preview&&x.type==='image'&&item.file){im=URL.createObjectURL(item.file);formObjectUrls.push(im)}if(im){const img=element('img');img.src=im;img.alt=x.title;img.onerror=()=>{thumb.replaceChildren(element('span','Не вдалося відкрити обкладинку'));thumb.classList.add('placeholder')};thumb.append(img)}else{thumb.classList.add('placeholder');thumb.textContent=CATS[x.kind][1]}body.append(element('div',x.grade+' клас · '+x.topic,'tag'),element('h3',x.title),element('p',x.description));a.append(thumb,body);$('draftCard').append(a);$('draftPreview').hidden=false;status('Попередній перегляд. Натисни «Зберегти матеріал», щоб зберегти зміни.')}catch(e){status(e.message)}};
function request(mode,fn){return new Promise((resolve,reject)=>{if(!db)return reject(Error('Сховище недоступне.'));const tx=db.transaction('materials',mode),req=fn(tx.objectStore('materials'));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||Error('Помилка сховища'));tx.onabort=()=>reject(tx.error||Error('Операцію скасовано'))})}
async function read(){const list=await request('readonly',s=>s.getAll());local=[];invalidLocal=0;const archived=[];for(const x of list){try{const item=fromLocal(x),pub=pubRow(item.id);if(remoteOK&&!x.archived&&((item.deleted&&!pub)||(!item.deleted&&pub&&equalRows(pub,item)))){x.archived=true;archived.push(x)}local.push({...item,source:x})}catch(e){invalidLocal++;console.warn('Старий запис не вдалося показати',e)}}for(const x of archived)await request('readwrite',st=>st.put(x));draw()}
async function discard(x){if(!confirm('Скасувати локальні зміни цього запису?'))return;try{await request('readwrite',st=>st.delete(x.id));reset();await read();status('Локальні зміни скасовано.')}catch(e){status(e.message)}}
async function remove(x){const pub=pubRow(x.id);if(!confirm(pub?'Запланувати вилучення «'+x.title+'» з каталогу? Фізичні файли не буде видалено. Зміна набуде чинності після публікації.':'Видалити неопублікований матеріал «'+x.title+'»?'))return;try{await request('readwrite',st=>pub?st.put({id:x.id,deleted:true,base:pub}):st.delete(x.id));reset();await read();status(pub?'Вилучення заплановано; його можна скасувати до публікації.':'Чернетку вилучено.')}catch(e){status(e.message)}}
$('form').onsubmit=async e=>{e.preventDefault();if(!db)return;try{let item=buildDraft();await request('readwrite',st=>st.put(item));reset();await read();status('Матеріал збережено. Для публікації завантаж архів оновлення.')}catch(e){status('Не збережено: '+e.message)}};
function download(blob,name){let url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function fetchPublished(){const r=await fetch('./materials.json',{cache:'no-store'});if(!r.ok)throw Error('Не вдалося прочитати актуальний каталог. Експорт зупинено.');return validateList(await r.json())}
$('export').onclick=async()=>{if(!loaded||!remoteOK)return;$('export').disabled=true;try{status('Перевіряю найсвіжіший каталог…');published=await fetchPublished();await read();if(invalidLocal)throw Error('Деякі старі записи потребують перевірки. Спершу збережи резервну копію.');const plan=planRows(published,local);const entries=await exportEntries(published,local);download(zipStore(entries),'movosvit-skarbnytsia-materials.zip');status('Архів підготовлено: '+plan.rows.length+' записів, '+plan.pending.length+' змін. Розпакуй і завантаж папку movna-skarbnytsia у GitHub.')}catch(e){status(e.message)}finally{$('export').disabled=!remoteOK}};
function fileToData(f){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)})}
$('backup').onclick=async()=>{try{let out=[];const raw=await request('readonly',st=>st.getAll());for(const x of raw){let {file,coverFile,...rest}=x;out.push({...rest,fileData:file?await fileToData(file):null,coverData:coverFile?await fileToData(coverFile):null})}download(new Blob([JSON.stringify({version:2,published,local:out})],{type:'application/json'}),'movosvit-skarbnytsia-backup.json');status('Копію каталогу й локальних файлів завантажено.')}catch(e){status('Не вдалося створити копію: '+e.message)}};
async function restoreBlob(data,max){if(!data)return null;if(typeof data!=='string'||!data.startsWith('data:'))throw Error('Неправильний формат файлу.');const blob=await (await fetch(data)).blob();if(blob.size>max)throw Error('Файл у копії завеликий.');return blob}
$('import').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>160*1024*1024)throw Error('Копія завелика.');let data=JSON.parse(await f.text()),items=Array.isArray(data)?data:data.local;if(!Array.isArray(items)||items.length>1000)throw Error('Некоректна копія.');let ready=[];for(const x of items){let {fileData,coverData,...rest}=x;rest.file=await restoreBlob(fileData,30*1024*1024);rest.coverFile=await restoreBlob(coverData,8*1024*1024);fromLocal(rest);ready.push(rest)}if(!confirm('Відновити '+ready.length+' локальних записів? Наявні чернетки з однаковими ID буде замінено. Опублікований каталог не зміниться.'))return;await new Promise((res,rej)=>{let tx=db.transaction('materials','readwrite');for(let x of ready)tx.objectStore('materials').put(x);tx.oncomplete=res;tx.onerror=rej;tx.onabort=rej});await read();status('Локальні записи відновлено.')}catch(err){status('Не відновлено: '+err.message)}};
draw();reset();
try{published=await fetchPublished();remoteOK=true}catch{published=seed}loaded=true;
$('status').textContent=remoteOK?'Каталог завантажено. Опубліковані записи актуальні; чернетки та зміни зберігаються в цьому браузері.':'Резервний каталог. Не вдалося прочитати materials.json — публікацію тимчасово вимкнено.';
try{const req=indexedDB.open('movosvit-teacher-library-2027',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('materials'))req.result.createObjectStore('materials',{keyPath:'id'})};req.onsuccess=async()=>{db=req.result;try{await read();$('save').disabled=false;$('backup').disabled=false;$('import').disabled=false;$('export').disabled=!remoteOK}catch(e){status(e.message)}};req.onerror=()=>status('Локальне сховище недоступне.')}catch{status('Локальне сховище недоступне.')}draw()
})();
