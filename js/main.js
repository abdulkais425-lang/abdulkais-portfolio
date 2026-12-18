/* ==========================================================================
   ABDULKAIS Single-Page Portfolio — Client Interactivity
   1. Mobile navigation <dialog>
   2. Work gallery category filters
   3. Project case-study quick-view <dialog> modal
   4. Accessible contact form validation & Email / WhatsApp handoff
   5. Progressive IntersectionObserver reveal fallback
   ========================================================================== */

(() => {
  // 0. Silky Smooth Scrolling (Desktop Wheel Damping + Eased Anchor Gliding)
  const allowSmoothMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (allowSmoothMotion) {
    let glideRaf = 0;
    let isAnchorGliding = false;
    let wheelTargetY = window.scrollY;
    let wheelCurrentY = window.scrollY;
    let wheelLastTime = 0;

    const maxScrollY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stopGlide = () => {
      if (glideRaf) {
        window.cancelAnimationFrame(glideRaf);
        glideRaf = 0;
      }
      isAnchorGliding = false;
      document.documentElement.classList.remove('is-smooth-gliding');
    };

    const smoothScrollTo = (targetY, duration = 720) => {
      stopGlide();
      const startY = window.scrollY;
      const destY = Math.max(0, Math.min(maxScrollY(), targetY));
      const delta = destY - startY;
      if (Math.abs(delta) < 1) return;

      isAnchorGliding = true;
      document.documentElement.classList.add('is-smooth-gliding');
      const startTime = performance.now();

      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        window.scrollTo(0, startY + delta * eased);
        if (progress < 1) {
          glideRaf = window.requestAnimationFrame(step);
        } else {
          wheelTargetY = destY;
          wheelCurrentY = destY;
          stopGlide();
        }
      };

      glideRaf = window.requestAnimationFrame(step);
    };

    // Smooth anchor navigation with sticky-header clearance
    document.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const targetEl = document.querySelector(href);
      if (!targetEl) return;

      e.preventDefault();
      if (menuDialog && menuDialog.open && typeof menuDialog.close === 'function') {
        menuDialog.close();
      }
      const headerEl = document.querySelector('.site-header');
      const headerOffset = headerEl ? headerEl.getBoundingClientRect().height + 16 : 86;
      const targetTop = href === '#home' ? 0 : targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;
      const dist = Math.abs(targetTop - window.scrollY);
      const duration = Math.min(900, Math.max(460, dist * 0.28));
      smoothScrollTo(targetTop, duration);
      try {
        history.replaceState(null, '', href);
      } catch {
        // Safe under file://
      }
    });

    // Smooth desktop mouse-wheel interpolation (never alters touch or zoom)
    const runWheelGlide = (now) => {
      const dt = Math.min(48, Math.max(4, now - (wheelLastTime || now)));
      wheelLastTime = now;
      const factor = 1 - Math.pow(0.84, dt / 16.67);
      wheelCurrentY += (wheelTargetY - wheelCurrentY) * factor;

      if (Math.abs(wheelTargetY - wheelCurrentY) < 0.6) {
        window.scrollTo(0, wheelTargetY);
        wheelCurrentY = wheelTargetY;
        stopGlide();
        return;
      }

      window.scrollTo(0, wheelCurrentY);
      glideRaf = window.requestAnimationFrame(runWheelGlide);
    };

    window.addEventListener(
      'wheel',
      (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
        if (e.target.closest('dialog[open], textarea, select, [data-native-scroll]')) return;

        // Smooth mouse-wheel steps smoothly while preserving native trackpad speed
        e.preventDefault();
        if (isAnchorGliding) stopGlide();
        if (!glideRaf) {
          wheelCurrentY = window.scrollY;
          wheelTargetY = window.scrollY;
          wheelLastTime = performance.now();
          document.documentElement.classList.add('is-smooth-gliding');
        }
        const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight * 0.85 : 1;
        wheelTargetY = Math.max(0, Math.min(maxScrollY(), wheelTargetY + e.deltaY * unit));
        if (!glideRaf) {
          glideRaf = window.requestAnimationFrame(runWheelGlide);
        }
      },
      { passive: false }
    );

    // Cancel glide cleanly if user scrolls via scrollbar thumb or keyboard
    window.addEventListener(
      'keydown',
      (e) => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
          stopGlide();
        }
      },
      { passive: true }
    );
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.target === document.documentElement) stopGlide();
      },
      { passive: true }
    );
  }

  // 1. Mobile Navigation Drawer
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

    const closeDrawer = () => {
      if (typeof menuDialog.close === 'function') {
        menuDialog.close();
      } else {
        menuDialog.removeAttribute('open');
      }
    };

    if (closeMenuBtn) closeMenuBtn.addEventListener('click', closeDrawer);
    menuDialog.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeDrawer));
    menuDialog.addEventListener('click', (e) => {
      if (e.target === menuDialog) closeDrawer();
    });
  }

  // 1b. Navbar Scroll-Spy Rounded Pill Indicator
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (navLinks.length) {
    const spyTargets = [
      { id: 'home', linkHref: null },
      { id: 'work', linkHref: '#work' },
      { id: 'video-editing', linkHref: '#video-editing' },
      { id: 'videos', linkHref: '#videos' },
      { id: 'posters', linkHref: '#posters' },
      { id: 'about', linkHref: '#about' },
      { id: 'skills', linkHref: '#about' },
      { id: 'services', linkHref: '#services' },
      { id: 'faq', linkHref: '#services' },
      { id: 'blog', linkHref: '#blog' },
      { id: 'contact', linkHref: '#contact' }
    ]
      .map((item) => ({ ...item, el: document.getElementById(item.id) }))
      .filter((item) => item.el);

    const setActiveNav = (href) => {
      navLinks.forEach((a) => {
        a.classList.toggle('is-active', Boolean(href) && a.getAttribute('href') === href);
      });
    };

    let ticking = false;
    const updateScrollSpy = () => {
      ticking = false;
      const scrollBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (scrollBottom) {
        setActiveNav('#contact');
        return;
      }

      const offset = 150;
      let activeHref = null;
      for (const item of spyTargets) {
        if (item.el.getBoundingClientRect().top <= offset) {
          activeHref = item.linkHref;
        }
      }
      setActiveNav(activeHref);
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateScrollSpy);
        }
      },
      { passive: true }
    );

    navLinks.forEach((a) => {
      a.addEventListener('click', () => setActiveNav(a.getAttribute('href')));
    });
    updateScrollSpy();
  }

  // 2. Single-Page Work Category Filter & Load More Projects (First 6 -> All 15)
  const filterBtns = Array.from(document.querySelectorAll('[data-filter-btn]'));
  const workCards = Array.from(document.querySelectorAll('[data-work-cats]'));
  const extraWorkCards = Array.from(document.querySelectorAll('[data-extra-work]'));
  const loadMoreWorkBtn = document.getElementById('load-more-work');
  const loadMoreWorkWrap = document.getElementById('work-load-more-wrap');
  const filterStatus = document.getElementById('work-filter-status');
  let activeWorkFilter = 'all';
  let workExpanded = false;

  const applyWorkView = (animateExtras = false) => {
    let visible = 0;
    workCards.forEach((card) => {
      const cats = (card.dataset.workCats || '').split(',').map((s) => s.trim());
      const matchesCat = activeWorkFilter === 'all' || cats.includes(activeWorkFilter);
      const hiddenByLimit = activeWorkFilter === 'all' && !workExpanded && card.hasAttribute('data-extra-work');
      const show = matchesCat && !hiddenByLimit;
      card.hidden = !show;
      if (show) {
        card.classList.remove('reveal--io-pending');
        card.classList.add('reveal--io-visible');
        if (animateExtras && card.hasAttribute('data-extra-work')) {
          card.classList.add('is-entering');
        }
        visible += 1;
      }
    });

    if (loadMoreWorkWrap) {
      loadMoreWorkWrap.hidden = activeWorkFilter !== 'all' || !extraWorkCards.length;
    }
    if (loadMoreWorkBtn) {
      loadMoreWorkBtn.setAttribute('aria-expanded', String(workExpanded));
      loadMoreWorkBtn.textContent = workExpanded
        ? 'Show Fewer Projects ↑'
        : `Load More Projects (${extraWorkCards.length} more) ↓`;
    }

    if (filterStatus) {
      if (activeWorkFilter === 'all' && !workExpanded) {
        filterStatus.textContent = `Showing ${visible} of ${workCards.length} projects.`;
      } else {
        const activeBtn = filterBtns.find((b) => (b.dataset.filterBtn || 'all') === activeWorkFilter);
        const label = activeBtn ? activeBtn.textContent.trim() : 'All Work';
        filterStatus.textContent = `Showing ${visible} ${visible === 1 ? 'project' : 'projects'} in ${label}.`;
      }
    }
  };

  if (filterBtns.length && workCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeWorkFilter = btn.dataset.filterBtn || 'all';
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        applyWorkView(false);
      });
    });
  }

  if (loadMoreWorkBtn && extraWorkCards.length) {
    loadMoreWorkBtn.addEventListener('click', () => {
      workExpanded = !workExpanded;
      applyWorkView(workExpanded);
    });
  }

  // 2b. AI Video Showcase "Load More" Toggle (3 initially -> all 6 on click)
  const loadMoreBtn = document.getElementById('load-more-ai-videos');
  const extraVideos = Array.from(document.querySelectorAll('[data-extra-video]'));

  if (loadMoreBtn && extraVideos.length) {
    loadMoreBtn.addEventListener('click', () => {
      const expanded = loadMoreBtn.getAttribute('aria-expanded') === 'true';
      const nextExpanded = !expanded;
      extraVideos.forEach((card, idx) => {
        card.hidden = !nextExpanded;
        if (nextExpanded) {
          card.classList.add('is-entering');
          card.style.animationDelay = `${idx * 70}ms`;
        } else {
          card.classList.remove('is-entering');
        }
      });
      loadMoreBtn.setAttribute('aria-expanded', String(nextExpanded));
      loadMoreBtn.textContent = nextExpanded
        ? 'Show Fewer AI Videos ↑'
        : `Load More AI Videos (${extraVideos.length} more) ↓`;
    });
  }

  // 3. Project Case Study Quick-View <dialog> Modal
  const caseModal = document.getElementById('case-study-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalSector = document.getElementById('modal-sector');
  const modalSummary = document.getElementById('modal-summary');
  const modalContrib = document.getElementById('modal-contributions');
  const modalTools = document.getElementById('modal-tools');
  const modalLink = document.getElementById('modal-live-link');
  const closeModalBtn = document.getElementById('modal-close-btn');

  if (caseModal) {
    document.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('[data-case-title]');
        if (!card) return;

        if (modalTitle) modalTitle.textContent = card.dataset.caseTitle || '';
        if (modalSector) modalSector.textContent = card.dataset.caseSector || '';
        if (modalSummary) modalSummary.textContent = card.dataset.caseSummary || '';

        if (modalContrib) {
          modalContrib.innerHTML = '';
          (card.dataset.caseContrib || '').split('|').filter(Boolean).forEach((item) => {
            const li = document.createElement('li');
            li.textContent = item.trim();
            modalContrib.appendChild(li);
          });
        }

        if (modalTools) {
          modalTools.innerHTML = '';
          (card.dataset.caseTools || '').split(',').filter(Boolean).forEach((tool) => {
            const li = document.createElement('li');
            li.className = 'chip';
            li.textContent = tool.trim();
            modalTools.appendChild(li);
          });
        }

        if (modalLink) {
          const url = (card.dataset.caseUrl || '').trim();
          if (url) {
            modalLink.href = url;
            modalLink.hidden = false;
          } else {
            modalLink.hidden = true;
          }
        }

        if (typeof caseModal.showModal === 'function') {
          caseModal.showModal();
        } else {
          caseModal.setAttribute('open', '');
        }
      });
    });

    if (closeModalBtn) {
      closeModalBtn.addEventListener('click', () => {
        if (typeof caseModal.close === 'function') caseModal.close();
        else caseModal.removeAttribute('open');
      });
    }

    caseModal.addEventListener('click', (e) => {
      if (e.target === caseModal && typeof caseModal.close === 'function') {
        caseModal.close();
      }
    });
  }

  // Quick-select "Free Homepage QC" in contact form when clicking QC CTA
  document.querySelectorAll('[data-select-service]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const select = document.getElementById('contact-service');
      if (select && trigger.dataset.selectService) {
        select.value = trigger.dataset.selectService;
      }
    });
  });

  // 4. Accessible Contact Form Validation
  const form = document.getElementById('contact-form');
  const statusBox = document.getElementById('form-status');
  const whatsappBtn = document.getElementById('send-whatsapp-btn');

  if (form) {
    const fields = Array.from(form.querySelectorAll('input[name], select[name], textarea[name]')).filter(
      (el) => el.type !== 'hidden' && el.getAttribute('aria-hidden') !== 'true'
    );

    const getErr = (field) => {
      const val = field.value.trim();
      if (field.required && !val) return `Please enter your ${field.dataset.label || field.name}.`;
      if (field.validity.typeMismatch && field.type === 'email') return 'Please enter a valid email address.';
      if (field.validity.tooShort) return `Please write at least ${field.minLength} characters.`;
      return '';
    };

    const setErr = (field, msg) => {
      const errEl = document.getElementById(`${field.id}-error`);
      if (msg) {
        field.setAttribute('aria-invalid', 'true');
        if (errEl) errEl.textContent = msg;
      } else {
        field.removeAttribute('aria-invalid');
        if (errEl) errEl.textContent = '';
      }
    };

    const validateField = (f) => {
      const msg = getErr(f);
      setErr(f, msg);
      return !msg;
    };

    fields.forEach((f) => {
      let touched = false;
      f.addEventListener('input', () => {
        if (f.getAttribute('aria-invalid') === 'true') validateField(f);
        if (f.value.trim().length > 0) touched = true;
      });
      f.addEventListener('blur', () => {
        if (touched || f.value.trim().length > 0) validateField(f);
      });
    });

    const showStatus = (type, msg) => {
      if (!statusBox) return;
      statusBox.hidden = false;
      statusBox.className = `form-status form-status--${type}`;
      statusBox.textContent = msg;
    };

    const runValidation = () => {
      let firstInvalid = null;
      for (const f of fields) {
        if (!validateField(f) && !firstInvalid) firstInvalid = f;
      }
      if (firstInvalid) {
        showStatus('error', 'Please review the highlighted fields before sending.');
        firstInvalid.focus();
        return false;
      }
      return true;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const trap = form.querySelector('input[name="website_url"]');
      if (trap && trap.value.trim() !== '') return;
      if (!runValidation()) return;

      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const email = (data.get('email') || '').toString().trim();
      const service = (data.get('service') || '').toString().trim();
      const message = (data.get('message') || '').toString().trim();

      const endpoint = (form.dataset.endpoint || '').trim();
      if (endpoint) {
        try {
          const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
          if (!res.ok) throw new Error();
          form.reset();
          showStatus('success', 'Thank you! Your inquiry has been sent.');
        } catch {
          showStatus('error', 'Submission failed. Please use WhatsApp or Email directly.');
        }
        return;
      }

      const subject = encodeURIComponent(`Portfolio Inquiry (${service}) — ${name}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${service}\n\nDetails:\n${message}`);
      window.location.href = `mailto:abdullkais.a@gmail.com?subject=${subject}&body=${body}`;
      showStatus('success', 'Your email app has been opened with your inquiry details.');
    });

    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        if (!runValidation()) return;
        const data = new FormData(form);
        const name = (data.get('name') || '').toString().trim();
        const email = (data.get('email') || '').toString().trim();
        const service = (data.get('service') || '').toString().trim();
        const message = (data.get('message') || '').toString().trim();
        const text = encodeURIComponent(`Hi Abdul Kais, I'm ${name} (${email}).\nTopic: ${service}\n\n${message}`);
        window.open(`https://wa.me/919567519543?text=${text}`, '_blank', 'noopener,noreferrer');
        showStatus('success', 'WhatsApp chat opened with your pre-filled inquiry.');
      });
    }
  }

  // 5. Progressive Scroll Reveal with Staggered Timing
  const prefersNoMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  if (prefersNoMotion && 'IntersectionObserver' in window) {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (items.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.remove('reveal--io-pending');
              entry.target.classList.add('reveal--io-visible');
              obs.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
      );
      items.forEach((el, idx) => {
        el.style.setProperty('--reveal-delay', `${(idx % 3) * 65}ms`);
        if (el.getBoundingClientRect().top > window.innerHeight * 0.94) {
          el.classList.add('reveal--io-pending');
          obs.observe(el);
        } else {
          el.classList.add('reveal--io-visible');
        }
      });
    }
  }
})();


/* ==== Motion layer: scroll progress, count-up, header and timeline reveals ==== */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-anim');

  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var ticking = false;
  function paint() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  paint();

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.section-header__copy, .timeline').forEach(function (el) { io.observe(el); });

  var counters = document.querySelectorAll('.stat-item__value');
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      var el = e.target, m = el.textContent.match(/^(\d+)(.*)$/);
      if (!m) return;
      var end = parseInt(m[1], 10), tail = m[2], t0 = performance.now(), dur = 1100;
      (function step(t) {
        var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * eased) + tail;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.6 });
  counters.forEach(function (c) { cio.observe(c); });
})();
