import { expect, test } from '@jest/globals';
import { workshop } from './data/workshop.ts';
import type { Catalogue } from './types/workshop.ts';
import { validateWorkshop } from './validate-workshop.ts';

test('rejects a bike-dependent job that has no price for any bike', () => {
  const catalogue: Catalogue = {
    ...workshop,
    services: {
      ...workshop.services,
      'gear-overhaul': {
        ...workshop.services['gear-overhaul'],
        pricing: {
          kind: 'bike-dependent',
          reason: 'Depends on the bike.',
          pricesByBikePesewas: {
            road: 'not-offered',
            mountain: 'not-offered',
            hybrid: 'not-offered',
            bmx: 'not-offered',
            children: 'not-offered'
          }
        }
      }
    }
  };

  const errors = validateWorkshop(catalogue);

  expect(errors).toContain('gear-overhaul: no bike type has a price');
});
