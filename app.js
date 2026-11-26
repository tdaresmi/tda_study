(() => {
  'use strict';

  const STORAGE_KEY = 'tda-study-local-v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const localISO = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const dateOffset = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return localISO(d); };
  const today = localISO();
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const formatDate = (value, options = { day: 'numeric', month: 'short' }) => {
    if (!value) return '—';
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('tr-TR', options).format(date);
  };
  const dayDifference = (value) => Math.round((new Date(`${value}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
  const subjectTones = ['tone-0', 'tone-1', 'tone-2', 'tone-3'];
  const sampleState = () => {
    const math = uid(), biology = uid(), history = uid();
    return {
      subjects: [
        { id: math, name: 'Matematik', topics: [
          { id: uid(), title: 'Polinomlar', minutes: 25, mastery: 62, dueDate: today, interval: 2, reviewCount: 2 },
          { id: uid(), title: 'Fonksiyonlar', minutes: 30, mastery: 43, dueDate: dateOffset(2), interval: 1, reviewCount: 1 }
        ] },
        { id: biology, name: 'Biyoloji', topics: [
          { id: uid(), title: 'Hücre ve organeller', minutes: 20, mastery: 55, dueDate: dateOffset(-1), interval: 2, reviewCount: 1 }
        ] },
        { id: history, name: 'Tarih', topics: [
          { id: uid(), title: 'Kurtuluş Savaşı', minutes: 25, mastery: 76, dueDate: today, interval: 3, reviewCount: 3 }
        ] }
      ],
      exams: [
        { id: uid(), title: 'Matematik yazılısı', subject: 'Matematik', date: dateOffset(15) },
        { id: uid(), title: 'Tarih sınavı', subject: 'Tarih', date: dateOffset(24) }
      ],
      sessions: [
        { id: uid(), date: dateOffset(-3), minutes: 25, topicId: null },
        { id: uid(), date: dateOffset(-2), minutes: 20, topicId: null },
        { id: uid(), date: dateOffset(-1), minutes: 25, topicId: null }
      ],
      sampleData: true
    };
  };
  const normalizeState = (data) => {
    if (!data || typeof data !== 'object') return sampleState();
    const subjects = Array.isArray(data.subjects) ? data.subjects.filter((s) => s && typeof s.name === 'string').map((s) => ({
      id: String(s.id || uid()), name: String(s.name).slice(0, 36),
      topics: Array.isArray(s.topics) ? s.topics.filter((t) => t && typeof t.title === 'string').map((t) => ({
        id: String(t.id || uid()), title: String(t.title).slice(0, 70), minutes: Math.max(5, Math.min(180, Number(t.minutes) || 25)),
        mastery: Math.max(0, Math.min(100, Number(t.mastery) || 0)), dueDate: /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) ? t.dueDate : today,
        interval: Math.max(1, Number(t.interval) || 1), reviewCount: Math.max(0, Number(t.reviewCount) || 0)
      })) : []
    })) : [];
    const exams = Array.isArray(data.exams) ? data.exams.filter((e) => e && typeof e.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)).map((e) => ({ id: String(e.id || uid()), title: String(e.title).slice(0, 60), subject: String(e.subject || '').slice(0, 36), date: e.date })) : [];
    const sessions = Array.isArray(data.sessions) ? data.sessions.filter((s) => s && /^\d{4}-\d{2}-\d{2}$/.test(s.date)).map((s) => ({ id: String(s.id || uid()), date: s.date, minutes: Math.max(1, Number(s.minutes) || 25), topicId: s.topicId || null })) : [];
    return { subjects, exams, sessions, sampleData: Boolean(data.sampleData) };
  };
  const loadState = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? normalizeState(JSON.parse(saved)) : sampleState();
    } catch { return sampleState(); }
  };
  let state = loadState();
  let toastTimeout;
  let timerInterval = null;
  const focusDuration = 25 * 60;
  let timerRemaining = focusDuration;
  let timerStartedAt = null;

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { notify('Bu tarayıcıda kayıt alanı kullanılamıyor.'); }
  }
  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2500);
  }
  function allTopics() {
    return state.subjects.flatMap((subject, subjectIndex) => subject.topics.map((topic) => ({ ...topic, subjectId: subject.id, subject: subject.name, subjectIndex })));
  }
  function dueTopics() { return allTopics().filter((topic) => topic.dueDate <= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.mastery - b.mastery); }
  function getStreak() {
    const days = new Set(state.sessions.map((session) => session.date));
    let cursor = new Date(`${today}T12:00:00`);
    if (!days.has(today)) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (days.has(localISO(cursor))) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  }
  function avgProgress(topics) { return topics.length ? Math.round(topics.reduce((sum, topic) => sum + topic.mastery, 0) / topics.length) : 0; }
  function currentSuggestion() {
    const due = dueTopics();
    if (due.length) {
      const topic = due[0];
      return { topic, title: topic.title, text: `${topic.subject} · ${topic.dueDate < today ? 'Gecikmiş tekrarını' : 'Bugünkü tekrarını'} kısa bir turla tazele.`, minutes: topic.minutes, action: 'Tekrarlara geç' };
    }
    const exam = state.exams.filter((item) => item.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    const topics = allTopics().sort((a, b) => a.mastery - b.mastery);
    if (exam && topics.length) {
      const topic = topics.find((item) => item.subject.toLocaleLowerCase('tr-TR') === exam.subject.toLocaleLowerCase('tr-TR')) || topics[0];
      return { topic, title: topic.title, text: `${exam.subject} sınavına ${dayDifference(exam.date)} gün var. Konularından birini şimdiden pekiştir.`, minutes: topic.minutes, action: 'Derslerime git' };
    }
    if (topics.length) {
      const topic = topics[0];
      return { topic, title: topic.title, text: `${topic.subject} dersindeki sıradaki küçük adımın bu konu.`, minutes: topic.minutes, action: 'Derslerime git' };
    }
    return { topic: null, title: 'İlk konunu ekleyerek başla.', text: 'Derslerini ve konularını ekle; Study senin için günlük bir çalışma önerisi oluştursun.', minutes: 25, action: 'Konu ekle' };
  }
  function updateHeader() {
    $('#headerDate').textContent = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date());
    $('#fullDate').textContent = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    $('#yearNow').textContent = new Date().getFullYear();
  }
  function renderStats() {
    const due = dueTopics();
    const exams = state.exams.filter((exam) => exam.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    const topics = allTopics();
    const nextExam = exams[0];
    $('#statReviews').textContent = due.length;
    $('#statReviewNote').textContent = due.length === 1 ? 'konu sırada' : 'konu sırada';
    $('#navReviewCount').textContent = due.length;
    $('#statExam').textContent = nextExam ? `${dayDifference(nextExam.date)} gün` : '—';
    $('#statExamNote').textContent = nextExam ? escapeHTML(nextExam.subject || nextExam.title) : 'henüz eklenmedi';
    $('#statStreak').textContent = `${getStreak()} gün`;
    const progress = avgProgress(topics);
    $('#statProgress').textContent = `${progress}%`;
    $('#overallProgressBar').style.width = `${progress}%`;
  }
  function renderSuggestion() {
    const suggestion = currentSuggestion();
    $('#suggestionTitle').textContent = suggestion.title;
    $('#suggestionText').textContent = suggestion.text;
    $('#suggestionDuration').textContent = `Yaklaşık ${suggestion.minutes} dk`;
    const action = $('#suggestionAction');
    action.textContent = `${suggestion.action} `;
    const arrow = document.createElement('span'); arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '→'; action.append(arrow);
    action.href = suggestion.topic ? (dueTopics().length ? '#reviews' : '#courses') : '#';
    action.onclick = suggestion.topic ? null : (event) => { event.preventDefault(); openDialog('topicDialog'); };
  }
  function renderReviewFilter() {
    const select = $('#reviewFilter');
    const selected = select.value || 'all';
    const names = [...new Set(state.subjects.map((subject) => subject.name))];
    select.innerHTML = '<option value="all">Tüm dersler</option>' + names.map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join('');
    select.value = names.includes(selected) ? selected : 'all';
  }
  function renderReviews() {
    const filter = $('#reviewFilter').value;
    const topics = dueTopics().filter((topic) => filter === 'all' || topic.subject === filter);
    const root = $('#reviewList');
    if (!topics.length) {
      root.innerHTML = '<div class="empty-state"><span class="empty-icon">✓</span><strong>Bugünlük tekrarların tamam.</strong><span>Yeni konu ekleyebilir ya da derslerine göz atabilirsin.</span></div>';
      $('#reviewFootnote').textContent = 'Yeni tekrar günü geldiğinde burada görünür.';
      return;
    }
    root.innerHTML = topics.slice(0, 5).map((topic) => {
      const lateDays = Math.max(0, dayDifference(today) - dayDifference(topic.dueDate));
      const dueLabel = topic.dueDate < today ? `<span class="overdue">${Math.abs(dayDifference(topic.dueDate))} gün gecikti</span>` : 'Bugün tekrar';
      return `<article class="review-card" data-topic-card="${escapeHTML(topic.id)}">
        <div class="review-mark" aria-hidden="true">${escapeHTML(topic.subject.slice(0, 1).toLocaleUpperCase('tr-TR'))}</div>
        <div class="review-copy"><strong>${escapeHTML(topic.title)}</strong><span>${escapeHTML(topic.subject)} · ${dueLabel}</span></div>
        <div class="review-actions" aria-label="${escapeHTML(topic.title)} konusunu değerlendir">
          <button type="button" data-review="hard" data-id="${escapeHTML(topic.id)}" title="Zordu: yarın tekrar et">Zor</button>
          <button type="button" data-review="medium" data-id="${escapeHTML(topic.id)}" title="Orta: 3 gün sonra tekrar et">Orta</button>
          <button type="button" data-review="easy" data-id="${escapeHTML(topic.id)}" title="Kolaydı: 7 gün sonra tekrar et">Kolay</button>
        </div>
      </article>`;
    }).join('');
    $('#reviewFootnote').textContent = topics.length > 5 ? `İlk 5 konu gösteriliyor · toplam ${topics.length} tekrar` : 'Yanıtına göre sonraki tekrar planlanır.';
  }
  function renderCourses() {
    const root = $('#courseList');
    const subjects = state.subjects.filter((subject) => subject.topics.length);
    if (!subjects.length) {
      root.innerHTML = '<div class="empty-state"><span class="empty-icon">＋</span><strong>Henüz ders ya da konu eklenmedi.</strong><span>İlk konunu ekleyince çalışma planın burada oluşur.</span></div>';
      return;
    }
    root.innerHTML = subjects.map((subject, index) => {
      const progress = avgProgress(subject.topics);
      const topics = subject.topics.slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return `<article class="course-card">
        <div class="course-topline"><span class="course-symbol ${subjectTones[index % subjectTones.length]}">${escapeHTML(subject.name.slice(0, 1).toLocaleUpperCase('tr-TR'))}</span><div class="course-title"><strong>${escapeHTML(subject.name)}</strong><span>${subject.topics.length} ${subject.topics.length === 1 ? 'konu' : 'konu'}</span></div><span class="course-percent">${progress}%</span></div>
        <div class="course-bar" aria-label="${progress}% ilerleme"><span style="width:${progress}%"></span></div>
        <div class="topic-list">${topics.slice(0, 4).map((topic) => `<div class="topic-row"><i class="topic-bullet"></i><span class="topic-name">${escapeHTML(topic.title)}</span><span class="topic-due ${topic.dueDate <= today ? 'due-now' : ''}">${topic.dueDate <= today ? 'Tekrar zamanı' : formatDate(topic.dueDate)}</span><button type="button" class="topic-delete" data-delete-topic="${escapeHTML(topic.id)}" aria-label="${escapeHTML(topic.title)} konusunu sil" title="Konuyu sil">×</button></div>`).join('')}${topics.length > 4 ? `<span class="topic-due">+${topics.length - 4} konu daha</span>` : ''}</div>
      </article>`;
    }).join('');
  }
  function renderExams() {
    const root = $('#examList');
    const exams = state.exams.filter((exam) => exam.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    if (!exams.length) {
      root.innerHTML = '<div class="empty-state"><span class="empty-icon">◷</span><strong>Yaklaşan sınav yok.</strong><span>Bir tarih ekle, kalan günleri burada takip et.</span></div>';
      return;
    }
    root.innerHTML = exams.slice(0, 4).map((exam) => {
      const date = new Date(`${exam.date}T12:00:00`);
      const days = dayDifference(exam.date);
      return `<article class="exam-card"><div class="exam-datebox"><strong>${date.getDate()}</strong><span>${new Intl.DateTimeFormat('tr-TR', { month: 'short' }).format(date)}</span></div><div class="exam-copy"><strong>${escapeHTML(exam.title)}</strong><span>${escapeHTML(exam.subject)} · ${new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(date)}</span></div><div class="exam-count">${days === 0 ? 'Bugün' : `${days} gün`}<button type="button" class="exam-delete" data-delete-exam="${escapeHTML(exam.id)}" aria-label="${escapeHTML(exam.title)} sınavını sil">Sil</button></div></article>`;
    }).join('');
  }
  function renderAll() {
    updateHeader();
    renderReviewFilter();
    renderStats();
    renderSuggestion();
    renderReviews();
    renderCourses();
    renderExams();
    updateDataList();
  }
  function updateDataList() {
    $('#subjectOptions').innerHTML = [...new Set(state.subjects.map((subject) => subject.name))].map((name) => `<option value="${escapeHTML(name)}"></option>`).join('');
  }
  function findTopic(id) {
    for (const subject of state.subjects) {
      const topic = subject.topics.find((item) => item.id === id);
      if (topic) return { subject, topic };
    }
    return null;
  }
  function openDialog(id) {
    const dialog = $(`#${id}`);
    if (id === 'topicDialog') $('#topicForm [name="dueDate"]').value = today;
    if (id === 'examDialog') $('#examForm [name="date"]').min = today;
    dialog.showModal();
  }
  function closeDialog(id) { $(`#${id}`).close(); }
  function recordSession(topicId, minutes) {
    const alreadyLogged = state.sessions.some((session) => session.date === today && session.topicId === topicId && topicId);
    if (!alreadyLogged) state.sessions.push({ id: uid(), date: today, minutes, topicId: topicId || null });
  }

  $('#addTopicBtn').addEventListener('click', () => openDialog('topicDialog'));
  $('#addTopicInline').addEventListener('click', () => openDialog('topicDialog'));
  $('#addExamBtn').addEventListener('click', () => openDialog('examDialog'));
  $('#addExamInline').addEventListener('click', () => openDialog('examDialog'));
  $$('[data-close]').forEach((button) => button.addEventListener('click', () => closeDialog(button.dataset.close)));
  $$('.form-dialog').forEach((dialog) => dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }));

  $('#topicForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subjectName = String(form.get('subject') || '').trim();
    const title = String(form.get('topic') || '').trim();
    if (!subjectName || !title) return;
    let subject = state.subjects.find((item) => item.name.toLocaleLowerCase('tr-TR') === subjectName.toLocaleLowerCase('tr-TR'));
    if (!subject) { subject = { id: uid(), name: subjectName.slice(0, 36), topics: [] }; state.subjects.push(subject); }
    const dueDate = String(form.get('dueDate') || today);
    subject.topics.push({ id: uid(), title: title.slice(0, 70), minutes: Number(form.get('minutes')) || 25, mastery: 0, dueDate, interval: 1, reviewCount: 0 });
    state.sampleData = false;
    saveState(); renderAll(); event.currentTarget.reset(); closeDialog('topicDialog');
    notify(`“${title}” konusu çalışma alanına eklendi.`);
  });

  $('#examForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') || '').trim();
    const subject = String(form.get('subject') || '').trim();
    const date = String(form.get('date') || '');
    if (!title || !subject || !date) return;
    state.exams.push({ id: uid(), title: title.slice(0, 60), subject: subject.slice(0, 36), date });
    state.sampleData = false;
    saveState(); renderAll(); event.currentTarget.reset(); closeDialog('examDialog');
    notify('Sınav takvimine eklendi.');
  });

  $('#reviewFilter').addEventListener('change', renderReviews);
  $('#reviewList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-review]');
    if (!button) return;
    const match = findTopic(button.dataset.id);
    if (!match) return;
    const { subject, topic } = match;
    const schedules = { hard: 1, medium: 3, easy: 7 };
    const masteryGains = { hard: 3, medium: 8, easy: 14 };
    const rating = button.dataset.review;
    const next = new Date(`${today}T12:00:00`);
    next.setDate(next.getDate() + schedules[rating]);
    topic.dueDate = localISO(next);
    topic.interval = schedules[rating];
    topic.reviewCount += 1;
    topic.mastery = Math.min(100, topic.mastery + masteryGains[rating]);
    recordSession(topic.id, topic.minutes);
    state.sampleData = false;
    saveState(); renderAll();
    const label = rating === 'easy' ? 'Kolay' : rating === 'medium' ? 'Orta' : 'Zor';
    notify(`${subject.name} · ${topic.title}: ${label}. Sonraki tekrar ${formatDate(topic.dueDate)}.`);
  });

  $('#courseList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-delete-topic]');
    if (!button) return;
    const match = findTopic(button.dataset.deleteTopic);
    if (!match) return;
    match.subject.topics = match.subject.topics.filter((topic) => topic.id !== button.dataset.deleteTopic);
    state.subjects = state.subjects.filter((subject) => subject.topics.length || subject.id !== match.subject.id);
    state.sampleData = false;
    saveState(); renderAll(); notify('Konu kaldırıldı.');
  });
  $('#examList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-delete-exam]');
    if (!button) return;
    state.exams = state.exams.filter((exam) => exam.id !== button.dataset.deleteExam);
    state.sampleData = false;
    saveState(); renderAll(); notify('Sınav takvimden kaldırıldı.');
  });

  function updateTimerDisplay() {
    const minutes = Math.floor(timerRemaining / 60).toString().padStart(2, '0');
    const seconds = (timerRemaining % 60).toString().padStart(2, '0');
    $('#timerDisplay').textContent = `${minutes}:${seconds}`;
    const circumference = 490.09;
    $('#timerProgress').style.strokeDashoffset = String(circumference * (1 - timerRemaining / focusDuration));
  }
  function setTimerState(running) {
    $('#timerStart').textContent = running ? 'Duraklat' : (timerRemaining < focusDuration ? 'Devam et' : 'Başlat');
    $('#focusStatus').textContent = running ? 'ODAKTA' : (timerRemaining < focusDuration ? 'DURAKLADI' : 'HAZIR');
    $('#focusStatus').classList.toggle('running', running);
    $('#focusCaption').textContent = running ? 'Derin bir nefes al. Bu zaman senin.' : (timerRemaining < focusDuration ? 'Hazır olduğunda kaldığın yerden devam et.' : 'Bir tur, bir konu. Başlamak yeterli.');
  }
  function finishTimer() {
    clearInterval(timerInterval); timerInterval = null; timerRemaining = 0; updateTimerDisplay(); setTimerState(false);
    const suggestion = currentSuggestion();
    recordSession(suggestion.topic?.id || null, 25);
    saveState(); renderStats();
    $('#focusStatus').textContent = 'TAMAMLANDI';
    $('#timerStart').textContent = 'Tekrar başlat';
    $('#focusCaption').textContent = 'Harika iş. Kısa bir mola ver.';
    notify('25 dakikalık odak turu tamamlandı. Emeğine sağlık!');
  }
  $('#timerStart').addEventListener('click', () => {
    if (timerInterval) {
      clearInterval(timerInterval); timerInterval = null; setTimerState(false); return;
    }
    if (timerRemaining <= 0) { timerRemaining = focusDuration; updateTimerDisplay(); }
    timerStartedAt = Date.now();
    setTimerState(true);
    timerInterval = setInterval(() => {
      timerRemaining = Math.max(0, timerRemaining - 1);
      updateTimerDisplay();
      if (timerRemaining <= 0) finishTimer();
    }, 1000);
  });
  $('#timerReset').addEventListener('click', () => {
    clearInterval(timerInterval); timerInterval = null; timerRemaining = focusDuration; updateTimerDisplay(); setTimerState(false); $('#focusStatus').textContent = 'HAZIR';
  });

  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = `tda-study-yedek-${today}.json`; link.click();
    URL.revokeObjectURL(url); notify('Çalışma verilerin JSON yedeği olarak indirildi.');
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!window.confirm('Yerel kayıtların örnek çalışma planıyla değiştirilsin mi?')) return;
    state = sampleState(); saveState(); renderAll(); notify('Örnek çalışma planı geri yüklendi.');
  });

  const navLinks = $$('.side-nav .nav-link, .mobile-nav a');
  navLinks.forEach((link) => link.addEventListener('click', () => {
    navLinks.forEach((item) => item.classList.toggle('active', item.getAttribute('href') === link.getAttribute('href')));
  }));
  renderAll();
  updateTimerDisplay();
})();
