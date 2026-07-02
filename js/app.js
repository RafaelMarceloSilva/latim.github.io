/* ═══════════════════════════════════════════════════════
   LATIN MASTER — app.js
   Core: estado, progresso, navegação, utilitários globais
   ═══════════════════════════════════════════════════════ */

const LM = (() => {

  /* ─ Estado padrão ─ */
  const DEFAULT_STATE = {
    version: '1.0',
    name: 'Estudante',
    xp: 0, totalXp: 0,
    level: 1, xpToNext: 200,
    streak: 0, lastStudyDate: null,
    totalMinutes: 0,
    wordsLearned: [], // ids
    lessonsCompleted: [], // ids
    levelsCompleted: [],  // números
    flashReviewed: 0,
    storiesRead: [],
    dictSearches: 0,
    flashSessions: 0,
    achievements: [],
    settings: { darkMode: false, tts: true, classicalPron: true }
  };

  let state = null;

  /* ─ Persistência ─ */
  function load() {
    try {
      const raw = localStorage.getItem('lm_state');
      state = raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : { ...DEFAULT_STATE };
    } catch(e) { state = { ...DEFAULT_STATE }; }
    applySettings();
  }

  function save() {
    try { localStorage.setItem('lm_state', JSON.stringify(state)); } catch(e) {}
  }

  function getState() { return state; }

  /* ─ XP e Nível ─ */
  function addXP(amount, label = '') {
    if (!amount || amount <= 0) return;
    state.xp += amount;
    state.totalXp += amount;
    while (state.xp >= state.xpToNext) {
      state.xp -= state.xpToNext;
      state.level++;
      state.xpToNext = Math.round(state.xpToNext * 1.4);
      toast(`🏛️ Nível ${state.level} alcançado! ${XP_TITLES[state.level] || ''}`, 'gold');
    }
    if (label) toast(`+${amount} XP — ${label}`, 'success');
    save();
    refreshNav();
    checkAchievements();
  }

  const XP_TITLES = {
    2:'Recruta Romano', 4:'Legionário', 6:'Decurião',
    8:'Centurião', 10:'Tribuno', 12:'Legado',
    15:'Senador', 18:'Pretor', 20:'Cônsul', 25:'Imperador'
  };

  function getTitle() {
    const levels = Object.keys(XP_TITLES).map(Number).sort((a,b)=>b-a);
    for (const l of levels) if (state.level >= l) return XP_TITLES[l];
    return 'Aprendiz de Latim';
  }

  /* ─ Streak ─ */
  function updateStreak() {
    const today = new Date().toDateString();
    if (state.lastStudyDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (state.lastStudyDate === yesterday) {
      state.streak++;
    } else if (state.lastStudyDate !== today) {
      state.streak = 1;
    }
    state.lastStudyDate = today;
    save();
  }

  /* ─ Palavras aprendidas ─ */
  function learnWord(id) {
    if (!state.wordsLearned.includes(id)) {
      state.wordsLearned.push(id);
      addXP(5, `Nova palavra aprendida`);
    } else { save(); }
  }

  function isWordLearned(id) { return state.wordsLearned.includes(id); }

  /* ─ Lições ─ */
  function completeLesson(id, levelNum, xp) {
    if (!state.lessonsCompleted.includes(id)) {
      state.lessonsCompleted.push(id);
      addXP(xp || 20, 'Lição concluída!');
    }
    save();
  }

  function isLessonDone(id) { return state.lessonsCompleted.includes(id); }

  function completeLevel(num, xp) {
    if (!state.levelsCompleted.includes(num)) {
      state.levelsCompleted.push(num);
      addXP(xp || 50, `Nível ${num} concluído!`);
      toast(`🏆 Nível ${num} completo! Nova seção desbloqueada.`, 'gold');
    }
  }

  /* ─ Dicionário ─ */
  function recordDictSearch() {
    state.dictSearches++;
    if (state.dictSearches === 1) addXP(10, 'Primeira busca no dicionário!');
    save();
    checkAchievements();
  }

  /* ─ Conquistas ─ */
  async function checkAchievements() {
    if (!window._achievementsData) return;
    const data = window._achievementsData.achievements;
    for (const ach of data) {
      if (state.achievements.includes(ach.id)) continue;
      let met = false;
      const c = ach.condition;
      if (c.type === 'words_learned'  && state.wordsLearned.length >= c.value) met = true;
      if (c.type === 'lessons_done'   && state.lessonsCompleted.length >= c.value) met = true;
      if (c.type === 'level_done'     && state.levelsCompleted.includes(c.value)) met = true;
      if (c.type === 'streak'         && state.streak >= c.value) met = true;
      if (c.type === 'dict_searches'  && state.dictSearches >= c.value) met = true;
      if (c.type === 'flash_sessions' && state.flashSessions >= c.value) met = true;
      if (c.type === 'flash_cards'    && state.flashReviewed >= c.value) met = true;
      if (c.type === 'stories_read'   && state.storiesRead.length >= c.value) met = true;
      if (c.type === 'total_xp'       && state.totalXp >= c.value) met = true;
      if (met) {
        state.achievements.push(ach.id);
        toast(`🏅 Conquista: ${ach.title} — ${ach.subtitle}`, 'gold');
        if (ach.xp > 0) addXP(ach.xp);
        save();
      }
    }
  }

  /* ─ Configurações ─ */
  function applySettings() {
    if (state.settings.darkMode) document.body.classList.add('dark-mode');
    else document.body.classList.remove('dark-mode');
  }

  function toggleDark() {
    state.settings.darkMode = !state.settings.darkMode;
    applySettings(); save();
  }

  /* ─ Navegação ─ */
  function refreshNav() {
    const xpEl  = document.getElementById('nav-xp-val');
    const strEl = document.getElementById('nav-streak');
    if (xpEl)  xpEl.textContent = state.xp + ' XP';
    if (strEl) strEl.textContent = state.streak > 0 ? `🔥 ${state.streak}` : '';
    // marca link ativo
    const links = document.querySelectorAll('.nav-links a');
    const curr  = location.pathname.split('/').pop() || 'index.html';
    links.forEach(a => {
      const href = a.getAttribute('href') || '';
      a.classList.toggle('active', href === curr || href === './' + curr);
    });
  }

  /* ─ TTS — Síntese de Voz ─ */
  function speak(text, lang = 'la') {
    if (!state.settings.tts) return;
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang === 'la' ? 'la' : 'pt-BR';
    utt.rate = 0.82;
    utt.pitch = 1;
    window.speechSynthesis.speak(utt);
  }

  /* ─ JSON loader com cache ─ */
  const _cache = {};
  async function loadJSON(path) {
    if (_cache[path]) return _cache[path];
    const r = await fetch(path);
    if (!r.ok) throw new Error(`Erro ao carregar ${path}`);
    _cache[path] = await r.json();
    return _cache[path];
  }

  /* ─ Toast ─ */
  function toast(msg, type = '') {
    let c = document.getElementById('toast-container');
    if (!c) { c = document.createElement('div'); c.id = 'toast-container'; document.body.appendChild(c); }
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  /* ─ Exportar / Importar progresso ─ */
  function exportProgress() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'latin-master-progress.json';
    a.click();
  }

  function importProgress(file) {
    const r = new FileReader();
    r.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        state = { ...DEFAULT_STATE, ...data };
        save(); applySettings();
        toast('✅ Progresso importado com sucesso!', 'success');
        setTimeout(() => location.reload(), 1200);
      } catch { toast('Arquivo inválido.', 'danger'); }
    };
    r.readAsText(file);
  }

  /* ─ Formatadores ─ */
  function fmtTime(minutes) {
    if (minutes < 60) return `${minutes}min`;
    return `${Math.floor(minutes/60)}h ${minutes%60}min`;
  }

  function fmtNum(n) {
    return n >= 1000 ? (n/1000).toFixed(1)+'k' : String(n);
  }

  /* ─ Init ─ */
  function init() {
    load();
    updateStreak();
    refreshNav();
    // Carregar conquistas para checar
    loadJSON('data/achievements.json').then(d => {
      window._achievementsData = d;
      checkAchievements();
    }).catch(() => {});
    // Citar do dia
    loadJSON('data/vocabulary.json').then(d => {
      const el = document.getElementById('word-of-day');
      if (!el || !d.words) return;
      const w = d.words[Math.floor(new Date().getDate() % d.words.length)];
      el.innerHTML = `<span class="latin-text">${w.latin}</span> — ${w.meaning_pt}`;
    }).catch(() => {});
  }

  return {
    init, getState, save, addXP, learnWord, isWordLearned,
    completeLesson, isLessonDone, completeLevel,
    recordDictSearch, checkAchievements,
    speak, loadJSON, toast, toggleDark, applySettings,
    exportProgress, importProgress, fmtTime, fmtNum,
    getTitle, refreshNav, updateStreak
  };
})();

/* ── Inicializa assim que o DOM estiver pronto ── */
document.addEventListener('DOMContentLoaded', () => {
  LM.init();

  /* Botão dark mode (qualquer página) */
  document.querySelectorAll('[data-action="toggle-dark"]').forEach(btn => {
    btn.addEventListener('click', () => { LM.toggleDark(); });
  });

  /* Exportar / Importar progresso */
  document.querySelectorAll('[data-action="export"]').forEach(btn => {
    btn.addEventListener('click', LM.exportProgress);
  });
  document.querySelectorAll('[data-action="import"]').forEach(inp => {
    inp.addEventListener('change', e => {
      if (e.target.files[0]) LM.importProgress(e.target.files[0]);
    });
  });
});
