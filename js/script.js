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

// Quote estimator rules.
// Services listed in REBUILD_INCLUDES are already covered by a full bike rebuild,
// so they are not added to the total when the rebuild is selected.
// Any other service stays priced separately. Names must match the checkbox values.
const REBUILD_SERVICE = 'Full bike rebuild';
const REBUILD_INCLUDES = [
  'Puncture repair',
  'Tyre & tube replacement',
  'Brake overhaul',
  'Basic tune-up'
];

// Matches the generated estimate line so it can be replaced instead of duplicated.
const ESTIMATE_LINE_PATTERN = /^Estimate: .* \(from GH₵ \d+\)$/;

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
// 8. Quote Estimator
// --------------------------------------------------------------------------
function getChosenServices(checkboxes) {
  const chosen = [];
  for (let i = 0; i < checkboxes.length; i++) {
    if (checkboxes[i].checked) {
      chosen.push(checkboxes[i]);
    }
  }
  return chosen;
}

function isServiceChosen(chosen, serviceName) {
  for (let i = 0; i < chosen.length; i++) {
    if (chosen[i].value === serviceName) {
      return true;
    }
  }
  return false;
}

// Services already covered by the full rebuild (empty when no rebuild is chosen)
function getIncludedServices(chosen) {
  const included = [];
  if (isServiceChosen(chosen, REBUILD_SERVICE) === false) {
    return included;
  }

  for (let i = 0; i < chosen.length; i++) {
    if (REBUILD_INCLUDES.includes(chosen[i].value)) {
      included.push(chosen[i]);
    }
  }
  return included;
}

// Services that actually count towards the total
function getBilledServices(chosen) {
  const hasRebuild = isServiceChosen(chosen, REBUILD_SERVICE);
  const hasTyreReplacement = isServiceChosen(chosen, 'Tyre & tube replacement');
  const billed = [];

  for (let i = 0; i < chosen.length; i++) {
    const serviceName = chosen[i].value;

    if (hasRebuild && REBUILD_INCLUDES.includes(serviceName)) {
      continue;
    }

    if (serviceName === 'Puncture repair' && hasTyreReplacement) {
      continue;
    }

    billed.push(chosen[i]);
  }

  return billed;
}

function calculateTotal(chosen) {
  const billed = getBilledServices(chosen);
  let total = 0;

  for (let i = 0; i < billed.length; i++) {
    total = total + Number(billed[i].dataset.price);
  }

  return total;
}

function joinServiceNames(services, separator) {
  let names = '';
  for (let i = 0; i < services.length; i++) {
    if (i > 0) {
      names = names + separator;
    }
    names = names + services[i].value;
  }
  return names;
}

function getEstimateNote(chosen) {
  const hasRebuild = isServiceChosen(chosen, REBUILD_SERVICE);
  const included = getIncludedServices(chosen);
  let note = '';

  if (included.length > 0) {
    note =
      note +
      'The full rebuild already covers ' +
      joinServiceNames(included, ', ') +
      ', so ' +
      (included.length === 1 ? 'it is' : 'they are') +
      ' not added to the price. ';
  }

  if (
    hasRebuild === false &&
    isServiceChosen(chosen, 'Puncture repair') &&
    isServiceChosen(chosen, 'Tyre & tube replacement')
  ) {
    note = note + 'Puncture repair is not counted, because a new tube replaces the patch. ';
  }

  if (hasRebuild) {
    const extras = [];
    const billed = getBilledServices(chosen);
    for (let i = 0; i < billed.length; i++) {
      if (billed[i].value !== REBUILD_SERVICE) {
        extras.push(billed[i]);
      }
    }

    if (extras.length > 0) {
      note = note + 'Priced separately: ' + joinServiceNames(extras, ', ') + '. ';
    }

    if (chosen.length > 1) {
      note = note + 'Kwame will confirm what is needed.';
    }
  }

  return note.trim();
}

function getMostExpensiveService(chosen) {
  const billed = getBilledServices(chosen);
  const candidates = billed.length > 0 ? billed : chosen;
  let mostExpensive = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (Number(candidates[i].dataset.price) > Number(mostExpensive.dataset.price)) {
      mostExpensive = candidates[i];
    }
  }
  return mostExpensive;
}

function getEstimateLine(chosen, total) {
  const serviceNames = joinServiceNames(getBilledServices(chosen), ' + ');
  return 'Estimate: ' + serviceNames + ' (from GH₵ ' + total + ')';
}

// Replace the generated estimate line in the notes, keeping anything the customer typed
function mergeEstimateIntoNotes(currentNotes, estimateLine) {
  const lines = currentNotes.split('\n');
  const result = [];
  let replaced = false;

  for (let i = 0; i < lines.length; i++) {
    if (ESTIMATE_LINE_PATTERN.test(lines[i].trim())) {
      if (replaced === false) {
        result.push(estimateLine);
        replaced = true;
      }
      continue;
    }
    result.push(lines[i]);
  }

  if (replaced === false) {
    result.push(estimateLine);
  }

  return result.join('\n').trim();
}

function initQuoteEstimator() {
  const checkboxes = document.querySelectorAll('input[name="estimate-service"]');
  const totalText = document.querySelector('#estimate-total');
  const summaryText = document.querySelector('#estimate-summary');
  const applyButton = document.querySelector('#estimate-apply');
  const serviceSelect = document.querySelector('#service-select');
  const notesInput = document.querySelector('#repair-notes');

  if (checkboxes.length === 0) {
    return;
  }

  function updateEstimate() {
    const chosen = getChosenServices(checkboxes);
    const total = calculateTotal(chosen);

    totalText.textContent = 'GH₵ ' + total;

    if (chosen.length === 0) {
      summaryText.textContent = 'Tick at least one repair to see a starting price.';
      applyButton.disabled = true;
      return;
    }

    let repairWord = 'repairs';
    if (chosen.length === 1) {
      repairWord = 'repair';
    }

    let summary =
      'Starting from GH₵ ' +
      total +
      ' for ' +
      chosen.length +
      ' ' +
      repairWord +
      '. The final price is confirmed after inspection.';

    const note = getEstimateNote(chosen);
    if (note !== '') {
      summary = summary + ' ' + note;
    }

    summaryText.textContent = summary;
    applyButton.disabled = false;
  }

  for (let i = 0; i < checkboxes.length; i++) {
    checkboxes[i].addEventListener('change', updateEstimate);
  }

  applyButton.addEventListener('click', function () {
    const chosen = getChosenServices(checkboxes);
    if (chosen.length === 0) {
      return;
    }

    const mainService = getMostExpensiveService(chosen);
    serviceSelect.value = mainService.value;
    serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));

    const estimateLine = getEstimateLine(chosen, calculateTotal(chosen));
    notesInput.value = mergeEstimateIntoNotes(notesInput.value.trim(), estimateLine);
    notesInput.dispatchEvent(new Event('input', { bubbles: true }));

    notesInput.focus();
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
  initQuoteEstimator();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
