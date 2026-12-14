import { buildQuoteSummary, quoteBreakdown } from './quote.ts';
import { BIKE_TYPES, SERVICE_IDS } from './types/workshop.ts';
import type { BikeSelection, ServiceId } from './types/workshop.ts';

const DRAFT_KEY = 'wheelhouse-repair-draft-v1';
const REQUESTS_KEY = 'wheelhouse-prepared-requests-v1';
const DRAFT_DELAY = 300;
const FIELD_KEYS = ['name', 'phone', 'service', 'notes', 'date', 'time'] as const;
type FieldKey = (typeof FIELD_KEYS)[number];
type ValidatedKey = Exclude<FieldKey, 'notes'>;
type StorageKind = 'sessionStorage' | 'localStorage';
type QuoteSelection = { bikeType: BikeSelection; selectedIds: ServiceId[] };
type InspectionContext = { title: string; reason: string };
type RequestData = Record<FieldKey, string> & {
  quote?: QuoteSelection | null;
  inspection?: InspectionContext | null;
};
type QuoteDraft = { bikeType: BikeSelection | ''; selectedIds: ServiceId[] };
type DraftData = RequestData & { quoteDraft?: QuoteDraft | null };
type Fields = {
  name: HTMLInputElement;
  phone: HTMLInputElement;
  service: HTMLSelectElement;
  notes: HTMLTextAreaElement;
  date: HTMLInputElement;
  time: HTMLSelectElement;
};
type Contact = { whatsappInternational: string; email: string };
type FormUi = {
  form: HTMLFormElement;
  fields: Fields;
  errors: Record<ValidatedKey, HTMLElement>;
  formStatus: HTMLElement;
  inspectionContext: HTMLElement;
  draftStatus: HTMLElement;
  clearDraft: HTMLButtonElement;
  summary: HTMLElement;
  summaryHeading: HTMLElement;
  summaryWhatsapp: HTMLAnchorElement;
  summaryEmail: HTMLAnchorElement;
  summaryCopy: HTMLButtonElement;
  summaryStatus: HTMLElement;
  requestList: HTMLElement;
  clearRequests: HTMLButtonElement;
};

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isQuoteSelection(value: unknown): value is QuoteSelection {
  if (!isRecord(value)) return false;
  return (
    ((BIKE_TYPES as readonly unknown[]).includes(value.bikeType) || value.bikeType === 'other') &&
    Array.isArray(value.selectedIds) &&
    value.selectedIds.length > 0 &&
    value.selectedIds.every((id) => (SERVICE_IDS as readonly unknown[]).includes(id))
  );
}

function isQuoteDraft(value: unknown): value is QuoteDraft {
  if (!isRecord(value)) return false;
  return (
    (value.bikeType === '' ||
      (BIKE_TYPES as readonly unknown[]).includes(value.bikeType) ||
      value.bikeType === 'other') &&
    Array.isArray(value.selectedIds) &&
    value.selectedIds.every((id) => (SERVICE_IDS as readonly unknown[]).includes(id))
  );
}

function isInspectionContext(value: unknown): value is InspectionContext {
  return (
    isRecord(value) &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    typeof value.reason === 'string' &&
    value.reason.trim().length > 0
  );
}

function readStored(storage: StorageKind, key: string): unknown {
  try {
    const text = window[storage].getItem(key);
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

function writeStored(storage: StorageKind, key: string, value: unknown): boolean {
  try {
    window[storage].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeRemove(storage: StorageKind, key: string): boolean {
  try {
    window[storage].removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function isRequest(value: unknown): value is RequestData {
  return (
    isRecord(value) &&
    FIELD_KEYS.every((key) => typeof value[key] === 'string') &&
    (value.quote === undefined || value.quote === null || isQuoteSelection(value.quote)) &&
    (value.inspection === undefined ||
      value.inspection === null ||
      isInspectionContext(value.inspection))
  );
}

function readRequests(): RequestData[] {
  const saved = readStored('localStorage', REQUESTS_KEY);
  return Array.isArray(saved) ? saved.filter(isRequest) : [];
}

function saveRequest(data: RequestData): boolean {
  const requests = readRequests();
  const latest = requests.at(-1);
  const duplicate =
    latest !== undefined &&
    FIELD_KEYS.every((key) => latest[key] === data[key]) &&
    JSON.stringify(latest.quote ?? null) === JSON.stringify(data.quote ?? null) &&
    JSON.stringify(latest.inspection ?? null) === JSON.stringify(data.inspection ?? null);
  return duplicate || writeStored('localStorage', REQUESTS_KEY, [...requests.slice(-19), data]);
}

function makeMessage(data: RequestData): string {
  return [
    'Hello Wheelhouse! I would like to enquire about a bike repair.',
    `Name: ${data.name}`,
    `Phone: ${data.phone}`,
    `Service: ${data.service}`,
    isInspectionContext(data.inspection)
      ? `Inspection enquiry: ${data.inspection.title}\nWhy inspection is needed: ${data.inspection.reason}`
      : '',
    isQuoteSelection(data.quote)
      ? quoteBreakdown(buildQuoteSummary(data.quote.selectedIds, data.quote.bikeType))
      : '',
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

function createDraftSaver(readData: () => RequestData, status: HTMLElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  function cancel(): void {
    clearTimeout(timer);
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
  window.addEventListener('pagehide', () => {
    if (timer !== undefined) persistDraft();
  });
  return { schedule, cancel };
}

function validate(data: RequestData, fields: Pick<Fields, 'time'>): Record<ValidatedKey, string> {
  const phone = data.phone.replace(/[\s-]/g, '');
  const day = data.date ? new Date(`${data.date}T12:00:00`) : null;
  const validDate = Boolean(
    day && !Number.isNaN(day.getTime()) && day.getDay() !== 0 && data.date >= localDate()
  );
  const validTime = [...fields.time.options].some(
    (option) => option.value === data.time && option.value !== ''
  );
  const messages: Record<ValidatedKey, string> = {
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
    const [hour = 0, minute = 0] = data.time.split(':').map(Number);
    if (hour * 60 + minute <= minutes) messages.time = 'Choose a future time today.';
  }
  return messages;
}

function renderRequests(requestList: HTMLElement, clearRequests: HTMLButtonElement): void {
  const requests = readRequests();
  requestList.replaceChildren();
  if (!requests.length) {
    const empty = document.createElement('li');
    empty.textContent = 'No prepared requests saved on this device.';
    requestList.append(empty);
  } else {
    for (const request of requests) {
      const item = document.createElement('li');
      const count = request.quote?.selectedIds.length;
      item.textContent = `${request.name} · ${request.service}${count ? ` · ${count} selected jobs` : ''} · ${request.date} at ${request.time} · Prepared, not sent.`;
      requestList.append(item);
    }
  }
  clearRequests.hidden = !requests.length;
}

function requiredElement<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Required form element is missing: ${selector}`);
  return element;
}

function getFormElements(): FormUi | null {
  const form = document.querySelector<HTMLFormElement>('#repair-form');
  if (!form) return null;
  return {
    form,
    fields: {
      name: requiredElement(form, '#customer-name'),
      phone: requiredElement(form, '#customer-phone'),
      service: requiredElement(form, '#service-select'),
      notes: requiredElement(form, '#repair-notes'),
      date: requiredElement(form, '#dropoff-date'),
      time: requiredElement(form, '#dropoff-time')
    },
    errors: {
      name: requiredElement(form, '#name-error'),
      phone: requiredElement(form, '#phone-error'),
      service: requiredElement(form, '#service-error'),
      date: requiredElement(form, '#date-error'),
      time: requiredElement(form, '#time-error')
    },
    formStatus: requiredElement(form, '#form-status'),
    inspectionContext: requiredElement(form, '#inspection-context'),
    draftStatus: requiredElement(form, '#draft-status'),
    clearDraft: requiredElement(form, '#clear-draft'),
    summary: requiredElement(document, '#enquiry-summary'),
    summaryHeading: requiredElement(document, '#enquiry-summary-title'),
    summaryWhatsapp: requiredElement(document, '#summary-whatsapp'),
    summaryEmail: requiredElement(document, '#summary-email'),
    summaryCopy: requiredElement(document, '#summary-copy'),
    summaryStatus: requiredElement(document, '#summary-status'),
    requestList: requiredElement(document, '#service-request-list'),
    clearRequests: requiredElement(document, '#clear-requests')
  };
}

function renderSummary(ui: FormUi, contact: Contact, message: string): string {
  const url = `https://wa.me/${contact.whatsappInternational}?text=${encodeURIComponent(message)}`;
  ui.summaryWhatsapp.href = url;
  ui.summaryEmail.href = `mailto:${contact.email}?subject=${encodeURIComponent('Bike repair enquiry')}&body=${encodeURIComponent(message)}`;
  ui.summary.hidden = false;
  ui.summaryHeading.focus();
  ui.formStatus.className = 'form-status success';
  ui.formStatus.textContent =
    'Enquiry ready. Open WhatsApp, copy the request, or open email to send it.';
  ui.summaryStatus.textContent = '';
  return url;
}

export function initRepairForm(contact: Contact): void {
  const ui = getFormElements();
  if (!ui) return;
  const {
    form,
    fields,
    errors,
    formStatus,
    inspectionContext,
    draftStatus,
    clearDraft,
    summary,
    summaryCopy,
    summaryStatus,
    requestList,
    clearRequests
  } = ui;
  let currentMessage = '';
  let appliedQuote: QuoteSelection | null = null;
  let quoteDraft: QuoteDraft | null = null;
  let inspection: InspectionContext | null = null;
  const drafts = createDraftSaver(dataFromForm, draftStatus);

  function showInspectionContext(): void {
    inspectionContext.hidden = !inspection;
    inspectionContext.textContent = inspection ? `${inspection.title}: ${inspection.reason}` : '';
  }

  function dataFromForm(): DraftData {
    return {
      name: fields.name.value.trim(),
      phone: fields.phone.value.trim(),
      service: fields.service.value.trim(),
      notes: fields.notes.value.trim(),
      date: fields.date.value.trim(),
      time: fields.time.value.trim(),
      quote: appliedQuote,
      quoteDraft,
      inspection
    };
  }
  function setError(key: ValidatedKey, message: string): void {
    fields[key].classList.toggle('has-error', Boolean(message));
    if (message) fields[key].setAttribute('aria-invalid', 'true');
    else fields[key].removeAttribute('aria-invalid');
    errors[key].textContent = message;
  }
  function invalidatePrepared(): void {
    summary.hidden = true;
    currentMessage = '';
    formStatus.textContent = '';
    formStatus.className = 'form-status';
    drafts.schedule();
  }

  fields.date.min = localDate();
  const draft = readStored('sessionStorage', DRAFT_KEY);
  if (isRecord(draft)) {
    for (const key of FIELD_KEYS)
      if (typeof draft[key] === 'string') fields[key].value = draft[key];
    if (isQuoteSelection(draft.quote)) appliedQuote = draft.quote;
    if (isQuoteDraft(draft.quoteDraft)) quoteDraft = draft.quoteDraft;
    if (isInspectionContext(draft.inspection)) inspection = draft.inspection;
    draftStatus.textContent = 'Your unfinished draft was restored from this tab.';
  }
  showInspectionContext();
  renderRequests(requestList, clearRequests);

  function handleFieldEdit(event: Event): void {
    const key = FIELD_KEYS.find((candidate) => fields[candidate] === event.target);
    if (!key) return;
    if (key === 'service') {
      appliedQuote = null;
      inspection = null;
      showInspectionContext();
    }
    if (key !== 'notes') setError(key, '');
    invalidatePrepared();
  }
  form.addEventListener('input', handleFieldEdit);
  form.addEventListener('change', handleFieldEdit);
  document.addEventListener('guide:inspection-selected', (event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    inspection = isInspectionContext(detail) ? detail : null;
    showInspectionContext();
    invalidatePrepared();
  });
  document.addEventListener('quote:changed', (event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    quoteDraft = isQuoteDraft(detail) ? detail : null;
    appliedQuote = null;
    invalidatePrepared();
  });
  document.addEventListener('quote:applied', (event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    appliedQuote = isQuoteSelection(detail) ? detail : null;
    quoteDraft = appliedQuote;
    invalidatePrepared();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = dataFromForm();
    const messages = validate(data, fields);
    for (const key of Object.keys(messages) as ValidatedKey[]) setError(key, messages[key]);
    const invalid = (Object.keys(messages) as ValidatedKey[]).find((key) => messages[key]);
    if (invalid) {
      formStatus.className = 'form-status error';
      formStatus.textContent = 'Please correct the marked fields.';
      fields[invalid].focus();
      summary.hidden = true;
      return;
    }
    currentMessage = makeMessage(data);
    const whatsappUrl = renderSummary(ui, contact, currentMessage);
    if (
      !saveRequest({
        name: data.name,
        phone: data.phone,
        service: data.service,
        notes: data.notes,
        date: data.date,
        time: data.time,
        quote: data.quote,
        inspection: data.inspection
      })
    )
      summaryStatus.textContent = 'This enquiry could not be saved on this device.';
    renderRequests(requestList, clearRequests);
    drafts.cancel();
    safeRemove('sessionStorage', DRAFT_KEY);
    draftStatus.textContent = '';
    if (!openWhatsapp(whatsappUrl))
      summaryStatus.textContent =
        'WhatsApp did not open automatically. Use the Open WhatsApp button.';
  });

  summaryCopy.addEventListener('click', () => void copyRequest(currentMessage, summaryStatus));
  clearRequests.addEventListener('click', () => {
    if (!safeRemove('localStorage', REQUESTS_KEY))
      draftStatus.textContent = 'Saved enquiries could not be cleared on this device.';
    renderRequests(requestList, clearRequests);
  });
  clearDraft.addEventListener('click', () => {
    form.reset();
    for (const key of Object.keys(errors) as ValidatedKey[]) setError(key, '');
    drafts.cancel();
    draftStatus.textContent = safeRemove('sessionStorage', DRAFT_KEY)
      ? 'Form and draft cleared.'
      : 'Form cleared, but the saved draft could not be removed.';
    formStatus.textContent = '';
    formStatus.className = 'form-status';
    summary.hidden = true;
    currentMessage = '';
    appliedQuote = null;
    quoteDraft = null;
    inspection = null;
    showInspectionContext();
    document.dispatchEvent(new Event('quote:clear'));
    fields.name.focus();
  });
}

export {
  validate,
  isRequest,
  readRequests,
  saveRequest,
  createDraftSaver,
  safeRemove,
  makeMessage
};
