/* Camera and PDF improvements; all data remains in this browser. */
(() => {
  let stream;
  function closeCamera() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    document.getElementById('cameraOverlay')?.remove();
  }
  async function openCamera(p,i) {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert('無法啟用網頁相機，請使用 Chrome 的 HTTPS 網址或選擇照片。 / Camera unavailable; use HTTPS in Chrome or select a photo.'); return;
    }
    const box = document.createElement('div');
    box.id = 'cameraOverlay';
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#101a22;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:14px';
    box.innerHTML = '<div style="font-size:18px;font-weight:bold">現場拍照 / CAMERA</div><video playsinline autoplay muted style="width:100%;max-width:850px;max-height:70vh;background:#000"></video><div id="cameraMessage">請允許瀏覽器使用相機 / Allow camera access</div><div style="display:flex;gap:12px"><button id="takePhoto" class="primary" disabled>拍攝並儲存 / Capture</button><button id="cancelCamera">取消 / Cancel</button></div>';
    document.body.append(box);
    box.querySelector('#cancelCamera').onclick=closeCamera;
    try {
      const video=box.querySelector('video');
      const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(!document.getElementById('cameraOverlay')) { acquired.getTracks().forEach(t=>t.stop()); return; }
      stream=acquired; video.srcObject=stream; await video.play();
      box.querySelector('#cameraMessage').textContent='請橫向拍攝；時間以裝置為準 / Shoot in landscape; device time is used';
      box.querySelector('#takePhoto').disabled=false;
      box.querySelector('#takePhoto').onclick=()=>{
        if(!video.videoWidth || !video.videoHeight) { alert('相機尚未準備好，請稍候。 / Camera is not ready.'); return; }
        const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;
        c.getContext('2d').drawImage(video,0,0);
        state.slots[id(p,i)]={...get(p,i),image:c.toDataURL('image/jpeg',0.9),time:localNow(),na:false};
        closeCamera();save();nav();render();
      };
    } catch(e) {
      closeCamera();
      alert('無法開啟相機，請允許 Chrome 與手機相機權限，或選擇照片。 / Camera unavailable; allow camera permission or select a photo.');
    }
  }
  document.addEventListener('click', e => {
    const label=e.target.closest('label');
    const input=label?.querySelector('input[capture]');
    if(!input)return;
    const match=input.getAttribute('onchange')?.match(/photo\(this,(\d+),(\d+),true\)/);
    if(!match)return;
    e.preventDefault();e.stopPropagation();openCamera(Number(match[1]),Number(match[2]));
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && stream)closeCamera()});

  function wrap(ctx,text,maxWidth,maxLines=4) {
    const result=[]; let line='';
    for (const word of String(text).split(/\s+/)) {
      if(!word)continue;
      if(ctx.measureText(line ? line+' '+word : word).width>maxWidth && line){result.push(line);line=word}else line=line?line+' '+word:word;
    }
    if(line)result.push(line);
    if(result.length>maxLines){result.length=maxLines;result[maxLines-1]+='…'}
    return result;
  }
  function imageFor(src){return new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('照片讀取失敗'));img.src=src})}
  function bytes64(base64) {const s=atob(base64);const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}
  async function pdfPage(page,pi) {
    const c=document.createElement('canvas');c.width=1240;c.height=1754;const ctx=c.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#111';ctx.textAlign='center';ctx.font='bold 29px sans-serif';ctx.fillText('QUARTERLY DECK CONDITION PHOTO REPORT',620,63);
    ctx.font='23px sans-serif';ctx.textAlign='left';ctx.fillText('Vessel name: '+(state.meta.vessel||''),65,112,670);ctx.fillText('Date: '+(state.meta.date||''),850,112,320);
    for(let i=0;i<4;i++){
      if (!page[2][i]) continue; const x=58+(i%2)*570,y=145+Math.floor(i/2)*750,w=554,h=730,s=get(pi,i);
      ctx.strokeStyle='#aab2b9';ctx.strokeRect(x,y,w,h);
      if(s.image){const img=await imageFor(s.image);const scale=Math.min((w-24)/img.width,525/img.height);const iw=img.width*scale,ih=img.height*scale;ctx.drawImage(img,x+(w-iw)/2,y+12+(525-ih)/2,iw,ih)}
      else if(s.na){ctx.fillStyle='#333';ctx.font='24px sans-serif';ctx.textAlign='center';ctx.fillText('N/A',x+w/2,y+270)}
      ctx.textAlign='center';ctx.fillStyle='#111';ctx.font='20px sans-serif';let yy=y+555; for(const line of wrap(ctx,translatePhoto(page[2][i]),w-25,2)){ctx.fillText(line,x+w/2,yy);yy+=24}
      for(const line of wrap(ctx,page[2][i],w-25,3)){ctx.fillText(line,x+w/2,yy);yy+=25}
      ctx.font='19px sans-serif';
      if(s.image){ctx.fillText('Photo date & time: '+(s.time||'NOT PROVIDED').replace('T',' '),x+w/2,yy+4,w-20);yy+=28}
      if(s.remark){for(const line of wrap(ctx,'Remarks: '+s.remark,w-25,2)){ctx.fillText(line,x+w/2,yy+4);yy+=23}}
    }
    ctx.textAlign='right';ctx.font='18px sans-serif';ctx.fillText('Version: 2026/12/01   |   '+(pi+1)+' / '+pages.length,1180,1725);
    return bytes64(c.toDataURL('image/jpeg',0.86).split(',')[1]);
  }
  function createPdf(images){
    const encoder=new TextEncoder(), chunks=[], offsets=[0];let length=0;
    const push=b=>{if(typeof b==='string')b=encoder.encode(b);chunks.push(b);length+=b.length};
    const object=(n,data)=>{offsets[n]=length;push(n+' 0 obj\n');for(const part of data)push(part);push('\nendobj\n')};
    push('%PDF-1.4\n% Deck Report\n');
    object(1,['<< /Type /Catalog /Pages 2 0 R >>']);
    object(2,['<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
    images.forEach((img,i)=>{
      const page=3+i*3,image=page+1,content=page+2;
      object(page,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+image+' 0 R >> >> /Contents '+content+' 0 R >>']);
      object(image,['<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n',img,'\nendstream']);
      let drawing='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
      object(content,['<< /Length '+encoder.encode(drawing).length+' >>\nstream\n'+drawing+'endstream']);
    });
    let xref=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
    return new Blob(chunks,{type:'application/pdf'});
  }
  makePrint=async function(){
    const btn=document.querySelector('button[onclick="makePrint()"]'); if(btn)btn.disabled=true;
    let old=btn?.textContent;
    try {
      const images=[];
      for(let i=0;i<pages.length;i++){if(btn)btn.textContent=`產生 PDF / Creating PDF ${i+1}/${pages.length}…`;await new Promise(r=>setTimeout(r,0));images.push(await pdfPage(pages[i],i))}
      const file=createPdf(images), a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='deck-condition-report.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      alert('PDF 已產生，請至 Chrome 的「下載內容」查看。 / PDF created; check Chrome downloads.');
    } catch(e){alert('PDF 產生失敗 / PDF creation failed: '+e.message+'。資料仍保留在本機，請先匯出 JSON 備份。 / Data remains on this device; export JSON backup.')}
    finally{if(btn){btn.disabled=false;btn.textContent=old}}
  };
})();
