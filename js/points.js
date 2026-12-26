const KEY = 'atlas-progress-v1';
const HISTORY_KEY = 'atlas-quiz-history-v1';
const read = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value ?? fallback; }
  catch { return fallback; }
};
const save = state => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { console.warn('Не удалось сохранить очки:', error); }
};
export const localDay = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
};
function getState() {
  const state = read(KEY, {});
  state.visited = Array.isArray(state.visited) ? state.visited : [];
  state.quizWins = Number(state.quizWins) || 0;
  state.best = Number(state.best) || 0;
  if (!state.pointsInitialized) {
    state.points = state.visited.length * 10 + state.quizWins * 15 + Math.floor(state.best / 10);
    state.pointEvents = {};
    state.visited.forEach(id => { state.pointEvents['plant:' + id] = { points: 0, label: 'Растение изучено (ранее)', date: '' }; });
    const history = read(HISTORY_KEY, []);
    const quizDays = [...new Set((Array.isArray(history) ? history : []).map(item => String(item.date || '').slice(0, 10)).filter(Boolean))];
    state.quizDaily = {};
    quizDays.forEach(day => { state.quizDaily[day] = Math.max(0, ...history.filter(item => String(item.date || '').slice(0, 10) === day).map(item => Number(item.score) || 0)); state.pointEvents['quiz:' + day] = { points: 0, label: 'Викторина (ранее)', date: day }; });
    state.gamesPlayed = 0;
    state.gameBest = 0;
    state.gameDaily = {};
    state.dailyTasks = [];
    state.pointsInitialized = true;
    save(state);
  }
  state.pointEvents = state.pointEvents && typeof state.pointEvents === 'object' ? state.pointEvents : {};
  state.quizDaily = state.quizDaily && typeof state.quizDaily === 'object' ? state.quizDaily : {};
  state.gameDaily = state.gameDaily && typeof state.gameDaily === 'object' ? state.gameDaily : {};
  state.dailyTasks = Array.isArray(state.dailyTasks) ? state.dailyTasks : [];
  state.gamesPlayed = Number(state.gamesPlayed) || 0;
  state.gameBest = Number(state.gameBest) || 0;
  state.points = Number(state.points) || 0;
  return state;
}
function award(state, id, amount, label) {
  if (state.pointEvents[id]) return 0;
  const points = Math.max(0, Math.floor(amount));
  state.points += points;
  state.pointEvents[id] = { points, label, date: localDay() };
  const keys = Object.keys(state.pointEvents);
  if (keys.length > 120) keys.slice(0, keys.length - 120).forEach(key => delete state.pointEvents[key]);
  return points;
}
function commit(state, awarded) {
  save(state);
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('atlas-progress-updated', { detail: { points: state.points, awarded } }));
  return { points: state.points, awarded };
}
export function recordPlantVisit(id) {
  if (!id) return { points: getState().points, awarded: 0 };
  const state = getState();
  const isNew = !state.visited.includes(id);
  if (isNew) state.visited.push(id);
  const awarded = isNew ? award(state, 'plant:' + id, 10, 'Новое растение: ' + id) : 0;
  return commit(state, awarded);
}
export function recordDailyTask(day, plantId) {
  const state = getState();
  if (!day || state.dailyTasks.includes(day)) return { points: state.points, awarded: 0 };
  state.dailyTasks.push(day);
  const awarded = award(state, 'daily:' + day, 20, 'Задание дня выполнено');
  return commit(state, awarded);
}
export function recordQuizResult(score, total) {
  const state = getState();
  const day = localDay();
  const correct = Math.max(0, Math.min(Number(total) || 0, Number(score) || 0));
  const previous = Number(state.quizDaily[day]);
  let awarded = 0;
  if (!Number.isFinite(previous)) {
    state.quizDaily[day] = correct;
    state.quizWins += 1;
    awarded += award(state, 'quiz:' + day, 5 + correct * 2, 'Викторина: первая попытка за день');
  } else if (correct > previous) {
    state.quizDaily[day] = correct;
    awarded += award(state, 'quiz-improve:' + day + ':' + correct, (correct - previous) * 2, 'Улучшен результат викторины');
  }
  const percent = total ? Math.round(correct / total * 100) : 0;
  state.best = Math.max(state.best, percent);
  return commit(state, awarded);
}
export function recordGameResult(score, total) {
  const state = getState();
  const day = localDay();
  const correct = Math.max(0, Math.min(Number(total) || 0, Number(score) || 0));
  const previous = Number(state.gameDaily[day]);
  let awarded = 0;
  if (!Number.isFinite(previous)) {
    state.gameDaily[day] = correct;
    state.gamesPlayed += 1;
    awarded += award(state, 'game:' + day, 5 + correct * 2, 'Игра: первая партия за день');
  } else if (correct > previous) {
    state.gameDaily[day] = correct;
    awarded += award(state, 'game-improve:' + day + ':' + correct, (correct - previous) * 2, 'Улучшен результат игры');
  }
  state.gameBest = Math.max(state.gameBest, total ? Math.round(correct / total * 100) : 0);
  return commit(state, awarded);
}
export function getProgress() {
  return getState();
}
