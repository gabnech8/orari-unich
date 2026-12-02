const $=id=>document.getElementById(id);
const TZ='Europe/Rome', BASE='https://unich.prod.up.cineca.it';
const formatter=(opts)=>new Intl.DateTimeFormat('it-IT',{timeZone:TZ,...opts});
const clock=formatter({hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const longDay=formatter({weekday:'long',day:'numeric',month:'long'});
const shortDay=formatter({weekday:'short',day:'numeric'});
const shortDate=formatter({day:'numeric',month:'short',year:'numeric'});
const parts=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function dateParts(t){return Object.fromEntries(parts.formatToParts(t).map(x=>[x.type,x.value]));}
function dayKey(t){const p=dateParts(t);return `${p.year}-${p.month}-${p.day}`;}
function addDays(s,n){const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function romeMidnight(s){const target=Date.parse(s+'T00:00:00Z');let t=target;for(let i=0;i<3;i++){const p=dateParts(t);t+=target-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);}return new Date(t).toISOString();}
function monday(s){return addDays(s,-((new Date(s+'T00:00:00Z').getUTCDay()+6)%7));}
function noon(s){return new Date(s+'T12:00:00Z');}
function norm(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function node(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function opt(v,t){const o=node('option',t);o.value=v;return o;}
function saved(){try{return JSON.parse(localStorage.getItem('orari-unich-choice')||'null');}catch{return null;}}
function saveChoice(c){try{if($('remember').checked)localStorage.setItem('orari-unich-choice',JSON.stringify(c));else localStorage.removeItem('orari-unich-choice');}catch{}}
let courses=[],teachers=[],mode="course",courseError="",teacherError="",active=null,week=monday(dayKey(Date.now())),day=dayKey(Date.now()),view='week',lessons=[],controller=null,seq=0,loaded=false;
function matchCourse(c,q){const alias=c.nome.includes('Economia e Business Analytics')?' CLEBA ':'';return norm(c.nome+alias).includes(norm(q));}
function fillCourses(preferred=''){
 const s=$('course');s.replaceChildren(opt('','Seleziona un corso'));for(const c of courses.filter(c=>matchCourse(c,$('search').value)))s.append(opt(c.nome,c.nome));if([...s.options].some(o=>o.value===preferred))s.value=preferred;fillYears();
}
function fillYears(preferred=''){
 const c=courses.find(c=>c.nome===$('course').value),y=$('year');y.replaceChildren();if(!c){y.disabled=true;$('pathbox').hidden=true;$('load').disabled=true;return;}
 const ys=[...new Set(c.calendari.map(x=>x.anno??0))].sort((a,b)=>a-b);for(const n of ys)y.append(opt(String(n),n?`${n}° anno`:'Non applicabile'));y.disabled=false;if(ys.map(String).includes(preferred))y.value=preferred;fillPaths();
}
function fillPaths(preferred=''){
 const c=courses.find(c=>c.nome===$('course').value);if(!c)return;const entries=c.calendari.filter(x=>(x.anno??0)===Number($('year').value));const p=$('path');p.replaceChildren();for(const x of entries)p.append(opt(x.id,x.descrizione));if(entries.some(x=>x.id===preferred))p.value=preferred;$('pathbox').hidden=entries.length===1&&/^\d+\s*anno$/i.test(entries[0].descrizione);$('load').disabled=!entries.length;
}
function fillTeachers(preferred=''){
 const t=$('teacher');t.replaceChildren(opt('','Seleziona un docente'));
 const words=norm($('teacher-search').value).split(/\s+/).filter(Boolean);
 const found=teachers.filter(d=>words.every(w=>norm(d.nomeCompleto).includes(w)));
 for(const d of found)t.append(opt(d.matricola,d.nomeCompleto));
 if(found.some(d=>d.matricola===preferred))t.value=preferred;
 else if(words.length&&found.length===1)t.value=found[0].matricola;
 $('load').disabled=!t.value;
}
function setMode(m){
 mode=m;$('course-fields').hidden=m!=='course';$('teacher-fields').hidden=m!=='teacher';
 $('mode-course').setAttribute('aria-pressed',String(m==='course'));$('mode-teacher').setAttribute('aria-pressed',String(m==='teacher'));
 if(m==='teacher'){fillTeachers($('teacher').value);$('catalog-info').textContent=teacherError||`${teachers.length} docenti · Dipartimento di Economia (copertura parziale dell’ateneo)`;}
 else{const y=$('year').value,p=$('path').value;fillCourses($('course').value);fillYears(y);fillPaths(p);$('catalog-info').textContent=courseError||`${Math.max(0,courses.length-2)} pagine di corsi · ${courses.reduce((n,c)=>n+c.calendari.length,0)} calendari pubblici`;}
}
function selected(){if(mode==='teacher'){const d=teachers.find(d=>d.matricola===$('teacher').value);return d?{kind:'teacher',matricola:d.matricola,corso:d.nomeCompleto,descrizione:d.dipartimento||'Docente',url:d.calendario}:null;}const c=courses.find(c=>c.nome===$('course').value);const x=c?.calendari.find(x=>x.id===$('path').value);return x?{...x,corso:c.nome,fonte:c.fonte}:null;}
function setStatus(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function normalise(data,start){if(!Array.isArray(data))throw Error('Formato della risposta inatteso');const out=new Map();for(const x of data){if(!x||!x.dataInizio||!x.dataFine)throw Error('Impegno privo di data');const a=new Date(x.dataInizio),b=new Date(x.dataFine);if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a)throw Error('Orario non valido');const date=dayKey(a);if(date<start||date>=addDays(start,7))continue;if(x.indisponibilita||x.indisponibilitaTotale||x.indisponibilitaTotaleAule)continue;if(x.attivo===false&&x.stato!=='A')continue;const teachers=(x.risorse||[]).map(r=>r.docente).filter(Boolean);const rooms=(x.risorse||[]).map(r=>r.aula).filter(Boolean);const people=teachers.length?teachers:(x.docenti||[]);const places=rooms.length?rooms:(x.aule||[]);const unique=a=>[...new Set(a.filter(Boolean))];const l={id:x.id||x._id||`${x.eventoId||x.nome}-${x.dataInizio}-${x.dataFine}`,title:x.nome||x.evento?.dettagliDidattici?.[0]?.nome||'Attività didattica',start:a.toISOString(),end:b.toISOString(),date,teachers:unique(people.map(d=>[d.nome,d.cognome].filter(Boolean).join(' '))),rooms:unique(places.map(r=>[r.descrizione?'Aula '+r.descrizione:'',r.edificio?.descrizione].filter(Boolean).join(' · '))),courses:unique((x.evento?.dettagliDidattici||[]).map(d=>[d.corso?.descrizione,d.annoCorso?`${d.annoCorso}° anno`:''].filter(Boolean).join(' · ')).filter(Boolean).concat(x.evento?.dettagliDidattici?.length?[]:(x.corsi||[]).map(c=>c.descrizione))),state:x.stato||'',cancelled:x.stato==='A',type:x.tipoAttivita?.descrizione||''};out.set(l.id,l);}return [...out.values()].sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title));}
function updateWeek(){ $('week-label').textContent=`${shortDate.format(noon(week))} – ${shortDate.format(noon(addDays(week,6)))}`;const d=$('days');d.replaceChildren();for(let i=0;i<7;i++){const k=addDays(week,i),b=node('button',shortDay.format(noon(k)));b.setAttribute('aria-pressed',String(day===k));b.onclick=()=>{day=k;updateWeek();render();};d.append(b);}d.hidden=view!=='day';$('daily').setAttribute('aria-pressed',String(view==='day'));$('weekly').setAttribute('aria-pressed',String(view==='week'));}
function visible(){return lessons.filter(l=>(!$('subject').value||l.title===$('subject').value)&&($('cancelled').checked||!l.cancelled)&&(view==='week'||l.date===day));}
function renderUpcoming(){const target=$('upcoming');target.hidden=true;if(!loaded)return;const now=Date.now();if(dayKey(now)<week||dayKey(now)>=addDays(week,7))return;const ongoing=lessons.find(l=>l.state==='P'&&Date.parse(l.start)<=now&&Date.parse(l.end)>now);const next=lessons.find(l=>l.state==='P'&&Date.parse(l.start)>now);const l=ongoing||next;if(!l)return;target.hidden=false;target.textContent=ongoing?`In corso · ${l.title} · fino alle ${clock.format(new Date(l.end))}`:`Prossima lezione · ${l.title} · ${longDay.format(new Date(l.start))}, ${clock.format(new Date(l.start))}`;}
function render(){const root=$('lessons');root.replaceChildren();$('export').disabled=!loaded||!visible().some(l=>l.state==='P');renderUpcoming();if(!loaded)return;const rows=visible();if(!rows.length){root.append(node('p','Nessuna lezione per il periodo e i filtri selezionati.','empty'));return;}let prev='';for(const l of rows){if(l.date!==prev){root.append(node('h3',longDay.format(noon(l.date)),'day-heading'));prev=l.date;}const a=node('article',null,'lesson'+(l.cancelled?' cancel':''));const times=node('div');times.append(node('time',clock.format(new Date(l.start))),node('time',clock.format(new Date(l.end)),'end'));const detail=node('div');detail.append(node('h3',l.title));if(active?.kind==='teacher'&&l.courses.length)detail.append(node('div',l.courses.join(' / '),'detail'));if(l.teachers.length)detail.append(node('div',l.teachers.join(', '),'detail'));detail.append(node('div',l.rooms.join(' / ')||'Aula non indicata','detail'));if(l.type&&l.type!=='Lezione')detail.append(node('div',l.type,'detail'));if(l.cancelled||l.state!=='P')detail.append(node('div',l.cancelled?'ANNULLATA':l.state==='S'?'SOSPESA (stato S)':'Stato Cineca: '+(l.state||'non indicato'),'flag'));a.append(times,node('div',null,'stripe'),detail);root.append(a);}}
// Keep the current timetable on screen during an in-place refresh.
let lastUpdated=null;
async function load({quiet=false}={}){
 if(!active)return;
 const keep=quiet&&loaded;
 controller?.abort();controller=new AbortController();const local=controller,token=++seq;
 const timeout=setTimeout(()=>local.abort(),25000);
 if(!keep){loaded=false;lessons=[];lastUpdated=null;$('subject').replaceChildren(opt('','Tutte le materie'));updateWeek();render();}
 setStatus(keep?'Aggiornamento da Cineca…':'Caricamento da Cineca…');$('refresh').disabled=true;
 try{
  const isTeacher=active.kind==='teacher';
  const common={clienteId:'5a65a9ebd9fe4f6d0ccf9df6',pianificazioneTemplate:false,dataInizio:romeMidnight(week),dataFine:romeMidnight(addDays(week,7))};
  const payload=isTeacher?{...common,matricolaDocente:active.matricola,provvisorio:false}:{...common,mostraImpegniAnnullati:true,mostraIndisponibilitaTotali:true,filtroSfondoId:null,linkCalendarioId:active.id};
  const r=await fetch(BASE+'/api/Impegni/'+(isTeacher?'impegniCalendarioPubblicoDocente':'getImpegniCalendarioPubblico'),{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:local.signal});
  if(!r.ok)throw Error(`HTTP ${r.status}`);
  const data=await r.json();if(token!==seq)return;
  const fresh=normalise(data,week);const changed=!keep||JSON.stringify(fresh)!==JSON.stringify(lessons);
  const subject=$('subject').value;
  lessons=fresh;loaded=true;lastUpdated=new Date();
  if(changed){
   $('subject').replaceChildren(opt('','Tutte le materie'));
   for(const t of [...new Set(lessons.map(l=>l.title))].sort((a,b)=>a.localeCompare(b,'it'))) $('subject').append(opt(t,t));
   if([...$('subject').options].some(o=>o.value===subject))$('subject').value=subject;
   render();
  }else renderUpcoming();
  setStatus(`${lessons.length} impegni didattici · aggiornato alle ${clock.format(lastUpdated)} (ora italiana)`);
 }catch(e){
  if(token!==seq)return;
  const reason=e.name==='AbortError'?'tempo scaduto':e.message;
  if(keep&&lastUpdated){setStatus(`Aggiornamento non riuscito (${reason}). Orari dell’ultimo aggiornamento: ${shortDate.format(lastUpdated)}, ${clock.format(lastUpdated)}. Riprova.`,true);renderUpcoming();}
  else setStatus(`Impossibile caricare gli orari (${reason}). Riprova o apri il calendario ufficiale.`,true);
 }finally{clearTimeout(timeout);if(token===seq){controller=null;$('refresh').disabled=false;}}
}
// Visibility covers mobile Home/lock/app switching; focus also covers desktop windows.
// A single pending flag and a short debounce merge overlapping lifecycle events.
let resumePending=false,resumeTimer=null;
function markAway(){resumePending=true;clearTimeout(resumeTimer);resumeTimer=null;}
function refreshOnReturn(){
 if(!resumePending||document.visibilityState!=='visible')return;
 clearTimeout(resumeTimer);
 resumeTimer=setTimeout(()=>{
  resumeTimer=null;
  if(document.visibilityState!=='visible'||!resumePending)return;
  resumePending=false;
  if(!active||$('schedule').hidden||controller)return;
  load({quiet:true});
 },150);
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden')markAway();else refreshOnReturn();
});
window.addEventListener('blur',markAway);
window.addEventListener('focus',refreshOnReturn);
window.addEventListener('pagehide',markAway);
window.addEventListener('pageshow',e=>{if(e.persisted){resumePending=true;refreshOnReturn();}});
// Two exclusive screens; history stores only a catalog key, not lessons.
const SCREEN_KEY='orari-unich-screen';
function choiceKey(c){return c.kind==='teacher'?{kind:'teacher',matricola:c.matricola}:{kind:'course',id:c.id};}
function resolveChoice(key){
 if(!key)return null;
 if(key.kind==='teacher'){const d=teachers.find(d=>d.matricola===key.matricola);return d?{kind:'teacher',matricola:d.matricola,corso:d.nomeCompleto,descrizione:d.dipartimento||'Docente',url:d.calendario}:null;}
 for(const c of courses){const x=c.calendari.find(x=>x.id===key.id);if(x)return {...x,corso:c.nome,fonte:c.fonte};}return null;
}
function restoreFields(c){
 $('search').value='';$('teacher-search').value='';setMode(c.kind==='teacher'?'teacher':'course');
 if(c.kind==='teacher')fillTeachers(c.matricola);else{fillCourses(c.corso);fillYears(String(c.anno??0));fillPaths(c.id);}
}
function showSearch(focus=true){
 ++seq;controller?.abort();controller=null;active=null;loaded=false;lessons=[];render();setStatus('');
 $('schedule').hidden=true;$('search-screen').hidden=false;
 document.title='Orari UniCh · Cerca un orario';
 if(focus){window.scrollTo(0,0);$('select-title').focus({preventScroll:true});}
}
function openChoice(c,{navigate=true,remember=true,focus=true}={}){
 if(!c)return;active=c;if(remember)saveChoice(c);
 if(navigate)history.pushState({[SCREEN_KEY]:'schedule',choice:choiceKey(c)},'');
 $('search-screen').hidden=true;$('schedule').hidden=false;
 $('calendar-title').textContent=c.corso;$('chosen').textContent=c.descrizione;$('official').href=c.url;
 document.title=`Orari UniCh · ${c.corso}`;
 week=monday(dayKey(Date.now()));day=dayKey(Date.now());load();
 if(focus){window.scrollTo(0,0);$('calendar-title').focus({preventScroll:true});}
}
function backToSearch(){if(history.state?.[SCREEN_KEY]==='schedule')history.back();else showSearch();}
window.addEventListener('popstate',()=>{const state=history.state;const c=state?.[SCREEN_KEY]==='schedule'?resolveChoice(state.choice):null;if(c){restoreFields(c);openChoice(c,{navigate:false,remember:false});}else showSearch();});

function move(n){week=addDays(week,n*7);day=addDays(day,n*7);load();}
function icsEscape(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
function stamp(s){return new Date(s).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');}
function fold(s){const enc=new TextEncoder();let lines=[],cur='',len=0;for(const ch of s){const n=enc.encode(ch).length;if(len+n>75){lines.push(cur);cur=' ';len=1;}cur+=ch;len+=n;}lines.push(cur);return lines.join('\r\n ' ).replace(/\r\n  /g,'\r\n ');}
function exportIcs(){const rows=visible().filter(l=>l.state==='P');if(!rows.length)return;const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Orari UniCh//IT','CALSCALE:GREGORIAN'];for(const l of rows)lines.push('BEGIN:VEVENT',`UID:${icsEscape(l.id)}@orari-unich`, `DTSTAMP:${stamp(Date.now())}`,`DTSTART:${stamp(l.start)}`,`DTEND:${stamp(l.end)}`,`SUMMARY:${icsEscape(l.title)}`,`LOCATION:${icsEscape(l.rooms.join(' / '))}`,`DESCRIPTION:${icsEscape(l.teachers.join(', ')+'\n'+active.url)}`,'END:VEVENT');lines.push('END:VCALENDAR');const u=URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}));const a=node('a');a.href=u;a.download=`orari-unich-${week}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function readCatalog(url){const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
async function init(){
 await Promise.all([
 readCatalog('calendari.json').then(data=>{courses=data.corsi.sort((a,b)=>a.nome.localeCompare(b.nome,'it'));}).catch(e=>{courseError='Impossibile leggere il catalogo corsi: '+e.message;}),
 readCatalog('docenti.json').then(data=>{teachers=data.docenti.sort((a,b)=>a.nomeCompleto.localeCompare(b.nomeCompleto,'it'));}).catch(e=>{teacherError='Impossibile leggere il catalogo docenti: '+e.message;})
 ]);
 const state=history.state;const previous=saved();const c=resolveChoice(state?.[SCREEN_KEY]==='schedule'?state.choice:previous);
 $('remember').checked=!!previous||!state?.[SCREEN_KEY];
 setMode(c?.kind==='teacher'?'teacher':'course');if(c)restoreFields(c);
 if(state?.[SCREEN_KEY]==='schedule'&&c){openChoice(c,{navigate:false,remember:false,focus:false});}
 else if(state?.[SCREEN_KEY]==='search'){showSearch(false);}
 else{history.replaceState({[SCREEN_KEY]:'search'},'');if(c)openChoice(c,{remember:false,focus:false});}

}
$('mode-course').onclick=()=>setMode('course');$('mode-teacher').onclick=()=>setMode('teacher');$('teacher-search').oninput=()=>fillTeachers($('teacher').value);$('teacher').onchange=()=>{$('load').disabled=!$('teacher').value;};
$('search').oninput=()=>fillCourses($('course').value);$('course').onchange=()=>fillYears();$('year').onchange=()=>fillPaths();$('load').onclick=()=>openChoice(selected());$('back-search').onclick=backToSearch;$('remember').onchange=()=>{if(!$('remember').checked)saveChoice(null);};$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('today').onclick=()=>{day=dayKey(Date.now());const w=monday(day);if(w!==week){week=w;load();}else{updateWeek();render();}};$('refresh').onclick=()=>load({quiet:true});$('daily').onclick=()=>{view='day';updateWeek();render();};$('weekly').onclick=()=>{view='week';updateWeek();render();};$('subject').onchange=render;$('cancelled').onchange=render;$('export').onclick=exportIcs;
init();setInterval(renderUpcoming,60000);if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
