import React, { useState, useEffect, useRef } from 'react';
import { ArrowRightIcon, HeartIcon, LockIcon, ShieldCheckIcon } from './Icons';

export default function AuthPage({
  initialMode = 'login',
  pendingWishlistProduct,
  onLogin,
  onRegister,
  onVerifyEmail,
  onResendVerification,
  onForgotPassword,
  onResetPassword,
  onCompleteAuth,
  onBackToShop,
}) {
  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [pendingUser, setPendingUser] = useState(null);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [devCode, setDevCode] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (initialMode === 'register' || initialMode === 'login') {
      setMode((prev) => (prev === 'verify' ? prev : initialMode));
    }
  }, [initialMode]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = setTimeout(() => setResendTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const otpValue = otpDigits.join('');
  const passwordsMatch = Boolean(confirmPassword && password === confirmPassword);
  const passwordMismatch = Boolean(confirmPassword && password !== confirmPassword);

  const fillOtpDigits = (codeStr) => {
    const cleaned = String(codeStr || '').replace(/\D/g, '').slice(0, 6);
    const next = Array.from({ length: 6 }, (_, i) => cleaned[i] || '');
    setOtpDigits(next);
  };

  const handleOtpDigitChange = (index, rawVal) => {
    const digitsOnly = rawVal.replace(/\D/g, '');
    if (digitsOnly.length > 1) {
      fillOtpDigits(digitsOnly);
      const focusIdx = Math.min(5, digitsOnly.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });
    if (digitsOnly && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData?.getData('text') || '';
    const digitsOnly = pasted.replace(/\D/g, '').slice(0, 6);
    if (!digitsOnly) return;
    fillOtpDigits(digitsOnly);
    const focusIdx = Math.min(5, Math.max(0, digitsOnly.length - 1));
    otpRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      const phoneDigits = phone.replace(/\D/g, '');
      if (phone.trim() && phoneDigits.length < 10) {
        setError('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (!confirmPassword) {
        setError('Please confirm your password.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter carefully.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const createdUser = await onRegister({
          name: name.trim(),
          email: cleanEmail,
          password,
          confirmPassword,
          phone: phone.trim(),
        });
        if (createdUser && !createdUser.isEmailVerified) {
          setPendingUser(createdUser);
          setDevCode(createdUser.devVerificationCode || '');
          setOtpDigits(['', '', '', '', '', '']);
          setResendTimer(30);
          setInfoMsg(
            createdUser.emailDispatched
              ? `We have sent a 6-digit verification OTP to ${cleanEmail}.`
              : `Enter the 6-digit verification code sent for ${cleanEmail}.`
          );
          setMode('verify');
        } else if (createdUser && onCompleteAuth) {
          onCompleteAuth(createdUser, `Welcome to The Weavenest, ${createdUser.name}.`);
        }
      } else {
        await onLogin({ email: cleanEmail, password });
      }
    } catch (err) {
      console.error('[Auth Error]:', err);
      setError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (otpValue.length !== 6) {
      setError('Please enter the complete 6-digit email verification code.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await onVerifyEmail({
        email: pendingUser?.email || email.trim().toLowerCase(),
        code: otpValue,
      });
      const verifiedUser = result?.user || { ...pendingUser, isEmailVerified: true };
      onCompleteAuth?.(
        verifiedUser,
        `Email verified! Welcome to The Weavenest, ${verifiedUser.name || 'Friend'}.`
      );
    } catch (err) {
      setError(err?.message || 'Invalid verification code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || loading) return;
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await onResendVerification(pendingUser?.email || email.trim().toLowerCase());
      setDevCode(res?.devVerificationCode || '');
      setOtpDigits(['', '', '', '', '', '']);
      setResendTimer(30);
      setInfoMsg(res?.message || 'A fresh 6-digit verification code has been sent to your email.');
    } catch (err) {
      setError(err?.message || 'Could not resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartForgotPassword = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your registered email address first.');
      return;
    }
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await onForgotPassword?.(cleanEmail);
      setDevCode(res?.devVerificationCode || '');
      setOtpDigits(['', '', '', '', '', '']);
      setResetOtpSent(true);
      setInfoMsg(res?.message || `6-digit reset OTP sent to ${cleanEmail}.`);
    } catch (err) {
      setError(err?.message || 'Could not send reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (otpValue.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    if (password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onResetPassword?.({
        email: email.trim().toLowerCase(),
        code: otpValue,
        password,
        confirmPassword,
      });
    } catch (err) {
      setError(err?.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const isRegistrationFlow = mode === 'register' || mode === 'verify';

  return (
    <div className="page-view static-page-shell auth-page-shell">
      <div className="container auth-split-container">
        <div className="auth-split-card">
          {/* Left Flipkart/Myntra style Brand Panel */}
          <aside className="auth-brand-panel">
            <div>
              <span className="auth-brand-eyebrow">THE WEAVENEST ATELIER</span>
              <h2 className="auth-brand-title">
                {mode === 'verify'
                  ? 'Almost there!'
                  : mode === 'register'
                  ? "Looks like you're new here!"
                  : 'Welcome back'}
              </h2>
              <p className="auth-brand-copy">
                {mode === 'verify'
                  ? 'Verify your email once to protect your account, unlock order updates, and speed up checkout.'
                  : mode === 'register'
                  ? 'Create your account with verified email security to save shipping addresses and track orders.'
                  : 'Sign in to access your saved weaves, verified addresses, and order history.'}
              </p>
            </div>

            <ul className="auth-perks-list">
              <li>
                <ShieldCheckIcon size={16} />
                <span>Verified Email &amp; Order Alerts</span>
              </li>
              <li>
                <LockIcon size={16} />
                <span>Saved Shipping &amp; Billing Addresses</span>
              </li>
              <li>
                <HeartIcon size={16} />
                <span>Curated Personal Wishlist</span>
              </li>
            </ul>
          </aside>

          {/* Right Form Panel */}
          <div className="auth-form-panel">
            <h1 className="page-heading-serif auth-heading">
              {mode === 'forgot'
                ? 'Reset Password'
                : mode === 'verify'
                ? 'Verify Your Email Address'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Your Account'}
            </h1>

            {pendingWishlistProduct && (
              <div className="auth-wishlist-banner">
                <img
                  src={pendingWishlistProduct.image}
                  alt={pendingWishlistProduct.title}
                  className="auth-wishlist-thumb"
                />
                <div className="auth-wishlist-info">
                  <span className="auth-wishlist-kicker">
                    <HeartIcon size={13} filled /> Saving to Wishlist
                  </span>
                  <strong>{pendingWishlistProduct.title}</strong>
                  <span>{pendingWishlistProduct.formattedPrice}</span>
                </div>
              </div>
            )}

            {mode !== 'verify' && mode !== 'forgot' && (
              <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  className={`auth-mode-tab ${mode === 'login' ? 'is-active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfoMsg('');
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  className={`auth-mode-tab ${mode === 'register' ? 'is-active' : ''}`}
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setInfoMsg('');
                  }}
                >
                  Create Account
                </button>
              </div>
            )}

            {isRegistrationFlow && (
              <div className="auth-stepper" aria-label="Registration steps">
                <div className={`auth-step-item ${mode === 'verify' ? 'is-done' : 'is-active'}`}>
                  <span className="auth-step-dot">{mode === 'verify' ? '✓' : '1'}</span>
                  <span>Account Details</span>
                </div>
                <span className="auth-step-line" />
                <div className={`auth-step-item ${mode === 'verify' ? 'is-active' : ''}`}>
                  <span className="auth-step-dot">2</span>
                  <span>Email Verification</span>
                </div>
              </div>
            )}

            {mode === 'forgot' ? (
              <form
                className="auth-form"
                onSubmit={resetOtpSent ? handleResetPasswordSubmit : handleStartForgotPassword}
                noValidate
              >
                <div className="auth-field">
                  <label htmlFor="auth-forgot-email">Registered Email Address *</label>
                  <input
                    id="auth-forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {infoMsg && <p className="auth-info-msg">{infoMsg}</p>}
                {resetOtpSent && (
                  <>
                    {devCode && (
                      <div className="auth-dev-code-banner">
                        <span>
                          Reset code (SMTP off): <strong>{devCode}</strong>
                        </span>
                        <button
                          type="button"
                          className="auth-fill-otp-btn"
                          onClick={() => fillOtpDigits(devCode)}
                        >
                          Auto-fill
                        </button>
                      </div>
                    )}
                    <div className="auth-field">
                      <label htmlFor="auth-otp-0">6-Digit OTP *</label>
                      <div className="auth-otp-grid" onPaste={handleOtpPaste}>
                        {otpDigits.map((digit, idx) => (
                          <input
                            key={idx}
                            id={`auth-otp-${idx}`}
                            ref={(el) => {
                              otpRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            className="auth-otp-box"
                            value={digit}
                            onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="auth-field">
                      <label htmlFor="auth-reset-pass">New Password *</label>
                      <input
                        id="auth-reset-pass"
                        type="password"
                        placeholder="Minimum 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="auth-reset-cpass">Confirm Password *</label>
                      <input
                        id="auth-reset-cpass"
                        type="password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </>
                )}
                {error && (
                  <p className="auth-error-msg" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  className="btn-primary-espresso auth-submit-btn"
                  disabled={loading}
                >
                  <span>
                    {loading
                      ? 'Please wait...'
                      : resetOtpSent
                      ? 'Reset Password & Sign In'
                      : 'Send Reset OTP'}
                  </span>
                  <ArrowRightIcon size={15} />
                </button>
                <div className="auth-verify-secondary">
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() => {
                      setMode('login');
                      setResetOtpSent(false);
                      setError('');
                      setInfoMsg('');
                    }}
                  >
                    Back to Sign In
                  </button>
                </div>
              </form>
            ) : mode === 'verify' ? (
              <form className="auth-form" onSubmit={handleVerifySubmit} noValidate>
                <div className="auth-verify-target-row">
                  <span>
                    OTP sent to <strong>{pendingUser?.email || email}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfoMsg('');
                    }}
                  >
                    Change
                  </button>
                </div>

                {infoMsg && <p className="auth-info-msg">{infoMsg}</p>}

                {devCode && (
                  <div className="auth-dev-code-banner">
                    <span>
                      Email preview code (SMTP off): <strong>{devCode}</strong>
                    </span>
                    <button
                      type="button"
                      className="auth-fill-otp-btn"
                      onClick={() => fillOtpDigits(devCode)}
                    >
                      Auto-fill
                    </button>
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="auth-otp-0">Enter 6-Digit Verification OTP *</label>
                  <div className="auth-otp-grid" onPaste={handleOtpPaste}>
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`auth-otp-${idx}`}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label={`Verification code digit ${idx + 1}`}
                        className="auth-otp-box"
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      />
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="auth-error-msg" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-primary-espresso auth-submit-btn"
                  disabled={loading}
                >
                  <span>{loading ? 'Verifying Email...' : 'Verify Email & Continue'}</span>
                  <ArrowRightIcon size={15} />
                </button>

                <div className="auth-verify-secondary">
                  <button
                    type="button"
                    className="btn-link-underline"
                    disabled={loading || resendTimer > 0}
                    onClick={handleResend}
                  >
                    {resendTimer > 0
                      ? `Resend OTP in 0:${String(resendTimer).padStart(2, '0')}`
                      : 'Resend OTP'}
                  </button>
                  <button
                    type="button"
                    className="btn-link-underline"
                    onClick={() =>
                      onCompleteAuth?.(
                        pendingUser,
                        `Welcome to The Weavenest, ${pendingUser?.name || 'Patron'}. You can verify your email anytime in Account.`
                      )
                    }
                  >
                    Verify later
                  </button>
                </div>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {mode === 'register' && (
                  <div className="auth-reg-grid">
                    <div className="auth-field">
                      <label htmlFor="auth-name">Full Name *</label>
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        placeholder="First and last name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="auth-phone">Mobile Number (Optional)</label>
                      <input
                        id="auth-phone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={15}
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="auth-email">Email Address *</label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {mode === 'register' && (
                    <span className="auth-field-hint">
                      A 6-digit verification OTP will be sent to this email in Step 2.
                    </span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="auth-password">Password *</label>
                  <div className="auth-password-wrap">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      placeholder={
                        mode === 'register' ? 'At least 6 characters' : 'Enter your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {mode === 'register' && password.length > 0 && (
                    <span
                      className={`auth-password-status ${
                        password.length >= 6 ? 'is-valid' : 'is-invalid'
                      }`}
                    >
                      {password.length >= 6
                        ? '✓ Minimum 6 characters met'
                        : `${6 - password.length} more character(s) needed`}
                    </span>
                  )}
                </div>

                {mode === 'register' && (
                  <div className="auth-field">
                    <label htmlFor="auth-confirm-password">Confirm Password *</label>
                    <div className="auth-password-wrap">
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="auth-password-toggle"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                        }
                      >
                        {showConfirmPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {passwordsMatch && (
                      <span className="auth-password-status is-valid">✓ Passwords match</span>
                    )}
                    {passwordMismatch && (
                      <span className="auth-password-status is-invalid">
                        Passwords do not match
                      </span>
                    )}
                  </div>
                )}

                {error && (
                  <p className="auth-error-msg" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-primary-espresso auth-submit-btn"
                  disabled={loading}
                  style={{ opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
                >
                  <span>
                    {loading
                      ? mode === 'login'
                        ? 'Signing In...'
                        : 'Sending Verification OTP...'
                      : mode === 'login'
                      ? 'Sign In & Continue'
                      : 'Create Account & Verify Email'}
                  </span>
                  <ArrowRightIcon size={15} />
                </button>

                {mode === 'login' && (
                  <div className="auth-verify-secondary">
                    <button
                      type="button"
                      className="btn-link-underline"
                      onClick={() => {
                        setMode('forgot');
                        setResetOtpSent(false);
                        setPassword('');
                        setConfirmPassword('');
                        setError('');
                        setInfoMsg('');
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}
              </form>
            )}

            <div className="auth-footer-meta">
              <span className="auth-security-note">
                <LockIcon size={13} /> Encrypted session
              </span>
              <button type="button" className="btn-link-underline" onClick={onBackToShop}>
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
