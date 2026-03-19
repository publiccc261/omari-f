import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoanApplication } from '../LoanApplicationContext';
import './Details.css';

export default function Details() {
  const navigate = useNavigate();
  const { personalDetailsData, updatePersonalDetailsData } = useLoanApplication();
  
  const [formData, setFormData] = useState({
    firstName: personalDetailsData.firstName || '',
    lastName: personalDetailsData.lastName || '',
    email: personalDetailsData.email || '',
    phoneNumber: personalDetailsData.phoneNumber || ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phoneNumber') {
      const digitsOnly = value.replace(/\D/g, '');
      const limitedDigits = digitsOnly.slice(0, 10);
      setFormData(prev => ({ ...prev, [name]: limitedDigits }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleNext = (e) => {
    e.preventDefault();
    updatePersonalDetailsData(formData);
    navigate('/summary');
  };

  const handlePrevious = () => {
    updatePersonalDetailsData(formData);
    navigate(-1);
  };

  const handleBack = () => navigate('/');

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
          <p className="form-subtitle">Step 2 of 3</p>

          <div className="progress-indicator">
            <div className="progress-dot active"></div>
            <div className="progress-dot active"></div>
            <div className="progress-dot"></div>
          </div>

          <form onSubmit={handleNext}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input 
                  type="text" name="firstName" value={formData.firstName}
                  onChange={handleChange} placeholder="John"
                  className="form-input" required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input 
                  type="text" name="lastName" value={formData.lastName}
                  onChange={handleChange} placeholder="Doe"
                  className="form-input" required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" name="email" value={formData.email}
                onChange={handleChange} placeholder="john.doe@example.com"
                className="form-input" required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ 
                  display: 'flex', alignItems: 'center', padding: '12px 16px', 
                  backgroundColor: '#f7fdf6', border: '1px solid #d4edcf',
                  borderRadius: '8px', fontWeight: '600', color: '#333'
                }}>
                  🇿🇼 +263
                </div>
                <input 
                  type="tel" name="phoneNumber" value={formData.phoneNumber}
                  onChange={handleChange} placeholder="712345678"
                  className="form-input" style={{ flex: 1 }}
                  pattern="[0-9]{9,10}" minLength="9" maxLength="10" required
                />
              </div>
              <small style={{ display: 'block', marginTop: '4px', color: '#777', fontSize: '12px' }}>
                Enter 9-10 digits (e.g., 712345678)
              </small>
            </div>

            <div className="button-container">
              <button type="button" className="previous-btn" onClick={handlePrevious}>PREVIOUS</button>
              <button type="submit" className="next-btn">NEXT STEP</button>
            </div>
          </form>
        </div>
      </main>

      <footer className="footer">© 2026 Omari Wallet</footer>
    </div>
  );
}