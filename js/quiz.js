import { loadJSON } from './utils.js';
import { recordQuizResult } from './points.js';

let quizData = [];
let currentQuestion = 0;
let score = 0;
let isLocked = false;

export async function initQuiz() {
    const startBtn = document.getElementById('start-quiz-btn');
    if (!startBtn) return;

    try {
        quizData = await loadJSON('data/quiz-questions.json');
        startBtn.addEventListener('click', startQuiz);
    } catch (error) {
        console.error(error);
        document.querySelector('.question-block').innerHTML = '<p>Ошибка загрузки вопросов викторины.</p>';
    }
}

function startQuiz() {
    currentQuestion = 0;
    score = 0;
    isLocked = false;
    document.getElementById('start-quiz-btn').style.display = 'none';
    document.querySelector('.result-message').innerHTML = '';

    // Скрываем карточку авторов при старте или перезапуске викторины
    const authorsCard = document.getElementById('quiz-authors-card');
    if (authorsCard) authorsCard.style.display = 'none';

    renderQuestion();
}

function renderQuestion() {
    const questionBlock = document.querySelector('.question-block');
    const question = quizData[currentQuestion];

    questionBlock.innerHTML = `
        <div class="quiz-question-counter">ВОПРОС ${currentQuestion + 1} ИЗ ${quizData.length}</div>
        <div class="question-text">${currentQuestion + 1}. ${question.text}</div>
        <div class="answer-buttons">
            <button class="answer-btn true" data-answer="true">Да</button>
            <button class="answer-btn false" data-answer="false">Нет</button>
        </div>
    `;

    questionBlock.querySelectorAll('.answer-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            checkAnswer(btn.dataset.answer === 'true');
        });
    });

    updateProgressBar();
}

function checkAnswer(userAnswer) {
    if (isLocked) return;
    isLocked = true;

    document.querySelectorAll('.answer-btn').forEach(btn => btn.disabled = true);

    const question = quizData[currentQuestion];
    const resultMsg = document.querySelector('.result-message');

    if (userAnswer === question.answer) {
        score++;
        resultMsg.innerHTML = '<div class="feedback correct">Правильно!</div>';
    } else {
        resultMsg.innerHTML = '<div class="feedback incorrect">Неправильно!</div>';
    }

    currentQuestion++;

    setTimeout(() => {
        resultMsg.innerHTML = '';
        if (currentQuestion < quizData.length) {
            isLocked = false;
            renderQuestion();
        } else {
            showResults();
        }
    }, 1000);
}

function updateProgressBar() {
    const progress = (currentQuestion / quizData.length) * 100;
    const progressEl = document.querySelector('.progress');
    progressEl.style.width = `${progress}%`;
    progressEl.setAttribute('role', 'progressbar');
    progressEl.setAttribute('aria-valuemin', '0');
    progressEl.setAttribute('aria-valuemax', String(quizData.length));
    progressEl.setAttribute('aria-valuenow', String(currentQuestion));
    progressEl.textContent = `${Math.min(currentQuestion + 1, quizData.length)} / ${quizData.length}`;
}

function showResults() {
    updateProgressBar();
    const questionBlock = document.querySelector('.question-block');
    const previousBest = Number(localStorage.getItem('eco-quiz-best') || 0);
    const best = Math.max(previousBest, score);
    localStorage.setItem('eco-quiz-best', String(best));
    const percent = Math.round((score / quizData.length) * 100);
    const reward = recordQuizResult(score, quizData.length);
    questionBlock.innerHTML = `
        <div class="results">
            <div class="results-emblem">${percent >= 80 ? '✦' : '🌿'}</div>
            <h3>Результаты викторины</h3>
            <p>Ваш результат: <strong>${score}</strong> из <strong>${quizData.length}</strong> правильных ответов (${percent}%)</p>
            <p class="quiz-best-score">Лучший результат: ${best} из ${quizData.length}</p>
            <p class="quiz-xp-reward">+${reward.awarded} XP за эту попытку</p>
            <button id="restart-quiz-btn" class="primary-btn">Пройти заново</button>
        </div>
    `;

    // Показываем карточку авторов после завершения викторины
    const authorsCard = document.getElementById('quiz-authors-card');
    if (authorsCard) authorsCard.style.display = 'block';

    document.getElementById('restart-quiz-btn').addEventListener('click', startQuiz);
}
