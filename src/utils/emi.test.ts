import { describe, expect, it } from 'vitest';
import { calculateEmi, formatCurrency, validateLoanInputs } from './emi';

describe('calculateEmi', () => {
  it('computes monthly EMI and total interest for a standard reducing-balance loan', () => {
    const result = calculateEmi(500_000, 10.5, 24);

    expect(result.monthlyEmi).toBeCloseTo(23188.02, 2);
    expect(result.totalPayment).toBeCloseTo(556512.48, 1);
    expect(result.totalInterest).toBeCloseTo(56512.48, 1);
    expect(result.principalSharePercent + result.interestSharePercent).toBeCloseTo(100, 5);
  });

  it('handles 0% interest without dividing by zero', () => {
    const result = calculateEmi(120_000, 0, 12);

    expect(result.monthlyEmi).toBe(10_000);
    expect(result.totalPayment).toBe(120_000);
    expect(result.totalInterest).toBe(0);
    expect(result.principalSharePercent).toBe(100);
    expect(result.interestSharePercent).toBe(0);
  });

  it('throws on invalid mathematical inputs', () => {
    expect(() => calculateEmi(0, 10, 12)).toThrow(RangeError);
    expect(() => calculateEmi(100_000, -1, 12)).toThrow(RangeError);
    expect(() => calculateEmi(100_000, 10, 12.5)).toThrow(RangeError);
  });
});

describe('validateLoanInputs', () => {
  it('returns parsed numbers when all fields are valid', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '500000',
      annualRate: '10.5',
      tenure: '2',
      tenureUnit: 'years',
    });

    expect(errors).toEqual({});
    expect(parsed).toEqual({
      principal: 500_000,
      annualRate: 10.5,
      tenureMonths: 24,
    });
  });

  it('flags empty or whitespace-only inputs', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '   ',
      annualRate: '',
      tenure: '',
      tenureUnit: 'months',
    });

    expect(parsed).toBeNull();
    expect(errors.amount).toBe('Loan amount is required.');
    expect(errors.annualRate).toBe('Interest rate is required.');
    expect(errors.tenure).toBe('Loan tenure is required.');
  });

  it('flags out-of-range and non-integer tenure values', () => {
    const { errors, parsed } = validateLoanInputs({
      amount: '500',
      annualRate: '60',
      tenure: '1.5',
      tenureUnit: 'months',
    });

    expect(parsed).toBeNull();
    expect(errors.amount).toMatch(/between ₹1,000 and ₹10,00,00,000/);
    expect(errors.annualRate).toMatch(/between 0% and 50%/);
    expect(errors.tenure).toMatch(/whole number between 1 and 360 months/);
  });

  it('formats INR amounts with Indian grouping', () => {
    expect(formatCurrency(500_000)).toBe('₹5,00,000');
  });
});
