import LoanForm from '../components/LoanForm';

export const metadata = {
  title: 'Customer Loan Portal',
  description: 'Predict loan sanctions instantly with our advanced machine learning models.',
};

export default function Home() {
  return (
    <main className="main-container">
      <div className="header">
        <h1>Customer Loan Portal</h1>
        <p>Enter your details below to receive an instant loan sanction prediction powered by SAS Viya.</p>
      </div>
      <LoanForm />
    </main>
  );
}
