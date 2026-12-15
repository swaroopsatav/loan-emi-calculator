import { LoanEmiCalculator } from './components/LoanEmiCalculator';

export function App() {
  return (
    <main className="page-shell">
      <LoanEmiCalculator />
      <footer className="page-footer">
        Available as a React component (<code>&lt;LoanEmiCalculator /&gt;</code>) and a
        standard Web Component (<code>&lt;loan-emi-calculator&gt;</code>).
      </footer>
    </main>
  );
}

export default App;
