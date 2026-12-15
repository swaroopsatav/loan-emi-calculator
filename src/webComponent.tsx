import { createRoot, type Root } from 'react-dom/client';
import {
  LoanEmiCalculator,
  type LoanEmiCalculatorProps,
} from './components/LoanEmiCalculator';
import styles from './components/LoanEmiCalculator.css?inline';
import type { TenureUnit } from './utils/emi';

const OBSERVED_ATTRIBUTES = [
  'amount',
  'rate',
  'tenure',
  'tenure-unit',
  'currency',
  'locale',
  'title',
] as const;

function parseOptionalNumber(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') {
    return undefined;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Custom Element wrapper (<loan-emi-calculator>) so the React calculator can
 * also be dropped into any plain HTML page with Shadow DOM style isolation.
 */
export class LoanEmiCalculatorElement extends HTMLElement {
  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES;
  }

  private root: Root | null = null;
  private mountPoint: HTMLDivElement | null = null;

  connectedCallback(): void {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const styleEl = document.createElement('style');
      styleEl.textContent = styles;
      this.mountPoint = document.createElement('div');
      shadow.append(styleEl, this.mountPoint);
    }

    if (!this.root && this.mountPoint) {
      this.root = createRoot(this.mountPoint);
    }

    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  disconnectedCallback(): void {
    this.root?.unmount();
    this.root = null;
  }

  private readProps(): LoanEmiCalculatorProps {
    const unitAttr = this.getAttribute('tenure-unit');
    const defaultTenureUnit: TenureUnit | undefined =
      unitAttr === 'months' || unitAttr === 'years' ? unitAttr : undefined;

    return {
      defaultAmount: parseOptionalNumber(this.getAttribute('amount')),
      defaultAnnualRate: parseOptionalNumber(this.getAttribute('rate')),
      defaultTenure: parseOptionalNumber(this.getAttribute('tenure')),
      defaultTenureUnit,
      currencySymbol: this.getAttribute('currency') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      title: this.getAttribute('title') ?? undefined,
    };
  }

  private render(): void {
    if (!this.root) {
      return;
    }
    const props = this.readProps();
    const key = JSON.stringify(props);
    this.root.render(<LoanEmiCalculator key={key} {...props} />);
  }
}

export function registerLoanEmiCalculatorElement(
  tagName = 'loan-emi-calculator',
): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement);
  }
}
