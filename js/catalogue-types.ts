export type ServiceId =
  | 'basic-tune-up'
  | 'tyre-tube-replacement'
  | 'brake-overhaul'
  | 'gear-overhaul'
  | 'full-bike-rebuild'
  | 'puncture-repair'
  | 'chain-replacement'
  | 'custom-builds-upgrades';

export type BikeType = 'road' | 'mountain' | 'hybrid' | 'bmx' | 'children';
export type BikeSelection = BikeType | 'other';
export type CategoryId = 'tuneup' | 'tyre' | 'brakes' | 'gears' | 'rebuild' | 'custom';
export type IconId =
  'asterisk' | 'wheel' | 'circle-plus' | 'gear' | 'rotate' | 'cross' | 'infinity' | 'arrow';
export type NonEmpty<T> = readonly [T, ...T[]];

// 'not-offered' is a deliberate answer. A missing bike type is a mistake.
export type BikePrice = number | 'not-offered';

export type Pricing =
  | { kind: 'fixed'; amountPesewas: number; pricesByBikePesewas?: never; reason?: never }
  | {
      kind: 'bike-dependent';
      pricesByBikePesewas: Readonly<Record<BikeType, BikePrice>>;
      reason: string; // why the price differs between bikes
      amountPesewas?: never;
    }
  | {
      kind: 'inspection-required';
      reason: string; // why Kwame has to see the bike first
      amountPesewas?: never;
      pricesByBikePesewas?: never;
    };

export type Service = {
  name: string;
  description: string;
  category: CategoryId;
  icon: IconId;
  pricing: Pricing;
  includes: readonly ServiceId[]; // jobs not charged again; [] if none
  isNew?: true; // shows the "New" badge
  highlight?: true; // the accent card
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
  pricesUpdated: string; // YYYY-MM
  storageFeePerDayPesewas: number;
  categoryLabels: Readonly<Record<CategoryId, string>>;
  services: Readonly<Record<ServiceId, Service>>;
  repairGuides: NonEmpty<RepairGuide>;
};
