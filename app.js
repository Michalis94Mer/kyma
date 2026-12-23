'use strict';
const $=s=>document.querySelector(s),C=window.CATALOG;
const h=(tag,p={},...kids)=>{const e=document.createElement(tag);for(const k in p){if(k.startsWith('on'))e[k]=p[k];else if(k==='html')e.innerHTML=p[k];else if(p[k]!=null&&p[k]!==false)e.setAttribute(k,p[k])}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e};
const I={home:'M12 3l9 8v10h-6v-6H9v6H3V11z',find:'M10 3a7 7 0 1 0 4.200 12.600l5.100 5.100 1.900-1.900-5.100-5.100A7 7 0 0 0 10 3zm0 2.600a4.400 4.400 0 1 1 0 8.800 4.400 4.400 0 0 1 0-8.800z',mic:'M12 2a4 4 0 0 0-4 4v5a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4zM4.500 11H7a5 5 0 0 0 10 0h2.500a7.500 7.500 0 0 1-6.200 7.400V22h-2.600v-3.600A7.500 7.500 0 0 1 4.500 11z',lib:'M3 4h3v16H3zM8 4h3v16H8zM13 4.800l2.900-.8L20 19.300l-2.900.8z',down:'M4 8l8 8 8-8-2-2-6 6-6-6z',play:'M7 4v16l13-8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',next:'M5 5v14l10-7zM16 5h3v14h-3z',prev:'M19 5v14L9 12zM5 5h3v14H5z',like:'M12 21S3 14.5 3 8.5A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.500C21 14.500 12 21 12 21z',more:'M4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4z',
shuf:'M16 4l5 4-5 4V9.500h-2L8 18H3v-3h3.500l6-8.500H16zM3 6.500h5l2 3-1.800 2.500L6.500 9.500H3zM16 13l5 4-5 4v-2.500h-3.500l-2-3 1.800-2.500 1.700 2.500h2z',rep:'M7 6h9V3l5 4.500-5 4.500V9H7v4H4V9a3 3 0 0 1 3-3zM17 18H8v3l-5-4.500L8 12v3h9v-4h3v4a3 3 0 0 1-3 3z'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const key=(t,a)=>norm(t).replace(/[([].*$/,'').replace(/\b(feat|ft)\b.*$/,'').replace(/[^\p{L}\p{N}]/gu,'')+'|'+norm(a).split(/,|&| feat| ft\b| x /)[0].replace(/[^\p{L}\p{N}]/gu,'');
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const load=(k,d)=>{try{return JSON.parse(localStorage['kyma.'+k])??d}catch{return d}},save=(k,v)=>{try{localStorage['kyma.'+k]=JSON.stringify(v)}catch{}};

/* ---------- language ---------- */
let lang=load('lang','el');
const L=(k,...a)=>{const d=window.LANG[k],t=lang==='el'||!d?k:d[lang==='en'?0:1];return a.length?t.replace(/\{(\d)\}/g,(_,i)=>a[i]):t};
const statics=[];{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT),g=/[\u0370-\u03ff]/;for(let n;n=w.nextNode();){if(n.nodeType===3){if(g.test(n.data)&&n.parentNode.tagName!=='SCRIPT'){const k=n.data;statics.push(()=>n.data=L(k))}}else for(const a of ['aria-label','placeholder']){const k=n.getAttribute(a);if(k&&g.test(k))statics.push(()=>n.setAttribute(a,L(k)))}}}
const applyLang=()=>{document.documentElement.lang=lang;statics.forEach(f=>f())};applyLang();
const langPick=()=>h('label',{class:'lang'},h('span',{},L('Γλώσσα')),h('select',{onchange:e=>{lang=e.target.value;save('lang',lang);applyLang();setP(playing);modes();render();paint()}},[['el','Ελληνικά'],['en','English'],['es','Español']].map(([v,n])=>h('option',{value:v,lang:v,selected:v===lang},n))));

/* ---------- library ---------- */
const T=new Map,locals=new Map,fileFor=new Map;
let likes=new Set(load('likes',[])),lists=load('lists',[]),links=load('links',{});
for(const t of C.tracks)T.set(t.id,t);
const cat=C.tracks,albumOf=id=>C.albums.find(a=>a.id===id);
let db;const openDB=new Promise(r=>{const q=indexedDB.open('kyma',1);q.onupgradeneeded=()=>{q.result.createObjectStore('tracks',{keyPath:'id'})};q.onsuccess=()=>{db=q.result;r(db)};q.onerror=()=>r(null)});
const store=(m,f)=>new Promise((ok,no)=>{if(!db)return no(Error('no db'));const tx=db.transaction('tracks',m),q=f(tx.objectStore('tracks'));tx.oncomplete=()=>ok(q.result);tx.onerror=tx.onabort=()=>no(tx.error)});
const live=t=>/\blive\b|en vivo/i.test(t.title+' '+t.album)?'|live':'';
const full=t=>'='+norm(t.title)+'|'+norm(t.artist)+'|'+norm(t.album),loose=t=>key(t.title,t.artist)+live(t);
const index=t=>{for(const k of [full(t),loose(t)])if(!fileFor.has(k))fileFor.set(k,t.id)};
function reg(t){t.local=true;T.set(t.id,t);locals.set(t.id,t);index(t)}
function unreg(t){T.delete(t.id);locals.delete(t.id);fileFor.clear();for(const x of locals.values())index(x)}
const localOf=t=>t.local?t:locals.get(fileFor.get(full(t))??fileFor.get(loose(t)));
const ytOf=t=>links[t.id]||t.yt;
const kind=t=>localOf(t)?'file':ytOf(t)?'yt':t.preview?'pre':'none';
const KN={file:'Αρχείο',yt:'YouTube',pre:'30 δευτ.',none:'Μόνο link'};

/* ---------- tags ---------- */
const txt=(b,enc)=>{if(enc===1||enc===2){let le=enc===1;if(b[0]===0xFF&&b[1]===0xFE)b=b.subarray(2);else if(b[0]===0xFE&&b[1]===0xFF){b=b.subarray(2);le=false}return new TextDecoder(le?'utf-16le':'utf-16be').decode(b).split('\0')[0]}
 if(enc===3)return new TextDecoder().decode(b).split('\0')[0];
 let hi=0,al=0;for(const c of b){if(c>=0xB8)hi++;else if(c>64&&c<123)al++}return new TextDecoder(hi>al?'windows-1253':'windows-1252').decode(b).split('\0')[0]};
async function tags(f){const o={},hd=new Uint8Array(await f.slice(0,12).arrayBuffer()),s4=(b,i)=>String.fromCharCode(...b.subarray(i,i+4)),be=(b,i)=>((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0,ss=(b,i)=>(b[i]&127)<<21|(b[i+1]&127)<<14|(b[i+2]&127)<<7|(b[i+3]&127);
 if(s4(hd,0).startsWith('ID3')){const v=hd[3];let b=new Uint8Array(await f.slice(10,10+ss(hd,6)).arrayBuffer());
  if(hd[5]&128&&v<4){const r=[];for(let i=0;i<b.length;i++){r.push(b[i]);if(b[i]===255&&b[i+1]===0)i++}b=Uint8Array.from(r)}
  let i=0;if(hd[5]&64&&v>2)i=v===4?ss(b,0):be(b,0)+4;const n=v===2?3:4,H=v===2?6:10;
  while(i+H<b.length&&b[i]){const id=String.fromCharCode(...b.subarray(i,i+n)),z=v===2?b[i+3]<<16|b[i+4]<<8|b[i+5]:v===4?ss(b,i+4):be(b,i+4),d=b.subarray(i+H,i+H+z);i+=H+z;if(!z)continue;
   const k={TIT2:'title',TT2:'title',TPE1:'artist',TP1:'artist',TALB:'album',TAL:'album'}[id];if(k)o[k]=txt(d.subarray(1),d[0]).trim();
   if(id==='APIC'||id==='PIC'){let p=1,m='image/jpeg';if(id==='PIC')p=4;else{while(d[p])p++;m=txt(d.subarray(1,p),0)||m;p++}p++;if(d[0]===1||d[0]===2){while(p<d.length&&(d[p]||d[p+1]))p+=2;p+=2}else{while(p<d.length&&d[p])p++;p++}o.cover=new Blob([d.slice(p)],{type:m})}}}
 else if(s4(hd,4)==='ftyp'){let p=0;while(p<f.size){const a=new Uint8Array(await f.slice(p,p+16).arrayBuffer());if(a.length<8)break;let z=be(a,0);if(z===1&&a.length>15)z=be(a,8)*2**32+be(a,12);if(!z)z=f.size-p;if(z<8)break;
   if(s4(a,4)==='moov'){const b=new Uint8Array(await f.slice(p,p+z).arrayBuffer()),walk=(s,e,path)=>{for(let i=s;i+8<=e;){const n=be(b,i),t=s4(b,i+4);if(n<8)break;if(path.length&&t===path[0])walk(i+8+(t==='meta'?4:0),Math.min(e,i+n),path.slice(1));else if(!path.length){const k={'©nam':'title','©ART':'artist','©alb':'album',covr:'cover'}[t],d=b.slice(i+24,i+8+be(b,i+8));if(k)o[k]=k==='cover'?new Blob([d]):new TextDecoder().decode(d)}i+=n}};walk(8,b.length,['udta','meta','ilst']);break}p+=z}}
 else if(s4(hd,0)==='fLaC'){let p=4;for(;;){const a=new Uint8Array(await f.slice(p,p+4).arrayBuffer());if(a.length<4)break;const z=a[1]<<16|a[2]<<8|a[3],t=a[0]&127;if(t===4||t===6){const buf=await f.slice(p+4,p+4+z).arrayBuffer(),v=new DataView(buf),b=new Uint8Array(buf),D=new TextDecoder;
   if(t===4){let i=4+v.getUint32(0,true),n=v.getUint32(i,true);i+=4;while(n--){const l=v.getUint32(i,true),[k,...r]=D.decode(b.subarray(i+4,i+4+l)).split('=');i+=4+l;const x=k.toLowerCase();if(['title','artist','album'].includes(x)&&!o[x])o[x]=r.join('=')}}
   else{let i=4;const ml=v.getUint32(i),m=D.decode(b.subarray(i+4,i+4+ml));i+=4+ml;i+=4+v.getUint32(i)+16;o.cover=new Blob([b.slice(i+4,i+4+v.getUint32(i))],{type:m})}}p+=4+z;if(a[0]&128)break}}
 return o}
async function peaks(f){if(f.size>8e7)return null;const c=new OfflineAudioContext(1,1,8000),b=await c.decodeAudioData(await f.arrayBuffer()),d=b.getChannelData(0),n=400,s=d.length/n,o=new Uint8Array(n);let mx=.01;const r=[];for(let i=0;i<n;i++){let m=0;for(let j=Math.floor(i*s);j<(i+1)*s;j+=4)m+=d[j]*d[j]||0;m=Math.sqrt(m/(s/4));r.push(m);mx=Math.max(mx,m)}r.forEach((v,i)=>o[i]=v/mx*255);return o}
const probe=f=>new Promise((ok,no)=>{const a=new Audio,u=URL.createObjectURL(f),end=(g,v)=>{URL.revokeObjectURL(u);g(v)};a.preload='metadata';a.onloadedmetadata=()=>end(ok,a.duration);a.onerror=()=>end(no,Error('format'));a.src=u});
async function importFiles(fs){fs=[...fs].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|flac|wav|ogg|opus)$/i.test(f.name));if(!fs.length)return toast(L('Δεν βρήκα αρχεία ήχου εκεί.'));
 await openDB;navigator.storage?.persist?.();let ok=0,dup=0;const bad=[];
 for(const f of fs){if([...locals.values()].some(t=>t.fname===f.name&&t.size===f.size)){dup++;continue}
  try{toast(L('Προσθέτω {0} από {1}…',ok+1,fs.length),null,60000);const dur=await probe(f);let g={};try{g=await tags(f)}catch{}
   const base=f.name.replace(/\.[^.]+$/,'').replace(/^\d+[\s.\-_]+/,''),m=base.split(' - ');
   const t={id:'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),title:g.title||(m.length>1?m.slice(1).join(' - '):base),artist:g.artist||(m.length>1?m[0]:L('Άγνωστος καλλιτέχνης')),album:g.album||'',dur,fname:f.name,size:f.size,blob:f,cover:g.cover||null,at:Date.now()};
   await store('readwrite',s=>s.put(t));reg(t);ok++;peakQ.push(t)}catch(e){bad.push(f.name)}}
 runPeaks();go({v:'files'});toast(ok?L('Μπήκαν {0} τραγούδια.',ok)+(bad.length?' '+L('Δεν διαβάστηκαν: {0}.',bad.length):''):dup?L('Τα έχεις ήδη στη βιβλιοθήκη.'):L('Δεν μπόρεσα να αποθηκεύσω αυτά τα αρχεία.'))}
const peakQ=[];let peakBusy;async function runPeaks(){if(peakBusy)return;peakBusy=true;while(peakQ.length){const t=peakQ.shift();try{t.peaks=await peaks(t.blob);if(locals.has(t.id))await store('readwrite',s=>s.put(t));draw()}catch{}}peakBusy=false}

/* ---------- covers ---------- */
const PAL=[['#ffb238','#7a2e2e'],['#ff7a66','#3b1f4a'],['#7fd1c7','#134b5f'],['#f4e3c1','#b5483a'],['#9bb8ff','#25306b'],['#ffd3c9','#94325a'],['#c7e36b','#1f5a47'],['#ffe08a','#21566b']];
const hash=s=>{let x=7;for(const c of s||'')x=(x*31+c.charCodeAt(0))>>>0;return x};const urls=new Map;
function cover(t){const l=t.title!=null&&t.id&&T.has(t.id)?localOf(t):null;if(l?.cover){if(!urls.has(l.id))urls.set(l.id,URL.createObjectURL(l.cover));return h('div',{class:'cov'},h('img',{src:urls.get(l.id),alt:''}))}
 return h('div',{class:'cov',html:art(t.album||t.name||t.title)})}
const pal=n=>PAL[hash(n)%8];
function art(n){const x=hash(n),[a,b]=PAL[x%8],[c]=PAL[(x+3+(x>>>5)%4)%8],r=k=>(x>>>k)%8;
 const wave=(y,am,w,sw,col,fill)=>{let d=`M${-w} ${y}q${w/4} ${-am*2} ${w/2} 0`;for(let k=-w/2;k<110;k+=w/2)d+=`t${w/2} 0`;return fill?`<path d="${d}V110H-60z" fill="${col}"/>`:`<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}"/>`};let g='';
 switch((x>>>9)%4){
 case 0:for(let i=0;i<4+r(3)%4;i++)g+=wave(12+i*15,4+r(6),50,3+r(i+12)%5,i%3===1?c:a);break;
 case 1:g=`<circle cx="${30+r(4)*5}" cy="38" r="${18+r(7)}" fill="${a}"/>`+wave(58,5,66,0,c,1)+wave(72,6,50,0,b,1)+wave(74,6,50,2.5,a)+wave(88,5,66,2.5,c);break;
 case 2:{const cx=r(4)<4?0:100;for(let i=7;i>0;i--)g+=`<circle cx="${cx}" cy="100" r="${i*16}" fill="${i%3===0?c:i%2?a:b}"/>`;break}
 default:for(let i=0;i<4;i++)g+=wave(26+i*19,7+r(4),i%2?66:100,0,[a,c,b,a][i],1)}
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${b}"/>${g}</svg>`}

/* ---------- playback ---------- */
const A=$('#audio');let queue=[],qi=-1,mode=null,playing=false,shuffle=load('shuf',false),repeat=load('rep',0),tok=0,objURL,vol=load('vol',80),yt,ytReady;
const cur=()=>T.get(queue[qi]);
const ytAPI=()=>ytReady??=new Promise((ok,no)=>{const fail=()=>{ytReady=null;no(Error('yt'))},tm=setTimeout(fail,12000);window.onYouTubeIframeAPIReady=()=>{yt=new YT.Player('yt',{width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,origin:location.origin},events:{onReady:()=>{clearTimeout(tm);ok(yt)},onStateChange:e=>{if(mode!=='yt')return;if(e.data===0)ended();else if(e.data===1)setP(true);else if(e.data===2)setP(false)},onError:()=>{if(mode==='yt')ytFail(L('Αυτό το βίντεο δεν παίζει εδώ μέσα.'))}}})};
 if(window.YT?.Player)window.onYouTubeIframeAPIReady();else{const s=h('script',{src:'https://www.youtube.com/iframe_api',onerror:()=>{clearTimeout(tm);s.remove();fail()}});document.head.append(s)}});
function setP(v){playing=v;$('#play').innerHTML=icon(v?'pause':'play');$('#play').setAttribute('aria-label',v?L('Παύση'):L('Αναπαραγωγή'));if('mediaSession'in navigator)navigator.mediaSession.playbackState=v?'playing':'paused'}
function stop(){A.pause();A.removeAttribute('src');try{yt?.stopVideo?.()}catch{}if(objURL)URL.revokeObjectURL(objURL);objURL=null;mode=null;setP(false)}
function stage(v){$('#ytbox').hidden=!v;$('#art').hidden=v;document.body.classList.toggle('video',v)}
const small=()=>matchMedia('(max-width:1080px)').matches;
function sheet(v){const o=document.body.classList.contains('open');if(v&&!o&&cur()){document.body.classList.add('open');history.pushState({view,sheet:1},'');draw()}else if(!v&&o)history.back()}
function ytFail(msg){const t=cur();stop();if(t?.preview){toast(msg+' '+L('Παίζω το δείγμα των 30 δευτ.'));startAudio(t.preview)}else{stage(false);toast(msg,[L('Άνοιξέ το στο YouTube'),()=>openOut(t,'yt')])}}
function startAudio(src){stage(false);mode='audio';A.src=src;A.volume=vol/100;A.play().catch(e=>{if(e.name!=='AbortError')setP(false)})}
async function start(){const t=cur();if(!t)return;const k=++tok;stop();paint();save('q',[queue.slice(0,500),qi]);const l=localOf(t);
 if(l){objURL=URL.createObjectURL(l.blob);return startAudio(objURL)}
 const y=ytOf(t);if(y){mode='yt';stage(true);if(small())sheet(true);try{await ytAPI()}catch{if(k===tok)ytFail(L('Το YouTube δεν φορτώνει τώρα.'));return}if(k!==tok)return;yt.setVolume(vol);yt.loadVideoById(y);return}
 if(t.preview)return startAudio(t.preview);stage(false);toast(L('Δεν υπάρχει ήχος για αυτό ακόμα.'),[L('Βάλε link YouTube'),()=>askLink(t)])}
const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};let base=[];
function playList(ids,i=0,sh=shuffle){base=[...ids];if(sh){const f=ids[i];queue=[f,...mix(ids.filter((_,j)=>j!==i))];qi=0}else{queue=[...ids];qi=i}start()}
function toggle(){if(!cur())return;if(!mode)return start();if(mode==='yt'){playing?yt?.pauseVideo?.():yt?.playVideo?.()}else playing?A.pause():A.play().catch(()=>{})}
function step(d){if(!queue.length)return;if(d<0&&pos()>4)return seek(0);let n=qi+d;if(n>=queue.length||n<0){if(repeat!==1)return;n=(n+queue.length)%queue.length}qi=n;start()}
function ended(){if(repeat===2)return start();if(qi<queue.length-1||repeat===1)step(1);else setP(false)}
const pos=()=>mode==='yt'?yt?.getCurrentTime?.()||0:A.currentTime||0,dur=()=>(mode==='yt'?yt?.getDuration?.():mode?A.duration:0)||0;
function seek(s){if(mode==='yt')yt?.seekTo?.(s,true);else if(mode)A.currentTime=s;draw()}
A.onplay=()=>setP(true);A.onpause=()=>{if(mode==='audio')setP(false)};A.onended=ended;A.onerror=()=>{if(mode==='audio'&&A.getAttribute('src')){setP(false);toast(localOf(cur())?L('Αυτό το αρχείο δεν παίζει.'):L('Το δείγμα δεν φορτώνει. Δες αν έχεις internet.'))}};
function paint(){const t=cur();$('#tt').textContent=t?t.title:L('Διάλεξε ένα τραγούδι');$('#ta').textContent=t?t.artist:'';$('#tart').replaceChildren(...t?[cover(t)]:[]);$('#art').replaceChildren(...t?[cover(t)]:[]);document.title=t?t.title+' · Kyma':'Kyma';$('#now').style.setProperty('--tint',t?pal(t.album||t.title)[1]:'transparent');$('#nt').textContent=t?t.title:'';$('#na').textContent=t?t.artist:'';$('#nl').hidden=!t;$('#nl').setAttribute('aria-pressed',!!t&&likes.has(t.id));
 document.querySelectorAll('.tr').forEach(r=>r.classList.toggle('on',!!t&&r.dataset.id===t.id));paintQ();draw();
 if(t&&'mediaSession'in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:t.album||''})}
function paintQ(){const up=queue.slice(qi+1,qi+31);$('#queue').replaceChildren(...up.length?up.map((id,j)=>{const t=T.get(id);return t?h('button',{class:'qi',onclick:()=>{qi+=j+1;start()}},t.title,h('small',{},t.artist)):''}):[h('p',{class:'sub'},L('Παίξε ένα άλμπουμ ή μια playlist και τα επόμενα θα φανούν εδώ.'))])}
function draw(){const c=$('#wave'),r=devicePixelRatio||1,W=c.clientWidth*r,H=c.clientHeight*r;if(!W)return;if(c.width!==W||c.height!==H){c.width=W;c.height=H}const g=c.getContext('2d'),t=cur(),p=t&&localOf(t)?.peaks,d=dur(),f=d?pos()/d:0;g.clearRect(0,0,W,H);
 if(p){const n=Math.min(p.length,Math.floor(W/(4*r))),bw=W/n;for(let i=0;i<n;i++){const v=Math.max(2*r,p[Math.floor(i*p.length/n)]/255*H*.86);g.fillStyle=i/n<f?'#ffb238':'#3c7282';g.fillRect(i*bw,(H-v)/2,bw-1.5*r,v)}}
 else{g.lineWidth=3*r;g.lineCap='round';for(const [a,b,col] of [[f*W,W,'#3c7282'],[0,f*W,'#ffb238']]){if(b-a<1)continue;g.strokeStyle=col;g.beginPath();for(let x=a;x<=b;x+=3*r)g.lineTo(x,H/2+Math.sin(x/r/16)*H*.17);g.stroke()}}
 $('#time').textContent=fmt(pos())+' / '+fmt(d);const s=$('#seek');if(document.activeElement!==s||!s.matches(':active'))s.value=f*1000;s.setAttribute('aria-valuetext',fmt(pos()))}
setInterval(()=>{if(playing)draw()},250);addEventListener('resize',draw);

/* ---------- views ---------- */
let view={v:'home'};const songs=n=>n===1?L('1 τραγούδι'):n+L(' τραγούδια');
const go=v=>{const same=v.v===view.v&&(v.v==='search'||v.id===view.id);view=v;history[same?'replaceState':'pushState']({view},'');if(v.v!=='search')$('#q').value='';render();$('#main').scrollTop=0};
addEventListener('popstate',e=>{if(document.body.classList.contains('open')){document.body.classList.remove('open');paint();return}view=e.state?.view||{v:'home'};$('#q').value=view.v==='search'?view.q:'';render();paint();$('#main').scrollTop=0});
function row(t,i,ids,o={}){const k=kind(t);return h('div',{class:'tr'+(o.num?' num':'')+(cur()?.id===t.id?' on':''),'data-id':t.id,ondblclick:e=>{if(!e.target.closest('button'))playList(ids,i)},onclick:e=>{if(innerWidth<=720&&!e.target.closest('button'))playList(ids,i)}},
 h('button',{class:'p','aria-label':L('Παίξε ')+t.title,html:(o.num?`<i>${i+1}</i>`:cover(t).outerHTML)+icon('play'),onclick:()=>cur()?.id===t.id&&mode?toggle():playList(ids,i)}),
 h('div',{},h('b',{},t.title),h('small',{},t.artist)),h('span',{class:'al'},t.album||''),h('span',{class:'src '+k},L(KN[k])),h('span',{class:'du'},fmt(t.dur)),
 h('button',{class:'ic like','aria-label':L('Αγαπημένο: ')+t.title,'aria-pressed':likes.has(t.id),html:icon('like'),onclick:e=>{likes.has(t.id)?likes.delete(t.id):likes.add(t.id);save('likes',[...likes]);e.currentTarget.setAttribute('aria-pressed',likes.has(t.id));if(view.v==='likes')render()}}),
 h('button',{class:'ic','aria-label':L('Επιλογές: ')+t.title,'aria-haspopup':'menu',html:icon('more'),onclick:e=>trackMenu(e.currentTarget,t,o)}))}
const table=(ts,o)=>{const ids=ts.map(t=>t.id);return h('div',{},ts.map((t,i)=>row(t,i,ids,o)))};
const acts=(ts,...x)=>h('div',{class:'acts'},ts.length?[h('button',{class:'btn',onclick:()=>playList(ts.map(t=>t.id),0,false)},L('Παίξε')),h('button',{class:'btn ghost',onclick:()=>{const a=ts.map(t=>t.id);playList(a,Math.floor(Math.random()*a.length),true)}},L('Τυχαία'))]:null,x);
const back=()=>h('button',{class:'back',onclick:()=>history.back()},L('‹ Πίσω'));
const head=(t,s,ts,cv,...x)=>h('div',{class:'head'},back(),cv,h('div',{},h('h1',{},t),h('p',{class:'sub'},s),acts(ts,x)));
const sec=t=>h('h2',{class:'sec'},t);
const albums=(as,shelf)=>h('div',{class:shelf?'shelf':'grid'},as.map(a=>h('button',{class:'card',onclick:()=>go({v:'album',id:a.id})},cover({album:a.name}),h('b',{},a.name),h('span',{},a.year+' · '+a.artist))));
const initials=n=>n.split(/[\s&]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const face=a=>{const [x,y]=pal(a.name);return h('div',{class:'cov face',style:`background:${x};color:${y}`},initials(a.name))};
const artistCards=(ns,shelf)=>h('div',{class:shelf?'shelf':'grid'},ns.map(a=>h('button',{class:'card art',onclick:()=>go({v:'artist',id:a.name})},face(a),h('b',{},a.name),h('span',{},a.genre))));
const genres=[...new Set(C.artists.map(a=>a.genre))];const chips=()=>h('div',{class:'tiles'},genres.map((g,i)=>h('button',{style:`background:${PAL[(i*3+1)%8][1]};--c:${PAL[(i*3+1)%8][0]}`,onclick:()=>go({v:'genre',id:g})},g)));
const songCards=ts=>h('div',{class:'shelf'},ts.map((t,i)=>h('button',{class:'card','aria-label':L('Παίξε ')+t.title,onclick:()=>playList(ts.map(x=>x.id),i)},cover(t),h('b',{},t.title),h('span',{},t.artist))));
const collabs=()=>C.collabs.map(i=>T.get(i)).filter(Boolean);const albumTracks=id=>cat.filter(t=>t.al===id);
const V={
 home(){const full=cat.filter(t=>kind(t)==='yt'||kind(t)==='file'),H=new Date().getHours(),pool=C.albums.filter(a=>!/live/i.test(a.name)&&a.year>2002),f=pool[Math.floor(Date.now()/864e5)%pool.length],[x,y]=pal(f.name),ft=albumTracks(f.id).map(t=>t.id);
  const q=(l,v,c)=>h('button',{class:'quick',onclick:()=>go(v)},c,h('span',{},l));const ic=(n,k)=>h('div',{class:'cov ico',style:`background:${PAL[k][1]};color:${PAL[k][0]}`,html:icon(n)});
  return[h('h1',{class:'hi'},H<5?L('Καλό ξενύχτι'):H<12?L('Καλημέρα'):H<19?L('Καλό απόγευμα'):L('Καλησπέρα')),
  h('div',{class:'quicks'},q(L('Αγαπημένα'),{v:'likes'},ic('like',1)),q(L('Romeo με άλλους'),{v:'collabs'},cover({name:'collabs'})),q(L('Τα αρχεία μου'),{v:'files'},ic('play',2)),...lists.slice(0,3).map(l=>q(l.name,{v:'list',id:l.id},cover({name:l.name})))),
  h('section',{class:'hero',style:`background:${y};--c:${x}`},cover({album:f.name}),h('div',{},h('p',{},L('Άλμπουμ της ημέρας')),h('h2',{},f.name),h('p',{},f.artist+' · '+f.year),h('div',{class:'acts'},h('button',{class:'btn',onclick:()=>playList(ft,0,false)},L('Παίξε')),h('button',{class:'btn ghost',onclick:()=>go({v:'album',id:f.id})},L('Δες το'))))),
  sec(L('Παίζουν ολόκληρα')),songCards(full),sec('Romeo Santos'),albums(C.albums.filter(a=>a.artist.startsWith('Romeo')),1),sec(L('Καλλιτέχνες')),artistCards(C.artists,1),sec('Aventura'),albums(C.albums.filter(a=>a.artist.startsWith('Aventura')),1),sec(L('Κατηγορίες')),chips()]},
 find(){return[sec(L('Κατηγορίες')),chips(),sec(L('Καλλιτέχνες')),artistCards(C.artists)]},
 lib(){const it=(l,sub,v,c)=>h('button',{class:'li',onclick:()=>go(v)},c,h('span',{},h('b',{},l),h('small',{},sub)));const ic=(n,k)=>h('div',{class:'cov ico',style:`background:${PAL[k][1]};color:${PAL[k][0]}`,html:icon(n)});
  return[h('h1',{class:'hi'},L('Δικά μου')),h('div',{class:'acts'},h('button',{class:'btn',onclick:()=>$('#files').click()},L('Πρόσθεσε αρχεία')),h('button',{class:'btn ghost',onclick:()=>newList()},L('Νέα playlist'))),h('div',{class:'lis'},it(L('Αγαπημένα'),songs(likes.size),{v:'likes'},ic('like',1)),it(L('Τα αρχεία μου'),songs(locals.size),{v:'files'},ic('play',2)),it(L('Romeo με άλλους'),songs(collabs().length),{v:'collabs'},cover({name:'collabs'})),...lists.map(l=>it(l.name,'Playlist · '+songs(l.ids.length),{v:'list',id:l.id},cover({name:l.name})))),langPick()]},
 collabs(){const t=collabs();return[head(L('Romeo με άλλους'),L('{0} με καλεσμένους ή σε τραγούδια άλλων.',songs(t.length)),t),table(t)]},
 artists(){return[h('h1',{},L('Καλλιτέχνες')),h('div',{style:'height:12px'}),artistCards(C.artists)]},
 artist(){const a=C.artists.find(x=>x.name===view.id),al=C.albums.filter(x=>x.artist.startsWith(a.name)),ts=cat.filter(t=>t.by===a.name),loose=ts.filter(t=>!t.al);return[head(a.name,`${a.genre} · ${songs(ts.length)}`,ts,face(a)),al.length?[sec(L('Άλμπουμ')),albums(al)]:null,loose.length?[sec(al.length?L('Singles και συνεργασίες'):L('Τραγούδια')),table(loose)]:null]},
 album(){const a=albumOf(view.id),ts=albumTracks(a.id);return[head(a.name,`${a.artist} · ${a.year} · ${songs(ts.length)}`,ts,cover({album:a.name})),table(ts,{num:1})]},
 genre(){const ns=C.artists.filter(a=>a.genre===view.id),ts=cat.filter(t=>ns.some(a=>a.name===t.by));return[head(view.id,songs(ts.length),ts),artistCards(ns),sec(L('Όλα τα τραγούδια')),table(ts)]},
 likes(){const ts=[...likes].map(i=>T.get(i)).filter(Boolean).reverse();return[head(L('Αγαπημένα'),ts.length?songs(ts.length):L('Πάτα την καρδιά σε ένα τραγούδι για να μπει εδώ.'),ts),table(ts)]},
 files(){const ts=[...locals.values()].sort((a,b)=>b.at-a.at);return ts.length?[head(L('Τα αρχεία μου'),L('{0}, παίζουν και χωρίς internet.',songs(ts.length)),ts),table(ts)]:[h('div',{class:'empty'},h('h1',{},L('Τα αρχεία μου')),h('p',{class:'sub'},L('Σύρε εδώ mp3, m4a, flac ή wav που έχεις στον υπολογιστή. Μένουν σε αυτόν τον browser και παίζουν χωρίς internet. Αν ένα είναι και στον κατάλογο, θα παίζει κι από εκεί.')),h('button',{class:'btn',onclick:()=>$('#files').click()},L('Διάλεξε αρχεία')))]},
 list(){const l=lists.find(x=>x.id===view.id);if(!l)return V.home();const ts=l.ids.map(i=>T.get(i)).filter(Boolean);return[head(l.name,ts.length?songs(ts.length):L('Άδεια ακόμα. Πρόσθεσε τραγούδια από το μενού δίπλα τους.'),ts,null,h('button',{class:'btn ghost',onclick:async()=>{const n=await ask(L('Νέο όνομα'),'',l.name,L('Αποθήκευση'));if(n){l.name=n;save('lists',lists);render()}}},L('Μετονομασία')),h('button',{class:'btn ghost',onclick:()=>{const i=lists.indexOf(l);lists.splice(i,1);save('lists',lists);go({v:'home'});toast(L('Η «{0}» διαγράφηκε.',l.name),[L('Αναίρεση'),()=>{lists.splice(i,0,l);save('lists',lists);go({v:'list',id:l.id})}])}},L('Διαγραφή'))),table(ts,{list:l})]},
 search(){const w=norm(view.q).split(/\s+/),hit=s=>w.every(x=>norm(s).includes(x)),ar=C.artists.filter(a=>hit(a.name)),al=C.albums.filter(a=>hit(a.name+' '+a.artist)),ts=[...T.values()].filter(t=>hit(t.title+' '+t.artist+' '+t.album)).slice(0,200);return ar.length+al.length+ts.length?[ts.length?[sec(L('Τραγούδια')),table(ts)]:null,ar.length?[sec(L('Καλλιτέχνες')),artistCards(ar)]:null,al.length?[sec(L('Άλμπουμ')),albums(al)]:null]:[h('h1',{},L('Δεν βρέθηκε')),h('p',{class:'sub'},L('Δοκίμασε λιγότερα γράμματα ή μόνο το όνομα του καλλιτέχνη.'))]}};
function render(){const tn=view.v==='album'?albumOf(view.id).name:view.v==='list'?lists.find(l=>l.id===view.id)?.name:['artist','genre'].includes(view.v)?view.id:view.v;$('#main').style.setProperty('--tint',['find','search'].includes(view.v)?'transparent':view.v==='home'?'#1b5266':pal(tn)[1]);document.body.dataset.v=view.v;
 const tb=(l,n,v,on)=>h('button',{'aria-current':on?'page':null,onclick:()=>go(v),html:icon(n)},h('span',{},l));$('#tabs').replaceChildren(tb(L('Αρχική'),'home',{v:'home'},view.v==='home'),tb(L('Αναζήτηση'),'find',{v:'find'},['find','search','genre','artists','album'].includes(view.v)||view.v==='artist'&&view.id!=='Romeo Santos'),tb('Romeo','mic',{v:'artist',id:'Romeo Santos'},view.v==='artist'&&view.id==='Romeo Santos'),tb(L('Δικά μου'),'lib',{v:'lib'},['lib','likes','files','list','collabs'].includes(view.v)));
 $('#view').replaceChildren(...V[view.v]().flat(3).filter(Boolean));const b=(l,v)=>h('button',{'aria-current':view.v===v.v&&view.id===v.id?'page':null,onclick:()=>go(v)},l);
 $('#nav').replaceChildren(b(L('Αρχική'),{v:'home'}),b(L('Κατηγορίες'),{v:'find'}),b(L('Καλλιτέχνες'),{v:'artists'}),b('Romeo Santos',{v:'artist',id:'Romeo Santos'}),b(L('Romeo με άλλους'),{v:'collabs'}),h('h3',{},L('Δικά μου')),b(L('Αγαπημένα'),{v:'likes'}),b(L('Τα αρχεία μου'),{v:'files'}),h('h3',{},'Playlists'),...lists.map(l=>b(l.name,{v:'list',id:l.id})),h('button',{onclick:()=>newList()},L('+ Νέα playlist')),langPick())}

/* ---------- menus, dialogs ---------- */
let tt;function toast(m,a,ms=5000){const e=$('#toast');clearTimeout(tt);e.replaceChildren(m,...a?[h('button',{onclick:()=>{e.classList.remove('show');a[1]()}},a[0])]:[]);e.classList.add('show');tt=setTimeout(()=>e.classList.remove('show'),ms)}
const ask=(t,p,v,ok)=>new Promise(r=>{const d=$('#dlg'),i=d.querySelector('input');d.querySelector('h2').textContent=t;d.querySelector('p').textContent=p;i.value=v||'';i.setAttribute('aria-label',t);d.querySelector('[value=ok]').textContent=ok;d.returnValue='no';d.onclose=()=>r(d.returnValue==='ok'?i.value.trim():null);i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();d.close('ok')}};d.showModal();i.select()});
async function newList(t){const n=await ask(L('Νέα playlist'),'','',L('Δημιουργία'));if(!n)return;const l={id:'p'+Date.now(),name:n,ids:t?[t.id]:[]};lists.push(l);save('lists',lists);t?(render(),toast(L('Μπήκε στην «{0}».',n))):go({v:'list',id:l.id})}
async function askLink(t){const s=await ask(L('Link YouTube'),L('Άνοιξε το τραγούδι στο YouTube, αντέγραψε το link και βάλ’ το εδώ. Θα παίζει ολόκληρο μέσα στο Kyma.'),links[t.id]?'https://youtu.be/'+links[t.id]:'',L('Αποθήκευση'));if(s===null)return;const m=s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);if(!s)delete links[t.id];else if(m)links[t.id]=m[1];else return toast(L('Αυτό δεν μοιάζει με link από YouTube.'));save('links',links);render();if(m)playList([t.id])}
const openOut=(t,w)=>{const q=encodeURIComponent(t.title+' '+t.artist);window.open(w==='yt'?(ytOf(t)?'https://www.youtube.com/watch?v='+ytOf(t):'https://www.youtube.com/results?search_query='+q):w==='sp'?'https://open.spotify.com/search/'+q:t.url,'_blank','noopener')};
function trackMenu(btn,t,o){const m=$('#menu'),it=(l,f)=>h('button',{role:'menuitem',onclick:()=>{closeMenu();f()}},l);
 m.replaceChildren(...[it(L('Παίξε μετά'),()=>{if(!cur())return playList([t.id]);queue.splice(qi+1,0,t.id);paintQ();toast(L('Παίζει αμέσως μετά.'))}),
 ...lists.map(l=>it(L('Βάλε στην «{0}»',l.name),()=>{if(!l.ids.includes(t.id))l.ids.push(t.id);save('lists',lists);toast(L('Μπήκε στην «{0}».',l.name))})),it(L('Βάλε σε νέα playlist'),()=>newList(t)),
 o.list&&it(L('Βγάλ’ το από την playlist'),()=>{o.list.ids=o.list.ids.filter(i=>i!==t.id);save('lists',lists);render()}),
 !t.local&&it(links[t.id]?L('Άλλαξε το link YouTube'):L('Βάλε link YouTube'),()=>askLink(t)),it(L('Άνοιξε στο YouTube'),()=>openOut(t,'yt')),it(L('Άνοιξε στο Spotify'),()=>openOut(t,'sp')),t.url&&it(L('Άνοιξε στο Apple Music'),()=>openOut(t,'am')),
 t.local&&it(L('Διαγραφή από το Kyma'),async()=>{if(cur()&&localOf(cur())===t){stop();draw()}try{await store('readwrite',s=>s.delete(t.id))}catch{return toast(L('Δεν διαγράφηκε. Δοκίμασε ξανά.'))}unreg(t);render();toast(L('Διαγράφηκε από το Kyma.'),[L('Αναίρεση'),async()=>{await store('readwrite',s=>s.put(t));reg(t);render()}])})].filter(Boolean));
 m.hidden=false;const r=btn.getBoundingClientRect();m.style.left=Math.max(8,r.right-248)+'px';m.style.top=Math.max(8,Math.min(r.bottom+4,innerHeight-m.offsetHeight-8))+'px';m.opener=btn;m.firstChild.focus()}
function closeMenu(){const m=$('#menu');if(m.hidden)return;m.hidden=true;m.opener?.focus()}
addEventListener('pointerdown',e=>{if(!e.target.closest('#menu'))closeMenu()});$('#main').addEventListener('scroll',()=>closeMenu());
$('#menu').onkeydown=e=>{const b=[...$('#menu').children],i=b.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length].focus()}};

/* ---------- wiring ---------- */
for(const [i,n] of [['#prev','prev'],['#next','next'],['#shuf','shuf'],['#rep','rep']])$(i).innerHTML=icon(n);
$('#nl').innerHTML=icon('like');$('#nl').onclick=()=>{const t=cur();likes.has(t.id)?likes.delete(t.id):likes.add(t.id);save('likes',[...likes]);$('#nl').setAttribute('aria-pressed',likes.has(t.id));render()};
$('#down').innerHTML=icon('down');$('#down').onclick=()=>sheet(false);$('.info').onclick=()=>{if(small())sheet(!document.body.classList.contains('open'))};
history.replaceState({view},'');if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('load',()=>{if(navigator.onLine)setTimeout(()=>ytAPI().catch(()=>{}),1500)});
$('#play').onclick=toggle;$('#next').onclick=()=>step(1);$('#prev').onclick=()=>step(-1);
$('#shuf').onclick=()=>{shuffle=!shuffle;save('shuf',shuffle);const c=queue[qi];if(c){if(shuffle)queue=[...queue.slice(0,qi+1),...mix(queue.slice(qi+1))];else if(base.includes(c)){queue=[...base];qi=base.indexOf(c)}}modes();paintQ()};
$('#rep').onclick=()=>{repeat=(repeat+1)%3;save('rep',repeat);modes();toast([L('Χωρίς επανάληψη'),L('Επανάληψη όλων'),L('Επανάληψη αυτού')][repeat],null,1800)};
function modes(){$('#shuf').setAttribute('aria-pressed',shuffle);$('#rep').setAttribute('aria-pressed',repeat>0);$('#rep').setAttribute('aria-label',[L('Επανάληψη: όχι'),L('Επανάληψη: όλα'),L('Επανάληψη: ένα')][repeat])}
$('#seek').oninput=e=>{const d=dur();if(d)seek(e.target.value/1000*d)};$('#vol').value=vol;$('#vol').oninput=e=>{vol=+e.target.value;save('vol',vol);A.volume=vol/100;yt?.setVolume?.(vol)};
$('#q').oninput=e=>{const q=e.target.value;q.trim()?go({v:'search',q}):go({v:'find'})};
$('#add').onclick=()=>$('#files').click();$('#files').onchange=e=>{importFiles(e.target.files);e.target.value=''};
let dg=0;const isF=e=>e.dataTransfer?.types.includes('Files');addEventListener('dragenter',e=>{if(isF(e)){dg++;document.body.classList.add('drag')}});addEventListener('dragleave',e=>{if(isF(e)&&--dg<=0){dg=0;document.body.classList.remove('drag')}});addEventListener('dragover',e=>{if(isF(e))e.preventDefault()});
addEventListener('drop',async e=>{if(!isF(e))return;e.preventDefault();dg=0;document.body.classList.remove('drag');const out=[],rd=async n=>{if(n.isFile)out.push(await new Promise((a,b)=>n.file(a,b)));else{const r=n.createReader();for(;;){const x=await new Promise((a,b)=>r.readEntries(a,b));if(!x.length)break;for(const y of x)await rd(y)}}};for(const n of [...e.dataTransfer.items].map(i=>i.webkitGetAsEntry?.()).filter(Boolean))await rd(n);importFiles(out)});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#menu').hidden)return closeMenu();return sheet(false)}if(e.metaKey||e.ctrlKey||e.altKey||$('#dlg').open||e.target.closest('input:not([type=range]),button'))return;if(e.key===' '){e.preventDefault();toggle()}else if(e.key==='/'){e.preventDefault();$('#q').focus()}else if(e.shiftKey&&e.key==='ArrowRight')step(1);else if(e.shiftKey&&e.key==='ArrowLeft')step(-1)});
if('mediaSession'in navigator)for(const [k,f] of [['play',toggle],['pause',toggle],['nexttrack',()=>step(1)],['previoustrack',()=>step(-1)]])try{navigator.mediaSession.setActionHandler(k,f)}catch{}
setP(false);modes();render();paint();
openDB.then(()=>store('readonly',s=>s.getAll())).then(a=>{a.forEach(t=>{reg(t);if(!t.peaks)peakQ.push(t)});const [q,i]=load('q',[[],-1]);if(!queue.length){queue=q.filter(x=>T.has(x));qi=queue.indexOf(q[i]);base=[...queue]}render();paint();runPeaks()}).catch(()=>toast(L('Ο browser δεν αφήνει αποθήκευση, οπότε τα αρχεία σου δεν θα μείνουν.')));
