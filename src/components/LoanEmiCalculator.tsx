import { useId, useMemo, useState } from 'react';
import {
  DEFAULT_LOAN_INPUT,
  LOAN_LIMITS,
  calculateEmi,
  formatCurrency,
  validateLoanInputs,
  type LoanInputRaw,
  type TenureUnit,
} from '../utils/emi';
import './LoanEmiCalculator.css';

export interface LoanEmiCalculatorProps {
  defaultAmount?: number;
  defaultAnnualRate?: number;
  defaultTenure?: number;
  defaultTenureUnit?: TenureUnit;
  currencySymbol?: string;
  locale?: string;
  title?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function createInitialState(props: LoanEmiCalculatorProps): LoanInputRaw {
  const unit = props.defaultTenureUnit ?? DEFAULT_LOAN_INPUT.tenureUnit;
  const fallbackTenure =
    unit === 'years'
      ? LOAN_LIMITS.tenureYears.defaultValue
      : LOAN_LIMITS.tenureMonths.defaultValue;

  return {
    amount:
      props.defaultAmount !== undefined
        ? String(props.defaultAmount)
        : DEFAULT_LOAN_INPUT.amount,
    annualRate:
      props.defaultAnnualRate !== undefined
        ? String(props.defaultAnnualRate)
        : DEFAULT_LOAN_INPUT.annualRate,
    tenure:
      props.defaultTenure !== undefined
        ? String(props.defaultTenure)
        : String(fallbackTenure),
    tenureUnit: unit,
  };
}

export function LoanEmiCalculator(props: LoanEmiCalculatorProps) {
  const {
    currencySymbol = '₹',
    locale = 'en-IN',
    title = 'Loan EMI Calculator',
  } = props;

  const [inputs, setInputs] = useState<LoanInputRaw>(() => createInitialState(props));
  const baseId = useId();

  const amountInputId = `${baseId}-amount`;
  const amountErrorId = `${baseId}-amount-error`;
  const rateInputId = `${baseId}-rate`;
  const rateErrorId = `${baseId}-rate-error`;
  const tenureInputId = `${baseId}-tenure`;
  const tenureErrorId = `${baseId}-tenure-error`;

  const { errors, parsed } = useMemo(
    () => validateLoanInputs(inputs, currencySymbol, locale),
    [inputs, currencySymbol, locale],
  );

  const result = useMemo(() => {
    if (!parsed) {
      return null;
    }
    return calculateEmi(parsed.principal, parsed.annualRate, parsed.tenureMonths);
  }, [parsed]);

  const tenureLimits =
    inputs.tenureUnit === 'years' ? LOAN_LIMITS.tenureYears : LOAN_LIMITS.tenureMonths;

  const handleFieldChange = (field: 'amount' | 'annualRate' | 'tenure', value: string) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    setInputs((prev) => {
      if (prev.tenureUnit === nextUnit) {
        return prev;
      }

      const currentNumber = Number(prev.tenure.trim());
      if (prev.tenure.trim() === '' || !Number.isFinite(currentNumber) || currentNumber <= 0) {
        return { ...prev, tenureUnit: nextUnit };
      }

      const converted =
        nextUnit === 'months'
          ? clamp(Math.round(currentNumber * 12), LOAN_LIMITS.tenureMonths.min, LOAN_LIMITS.tenureMonths.max)
          : clamp(Math.round(currentNumber / 12), LOAN_LIMITS.tenureYears.min, LOAN_LIMITS.tenureYears.max);

      return {
        ...prev,
        tenureUnit: nextUnit,
        tenure: String(converted),
      };
    });
  };

  const handleReset = () => {
    setInputs(createInitialState(props));
  };

  const amountSliderValue = clamp(
    Number(inputs.amount) || LOAN_LIMITS.amount.min,
    LOAN_LIMITS.amount.min,
    LOAN_LIMITS.amount.max,
  );
  const rateSliderValue = clamp(
    Number(inputs.annualRate) || LOAN_LIMITS.annualRate.min,
    LOAN_LIMITS.annualRate.min,
    LOAN_LIMITS.annualRate.max,
  );
  const tenureSliderValue = clamp(
    Number(inputs.tenure) || tenureLimits.min,
    tenureLimits.min,
    tenureLimits.max,
  );

  return (
    <section className="emi-card" aria-label={title}>
      <header className="emi-header">
        <div>
          <h2 className="emi-title">{title}</h2>
          <p className="emi-subtitle">
            Estimate your monthly installment and total interest payable.
          </p>
        </div>
        <button type="button" className="emi-reset-btn" onClick={handleReset}>
          Reset
        </button>
      </header>

      <div className="emi-grid">
        <div className="emi-inputs">
          <div className="emi-field">
            <div className="emi-field-top">
              <label htmlFor={amountInputId} className="emi-label">
                Loan Amount
              </label>
              <div
                className={`emi-input-wrap ${errors.amount ? 'emi-input-wrap--error' : ''}`}
              >
                <span className="emi-affix" aria-hidden="true">
                  {currencySymbol}
                </span>
                <input
                  id={amountInputId}
                  type="number"
                  inputMode="decimal"
                  min={LOAN_LIMITS.amount.min}
                  max={LOAN_LIMITS.amount.max}
                  step="any"
                  value={inputs.amount}
                  onChange={(e) => handleFieldChange('amount', e.target.value)}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? amountErrorId : undefined}
                  className="emi-number-input"
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan Amount slider"
              min={LOAN_LIMITS.amount.min}
              max={LOAN_LIMITS.amount.max}
              step={LOAN_LIMITS.amount.step}
              value={amountSliderValue}
              onChange={(e) => handleFieldChange('amount', e.target.value)}
              className="emi-slider"
            />
            <div className="emi-range-hints">
              <span>{formatCurrency(LOAN_LIMITS.amount.min, currencySymbol, locale)}</span>
              <span>{formatCurrency(LOAN_LIMITS.amount.max, currencySymbol, locale)}</span>
            </div>
            {errors.amount && (
              <p id={amountErrorId} className="emi-error" role="alert">
                {errors.amount}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-field-top">
              <label htmlFor={rateInputId} className="emi-label">
                Interest Rate (p.a.)
              </label>
              <div
                className={`emi-input-wrap ${errors.annualRate ? 'emi-input-wrap--error' : ''}`}
              >
                <input
                  id={rateInputId}
                  type="number"
                  inputMode="decimal"
                  min={LOAN_LIMITS.annualRate.min}
                  max={LOAN_LIMITS.annualRate.max}
                  step={LOAN_LIMITS.annualRate.step}
                  value={inputs.annualRate}
                  onChange={(e) => handleFieldChange('annualRate', e.target.value)}
                  aria-invalid={Boolean(errors.annualRate)}
                  aria-describedby={errors.annualRate ? rateErrorId : undefined}
                  className="emi-number-input emi-number-input--narrow"
                />
                <span className="emi-affix" aria-hidden="true">
                  %
                </span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Interest Rate slider"
              min={LOAN_LIMITS.annualRate.min}
              max={LOAN_LIMITS.annualRate.max}
              step={LOAN_LIMITS.annualRate.step}
              value={rateSliderValue}
              onChange={(e) => handleFieldChange('annualRate', e.target.value)}
              className="emi-slider"
            />
            <div className="emi-range-hints">
              <span>{LOAN_LIMITS.annualRate.min}%</span>
              <span>{LOAN_LIMITS.annualRate.max}%</span>
            </div>
            {errors.annualRate && (
              <p id={rateErrorId} className="emi-error" role="alert">
                {errors.annualRate}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-field-top">
              <label htmlFor={tenureInputId} className="emi-label">
                Loan Tenure
              </label>
              <div className="emi-tenure-controls">
                <div
                  className={`emi-input-wrap ${errors.tenure ? 'emi-input-wrap--error' : ''}`}
                >
                  <input
                    id={tenureInputId}
                    type="number"
                    inputMode="numeric"
                    min={tenureLimits.min}
                    max={tenureLimits.max}
                    step={tenureLimits.step}
                    value={inputs.tenure}
                    onChange={(e) => handleFieldChange('tenure', e.target.value)}
                    aria-invalid={Boolean(errors.tenure)}
                    aria-describedby={errors.tenure ? tenureErrorId : undefined}
                    className="emi-number-input emi-number-input--narrow"
                  />
                </div>
                <div className="emi-unit-toggle" role="group" aria-label="Tenure unit">
                  <button
                    type="button"
                    aria-pressed={inputs.tenureUnit === 'years'}
                    onClick={() => handleTenureUnitChange('years')}
                    className={`emi-unit-btn ${
                      inputs.tenureUnit === 'years' ? 'emi-unit-btn--active' : ''
                    }`}
                  >
                    Yr
                  </button>
                  <button
                    type="button"
                    aria-pressed={inputs.tenureUnit === 'months'}
                    onClick={() => handleTenureUnitChange('months')}
                    className={`emi-unit-btn ${
                      inputs.tenureUnit === 'months' ? 'emi-unit-btn--active' : ''
                    }`}
                  >
                    Mo
                  </button>
                </div>
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan Tenure slider"
              min={tenureLimits.min}
              max={tenureLimits.max}
              step={tenureLimits.step}
              value={tenureSliderValue}
              onChange={(e) => handleFieldChange('tenure', e.target.value)}
              className="emi-slider"
            />
            <div className="emi-range-hints">
              <span>
                {tenureLimits.min} {inputs.tenureUnit === 'years' ? 'Yr' : 'Mo'}
              </span>
              <span>
                {tenureLimits.max} {inputs.tenureUnit === 'years' ? 'Yr' : 'Mo'}
              </span>
            </div>
            {errors.tenure && (
              <p id={tenureErrorId} className="emi-error" role="alert">
                {errors.tenure}
              </p>
            )}
          </div>
        </div>

        <div className="emi-results" aria-live="polite">
          <div className="emi-hero">
            <div className="emi-hero-label">Monthly EMI</div>
            <div
              data-testid="monthly-emi-value"
              className={`emi-hero-value ${!result ? 'emi-hero-value--invalid' : ''}`}
            >
              {result ? formatCurrency(result.monthlyEmi, currencySymbol, locale) : '—'}
            </div>
          </div>

          {result ? (
            <>
              <div className="emi-metrics">
                <div className="emi-metric-row">
                  <span className="emi-metric-label">
                    <span className="emi-dot emi-dot--principal" aria-hidden="true" />
                    Principal Amount
                  </span>
                  <span className="emi-metric-value" data-testid="principal-value">
                    {formatCurrency(result.principal, currencySymbol, locale)}
                  </span>
                </div>

                <div className="emi-metric-row">
                  <span className="emi-metric-label">
                    <span className="emi-dot emi-dot--interest" aria-hidden="true" />
                    Total Interest
                  </span>
                  <span className="emi-metric-value" data-testid="total-interest-value">
                    {formatCurrency(result.totalInterest, currencySymbol, locale)}
                  </span>
                </div>

                <div className="emi-metric-row emi-metric-row--total">
                  <span className="emi-metric-label">
                    Total Payable ({result.tenureMonths} mo)
                  </span>
                  <span className="emi-metric-value" data-testid="total-payment-value">
                    {formatCurrency(result.totalPayment, currencySymbol, locale)}
                  </span>
                </div>
              </div>

              <div>
                <div
                  className="emi-bar"
                  role="img"
                  aria-label={`Principal ${result.principalSharePercent.toFixed(1)}% and interest ${result.interestSharePercent.toFixed(1)}%`}
                >
                  <div
                    className="emi-bar-principal"
                    style={{ width: `${result.principalSharePercent}%` }}
                  />
                  <div
                    className="emi-bar-interest"
                    style={{ width: `${result.interestSharePercent}%` }}
                  />
                </div>
                <div className="emi-bar-legend">
                  <span>Principal {result.principalSharePercent.toFixed(1)}%</span>
                  <span>Interest {result.interestSharePercent.toFixed(1)}%</span>
                </div>
              </div>
            </>
          ) : (
            <p className="emi-invalid-note" data-testid="invalid-summary">
              Fix the highlighted input fields to calculate your monthly EMI and total
              interest.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
