/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { workshop } from './data/workshop.ts';
import { formatGhs } from './quote.ts';

const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');

// Integration tests: the real page, catalogue, quote rules and estimator together.
beforeEach(async () => {
  sessionStorage.clear();
  localStorage.clear();
  document.body.innerHTML = page.body.innerHTML;
  // jsdom has no matchMedia.
  window.matchMedia = () => new EventTarget() as MediaQueryList;
  jest.resetModules();
  await import('./script.ts');
});

function chooseBike(bike: string): void {
  const select = document.querySelector<HTMLSelectElement>('#estimate-bike')!;
  select.value = bike;
  select.dispatchEvent(new Event('change'));
}

function tick(serviceId: string): void {
  document.querySelector<HTMLInputElement>(`input[value="${serviceId}"]`)!.checked = true;
}

function optionPrice(serviceId: string): string | null | undefined {
  return document
    .querySelector(`input[value="${serviceId}"]`)
    ?.closest('label')
    ?.querySelector('strong')?.textContent;
}

test('choosing a bike keeps fixed-price jobs marked as starting prices', () => {
  chooseBike('road');

  expect(optionPrice('basic-tune-up')).toMatch(/^From GH₵ \d/);
});

test('a subtotal that leaves out inspection work says so', () => {
  tick('basic-tune-up');
  tick('brake-overhaul');

  chooseBike('road');

  expect(document.querySelector('#estimate-summary')?.textContent).toContain(
    'The subtotal covers priced work only.'
  );
});

test('a fully priced subtotal still says Kwame confirms the price', () => {
  tick('basic-tune-up');

  chooseBike('road');

  expect(document.querySelector('#estimate-summary')?.textContent).toContain(
    'Kwame will confirm the final work and price.'
  );
});

test('the subtotal on the page adds up the chosen jobs', () => {
  const { 'basic-tune-up': tuneUp, 'chain-replacement': chain } = workshop.services;
  tick('basic-tune-up');
  tick('chain-replacement');

  chooseBike('road');

  expect(document.querySelector('#estimate-total')?.textContent).toBe(
    formatGhs(tuneUp.pricing.amountPesewas + chain.pricing.amountPesewas)
  );
});
