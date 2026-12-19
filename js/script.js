import { initPlants } from './plants.js';
import { initMap } from './map.js';
import { initQuiz } from './quiz.js';

function switchView(viewId) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));

    const targetView = document.getElementById(viewId);
    if (targetView) targetView.classList.add('active');

    const activeBtn = document.querySelector(`.nav-btn[data-view="${viewId}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (viewId === 'view-home') {
        initMap();
    }
}

// Новая функция для управления темой
function initTheme() {
    const themeBtn = document.getElementById('theme-toggle');
    if (!themeBtn) return;

    const htmlEl = document.documentElement;
    
    // Проверяем сохранённую тему при загрузке
    if (localStorage.getItem('theme') === 'dark') {
        htmlEl.setAttribute('data-theme', 'dark');
        themeBtn.textContent = '☀️ Светлая тема';
    }

    themeBtn.addEventListener('click', () => {
        const isDark = htmlEl.getAttribute('data-theme') === 'dark';

        if (isDark) {
            htmlEl.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            themeBtn.textContent = '🌙 Тёмная тема';
        } else {
            htmlEl.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            themeBtn.textContent = '☀️ Светлая тема';
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    setTimeout(() => {
        initMap();
    }, 50);

    initPlants();
    initQuiz();
    initTheme(); // Запускаем логику темы
});

