/* flashcards.js — Anki-style com repetição espaçada */
(async () => {
  let vocabData;
  try { vocabData = await LM.loadJSON('data/vocabulary.json'); } catch(e) { return; }

  // Repetição espaçada simplificada (SM-2 lite)
  const STORAGE_KEY = 'lm_srs';
  let srsData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  // { wordId: { interval:1, easeFactor:2.5, nextReview: timestamp, reps:0 } }

  function saveSRS() { localStorage.setItem(STORAGE_KEY, JSON.stringify(srsData)); }

  function getCard(id) { return srsData[id] || { interval:0, ef:2.5, nextReview:0, reps:0, lapses:0 }; }

  function updateCard(id, quality) {
    // quality: 0=falhou, 1=difícil, 2=bom, 3=fácil
    let c = getCard(id);
    if (quality === 0) { c.interval = 1; c.reps = 0; c.lapses++; }
    else {
      if (c.reps === 0) c.interval = 1;
      else if (c.reps === 1) c.interval = 6;
      else c.interval = Math.round(c.interval * c.ef);
      c.ef = Math.max(1.3, c.ef + (0.1 - (3-quality) * (0.08 + (3-quality)*0.02)));
      c.reps++;
    }
    c.nextReview = Date.now() + c.interval * 86400000;
    srsData[id] = c;
    saveSRS();
  }

  function isDue(id) { return (srsData[id]?.nextReview || 0) <= Date.now(); }

  // UI
  const container   = document.getElementById('fc-container');
  const modeEl      = document.getElementById('fc-mode');
  const startBtn    = document.getElementById('fc-start');
  const statsEl     = document.getElementById('fc-stats');
  if (!container) return;

  const allWords = vocabData.words || [];

  function renderStats() {
    if (!statsEl) return;
    const due    = allWords.filter(w => isDue(w.id)).length;
    const done   = allWords.filter(w => srsData[w.id] && !isDue(w.id)).length;
    const unseen = allWords.length - Object.keys(srsData).length;
    statsEl.innerHTML = `
      <div class="grid-3">
        <div class="stat-card"><div class="stat-card-val" style="color:var(--danger);">${due}</div><div class="stat-card-lbl">Para revisar</div></div>
        <div class="stat-card"><div class="stat-card-val">${unseen}</div><div class="stat-card-lbl">Novas</div></div>
        <div class="stat-card"><div class="stat-card-val" style="color:var(--success);">${done}</div><div class="stat-card-lbl">Em dia</div></div>
      </div>`;
  }

  function buildDeck(mode) {
    if (mode === 'due')  return allWords.filter(w => isDue(w.id));
    if (mode === 'new')  return allWords.filter(w => !srsData[w.id]).slice(0, 20);
    if (mode === 'all')  return [...allWords].sort(() => Math.random() - 0.5).slice(0, 30);
    return allWords;
  }

  let deck = [], deckIdx = 0, flipped = false;
  let sessionCorrect = 0, sessionTotal = 0;

  function startSession(mode) {
    deck = buildDeck(mode);
    if (!deck.length) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">🎉</div><h3>Tudo em dia!</h3><p>Não há cartões para revisar agora. Volte amanhã.</p></div>';
      return;
    }
    deckIdx = 0; sessionCorrect = 0; sessionTotal = deck.length;
    LM.getState().flashSessions++;
    LM.save();
    renderCard();
  }

  function renderCard() {
    if (deckIdx >= deck.length) { renderSessionEnd(); return; }
    const w = deck[deckIdx];
    flipped = false;
    container.innerHTML = `
      <div class="flex justify-between items-center mb-3">
        <span class="text-sm text-muted">${deckIdx+1} / ${deck.length}</span>
        <span class="badge badge-crimson">${w.pos || 'substantivo'}</span>
      </div>
      <div class="xp-bar-wrap mb-4"><div class="xp-bar-fill" style="width:${(deckIdx/deck.length)*100}%"></div></div>
      <div class="flashcard" id="fc" onclick="flipCard()">
        <div class="flashcard-inner" style="position:relative;height:300px;">
          <div class="flashcard-front" style="position:absolute;width:100%;">
            <div class="latin-large mb-2">${w.latin}</div>
            <p class="text-muted text-sm">${w.forms || ''}</p>
            <p class="text-xs text-muted mt-3">👆 Clique para ver a resposta</p>
          </div>
          <div class="flashcard-back" style="position:absolute;width:100%;transform:rotateY(180deg);">
            <div style="font-size:1.5rem;font-weight:700;color:var(--ink);margin-bottom:0.5rem;">${w.meaning_pt}</div>
            <div class="flex gap-1 flex-wrap" style="justify-content:center;margin-bottom:0.75rem;">
              <button class="pron-btn classical" onclick="event.stopPropagation();LM.speak('${w.latin}','la')">🔊 Cl: ${w.pronunciation_classical}</button>
              <button class="pron-btn ptbr" onclick="event.stopPropagation();LM.speak('${w.pronunciation_ptbr||w.latin}','pt-BR')">🔊 Pt: ${w.pronunciation_ptbr}</button>
            </div>
            ${w.etymology ? `<p class="text-xs text-muted mb-1">📖 ${w.etymology}</p>` : ''}
            ${w.derivatives_pt?.length ? `<div class="word-card-deriv" style="justify-content:center;">${w.derivatives_pt.slice(0,4).map(d=>`<span class="deriv-tag">${d}</span>`).join('')}</div>` : ''}
            ${w.example_la ? `<p class="latin-text mt-2" style="font-size:0.9rem;">${w.example_la}</p><p class="text-xs text-muted">${w.example_pt}</p>` : ''}
          </div>
        </div>
      </div>
      <div id="rating-btns" class="hidden mt-3">
        <p class="text-center text-sm text-muted mb-2">Como foi?</p>
        <div class="flex gap-2" style="justify-content:center;flex-wrap:wrap;">
          <button class="btn btn-sm" style="background:#9B2335;color:#fff;" onclick="rate(0)">😰 Errei</button>
          <button class="btn btn-sm" style="background:var(--warning);color:#fff;" onclick="rate(1)">😬 Difícil</button>
          <button class="btn btn-sm" style="background:var(--info);color:#fff;" onclick="rate(2)">😊 Bom</button>
          <button class="btn btn-sm" style="background:var(--success);color:#fff;" onclick="rate(3)">🤩 Fácil</button>
        </div>
      </div>`;

    window.flipCard = () => {
      const fc = document.getElementById('fc');
      if (!fc) return;
      flipped = !flipped;
      fc.classList.toggle('flipped', flipped);
      if (flipped) {
        document.getElementById('rating-btns')?.classList.remove('hidden');
        LM.speak(w.latin, 'la');
      }
    };

    window.rate = q => {
      updateCard(w.id, q);
      if (q >= 2) { sessionCorrect++; LM.addXP(3); }
      LM.getState().flashReviewed++;
      LM.learnWord(w.id);
      deckIdx++;
      renderCard();
    };
  }

  function renderSessionEnd() {
    const pct = Math.round((sessionCorrect / sessionTotal) * 100);
    container.innerHTML = `<div class="card text-center">
      <div style="font-size:4rem;">${pct >= 80 ? '🏛️' : '📖'}</div>
      <h2 class="font-latin" style="color:var(--crimson);">Sessão Concluída!</h2>
      <div style="font-size:2.5rem;font-weight:900;color:var(--crimson);font-family:var(--font-latin);">${pct}%</div>
      <p>${sessionCorrect} de ${sessionTotal} corretas</p>
      <p class="text-sm text-muted">Os cartões errados voltarão amanhã para revisão.</p>
      <div class="flex gap-2 mt-3" style="justify-content:center;">
        <button class="btn btn-primary" onclick="startSession('due')">🔄 Revisar novamente</button>
        <a href="exercises.html" class="btn btn-gold">📝 Exercícios</a>
      </div>
    </div>`;
    renderStats();
  }

  // Init
  renderStats();
  startBtn?.addEventListener('click', () => startSession(modeEl?.value || 'due'));
  document.getElementById('fc-start-new')?.addEventListener('click', () => startSession('new'));
  document.getElementById('fc-start-all')?.addEventListener('click', () => startSession('all'));
})();
