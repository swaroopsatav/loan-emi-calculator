import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerLoanEmiCalculatorElement } from './webComponent';
import './index.css';

registerLoanEmiCalculatorElement();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
