import { beforeEach, expect, test } from '@jest/globals';
import { renderWorkshop } from './render-workshop.ts';

const FIXED_PRICE_JOBS = [
  'Basic tune-up',
  'Tyre & tube replacement',
  'Puncture repair',
  'Chain replacement'
];

beforeEach(() => {
  document.body.innerHTML = `
    <div id="services-grid"></div>
    <p id="pricing-footnote"></p>
    <div id="estimator-options"></div>
    <select id="service-select"></select>
    <div id="repairs-guide-grid"></div>`;
});

function cardPrice(job: string): string {
  const card = [...document.querySelectorAll('.service-card')].find(
    (item) => item.querySelector('h3')?.textContent === job
  );
  const label = card?.querySelector('.small-label')?.textContent;
  const value = card?.querySelector('.service-bottom strong')?.textContent;
  return `${label} ${value}`;
}

function optionPrice(job: string): string {
  const option = [...document.querySelectorAll('.estimator-option')].find(
    (item) => item.querySelector('span')?.textContent === job
  );
  return option?.querySelector('strong')?.textContent ?? 'option missing';
}

test('service cards show fixed-price jobs as starting prices', () => {
  renderWorkshop();

  expect(FIXED_PRICE_JOBS.map(cardPrice)).toEqual(
    FIXED_PRICE_JOBS.map(() => expect.stringMatching(/^FROM GH₵ \d/))
  );
});

test('estimator options show fixed-price jobs as starting prices', () => {
  renderWorkshop();

  expect(FIXED_PRICE_JOBS.map(optionPrice)).toEqual(
    FIXED_PRICE_JOBS.map(() => expect.stringMatching(/^From GH₵ \d/))
  );
});

test('service cards never show an amount for inspection-only jobs', () => {
  renderWorkshop();

  expect(['Brake overhaul', 'Custom builds & upgrades'].map(cardPrice)).toEqual([
    'PRICE After inspection',
    'PRICE After inspection'
  ]);
});
