/* ==========================================================================
   ABDULKAIS Single-Page Portfolio — Client Interactivity
   1. Mobile navigation <dialog>
   2. Work gallery category filters
   3. Project case-study quick-view <dialog> modal
   4. Accessible contact form validation & Email / WhatsApp handoff
   5. Progressive IntersectionObserver reveal fallback
   ========================================================================== */

(() => {
  // 0. Silky Lenis Smooth Scrolling (Exponential Ease + Offline Fallback)
  let lenis = null;
  let scrollFrameHooks = [];
  let cachedMaxScroll = 0;
  const refreshMaxScroll = () => {
    cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  };
  refreshMaxScroll();
  window.addEventListener('resize', refreshMaxScroll, { passive: true });
  window.addEventListener('load', refreshMaxScroll, { once: true });

  let unifiedRaf = 0;
  const runUnifiedScrollFrame = () => {
    unifiedRaf = 0;
    const scrollY = window.scrollY;
    const vh = window.innerHeight || 900;
    const maxScroll = cachedMaxScroll;
    // Strict two-phase pass: all DOM reads first, then all DOM writes (zero layout thrash)
    const writes = [];
    for (let i = 0; i < scrollFrameHooks.length; i += 1) {
      const w = scrollFrameHooks[i](scrollY, vh, maxScroll);
      if (w) writes.push(w);
    }
    for (let i = 0; i < writes.length; i += 1) {
      writes[i]();
    }
  };
  const scheduleScrollFrame = () => {
    if (!unifiedRaf) unifiedRaf = window.requestAnimationFrame(runUnifiedScrollFrame);
  };

  if (typeof window.Lenis === 'function') {
    const cubicEaseOut = (t) => 1 - Math.pow(1 - t, 3);
    lenis = new window.Lenis({
      duration: 1.5,
      easing: cubicEaseOut,
      smoothWheel: true,
      wheelMultiplier: 1,
      syncTouch: false
    });
    lenis.on('scroll', runUnifiedScrollFrame);
    const rafLoop = (time) => {
      lenis.raf(time);
      window.requestAnimationFrame(rafLoop);
    };
    window.requestAnimationFrame(rafLoop);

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
      const scrollOpts = {
        duration: 1.5,
        easing: cubicEaseOut
      };
      if (href === '#home') {
        lenis.scrollTo(0, scrollOpts);
      } else {
        lenis.scrollTo(targetEl, { offset: -headerOffset, ...scrollOpts });
      }
      try {
        history.replaceState(null, '', href);
      } catch {
        // Safe under file://
      }
    });
  } else {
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

    const smoothScrollTo = (targetY, duration = 1200) => {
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
        const eased = 1 - Math.pow(1 - progress, 3);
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
      const duration = Math.min(1500, Math.max(700, dist * 0.35));
      smoothScrollTo(targetTop, duration);
      try {
        history.replaceState(null, '', href);
      } catch {
        // Safe under file://
      }
    });

    const runWheelGlide = (now) => {
      const dt = Math.min(48, Math.max(4, now - (wheelLastTime || now)));
      wheelLastTime = now;
      const factor = 1 - Math.pow(0.91, dt / 16.67);
      wheelCurrentY += (wheelTargetY - wheelCurrentY) * factor;

      if (Math.abs(wheelTargetY - wheelCurrentY) < 0.5) {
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
    window.addEventListener('scroll', scheduleScrollFrame, { passive: true });
  }
  window.addEventListener('resize', scheduleScrollFrame, { passive: true });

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

  // 1b. Navbar Creative Dropdown & Scroll-Spy Rounded Pill Indicator
  const creativeDropdown = document.querySelector('[data-nav-dropdown]');
  const creativeToggle = document.querySelector('[data-nav-dropdown-toggle]');
  if (creativeDropdown && creativeToggle) {
    const setDropdown = (open) => {
      creativeDropdown.classList.toggle('is-open', open);
      creativeToggle.setAttribute('aria-expanded', String(open));
    };
    creativeToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setDropdown(!creativeDropdown.classList.contains('is-open'));
    });
    creativeDropdown.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setDropdown(false)));
    document.addEventListener('click', (e) => {
      if (!creativeDropdown.contains(e.target)) setDropdown(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setDropdown(false);
    });
  }

  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    let lastScrolled = null;
    scrollFrameHooks.push((scrollY) => {
      const next = scrollY > 40;
      if (next === lastScrolled) return null;
      lastScrolled = next;
      return () => siteHeader.classList.toggle('is-scrolled', next);
    });
  }

  const navTargets = Array.from(document.querySelectorAll('.nav-links a[href^="#"], [data-nav-dropdown-toggle]'));
  if (navTargets.length) {
    const spyTargets = [
      { id: 'home', linkHref: '#home' },
      { id: 'work', linkHref: '#work' },
      { id: 'video-editing', linkHref: 'creative' },
      { id: 'videos', linkHref: 'creative' },
      { id: 'posters', linkHref: 'creative' },
      { id: 'about', linkHref: '#about' },
      { id: 'skills', linkHref: '#about' },
      { id: 'services', linkHref: '#services' },
      { id: 'faq', linkHref: '#services' },
      { id: 'blog', linkHref: '#blog' },
      { id: 'contact', linkHref: '#contact' }
    ]
      .map((item) => ({ ...item, el: document.getElementById(item.id) }))
      .filter((item) => item.el);

    let lastActiveKey = undefined;
    const setActiveNav = (key) => {
      if (key === lastActiveKey) return;
      lastActiveKey = key;
      navTargets.forEach((el) => {
        if (el.hasAttribute('data-nav-dropdown-toggle')) {
          el.classList.toggle('is-active', key === 'creative');
          return;
        }
        el.classList.toggle('is-active', Boolean(key) && el.getAttribute('href') === key);
      });
    };

    scrollFrameHooks.push((scrollY, vh, maxScroll) => {
      if (maxScroll > 0 && scrollY >= maxScroll - 40) {
        if (lastActiveKey === '#contact') return null;
        return () => setActiveNav('#contact');
      }
      const offset = 150;
      let activeHref = null;
      for (let i = 0; i < spyTargets.length; i += 1) {
        if (spyTargets[i].el.getBoundingClientRect().top <= offset) {
          activeHref = spyTargets[i].linkHref;
        }
      }
      if (activeHref === lastActiveKey) return null;
      return () => setActiveNav(activeHref);
    });

    document.querySelectorAll('.nav-links a[href^="#"]').forEach((a) => {
      a.addEventListener('click', () => {
        const href = a.getAttribute('href');
        const isCreative = ['#video-editing', '#videos', '#posters'].includes(href);
        setActiveNav(isCreative ? 'creative' : href);
      });
    });
  }

  // 1c. Hero Bottom-Right Spotlight Slider
  const spotlightLink = document.getElementById('spotlight-link');
  const spotlightImg = document.getElementById('spotlight-img');
  const spotlightTag = document.getElementById('spotlight-tag');
  const spotlightTitle = document.getElementById('spotlight-title');
  const spotlightSub = document.getElementById('spotlight-sub');
  const spotlightPrev = document.getElementById('spotlight-prev');
  const spotlightNext = document.getElementById('spotlight-next');

  if (spotlightLink && spotlightImg && spotlightTag && spotlightTitle && spotlightSub && spotlightPrev && spotlightNext) {
    const slides = [
      {
        tag: 'FREE CHECK',
        title: 'Homepage QC Review',
        sub: 'KASARAGOD & UAE · WHATSAPP',
        href: '#qc-offer',
        img: 'assets/images/hero-spotlight-qc.jpg',
        alt: 'Website homepage QC review on laptop and studio desk'
      },
      {
        tag: 'PA GRAPHICS',
        title: 'Operational Manager',
        sub: 'TASK FLOW & CLIENT DELIVERY',
        href: '#about',
        img: 'assets/images/hero-spotlight-ops.jpg',
        alt: 'Team coordinating website tasks and client projects'
      },
      {
        tag: 'SHOPIFY BUILD',
        title: 'Vonvault Streetwear',
        sub: 'LIVE STORE · CLIENT FEEDBACK',
        href: '#work',
        img: 'assets/images/hero-spotlight-vonvault.jpg',
        alt: 'Vonvault streetwear Shopify store preview'
      }
    ];
    let slideIndex = 0;
    const renderSlide = (idx) => {
      slideIndex = (idx + slides.length) % slides.length;
      const item = slides[slideIndex];
      spotlightLink.setAttribute('href', item.href);
      spotlightImg.src = item.img;
      spotlightImg.alt = item.alt;
      spotlightTag.textContent = item.tag;
      spotlightTitle.textContent = item.title;
      spotlightSub.textContent = item.sub;
    };
    spotlightPrev.addEventListener('click', () => renderSlide(slideIndex - 1));
    spotlightNext.addEventListener('click', () => renderSlide(slideIndex + 1));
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
        card.classList.remove('reveal--io-pending', 'aeline-opacity');
        card.classList.add('reveal--io-visible', 'aeline-in');
        const innerImg = card.querySelector('.aeline-photo');
        if (innerImg) {
          innerImg.style.setProperty('--p-delay', `${(visible % 3) * 80 + 40}ms`);
          if (innerImg.complete && innerImg.naturalWidth > 0) {
            window.requestAnimationFrame(() => innerImg.classList.add('aeline-in'));
          } else {
            const onReady = () => window.requestAnimationFrame(() => innerImg.classList.add('aeline-in'));
            innerImg.addEventListener('load', onReady, { once: true });
            innerImg.addEventListener('error', onReady, { once: true });
            window.setTimeout(onReady, 250);
          }
        }
        if (animateExtras && card.hasAttribute('data-extra-work')) {
          card.classList.add('is-entering');
        }
        visible += 1;
      }
    });
    refreshMaxScroll();
    scheduleScrollFrame();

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
    const warmExtraWork = () => {
      extraWorkCards.forEach((card) => {
        const img = card.querySelector('img[loading="lazy"]');
        if (img) {
          img.loading = 'eager';
          if (typeof img.decode === 'function') img.decode().catch(() => {});
        }
      });
    };
    loadMoreWorkBtn.addEventListener('pointerenter', warmExtraWork, { once: true });
    loadMoreWorkBtn.addEventListener('focus', warmExtraWork, { once: true });
    loadMoreWorkBtn.addEventListener('click', () => {
      warmExtraWork();
      workExpanded = !workExpanded;
      applyWorkView(workExpanded);
    });
  }

  // Keep Client Feedback visible for matching filters in Work
  const feedbackBlock = document.getElementById('client-feedback');
  if (feedbackBlock && filterBtns.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filterBtn || 'all';
        const showFeedback = cat === 'all' || cat === 'websites' || cat === 'ecommerce';
        feedbackBlock.hidden = !showFeedback;
      });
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
          card.classList.remove('aeline-opacity');
          card.classList.add('is-entering', 'aeline-in');
          card.style.animationDelay = `${idx * 70}ms`;
        } else {
          card.classList.remove('is-entering');
        }
      });
      loadMoreBtn.setAttribute('aria-expanded', String(nextExpanded));
      loadMoreBtn.textContent = nextExpanded
        ? 'Show Fewer AI Videos ↑'
        : `Load More AI Videos (${extraVideos.length} more) ↓`;
      refreshMaxScroll();
      scheduleScrollFrame();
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
      if (!endpoint || endpoint.includes('YOUR_FORMSPREE_ID')) {
        showStatus(
          'error',
          'Email submission endpoint is not configured yet (replace YOUR_FORMSPREE_ID in index.html), or click "Send via WhatsApp" to send immediately.'
        );
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      showStatus('info', 'Sending your enquiry...');

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: data
        });
        if (!res.ok) throw new Error('Request failed');
        form.reset();
        showStatus('success', 'Thank you! Your message has been sent and I will reply soon.');
      } catch {
        showStatus('error', 'Unable to send right now. Please try "Send via WhatsApp" instead.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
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

  // 5. Aeline Core Entrance Choreography (Unified rAF, Zero Double-Scale, Smooth Curves)
  (() => {
    const root = document.documentElement;
    root.classList.add('aeline-ready');

    // 5a. Split Hero headline + H1 role into masked upward word reveals
    const splitWordsInto = (el, baseDelay) => {
      if (!el) return baseDelay;
      let idx = 0;
      const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent;
          if (!text || !text.trim()) return;
          const frag = document.createDocumentFragment();
          const tokens = text.split(/(\s+)/);
          tokens.forEach((tok) => {
            if (/^\s+$/.test(tok)) {
              frag.appendChild(document.createTextNode(tok));
            } else if (tok.length) {
              const mask = document.createElement('span');
              mask.className = 'aeline-word-mask';
              const word = document.createElement('span');
              word.className = 'aeline-word';
              word.style.setProperty('--w-delay', `${baseDelay + idx * 45}ms`);
              word.textContent = tok;
              mask.appendChild(word);
              frag.appendChild(mask);
              idx += 1;
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
          Array.from(node.childNodes).forEach(walk);
        }
      };
      walk(el);
      return baseDelay + idx * 45;
    };

    const heroDisplay = document.querySelector('.hero--acadify .hero__display');
    const heroRole = document.querySelector('.hero--acadify .hero__role');
    const afterDisplay = splitWordsInto(heroDisplay, 80);
    splitWordsInto(heroRole, Math.min(afterDisplay, 320));

    // 5b. Center-outward navbar entrance on desktop (>= 980px)
    const navItems = [];
    if (window.innerWidth >= 980) {
      const centerBrand = document.querySelector('.brand--center');
      const leftLis = Array.from(document.querySelectorAll('.nav-group--left .nav-links > li'));
      const rightItems = [
        ...Array.from(document.querySelectorAll('.nav-group--right .nav-links > li')),
        document.querySelector('.nav-actions .btn'),
        document.querySelector('.nav-phone-btn')
      ].filter(Boolean);

      if (centerBrand) {
        centerBrand.classList.add('aeline-nav-init');
        centerBrand.style.setProperty('--nav-delay', '0ms');
        navItems.push(centerBrand);
      }
      leftLis.slice().reverse().forEach((el, idx) => {
        el.classList.add('aeline-nav-init');
        el.style.setProperty('--nav-delay', `${65 + idx * 60}ms`);
        navItems.push(el);
      });
      rightItems.forEach((el, idx) => {
        el.classList.add('aeline-nav-init');
        el.style.setProperty('--nav-delay', `${65 + idx * 55}ms`);
        navItems.push(el);
      });
    }

    // 5c. Hero horizontal slide items (eyebrow, CTA pill, proof, spotlight)
    const heroSlideItems = [
      document.querySelector('.eyebrow--hero'),
      document.querySelector('.hero--acadify .btn--hero-pill'),
      document.querySelector('.hero__proof'),
      document.querySelector('.hero-spotlight')
    ].filter(Boolean);
    heroSlideItems.forEach((el, idx) => {
      el.classList.add('aeline-hero-item');
      el.style.setProperty('--h-delay', `${140 + idx * 90}ms`);
    });

    // Trigger load entrances on next animation frame
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.querySelectorAll('.aeline-word').forEach((w) => w.classList.add('is-in'));
        navItems.forEach((n) => n.classList.add('is-in'));
        heroSlideItems.forEach((h) => h.classList.add('is-in'));
      });
    });

    if (navItems.length) {
      window.setTimeout(() => {
        navItems.forEach((n) => {
          n.classList.remove('aeline-nav-init', 'is-in');
          n.style.removeProperty('--nav-delay');
        });
      }, 1100);
    }

    // 5d. Below-the-fold Aeline scroll entrances
    const observed = [];
    const registerEntrance = (el, cls, delayMs = 0) => {
      if (!el || el.classList.contains(cls)) return;
      el.classList.add(cls);
      if (delayMs > 0) el.style.setProperty('--a-delay', `${delayMs}ms`);
      observed.push(el);
    };

    // Eyebrows slide from right (5rem -> 0)
    document.querySelectorAll('.section .eyebrow, .bextro-split__body .eyebrow').forEach((el) => {
      registerEntrance(el, 'aeline-right', 0);
    });

    // Alternating headings & leads use Aeline slide-right vs continuous scroll scrub
    const slideRightSectionIds = new Set(['agency-level', 'services', 'faq', 'contact']);
    document.querySelectorAll('.section-header__copy, .faq-wrap__intro').forEach((copy) => {
      const sec = copy.closest('section');
      const secId = sec ? sec.id : '';
      const els = Array.from(copy.querySelectorAll('h2, h3, .lead, .muted, .btn-group'));
      if (slideRightSectionIds.has(secId)) {
        els.forEach((el, idx) => registerEntrance(el, 'aeline-slide-right', idx * 80));
      } else {
        copy.classList.add('aeline-scrub');
      }
    });

    // Capabilities right-side heading & lead use Aeline scrubbed scroll
    const skillsIntro = document.querySelector('#skills .bextro-split__inner');
    if (skillsIntro) {
      const scrubWrap = document.createElement('div');
      scrubWrap.className = 'aeline-scrub';
      const h2 = skillsIntro.querySelector('h2');
      const lead = skillsIntro.querySelector('.lead');
      if (h2 && lead && h2.parentNode === skillsIntro) {
        skillsIntro.insertBefore(scrubWrap, h2);
        scrubWrap.appendChild(h2);
        scrubWrap.appendChild(lead);
      }
    }

    // Cards, media blocks, CTAs & footer use Aeline opacity + scale(0.88 -> 1) with column stagger
    const gridSelectors = [
      '.work-grid .work-card:not([hidden])',
      '.videos-grid--4 .video-card',
      '.videos-grid .video-card:not([hidden])',
      '.posters-grid .poster-card',
      '.bextro-why__cards .bextro-why__card',
      '.svc-grid .svc-card',
      '.cards-grid-2 .svc-card',
      '.qc-banner',
      '.client-feedback',
      '.section-cta',
      '.contact-form',
      '.footer-grid--acadify'
    ];
    gridSelectors.forEach((sel) => {
      Array.from(document.querySelectorAll(sel)).forEach((el, idx) => {
        const mod = sel.includes('bextro-why') ? 6 : 3;
        const colDelay = (idx % mod) * 75;
        registerEntrance(el, 'aeline-opacity', colDelay);
      });
    });

    // Dedicated image scale-out & fade reveal with full pixel decode (zero blank-box animation)
    const revealPhoto = (img) => {
      if (img.loading === 'lazy') img.loading = 'eager';
      let settled = false;
      const trigger = () => {
        if (settled) return;
        settled = true;
        window.requestAnimationFrame(() => img.classList.add('aeline-in'));
      };
      const decodeThenTrigger = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(trigger, trigger);
        } else {
          trigger();
        }
      };
      if (img.complete && img.naturalWidth > 0) {
        decodeThenTrigger();
      } else {
        img.addEventListener('load', decodeThenTrigger, { once: true });
        img.addEventListener('error', trigger, { once: true });
        window.setTimeout(trigger, 900);
      }
    };

    const photoSelectors = [
      '.work-grid .browser-frame__viewport img',
      '.posters-grid .poster-card__media img',
      '.cards-grid-2 .blog-card__media img',
      '.qc-banner__media img',
      '.bextro-split__media img',
      '.bextro-row__media img',
      '.bextro-why__bg'
    ];
    const observedPhotos = [];
    photoSelectors.forEach((sel) => {
      Array.from(document.querySelectorAll(sel)).forEach((img, idx) => {
        if (img.classList.contains('aeline-photo')) return;
        img.classList.add('aeline-photo');
        const delayMs = sel.includes('bextro-split') || sel.includes('bextro-row') || sel.includes('qc-banner')
          ? 120
          : (idx % 3) * 110 + 130;
        img.style.setProperty('--p-delay', `${delayMs}ms`);
        observedPhotos.push(img);
      });
    });

    // Inner checklist / FAQ / workflow staggered rise
    [
      '.bextro-checks .bextro-check',
      '.workflow-strip .workflow-step',
      '.faq-list .faq-item'
    ].forEach((sel) => {
      Array.from(document.querySelectorAll(sel)).forEach((el, idx) => {
        registerEntrance(el, 'aeline-rise', (idx % 4) * 75);
      });
    });

    if ('IntersectionObserver' in window && (observed.length || observedPhotos.length)) {
      const aelineObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('aeline-in');
              aelineObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
      );

      observed.forEach((el) => {
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.94) {
          el.classList.add('aeline-in');
        } else {
          aelineObs.observe(el);
        }
      });

      const warmImg = (img) => {
        if (img.loading === 'lazy') img.loading = 'eager';
        if (typeof img.decode === 'function' && !img.complete) {
          img.decode().catch(() => {});
        }
      };

      // Gently pre-warm visible section photos after initial load so scrolling hits decoded images
      const warmQueue = observedPhotos.filter((img) => {
        const card = img.closest('.work-card');
        return !(card && card.hidden);
      });
      const flushWarmBatch = () => {
        if (!warmQueue.length) return;
        const batch = warmQueue.splice(0, 4);
        batch.forEach(warmImg);
        if (warmQueue.length) {
          if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(flushWarmBatch, { timeout: 600 });
          } else {
            window.setTimeout(flushWarmBatch, 180);
          }
        }
      };
      if (document.readyState === 'complete') {
        window.setTimeout(flushWarmBatch, 150);
      } else {
        window.addEventListener('load', () => window.setTimeout(flushWarmBatch, 150), { once: true });
      }

      const photoObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              revealPhoto(entry.target);
              photoObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.04, rootMargin: '0px 0px -10px 0px' }
      );

      observedPhotos.forEach((img) => {
        const card = img.closest('.work-card');
        if (card && card.hidden) return;
        if (img.getBoundingClientRect().top <= window.innerHeight * 0.94) {
          revealPhoto(img);
        } else {
          photoObs.observe(img);
        }
      });
    } else {
      observed.forEach((el) => el.classList.add('aeline-in'));
      observedPhotos.forEach((img) => img.classList.add('aeline-in'));
    }

    // Unified rAF scrub update for .aeline-scrub headings (read phase -> write phase, easeOutQuad)
    const scrubItems = Array.from(document.querySelectorAll('.aeline-scrub')).map((el) => ({
      el,
      lastP: -1
    }));
    if (scrubItems.length) {
      scrollFrameHooks.push((_scrollY, vh) => {
        const start = vh * 0.95;
        const end = vh * 0.6;
        const span = Math.max(1, start - end);
        const updates = [];
        for (let i = 0; i < scrubItems.length; i += 1) {
          const item = scrubItems[i];
          const top = item.el.getBoundingClientRect().top;
          const raw = Math.max(0, Math.min(1, (start - top) / span));
          const p = 1 - (1 - raw) * (1 - raw);
          if (Math.abs(p - item.lastP) < 0.0004) continue;
          item.lastP = p;
          updates.push({ el: item.el, p });
        }
        if (!updates.length) return null;
        return () => {
          for (let i = 0; i < updates.length; i += 1) {
            const { el, p } = updates[i];
            if (p >= 0.998) {
              el.classList.remove('is-scrubbing');
              el.style.opacity = '1';
              el.style.transform = 'translate3d(0, 0, 0) scale(1)';
            } else {
              el.classList.add('is-scrubbing');
              const tyRem = (1 - p) * 1;
              const sc = 0.91 + 0.09 * p;
              el.style.opacity = p.toFixed(4);
              el.style.transform = `translate3d(0, ${tyRem.toFixed(4)}rem, 0) scale(${sc.toFixed(4)})`;
            }
          }
        };
      });
    }
  })();

  // Footer Quick QC WhatsApp Pill Form
  const footerQcForm = document.getElementById('footer-qc-form');
  const footerQcInput = document.getElementById('footer-qc-url');
  if (footerQcForm && footerQcInput) {
    footerQcForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = (footerQcInput.value || '').trim();
      const msg = raw
        ? `Hi Abdul Kais, please do a free homepage QC check for my website: ${raw}`
        : 'Hi Abdul Kais, I would like a free website homepage QC check.';
      window.open(`https://wa.me/919567519543?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    });
  }

  // Bextro-style descending z-index tuck-and-unfold scroll animation (unified rAF, eased)
  const bextroSlots = Array.from(document.querySelectorAll('.bextro-slot'));
  if (bextroSlots.length) {
    const foldItems = bextroSlots.map((slot, i) => {
      slot.style.zIndex = String(bextroSlots.length - i);
      const row = slot.querySelector('.bextro-row');
      if (row) row.style.zIndex = String(bextroSlots.length - i);
      return { slot, row, isFirst: i === 0, lastRem: -1 };
    });

    scrollFrameHooks.push((_scrollY, vh) => {
      const isWide = window.innerWidth >= 720;
      const maxDeg = isWide ? 10 : 4;
      const maxShift = isWide ? 95 : 30;
      const startY = vh * 0.95;
      const endY = vh * 0.48;
      const span = Math.max(1, startY - endY);
      const updates = [];

      for (let i = 0; i < foldItems.length; i += 1) {
        const item = foldItems[i];
        if (!item.row || item.isFirst) continue;
        const top = item.slot.getBoundingClientRect().top;
        const raw = Math.max(0, Math.min(1, (startY - top) / span));
        const eased = 1 - (1 - raw) * (1 - raw);
        const rem = 1 - eased;
        if (Math.abs(rem - item.lastRem) < 0.0004) continue;
        item.lastRem = rem;
        updates.push({ row: item.row, rem });
      }
      if (!updates.length) return null;
      return () => {
        for (let i = 0; i < updates.length; i += 1) {
          const { row, rem } = updates[i];
          if (rem <= 0.001) {
            row.classList.remove('is-folding');
            row.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
          } else {
            row.classList.add('is-folding');
            row.style.transform = `translate3d(0, ${(-rem * maxShift).toFixed(3)}%, 0) rotate(${(-rem * maxDeg).toFixed(3)}deg)`;
          }
        }
      };
    });
  }

  // Unified Scroll Progress Bar
  {
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);
    let lastRatio = -1;
    scrollFrameHooks.push((scrollY, _vh, maxScroll) => {
      const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
      if (Math.abs(ratio - lastRatio) < 0.0005) return null;
      lastRatio = ratio;
      return () => {
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)}) translateZ(0)`;
      };
    });
  }

  // Initial synchronized frame
  runUnifiedScrollFrame();
})();


/* ==== Motion layer: count-up & timeline reveals (scroll progress + headers moved to unified rAF) ==== */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-anim');

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.timeline').forEach(function (el) { io.observe(el); });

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
