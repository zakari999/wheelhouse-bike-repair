import { workshop } from './data/workshop.ts';
import type { BikeSelection, Service, ServiceId } from './types/workshop.ts';

export type QuoteLine =
  | { kind: 'priced'; serviceId: ServiceId; amountPesewas: number; reason?: string }
  | { kind: 'inspection'; serviceId: ServiceId; reason: string }
  | { kind: 'bike-check'; serviceId: ServiceId; reason: string }
  | { kind: 'not-offered'; serviceId: ServiceId; reason: string }
  | { kind: 'included'; serviceId: ServiceId; includedBy: ServiceId };

export type QuoteSummary = {
  bikeType: BikeSelection;
  lines: readonly QuoteLine[];
  pricedSubtotalPesewas: number | null;
};

export function formatGhs(pesewas: number): string {
  return `GH₵ ${(pesewas / 100).toLocaleString('en-GH', {
    minimumFractionDigits: pesewas % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function priceForBike(
  service: Service,
  bikeType: BikeSelection
): number | 'inspection' | 'bike-check' | 'not-offered' {
  if (service.pricing.kind === 'inspection-required') return 'inspection';
  if (service.pricing.kind === 'fixed') return service.pricing.amountPesewas;
  if (bikeType === 'other') return 'bike-check';
  return service.pricing.pricesByBikePesewas[bikeType];
}

export function buildQuoteSummary(
  selectedIds: readonly ServiceId[],
  bikeType: BikeSelection
): QuoteSummary {
  const selected = [...new Set(selectedIds)];
  const lines: QuoteLine[] = [];
  let subtotal = 0;
  let pricedCount = 0;

  for (const serviceId of selected) {
    const service = workshop.services[serviceId] as Service;
    if (!service) throw new Error(`Unknown service: ${serviceId}`);

    const covering = selected.find((candidateId) => {
      const candidate = workshop.services[candidateId] as Service;
      return (
        candidate.includes.includes(serviceId) &&
        typeof priceForBike(candidate, bikeType) === 'number'
      );
    });
    if (covering) {
      lines.push({ kind: 'included', serviceId, includedBy: covering });
      continue;
    }

    const price = priceForBike(service, bikeType);
    if (typeof price === 'number') {
      subtotal += price;
      pricedCount++;
      lines.push({
        kind: 'priced',
        serviceId,
        amountPesewas: price,
        ...(service.pricing.kind === 'bike-dependent' ? { reason: service.pricing.reason } : {})
      });
    } else if (price === 'inspection' && service.pricing.kind === 'inspection-required') {
      lines.push({ kind: 'inspection', serviceId, reason: service.pricing.reason });
    } else if (price === 'not-offered') {
      lines.push({
        kind: 'not-offered',
        serviceId,
        reason: 'This service is not offered for this bike type.'
      });
    } else {
      lines.push({
        kind: 'bike-check',
        serviceId,
        reason: 'Ask Kwame to check this bike before pricing.'
      });
    }
  }

  return { bikeType, lines, pricedSubtotalPesewas: pricedCount ? subtotal : null };
}

export function quoteBreakdown(summary: QuoteSummary): string {
  const bike = summary.bikeType === 'other' ? 'Other / not sure' : summary.bikeType;
  const lines = [`Bike type: ${bike}`, 'Selected work:'];
  for (const line of summary.lines) {
    const name = workshop.services[line.serviceId].name;
    if (line.kind === 'priced') lines.push(`- ${name}: ${formatGhs(line.amountPesewas)}`);
    if (line.kind === 'inspection') lines.push(`- ${name}: inspection needed. ${line.reason}`);
    if (line.kind === 'bike-check') lines.push(`- ${name}: bike check needed. ${line.reason}`);
    if (line.kind === 'not-offered') lines.push(`- ${name}: not offered for this bike type.`);
    if (line.kind === 'included')
      lines.push(`- ${name}: included in ${workshop.services[line.includedBy].name}.`);
  }
  lines.push(
    summary.pricedSubtotalPesewas === null
      ? 'Priced subtotal: none yet.'
      : `Priced subtotal: ${formatGhs(summary.pricedSubtotalPesewas)} (excludes unpriced work).`
  );
  lines.push('Kwame will confirm the work and final price before starting.');
  return lines.join('\n');
}
