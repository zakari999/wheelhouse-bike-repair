const DRAFT_KEY = 'wheelhouse-repair-draft-v1';
const REQUESTS_KEY = 'wheelhouse-prepared-requests-v1';
const FIELD_KEYS = ['name', 'phone', 'service', 'notes', 'date', 'time'] as const;
const DRAFT_DELAY = 300;

type Contact = {
  whatsappInternational: string;
  phoneDisplay: string;
  email: string;
};

type FieldKey = (typeof FIELD_KEYS)[number];
type ErrorKey = Exclude<FieldKey, 'notes'>;
type RequestData = Record<FieldKey, string>;
type StorageName = 'localStorage' | 'sessionStorage';

type DraftStatus = { textContent: string };

type FormFields = {
  name: HTMLInputElement;
  phone: HTMLInputElement;
  service: HTMLSelectElement;
  notes: HTMLTextAreaElement;
  date: HTMLInputElement;
  time: HTMLSelectElement;
};

type FormErrors = Record<ErrorKey, HTMLElement>;

type FormUI = {
  form: HTMLFormElement;
  fields: FormFields;
  errors: FormErrors;
  formStatus: HTMLElement;
  draftStatus: HTMLElement;
  clearDraft: HTMLButtonElement;
  summary: HTMLElement;
  summaryHeading: HTMLElement;
  summaryWhatsapp: HTMLAnchorElement;
  summaryEmail: HTMLAnchorElement;
  summaryCopy: HTMLButtonElement;
  summaryStatus: HTMLElement;
  requestList: HTMLUListElement;
  clearRequests: HTMLButtonElement;
};

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getStorage(name: StorageName): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window[name];
  } catch {
    return null;
  }
}

function readStored(name: StorageName, key: string, fallback: unknown): unknown {
  try {
    const storage = getStorage(name);
    if (!storage) return fallback;
    return JSON.parse(storage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(name: StorageName, key: string, value: unknown): boolean {
  try {
    const storage = getStorage(name);
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeRemove(name: StorageName, key: string): boolean {
  try {
    const storage = getStorage(name);
    if (!storage) return false;
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function isRequest(value: unknown): value is RequestData {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    FIELD_KEYS.every((key) => typeof (value as Record<string, unknown>)[key] === 'string')
  );
}

function readRequests(): RequestData[] {
  const saved = readStored('localStorage', REQUESTS_KEY, []);
  return Array.isArray(saved) ? saved.filter(isRequest) : [];
}

function saveRequest(data: RequestData): boolean {
  const requests = readRequests();
  const latest = requests.at(-1);

  const duplicate = isRequest(latest) && FIELD_KEYS.every((key) => latest[key] === data[key]);

  return duplicate || writeStored('localStorage', REQUESTS_KEY, [...requests.slice(-19), data]);
}

function createDraftSaver(
  readData: () => RequestData,
  status: DraftStatus
): { schedule: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  }

  function persistDraft(): void {
    cancel();
    status.textContent = writeStored('sessionStorage', DRAFT_KEY, readData())
      ? 'Draft saved in this tab.'
      : 'Draft could not be saved on this device.';
  }

  function schedule(): void {
    cancel();
    timer = setTimeout(persistDraft, DRAFT_DELAY);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      if (timer !== undefined) persistDraft();
    });
  }

  return { schedule, cancel };
}

function validate(
  data: RequestData,
  fields: { time: HTMLSelectElement }
): Record<ErrorKey, string> {
  const phone = data.phone.replace(/[\s-]/g, '');
  const day = data.date ? new Date(`${data.date}T12:00:00`) : null;

  const validDate = Boolean(
    day && !Number.isNaN(day.getTime()) && day.getDay() !== 0 && data.date >= localDate()
  );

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

  if (validDate && validTime && data.date === localDate()) {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const [hour, minute] = data.time.split(':').map(Number);

    if (hour * 60 + minute <= minutes) {
      messages.time = 'Choose a future time today.';
    }
  }

  return messages;
}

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

function openWhatsapp(url: string): boolean {
  try {
    const popup = window.open(url, '_blank');
    if (!popup) return false;
    popup.opener = null;
    return true;
  } catch {
    return false;
  }
}

async function copyRequest(message: string, status: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(message);
    status.textContent = 'Enquiry copied. Paste it into a message and send it.';
  } catch {
    status.textContent = 'Copy failed. Use WhatsApp or email instead.';
  }
}

function getFormElements(): FormUI | null {
  const form = document.querySelector<HTMLFormElement>('#repair-form');
  if (!form) return null;

  const fields: FormFields = {
    name: find<HTMLInputElement>(form, '#customer-name'),
    phone: find<HTMLInputElement>(form, '#customer-phone'),
    service: find<HTMLSelectElement>(form, '#service-select'),
    notes: find<HTMLTextAreaElement>(form, '#repair-notes'),
    date: find<HTMLInputElement>(form, '#dropoff-date'),
    time: find<HTMLSelectElement>(form, '#dropoff-time')
  };

  const errors: FormErrors = {
    name: find<HTMLElement>(form, '#name-error'),
    phone: find<HTMLElement>(form, '#phone-error'),
    service: find<HTMLElement>(form, '#service-error'),
    date: find<HTMLElement>(form, '#date-error'),
    time: find<HTMLElement>(form, '#time-error')
  };

  const required = {
    formStatus: find<HTMLElement>(form, '#form-status'),
    draftStatus: find<HTMLElement>(form, '#draft-status'),
    clearDraft: find<HTMLButtonElement>(form, '#clear-draft'),
    summary: find<HTMLElement>(document, '#enquiry-summary'),
    summaryHeading: find<HTMLElement>(document, '#enquiry-summary-title'),
    summaryWhatsapp: find<HTMLAnchorElement>(document, '#summary-whatsapp'),
    summaryEmail: find<HTMLAnchorElement>(document, '#summary-email'),
    summaryCopy: find<HTMLButtonElement>(document, '#summary-copy'),
    summaryStatus: find<HTMLElement>(document, '#summary-status'),
    requestList: find<HTMLUListElement>(document, '#service-request-list'),
    clearRequests: find<HTMLButtonElement>(document, '#clear-requests')
  };

  return { form, fields, errors, ...required };
}

function renderRequests(requestList: HTMLUListElement, clearRequests: HTMLButtonElement): void {
  const requests = readRequests();
  requestList.replaceChildren();

  if (!requests.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No prepared requests saved on this device.';
    requestList.append(empty);
  } else {
    requests.forEach((request) => {
      const item = document.createElement('li');
      item.textContent = `${request.name} · ${request.service} · ${request.date} at ${request.time} · Prepared, not sent.`;
      requestList.append(item);
    });
  }

  clearRequests.hidden = !requests.length;
}

function renderSummary(ui: FormUI, contact: Contact, message: string): string {
  const whatsappUrl = `https://wa.me/${contact.whatsappInternational}?text=${encodeURIComponent(message)}`;

  ui.summaryWhatsapp.href = whatsappUrl;
  ui.summaryEmail.href = `mailto:${contact.email}?subject=${encodeURIComponent('Bike repair enquiry')}&body=${encodeURIComponent(message)}`;
  ui.summary.hidden = false;
  ui.summaryHeading.focus();
  ui.formStatus.className = 'form-status success';
  ui.formStatus.textContent =
    'Enquiry ready. Open WhatsApp, copy the request, or open email to send it.';
  ui.summaryStatus.textContent = '';

  return whatsappUrl;
}

export function initRepairForm(contact: Contact): void {
  const ui = getFormElements();
  if (!ui) return;

  const {
    form,
    fields,
    errors,
    formStatus,
    draftStatus,
    clearDraft,
    summary,
    summaryCopy,
    summaryStatus,
    requestList,
    clearRequests
  } = ui;

  let currentMessage = '';

  function dataFromForm(): RequestData {
    return Object.fromEntries(
      FIELD_KEYS.map((key) => [key, fields[key].value.trim()])
    ) as RequestData;
  }

  function setError(key: ErrorKey, message: string): void {
    fields[key].classList.toggle('has-error', Boolean(message));

    if (message) fields[key].setAttribute('aria-invalid', 'true');
    else fields[key].removeAttribute('aria-invalid');

    errors[key].textContent = message;
  }

  const drafts = createDraftSaver(dataFromForm, draftStatus);

  fields.date.min = localDate();

  const draft = readStored('sessionStorage', DRAFT_KEY, null);

  if (draft && typeof draft === 'object') {
    const values = draft as Partial<Record<FieldKey, unknown>>;

    FIELD_KEYS.forEach((key) => {
      const value = values[key];
      if (typeof value === 'string') fields[key].value = value;
    });

    draftStatus.textContent = 'Your unfinished draft was restored from this tab.';
  }

  renderRequests(requestList, clearRequests);

  function handleFieldEdit(event: Event): void {
    const target = event.target;
    const key = FIELD_KEYS.find((fieldKey) => fields[fieldKey] === target);

    if (!key) return;

    summary.hidden = true;
    currentMessage = '';

    if (key !== 'notes') setError(key, '');

    formStatus.textContent = '';
    formStatus.className = 'form-status';
    drafts.schedule();
  }

  form.addEventListener('input', handleFieldEdit);
  form.addEventListener('change', handleFieldEdit);

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const data = dataFromForm();
    const messages = validate(data, fields);

    Object.entries(messages).forEach(([key, message]) => {
      setError(key as ErrorKey, message);
    });

    const invalid = FIELD_KEYS.find(
      (key): key is ErrorKey => key !== 'notes' && Boolean(messages[key])
    );

    if (invalid) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Please correct the marked fields.';
      fields[invalid].focus();
      summary.hidden = true;
      return;
    }

    currentMessage = makeMessage(data);
    const whatsappUrl = renderSummary(ui, contact, currentMessage);

    const stored = saveRequest(data);

    if (!stored) {
      summaryStatus.textContent = 'This enquiry could not be saved on this device.';
    }

    renderRequests(requestList, clearRequests);
    drafts.cancel();
    safeRemove('sessionStorage', DRAFT_KEY);
    draftStatus.textContent = '';

    if (!openWhatsapp(whatsappUrl)) {
      summaryStatus.textContent =
        'WhatsApp did not open automatically. Use the Open WhatsApp button.';
    }
  });

  summaryCopy.addEventListener('click', () => {
    void copyRequest(currentMessage, summaryStatus);
  });

  clearRequests.addEventListener('click', () => {
    if (!safeRemove('localStorage', REQUESTS_KEY)) {
      draftStatus.textContent = 'Saved enquiries could not be cleared on this device.';
    }

    renderRequests(requestList, clearRequests);
  });

  clearDraft.addEventListener('click', () => {
    form.reset();
    (Object.keys(errors) as ErrorKey[]).forEach((key) => setError(key, ''));

    drafts.cancel();

    draftStatus.textContent = safeRemove('sessionStorage', DRAFT_KEY)
      ? 'Form and draft cleared.'
      : 'Form cleared, but the saved draft could not be removed.';

    formStatus.textContent = '';
    formStatus.className = 'form-status';
    summary.hidden = true;
    currentMessage = '';
    fields.name.focus();
  });
}

export { validate, isRequest, readRequests, saveRequest, createDraftSaver, safeRemove };
