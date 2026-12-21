/** @jest-environment jsdom */

import { beforeEach, describe, expect, it } from '@jest/globals';
import { workshop } from './data/workshop.ts';
import { initPriceUpdateForm } from './price-update.ts';

function getPriceInput(key: string): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(`#price-${key}`);
  if (!input) throw new Error(`Missing price input: ${key}`);
  return input;
}

function submit(form: HTMLFormElement): void {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

function mountPriceForm(): HTMLFormElement {
  document.body.innerHTML = '<section id="visit"></section>';
  initPriceUpdateForm();

  const login = document.querySelector<HTMLFormElement>('.workshop-login');
  const form = document.querySelector<HTMLFormElement>('#price-update-form');
  if (!login || !form) throw new Error('Price update forms did not mount');

  const loginFields = login.querySelectorAll<HTMLInputElement>('input');
  if (!loginFields[0] || !loginFields[1]) throw new Error('Login fields missing');
  loginFields[0].value = 'kwame';
  loginFields[1].value = '1234';
  submit(login);

  return form;
}

beforeEach(() => {
  document.body.innerHTML = '';
  Element.prototype.scrollIntoView = () => undefined;
});

describe('workshop price update form', () => {
  it('keeps the price section hidden before login', () => {
    document.body.innerHTML = '<section id="visit"></section>';

    initPriceUpdateForm();

    expect(document.querySelector<HTMLElement>('#price-update')?.hidden).toBe(true);
  });

  it('keeps the price section hidden after an incorrect password', () => {
    document.body.innerHTML = '<section id="visit"></section>';
    initPriceUpdateForm();
    const login = document.querySelector<HTMLFormElement>('.workshop-login')!;
    const inputs = login.querySelectorAll('input');
    inputs[0]!.value = 'kwame';
    inputs[1]!.value = 'wrong';

    submit(login);

    expect(document.querySelector<HTMLElement>('#price-update')?.hidden).toBe(true);
    expect(login.textContent).toContain('Incorrect username or password.');
  });

  it('opens the price section after the correct login', () => {
    mountPriceForm();

    expect(document.querySelector<HTMLElement>('#price-update')?.hidden).toBe(false);
    expect(document.querySelector<HTMLFormElement>('.workshop-login')?.hidden).toBe(true);
  });

  it('rejects a zero price without preparing a draft', () => {
    const form = mountPriceForm();
    const input = getPriceInput('basic-tune-up');
    input.value = '0';

    submit(form);

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(form.querySelector<HTMLAnchorElement>('a.btn')?.hidden).toBe(true);
  });

  it('rejects amounts that cannot be represented safely in pesewas', () => {
    const form = mountPriceForm();
    const input = getPriceInput('basic-tune-up');
    input.value = '90071992547409.93';

    submit(form);

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(form.querySelector<HTMLAnchorElement>('a.btn')?.hidden).toBe(true);
  });

  it('treats one decimal digit as tens of pesewas', () => {
    const form = mountPriceForm();
    getPriceInput('basic-tune-up').value = '85.5';

    submit(form);

    const link = form.querySelector<HTMLAnchorElement>('a.btn')!;
    expect(new URL(link.href).searchParams.get('text')).toContain('GH₵ 85.50');
  });

  it('previews a changed amount with its old and new prices', () => {
    mountPriceForm();
    const input = getPriceInput('basic-tune-up');
    input.value = '90';

    input.dispatchEvent(new Event('input', { bubbles: true }));

    expect(input.parentElement?.querySelector('.price-update-preview')?.textContent).toBe(
      'GH₵ 80 → GH₵ 90'
    );
  });

  it('hides the prepared draft when a price is edited again', () => {
    const form = mountPriceForm();
    const input = getPriceInput('basic-tune-up');
    input.value = '90';
    submit(form);
    const link = form.querySelector<HTMLAnchorElement>('a.btn')!;
    expect(link.hidden).toBe(false);
    input.value = '95';

    input.dispatchEvent(new Event('input', { bubbles: true }));

    expect(link.hidden).toBe(true);
    expect(form.querySelector('.price-update-status')?.textContent).toBe('');
  });

  it('offers fixed and bike-specific prices but no invented inspection price', () => {
    const form = mountPriceForm();

    expect(form.querySelector('#price-basic-tune-up')).not.toBeNull();
    expect(form.querySelector('#price-gear-overhaul-mountain')).not.toBeNull();
    expect(form.querySelector('#price-gear-overhaul-bmx')).toBeNull();
    expect(form.querySelector('#price-brake-overhaul')).toBeNull();
    expect(form.querySelector('#price-custom-builds-upgrades')).toBeNull();
    expect(form.querySelector('#price-storage-fee')).not.toBeNull();
  });

  it('blocks invalid amounts and points to the field needing correction', () => {
    const form = mountPriceForm();
    const input = getPriceInput('basic-tune-up');
    input.value = '80.123';

    submit(form);

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);
    expect(form.querySelector('.price-update-error')?.textContent).toContain(
      'up to 2 decimal places'
    );
    expect(form.querySelector<HTMLAnchorElement>('a.btn[href^="https://wa.me/"]')).toBeNull();
  });

  it('does not call an unchanged catalogue amount a price change', () => {
    const form = mountPriceForm();
    getPriceInput('basic-tune-up').value = '80';

    submit(form);

    const status = form.querySelector<HTMLElement>('.price-update-status');
    const link = form.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]');

    expect(status?.textContent).toContain('No price changes');
    expect(link?.hidden ?? true).toBe(true);
  });

  it('omits unchanged fields when another price actually changes', () => {
    const form = mountPriceForm();
    getPriceInput('basic-tune-up').value = '80';
    getPriceInput('tyre-tube-replacement').value = '85.50';

    submit(form);

    const link = form.querySelector<HTMLAnchorElement>('a.btn');
    const message = new URL(link?.href ?? 'https://wa.me/').searchParams.get('text') ?? '';

    expect(message).toContain('Tyre & tube replacement: GH₵ 75 → GH₵ 85.50');
    expect(message).not.toContain('Basic tune-up');
    expect(form.querySelector('.price-update-status')?.textContent).toContain('1 price change');
  });

  it('prepares a recipient-free draft without publishing a new catalogue price', () => {
    const form = mountPriceForm();
    getPriceInput('basic-tune-up').value = '90';

    submit(form);

    const link = form.querySelector<HTMLAnchorElement>('a.btn');
    const url = new URL(link?.href ?? 'https://invalid.example/');
    const message = url.searchParams.get('text') ?? '';

    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/');
    expect(message).toContain('Basic tune-up: GH₵ 80 → GH₵ 90');
    expect(message).toContain('Please update the catalogue and publish the new prices.');
    expect(link?.hidden).toBe(false);
    expect(form.textContent).toContain('This form does not send or publish price changes');
    expect(workshop.services['basic-tune-up'].pricing).toEqual({
      kind: 'fixed',
      amountPesewas: 8000
    });
  });
});
