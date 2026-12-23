/* Cargo-hold templates, bilingual labels, and EXIF capture dates. */
const originalPages=pages.slice();
const o=(p,...indices)=>indices.map(i=>originalPages[p][2][i]);
const combine=(p,items)=>[p,'',items];
const ladder=['Combination ladder (P) – Overview. If not available, take photos of the pilot ladder (P).','Combination ladder (S) – Overview. If not available, take photos of the pilot ladder (S).'];
const accommodation=['Accommodation ladder (P) - Overview','Accommodation ladder (S) - Overview'];
const astern=['Overview on deck - Astern Deck (port)','Overview on deck - Astern Deck (stbd)'];
const cranes=(n,type)=>Array.from({length:n},(_,i)=>{let j=i+1;return type===0?`No ${j} Deck Crane - Overview`:type===1?`No.${j} Deck Crane or Derrick (Hook & block)`:type===2?`Inside No.${j} Crane Pedestal - Overview`:type===3?`No.${j} Crane Cabin - Inside Overview`:`No.${j} Crane House - Overview`});
const section=n=>`${n} 號貨艙`;
const aft='船尾及上層建築', craneGroup='甲板吊機';
function createTemplates(n){
 if(n===7)return originalPages;
 let result=originalPages.slice(0,4).map(p=>[p[0],p[1],p[2].slice()]);
 const add=(g,a)=>result.push(combine(g,a));
 add(section(1),o(4,0,1,2,3));add(section(1),o(5,0,1,2,3));
 if(n===2){add(section(1),[...o(6,0,1),...ladder]);add(section(2),o(7,0,1,2,3));add(section(2),o(8,0,1,2,3));}
 if(n>=3){
   add(section(1),[...o(6,0,1),...o(7,0,1)]);
   add(section(2),[...o(7,2,3),...o(8,0,1)]);
   if(n===3){add(section(2),[...o(8,2,3),...ladder]);add(section(3),o(9,0,1,2,3));add(section(3),o(10,0,1,2,3));}
   if(n>=4){
     add(section(2),[...o(8,2,3),...o(9,0,1)]);
     add(section(3),[...o(9,2,3),...o(10,0,1)]);
     if(n===4){add(section(3),[...o(10,2,3),...ladder]);add(section(4),o(11,0,1,2,3));add(section(4),o(12,0,1,2,3));}
     if(n===5){
       add(section(3),[...o(10,2,3),...o(13,0,1)]);
       add('船中設備',[...ladder,...o(11,0,1)]);
       add(section(4),[...o(11,2,3),...o(12,0,1)]);
       add(section(4),[...o(12,2,3),...o(14,0,1)]);
       add(section(5),[...o(14,2,3),...o(15,0,1)]);
       add(section(5),[...o(15,2,3),...accommodation]);
     }
   }
 }
 if(n<=4){add(aft,[...accommodation,...astern]);for(let p=21;p<=26;p++)add(aft,o(p,0,1,2,3));}
 if(n===5){
   let tail=[...astern,...o(21,0,1,2,3),...o(22,0,1,2,3),...o(23,0,1,2,3),...o(24,0,1,2,3),...o(25,0,1,2,3),...o(26,0,1,2,3),...cranes(4,0),...cranes(4,1),...cranes(4,2),...cranes(4,3),...cranes(4,4)];
   for(let i=0;i<tail.length;i+=4)add(i<22?aft:craneGroup,tail.slice(i,i+4));
 }else if(n===3){let tail=[...cranes(3,0),...cranes(3,1),...cranes(3,2),...cranes(3,3),...cranes(3,4)];for(let i=0;i<tail.length;i+=4)add(craneGroup,tail.slice(i,i+4));}
 else {for(let t=0;t<5;t++)add(craneGroup,cranes(4,t));}
 return result;
}
const templates={2:createTemplates(2),3:createTemplates(3),4:createTemplates(4),5:createTemplates(5),7:createTemplates(7)};
function bilingualArea(t){return ({'基本資料':'基本資料 / Basic info','船首總覽':'船首總覽 / Fore overview','船首設備':'船首設備 / Fore equipment','船中設備':'船中設備 / Midship','船尾及上層建築':'船尾及上層建築 / Aft & accommodation','甲板吊機':'甲板吊機 / Deck cranes','報告與備份':'報告與備份 / Report & backup'})[t]||t.replace(/(\d+) 號貨艙/,'$1 號貨艙 / Hold $1')}
function translatePhoto(s){
 let l=s.toLowerCase(),side=/\(port\)|\(p\)|port side/.test(l)?'（左舷）':/\(stbd\)|\(s\)|stbd side/.test(l)?'（右舷）':'';
 let ch=l.match(/no\.?\s*(\d+)\s*ch/),n=ch?ch[1]:'';
 if(ch){if(l.includes('fwd cross deck'))return `${n} 號艙前橫甲板（水手長庫房後方）${side}`;if(l.includes('aft cross deck'))return `${n} 號艙後橫甲板全景${side}`;if(l.includes('hatch side coaming')){let from=l.match(/from no\.?\s*(\d+)\s*ch/);return `${n} 號艙艙口側圍板及管路側視（自 ${from?from[1]:n} 號艙拍攝）${side}`};if(l.includes('hatch cover'))return `${n} 號艙艙蓋全景${side}`;if(l.includes('overview on main deck')){let from=l.match(/from no\.?\s*(\d+)\s*ch/);return `${n} 號艙主甲板全景（自 ${from?from[1]:n} 號艙向船尾拍攝）${side}`}}
 let c=l.match(/no\.?\s*(\d+)\s*deck crane|inside no\.?\s*(\d+)\s*crane|no\.?\s*(\d+)\s*crane/);if(c){let k=c[1]||c[2]||c[3];return `${k} 號甲板吊機${l.includes('hook')?'吊鉤及滑車組':l.includes('pedestal')?'基座內部':l.includes('cabin')?'駕駛室內部':l.includes('house')?'機房':'全景'}`}
 if(l.includes('combination ladder'))return `組合梯全景${side}；若無，請拍攝該舷引水梯`;
 if(l.includes('accommodation ladder'))return `舷梯全景${side}`;
 if(l.includes('bosun store')){if(l.includes('lube oil'))return '水手長庫房：潤滑油桶存放區全景';if(l.includes('chemical'))return '水手長庫房：化學品存放區全景';if(l.includes('middle'))return '水手長庫房：中段全景';if(l.includes('athwart'))return '水手長庫房：橫向全景';return `水手長庫房全景${side}`}
 if(l.includes('windlass comb.'))return `船首錨機及繫纜機${side}${l.includes('control valve')?'：控制閥、液壓馬達':'：全景'}`;
 if(l.includes('fwd mooring winch'))return `前繫纜機（橫甲板）${l.includes('control valve')?'：控制閥、液壓馬達':'全景'}`;
 if(l.includes('aft mooring winch (cross deck)'))return `後繫纜機（橫甲板）${l.includes('control valve')?'：控制閥、液壓馬達':'全景'}`;
 if(l.includes('mooring winch aft'))return `船尾繫纜機${side}${l.includes('control valve')?'：控制閥、液壓馬達':'全景'}`;
 if(l.includes('front view from bridge'))return '甲板全景：由駕駛台向船首拍攝';if(l.includes("aft view from f'cle"))return '甲板全景：由船首樓向船尾拍攝';if(l.includes("f'cle deck"))return `船首樓甲板全景${side}`;if(l.includes('fore mast'))return `前桅全景${side}`;
 if(l.includes('midship store'))return `船中庫房全景${side}`;if(l.includes('astern deck'))return `船尾甲板全景${side}`;if(l.includes('monkey island'))return `羅經甲板全景${side}`;if(l.includes('main mast'))return `主桅全景${side}`;if(l.includes('bridge wing'))return `駕駛台翼部全景${side}`;if(l.includes('wheelhouse'))return `駕駛室全景${side}`;
 if(l.includes('rescue boat davit'))return '救助艇吊架全景（以氣泵操作旋轉 180 度）';if(l.includes('rescue boat'))return '救助艇全景';if(l.includes('inside lifeboat'))return '救生艇內部全景';if(l.includes('lifeboat davit'))return '救生艇吊架全景';if(l.includes('bunker davit'))return `燃油吊桿全景${side}`;if(l.includes('provision crane'))return `物料吊全景${side}`;if(l.includes('aft deck store'))return '船尾甲板庫房全景';if(l.includes('paint room'))return '油漆間全景';if(l.includes('sopep room'))return '船上油污應急器材室全景';if(l.includes('garbage room'))return '垃圾間全景';return '拍照位置';
}
const originalNav=nav,originalRender=render;
function areaFor(page,name){if(Number(state.meta.holds||7)===7)return page[0];let m=name.match(/No\.?\s*(\d+)\s*CH/i);if(m)return section(Number(m[1]));if(/combination ladder|midship store/i.test(name))return '船中設備';if(/crane|derrick|pedestal/i.test(name)&&/No\.?\s*\d+/i.test(name))return craneGroup;if(/^\d+ 號貨艙$/.test(page[0])||page[0]===craneGroup)return aft;return page[0]}
function syncTemplate(){let n=Number(state.meta.holds||7);pages=templates[n]||templates[7];tabs=['基本資料',...new Set(pages.flatMap(p=>p[2].map(name=>areaFor(p,name)))),'報告與備份'];}
nav=function(){syncTemplate();originalNav();document.querySelectorAll('#nav button').forEach((b,i)=>{let s=tabs[i];b.textContent=bilingualArea(s)+(s!=='基本資料'&&s!=='報告與備份'?` (${count(s)}/${total(s)})`: '');});};
render=function(){syncTemplate();originalRender();if(current==='基本資料'){
 const first=document.querySelector('#content .card');const box=document.createElement('div');box.innerHTML=`<label class="field" for="holdSelect">貨艙數 / Number of cargo holds</label><select id="holdSelect" style="width:100%;padding:11px;border:1px solid #c9d6df;border-radius:7px;font-size:16px">${[2,3,4,5,7].map(n=>`<option value="${n}" ${n===Number(state.meta.holds||7)?'selected':''}>${n} 個貨艙 / ${n} cargo holds</option>`).join('')}</select><p class="sub">切換後各艙數資料分開保存。 / Each hold configuration keeps its own records.</p>`;first.insertBefore(box,first.firstChild.nextSibling);box.querySelector('select').onchange=e=>switchHold(Number(e.target.value));
 }
};
function switchHold(n){let old=Number(state.meta.holds||7);if(n===old)return;state.profiles=state.profiles||{};state.profiles[old]=state.slots;state.slots=state.profiles[n]||{};state.meta.holds=n;save();current='基本資料';nav();render()}

function exifOriginal(buffer){
 try{let v=new DataView(buffer),size=v.byteLength;if(size<4||v.getUint16(0)!==0xffd8)return null;let p=2;
 while(p+4<=size){if(v.getUint8(p)!==0xff)break;let marker=v.getUint8(p+1);p+=2;if(marker===0xda||marker===0xd9)break;if(p+2>size)break;let len=v.getUint16(p);if(len<2||p+len>size)break;
 if(marker===0xe1&&len>=14&&v.getUint32(p+2)===0x45786966&&v.getUint16(p+6)===0){let t=p+8,order=v.getUint16(t),little=order===0x4949;if(!little&&order!==0x4d4d)return null;const u16=x=>v.getUint16(x,little),u32=x=>v.getUint32(x,little);if(u16(t+2)!==42)return null;
 const entry=(offset,tag)=>{let a=t+offset;if(a<0||a+2>size)return null;let count=u16(a);for(let j=0;j<count;j++){let e=a+2+j*12;if(e+12>size)break;if(u16(e)===tag)return e}return null};let ifd0=u32(t+4),ex=entry(ifd0,0x8769);if(!ex)return null;let date=entry(u32(ex+8),0x9003);if(!date||u16(date+2)!==2)return null;let count=u32(date+4),start=count<=4?date+8:t+u32(date+8);if(count<19||start+count>size)return null;let str='';for(let k=0;k<Math.min(count,32);k++){let q=v.getUint8(start+k);if(!q)break;str+=String.fromCharCode(q)}let m=str.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);if(!m)return null;let val=`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;let d=new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`);if(Number.isNaN(d.getTime())||d.getFullYear()!==Number(m[1])||d.getMonth()+1!==Number(m[2])||d.getDate()!==Number(m[3]))return null;return val;}p+=len;}return null;}catch(e){return null}
}
photo=async function(input,p,i,camera){const f=input.files[0];if(!f)return;if(!f.type.startsWith('image/')){alert('請選擇圖片 / Please select an image.');return}try{let buffer=await f.arrayBuffer();let time=exifOriginal(buffer);const r=new FileReader();r.onload=()=>{state.slots[id(p,i)]={...get(p,i),image:r.result,time:time||'',na:false};save();nav();render();if(!time)alert('未找到原始拍攝時間，請手動填寫。 / Original capture time was not found. Please enter it manually.');};r.onerror=()=>alert('照片讀取失敗 / Failed to read photo.');r.readAsDataURL(f)}catch(e){alert('照片讀取失敗 / Failed to read photo.')}};
