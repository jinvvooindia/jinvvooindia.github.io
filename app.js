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
  const completedSet = () => new Set(getProgress()[currentDay] || []);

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
      if (showMeanings) meaning.style.color = '#202633';

      const hint = document.createElement('small');
      hint.className = 'hint';
      hint.textContent = '뜻을 드래그해서 확인하세요.';

      card.append(top, pronunciation, meaning, hint);
      wordList.appendChild(card);
    });

    emptyState.hidden = filtered.length > 0;
    const count = completed.size;
    progressText.textContent = `${count} / ${day.words.length} 학습 완료`;
    progressBar.style.width = `${count / day.words.length * 100}%`;
  }

  function speakWord(word, button) {
    if (!("speechSynthesis" in window)) {
      alert('이 브라우저에서는 음성 재생을 지원하지 않아.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.82;
    button.classList.add('speaking');
    utterance.onend = utterance.onerror = () => button.classList.remove('speaking');
    window.speechSynthesis.speak(utterance);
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
    wordList.querySelectorAll('.meaning').forEach(el => el.style.color = '#202633');
  });
  document.getElementById('hideAllBtn').addEventListener('click', () => {
    showMeanings = false;
    wordList.querySelectorAll('.meaning').forEach(el => el.style.color = 'white');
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
  render();
})();
