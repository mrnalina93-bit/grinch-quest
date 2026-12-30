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
function start(){
 window.speechSynthesis?.cancel();
 exam=location.hash==='#oge'?'oge':'ege';topic=0;view=false;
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
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[\ś.,;:!?«»"–—-]+/g,'');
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
