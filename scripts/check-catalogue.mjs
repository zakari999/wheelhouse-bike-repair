/* global console, process */

// Fails the build when the catalogue breaks a rule. Needs Node 22.18 or newer.
import { existsSync } from 'node:fs';
import { catalogue } from '../js/catalogue.ts';
import { validateCatalogue } from '../js/validate-catalogue.ts';

const problems = validateCatalogue(catalogue);

for (const { image } of catalogue.repairGuides) {
  if (!existsSync(`public/${image.src}`)) {
    problems.push(`Image not found: public/${image.src}`);
  }
}

if (problems.length) {
  console.error(`Catalogue check failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Catalogue check passed.');
