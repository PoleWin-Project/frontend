import { cn } from '@/lib/utils';

describe('cn', () => {
  it('assemble les classes et garde la dernière en cas de conflit', () => {
    expect(cn('px-2', 'text-white', 'px-4')).toBe('text-white px-4');
  });
});
