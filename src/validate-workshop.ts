import { BIKE_TYPES, SERVICE_IDS } from './types/workshop.ts';
import type { Catalogue, ServiceId } from './types/workshop.ts';

const nonblank = (value: string): boolean => value.trim().length > 0;
const positivePesewas = (value: number): boolean => Number.isSafeInteger(value) && value > 0;

export function validateWorkshop(catalogue: Catalogue): string[] {
  const errors: string[] = [];
  const names = new Set<string>();
  const ids = Object.keys(catalogue.services);
  for (const id of SERVICE_IDS) if (!ids.includes(id)) errors.push(`Missing service: ${id}`);
  for (const id of ids)
    if (!SERVICE_IDS.includes(id as ServiceId)) errors.push(`Unknown service: ${id}`);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(catalogue.pricesUpdated))
    errors.push('pricesUpdated must be YYYY-MM');
  if (!positivePesewas(catalogue.storageFeePerDayPesewas))
    errors.push('Storage fee must be a positive whole number of pesewas');

  for (const id of SERVICE_IDS) {
    const service = catalogue.services[id];
    if (!service) continue;
    if (!nonblank(service.name) || !nonblank(service.description))
      errors.push(`${id}: blank content`);
    if (names.has(service.name)) errors.push(`${id}: duplicate service name`);
    names.add(service.name);
    if (service.pricing.kind === 'fixed' && !positivePesewas(service.pricing.amountPesewas))
      errors.push(`${id}: invalid fixed price`);
    if (service.pricing.kind === 'inspection-required' && !nonblank(service.pricing.reason))
      errors.push(`${id}: inspection reason is blank`);
    if (service.pricing.kind === 'bike-dependent') {
      const pricing = service.pricing;
      if (!nonblank(pricing.reason)) errors.push(`${id}: bike price reason is blank`);
      const prices = BIKE_TYPES.map((bike) => pricing.pricesByBikePesewas[bike]);
      const offered = prices.filter((price): price is number => typeof price === 'number');
      if (!offered.length) errors.push(`${id}: no bike type has a price`);
      if (new Set(offered).size < 2) errors.push(`${id}: prices do not vary by bike`);
      for (const [index, price] of prices.entries())
        if (price !== 'not-offered' && !positivePesewas(price))
          errors.push(`${id}: invalid price for ${BIKE_TYPES[index]}`);
    }
    for (const included of service.includes) {
      if (!SERVICE_IDS.includes(included))
        errors.push(`${id}: unknown included service ${included}`);
      if (included === id) errors.push(`${id}: cannot include itself`);
      if (
        service.pricing.kind === 'inspection-required' ||
        catalogue.services[included]?.pricing.kind === 'inspection-required'
      )
        errors.push(`${id}: inspection work cannot be included`);
      const includedService = catalogue.services[included];
      if (includedService?.pricing.kind === 'bike-dependent') {
        for (const bike of BIKE_TYPES) {
          const coveringOffered =
            service.pricing.kind === 'fixed' ||
            (service.pricing.kind === 'bike-dependent' &&
              service.pricing.pricesByBikePesewas[bike] !== 'not-offered');
          if (
            coveringOffered &&
            includedService.pricing.pricesByBikePesewas[bike] === 'not-offered'
          )
            errors.push(`${id}: cannot include ${included} for ${bike} bikes`);
        }
      }
    }
  }

  function visit(id: ServiceId, path: Set<ServiceId>): void {
    if (path.has(id)) {
      errors.push(`${id}: circular inclusion rule`);
      return;
    }
    const next = new Set(path);
    next.add(id);
    for (const child of catalogue.services[id]?.includes ?? []) visit(child, next);
  }
  for (const id of SERVICE_IDS) visit(id, new Set());

  for (const [index, guide] of catalogue.repairGuides.entries()) {
    if (
      ![
        guide.topic,
        guide.title,
        guide.turnaround,
        guide.explanation,
        guide.tip,
        guide.linkText,
        guide.image.src,
        guide.image.alt
      ].every(nonblank)
    )
      errors.push(`Guide ${index + 1}: blank content`);
    if (guide.target.kind === 'service' && !SERVICE_IDS.includes(guide.target.serviceId))
      errors.push(`Guide ${index + 1}: unknown service`);
    if (guide.target.kind === 'inspection-enquiry' && !nonblank(guide.target.reason))
      errors.push(`Guide ${index + 1}: blank inspection reason`);
  }
  return errors;
}
