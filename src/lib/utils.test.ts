import { describe, expect, it } from 'vitest';

import { cn } from './utils';

describe('cn', () => {
  it('keeps a type style beside a text colour', () => {
    expect(cn('text-meta text-muted-foreground')).toBe('text-meta text-muted-foreground');
    expect(cn('text-foreground', 'text-label')).toBe('text-foreground text-label');
  });

  it('lets a later type style replace an earlier one', () => {
    expect(cn('text-label', 'text-item')).toBe('text-item');
  });
});
