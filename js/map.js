let mapInstance = null;
const markersByPlantId = {};
const markerEntries = [];

const TRAIL_DATA = {
  start: { lat: 50.563766, lng: 36.549441 },
  finish: { lat: 50.563897, lng: 36.547562 },
  solid: [
    { lat: 50.563766, lng: 36.549441 },
    { lat: 50.564377, lng: 36.548506 },
    { lat: 50.563897, lng: 36.547562 }
  ],
  milestones: [
    { lat: 50.563842, lng: 36.549324, label: '1', plantId: 'lavender', title: 'Лаванда', category: 'Полукустарник' },
    { lat: 50.563919, lng: 36.549207, label: '2', plantId: 'reed-grass', title: 'Вейник', category: 'Злак' },
    { lat: 50.563995, lng: 36.549090, label: '3', plantId: 'juniper', title: 'Можжевельник', category: 'Хвойный кустарник' },
    { lat: 50.564072, lng: 36.548974, label: '4', plantId: 'dogwood', title: 'Дерен белый', category: 'Кустарник' },
    { lat: 50.564148, lng: 36.548857, label: '5', plantId: 'barberry', title: 'Барбарис Тунберга', category: 'Кустарник' },
    { lat: 50.564224, lng: 36.548740, label: '6', plantId: 'lilac', title: 'Сирень', category: 'Кустарник' },
    { lat: 50.564301, lng: 36.548623, label: '7', plantId: 'echinacea', title: 'Эхинацея', category: 'Многолетник' },
    { lat: 50.564377, lng: 36.548506, label: '8', plantId: 'iris', title: 'Ирис', category: 'Многолетник' },
    { lat: 50.564317, lng: 36.548388, label: '9', plantId: 'spirea', title: 'Спирея Фробели', category: 'Кустарник' },
    { lat: 50.564257, lng: 36.548270, label: '10', plantId: 'sage', title: 'Шалфей', category: 'Многолетник' },
    { lat: 50.564197, lng: 36.548152, label: '11', plantId: 'hyssop', title: 'Иссоп лекарственный', category: 'Полукустарник' },
    { lat: 50.564137, lng: 36.548034, label: '12', plantId: 'white-echinacea', title: 'Эхинацея белая', category: 'Многолетник' },
    { lat: 50.564077, lng: 36.547916, label: '13', plantId: 'viburnum', title: 'Калина обыкновенная', category: 'Кустарник' },
    { lat: 50.564017, lng: 36.547798, label: '14', plantId: 'hydrangea', title: 'Гортензия метельчатая', category: 'Кустарник' },
    { lat: 50.563957, lng: 36.547680, label: '15', plantId: 'mock-orange', title: 'Чубушник (жасмин)', category: 'Кустарник' }
  ]
};

export function initMap() {
  const mapContainer = document.getElementById('map');
  if (!mapContainer) return;

  if (mapInstance) {
    setTimeout(() => mapInstance.invalidateSize(), 100);
    return;
  }

  const ecoBounds = [
    [50.5628, 36.5465],
    [50.5652, 36.5503]
  ];
  const defaultCenter = [50.5640, 36.5485];

  mapInstance = L.map('map', {
    center: defaultCenter,
    zoom: 19,
    minZoom: 18,
    maxZoom: 19,
    maxBounds: ecoBounds,
    maxBoundsViscosity: 1.0,
    attributionControl: true
  });

  window.atlasMap = mapInstance;

  L.control.scale({ imperial: false, metric: true, position: "bottomleft" }).addTo(mapInstance);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
  }).addTo(mapInstance);

  // Линия маршрута
  if (TRAIL_DATA.solid && TRAIL_DATA.solid.length >= 2) {
    L.polyline(TRAIL_DATA.solid.map(p => [p.lat, p.lng]), {
      color: '#2e7d32',
      weight: 4,
      opacity: 0.9,
      dashArray: '8, 6'
    }).addTo(mapInstance);
  }

  // Маркер СТАРТ
  if (TRAIL_DATA.start) {
    const startIcon = L.divIcon({
      className: 'custom-badge-wrapper',
      html: '<div class="trail-badge trail-badge-start">СТАРТ</div>',
      iconSize: new Array(64, 26),
      iconAnchor: new Array(32, 13)
    });
    L.marker([TRAIL_DATA.start.lat, TRAIL_DATA.start.lng], { icon: startIcon })
      .addTo(mapInstance)
      .bindPopup('<b>СТАРТ Экотропы</b><br>Школа №43');
  }

  // Маркер ФИНИШ
  if (TRAIL_DATA.finish) {
    const finishIcon = L.divIcon({
      className: 'custom-badge-wrapper',
      html: '<div class="trail-badge trail-badge-finish">ФИНИШ</div>',
      iconSize: new Array(64, 26),
      iconAnchor: new Array(32, 13)
    });
    L.marker([TRAIL_DATA.finish.lat, TRAIL_DATA.finish.lng], { icon: finishIcon })
      .addTo(mapInstance)
      .bindPopup('<b>ФИНИШ Экотропы</b><br>Школа №43');
  }

  // Точки растений вдоль маршрута
  TRAIL_DATA.milestones.forEach(m => {
    const pointIcon = L.divIcon({
      className: 'custom-point-wrapper',
      html: `<div class="trail-point" title="${m.title}">${m.label}</div>`,
      iconSize: new Array(28, 28),
      iconAnchor: new Array(14, 14)
    });

    const popupContent = `
      <div class="map-popup-card">
        <div class="map-popup-header">
          <span class="map-popup-badge">Точка №${m.label}</span>
          <span class="map-popup-cat">${m.category}</span>
        </div>
        <h4 class="map-popup-title">${m.title}</h4>
        <button class="map-popup-btn" data-plant-id="${m.plantId}">
          Открыть в энциклопедии →
        </button>
      </div>
    `;

    const marker = L.marker([m.lat, m.lng], { icon: pointIcon })
      .addTo(mapInstance)
      .bindPopup(popupContent, { maxWidth: 230 });

    markerEntries.push({ marker, title: m.title, category: m.category, plantId: m.plantId });
    if (m.plantId) {
      markersByPlantId[m.plantId] = marker;
    }
  });

  // Поиск по точкам: маркеры остаются на карте, неподходящие приглушаются.
  if (!mapInstance._atlasFilterAttached) {
    document.addEventListener('atlas-map-filter', event => {
      const query = String(event.detail?.query || '').trim().toLocaleLowerCase('ru');
      let matches = 0;
      markerEntries.forEach(entry => {
        const haystack = (entry.title + ' ' + entry.category).toLocaleLowerCase('ru');
        const visible = !query || haystack.includes(query);
        entry.marker.setOpacity(visible ? 1 : 0.18);
        if (visible) matches++;
      });
      const status = document.getElementById('map-status');
      if (status) status.textContent = query
        ? 'Найдено точек: ' + matches + ' из ' + markerEntries.length
        : 'Карта готова к исследованию';
    });
    mapInstance._atlasFilterAttached = true;
  }

  // Переход в каталог по кнопке в попапе
  mapInstance.on('popupopen', (e) => {
    const btn = e.popup.getElement().querySelector('.map-popup-btn');
    if (btn && !btn.dataset.listenerAttached) {
      btn.addEventListener('click', () => {
        const plantId = btn.dataset.plantId;
        const plantsNavBtn = document.querySelector('.nav-btn[data-view="view-encyclopedia"]');
        if (plantsNavBtn) plantsNavBtn.click();
        document.dispatchEvent(new CustomEvent('open-plant-card', { detail: { plantId } }));
      });
      btn.dataset.listenerAttached = 'true';
    }
  });

  // Центрирование карты
  const allPoints = [
    ...TRAIL_DATA.solid,
    ...TRAIL_DATA.milestones,
    TRAIL_DATA.start,
    TRAIL_DATA.finish
  ].filter(Boolean);
  const bounds = L.latLngBounds(allPoints.map(p => [p.lat, p.lng]));
  setTimeout(() => {
    mapInstance.fitBounds(bounds, { padding: new Array(70, 70) });
  }, 100);
}

export function focusOnPlant(plantId) {
  const marker = markersByPlantId[plantId];
  if (!marker || !mapInstance) return;

  mapInstance.setView(marker.getLatLng(), 18, { animate: true });
  marker.openPopup();
}
