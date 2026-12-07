const DRAFT_KEY = 'wheelhouse-repair-draft-v1';
const REQUESTS_KEY = 'wheelhouse-prepared-requests-v1';
const FIELD_KEYS = ['name', 'phone', 'service', 'notes', 'date', 'time'];
const DRAFT_DELAY = 300;

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function readStored(storage, key, fallback) {
  try {
    return JSON.parse(window[storage].getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(storage, key, value) {
  try {
    window[storage].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function makeMessage(data) {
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

function safeRemove(storage, key) {
  try {
    window[storage].removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function isRequest(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    FIELD_KEYS.every((key) => typeof value[key] === 'string')
  );
}

function readRequests() {
  const saved = readStored('localStorage', REQUESTS_KEY, []);
  return Array.isArray(saved) ? saved.filter(isRequest) : [];
}

function saveRequest(data) {
  const requests = readRequests();
  const latest = requests.at(-1);
  const duplicate = isRequest(latest) && FIELD_KEYS.every((key) => latest[key] === data[key]);
  return duplicate || writeStored('localStorage', REQUESTS_KEY, [...requests.slice(-19), data]);
}

function openWhatsapp(url) {
  try {
    const popup = window.open(url, '_blank');
    if (!popup) return false;
    popup.opener = null;
    return true;
  } catch {
    return false;
  }
}

async function copyRequest(message, status) {
  try {
    await navigator.clipboard.writeText(message);
    status.textContent = 'Enquiry copied. Paste it into a message and send it.';
  } catch {
    status.textContent = 'Copy failed. Use WhatsApp or email instead.';
  }
}

function createDraftSaver(readData, status) {
  let timer;
  function cancel() {
    clearTimeout(timer);
    timer = undefined;
  }
  function persistDraft() {
    cancel();
    status.textContent = writeStored('sessionStorage', DRAFT_KEY, readData())
      ? 'Draft saved in this tab.'
      : 'Draft could not be saved on this device.';
  }
  function schedule() {
    cancel();
    timer = setTimeout(persistDraft, DRAFT_DELAY);
  }
  window.addEventListener('pagehide', () => {
    if (timer !== undefined) persistDraft();
  });
  return { schedule, cancel };
}

function validate(data, fields) {
  const phone = data.phone.replace(/[\s-]/g, '');
  const day = data.date ? new Date(`${data.date}T12:00:00`) : null;
  const validDate =
    day && !Number.isNaN(day.getTime()) && day.getDay() !== 0 && data.date >= localDate();
  const validTime = [...fields.time.options].some(
    (option) => option.value === data.time && option.value
  );
  const messages = {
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
    if (hour * 60 + minute <= minutes) messages.time = 'Choose a future time today.';
  }
  return messages;
}

function renderRequests(requestList, clearRequests) {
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

function getFormElements() {
  const form = document.querySelector('#repair-form');
  if (!form) return;

  const fields = {
    name: form.querySelector('#customer-name'),
    phone: form.querySelector('#customer-phone'),
    service: form.querySelector('#service-select'),
    notes: form.querySelector('#repair-notes'),
    date: form.querySelector('#dropoff-date'),
    time: form.querySelector('#dropoff-time')
  };
  const errors = {
    name: form.querySelector('#name-error'),
    phone: form.querySelector('#phone-error'),
    service: form.querySelector('#service-error'),
    date: form.querySelector('#date-error'),
    time: form.querySelector('#time-error')
  };
  const formStatus = form.querySelector('#form-status');
  const draftStatus = form.querySelector('#draft-status');
  const clearDraft = form.querySelector('#clear-draft');
  const summary = document.querySelector('#enquiry-summary');
  const summaryHeading = document.querySelector('#enquiry-summary-title');
  const summaryWhatsapp = document.querySelector('#summary-whatsapp');
  const summaryEmail = document.querySelector('#summary-email');
  const summaryCopy = document.querySelector('#summary-copy');
  const summaryStatus = document.querySelector('#summary-status');
  const requestList = document.querySelector('#service-request-list');
  const clearRequests = document.querySelector('#clear-requests');
  const required = [
    ...Object.values(fields),
    ...Object.values(errors),
    formStatus,
    draftStatus,
    clearDraft,
    summary,
    summaryHeading,
    summaryWhatsapp,
    summaryEmail,
    summaryCopy,
    summaryStatus,
    requestList,
    clearRequests
  ];
  if (required.some((element) => !element)) return;
  return {
    form,
    fields,
    errors,
    formStatus,
    draftStatus,
    clearDraft,
    summary,
    summaryHeading,
    summaryWhatsapp,
    summaryEmail,
    summaryCopy,
    summaryStatus,
    requestList,
    clearRequests
  };
}

function renderSummary(ui, contact, message) {
  const { summaryWhatsapp, summaryEmail, summary, summaryHeading, formStatus, summaryStatus } = ui;
  const whatsappUrl = `https://wa.me/${contact.whatsappInternational}?text=${encodeURIComponent(message)}`;
  summaryWhatsapp.href = whatsappUrl;
  summaryEmail.href = `mailto:${contact.email}?subject=${encodeURIComponent('Bike repair enquiry')}&body=${encodeURIComponent(message)}`;
  summary.hidden = false;
  summaryHeading.focus();
  formStatus.className = 'form-status success';
  formStatus.textContent =
    'Enquiry ready. Open WhatsApp, copy the request, or open email to send it.';
  summaryStatus.textContent = '';

  return whatsappUrl;
}

export function initRepairForm(contact) {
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
  const drafts = createDraftSaver(dataFromForm, draftStatus);

  function fieldKeyFor(target) {
    return FIELD_KEYS.find((key) => fields[key] === target);
  }

  function dataFromForm() {
    return Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field.value.trim()])
    );
  }

  function setError(key, message) {
    fields[key].classList.toggle('has-error', Boolean(message));
    if (message) fields[key].setAttribute('aria-invalid', 'true');
    else fields[key].removeAttribute('aria-invalid');
    errors[key].textContent = message;
  }

  fields.date.min = localDate();
  const draft = readStored('sessionStorage', DRAFT_KEY, null);
  if (draft && typeof draft === 'object') {
    Object.entries(fields).forEach(([key, field]) => {
      if (typeof draft[key] === 'string') field.value = draft[key];
    });
    draftStatus.textContent = 'Your unfinished draft was restored from this tab.';
  }
  renderRequests(requestList, clearRequests);

  function handleFieldEdit(event) {
    const key = fieldKeyFor(event.target);
    if (!key) return;
    summary.hidden = true;
    currentMessage = '';
    if (errors[key]) setError(key, '');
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
    Object.entries(messages).forEach(([key, message]) => setError(key, message));
    const invalid = Object.keys(messages).find((key) => messages[key]);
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
    if (!stored) summaryStatus.textContent = 'This enquiry could not be saved on this device.';
    renderRequests(requestList, clearRequests);
    drafts.cancel();
    safeRemove('sessionStorage', DRAFT_KEY);
    draftStatus.textContent = '';

    if (!openWhatsapp(whatsappUrl))
      summaryStatus.textContent =
        'WhatsApp did not open automatically. Use the Open WhatsApp button.';
  });

  summaryCopy.addEventListener('click', () => copyRequest(currentMessage, summaryStatus));
  clearRequests.addEventListener('click', () => {
    if (!safeRemove('localStorage', REQUESTS_KEY)) {
      draftStatus.textContent = 'Saved enquiries could not be cleared on this device.';
    }
    renderRequests(requestList, clearRequests);
  });
  clearDraft.addEventListener('click', () => {
    form.reset();
    Object.keys(errors).forEach((key) => setError(key, ''));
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
