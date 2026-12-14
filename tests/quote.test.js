import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuoteSummary, quoteBreakdown } from '../src/quote.ts';
import { workshop } from '../src/data/workshop.ts';
import { validateWorkshop } from '../src/validate-workshop.ts';

test('catalogue keeps its service rules valid', () => {
  assert.deepEqual(validateWorkshop(workshop), []);
});

test('catalogue validation rejects prices and coverage that would mislead customers', () => {
  const invalid = structuredClone(workshop);
  invalid.services['basic-tune-up'].pricing.amountPesewas = 0;
  invalid.services['full-bike-rebuild'].includes.push('brake-overhaul');
  invalid.services['puncture-repair'].includes.push('full-bike-rebuild');
  invalid.services['gear-overhaul'].pricing.pricesByBikePesewas.mountain = 17000;
  const errors = validateWorkshop(invalid);
  assert.ok(errors.some((message) => message.includes('invalid fixed price')));
  assert.ok(errors.some((message) => message.includes('inspection work cannot be included')));
  assert.ok(errors.some((message) => message.includes('circular inclusion')));
  assert.ok(errors.some((message) => message.includes('prices do not vary by bike')));
});

test('a priced package cannot include work unavailable for that bike', () => {
  const invalid = structuredClone(workshop);
  invalid.services['full-bike-rebuild'].includes.push('gear-overhaul');
  assert.ok(
    validateWorkshop(invalid).some((message) =>
      message.includes('full-bike-rebuild: cannot include gear-overhaul for bmx bikes')
    )
  );

  invalid.services['full-bike-rebuild'].pricing.pricesByBikePesewas.bmx = 'not-offered';
  assert.ok(
    !validateWorkshop(invalid).some((message) =>
      message.includes('cannot include gear-overhaul for bmx bikes')
    )
  );
});

test('bike-dependent prices vary and inspection work never gets a number', () => {
  const quote = buildQuoteSummary(['gear-overhaul', 'brake-overhaul'], 'mountain');
  assert.equal(quote.pricedSubtotalPesewas, 19000);
  assert.deepEqual(
    quote.lines.map((line) => line.kind),
    ['priced', 'inspection']
  );
  assert.match(quoteBreakdown(quote), /Brake overhaul: inspection needed/);
  assert.match(quoteBreakdown(quote), /Priced subtotal: GH₵ 190/);
});

test('unavailable work is not presented as inspection or a zero price', () => {
  const quote = buildQuoteSummary(['gear-overhaul'], 'bmx');
  assert.equal(quote.pricedSubtotalPesewas, null);
  assert.equal(quote.lines[0].kind, 'not-offered');
});

test('a priced rebuild covers included work without hiding separate inspection work', () => {
  const quote = buildQuoteSummary(
    [
      'full-bike-rebuild',
      'basic-tune-up',
      'tyre-tube-replacement',
      'puncture-repair',
      'brake-overhaul'
    ],
    'mountain'
  );
  assert.equal(quote.pricedSubtotalPesewas, 48000);
  assert.equal(quote.lines.filter((line) => line.kind === 'included').length, 3);
  assert.equal(quote.lines.at(-1).kind, 'inspection');
});

test('an unknown bike keeps fixed prices and flags variable and inspection work', () => {
  const quote = buildQuoteSummary(
    ['basic-tune-up', 'gear-overhaul', 'custom-builds-upgrades'],
    'other'
  );
  assert.equal(quote.pricedSubtotalPesewas, 8000);
  assert.deepEqual(
    quote.lines.map((line) => line.kind),
    ['priced', 'bike-check', 'inspection']
  );
});

test('replacement includes a selected puncture patch', () => {
  const quote = buildQuoteSummary(['puncture-repair', 'tyre-tube-replacement'], 'road');
  assert.equal(quote.pricedSubtotalPesewas, 7500);
  assert.equal(quote.lines[0].kind, 'included');
});
