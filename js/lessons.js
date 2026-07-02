/* lessons.js */
(async () => {
  let lessonsData, vocabData;
  try {
    [lessonsData, vocabData] = await Promise.all([
      LM.loadJSON('data/lessons.json'),
      LM.loadJSON('data/vocabulary.json')
    ]);
  } catch(e) { return; }

  const vocabMap = {};
  vocabData.words.forEach(w => vocabMap[w.id] = w);

  const levels = lessonsData.levels;
  const state  = LM.getState();

  // ─ Determina página atual por parâmetro ?level=N&lesson=X ─
  const params  = new URLSearchParams(location.search);
  const levelId = params.get('level');
  const lessonId= params.get('lesson');

  const container = document.getElementById('lessons-container');
  if (!container) return;

  if (!levelId) renderLevelList();
  else if (!lessonId) renderLevelDetail(levelId);
  else renderLesson(levelId, lessonId);

  /* ═══ LISTA DE NÍVEIS ═══ */
  function renderLevelList() {
    document.getElementById('breadcrumb')?.remove();
    container.innerHTML = `
      <div class="lesson-hero">
        <div class="lesson-hero-icon">📜</div>
        <div class="lesson-hero-title">Seu Caminho para o Latim</div>
        <div class="lesson-hero-sub">Complete os níveis em ordem para desbloquear o próximo</div>
      </div>
      <div id="level-list"></div>`;

    const listEl = document.getElementById('level-list');
    let unlockedNext = true;

    levels.forEach((lv, i) => {
      const done = state.levelsCompleted.includes(lv.number);
      const locked = !unlockedNext;
      const lessonsTotal = lv.lessons.length;
      const lessonsDone  = lv.lessons.filter(l => state.lessonsCompleted.includes(l.id)).length;
      const pct = Math.round((lessonsDone / lessonsTotal) * 100);

      if (done) unlockedNext = true;
      else if (!locked) unlockedNext = false;

      listEl.innerHTML += `
        <a href="lessons.html?level=${lv.id}" class="level-card ${done?'completed':''} ${locked?'locked':''}" style="margin-bottom:0.75rem;" ${locked?'onclick="return false"':''}>
          <div class="level-icon">${lv.icon}</div>
          <div class="level-info">
            <div class="level-title">Nível ${lv.number}: ${lv.title}</div>
            <div class="level-subtitle">${lv.subtitle}</div>
            <div class="level-progress-label">${lessonsDone}/${lessonsTotal} lições · ${lv.xp_reward} XP</div>
            <div class="xp-bar-wrap mt-1" style="height:6px;"><div class="xp-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <div style="font-size:1.5rem;">${locked ? '🔒' : done ? '✅' : '▶'}</div>
        </a>`;
    });
  }

  /* ═══ DETALHE DE NÍVEL ═══ */
  function renderLevelDetail(lvId) {
    const lv = levels.find(l => l.id === lvId);
    if (!lv) { container.innerHTML = '<p>Nível não encontrado.</p>'; return; }

    container.innerHTML = `
      <div class="lesson-hero">
        <div class="lesson-hero-icon">${lv.icon}</div>
        <div class="lesson-hero-title">Nível ${lv.number}: ${lv.title}</div>
        <div class="lesson-hero-sub">${lv.subtitle}</div>
      </div>
      <div id="lesson-list"></div>`;

    const listEl = document.getElementById('lesson-list');
    lv.lessons.forEach((les, i) => {
      const done = state.lessonsCompleted.includes(les.id);
      listEl.innerHTML += `
        <a href="lessons.html?level=${lvId}&lesson=${les.id}" class="level-card ${done?'completed':''}" style="margin-bottom:0.75rem;">
          <div class="level-icon">${done ? '✅' : i === 0 || state.lessonsCompleted.includes(lv.lessons[i-1]?.id) ? '📖' : '🔒'}</div>
          <div class="level-info">
            <div class="level-title">${les.title}</div>
            <div class="level-subtitle">${les.description || ''}</div>
          </div>
          <div>▶</div>
        </a>`;
    });
    listEl.innerHTML += `<a href="lessons.html" class="btn btn-ghost mt-2">← Todos os Níveis</a>`;
  }

  /* ═══ LIÇÃO INDIVIDUAL ═══ */
  function renderLesson(lvId, lesId) {
    const lv  = levels.find(l => l.id === lvId);
    const les = lv?.lessons.find(l => l.id === lesId);
    if (!les) { container.innerHTML = '<p>Lição não encontrada.</p>'; return; }

    let html = `
      <div class="flex items-center gap-2 mb-3" style="flex-wrap:wrap;">
        <a href="lessons.html" class="btn btn-ghost btn-sm">← Níveis</a>
        <span class="text-muted">/</span>
        <a href="lessons.html?level=${lvId}" class="btn btn-ghost btn-sm">${lv.title}</a>
        <span class="text-muted">/</span>
        <span class="text-sm">${les.title}</span>
      </div>
      <div class="lesson-hero">
        <div class="lesson-hero-icon">${lv.icon}</div>
        <div class="lesson-hero-title">${les.title}</div>
        ${les.description ? `<div class="lesson-hero-sub">${les.description}</div>` : ''}
      </div>`;

    // ─ Alfabeto ─
    if (les.content_type === 'alphabet' && les.letters) {
      html += `<div class="alphabet-grid">`;
      les.letters.forEach(l => {
        html += `<div class="letter-tile" onclick="LM.speak('${l.letter}','la')" data-tip="${l.classical}">
          <div class="letter-tile-char">${l.letter}</div>
          <div class="letter-tile-name">${l.name}</div>
          <div class="text-xs text-muted" style="margin-top:4px;">Cl: ${l.classical}</div>
        </div>`;
      });
      html += `</div>`;
      if (les.key_rules) {
        html += `<div class="card mt-3"><div class="card-header"><span class="card-icon">📌</span><span class="card-title">Regras Fundamentais</span></div>`;
        les.key_rules.forEach(r => html += `<p class="text-sm" style="margin-bottom:0.5rem;">• ${r}</p>`);
        html += `</div>`;
      }
      if (les.examples) {
        html += `<div class="card mt-3"><div class="card-header"><span class="card-icon">🔊</span><span class="card-title">Exemplos de Pronúncia</span></div>
          <div class="table-wrap"><table><thead><tr><th>Palavra</th><th>Clássico</th><th>Eclesiástico</th><th>Pt-BR</th><th></th></tr></thead><tbody>`;
        les.examples.forEach(ex => {
          html += `<tr>
            <td><strong class="latin-text">${ex.word}</strong></td>
            <td>${ex.classical}</td><td>${ex.ecclesiastical}</td><td>${ex.ptbr}</td>
            <td><button class="pron-btn classical" onclick="LM.speak('${ex.word}','la')">🔊</button></td>
          </tr>`;
        });
        html += `</tbody></table></div></div>`;
      }
    }

    // ─ Palavras ─
    else if (les.word_ids) {
      const words = les.word_ids.map(id => vocabMap[id]).filter(Boolean);
      html += `<div class="grid-2">`;
      words.forEach(w => {
        const learned = LM.isWordLearned(w.id);
        html += `<div class="word-card ${learned?'learned':''}" onclick="openWordModal('${w.id}')">
          <div class="word-card-latin">${w.latin}</div>
          <div class="word-card-forms">${w.forms || ''}</div>
          <div class="word-card-meaning">${w.meaning_pt}</div>
          <div class="word-card-pron">
            <button class="pron-btn classical" onclick="event.stopPropagation();LM.speak('${w.latin}','la')">🔊 Cl.</button>
            <button class="pron-btn ptbr" onclick="event.stopPropagation();LM.speak('${w.pronunciation_ptbr||w.latin}','pt-BR')">🔊 Pt</button>
          </div>
          ${learned ? '<div class="badge badge-gold">✓ Aprendida</div>' : '<div class="badge badge-stone">Clique para aprender</div>'}
        </div>`;
      });
      html += `</div>`;
      if (les.grammar_note) html += `<div class="card mt-3" style="border-left:4px solid var(--gold);"><p class="text-sm"><strong>📝 Nota gramatical:</strong> ${les.grammar_note}</p></div>`;
      if (les.culture_note) html += `<div class="card mt-3" style="border-left:4px solid var(--olive);"><p class="text-sm"><strong>🏛️ Cultura:</strong> ${les.culture_note}</p></div>`;
    }

    // ─ Frases / análise ─
    else if (les.examples) {
      html += `<div class="grid-2">`;
      les.examples.forEach(ex => {
        const an = ex.analysis || {};
        html += `<div class="card">
          <div class="sentence-analyzer">
            <p class="text-center" style="font-size:0.75rem;color:var(--stone);margin-bottom:0.75rem;">LATIM</p>
            <p class="latin-text text-center" style="font-size:1.2rem;">${ex.latin}</p>
          </div>
          <p class="text-center mt-2" style="font-weight:600;">${ex.pt}</p>
          ${Object.keys(an).length ? `<div class="mt-2">
            ${an.subject ? `<div class="text-xs"><span class="badge badge-crimson">Sujeito</span> ${an.subject}</div>` : ''}
            ${an.object  ? `<div class="text-xs mt-1"><span class="badge badge-stone" style="background:rgba(52,152,219,0.1);border-color:#3498db;color:#2980b9;">Objeto</span> ${an.object}</div>` : ''}
            ${an.verb    ? `<div class="text-xs mt-1"><span class="badge badge-olive">Verbo</span> ${an.verb}</div>` : ''}
          </div>` : ''}
          <button class="btn btn-ghost btn-sm mt-2" onclick="LM.speak('${ex.latin}','la')">🔊 Ouvir</button>
        </div>`;
      });
      html += `</div>`;
      if (les.grammar_note) html += `<div class="card mt-3" style="border-left:4px solid var(--gold);"><p class="text-sm"><strong>📝 Gramática:</strong> ${les.grammar_note}</p></div>`;
    }

    // ─ Números / calendário ─
    else if (les.roman_numerals) {
      html += `<div class="grid-4">`;
      les.roman_numerals.forEach(n => {
        html += `<div class="card text-center" onclick="LM.speak('${n.word}','la')" style="cursor:pointer;">
          <div class="roman-numeral-display">${n.roman}</div>
          <div style="font-size:0.9rem;color:var(--stone);">${n.arabic}</div>
          <div class="latin-text">${n.word}</div>
        </div>`;
      });
      html += `</div>`;
      if (les.roman_numeral_rules) {
        html += `<div class="card mt-3"><div class="card-header"><span class="card-icon">📌</span><span class="card-title">Regras dos Algarismos Romanos</span></div>`;
        les.roman_numeral_rules.forEach(r => html += `<p class="text-sm" style="margin-bottom:0.5rem;">• ${r}</p>`);
        html += `<div class="mt-3"><h3 class="font-latin mb-2" style="color:var(--crimson);">Conversor</h3>
          <div class="flex gap-2 items-center flex-wrap">
            <input type="number" id="conv-input" placeholder="Digite um número (1-3999)" style="max-width:220px;" min="1" max="3999">
            <button class="btn btn-primary" onclick="convertRoman()">Converter</button>
          </div>
          <div id="conv-result" class="roman-numeral-display mt-2" style="font-size:2rem;"></div>
        </div></div>`;
      }
    }

    // ─ Calendário ─
    else if (les.content_type === 'calendar') {
      html += `<div class="grid-2">`;
      les.months?.forEach(m => {
        html += `<div class="card">
          <div class="card-header"><span class="card-icon">📅</span><span class="card-title font-latin">${m.latin}</span></div>
          <p><strong>${m.pt}</strong></p>
          <p class="text-sm text-muted">${m.origin}</p>
        </div>`;
      });
      html += `</div>`;
    }

    // ─ Conjugação ─
    else if (les.conjugation) {
      const conj = les.conjugation;
      html += `<div class="card mb-3" style="text-align:center;">
        <p class="text-muted text-sm">Infinitivo</p>
        <p class="latin-large">${conj.infinitive}</p>
        <p class="text-sm">Radical: <strong>${conj.stem}</strong></p>
      </div>`;
      if (conj.present) {
        html += `<div class="table-wrap"><table class="conj-table"><thead><tr><th>Pessoa</th><th>Singular</th><th>Tradução</th><th>Plural</th><th>Tradução</th></tr></thead><tbody>`;
        const sg = conj.present.singular || [];
        const pl = conj.present.plural   || [];
        for (let i = 0; i < Math.max(sg.length, pl.length); i++) {
          const s = sg[i] || {}, p = pl[i] || {};
          html += `<tr class="${i===0?'p1':''}">
            <td>${s.person || p.person || (i+1)+'ª'}</td>
            <td class="latin-text">${s.latin||''}</td><td>${s.pt||''}</td>
            <td class="latin-text">${p.latin||''}</td><td>${p.pt||''}</td>
          </tr>`;
        }
        html += `</tbody></table></div>`;
      }
      if (les.intro) html += `<div class="card mt-3" style="border-left:4px solid var(--gold);"><p class="text-sm">${les.intro}</p></div>`;
    }

    // ─ Casos ─
    else if (les.cases) {
      html += `<div class="grid-2">`;
      const caseClass = {Nominativo:'case-nom',Vocativo:'case-voc',Acusativo:'case-acc',Genitivo:'case-gen',Dativo:'case-dat',Ablativo:'case-abl'};
      les.cases.forEach(c => {
        html += `<div class="case-card ${caseClass[c.name]||''}">
          <h3 class="font-latin" style="margin-bottom:0.5rem;">${c.name}</h3>
          <p class="text-sm text-muted">${c.function}</p>
          <p class="text-sm"><strong>Pergunta:</strong> ${c.question}</p>
          <div class="sentence-analyzer mt-2">
            <p class="latin-text">${c.example_la}</p>
            <p class="text-sm">${c.example_pt}</p>
          </div>
          <p class="text-xs text-muted mt-2">💡 ${c.tip}</p>
        </div>`;
      });
      html += `</div>`;
    }

    // ─ Declinação ─
    else if (les.table) {
      html += `<div class="card mb-3" style="text-align:center;">
        <p class="text-muted text-sm">Palavra modelo</p>
        <p class="latin-large">${les.paradigm_word}</p>
        ${les.gender_rule ? `<p class="text-sm">${les.gender_rule}</p>` : ''}
        ${les.marker ? `<span class="badge badge-crimson">Genitivo singular ${les.marker}</span>` : ''}
      </div>
      <div class="table-wrap"><table><thead><tr>${les.table.columns.map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${les.table.rows.map(r=>`<tr>${r.map((c,i)=>i===1||i===2?`<td class="latin-text">${c}</td>`:`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      if (les.memory_trick) html += `<div class="card mt-3" style="border-left:4px solid var(--gold);"><p class="text-sm"><strong>🧠 Macete:</strong> ${les.memory_trick}</p></div>`;
    }

    // ─ Perguntas / diálogos ─
    else if (les.questions) {
      html += `<div class="grid-4">`;
      les.questions.forEach(q => {
        html += `<div class="card text-center" onclick="LM.speak('${q.latin}','la')" style="cursor:pointer;">
          <div class="latin-text" style="font-size:1.1rem;">${q.latin}</div>
          <div class="text-sm text-muted mt-1">${q.pt}</div>
        </div>`;
      });
      html += `</div>`;
      if (les.example_dialogues) {
        html += `<h3 class="font-latin mt-3 mb-2" style="color:var(--crimson);">Diálogos</h3>`;
        les.example_dialogues.forEach(d => {
          html += `<div class="card mb-2">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
              <div>
                <p class="latin-text">${d.q_la}</p>
                <p class="text-sm text-muted">${d.q_pt}</p>
              </div>
              <div style="border-left:2px solid var(--parchment-dark);padding-left:1rem;">
                <p class="latin-text">${d.a_la}</p>
                <p class="text-sm text-muted">${d.a_pt}</p>
              </div>
            </div>
          </div>`;
        });
      }
    }

    // ─ Frases (level 2 lesson 1) ─
    else if (les.phrases) {
      html += `<div class="grid-2">`;
      les.phrases.forEach(ph => {
        html += `<div class="card" onclick="LM.speak('${ph.latin}','la')" style="cursor:pointer;">
          <p class="latin-text" style="font-size:1.1rem;">${ph.latin}</p>
          <p style="font-weight:600;">${ph.pt}</p>
          ${ph.note ? `<p class="text-xs text-muted">${ph.note}</p>` : ''}
          <button class="pron-btn classical mt-2" onclick="event.stopPropagation();LM.speak('${ph.latin}','la')">🔊</button>
        </div>`;
      });
      html += `</div>`;
      if (les.mini_dialogue) {
        html += `<h3 class="font-latin mt-3 mb-2">Mini Diálogo</h3><div class="card">`;
        les.mini_dialogue.forEach((d,i) => {
          html += `<div style="display:flex;gap:0.75rem;align-items:flex-start;margin-bottom:0.75rem;${i%2?'flex-direction:row-reverse':''}" onclick="LM.speak('${d.latin}','la')">
            <div style="width:32px;height:32px;border-radius:50%;background:${i%2?'var(--olive)':'var(--crimson)'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:0.8rem;flex-shrink:0;">${i%2?'B':'A'}</div>
            <div style="background:var(--parchment);border-radius:var(--radius);padding:0.6rem 0.9rem;">
              <p class="latin-text" style="font-size:1rem;">${d.latin}</p>
              <p class="text-sm text-muted">${d.pt}</p>
            </div>
          </div>`;
        });
        html += `</div>`;
      }
    }

    // Botão concluir
    const nextLesson = (() => {
      if (!lv) return null;
      const idx = lv.lessons.findIndex(l => l.id === lesId);
      return lv.lessons[idx + 1] || null;
    })();

    html += `<div class="flex gap-2 mt-3 flex-wrap" style="justify-content:space-between;">
      <a href="lessons.html?level=${lvId}" class="btn btn-ghost">← Voltar</a>
      <button class="btn btn-primary" id="complete-btn">
        ${LM.isLessonDone(lesId) ? '✅ Lição concluída' : '✓ Marcar como concluída'}
      </button>
      ${nextLesson ? `<a href="lessons.html?level=${lvId}&lesson=${nextLesson.id}" class="btn btn-gold">Próxima lição →</a>` : ''}
    </div>`;

    container.innerHTML = html;

    // Conversor de romanos
    window.convertRoman = () => {
      const n = parseInt(document.getElementById('conv-input').value);
      const el = document.getElementById('conv-result');
      if (!el) return;
      if (isNaN(n) || n < 1 || n > 3999) { el.textContent = 'Número inválido (1–3999)'; return; }
      el.textContent = toRoman(n);
    };

    // Modal de palavra
    window.openWordModal = id => {
      const w = vocabMap[id];
      if (!w) return;
      const html = `<div class="modal-overlay" id="word-modal">
        <div class="modal">
          <div class="modal-header">
            <span class="latin-large">${w.latin}</span>
            <button class="btn btn-ghost btn-icon" onclick="document.getElementById('word-modal').remove()">✕</button>
          </div>
          <div class="modal-body">
            <p class="text-muted text-sm">${w.forms || ''}</p>
            <p style="font-size:1.1rem;font-weight:600;margin:0.5rem 0;">${w.meaning_pt}</p>
            <div class="flex gap-1 flex-wrap mb-2">
              <button class="pron-btn classical" onclick="LM.speak('${w.latin}','la')">🔊 Clássico: ${w.pronunciation_classical}</button>
              <button class="pron-btn ptbr" onclick="LM.speak('${w.pronunciation_ptbr||w.latin}','pt-BR')">🔊 Pt-BR: ${w.pronunciation_ptbr}</button>
            </div>
            ${w.ipa_classical ? `<p class="text-xs text-muted">IPA clássico: [${w.ipa_classical}]</p>` : ''}
            ${w.etymology ? `<div class="card mt-2" style="padding:0.75rem;"><p class="text-sm"><strong>📖 Etimologia:</strong> ${w.etymology}</p></div>` : ''}
            ${w.derivatives_pt?.length ? `<div class="word-card-deriv mt-2">${w.derivatives_pt.map(d=>`<span class="deriv-tag">${d}</span>`).join('')}</div>` : ''}
            ${w.example_la ? `<div class="card mt-2" style="padding:0.75rem;background:var(--parchment);">
              <p class="latin-text">${w.example_la}</p>
              <p class="text-sm">${w.example_pt}</p>
              <button class="pron-btn classical" onclick="LM.speak('${w.example_la}','la')">🔊</button>
            </div>` : ''}
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" onclick="LM.learnWord('${w.id}');document.getElementById('word-modal').remove();location.reload();">
              📖 Marcar como aprendida (+5 XP)
            </button>
          </div>
        </div>
      </div>`;
      document.body.insertAdjacentHTML('beforeend', html);
      document.getElementById('word-modal').addEventListener('click', ev => {
        if (ev.target === document.getElementById('word-modal')) document.getElementById('word-modal').remove();
      });
    };

    // Botão concluir
    document.getElementById('complete-btn')?.addEventListener('click', () => {
      LM.completeLesson(lesId, lv?.number, 20);
      const btn = document.getElementById('complete-btn');
      if (btn) btn.textContent = '✅ Lição concluída';
      LM.toast('✅ Lição marcada como concluída!', 'success');
    });
  }

  function toRoman(n) {
    const vals = [1000,900,500,400,100,90,50,40,10,9,5,4,1];
    const syms = ['M','CM','D','CD','C','XC','L','XL','X','IX','V','IV','I'];
    let result = '';
    vals.forEach((v,i) => { while(n >= v) { result += syms[i]; n -= v; } });
    return result;
  }
})();
