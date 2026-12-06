import { initRepairForm } from './repair-form.js';

// ==========================================================================
// Wheelhouse Bike Repair — Interactive Behaviour & Lead Generation
// Kumasi, Ghana | Accessible, Mobile-First JavaScript
// ==========================================================================

const CONTACT = {
  whatsappInternational: '233244000001', // Displayed on site as 0244 000 001.
  phoneDisplay: '0322 000 000',
  email: 'wheelhouse@email.com'
};

// --------------------------------------------------------------------------
// 1. Mobile Navigation Menu
// --------------------------------------------------------------------------
function initNavigation() {
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('#main-nav');
  const header = document.querySelector('.site-header');

  if (!menuToggle || !mainNav) return;

  function setMenuState(open) {
    mainNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenuState(!isOpen);
  });

  // Close when selecting any nav link
  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuState(false));
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
      setMenuState(false);
      menuToggle.focus();
    }
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (mainNav.classList.contains('is-open') && header && !header.contains(e.target)) {
      setMenuState(false);
    }
  });

  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget === null) return;
    if (!header.contains(event.relatedTarget)) setMenuState(false);
  });
  window.matchMedia('(min-width: 851px)').addEventListener('change', (event) => {
    if (event.matches) setMenuState(false);
  });
}

// --------------------------------------------------------------------------
// 2. Problem Selector & Service Filter (EE01 Create Criterion)
// --------------------------------------------------------------------------
function initServiceFilter() {
  const problemButtons = document.querySelectorAll('.problem-card');
  const serviceCards = [...document.querySelectorAll('.service-card')];
  const filterNote = document.querySelector('#filter-note');
  const resetBtn = document.querySelector('#reset-services');
  const servicesSection = document.querySelector('#services');
  const servicesHeading = document.querySelector('#services-title');
  let noteTimer;
  let scrollTimer;

  if (!problemButtons.length || !serviceCards.length) return;

  const categoryNames = {
    tyre: 'Flat tyre',
    brakes: 'Brake trouble',
    gears: 'Slipping gears',
    tuneup: 'General maintenance'
  };

  function applyFilter(category, clickedButton) {
    clearTimeout(noteTimer);
    clearTimeout(scrollTimer);
    const isCurrentlyActive =
      clickedButton && clickedButton.getAttribute('aria-pressed') === 'true';

    // Toggle off if clicking the already active button
    if (isCurrentlyActive || category === 'all') {
      serviceCards.forEach((card) => {
        card.hidden = false;
        card.classList.remove('filter-highlight');
      });

      problemButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', 'false');
      });
      if (resetBtn) resetBtn.hidden = true;

      if (filterNote) {
        filterNote.hidden = false;
        filterNote.textContent = `Showing all ${serviceCards.length} services.`;
        // Hide after short duration or keep clear
        noteTimer = setTimeout(() => {
          if (!document.querySelector('.problem-card[aria-pressed="true"]')) {
            filterNote.hidden = true;
          }
        }, 3000);
      }
      return;
    }

    // Filter to selected category
    const matchedCards = [];
    serviceCards.forEach((card) => {
      const isMatch = card.dataset.category === category;
      card.hidden = !isMatch;
      card.classList.remove('filter-highlight');
      if (isMatch) matchedCards.push(card);
    });
    const matchCount = matchedCards.length;
    const lastMatchedCard = matchedCards[matchCount - 1] || null;

    problemButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn === clickedButton ? 'true' : 'false');
    });
    if (resetBtn) resetBtn.hidden = false;

    if (filterNote) {
      filterNote.hidden = false;
      const label = categoryNames[category] || category;
      const noun = matchCount === 1 ? 'service' : 'services';
      filterNote.textContent = `Showing ${matchCount} matching ${noun} for ${label}. Select “View all services” to see every option.`;
    }

    if (servicesSection) {
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTimer = setTimeout(() => {
        const header = document.querySelector('.site-header');
        const mobileCta = document.querySelector('.mobile-cta');
        const sectionHead = servicesSection.querySelector('.section-head');
        const headerHeight = header ? header.getBoundingClientRect().height : 0;
        const ctaVisible = mobileCta && window.getComputedStyle(mobileCta).display !== 'none';
        const ctaHeight = ctaVisible ? mobileCta.getBoundingClientRect().height : 0;

        const minTop = headerHeight + 20;
        const usableBottom = window.innerHeight - ctaHeight - 24;
        const headTop =
          (sectionHead || servicesSection).getBoundingClientRect().top + window.scrollY;
        const anchorEl =
          filterNote && !filterNote.hidden ? filterNote : matchedCards[0] || servicesSection;
        const anchorTop = anchorEl.getBoundingClientRect().top + window.scrollY;
        const resultBottom =
          (lastMatchedCard || anchorEl).getBoundingClientRect().bottom + window.scrollY;

        const idealScrollY = headTop - minTop;
        const fitCardScrollY = resultBottom - usableBottom;
        const maxFilterScrollY = anchorTop - minTop;
        const targetScrollY = Math.max(
          0,
          Math.min(maxFilterScrollY, Math.max(idealScrollY, fitCardScrollY))
        );

        window.scrollTo({
          top: targetScrollY,
          behavior: isReduced ? 'auto' : 'smooth'
        });

        if (!isReduced) {
          matchedCards.forEach((card) => {
            card.classList.remove('filter-highlight');
            void card.offsetWidth;
            card.classList.add('filter-highlight');
          });
        }
      }, 60);
    }
  }

  problemButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyFilter(button.dataset.filter, button);
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      applyFilter('all', null);
      servicesHeading?.focus({ preventScroll: true });
    });
  }
}

// --------------------------------------------------------------------------
// 3. Service Card to Booking Pre-selection
// --------------------------------------------------------------------------
function initServicePreselection() {
  const serviceSelect = document.querySelector('#service-select');
  const serviceLinks = document.querySelectorAll('a[data-service]');

  if (!serviceSelect || !serviceLinks.length) return;

  serviceLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetService = link.dataset.service;
      if (targetService) {
        serviceSelect.value = targetService;
        serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        serviceSelect.classList.remove('has-error');
        serviceSelect.removeAttribute('aria-invalid');
        const serviceError = document.querySelector('#service-error');
        if (serviceError) serviceError.textContent = '';
      }
    });
  });
}

// --------------------------------------------------------------------------
// 5. Hero Image Offline Fallback Handler
// --------------------------------------------------------------------------
function initHeroFallback() {
  const heroPhoto = document.querySelector('.hero-photo');
  if (!heroPhoto) return;

  const showFallback = () => {
    heroPhoto.style.display = 'none';
  };
  heroPhoto.addEventListener('error', showFallback);
  if (heroPhoto.complete && heroPhoto.naturalWidth === 0) showFallback();
}

// --------------------------------------------------------------------------
// 6. Dynamic Year
// --------------------------------------------------------------------------
function initYear() {
  const yearEl = document.querySelector('#year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

// --------------------------------------------------------------------------
// 7. Floating Back to Top Button (Accessible Keyboard Navigation & Scroll)
// --------------------------------------------------------------------------
function initBackToTop() {
  const backToTopBtn = document.querySelector('#back-to-top');
  if (!backToTopBtn) return;

  function toggleButton() {
    const shouldShow = window.scrollY > 350;
    backToTopBtn.classList.toggle('is-visible', shouldShow);
  }

  window.addEventListener('scroll', toggleButton, { passive: true });
  toggleButton();

  backToTopBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: isReduced ? 'auto' : 'smooth'
    });

    const topTarget = document.querySelector('#top') || document.body;
    if (topTarget) {
      topTarget.setAttribute('tabindex', '-1');
      topTarget.focus({ preventScroll: true });
    }
  });
}

// --------------------------------------------------------------------------
// Initialize All Behaviors
// --------------------------------------------------------------------------
function init() {
  initNavigation();
  initServiceFilter();
  initServicePreselection();
  initRepairForm(CONTACT);
  initHeroFallback();
  initYear();
  initBackToTop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
