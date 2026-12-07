/* ==========================================================================
   Projects Gallery Category Filter
   Accessible press-state buttons + live status announcement + URL sync
   ========================================================================== */

(() => {
  const buttons = Array.from(document.querySelectorAll('[data-filter-btn]'));
  const cards = Array.from(document.querySelectorAll('[data-project-cats]'));
  const statusEl = document.getElementById('projects-filter-status');

  if (!buttons.length || !cards.length) return;

  function applyFilter(category, updateUrl = true) {
    let visibleCount = 0;

    buttons.forEach((btn) => {
      const isMatch = btn.dataset.filterBtn === category;
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    cards.forEach((card) => {
      const cats = (card.dataset.projectCats || '').split(',').map((c) => c.trim());
      const show = category === 'all' || cats.includes(category);
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (statusEl) {
      const activeBtn = buttons.find((b) => b.dataset.filterBtn === category);
      const label = activeBtn ? activeBtn.textContent.trim() : category;
      statusEl.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'item' : 'items'} in ${label}.`;
    }

    if (updateUrl && 'URLSearchParams' in window) {
      try {
        const url = new URL(window.location.href);
        if (category === 'all') {
          url.searchParams.delete('category');
        } else {
          url.searchParams.set('category', category);
        }
        window.history.replaceState({}, '', url);
      } catch {
        // Ignore history restrictions under file://
      }
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filterBtn || 'all', true);
    });
  });

  // Read initial ?category= query param if present
  const params = new URLSearchParams(window.location.search);
  const initialCat = params.get('category');
  if (initialCat && buttons.some((b) => b.dataset.filterBtn === initialCat)) {
    applyFilter(initialCat, false);
  }
})();
