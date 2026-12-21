import { initRepairForm } from './repair-form.ts';
import { initPriceUpdateForm } from './price-update.ts';
import { renderWorkshop } from './render-workshop.ts';
import { workshop } from './data/workshop.ts';
import { buildQuoteSummary, formatGhs, priceForBike } from './quote.ts';
import { BIKE_TYPES, SERVICE_IDS } from './types/workshop.ts';
import type { BikeSelection, CategoryId, Service, ServiceId } from './types/workshop.ts';
import type { QuoteLine } from './quote.ts';

// ==========================================================================
// Wheelhouse Bike Repair — Interactive Behaviour & Lead Generation
// Kumasi, Ghana | Accessible, Mobile-First TypeScript
// ==========================================================================

const CONTACT = {
  whatsappInternational: '233244000001', // Displayed on site as 0244 000 001.
  phoneDisplay: '0322 000 000',
  email: 'wheelhouse@email.com'
};

function requiredElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Required page element is missing: ${selector}`);
  return element;
}

function isServiceId(value: string): value is ServiceId {
  return (SERVICE_IDS as readonly string[]).includes(value);
}

function isBikeSelection(value: string): value is BikeSelection {
  return value === 'other' || (BIKE_TYPES as readonly string[]).includes(value);
}

function isCategoryId(value: string | undefined): value is CategoryId {
  return value !== undefined && Object.hasOwn(workshop.categoryLabels, value);
}

// --------------------------------------------------------------------------
// 1. Mobile Navigation Menu
// --------------------------------------------------------------------------
function initNavigation() {
  const menuToggle = requiredElement<HTMLButtonElement>('.menu-toggle');
  const mainNav = requiredElement<HTMLElement>('#main-nav');
  const header = requiredElement<HTMLElement>('.site-header');

  function setMenuState(open: boolean): void {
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
    if (
      mainNav.classList.contains('is-open') &&
      e.target instanceof Node &&
      !header.contains(e.target)
    ) {
      setMenuState(false);
    }
  });

  header.addEventListener('focusout', (event) => {
    const next = (event as FocusEvent).relatedTarget;
    if (next === null) return;
    if (next instanceof Node && !header.contains(next)) setMenuState(false);
  });
  window.matchMedia('(min-width: 851px)').addEventListener('change', (event) => {
    if (event.matches) setMenuState(false);
  });
}

// --------------------------------------------------------------------------
// 2. Problem Selector & Service Filter (EE01 Create Criterion)
// --------------------------------------------------------------------------
function initServiceFilter() {
  const problemButtons = document.querySelectorAll<HTMLButtonElement>('.problem-card');
  const serviceCards = [...document.querySelectorAll<HTMLElement>('.service-card')];
  const filterNote = requiredElement<HTMLElement>('#filter-note');
  const resetBtn = requiredElement<HTMLButtonElement>('#reset-services');
  const servicesSection = requiredElement<HTMLElement>('#services');
  const servicesHeading = requiredElement<HTMLElement>('#services-title');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;

  if (!problemButtons.length || !serviceCards.length) return;

  const categoryNames = workshop.categoryLabels;

  function applyFilter(
    category: CategoryId | 'all',
    clickedButton: HTMLButtonElement | null
  ): void {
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
      if (isCategoryId(button.dataset.filter)) applyFilter(button.dataset.filter, button);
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
  const serviceSelect = requiredElement<HTMLSelectElement>('#service-select');
  const serviceLinks = document.querySelectorAll<HTMLAnchorElement>('a[data-service]');

  if (!serviceSelect || !serviceLinks.length) return;

  serviceLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetService = link.dataset.service;
      if (targetService) {
        serviceSelect.value = targetService;
        serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
        if (link.dataset.inspectionTitle && link.dataset.inspectionReason)
          document.dispatchEvent(
            new CustomEvent('guide:inspection-selected', {
              detail: {
                title: link.dataset.inspectionTitle,
                reason: link.dataset.inspectionReason
              }
            })
          );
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
  const backToTopBtn = requiredElement<HTMLButtonElement>('#back-to-top');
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

    const topTarget = document.querySelector<HTMLElement>('#top') || document.body;
    if (topTarget) {
      topTarget.setAttribute('tabindex', '-1');
      topTarget.focus({ preventScroll: true });
    }
  });
}

// --------------------------------------------------------------------------
// 8. Bike-aware quote and enquiry builder
// --------------------------------------------------------------------------
function initQuoteEstimator() {
  const bikeSelect = requiredElement<HTMLSelectElement>('#estimate-bike');
  const checkboxes = [
    ...document.querySelectorAll<HTMLInputElement>('input[name="estimate-service"]')
  ];
  const totalText = requiredElement<HTMLElement>('#estimate-total');
  const summaryText = requiredElement<HTMLElement>('#estimate-summary');
  const breakdown = requiredElement<HTMLElement>('#estimate-breakdown');
  const applyButton = requiredElement<HTMLButtonElement>('#estimate-apply');
  const serviceSelect = requiredElement<HTMLSelectElement>('#service-select');
  const notesInput = requiredElement<HTMLTextAreaElement>('#repair-notes');

  const saved: unknown = (() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem('wheelhouse-repair-draft-v1') || 'null');
      return draft?.quoteDraft ?? draft?.quote;
    } catch {
      return null;
    }
  })();
  if (
    saved !== null &&
    typeof saved === 'object' &&
    'bikeType' in saved &&
    typeof saved.bikeType === 'string' &&
    isBikeSelection(saved.bikeType)
  ) {
    bikeSelect.value = saved.bikeType;
    if ('selectedIds' in saved && Array.isArray(saved.selectedIds)) {
      const restoredIds: unknown[] = saved.selectedIds;
      checkboxes.forEach((box) => {
        box.checked = restoredIds.includes(box.value);
      });
    }
  }

  function selectedIds(): ServiceId[] {
    return checkboxes
      .filter((box) => box.checked)
      .map((box) => box.value)
      .filter(isServiceId);
  }

  function updateEstimate(changed = false) {
    if (changed)
      document.dispatchEvent(
        new CustomEvent('quote:changed', {
          detail: {
            bikeType: isBikeSelection(bikeSelect.value) ? bikeSelect.value : '',
            selectedIds: selectedIds()
          }
        })
      );
    const bikeType = isBikeSelection(bikeSelect.value) ? bikeSelect.value : null;
    for (const checkbox of checkboxes) {
      const optionPrice = checkbox.closest('label')?.querySelector<HTMLElement>('strong');
      if (!optionPrice || !isServiceId(checkbox.value))
        throw new Error('A quote option is missing its service or price label');
      if (!bikeType) {
        optionPrice.textContent = optionPrice.dataset.defaultPrice ?? '';
        continue;
      }
      const service: Service = workshop.services[checkbox.value];
      const price = priceForBike(service, bikeType);
      optionPrice.textContent =
        typeof price === 'number'
          ? `${service.pricing.kind === 'fixed' ? 'From ' : ''}${formatGhs(price)}`
          : price === 'inspection'
            ? 'After inspection'
            : price === 'not-offered'
              ? 'Not offered'
              : 'Bike check needed';
    }
    breakdown.replaceChildren();
    const selected = selectedIds();
    if (!isBikeSelection(bikeSelect.value) || !selected.length) {
      totalText.textContent = '—';
      summaryText.textContent = 'Choose your bike type and repairs to see an honest breakdown.';
      applyButton.disabled = true;
      return;
    }
    const quote = buildQuoteSummary(selected, bikeSelect.value);
    totalText.textContent =
      quote.pricedSubtotalPesewas === null
        ? 'No priced work yet'
        : formatGhs(quote.pricedSubtotalPesewas);
    const unpriced = quote.lines.filter((line) =>
      ['inspection', 'bike-check', 'not-offered'].includes(line.kind)
    ).length;
    summaryText.textContent = unpriced
      ? 'The subtotal covers priced work only. Other items need Kwame to check the bike or cannot be offered for this bike type.'
      : 'All selected work has a listed price. Kwame will confirm the final work and price.';
    quote.lines.forEach((line) => {
      const item = document.createElement('li');
      const name = workshop.services[line.serviceId].name;
      if (line.kind === 'priced')
        item.textContent =
          name + ': ' + formatGhs(line.amountPesewas) + (line.reason ? ' — ' + line.reason : '');
      if (line.kind === 'inspection')
        item.textContent = name + ': Priced after inspection. ' + line.reason;
      if (line.kind === 'bike-check')
        item.textContent = name + ': Bike check needed before pricing.';
      if (line.kind === 'not-offered')
        item.textContent = name + ': Not offered for this bike type.';
      if (line.kind === 'included')
        item.textContent = name + ': Included in ' + workshop.services[line.includedBy].name + '.';
      breakdown.append(item);
    });
    applyButton.disabled = false;
  }

  bikeSelect.addEventListener('change', () => updateEstimate(true));
  checkboxes.forEach((box) => box.addEventListener('change', () => updateEstimate(true)));
  document.addEventListener('quote:clear', () => {
    bikeSelect.value = '';
    checkboxes.forEach((box) => {
      box.checked = false;
    });
    updateEstimate();
  });
  applyButton.addEventListener('click', () => {
    const selected = selectedIds();
    if (!isBikeSelection(bikeSelect.value) || !selected.length) return;
    const quote = buildQuoteSummary(selected, bikeSelect.value);
    const main =
      quote.lines
        .filter((line): line is Extract<QuoteLine, { kind: 'priced' }> => line.kind === 'priced')
        .sort((a, b) => b.amountPesewas - a.amountPesewas)[0] ||
      quote.lines.find((line) => line.kind !== 'included');
    if (main) {
      serviceSelect.value = workshop.services[main.serviceId].name;
      serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    document.dispatchEvent(
      new CustomEvent('quote:applied', {
        detail: { bikeType: bikeSelect.value, selectedIds: selected }
      })
    );
    notesInput.focus();
  });
  updateEstimate();
}

// --------------------------------------------------------------------------
// Initialize All Behaviors
// --------------------------------------------------------------------------
function init() {
  renderWorkshop();
  initNavigation();
  initServiceFilter();
  initServicePreselection();
  initRepairForm(CONTACT);
  initHeroFallback();
  initYear();
  initBackToTop();
  initQuoteEstimator();
  initPriceUpdateForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
