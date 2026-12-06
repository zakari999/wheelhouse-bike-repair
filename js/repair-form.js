const DRAFT_KEY = 'wheelhouse-repair-draft-v1';
const REQUESTS_KEY = 'wheelhouse-prepared-requests-v1';

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function readStored(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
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

export function initRepairForm(contact) {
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
  let currentMessage = '';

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

  function validate(data) {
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
    if (validDate && data.date === localDate() && data.time) {
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      const [hour, minute] = data.time.split(':').map(Number);
      if (hour * 60 + minute <= minutes) messages.time = 'Choose a future time today.';
    }
    Object.entries(messages).forEach(([key, message]) => setError(key, message));
    return Object.keys(messages).find((key) => messages[key]);
  }

  function renderRequests() {
    const saved = readStored(localStorage, REQUESTS_KEY, []);
    const requests = Array.isArray(saved) ? saved : [];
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
    Object.entries(fields).forEach(([key, field]) => {
      if (typeof draft[key] === 'string') field.value = draft[key];
    });
    draftStatus.textContent = 'Your unfinished draft was restored from this tab.';
  }
  renderRequests();

  form.addEventListener('input', (event) => {
    summary.hidden = true;
    currentMessage = '';
    const key = Object.keys(fields).find((fieldKey) => fields[fieldKey] === event.target);
    if (key && errors[key]) setError(key, '');
    if (formStatus.classList.contains('error')) formStatus.textContent = '';
    formStatus.className = 'form-status';
    draftStatus.textContent = writeStored(sessionStorage, DRAFT_KEY, dataFromForm())
      ? 'Draft saved in this tab.'
      : 'Draft could not be saved on this device.';
  });
  form.addEventListener('change', (event) => {
    form.dispatchEvent(new Event('input', { bubbles: false }));
    const key = Object.keys(fields).find((fieldKey) => fields[fieldKey] === event.target);
    if (key && errors[key]) setError(key, '');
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

    const saved = readStored(localStorage, REQUESTS_KEY, []);
    const requests = Array.isArray(saved) ? saved : [];
    const latest = requests[requests.length - 1];
    const isDuplicate = latest && Object.keys(fields).every((key) => latest[key] === data[key]);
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

    let popup;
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
    Object.keys(errors).forEach((key) => setError(key, ''));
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
