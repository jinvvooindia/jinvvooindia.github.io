(function(){
// 구글 발음 서버는 다른 사이트 주소(Referer)가 붙은 요청을 막으므로, 소리를 받는 동안만 주소를 보내지 않음
function noReferrer(a){const m=document.createElement('meta');m.name='referrer';m.content='no-referrer';document.head.appendChild(m);const off=()=>m.remove();a.addEventListener('loadeddata',off,{once:true});a.addEventListener('error',off,{once:true});setTimeout(off,6000);}
  // ---- 발음 재생: 1) 온라인 음성(구글 발음) 우선 → 2) 실패하면 기기 영어 음성(TTS)으로 자동 대체 ----
  let voices = [];
  const loadVoices = () => { try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; } };
  if ('speechSynthesis' in window) {
    loadVoices();
    if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    else window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  const pickVoice = () =>
    voices.find(v => /^en[-_]US$/i.test(v.lang)) ||
    voices.find(v => /^en/i.test(v.lang)) || null;

  let currentAudio = null;
  const audioCache = {};

  function stopAll() {
    try { if (currentAudio) { currentAudio.pause(); currentAudio = null; } } catch (e) {}
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    document.querySelectorAll('.audio-btn.speaking').forEach(b => b.classList.remove('speaking'));
  }

  // 기기에 내장된 영어 음성으로 재생 (온라인 재생이 실패했을 때 사용)
  function speakWithDevice(word, button) {
    const synth = window.speechSynthesis;
    const voice = ('speechSynthesis' in window) ? pickVoice() : null;
    if (!synth) {
      alert('발음을 재생하지 못했어요. 인터넷 연결과 기기 소리(무음 모드·볼륨)를 확인해 주세요.');
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    window.__lastUtterance = utterance; // 일부 브라우저에서 재생 도중 사라지는 문제 방지
    if (voice) utterance.voice = voice;
    utterance.lang = (voice && voice.lang) || 'en-US';
    utterance.rate = 0.85;
    utterance.onstart = () => button.classList.add('speaking');
    utterance.onend = utterance.onerror = () => button.classList.remove('speaking');
    setTimeout(() => { synth.speak(utterance); if (synth.paused) synth.resume(); }, 60);
  }

  // 온라인 음성 재생 (인터넷 필요)
  function speakWord(word, button) {
    stopAll();
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=' + encodeURIComponent(word);
    const audio = new Audio();
    audio.preload = 'auto';
    currentAudio = audio;
    let failed = false;
    const fail = () => {
      if (failed) return;
      failed = true;
      button.classList.remove('speaking');
      if (currentAudio === audio) currentAudio = null;
      speakWithDevice(word, button);
    };
    audio.onended = () => { button.classList.remove('speaking'); if (currentAudio === audio) currentAudio = null; };
    audio.onerror = fail;
    button.classList.add('speaking');
    noReferrer(audio);
    audio.src = url;
    const p = audio.play();
    if (p && p.catch) p.catch(fail);
    // 5초 안에 재생이 시작되지 않으면 기기 음성으로 대체
    setTimeout(() => { if (!failed && audio.paused && audio.currentTime === 0 && currentAudio === audio) { try { audio.pause(); } catch (e) {} fail(); } }, 5000);
  }

  document.querySelectorAll('.audio-btn[data-word]').forEach(function (btn) {
    btn.addEventListener('click', function () { speakWord(btn.getAttribute('data-word'), btn); });
  });
})();
