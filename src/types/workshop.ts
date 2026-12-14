export const SERVICE_IDS = [
  'basic-tune-up',
  'tyre-tube-replacement',
  'brake-overhaul',
  'gear-overhaul',
  'full-bike-rebuild',
  'puncture-repair',
  'chain-replacement',
  'custom-builds-upgrades'
] as const;

export type ServiceId = (typeof SERVICE_IDS)[number];
export const BIKE_TYPES = ['road', 'mountain', 'hybrid', 'bmx', 'children'] as const;
export type BikeType = (typeof BIKE_TYPES)[number];
export type BikeSelection = BikeType | 'other';
export type CategoryId = 'tuneup' | 'tyre' | 'brakes' | 'gears' | 'rebuild' | 'custom';
export type IconId =
  'asterisk' | 'wheel' | 'circle-plus' | 'gear' | 'rotate' | 'cross' | 'infinity' | 'arrow';
export type NonEmpty<T> = readonly [T, ...T[]];
export type BikePrice = number | 'not-offered';

export type Pricing =
  | {
      kind: 'fixed';
      amountPesewas: number;
      pricesByBikePesewas?: never;
      reason?: never;
    }
  | {
      kind: 'bike-dependent';
      pricesByBikePesewas: Readonly<Record<BikeType, BikePrice>>;
      reason: string;
      amountPesewas?: never;
    }
  | {
      kind: 'inspection-required';
      reason: string;
      amountPesewas?: never;
      pricesByBikePesewas?: never;
    };

export type Service = {
  name: string;
  description: string;
  category: CategoryId;
  icon: IconId;
  pricing: Pricing;
  includes: readonly ServiceId[];
  isNew?: true;
  highlight?: true;
};

export type RepairGuide = {
  topic: string;
  turnaround: string;
  title: string;
  explanation: string;
  tip: string;
  image: { src: string; alt: string };
  linkText: string;
  target:
    { kind: 'service'; serviceId: ServiceId } | { kind: 'inspection-enquiry'; reason: string };
};

export type Catalogue = {
  pricesUpdated: string;
  storageFeePerDayPesewas: number;
  categoryLabels: Readonly<Record<CategoryId, string>>;
  services: Readonly<Record<ServiceId, Service>>;
  repairGuides: NonEmpty<RepairGuide>;
};
