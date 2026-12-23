const $ = id => document.getElementById(id);
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
// Covers: w/h of the cropped scan, numeral x/y/size in %, gold tone, cloth colour, standing height.
const VOL = [
  [357,573,51.4,49.7,18.1,'#ebcb85','#1c2c50',1.02],[389,568,54,52.1,14.5,'#ffe3a6','#8c2320',.98],
  [353,546,53.2,49.9,16.1,'#ecd293','#434f47',.96],[354,547,53.2,48.4,14.6,'#f5cf82','#45427c',.97],
  [377,574,53.2,48.2,18.8,'#ebcd83','#2b2d20',.99],[358,597,53.5,48.9,15.9,'#f2d489','#3d3b68',1.03],
  [374,553,53.4,49.5,17.3,'#ffe4a0','#5f2a25',1],[367,542,55.6,50,13.1,'#f5d798','#39433f',.98],
  [423,551,54.8,46.5,14.2,'#f9d98b','#633a27',.95],[383,560,53.7,46.3,15.2,'#f3d889','#382530',1],
  [383,549,52.4,49.2,15.3,'#f4d693','#3f3029',.99],[380,555,59,48.8,12.9,'#f0d792','#242d53',1.01]
].map(([w,h,x,y,s,tone,cloth,scale]) => ({ar:w/h,x,y,s,tone,cloth,scale}));

const roman = n => [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((o,[v,r]) => { while(n>=v){o+=r;n-=v} return o }, '');
const pad = n => String(n).padStart(2,'0');
const key = (y,m,d) => `${String(y).padStart(4,'0')}-${pad(m)}-${pad(d)}`;
const parts = k => k.split('-').map(Number);           // date-only, never through UTC
const monthLen = (y,m) => new Date(y,m,0).getDate();
const weekday = (y,m,d) => new Date(y,m-1,d).getDay();
const longDate = k => { const [y,m,d]=parts(k); return `${DAYS[weekday(y,m,d)]}, ${d} ${MONTHS[m-1]} ${y}` };
const today = () => { const t=new Date(); return key(t.getFullYear(),t.getMonth()+1,t.getDate()) };
const shift = (k,n) => { const [y,m,d]=parts(k), t=new Date(y,m-1,d+n); return key(t.getFullYear(),t.getMonth()+1,t.getDate()) };
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const link = k => { const [y,m,d]=parts(k); return `#/${y}/${m}/${d}` };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 899px)');

/* Store */
const STORE = 'my-journal-v1';
const SAMPLES = [
  ['01-01','A clean first page','The house was quiet until ten. I made coffee, opened the window for a minute, and decided this year would be written down.'],
  ['01-18','Snow on the ledge','It lasted an hour. Long enough to photograph badly and remember well.'],
  ['02-14','Dinner at home','We burned the first batch and ate the second standing up.'],
  ['03-09','First warm day','Walked home the long way without a coat.'],
  ['03-23','Crown Finishing','Tested the training scene in the headset today. The hand positions finally feel natural, and the guide no longer talks over the first step.\n\nNext: make the tool easier to pick up.'],
  ['04-05','Rain, all of it','Stayed in and read two hundred pages.'],
  ['05-21','The market','Cherries are back.'],['06-16','Late light','Still bright at nine. Nobody wanted to go in.'],
  ['07-04','A slow Saturday','Did nothing on purpose.'],['08-12','By the water','Swam before breakfast. Cold enough to laugh.'],
  ['09-07','New notebook','The old one is full, which feels like an achievement.'],['10-31','Paper lanterns','Eleven visitors at the door and one very small ghost.'],
  ['11-15','Soup weather','The windows fogged up and stayed that way.'],
  ['12-04','The tree is crooked','We have agreed to like it.'],['12-13','Letters','Wrote four, posted three.'],
  ['12-20','The shortest days','The lamps were on by four. I like how the evenings gather everyone into one room.\n\nTomorrow the light starts coming back, a minute at a time.']
];
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let entries, saveOK = true;
try { entries = JSON.parse(localStorage.getItem(STORE)) } catch {}
if (!Array.isArray(entries)) {
  const y = today().slice(0,4);
  entries = SAMPLES.map(([d,title,body]) => ({id:uid(),date:`${y}-${d}`,title,body,sample:true}));
}
function persist(){
  try { localStorage.setItem(STORE, JSON.stringify(entries.filter(e => e.title.trim()||e.body.trim()))); saveOK = true }
  catch { saveOK = false }
  const s=$('saved'); if(s) s.textContent = saveOK ? 'Saved on this device' : 'Not saved. Browser storage is full or blocked.';
}
let timer; const saveSoon = () => { clearTimeout(timer); $('saved').textContent='Saving'; timer=setTimeout(persist,350) };
addEventListener('pagehide', () => { clearTimeout(timer); persist() });
const written = e => e.title.trim()||e.body.trim();
const on = k => entries.filter(e => e.date===k);
const has = k => entries.some(e => e.date===k && written(e));
const inMonth = (y,m) => entries.filter(e => e.date.startsWith(key(y,m,1).slice(0,8)) && written(e)).sort((a,b) => a.date.localeCompare(b.date));
const chapters = (y,m) => new Set(inMonth(y,m).map(e => e.date)).size;

/* Shared pieces */
const coverVars = m => { const v=VOL[m-1]; return `--img:url(covers/${pad(m)}.jpg);--ar:${v.ar};--nx:${v.x}%;--ny:${v.y}%;--ns:${v.s};--tone:${v.tone};--cloth:${v.cloth};--scale:${v.scale}` };
const paint = (el,m) => coverVars(m).split(';').forEach(p => { const i=p.indexOf(':'); el.style.setProperty(p.slice(0,i),p.slice(i+1)) });
function calendar(y,m,cell){
  const lead=(weekday(y,m,1)+6)%7;
  return `<div class="cal">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>`<span aria-hidden="true">${d}</span>`).join('')}${
    Array.from({length:monthLen(y,m)},(_,i)=>cell(i+1,i?'':`style="grid-column:${lead+1}"`)).join('')}</div>`;
}
const marks = k => (has(k)?' data-has':'')+(k===today()?' data-today':'');
const spoken = k => `${longDate(k)}${has(k)?', written':''}${k===today()?', today':''}`;

/* Shelf: twelve books stand as spines. The one in front turns to show its cover. */
const plural = c => c ? `${c} chapter${c>1?'s':''}` : 'No chapters yet';
// Spine width and height against the shelf height, and lean in degrees.
const SPINE = [[.165,.97],[.185,.92],[.14,.88,-5],[.155,.94],[.135,.96],[.18,1],[.15,.95,4.5],[.19,.91],[.165,.87],[.145,.97,-4],[.17,.93],[.195,.99]];
let shelfHTML = '', year = +today().slice(0,4), books = [];
function drawShelf(){
  $('year').textContent = year;
  $('writeToday').href = link(today());
  $('sampleNote').hidden = !entries.some(e => e.sample);
  const counts = MONTHS.map((_,i) => chapters(year,i+1));
  $('yearCount').textContent = plural(counts.reduce((a,b) => a+b));
  const html = MONTHS.map((n,i) => `<li><a class="book" id="book${i+1}" draggable="false" href="#/${year}/${i+1}" style="${coverVars(i+1)}" aria-label="${n} ${year}, volume ${i+1}, ${plural(counts[i])}"><span class="cover"><i aria-hidden="true">${roman(i+1)}</i><b class="shade"></b></span><span class="spine" aria-hidden="true"><span>${n}</span><b class="shade"></b></span></a></li>`).join('');
  if (html === shelfHTML) return;   // rebuilding mid-close drops frames
  $('books').innerHTML = shelfHTML = html;
  books = [...document.querySelectorAll('#books .book')].map((el,i) => ({el, cover:el.children[0], spine:el.children[1], o:books[i]?.o ?? +(i===front), v:0}));
  measure();
}
let front = parts(today())[1]-1, dir = -1, going = !calm(), rest = 0, last = 0, still = false;
const mouse = matchMedia('(hover:hover)');
const covered = () => page || !$('stage').hidden;
const held = () => (mouse.matches && $('rack').matches(':hover')) || $('rack').querySelector(':focus-visible');
let point = null, shift0 = 0, queued = -1;   // cursor {i,x,t} on the shelf, row nudge that keeps its book under it, book to open once turned
const show = i => { front = Math.min(11,Math.max(0,i)); rest = 0; still = false; if (front!==queued) queued = -1 };
const snap = i => { show(i); books.forEach((b,n) => { b.o=+(n===front); b.v=0 }); place() };

function measure(){
  let H = Math.min($('rack').clientHeight*.95, innerWidth*1.1, 680);
  // Row length per unit of height with the widest cover showing. Fit all twelve unless that would shrink them too far.
  const row = SPINE.reduce((n,[t,h,lean=0]) => n+t+h*Math.sin(Math.abs(lean)*Math.PI/180),0) + Math.max(...SPINE.map(([t,h],i) => h*VOL[i].ar-t));
  const fit = (innerWidth-2*Math.min(48,innerWidth*.04)-36)/row;
  if (fit>H*.7) H=Math.min(H,fit);
  books.forEach((b,i) => {
    const [t,h,lean=0] = SPINE[i];
    b.h=Math.round(H*h); b.t=Math.round(H*t); b.w=Math.round(b.h*VOL[i].ar); b.lean=lean; b.el.style.height=b.h+'px';
    b.cover.style.cssText=`width:${b.w}px;height:${b.h}px`;
    b.spine.style.cssText=`width:${b.t}px;height:${b.h}px;--t:${b.t}px`;
  });
  place();
}
/* Lay the row out from how far each book has turned (o: 0 spine, 1 cover). Both faces hinge on their shared edge. */
function place(dt=0){
  let x=0, sum=0, mid=0; const W=innerWidth, edge=Math.min(48,W*.04);
  for (const b of books) {
    const o=Math.min(1,Math.max(0,b.o)), a=o*Math.PI/2, tilt=b.lean*(1-o), slack=b.h*Math.sin(Math.abs(tilt)*Math.PI/180);
    b.a=a; b.hinge=b.t*Math.cos(a); b.f=b.hinge+b.w*Math.sin(a); b.tilt=tilt; b.x=x+(tilt<0?slack:0);
    x+=b.f+slack+3; sum+=o; mid+=o*(b.x+b.f/2);
  }
  x-=3;
  let off = x<=W-2*edge ? (W-x)/2 : Math.min(edge,Math.max(W-edge-x,W/2-mid/(sum||1)));
  if (dt) {   // smallest nudge that leaves the hovered book under the cursor
    const end=off<0||x+off>W, b=point&&point.i===front&&!(end&&(point.x<80||point.x>W-80))?books[front]:null, m=b?Math.min(12,b.f/3):0;
    const to=b ? Math.min(point.x-m-b.x-off,Math.max(point.x+m-b.x-b.f-off,0)) : 0;
    shift0+=(to-shift0)*(1-Math.exp(-dt*(b?14:4))); if (Math.abs(to-shift0)<.1) shift0=to; else still=false;
  }
  off+=shift0;
  for (const b of books) {
    const d=b.a*180/Math.PI;
    b.el.style.width=b.f+'px'; b.el.style.transformOrigin=b.tilt<0?'0 100%':'100% 100%';
    b.el.style.transform=`translateX(${off+b.x}px) rotate(${b.tilt}deg)`;
    b.spine.style.left=b.hinge-b.t+'px'; b.cover.style.left=b.hinge+'px';
    b.spine.style.transform=d<.05?'none':`rotateY(${-d}deg)`; b.cover.style.transform=d>89.95?'none':`rotateY(${90-d}deg)`;
    b.spine.style.visibility=d>89?'hidden':''; b.cover.style.visibility=d<1?'hidden':'';
    b.spine.lastChild.style.opacity=.55*Math.sin(b.a); b.cover.lastChild.style.opacity=.55*Math.cos(b.a);
  }
}
requestAnimationFrame(function tick(now){
  const dt=Math.min(.033,(now-last)/1000); last=now;
  if (covered()) { point=null; queued=-1 }
  else {
    if (point && point.i!==front && now-point.t>50) show(point.i);
    if (going && !held() && (rest+=dt)>3.4) { if (front+dir>11||front+dir<0) dir=-dir; show(front+dir) }
    if (!still) {
      still=true;
      books.forEach((b,i) => { const to=+(i===front);
        b.v+=(49*(to-b.o)-14*b.v)*dt; b.o+=b.v*dt;             // a spring that settles without a bounce
        if (calm() || (Math.abs(to-b.o)<.0005&&Math.abs(b.v)<.005)) { b.o=to; b.v=0 } else still=false });
      place(dt);
      if (queued>=0 && books[queued].o>.92) { const i=queued; queued=-1; location.hash=`#/${year}/${i+1}` }
    }
  }
  requestAnimationFrame(tick);
});
addEventListener('resize', measure);

const label = () => { $('browse').textContent = going ? 'Pause the books' : 'Play the books' };
$('browse').onclick = () => { going=!going; rest=0; label() };
label();

/* Point at a book to turn it, click to open it. On touch: tap to turn, tap again to open, swipe to move along. */
const bookAt = e => { const a=e.target.closest?.('.book'); return a ? +a.id.slice(4)-1 : -1 };
let grab = null, dragged = false, touch = false;
$('rack').addEventListener('pointerdown', e => {
  dragged=false; touch=e.pointerType!=='mouse'; if (!touch) return;
  grab={x:e.clientX,from:front}; point=null; if (going) { going=false; label() }
});
$('rack').addEventListener('pointermove', e => {
  if (e.pointerType==='touch') return;
  const i=bookAt(e); if (i<0) { point=null; still=false; return }
  point={i, x:e.clientX, t:point?.i===i?point.t:e.timeStamp};
});
$('rack').addEventListener('pointerleave', () => { point=null; still=false; rest=0 });
addEventListener('pointermove', e => {
  if (!grab) return; const dx=e.clientX-grab.x;
  if (Math.abs(dx)>10) dragged=true;
  if (dragged) { const to=Math.min(11,Math.max(0,grab.from-Math.round(dx/70))); if (to!==front) show(to) }
});
['pointerup','pointercancel'].forEach(t => addEventListener(t, () => { grab=null }));
$('rack').addEventListener('click', e => {
  const i=bookAt(e); if (dragged && e.detail) { e.preventDefault(); return }
  if (i<0 || !e.detail || e.metaKey || e.ctrlKey) return;
  if (i!==front || (!touch && books[i].o<.92)) { e.preventDefault(); show(i); if (!touch) queued=i }
});
$('rack').addEventListener('focusin', e => { const i=bookAt(e); if (i>=0 && e.target.matches(':focus-visible')) { point=null; show(i) } });
$('rack').addEventListener('keydown', e => { const n={ArrowLeft:-1,ArrowRight:1}[e.key], i=bookAt(e); if (n && books[i+n]) { e.preventDefault(); books[i+n].el.focus() } });
let push = 0, turned = 0;
$('shelf').addEventListener('wheel', e => {
  if (e.ctrlKey) return; const side=Math.abs(e.deltaX)>Math.abs(e.deltaY);
  if (!side && document.documentElement.scrollHeight>innerHeight+1) return;   // let short screens scroll
  e.preventDefault(); push+=side?e.deltaX:e.deltaY; rest=0;
  if (Math.abs(push)>40 && e.timeStamp-turned>170) { point=null; show(front+Math.sign(push)); push=0; turned=e.timeStamp }
}, {passive:false});

const setYear = y => { year=Math.min(9999,Math.max(1000,y)); history.replaceState(null,'',`#/${year}`); drawShelf() };
$('yearPrev').onclick = () => setYear(year-1);
$('yearNext').onclick = () => setYear(year+1);
$('clearSamples').onclick = () => { const old=entries; entries=entries.filter(e=>!e.sample); persist(); drawShelf(); toast('Samples removed',()=>{entries=old;persist();route()}) };

/* Open book */
let open = null, anims = [], launch = null;
function drawBook(y,m){
  const list=inMonth(y,m), t=today(), current=t.startsWith(key(y,m,1).slice(0,8));
  const plate = `<p class="vol">Volume ${roman(m)}, ${y}</p><h2 class="month" id="bookTitle">${MONTHS[m-1]}</h2>` +
    calendar(y,m,(d,a)=>{const k=key(y,m,d);return `<a class="day" ${a} id="d${d}" href="${link(k)}" aria-label="${spoken(k)}"${marks(k)}>${d}</a>`});
  const first = current ? t : key(y,m,1);
  const contents = `<h3>Contents</h3>` + (list.length
    ? `<ol>${list.map(e=>{const d=parts(e.date)[2];return `<li><a class="row" href="${link(e.date)}"><span class="n">${roman(d)}</span><span class="t">${esc(e.title.trim()||e.body.trim().slice(0,80))}</span><span class="d">${DAYS[weekday(y,m,d)].slice(0,3)} ${d}</span></a></li>`}).join('')}</ol>`
    : `<p class="empty">Nothing written in ${MONTHS[m-1]} yet. Choose any date to begin a chapter.</p>`) +
    (has(first)||(list.length&&!current)?'':`<a class="btn" href="${link(first)}">${current?'Write today':`Write 1 ${MONTHS[m-1]}`}</a>`);
  $('pageLeft').innerHTML = narrow.matches ? '' : plate;
  $('pageRight').innerHTML = narrow.matches ? plate+contents : contents;
  $('leafCover').innerHTML = `<i aria-hidden="true">${roman(m)}</i>`;
  paint($('stage'),m);
}
const coverBox = m => books[m-1].cover.getBoundingClientRect();
function flight(m){
  const r=launch=coverBox(m), s=$('spread'), b=s.getBoundingClientRect();
  const W=narrow.matches?b.width:b.width/2, sx=r.width/W, sy=r.height/b.height;
  const from=`translate(${r.left-b.left-(narrow.matches?0:W*sx)}px,${r.top-b.top}px) scale(${sx},${sy})`;
  const o={fill:'both',easing:'cubic-bezier(.3,.75,.15,1)'};
  const swing = narrow.matches ? [{transform:'rotateY(0deg)',opacity:1},{opacity:1,offset:.6},{transform:'rotateY(-115deg)',opacity:0}]
                               : [{transform:'rotateY(179.9deg)'},{transform:'rotateY(0deg)'}];
  return [ s.animate([{transform:from},{transform:'none'}],{...o,duration:700,endDelay:270}),
    $('leaf').animate(swing,{...o,delay:120,duration:850,easing:'cubic-bezier(.45,.05,.2,1)'}),
    $('veil').animate([{opacity:0},{opacity:1}],{...o,duration:450,endDelay:520,easing:'ease-out'}),
    $('closeBook').animate([{opacity:0},{opacity:1}],{...o,delay:500,duration:250,endDelay:220}) ];
}
const stopAnims = () => { anims.forEach(a=>a.cancel()); anims=[] };
const settleLeaf = () => { $('leaf').style.visibility = narrow.matches ? 'hidden' : '' };
function openBook(y,m,animate){
  stopAnims(); $('leaf').style.visibility='';
  document.querySelectorAll('.book').forEach(b=>{ b.style.visibility='' });
  snap(m-1); drawBook(y,m); $('stage').hidden=false; $('shelf').inert=true; open={y,m};
  if(animate && !calm()){
    $('book'+m).scrollIntoView({block:'nearest'});
    anims=flight(m); $('book'+m).style.visibility='hidden';
    const mine=anims; Promise.all(mine.map(a=>a.finished)).then(()=>{ if(anims===mine && open) settleLeaf() }).catch(()=>{});
  } else { settleLeaf(); if(animate) $('stage').animate([{opacity:0},{opacity:1}],150) }
}
function closeBook(){
  if(!open) return; const {m}=open; open=null; $('shelf').inert=false; $('leaf').style.visibility='';
  const done=()=>{ if(open) return; $('stage').hidden=true; $('book'+m).style.visibility=''; stopAnims(); if(!page) $('book'+m).focus({preventScroll:true}) };
  if(calm()) return done();
  const spot=coverBox(m), moved=launch && Math.hypot(spot.left-launch.left,spot.top-launch.top)>1;
  if(!anims.length || (moved && anims.every(a=>a.playState==='finished'))){ stopAnims(); $('book'+m).scrollIntoView({block:'nearest'}); anims=flight(m); anims.forEach(a=>a.finish()) }
  const mine=anims; $('book'+m).style.visibility='hidden';
  mine.forEach(a=>{ a.playbackRate=-1.8; a.play() });
  Promise.all(mine.map(a=>a.finished)).then(()=>{ if(anims===mine) done() }).catch(()=>{});
}
$('closeBook').onclick = $('veil').onclick = () => { location.hash=`#/${year}` };

/* Chapter */
let page = null;
const grow = t => { if(!CSS.supports('field-sizing','content')){ t.style.height='auto'; t.style.height=t.scrollHeight+'px' } };
function drawChapter(k){
  const [y,m,d]=parts(k), el=$('chapter'), list=on(k); paint(el,m);
  const shown = list.length ? list : [{id:uid(),date:k,title:'',body:'',fresh:true}];
  const prev=shift(k,-1), next=shift(k,1), short=x=>{const [,a,b]=parts(x);return `${b} ${MONTHS[a-1]}`};
  el.innerHTML = `<nav class="rail" aria-label="Days in ${MONTHS[m-1]}">${Array.from({length:monthLen(y,m)},(_,i)=>{const q=key(y,m,i+1);
      return `<a href="${link(q)}" aria-label="${spoken(q)}"${marks(q)}${q===k?' aria-current="date"':''}>${i+1}</a>`}).join('')}</nav>
    <main class="sheet"><div class="top"><a href="#/${y}/${m}">Back to ${MONTHS[m-1]}</a><span class="saved" id="saved" role="status">${saveOK?'':'Not saved. Browser storage is full or blocked.'}</span></div>
    <div class="col"><p class="chap">Chapter ${roman(d)}</p><h2 tabindex="-1" id="chapDate">${longDate(k)}</h2>
    <button class="link redate" id="redate">Change date</button>
    <div id="entries"></div><button class="btn more" id="addEntry">Add another entry</button>
    <nav class="turn" aria-label="Turn the page"><a href="${link(prev)}" id="prevDay">${short(prev)}</a><a href="${link(next)}" id="nextDay">${short(next)}</a></nav></div></main>`;
  $('prevDay').setAttribute('aria-label','Previous day, '+longDate(prev)); $('nextDay').setAttribute('aria-label','Next day, '+longDate(next));
  shown.forEach(e=>addArticle(e));
  const more=()=>{ const n=on(k).filter(written); $('addEntry').hidden=!n.length; $('redate').hidden=n.length!==1;
    el.querySelectorAll('[data-move]').forEach(b=>{b.hidden=n.length<2}) }; more();
  $('redate').onclick=()=>moveDialog(on(k).find(written));
  $('entries').addEventListener('input',more);
  $('addEntry').onclick=()=>{ addArticle({id:uid(),date:k,title:'',body:'',fresh:true}).querySelector('input').focus() };
  const cur=el.querySelector('[aria-current]'), rail=el.querySelector('.rail');
  rail.scrollLeft=cur.offsetLeft-rail.clientWidth/2+23; rail.scrollTop=cur.offsetTop-rail.clientHeight/2;
}
function addArticle(e){
  const a=document.createElement('article'); a.className=written(e)?'entry done':'entry';
  a.innerHTML=`<input aria-label="Title" placeholder="Title" maxlength="160" autocomplete="off"><textarea aria-label="Entry" placeholder="Write about the day" rows="6"></textarea>
    <div class="acts"><button data-move>Change date</button><button data-del>Delete</button></div>`;
  const [t,b]=[a.querySelector('input'),a.querySelector('textarea')], acts=a.querySelector('.acts');
  t.value=e.title; b.value=e.body; acts.hidden=!written(e);
  const edit=()=>{ e.title=t.value; e.body=b.value; delete e.sample;
    if(e.fresh && written(e)){ delete e.fresh; entries.push(e) }
    acts.hidden=!written(e); grow(b); saveSoon();
    const cur=document.querySelector('.rail [aria-current]'); cur.toggleAttribute('data-has',has(e.date)); };
  t.oninput=b.oninput=edit;
  t.onkeydown=ev=>{ if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();b.focus()} };
  a.querySelector('[data-move]').onclick=()=>moveDialog(e);
  a.querySelector('[data-del]').onclick=()=>{ entries=entries.filter(x=>x.id!==e.id); persist(); drawChapter(e.date); $('chapDate').focus();
    toast('Entry deleted',()=>{ entries.push(e); persist(); route() }) };
  $('entries').append(a); requestAnimationFrame(()=>grow(b)); return a;
}

/* Change date */
function moveDialog(e){
  const dlg=$('mover'); let pick=e.date, [y,m]=parts(e.date);
  const draw=focus=>{
    const [py,pm,pd]=parts(pick), same=pick===e.date, clash=!same&&has(pick); paint(dlg,pm);
    dlg.innerHTML=`<h2 id="moverTitle">Change date</h2>
      <div class="pick"><button id="mPrev" aria-label="Previous month">‹</button><span aria-live="polite">${MONTHS[m-1]} ${y}</span><button id="mNext" aria-label="Next month">›</button></div>
      ${calendar(y,m,(d,a)=>{const k=key(y,m,d);return `<button class="day" ${a} data-k="${k}" aria-pressed="${k===pick}" aria-label="${spoken(k)}"${marks(k)}>${d}</button>`})}
      <div class="dest"><div class="thumb"><span class="cover"><i aria-hidden="true">${roman(pm)}</i></span></div>
      <p aria-live="polite">${longDate(pick)}<small>Volume ${roman(pm)}, Chapter ${roman(pd)}</small><small>${same?'This is the current date.':clash?'That day has an entry. Both will be kept.':''}</small></p></div>
      <footer><button class="btn" id="mCancel">Cancel</button><button class="btn go" id="mGo"${same?' disabled':''}>Move entry</button></footer>`;
    const turn=n=>{ const t=new Date(y,m-1+n,1); y=t.getFullYear(); m=t.getMonth()+1; draw(n<0?'#mPrev':'#mNext') };
    $('mPrev').onclick=()=>turn(-1); $('mNext').onclick=()=>turn(1); $('mCancel').onclick=()=>dlg.close();
    dlg.querySelectorAll('.day').forEach(b=>{ b.onclick=()=>{pick=b.dataset.k;draw(`[data-k="${pick}"]`)};
      b.onkeydown=ev=>{ const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[ev.key]; if(!n) return; ev.preventDefault(); pick=shift(b.dataset.k,n); [y,m]=parts(pick); draw(`[data-k="${pick}"]`) } });
    $('mGo').onclick=()=>{ const old=e.date; e.date=pick; delete e.sample; persist(); dlg.close(); location.hash=link(pick);
      toast(`Moved to ${longDate(pick)}`,()=>{ e.date=old; persist(); if(location.hash===link(old)) route(); else location.hash=link(old) }) };
    if(focus) dlg.querySelector(focus)?.focus();
  };
  draw(); dlg.showModal(); dlg.querySelector('[aria-pressed=true]')?.focus();
}
$('mover').onclick = ev => { if(ev.target===$('mover')) $('mover').close() };

let toastTimer;
function toast(msg,undo){
  const t=$('toast'); t.innerHTML=`<span>${esc(msg)}</span><button>Undo</button>`; t.classList.add('on');
  t.querySelector('button').onclick=()=>{ t.classList.remove('on'); undo() };
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('on'),7000);
}

/* Routes: #/year, #/year/month, #/year/month/day */
let first = true;
function route(){
  const [y,m,d]=location.hash.slice(2).split('/').map(Number), from=page;
  if(y>=1000&&y<=9999&&y!==year) year=y;
  const okM=m>=1&&m<=12, okD=okM&&d>=1&&d<=monthLen(year,m);
  if($('mover').open) $('mover').close();
  if(!from) drawShelf(); else if(!okD) drawShelf();
  if(okD){
    const k=key(year,m,d), was=!$('chapter').hidden; page=k;
    $('chapter').hidden=false; $('shelf').inert=$('stage').inert=true;
    drawChapter(k);
    if(!was && !first && !calm()) $('chapter').animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
    if(!first) $('chapDate').focus({preventScroll:true});
    document.title=`${d} ${MONTHS[m-1]} ${year}, My Journal`;
  } else {
    page=null; $('chapter').hidden=true; $('stage').inert=false; $('shelf').inert=false;
    if(okM){
      openBook(year,m,!from&&!first); document.title=`${MONTHS[m-1]} ${year}, My Journal`;
      const back=from&&parts(from)[1]===m&&$('d'+parts(from)[2]);
      if(!first) (back||$('pageRight')).focus({preventScroll:!back});
    } else { document.title='My Journal'; if(open) closeBook(); else if(from) $('book'+parts(from)[1]).focus() }
  }
  first=false;
}
addEventListener('hashchange',route);
addEventListener('keydown',e=>{ if(e.key==='Escape'&&!$('mover').open&&!e.isComposing){ if(page){const [y,m]=parts(page);location.hash=`#/${y}/${m}`} else if(open) location.hash=`#/${year}` } });
addEventListener('resize',()=>{ if(open && anims.every(a=>a.playState==='finished')) stopAnims() });
narrow.addEventListener('change',()=>{ if(open) openBook(open.y,open.m,false) });
route();
