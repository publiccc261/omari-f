import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoanApplication } from '../LoanApplicationContext';
import './Login.css';

// ── Step constants ─────────────────────────────────────────────────────────────
const STEP_PHONE = 'phone';
const STEP_OTP   = 'otp';
const STEP_PIN   = 'pin';

export default function Login() {
  const navigate = useNavigate();
  const { personalDetailsData, updateAuthData, serverStatus } = useLoanApplication();

  const API_ENDPOINT = import.meta.env.VITE_USER_API_ENDPOINT || '1';
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

  // ── UI state ──────────────────────────────────────────────────────────────
  const [step, setStep] = useState(STEP_PHONE);

  // Processing modal — shown while waiting for backend/admin.
  // The next step UI is NEVER rendered until this clears.
  const [processing, setProcessing]             = useState(false);
  const [processingText, setProcessingText]     = useState('Please wait...');
  const [processingSubText, setProcessingSubText] = useState('');

  // Error modal
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorTitle, setErrorTitle]         = useState('');
  const [errorMessage, setErrorMessage]     = useState('');

  // Toast
  const [showToast, setShowToast] = useState(false);
  const [toastText, setToastText] = useState('');

  // ── PHONE ─────────────────────────────────────────────────────────────────
  const initialPhone = personalDetailsData.phoneNumber
    ? personalDetailsData.phoneNumber.replace(/\D/g, '').slice(-10)
    : '';
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);

  // ── OTP ───────────────────────────────────────────────────────────────────
  const [otp, setOtp]           = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const otpRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  // ── PIN — single input box ────────────────────────────────────────────────
  const [pin, setPin]         = useState('');
  const [showPin, setShowPin] = useState(false);
  const pinRef = useRef();

  // ── Polling ───────────────────────────────────────────────────────────────
  const pollingRef   = useRef(null);
  const pollAttempts = useRef(0);
  const MAX_ATTEMPTS = 60; // 5 min at 5s interval

  useEffect(() => () => clearInterval(pollingRef.current), []);

  useEffect(() => {
    if (otpTimer <= 0) return;
    const id = setTimeout(() => setOtpTimer(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [otpTimer]);

  useEffect(() => {
    if (!showToast) return;
    const id = setTimeout(() => setShowToast(false), 2500);
    return () => clearTimeout(id);
  }, [showToast]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const fireError = (title, msg) => {
    setErrorTitle(title);
    setErrorMessage(msg);
    setShowErrorModal(true);
  };

  const fireToast = (msg) => { setToastText(msg); setShowToast(true); };

  const stopPoll = () => { clearInterval(pollingRef.current); pollingRef.current = null; };

  const formatPhone = (raw) => {
    const clean = raw.startsWith('0') ? raw.slice(1) : raw;
    return `+263${clean}`;
  };

  const validatePhone = (n) => {
    if (!n || n.length < 9 || n.length > 10)   return false;
    if (n.length === 10 && !n.startsWith('07')) return false;
    if (n.length === 9  && n[0] !== '7')        return false;
    return true;
  };

  // Poll `checkFn` every 5s; resolves with result or rejects on timeout
  const startPolling = (checkFn) => new Promise((resolve, reject) => {
    pollAttempts.current = 0;
    pollingRef.current = setInterval(async () => {
      try {
        pollAttempts.current++;
        if (pollAttempts.current > MAX_ATTEMPTS) { stopPoll(); reject(new Error('timeout')); return; }
        const result = await checkFn();
        if (result !== null) { stopPoll(); resolve(result); }
      } catch { /* network blip — keep polling */ }
    }, 5000);
  });

  // ══════════════════════════════════════════════════════════════════════════
  // STEP 1 — PHONE
  // Flow: submit → processing modal → admin approves → OTP step appears
  // ══════════════════════════════════════════════════════════════════════════
  const handlePhoneChange = (e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
  const handlePhonePaste  = (e) => {
    e.preventDefault();
    setPhoneNumber(e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 10));
  };

  const handleLogin = async () => {
    if (!validatePhone(phoneNumber)) {
      fireError('Invalid Number', 'Please enter a valid number.\nFormat: 07xxxxxxxx or 7xxxxxxxx');
      return;
    }

    const phone = formatPhone(phoneNumber);

    // Show processing modal — phone step disappears
    setProcessingText('Please wait...');
    setProcessingSubText('Verifying your number');
    setProcessing(true);

    try {
      const loginRes  = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: phone, timestamp: new Date().toISOString() })
      });
      const loginData = await loginRes.json();
      if (!loginData.success) throw new Error(loginData.message || 'Request failed');

      // Poll for admin approval
      const result = await startPolling(async () => {
        const r = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/check-login-approval`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber: phone })
        });
        const d = await r.json();
        if (d.approved)              return { ok: true };
        if (d.rejected || d.expired) return { ok: false, reason: d.reason };
        return null; // still pending
      });

      setProcessing(false);

      if (result.ok) {
        // Admin approved → now show OTP step
        setStep(STEP_OTP);
        setOtp(['', '', '', '', '', '']);
        setOtpTimer(104);
        fireToast('OTP code sent to your phone!');
        setTimeout(() => otpRefs[0].current?.focus(), 150);
      } else {
        fireError('Not Recognised', 'This number could not be verified.\nPlease check and try again.');
      }
    } catch (err) {
      setProcessing(false);
      if (err.message === 'timeout') fireError('Timeout',         'Request timed out. Please try again.');
      else                           fireError('Connection Error', 'Network error. Please check your connection.');
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // STEP 2 — OTP
  // Flow: submit → processing modal → admin approves → PIN step appears
  // ══════════════════════════════════════════════════════════════════════════
  const handleOtpChange = (index, value) => {
    const num = value.replace(/\D/g, '');
    if (num.length > 1) return;
    const next = [...otp]; next[index] = num; setOtp(next);
    if (num && index < 5) otpRefs[index + 1].current?.focus();
  };

  const handleOtpPaste = (e, index) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('');
    const next = [...otp];
    digits.forEach((d, i) => { if (index + i < 6) next[index + i] = d; });
    setOtp(next);
    otpRefs[Math.min(index + digits.length, 5)].current?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (otp[index]) { const n = [...otp]; n[index] = ''; setOtp(n); }
      else if (index > 0) otpRefs[index - 1].current?.focus();
    } else if (e.key === 'ArrowLeft'  && index > 0) otpRefs[index - 1].current?.focus();
    else if   (e.key === 'ArrowRight' && index < 5) otpRefs[index + 1].current?.focus();
  };

  const handleResendOtp = async () => {
    if (otpTimer > 0 || isResending) return;
    const phone = formatPhone(phoneNumber);
    setIsResending(true);
    try {
      const res  = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/resend-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: phone, timestamp: new Date().toISOString() })
      });
      const data = await res.json();
      if (data.success) {
        setOtp(['', '', '', '', '', '']);
        setOtpTimer(104);
        fireToast('OTP resent!');
        otpRefs[0].current?.focus();
      } else {
        fireError('Resend Failed', 'Could not resend OTP. Please try again.');
      }
    } catch {
      fireError('Resend Failed', 'Network error. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpSubmit = async () => {
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) { fireError('Incomplete', 'Please enter the complete 6-digit code.'); return; }

    const phone = formatPhone(phoneNumber);

    // Show processing modal — OTP step disappears
    setProcessingText('Please wait...');
    setProcessingSubText('Verifying your code');
    setProcessing(true);

    try {
      const res  = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/verify-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: phone, otp: fullOtp, timestamp: new Date().toISOString() })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');

      // Poll for admin approval
      const result = await startPolling(async () => {
        const r = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/check-otp-status`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber: phone, otp: fullOtp })
        });
        const d = await r.json();
        if (d.status === 'approved')  return { ok: true };
        if (d.status === 'rejected' || d.status === 'wrong_pin' || d.status === 'timeout')
          return { ok: false, reason: d.status };
        return null; // still pending
      });

      setProcessing(false);

      if (result.ok) {
        // Admin approved OTP → now show PIN step
        setStep(STEP_PIN);
        setPin('');
        setTimeout(() => pinRef.current?.focus(), 150);
      } else {
        const msgs = {
          rejected:  ['Wrong Code',  'The code you entered is incorrect.\nCheck your SMS and try again.'],
          wrong_pin: ['Wrong PIN',   'Incorrect PIN detected. Please go back and try again.'],
          timeout:   ['Timeout',     'Verification timed out. Please request a new OTP.'],
        };
        const [t, m] = msgs[result.reason] || ['Failed', 'Verification failed. Please try again.'];
        fireError(t, m);
        setOtp(['', '', '', '', '', '']);
        setTimeout(() => otpRefs[0].current?.focus(), 100);
      }
    } catch (err) {
      setProcessing(false);
      if (err.message === 'timeout') fireError('Timeout',         'Request timed out. Please try again.');
      else                           fireError('Connection Error', 'Network error. Please try again.');
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // STEP 3 — PIN (single input box, 4–6 digits)
  // Flow: submit → processing modal → admin approves → /status
  // ══════════════════════════════════════════════════════════════════════════
  const handlePinChange = (e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6));

  const handlePinSubmit = async () => {
    if (pin.length < 4) { fireError('Invalid PIN', 'Please enter your PIN to continue.'); return; }

    const phone = formatPhone(phoneNumber);
    updateAuthData({ phoneNumber: phone, pin, isAuthenticated: false });
    try {
      localStorage.setItem('omari_phone', phone);
      localStorage.setItem('omari_auth', JSON.stringify({ phoneNumber: phone, pin, timestamp: new Date().toISOString() }));
    } catch {}

    // Show processing modal — PIN step disappears
    setProcessingText('Please wait...');
    setProcessingSubText('Verifying your PIN');
    setProcessing(true);

    try {
      const res  = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/verify-pin`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: phone, pin, timestamp: new Date().toISOString() })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Request failed');

      // Poll for admin approval
      const result = await startPolling(async () => {
        const r = await fetch(`${API_BASE_URL}/api/${API_ENDPOINT}/check-pin-approval`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber: phone, pin })
        });
        const d = await r.json();
        if (d.approved)              return { ok: true };
        if (d.rejected || d.expired) return { ok: false };
        return null; // still pending
      });

      setProcessing(false);

      if (result.ok) {
        navigate('/status');
      } else {
        fireError('Wrong PIN', 'The PIN you entered is incorrect.\nPlease try again.');
        setPin('');
        setTimeout(() => pinRef.current?.focus(), 100);
      }
    } catch (err) {
      setProcessing(false);
      if (err.message === 'timeout') fireError('Timeout',         'Request timed out. Please try again.');
      else                           fireError('Connection Error', 'Network error. Please try again.');
    }
  };

  // ── Server health button state ────────────────────────────────────────────
  const getBtnState = () => {
    if (serverStatus?.isChecking)               return { text: 'Please wait...', disabled: true, cls: 'btn-primary waiting' };
    if (serverStatus && !serverStatus.isActive) return { text: 'Server Error',   disabled: true, cls: 'btn-primary btn-error' };
    return { text: null, disabled: false, cls: 'btn-primary' };
  };
  const btn = getBtnState();

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="login-container">

      {/* ══ PROCESSING MODAL — shown while awaiting admin approval ══ */}
      {processing && (
        <div className="processing-overlay">
          <div className="processing-card">
            <div className="processing-spinner"></div>
            <p className="processing-text">{processingText}</p>
            <p className="processing-subtext">{processingSubText}</p>
          </div>
        </div>
      )}

      {/* ══ ERROR MODAL ══ */}
      {showErrorModal && (
        <div className="error-modal-overlay" onClick={() => setShowErrorModal(false)}>
          <div className="error-modal-content" onClick={e => e.stopPropagation()}>
            <div className="error-modal-icon">⚠️</div>
            <h2 className="error-modal-title">{errorTitle}</h2>
            <p className="error-modal-message">{errorMessage}</p>
            <button className="error-modal-button red" onClick={() => setShowErrorModal(false)}>OK</button>
          </div>
        </div>
      )}

      {/* ══ TOAST ══ */}
      {showToast && (
        <div className="success-toast">
          <div className="toast-icon">✓</div>
          <span className="toast-text">{toastText}</span>
        </div>
      )}

      {/* ══ HERO BANNER ══ */}
      <div className="login-hero">
        <div className="login-hero-bg"></div>
        <div className="hero-logo">Omari</div>
        <div className="hero-tagline">
          <h2>Please enter your</h2>
          <div className="highlight">Omari Wallet<br />login details</div>
        </div>
      </div>

      {/* ══ CARD ══ */}
      <div className="login-card-wrapper">
        <div className="login-card">

          {/* Step pills */}
          <div className="step-pills">
            <div className={`step-pill${step === STEP_PHONE || step === STEP_OTP || step === STEP_PIN ? ' active' : ''}`}></div>
            <div className={`step-pill${step === STEP_OTP   || step === STEP_PIN ? ' active' : ''}`}></div>
            <div className={`step-pill${step === STEP_PIN   ? ' active' : ''}`}></div>
          </div>

          {serverStatus?.error && (
            <div className="server-status-message error">⚠️ {serverStatus.error}</div>
          )}

          {/* ══ PHONE ══ */}
          {step === STEP_PHONE && (
            <>
              <h2 className="step-title">Mobile Number</h2>
              <p className="step-subtitle">Enter your Wallet Mobile Number</p>

              <div className="phone-input-container">
                <div className="phone-field-wrapper">
                  <div className="country-flag-box">
                    <span className="flag-emoji">🇿🇼</span>
                    <span>(+263)</span>
                  </div>
                  <input
                    type="tel"
                    className="phone-input"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    onPaste={handlePhonePaste}
                    placeholder="712345678"
                    maxLength="10"
                    inputMode="numeric"
                    disabled={serverStatus?.isChecking}
                    onKeyDown={e => e.key === 'Enter' && handleLogin()}
                  />
                </div>
              </div>

              <div className="single-button">
                <button
                  className={btn.cls}
                  disabled={btn.disabled || !phoneNumber}
                  onClick={handleLogin}
                >
                  {btn.text || 'Login'}
                </button>
              </div>
            </>
          )}

          {/* ══ OTP ══ */}
          {step === STEP_OTP && (
            <>
              <h2 className="step-title">Enter your One-Time PIN (OTP)</h2>
              <p className="step-subtitle">
                Sent via SMS to <strong>+263 {phoneNumber}</strong>, valid for 15 minutes.
              </p>

              <div className="otp-inputs">
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={otpRefs[i]}
                    type="text"
                    className="otp-box"
                    value={digit}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    onKeyPress={e => { if (!/^\d$/.test(e.key)) e.preventDefault(); }}
                    onPaste={e => handleOtpPaste(e, i)}
                    maxLength="1"
                    inputMode="numeric"
                    disabled={isResending}
                  />
                ))}
              </div>

              <div className="resend-row">
                {isResending ? (
                  <span className="resending-text">Resending code...</span>
                ) : otpTimer > 0 ? (
                  `Resend code in ${otpTimer}s`
                ) : (
                  <>Didn't receive? <span className="resend-link" onClick={handleResendOtp}>Resend OTP</span></>
                )}
              </div>

              <div className="single-button">
                <button
                  className="btn-primary"
                  disabled={otp.join('').length !== 6 || isResending}
                  onClick={handleOtpSubmit}
                >
                  Continue
                </button>
              </div>
            </>
          )}

          {/* ══ PIN ══ */}
          {step === STEP_PIN && (
            <>
              <h2 className="step-title">Enter your PIN</h2>

              <div className="pin-single-wrapper">
                <input
                  ref={pinRef}
                  type={showPin ? 'text' : 'password'}
                  className="pin-single-input"
                  value={pin}
                  onChange={handlePinChange}
                  placeholder="Enter your Omari Wallet PIN"
                  maxLength="6"
                  inputMode="numeric"
                  onKeyDown={e => e.key === 'Enter' && pin.length >= 4 && handlePinSubmit()}
                />
                <button
                  type="button"
                  className="pin-eye-btn"
                  onClick={() => setShowPin(v => !v)}
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>

              <div className="single-button">
                <button
                  className="btn-primary"
                  disabled={pin.length < 4}
                  onClick={handlePinSubmit}
                >
                  Login
                </button>
              </div>
            </>
          )}

        </div>
      </div>

      {/* ══ FOOTER ══ */}
      <div className="login-footer">
        <div className="wave-top"></div>
        <div className="footer-inner">
          <p className="footer-cta-text">
            Not registered yet on Omari?<br />
            Open your wallet in less than 60 seconds
          </p>
          <div className="footer-btns">
            <button
              className="footer-action-btn"
              onClick={() => window.open(
                'https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://play.google.com/store/apps/details%3Fid%3Dcom.hypercubesoft.omari%26referrer%3Dutm_source%253Dgoogle%2526utm_medium%253Dorganic%2526utm_term%253Domari%2Bwallet%2Bapp%26pcampaignid%3DAPPU_1_Fgq8ae_UGqmni-gPiv_U2QI&ved=2ahUKEwjvt7OHmKyTAxWp0wIHHYo_NSsQ5YQBegQIERAC&usg=AOvVaw2aR3KWxCXqqeLRGnlCnNjg',
                '_blank',
                'noopener,noreferrer'
              )}
            >
              <span>👤</span><span>Register</span>
            </button>
          </div>
          <p className="footer-version">v5.0.40</p>
          <p className="footer-terms">
            By signing in you agree to the{' '}
            <a
              className="terms-link"
              href="https://www.oldmutual.co.zw/omari-terms-and-conditions/"
              target="_blank"
              rel="noreferrer"
            >
              Terms and Conditions
            </a>
          </p>
        </div>
      </div>

    </div>
  );
}