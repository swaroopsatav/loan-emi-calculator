import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LoanEmiCalculator } from './LoanEmiCalculator';
import { registerLoanEmiCalculatorElement } from '../webComponent';

describe('LoanEmiCalculator', () => {
  it('renders default EMI and total interest outputs', () => {
    render(<LoanEmiCalculator />);

    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('₹23,188');
    expect(screen.getByTestId('total-interest-value')).toHaveTextContent('₹56,512');
    expect(screen.getByTestId('total-payment-value')).toHaveTextContent('₹5,56,512');
  });

  it('recalculates EMI and handles 0% interest when inputs change', async () => {
    const user = userEvent.setup();
    render(<LoanEmiCalculator />);

    const amountInput = screen.getByLabelText('Loan Amount');
    const rateInput = screen.getByLabelText('Interest Rate (p.a.)');
    const tenureInput = screen.getByLabelText('Loan Tenure');

    await user.clear(amountInput);
    await user.type(amountInput, '120000');

    await user.clear(rateInput);
    await user.type(rateInput, '0');

    await user.clear(tenureInput);
    await user.type(tenureInput, '1');

    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('₹10,000');
    expect(screen.getByTestId('total-interest-value')).toHaveTextContent('₹0');
  });

  it('shows validation errors and hides calculated numbers when input is invalid', async () => {
    const user = userEvent.setup();
    render(<LoanEmiCalculator />);

    const amountInput = screen.getByLabelText('Loan Amount');
    await user.clear(amountInput);
    await user.type(amountInput, '500');

    expect(amountInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Enter an amount between ₹1,000 and ₹10,00,00,000/,
    );
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('—');
    expect(screen.getByTestId('invalid-summary')).toBeInTheDocument();
  });

  it('converts tenure when toggling between years and months and resets to defaults', async () => {
    const user = userEvent.setup();
    render(<LoanEmiCalculator />);

    const tenureInput = screen.getByLabelText('Loan Tenure');
    expect(tenureInput).toHaveValue(2);

    await user.click(screen.getByRole('button', { name: 'Mo' }));
    expect(tenureInput).toHaveValue(24);
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('₹23,188');

    await user.clear(tenureInput);
    await user.type(tenureInput, '36');
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('₹16,251');

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(tenureInput).toHaveValue(2);
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('₹23,188');
  });

  it('registers the <loan-emi-calculator> Custom Element with Shadow DOM', async () => {
    registerLoanEmiCalculatorElement();
    expect(customElements.get('loan-emi-calculator')).toBeDefined();

    const el = document.createElement('loan-emi-calculator');
    el.setAttribute('amount', '120000');
    el.setAttribute('rate', '0');
    el.setAttribute('tenure', '12');
    el.setAttribute('tenure-unit', 'months');

    await act(async () => {
      document.body.appendChild(el);
    });

    expect(el.shadowRoot).not.toBeNull();
    expect(
      el.shadowRoot?.querySelector('[data-testid="monthly-emi-value"]')?.textContent,
    ).toBe('₹10,000');

    await act(async () => {
      el.remove();
    });
  });
});
