// Builds the parts of the page that come from the catalogue.
import { catalogue } from './catalogue.js';
import type { IconId, Pricing, Service } from './catalogue-types.js';

const GLYPHS: Record<Exclude<IconId, 'wheel'>, string> = {
  asterisk: '✳',
  'circle-plus': '⊕',
  gear: '⚙',
  rotate: '↻',
  cross: '✚',
  infinity: '∞',
  arrow: '↗'
};

export function formatPrice(pesewas: number): string {
  const cedis = pesewas / 100;
  return `GH₵ ${Number.isInteger(cedis) ? cedis : cedis.toFixed(2)}`;
}

function describePrice(pricing: Pricing): { label: string; value: string; reason: string } {
  switch (pricing.kind) {
    case 'fixed':
      return { label: 'PRICE', value: formatPrice(pricing.amountPesewas), reason: '' };
    case 'bike-dependent': {
      const amounts = Object.values(pricing.pricesByBikePesewas).filter(
        (price): price is number => price !== 'not-offered'
      );
      return { label: 'FROM', value: formatPrice(Math.min(...amounts)), reason: pricing.reason };
    }
    case 'inspection-required':
      return { label: 'PRICED', value: 'After inspection', reason: pricing.reason };
  }
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function makeIcon(id: string): SVGSVGElement {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(namespace, 'use');
  use.setAttribute('href', `#${id}`);
  svg.append(use);
  return svg;
}

function makeCard(service: Service, index: number): HTMLElement {
  const card = make('article', service.highlight ? 'service-card accent-card' : 'service-card');
  card.dataset.category = service.category;

  const category = catalogue.categoryLabels[service.category].toUpperCase();
  const number = make('span', 'service-num', `${String(index + 1).padStart(2, '0')} / ${category}`);
  if (service.isNew) number.append(' ', make('span', 'service-badge', 'New'));

  const glyph = make('span', 'service-glyph');
  glyph.setAttribute('aria-hidden', 'true');
  if (service.icon === 'wheel') glyph.append(makeIcon('i-wheel'));
  else glyph.textContent = GLYPHS[service.icon];

  const top = make('div', 'service-top');
  top.append(number, glyph);

  const { label, value, reason } = describePrice(service.pricing);
  const price = make('div');
  price.append(make('span', 'small-label', label), make('strong', '', value));
  if (reason) price.append(make('small', 'price-reason', reason));

  const link = make('a', 'service-link');
  link.href = '#booking';
  link.dataset.service = service.name;
  link.setAttribute('aria-label', `Enquire about ${service.name}`);
  link.append(makeIcon('i-arrow-up'));

  const bottom = make('div', 'service-bottom');
  bottom.append(price, link);

  card.append(top, make('h3', '', service.name), make('p', '', service.description), bottom);
  return card;
}

export function renderCatalogue(): void {
  const services = Object.values(catalogue.services);

  document.querySelector('#services-grid')?.replaceChildren(...services.map(makeCard));

  // Keep "Not sure" as the last option in the booking dropdown
  const select = document.querySelector<HTMLSelectElement>('#service-select');
  if (select) {
    const notSure = select.options[select.options.length - 1] ?? null;
    services.forEach(({ name }) => select.add(new Option(name, name), notSure));
  }

  const storageFee = document.querySelector('#storage-fee');
  if (storageFee) storageFee.textContent = formatPrice(catalogue.storageFeePerDayPesewas);

  const footnote = document.querySelector('#pricing-footnote');
  if (footnote) {
    const updated = new Date(`${catalogue.pricesUpdated}-01T00:00:00Z`).toLocaleDateString(
      'en-GB',
      { month: 'long', year: 'numeric', timeZone: 'UTC' }
    );
    footnote.textContent = `“From” prices depend on your bike type. Kwame confirms jobs priced after inspection, and any extra work, before starting. Prices updated ${updated}.`;
  }
}
