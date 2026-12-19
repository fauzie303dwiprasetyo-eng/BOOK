const $=s=>document.querySelector(s);
const msg=t=>{$('#status').textContent=t};
let pdf=null,pages=0,flip=null,firstMM=[210,297],name='dokumen';
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

async function load(f){
  if(!f)return;
  if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){msg('Berkas harus berformat PDF.');return}
  try{
    msg('Membaca PDF…');
    pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
    pages=pdf.numPages;name=f.name.replace(/\.pdf$/i,'');
    const v=(await pdf.getPage(1)).getViewport({scale:1});
    firstMM=[v.width*25.4/72,v.height*25.4/72];
    $('#fname').textContent=f.name+' · '+pages+' halaman';
    $('#app').hidden=false;
    await buildFlip();
    info();
    msg('');
  }catch(e){console.error(e);msg('PDF tidak bisa dibaca. Pastikan berkasnya tidak dikunci dengan password.')}
}

let urls=[];
async function buildFlip(){
  urls=[];
  for(let i=1;i<=pages;i++){
    msg('Menyiapkan halaman '+i+' dari '+pages+'…');
    const p=await pdf.getPage(i),w=p.getViewport({scale:1}).width,v=p.getViewport({scale:Math.min(1.6,900/w)});
    const c=document.createElement('canvas');c.width=v.width;c.height=v.height;
    await p.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:v}).promise;
    urls.push(c.toDataURL('image/jpeg',.85));
  }
  if(urls.length>1&&urls.length%2===1){const bc=document.createElement('canvas');bc.width=bc.height=2;const bx=bc.getContext('2d');bx.fillStyle='#fff';bx.fillRect(0,0,2,2);urls.splice(urls.length-1,0,bc.toDataURL('image/jpeg'))}
  initFlip(0);
}
function initFlip(start){
  if(flip){try{flip.destroy()}catch(e){}flip=null}
  const host=$('#book');host.innerHTML='';
  const fs=!!document.fullscreenElement;
  const r=firstMM[1]/firstMM[0],el=document.createElement('div');host.appendChild(el);
  const maxH=Math.max(320,fs?innerHeight-90:innerHeight*.78);
  flip=new St.PageFlip(el,{width:500,height:Math.round(500*r),size:'stretch',minWidth:200,maxWidth:Math.round(maxH/r),minHeight:Math.round(200*r),maxHeight:Math.round(maxH),showCover:true,usePortrait:true,mobileScrollSupport:false,maxShadowOpacity:.4,showPageCorners:false});
  flip.loadFromImages(urls);
  const upd=n=>{$('#pg').textContent=Math.min(n+1,pages)+' / '+pages};
  const tg=()=>el.querySelector('canvas')||el;
  const mode=()=>{if(flip.getOrientation()!=='landscape')return 0;const i=flip.getCurrentPageIndex(),n=flip.getPageCount();return i===0?1:(i>=n-1?2:0)};
  const fit=m=>{const t=tg();t.style.clipPath=m===1?'inset(0 0 0 50%)':m===2?'inset(0 50% 0 0)':'none';t.style.transform=m===1?'translateX(-25%)':m===2?'translateX(25%)':'none'};
  flip.on('changeState',e=>{if(e.data==='read')fit(mode());else if(e.data==='flipping'||e.data==='user_fold')fit(0)});
  flip.on('flip',e=>{upd(e.data);fit(mode())});upd(start||0);
  if(start)flip.turnToPage(start);
  setTimeout(()=>fit(mode()),150);setTimeout(()=>fit(mode()),600);
}

$('#prev').onclick=()=>flip&&flip.flipPrev();
$('#next').onclick=()=>flip&&flip.flipNext();
$('#full').onclick=()=>{if(document.fullscreenElement){document.exitFullscreen();return}try{$('#stage').requestFullscreen().catch(()=>{})}catch(e){}};
document.addEventListener('fullscreenchange',()=>{if(!flip)return;const i=flip.getCurrentPageIndex();setTimeout(()=>initFlip(i),200)});
addEventListener('keydown',e=>{if(!flip||$('#fb').hidden)return;if(e.key==='ArrowLeft')flip.flipPrev();if(e.key==='ArrowRight')flip.flipNext()});

document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected',x===b));
  $('#fb').hidden=b.dataset.t!=='fb';$('#pr').hidden=b.dataset.t!=='pr';
});

const refit=()=>{if(!pdf||!urls.length||$('#fb').hidden)return;let i=0;try{i=flip.getCurrentPageIndex()}catch(e){}initFlip(i)};
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(refit,250)});
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{if(t.dataset.t==='fb')setTimeout(refit,60)}));
const dz=$('#drop');
$('#file').onchange=e=>load(e.target.files[0]);
['dragover','dragenter'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('on')}));
['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('on')}));
dz.addEventListener('drop',e=>load(e.dataTransfer.files[0]));

function sizeMM(){
  const v=$('#size').value;
  if(v==='orig'){const k=$('#src').value==='have'?2*(+$('#bleed').value||0):0;return firstMM.map(x=>Math.round((x-k)*10)/10)}
  if(v==='custom')return[+$('#cw').value||150,+$('#ch').value||210];
  return v.split(',').map(Number);
}
let SW=320,SH=480;
function layoutM(mm){
  const cs=$('#csize').value==='a3'?[297,420]:[320,480];
  if($('#orient').value==='l'){SW=cs[1];SH=cs[0]}else{SW=cs[0];SH=cs[1]}
  const [W0,H]=sizeMM(),bk=$('#mode').value==='bk',W=bk?2*W0:W0,b=Math.max(0,+$('#bleed').value||0),m=mm,BW=W+2*b,BH=H+2*b,AW=SW-2*m,AH=SH-2*m,e=1e-9;
  const a={c:Math.floor(AW/BW+e),r:Math.floor(AH/BH+e)},o={c:Math.floor(AW/BH+e),r:Math.floor(AH/BW+e)};
  const rot=o.c*o.r>a.c*a.r,g=rot?o:a,cwm=rot?BH:BW,chm=rot?BW:BH,gw=g.c*cwm,gh=g.r*chm;
  return{W,W0,bk,H,b,m,BW,BH,rot,c:g.c,r:g.r,per:g.c*g.r,cwm,chm,gw,gh,ox:(SW-gw)/2,oy:(SH-gh)/2};
}
function layout(){
  let best=null;
  for(const m of($('#marks').checked?[6,3,0]:[0])){const L=layoutM(m);if(!best||L.per>best.per)best=L}
  return best;
}
function plan(L){
  if(L.bk){const P=Math.ceil(pages/4)*4,S=P/4;return{duplex:true,rep:true,units:S,nS:S,P,bk:true}}
  const duplex=$('#side').value==='2',rep=$('#mode').value==='rep',units=duplex?Math.ceil(pages/2):pages,nS=rep?units:Math.max(1,Math.ceil(units/Math.max(1,L.per)));
  return{duplex,rep,units,nS};
}
const r1=v=>Math.round(v*10)/10;
function info(){
  if(!pdf)return;const L=layout();
  if(L.per<1){$('#info').textContent='Ukuran potongan ini terlalu besar untuk kanvas.';return}
  const P=plan(L);
  if(L.bk){$('#info').textContent=($('#marks').checked&&L.m<6?(L.m===0?'Kanvas penuh, tanda potong tidak muat. ':'Margin tanda potong dipersempit. '):'')+'Booklet '+pages+' halaman'+(P.P!==pages?' (+'+(P.P-pages)+' halaman kosong)':'')+' · '+P.nS+' lembar lipat · spread '+r1(L.BW)+' × '+r1(L.BH)+' mm · satu cetak = '+L.per+' booklet ('+L.c+' × '+L.r+(L.rot?', diputar':'')+') · '+P.nS*2+' sisi kanvas';return}
  $('#info').textContent=($('#marks').checked&&L.m<6?(L.m===0?'Kanvas penuh, tanda potong tidak muat. ':'Margin tanda potong dipersempit. '):'')+'Ukuran asli '+r1(L.W)+' × '+r1(L.H)+' mm + bleed '+r1(L.b)+' mm = potongan '+r1(L.BW)+' × '+r1(L.BH)+' mm · muat '+L.per+' per lembar ('+L.c+' × '+L.r+(L.rot?', diputar':'')+') · '+P.nS+' lembar kanvas'+(P.duplex?' ('+P.nS*2+' sisi)':'');
}
['size','bleed','marks','cw','ch','side','mode','src','orient','csize'].forEach(id=>$('#'+id).addEventListener('input',()=>{$('#cust').hidden=$('#size').value!=='custom';const bk=$('#mode').value==='bk';if(bk)$('#side').value='2';$('#side').disabled=bk;info()}));
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',info));

function drawMarks(sh,L){
  const pt=72/25.4,t=.3,X=v=>v*pt,Y=v=>(SH-v)*pt;
  const top=L.oy,bot=L.oy+L.gh,lef=L.ox,rig=L.ox+L.gw;
  const lx=Math.min(4,Math.min(L.ox,SW-rig)-.7),ly=Math.min(4,Math.min(L.oy,SH-bot)-.7);
  const V=(x,y0,y1,o)=>sh.drawLine({start:{x:X(x),y:Y(y0)},end:{x:X(x),y:Y(y1)},thickness:t,...o});
  const Hh=(y,x0,x1,o)=>sh.drawLine({start:{x:X(x0),y:Y(y)},end:{x:X(x1),y:Y(y)},thickness:t,...o});
  if(ly>.3)for(let k=0;k<=L.c;k++){const x=L.ox+k*L.cwm;V(x,top-.5,top-.5-ly);V(x,bot+.5,bot+.5+ly)}
  if(lx>.3)for(let k=0;k<=L.r;k++){const y=L.oy+k*L.chm;Hh(y,lef-.5,lef-.5-lx);Hh(y,rig+.5,rig+.5+lx)}
  if(L.bk){
    const f={color:PDFLib.rgb(.45,.45,.45)};
    if(!L.rot){if(ly>.3)for(let k=0;k<L.c;k++){const x=L.ox+(k+.5)*L.cwm,l=Math.min(3,ly);V(x,top-.5,top-.5-l,f);V(x,bot+.5,bot+.5+l,f)}}
    else if(lx>.3)for(let k=0;k<L.r;k++){const y=L.oy+(k+.5)*L.chm,l=Math.min(3,lx);Hh(y,lef-.5,lef-.5-l,f);Hh(y,rig+.5,rig+.5+l,f)}
  }
}

async function fitRender(p,x,cw,ch){
  const v0=p.getViewport({scale:1}),sx=cw/v0.width,sy=ch/v0.height;
  if(Math.abs(sx/sy-1)<.01){
    await p.render({canvasContext:x,viewport:p.getViewport({scale:sx}),transform:[1,0,0,sy/sx,0,0]}).promise;return;
  }
  const s=Math.min(sx,sy),v=p.getViewport({scale:s});
  await p.render({canvasContext:x,viewport:v,transform:[1,0,0,1,(cw-v.width)/2,(ch-v.height)/2]}).promise;
}

async function embedPage(doc,i,L,dpi){
  const q=dpi/25.4,p=await pdf.getPage(i);
  const toImg=async c=>{const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));const im=await doc.embedJpg(await blob.arrayBuffer());c.width=0;return im};
  if($('#src').value==='have'){
    const cw=Math.round(L.BW*q),ch=Math.round(L.BH*q),c=document.createElement('canvas');c.width=cw;c.height=ch;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cw,ch);
    await fitRender(p,x,cw,ch);
    return toImg(c);
  }
  const bp=Math.round(L.b*q),tw=Math.round(L.W*q),th=Math.round(L.H*q),cw=tw+2*bp,ch=th+2*bp;
  const src=document.createElement('canvas');src.width=tw;src.height=th;
  const sx=src.getContext('2d');sx.fillStyle='#fff';sx.fillRect(0,0,tw,th);
  await fitRender(p,sx,tw,th);
  const c=document.createElement('canvas');c.width=cw;c.height=ch;
  const x=c.getContext('2d');
  x.drawImage(src,bp,bp);
  if(bp>0){
    x.save();x.translate(bp,bp);x.scale(-1,1);x.drawImage(src,0,0,bp,th,0,0,bp,th);x.restore();
    x.save();x.translate(2*bp+tw,bp);x.scale(-1,1);x.drawImage(src,tw-bp,0,bp,th,0,0,bp,th);x.restore();
    x.save();x.translate(0,bp);x.scale(1,-1);x.drawImage(c,0,bp,cw,bp,0,0,cw,bp);x.restore();
    x.save();x.translate(0,2*bp+th);x.scale(1,-1);x.drawImage(c,0,th,cw,bp,0,0,cw,bp);x.restore();
  }
  src.width=0;
  return toImg(c);
}

async function pageCanvas(no,w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);
  if(no<=pages)await fitRender(await pdf.getPage(no),x,w,h);
  return c;
}
async function embedSpread(doc,ln,rn,L,dpi){
  const q=dpi/25.4,have=$('#src').value==='have',bp=Math.round(L.b*q),tw=Math.round(L.W0*q),th=Math.round(L.H*q),cw=2*tw+2*bp,ch=th+2*bp;
  const c=document.createElement('canvas');c.width=cw;c.height=ch;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cw,ch);
  if(have){
    const pw=tw+2*bp,ph=th+2*bp,a=await pageCanvas(ln,pw,ph),b=await pageCanvas(rn,pw,ph);
    x.drawImage(a,0,0,pw-bp,ph,0,0,pw-bp,ph);
    x.drawImage(b,bp,0,pw-bp,ph,bp+tw,0,pw-bp,ph);
    a.width=b.width=0;
  }else{
    const a=await pageCanvas(ln,tw,th),b=await pageCanvas(rn,tw,th);
    x.drawImage(a,bp,bp);x.drawImage(b,bp+tw,bp);
    if(bp>0){
      x.save();x.translate(bp,bp);x.scale(-1,1);x.drawImage(a,0,0,bp,th,0,0,bp,th);x.restore();
      x.save();x.translate(cw,bp);x.scale(-1,1);x.drawImage(b,tw-bp,0,bp,th,0,0,bp,th);x.restore();
      x.save();x.translate(0,bp);x.scale(1,-1);x.drawImage(c,0,bp,cw,bp,0,0,cw,bp);x.restore();
      x.save();x.translate(0,2*bp+th);x.scale(1,-1);x.drawImage(c,0,th,cw,bp,0,0,cw,bp);x.restore();
    }
    a.width=b.width=0;
  }
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));
  const im=await doc.embedJpg(await blob.arrayBuffer());c.width=0;return im;
}

$('#go').onclick=async()=>{
  const btn=$('#go');btn.disabled=true;
  try{
    let dl=null;try{if(typeof claude!=='undefined')dl=await claude.use('downloads')}catch(e){}
    const dpi=+$('#dpi').value,pt=72/25.4,L=layout();
    if(L.per<1){msg('Ukuran potongan terlalu besar untuk kanvas.');return}
    const {duplex,rep,units,nS,bk,P}=plan(L),doc=await PDFLib.PDFDocument.create();
    let done=0;
    for(let s=0;s<nS;s++){
      for(const side of(duplex?[0,1]:[0])){
        const sh=doc.addPage([SW*pt,SH*pt]);
        const cache={};
        for(let j=0;j<L.per;j++){
          let img;
          if(bk){
            if(!cache.b){msg('Memproses lembar lipat '+(s+1)+' dari '+nS+' ('+(side?'belakang':'depan')+')…');cache.b=await embedSpread(doc,side?2*s+2:P-2*s,side?P-2*s-1:2*s+1,L,dpi)}
            img=cache.b;
          }else{
            const u=rep?s:s+j*nS;if(u>=units)continue;
            const no=duplex?2*u+1+side:u+1;if(no>pages)continue;
            if(!cache[no]){msg('Memproses halaman '+(++done)+' dari '+pages+'…');cache[no]=await embedPage(doc,no,L,dpi)}
            img=cache[no];
          }
          let col=j%L.c;const row=Math.floor(j/L.c);if(side)col=L.c-1-col;
          const bx=(L.ox+col*L.cwm)*pt,by=(SH-(L.oy+row*L.chm)-L.chm)*pt,w=L.BW*pt,h=L.BH*pt;
          if(!L.rot)sh.drawImage(img,{x:bx,y:by,width:w,height:h});
          else if(side)sh.drawImage(img,{x:bx,y:by+L.chm*pt,width:w,height:h,rotate:PDFLib.degrees(-90)});
          else sh.drawImage(img,{x:bx+L.cwm*pt,y:by,width:w,height:h,rotate:PDFLib.degrees(90)});
        }
        if(L.m)drawMarks(sh,L);
      }
    }
    const bytes=await doc.save();
    msg('Selesai. Pilih lokasi simpan untuk mengunduh.');
    const fn=name+'-kanvas-'+($('#csize').value==='a3'?'A3':'32x48')+($('#orient').value==='l'?'-lanskap':'-potret')+'-'+(bk?'booklet':duplex?'2sisi':'1sisi')+'.pdf',blob=new Blob([bytes],{type:'application/pdf'});
    if(dl){await dl.save({filename:fn,data:blob})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
  }catch(e){console.error(e);if(!e||e.code!=='declined')msg('Terjadi kendala saat membuat PDF. Coba resolusi lebih rendah atau PDF yang lebih kecil.')}
  finally{btn.disabled=false}
};
