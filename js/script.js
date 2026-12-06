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
}

// --------------------------------------------------------------------------
// 2. Problem Selector & Service Filter (EE01 Create Criterion)
// --------------------------------------------------------------------------
function initServiceFilter() {
  const problemButtons = document.querySelectorAll('.problem-card');
  const serviceCards = [...document.querySelectorAll('.service-card')];
  const filterNote = document.querySelector('#filter-note');
  const resetBtn = document.querySelector('#reset-services');

  if (!problemButtons.length || !serviceCards.length) return;

  const categoryNames = {
    tyre: 'Flat tyre',
    brakes: 'Brake trouble',
    gears: 'Slipping gears',
    tuneup: 'General maintenance'
  };

  function applyFilter(category, clickedButton) {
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

      if (filterNote) {
        filterNote.hidden = false;
        filterNote.textContent = `Showing all ${serviceCards.length} services.`;
        // Hide after short duration or keep clear
        setTimeout(() => {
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

    if (filterNote) {
      filterNote.hidden = false;
      const label = categoryNames[category] || category;
      const noun = matchCount === 1 ? 'service' : 'services';
      filterNote.textContent = `Showing ${matchCount} matching ${noun} for ${label}. Select “View all services” to see every option.`;
    }

    // Scroll smoothly so both the filter status and full matching service card stay comfortably framed
    const servicesSection = document.querySelector('#services');
    if (servicesSection) {
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => {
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
      if (problemButtons.length > 0) {
        problemButtons[0].focus();
      }
    });
  }
}

// --------------------------------------------------------------------------
// 3. Service Card to Booking Pre-selection
// --------------------------------------------------------------------------
function initServicePreselection() {
  const serviceSelect = document.querySelector('#service-select');
  const serviceLinks = document.querySelectorAll('.service-link');

  if (!serviceSelect || !serviceLinks.length) return;

  serviceLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetService = link.dataset.service;
      if (targetService) {
        serviceSelect.value = targetService;
        serviceSelect.classList.remove('has-error');
        serviceSelect.removeAttribute('aria-invalid');
        const serviceError = document.querySelector('#service-error');
        if (serviceError) serviceError.textContent = '';
      }
    });
  });
}

// --------------------------------------------------------------------------
// 4. Repair Request Form (Accessible Validation & WhatsApp Generator)
// --------------------------------------------------------------------------
function initRepairForm() {
  const repairForm = document.querySelector('#repair-form');
  const nameInput = document.querySelector('#customer-name');
  const phoneInput = document.querySelector('#customer-phone');
  const serviceSelect = document.querySelector('#service-select');
  const notesInput = document.querySelector('#repair-notes');
  const nameError = document.querySelector('#name-error');
  const phoneError = document.querySelector('#phone-error');
  const serviceError = document.querySelector('#service-error');
  const formStatus = document.querySelector('#form-status');

  if (!repairForm) return;

  function setFieldError(input, errorEl, message) {
    if (!input || !errorEl) return;
    input.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
  }

  function clearFieldError(input, errorEl) {
    if (!input || !errorEl) return;
    input.classList.remove('has-error');
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
  }

  function checkFormStatus() {
    if (!formStatus) return;
    const hasAnyError = repairForm.querySelector('.has-error');
    if (!hasAnyError && formStatus.classList.contains('error')) {
      formStatus.textContent = '';
      formStatus.className = 'form-status';
    }
  }

  // Clear errors dynamically on user input
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      if (nameInput.value.trim()) {
        clearFieldError(nameInput, nameError);
        checkFormStatus();
      }
    });
  }

  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      if (phoneInput.value.trim()) {
        clearFieldError(phoneInput, phoneError);
        checkFormStatus();
      }
    });
  }

  if (serviceSelect) {
    serviceSelect.addEventListener('change', () => {
      if (serviceSelect.value) {
        clearFieldError(serviceSelect, serviceError);
        checkFormStatus();
      }
    });
  }

  repairForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = String(nameInput ? nameInput.value : '').trim();
    const phone = String(phoneInput ? phoneInput.value : '').trim();
    const service = String(serviceSelect ? serviceSelect.value : '').trim();
    const notes = String(notesInput ? notesInput.value : '').trim();

    let hasErrors = false;
    let firstInvalidField = null;

    if (!name) {
      setFieldError(nameInput, nameError, 'Please enter your name.');
      hasErrors = true;
      if (!firstInvalidField) firstInvalidField = nameInput;
    } else {
      clearFieldError(nameInput, nameError);
    }

    if (!phone) {
      setFieldError(phoneInput, phoneError, 'Please enter your phone number.');
      hasErrors = true;
      if (!firstInvalidField) firstInvalidField = phoneInput;
    } else {
      clearFieldError(phoneInput, phoneError);
    }

    if (!service) {
      setFieldError(serviceSelect, serviceError, 'Please select a service.');
      hasErrors = true;
      if (!firstInvalidField) firstInvalidField = serviceSelect;
    } else {
      clearFieldError(serviceSelect, serviceError);
    }

    if (hasErrors) {
      if (formStatus) {
        formStatus.className = 'form-status error';
        formStatus.textContent = 'Please fill out all required fields marked below.';
      }
      if (firstInvalidField) {
        firstInvalidField.focus();
      }
      return;
    }

    // All fields are valid
    if (formStatus) {
      formStatus.className = 'form-status success';
      formStatus.textContent =
        'Your message is ready in WhatsApp. Please tap Send there to contact the workshop.';
    }

    const messageLines = [
      'Hello Wheelhouse! I would like to enquire about a bike repair.',
      '',
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Service: ${service}`,
      notes ? `Description: ${notes}` : '',
      '',
      'Please let me know the next steps. Thank you!'
    ].filter((line, idx, arr) => line || (idx > 0 && arr[idx - 1] !== ''));

    const message = messageLines.join('\n');
    const url = `https://wa.me/${CONTACT.whatsappInternational}?text=${encodeURIComponent(message)}`;

    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (!popup) {
      window.location.href = url;
    }
  });
}

// --------------------------------------------------------------------------
// 5. Hero Image Offline Fallback Handler
// --------------------------------------------------------------------------
function initHeroFallback() {
  const heroPhoto = document.querySelector('.hero-photo');
  if (!heroPhoto) return;

  heroPhoto.addEventListener('error', () => {
    heroPhoto.style.display = 'none';
  });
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
  initRepairForm();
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

// ==========================================================================
// Preserved Starter Sections for Future Applied JavaScript Modules
// ==========================================================================

// === SECTION 1: Common questions accordion ===
// Each .faq-trigger should expand and collapse its paired .faq-body when clicked.

// === SECTION 2: Service request tracker ===
// When the booking form is submitted, add the customer's name and request
// to the list below the form. Prevent the page from refreshing on submit.

// === SECTION 3: Contact form ===
// Validate the contact form before submission.
// Show a success message when all fields are correctly filled in.
// If a required field is missing, tell the user what needs to be fixed.
