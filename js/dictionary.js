/* dictionary.js */
(async () => {
  let allEntries = [], filtered = [], currentPage = 0;
  const PAGE = 40;
  let favorites = JSON.parse(localStorage.getItem('lm_dict_favs') || '[]');
  let history   = JSON.parse(localStorage.getItem('lm_dict_hist') || '[]');
  let showOnly  = 'all';

  const searchInput  = document.getElementById('dict-search');
  const filterLetter = document.getElementById('dict-letter');
  const filterPOS    = document.getElementById('dict-pos');
  const filterFav    = document.getElementById('dict-fav');
  const resultsEl    = document.getElementById('dict-results');
  const countEl      = document.getElementById('dict-count');
  const loadMoreBtn  = document.getElementById('dict-loadmore');
  const histEl       = document.getElementById('dict-history');
  const letterBar    = document.getElementById('dict-letterbar');

  // Carregar dados
  let data;
  try {
    data = await LM.loadJSON('data/dictionary.json');
    allEntries = data.entries || [];
  } catch(e) {
    resultsEl.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Erro ao carregar dicionário</h3><p>Execute <code>python3 python/import_dictionary.py</code> para gerar o arquivo.</p></div>';
    return;
  }

  // Barra de letras
  if (letterBar) {
    const letters = data.letters || [];
    letterBar.innerHTML = ['Todos', ...letters].map(l =>
      `<button class="btn btn-ghost btn-sm letter-btn" data-l="${l}">${l === 'Todos' ? 'A–Z' : l}</button>`
    ).join('');
    letterBar.querySelectorAll('.letter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        letterBar.querySelectorAll('.letter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const l = btn.dataset.l;
        if (filterLetter) filterLetter.value = l === 'Todos' ? '' : l;
        doSearch();
      });
    });
    letterBar.querySelector('[data-l="Todos"]')?.classList.add('active');
  }

  // Filtro POS
  if (filterPOS) {
    const posSet = new Set(allEntries.map(e => e.pos));
    filterPOS.innerHTML = '<option value="">Todas as classes</option>' +
      [...posSet].sort().map(p => `<option value="${p}">${p}</option>`).join('');
  }

  function norm(s) {
    return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  }

  function doSearch() {
    const q    = norm(searchInput?.value || '');
    const ltr  = (filterLetter?.value || '').toUpperCase();
    const pos  = filterPOS?.value || '';
    const fav  = filterFav?.checked;

    filtered = allEntries.filter(e => {
      if (fav && !favorites.includes(e.id)) return false;
      if (ltr && e.letter !== ltr) return false;
      if (pos && e.pos !== pos) return false;
      if (q) {
        const hw = norm(e.headword);
        const df = norm(e.definition_pt);
        if (!hw.includes(q) && !df.includes(q)) return false;
      }
      return true;
    });

    currentPage = 0;
    renderResults();
    if (q && q.length >= 2) {
      LM.recordDictSearch();
      addToHistory(q);
    }
  }

  function renderResults() {
    const slice = filtered.slice(0, (currentPage + 1) * PAGE);
    if (countEl) countEl.textContent = `${filtered.length} verbetes`;

    if (!filtered.length) {
      resultsEl.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><h3>Nenhum resultado</h3><p>Tente outro termo ou remova os filtros.</p></div>';
      if (loadMoreBtn) loadMoreBtn.classList.add('hidden');
      return;
    }

    resultsEl.innerHTML = slice.map(e => entryHTML(e)).join('');
    resultsEl.querySelectorAll('.dict-entry').forEach(el => {
      el.querySelector('.fav-btn')?.addEventListener('click', ev => {
        ev.stopPropagation();
        toggleFav(el.dataset.id);
        el.querySelector('.fav-btn').textContent = favorites.includes(el.dataset.id) ? '⭐' : '☆';
      });
      el.querySelector('.play-btn')?.addEventListener('click', ev => {
        ev.stopPropagation();
        LM.speak(el.dataset.word, 'la');
      });
      el.addEventListener('click', () => openDetail(el.dataset.id));
    });

    if (loadMoreBtn) {
      loadMoreBtn.classList.toggle('hidden', slice.length >= filtered.length);
    }
  }

  function entryHTML(e) {
    const isFav = favorites.includes(e.id);
    return `<div class="dict-entry card mb-1" data-id="${e.id}" data-word="${e.headword}" style="cursor:pointer;padding:1rem 1.25rem;">
      <div class="flex justify-between items-center">
        <div>
          <span class="latin-text" style="font-size:1.15rem;">${e.headword}</span>
          ${e.forms ? `<span class="text-xs text-muted" style="margin-left:6px;">${e.forms.replace(e.headword,'').replace(/^[, ]+/,'')}</span>` : ''}
          ${e.gender ? `<span class="badge badge-stone" style="margin-left:6px;">${e.gender.charAt(0)}.</span>` : ''}
          <span class="badge badge-crimson" style="margin-left:4px;font-size:0.62rem;">${e.pos || ''}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="play-btn btn btn-ghost btn-sm btn-icon" title="Ouvir">🔊</button>
          <button class="fav-btn btn btn-ghost btn-sm btn-icon" title="Favoritar">${isFav ? '⭐' : '☆'}</button>
        </div>
      </div>
      <p class="text-sm mt-1" style="color:var(--ink-light);margin-bottom:0;">${e.definition_pt || '<em>—</em>'}</p>
    </div>`;
  }

  function openDetail(id) {
    const e = allEntries.find(x => x.id === id);
    if (!e) return;
    const isFav = favorites.includes(e.id);
    const html = `
      <div class="modal-overlay" id="dict-modal-overlay">
        <div class="modal" style="max-width:520px;">
          <div class="modal-header">
            <div>
              <span class="latin-large">${e.headword}</span>
              ${e.gender ? `<span class="badge badge-stone" style="margin-left:8px;">${e.gender}</span>` : ''}
            </div>
            <button class="btn btn-ghost btn-icon" id="close-dict-modal">✕</button>
          </div>
          <div class="modal-body">
            ${e.forms ? `<p class="text-sm text-muted"><strong>Formas:</strong> ${e.forms}</p>` : ''}
            ${e.pos ? `<p class="text-sm"><span class="badge badge-crimson">${e.pos}</span></p>` : ''}
            <div style="background:var(--parchment);border-radius:var(--radius);padding:1rem;margin:1rem 0;">
              <p style="font-size:1rem;color:var(--ink);">${e.definition_pt || '—'}</p>
            </div>
            ${e.etymology ? `<p class="text-sm"><strong>Etimologia:</strong> ${e.etymology}</p>` : ''}
            <div class="flex gap-1 mt-2 flex-wrap">
              <button class="pron-btn classical" onclick="LM.speak('${e.headword}','la')">🔊 Clássico</button>
              <button class="pron-btn ecclesiastical" onclick="LM.speak('${e.headword}','it')">🔊 Eclesiástico</button>
            </div>
            <p class="text-xs text-muted mt-2">
              Fonte: Dicionário do Latim Essencial — Rezende & Bianchet (Autêntica, 2014)
            </p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost btn-sm" id="fav-detail-btn">${isFav ? '⭐ Nos favoritos' : '☆ Adicionar aos favoritos'}</button>
            <button class="btn btn-primary btn-sm" id="learn-detail-btn">
              ${LM.isWordLearned('dict_'+id) ? '✅ Aprendida' : '📖 Marcar como aprendida'}
            </button>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    document.getElementById('close-dict-modal').onclick = () => document.getElementById('dict-modal-overlay').remove();
    document.getElementById('dict-modal-overlay').addEventListener('click', ev => {
      if (ev.target === document.getElementById('dict-modal-overlay')) document.getElementById('dict-modal-overlay').remove();
    });
    document.getElementById('fav-detail-btn').onclick = function() {
      toggleFav(id);
      this.textContent = favorites.includes(id) ? '⭐ Nos favoritos' : '☆ Adicionar aos favoritos';
    };
    document.getElementById('learn-detail-btn').onclick = function() {
      LM.learnWord('dict_'+id);
      this.textContent = '✅ Aprendida';
    };
  }

  function toggleFav(id) {
    const idx = favorites.indexOf(id);
    if (idx === -1) favorites.push(id);
    else favorites.splice(idx, 1);
    localStorage.setItem('lm_dict_favs', JSON.stringify(favorites));
  }

  function addToHistory(q) {
    history = [q, ...history.filter(h => h !== q)].slice(0, 10);
    localStorage.setItem('lm_dict_hist', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    if (!histEl) return;
    if (!history.length) { histEl.innerHTML = '<p class="text-xs text-muted">Nenhuma busca ainda.</p>'; return; }
    histEl.innerHTML = history.map(h =>
      `<button class="btn btn-ghost btn-sm" onclick="document.getElementById('dict-search').value='${h}';doSearch()">${h}</button>`
    ).join('');
  }

  // Eventos
  searchInput?.addEventListener('input', () => { currentPage = 0; doSearch(); });
  filterLetter?.addEventListener('change', doSearch);
  filterPOS?.addEventListener('change', doSearch);
  filterFav?.addEventListener('change', doSearch);
  loadMoreBtn?.addEventListener('click', () => { currentPage++; renderResults(); });

  // Torna doSearch global para uso inline
  window.doSearch = doSearch;

  // Init
  renderHistory();
  doSearch();
})();
