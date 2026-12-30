(()=>{
'use strict';
const by=id=>document.getElementById(id), E=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {blocks,manual,title,number,tip}=window.lessonData;
const key='practice.v1.'+location.pathname+':'+(window.lessonAM?location.hash:window.top===window?'solo':'teaching');
let state={};try{state=JSON.parse(sessionStorage.getItem(key))||{}}catch{}
const save=()=>{try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}};
const norm=v=>v.trim().toLowerCase().replace(/ё/g,'е').replace(/[\ś.,;:!?«»"–—-]+/g,'');
function correct(v,q){
 if(q.choices.length)return v===String(q.choices.indexOf(q.a)+1);
 if(q.mode==='letter')return v.toUpperCase().trim()===q.a;
 const f=s=>q.mode==='set'?Array.from(norm(s)).sort().join(''):norm(s);
 return q.a.split(/\|| \/ /).some(a=>f(v)===f(a));
}
function question(q,j,i){
 const id='r'+i+'_'+j,word=q.mode==='letter',isChoice=q.choices.length;
 let field=isChoice?'<div class="answers">'+q.choices.map((s,k)=>'<label><input required type="radio" name="'+id+'" value="'+(k+1)+'"><span>'+E(s)+'</span></label>').join('')+'</div>':'<input class="short" required autocomplete="off" spellcheck="false" aria-label="Ответ '+(j+1)+'" type="text" name="'+id+'" maxlength="'+(word?1:80)+'" '+(['order','set'].includes(q.mode)?'inputmode="numeric"':'')+' placeholder="'+(word?'…':q.mode==='order'?'По порядку':q.mode==='set'?'Цифры':'Ваш ответ')+'">';
 const prompt=word?q.q.split('…').map(E).join(field):E(q.q);
 return '<fieldset class="'+(word?'word':'')+'"><legend>'+(j+1)+'</legend><div class="question">'+prompt+'</div>'+(word?'':field)+'<div class="result" aria-live="polite"></div></fieldset>';
}
const root=by('root');
root.innerHTML='<header><small>ОДНАЖДЫ НА УРОКЕ　 /　 ЕГЭ　 /　 ПРАКТИКА '+number+'</small><h1>'+E(title)+'</h1><p>'+E(tip)+'</p></header><nav><select aria-label="Перейти к упражнению" id="jump"><option value="">К упражнению</option>'+blocks.map((b,i)=>'<option value="'+i+'">'+E(b.title)+'</option>').join('')+'</select><progress id="progress" value="0" max="'+blocks.length+'"></progress><b id="score"></b></nav>'+blocks.map((b,i)=>'<section><form id="b'+i+'"><h2>'+E(b.title)+'</h2><div class="fields '+(b.items.every(q=>q.mode==='letter')?'grid':'')+'">'+b.items.map((q,j)=>question(q,j,i)).join('')+'</div><footer><button>Проверить</button><strong role="status"></strong></footer></form></section>').join('')+manual.map((q,i)=>'<section><h2>'+E(q.h)+'</h2><p class="question">'+E(q.q)+'</p><p>Обсудите ответ с учителем. Это задание без автоматической оценки. Текст останется у вас.</p><textarea aria-label="Мои заметки" rows="6"></textarea><details><summary>Посмотреть пример</summary><p class="question">'+E(q.x)+'</p></details></section>').join('')+'<p class="bottom">Однажды на уроке　·　Русский язык</p>';
function update(){let k=blocks.filter((b,i)=>state[i]?.sent).length;by('progress').value=k;by('score').textContent=k+' из '+blocks.length}
by('jump').onchange=e=>{if(e.target.value!=='')by('b'+e.target.value).closest('section').scrollIntoView();e.target.value=''};
blocks.forEach((b,i)=>{
 const form=by('b'+i),fields=[...form.querySelectorAll('fieldset')],msg=form.querySelector('strong'),button=form.querySelector('button');
 const read=()=>b.items.map((q,j)=>form.elements.namedItem('r'+i+'_'+j).value.trim());
 function mark(ans){
  let k=0;
  b.items.forEach((q,j)=>{
   const f=fields[j],ok=correct(ans[j],q);k+=+ok;
   f.dataset.status=ok?'ok':'bad';
   f.querySelector('.result').innerHTML=(ok?'✓ Верно':'Попробуйте ещё раз. Верно — '+E(q.mode==='letter'?q.label:q.a.replaceAll('|',' / ')))+(q.x?'<details><summary>Разбор</summary><div>'+E(q.x)+'</div></details>':'');
  });
  button.textContent='Проверить ещё раз';msg.textContent='Верно '+k+' из '+b.items.length;update();
 }
 if(state[i]){
  state[i].values.forEach((v,j)=>form.elements.namedItem('r'+i+'_'+j).value=v);
  if(state[i].sent)mark(state[i].values)
 }
 form.oninput=e=>{
  window.lessonAM?.working();
  const field=e.target.closest('fieldset');delete field.dataset.status;field.querySelector('.result').replaceChildren();msg.textContent='';
  state[i]={values:read(),sent:false};save();update();
 };
 form.onsubmit=e=>{
  e.preventDefault();const values=read();
  if(values.some(v=>!v)){msg.textContent='Заполните все ответы';return}
  if(!state[i]?.sent)window.lessonAM?.enqueue(i,values);
  state[i]={values,sent:true};save();mark(values);
 };
});
update();
})();
