import { loadJSON } from './utils.js';
import { focusOnPlant } from './map.js';

function getFallbackSvg(name) {
    const svg = `<svg xmlns="http://w3.org" width="300" height="160"><rect width="100%" height="100%" fill="#e0e6ed"/><text x="50%" y="50%" font-family="Arial" font-size="14" fill="#555" dominant-baseline="middle" text-anchor="middle">${name}</text></svg>`;
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

let allPlants = [];
let currentFilter = 'all';
let searchQuery = '';
let favoritesOnly = false;
const favoriteIds = new Set(JSON.parse(localStorage.getItem('eco-favorites') || '[]'));

function renderCards(grid) {
    const query = searchQuery.trim().toLowerCase();
    const filtered = allPlants.filter(plant => {
        const matchesFilter = currentFilter === 'all' || plant.filterGroup === currentFilter;
        const matchesFavorite = !favoritesOnly || favoriteIds.has(plant.id);
        const matchesSearch =
            !query ||
            plant.name.toLowerCase().includes(query) ||
            (plant.short && plant.short.toLowerCase().includes(query));
        return matchesFilter && matchesSearch && matchesFavorite;
    });

    grid.innerHTML = '';

    if (filtered.length === 0) {
        grid.innerHTML = '<p class="plants-empty">По вашему запросу ничего не найдено.</p>';
        return;
    }

    filtered.forEach(plant => {
        const card = document.createElement('div');
        card.className = 'plant-card';
        card.id = `plant-card-${plant.id}`;
        const fallback = getFallbackSvg(plant.name);

        card.innerHTML = `
            <div class="card-image">
                <span class="plant-point-badge">Точка №${plant.pointNum}</span>
                <img src="${plant.image}" alt="${plant.name}" onerror="this.onerror=null; this.src='${fallback}';">
            </div>
            <button class="favorite-toggle ${favoriteIds.has(plant.id) ? 'is-favorite' : ''}" type="button" aria-label="${favoriteIds.has(plant.id) ? 'Убрать из избранного' : 'Добавить в избранное'}" aria-pressed="${favoriteIds.has(plant.id)}">${favoriteIds.has(plant.id) ? '★' : '☆'}</button>
            <div class="card-content">
                <div class="plant-category">${plant.category || ''}</div>
                <h3>${plant.name}</h3>
                <p>${plant.short}</p>
                <div class="card-actions">
                    <button class="show-details">Подробнее</button>
                    <button class="show-on-map" data-plant-id="${plant.id}">На карте 📍</button>
                </div>
            </div>
            <div class="details-content">
                <p>${plant.details}</p>
                <p><strong>Среда обитания:</strong> ${plant.habitat}</p>
                <p><strong>Съедобность:</strong> ${plant.edible}</p>
                <p><strong>Опасность:</strong> ${plant.danger}</p>
                <p><strong>Роль в природе:</strong> ${plant.ecological_role}</p>
            </div>
        `;

        const favoriteBtn = card.querySelector('.favorite-toggle');
        favoriteBtn.addEventListener('click', () => {
            if (favoriteIds.has(plant.id)) favoriteIds.delete(plant.id);
            else favoriteIds.add(plant.id);
            localStorage.setItem('eco-favorites', JSON.stringify([...favoriteIds]));
            favoriteBtn.classList.toggle('is-favorite', favoriteIds.has(plant.id));
            favoriteBtn.textContent = favoriteIds.has(plant.id) ? '★' : '☆';
            favoriteBtn.setAttribute('aria-pressed', String(favoriteIds.has(plant.id)));
            favoriteBtn.setAttribute('aria-label', favoriteIds.has(plant.id) ? 'Убрать из избранного' : 'Добавить в избранное');
            if (favoritesOnly && !favoriteIds.has(plant.id)) renderCards(grid);
            document.dispatchEvent(new CustomEvent('eco-favorites-updated'));
        });

        const btn = card.querySelector('.show-details');
        const details = card.querySelector('.details-content');
        btn.addEventListener('click', () => {
            details.classList.toggle('visible');
            btn.textContent = details.classList.contains('visible') ? 'Скрыть' : 'Подробнее';
        });

        const mapBtn = card.querySelector('.show-on-map');
        mapBtn.addEventListener('click', () => {
            const homeNavBtn = document.querySelector('.nav-btn[data-view="view-home"]');
            if (homeNavBtn) homeNavBtn.click();
            setTimeout(() => focusOnPlant(plant.id), 150);
        });

        grid.appendChild(card);
    });
}

export async function initPlants() {
    const container = document.getElementById('plants-container') || document.getElementById('plants-grid');
    if (!container) return;

    try {
        const plantsData = await loadJSON('data/plants.json');
        allPlants = Object.values(plantsData);

        // Создаём панель поиска и фильтров над сеткой
        container.innerHTML = `
            <div class="plants-controls">
                <input type="text" id="plant-search" class="plant-search-input" placeholder="Поиск растения по названию...">
                <div class="plant-filters">
                    <button class="filter-btn active" data-filter="all">Все (${allPlants.length})</button>
                    <button class="filter-btn" data-filter="shrubs">Кустарники</button>
                    <button class="filter-btn" data-filter="perennials">Многолетники</button>
                    <button class="filter-btn" data-filter="grasses">Злаки и хвойные</button>
                    <button class="filter-btn favorites-filter" type="button">★ Избранное</button>
                </div>
            </div>
            <div id="plants-cards-grid" class="plants-grid"></div>
        `;

        const grid = document.getElementById('plants-cards-grid');
        const searchInput = document.getElementById('plant-search');

        searchInput.addEventListener('input', e => {
            searchQuery = e.target.value;
            renderCards(grid);
        });

        container.querySelector('.favorites-filter').addEventListener('click', () => {
            favoritesOnly = !favoritesOnly;
            container.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            container.querySelector('.favorites-filter').classList.toggle('active', favoritesOnly);
            if (favoritesOnly) currentFilter = 'all';
            renderCards(grid);
        });

        container.querySelectorAll('.filter-btn:not(.favorites-filter)').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                favoritesOnly = false;
                currentFilter = btn.dataset.filter;
                renderCards(grid);
            });
        });

        // Переход с карты по кнопке «Открыть в каталоге»
        document.addEventListener('open-plant-card', e => {
            const { plantId } = e.detail || {};
            if (!plantId) return;

            currentFilter = 'all';
            searchQuery = '';
            searchInput.value = '';
            container.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.filter === 'all');
            });
            renderCards(grid);

            setTimeout(() => {
                const card = document.getElementById(`plant-card-${plantId}`);
                if (card) {
                    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    card.classList.add('highlight-card');
                    const details = card.querySelector('.details-content');
                    const btn = card.querySelector('.show-details');
                    if (details && !details.classList.contains('visible')) {
                        details.classList.add('visible');
                        if (btn) btn.textContent = 'Скрыть';
                    }
                    setTimeout(() => card.classList.remove('highlight-card'), 2200);
                }
            }, 80);
        });

        renderCards(grid);
    } catch (error) {
        console.error(error);
        container.innerHTML = '<p>Не удалось загрузить каталог растений.</p>';
    }
}
