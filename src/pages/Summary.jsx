import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoanApplication } from '../LoanApplicationContext';
import './Summary.css';

export default function Summary() {
  const navigate = useNavigate();
  const { loanApplicationData, personalDetailsData, financialData, updateFinancialData, processLoanApplication } = useLoanApplication();
  
  const [formData, setFormData] = useState({
    employmentStatus: financialData.employmentStatus || 'Employed',
    annualIncome: financialData.annualIncome || ''
  });

  const [showSuccess, setShowSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (showSuccess) {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) { clearInterval(timer); navigate('/login'); return 0; }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [showSuccess, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateFinancialData(formData);
    processLoanApplication();
    setShowSuccess(true);
  };

  const handlePrevious = () => { updateFinancialData(formData); navigate(-1); };
  const handleBack = () => navigate('/');

  if (showSuccess) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        justifyContent: 'center', backgroundColor: '#f0f4f0', padding: '20px'
      }}>
        <div style={{
          position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)',
          backgroundColor: '#1f2937', color: 'white', padding: '12px 24px',
          borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)', zIndex: 1000
        }}>
          <span style={{ 
            background: '#50B849', borderRadius: '50%', width: 22, height: 22,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px'
          }}>✓</span>
          <span style={{ fontSize: '14px', fontWeight: '500' }}>🎉 Application submitted successfully!</span>
        </div>

        <div style={{
          backgroundColor: 'white', borderRadius: '20px', padding: '48px 40px',
          maxWidth: '500px', width: '100%', textAlign: 'center',
          boxShadow: '0 10px 40px rgba(80,184,73,0.15)'
        }}>
          <div style={{
            width: '80px', height: '80px', margin: '0 auto 24px',
            backgroundColor: '#50B849', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 20px rgba(80,184,73,0.35)'
          }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <path d="M14 24l8 8 12-16" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#50B849', marginBottom: '16px' }}>
            Loan Application Submitted
          </h1>

          <p style={{ fontSize: '16px', color: '#6b7280', lineHeight: '1.6', marginBottom: '12px' }}>
            Your loan application has been submitted. Please wait for approval.
          </p>
          <p style={{ fontSize: '16px', color: '#6b7280', lineHeight: '1.6', marginBottom: '32px' }}>
            You will receive a confirmation message. For now, proceed to Omari Wallet.
          </p>

          <div style={{
            backgroundColor: '#f0f4f0', padding: '20px', borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px'
          }}>
            <div style={{
              width: '20px', height: '20px', border: '3px solid #d4edcf',
              borderTop: '3px solid #50B849', borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <span style={{ fontSize: '15px', color: '#50B849', fontWeight: '500' }}>
              Redirecting to Omari login in {countdown}s...
            </span>
          </div>

          <button onClick={() => navigate('/login')} style={{
            marginTop: '24px', padding: '12px 24px', backgroundColor: 'white',
            border: '2px solid #d4edcf', borderRadius: '50px', color: '#50B849',
            fontSize: '14px', fontWeight: '600', cursor: 'pointer'
          }}>
            Go to Login Now
          </button>
        </div>

        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="header">
        <button className="back-btn" onClick={handleBack}>← Back</button>
        <div className="logo" style={{ fontSize: '1.6rem', fontWeight: 800, color: '#50B849' }}>Omari</div>
        <button className="menu-btn" aria-label="Menu">
          <div className="menu-line"></div>
          <div className="menu-line"></div>
          <div className="menu-line"></div>
        </button>
      </header>

      <main className="main-content">
        <div className="container">
          <h1 className="form-title">Loan Application</h1>
          <p className="form-subtitle">Step 3 of 3</p>

          <div className="progress-indicator">
            <div className="progress-dot active"></div>
            <div className="progress-dot active"></div>
            <div className="progress-dot active"></div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Employment Status</label>
              <select name="employmentStatus" value={formData.employmentStatus} onChange={handleChange} className="form-select">
                <option value="Employed">Employed</option>
                <option value="Self-Employed">Self-Employed</option>
                <option value="Unemployed">Unemployed</option>
                <option value="Retired">Retired</option>
                <option value="Student">Student</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Annual Income ($)</label>
              <input 
                type="number" name="annualIncome" value={formData.annualIncome}
                onChange={handleChange} placeholder="50,000"
                className="form-input" required
              />
            </div>

            <div className="summary-section">
              <h3 className="summary-title">Application Summary</h3>
              <div className="summary-item">
                <span className="summary-label">Loan Amount:</span>
                <span className="summary-value">${loanApplicationData.loanAmount ? Number(loanApplicationData.loanAmount).toLocaleString() : '0'}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Loan Term:</span>
                <span className="summary-value">{loanApplicationData.loanTerm || 'N/A'}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Purpose:</span>
                <span className="summary-value">{loanApplicationData.purpose || 'N/A'}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Applicant:</span>
                <span className="summary-value">
                  {personalDetailsData.firstName && personalDetailsData.lastName 
                    ? `${personalDetailsData.firstName} ${personalDetailsData.lastName}` : 'N/A'}
                </span>
              </div>
            </div>

            <div className="button-container">
              <button type="button" className="previous-btn" onClick={handlePrevious}>PREVIOUS</button>
              <button type="submit" className="submit-btn">SUBMIT APPLICATION</button>
            </div>
          </form>
        </div>
      </main>

      <footer className="footer">© 2026 Omari Wallet</footer>
    </div>
  );
}