# Loan EMI Calculator

A responsive, accessible Loan EMI Calculator built with **React + TypeScript** and also exposed as a Shadow DOM **Web Component** (`<loan-emi-calculator>`).

## Features

- **Inputs**: Loan Amount, Annual Interest Rate (`% p.a.`), and Loan Tenure with a **Years / Months** (`Yr` / `Mo`) toggle and synced range sliders.
- **Validation**: Strict numeric parsing and range validation on all fields (`amount`: ₹1,000–₹10,00,00,000; `rate`: 0%–50% p.a.; `tenure`: whole numbers 1–30 years or 1–360 months). Invalid inputs highlight inline with `aria-invalid` / `role="alert"` and suppress stale or `NaN` outputs.
- **Outputs**: Monthly EMI, Total Interest, Principal Amount, Total Payable, and a Principal vs. Interest share bar.
- **Dual usage**: Import `<LoanEmiCalculator />` directly in React or drop `<loan-emi-calculator>` into any HTML page.

## Formula & Edge Cases

Standard reducing-balance EMI formula:

$$\text{EMI} = P \cdot r \cdot \frac{(1 + r)^n}{(1 + r)^n - 1}$$

where $P$ is principal, $r = \frac{\text{annualRate}}{12 \times 100}$ is the monthly interest rate, and $n$ is tenure in months.

- **0% Interest**: Handled explicitly (`EMI = P / n`, `Total Interest = 0`) to avoid division by zero.
- **Controlled raw string state**: Inputs hold raw strings while typing so clearing or editing digits never fights the user's cursor; validation runs in `src/utils/emi.ts` independently of UI rendering.
- **Shadow DOM encapsulation**: `src/webComponent.tsx` injects the component stylesheet into a Shadow Root so host page CSS cannot break widget styling.

## Run Locally

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit & component tests
npm run build    # Type-check and build production bundle
```

## Usage

### As a React Component

```tsx
import { LoanEmiCalculator } from './components/LoanEmiCalculator';

export function App() {
  return (
    <LoanEmiCalculator
      defaultAmount={500000}
      defaultAnnualRate={10.5}
      defaultTenure={2}
      defaultTenureUnit="years"
    />
  );
}
```

### As a Web Component

```html
<loan-emi-calculator
  amount="500000"
  rate="10.5"
  tenure="24"
  tenure-unit="months"
></loan-emi-calculator>
```

## Project Structure

- `src/utils/emi.ts` — Pure EMI calculation, currency formatting, and input validation
- `src/components/LoanEmiCalculator.tsx` — Accessible React calculator component
- `src/webComponent.tsx` — `<loan-emi-calculator>` Custom Element wrapper
- `src/utils/emi.test.ts` & `src/components/LoanEmiCalculator.test.tsx` — Unit & UI tests
