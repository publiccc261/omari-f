import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoanApplication } from '../LoanApplicationContext';
import './LoanCalculator.css';

export default function LoanCalculator() {
  const [loanAmount, setLoanAmount] = useState(200);
  const [loanTerm, setLoanTerm] = useState(12);
  const navigate = useNavigate();
  
  const { updateCalculatorData, updateLoanApplicationData } = useLoanApplication();

  const calculateMonthlyPayment = () => {
    const interestRate = 0.08;
    const monthlyRate = interestRate / 12;
    const payment = (loanAmount * (1 + monthlyRate * loanTerm)) / loanTerm;
    return payment.toFixed(2);
  };
  
  const handleApplyNow = () => {
    updateCalculatorData({ loanAmount, loanTerm, monthlyPayment: calculateMonthlyPayment() });
    updateLoanApplicationData({ loanAmount: loanAmount.toString(), loanTerm: `${loanTerm} Months` });
    navigate('/loan-application');
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="logo logo-text">Omari</div>
        <button className="menu-btn" aria-label="Menu">
          <div className="menu-line"></div>
          <div className="menu-line"></div>
          <div className="menu-line"></div>
        </button>
      </header>

      <main className="main-content">
        <div className="container">
          <h1 className="title">Get Your Loan Approved Fast</h1>
          <p className="subtitle">Quick approval • Competitive rates • Flexible terms</p>

          <div className="calculator">
            <h2 className="calculator-title">Loan Calculator</h2>
            
            <div className="input-group">
              <div className="input-header">
                <span className="input-label">Loan Amount</span>
                <span className="input-value">${loanAmount.toLocaleString()}</span>
              </div>
              <input 
                type="range" min="50" max="5000" value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="slider"
              />
              <div className="range-labels"><span>$50</span><span>$5,000</span></div>
            </div>

            <div className="input-group">
              <div className="input-header">
                <span className="input-label">Loan Term</span>
                <span className="input-value">{loanTerm} months</span>
              </div>
              <input 
                type="range" min="6" max="60" value={loanTerm}
                onChange={(e) => setLoanTerm(Number(e.target.value))}
                className="slider"
              />
              <div className="range-labels"><span>6 months</span><span>60 months</span></div>
            </div>

            <div className="payment-box">
              <span className="payment-label">Monthly Payment</span>
              <span className="payment-amount">${calculateMonthlyPayment()}</span>
            </div>
          </div>

          <button className="apply-btn" onClick={handleApplyNow}>APPLY NOW</button>

          <div className="features">
            <div className="feature">
              <div className="feature-icon">⚡</div>
              <div className="feature-title">Fast Approval</div>
              <div className="feature-subtitle">Within 24 hours</div>
            </div>
            <div className="feature">
              <div className="feature-icon">💰</div>
              <div className="feature-title">Low Rates</div>
              <div className="feature-subtitle">From 8%</div>
            </div>
            <div className="feature">
              <div className="feature-icon">🔒</div>
              <div className="feature-title">Secure</div>
              <div className="feature-subtitle">Bank-level</div>
            </div>
          </div>
        </div>
      </main>

      <footer className="footer">© 2026 Omari Wallet</footer>
    </div>
  );
}