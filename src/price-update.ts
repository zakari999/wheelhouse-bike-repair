import { workshop } from './data/workshop.ts';
import { formatGhs } from './quote.ts';
import type { BikeType } from './types/workshop.ts';

type PriceEntry = {
  key: string;
  label: string;
  amountPesewas: number;
};

const BIKE_LABELS: Record<BikeType, string> = {
  road: 'Road',
  mountain: 'Mountain',
  hybrid: 'Hybrid',
  bmx: 'BMX',
  children: "Children's"
};

// Convert the catalogue's prices into editable entries.
function getPriceEntries(): PriceEntry[] {
  const entries: PriceEntry[] = [];

  Object.entries(workshop.services).forEach(([serviceId, service]) => {
    const pricing = service.pricing;

    if (pricing.kind === 'fixed') {
      entries.push({
        key: serviceId,
        label: service.name,
        amountPesewas: pricing.amountPesewas
      });
    }

    if (pricing.kind === 'bike-dependent') {
      Object.entries(pricing.pricesByBikePesewas).forEach(([bike, amount]) => {
        if (typeof amount !== 'number') return;

        entries.push({
          key: `${serviceId}-${bike}`,
          label: `${service.name} (${BIKE_LABELS[bike as BikeType]})`,
          amountPesewas: amount
        });
      });
    }
  });

  entries.push({
    key: 'storage-fee',
    label: 'Storage fee (per day)',
    amountPesewas: workshop.storageFeePerDayPesewas
  });

  return entries;
}

// Convert Ghana cedis into pesewas.
function parsePriceInput(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [cedis, pesewas = ''] = trimmed.split('.');
  const amount = Number(cedis) * 100 + Number(pesewas.padEnd(2, '0'));

  if (!Number.isSafeInteger(amount) || amount <= 0) return null;

  return amount;
}

export function initPriceUpdateForm(): void {
  const visitSection = document.querySelector('#visit');

  if (!visitSection) return;

  const section = document.createElement('section');
  section.id = 'price-update';
  section.className = 'section price-update-section';
  section.hidden = true;

  const container = document.createElement('div');
  container.className = 'container';

  const heading = document.createElement('div');
  heading.className = 'section-head';

  const title = document.createElement('h2');
  title.textContent = 'Workshop Price Update';

  const description = document.createElement('p');
  description.textContent =
    'Enter new prices only where changes are needed. Leave unchanged prices blank.';

  heading.append(title, description);

  const form = document.createElement('form');
  form.id = 'price-update-form';
  form.noValidate = true;

  const priceList = document.createElement('div');
  priceList.className = 'price-update-list';

  const entries = getPriceEntries();

  entries.forEach((entry) => {
    const row = document.createElement('div');
    row.className = 'price-update-row';

    const details = document.createElement('div');
    details.className = 'price-update-details';

    const label = document.createElement('label');
    label.htmlFor = `price-${entry.key}`;
    label.textContent = entry.label;

    const currentPrice = document.createElement('span');
    currentPrice.className = 'price-update-current';
    currentPrice.textContent = `Current: ${formatGhs(entry.amountPesewas)}`;

    details.append(label, currentPrice);

    const input = document.createElement('input');
    input.id = `price-${entry.key}`;
    input.name = entry.key;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.placeholder = 'New price (GH₵)';
    input.autocomplete = 'off';
    input.dataset.priceKey = entry.key;

    const error = document.createElement('small');
    error.className = 'price-update-error';
    error.id = `error-${entry.key}`;
    error.setAttribute('aria-live', 'polite');

    input.setAttribute('aria-describedby', error.id);

    const preview = document.createElement('p');
    preview.className = 'price-update-preview';
    preview.setAttribute('aria-live', 'polite');

    row.append(details, input, error, preview);
    priceList.append(row);
  });

  const submitButton = document.createElement('button');
  submitButton.type = 'submit';
  submitButton.className = 'btn btn-dark';
  submitButton.textContent = 'Prepare WhatsApp Message';

  const messageLink = document.createElement('a');
  messageLink.className = 'btn btn-dark';
  messageLink.textContent = 'Share draft in WhatsApp';
  messageLink.target = '_blank';
  messageLink.rel = 'noopener noreferrer';
  messageLink.hidden = true;

  const status = document.createElement('p');
  status.className = 'price-update-status';
  status.setAttribute('aria-live', 'polite');

  const note = document.createElement('p');
  note.className = 'price-update-note';
  note.textContent =
    'Choose your developer in WhatsApp, review the message, and press Send. This form does not send or publish price changes for you.';

  form.append(priceList, submitButton, status, messageLink, note);
  container.append(heading, form);
  section.append(container);

  visitSection.parentElement?.insertBefore(section, visitSection);

  // Workshop owner login form.
  const loginForm = document.createElement('form');
  loginForm.className = 'workshop-login';
  loginForm.hidden = true;

  const loginTitle = document.createElement('h2');
  loginTitle.textContent = 'Workshop Owner Login';

  const usernameLabel = document.createElement('label');
  usernameLabel.textContent = 'Username';

  const usernameInput = document.createElement('input');
  usernameInput.type = 'text';
  usernameInput.placeholder = 'Enter username';
  usernameInput.required = true;

  const passwordLabel = document.createElement('label');
  passwordLabel.textContent = 'Password';

  const passwordInput = document.createElement('input');
  passwordInput.type = 'password';
  passwordInput.placeholder = 'Enter password';
  passwordInput.required = true;

  const loginButton = document.createElement('button');
  loginButton.type = 'submit';
  loginButton.className = 'btn btn-dark';
  loginButton.textContent = 'Login';

  const loginMessage = document.createElement('p');
  loginMessage.setAttribute('role', 'alert');

  loginForm.append(
    loginTitle,
    usernameLabel,
    usernameInput,
    passwordLabel,
    passwordInput,
    loginButton,
    loginMessage
  );

  section.parentElement?.insertBefore(loginForm, section);

  const showLoginButton = document.createElement('button');
  showLoginButton.type = 'button';
  showLoginButton.className = 'btn btn-dark workshop-login-button';
  showLoginButton.textContent = 'Workshop Login';

  section.parentElement?.insertBefore(showLoginButton, loginForm);

  showLoginButton.addEventListener('click', () => {
    loginForm.hidden = false;
    showLoginButton.hidden = true;
    loginForm.scrollIntoView({ behavior: 'smooth' });
  });

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (usernameInput.value.trim() === 'kwame' && passwordInput.value === '1234') {
      loginForm.hidden = true;
      section.hidden = false;
      section.scrollIntoView({ behavior: 'smooth' });
    } else {
      loginMessage.textContent = 'Incorrect username or password.';
    }
  });

  const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('input[data-price-key]'));

  function updatePreview(input: HTMLInputElement): boolean {
    const entry = entries.find((item) => item.key === input.dataset.priceKey);
    const error = document.querySelector<HTMLElement>(`#error-${input.dataset.priceKey}`);
    const preview = input.parentElement?.querySelector<HTMLElement>('.price-update-preview');

    if (!entry || !error || !preview) return false;

    const value = input.value.trim();

    if (!value) {
      error.textContent = '';
      preview.textContent = '';
      input.removeAttribute('aria-invalid');
      return true;
    }

    const newAmount = parsePriceInput(value);

    if (newAmount === null) {
      error.textContent = 'Enter a valid amount greater than zero (up to 2 decimal places).';
      preview.textContent = '';
      input.setAttribute('aria-invalid', 'true');
      return false;
    }

    error.textContent = '';
    input.removeAttribute('aria-invalid');
    preview.textContent =
      newAmount === entry.amountPesewas
        ? 'Current price unchanged.'
        : `${formatGhs(entry.amountPesewas)} → ${formatGhs(newAmount)}`;

    return true;
  }

  inputs.forEach((input) => {
    input.addEventListener('input', () => {
      updatePreview(input);
      messageLink.hidden = true;
      status.textContent = '';
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const allValid = inputs.every(updatePreview);

    if (!allValid) {
      status.textContent = 'Please correct the invalid prices before continuing.';
      messageLink.hidden = true;

      const firstInvalid = inputs.find((input) => input.getAttribute('aria-invalid') === 'true');

      firstInvalid?.focus();
      return;
    }

    // Require at least one new price.
    if (inputs.every((input) => !input.value.trim())) {
      const firstInput = inputs[0];

      if (firstInput) {
        const error = document.querySelector<HTMLElement>(`#error-${firstInput.dataset.priceKey}`);

        if (error) {
          error.textContent = 'Enter at least one new price.';
          firstInput.setAttribute('aria-invalid', 'true');
          firstInput.focus();
        }
      }

      status.textContent = 'Please enter at least one new price.';
      messageLink.hidden = true;
      return;
    }

    const changes = inputs.flatMap((input) => {
      const entry = entries.find((item) => item.key === input.dataset.priceKey);
      const value = input.value.trim();

      if (!entry || !value) return [];

      const newAmount = parsePriceInput(value);

      if (newAmount === null || newAmount === entry.amountPesewas) return [];

      return [
        {
          label: entry.label,
          oldPrice: formatGhs(entry.amountPesewas),
          newPrice: formatGhs(newAmount)
        }
      ];
    });

    if (changes.length === 0) {
      status.textContent = 'No price changes entered.';
      messageLink.hidden = true;
      return;
    }

    const message = [
      'Hello, here are the Wheelhouse Bike Repair price updates:',
      '',
      ...changes.map((change) => `${change.label}: ${change.oldPrice} → ${change.newPrice}`),
      '',
      'Please update the catalogue and publish the new prices.'
    ].join('\n');

    // Let Kwame choose the developer; the workshop's customer number is not the recipient.
    messageLink.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    // Clear all inputs, errors and previews.
    inputs.forEach((input) => {
      input.value = '';
      input.removeAttribute('aria-invalid');

      const error = document.querySelector<HTMLElement>(`#error-${input.dataset.priceKey}`);

      const preview = input.parentElement?.querySelector<HTMLElement>('.price-update-preview');

      if (error) error.textContent = '';
      if (preview) preview.textContent = '';
    });

    messageLink.hidden = false;
    status.textContent = `${changes.length} price change(s) ready. Choose your developer in WhatsApp and press Send.`;
  });
}
