/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { beforeEach, expect, jest, test } from '@jest/globals';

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
