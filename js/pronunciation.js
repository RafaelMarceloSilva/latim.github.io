/* pronunciation.js */
(async () => {
  let vocab;
  try { vocab = await LM.loadJSON('data/vocabulary.json'); } catch(e) { return; }

  const searchEl = document.getElementById('pron-search');
  const modeEl   = document.getElementById('pron-mode');
  const resultEl = document.getElementById('pron-result');
  const labEl    = document.getElementById('pron-lab');

  // Lab interativo
  if (labEl) {
    const alphaEl = document.getElementById('alpha-select');
    const words   = vocab.words;

    window.playLetter = (letter) => {
      LM.speak(letter, 'la');
      document.getElementById('letter-display').textContent = letter;
    };

    document.querySelectorAll('.letter-tile').forEach(el => {
      el.addEventListener('click', () => {
        LM.speak(el.dataset.letter || el.querySelector('.letter-tile-char')?.textContent, 'la');
      });
    });
  }

  // Busca de pronúncia
  if (searchEl && resultEl) {
    const words = vocab.words;
    function doSearch() {
      const q    = searchEl.value.trim().toLowerCase();
      const mode = modeEl?.value || 'classical';
      if (!q) { resultEl.innerHTML = ''; return; }

      const found = words.filter(w =>
        w.latin.toLowerCase().includes(q) ||
        (w.meaning_pt||'').toLowerCase().includes(q)
      ).slice(0, 12);

      if (!found.length) {
        resultEl.innerHTML = '<p class="text-muted">Nenhuma palavra encontrada.</p>';
        return;
      }

      resultEl.innerHTML = found.map(w => {
        const pron = mode === 'classical' ? w.pronunciation_classical
          : mode === 'ecclesiastical' ? w.pronunciation_ecclesiastical
          : w.pronunciation_ptbr;
        const ipa = mode === 'classical' ? w.ipa_classical : w.ipa_ecclesiastical;
        return `<div class="card mb-2" style="display:flex;align-items:center;gap:1rem;">
          <div style="flex:1;">
            <span class="latin-text" style="font-size:1.2rem;">${w.latin}</span>
            <span class="text-muted" style="margin-left:8px;">${w.meaning_pt}</span>
            <div class="flex gap-2 mt-1 items-center flex-wrap">
              <span class="badge badge-stone">${pron}</span>
              ${ipa ? `<span class="text-xs text-muted">[${ipa}]</span>` : ''}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <button class="pron-btn classical" onclick="LM.speak('${w.latin}','la')">🔊 Cl.</button>
            <button class="pron-btn ptbr" onclick="LM.speak('${w.pronunciation_ptbr||w.latin}','pt-BR')">🔊 Pt</button>
          </div>
        </div>`;
      }).join('');
    }
    searchEl.addEventListener('input', doSearch);
    modeEl?.addEventListener('change', doSearch);
  }

  // Regras de pronúncia
  const rulesEl = document.getElementById('pron-rules');
  if (rulesEl) {
    const rules = [
      {letter:'C', classical:'Sempre /k/: CAELUM = /KAI-lum/', eccl:'Antes de e/i = /tʃ/ (tch): CAELUM = /TCHÉ-lum/', tip:'Pense em "Kaesar" não "César"'},
      {letter:'G', classical:'Sempre /g/: GLORIA = /GLÓ-ria/', eccl:'Antes de e/i = /dʒ/ (dj): GEMMA = /DJÉM-ma/', tip:'Nunca é /j/ no clássico'},
      {letter:'V', classical:'É /w/ consoante: VIA = /wía/', eccl:'É /v/: VIA = /vía/', tip:'No clássico, escreve-se U: VITA = UITA'},
      {letter:'AE', classical:'/ai/: CAESAR = /KÁI-sar/', eccl:'/ɛ/ (é): CAESAR = /TCHÉ-zar/', tip:'Ditongo que mudou muito!'},
      {letter:'TI', classical:'/ti/ puro: NATIO = /NÁ-tio/', eccl:'/tsi/ antes de vogal: NATIO = /NÁ-tsio/', tip:'Regra do eclesiástico: ti+vogal = /tsi/'},
      {letter:'H', classical:'Aspirado levemente: HOMO = /hó-mo/', eccl:'Mudo: HOMO = /ó-mo/', tip:'Como o "h" em "house" (inglês) vs. mudo'},
      {letter:'QU', classical:'Sempre /kw/: QUANDO = /KWÁN-do/', eccl:'/kw/: igual', tip:'O U sempre se pronuncia após Q'},
      {letter:'S', classical:'Sempre surdo /s/: ROSA = /RÓ-sa/', eccl:'Surdo /s/: igual', tip:'Nunca é /z/ como em português'},
    ];
    rulesEl.innerHTML = '<div class="grid-2">' + rules.map(r => `
      <div class="card">
        <div class="card-header">
          <span class="latin-large" style="font-size:1.6rem;">${r.letter}</span>
        </div>
        <p class="text-sm"><strong>🏛 Clássico:</strong> ${r.classical}</p>
        <p class="text-sm mt-1"><strong>⛪ Eclesiástico:</strong> ${r.eccl}</p>
        <p class="text-xs text-muted mt-2">💡 ${r.tip}</p>
      </div>`).join('') + '</div>';
  }
})();
