(() => {
  'use strict';

  /* Mark JS active immediately (also set inline in <head> to prevent flash) */
  document.documentElement.classList.add('has-js');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
   * 1. Hero looping background video (muted, loop, no controls)
   * ------------------------------------------------------------------ */
  const heroVideo = document.getElementById('hero-video');
  const mobileHeroVideo = document.getElementById('mobile-hero-video');
  const heroVideos = [heroVideo, mobileHeroVideo].filter(Boolean);

  heroVideos.forEach((v) => {
    v.controls = false;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    if (prefersReduced) {
      v.pause();
    } else {
      v.play().catch(() => {
        /* Fallback poster frame stays visible if browser blocks autoplay. */
      });
    }
  });

  /* ------------------------------------------------------------------
   * 2. Hero metric count-up animation (0+ -> 600+, 0+ -> 150+)
   * ------------------------------------------------------------------ */
  const counters = [...document.querySelectorAll('[data-count-target]')];
  let countersStarted = false;
  const startCounters = () => {
    if (countersStarted || !counters.length || prefersReduced) return;
    countersStarted = true;
    const runCounter = (el) => {
      const target = Number(el.dataset.countTarget);
      const suffix = el.dataset.countSuffix || '';
      const duration = 1350;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = `${target}${suffix}`;
      };
      requestAnimationFrame(tick);
    };
    counters.forEach((el) => {
      el.textContent = `0${el.dataset.countSuffix || ''}`;
      setTimeout(() => runCounter(el), 180);
    });
  };

  /* ------------------------------------------------------------------
   * 2b. Branded crane loading page -> lifts smoothly once video & page ready
   * ------------------------------------------------------------------ */
  const loader = document.getElementById('crane-loader');
  const loaderFill = document.getElementById('crane-loader-fill');
  const loaderPct = document.getElementById('crane-loader-pct');
  const loaderStatus = document.getElementById('crane-loader-status');

  const finishLoading = () => {
    if (document.body.classList.contains('is-loaded')) return;
    if (loaderFill) loaderFill.style.width = '100%';
    if (loaderPct) loaderPct.textContent = '100%';
    if (loaderStatus) loaderStatus.textContent = 'STRUCTURE READY';

    document.body.classList.add('is-loaded');
    if (loader) {
      loader.classList.add('is-hidden');
      loader.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => loader.remove(), 900);
    }

    heroVideos.forEach((v) => {
      if (!prefersReduced) v.play().catch(() => {});
    });
    startCounters();
  };

  if (!loader || prefersReduced) {
    finishLoading();
  } else {
    let progress = 8;
    let videoReady = !heroVideo || heroVideo.readyState >= 2;
    let pageReady = document.readyState === 'complete';
    let dismissed = false;
    const minShownAt = performance.now() + 1450;

    const setProgress = (value) => {
      progress = Math.max(progress, Math.min(100, value));
      const rounded = Math.round(progress);
      if (loaderFill) loaderFill.style.width = `${rounded}%`;
      if (loaderPct) loaderPct.textContent = `${rounded}%`;
    };

    const tickProgress = () => {
      if (dismissed) return;
      const target = (pageReady ? 45 : 22) + (videoReady ? 45 : 20);
      if (progress < target) {
        setProgress(progress + Math.max(0.8, (target - progress) * 0.12));
      }
      if (pageReady && videoReady && performance.now() >= minShownAt) {
        dismissed = true;
        finishLoading();
        return;
      }
      if (pageReady && videoReady) {
        setProgress(96);
        if (loaderStatus) loaderStatus.textContent = 'ALIGNING GIRDER…';
      } else if (pageReady && !videoReady && loaderStatus) {
        loaderStatus.textContent = 'LOADING CRANE FOOTAGE…';
      }
      window.requestAnimationFrame(tickProgress);
    };

    const markVideoReady = () => { videoReady = true; };
    const markPageReady = () => { pageReady = true; };

    if (heroVideo && !videoReady) {
      heroVideo.addEventListener('loadeddata', markVideoReady, { once: true });
      heroVideo.addEventListener('canplay', markVideoReady, { once: true });
      heroVideo.addEventListener('error', markVideoReady, { once: true });
    }
    if (!pageReady) {
      window.addEventListener('load', markPageReady, { once: true });
    }
    document.fonts?.ready?.then(() => setProgress(progress + 10));

    window.requestAnimationFrame(tickProgress);
    // Hard safety cap so slow networks never trap the visitor
    window.setTimeout(() => {
      if (!dismissed) {
        dismissed = true;
        finishLoading();
      }
    }, 3400);
  }

  /* ------------------------------------------------------------------
   * 3. Desktop "Our Solutions" dropdown menu
   * ------------------------------------------------------------------ */
  const dropdownWrap = document.querySelector('[data-dropdown]');
  if (dropdownWrap) {
    const trigger = dropdownWrap.querySelector('button[aria-controls]');
    const menu = document.getElementById(trigger.getAttribute('aria-controls'));

    const setDropdown = (open) => {
      trigger.setAttribute('aria-expanded', String(open));
      menu.hidden = !open;
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setDropdown(trigger.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', (e) => {
      const item = e.target.closest('[data-select-solution]');
      if (item && typeof selectSolution === 'function') {
        selectSolution(Number(item.dataset.selectSolution), true);
      }
      setDropdown(false);
    });

    document.addEventListener('click', (e) => {
      if (!dropdownWrap.contains(e.target)) setDropdown(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
        setDropdown(false);
        trigger.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
   * 4. Mobile navigation drawer
   * ------------------------------------------------------------------ */
  const mobileBtn = document.querySelector('.mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  if (mobileBtn && mobileDrawer) {
    const setDrawer = (open) => {
      mobileBtn.setAttribute('aria-expanded', String(open));
      mobileBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      mobileDrawer.hidden = !open;
    };

    mobileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDrawer(mobileBtn.getAttribute('aria-expanded') !== 'true');
    });

    mobileDrawer.addEventListener('click', (e) => {
      if (e.target.closest('a')) setDrawer(false);
    });

    document.addEventListener('click', (e) => {
      if (!mobileDrawer.hidden && !mobileDrawer.contains(e.target) && !mobileBtn.contains(e.target)) {
        setDrawer(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileDrawer.hidden) {
        setDrawer(false);
        mobileBtn.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
   * 5. Watch Showreel dialog (plays real Harshith.mp4 facility video)
   * ------------------------------------------------------------------ */
  const showreelBtn = document.getElementById('watch-showreel-btn');
  const showreelDialog = document.getElementById('showreel-dialog');
  const showreelVideo = document.getElementById('showreel-video');
  if (showreelBtn && showreelDialog && showreelVideo) {
    const stopShowreel = () => {
      showreelVideo.pause();
    };

    showreelBtn.addEventListener('click', () => {
      if (!showreelVideo.getAttribute('src') && showreelVideo.dataset.src) {
        showreelVideo.src = showreelVideo.dataset.src;
      }
      if (typeof showreelDialog.showModal === 'function') {
        showreelDialog.showModal();
        showreelVideo.play().catch(() => {});
      }
    });

    showreelDialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => showreelDialog.close());
    });

    showreelDialog.addEventListener('click', (e) => {
      if (e.target === showreelDialog) showreelDialog.close();
    });

    showreelDialog.addEventListener('close', stopShowreel);
  }

  /* ------------------------------------------------------------------
   * 6. Our Clients infinite marquee controls (pause / reverse)
   * ------------------------------------------------------------------ */
  const marqueeTrack = document.getElementById('clients-marquee-track');
  const toggleBtn = document.querySelector('[data-clients-toggle]');
  const reverseBtn = document.querySelector('[data-clients-reverse]');
  const clientsLive = document.getElementById('clients-live');
  if (marqueeTrack) {
    toggleBtn?.addEventListener('click', () => {
      const paused = marqueeTrack.classList.toggle('is-paused');
      if (clientsLive) clientsLive.textContent = paused ? 'Client logo scroll paused.' : 'Client logo scroll resumed.';
    });
    reverseBtn?.addEventListener('click', () => {
      marqueeTrack.classList.remove('is-paused');
      const rev = marqueeTrack.classList.toggle('is-reversed');
      if (clientsLive) clientsLive.textContent = rev ? 'Scrolling client logos right.' : 'Scrolling client logos left.';
    });
  }

  /* ------------------------------------------------------------------
   * 7. Our Solutions infinite auto-scroll carousel (2s per panel)
   * ------------------------------------------------------------------ */
  const solCarousel = document.getElementById('solutions-carousel');
  const solCards = [...document.querySelectorAll('.solution-card[data-solution-index]')];
  const solDots = [...document.querySelectorAll('[data-sol-dot]')];
  const solPrev = document.querySelector('[data-sol-prev]');
  const solNext = document.querySelector('[data-sol-next]');
  const solLive = document.getElementById('solutions-live');
  const solSection = document.getElementById('solutions');
  const solNames = [
    'Industrial Sheds & Warehouses',
    'Heavy Steel Structures',
    'Pre-Engineered Buildings (PEB)',
    'Bridges & Infrastructure',
    'Modular Villas & Resort Cottages',
  ];
  let activeSolution = 2;
  let solTimer = null;

  function selectSolution(index, userTriggered = false) {
    if (!solCards.length) return;
    const count = solCards.length;
    activeSolution = ((index % count) + count) % count;
    if (solCarousel) solCarousel.dataset.activeIndex = String(activeSolution);

    solCards.forEach((card) => {
      const idx = Number(card.dataset.solutionIndex);
      const slot = (idx - activeSolution + 2 + count) % count;
      card.dataset.slot = String(slot);
      card.classList.toggle('is-active', slot === 2);
    });

    solDots.forEach((dot, idx) => {
      const active = idx === activeSolution;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    if (userTriggered && solLive) {
      solLive.textContent = `Selected solution ${activeSolution + 1} of ${count}: ${solNames[activeSolution]}`;
    }
    if (userTriggered) restartSolTimer();
  }

  function startSolTimer() {
    if (prefersReduced || solTimer || !solCards.length) return;
    solTimer = window.setInterval(() => {
      selectSolution(activeSolution + 1, false);
    }, 2000);
  }

  function stopSolTimer() {
    if (solTimer) {
      window.clearInterval(solTimer);
      solTimer = null;
    }
  }

  function restartSolTimer() {
    stopSolTimer();
    startSolTimer();
  }

  if (solCards.length) {
    solPrev?.addEventListener('click', () => selectSolution(activeSolution - 1, true));
    solNext?.addEventListener('click', () => selectSolution(activeSolution + 1, true));

    solDots.forEach((dot) => {
      dot.addEventListener('click', () => selectSolution(Number(dot.dataset.solDot), true));
    });

    solCards.forEach((card) => {
      const idx = Number(card.dataset.solutionIndex);
      card.addEventListener('click', (e) => {
        if (idx !== activeSolution) {
          e.preventDefault();
          selectSolution(idx, true);
        }
      });
    });

    document.querySelectorAll('[data-solution-go]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.solutionGo);
        if (idx !== activeSolution) {
          selectSolution(idx, true);
        } else {
          const select = document.getElementById('project-type');
          if (select) {
            select.value = solNames[idx];
            select.dispatchEvent(new Event('change'));
          }
          document.getElementById('enquire')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    solSection?.addEventListener('mouseenter', stopSolTimer);
    solSection?.addEventListener('mouseleave', startSolTimer);
    solSection?.addEventListener('focusin', stopSolTimer);
    solSection?.addEventListener('focusout', startSolTimer);
    startSolTimer();
  }

  /* ------------------------------------------------------------------
   * 8. Scroll-triggered reveals (#projects dark-to-gray + blur clear,
   *    #why-us building pop -> glowing heading -> staggered glass cards)
   * ------------------------------------------------------------------ */
  const revealTargets = [
    document.getElementById('projects'),
    document.getElementById('why-us'),
  ].filter(Boolean);

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-revealed'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------
   * 9. Selected Projects — 6 real videos + 2 real site photos lightbox
   * ------------------------------------------------------------------ */
  const PROJECTS = [
    {
      num: '01',
      category: '01 / PRE-ENGINEERED BUILDINGS',
      title: 'Ganga Metco — Completed',
      subtitle: 'Completed industrial PEB warehouse — aerial drone view',
      badge: 'LIVE VIDEO • 01:34',
      src: 'assets/portfolio/ganga-metco-complete.mp4',
      poster: 'assets/portfolio/ganga-metco-complete-poster.jpg',
    },
    {
      num: '02',
      category: '02 / INDUSTRIAL BUILDINGS',
      title: 'Manufacturing facility',
      subtitle: 'Twin-bay white PEB plant complex — aerial view',
      badge: 'LIVE VIDEO • 01:38',
      src: 'assets/portfolio/manufacturing-complex.mp4',
      poster: 'assets/portfolio/manufacturing-complex-poster.jpg',
    },
    {
      num: '03',
      category: '03 / STRUCTURAL FABRICATION',
      title: 'Ganga Metco — Structural frame',
      subtitle: 'Steel erection, columns, and roof trusses in progress',
      badge: 'LIVE VIDEO • 01:41',
      src: 'assets/portfolio/ganga-metco-raw.mp4',
      poster: 'assets/portfolio/ganga-metco-raw-poster.jpg',
    },
    {
      num: '04',
      category: '04 / INDUSTRIAL PLANTS',
      title: 'Solar-ready industrial plant',
      subtitle: 'Large-span red & white manufacturing complex',
      badge: 'LIVE VIDEO • 01:39',
      src: 'assets/portfolio/red-factory-plant.mp4',
      poster: 'assets/portfolio/red-factory-plant-poster.jpg',
    },
    {
      num: '05',
      category: '05 / COMMERCIAL STRUCTURES',
      title: 'Commercial steel plaza',
      subtitle: 'Multi-storey steel building with red perforated facade',
      badge: 'LIVE VIDEO • 01:38',
      src: 'assets/portfolio/commercial-plaza.mp4',
      poster: 'assets/portfolio/commercial-plaza-poster.jpg',
    },
    {
      num: '06',
      category: '06 / IN-HOUSE FACILITY',
      title: 'Harshith fabrication plant',
      subtitle: 'Inside our welding line, cranes, and coated steel beams',
      badge: 'LIVE VIDEO • 01:39',
      src: 'assets/portfolio/harshith-facility.mp4',
      poster: 'assets/portfolio/harshith-facility-poster.jpg',
    },
  ];

  const projTabs = [...document.querySelectorAll('[data-project-tab]')];
  const projPanel = document.getElementById('project-viewer-panel');
  const projVideo = document.getElementById('project-video');
  const projPlayBtn = document.getElementById('project-play-overlay');
  const projCounter = document.getElementById('project-counter');
  const projBadge = document.getElementById('project-badge');
  const projCat = document.getElementById('project-cat-label');
  const projTitle = document.getElementById('project-viewer-title');
  const projSub = document.getElementById('project-viewer-sub');

  if (projTabs.length && projPanel && projVideo) {
    const resetOverlay = () => {
      projPanel.classList.remove('is-playing');
      projVideo.controls = false;
    };

    const startPlayback = () => {
      projPanel.classList.add('is-playing');
      projVideo.controls = true;
      projVideo.play().catch(() => {
        /* User can click native play if browser blocks playback. */
      });
    };

    projPlayBtn?.addEventListener('click', startPlayback);
    projVideo.addEventListener('ended', resetOverlay);

    const selectProject = (idx) => {
      const p = PROJECTS[idx];
      if (!p) return;

      projVideo.pause();
      resetOverlay();

      projTabs.forEach((tab, i) => {
        const active = i === idx;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });

      projPanel.setAttribute('aria-labelledby', `proj-tab-${idx}`);
      projCounter.textContent = `${p.num} / 0${PROJECTS.length}`;
      projBadge.textContent = p.badge;
      projCat.textContent = p.category;
      projTitle.textContent = p.title;
      projSub.textContent = p.subtitle;

      projVideo.poster = p.poster;
      projVideo.src = p.src;
      projVideo.load();
      projPlayBtn?.setAttribute('aria-label', `Play project video: ${p.title}`);
    };

    projTabs.forEach((tab) => {
      tab.addEventListener('click', () => selectProject(Number(tab.dataset.projectTab)));
    });
  }

  /* Lightbox for the 2 real site progress photos */
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCap = document.getElementById('lightbox-caption');
  if (lightbox && lightboxImg && lightboxCap) {
    document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        lightboxImg.src = btn.dataset.lightboxSrc;
        lightboxImg.alt = btn.dataset.lightboxCaption || 'Site progress photo';
        lightboxCap.textContent = btn.dataset.lightboxCaption || 'Site progress photo';
        if (typeof lightbox.showModal === 'function') lightbox.showModal();
      });
    });

    lightbox.querySelectorAll('[data-close-lightbox]').forEach((btn) => {
      btn.addEventListener('click', () => lightbox.close());
    });

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  /* ------------------------------------------------------------------
   * 10. Project enquiry form (validates; never fakes backend submission)
   * ------------------------------------------------------------------ */
  const enquiryForm = document.getElementById('enquiry-form');
  const formStatus = document.getElementById('form-status');
  const projectTypeSelect = document.getElementById('project-type');

  if (projectTypeSelect) {
    const syncSelectState = () => {
      const filled = projectTypeSelect.value !== '';
      projectTypeSelect.classList.toggle('has-value', filled);
      projectTypeSelect.closest('.select-wrap')?.classList.toggle('is-filled', filled);
    };
    projectTypeSelect.addEventListener('change', syncSelectState);
    syncSelectState();
  }

  if (enquiryForm && formStatus) {
    enquiryForm.querySelectorAll('input, textarea').forEach((el) => {
      el.addEventListener('input', () => el.classList.remove('is-invalid'));
    });

    enquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fullName = enquiryForm.fullName;
      const phone = enquiryForm.phone;
      const email = enquiryForm.email;
      const brief = enquiryForm.brief;

      const missing = [];
      [fullName, phone, brief].forEach((field) => {
        const ok = field.value.trim().length > 0;
        field.classList.toggle('is-invalid', !ok);
        if (!ok) missing.push(field.labels[0]?.textContent.replace('*', '').trim() || field.name);
      });

      let emailBad = false;
      if (email.value.trim() && !email.checkValidity()) {
        email.classList.add('is-invalid');
        emailBad = true;
      }

      if (missing.length || emailBad) {
        formStatus.className = 'form-status form-status--error';
        formStatus.hidden = false;
        const parts = [];
        if (missing.length) parts.push(`Please complete: ${missing.join(', ')}.`);
        if (emailBad) parts.push('Please enter a valid email address.');
        formStatus.textContent = parts.join(' ');
        return;
      }

      const subject = encodeURIComponent(
        `Project enquiry: ${enquiryForm.projectType.value || 'Steel / PEB Structure'}`
      );
      const bodyLines = [
        `Name: ${fullName.value.trim()}`,
        enquiryForm.company.value.trim() ? `Company: ${enquiryForm.company.value.trim()}` : null,
        `Phone: ${phone.value.trim()}`,
        email.value.trim() ? `Email: ${email.value.trim()}` : null,
        enquiryForm.projectType.value ? `Project type: ${enquiryForm.projectType.value}` : null,
        enquiryForm.location.value.trim() ? `Location: ${enquiryForm.location.value.trim()}` : null,
        '',
        'Project brief:',
        brief.value.trim(),
      ].filter((line) => line !== null);
      const mailto = `mailto:sales@harshithmanufacturers.com?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;

      formStatus.className = 'form-status form-status--info';
      formStatus.hidden = false;
      formStatus.innerHTML = '';
      const msg = document.createTextNode(
        'Online submission isn’t connected yet — no enquiry was sent. Call +91 82797 52106 / +91 90272 36868 or '
      );
      const link = document.createElement('a');
      link.href = mailto;
      link.textContent = 'open this enquiry in your email app';
      formStatus.append(msg, link, document.createTextNode('.'));
    });
  }
})();
