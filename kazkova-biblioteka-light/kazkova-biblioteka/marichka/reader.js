'use strict';
(() => {
const $=id=>document.getElementById(id), books=JSON.parse($('bookdata').textContent);
const params=new URLSearchParams(location.search);
const idx=books.findIndex(x=>x.id===params.get('book'));
const book=books[idx<0?0:idx];
const n=books.indexOf(book);
const dir='books/'+book.id+'/';
let cur=1,zoom=1,fit=false;
function clampPage(x){let num=Number(x);return Number.isInteger(num)?Math.min(book.pages,Math.max(1,num)):1}
function pageURL(p){return dir+String(p).padStart(2,'0')+'.webp'}
function bookURL(x){return 'reader.html?book='+encodeURIComponent(x.id)+'&page=1'}
const image=$('page'),stage=$('stage'),select=$('pages'),progress=$('progress');
$('title').textContent=book.title;document.title=book.title+' — МОВОСВІТ';
$('meta').textContent=(book.number?'Книга '+book.number+' · '+book.topic:'Пролог')+' · 10–12 років';
$('pdf').href=dir+'book.pdf';$('download').href=dir+'book.pdf';$('download').download=book.id+'.pdf';
for(let p=1;p<=book.pages;p++){const o=document.createElement('option');o.value=p;o.textContent='Сторінка '+p;select.append(o)}
function navLink(id,x){const a=$(id);if(!x){a.hidden=true;return}a.href=bookURL(x)}
navLink('prevbook',books[n-1]);navLink('nextbook',books[n+1]);
function layout(){const base=fit?stage.clientWidth:Math.min(stage.clientWidth,730);image.style.width=Math.round(base*zoom)+'px';image.style.maxWidth='none';$('zoom').textContent=Math.round(zoom*100)+'%';$('minus').disabled=zoom<=.5;$('plus').disabled=zoom>=2.5;}
function setPage(p,update=true){
 cur=clampPage(p);
 select.value=String(cur);$('prev').disabled=cur===1;$('next').disabled=cur===book.pages;
 image.hidden=false;$('load-error').hidden=true; image.alt=book.title+' — сторінка '+cur;image.src=pageURL(cur);
 progress.textContent=cur+' / '+book.pages;
 if(update){const url=new URL(location.href);url.searchParams.set('book',book.id);url.searchParams.set('page',String(cur));history.replaceState(null,'',url);}
 // Load the next page only; avoids loading every image on mobile.
 if(cur<book.pages){const preload=new Image();preload.src=pageURL(cur+1);}
}
image.addEventListener('error',()=>{image.hidden=true;$('load-error').hidden=false;});
image.addEventListener('load',()=>{image.hidden=false;$('load-error').hidden=true;layout();});
$('retry').onclick=()=>{image.src=pageURL(cur)+'?retry='+Date.now();};
$('prev').onclick=()=>setPage(cur-1);$('next').onclick=()=>setPage(cur+1);select.onchange=()=>setPage(select.value);
$('minus').onclick=()=>{zoom=Math.max(.5,Math.round((zoom-.25)*100)/100);layout()};
$('plus').onclick=()=>{zoom=Math.min(2.5,Math.round((zoom+.25)*100)/100);layout()};
$('fit').onclick=()=>{fit=!fit;zoom=1;$('fit').textContent=fit?'Звичайний розмір':'За шириною';layout()};
if(!document.fullscreenEnabled||!$('reader').requestFullscreen){$('full').hidden=true;}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('reader').requestFullscreen()}catch{$('notice').hidden=false;$('notice').textContent='Повноекранний режим недоступний у цьому браузері.'}};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'Вийти з повного екрана':'⛶ На весь екран';layout()});
window.addEventListener('resize',layout);
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA','BUTTON','A'].includes(document.activeElement?.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();setPage(cur-1)}if(e.key==='ArrowRight'){e.preventDefault();setPage(cur+1)}});
setPage(params.get('page')||1);layout();
})();
