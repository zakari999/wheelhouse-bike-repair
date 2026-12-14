import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validate,
  isRequest,
  readRequests,
  saveRequest,
  createDraftSaver,
  safeRemove,
  makeMessage
} from '../src/repair-form.ts';

const request = {
  name: 'Review Test',
  phone: '0244123456',
  service: 'Brake overhaul',
  notes: '',
  date: '2030-01-07',
  time: '10:00'
};
const fields = { time: { options: [{ value: '' }, { value: '10:00' }] } };
function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
}
afterEach(() => {
  delete globalThis.window;
});

test('valid future enquiry passes; missing and invalid times retain a time error', () => {
  assert.ok(Object.values(validate(request, fields)).every((message) => message === ''));
  for (const time of ['', 'bad', '03:00']) assert.ok(validate({ ...request, time }, fields).time);
  assert.ok(validate({ ...request, date: '2030-01-06' }, fields).date);
});
test('same-day missing time is rejected before past-time comparison', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2030, 0, 7, 11).getTime() });
  assert.equal(
    validate({ ...request, time: '' }, fields).time,
    'Choose a time during workshop hours.'
  );
  assert.equal(validate(request, fields).time, 'Choose a future time today.');
});
test('stored requests require every string field, including optional notes', () => {
  for (const value of [null, [], {}, { ...request, notes: undefined }, { ...request, phone: 123 }])
    assert.equal(isRequest(value), false);
  assert.equal(isRequest(request), true);
});
test('malformed history is filtered and repeated complete enquiries are deduplicated', () => {
  globalThis.window = { localStorage: storage() };
  window.localStorage.setItem(
    'wheelhouse-prepared-requests-v1',
    JSON.stringify([null, { name: 'broken' }, request])
  );
  assert.deepEqual(readRequests(), [request]);
  assert.equal(saveRequest(request), true);
  assert.deepEqual(readRequests(), [request]);
  saveRequest({ ...request, notes: 'New issue' });
  assert.equal(readRequests().length, 2);
});
test('different bike-aware selections are saved and reflected in the message', () => {
  globalThis.window = { localStorage: storage() };
  const road = { ...request, quote: { bikeType: 'road', selectedIds: ['gear-overhaul'] } };
  const mountain = { ...request, quote: { bikeType: 'mountain', selectedIds: ['gear-overhaul'] } };
  assert.equal(saveRequest(road), true);
  assert.equal(saveRequest(mountain), true);
  assert.equal(readRequests().length, 2);
  assert.match(makeMessage(mountain), /Bike type: mountain/);
  assert.match(makeMessage(mountain), /Gear system overhaul: GH₵ 190/);
  assert.doesNotMatch(makeMessage(mountain), /GH₵ 170/);
});
test('inspection guide context reaches the enquiry and saved requests', () => {
  globalThis.window = { localStorage: storage() };
  const inspection = {
    title: 'Wobbly wheels & creaks',
    reason: 'The work depends on how bent the wheel or how worn the bearings are.'
  };
  const guided = { ...request, service: 'Not sure — need an inspection', inspection };
  assert.match(makeMessage(guided), /Inspection enquiry: Wobbly wheels & creaks/);
  assert.match(makeMessage(guided), /Why inspection is needed: The work depends/);
  assert.equal(saveRequest(guided), true);
  assert.deepEqual(readRequests(), [guided]);
  assert.equal(saveRequest({ ...guided, inspection: null }), true);
  assert.equal(readRequests().length, 2);
  assert.equal(
    isRequest({ ...guided, inspection: { title: '', reason: inspection.reason } }),
    false
  );
});
test('storage access denial is handled, including the window getter', () => {
  globalThis.window = {};
  Object.defineProperty(window, 'localStorage', {
    get() {
      throw new Error('Denied');
    }
  });
  assert.deepEqual(readRequests(), []);
  assert.equal(saveRequest(request), false);
  assert.equal(safeRemove('localStorage', 'key'), false);
});
test('draft writes are debounced, cancelled on clear, and flushed on page exit', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let writes = 0;
  let exit;
  globalThis.window = {
    sessionStorage: {
      setItem() {
        writes++;
      }
    },
    addEventListener(name, handler) {
      if (name === 'pagehide') exit = handler;
    }
  };
  const status = {};
  const saver = createDraftSaver(() => request, status);
  saver.schedule();
  t.mock.timers.tick(200);
  saver.schedule();
  t.mock.timers.tick(299);
  assert.equal(writes, 0);
  t.mock.timers.tick(1);
  assert.equal(writes, 1);
  saver.schedule();
  saver.cancel();
  t.mock.timers.tick(500);
  assert.equal(writes, 1);
  saver.schedule();
  exit();
  assert.equal(writes, 2);
  t.mock.timers.tick(500);
  assert.equal(writes, 2);
});
test('feedback is a live region and each validated field references an existing error', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="summary-status" role="status" aria-live="polite"/);
  for (const [id, error] of [
    ['customer-name', 'name-error'],
    ['customer-phone', 'phone-error'],
    ['service-select', 'service-error'],
    ['dropoff-date', 'date-error'],
    ['dropoff-time', 'time-error']
  ]) {
    assert.match(html, new RegExp(`id="${id}"[^>]*aria-describedby="${error}(?: [^"]+)?"`));
    assert.match(html, new RegExp(`id="${error}" role="alert"`));
  }
  assert.match(html, /id="inspection-context"[^>]*role="status"/);
});
