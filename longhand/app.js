'use strict';
const $ = id => document.getElementById(id);
const ART = location.pathname.endsWith('/index1.html') ? 'longhand/public/art' : 'public/art';
const ART_DATA = location.pathname.endsWith('/index1.html') ? 'longhand/art-data' : 'art-data';
const artSrc = rel => (window.LONGHAND_ART && window.LONGHAND_ART[rel]) || `${ART}/${rel}`;
const artLoaded = {};
function ensureArt(theme){
  if(!artLoaded[theme]) artLoaded[theme]=new Promise(res=>{
    const sc=document.createElement('script'); sc.src=`${ART_DATA}/${theme}.js`;
    sc.onload=res; sc.onerror=res; document.head.appendChild(sc);
  });
  return artLoaded[theme];
}

const THEMES = {
  birthday:  {label:'Birthday',  title:'Happy Birthday!', occasion:'birthday'},
  eid:       {label:'Eid',       title:'Eid Mubarak',     occasion:'Eid'},
  christmas: {label:'Christmas', title:'Merry Christmas', occasion:'Christmas'},
  thanks:    {label:'Thank you', title:'Thank You',       occasion:'thank you'},
  love:      {label:'Love',      title:'With Love',       occasion:'love / anniversary'},
  plain:     {label:'Plain',     title:'Just for you',    occasion:'just because'},
};
const STYLES = [
  {id:'cursive', label:'Cursive',        font:"'Caveat', cursive",            note:'flowing, joined-up'},
  {id:'elegant', label:'Elegant script', font:"'Dancing Script', cursive",    note:'formal, loopy'},
  {id:'block',   label:'Block letters',  font:"'Patrick Hand', cursive",      note:'printed, clear'},
  {id:'neat',    label:'Neat & rounded', font:"'Kalam', cursive",             note:'tidy everyday hand'},
  {id:'tall',    label:'Tall & narrow',  font:"'Shadows Into Light', cursive",note:'upright, skinny letters'},
  {id:'playful', label:'Playful',        font:"'Gloria Hallelujah', cursive", note:'bouncy, informal'},
  {id:'sketchy', label:'Sketchy caps',   font:"'Architects Daughter', cursive",note:'architect-style print'},
  {id:'messy',   label:'Real scrawl',    font:"'Homemade Apple', cursive",    note:'raw, personal, uneven'},
];
const state = {theme:'birthday', style:'cursive', photos:[], face:'front', layout:'classic', photosInside:false};

/* ---------- build pickers ---------- */
for (const [id,t] of Object.entries(THEMES)) {
  const b=document.createElement('button'); b.type='button'; b.className='theme-btn'+(id===state.theme?' active':'');
  b.dataset.theme=id;
  b.innerHTML=`<img src="${artSrc(id+'/thumb.jpg')}" alt=""><span>${t.label}</span>`;
  b.onclick=async()=>{state.theme=id;await ensureArt(id);for(const p of state.photos)if(p.useGrade)await gradePhoto(p);document.querySelectorAll('.theme-btn').forEach(x=>x.classList.toggle('active',x.dataset.theme===id));render();save();};
  $('themeGrid').appendChild(b);
}
for (const s of STYLES) {
  const b=document.createElement('button'); b.type='button'; b.className='style-btn'+(s.id===state.style?' active':'');
  b.dataset.style=s.id;
  b.innerHTML=`<span class="sample" style="font-family:${s.font}">Dear friend…</span><small>${s.label} · ${s.note}</small>`;
  b.onclick=()=>setStyle(s.id);
  $('styleGrid').appendChild(b);
}
function setStyle(id){state.style=id;document.querySelectorAll('.style-btn').forEach(x=>x.classList.toggle('active',x.dataset.style===id));render();save();}
const styleOf=()=>STYLES.find(s=>s.id===state.style);

/* ---------- render preview ---------- */
function seeded(str){let h=0;for(const c of str)h=(h*31+c.charCodeAt(0))|0;return ((h%1000)/1000)-0.5;}
function render(){
  const t=state.theme, card=$('card');
  card.className='card theme-'+t+(state.photos.length?' has-photos':' no-photos')+(state.layout==='photo'?' photo-first':'');
  $('cardBg').src=artSrc(`${t}/${state.face==='front'?'front-bg':'inside-bg'}.jpg`);
  $('frontFace').hidden = state.face!=='front';
  $('insideFace').hidden = state.face!=='inside';
  $('viewFront').classList.toggle('active',state.face==='front');
  $('viewInside').classList.toggle('active',state.face==='inside');
  $('heroImg').src=artSrc(`${t}/hero.png`);
  $('frontTitle').textContent=THEMES[t].title;
  const hasSprites = t!=='plain';
  $('spriteA').style.display=$('spriteB').style.display=hasSprites?'':'none';
  if(hasSprites){$('spriteA').src=artSrc(`${t}/sprite-2.png`);$('spriteB').src=artSrc(`${t}/sprite-6.png`);}
  document.querySelectorAll('.corner').forEach(c=>c.src=artSrc(`${t}/corner.png`));
  $('dividerImg').src=artSrc(`${t}/divider.png`);

  // collage
  const col=$('photoCollage'); col.className='collage count-'+state.photos.length; col.innerHTML='';
  state.photos.forEach((p,i)=>{
    const d=document.createElement('div'); d.className='polaroid'+(photoSoft(p)?' cutout':'');
    d.innerHTML=`<img src="${photoSrc(p)}" alt="">`+(photoSoft(p)?'':`<img class="tape" src="${artSrc(`shared/washi-${i+1}.png`)}" alt="">`);
    const im=d.querySelector('img'); im.onload=()=>{d.style.aspectRatio=im.naturalWidth+'/'+im.naturalHeight;};
    col.appendChild(d);
  });
  const strip=$('insidePhotos'); strip.innerHTML='';
  (state.photosInside?state.photos:[]).forEach(p=>{const d=document.createElement('div');d.className='mini';d.innerHTML=`<img src="${photoSrc(p)}" alt="">`;
    const im=d.querySelector('img'); im.onload=()=>{d.style.aspectRatio=im.naturalWidth+'/'+im.naturalHeight;}; strip.appendChild(d);});
  $('dividerImg').style.bottom = (state.photosInside&&state.photos.length) ? '23.5%' : '8%';

  // handwriting
  const w=card.clientWidth||520, size=+$('hwSize').value/100, slant=+$('hwSlant').value;
  const font=styleOf().font, ink=$('hwInk').value, spacing=$('hwSpacing').value/10, wobble=+$('hwWobble').value;
  for(const el of [$('frontTitle'),$('insideText')]){
    el.style.fontFamily=font; el.style.color=ink; el.style.letterSpacing=spacing+'px';
  }
  let titleSize=w*0.105*size;
  $('frontTitle').style.fontSize=titleSize+'px';
  while($('frontTitle').scrollWidth>w*0.86&&titleSize>18){titleSize-=2;$('frontTitle').style.fontSize=titleSize+'px';}
  $('frontTitle').style.transform=`rotate(-2deg) skewX(${-slant}deg)`;
  const recipient=$('recipient').value.trim(), sender=$('sender').value.trim();
  const msg=$('message').value.trim()||'Your message will appear here, written by hand…';
  const lines=msg.split('\n').map((ln,i)=>{
    const rot=seeded(ln+i)*wobble*0.35, dy=seeded(i+ln)*wobble*0.6;
    return `<span style="display:block;transform:rotate(${rot}deg) translateY(${dy}px)">${escapeHtml(ln)||'&nbsp;'}</span>`;
  }).join('');
  const msgLen=msg.length, msgScale=msgLen>380?0.72:msgLen>220?0.85:1;
  $('insideText').style.fontSize=(w*0.056*size*msgScale)+'px';
  $('insideText').style.transform=`skewX(${-slant}deg)`;
  $('insideText').innerHTML=
    (recipient?`<div class="greet">Dear ${escapeHtml(recipient)},</div>`:'')+
    `<div class="body">${lines}</div>`+
    (sender?`<div class="sign">— ${escapeHtml(sender)}</div>`:'');
  $('charCount').textContent=$('message').value.length+' / 900';
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

$('photosInside').onchange=e=>{state.photosInside=e.target.checked;render();save();};
$('layoutClassic').onclick=()=>setLayout('classic');
$('layoutPhoto').onclick=()=>setLayout('photo');
function setLayout(l){state.layout=l;$('layoutClassic').classList.toggle('active',l==='classic');$('layoutPhoto').classList.toggle('active',l==='photo');render();save();}
$('viewFront').onclick=()=>{state.face='front';render();};
$('viewInside').onclick=()=>{state.face='inside';render();};
for(const id of ['recipient','sender','message','hwSize','hwSlant','hwSpacing','hwWobble','hwInk'])
  $(id).addEventListener('input',()=>{render();save();});
window.addEventListener('resize',render);

/* ---------- photos (max 3, stay in browser) ---------- */
$('photoInput').addEventListener('change',e=>{
  const files=[...e.target.files].filter(f=>f.type.startsWith('image/'));
  for(const f of files){
    if(state.photos.length>=3){alert('Maximum 3 photos — remove one first.');break;}
    state.photos.push({url:URL.createObjectURL(f),name:f.name,blob:f,cutout:null,useCutout:false});
  }
  e.target.value=''; renderPhotoList(); render();
});
function renderPhotoList(){
  const list=$('photoList'); list.innerHTML='';
  state.photos.forEach((p,i)=>{
    const d=document.createElement('div'); d.className='photo-item';
    d.innerHTML=`<div class="photo-thumb"><img src="${photoSrc(p)}" alt="">
      <button type="button" class="rm" aria-label="Remove photo">×</button></div>
      <button type="button" class="cut-btn${p.useCutout?' active':''}">${p.busy?'Cutting out…':p.useCutout?'✂ Cutout on':'✂ Cut out subject'}</button>
      <button type="button" class="crop-btn${p.useCrop?' active':''}">${p.useCrop?'▣ Cropped':'▣ Crop borders'}</button>
      <button type="button" class="free-btn">✏️ Freeform</button>
      <button type="button" class="grade-btn${p.useGrade?' active':''}">${p.useGrade?'🎨 Theme colours on':'🎨 Match theme colours'}</button>`;
    d.querySelector('.rm').onclick=()=>{URL.revokeObjectURL(p.url);state.photos.splice(i,1);renderPhotoList();render();};
    d.querySelector('.cut-btn').onclick=()=>toggleCutout(p);
    d.querySelector('.crop-btn').onclick=()=>openCrop(p);
    d.querySelector('.free-btn').onclick=()=>openFree(p);
    d.querySelector('.grade-btn').onclick=()=>toggleGrade(p);
    list.appendChild(d);
  });
}
let bgRemovalLib=null;
async function toggleCutout(p){
  if(p.useCutout){p.useCutout=false;renderPhotoList();render();return;}
  if(p.cutout){p.useCutout=true;renderPhotoList();render();return;}
  p.busy=true;renderPhotoList();
  try{
    if(!bgRemovalLib){
      bgRemovalLib=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm');
    }
    const remove=bgRemovalLib.removeBackground||bgRemovalLib.default;
    const raw=await remove(p.blob,{model:'isnet_fp16',output:{format:'image/png'}});
    const blob=await cleanCutout(raw);
    p.cutout=URL.createObjectURL(blob);p.useCutout=true;
  }catch(err){
    console.error(err);
    alert('Cutout could not run on this device/browser — the framed photo still works. First use downloads a ~40 MB model, so a good connection helps.');
  }
  p.busy=false;renderPhotoList();render();
}

/* strengthen the alpha mask (kills ghosting) and trim empty borders */
async function cleanCutout(blob){
  const url=URL.createObjectURL(blob);
  try{
    const img=await loadImage(url);
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const x=c.getContext('2d');x.drawImage(img,0,0);
    const d=x.getImageData(0,0,c.width,c.height),px=d.data;
    let minX=c.width,minY=c.height,maxX=0,maxY=0;
    for(let i=0;i<px.length;i+=4){
      let a=px[i+3]/255;
      a=Math.min(1,Math.max(0,(a-0.32)/0.36));       // contrast-stretch alpha
      px[i+3]=Math.round(a*255);
      if(a>0.5){const n=i/4,xx=n%c.width,yy=(n/c.width)|0;
        if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;if(yy<minY)minY=yy;if(yy>maxY)maxY=yy;}
    }
    x.putImageData(d,0,0);
    if(maxX<=minX||maxY<=minY)return blob;
    const pad=12;
    minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);
    maxX=Math.min(c.width-1,maxX+pad);maxY=Math.min(c.height-1,maxY+pad);
    const out=document.createElement('canvas');out.width=maxX-minX+1;out.height=maxY-minY+1;
    out.getContext('2d').drawImage(c,minX,minY,out.width,out.height,0,0,out.width,out.height);
    return await new Promise(r=>out.toBlob(r,'image/png'));
  }finally{URL.revokeObjectURL(url);}
}

/* ---------- manual crop: drag borders, feathered soft merge ---------- */
let cropTarget=null,cropRect={x:.08,y:.08,w:.84,h:.84};
function drawCropRect(){
  const img=$('cropImg'),r=$('cropRect');
  r.style.left=(cropRect.x*img.clientWidth)+'px';r.style.top=(cropRect.y*img.clientHeight)+'px';
  r.style.width=(cropRect.w*img.clientWidth)+'px';r.style.height=(cropRect.h*img.clientHeight)+'px';
}
function openCrop(p){
  cropTarget=p;cropRect=p.crop?{...p.crop}:{x:.08,y:.08,w:.84,h:.84};
  const img=$('cropImg');img.src=p.url;
  $('cropModal').hidden=false;
  img.onload=drawCropRect; if(img.complete)drawCropRect();
}
$('cropCancel').onclick=()=>{$('cropModal').hidden=true;};
$('cropReset').onclick=()=>{cropRect={x:.08,y:.08,w:.84,h:.84};drawCropRect();};
(function(){
  let drag=null;
  const stage=()=>$('cropStage'),img=()=>$('cropImg');
  document.addEventListener('pointerdown',e=>{
    if($('cropModal').hidden)return;
    const h=e.target.closest('.ch'),rect=e.target.closest('#cropRect');
    if(!h&&!rect)return;
    drag={mode:h?[...h.classList].find(c=>c!=='ch'):'move',sx:e.clientX,sy:e.clientY,start:{...cropRect}};
    e.preventDefault();
  });
  document.addEventListener('pointermove',e=>{
    if(!drag)return;
    const W=img().clientWidth,H=img().clientHeight;
    const dx=(e.clientX-drag.sx)/W,dy=(e.clientY-drag.sy)/H,st=drag.start,m=drag.mode;
    let{x,y,w,h}=st;const min=.08;
    if(m==='move'){x=Math.min(1-w,Math.max(0,x+dx));y=Math.min(1-h,Math.max(0,y+dy));}
    if(m.includes('e'))w=Math.min(1-x,Math.max(min,w+dx));
    if(m.includes('s'))h=Math.min(1-y,Math.max(min,h+dy));
    if(m.includes('w')){const nx=Math.min(x+w-min,Math.max(0,x+dx));w+=x-nx;x=nx;}
    if(m.includes('n')){const ny=Math.min(y+h-min,Math.max(0,y+dy));h+=y-ny;y=ny;}
    cropRect={x,y,w,h};drawCropRect();
  });
  document.addEventListener('pointerup',()=>drag=null);
})();
$('cropApply').onclick=async()=>{
  const p=cropTarget;if(!p)return;
  const img=await loadImage(p.url);
  const sx=cropRect.x*img.naturalWidth,sy=cropRect.y*img.naturalHeight;
  const sw=cropRect.w*img.naturalWidth,sh=cropRect.h*img.naturalHeight;
  const c=document.createElement('canvas');c.width=Math.round(sw);c.height=Math.round(sh);
  const x=c.getContext('2d');
  x.filter='saturate(1.06) contrast(0.99) brightness(1.02)';
  x.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);
  x.filter='none';
  /* feathered edges so it melts into the card instead of a hard rectangle */
  const f=Math.max(14,Math.round(Math.min(c.width,c.height)*0.07));
  const mask=document.createElement('canvas');mask.width=c.width;mask.height=c.height;
  const mx=mask.getContext('2d');mx.filter=`blur(${f}px)`;mx.fillStyle='#fff';
  mx.fillRect(f,f,c.width-2*f,c.height-2*f);
  x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(p.cropped)URL.revokeObjectURL(p.cropped);
  p.cropped=URL.createObjectURL(blob);p.crop={...cropRect};p.useCrop=true;p.useCutout=false;
  $('cropModal').hidden=true;renderPhotoList();render();
};


/* ---------- freeform: draw outline (lasso) or erase brush ---------- */
let freeTarget=null,freeMode='points',freeShape='oval',freePath=[],freeDrawing=false,freeHistory=[],freePoints=[];
function freeSnapshot(){
  const c=$('freeCanvas'),copy=document.createElement('canvas');
  copy.width=c.width;copy.height=c.height;copy.getContext('2d').drawImage(c,0,0);
  freeHistory.push(copy);if(freeHistory.length>12)freeHistory.shift();
}
async function openFree(p){
  freeTarget=p;freeHistory=[];freePath=[];freePoints=[];setFreeMode('points');
  const img=await loadImage(photoSrc(p));
  const scale=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight));
  const c=$('freeCanvas');c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  $('freeModal').hidden=false;
  requestAnimationFrame(sizeFreeOverlay);
}
function sizeFreeOverlay(){
  const c=$('freeCanvas'),o=$('freeOverlay');
  o.width=c.clientWidth;o.height=c.clientHeight;
  o.style.width=c.clientWidth+'px';o.style.height=c.clientHeight+'px';
}
function setFreeMode(m){
  freeMode=m;
  $('freePoints').className=m==='points'?'primary':'';
  $('freeLasso').className=m==='lasso'?'primary':'';
  $('freeErase').className=m==='erase'?'primary':'';
  $('freeClose').hidden=m!=='points';
  $('freeHint').textContent=m==='points'
    ?'Tap points around the part you want to keep — each tap adds a corner. Then tap Close shape.'
    :m==='lasso'
    ?'Draw around the part you want to keep with your finger or mouse. Lift to close the shape.'
    :'Brush over parts to erase them. Works on the current image.';
  drawPoints();
}

function shapeBBox(pts){
  let minX=1,minY=1,maxX=0,maxY=0;
  pts.forEach(pt=>{minX=Math.min(minX,pt.x);minY=Math.min(minY,pt.y);maxX=Math.max(maxX,pt.x);maxY=Math.max(maxY,pt.y);});
  return{x:minX,y:minY,w:maxX-minX,h:maxY-minY};
}
function shapePath(ctx,b,W,H){
  const x=b.x*W,y=b.y*H,w=b.w*W,h=b.h*H;
  ctx.beginPath();
  if(freeShape==='oval')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);
  else if(freeShape==='round'){const r=Math.min(w,h)*0.16;ctx.roundRect(x,y,w,h,r);}
  else ctx.rect(x,y,w,h);
}
function drawPoints(){
  const o=$('freeOverlay');if(!o.width)return;
  const x=o.getContext('2d');x.clearRect(0,0,o.width,o.height);
  if(freeMode!=='points'||!freePoints.length)return;
  x.strokeStyle='#c2571b';x.lineWidth=3;x.lineJoin='round';x.setLineDash([8,6]);
  if(freePoints.length>1)shapePath(x,shapeBBox(freePoints),o.width,o.height);
  else{x.beginPath();freePoints.forEach((pt,i)=>i?x.lineTo(pt.x*o.width,pt.y*o.height):x.moveTo(pt.x*o.width,pt.y*o.height));}
  x.stroke();x.setLineDash([]);
  if(freePoints.length>1){x.fillStyle='rgba(194,87,27,.12)';x.fill();}
  freePoints.forEach((pt,i)=>{
    x.beginPath();x.arc(pt.x*o.width,pt.y*o.height,i===0?11:9,0,7);
    x.fillStyle=i===0?'#1faa55':'#fff';x.fill();
    x.lineWidth=3;x.strokeStyle='#c2571b';x.stroke();
  });
}
$('freePoints').onclick=()=>setFreeMode('points');
function setFreeShape(sh){freeShape=sh;
  $('shapeOval').className=sh==='oval'?'primary':'';
  $('shapeRound').className=sh==='round'?'primary':'';
  $('shapeRect').className=sh==='rect'?'primary':'';
  drawPoints();}
$('shapeOval').onclick=()=>setFreeShape('oval');
$('shapeRound').onclick=()=>setFreeShape('round');
$('shapeRect').onclick=()=>setFreeShape('rect');
$('freeLasso').onclick=()=>setFreeMode('lasso');
$('freeErase').onclick=()=>setFreeMode('erase');
$('freeUndo').onclick=()=>{
  if(freeMode==='points'&&freePoints.length){freePoints.pop();drawPoints();return;}
  const prev=freeHistory.pop();if(!prev)return;
  const c=$('freeCanvas');c.width=prev.width;c.height=prev.height;
  c.getContext('2d').drawImage(prev,0,0);sizeFreeOverlay();
};
$('freeCancel').onclick=()=>{$('freeModal').hidden=true;};
$('freeClose').onclick=()=>{
  if(freePoints.length<3){alert('Tap at least 3 points around the subject first.');return;}
  freePath=[...freePoints];applyFreePolygon();freePoints=[];drawPoints();
};

/* auto-shape: turn tapped points into a smooth organic curve (Catmull-Rom) */
function smoothClosedPath(ctx,pts){
  const n=pts.length;ctx.beginPath();
  if(n<3){pts.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));ctx.closePath();return;}
  ctx.moveTo((pts[0].x+pts[n-1].x)/2,(pts[0].y+pts[n-1].y)/2);
  for(let i=0;i<n;i++){
    const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
    ctx.bezierCurveTo(
      p1.x+(p2.x-p0.x)/6,p1.y+(p2.y-p0.y)/6,
      p2.x-(p3.x-p1.x)/6,p2.y-(p3.y-p1.y)/6,
      (p1.x+p2.x)/2,(p1.y+p2.y)/2);
  }
  ctx.closePath();
}
function applyFreePolygon(){
  freeSnapshot();
  const c=$('freeCanvas'),x=c.getContext('2d');
  const mask=document.createElement('canvas');mask.width=c.width;mask.height=c.height;
  const mx=mask.getContext('2d');
  const f=Math.max(10,Math.round(Math.min(c.width,c.height)*0.02));
  mx.filter=`blur(${f}px)`;mx.fillStyle='#fff';
  shapePath(mx,shapeBBox(freePath),c.width,c.height);
  mx.fill();
  x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);
  x.globalCompositeOperation='source-over';
}
(function(){
  const pos=e=>{const o=$('freeOverlay'),r=o.getBoundingClientRect();
    return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};};
  document.addEventListener('pointerdown',e=>{
    if($('freeModal').hidden||e.target!==$('freeOverlay'))return;
    if(freeMode==='points'){
      const pt=pos(e),o=$('freeOverlay');
      if(freePoints.length>2){
        const f0=freePoints[0];
        if(Math.hypot((pt.x-f0.x)*o.width,(pt.y-f0.y)*o.height)<28){$('freeClose').click();return;}
      }
      freePoints.push(pt);drawPoints();e.preventDefault();return;
    }
    freeDrawing=true;freePath=[pos(e)];e.preventDefault();
    if(freeMode==='erase'){freeSnapshot();eraseAt(pos(e));}
  });
  document.addEventListener('pointermove',e=>{
    if(!freeDrawing||$('freeModal').hidden)return;
    const pt=pos(e);freePath.push(pt);
    if(freeMode==='erase')eraseAt(pt);else drawFreePath();
  });
  document.addEventListener('pointerup',()=>{
    if(!freeDrawing)return;freeDrawing=false;
    if(freeMode==='lasso'&&freePath.length>8)applyFreePolygon();
    if(freeMode==='points')drawPoints();
    else $('freeOverlay').getContext('2d').clearRect(0,0,$('freeOverlay').width,$('freeOverlay').height);
  });
  function drawFreePath(){
    const o=$('freeOverlay'),x=o.getContext('2d');
    x.clearRect(0,0,o.width,o.height);
    x.strokeStyle='#c2571b';x.lineWidth=3;x.lineJoin='round';x.setLineDash([8,6]);
    x.beginPath();
    freePath.forEach((pt,i)=>i?x.lineTo(pt.x*o.width,pt.y*o.height):x.moveTo(pt.x*o.width,pt.y*o.height));
    x.closePath();x.stroke();
    x.fillStyle='rgba(194,87,27,.12)';x.fill();
  }
  function eraseAt(pt){
    const c=$('freeCanvas'),x=c.getContext('2d');
    const r=Math.max(18,Math.min(c.width,c.height)*0.045);
    x.save();x.globalCompositeOperation='destination-out';
    const g=x.createRadialGradient(pt.x*c.width,pt.y*c.height,0,pt.x*c.width,pt.y*c.height,r);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.7,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.beginPath();x.arc(pt.x*c.width,pt.y*c.height,r,0,7);x.fill();x.restore();
  }
  function applyLasso(){
    freeSnapshot();
    const c=$('freeCanvas'),x=c.getContext('2d');
    const mask=document.createElement('canvas');mask.width=c.width;mask.height=c.height;
    const mx=mask.getContext('2d');
    const f=Math.max(10,Math.round(Math.min(c.width,c.height)*0.02));
    mx.filter=`blur(${f}px)`;mx.fillStyle='#fff';mx.beginPath();
    freePath.forEach((pt,i)=>i?mx.lineTo(pt.x*c.width,pt.y*c.height):mx.moveTo(pt.x*c.width,pt.y*c.height));
    mx.closePath();mx.fill();
    x.globalCompositeOperation='destination-in';x.drawImage(mask,0,0);
    x.globalCompositeOperation='source-over';
  }
})();
$('freeApply').onclick=async()=>{
  const p=freeTarget;if(!p)return;
  const c=$('freeCanvas'),x=c.getContext('2d');
  const d=x.getImageData(0,0,c.width,c.height).data;
  let minX=c.width,minY=c.height,maxX=0,maxY=0;
  for(let i=3;i<d.length;i+=4){if(d[i]>24){const n=(i-3)/4,xx=n%c.width,yy=(n/c.width)|0;
    if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;if(yy<minY)minY=yy;if(yy>maxY)maxY=yy;}}
  let out=c;
  if(maxX>minX&&maxY>minY){out=document.createElement('canvas');
    out.width=maxX-minX+1;out.height=maxY-minY+1;
    out.getContext('2d').drawImage(c,minX,minY,out.width,out.height,0,0,out.width,out.height);}
  const blob=await new Promise(r=>out.toBlob(r,'image/png'));
  if(p.cropped)URL.revokeObjectURL(p.cropped);
  p.cropped=URL.createObjectURL(blob);p.useCrop=true;p.useCutout=false;
  $('freeModal').hidden=true;renderPhotoList();render();
};


/* ---------- match photo colours to the card theme ---------- */
const THEME_GRADE={
  birthday:{tint:'#ffd9e8',warm:1.04,sat:1.3,con:1.0},
  eid:{tint:'#2b3a67',warm:0.98,sat:1.22,con:1.12},
  christmas:{tint:'#7a1f1f',warm:1.07,sat:1.28,con:1.1},
  thanks:{tint:'#dfe8d2',warm:1.03,sat:0.82,con:0.97},
  love:{tint:'#f6c9d4',warm:1.06,sat:1.24,con:0.99},
  plain:{tint:'#d9d9d9',warm:1.0,sat:0.45,con:1.02},
};
async function gradePhoto(p){
  const g=THEME_GRADE[state.theme]||THEME_GRADE.plain;
  const img=await loadImage(photoBase(p));
  const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement('canvas');
  c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
  const x=c.getContext('2d');
  x.filter=`saturate(${g.sat}) contrast(${g.con}) brightness(1.02) sepia(${Math.max(0,(g.warm-1))*2.2})`;
  x.drawImage(img,0,0,c.width,c.height);
  x.filter='none';
  /* theme tint blended in, preserving transparency */
  const tint=document.createElement('canvas');tint.width=c.width;tint.height=c.height;
  const tx=tint.getContext('2d');tx.fillStyle=g.tint;tx.fillRect(0,0,c.width,c.height);
  tx.globalCompositeOperation='destination-in';tx.drawImage(c,0,0);
  x.globalCompositeOperation='soft-light';x.globalAlpha=1;x.drawImage(tint,0,0);
  x.globalCompositeOperation='color';x.globalAlpha=0.28;x.drawImage(tint,0,0);
  x.globalAlpha=1;x.globalCompositeOperation='source-over';
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(p.graded)URL.revokeObjectURL(p.graded);
  p.graded=URL.createObjectURL(blob);p.gradedTheme=state.theme;
}
async function toggleGrade(p){
  p.useGrade=!p.useGrade;
  if(p.useGrade)await gradePhoto(p);
  renderPhotoList();render();
}

const photoBase=p=>p.useCrop&&p.cropped?p.cropped:(p.useCutout&&p.cutout?p.cutout:p.url);
const photoSrc=p=>p.useGrade&&p.graded?p.graded:photoBase(p);
const photoSoft=p=>!!((p.useCrop&&p.cropped)||(p.useCutout&&p.cutout));

/* ---------- handwriting sample analysis (in-browser) ---------- */
$('sampleInput').addEventListener('change',async e=>{
  const file=e.target.files[0]; if(!file)return;
  const url=URL.createObjectURL(file);
  try{
    const img=await loadImage(url);
    const a=analyseHandwriting(img);
    // map analysis -> closest style + tuning
    let style, why;
    if(a.cursiveScore>0.62){ style=a.stroke>3.4?'cursive':'elegant'; why='joined-up, flowing strokes'; }
    else if(a.aspect<0.62){ style='tall'; why='tall, narrow letters'; }
    else if(a.stroke>4.2){ style='playful'; why='bold, bouncy strokes'; }
    else if(a.cursiveScore>0.42){ style='neat'; why='semi-joined everyday hand'; }
    else { style='block'; why='separate printed letters'; }
    $('hwSlant').value=Math.max(-14,Math.min(14,Math.round(a.slant)));
    $('hwSpacing').value=a.cursiveScore>0.6?1:4;
    $('hwWobble').value=a.uneven>0.55?7:4;
    $('hwSize').value=a.letterHeight>0.09?112:100;
    setStyle(style);
    const box=$('sampleResult'); box.hidden=false;
    box.innerHTML=`<img src="${url}" alt="Your handwriting sample">
      <strong>Matched: ${styleOf().label}</strong> — we detected ${why},
      a slant of about ${Math.round(a.slant)}° ${a.slant>2?'(leaning right)':a.slant<-2?'(leaning left)':'(fairly upright)'},
      and ${a.stroke>4?'a bold pen stroke':a.stroke>2.6?'a medium pen stroke':'a fine pen stroke'}.
      Slant, spacing and wobble have been tuned to your sample — adjust the sliders to taste.`;
  }catch(err){
    const box=$('sampleResult'); box.hidden=false;
    box.textContent='Could not read that image — try a clear photo of handwriting on plain paper.';
  }
  e.target.value='';
});
function analyseHandwriting(img){
  const W=480, H=Math.max(60,Math.round(W*img.height/img.width));
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,W,H);
  const data=ctx.getImageData(0,0,W,H).data;
  const ink=new Uint8Array(W*H); let inkCount=0,minX=W,maxX=0,minY=H,maxY=0;
  for(let i=0;i<W*H;i++){
    const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
    const lum=0.299*r+0.587*g+0.114*b;
    if(lum<165){ink[i]=1;inkCount++;const x=i%W,y=(i/W)|0;
      if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}
  }
  if(inkCount<200) throw new Error('no ink found');
  // connected components (letters join up in cursive -> fewer, wider components)
  const seen=new Uint8Array(W*H); let comps=0,aspectSum=0,aspectN=0,heights=[];
  const stack=[];
  for(let s=0;s<W*H;s++){
    if(!ink[s]||seen[s])continue;
    comps++; let x0=W,x1=0,y0=H,y1=0,n=0; stack.length=0; stack.push(s); seen[s]=1;
    while(stack.length){
      const p=stack.pop(),x=p%W,y=(p/W)|0;n++;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(const q of [p-1,p+1,p-W,p+W]){
        if(q<0||q>=W*H||seen[q]||!ink[q])continue;
        if(Math.abs((q%W)-x)>1)continue;
        seen[q]=1;stack.push(q);
      }
    }
    const cw=x1-x0+1,ch=y1-y0+1;
    if(n>25&&ch>6){aspectSum+=cw/ch;aspectN++;heights.push(ch);}
  }
  const aspect=aspectN?aspectSum/aspectN:0.8;
  heights.sort((a,b)=>a-b);
  const medH=heights.length?heights[heights.length>>1]:20;
  const uneven=heights.length>4?(heights[Math.floor(heights.length*0.85)]-heights[Math.floor(heights.length*0.15)])/Math.max(1,medH):0.4;
  // slant: shear that maximises column-projection variance
  let bestAngle=0,bestScore=-1;
  const pts=[];
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)if(ink[y*W+x])pts.push([x,y]);
  for(let deg=-22;deg<=22;deg+=2){
    const sh=Math.tan(deg*Math.PI/180), cols=new Float64Array(W+240);
    for(const [x,y] of pts){const cx=Math.round(x+sh*(y-(minY+maxY)/2))+120;if(cx>=0&&cx<cols.length)cols[cx]++;}
    let score=0; for(const c of cols)score+=c*c;
    if(score>bestScore){bestScore=score;bestAngle=deg;}
  }
  // stroke width ~ ink area / rough stroke length (perimeter/2)
  let perim=0;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;
    if(ink[i]&&(!ink[i-1]||!ink[i+1]||!ink[i-W]||!ink[i+W]))perim++;}
  const stroke=perim?2*inkCount/perim:3;
  const density=inkCount/Math.max(1,(maxX-minX)*(maxY-minY));
  const cursiveScore=Math.max(0,Math.min(1,(aspect-0.55)/1.5 + (density>0.16?0.12:0)));
  return {aspect,slant:-bestAngle,stroke,uneven,cursiveScore,letterHeight:medH/H,components:comps};
}

/* ---------- AI message suggestions ---------- */
const FALLBACK={
  birthday:["Wishing you a year as wonderful as you make everyone else's. Happy birthday — cake is on me next time we meet!",
            "Another year older, somehow even better. Hope your day is full of your favourite people and zero responsibilities."],
  eid:["Eid Mubarak! Wishing you and your family peace, good health and a table full of people you love.",
       "May this Eid bring you quiet moments, full hearts and sweet things in every sense. Eid Mubarak!"],
  christmas:["Merry Christmas! Hope your holidays are warm, slow and surrounded by the people who matter most.",
             "Wishing you twinkly lights, good food and a proper rest this Christmas. See you in the new year!"],
  thanks:["Thank you — truly. Your kindness made a bigger difference than you know, and I won't forget it.",
          "Just a small card for a big thank you. I'm so grateful for everything you did."],
  love:["Every ordinary day with you turns into my favourite kind of day. I love you — today and all the days after.",
        "Thank you for being my person, my calm and my chaos. Here's to us, always."],
  plain:["Just a little note to say I was thinking of you today — and it made me smile. Hope you're doing well.",
         "No occasion, no reason. Just wanted you to know you're appreciated more than you hear."],
};
$('suggestBtn').onclick=async()=>{
  const btn=$('suggestBtn'); btn.disabled=true; btn.textContent='Thinking…';
  const payload={theme:state.theme,occasion:THEMES[state.theme].occasion,
    recipient:$('recipient').value.trim(),sender:$('sender').value.trim(),
    tone:$('tone').value,length:$('length').value,keywords:$('keywords').value.trim()};
  let suggestions=null, note='';
  try{
    const r=await fetch('/api/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const j=await r.json().catch(()=>({}));
    if(r.ok&&Array.isArray(j.suggestions)&&j.suggestions.length)suggestions=j.suggestions;
    else note='AI is not connected yet (add the Llama API key in Vercel) — here are starter suggestions instead:';
  }catch(e){ note='AI is not reachable from this preview — here are starter suggestions instead:'; }
  if(!suggestions){
    const name=payload.recipient?`, ${payload.recipient}`:'';
    suggestions=FALLBACK[state.theme].map(s=>s.replace('you',`you${name}`));
  }
  const box=$('suggestions'); box.innerHTML=note?`<p class="hint">${note}</p>`:'';
  for(const s of suggestions.slice(0,3)){
    const b=document.createElement('button'); b.type='button'; b.className='suggestion'; b.textContent=s;
    b.onclick=()=>{$('message').value=s;render();save();state.face='inside';render();};
    box.appendChild(b);
  }
  btn.disabled=false; btn.textContent='✦ Suggest messages with AI';
};

/* ---------- export print-size PNGs ---------- */
function loadImage(src){return new Promise((res,rej)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=rej;i.src=src;});}
function drawCover(ctx,img,x,y,w,h){
  const s=Math.max(w/img.width,h/img.height),dw=img.width*s,dh=img.height*s;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
}
function drawContain(ctx,img,x,y,w,h){
  const s=Math.min(w/img.width,h/img.height),dw=img.width*s,dh=img.height*s;
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function wrapText(ctx,text,maxW){
  const lines=[];
  for(const para of text.split('\n')){
    let line='';
    for(const word of para.split(/\s+/).filter(Boolean)){
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=word;}else line=test;
    }
    lines.push(line);
  }
  return lines;
}
async function exportCard(kind){
  const btn=kind==='gif'?$('gifBtn'):kind==='image'?$('imageBtn'):$('downloadBtn');
  const label=btn.innerHTML; btn.disabled=true; btn.textContent='Preparing…';
  try{
    await document.fonts.ready;
    const t=state.theme; await ensureArt(t); const W=1500,H=2100,size=+$('hwSize').value/100;
    const fontName=styleOf().font.split(',')[0], ink=$('hwInk').value;
    const photoImgs=await Promise.all(state.photos.map(p=>loadImage(photoSrc(p))));
    // FRONT
    let cv=document.createElement('canvas');cv.width=W;cv.height=H;let ctx=cv.getContext('2d');
    ctx.drawImage(await loadImage(artSrc(`${t}/front-bg.jpg`)),0,0,W,H);
    const hero=await loadImage(artSrc(`${t}/hero.png`));
    const photoFirst=state.layout==='photo'&&state.photos.length;
    const heroW=photoFirst?500:state.photos.length?760:1180, heroH=heroW*hero.height/hero.width;
    ctx.drawImage(hero,photoFirst?W-heroW-50:(W-heroW)/2,photoFirst?40:70,heroW,heroH);
    ctx.fillStyle=ink;ctx.textAlign='center';
    let titlePx=Math.round(150*size);
    ctx.font=`700 ${titlePx}px ${fontName}`;
    while(ctx.measureText(THEMES[t].title).width>1300&&titlePx>60){titlePx-=6;ctx.font=`700 ${titlePx}px ${fontName}`;}
    const titleY=photoFirst?300:state.photos.length?860:1420;
    ctx.save();ctx.translate(photoFirst?120:W/2,titleY);ctx.rotate(-0.035);if(photoFirst)ctx.textAlign='left';
    ctx.fillText(THEMES[t].title,0,0);ctx.restore();
    if(state.photos.length){
      const boxes=photoFirst
        ? {1:[[150,520,1200,1420,-0.02]],
           2:[[60,560,1110,1180,-0.035],[840,1420,600,620,0.045]],
           3:[[110,500,1050,1080,-0.03],[40,1480,580,560,-0.05],[880,1420,580,560,0.04]]}
        : {1:[[360,1020,780,920,-0.026]],
           2:[[70,1080,680,860,-0.052],[750,990,680,860,0.044]],
           3:[[40,1040,640,780,-0.07],[820,960,640,780,0.052],[430,1380,640,700,-0.026]]};
      const washiRaw=await loadImage(artSrc('shared/washi-1.png'));
      const tapeTint={christmas:'#2e7d4f',eid:'#c9a227',thanks:'#8aa87a',plain:'#9a9a9a'}[t];
      let washi=washiRaw;
      if(tapeTint){
        const tc=document.createElement('canvas');tc.width=washiRaw.width;tc.height=washiRaw.height;
        const tx=tc.getContext('2d');tx.drawImage(washiRaw,0,0);
        tx.globalCompositeOperation='source-atop';tx.globalAlpha=0.55;tx.fillStyle=tapeTint;
        tx.fillRect(0,0,tc.width,tc.height);washi=tc;
      }
      boxes[state.photos.length].forEach(([bx,by,bw,bh,rot],i)=>{
        const img=photoImgs[i],mat=24;
        const sc=Math.min((bw-mat*2)/img.width,(bh-mat*2)/img.height);
        const w=img.width*sc+mat*2,h=img.height*sc+mat*2;
        const x=bx+(bw-w)/2,y=by+(bh-h)/2;
        ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(rot);
        if(photoSoft(state.photos[i])){
          ctx.shadowColor='rgba(60,45,25,.35)';ctx.shadowBlur=30;ctx.shadowOffsetY=14;
          ctx.drawImage(img,-w/2+mat,-h/2+mat,w-mat*2,h-mat*2);ctx.restore();return;
        }
        ctx.shadowColor='rgba(60,45,25,.25)';ctx.shadowBlur=40;ctx.shadowOffsetY=18;
        ctx.fillStyle='#fff';roundRect(ctx,-w/2,-h/2,w,h,26);ctx.fill();
        ctx.shadowColor='transparent';
        ctx.save();roundRect(ctx,-w/2+mat,-h/2+mat,w-mat*2,h-mat*2,16);ctx.clip();
        ctx.drawImage(img,-w/2+mat,-h/2+mat,w-mat*2,h-mat*2);ctx.restore();
        ctx.globalAlpha=0.92;
        ctx.drawImage(washi,-w*0.21,-h/2-28,w*0.42,w*0.42*220/900);
        ctx.restore();
      });
    }else if(t!=='plain'){
      ctx.drawImage(await loadImage(artSrc(`${t}/sprite-2.png`)),70,H-360,300,300);
      ctx.drawImage(await loadImage(artSrc(`${t}/sprite-6.png`)),W-370,H-380,300,300);
    }
    const frontCv=cv;
    // INSIDE
    cv=document.createElement('canvas');cv.width=W;cv.height=H;ctx=cv.getContext('2d');
    ctx.drawImage(await loadImage(artSrc(`${t}/inside-bg.jpg`)),0,0,W,H);
    const corner=await loadImage(artSrc(`${t}/corner.png`)),cs=430;
    for(const [x,y,sx,sy] of [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]]){
      ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);ctx.drawImage(corner,0,0,cs,cs);ctx.restore();
    }
    ctx.fillStyle=ink;ctx.textAlign='left';
    const msgText=$('message').value.trim();
    const fs=Math.round(88*size*(msgText.length>380?0.72:msgText.length>220?0.85:1));ctx.font=`600 ${fs}px ${fontName}`;
    let y=330;const x=210,maxW=W-420,lh=fs*1.42,wobble=+$('hwWobble').value;
    const recipient=$('recipient').value.trim(),sender=$('sender').value.trim();
    const drawLine=(ln,align='left')=>{
      ctx.save();
      const wdt=ctx.measureText(ln).width;
      const lx=align==='right'?W-x-wdt:x;
      ctx.translate(lx,y);ctx.rotate(seeded(ln+y)*wobble*0.006);
      ctx.fillText(ln,0,0);ctx.restore();y+=lh;
    };
    if(recipient){ctx.font=`700 ${Math.round(fs*1.2)}px ${fontName}`;drawLine(`Dear ${recipient},`);y+=lh*0.3;ctx.font=`600 ${fs}px ${fontName}`;}
    for(const ln of wrapText(ctx,$('message').value.trim()||'Your message here…',maxW))drawLine(ln);
    if(sender){y+=lh*0.4;drawLine(`— ${sender}`,'right');}
    const divider=await loadImage(artSrc(`${t}/divider.png`));
    ctx.drawImage(divider,300,(state.photosInside&&state.photos.length)?1540:1880,900,72);
    if(state.photosInside&&state.photos.length){
      const mat=16,maxH=370,gap=40;
      const frames=photoImgs.map(img=>{
        const sc=Math.min(maxH/img.height,560/img.width);
        return {img,w:img.width*sc+mat*2,h:img.height*sc+mat*2};
      });
      const total=frames.reduce((a,f)=>a+f.w,0)+gap*(frames.length-1);
      let px=(W-total)/2;const baseY=2030;
      for(const f of frames){
        const py=baseY-f.h;
        ctx.save();ctx.shadowColor='rgba(60,45,25,.2)';ctx.shadowBlur=26;ctx.shadowOffsetY=12;
        ctx.fillStyle='#fff';roundRect(ctx,px,py,f.w,f.h,24);ctx.fill();ctx.restore();
        ctx.save();roundRect(ctx,px+mat,py+mat,f.w-mat*2,f.h-mat*2,14);ctx.clip();
        ctx.drawImage(f.img,px+mat,py+mat,f.w-mat*2,f.h-mat*2);ctx.restore();
        px+=f.w+gap;
      }
    }
    const insideCv=cv;
    if(kind==='image'){
      const c=document.createElement('canvas');c.width=1800;c.height=1260;
      const x=c.getContext('2d');x.fillStyle='#faf7f1';x.fillRect(0,0,1800,1260);
      x.drawImage(frontCv,0,0,900,1260);x.drawImage(insideCv,900,0,900,1260);
      downloadBlob(new Blob([await canvasJpeg(c)],{type:'image/jpeg'}),'longhand-card.jpg');
    }else if(kind==='gif'){
      downloadBlob(await makeGif(frontCv,insideCv),'longhand-card.gif');
    }else{
      downloadBlob(makePdf([await canvasJpeg(frontCv),await canvasJpeg(insideCv)]),'longhand-card.pdf');
    }
  }catch(err){alert('Export hit a snag — please try again.');console.error(err);}
  btn.disabled=false;btn.innerHTML=label;
}
async function canvasJpeg(canvas){
  const blob=await new Promise(res=>canvas.toBlob(res,'image/jpeg',0.92));
  return new Uint8Array(await blob.arrayBuffer());
}
function downloadBlob(blob,name){
  const a=document.createElement('a');a.download=name;
  a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
/* minimal PDF writer: one 5x7in page per JPEG, no dependencies */
function makePdf(jpegs){
  const enc=new TextEncoder(),chunks=[];let length=0;const offsets=[];
  const push=b=>{chunks.push(b);length+=b.length;};
  const text=t=>push(enc.encode(t));
  const W=360,H=504; // 5x7 inches in points
  text('%PDF-1.4\n');
  const pageIds=jpegs.map((_,i)=>3+i*3),contentIds=jpegs.map((_,i)=>4+i*3),imageIds=jpegs.map((_,i)=>5+i*3);
  const obj=(id,body)=>{offsets[id]=length;text(`${id} 0 obj\n`);body();text('\nendobj\n');};
  obj(1,()=>text('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>text(`<< /Type /Pages /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] /Count ${jpegs.length} >>`));
  jpegs.forEach((jpg,i)=>{
    obj(pageIds[i],()=>text(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${imageIds[i]} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`));
    const stream=`q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
    obj(contentIds[i],()=>text(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`));
    obj(imageIds[i],()=>{
      text(`<< /Type /XObject /Subtype /Image /Width 1500 /Height 2100 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
      push(jpg);text('\nendstream');
    });
  });
  const xrefAt=length,count=3+jpegs.length*3;
  text(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for(let id=1;id<count;id++)text(String(offsets[id]).padStart(10,'0')+' 00000 n \n');
  text(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);
  return new Blob(chunks,{type:'application/pdf'});
}

/* ---------- animated GIF (front flips to inside) for WhatsApp ---------- */
async function makeGif(frontCv,insideCv){
  const W=540,H=756;
  const frame=(draw)=>{const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'));return c;};
  const frames=[];
  const front=frame(x=>x.drawImage(frontCv,0,0,W,H));
  const inside=frame(x=>x.drawImage(insideCv,0,0,W,H));
  frames.push({cv:front,delay:140});
  for(let i=1;i<=6;i++){ // flip: front squeezes, inside opens
    const t=i/7,frontSide=t<0.5,src=frontSide?front:inside;
    const scale=Math.abs(1-2*t);
    frames.push({cv:frame(x=>{
      x.fillStyle='#faf7f1';x.fillRect(0,0,W,H);
      const w=Math.max(2,W*scale);
      x.save();x.shadowColor='rgba(60,45,25,.3)';x.shadowBlur=24;
      x.drawImage(src,(W-w)/2,0,w,H);x.restore();
    }),delay:7});
  }
  frames.push({cv:inside,delay:220});
  return encodeGif(frames,W,H);
}
function encodeGif(frames,W,H){
  // median-cut palette from all frames (sampled)
  const samples=[];
  const datas=frames.map(f=>f.cv.getContext('2d').getImageData(0,0,W,H).data);
  for(const d of datas)for(let i=0;i<d.length;i+=4*37)samples.push([d[i],d[i+1],d[i+2]]);
  let boxes=[samples];
  while(boxes.length<256){
    let bi=-1,best=-1;
    boxes.forEach((b,i)=>{if(b.length<2)return;
      const mn=[255,255,255],mx=[0,0,0];
      for(const px of b)for(let c=0;c<3;c++){if(px[c]<mn[c])mn[c]=px[c];if(px[c]>mx[c])mx[c]=px[c];}
      const range=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]);
      if(range>best){best=range;bi=i;}});
    if(bi<0)break;
    const b=boxes.splice(bi,1)[0];
    const mn=[255,255,255],mx=[0,0,0];
    for(const px of b)for(let c=0;c<3;c++){if(px[c]<mn[c])mn[c]=px[c];if(px[c]>mx[c])mx[c]=px[c];}
    const ch=[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]].indexOf(Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]));
    b.sort((a,z)=>a[ch]-z[ch]);
    boxes.push(b.slice(0,b.length>>1),b.slice(b.length>>1));
  }
  const palette=boxes.map(b=>{
    const avg=[0,0,0];for(const px of b)for(let c=0;c<3;c++)avg[c]+=px[c];
    return avg.map(v=>Math.round(v/Math.max(1,b.length)));
  });
  while(palette.length<256)palette.push([0,0,0]);
  const cache=new Map();
  const nearest=(r,g,b)=>{
    const key=(r<<16)|(g<<8)|b;let v=cache.get(key);if(v!==undefined)return v;
    let bd=1e12;v=0;
    for(let i=0;i<256;i++){const p=palette[i],d=(r-p[0])**2+(g-p[1])**2+(b-p[2])**2;if(d<bd){bd=d;v=i;}}
    cache.set(key,v);return v;
  };
  const out=[];const pushB=b=>out.push(b&0xFF);
  const pushS=str=>{for(const ch of str)pushB(ch.charCodeAt(0));};
  const push16=v=>{pushB(v);pushB(v>>8);};
  pushS('GIF89a');push16(W);push16(H);pushB(0xF7);pushB(0);pushB(0);
  for(const p of palette){pushB(p[0]);pushB(p[1]);pushB(p[2]);}
  pushB(0x21);pushB(0xFF);pushB(11);pushS('NETSCAPE2.0');pushB(3);pushB(1);push16(0);pushB(0);
  frames.forEach((f,fi)=>{
    pushB(0x21);pushB(0xF9);pushB(4);pushB(0);push16(f.delay);pushB(0);pushB(0);
    pushB(0x2C);push16(0);push16(0);push16(W);push16(H);pushB(0);
    const d=datas[fi],indices=new Uint8Array(W*H);
    for(let i=0,j=0;i<d.length;i+=4,j++)indices[j]=nearest(d[i],d[i+1],d[i+2]);
    const compressed=lzwGif(indices,8);
    pushB(8);
    for(let i=0;i<compressed.length;i+=255){
      const chunk=compressed.subarray(i,i+255);pushB(chunk.length);
      for(const b of chunk)pushB(b);
    }
    pushB(0);
  });
  pushB(0x3B);
  return new Blob([new Uint8Array(out)],{type:'image/gif'});
}
function lzwGif(indices,minCode){
  const clear=1<<minCode,eoi=clear+1;
  let dict,next,codeSize;
  const reset=()=>{dict=new Map();for(let i=0;i<clear;i++)dict.set(String(i),i);next=eoi+1;codeSize=minCode+1;};
  reset();
  const bytes=[];let cur=0,bits=0;
  const emit=code=>{cur|=code<<bits;bits+=codeSize;while(bits>=8){bytes.push(cur&0xFF);cur>>=8;bits-=8;}};
  emit(clear);
  let prefix=String(indices[0]);
  for(let i=1;i<indices.length;i++){
    const k=indices[i],joined=prefix+','+k;
    if(dict.has(joined)){prefix=joined;continue;}
    emit(dict.get(prefix));
    if(next<4096){
      dict.set(joined,next++);
      if(next-1>=(1<<codeSize)&&codeSize<12)codeSize++;
    }else{emit(clear);reset();}
    prefix=String(k);
  }
  emit(dict.get(prefix));emit(eoi);
  if(bits>0)bytes.push(cur&0xFF);
  return new Uint8Array(bytes);
}

$('downloadBtn').onclick=()=>exportCard('pdf');
$('gifBtn').onclick=()=>exportCard('gif');
$('imageBtn').onclick=()=>exportCard('image');

/* ---------- draft autosave (text only, this browser) ---------- */
function save(){
  try{localStorage.setItem('longhand-draft',JSON.stringify({
    theme:state.theme,style:state.style,recipient:$('recipient').value,sender:$('sender').value,
    message:$('message').value,tone:$('tone').value,layout:state.layout,photosInside:state.photosInside}));}catch(e){}
}
try{
  const d=JSON.parse(localStorage.getItem('longhand-draft')||'null');
  if(d){
    if(THEMES[d.theme]){state.theme=d.theme;document.querySelectorAll('.theme-btn').forEach(x=>x.classList.toggle('active',x.dataset.theme===d.theme));}
    if(STYLES.some(s=>s.id===d.style))state.style=d.style;
    $('recipient').value=d.recipient||'';$('sender').value=d.sender||'';
    $('message').value=d.message||'';if(d.tone)$('tone').value=d.tone; if(d.layout==='photo')setLayout('photo'); if(d.photosInside){state.photosInside=true;$('photosInside').checked=true;}
    document.querySelectorAll('.style-btn').forEach(x=>x.classList.toggle('active',x.dataset.style===state.style));
  }
}catch(e){}
if(!$('message').value)
  $('message').value='Wishing you a year as wonderful as you make everyone else\'s.\nHappy birthday — cake is on me next time we meet!';
render(); ensureArt(state.theme).then(render);
