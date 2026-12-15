export type TenureUnit = 'months' | 'years';

export interface LoanInputRaw {
  amount: string;
  annualRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export interface ValidationErrors {
  amount?: string;
  annualRate?: string;
  tenure?: string;
}

export interface ParsedLoanInput {
  principal: number;
  annualRate: number;
  tenureMonths: number;
}

export interface EmiResult {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  principalSharePercent: number;
  interestSharePercent: number;
}

export const LOAN_LIMITS = {
  amount: { min: 1_000, max: 100_000_000, step: 5_000, defaultValue: 500_000 },
  annualRate: { min: 0, max: 50, step: 0.1, defaultValue: 10.5 },
  tenureMonths: { min: 1, max: 360, step: 1, defaultValue: 24 },
  tenureYears: { min: 1, max: 30, step: 1, defaultValue: 2 },
} as const;

export const DEFAULT_LOAN_INPUT: LoanInputRaw = {
  amount: String(LOAN_LIMITS.amount.defaultValue),
  annualRate: String(LOAN_LIMITS.annualRate.defaultValue),
  tenure: String(LOAN_LIMITS.tenureYears.defaultValue),
  tenureUnit: 'years',
};

function parseStrictNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function formatCurrency(
  value: number,
  currencySymbol = '₹',
  locale = 'en-IN',
): string {
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return `${currencySymbol}${formatted}`;
}

export function validateLoanInputs(
  raw: LoanInputRaw,
  currencySymbol = '₹',
  locale = 'en-IN',
): { errors: ValidationErrors; parsed: ParsedLoanInput | null } {
  const errors: ValidationErrors = {};

  const amount = parseStrictNumber(raw.amount);
  if (amount === null) {
    errors.amount = 'Loan amount is required.';
  } else if (Number.isNaN(amount)) {
    errors.amount = 'Enter a valid numeric loan amount.';
  } else if (amount < LOAN_LIMITS.amount.min || amount > LOAN_LIMITS.amount.max) {
    errors.amount = `Enter an amount between ${formatCurrency(LOAN_LIMITS.amount.min, currencySymbol, locale)} and ${formatCurrency(LOAN_LIMITS.amount.max, currencySymbol, locale)}.`;
  }

  const annualRate = parseStrictNumber(raw.annualRate);
  if (annualRate === null) {
    errors.annualRate = 'Interest rate is required.';
  } else if (Number.isNaN(annualRate)) {
    errors.annualRate = 'Enter a valid numeric interest rate.';
  } else if (
    annualRate < LOAN_LIMITS.annualRate.min ||
    annualRate > LOAN_LIMITS.annualRate.max
  ) {
    errors.annualRate = `Interest rate must be between ${LOAN_LIMITS.annualRate.min}% and ${LOAN_LIMITS.annualRate.max}% p.a.`;
  }

  const tenure = parseStrictNumber(raw.tenure);
  const tenureBounds =
    raw.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;

  if (tenure === null) {
    errors.tenure = 'Loan tenure is required.';
  } else if (Number.isNaN(tenure)) {
    errors.tenure = 'Enter a valid numeric tenure.';
  } else if (
    !Number.isInteger(tenure) ||
    tenure < tenureBounds.min ||
    tenure > tenureBounds.max
  ) {
    errors.tenure = `Tenure must be a whole number between ${tenureBounds.min} and ${tenureBounds.max} ${raw.tenureUnit}.`;
  }

  if (
    Object.keys(errors).length > 0 ||
    amount === null ||
    annualRate === null ||
    tenure === null
  ) {
    return { errors, parsed: null };
  }

  const tenureMonths = raw.tenureUnit === 'years' ? tenure * 12 : tenure;
  return {
    errors,
    parsed: {
      principal: amount,
      annualRate,
      tenureMonths,
    },
  };
}

/**
 * Calculates monthly EMI using standard reducing-balance amortization:
 * E = P * r * (1 + r)^n / ((1 + r)^n - 1), with an explicit 0% rate branch.
 */
export function calculateEmi(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): EmiResult {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError('Principal must be a positive finite number.');
  }
  if (!Number.isFinite(annualRate) || annualRate < 0) {
    throw new RangeError('Annual interest rate must be zero or positive.');
  }
  if (!Number.isInteger(tenureMonths) || tenureMonths <= 0) {
    throw new RangeError('Tenure in months must be a positive integer.');
  }

  const monthlyRate = annualRate / (12 * 100);
  const monthlyEmi =
    monthlyRate === 0
      ? principal / tenureMonths
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
        (Math.pow(1 + monthlyRate, tenureMonths) - 1);

  const totalPayment = monthlyEmi * tenureMonths;
  const totalInterest = Math.max(0, totalPayment - principal);
  const principalSharePercent =
    totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
  const interestSharePercent = Math.max(0, 100 - principalSharePercent);

  return {
    principal,
    annualRate,
    tenureMonths,
    monthlyEmi,
    totalPayment,
    totalInterest,
    principalSharePercent,
    interestSharePercent,
  };
}
