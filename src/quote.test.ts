import { expect, test } from '@jest/globals';
import { buildQuoteSummary, formatGhs, priceForBike, quoteBreakdown } from './quote.ts';
import type { Service } from './types/workshop.ts';

const gearJob: Service = {
  name: 'Gears',
  description: 'Gear work',
  category: 'gears',
  icon: 'gear',
  includes: [],
  pricing: {
    kind: 'bike-dependent',
    reason: 'Mountain gears take longer.',
    pricesByBikePesewas: {
      road: 100,
      mountain: 200,
      hybrid: 300,
      bmx: 'not-offered',
      children: 400
    }
  }
};

test('shows pesewas as cedis with two decimal places', () => {
  const text = formatGhs(7550);

  expect(text).toBe('GH₵ 75.50');
});

test('charges the price listed for the chosen bike', () => {
  const price = priceForBike(gearJob, 'mountain');

  expect(price).toBe(200);
});

test('inspection-only work has no subtotal rather than a zero price', () => {
  const quote = buildQuoteSummary(['brake-overhaul'], 'road');

  expect(quote.pricedSubtotalPesewas).toBeNull();
});

test('an enquiry for inspection-only work never quotes an amount', () => {
  const quote = buildQuoteSummary(['brake-overhaul'], 'road');

  const message = quoteBreakdown(quote);

  expect(message).not.toContain('GH₵');
});

test('an enquiry with a price says Kwame confirms the final amount', () => {
  const quote = buildQuoteSummary(['basic-tune-up'], 'road');

  const message = quoteBreakdown(quote);

  expect(message).toContain('Kwame will confirm the work and final price before starting.');
});

test('a rebuild with no price for an unknown bike does not absorb the priced jobs', () => {
  const quote = buildQuoteSummary(['full-bike-rebuild', 'basic-tune-up'], 'other');

  const lines = quote.lines.map((line) => `${line.serviceId}: ${line.kind}`);

  expect(lines).toEqual(['full-bike-rebuild: bike-check', 'basic-tune-up: priced']);
});
