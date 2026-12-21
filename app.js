// 구글 발음 서버는 다른 사이트 주소(Referer)가 붙은 요청을 막으므로, 소리를 받는 동안만 주소를 보내지 않음
function noReferrer(a){const m=document.createElement('meta');m.name='referrer';m.content='no-referrer';document.head.appendChild(m);const off=()=>m.remove();a.addEventListener('loadeddata',off,{once:true});a.addEventListener('error',off,{once:true});setTimeout(off,6000);}
(() => {
  const data = window.VOCABULARY_DATA;
  const daySelect = document.getElementById('daySelect');
  const wordList = document.getElementById('wordList');
  const searchInput = document.getElementById('searchInput');
  const totalWords = document.getElementById('totalWords');
  const dayTitle = document.getElementById('dayTitle');
  const dayDescription = document.getElementById('dayDescription');
  const progressText = document.getElementById('progressText');
  const progressBar = document.getElementById('progressBar');
  const dayNavLabel = document.getElementById('dayNavLabel');
  const emptyState = document.getElementById('emptyState');
  let currentDay = data.days[0].day;
  let showMeanings = false;

  const progressKey = 'dailyEnglish20Progress';
  const getProgress = () => {
    try { return JSON.parse(localStorage.getItem(progressKey) || '{}'); }
    catch { return {}; }
  };
  const saveProgress = (progress) => localStorage.setItem(progressKey, JSON.stringify(progress));
  const dayData = () => data.days.find(d => d.day === currentDay);
  // 단어 목록이 바뀌기 전에 저장된 옛 단어는 진도에서 제외
  const completedSet = () => new Set((getProgress()[currentDay] || []).filter(w => dayData().words.some(x => x.word === w)));

  for (let dayNo = 1; dayNo <= 120; dayNo++) {
    const option = document.createElement('option');
    option.value = dayNo;
    const available = data.days.some(d => d.day === dayNo);
    option.textContent = available ? `DAY ${dayNo}` : `DAY ${dayNo} (준비 중)`;
    option.disabled = !available;
    daySelect.appendChild(option);
  }
  const availableWords = data.days.reduce((sum, d) => sum + d.words.length, 0);
  totalWords.textContent = availableWords;

  function render() {
    const day = dayData();
    daySelect.value = currentDay;
    dayTitle.textContent = `DAY ${day.day}`;
    dayDescription.textContent = day.description;
    dayNavLabel.textContent = `DAY ${day.day} / ${data.days.length}`;
    document.getElementById('prevDay').disabled = currentDay === data.days[0].day;
    document.getElementById('nextDay').disabled = currentDay === data.days[data.days.length - 1].day;

    const completed = completedSet();
    const query = searchInput.value.trim().toLowerCase();
    const filtered = day.words.map((w, i) => ({...w, index:i}))
      .filter(w => !query || [w.word, w.pronunciation, w.meaning].some(v => v.toLowerCase().includes(query)));

    wordList.innerHTML = '';
    filtered.forEach(item => {
      const card = document.createElement('article');
      card.className = 'word-card' + (completed.has(item.word) ? ' done' : '');
      const top = document.createElement('div');
      top.className = 'word-top';
      const word = document.createElement('div');
      word.className = 'word';
      const number = document.createElement('span');
      number.className = 'word-number';
      number.textContent = `${String(item.index + 1).padStart(2,'0')}.`;
      word.append(number, document.createTextNode(item.word));
      const check = document.createElement('button');
      check.className = 'done-check';
      check.type = 'button';
      check.title = '학습 완료 표시';
      check.setAttribute('aria-label', `${item.word} 학습 완료 표시`);
      check.textContent = completed.has(item.word) ? '✓' : '';
      check.addEventListener('click', () => toggleDone(item.word));
      top.append(word, check);

      const pronunciation = document.createElement('div');
      pronunciation.className = 'pronunciation';
      // Pronunciation syllables are separated by hyphens; stressPart identifies the stressed syllable.
      const syllables = item.pronunciation.split('-');
      syllables.forEach((syllable, index) => {
        if (index) pronunciation.append(document.createTextNode('-'));
        const span = document.createElement('span');
        span.textContent = syllable;
        if (index === item.stressPart - 1) span.className = 'stress';
        pronunciation.append(span);
      });

      const audio = document.createElement('button');
      audio.className = 'audio-btn';
      audio.type = 'button';
      audio.title = '영어 발음 듣기';
      audio.setAttribute('aria-label', `${item.word} 영어 발음 듣기`);
      audio.innerHTML = '<span aria-hidden="true">🔊</span>';
      audio.addEventListener('click', () => speakWord(item.word, audio));
      pronunciation.appendChild(audio);

      const meaning = document.createElement('div');
      meaning.className = 'meaning';
      meaning.textContent = item.meaning;
      if (showMeanings) meaning.classList.add('shown');
      meaning.addEventListener('click', () => { meaning.classList.add('shown'); syncToggle(); });

      // 단어마다 뜻 보이기/가리기 버튼
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'toggle-btn';
      const syncToggle = () => {
        const shown = meaning.classList.contains('shown');
        toggle.textContent = shown ? '가리기' : '보이기';
        toggle.setAttribute('aria-pressed', shown ? 'true' : 'false');
        toggle.setAttribute('aria-label', (shown ? '뜻 가리기: ' : '뜻 보이기: ') + item.word);
      };
      toggle.addEventListener('click', () => { meaning.classList.toggle('shown'); syncToggle(); });
      syncToggle();
      pronunciation.appendChild(toggle);

      const hint = document.createElement('small');
      hint.className = 'hint';
      hint.textContent = '뜻 칸을 드래그하거나 눌러서 확인하세요.';

      card.append(top, pronunciation, meaning, hint);
      wordList.appendChild(card);
    });

    emptyState.hidden = filtered.length > 0;
    const count = completed.size;
    progressText.textContent = `${count} / ${day.words.length} 학습 완료`;
    progressBar.style.width = `${count / day.words.length * 100}%`;
  }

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

  function toggleDone(word) {
    const progress = getProgress();
    const set = new Set(progress[currentDay] || []);
    set.has(word) ? set.delete(word) : set.add(word);
    progress[currentDay] = [...set];
    saveProgress(progress);
    render();
  }

  daySelect.addEventListener('change', e => {
    currentDay = Number(e.target.value);
    showMeanings = false;
    searchInput.value = '';
    render();
  });
  searchInput.addEventListener('input', render);
  document.getElementById('showAllBtn').addEventListener('click', () => {
    showMeanings = true;
    wordList.querySelectorAll('.meaning').forEach(el => el.classList.add('shown'));
    wordList.querySelectorAll('.toggle-btn').forEach(b => { b.textContent = '가리기'; b.setAttribute('aria-pressed', 'true'); });
  });
  document.getElementById('hideAllBtn').addEventListener('click', () => {
    showMeanings = false;
    wordList.querySelectorAll('.meaning').forEach(el => el.classList.remove('shown'));
    wordList.querySelectorAll('.toggle-btn').forEach(b => { b.textContent = '보이기'; b.setAttribute('aria-pressed', 'false'); });
  });
  document.getElementById('resetProgressBtn').addEventListener('click', () => {
    if (!confirm(`DAY ${currentDay}의 학습 완료 표시를 초기화할까요?`)) return;
    const progress = getProgress();
    delete progress[currentDay];
    saveProgress(progress);
    render();
  });
  document.getElementById('prevDay').addEventListener('click', () => {
    if (currentDay > data.days[0].day) {
      currentDay--;
      showMeanings = false;
      searchInput.value = '';
      render();
    }
  });
  document.getElementById('nextDay').addEventListener('click', () => {
    if (currentDay < data.days[data.days.length - 1].day) {
      currentDay++;
      showMeanings = false;
      searchInput.value = '';
      render();
    }
  });
  // 오늘의 문장: 한국 시간 기준 날짜로 하루에 하나씩 선택
  (function renderSentence() {
    const list = window.DAILY_SENTENCES;
    const box = document.getElementById('sentenceBox');
    if (!list || !list.length || !box) return;
    const kst = new Date(Date.now() + 9 * 3600 * 1000);
    const dayNumber = Math.floor(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) / 86400000);
    const [en, ko] = list[dayNumber % list.length];
    document.getElementById('sentenceDate').textContent =
      `${kst.getUTCFullYear()}.${kst.getUTCMonth() + 1}.${kst.getUTCDate()}`;
    document.getElementById('sentenceEn').textContent = en;
    document.getElementById('sentenceKo').textContent = ko;
    const btn = document.getElementById('sentenceAudio');
    btn.addEventListener('click', () => speakWord(en, btn));
  })();
  render();
})();
