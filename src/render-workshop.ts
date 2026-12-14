import { workshop } from './data/workshop.ts';
import { formatGhs } from './quote.ts';
import type { CategoryId, Service, ServiceId } from './types/workshop.ts';

export const serviceEntries = Object.entries(workshop.services) as [ServiceId, Service][];
const inspectionOption = 'Not sure — need an inspection';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  content?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function arrowIcon(): SVGSVGElement {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.classList.add('icon');
  icon.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#i-arrow-up');
  icon.append(use);
  return icon;
}

function displayedPrice(service: Service): { label: string; value: string; reason: string } {
  if (service.pricing.kind === 'fixed')
    return { label: 'PRICE', value: formatGhs(service.pricing.amountPesewas), reason: '' };
  if (service.pricing.kind === 'inspection-required')
    return { label: 'PRICE', value: 'After inspection', reason: service.pricing.reason };
  const prices = Object.values(service.pricing.pricesByBikePesewas).filter(
    (price): price is number => typeof price === 'number'
  );
  return {
    label: 'FROM',
    value: formatGhs(Math.min(...prices)),
    reason: service.pricing.reason
  };
}

function renderServices(): void {
  const grid = document.querySelector<HTMLElement>('#services-grid');
  const select = document.querySelector<HTMLSelectElement>('#service-select');
  const options = document.querySelector<HTMLElement>('#estimator-options');
  if (!grid || !select || !options) throw new Error('Service containers are missing');

  for (const [index, [id, service]] of serviceEntries.entries()) {
    const card = element('article', `service-card${service.highlight ? ' accent-card' : ''}`);
    card.dataset.category = service.category;
    const top = element('div', 'service-top');
    const number = element(
      'span',
      'service-num',
      `${String(index + 1).padStart(2, '0')} / ${workshop.categoryLabels[service.category as CategoryId].toUpperCase()} `
    );
    if (service.isNew) number.append(element('span', 'service-badge', 'New'));
    const glyphs: Record<Service['icon'], string> = {
      asterisk: '✳',
      wheel: '◉',
      'circle-plus': '⊕',
      gear: '⚙',
      rotate: '↻',
      cross: '✚',
      infinity: '∞',
      arrow: '↗'
    };
    const glyph = element('span', 'service-glyph', glyphs[service.icon]);
    glyph.setAttribute('aria-hidden', 'true');
    top.append(number, glyph);
    const heading = element('h3', undefined, service.name);
    const description = element('p', undefined, service.description);
    const bottom = element('div', 'service-bottom');
    const price = displayedPrice(service);
    const priceGroup = element('div');
    priceGroup.append(
      element('span', 'small-label', price.label),
      element('strong', undefined, price.value)
    );
    if (price.reason) priceGroup.append(element('p', 'service-price-reason', price.reason));
    const link = element('a', 'service-link');
    link.href = '#booking';
    link.dataset.service = service.name;
    link.dataset.serviceId = id;
    link.setAttribute('aria-label', `Enquire about ${service.name}`);
    link.append(arrowIcon());
    bottom.append(priceGroup, link);
    card.append(top, heading, description, bottom);
    grid.append(card);

    select.append(new Option(service.name, service.name));
    const option = element('label', 'estimator-option');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'estimate-service';
    checkbox.value = id;
    option.append(checkbox, element('span', undefined, service.name));
    const optionPrice = element(
      'strong',
      undefined,
      price.label === 'FROM' ? `From ${price.value}` : price.value
    );
    optionPrice.dataset.defaultPrice = optionPrice.textContent;
    option.append(optionPrice);
    options.append(option);
  }
  select.append(new Option(inspectionOption, inspectionOption));
}

function renderGuides(): void {
  const grid = document.querySelector<HTMLElement>('#repairs-guide-grid');
  if (!grid) throw new Error('Repair guide container is missing');
  for (const [index, guide] of workshop.repairGuides.entries()) {
    const card = element('article', 'repair-guide-card');
    const media = element('div', 'repair-guide-media');
    const image = element('img', 'repair-guide-img');
    image.src = guide.image.src;
    image.alt = guide.image.alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    media.append(image);
    const body = element('div', 'repair-guide-body');
    const meta = element('div', 'repair-guide-meta');
    meta.append(
      element('span', undefined, `${String(index + 1).padStart(2, '0')} / ${guide.topic}`),
      element('span', 'repair-turnaround', guide.turnaround)
    );
    const tip = element('p', 'repair-tip');
    tip.append(element('strong', undefined, 'Tip: '), document.createTextNode(guide.tip));
    const link = element('a', 'text-link', guide.linkText);
    link.href = '#booking';
    link.dataset.service =
      guide.target.kind === 'service'
        ? workshop.services[guide.target.serviceId].name
        : inspectionOption;
    if (guide.target.kind === 'inspection-enquiry') {
      link.dataset.inspectionTitle = guide.title;
      link.dataset.inspectionReason = guide.target.reason;
    }
    link.append(arrowIcon());
    body.append(
      meta,
      element('h3', undefined, guide.title),
      element('p', undefined, guide.explanation),
      tip,
      link
    );
    card.append(media, body);
    grid.append(card);
  }
}

export function renderWorkshop(): void {
  renderServices();
  renderGuides();
  const storageFee = document.querySelector<HTMLElement>('#storage-fee');
  if (storageFee) storageFee.textContent = formatGhs(workshop.storageFeePerDayPesewas);
  const footnote = document.querySelector<HTMLElement>('#pricing-footnote');
  if (footnote)
    footnote.textContent = `Lab example prices, updated ${workshop.pricesUpdated}. Kwame confirms the work and final price before starting. Pricing assumptions need workshop confirmation.`;
}
