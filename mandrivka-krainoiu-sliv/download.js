'use strict';
// ZIP archive with uncompressed PNG entries; no external libraries or network services.
const enc = new TextEncoder();
const table = Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1);return n>>>0;});
function crc32(data){let crc=0xffffffff;for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
function zip(entries){
  const parts=[],central=[];let offset=0,centralSize=0;
  for(const {name,data} of entries){
    const filename=enc.encode(name),crc=crc32(data),size=data.length;
    const local=new Uint8Array(30+filename.length),l=new DataView(local.buffer);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);
    l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,size,true);l.setUint32(22,size,true);l.setUint16(26,filename.length,true);local.set(filename,30);
    const cd=new Uint8Array(46+filename.length),c=new DataView(cd.buffer);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,size,true);c.setUint32(24,size,true);c.setUint16(28,filename.length,true);c.setUint32(42,offset,true);cd.set(filename,46);
    parts.push(local,data);central.push(cd);offset+=local.length+size;centralSize+=cd.length;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
  return new Blob([...parts,...central,end],{type:'application/zip'});
}
async function downloadPack(button,status,teacher){
  button.disabled=true;status.textContent='Готуємо архів…';
  const sources=[['cover.png','obkladynka.png'],['board.png','igrove-pole.png'],['cards.png','kartky.png'],['rules.png','pravyla.png']];
  if(teacher)sources.push(['key.png','kliuch-dlia-vchytelia.png']);
  try {
    const entries=await Promise.all(sources.map(async ([url,name])=>{const r=await fetch(url);if(!r.ok)throw new Error('PNG unavailable');return {name,data:new Uint8Array(await r.arrayBuffer())};}));
    const url=URL.createObjectURL(zip(entries));const a=document.createElement('a');a.href=url;a.download=teacher?'mandrivka-povnyi-komplekt.zip':'mandrivka-uchnivskyi-komplekt.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='Архів сформовано. Перевірте завантаження у браузері.';
  }catch(error){status.textContent='Не вдалося сформувати ZIP. Збережіть PNG окремо; архів працює на опублікованій сторінці GitHub Pages.';}
  finally{button.disabled=false;}
}
document.getElementById('download-all').addEventListener('click',()=>downloadPack(document.getElementById('download-all'),document.getElementById('status'),false));
document.getElementById('download-teacher').addEventListener('click',()=>downloadPack(document.getElementById('download-teacher'),document.getElementById('teacher-status'),true));
