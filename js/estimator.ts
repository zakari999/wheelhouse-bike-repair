import { catalogue } from './catalogue.js';
import type { BikeSelection, ServiceId } from './catalogue-types.js';
import { getQuote, priceFor, type Quote, type Unpriced } from './quote.js';
import { formatPrice } from './render-catalogue.js';

// Matches the generated line so it is replaced instead of duplicated
const ESTIMATE_LINE_PATTERN = /^Estimate \([^)]+ bike\): /;

const WHY: Record<Unpriced, string> = {
  inspection: 'needs inspection',
  'not-offered': 'not offered for this bike',
  'other-bike': 'Kwame to confirm'
};

const { services } = catalogue;
const nameOf = (id: ServiceId) => services[id].name;

function priceTag(id: ServiceId, bike: BikeSelection | ''): string {
  if (!bike) return '';
  const price = priceFor(services[id], bike);
  if (typeof price === 'number') return formatPrice(price);
  if (price === 'inspection') return 'After inspection';
  return price === 'not-offered' ? 'Not offered' : 'To confirm';
}

function summarise(quote: Quote): string {
  const parts = quote.covered.map(
    ({ id, by }) => `${nameOf(id)} is included in ${nameOf(by)}, so it is not charged again.`
  );
  if (quote.unpriced.length) {
    const list = quote.unpriced.map(({ id, why }) => `${nameOf(id)} (${WHY[why]})`);
    parts.push(`Not priced: ${list.join(', ')}.`);
  }
  parts.push('This is not a final quote. Kwame confirms before starting.');
  return parts.join(' ');
}

function estimateLine(quote: Quote, bikeLabel: string): string {
  const priced = quote.priced.map(({ id }) => nameOf(id)).join(' + ');
  const total =
    quote.totalPesewas === null
      ? 'no price yet.'
      : `${priced}, subtotal ${formatPrice(quote.totalPesewas)}.`;
  const unpriced = quote.unpriced.map(({ id }) => nameOf(id)).join(', ');
  const confirm = unpriced ? ` To confirm: ${unpriced}.` : '';
  return `Estimate (${bikeLabel} bike): ${total}${confirm}`;
}

// Replace the old estimate line, keeping anything the customer typed
function mergeIntoNotes(notes: string, line: string): string {
  const kept = notes.split('\n').filter((text) => !ESTIMATE_LINE_PATTERN.test(text.trim()));
  return [...kept, line].join('\n').trim();
}

export function initQuoteEstimator(): void {
  const fieldset = document.querySelector('.estimator-options');
  const bikeSelect = document.querySelector<HTMLSelectElement>('#estimate-bike');
  const totalText = document.querySelector<HTMLElement>('#estimate-total');
  const summaryText = document.querySelector<HTMLElement>('#estimate-summary');
  const applyButton = document.querySelector<HTMLButtonElement>('#estimate-apply');
  const serviceSelect = document.querySelector<HTMLSelectElement>('#service-select');
  const notesInput = document.querySelector<HTMLTextAreaElement>('#repair-notes');

  if (
    !fieldset ||
    !bikeSelect ||
    !totalText ||
    !summaryText ||
    !applyButton ||
    !serviceSelect ||
    !notesInput
  ) {
    return;
  }

  const rows = (Object.keys(services) as ServiceId[]).map((id) => {
    const label = document.createElement('label');
    label.className = 'estimator-option';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'estimate-service';
    checkbox.value = id;
    const name = document.createElement('span');
    name.textContent = nameOf(id);
    const price = document.createElement('strong');
    label.append(checkbox, name, price);
    fieldset.append(label);
    return { id, checkbox, price };
  });

  const currentQuote = (): Quote | null => {
    const bike = bikeSelect.value as BikeSelection | '';
    const selected = rows.filter((row) => row.checkbox.checked).map((row) => row.id);
    return bike && selected.length ? getQuote(services, selected, bike) : null;
  };

  const update = () => {
    const bike = bikeSelect.value as BikeSelection | '';
    rows.forEach((row) => (row.price.textContent = priceTag(row.id, bike)));

    const quote = currentQuote();
    const total = quote?.totalPesewas ?? null;
    totalText.textContent = total === null ? '' : formatPrice(total);
    const totalBlock = totalText.closest<HTMLElement>('.estimator-total');
    if (totalBlock) totalBlock.hidden = total === null;
    summaryText.textContent = quote
      ? summarise(quote)
      : 'Select your bike type and tick at least one repair.';
    applyButton.disabled = !quote;
  };

  fieldset.addEventListener('change', update);
  bikeSelect.addEventListener('change', update);
  update();

  applyButton.addEventListener('click', () => {
    const quote = currentQuote();
    if (!quote) return;

    // The most expensive priced job, or the first unpriced one
    const [dearest] = [...quote.priced].sort((a, b) => b.amountPesewas - a.amountPesewas);
    const main = dearest ?? quote.unpriced[0];
    if (!main) return;
    serviceSelect.value = nameOf(main.id);
    serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));

    const labels: Record<string, string> = { bmx: 'BMX', children: 'children’s' };
    const bikeLabel = labels[bikeSelect.value] ?? bikeSelect.value;
    notesInput.value = mergeIntoNotes(notesInput.value.trim(), estimateLine(quote, bikeLabel));
    notesInput.dispatchEvent(new Event('input', { bubbles: true }));
    notesInput.focus();
  });
}
