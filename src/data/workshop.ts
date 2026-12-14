import type { Catalogue } from '../types/workshop.ts';

// Lab assumptions. Kwame must confirm these prices and service rules before a real launch.
export const workshop = {
  pricesUpdated: '2026-11',
  storageFeePerDayPesewas: 1000,
  categoryLabels: {
    tuneup: 'General maintenance',
    tyre: 'Flat tyre',
    brakes: 'Brake trouble',
    gears: 'Slipping gears',
    rebuild: 'Full rebuild',
    custom: 'Custom work'
  },
  services: {
    'basic-tune-up': {
      name: 'Basic tune-up',
      description:
        'Brake and gear adjustments, safety check, chain lubrication, and a little extra care for your everyday ride.',
      category: 'tuneup',
      icon: 'asterisk',
      pricing: { kind: 'fixed', amountPesewas: 8000 },
      includes: []
    },
    'tyre-tube-replacement': {
      name: 'Tyre & tube replacement',
      description:
        'New tubes and tyres, plus a careful check for glass, thorns, and anything else that might cause the next puncture.',
      category: 'tyre',
      icon: 'wheel',
      pricing: { kind: 'fixed', amountPesewas: 7500 },
      includes: ['puncture-repair']
    },
    'brake-overhaul': {
      name: 'Brake overhaul',
      description:
        'Brake pad and cable work, lever adjustment, alignment, and hydraulic system servicing where needed.',
      category: 'brakes',
      icon: 'circle-plus',
      pricing: {
        kind: 'inspection-required',
        reason: 'Kwame needs to inspect the brake system and worn parts before pricing this work.'
      },
      includes: []
    },
    'gear-overhaul': {
      name: 'Gear system overhaul',
      description:
        'Derailleur setup, cable replacement, indexing, and chain checks to get your shifting feeling smooth again.',
      category: 'gears',
      icon: 'gear',
      pricing: {
        kind: 'bike-dependent',
        pricesByBikePesewas: {
          road: 17000,
          mountain: 19000,
          hybrid: 17000,
          bmx: 'not-offered',
          children: 17000
        },
        reason:
          'Mountain bike gears can take longer to set up. BMX bikes generally have no gear system to overhaul.'
      },
      includes: []
    },
    'full-bike-rebuild': {
      name: 'Full bike rebuild',
      description:
        'Deep cleaning and a thorough rebuild for bicycles that need more than a quick fix to feel their best.',
      category: 'rebuild',
      icon: 'rotate',
      pricing: {
        kind: 'bike-dependent',
        pricesByBikePesewas: {
          road: 40000,
          mountain: 48000,
          hybrid: 40000,
          bmx: 40000,
          children: 40000
        },
        reason: 'Mountain bikes may have suspension and more parts to strip and refit.'
      },
      includes: ['basic-tune-up', 'tyre-tube-replacement', 'puncture-repair']
    },
    'puncture-repair': {
      name: 'Puncture repair',
      description: 'A quick patch for a punctured tube, plus a check of the tyre for the cause.',
      category: 'tyre',
      icon: 'cross',
      pricing: { kind: 'fixed', amountPesewas: 3000 },
      includes: [],
      isNew: true
    },
    'chain-replacement': {
      name: 'Chain replacement',
      description:
        'A new chain sized and fitted to your bike, with a wear check on the gears so it runs smoothly from day one.',
      category: 'gears',
      icon: 'infinity',
      pricing: { kind: 'fixed', amountPesewas: 9000 },
      includes: [],
      isNew: true
    },
    'custom-builds-upgrades': {
      name: 'Custom builds & upgrades',
      description:
        'Want a different setup? Talk through compatible components, parts sourcing, and your budget with Kwame.',
      category: 'custom',
      icon: 'arrow',
      pricing: {
        kind: 'inspection-required',
        reason: 'The price depends on the parts and setup you choose with Kwame.'
      },
      includes: [],
      highlight: true
    }
  },
  repairGuides: [
    {
      topic: 'PUNCTURES',
      turnaround: '20–30 mins',
      title: 'Puncture & tyre wear',
      explanation:
        'Soft tyres or mid-ride flats. Kwame checks inside the casing for thorns or glass, inspects the rim strip, and fits a fresh tube.',
      tip: 'Keep tyres inflated near sidewall pressure to stop pinch flats.',
      image: {
        src: new URL('../../assets/repair-punctures.jpg', import.meta.url).href,
        alt: 'Kwame inspecting bicycle tyre tread wear and checking for puncture damage'
      },
      linkText: 'Book tyre repair',
      target: { kind: 'service', serviceId: 'tyre-tube-replacement' }
    },
    {
      topic: 'BRAKES',
      turnaround: '1–2 hrs',
      title: 'Noisy or weak brakes',
      explanation:
        'Squealing pads, spongy levers, or rubbing blocks. Covers rim cleaning, fresh pads and inner cables, caliper centering, and bleed checks.',
      tip: 'Swap worn pads early before metal backing plates score the rim.',
      image: {
        src: new URL('../../assets/repair-brakes.jpg', import.meta.url).href,
        alt: 'Kwame adjusting a bicycle disc brake caliper with a hex key'
      },
      linkText: 'Book brake check',
      target: { kind: 'service', serviceId: 'brake-overhaul' }
    },
    {
      topic: 'GEARS',
      turnaround: 'Same day',
      title: 'Skipping chains & gears',
      explanation:
        'Chains jumping under load or stiff shifters. We straighten derailleur hangers, flush cable grit, index stops, and road-test shifting.',
      tip: 'Wiping road dust off the chain weekly doubles drivetrain life.',
      image: {
        src: new URL('../../assets/repair-gears.jpg', import.meta.url).href,
        alt: 'Kwame tuning a rear bicycle derailleur and cassette gears'
      },
      linkText: 'Book gear repair',
      target: { kind: 'service', serviceId: 'gear-overhaul' }
    },
    {
      topic: 'WHEELS',
      turnaround: 'Half day',
      title: 'Wobbly wheels & creaks',
      explanation:
        'Buckled rims rubbing pads or clicking cranks. We balance spoke tension on the truing stand and repack hub or bottom bracket bearings.',
      tip: 'Fix loose spokes promptly before pothole hits bend the alloy rim.',
      image: {
        src: new URL('../../assets/repair-wheels.jpg', import.meta.url).href,
        alt: 'Kwame truing a bicycle wheel rim on the workshop truing stand'
      },
      linkText: 'Ask about wheel truing',
      target: {
        kind: 'inspection-enquiry',
        reason: 'The work depends on how bent the wheel or how worn the bearings are.'
      }
    }
  ]
} as const satisfies Catalogue;
