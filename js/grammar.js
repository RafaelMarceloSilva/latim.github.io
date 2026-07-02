/* grammar.js */
(async () => {
  let data;
  try { data = await LM.loadJSON('data/grammar.json'); } catch(e) { return; }

  const tabBtns = document.querySelectorAll('[data-tab]');
  const panels  = document.querySelectorAll('[data-panel]');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      document.querySelector(`[data-panel="${btn.dataset.tab}"]`)?.classList.remove('hidden');
    });
  });

  /* ─ CASOS ─ */
  const casesEl = document.getElementById('cases-content');
  if (casesEl) {
    const map = {
      nominativo:'case-nom',vocativo:'case-voc',acusativo:'case-acc',
      genitivo:'case-gen',dativo:'case-dat',ablativo:'case-abl'
    };
    let html = '<div class="grid-2">';
    Object.entries(data.cases).forEach(([key, c]) => {
      html += `<div class="case-card ${map[key]||''}" style="border-radius:var(--radius);">
        <h3 class="font-latin" style="margin-bottom:0.25rem;">${key.charAt(0).toUpperCase()+key.slice(1)}</h3>
        <p class="text-xs text-muted" style="margin-bottom:0.5rem;">${c.latin}</p>
        <p class="text-sm"><strong>Função:</strong> ${c.function}</p>
        <p class="text-sm"><strong>Pergunta:</strong> ${c.question}</p>
        ${c.preposition ? `<p class="text-sm"><strong>Preposições comuns:</strong> ${c.preposition}</p>` : ''}
        <div class="sentence-analyzer mt-2">
          <p class="latin-text">${Object.values(data.conjugations.sum.present.sg)[['nominativo','vocativo','acusativo','genitivo','dativo','ablativo'].indexOf(key)]||''}</p>
        </div>
      </div>`;
    });
    html += '</div>';
    casesEl.innerHTML = html;
  }

  /* ─ DECLINAÇÕES ─ */
  const declEl = document.getElementById('decl-content');
  if (declEl) {
    const cases = ['Nominativo','Vocativo','Acusativo','Genitivo','Dativo','Ablativo'];
    const colors = ['#e74c3c','#9b59b6','#3498db','#27ae60','#f39c12','#1abc9c'];
    let html = '';
    let selected = '1';

    function buildDeclTable(key) {
      const d = data.declensions[key];
      if (!d) return '';
      const sg = d.sg, pl = d.pl;
      return `<div class="card">
        <div class="card-header">
          <span class="card-icon">📋</span>
          <span class="card-title">${d.name}</span>
        </div>
        <p class="text-sm text-muted mb-1">Modelo: <strong class="latin-text">${d.paradigm}</strong> &nbsp;·&nbsp; Gênero: ${d.gender}</p>
        <p class="text-sm text-muted mb-2">Genitivo singular: <strong>${d.gen_sg}</strong></p>
        <div class="table-wrap"><table>
          <thead><tr><th>Caso</th><th>Singular</th><th>Plural</th></tr></thead>
          <tbody>${cases.map((c,i) => {
            const ckey = c.toLowerCase().replace('ú','u').replace('á','a').replace('ó','o').replace('é','e');
            const vsg = sg[ckey] || sg[Object.keys(sg)[i]] || '—';
            const vpl = pl[ckey] || pl[Object.keys(pl)[i]] || '—';
            return `<tr>
              <td style="border-left:4px solid ${colors[i]};padding-left:0.7rem;">${c}</td>
              <td class="latin-text">${vsg}</td>
              <td class="latin-text">${vpl}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>`;
    }

    function renderDecl() {
      declEl.innerHTML = `
        <div class="flex gap-2 mb-3 flex-wrap">
          ${Object.keys(data.declensions).map(k =>
            `<button class="btn btn-sm ${k===selected?'btn-primary':'btn-outline'}" onclick="selectDecl('${k}')">${data.declensions[k].name.replace('Declinação ','').replace(' Declinação','')}</button>`
          ).join('')}
        </div>
        ${buildDeclTable(selected)}`;
    }
    window.selectDecl = k => { selected = k; renderDecl(); };
    renderDecl();
  }

  /* ─ CONJUGAÇÕES ─ */
  const conjEl = document.getElementById('conj-content');
  if (conjEl) {
    const tenses = ['present','imperfect','future','perfect'];
    const tenseLabels = {present:'Presente',imperfect:'Imperfeito',future:'Futuro',perfect:'Perfeito'};
    const persons = ['1ª Sg.','2ª Sg.','3ª Sg.','1ª Pl.','2ª Pl.','3ª Pl.'];
    let selConj = 'sum', selTense = 'present';

    function buildConjTable(key, tense) {
      const c = data.conjugations[key];
      if (!c) return '';
      const t = c[tense];
      if (!t) return '<p class="text-muted">Tempo verbal não disponível.</p>';
      const sg = t.sg || {}, pl = t.pl || {};
      const rows = [
        [sg.p1, pl.p1], [sg.p2, pl.p2], [sg.p3, pl.p3]
      ];
      const stem = c.stem || '';
      return `<div class="card">
        <div class="card-header">
          <span class="card-icon">⚡</span>
          <span class="card-title">${c.name}</span>
        </div>
        ${c.example ? `<p class="text-sm text-muted mb-2">Exemplo: <strong class="latin-text">${c.example}</strong>${stem?' · Radical: <strong>'+stem+'</strong>':''}</p>` : ''}
        <div class="table-wrap"><table class="conj-table">
          <thead><tr><th>Pessoa</th><th>Singular</th><th>Plural</th></tr></thead>
          <tbody>${rows.map((r,i) => `<tr class="${i===0?'p1':''}">
            <td>${['1ª','2ª','3ª'][i]}</td>
            <td class="latin-text" style="font-size:1rem;">${r[0]||'—'}</td>
            <td class="latin-text" style="font-size:1rem;">${r[1]||'—'}</td>
          </tr>`).join('')}</tbody>
        </table></div>
        <button class="pron-btn classical mt-2" onclick="LM.speak('${sg.p1||''}','la')">🔊 Ouvir 1ª pessoa</button>
      </div>`;
    }

    function renderConj() {
      conjEl.innerHTML = `
        <div class="flex gap-2 mb-2 flex-wrap">
          ${Object.keys(data.conjugations).map(k =>
            `<button class="btn btn-sm ${k===selConj?'btn-primary':'btn-outline'}" onclick="selConj='${k}';renderConj()">${data.conjugations[k].name.split(' ')[0]}</button>`
          ).join('')}
        </div>
        <div class="flex gap-2 mb-3 flex-wrap">
          ${tenses.map(t =>
            `<button class="btn btn-sm ${t===selTense?'btn-gold':'btn-ghost'}" onclick="selTense='${t}';renderConj()">${tenseLabels[t]}</button>`
          ).join('')}
        </div>
        ${buildConjTable(selConj, selTense)}`;
      window.renderConj = renderConj;
    }
    window.selConj = selConj; window.selTense = selTense;
    renderConj();
  }

  /* ─ TRAINER INTERATIVO ─ */
  const trainerEl = document.getElementById('trainer-content');
  if (trainerEl) {
    let q = null, answer = '';
    const CONJ_KEYS = Object.keys(data.conjugations);
    const TENSES    = ['present','imperfect','future','perfect'];
    const PERSONS   = ['p1','p2','p3'];

    function generateQ() {
      const ck = CONJ_KEYS[Math.floor(Math.random()*CONJ_KEYS.length)];
      const tk = TENSES[Math.floor(Math.random()*TENSES.length)];
      const num = Math.random() > 0.5 ? 'sg' : 'pl';
      const pk  = PERSONS[Math.floor(Math.random()*PERSONS.length)];
      const c   = data.conjugations[ck];
      const t   = c?.[tk];
      const ans = t?.[num]?.[pk];
      if (!ans || !c) { generateQ(); return; }
      const person_label = {p1:'1ª',p2:'2ª',p3:'3ª'}[pk];
      const num_label    = num === 'sg' ? 'singular' : 'plural';
      const tense_label  = {present:'presente',imperfect:'imperfeito',future:'futuro',perfect:'perfeito'}[tk];
      q = { ck, tk, num, pk, ans, label: `${person_label} pessoa do ${num_label} do ${tense_label} de "${c.infinitive||c.name}"` };
      answer = ans;
    }

    function renderTrainer() {
      generateQ();
      trainerEl.innerHTML = `
        <div class="card" style="text-align:center;max-width:480px;margin:0 auto;">
          <p class="text-muted text-sm mb-3">Como se conjuga:</p>
          <p class="font-latin" style="font-size:1.1rem;color:var(--crimson);">${q.label}?</p>
          <input id="trainer-input" type="text" class="mt-3" placeholder="Digite a forma verbal..." style="text-align:center;font-family:var(--font-latin);font-size:1.1rem;">
          <div class="flex gap-2 mt-3" style="justify-content:center;">
            <button class="btn btn-primary" onclick="checkTrainer()">Verificar</button>
            <button class="btn btn-ghost" onclick="renderTrainer()">Pular →</button>
          </div>
          <div id="trainer-feedback" class="hidden mt-3"></div>
        </div>`;
      document.getElementById('trainer-input')?.focus();
      document.getElementById('trainer-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') checkTrainer(); });
    }

    window.checkTrainer = () => {
      const val = document.getElementById('trainer-input')?.value?.trim()?.toLowerCase();
      const correct = answer.toLowerCase().replace(/^-/,'');
      const isRight = val === correct || val === answer.toLowerCase();
      const fb = document.getElementById('trainer-feedback');
      if (fb) {
        fb.className = 'mt-3';
        fb.style.cssText = `background:${isRight?'rgba(74,124,63,0.1)':'rgba(155,35,53,0.1)'};border-left:4px solid ${isRight?'var(--success)':'var(--danger)'};border-radius:var(--radius);padding:0.75rem;`;
        fb.innerHTML = `<strong>${isRight?'✅ Correto!':'❌ Incorreto'}</strong> — Resposta: <span class="latin-text">${answer}</span>`;
      }
      if (isRight) LM.addXP(5, 'Conjugação correta!');
      setTimeout(renderTrainer, 2000);
    };

    renderTrainer();
  }
})();
