/* ==========================================================================
   ABDULKAIS Portfolio — Core Client Scripts
   1. Two-state theme override synced with <meta name="color-scheme">
   2. Native <dialog> mobile navigation drawer
   3. Progressive scroll-reveal fallback for engines without view() timeline
   ========================================================================== */

(() => {
  const STORAGE_KEY = 'color-scheme';
  const meta = document.querySelector('meta[name="color-scheme"]');
  const toggleBtn = document.querySelector('[data-theme-toggle]');
  const darkMql = window.matchMedia('(prefers-color-scheme: dark)');

  function getSystemScheme() {
    return darkMql.matches ? 'dark' : 'light';
  }

  function getStoredScheme() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function applyScheme(stored) {
    if (!meta) return;
    meta.content = stored ?? 'light dark';
    if (toggleBtn) {
      const effective = stored ?? getSystemScheme();
      const nextLabel = effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      toggleBtn.setAttribute('aria-label', nextLabel);
      const srText = toggleBtn.querySelector('[data-theme-label]');
      if (srText) srText.textContent = nextLabel;
    }
  }

  applyScheme(getStoredScheme());

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const currentStored = getStoredScheme();
      const rendered = currentStored ?? getSystemScheme();
      const target = rendered === 'dark' ? 'light' : 'dark';
      const system = getSystemScheme();

      if (target === system) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore storage write restriction; still apply visually
        }
        applyScheme(null);
      } else {
        try {
          localStorage.setItem(STORAGE_KEY, target);
        } catch {
          // Ignore storage write restriction; still apply visually
        }
        applyScheme(target);
      }
    });
  }

  // Sync across tabs without retroactively deleting stored user overrides on OS change
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      applyScheme(getStoredScheme());
    }
  });

  darkMql.addEventListener('change', () => {
    if (!getStoredScheme()) {
      applyScheme(null);
    }
  });

  // Mobile Menu Native <dialog>
  const menuDialog = document.getElementById('mobile-nav-dialog');
  const openMenuBtn = document.querySelector('[data-open-menu]');
  const closeMenuBtn = document.querySelector('[data-close-menu]');

  if (menuDialog && openMenuBtn) {
    openMenuBtn.addEventListener('click', () => {
      if (typeof menuDialog.showModal === 'function') {
        menuDialog.showModal();
      } else {
        menuDialog.setAttribute('open', '');
      }
    });

    if (closeMenuBtn) {
      closeMenuBtn.addEventListener('click', () => {
        if (typeof menuDialog.close === 'function') {
          menuDialog.close();
        } else {
          menuDialog.removeAttribute('open');
        }
      });
    }

    // Light-dismiss backdrop click fallback
    menuDialog.addEventListener('click', (event) => {
      if (event.target === menuDialog && typeof menuDialog.close === 'function') {
        menuDialog.close();
      }
    });
  }

  // Progressive IntersectionObserver fallback for Scroll-Driven Animations
  const supportsViewTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const prefersNoMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  if (!supportsViewTimeline && prefersNoMotion && 'IntersectionObserver' in window) {
    const items = document.querySelectorAll('.reveal');
    if (items.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.remove('reveal--io-pending');
              entry.target.classList.add('reveal--io-visible');
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
      );

      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.95) {
          el.classList.add('reveal--io-pending');
          observer.observe(el);
        }
      });
    }
  }
})();
