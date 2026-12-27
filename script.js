const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const W='Written works',P='Performance tasks',E='Exams';
const PRESETS=[
 ['AP, English, Filipino, Math, Science, GMRC/Values',20,50,30],
 ['EPP/TLE and MAPEH',20,60,20],
 ['SHS Core and other Academic Electives',20,50,30],
 ['SHS Field Exposure, Arts Apprenticeship, Creative Production',15,70,15],
 ['SHS Arts, Sports, Health and Wellness Electives',20,60,20],
 ['SHS Research Electives, Design and Innovation',40,60,0],
 ['SHS TechPro Electives',15,65,20],
 ['SHS Work Immersion',20,80,0]];
const NEW=[99.5,98.32,97.14,95.96,94.78,93.6,92.42,91.24,90.06,88.88,87.7,86.52,85.34,84.16,82.98,81.8,80.62,79.44,78.26,77.08,75.9,74.72,73.54,72.36,71.18,70,65.34,60.67,56.01,51.34,46.67,42.01,37.34,32.68,28.01,23.35,18.68,14.01,9.35,4.68,0];
const OLD=[100,98.4,96.8,95.2,93.6,92,90.4,88.8,87.2,85.6,84,82.4,80.8,79.2,77.6,76,74.4,72.8,71.2,69.6,68,66.4,64.8,63.2,61.6,60,56,52,48,44,40,36,32,28,24,20,16,12,8,4,0];
const COLORS=['#ecd9fb','#ffd9ee','#dbe3ff','#d6f4ec'];
const r=(label,score='',total='')=>({label,score,total});
function makeCat(name,weight,kind){
  if(kind==='e') return {name,weight,split:true,rows:[r('Summative test 1'),r('Summative test 2'),r('Term exam')]};
  return {name,weight,split:false,rows:[r(kind==='p'?'Task 1':'Quiz 1')]};
}
function depCats(i){
  const [,w,p,e]=PRESETS[i], c=[makeCat(W,w,'w'),makeCat(P,p,'p')];
  if(e) c.push(i===3?{name:'Term exam',weight:e,split:false,rows:[r('Term exam')]}:makeCat(E,e,'e'));
  return c;
}
const customDefault=()=>[makeCat('Quizzes',20,'w'),makeCat(P,50,'p'),{name:E,weight:30,split:false,rows:[r('Exam 1')]}];
let mode='dep', preset=0, cats=depCats(0), stash=null, shown=false, editing=null, sample=true;
function example(){
  $('name').value='Sample student';$('grade').value='10';$('section').value='Rizal';$('subject').value='Mathematics';
  cats[0].rows=[r('Quiz 1','18','20'),r('Quiz 2','22','25')];
  cats[1].rows=[r('Task 1','45','50')];
  cats[2].rows=[r('Summative test 1','34','40'),r('Summative test 2','31','40'),r('Term exam','50','60')];
}
const round2=x=>Math.round((x+1e-9)*100)/100;
const num=v=>v===''?null:Number(v);
function compute(){
  const extra=Math.max(0,Number($('extra').value)||0), tgt=$('target').value;
  let initial=0, ready=true, bad=false;
  const parts=cats.map((c,i)=>{
    let s=0,t=0,sp=0,sw=0,filled=0;
    c.rows.forEach((row,j)=>{
      const a=num(row.score),b=num(row.total);
      row.bad=(a!==null&&(a<0||(b!==null&&a>b)))||(b!==null&&b<=0);
      if(row.bad) bad=true;
      if(a!==null&&b>0&&!row.bad){s+=a;t+=b;filled++;const w=[30,30,40][j]||0;sp+=a/b*100*w;sw+=w;}
    });
    const split=c.split&&c.rows.length===3;
    let ps=null;
    if(filled){ps=split?sp/sw:s/t*100;if(tgt===String(i))ps=Math.min(100,ps+extra/t*100);}
    const done=split?filled===3:filled>0;
    if(c.weight>0&&!done) ready=false;
    const ws=ps===null?0:ps*c.weight/100;
    initial+=ws;
    return {name:c.name,weight:c.weight,ps,ws};
  });
  const total=cats.reduce((a,c)=>a+(Number(c.weight)||0),0);
  const weightsOk=Math.abs(total-100)<0.001;
  if(tgt==='final') initial+=extra;
  initial=round2(Math.min(100,initial));
  return {parts,initial,total,weightsOk,bad,ok:ready&&weightsOk&&!bad};
}
function transmute(x,table){
  if(table==='none') return Math.round(x);
  const t=table==='old'?OLD:NEW;
  return 100-t.findIndex(min=>x>=min);
}
function level(g){return g>=90?'Advancing':g>=80?'Benchmarking':g>=75?'Connecting':g>=65?'Developing':'Emerging';}
function renderPreset(){
  $('preset').innerHTML=PRESETS.map((p,i)=>`<option value="${i}">${esc(p[0])} (${p[1]}-${p[2]}-${p[3]})</option>`).join('');
}
function renderMode(){
  $('mDep').setAttribute('aria-pressed',mode==='dep');
  $('mCus').setAttribute('aria-pressed',mode==='cus');
  $('depBox').hidden=mode!=='dep';$('cusBox').hidden=mode!=='cus';
  $('preset').value=preset;
  if(mode==='cus'){
    $('cusRows').innerHTML=cats.map((c,i)=>`<div class="row" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) 34px">
      <label>Category<input id="cn${i}" data-cn="${i}" maxlength="40" value="${esc(c.name)}"></label>
      <label>Percent<input id="cw${i}" data-cw="${i}" type="number" min="0" max="100" inputmode="decimal" value="${esc(c.weight)}"></label>
      <button type="button" data-delcat="${i}" aria-label="Remove category" ${cats.length<2?'disabled':''}>✕</button></div>`).join('');
  }
}
function renderCats(){
  $('cats').innerHTML=cats.map((c,i)=>`<div class="cat">
    <div class="cat-head" style="--c:${COLORS[i%COLORS.length]}"><b data-title="${i}">${esc(c.name)}</b><span class="pill" data-pill="${i}"></span></div>
    <div class="cat-body">
    ${mode==='dep'&&c.name===E?`<label class="check"><input type="checkbox" data-split="${i}" ${c.split?'checked':''}>Weigh as DepEd: test 1 30%, test 2 30%, term exam 40%</label>`:''}
    ${c.rows.map((row,j)=>`<div class="row">
      <label>Activity<input id="l${i}_${j}" data-f="label" data-i="${i}" data-j="${j}" maxlength="40" value="${esc(row.label)}"></label>
      <label>Score<input id="s${i}_${j}" data-f="score" data-i="${i}" data-j="${j}" type="number" min="0" step="any" inputmode="decimal" value="${esc(row.score)}"></label>
      <label>Out of<input id="t${i}_${j}" data-f="total" data-i="${i}" data-j="${j}" type="number" min="0" step="any" inputmode="decimal" value="${esc(row.total)}"></label>
      ${c.split?'<span></span>':`<button type="button" data-del="${i}_${j}" aria-label="Remove activity" ${c.rows.length<2?'disabled':''}>✕</button>`}
    </div>`).join('')}
    ${c.split?'':`<button type="button" class="link" data-add="${i}">+ Add activity</button>`}
    </div></div>`).join('');
}
function renderTargets(){
  const v=$('target').value||'final';
  $('target').innerHTML='<option value="final">Initial grade (percentage points)</option>'+cats.map((c,i)=>`<option value="${i}">${esc(c.name)} (raw score points)</option>`).join('');
  $('target').value=[...$('target').options].some(o=>o.value===v)?v:'final';
}
function structure(){renderMode();renderCats();renderTargets();update();}
let anim, current=0;
function countTo(v,dec){
  cancelAnimationFrame(anim);const from=current,t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/600);current=from+(v-from)*(1-Math.pow(1-k,3));$('big').textContent=current.toFixed(dec);if(k<1)anim=requestAnimationFrame(step);};
  anim=requestAnimationFrame(step);
}
function update(){
  const c=compute(), table=$('table').value;
  c.parts.forEach((p,i)=>{
    const el=document.querySelector(`[data-pill="${i}"]`);
    if(el) el.textContent=`${p.weight||0}% weight · ${p.ps===null?'no score yet':p.ps.toFixed(2)+'%'}`;
  });
  document.querySelectorAll('[data-f="score"],[data-f="total"]').forEach(el=>el.classList.toggle('err',!!cats[el.dataset.i].rows[el.dataset.j].bad));
  $('wBar').style.width=Math.min(100,c.total)+'%';
  $('wBar').style.background=c.weightsOk?'var(--good)':'var(--bad)';
  $('wText').textContent=`Total: ${round2(c.total)}%`+(c.weightsOk?' (ready)':c.total<100?`, add ${round2(100-c.total)}% more`:`, remove ${round2(c.total-100)}%`);
  $('extraNote').textContent=$('target').value==='final'?'Added straight to the initial grade, up to 100.':'Added to the raw score of that category, up to its highest possible score.';
  $('who').textContent=role==='student'?($('subject').value.trim()||'My grade'):($('name').value.trim()||'Student name');
  $('whoSub').textContent=(role==='student'?[]:[$('grade').value&&'Grade '+$('grade').value,$('section').value,$('subject').value]).filter(Boolean).join(' · ')+(sample?' (example scores)':'');
  const t=shown&&c.ok, final=transmute(c.initial,table), g=t?final:c.initial;
  $('report').classList.toggle('t',t);
  if(c.ok){countTo(g,t?0:2);}else{cancelAnimationFrame(anim);current=0;$('big').textContent='--';}
  $('arc').style.strokeDashoffset=c.ok?553*(1-g/100):553;
  $('bigLabel').textContent=t?(table==='none'?'Rounded grade':'Transmuted grade'):'Initial grade';
  const pass=final>=75;
  $('badge').textContent=c.bad?'Check the red boxes':!c.weightsOk?'Weights must total 100%':!c.ok?'Complete every category':t?`${level(final)} · ${pass?'Passed':'Failed'}`:'Press transmute to see the final';
  $('badge').classList.toggle('fail',c.bad||(t&&!pass));
  $('bars').innerHTML=c.parts.map(p=>`<div class="l"><span>${esc(p.name)} (${esc(p.weight||0)}%)</span><span>${p.ws.toFixed(2)}</span></div><div class="meter"><i style="width:${p.ps||0}%"></i></div>`).join('');
  $('trans').textContent=t?'Show initial grade':'Transmute grade';
  $('trans').disabled=$('save').disabled=!c.ok;
  const noun=role==='student'?'my grade':'student';
  $('save').textContent=(editing?'Update ':'Save ')+noun;
  $('next').textContent=role==='student'?'New subject':'Next student';
}
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=$('fx'),x=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
  const col=['#f6a8e0','#c58af0','#8fb0ff','#9fe6d2','#ffffff'];
  const ps=Array.from({length:150},(_,i)=>({x:innerWidth/2,y:innerHeight*.55,vx:(Math.random()-.5)*16,vy:-Math.random()*17-4,c:col[i%5],a:Math.random()*6}));
  let n=0;(function f(){x.clearRect(0,0,cv.width,cv.height);
    ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.vx*=.99;p.a+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-5,-3,10,6);x.restore();});
    if(++n<130) requestAnimationFrame(f); else x.clearRect(0,0,cv.width,cv.height);})();
}
const KEY='gradewise-records';
let records={}, cloud=null, confirmId=null, demo={}, tour=null;
const everything=()=>tour?{...records,...demo}:records;
try{records=JSON.parse(localStorage.getItem(KEY))||{};}catch(e){}
function keepLocal(){try{localStorage.setItem(KEY,JSON.stringify(records));return true;}catch(e){return false;}}
function say(t,bad){$('msg').textContent=t;$('msg').style.color=bad?'var(--bad)':'var(--good)';}
const SYNC='gradewise-synced';
let synced=new Set();
try{synced=new Set(JSON.parse(localStorage.getItem(SYNC))||[]);}catch(e){}
function keepSynced(){try{localStorage.setItem(SYNC,JSON.stringify([...synced]));}catch(e){}}
function where(t){$('where').textContent=t;}
let account='none';
function reportWhere(){
  where(account==='ok'?'Saved on this device and in your account. It will be here next time you open the app.'
    :account==='wait'?'Saved on this device. Connecting to your account...'
    :account==='fail'?'Saved on this device only. Your account could not be reached, so use Save backup in Help to be safe.'
    :window.claude&&claude.use?'Saved on this device only. Sign in to keep your records on every device, and use Save backup in Help to be safe.':'Saved on this device. Use Save backup in Help to keep a copy of your records.');
}
async function connect(){
  reportWhere();
  $('csv').hidden=false;$('csv').onclick=()=>exportCsv();
  if(!window.claude?.use) return;
  let db=null,user=null,id=null;
  try{[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);id=db&&user?await user.id():null;}catch(e){}
  if(!id) return;
  const path='data/users/'+id;
  cloud={db,path};account='wait';reportWhere();
  let heard=false;
  setTimeout(()=>{if(!heard){account='fail';reportWhere();}},10000);
  db.collection(path).onSnapshot(async s=>{
    const next={};s.docs.forEach(d=>next[d.id]=d.data());
    if(s.metadata&&s.metadata.fromCache){
      for(const k in next) if(!records[k]) records[k]=next[k];
      keepLocal();renderList();return;
    }
    heard=true;
    const up=[];
    for(const k of Object.keys(records)){
      if(k in next) continue;
      if(synced.has(k)){delete records[k];synced.delete(k);} // removed on another device
      else up.push(k);                                         // never uploaded yet
    }
    for(const k in next){
      const a=records[k],b=next[k];
      records[k]=(a&&(a.updated||0)>(b.updated||0))?a:b;
      synced.add(k);
      if(records[k]===a&&a!==b) up.push(k);
    }
    keepLocal();keepSynced();renderList();
    let bad=false;
    for(const k of up){try{await db.doc(path+'/'+k).set(records[k]);synced.add(k);}catch(e){bad=true;}}
    keepSynced();account=bad?'fail':'ok';reportWhere();
  },()=>{account='fail';reportWhere();});
}
async function store(id,rec){
  if(tour){if(rec)demo[id]=rec;else delete demo[id];renderList();return;}
  if(rec) records[id]=rec; else delete records[id];
  const localOk=keepLocal();
  renderList();
  let cloudOk=false;
  if(cloud){
    try{const d=cloud.db.doc(cloud.path+'/'+id);if(rec){await d.set(rec);synced.add(id);}else{await d.delete();synced.delete(id);}keepSynced();cloudOk=true;account='ok';}
    catch(e){account='fail';}
    reportWhere();
  }
  if(!localOk&&!cloudOk) throw new Error('storage');
}
const classOf=v=>[v.grade&&'Grade '+v.grade,v.section].filter(Boolean).join(' - ')||'No class';
const isStudent=v=>!v.type;
let role=null;
const mine=()=>Object.entries(everything()).filter(([,v])=>v.type==='mine');
const students=()=>Object.entries(everything()).filter(([,v])=>isStudent(v));
let openClass=null, confirmClass=false;
function rows(){
  const q=$('search').value.trim().toLowerCase();
  return students().filter(([,v])=>classOf(v)===openClass&&(!q||v.name.toLowerCase().includes(q)))
    .sort((a,b)=>{const m=$('sort').value;return (m==='high'?b[1].final-a[1].final:m==='low'?a[1].final-b[1].final:0)||a[1].name.localeCompare(b[1].name);});
}
function renderList(){
  const names=[...new Set(Object.values(everything()).filter(v=>v.type!=='mine').map(classOf))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  $('folders').innerHTML=names.map((c,i)=>{const n=students().filter(([,v])=>classOf(v)===c).length;
    return `<button type="button" class="folder" style="--c:${COLORS[i%COLORS.length]}" data-cls="${esc(c)}"><b>${esc(c)}</b><span>${n} student${n===1?'':'s'}</span></button>`;}).join('');
  $('noFolders').textContent=names.length?'':'No class folders yet. Create your first one above.';
  $('shelf').hidden=openClass!==null;$('inside').hidden=openClass===null;
  const isS=role==='student';
  const every=(isS?mine():students()).map(([,v])=>v), passed=every.filter(v=>v.final>=75).length;
  const avg=every.length?(every.reduce((a,v)=>a+v.final,0)/every.length).toFixed(1):'--';
  const tile=(n,l)=>`<div><b>${n}</b>${l}</div>`;
  $('homeStats').innerHTML=isS?tile(every.length,'Subjects')+tile(avg,'My average')+tile(passed,'Passed')+tile(every.length-passed,'To improve')
    :tile(names.length,'Class folders')+tile(every.length,'Students')+tile(passed,'Passed')+tile(every.length-passed,'Failed');
  $('recent').innerHTML=[...every].sort((a,b)=>(b.updated||0)-(a.updated||0)).slice(0,5).map(v=>`<li><span><b>${esc(v.name)}</b>${isS?'':'<br>'+esc(classOf(v))}</span><b>${esc(v.final)}</b></li>`).join('')||'<li>Nothing saved yet.</li>';
  $('mine').innerHTML=mine().map(([id,v])=>`<tr><td>${esc(v.name)}</td><td>${Number(v.initial).toFixed(2)}</td><td><b>${esc(v.final)}</b></td><td>${level(v.final)}</td><td><button type="button" data-open="${esc(id)}">Open</button> <button type="button" data-rm="${esc(id)}">${confirmId===id?'Confirm delete':'Delete'}</button></td></tr>`).join('');
  $('mineEmpty').textContent=mine().length?'':'No subjects yet. Compute a grade and press Save my grade.';
  $('mineStats').innerHTML=isS&&every.length?tile(every.length,'Subjects')+tile(avg,'My average'):'';
  if(openClass===null) return;
  $('clsName').textContent=openClass;
  const ranked=students().map(([,v])=>v).filter(v=>classOf(v)===openClass).sort((a,b)=>b.final-a.final);
  $('reportCard').hidden=!ranked.length;$('copyMsg').textContent='';
  const who=v=>`<li>${esc(v.name)}${v.subject?' ('+esc(v.subject)+')':''}: <b>${esc(v.final)}</b></li>`;
  $('topList').innerHTML=ranked.slice(0,5).map(who).join('');
  $('helpList').innerHTML=ranked.filter(v=>v.final<75).map(who).join('')||'<li>No one. Great job!</li>';
  $('dist').innerHTML=['Advancing','Benchmarking','Connecting','Developing','Emerging'].map(l=>{const k=ranked.filter(v=>level(v.final)===l).length;
    return `<div>${l}: <b>${k}</b></div><div class="meter"><i class="dist" style="width:${ranked.length?k/ranked.length*100:0}%"></i></div>`;}).join('');
  const all=students().filter(([,v])=>classOf(v)===openClass), list=rows();
  $('list').innerHTML=list.map(([id,v])=>`<tr><td>${esc(v.name)}</td><td>${esc(v.subject)}</td><td>${Number(v.initial).toFixed(2)}</td><td><b>${esc(v.final)}</b></td><td style="color:var(--${v.final>=75?'good':'bad'})">${level(v.final)}</td>
    <td><button type="button" data-open="${esc(id)}">Open</button> <button type="button" data-rm="${esc(id)}">${confirmId===id?'Confirm delete':'Delete'}</button></td></tr>`).join('');
  $('empty').textContent=list.length?'':all.length?'No name matches your search.':'This folder is empty. Press Add student.';
  $('rmClass').hidden=all.length>0;$('rmClass').textContent=confirmClass?'Confirm delete':'Delete folder';
  const n=all.length, pass=all.filter(([,v])=>v.final>=75).length;
  $('stats').innerHTML=n?`<div><b>${n}</b>Students</div><div><b>${(all.reduce((a,[,v])=>a+v.final,0)/n).toFixed(1)}</b>Average</div><div><b>${pass}</b>Passed</div><div><b>${n-pass}</b>Failed</div>`:'';
}
function go(view){
  const v=$('v'+view);v.classList.remove('view-in');void v.offsetWidth;v.classList.add('view-in');
  ['Home','Class','Calc','Goal','Mine','Help'].forEach(v=>$('v'+v).hidden=v!==view);
  document.querySelectorAll('[data-go]').forEach(b=>b.toggleAttribute('aria-current',false));
  document.querySelector(`nav [data-go="${view}"]`).setAttribute('aria-current','page');
  document.body.classList.toggle('onhome',view==='Home');
  if(view==='Goal')fillGoal();
  scrollTo(0,0);
}
function openFolder(c){openClass=c;confirmId=null;confirmClass=false;$('search').value='';renderList();go('Class');}
function newStudent(cls){
  const v=Object.values(everything()).find(x=>classOf(x)===cls)||{};
  editing=null;shown=false;
  if(sample){$('subject').value='';cats.forEach(c=>c.rows.forEach(y=>y.total=''));sample=false;}
  $('grade').value=v.grade||'';$('section').value=v.section||'';$('name').value='';$('extra').value='';
  cats.forEach(c=>c.rows.forEach(y=>y.score=''));
  structure();say('');go('Calc');$('name').focus();
}
const PRACTICE='Grade 7 - Practice';
const wait=ms=>new Promise(res=>setTimeout(res,ms));
const inView=v=>!$('v'+v).hidden;
async function type(el,text){
  el.value='';for(const ch of String(text)){if(!tour)return;el.value+=ch;await wait(45);}
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
const press=el=>{if(el)el.click();};
const TEACHER=[
 {t:'Practice time',x:'Let us try it together with a pretend class. You will really do each task. Nothing from this practice is saved.'},
 {t:'Open your class folders',x:'Tap the highlighted Classes button.',el:()=>document.querySelector('nav [data-go="Class"]'),done:()=>inView('Class'),auto:()=>press(document.querySelector('nav [data-go="Class"]'))},
 {t:'Make a class folder',x:'Type 7 as the grade level and Practice as the section, then tap Create folder.',el:()=>$('fGrade').closest('.card'),done:()=>openClass===PRACTICE,
  auto:async()=>{await type($('fGrade'),7);await type($('fSection'),'Practice');press($('mkClass'));}},
 {t:'Add a student',x:'Your folder is open. Tap Add student.',el:()=>$('addStudent'),done:()=>inView('Calc'),auto:()=>press($('addStudent'))},
 {t:'Type the name',x:'Type any pretend name, then tap Next.',el:()=>$('name').closest('label'),ready:()=>$('name').value.trim(),auto:()=>type($('name'),'Dela Cruz, Juan')},
 {t:'Enter the scores',x:'Fill in every Score and Out of box. Scroll to see all of them, then tap Next.',el:()=>$('cats').closest('.card'),ready:()=>compute().ok,
  auto:async()=>{const s=[18,45,34,31,50],m=[20,50,40,40,60];let k=0;
    for(let i=0;i<cats.length;i++)for(let j=0;j<cats[i].rows.length;j++){if(!tour)return;await type($(`s${i}_${j}`),s[k]??18);await type($(`t${i}_${j}`),m[k]??20);k++;}}},
 {t:'Transmute the grade',x:'Tap Transmute grade and watch the dial.',el:()=>$('trans'),done:()=>shown,auto:()=>press($('trans'))},
 {t:'Save the student',x:'Tap Save student to put this grade in the folder.',el:()=>$('save'),done:()=>Object.values(demo).some(v=>v.type!=='class'),auto:()=>press($('save'))},
 {t:'Go back to Classes',x:'Tap Classes.',el:()=>document.querySelector('nav [data-go="Class"]'),done:()=>inView('Class'),auto:()=>press(document.querySelector('nav [data-go="Class"]'))},
 {t:'Open the folder',x:'Tap the Practice folder to see your student.',el:()=>document.querySelector(`[data-cls="${PRACTICE}"]`),done:()=>openClass===PRACTICE,auto:()=>press(document.querySelector(`[data-cls="${PRACTICE}"]`))},
 {t:'You did it!',x:'You made a folder, computed a grade and saved it. Tap Finish to remove the practice class and start for real.'}];
const nav=v=>document.querySelector(`nav [data-go="${v}"]`);
const STUDENT=[
 {t:'Practice time',x:'Let us compute a pretend grade together. Nothing from this practice is saved.'},
 {t:'Open the calculator',x:'Tap Calculator.',el:()=>nav('Calc'),done:()=>inView('Calc'),auto:()=>press(nav('Calc'))},
 {t:'Type a subject',x:'Type a subject name, then tap Next.',el:()=>$('subject').closest('label'),ready:()=>$('subject').value.trim(),auto:()=>type($('subject'),'Science')},
 TEACHER[5],TEACHER[6],
 {t:'Save your grade',x:'Tap Save my grade.',el:()=>$('save'),done:()=>Object.values(demo).some(v=>v.type==='mine'),auto:()=>press($('save'))},
 {t:'See your subjects',x:'Tap My grades.',el:()=>nav('Mine'),done:()=>inView('Mine'),auto:()=>press(nav('Mine'))},
 {t:'You did it!',x:'Your subjects and average live here. The Goal tab tells you the score you need. Tap Finish to start.'}];
let STEPS=TEACHER;
function snapshot(){return {f:['name','grade','section','subject','extra','table'].map(i=>[i,$(i).value]),cats:JSON.parse(JSON.stringify(cats)),mode,preset,stash,shown,editing,sample,target:$('target').value};}
function startTour(){
  if(tour)return;
  STEPS=role==='student'?STUDENT:TEACHER;
  tour={i:0,saved:snapshot(),busy:false};demo={};openClass=null;
  mode='dep';preset=0;cats=depCats(0);stash=null;shown=false;editing=null;sample=false;
  ['name','grade','section','subject','extra','fGrade','fSection'].forEach(i=>$(i).value='');$('table').value='new';
  structure();renderList();go('Home');document.body.style.paddingBottom='50vh';
  $('coach').hidden=false;showStep(0);requestAnimationFrame(follow);
}
function showStep(i){
  const st=STEPS[i];tour.i=i;tour.busy=false;tour.moved=false;
  $('gStep').textContent=`Step ${i+1} of ${STEPS.length}`;$('gTitle').textContent=st.t;$('gText').textContent=st.x;
  $('gAuto').hidden=!st.auto;$('gAuto').disabled=false;
  $('gNext').textContent=i===0?'Start practice':i===STEPS.length-1?'Finish':'Next';
}
function follow(){
  if(!tour)return;
  const st=STEPS[tour.i];
  if(st.done&&st.done()){showStep(tour.i+1);requestAnimationFrame(follow);return;}
  $('gNext').hidden=!!st.done;$('gNext').disabled=tour.busy||!!(st.ready&&!st.ready());
  const el=st.el&&st.el(), sp=$('spot'), co=$('coach');
  sp.hidden=!el;
  if(el){
    if(!tour.moved){tour.moved=true;if(!el.closest('nav'))el.scrollIntoView({block:el.offsetHeight>innerHeight*.45?'start':'center'});}
    const b=el.getBoundingClientRect();
    Object.assign(sp.style,{left:b.left-6+'px',top:b.top-6+'px',width:b.width+12+'px',height:b.height+12+'px'});
    const low=b.height<innerHeight*.45&&b.top+b.height/2>innerHeight/2;
    co.style.top=low?'12px':'auto';co.style.bottom=low?'auto':'12px';
  }else{co.style.top='auto';co.style.bottom='90px';}
  requestAnimationFrame(follow);
}
function endTour(){
  const k=tour.saved;tour=null;demo={};openClass=null;
  cats=k.cats;mode=k.mode;preset=k.preset;stash=k.stash;shown=k.shown;editing=k.editing;sample=k.sample;
  k.f.forEach(([i,v])=>$(i).value=v);$('fGrade').value=$('fSection').value='';
  $('coach').hidden=$('spot').hidden=true;document.body.style.paddingBottom='';
  structure();$('target').value=k.target;update();say('');renderList();go('Home');
  try{localStorage.setItem('gradewise-seen-'+role,'1');}catch(e){}
}
document.addEventListener('click',e=>{
  if(!tour||!e.isTrusted)return;
  const el=STEPS[tour.i].el?.();
  if($('coach').contains(e.target)||(el&&el.contains(e.target)&&!tour.busy))return;
  e.preventDefault();e.stopPropagation();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tour)endTour();});
function fillGoal(){
  const opts=[];cats.forEach((c,i)=>c.rows.forEach((y,j)=>{if(y.score===''&&Number(y.total)>0)opts.push(`<option value="${i}_${j}">${esc(c.name)}: ${esc(y.label)} (out of ${esc(y.total)})</option>`);}));
  $('gRow').innerHTML=opts.join('')||'<option value="">No upcoming activity yet</option>';$('gAnswer').textContent='';
}
function findScore(){
  const v=$('gRow').value,target=Number($('gTarget').value),out=t=>$('gAnswer').textContent=t;
  if(!v){out('Leave one Score empty in the Calculator, with its Out of filled in.');return;}
  if(!(target>=60&&target<=100)){out('Type a target from 60 to 100.');return;}
  const [i,j]=v.split('_'),row=cats[i].rows[j],max=Number(row.total);
  let found=null,best=null;
  for(let x=0;;x=Math.min(max,x+1)){
    row.score=String(x);const c=compute();
    if(c.ok){best=transmute(c.initial,$('table').value);if(best>=target){found=x;break;}}
    if(x>=max)break;
  }
  row.score='';update();
  if(found!==null)out(found===0?`You already reach ${target}, even before this one.`:`Score at least ${found} out of ${max} to reach ${target}. You can do it!`);
  else if(best===null)out('Fill in your other scores first so every category has one.');
  else out(`A perfect ${max} out of ${max} would give you ${best}. Try a target of ${best} or lower.`);
}
function resetEditor(){
  mode='dep';preset=0;cats=depCats(0);stash=null;shown=false;editing=null;sample=false;
  ['name','grade','section','subject','extra','fGrade','fSection'].forEach(i=>$(i).value='');$('table').value='new';$('msg').textContent='';
  structure();
}
function setRole(r){role=r;document.body.classList.toggle('student',r==='student');$('picker').hidden=true;openClass=null;}
function pickRole(r){
  const changed=r!==role;setRole(r);
  try{localStorage.setItem('gradewise-role',r);}catch(e){}
  if(changed)resetEditor();
  renderList();go('Home');
  let seen=false;try{seen=!!localStorage.getItem('gradewise-seen-'+r);}catch(e){}
  if(!seen)startTour();
}
async function saveFile(name,text,mime){
  if(window.claude&&claude.use){try{const d=await claude.use('downloads');if(d){await d.save({filename:name,data:text});return;}}catch(e){}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
}
async function exportCsv(){
  const cell=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const out=[['Name','Grade','Section','Subject','Initial grade','Final grade','Level','Extra points']]
    .concat(rows().map(([,v])=>[v.name,v.grade,v.section,v.subject,v.initial,v.final,level(v.final),v.extra||0]));
  try{await saveFile('class-record.csv','\ufeff'+out.map(x=>x.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');}catch(e){say('Export was not completed.',true);}
}
function touched(){if(sample){sample=false;}say('');}
document.addEventListener('input',e=>{
  const el=e.target,d=el.dataset;
  if(el.id==='search'){renderList();return;}
  if(el.id==='fGrade'||el.id==='fSection'||el.id==='gTarget'||el.id==='gRow')return;
  if(el.id==='sort'){renderList();return;}
  if(el.id==='preset'){preset=+el.value;const old=cats;cats=depCats(preset);
    cats.forEach(c=>{const o=old.find(x=>x.name===c.name);if(o){c.rows=o.rows;c.split=o.split;}});structure();return;}
  if(d.f){cats[d.i].rows[d.j][d.f]=el.value;touched();}
  else if(d.cn!==undefined){cats[d.cn].name=el.value;document.querySelector(`[data-title="${d.cn}"]`).textContent=el.value;renderTargets();}
  else if(d.cw!==undefined){cats[d.cw].weight=Math.max(0,Number(el.value)||0);}
  else if(d.split!==undefined){cats[d.split].split=el.checked;renderCats();}
  else if(['name','grade','section','subject','extra'].includes(el.id)) touched();
  update();
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.go){if(d.go==='Class'){openClass=null;renderList();}go(d.go);}
  else if(b.id==='skip')endTour();
  else if(b.id==='gNext')tour.i<STEPS.length-1?showStep(tour.i+1):endTour();
  else if(b.id==='gAuto'){const t=tour,i=t.i;t.busy=true;b.disabled=true;await STEPS[i].auto();if(tour===t&&t.i===i){t.busy=false;b.disabled=false;}}
  else if(b.id==='replay'||b.classList.contains('tut'))startTour();
  else if(d.role)pickRole(d.role);
  else if(b.id==='switch')$('picker').hidden=false;
  else if(b.id==='gCalc')findScore();
  else if(b.id==='bkLoad')$('bkFile').click();
  else if(b.id==='bkSave'){
    const text=JSON.stringify({app:'student-grade-calculator',saved:Date.now(),records},null,1),m=t=>$('bkMsg').textContent=t;
    if(!Object.keys(records).length){m('Nothing to back up yet.');return;}
    try{await saveFile('student-grade-backup.json',text,'application/json');m('Backup saved.');}
    catch(err){try{await navigator.clipboard.writeText(text);m('Downloads are blocked here, so the backup was copied. Paste it into a note and keep it.');}catch(e2){m('Could not save a backup here.');}}
  }
  else if(b.id==='copySum'){
    const l=students().map(([,v])=>v).filter(v=>classOf(v)===openClass).sort((a,b)=>b.final-a.final);
    const text=`${openClass}\nRecords: ${l.length}\nAverage: ${(l.reduce((a,v)=>a+v.final,0)/l.length).toFixed(1)}\nPassed: ${l.filter(v=>v.final>=75).length}\n`+l.map((v,i)=>`${i+1}. ${v.name}${v.subject?' ('+v.subject+')':''}: ${v.final}`).join('\n');
    try{await navigator.clipboard.writeText(text);$('copyMsg').textContent='Copied.';}catch(err){$('copyMsg').textContent='Copying is blocked here. Use Export CSV instead.';}
  }
  else if(d.cls!==undefined)openFolder(d.cls);
  else if(b.id==='back'){openClass=null;renderList();}
  else if(b.id==='addStudent')newStudent(openClass);
  else if(b.id==='mkClass'){
    const rec={type:'class',grade:$('fGrade').value.trim(),section:$('fSection').value.trim()};
    const msg=t=>$('fMsg').textContent=t;
    if(!rec.grade||!rec.section){msg('Type both the grade level and the section.');return;}
    const c=classOf(rec);
    if(Object.values(everything()).some(v=>classOf(v).toLowerCase()===c.toLowerCase())){msg('You already have a folder for '+c+'.');return;}
    $('fGrade').value=$('fSection').value='';msg('');
    try{const saving=store('c'+Date.now().toString(36),rec);openFolder(c);await saving;}catch(err){msg('Could not save the folder. Check your connection.');}
  }
  else if(b.id==='rmClass'){
    if(!confirmClass){confirmClass=true;renderList();return;}
    const ids=Object.entries(everything()).filter(([,v])=>!isStudent(v)&&classOf(v)===openClass).map(([k])=>k);
    openClass=null;confirmClass=false;
    try{for(const k of ids) await store(k,null);}catch(err){$('fMsg').textContent='Could not delete the folder. Try again.';}
    renderList();
  }
  else if(d.add!==undefined){const c=cats[d.add];c.rows.push(r('Activity '+(c.rows.length+1)));structure();}
  else if(d.del){const [i,j]=d.del.split('_');cats[i].rows.splice(j,1);structure();}
  else if(d.delcat!==undefined){cats.splice(d.delcat,1);$('target').value='final';structure();}
  else if(b.id==='addCat'){if(cats.length<8){cats.push({name:'New category',weight:0,split:false,rows:[r('Activity 1')]});structure();}}
  else if(b.id==='mCus'&&mode==='dep'){const dep=cats;mode='cus';cats=stash||customDefault();if(!stash)cats.forEach((c,i)=>{if(dep[i]){c.rows=dep[i].rows.map(x=>({...x}));}});stash=dep;$('target').value='final';structure();}
  else if(b.id==='mDep'&&mode==='cus'){const cus=cats;mode='dep';cats=stash||depCats(preset);stash=cus;$('target').value='final';structure();}
  else if(b.id==='trans'){
    shown=!shown;const rep=$('report');rep.classList.remove('flip');void rep.offsetWidth;rep.classList.add('flip');
    current=0;setTimeout(()=>{update();const c=compute();if(shown&&transmute(c.initial,$('table').value)>=90)confetti();},300);
  }
  else if(b.id==='save'){
    const c=compute(),isS=role==='student',field=$(isS?'subject':'name'),name=field.value.trim();
    if(!name){say(isS?'Type the subject first.':'Type the student name first.',true);field.focus();return;}
    const id=editing||'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    const rec={...(isS?{type:'mine'}:{}),name,grade:isS?'':$('grade').value.trim(),section:isS?'':$('section').value.trim(),subject:$('subject').value.trim(),
      mode,preset,table:$('table').value,extra:Number($('extra').value)||0,target:$('target').value,
      cats:cats.map(x=>({name:x.name,weight:x.weight,split:x.split,rows:x.rows.map(y=>r(y.label,y.score,y.total))})),
      initial:c.initial,final:transmute(c.initial,$('table').value),updated:Date.now()};
    editing=id;update();say('Saving…');
    try{await store(id,rec);say(isS?`Saved ${name} to My grades.`:`Saved ${name} to ${classOf(rec)}.`);}catch(err){say('Could not save. Check your connection and press Update again.',true);}
  }
  else if(b.id==='next'){
    editing=null;shown=false;
    if(sample){['grade','section','subject'].forEach(i=>$(i).value='');cats.forEach(c=>c.rows.forEach(y=>y.total=''));sample=false;}
    $('name').value='';$('extra').value='';if(role==='student')$('subject').value='';cats.forEach(c=>c.rows.forEach(y=>y.score=''));
    structure();say(role==='student'?'Ready for a new subject.':'Ready for the next student. Class details and totals were kept.');$(role==='student'?'subject':'name').focus();
  }
  else if(d.open){
    const v=everything()[d.open];if(!v)return;editing=d.open;sample=false;shown=false;mode=v.mode;preset=v.preset;stash=null;
    cats=JSON.parse(JSON.stringify(v.cats));
    ['name','grade','section','subject'].forEach(i=>$(i).value=v[i]||'');
    $('extra').value=v.extra||'';$('table').value=v.table;
    renderMode();renderCats();renderTargets();$('target').value=v.target;update();say(`Opened ${v.name}.`);go('Calc');
  }
  else if(d.rm){
    if(confirmId!==d.rm){confirmId=d.rm;renderList();return;}
    confirmId=null;if(editing===d.rm)editing=null;
    try{await store(d.rm,null);}catch(err){say('Could not delete. Try again.',true);}
    update();
  }
});
$('table').addEventListener('change',update);
$('bkFile').addEventListener('change',async e=>{
  const f=e.target.files[0],m=t=>$('bkMsg').textContent=t;e.target.value='';if(!f)return;
  try{
    const data=JSON.parse(await f.text()).records;let n=0;
    if(!data||typeof data!=='object')throw 0;
    for(const [k,v] of Object.entries(data)){
      if(!/^[A-Za-z0-9_-]{1,40}$/.test(k)||!v||typeof v!=='object')continue;
      const ok=v.type==='class'||(typeof v.name==='string'&&Number.isFinite(Number(v.final))&&Array.isArray(v.cats));
      if(!ok)continue;
      v.updated=v.updated||Date.now();
      await store(k,v);n++;
    }
    renderList();m(n?`Restored ${n} item${n===1?'':'s'}.`:'That file had no records I could use.');
  }catch(err){m('That is not a backup file from this app.');}
});
renderPreset();example();structure();renderList();go('Home');
let seen=false;try{seen=!!localStorage.getItem('gradewise-seen');}catch(e){}
(function(){
  const ld=$('loader'),fill=$('lfill'),msg=$('lmsg'),M=['Sharpening pencils...','Counting your scores...','Checking the transmutation table...','All set!'];
  const dur=matchMedia('(prefers-reduced-motion: reduce)').matches?700:2800,t0=performance.now();let done=false;
  const end=()=>{if(done)return;done=true;fill.style.width='100%';ld.classList.add('out');setTimeout(()=>ld.hidden=true,650);};
  ld.addEventListener('click',end);
  (function f(t){const k=Math.min(1,(t-t0)/dur);fill.style.width=(1-Math.pow(1-k,2))*100+'%';msg.textContent=M[Math.min(3,k*4|0)];if(k<1&&!done)requestAnimationFrame(f);else end();})(t0);
})();
let savedRole=null;try{savedRole=localStorage.getItem('gradewise-role');}catch(e){}
if(savedRole){setRole(savedRole);update();renderList();}else $('picker').hidden=false;
connect().catch(()=>{});
;
(function(){
const cv=document.getElementById('bq');if(!cv)return;
const g=cv.getContext('2d');
let sd=23;const rnd=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const P=[];
const poly=(pts,col,o)=>P.push({t:0,p:pts,c:col,a:(o&&o.a)||1,s:(o&&o.s)||0,paper:(o&&o.paper)||0});
const ball=(c,r,ci)=>P.push({t:1,c,r,ci});
const seg=(a,b,w,col)=>P.push({t:2,a,b,w,col});
const basis=A=>{const e1=nrm(cross(A,Math.abs(A[2])<.9?[0,0,1]:[1,0,0]));return[e1,cross(A,e1)];};
function leaf(C,phi,L,W,tilt,droop,col){
  const dir=[Math.cos(phi),0,Math.sin(phi)],tan=[-Math.sin(phi),0,Math.cos(phi)],t=tilt*Math.PI/180,N=8,mid=[],lf=[],rt=[];
  for(let i=0;i<=N;i++){
    const u=i/N,al=L*u,r=al*Math.cos(t),h=al*Math.sin(t)-droop*L*u*u,w=W*Math.pow(Math.sin(Math.PI*(.04+.96*u)),.8);
    const b=add(add(C,[0,h,0]),mul(dir,r));mid.push(b);lf.push(add(b,mul(tan,w)));rt.push(add(b,mul(tan,-w)));
  }
  poly([...mid,...lf.slice().reverse()],col,{});
  poly([...mid,...rt.slice().reverse()],lerp(col,[255,255,255],.12),{});
}
const PAL=['#5f3da8','#6b46b8','#7650c3','#8260cd','#8f6fd8','#9c7fe0','#a98fe6','#b69fec','#c2aff1','#cfc0f5','#8f84b8','#a79bc9','#9a7fc8','#e8c34a'].map(hex);
const bez=(p0,p1,p2,t)=>add(add(mul(p0,(1-t)*(1-t)),mul(p1,2*t*(1-t))),mul(p2,t*t));
const STEM=hex('#9cc29f');
function tulip(C,A,R,Hh,tone){
  const [e1,e2]=basis(A),N=14,COLS=[-1,-.5,0,.5,1];
  const dark=lerp(hex('#b49be0'),hex('#c7aef0'),tone),light=lerp(hex('#d9c7f6'),hex('#e9d9fb'),tone),tip=hex('#f8f1fe');
  const pt=(r,ang,h)=>add(add(C,mul(A,h)),mul(add(mul(e1,Math.cos(ang)),mul(e2,Math.sin(ang))),r));
  for(let layer=0;layer<2;layer++){
    for(let k=0;k<3;k++){
      const phi=k*2*Math.PI/3+layer*Math.PI/3+(rnd()-.5)*.08,sc=layer?.93:1.04,tmax=(layer?36:41)*Math.PI/180;
      const G=COLS.map(()=>[]);
      for(let i=0;i<=N;i++){
        const u=i/N,h=Hh*u*(layer?.97:1);
        const rad=sc*R*(.38+.62*Math.sin(Math.PI*u*.82+.15))+R*.14*Math.pow(u,4);
        const th=tmax*Math.sqrt(Math.max(0,Math.sin(Math.PI*(.1+.82*u))));
        COLS.forEach((t,ci)=>G[ci].push(pt(rad*(1+.075*(1-t*t)),phi+th*t,h)));
      }
      for(const [a,b,f] of [[0,5,0],[5,10,.55],[10,14,1]]){
        const base=lerp(lerp(dark,light,f),tip,f>.9?.22:0);
        for(let ci=0;ci<4;ci++){
          const col=lerp(base,[255,255,255],(layer?.07:0)+(ci%2)*.04);
          poly([...G[ci].slice(a,b+1),...G[ci+1].slice(a,b+1).reverse()],col,{s:.3});
        }
      }
    }
  }
  ball(add(C,mul(A,Hh*.22)),.85,12);
}
const NT=17,heads=[];
for(let i=0;i<NT;i++){
  const rr=Math.sqrt((i+.5)/NT)*13,a=i*2.399963;
  const y=54-Math.pow(rr/13,2)*12+(rnd()-.5)*4;
  heads.push({p:[rr*Math.cos(a)+(rnd()-.5),y,rr*Math.sin(a)+(rnd()-.5)]});
}
heads.forEach(h=>{
  const H=h.p,p0=[(rnd()-.5)*1.4,0,(rnd()-.5)*1.4],p1=[H[0]*.12+(rnd()-.5)*2,H[1]*.5,H[2]*.12+(rnd()-.5)*2];
  const pts=[];for(let i=0;i<=16;i++)pts.push(bez(p0,p1,H,i/16));
  for(let i=0;i<16;i++)seg(pts[i],pts[i+1],.72,STEM);
  const tg=nrm(sub(H,pts[13])),out=nrm([H[0],0,H[2]]);
  const A=nrm(add(tg,mul(out,.3)));
  tulip(add(H,mul(A,-.6)),A,3.9+rnd()*.6,10+rnd()*1.6,rnd());
});
for(let i=0;i<10;i++){
  const a=i*2*Math.PI/10+rnd()*.3,rad=6+rnd()*3;
  leaf([rad*Math.cos(a),26,rad*Math.sin(a)],a,22+rnd()*9,2+rnd()*.7,52+rnd()*20,.45+rnd()*.5,i%2?hex('#aacfae'):hex('#98bf9d'));
}
const CH=28,NS=40,NR=4,CR=y=>1.5+y*.47;
const hash=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x);};
const cone=(a,y)=>{
  const f=y/CH;let yy=y-7.5*Math.pow(Math.max(0,Math.sin(a)),7)*f*f*f;
  yy+=1.2*Math.sin(a*6)*f*f*f;
  const r=CR(yy)*(1+.014*Math.sin(a*7+y*.3)+.007*Math.sin(a*13+y*.8));
  return[r*Math.cos(a),yy,r*Math.sin(a)];
};
for(let i=0;i<NS;i++){
  const a0=i*2*Math.PI/NS,a1=(i+1)*2*Math.PI/NS;
  for(let j=0;j<NR;j++){
    const y0=j*CH/NR,y1=(j+1)*CH/NR,top=j===NR-1;
    const jit=(hash(i,j)-.5)*.05,base=top?[255,255,255]:(i%2?[255,253,255]:[250,247,255]);
    P.push({t:0,p:[cone(a0,y0),cone(a1,y0),cone(a1,y1),cone(a0,y1)],c:base.map(v=>Math.min(255,v*(1+jit))),a:1,s:.2,paper:1});
  }
}
const RW=[222,205,247],RS=[198,175,234];
for(let i=0;i<NS;i++){
  const a0=i*2*Math.PI/NS,a1=(i+1)*2*Math.PI/NS,r0=CR(8)*1.03,r1=CR(10.6)*1.03;
  poly([[r0*Math.cos(a0),8,r0*Math.sin(a0)],[r0*Math.cos(a1),8,r0*Math.sin(a1)],[r1*Math.cos(a1),10.6,r1*Math.sin(a1)],[r1*Math.cos(a0),10.6,r1*Math.sin(a0)]],RW,{s:1});
}
const bz=CR(9.3)*1.03+.4,BY=9.3,bw=(x,y,z)=>[x,y,bz+z];
const bowLoop=sg=>{
  const out=[],inn=[];
  for(let i=0;i<=16;i++){
    const u=i/16,x=sg*(1.2+8.6*Math.sin(Math.PI*u*.5)*(.55+.45*u)),w=Math.sin(Math.PI*u)*(3.6+.7*u);
    const lift=1.1*Math.sin(Math.PI*u),z=2.4*Math.sin(Math.PI*u)+.5+u*.4;
    out.push(bw(x,BY+lift+w,z));inn.push(bw(x,BY+lift-w*.92,z));
  }
  const top=[],bot=[];
  poly([...out,...inn.slice().reverse()],RW,{s:1});
  poly([...out.slice(0,9),...inn.slice(0,9).reverse()].map(q=>[q[0],q[1],q[2]-.15]),RS,{s:.6});
};
bowLoop(1);bowLoop(-1);
const tail=sg=>{
  const L=[],Rr=[];
  for(let i=0;i<=8;i++){const u=i/8,x=sg*(1+u*4.4+Math.sin(u*3)*.8),y=BY-.8-u*9.4,z=1.2+u*1.6,w=.95+u*.5;L.push(bw(x-w,y,z+Math.sin(u*5)*.3));Rr.push(bw(x+w,y-u*.7,z));}
  poly([...L,...Rr.slice().reverse()],RW,{s:1});
};
tail(1);tail(-1);
poly([bw(-1.6,BY+1.7,2.2),bw(1.6,BY+1.7,2.2),bw(1.8,BY-1.4,2.1),bw(-1.8,BY-1.4,2.1)],RS,{s:1});
const LDIR=nrm([-.5,.7,.55]),HV=nrm(add(LDIR,[0,0,1]));
const PIT=-.2,cp=Math.cos(PIT),sp=Math.sin(PIT);
let cs=1,sn=0,S=1,D=230,CXp=0,CYp=0;
const tv=p=>{const x0=p[0],y0=p[1]-32,z0=p[2];const x=x0*cs+z0*sn,z=-x0*sn+z0*cs;return[x,y0*cp-z*sp,y0*sp+z*cp];};
const pj=v=>{const k=D/(D-v[2]);return[CXp+v[0]*S*k,CYp-v[1]*S*k,k];};
const rgb=(c,sh,sp_)=>{const f=v=>Math.max(0,Math.min(255,Math.round(v*sh+255*sp_)));return`rgb(${f(c[0])},${f(c[1])},${f(c[2])})`;};
const SPR={};
function sprite(ci,lv){
  const key=ci*4+lv;if(SPR[key])return SPR[key];
  const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');
  const sh=.72+.1*lv,col=PAL[ci];
  const gr=x.createRadialGradient(14,13,2,20,21,18);
  gr.addColorStop(0,rgb(col,sh*1.3,.14));gr.addColorStop(.55,rgb(col,sh,0));gr.addColorStop(1,rgb(col,sh*.55,0));
  x.fillStyle=gr;x.beginPath();x.ellipse(20,21,17,18.5,0,0,7);x.fill();
  return SPR[key]=c;
}
function draw(ang){
  const W=cv.width,H=cv.height;g.clearRect(0,0,W,H);if(!W)return;
  cs=Math.cos(ang);sn=Math.sin(ang);S=H/69;CXp=W/2;CYp=H*.49;
  { 
    const c0=pj(tv([0,-3,0])),rx=11*S,gr=g.createRadialGradient(c0[0],c0[1],0,c0[0],c0[1],rx);
    gr.addColorStop(0,'rgba(140,110,190,.28)');gr.addColorStop(1,'rgba(140,110,190,0)');
    g.save();g.translate(0,0);g.fillStyle=gr;g.beginPath();g.ellipse(c0[0],c0[1],rx,rx*.28,0,0,7);g.fill();g.restore();
  }
  const items=[];
  for(const p of P){
    if(p.t===0){const v=p.p.map(tv);let z=0;for(const q of v)z+=q[2];items.push({z:z/v.length,p,v});}
    else if(p.t===1){const v=tv(p.c);items.push({z:v[2],p,v});}
    else{const a=tv(p.a),b=tv(p.b);items.push({z:(a[2]+b[2])/2,p,a,b});}
  }
  items.sort((a,b)=>a.z-b.z);
  for(const it of items){
    const p=it.p;
    if(p.t===0){
      const v=it.v,n0=v.length,v0=v[0],v1=v[Math.floor(n0/3)],v2=v[Math.floor(2*n0/3)];
      let n=nrm(cross(sub(v1,v0),sub(v2,v0)));if(n[2]<0)n=mul(n,-1);
      const d=Math.max(0,dot(n,LDIR)),sh=p.paper?.82+.2*d+.03*n[1]:.84+.1*n[1]+.3*d;
      const spc=p.s*Math.pow(Math.max(0,dot(n,HV)),22)*.45;
      let col;
      if(p.paper){const tt=Math.max(0,Math.min(1,(sh-.8)/.2)),cc=lerp([222,208,244],[255,254,255],tt).map(x=>Math.round(x));col=`rgb(${cc[0]},${cc[1]},${cc[2]})`;}
      else col=rgb(p.c,sh,spc);
      g.beginPath();v.forEach((q,i)=>{const s=pj(q);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);});g.closePath();
      g.fillStyle=col;g.fill();g.strokeStyle=col;g.lineWidth=.7;g.stroke();
    }else if(p.t===1){
      const s=pj(it.v),r=p.r*S*s[2],lv=Math.max(0,Math.min(3,Math.floor((it.v[2]+16)/32*3.99)));
      g.drawImage(sprite(p.ci,lv),s[0]-r,s[1]-r*1.08,r*2,r*2.16);
    }else{
      const a=pj(it.a),b=pj(it.b);
      g.strokeStyle=rgb(p.col,.9,0);g.lineWidth=Math.max(.6,p.w*S*a[2]);g.lineCap='round';
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
    }
  }
}
window.__bq=draw;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastW=0,lastT=0;
function size(){
  const r=cv.getBoundingClientRect();if(!r.width)return false;
  const dpr=Math.min(1.75,devicePixelRatio||1),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;lastW=0;}
  return true;
}
function loop(t){
  if(document.body.classList.contains('onhome')&&!document.hidden&&size()){
    if(!still){if(t-lastT>30){lastT=t;draw(t/26000*2*Math.PI+.4);}}
    else if(lastW!==cv.width){draw(.5);lastW=cv.width;}
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
