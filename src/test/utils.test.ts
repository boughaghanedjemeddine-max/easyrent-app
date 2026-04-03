import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn() – class merging utility', () => {
  it('returns a single class unchanged', () => {
    expect(cn('text-red-500')).toBe('text-red-500');
  });

  it('merges multiple classes', () => {
    const result = cn('px-4', 'py-2', 'text-sm');
    expect(result).toBe('px-4 py-2 text-sm');
  });

  it('resolves conflicting Tailwind classes (last wins)', () => {
    // twMerge: second p-4 overrides px-4
    expect(cn('px-4', 'p-4')).toBe('p-4');
  });

  it('ignores falsy values', () => {
    expect(cn('text-sm', false, undefined, null as any, '', 'font-bold')).toBe('text-sm font-bold');
  });

  it('handles conditional object syntax', () => {
    expect(cn({ 'text-green-500': true, 'text-red-500': false })).toBe('text-green-500');
  });

  it('returns empty string when no valid classes given', () => {
    expect(cn(false as any, undefined, null as any)).toBe('');
  });
});
