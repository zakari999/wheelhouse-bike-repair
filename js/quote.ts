// Pure quote rules: no page code, so they can be tested with node --test.
import type { BikeSelection, Service, ServiceId } from './catalogue-types.js';

export type Unpriced = 'inspection' | 'not-offered' | 'other-bike';

export type Quote = {
  priced: { id: ServiceId; amountPesewas: number }[];
  unpriced: { id: ServiceId; why: Unpriced }[];
  covered: { id: ServiceId; by: ServiceId }[];
  totalPesewas: number | null; // null means there is nothing to add up
};

export function priceFor(service: Service, bike: BikeSelection): number | Unpriced {
  if (bike === 'other') return 'other-bike';
  const { pricing } = service;
  if (pricing.kind === 'fixed') return pricing.amountPesewas;
  if (pricing.kind === 'bike-dependent') return pricing.pricesByBikePesewas[bike];
  return 'inspection';
}

export function getQuote(
  services: Readonly<Record<ServiceId, Service>>,
  selected: readonly ServiceId[],
  bike: BikeSelection
): Quote {
  const quote: Quote = { priced: [], unpriced: [], covered: [], totalPesewas: null };

  for (const id of selected) {
    // A job only covers another if it has a price for this bike
    const by = selected.find(
      (other) =>
        services[other].includes.includes(id) && typeof priceFor(services[other], bike) === 'number'
    );
    const price = priceFor(services[id], bike);

    if (by) quote.covered.push({ id, by });
    else if (typeof price === 'number') quote.priced.push({ id, amountPesewas: price });
    else quote.unpriced.push({ id, why: price });
  }

  if (quote.priced.length) {
    quote.totalPesewas = quote.priced.reduce((sum, job) => sum + job.amountPesewas, 0);
  }
  return quote;
}
