/* exercises.js */
(async () => {
  let data;
  try { data = await LM.loadJSON('data/exercises.json'); } catch(e) { return; }

  let exercises = data.exercises;
  let currentIdx = 0, correct = 0, total = 0;
  let queue = [];
  let timerInterval = null, timerSec = 0;

  const container = document.getElementById('ex-container');
  const scoreEl   = document.getElementById('ex-score');
  const filterEl  = document.getElementById('ex-filter-cat');
  const filterLvl = document.getElementById('ex-filter-level');
  if (!container) return;

  function buildQueue() {
    const cat = filterEl?.value || '';
    const lvl = parseInt(filterLvl?.value || '0');
    queue = exercises.filter(e => {
      if (cat && e.category !== cat) return false;
      if (lvl && e.level > lvl) return false;
      return true;
    }).sort(() => Math.random() - 0.5);
    currentIdx = 0; correct = 0; total = 0;
    renderExercise();
  }

  function renderExercise() {
    if (!queue.length) { container.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><h3>Nenhum exercício para este filtro.</h3></div>'; return; }
    if (currentIdx >= queue.length) { renderResults(); return; }

    const ex = queue[currentIdx];
    total = queue.length;
    updateScore();

    let html = `<div class="card" id="ex-card">
      <div class="flex justify-between items-center mb-3">
        <span class="badge badge-crimson">${ex.category}</span>
        <span class="text-sm text-muted">${currentIdx+1} / ${total}</span>
        <span class="badge badge-gold">+${ex.xp} XP</span>
      </div>
      <div class="xp-bar-wrap mb-3"><div class="xp-bar-fill" style="width:${(currentIdx/total)*100}%"></div></div>`;

    if (ex.type === 'multiple_choice') {
      html += `<p class="font-latin" style="font-size:1.1rem;margin-bottom:1.5rem;">${ex.question}</p>
        <div id="options" style="display:grid;gap:0.6rem;">`;
      ex.options.forEach((opt, i) => {
        html += `<button class="btn btn-outline btn-full" style="text-align:left;justify-content:flex-start;" data-idx="${i}" onclick="checkAnswer(${i})">${String.fromCharCode(65+i)}) ${opt}</button>`;
      });
      html += `</div>`;
    }

    else if (ex.type === 'translate_la_pt') {
      html += `<p class="text-muted text-sm mb-1">Traduza para português:</p>
        <p class="latin-large mb-2">${ex.sentence_la}</p>
        <button class="pron-btn classical mb-3" onclick="LM.speak('${ex.sentence_la}','la')">🔊 Ouvir</button>
        <textarea id="translate-input" rows="3" placeholder="Digite a tradução..."></textarea>
        ${ex.hint ? `<p class="text-xs text-muted mt-1">💡 Dica: ${ex.hint}</p>` : ''}
        <button class="btn btn-primary mt-2" onclick="checkTranslation()">Verificar</button>`;
    }

    else if (ex.type === 'fill_blank') {
      const display = ex.sentence_la.replace('___', '<input id="fill-input" type="text" style="width:120px;text-align:center;" placeholder="?">');
      html += `<p class="text-muted text-sm mb-1">Complete a frase:</p>
        <p class="font-latin mb-1" style="font-size:1.1rem;">${display}</p>
        <p class="text-sm text-muted mb-3">(${ex.display_pt})</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          ${ex.options.map(o => `<button class="btn btn-outline btn-sm" onclick="document.getElementById('fill-input').value='${o}'">${o}</button>`).join('')}
        </div>
        <button class="btn btn-primary mt-2" onclick="checkFill()">Verificar</button>`;
    }

    html += `<div id="feedback" class="hidden mt-3"></div></div>`;
    container.innerHTML = html;

    window.checkAnswer = idx => {
      const btns = document.querySelectorAll('#options button');
      btns.forEach(b => b.disabled = true);
      const isRight = idx === ex.correct;
      btns[idx].style.background    = isRight ? 'var(--success)' : 'var(--danger)';
      btns[idx].style.color         = '#fff';
      btns[idx].style.borderColor   = isRight ? 'var(--success)' : 'var(--danger)';
      if (!isRight) {
        btns[ex.correct].style.background  = 'var(--success)';
        btns[ex.correct].style.color       = '#fff';
        btns[ex.correct].style.borderColor = 'var(--success)';
      }
      showFeedback(isRight, ex.explanation || '');
      if (isRight) { correct++; LM.addXP(ex.xp); }
      updateScore();
      setTimeout(() => { currentIdx++; renderExercise(); }, 2000);
    };

    window.checkTranslation = () => {
      const val = document.getElementById('translate-input').value.trim().toLowerCase();
      const ans = (ex.correct || '').toLowerCase();
      const isRight = val.length > 3 && (val === ans || levenshtein(val, ans) <= 4);
      showFeedback(isRight, `Resposta: "${ex.correct}"`);
      if (isRight) { correct++; LM.addXP(ex.xp); }
      updateScore();
      document.querySelector('#ex-card button.btn-primary').textContent = '→ Próximo';
      document.querySelector('#ex-card button.btn-primary').onclick = () => { currentIdx++; renderExercise(); };
    };

    window.checkFill = () => {
      const val = (document.getElementById('fill-input')?.value || '').trim().toLowerCase();
      const isRight = val === (ex.correct || '').toLowerCase();
      showFeedback(isRight, ex.explanation || '');
      if (isRight) { correct++; LM.addXP(ex.xp); }
      updateScore();
      setTimeout(() => { currentIdx++; renderExercise(); }, 2000);
    };
  }

  function showFeedback(isRight, text) {
    const fb = document.getElementById('feedback');
    if (!fb) return;
    fb.className = 'mt-3';
    fb.style.background  = isRight ? 'rgba(74,124,63,0.1)' : 'rgba(155,35,53,0.1)';
    fb.style.borderLeft  = `4px solid ${isRight ? 'var(--success)' : 'var(--danger)'}`;
    fb.style.borderRadius = 'var(--radius)';
    fb.style.padding     = '0.75rem 1rem';
    fb.innerHTML = `<strong>${isRight ? '✅ Correto!' : '❌ Incorreto'}</strong>${text ? ` — ${text}` : ''}`;
  }

  function renderResults() {
    const pct = Math.round((correct / total) * 100);
    const perfect = pct === 100;
    if (perfect) LM.addXP(50, 'Exercício perfeito!');
    container.innerHTML = `<div class="card text-center">
      <div style="font-size:4rem;margin-bottom:1rem;">${pct >= 80 ? '🏆' : pct >= 50 ? '📖' : '💪'}</div>
      <h2 class="font-latin" style="color:var(--crimson);">Resultado</h2>
      <div style="font-size:3rem;font-weight:900;color:var(--crimson);font-family:var(--font-latin);">${pct}%</div>
      <p>${correct} de ${total} corretas</p>
      ${perfect ? '<p class="text-gold" style="font-weight:700;">🌟 Pontuação perfeita! +50 XP bônus</p>' : ''}
      <div class="flex gap-2 mt-3" style="justify-content:center;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="buildQueue()">🔄 Refazer</button>
        <a href="lessons.html" class="btn btn-outline">📖 Ir para Lições</a>
        <a href="flashcards.html" class="btn btn-gold">🃏 Flashcards</a>
      </div>
    </div>`;
  }

  function updateScore() {
    if (scoreEl) scoreEl.textContent = `${correct}/${total} corretas`;
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({length:m+1}, (_,i) => [i, ...Array(n).fill(0)]);
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
    return dp[m][n];
  }

  // Filtros
  if (filterEl) {
    const cats = [...new Set(exercises.map(e => e.category))];
    filterEl.innerHTML = '<option value="">Todas as categorias</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
    filterEl.addEventListener('change', buildQueue);
  }
  if (filterLvl) {
    filterLvl.innerHTML = '<option value="0">Todos os níveis</option>' + [2,3,4,5,6,7,8].map(n=>`<option value="${n}">Até Nível ${n}</option>`).join('');
    filterLvl.addEventListener('change', buildQueue);
  }

  buildQueue();
})();
