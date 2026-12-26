import { recordGameResult, getProgress } from './points.js';

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
const shuffle = list => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export async function initGame() {
  const root = document.getElementById('plant-game');
  if (!root) return;
  let plants = [];
  try {
    const response = await fetch('data/plants.json');
    if (!response.ok) throw new Error('Не удалось загрузить каталог растений.');
    plants = Object.values(await response.json()).filter(p => p && p.id && p.name && p.image);
  } catch (error) {
    root.textContent = error.message || 'Ошибка загрузки игры.';
    return;
  }
  if (plants.length < 4) {
    root.textContent = 'Для игры нужно не менее четырёх растений с фотографиями.';
    return;
  }

  let questions = [];
  let index = 0;
  let score = 0;
  let locked = false;
  const total = 10;

  function renderIntro() {
    const progress = getProgress();
    root.innerHTML = '<div class="game-intro"><span class="feature-kicker">МИНИ-ИГРА · 10 ВОПРОСОВ</span><h3>Угадай растение</h3><p>Рассмотри фотографию и выбери правильное название. За верные ответы начисляется опыт. Повторные попытки в тот же день дают очки только за улучшение результата.</p><div class="game-best">Лучший результат: <b>' + (progress.gameBest || 0) + '%</b></div><button type="button" class="game-primary" id="game-start">Начать игру</button></div>';
    root.querySelector('#game-start').addEventListener('click', start);
  }

  function start() {
    questions = shuffle(plants).slice(0, total);
    index = 0;
    score = 0;
    locked = false;
    renderQuestion();
  }

  function renderQuestion() {
    const plant = questions[index];
    const options = shuffle([plant, ...shuffle(plants.filter(p => p.id !== plant.id)).slice(0, 3)]);
    root.innerHTML = '<div class="game-progress-row"><span>ВОПРОС ' + (index + 1) + ' / ' + total + '</span><b>' + score + ' верно</b></div><div class="game-progress"><span style="width:' + (index / total * 100) + '%"></span></div><article class="game-question"><img src="' + escapeHTML(plant.image) + '" alt="Фотография растения ' + escapeHTML(plant.name) + '"><p>Как называется это растение?</p><small>Подсказка: ' + escapeHTML(plant.category || 'Растение') + '</small><div class="game-options">' + options.map(option => '<button type="button" data-id="' + escapeHTML(option.id) + '">' + escapeHTML(option.name) + '</button>').join('') + '</div><div class="game-feedback" aria-live="polite"></div></article>';
    root.querySelectorAll('.game-options button').forEach(button => button.addEventListener('click', () => answer(button, plant)));
  }

  function answer(button, plant) {
    if (locked) return;
    locked = true;
    const correct = button.dataset.id === plant.id;
    if (correct) score++;
    root.querySelectorAll('.game-options button').forEach(option => {
      option.disabled = true;
      if (option.dataset.id === plant.id) option.classList.add('is-correct');
      else if (option === button) option.classList.add('is-wrong');
    });
    root.querySelector('.game-feedback').textContent = correct ? 'Верно! Отличная работа.' : 'Правильный ответ: ' + plant.name;
    setTimeout(() => {
      index++;
      if (index < total) {
        locked = false;
        renderQuestion();
      } else finish();
    }, 850);
  }

  function finish() {
    const result = recordGameResult(score, total);
    const percent = Math.round(score / total * 100);
    const progress = getProgress();
    root.innerHTML = '<div class="game-finish"><span class="feature-kicker">ИГРА ЗАВЕРШЕНА</span><div class="game-score">' + score + '<small> / ' + total + '</small></div><h3>' + (percent >= 80 ? 'Прекрасный результат!' : percent >= 50 ? 'Хорошая работа!' : 'Продолжай изучать растения!') + '</h3><p>Точность: ' + percent + '%</p><p class="game-xp">+' + result.awarded + ' XP за эту попытку</p><p>Лучший результат: ' + progress.gameBest + '%</p><button type="button" class="game-primary" id="game-again">Играть ещё раз</button></div>';
    root.querySelector('#game-again').addEventListener('click', start);
  }

  renderIntro();
}
