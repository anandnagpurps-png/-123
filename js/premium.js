export function initPremiumFeatures() {
  const container = document.getElementById('plants-container');
  if (!container) return;
  // The catalog is rendered asynchronously by plants.js; wait for its controls.
  const attach = () => {
    const controls = container.querySelector('.plants-controls');
    if (!controls || controls.dataset.premiumReady) return;
    controls.dataset.premiumReady = 'true';
    const favorites = controls.querySelector('.favorites-filter');
    if (favorites) {
      const updateCount = () => {
        try {
          const ids = JSON.parse(localStorage.getItem('eco-favorites') || '[]');
          favorites.textContent = '★ Избранное (' + ids.length + ')';
        } catch { favorites.textContent = '★ Избранное'; }
      };
      updateCount();
      document.addEventListener('eco-favorites-updated', updateCount);
    }
  };
  const observer = new MutationObserver(attach);
  observer.observe(container, { childList: true, subtree: true });
  attach();
}
