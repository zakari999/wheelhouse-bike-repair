// Rules TypeScript cannot check. Returns one message per problem.
import type { Catalogue, ServiceId } from './catalogue-types.js';

export function validateCatalogue(catalogue: Catalogue): string[] {
  const problems: string[] = [];
  const { services } = catalogue;
  const ids = Object.keys(services) as ServiceId[];
  const names = new Set<string>();

  const text = (value: string, where: string) => {
    if (!value.trim()) problems.push(`${where} is blank`);
  };
  const amount = (value: number, where: string) => {
    if (!Number.isInteger(value) || value <= 0) {
      problems.push(`${where} must be a whole number above zero`);
    }
  };

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(catalogue.pricesUpdated)) {
    problems.push('pricesUpdated must be YYYY-MM');
  }
  amount(catalogue.storageFeePerDayPesewas, 'Storage fee');
  Object.entries(catalogue.categoryLabels).forEach(([id, label]) => text(label, `Category ${id}`));

  // Can this job be reached by following "includes" from the start job?
  const covers = (start: ServiceId, target: ServiceId, seen = new Set<ServiceId>()): boolean =>
    services[start].includes.some((next) => {
      if (next === target) return true;
      if (seen.has(next)) return false;
      seen.add(next);
      return covers(next, target, seen);
    });

  ids.forEach((id) => {
    const { name, description, pricing, includes } = services[id];
    text(name, `${id}: name`);
    text(description, `${id}: description`);
    if (names.has(name)) problems.push(`${id}: the name "${name}" is used twice`);
    names.add(name);

    if (pricing.kind === 'fixed') {
      amount(pricing.amountPesewas, `${id}: price`);
    } else {
      text(pricing.reason, `${id}: reason`);
    }

    if (pricing.kind === 'bike-dependent') {
      const all = Object.values(pricing.pricesByBikePesewas);
      const priced = all.filter((price) => price !== 'not-offered');
      priced.forEach((price) => amount(price, `${id}: bike price`));
      if (!priced.length) problems.push(`${id}: no bike type has a price`);
      else if (priced.length === all.length && new Set(all).size === 1) {
        problems.push(`${id}: every bike costs the same, so make it fixed`);
      }
    }

    if (covers(id, id)) problems.push(`${id}: covers itself, directly or through other jobs`);
    if (pricing.kind === 'inspection-required' && includes.length) {
      problems.push(`${id}: an inspection job cannot cover other jobs`);
    }
    includes.forEach((other) => {
      if (services[other].pricing.kind === 'inspection-required') {
        problems.push(`${id}: cannot cover inspection job ${other}`);
      }
    });
  });

  catalogue.repairGuides.forEach((guide, index) => {
    const where = `Repair guide ${index + 1}`;
    const { topic, turnaround, title, explanation, tip, image, linkText, target } = guide;
    const required = { topic, turnaround, title, explanation, tip, linkText, ...image };
    Object.entries(required).forEach(([field, value]) => text(value, `${where}: ${field}`));
    if (target.kind === 'inspection-enquiry') text(target.reason, `${where}: reason`);
  });

  return problems;
}
