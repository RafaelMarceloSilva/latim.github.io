/* progress.js — gráficos e widgets de progresso reutilizáveis */

function renderXPBar(containerId, pct, label) {
  const c = document.getElementById(containerId);
  if (!c) return;
  c.innerHTML = `
    <div class="flex justify-between text-xs text-muted mb-1">
      <span>${label || 'XP'}</span>
      <span>${Math.round(pct)}%</span>
    </div>
    <div class="xp-bar-wrap"><div class="xp-bar-fill" style="width:${Math.min(pct,100)}%"></div></div>`;
}

function renderCalendar(containerId, datesStudied) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const set = new Set((datesStudied || []).map(d => new Date(d).toDateString()));

  let html = `<h3 class="font-latin text-crimson mb-2" style="text-align:center;">${monthName}</h3>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;">`;
  ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].forEach(d =>
    html += `<div style="font-size:0.65rem;color:var(--stone);padding:2px;">${d}</div>`);
  for (let i = 0; i < firstDay; i++) html += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const studied = set.has(date.toDateString());
    const isToday = d === now.getDate();
    const style = studied
      ? 'background:var(--gold);color:var(--ink);border-radius:50%;font-weight:700;'
      : isToday
        ? 'background:var(--crimson);color:#fff;border-radius:50%;'
        : 'color:var(--stone);';
    html += `<div style="font-size:0.78rem;padding:5px 2px;${style}">${d}</div>`;
  }
  html += '</div>';
  c.innerHTML = html;
}

function renderMiniChart(canvasId, labels, values, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const max = Math.max(...values, 1);
  const pad = 28;
  ctx.clearRect(0, 0, W, H);

  // Grade
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75, 1].forEach(f => {
    const y = H - pad - (H - pad*2) * f;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
  });

  if (!values.length) return;
  const step = (W - pad*2) / Math.max(values.length - 1, 1);

  // Área
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = pad + i * step;
    const y = H - pad - ((v / max) * (H - pad*2));
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, (color || '#C9A84C') + '55');
  grad.addColorStop(1, (color || '#C9A84C') + '05');
  ctx.lineTo(pad + (values.length-1)*step, H - pad);
  ctx.lineTo(pad, H - pad);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Linha
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = pad + i * step;
    const y = H - pad - ((v / max) * (H - pad*2));
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.strokeStyle = color || '#C9A84C';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Pontos
  values.forEach((v, i) => {
    const x = pad + i * step;
    const y = H - pad - ((v / max) * (H - pad*2));
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI*2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = color || '#C9A84C';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Labels
  ctx.fillStyle = 'var(--stone, #9E9689)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  labels.forEach((l, i) => {
    const x = pad + i * step;
    ctx.fillText(l, x, H - 6);
  });
}
