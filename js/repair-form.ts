const DRAFT_KEY = 'wheelhouse-repair-draft-v1';
const REQUESTS_KEY = 'wheelhouse-prepared-requests-v1';

type Contact = { whatsappInternational: string; phoneDisplay: string; email: string };
type FieldKey = 'name' | 'phone' | 'service' | 'notes' | 'date' | 'time';
type ErrorKey = Exclude<FieldKey, 'notes'>;
type RequestData = Record<FieldKey, string>;

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function readStored(storage: Storage, key: string, fallback: unknown): unknown {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(storage: Storage, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function readRequests(): RequestData[] {
  const saved = readStored(localStorage, REQUESTS_KEY, []);
  return Array.isArray(saved) ? (saved as RequestData[]) : [];
}

// Find an element the form cannot work without
function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

function makeMessage(data: RequestData): string {
  return [
    'Hello Wheelhouse! I would like to enquire about a bike repair.',
    `Name: ${data.name}`,
    `Phone: ${data.phone}`,
    `Service: ${data.service}`,
    `Preferred drop-off: ${data.date} at ${data.time}`,
    data.notes ? `Description: ${data.notes}` : '',
    'Please let me know the next steps. Thank you!'
  ]
    .filter(Boolean)
    .join('\n');
}

export function initRepairForm(contact: Contact): void {
  const form = document.querySelector<HTMLFormElement>('#repair-form');
  if (!form) return;

  const fields = {
    name: find<HTMLInputElement>(form, '#customer-name'),
    phone: find<HTMLInputElement>(form, '#customer-phone'),
    service: find<HTMLSelectElement>(form, '#service-select'),
    notes: find<HTMLTextAreaElement>(form, '#repair-notes'),
    date: find<HTMLInputElement>(form, '#dropoff-date'),
    time: find<HTMLSelectElement>(form, '#dropoff-time')
  };
  const errors: Record<ErrorKey, HTMLElement> = {
    name: find<HTMLElement>(form, '#name-error'),
    phone: find<HTMLElement>(form, '#phone-error'),
    service: find<HTMLElement>(form, '#service-error'),
    date: find<HTMLElement>(form, '#date-error'),
    time: find<HTMLElement>(form, '#time-error')
  };
  const fieldKeys = Object.keys(fields) as FieldKey[];
  const errorKeys = Object.keys(errors) as ErrorKey[];
  const formStatus = find<HTMLElement>(form, '#form-status');
  const draftStatus = find<HTMLElement>(form, '#draft-status');
  const clearDraft = find<HTMLButtonElement>(form, '#clear-draft');
  const summary = find<HTMLElement>(document, '#enquiry-summary');
  const summaryHeading = document.querySelector<HTMLElement>('#enquiry-summary-title');
  const summaryWhatsapp = find<HTMLAnchorElement>(document, '#summary-whatsapp');
  const summaryEmail = find<HTMLAnchorElement>(document, '#summary-email');
  const summaryCopy = find<HTMLButtonElement>(document, '#summary-copy');
  const summaryStatus = find<HTMLElement>(document, '#summary-status');
  const requestList = find<HTMLUListElement>(document, '#service-request-list');
  const clearRequests = find<HTMLButtonElement>(document, '#clear-requests');
  let currentMessage = '';

  function dataFromForm(): RequestData {
    return Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field.value.trim()])
    ) as RequestData;
  }

  function setError(key: ErrorKey, message: string) {
    fields[key].classList.toggle('has-error', Boolean(message));
    if (message) fields[key].setAttribute('aria-invalid', 'true');
    else fields[key].removeAttribute('aria-invalid');
    errors[key].textContent = message;
  }

  function validate(data: RequestData): ErrorKey | undefined {
    const phone = data.phone.replace(/[\s-]/g, '');
    const day = data.date ? new Date(`${data.date}T12:00:00`) : null;
    const validDate =
      day && !Number.isNaN(day.getTime()) && day.getDay() !== 0 && data.date >= localDate();
    const validTime = Array.from(fields.time.options).some(
      (option) => option.value === data.time && option.value
    );
    const messages: Record<ErrorKey, string> = {
      name: data.name ? '' : 'Please enter your name.',
      phone: /^(?:0|\+2330?)[235]\d{8}$/.test(phone)
        ? ''
        : 'Enter a Ghana phone number, such as 0244 123 456.',
      service: data.service ? '' : 'Please select a service.',
      date: validDate ? '' : 'Choose today or a future date, excluding Sundays.',
      time: validTime ? '' : 'Choose a time during workshop hours.'
    };
    if (validDate && data.date === localDate() && data.time) {
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      const [hour = 0, minute = 0] = data.time.split(':').map(Number);
      if (hour * 60 + minute <= minutes) messages.time = 'Choose a future time today.';
    }
    errorKeys.forEach((key) => setError(key, messages[key]));
    return errorKeys.find((key) => messages[key]);
  }

  function renderRequests() {
    const requests = readRequests();
    requestList.replaceChildren();
    if (!requests.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No prepared requests saved on this device.';
      requestList.append(empty);
    } else {
      requests.forEach((request) => {
        const item = document.createElement('li');
        item.textContent = `${request.name} — ${request.service}; ${request.date} at ${request.time}. Prepared, not confirmed.`;
        requestList.append(item);
      });
    }
    clearRequests.hidden = !requests.length;
  }

  fields.date.min = localDate();
  const draft = readStored(sessionStorage, DRAFT_KEY, null);
  if (draft && typeof draft === 'object') {
    const values = draft as Partial<Record<FieldKey, unknown>>;
    fieldKeys.forEach((key) => {
      const value = values[key];
      if (typeof value === 'string') fields[key].value = value;
    });
    draftStatus.textContent = 'Your unfinished draft was restored from this tab.';
  }
  renderRequests();

  form.addEventListener('input', (event) => {
    summary.hidden = true;
    currentMessage = '';
    const key = fieldKeys.find((fieldKey) => fields[fieldKey] === event.target);
    if (key && key !== 'notes') setError(key, '');
    if (formStatus.classList.contains('error')) formStatus.textContent = '';
    formStatus.className = 'form-status';
    draftStatus.textContent = writeStored(sessionStorage, DRAFT_KEY, dataFromForm())
      ? 'Draft saved in this tab.'
      : 'Draft could not be saved on this device.';
  });
  form.addEventListener('change', (event) => {
    form.dispatchEvent(new Event('input', { bubbles: false }));
    const key = fieldKeys.find((fieldKey) => fields[fieldKey] === event.target);
    if (key && key !== 'notes') setError(key, '');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = dataFromForm();
    const invalid = validate(data);
    if (invalid) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Please correct the marked fields.';
      fields[invalid].focus();
      summary.hidden = true;
      return;
    }

    currentMessage = makeMessage(data);
    const whatsappUrl = `https://wa.me/${contact.whatsappInternational}?text=${encodeURIComponent(currentMessage)}`;
    summaryWhatsapp.href = whatsappUrl;
    summaryEmail.href = `mailto:${contact.email}?subject=${encodeURIComponent('Bike repair enquiry')}&body=${encodeURIComponent(currentMessage)}`;
    summary.hidden = false;
    summaryHeading?.focus();
    formStatus.className = 'form-status success';
    formStatus.textContent =
      'Enquiry ready. Open WhatsApp, copy the request, or open email to send it.';
    summaryStatus.textContent = '';

    const requests = readRequests();
    const latest = requests[requests.length - 1];
    const isDuplicate = latest && fieldKeys.every((key) => latest[key] === data[key]);
    const stored =
      isDuplicate || writeStored(localStorage, REQUESTS_KEY, [...requests.slice(-19), data]);
    if (!stored) summaryStatus.textContent = 'This request could not be saved on this device.';
    renderRequests();
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* Storage may be unavailable. */
    }
    draftStatus.textContent = '';

    let popup: Window | null;
    try {
      popup = window.open(whatsappUrl, '_blank');
      if (popup) popup.opener = null;
    } catch {
      popup = null;
    }
    if (!popup)
      summaryStatus.textContent =
        'WhatsApp did not open automatically. Use the Open WhatsApp button.';
  });

  summaryCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentMessage);
      summaryStatus.textContent = 'Request copied. Paste it into a message and send it.';
    } catch {
      summaryStatus.textContent = 'Copy failed. Use WhatsApp or email instead.';
    }
  });
  clearRequests.addEventListener('click', () => {
    try {
      localStorage.removeItem(REQUESTS_KEY);
    } catch {
      /* Storage may be unavailable. */
    }
    renderRequests();
  });
  clearDraft.addEventListener('click', () => {
    form.reset();
    errorKeys.forEach((key) => setError(key, ''));
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* Storage may be unavailable. */
    }
    draftStatus.textContent = 'Form and draft cleared.';
    formStatus.textContent = '';
    formStatus.className = 'form-status';
    summary.hidden = true;
    currentMessage = '';
    fields.name.focus();
  });
}
