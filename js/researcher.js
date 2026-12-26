import { getProgress } from './points.js';

const PROGRESS_KEY = 'atlas-progress-v1';
const PROFILE_KEY = 'atlas-researcher-profile-v1';
const HISTORY_KEY = 'atlas-quiz-history-v1';

const readJSON = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) {
    console.warn('Не удалось сохранить данные исследователя:', error);
  }
};

const safeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

function createStat(label, value, note) {
  const card = document.createElement('article');
  card.className = 'research-stat';
  const strong = document.createElement('strong');
  strong.textContent = value;
  const title = document.createElement('span');
  title.textContent = label;
  const caption = document.createElement('small');
  caption.textContent = note;
  card.append(strong, title, caption);
  return card;
}

export function initResearcher() {
  const view = document.getElementById('view-researcher');
  if (!view) return;

  const profile = readJSON(PROFILE_KEY, { name: '' });
  const state = readJSON(PROGRESS_KEY, { visited: [], quizWins: 0, best: 0 });
  const history = readJSON(HISTORY_KEY, []);
  const nameInput = document.getElementById('researcher-name');
  const stats = document.getElementById('researcher-stats');
  const achievements = document.getElementById('researcher-achievements');
  const historyNode = document.getElementById('researcher-history');
  const levelNode = document.getElementById('researcher-level');
  const progressNode = document.getElementById('researcher-level-progress');
  const progressText = document.getElementById('researcher-level-caption');
  const exportButton = document.getElementById('researcher-export-pdf');

  if (nameInput) {
    nameInput.value = profile.name || '';
    nameInput.addEventListener('change', () => {
      profile.name = nameInput.value.trim().slice(0, 40);
      writeJSON(PROFILE_KEY, profile);
      render();
    });
  }

  function getCurrentState() {
    return getProgress();
  }

  function render() {
    const current = getCurrentState();
    const points = Number(current.points) || 0;
    const level = Math.floor(points / 100) + 1;
    const inLevel = points % 100;
    if (levelNode) levelNode.textContent = String(level);
    if (progressNode) progressNode.style.width = inLevel + '%';
    if (progressText) progressText.textContent = points + ' очков опыта · ' + inLevel + '/100 до следующего уровня';

    if (stats) {
      stats.replaceChildren(
        createStat('Растений изучено', current.visited.length, 'Из 15 точек маршрута'),
        createStat('Дней с викториной', current.quizWins, 'Первая попытка каждого дня'),
        createStat('Игровых дней', current.gamesPlayed || 0, 'Дни с завершённой игрой'),
        createStat('Лучший результат', current.best + '%', 'Личный рекорд'),
        createStat('Очки опыта', points, 'За исследование и знания')
      );
    }

    const badges = [
      ['🌱', 'Первый шаг', 'Открой первое растение', current.visited.length >= 1],
      ['🍃', 'Любознательный', 'Изучи 5 растений', current.visited.length >= 5],
      ['🌳', 'Ботаник', 'Изучи все 15 растений', current.visited.length >= 15],
      ['🧠', 'Эрудит', 'Заверши первую викторину', current.quizWins >= 1],
      ['🏅', 'Отличный результат', 'Набери не менее 80%', current.best >= 80],
      ['🧭', 'Следопыт', 'Изучи 10 растений', current.visited.length >= 10],
      ['🎮', 'Игрок-ботаник', 'Заверши первую игру', (current.gamesPlayed || 0) >= 1],
      ['🏆', 'Мастер игры', 'Набери 80% в игре', (current.gameBest || 0) >= 80]
    ];
    if (achievements) {
      achievements.replaceChildren(...badges.map(([icon, title, hint, unlocked]) => {
        const card = document.createElement('article');
        card.className = 'research-badge' + (unlocked ? ' is-unlocked' : '');
        const symbol = document.createElement('span');
        symbol.textContent = icon;
        const heading = document.createElement('b');
        heading.textContent = title;
        const description = document.createElement('small');
        description.textContent = unlocked ? 'Получено' : hint;
        card.append(symbol, heading, description);
        return card;
      }));
    }

    const pointLog = document.getElementById('researcher-point-log');
    if (pointLog) {
      const events = Object.values(current.pointEvents || {}).filter(item => item && item.label && Number(item.points) > 0).sort((a,b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0,8);
      pointLog.replaceChildren();
      if (!events.length) {
        const empty = document.createElement('p');
        empty.className = 'research-empty';
        empty.textContent = 'Пока нет начислений. Открой растения, выполни задание дня или сыграй в игру.';
        pointLog.append(empty);
      } else {
        events.forEach(item => {
          const row = document.createElement('div');
          row.className = 'research-point-row';
          const label = document.createElement('span');
          label.textContent = item.label;
          const amount = document.createElement('b');
          amount.textContent = '+' + (Number(item.points) || 0) + ' XP';
          row.append(label, amount);
          pointLog.append(row);
        });
      }
    }

    if (historyNode) {
      historyNode.replaceChildren();
      if (!history.length) {
        const empty = document.createElement('p');
        empty.className = 'research-empty';
        empty.textContent = 'Здесь появятся результаты завершённых викторин.';
        historyNode.append(empty);
      } else {
        history.slice(0, 8).forEach(item => {
          const row = document.createElement('div');
          row.className = 'research-history-row';
          const date = document.createElement('span');
          date.textContent = new Date(item.date).toLocaleString('ru-RU');
          const result = document.createElement('b');
          result.textContent = item.percent + '%';
          const details = document.createElement('small');
          details.textContent = item.score + ' из ' + item.total + ' ответов';
          row.append(date, details, result);
          historyNode.append(row);
        });
      }
    }
  }

  function exportReport() {
    const current = getCurrentState();
    const name = (profile.name || 'Исследователь').trim();
    const points = Number(current.points) || 0;
    const unlocked = [
      current.visited.length >= 1 && 'Первый шаг',
      current.visited.length >= 5 && 'Любознательный',
      current.visited.length >= 10 && 'Следопыт',
      current.visited.length >= 15 && 'Ботаник',
      current.quizWins >= 1 && 'Эрудит',
      current.best >= 80 && 'Отличный результат'
    ].filter(Boolean);
    const rows = history.slice(0, 20).map(item =>
      '<tr><td>' + safeText(new Date(item.date).toLocaleString('ru-RU')) +
      '</td><td>' + safeText(item.score + ' / ' + item.total) +
      '</td><td>' + safeText(item.percent + '%') + '</td></tr>'
    ).join('');
    const report = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Отчёт исследователя</title>
      <style>
      body{font:14px/1.6 Arial,sans-serif;color:#203329;margin:36px}
      h1,h2{font-family:Georgia,serif;color:#235d39}h1{font-size:28px}
      .meta{color:#647568}.metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:22px 0}
      .metric{padding:14px;border:1px solid #dce7dc;border-radius:12px}
      .metric b{display:block;font-size:24px;color:#235d39}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th,td{text-align:left;padding:9px;border-bottom:1px solid #dce7dc}
      @media print{body{margin:18mm}}
      </style></head><body>
      <h1>Атлас растений · Отчёт исследователя</h1>
      <p class="meta">${safeText(name)} · Сформировано: ${safeText(new Date().toLocaleString('ru-RU'))}</p>
      <div class="metrics">
        <div class="metric"><b>${current.visited.length} / 15</b>Изучено растений</div>
        <div class="metric"><b>${current.quizWins}</b>Завершено викторин</div>
        <div class="metric"><b>${current.best}%</b>Лучший результат викторины</div>
        <div class="metric"><b>${current.gameBest || 0}%</b>Лучший результат игры</div>
        <div class="metric"><b>${points}</b>Очков опыта · уровень ${Math.floor(points/100)+1}</div>
      </div>
      <h2>Полученные достижения</h2><p>${safeText(unlocked.join(' · ') || 'Пока нет полученных достижений')}</p>
      <h2>Очки опыта</h2><p>${safeText(points + ' XP · уровень ' + (Math.floor(points/100)+1))}</p>
      <h2>История викторин</h2>
      <table><thead><tr><th>Дата</th><th>Ответы</th><th>Результат</th></tr></thead><tbody>${rows || '<tr><td colspan="3">Попыток пока нет</td></tr>'}</tbody></table>
      <p class="meta">Атлас растений — интерактивный путеводитель по экологической тропе.</p>
      <script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250));</script>
      </body></html>`;
    const frame = document.createElement('iframe');
    frame.className = 'research-print-frame';
    frame.setAttribute('title', 'Предпросмотр отчёта для печати');
    document.body.append(frame);
    const doc = frame.contentDocument;
    doc.open(); doc.write(report); doc.close();
    frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
    setTimeout(() => { if (frame.isConnected) frame.remove(); }, 60000);
  }

  exportButton?.addEventListener('click', exportReport);

  document.getElementById('map-search-input')?.addEventListener('input', event => {
    document.dispatchEvent(new CustomEvent('atlas-map-filter', { detail: { query: event.target.value } }));
  });

  document.addEventListener('click', event => {
    if (event.target.closest('.plant-card')) setTimeout(render, 80);
  });
  const quizRoot = document.getElementById('quiz-container');
  if (quizRoot) {
    let lastResult = '';
    new MutationObserver(() => {
      const result = quizRoot.querySelector('.results');
      if (!result) { lastResult = ''; return; }
      const text = result.textContent || '';
      if (text === lastResult) return;
      lastResult = text;
      const match = text.match(/(\d+)\s+из\s+(\d+).*?(\d+)%/);
      if (!match) return;
      history.unshift({ date: new Date().toISOString(), score: Number(match[1]), total: Number(match[2]), percent: Number(match[3]) });
      history.splice(20);
      writeJSON(HISTORY_KEY, history);
      setTimeout(render, 0);
    }).observe(quizRoot, { childList: true, subtree: true });
  }
  window.addEventListener('storage', render);
  document.addEventListener('atlas-progress-updated', render);
  render();
}
