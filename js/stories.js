/* stories.js */
(async () => {
  let data;
  try { data = await LM.loadJSON('data/stories.json'); } catch(e) { return; }

  const container = document.getElementById('stories-container');
  const params = new URLSearchParams(location.search);
  const storyId = params.get('id');

  if (!storyId) renderList();
  else renderStory(storyId);

  function renderList() {
    container.innerHTML = `
      <div class="grid-2">
        ${data.stories.map(s => `
          <a href="stories.html?id=${s.id}" class="card" style="text-decoration:none;cursor:pointer;">
            <div class="card-header">
              <span class="card-icon">📜</span>
              <span class="card-title">${s.title}</span>
            </div>
            <div class="flex gap-2 items-center mb-2">
              <span class="badge ${s.level==='iniciante'?'badge-olive':s.level==='médio'?'badge-crimson':'badge-gold'}">${s.level}</span>
              <span class="badge badge-gold">+${s.xp} XP</span>
              ${LM.getState().storiesRead.includes(s.id) ? '<span class="badge badge-stone">✅ Lida</span>' : ''}
            </div>
            <p class="text-sm text-muted">${s.intro}</p>
            <p class="text-sm mt-2"><strong>${s.sentences.length} frases</strong> com tradução e vocabulário</p>
          </a>`).join('')}
      </div>`;
  }

  function renderStory(id) {
    const story = data.stories.find(s => s.id === id);
    if (!story) { container.innerHTML = '<p>História não encontrada.</p>'; return; }

    const state = LM.getState();
    const alreadyRead = state.storiesRead.includes(id);

    let html = `
      <div class="flex items-center gap-2 mb-3">
        <a href="stories.html" class="btn btn-ghost btn-sm">← Histórias</a>
      </div>
      <div class="lesson-hero">
        <div class="lesson-hero-icon">📜</div>
        <div class="lesson-hero-title">${story.title}</div>
        <div class="lesson-hero-sub">${story.intro}</div>
      </div>
      <div class="flex gap-2 mb-3 flex-wrap">
        <button class="btn btn-primary btn-sm" id="read-all-btn" onclick="readAll()">🔊 Ler em voz alta</button>
        <button class="btn btn-ghost btn-sm" onclick="window.speechSynthesis?.cancel()">⏹ Parar</button>
        <select id="view-mode" class="btn btn-ghost btn-sm" style="border:1px solid var(--parchment-dark);">
          <option value="both">Latim + Tradução</option>
          <option value="latin">Só Latim</option>
          <option value="pt">Só Português</option>
        </select>
      </div>
      <div id="story-body">`;

    story.sentences.forEach((s, i) => {
      html += `<div class="card mb-2" style="border-left:3px solid var(--parchment-dark);" id="sent-${s.id}">
        <div class="flex justify-between items-start">
          <div style="flex:1;">
            <p class="latin-text la-text" style="font-size:1.1rem;margin-bottom:0.4rem;">${s.la}</p>
            <p class="pt-text" style="margin-bottom:0.4rem;">${s.nat}</p>
            ${s.famous_quote ? '<span class="badge badge-gold">✨ Citação famosa</span>' : ''}
          </div>
          <button class="btn btn-ghost btn-icon" onclick="LM.speak('${s.la.replace(/'/g,"\\'")}','la')" title="Ouvir">🔊</button>
        </div>
        ${s.vocab ? `<details class="mt-2"><summary class="text-xs text-muted" style="cursor:pointer;">📖 Vocabulário</summary>
          <div class="table-wrap mt-1"><table><tbody>
            ${Object.entries(s.vocab).map(([k,v])=>`<tr><td class="latin-text">${k}</td><td>${v}</td></tr>`).join('')}
          </tbody></table></div>
        </details>` : ''}
      </div>`;
    });

    html += `</div>`;

    if (story.grammar_notes?.length) {
      html += `<div class="card mt-3" style="border-left:4px solid var(--gold);">
        <div class="card-header"><span class="card-icon">📝</span><span class="card-title">Notas Gramaticais</span></div>
        ${story.grammar_notes.map(n => `<p class="text-sm" style="margin-bottom:0.5rem;">• ${n}</p>`).join('')}
      </div>`;
    }

    if (story.vocabulary_summary?.length) {
      html += `<div class="card mt-3">
        <div class="card-header"><span class="card-icon">📚</span><span class="card-title">Vocabulário da História</span></div>
        <div class="word-card-deriv">
          ${story.vocabulary_summary.map(v => `<span class="deriv-tag latin-text">${v}</span>`).join('')}
        </div>
      </div>`;
    }

    html += `<div class="flex gap-2 mt-3">
      <a href="stories.html" class="btn btn-ghost">← Voltar</a>
      <button class="btn btn-primary" id="mark-read-btn">
        ${alreadyRead ? '✅ Já lida' : '📖 Marcar como lida (+' + story.xp + ' XP)'}
      </button>
    </div>`;

    container.innerHTML = html;

    // Modo de visualização
    document.getElementById('view-mode')?.addEventListener('change', e => {
      const mode = e.target.value;
      document.querySelectorAll('.la-text').forEach(el => el.style.display = mode === 'pt' ? 'none' : '');
      document.querySelectorAll('.pt-text').forEach(el => el.style.display = mode === 'latin' ? 'none' : '');
    });

    // Ler tudo
    window.readAll = () => {
      window.speechSynthesis?.cancel();
      const sentences = story.sentences.map(s => s.la);
      let i = 0;
      function next() {
        if (i >= sentences.length) return;
        const el = document.getElementById(`sent-${story.sentences[i].id}`);
        document.querySelectorAll('.story-active').forEach(e => e.classList.remove('story-active'));
        if (el) { el.classList.add('story-active'); el.scrollIntoView({ behavior:'smooth', block:'center' }); }
        const utt = new SpeechSynthesisUtterance(sentences[i]);
        utt.lang = 'la'; utt.rate = 0.75;
        utt.onend = () => { i++; setTimeout(next, 600); };
        window.speechSynthesis?.speak(utt);
      }
      next();
    };

    // Marcar como lida
    document.getElementById('mark-read-btn')?.addEventListener('click', () => {
      if (!state.storiesRead.includes(id)) {
        state.storiesRead.push(id);
        LM.addXP(story.xp, 'História lida!');
        LM.save();
        document.getElementById('mark-read-btn').textContent = '✅ Já lida';
      }
    });
  }
})();
