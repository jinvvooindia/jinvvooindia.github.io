// 구글 발음 서버는 다른 사이트 주소(Referer)가 붙은 요청을 막으므로, 소리를 받는 동안만 주소를 보내지 않음
function noReferrer(a){const m=document.createElement('meta');m.name='referrer';m.content='no-referrer';document.head.appendChild(m);const off=()=>m.remove();a.addEventListener('loadeddata',off,{once:true});a.addEventListener('error',off,{once:true});setTimeout(off,6000);}
// 발음: 아이폰은 버튼을 누른 그 순간에 바로 기기 음성으로 읽어야 소리가 나요(지연하면 막힘).
// 기기 음성이 없거나 실패하면 온라인 영어 음성으로 대체해요.
let audio=null,voices=[];
const loadV=()=>{try{voices=speechSynthesis.getVoices()||[]}catch(e){voices=[]}};
if('speechSynthesis' in window){loadV();try{speechSynthesis.addEventListener('voiceschanged',loadV)}catch(e){speechSynthesis.onvoiceschanged=loadV}}
const pickV=()=>voices.find(v=>/^en[-_]US$/i.test(v.lang)&&/samantha|alex|google|siri/i.test(v.name))||voices.find(v=>/^en[-_]US$/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang))||null;
function sayMsg(t){const e=document.getElementById('saymsg');if(e)e.textContent=t}
function stop(){try{if(audio){audio.pause();audio=null}}catch(e){}try{if(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))speechSynthesis.cancel()}catch(e){}}
function unlockTTS(){try{if(unlockTTS.d||!window.speechSynthesis)return;unlockTTS.d=1;const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
function online(text){
  const a=new Audio();audio=a;let ok=false;
  const fail=()=>{if(ok||audio!==a)return;audio=null;sayMsg('소리를 재생하지 못했어요. 무음 모드와 볼륨을 확인해 주세요.')};
  a.onerror=fail;a.onplaying=()=>{ok=true};
  noReferrer(a);
  a.src='https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q='+encodeURIComponent(text);
  try{const p=a.play();if(p&&p.catch)p.catch(fail)}catch(e){fail()}
}
function speak(text){
  stop();sayMsg('');
  if(!window.speechSynthesis){online(text);return}
  loadV();
  const u=new SpeechSynthesisUtterance(text);window.__utt=u;
  const v=pickV();if(v)u.voice=v;u.lang=(v&&v.lang)||'en-US';u.rate=.9;
  let started=false;u.onstart=()=>{started=true};
  u.onerror=e=>{if(!started&&e.error!=='interrupted'&&e.error!=='canceled')online(text)};
  speechSynthesis.speak(u);if(speechSynthesis.paused)speechSynthesis.resume();
  setTimeout(()=>{if(!started&&window.__utt===u&&!speechSynthesis.speaking){try{speechSynthesis.cancel()}catch(e){}online(text)}},2500);
}

const app=document.getElementById('app'),hud=document.getElementById('hud'),$=id=>document.getElementById(id);
const load=(k,v)=>{try{return JSON.parse(localStorage.getItem(k))??v}catch(e){return v}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let wrong=new Set(load('pb_wrong',[])),done=new Set(load('pb_done',[])),best=load('pb_best',0),S=null;
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* ---------- 효과음 ---------- */
let soundOn=load('pb_sound',true)!==false,ac=null;
function tone(f,dur,type,vol,when,slide){
  if(!soundOn)return;
  try{
    if(!ac)ac=new(window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended')ac.resume();
    const t0=ac.currentTime+(when||0),o=ac.createOscillator(),g=ac.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+dur);
    g.gain.setValueAtTime(vol||.15,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+dur+.02);
  }catch(e){}
}
const sfx={
  start:()=>{tone(520,.09,'triangle',.13);tone(780,.14,'triangle',.13,.09)},
  ok:c=>{const b=660+Math.min(c,8)*40;tone(b,.1,'triangle',.16);tone(b*1.5,.16,'triangle',.14,.08)},
  bad:()=>tone(180,.28,'sawtooth',.16,0,70),
  boost:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'sawtooth',.1,i*.06)),
  next:()=>tone(900,.05,'square',.05),
  over:()=>{tone(440,.2,'triangle',.15);tone(330,.2,'triangle',.15,.2);tone(220,.5,'triangle',.15,.4)},
  tick:s=>{const f=760+(8-s)*70;tone(f,.07,'square',.07+(8-s)*.012)},
  beat:()=>{tone(75,.16,'sine',.45,0,55);tone(65,.14,'sine',.38,.17,48)},
  hurry:()=>tone(1500,.04,'square',.06),
  timeout:()=>{tone(440,.12,'sawtooth',.14,0,300);tone(300,.35,'sawtooth',.15,.12,90)},
  heart:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.14,'triangle',.15,i*.07)),
  lose:()=>tone(240,.3,'square',.1,0,110),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,'triangle',.14,i*.1))
};

/* ---------- 배너·콤보·부스터 ---------- */
const ban=document.createElement('div');ban.className='banner';ban.hidden=true;document.body.appendChild(ban);
function banner(t,cls){ban.hidden=true;ban.className='banner '+(cls||'');ban.textContent=t;void ban.offsetWidth;ban.hidden=false;clearTimeout(banner.t);banner.t=setTimeout(()=>ban.hidden=true,1100)}
const BOOST_AT=3,BOOST_Q=3,LIVES=3,MAX_LIVES=5;
const mult=()=>1+Math.min(4,Math.floor(S.combo/3));
function hudUI(){
  $('hcount').textContent=(S.i+1)+' / '+S.list.length;$('hscore').textContent=S.pts;
  $('hlives').innerHTML=Array.from({length:MAX_LIVES},(_,k)=>`<span class="${k<S.lives?'':'dead'}">❤️</span>`).join('');
  $('hbar').style.width=(S.i/S.list.length*100)+'%';
  const c=$('combo'),m=mult();c.textContent=S.combo>=2?S.combo+' COMBO'+(m>1?'  ×'+m:''):'';
}
function boostRight(){
  if(!window.Boost)return;
  if(S.boost>0){
    S.boost--;
    if(S.boost>0)Boost.left('남은 '+S.boost+'문제 · 다 맞히면 ❤️+1');
    else{
      Boost.end();
      if(S.lives<MAX_LIVES){S.lives++;banner('❤️ +1','heart');sfx.heart();buzz(40);const h=$('hlives');h.classList.remove('pop');void h.offsetWidth;h.classList.add('pop')}
      else banner('하트 가득! ❤️×'+MAX_LIVES,'heart');
    }
  }else{
    S.streak++;Boost.set(S.streak);
    if(S.streak>=BOOST_AT){S.streak=0;S.boost=BOOST_Q;Boost.start('남은 '+BOOST_Q+'문제 · 점수 2배 · 다 맞히면 ❤️+1');banner('🔥 BOOST!','boost');sfx.boost();buzz(60)}
  }
}
function boostLost(){S.streak=0;S.boost=0;if(window.Boost)Boost.end()}

/* ---------- 시간 막대 ---------- */
const TIME=20;let timerOn=load('pb_timer',true)!==false,T=null;
function tStop(){if(T){cancelAnimationFrame(T.raf);T=null}document.body.classList.remove('danger')}
function tStart(){
  tStop();const el=$('timer');
  if(!timerOn){el.className='timer off';return}
  T={end:performance.now()+TIME*1000,s:TIME+1,h:99};
  const loop=now=>{
    if(!T)return;
    const left=(T.end-now)/1000,s=Math.ceil(left);
    $('tbar').style.width=Math.max(0,left/TIME*100)+'%';
    el.className='timer'+(left<=3?' crit':left<=7?' warn':'');
    $('tnum').textContent=s>0?s:'';
    if(s<T.s){T.s=s;if(s>0&&s<=7)sfx.tick(s);if(s>0&&s<=3){sfx.beat();buzz(40)}}
    const h=Math.ceil(left*4);if(left<=3&&h<T.h){T.h=h;if(h%4)sfx.hurry()}
    document.body.classList.toggle('danger',left<=3);
    if(left<=0){tStop();pick(-1);return}
    T.raf=requestAnimationFrame(loop);
  };
  T.raf=requestAnimationFrame(loop);
}

/* ---------- 화면 ---------- */
const ad=''; // 광고 없음
function screen(playing){if(!playing)tStop();if(!playing){ban.hidden=true;document.querySelectorAll('.float').forEach(f=>f.remove())}hud.hidden=!playing;document.body.classList.toggle('playing',playing);if(!playing&&window.Boost)Boost.end();if(window.SiteAds)SiteAds.scan()}
function home(){
  stop();S=null;
  const w=Q.filter(q=>wrong.has(q.id)).length;
  app.innerHTML=`<div class="hero"><div class="logo" aria-hidden="true">💬</div><h1>영어 표현 찾기 게임</h1><p class="mu">원어민 일상 표현 빈칸 맞히기 · ${Q.length}문제</p>${best?`<p class="rec">최고 점수 <b>${best}</b>점</p>`:''}</div>
  <div class="stack"><button class="main" data-n="10">랜덤 10문제</button><button data-n="20">랜덤 20문제</button>
  <button id="rv" ${w?'':'disabled'}>오답 복습 (${w}문제)</button></div>
  <p class="mu tip">하트 ❤️ ${LIVES}개로 시작해요. 연속 ${BOOST_AT}문제를 맞히면 🔥부스터(점수 2배),<br>부스터 중에 ${BOOST_Q}문제를 더 맞히면 ❤️+1 (최대 ${MAX_LIVES}개)</p>
  <div class="card"><b>Day별 학습</b><p class="mu">다 맞힌 Day는 초록색으로 표시돼요.</p><div class="grid">${Object.keys(D).map(k=>`<button data-d="${k}" class="${done.has(+k)?'done':''}" title="${esc(D[k][0])}">${k}</button>`).join('')}</div></div>
  <div class="center"><button class="soundbtn" id="snd" aria-pressed="${soundOn}">${soundOn?'🔊 소리 켜짐':'🔇 소리 꺼짐'}</button> <button class="soundbtn" id="tmr" aria-pressed="${timerOn}">${timerOn?'⏱ 시간 제한 '+TIME+'초':'⏱ 시간 제한 없음'}</button></div>
  ${ad}<a class="homelink" href="/">📘 하루영어 20 (영어 단어 공부)</a>`;
  screen(false);
  app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>start(shuffle(Q).slice(0,+b.dataset.n)));
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>start(Q.filter(q=>q.d==b.dataset.d),+b.dataset.d));
  $('rv').onclick=()=>start(shuffle(Q.filter(q=>wrong.has(q.id))).slice(0,20));
  $('tmr').onclick=()=>{timerOn=!timerOn;save('pb_timer',timerOn);home()};
  $('snd').onclick=()=>{soundOn=!soundOn;save('pb_sound',soundOn);if(soundOn)sfx.start();home()};
  scrollTo(0,0);
}
function start(list,day){
  S={list,day,i:0,lives:LIVES,score:0,pts:0,combo:0,max:0,streak:0,boost:0,miss:[]};
  if(window.Boost)Boost.init(BOOST_AT);
  screen(true);unlockTTS();sfx.start();show();
}
const parts=t=>t.replace(/~/g,' / ');
function show(){
  stop();
  const q=S.list[S.i];
  S.opts=shuffle([q.a,...q.w]);S.picked=null;
  hudUI();
  app.innerHTML=`<div class="card"><p class="mu">Day ${q.d}</p><p>${esc(q.k)}</p><p class="en" lang="en">${esc(q.p)}<span class="blank" id="bl">&nbsp;</span>${esc(q.s)}</p></div>
  <div class="stack opts">${S.opts.map((o,i)=>`<button lang="en" data-i="${i}">${i+1}. ${esc(parts(o))}</button>`).join('')}</div><div id="after" aria-live="polite"></div>`;
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>pick(+b.dataset.i));
  scrollTo(0,0);tStart();
}
function float(el,text){
  const r=el.getBoundingClientRect(),f=document.createElement('div');f.className='float';f.textContent=text;
  f.style.left=(r.left+r.width/2-30)+'px';f.style.top=(r.top-10)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),800);
}
function pick(i){
  if(!S||S.picked!==null)return;tStop();
  const q=S.list[S.i],ok=S.opts[i]===q.a;S.picked=i;
  const btn=app.querySelector(`[data-i="${i}"]`);
  if(ok){
    S.score++;S.combo++;S.max=Math.max(S.max,S.combo);
    const wasBoost=S.boost>0,pts=10*mult()*(wasBoost?2:1);S.pts+=pts;
    wrong.delete(q.id);sfx.ok(S.combo);float(btn,'+'+pts);boostRight();
    const c=$('combo');c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');
  }else{
    S.miss.push(q);wrong.add(q.id);S.combo=0;S.lives--;setTimeout(()=>sfx.lose(),280);boostLost();(i<0?sfx.timeout:sfx.bad)();buzz(120);
    const card=app.querySelector('.card');card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');
  }
  save('pb_wrong',[...wrong]);hudUI();
  app.querySelectorAll('[data-i]').forEach(b=>{b.disabled=true;const o=S.opts[+b.dataset.i];if(o===q.a)b.classList.add('ok');else if(+b.dataset.i===i)b.classList.add('no')});
  $('bl').textContent=q.a;
  const last=S.i===S.list.length-1||S.lives<=0;
  $('after').innerHTML=`<div class="card"><p class="res" style="color:var(--${ok?'ok':'no'})">${ok?'정답!':i<0?'⏰ 시간 초과':'아쉬워요'}</p>
  <p><b>${esc(D[q.d][0])}</b></p><p>${esc(D[q.d][1])}</p>${q.n?`<p class="mu">※ ${esc(q.n)}</p>`:''}</div>
  <div class="stack"><button id="say">🔊 문장 듣기</button><p class="mu" id="saymsg" aria-live="polite"></p><button class="main" id="next">${S.lives<=0?'💔 하트 소진 · 결과 보기':last?'결과 보기':'다음 문제 →'}</button></div>`;
  $('say').onclick=()=>speak((q.p+q.a+q.s).replace(/[AB]: /g,'').replace(/ \/ /g,' '));
  $('next').onclick=next;
}
function next(){stop();if(S.lives>0&&++S.i<S.list.length){sfx.next();show()}else result()}
function result(){
  const day=S.day,miss=S.miss,dead=S.lives<=0,perfect=!miss.length;
  if(day&&perfect){done.add(day);save('pb_done',[...done])}
  const isBest=S.pts>best;if(isBest){best=S.pts;save('pb_best',best)}
  screen(false);perfect?sfx.win():sfx.over();
  app.innerHTML=`<div class="card center"><p class="mu">${day?'Day '+day:'결과'}</p><p class="big"><b>${S.score}</b><span>/ ${S.list.length} 정답</span></p>
  <p class="score"><b>${S.pts}</b>점 ${isBest?'<em>NEW BEST!</em>':''}</p><p class="mu">${dead?'💔 하트를 모두 잃었어요 · '+(S.i+1)+'번째 문제까지 · ':''}최대 콤보 ${S.max}</p></div>
  ${miss.length?`<div class="card"><b>틀린 문장</b>${miss.map(q=>`<div class="wrong"><p lang="en">${esc(q.p)}<b>${esc(q.a)}</b>${esc(q.s)}</p><p class="mu">${esc(q.k)}</p></div>`).join('')}</div>`:''}
  <div class="stack">${miss.length?'<button class="main" id="again">틀린 것만 다시</button>':''}${day&&day<90?'<button id="nd">다음 Day →</button>':''}<button id="home">처음으로</button></div>${ad}`;
  if(window.SiteAds)SiteAds.scan();
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  on('again',()=>start(shuffle(miss)));on('home',home);on('nd',()=>start(Q.filter(q=>q.d===day+1),day+1));
  scrollTo(0,0);
}
$('quit').onclick=home;
addEventListener('keydown',e=>{if(S&&S.picked===null&&/^[1-4]$/.test(e.key))pick(+e.key-1);else if(S&&S.picked!==null&&e.key==='Enter'&&$('next'))$('next').click()});
home();
