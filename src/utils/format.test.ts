import { describe, expect, it } from 'vitest';
import { formatCost, formatDateTime, formatMoney, formatQty } from './format';

describe('format utils', () => {
  it('formatea dinero, costo, cantidad y fechas', () => {
    expect(formatMoney(12500.5)).toContain('12.500,50');
    expect(formatCost(10.1234)).toContain('10,1234');
    expect(formatQty(3.5)).toBe('3,5');
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime(undefined)).toBe('—');
    expect(formatDateTime('2026-12-01T10:30:00Z')).not.toBe('—');
  });
});

