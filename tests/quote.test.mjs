import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogue } from '../js/catalogue.ts';
import { getQuote } from '../js/quote.ts';

const quote = (ids, bike) => getQuote(catalogue.services, ids, bike);

test('rebuild covers the tune-up but not the brakes', () => {
  const result = quote(['full-bike-rebuild', 'basic-tune-up', 'brake-overhaul'], 'mountain');
  assert.equal(result.totalPesewas, 48000);
  assert.equal(result.covered[0].id, 'basic-tune-up');
  assert.equal(result.unpriced[0].why, 'inspection');
});

test('a job not offered for the bike has no price', () => {
  const result = quote(['gear-overhaul'], 'bmx');
  assert.equal(result.totalPesewas, null);
  assert.equal(result.unpriced[0].why, 'not-offered');
});

test('other bikes get no prices and no covering', () => {
  const result = quote(['full-bike-rebuild', 'puncture-repair'], 'other');
  assert.equal(result.totalPesewas, null);
  assert.equal(result.unpriced.length, 2);
});
