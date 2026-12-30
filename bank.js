(async()=>{
'use strict';
document.getElementById('available').textContent='Загружаем задания…';
try{
 if(window.workbookParts?.length!==10)throw Error('parts');
 const bytes=Uint8Array.from(atob(window.workbookParts.join('')),c=>c.charCodeAt(0));
 const unpack=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 window.courseBank=await new Response(unpack).json();
 delete window.workbookParts;
}catch{
 document.getElementById('available').textContent='Не удалось загрузить задания. Обновите страницу в современном браузере.';
 return
}

const $=id=>document.getElementById(id);
const E=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const labels={
 ege:'Средства связи|Значение слова|Стилистический анализ|Ударения|Паронимы|Лексические нормы|Формы слов|Грамматические ошибки|Гласные в корне|Приставки|Суффиксы|Глаголы и причастия|НЕ и НИ|Слитно, раздельно, дефис|Н и НН|Однородные члены и ССП|Обособление|Вводные слова и обращения|Сложноподчинённые предложения|Разные виды связи|Пунктуационный анализ|Средства выразительности|Содержание текста|Типы речи|Лексический анализ|Связь предложений|Сочинение',
 oge:'Изложение|Грамматическая основа|Синтаксический анализ|Пунктуационные правила|Знаки препинания|Орфографический анализ|Пропущенные буквы|Формы слов|Словосочетания|Содержание текста|Средства выразительности|Лексический анализ|Сочинение'
};
let all,exam,topic=0,chosen=[],byId,page=0,view=false,results=[],books=window.courseBank,timer;
const tag=q=>q.v?'book':q.f?'fipi':'own',origin=q=>q.v?'Р. А. Дощинский · ЕГЭ 2027 · вариант '+q.v:q.f?'ФИПИ · '+q.f+(q.i.startsWith('o')?' · Решу ОГЭ № '+q.i.slice(1):''):'Авторские · Однажды на уроке';
const ref=q=>q.i.startsWith('o')&&q.f?'<a target="_blank" rel="noopener" href="https://rus-oge.sdamgia.ru/problem?id='+q.i.slice(1)+'">'+E(origin(q))+' ↗</a>':E(origin(q));
const text=q=>q.t?books[exam].texts[q.t]:'';
const opt=(v,s)=>'<option value="'+v+'">'+E(s)+'</option>';
function message(s){$('alert').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('alert').textContent='',7000)}
async function api(data){let r=await fetch('https://functions.yandexcloud.net/d4e7hnnq19salfmeiuiq',{method:'POST',body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error();let j=await r.json();if(j.error)throw Object.assign(Error(j.error),{notice:j.error});return j}
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[\ś.,;:!?«»"–—-]+/g,'');
// Ссылки на варианты. Личный ключ учителя остаётся в этом браузере.
const bankRnd=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const bankDate=n=>new Date(n*1000).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const examName=c=>c==='oge'?'ОГЭ':'ЕГЭ';
const tasksFor=c=>new Map([...window.authored[c],...books[c].tasks].map(q=>[q.i,q]));
const bankFail=e=>e.notice||'Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.';
const asList=ids=>ids.join('.');
if(document.body.hasAttribute('data-pupil')){
 const [c,room,serial]=location.hash.slice(1).split('/');
 if(!['ege','oge'].includes(c)||!/^[a-f0-9]{64}$/.test(room)||!serial){$('available').textContent='Попросите у преподавателя полную ссылку на вариант.';return}
 exam=c;const ids=serial.split('.'),map=tasksFor(c),qs=ids.map(i=>map.get(i));
 if(qs.some(q=>!q)||new Set(ids).size!==ids.length){$('available').textContent='Ссылка неполная. Откройте её из сообщения учителя.';return}
 const store='variant:v2:'+room;
 let user;try{user=JSON.parse(sessionStorage.getItem(store))}catch{}
 const save=()=>{try{sessionStorage.setItem(store,JSON.stringify(user))}catch{}};
 $('available').textContent=examName(c)+' · Заданий в варианте — '+qs.length;
 const form=$('nameForm'),work=$('work'),intro=$('intro');
 function paint(){
  intro.hidden=true;work.hidden=false;
  const printed=new Map();
  $('questions').innerHTML=qs.map((q,i)=>{
   let context='';
   if(q.t){let seen=printed.get(q.t);context='<details '+(!seen?'open':'')+'><summary>Исходный текст'+(seen?' к заданию '+seen:'')+'</summary><div class="passage">'+E(text(q))+'</div></details>';if(!seen)printed.set(q.t,i+1)}
   if(q.audio)context+='<button type="button" data-audio="'+i+'">Прослушать текст</button> <button type="button" data-stop>Стоп</button>';
   return '<article><h3>'+(i+1)+'. Задание № '+q.n+'</h3>'+context+'<div class="q">'+E(q.q)+'</div><label class="ans">Ваш ответ'+(q.long?'<textarea rows="12" maxlength="4000" placeholder="Напишите текст здесь"></textarea>':'<input maxlength="90" autocomplete="off" spellcheck="false">')+'</label><p class="feedback"></p></article>'
  }).join('');
  const fields=[...$('questions').querySelectorAll('input,textarea')];
  const info=$('submission'),send=$('handin');
  function feedback(){
   let right=0,auto=0,written=0;
   fields.forEach((f,i)=>{
    const q=qs[i],v=user.values[i]||'',msg=f.parentElement.nextElementSibling;
    if(q.long){if(v.trim())written++;msg.textContent=v.trim()?'На проверке у учителя':'Нет ответа'}
    else{auto++;let ok=good(q,v);right+=+ok;msg.textContent=ok?'✓ Верно':v.trim()?'Есть ошибка':'Нет ответа';msg.className='feedback '+(ok?'':'bad')}
    f.disabled=true
   });
   send.hidden=true;$('acceptBlank').hidden=true;
   info.textContent='Работа передана учителю.'+(auto?' Верно '+right+' из '+auto+'.':'')+(written?' На проверке у учителя — '+written+'.':'');
  }
  function count(){
   const n=user.values.filter(v=>v?.trim()).length;
   $('answered').textContent='Заполнено '+n+' из '+qs.length;
   $('acceptBlank').hidden=n===qs.length||user.done||user.next>0;
   send.disabled=!n;
  }
  fields.forEach((f,i)=>{
   f.value=user.values[i]||'';
   f.oninput=()=>{user.values[i]=f.value;$('allowSkip').checked=false;info.textContent='';save();count()};
  });
  count();
  if(user.done)feedback();
  else if(user.next){fields.forEach(f=>f.disabled=true);send.textContent='Продолжить отправку';info.textContent='Часть ответов уже передана.'}
  $('questions').onclick=e=>{
   let b=e.target.closest('button');if(!b)return;
   if(!window.speechSynthesis){info.textContent='Браузер не поддерживает чтение вслух. Попросите учителя прочитать текст.';return}
   speechSynthesis.cancel();
   if(b.hasAttribute('data-audio')){let u=new SpeechSynthesisUtterance(qs[+b.dataset.audio].audio);u.lang='ru-RU';u.rate=.88;speechSynthesis.speak(u)}
  };
  send.onclick=async()=>{
   if(user.done||send.disabled)return;
   if(!user.next&&fields.some(f=>!f.value.trim())&&!$('allowSkip').checked){
    info.textContent='Остались пустые поля. Заполните их или отметьте «Сдать с пропусками».';return
   }
   send.disabled=true;fields.forEach(f=>f.disabled=true);
   try{
    const packets=[];
    for(const [i,q] of qs.entries()){
     const v=(user.values[i]||'').trim().replace(/\r?\n/g,'↵');
     const parts=v?v.match(/[\s\S]{1,20}/gu).map(s=>'['+s+']'):['[]'];
     const count=Math.ceil(parts.length/14);
     for(let p=0;p<count;p++)packets.push([q.i,String(count),...parts.slice(p*14,(p+1)*14)]);
    }
    for(let i=user.next;i<packets.length;i++){
     info.textContent='Передаём ответы · '+(i+1)+' из '+packets.length+'. Не закрывайте страницу.';
     await api({op:'send',key:room,names:user.names,token:user.token,i,seq:i+2,ans:packets[i]});
     user.next=i+1;save()
    }
    user.done=true;save();feedback()
   }catch(e){
    info.textContent=bankFail(e)+' Ответы сохранены в этой вкладке.';send.disabled=false;send.textContent='Продолжить отправку';
    if(!user.next)fields.forEach(f=>f.disabled=false)
   }
  };
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  const names=[$('last').value,$('first').value].map(v=>v.trim().replace(/ +/g,' '));
  if(!names.every(v=>/^\p{L}+(?:[ '’‑-]\p{L}+)*$/u.test(v))){$('joinStatus').textContent='Введите фамилию и имя буквами.';return}
  user={names,token:bankRnd(),values:qs.map(()=>''),next:0,done:false};
  $('joinStatus').textContent='Открываем вариант…';$('join').disabled=true;
  try{
   await api({op:'send',key:room,names,token:user.token,i:-1,seq:1,ans:['join']});save();paint()
  }catch(e){$('joinStatus').textContent=bankFail(e)}
  finally{$('join').disabled=false}
 };
 if(user?.names)paint();else intro.hidden=false;
 window.addEventListener('hashchange',()=>location.reload());
 return
}
const roomFile='variants:teacher:v2';
let assigned=[],current=null,autoPoll,revision=0;
const readRooms=()=>{try{return JSON.parse(localStorage.getItem(roomFile))||[]}catch{return []}};
function populate(selected){
 assigned=readRooms().filter(r=>r.exam===exam&&(!r.expires||r.expires*1000>Date.now()));
 $('sentCount').textContent='Мои работы · '+assigned.length;
 $('sent').innerHTML=assigned.map(r=>opt(r.room,r.title+' · '+bankDate(r.created))).join('');
 if(selected)$('sent').value=selected;
 $('sent').hidden=!assigned.length;
 $('roomTools').hidden=!assigned.length;
 $('emptyWork').hidden=!!assigned.length;
}
const shareURL=r=>new URL('variant.html#'+r.exam+'/'+r.room+'/'+asList(r.ids),location.href).href;
function drawResults(r,group){
 const who=Object.values(group||{}),qs=r.ids.map(i=>byId.get(i));
 const stats=qs.map((q,i)=>({n:i+1,sent:0,right:0,skip:0,task:q}));
 const expanded=new Set([...$('answers').querySelectorAll('details[open]')].map(e=>e.dataset.detail));
 const students=who.map((person,j)=>{
  let completed=0,marked=0,right=0,essay=0,received=0,cursor=0;
  let sections=stats.map((s,i)=>{
   const q=s.task,packet=person.log?.[cursor]?.[0];
   if(!q||!Array.isArray(packet)||packet[0]!==q.i||packet.length<3)return '';
   const size=Number(packet[1]);
   if(!Number.isInteger(size)||size<1||size>15)return '';
   const pages=Array.from({length:size},(_,k)=>person.log?.[cursor+k]?.[0]);
   cursor+=size;
   if(pages.some(arr=>!Array.isArray(arr)||arr[0]!==q.i||Number(arr[1])!==size))return '';
   const value=pages.flatMap(arr=>arr.slice(2)).map(z=>z.slice(1,-1)).join('').replaceAll('↵','\n');
   received++;s.sent++;
   const ok=value&&!q.long&&good(q,value);
   if(value){completed++;if(q.long)essay++;else marked++}else s.skip++;
   if(ok){s.right++;right++}
   return '<p><b>'+s.n+'. № '+q.n+' · '+(!value?'Пропуск':q.long?'Проверить вручную':ok?'Верно':'Ошибка')+'</b><br><span class="longText">'+E(value||'—')+'</span>'+(!q.long&&!ok?'<br>Верный ответ — '+E(q.a.replaceAll('|',' / ')):'')+'</p>'
  }).join('');
  return '<details data-detail="s'+j+'"><summary>'+E(person.name||'Ученик')+' · '+(received===qs.length?'Сдано':received?'Передаёт ответы':'Приступил')+' · Заполнено '+completed+' из '+qs.length+' · Верно '+right+' из '+marked+(essay?' · На проверке '+essay:'')+'</summary>'+sections+'</details>'
 }).join('');
 const tasks=stats.map(s=>'<details data-detail="t'+s.n+'"><summary>'+s.n+'. № '+s.task.n+' · Ответили '+(s.sent-s.skip)+(s.task.long?' · Развёрнутый ответ':' · Ошиблись '+(s.sent-s.skip-s.right))+' · Пропустили '+s.skip+'</summary><div class="longText">'+E(s.task.q)+'\n\n'+E(s.task.a.replaceAll('|',' / '))+'\n'+E(s.task.x)+'</div></details>').join('');
 const html='<h3>По ученикам · '+who.length+'</h3>'+(students||'<p>Пока никто не открыл работу.</p>')+'<h3>По заданиям · '+qs.length+'</h3>'+tasks;
 if($('answers').dataset.stamp===String(revision)&&$('answers')._html===html)return;
 $('answers').innerHTML=html;$('answers').dataset.stamp=String(revision);$('answers')._html=html;
 for(const d of $('answers').querySelectorAll('details'))d.open=expanded.has(d.dataset.detail)
}
function stopReports(){revision++;clearTimeout(autoPoll);current=null;$('answers').replaceChildren();$('workLink').value='';$('roomState').textContent=''}
async function showRoom(){
 stopReports();
 const seq=revision,r=assigned.find(x=>x.room===$('sent').value);
 if(!r)return;
 current=r;$('workLink').value=shareURL(r);$('roomState').textContent='Проверяем ответы…';$('copyWork').textContent='Скопировать ссылку';$('endWork').hidden=true;
 async function check(){
  try{
   const data=await api({op:'read',key:r.key});
   if(seq!==revision)return;
   let end=data.end*1000<=Date.now();
   $('roomState').textContent=(end?'Приём ответов завершён':'Приём ответов до '+bankDate(data.end))+(r.expires?' · Результаты до '+bankDate(r.expires):'');
   $('endWork').hidden=end;drawResults(r,data.group);if(end)return
  }catch(e){if(seq!==revision)return;$('roomState').textContent=bankFail(e)}
  autoPoll=setTimeout(check,7000)
 }
 await check()
}
$('assign').onclick=async()=>{
 const ids=visible().map(q=>q.i),c=exam;
 if(!ids.length)return;
 if(ids.length>50||ids.length+14*visible().filter(q=>q.long).length>75)return message('Разделите работу на две ссылки. Для одного варианта выберите до 50 заданий, в том числе не более четырёх развёрнутых ответов.');
 const title=$('workTitle').value.trim()||examName(c)+' · Заданий '+ids.length;
 const button=$('assign');button.disabled=true;button.textContent='Создаём ссылку…';
 try{
  localStorage.setItem(roomFile,JSON.stringify(readRooms()));
  const key=bankRnd(),res=await api({op:'start',key});
  if(!res.room)throw Error();
  const row={title,ids,key,room:res.room,expires:res.expires,created:Math.floor(Date.now()/1000),exam:c};
  localStorage.setItem(roomFile,JSON.stringify([row,...readRooms()]));
  if(c===exam){
   populate(row.room);$('sentBox').open=true;showRoom();$('sentBox').scrollIntoView({block:'start'});$('workTitle').value=''
  }
 }catch(e){message(e.notice||'Не удалось создать ссылку. Проверьте сеть и разрешите браузеру сохранять данные.')}
 finally{button.disabled=false;button.textContent='Создать ссылку для ученика'}
};
$('sentBox').ontoggle=()=>{if(!$('sentBox').open)stopReports();else if(!current){populate($('sent').value);showRoom()}};
$('sent').onchange=showRoom;
$('copyWork').onclick=async()=>{
 $('workLink').select();
 try{await navigator.clipboard.writeText($('workLink').value);$('copyWork').textContent='✓ Скопировано'}catch{message('Скопируйте выделенную ссылку вручную.')}
};
$('endWork').onclick=async()=>{
 if(!current||!confirm('Завершить приём ответов? Вы по-прежнему сможете просмотреть результаты.'))return;
 const r=current;
 try{await api({op:'close',key:r.key});if(current===r)showRoom()}catch(e){message(bankFail(e))}
};

function start(){
 window.speechSynthesis?.cancel();
 stopReports();$('sentBox').open=false;
 exam=location.hash==='#oge'?'oge':'ege';topic=0;view=false;
 populate();
 $('back').href='teacher12.html#course/'+exam;
 for(let c of ['oge','ege'])$(c).classList.toggle('active',exam===c);
 all=[...window.authored[exam],...(books?.[exam].tasks||[])].sort((a,b)=>a.n-b.n);
 byId=new Map(all.map(q=>[q.i,q]));
 try{chosen=JSON.parse(localStorage.getItem('edu.set.'+exam))||[]}catch{chosen=[]}
 $('available').textContent='Всего заданий — '+all.length;
 $('info').textContent=exam==='ege'?'36 вариантов Дощинского · 47 заданий ФИПИ · 12 авторских':'1 064 задания ФИПИ · 18 авторских';
 $('search').value='';$('source').innerHTML=opt('','Все источники')+opt('own','Авторские')+(books?opt('fipi','ФИПИ')+(exam==='ege'?opt('book','Дощинский'):''):'');
 $('edition').innerHTML=opt(0,'Все варианты')+Array.from({length:36},(_,k)=>opt(k+1,'Вариант '+(k+1))).join('');
 const rows=['Все задания',...labels[exam].split('|')].map((t,n)=>[n,t,n?all.filter(q=>q.n===n).length:all.length]).filter(a=>a[2]);
 $('topics').innerHTML=rows.map(([n,t,k])=>'<button data-number="'+n+'"><b>'+(n||'№')+'</b>'+t+'<span>'+k+'</span></button>').join('');
 $('topic').innerHTML=rows.map(([n,t,k])=>opt(n,(n?'№ '+n+' · ':'')+t+' ('+k+')')).join('');
 filter();
}
function filter(){
 page=0;view=false;
 const s=$('source').value,r=$('search').value.trim().toLowerCase().replaceAll('ё','е'),v=+$('edition').value;
 $('topic').value=topic;
 for(const btn of $('topics').children)btn.classList.toggle('active',+btn.dataset.number===topic);
 $('edition').hidden=s!=='book';$('whole').hidden=s!=='book'||!v;
 results=all.filter(q=>(!topic||q.n===topic)&&(!s||tag(q)===s)&&(s!=='book'||!v||q.v===v)&&(!r||[q.q,q.f,origin(q),text(q)].join(' ').toLowerCase().replaceAll('ё','е').includes(r)));
 draw();
}
function badge(){
 let k=chosen.filter(x=>byId.has(x)).length;
 $('basket').textContent=view?'← Вернуться к заданиям':'Мой вариант · '+k;
}
function persist(){try{localStorage.setItem('edu.set.'+exam,JSON.stringify(chosen))}catch{message('Список останется только до закрытия страницы.')}badge()}
function add(list){chosen=Array.from(new Set(chosen.concat(list.map(q=>q.i))));persist()}
$('topics').onclick=e=>{const btn=e.target.closest('button');if(btn){topic=+btn.dataset.number;filter();$('filters').scrollIntoView()}};
$('topic').onchange=e=>{topic=+e.target.value;filter()};
$('search').oninput=filter;$('source').onchange=$('edition').onchange=filter;
$('basket').onclick=()=>{view=!view;draw()};
$('pick').onclick=()=>{
 if(!$('qty').reportValidity()||!+$('qty').value)return message('Укажите количество от 1 до 100.');
 let avail=results.filter(q=>!chosen.includes(q.i)),n=+$('qty').value;
 for(let i=avail.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[avail[i],avail[j]]=[avail[j],avail[i]]}
 let items=avail.slice(0,n);add(items);draw();message(items.length<n?'Добавлено '+items.length+' из '+n+'. Других заданий без повторов по этому фильтру нет.':'Добавлено заданий — '+n+'. Откройте «Мой вариант».');
};
$('whole').onclick=()=>{add(all.filter(q=>q.v===+$('edition').value));view=true;draw()};
$('clear').onclick=()=>{if(confirm('Убрать все доступные задания из этого варианта?')){chosen=chosen.filter(i=>!byId.has(i));persist();draw()}};

function good(q,s){
 const set=exam==='oge'?[2,3,5,6,7,10,11].includes(q.n):[2,3,4,9,10,11,12,13,14,15,16,17,18,19,20,21,23,24].includes(q.n);
 const f=v=>set?[...norm(v)].sort().join(''):norm(v);
 return q.a.split(/\|| \/ /).some(a=>f(a)===f(s));
}
function addLabel(q){return chosen.includes(q.i)?'✓ В варианте · убрать':'+ В вариант'}
function card(q,k){
 const t=text(q),id=q.i;
 let prompt=q.q,context='';
 if(exam==='oge'&&q.n>=10&&prompt.length>700){
  let match=[...prompt.matchAll(/(?:Анализ содержания текста|Анализ средств выразительности|Лексический анализ|Укажите варианты ответов|Напишите сочинение|Из предложений \d+|В предложени(?:и|ях) \d+|13\.1\.)/g)].find(m=>m.index>300);
  if(match){context=prompt.slice(0,match.index);prompt=prompt.slice(match.index)}
 }
 return '<article data-id="'+id+'"><div class="bar"><strong>'+(view?(k+1)+'.　':'')+exam.toUpperCase().replace('EGE','ЕГЭ').replace('OGE','ОГЭ')+' · № '+q.n+'</strong><div class="row">'+(view?'<button data-move="-1" aria-label="Выше" '+(!k?'disabled':'')+'>↑</button><button data-move="1" aria-label="Ниже" '+(k===visible().length-1?'disabled':'')+'>↓</button>':'')+'<button class="outline" data-add>'+(view?'Убрать':addLabel(q))+'</button></div></div><div class="origin">'+ref(q)+'</div>'+
 ((t||context)?'<details><summary>Читать исходный текст</summary><div class="passage">'+E(t||context)+'</div></details>':'')+
 (q.audio?'<button data-audio>Прослушать текст</button> <button class="outline" data-stop>Стоп</button><details><summary>Текст для чтения учителем</summary><div class="passage">'+E(q.audio)+'</div></details>':'')+
 '<div class="q">'+E(prompt)+'</div><div class="solve">'+(!q.long?'<form><input aria-label="Ответ" required autocomplete="off" placeholder="Ответ"><button>Проверить</button></form><div class="check" role="status"></div>':'<p>Развёрнутый ответ проверяет преподаватель.</p>')+
 '<details class="solution"><summary>'+(q.long?'Ориентир для проверки':'Ответ и объяснение')+'</summary><b>'+E(q.a.replaceAll('|',' / '))+'</b>'+E(q.x)+'</details></div></article>'
}
const visible=()=>chosen.map(i=>byId.get(i)).filter(Boolean);
function draw(){
 badge();const list=view?visible():results,limit=8;
 $('caption').textContent=view?'Мой вариант':topic?'№ '+topic+' · '+labels[exam].split('|')[topic-1]:'Все задания';
 $('found').textContent='Заданий · '+list.length;$('filters').hidden=view;$('tools').hidden=!view||!list.length;
 $('cards').innerHTML=list.length?(view?list:list.slice(page*limit,(page+1)*limit)).map(card).join(''):'<p class="empty">'+(view?'Вариант пока пуст. Откройте задания и нажмите «В вариант».':'Нет заданий по этим условиям. Измените источник или запрос.')+'</p>';
 $('pager').hidden=view||list.length<=limit;$('prev').disabled=!page;$('next').disabled=(page+1)*limit>=list.length;$('page').textContent=page+1+' / '+Math.ceil(list.length/limit);
}
$('prev').onclick=()=>{page--;draw();$('cards').scrollIntoView()};$('next').onclick=()=>{page++;draw();$('cards').scrollIntoView()};
$('cards').onsubmit=e=>{
 e.preventDefault();const node=e.target.closest('article'),q=byId.get(node.dataset.id),ok=good(q,e.target.querySelector('input').value),msg=node.querySelector('.check');msg.classList.toggle('bad',!ok);msg.textContent=ok?'✓ Верно':'Пока неверно. Попробуйте ещё раз или откройте разбор.';
};
$('cards').onclick=e=>{
 const b=e.target.closest('button'),a=e.target.closest('article');if(!b||!a)return;
 const q=byId.get(a.dataset.id),idx=chosen.indexOf(q.i);
 if(b.hasAttribute('data-add')){
  if(idx<0)chosen.push(q.i);else chosen.splice(idx,1);
  persist();if(view)draw();else b.textContent=addLabel(q)
 }else if(b.dataset.move){
  let d=+b.dataset.move,v=visible(),next=chosen.indexOf(v[v.indexOf(q)+d]?.i);if(next<0)return;
  [chosen[next],chosen[idx]]=[chosen[idx],chosen[next]];persist();draw();$('cards').children[v.indexOf(q)+d].scrollIntoView({block:'nearest'});
 }else if(b.hasAttribute('data-audio')){
  if(!window.speechSynthesis)return message('Для чтения вслух откройте текст под кнопкой.');
  speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(q.audio);u.lang='ru-RU';u.rate=.88;speechSynthesis.speak(u)
 }else if(b.hasAttribute('data-stop'))window.speechSynthesis?.cancel();
};
function paper(teacher){
 const used=new Map();
 return '<h2>Русский язык · '+(exam==='ege'?'ЕГЭ':'ОГЭ')+' · '+(teacher?'Для учителя':'Работа ученика')+'</h2>\n'+visible().map((q,i)=>{
 const t=text(q);let p='';
 if(t){p=used.has(t)?'Используйте текст к заданию '+used.get(t)+'.\n':E(t)+'\n';if(!used.has(t))used.set(t,i+1)}
 return '<h3>'+(i+1)+'. Задание № '+q.n+'</h3>'+E(origin(q))+'\n'+p+E(q.q)+'\n'+(teacher?(q.audio?E(q.audio)+'\n':'')+'<strong>'+E(q.a.replaceAll('|',' / '))+'</strong>\n'+E(q.x):q.long?'Развёрнутый ответ запишите на отдельном листе.':'Ответ _____________________')+'\n'
 }).join('\n')
}
function printPage(keys){$('paper').innerHTML=paper(keys);window.print()}
$('print').onclick=()=>printPage(false);$('keys').onclick=()=>printPage(true);
$('save').onclick=()=>{
 let file='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Вариант · Русский язык</title><style>body{white-space:pre-line;font:18px/1.6 Georgia;max-width:780px;padding:24px;margin:auto;color:#123d32}h3{break-after:avoid}</style><body>'+paper(false)+'</body></html>';
 let a=document.createElement('a');a.download='Вариант-'+exam+'.html';a.href=URL.createObjectURL(new Blob([file],{type:'text/html'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
window.addEventListener('hashchange',start);start();

})();
