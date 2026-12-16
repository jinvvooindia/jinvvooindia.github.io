// 발음: 온라인 영어 음성 → 실패하면 기기 영어 음성(TTS)으로 대체
let audio=null,voices=[];
const loadV=()=>{try{voices=speechSynthesis.getVoices()||[]}catch(e){voices=[]}};
if('speechSynthesis' in window){loadV();try{speechSynthesis.addEventListener('voiceschanged',loadV)}catch(e){speechSynthesis.onvoiceschanged=loadV}}
const pickV=()=>voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang))||null;
function sayMsg(t){const e=document.getElementById('saymsg');if(e)e.textContent=t}
function stop(){try{if(audio){audio.pause();audio=null}}catch(e){}try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}}
function device(text){
  if(!('speechSynthesis' in window)){sayMsg('이 기기에서는 소리를 재생할 수 없어요.');return}
  const s=speechSynthesis;s.cancel();loadV();
  const u=new SpeechSynthesisUtterance(text);window.__utt=u;
  const v=pickV();if(v)u.voice=v;u.lang=(v&&v.lang)||'en-US';u.rate=.9;
  u.onerror=()=>sayMsg('소리를 재생하지 못했어요. 무음 모드와 볼륨을 확인해 주세요.');
  setTimeout(()=>{s.speak(u);if(s.paused)s.resume()},80);
}
function speak(text){
  stop();sayMsg('');
  const a=new Audio();audio=a;let done=false;
  const fail=()=>{if(done||audio!==a)return;done=true;try{a.pause()}catch(e){}audio=null;device(text)};
  a.onerror=fail;a.onplaying=()=>{done=true};
  a.src='https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q='+encodeURIComponent(text);
  try{const p=a.play();if(p&&p.catch)p.catch(fail)}catch(e){fail()}
  setTimeout(()=>{if(!done)fail()},3000);
}
const app=document.getElementById('app');
const load=(k,v)=>{try{return JSON.parse(localStorage.getItem(k))??v}catch(e){return v}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let wrong=new Set(load('pb_wrong',[])), done=new Set(load('pb_done',[])), S=null;
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

const ad='<div class="adbox" data-ad="strip" aria-label="광고 영역"></div>';
const screen=playing=>{document.body.classList.toggle('playing',playing);if(window.SiteAds)SiteAds.scan()};
function home(){
  S=null;
  const w=Q.filter(q=>wrong.has(q.id)).length;
  app.innerHTML=`<h1>⚡ 표현 번개</h1><p class="mu">원어민 일상 표현 빈칸 맞히기 · ${Q.length}문제</p>
  <div class="stack"><button class="main" data-n="10">랜덤 10문제</button><button data-n="20">랜덤 20문제</button>
  <button id="rv" ${w?'':'disabled'}>오답 복습 (${w}문제)</button></div>
  <div class="card"><b>Day별 학습</b><p class="mu">다 맞힌 Day는 초록색으로 표시돼요.</p><div class="grid">${Object.keys(D).map(k=>`<button data-d="${k}" class="${done.has(+k)?'done':''}" title="${esc(D[k][0])}">${k}</button>`).join('')}</div></div>${ad}<a class="homelink" href="/">📘 하루영어 20 (영어 단어 공부)</a>`;
  screen(false);
  app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>start(shuffle(Q).slice(0,+b.dataset.n)));
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>start(Q.filter(q=>q.d==b.dataset.d),+b.dataset.d));
  document.getElementById('rv').onclick=()=>start(shuffle(Q.filter(q=>wrong.has(q.id))).slice(0,20));
  scrollTo(0,0);
}
function start(list,day){S={list,day,i:0,score:0,miss:[]};show()}
const parts=t=>t.replace(/~/g,' / ');
function show(){
  const q=S.list[S.i];
  S.opts=shuffle([q.a,...q.w]);S.picked=null;stop();
  app.innerHTML=`<div class="top"><button id="home">← 처음</button><span class="mu">${S.i+1} / ${S.list.length} · 맞힘 ${S.score}</span></div>
  <div class="bar"><i style="width:${S.i/S.list.length*100}%"></i></div>
  <div class="card"><p class="mu">Day ${q.d}</p><p>${esc(q.k)}</p><p class="en" lang="en">${esc(q.p)}<span class="blank" id="bl">&nbsp;</span>${esc(q.s)}</p></div>
  <div class="stack opts">${S.opts.map((o,i)=>`<button lang="en" data-i="${i}">${i+1}. ${esc(parts(o))}</button>`).join('')}</div><div id="after" aria-live="polite"></div>`;
  screen(true);
  document.getElementById('home').onclick=()=>{stop();home()};
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>pick(+b.dataset.i));
  scrollTo(0,0);
}
function pick(i){
  if(!S||S.picked!==null)return;
  const q=S.list[S.i],ok=S.opts[i]===q.a;S.picked=i;
  if(ok){S.score++;wrong.delete(q.id)}else{S.miss.push(q);wrong.add(q.id)}
  save('pb_wrong',[...wrong]);
  app.querySelectorAll('[data-i]').forEach(b=>{b.disabled=true;const o=S.opts[+b.dataset.i];if(o===q.a)b.classList.add('ok');else if(+b.dataset.i===i)b.classList.add('no')});
  document.getElementById('bl').textContent=q.a;
  const last=S.i===S.list.length-1;
  document.getElementById('after').innerHTML=`<div class="card"><p class="res" style="color:var(--${ok?'ok':'no'})">${ok?'정답!':'아쉬워요'}</p>
  <p><b>${esc(D[q.d][0])}</b></p><p>${esc(D[q.d][1])}</p>${q.n?`<p class="mu">※ ${esc(q.n)}</p>`:''}</div>
  <div class="stack"><button id="say">🔊 문장 듣기</button><p class="mu" id="saymsg" aria-live="polite"></p><button class="main" id="next">${last?'결과 보기':'다음 문제 →'}</button></div>`;
  document.getElementById('say').onclick=()=>speak((q.p+q.a+q.s).replace(/[AB]: /g,'').replace(/ \/ /g,' '));
  document.getElementById('next').onclick=next;
}
function next(){stop();if(++S.i<S.list.length)show();else result()}
function result(){
  if(S.day&&!S.miss.length){done.add(S.day);save('pb_done',[...done])}
  const miss=S.miss,day=S.day;
  app.innerHTML=`<div class="card"><p class="mu">${day?'Day '+day:'결과'}</p><h1>${S.score} / ${S.list.length}</h1></div>
  ${miss.length?`<div class="card"><b>틀린 문장</b>${miss.map(q=>`<div class="wrong"><p lang="en">${esc(q.p)}<b>${esc(q.a)}</b>${esc(q.s)}</p><p class="mu">${esc(q.k)}</p></div>`).join('')}</div>`:''}
  <div class="stack">${miss.length?'<button class="main" id="again">틀린 것만 다시</button>':''}${day&&day<90?'<button id="nd">다음 Day →</button>':''}<button id="home">처음으로</button></div>${ad}`;
  screen(false);
  const on=(id,f)=>{const e=document.getElementById(id);if(e)e.onclick=f};
  on('again',()=>start(shuffle(miss),day&&0));on('home',home);on('nd',()=>start(Q.filter(q=>q.d===day+1),day+1));
  scrollTo(0,0);
}
addEventListener('keydown',e=>{if(S&&S.picked===null&&/^[1-4]$/.test(e.key))pick(+e.key-1)});
home();
