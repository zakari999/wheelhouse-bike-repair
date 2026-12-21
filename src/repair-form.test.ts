import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { validate } from './repair-form.ts';

const request = {
  name: 'Ama Mensah',
  phone: '0244123456',
  service: 'Basic tune-up',
  notes: '',
  date: '2026-12-18',
  time: '10:00'
};

function timeField(): { time: HTMLSelectElement } {
  const time = document.createElement('select');
  time.append(new Option('Choose a time', ''), new Option('10:00', '10:00'));
  return { time };
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('accepts a drop-off time one minute from now', () => {
  jest.setSystemTime(new Date(2026, 11, 18, 9, 59));

  const errors = validate(request, timeField());

  expect(errors).toEqual({ name: '', phone: '', service: '', date: '', time: '' });
});

test('rejects a drop-off time that is exactly now', () => {
  jest.setSystemTime(new Date(2026, 11, 18, 10, 0));

  const errors = validate(request, timeField());

  expect(errors.time).toBe('Choose a future time today.');
});
