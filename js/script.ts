import { initRepairForm } from './repair-form.js';
import { renderCatalogue } from './render-catalogue.js';

// ==========================================================================
// Wheelhouse Bike Repair — Interactive Behaviour & Lead Generation
// Kumasi, Ghana | Accessible, Mobile-First TypeScript
// ==========================================================================

const CONTACT = {
  whatsappInternational: '233244000001', // Displayed on site as 0244 000 001.
  phoneDisplay: '0322 000 000',
  email: 'wheelhouse@email.com'
};

const REBUILD_SERVICE = 'Full bike rebuild';
const REBUILD_INCLUDES = [
  'Puncture repair',
  'Tyre & tube replacement',
  'Brake overhaul',
  'Basic tune-up'
];

const ESTIMATE_LINE_PATTERN = /^Estimate: .* \(from GH₵ \d+\)$/;

// --------------------------------------------------------------------------
// 1. Mobile Navigation Menu
// --------------------------------------------------------------------------
function initNavigation() {
  const menuToggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
  const mainNav = document.querySelector<HTMLElement>('#main-nav');
  const header = document.querySelector<HTMLElement>('.site-header');

  if (!menuToggle || !mainNav) return;

  const setMenuState = (open: boolean) => {
    mainNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenuState(!isOpen);
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuState(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
      setMenuState(false);
      menuToggle.focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (
      mainNav.classList.contains('is-open') &&
      header &&
      !header.contains(e.target as Node | null)
    ) {
      setMenuState(false);
    }
  });

  if (header) {
    header.addEventListener('focusout', (event) => {
      if (event.relatedTarget === null) return;
      if (!header.contains(event.relatedTarget as Node)) setMenuState(false);
    });
  }
  window.matchMedia('(min-width: 851px)').addEventListener('change', (event) => {
    if (event.matches) setMenuState(false);
  });
}

// --------------------------------------------------------------------------
// 2. Problem Selector & Service Filter (EE01 Create Criterion)
// --------------------------------------------------------------------------
function initServiceFilter() {
  const problemButtons = document.querySelectorAll<HTMLButtonElement>('.problem-card');
  const serviceCards = Array.from(document.querySelectorAll<HTMLElement>('.service-card'));
  const filterNote = document.querySelector<HTMLElement>('#filter-note');
  const resetBtn = document.querySelector<HTMLButtonElement>('#reset-services');
  const servicesSection = document.querySelector<HTMLElement>('#services');
  const servicesHeading = document.querySelector<HTMLElement>('#services-title');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;

  if (!problemButtons.length || !serviceCards.length) return;

  const categoryNames: Record<string, string> = {
    tyre: 'Flat tyre',
    brakes: 'Brake trouble',
    gears: 'Slipping gears',
    tuneup: 'General maintenance'
  };

  function applyFilter(category: string, clickedButton: HTMLButtonElement | null) {
    clearTimeout(noteTimer);
    clearTimeout(scrollTimer);
    const isCurrentlyActive =
      clickedButton && clickedButton.getAttribute('aria-pressed') === 'true';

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

        noteTimer = setTimeout(() => {
          if (!document.querySelector('.problem-card[aria-pressed="true"]')) {
            filterNote.hidden = true;
          }
        }, 3000);
      }
      return;
    }

    // Filter to selected category
    const matchedCards: HTMLElement[] = [];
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
        const header = document.querySelector<HTMLElement>('.site-header');
        const mobileCta = document.querySelector<HTMLElement>('.mobile-cta');
        const sectionHead = servicesSection.querySelector<HTMLElement>('.section-head');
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
      applyFilter(button.dataset.filter ?? '', button);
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
  const serviceSelect = document.querySelector<HTMLSelectElement>('#service-select');
  const serviceLinks = document.querySelectorAll<HTMLAnchorElement>('a[data-service]');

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
  const heroPhoto = document.querySelector<HTMLImageElement>('.hero-photo');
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
  const backToTopBtn = document.querySelector<HTMLElement>('#back-to-top');
  if (!backToTopBtn) return;

  const toggleButton = () => {
    const shouldShow = window.scrollY > 350;
    backToTopBtn.classList.toggle('is-visible', shouldShow);
  };

  window.addEventListener('scroll', toggleButton, { passive: true });
  toggleButton();

  backToTopBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: isReduced ? 'auto' : 'smooth'
    });

    const topTarget = document.querySelector<HTMLElement>('#top') || document.body;
    if (topTarget) {
      topTarget.setAttribute('tabindex', '-1');
      topTarget.focus({ preventScroll: true });
    }
  });
}

// --------------------------------------------------------------------------
// 8. Quote Estimator
// --------------------------------------------------------------------------
function getChosenServices(checkboxes: NodeListOf<HTMLInputElement>): HTMLInputElement[] {
  return Array.from(checkboxes).filter((checkbox) => checkbox.checked);
}

function isServiceChosen(chosen: HTMLInputElement[], serviceName: string): boolean {
  return chosen.some((service) => service.value === serviceName);
}

function getIncludedServices(chosen: HTMLInputElement[]): HTMLInputElement[] {
  if (isServiceChosen(chosen, REBUILD_SERVICE) === false) {
    return [];
  }
  return chosen.filter((service) => REBUILD_INCLUDES.includes(service.value));
}

function getBilledServices(chosen: HTMLInputElement[]): HTMLInputElement[] {
  const hasRebuild = isServiceChosen(chosen, REBUILD_SERVICE);
  const hasTyreReplacement = isServiceChosen(chosen, 'Tyre & tube replacement');

  return chosen.filter((service) => {
    if (hasRebuild && REBUILD_INCLUDES.includes(service.value)) return false;
    return !(service.value === 'Puncture repair' && hasTyreReplacement);
  });
}

function calculateTotal(chosen: HTMLInputElement[]): number {
  return getBilledServices(chosen).reduce(
    (total, service) => total + Number(service.dataset.price),
    0
  );
}

function joinServiceNames(services: HTMLInputElement[], separator: string): string {
  return services.map((service) => service.value).join(separator);
}

function getEstimateNote(chosen: HTMLInputElement[]): string {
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
    const extras = getBilledServices(chosen).filter((service) => service.value !== REBUILD_SERVICE);

    if (extras.length > 0) {
      note = note + 'Priced separately: ' + joinServiceNames(extras, ', ') + '. ';
    }

    if (chosen.length > 1) {
      note = note + 'Kwame will confirm what is needed.';
    }
  }

  return note.trim();
}

function getMostExpensiveService(chosen: HTMLInputElement[]): HTMLInputElement {
  const billed = getBilledServices(chosen);
  const candidates = billed.length > 0 ? billed : chosen;
  return candidates.reduce((mostExpensive, service) =>
    Number(service.dataset.price) > Number(mostExpensive.dataset.price) ? service : mostExpensive
  );
}

function getEstimateLine(chosen: HTMLInputElement[], total: number): string {
  const serviceNames = joinServiceNames(getBilledServices(chosen), ' + ');
  return 'Estimate: ' + serviceNames + ' (from GH₵ ' + total + ')';
}

function mergeEstimateIntoNotes(currentNotes: string, estimateLine: string): string {
  const result: string[] = [];
  let replaced = false;

  for (const line of currentNotes.split('\n')) {
    if (ESTIMATE_LINE_PATTERN.test(line.trim())) {
      if (replaced === false) {
        result.push(estimateLine);
        replaced = true;
      }
      continue;
    }
    result.push(line);
  }

  if (replaced === false) {
    result.push(estimateLine);
  }

  return result.join('\n').trim();
}

function initQuoteEstimator() {
  const checkboxes = document.querySelectorAll<HTMLInputElement>('input[name="estimate-service"]');
  const totalText = document.querySelector<HTMLElement>('#estimate-total');
  const summaryText = document.querySelector<HTMLElement>('#estimate-summary');
  const applyButton = document.querySelector<HTMLButtonElement>('#estimate-apply');
  const serviceSelect = document.querySelector<HTMLSelectElement>('#service-select');
  const notesInput = document.querySelector<HTMLTextAreaElement>('#repair-notes');

  if (
    checkboxes.length === 0 ||
    !totalText ||
    !summaryText ||
    !applyButton ||
    !serviceSelect ||
    !notesInput
  ) {
    return;
  }

  const updateEstimate = () => {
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
  };

  checkboxes.forEach((checkbox) => checkbox.addEventListener('change', updateEstimate));

  applyButton.addEventListener('click', () => {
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
  renderCatalogue();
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
