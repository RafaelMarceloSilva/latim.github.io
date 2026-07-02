/* nav.js — injeta a navegação em todas as páginas */
(function(){
  const NAV_HTML = `
  <nav class="nav">
    <div class="nav-inner">
      <div class="nav-brand">⚔ Latin Master</div>
      <ul class="nav-links">
        <li><a href="dashboard.html"><span class="nav-icon">🏛️</span>Início</a></li>
        <li><a href="lessons.html"><span class="nav-icon">📖</span>Lições</a></li>
        <li><a href="dictionary.html"><span class="nav-icon">📚</span>Dicionário</a></li>
        <li><a href="grammar.html"><span class="nav-icon">⚖️</span>Gramática</a></li>
        <li><a href="exercises.html"><span class="nav-icon">📝</span>Exercícios</a></li>
        <li><a href="flashcards.html"><span class="nav-icon">🃏</span>Flashcards</a></li>
        <li><a href="stories.html"><span class="nav-icon">📜</span>Histórias</a></li>
        <li><a href="pronunciation.html"><span class="nav-icon">🔊</span>Pronúncia</a></li>
        <li><a href="achievements.html"><span class="nav-icon">🏅</span>Conquistas</a></li>
      </ul>
      <div class="nav-xp">
        <span id="nav-streak" class="nav-streak"></span>
        <div>
          <div class="nav-xp-label">XP</div>
          <div class="nav-xp-val" id="nav-xp-val">0 XP</div>
        </div>
        <button class="btn btn-ghost btn-icon" data-action="toggle-dark" title="Modo escuro">🌙</button>
      </div>
    </div>
  </nav>`;
  const placeholder = document.getElementById('nav-placeholder');
  if (placeholder) placeholder.outerHTML = NAV_HTML;
  else document.body.insertAdjacentHTML('afterbegin', NAV_HTML);
})();
