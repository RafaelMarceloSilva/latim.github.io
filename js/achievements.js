/* achievements.js */
(async () => {
  let data;
  try { data = await LM.loadJSON('data/achievements.json'); } catch(e) { return; }
  const state = LM.getState();
  const container = document.getElementById('ach-container');
  if (!container) return;

  const unlocked = state.achievements;
  const total    = data.achievements.length;
  const done     = unlocked.length;

  document.getElementById('ach-count') && (document.getElementById('ach-count').textContent = `${done} / ${total}`);

  const groups = {};
  data.achievements.forEach(a => {
    const cat = a.condition.type.replace(/_/g,' ');
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(a);
  });

  let html = `
    <div class="grid-3 mb-3">
      <div class="stat-card"><div class="stat-card-val">${done}</div><div class="stat-card-lbl">Desbloqueadas</div></div>
      <div class="stat-card"><div class="stat-card-val">${total-done}</div><div class="stat-card-lbl">Restantes</div></div>
      <div class="stat-card"><div class="stat-card-val">${Math.round(done/total*100)}%</div><div class="stat-card-lbl">Completo</div></div>
    </div>
    <div class="xp-bar-wrap mb-4"><div class="xp-bar-fill" style="width:${done/total*100}%"></div></div>`;

  // Título atual
  html += `<div class="card mb-3" style="text-align:center;border:2px solid var(--gold);">
    <p class="text-muted text-sm">Seu título atual</p>
    <p class="font-latin" style="font-size:1.5rem;color:var(--gold);">⚜ ${LM.getTitle()} ⚜</p>
    <p class="text-sm text-muted">Nível ${state.level} · ${state.totalXp} XP total</p>
  </div>`;

  html += '<div class="grid-3">';
  data.achievements.forEach(a => {
    const got = unlocked.includes(a.id);
    html += `<div class="card ${got?'':''}‌" style="text-align:center;opacity:${got?1:0.45};${got?'border-color:var(--gold);':''}" data-tip="${got?'Desbloqueada!':'Ainda bloqueada'}">
      <div style="font-size:2.5rem;margin-bottom:0.5rem;">${a.icon}</div>
      <div class="font-latin" style="color:${got?'var(--gold)':'var(--stone)'};font-size:0.95rem;">${a.title}</div>
      <div style="font-size:0.78rem;font-weight:600;margin-bottom:0.25rem;">${a.subtitle}</div>
      <p class="text-xs text-muted">${a.desc}</p>
      ${a.xp>0?`<span class="badge badge-gold mt-1">+${a.xp} XP</span>`:''}
      ${got?'<div class="badge badge-olive mt-1">✅ Obtida</div>':''}
    </div>`;
  });
  html += '</div>';
  container.innerHTML = html;
})();
