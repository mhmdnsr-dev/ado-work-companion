import { describe, expect, it } from 'vitest';

import { nameInitials } from './work-item-fields';

describe('nameInitials', () => {
  it.each([
    ['Alex Doe', 'AD'],
    ['Alex van der Doe (Contoso)', 'AD'],
    ['alex', 'A'],
    ['محمد نصر', 'من'],
    ['', ''],
  ])('%s → %s', (name, initials) => {
    expect(nameInitials(name)).toBe(initials);
  });
});
