import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { workshop } from '../src/data/workshop.ts';
import { validateWorkshop } from '../src/validate-workshop.ts';

const errors = validateWorkshop(workshop);
for (const guide of workshop.repairGuides) {
  if (!guide.image.src.startsWith('file:') || !existsSync(fileURLToPath(guide.image.src)))
    errors.push(`${guide.title}: repair image is missing`);
}
if (errors.length) {
  for (const error of errors) process.stderr.write(`${error}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('Workshop data is valid.\n');
}
