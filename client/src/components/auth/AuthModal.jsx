import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { 
  Sparkles, 
  Mail, 
  Lock, 
  User, 
  MapPin, 
  Briefcase, 
  X, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Heart,
  KeyRound,
  RotateCcw
} from '@/icons';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, canClose = true, initialIsRegister = false }) {
  const showDevHelpers = import.meta.env.VITE_ENABLE_DEV_CONSOLE === 'true' || import.meta.env.DEV;
  const showDemoAccess = showDevHelpers || import.meta.env.VITE_ALLOW_DEMO_LOGIN === 'true';

  const { 
    login, 
    demoLogin, 
    register, 
    verifyOtp, 
    resendOtp, 
    forgotPassword, 
    resetPassword,
    requiresVerification: reduxRequiresVerification,
    pendingVerificationEmail: reduxPendingEmail
  } = useAuth();

  // Mode: 'login' | 'register' | 'verify_otp' | 'forgot_password'
  const getErrorMessage = (err, fallback) => {
    if (!err) return fallback;
    if (typeof err === 'string') return err;
    return err.message || err.error || fallback;
  };
  const [mode, setMode] = useState(initialIsRegister ? 'register' : 'login');

  useEffect(() => {
    setError(null);
    setSuccessInfo(null);
    setResetStep(1);
    setOtpCode('');
    setNewPassword('');
    if (reduxRequiresVerification && reduxPendingEmail) {
      setMode('verify_otp');
      setEmail(reduxPendingEmail);
    } else {
      setMode(initialIsRegister ? 'register' : 'login');
    }
  }, [initialIsRegister, isOpen, reduxRequiresVerification, reduxPendingEmail]);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState(28);
  const [profession, setProfession] = useState('');
  const [location, setLocation] = useState('Chicago, IL');
  const [showPassword, setShowPassword] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1); // 1: request code, 2: enter code & new password

  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successInfo, setSuccessInfo] = useState(null);

  // Countdown timer for resending OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const isStrongPassword = (val) => typeof val === 'string' && val.length >= 8 && /[A-Z]/.test(val) && /[a-z]/.test(val) && /\d/.test(val);

  // Handle Login & Register submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessInfo(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Please enter your full name');
        if (!isStrongPassword(password)) throw new Error('Password must be at least 8 characters long and include an uppercase letter, a lowercase letter, and a number');
        
        const res = await register({ email, password, name, age: Number(age), profession, location }).unwrap();
        if (res.requiresVerification) {
          setMode('verify_otp');
          setResendCooldown(30);
          setSuccessInfo('Account created! A 6-digit verification code was sent to your email.');
        } else if (res.token) {
          if (onAuthSuccess) onAuthSuccess(res.user, res.token);
          onClose();
        }
      } else if (mode === 'login') {
        const res = await login({ email, password }).unwrap();
        if (res.requiresVerification) {
          setMode('verify_otp');
          setResendCooldown(30);
          setSuccessInfo('Please verify your email address. A fresh code was sent.');
        } else if (res.token) {
          if (onAuthSuccess) onAuthSuccess(res.user, res.token);
          onClose();
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP verification submission
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setError(null);
    setSuccessInfo(null);
    setLoading(true);

    try {
      const res = await verifyOtp({ email: email.trim(), otp: otpCode.trim() }).unwrap();
      if (res.token) {
        if (onAuthSuccess) onAuthSuccess(res.user, res.token);
        onClose();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Verification failed. Please check the code.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError(null);
    setLoading(true);

    try {
      await resendOtp({ email }).unwrap();
      setResendCooldown(30);
      setSuccessInfo('A fresh 6-digit code has been dispatched.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not resend verification code'));
    } finally {
      setLoading(false);
    }
  };

  // Dev helper: auto-fetch console OTP for testing
  const handleAutoFillDevOtp = async () => {
    try {
      const res = await api.getDevOtp(email);
      if (res.otp) {
        setOtpCode(res.otp);
        setError(null);
      }
    } catch (err) {
      setError('Dev OTP helper: ' + (err.message || 'No OTP found in dev log'));
    }
  };

  // Handle Forgot Password Step 1: Request Code
  const handleRequestPasswordReset = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await forgotPassword({ email }).unwrap();
      setResetStep(2);
      setSuccessInfo('If an account exists, a 6-digit reset code has been sent.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to request password reset'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password Step 2: Submit Reset
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit reset code');
      return;
    }
    if (!isStrongPassword(newPassword)) {
      setError('New password must be at least 8 characters long and include an uppercase letter, a lowercase letter, and a number');
      return;
    }

    setError(null);
    setSuccessInfo(null);
    setLoading(true);
    try {
      const res = await resetPassword({ email: email.trim(), otp: otpCode.trim(), newPassword }).unwrap();
      setSuccessInfo(res.message || 'Password reset! You may now sign in.');
      setMode('login');
      setPassword(newPassword);
      setNewPassword('');
      setResetStep(1);
      setOtpCode('');
    } catch (err) {
      setError(getErrorMessage(err, 'Password reset failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await demoLogin().unwrap();
      if (res.token) {
        if (onAuthSuccess) onAuthSuccess(res.user, res.token);
        onClose();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Demo login failed'));
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: canClose ? 'rgba(26, 27, 32, 0.65)' : 'rgba(247, 244, 238, 0.98)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
        overscrollBehavior: 'contain',
      }}
      onClick={(e) => {
        if (canClose && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          height: 'min(92vh, 670px)',
          backgroundColor: 'var(--surface)',
          borderRadius: '24px',
          border: '1px solid var(--border)',
          boxShadow: '0 24px 56px -12px rgba(26, 27, 32, 0.28)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Fixed) */}
        <div
          style={{
            padding: '18px 24px 14px',
            backgroundColor: 'var(--tint)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src="/logo/sparkduo_logo.png"
              alt="SparkDuo"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                boxShadow: 'var(--shadow-lemon)',
              }}
            />
            <div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem', color: 'var(--ink)', margin: 0, fontWeight: 800 }}>
                {mode === 'verify_otp' 
                  ? 'Verify Your Email' 
                  : mode === 'forgot_password' 
                  ? 'Password Recovery' 
                  : isRegister 
                  ? 'Join SparkDuo' 
                  : 'Welcome to SparkDuo'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: 0 }}>
                {mode === 'verify_otp'
                  ? 'Enter the 6-digit code sent to your inbox'
                  : mode === 'forgot_password'
                  ? 'Reset your password securely via OTP'
                  : isRegister
                  ? 'Intentional, high-signal dating without phone distraction'
                  : 'Sign in to access your calibrated drops & sparks'}
              </p>
            </div>
          </div>

          {canClose && (
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Tab Toggle Pill (Only visible for Login / Register) */}
        {(mode === 'login' || mode === 'register') && (
          <div style={{ padding: '12px 24px 8px', backgroundColor: 'var(--surface)', flexShrink: 0, borderBottom: '1px solid var(--border)' }}>
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--tint)',
                padding: '4px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
              }}
            >
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); setSuccessInfo(null); }}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  backgroundColor: mode === 'login' ? 'var(--lemon)' : 'transparent',
                  color: mode === 'login' ? 'var(--ink)' : 'var(--muted)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: mode === 'login' ? 'var(--shadow-lemon)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); setSuccessInfo(null); }}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  backgroundColor: mode === 'register' ? 'var(--lemon)' : 'transparent',
                  color: mode === 'register' ? 'var(--ink)' : 'var(--muted)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: mode === 'register' ? 'var(--shadow-lemon)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Create Account
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Container */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ padding: '16px 24px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {error && (
              <div
                style={{
                  backgroundColor: 'var(--burg-tint)',
                  color: 'var(--burg)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '0.82rem',
                  border: '1px solid var(--burg-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {successInfo && (
              <div
                style={{
                  backgroundColor: 'var(--lemon-tint)',
                  color: 'var(--partner)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  fontSize: '0.82rem',
                  border: '1px solid var(--partner)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span>✓</span>
                <span>{successInfo}</span>
              </div>
            )}

            {/* VIEW 1: OTP VERIFICATION VIEW */}
            {mode === 'verify_otp' && (
              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ textAlign: 'center', padding: '12px 0 6px' }}>
                  <div style={{ 
                    display: 'inline-flex', 
                    padding: '14px', 
                    borderRadius: '50%', 
                    backgroundColor: 'var(--lemon-tint)', 
                    color: 'var(--partner)',
                    marginBottom: '8px'
                  }}>
                    <KeyRound size={28} />
                  </div>
                  <h4 style={{ margin: '4px 0', fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink)' }}>
                    Enter 6-Digit Code
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)' }}>
                    Sent to <strong>{email}</strong>
                  </p>
                </div>

                <div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    autoFocus
                    placeholder="••••••"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    style={{
                      width: '100%',
                      padding: '14px',
                      borderRadius: '16px',
                      border: '2px solid var(--lemon)',
                      fontSize: '1.75rem',
                      fontWeight: 800,
                      letterSpacing: '10px',
                      textAlign: 'center',
                      outline: 'none',
                      backgroundColor: 'var(--bg)',
                      color: 'var(--ink)',
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: showDevHelpers ? 'space-between' : 'flex-end', alignItems: 'center', marginTop: '8px' }}>
                    {showDevHelpers && (
                      <button
                        type="button"
                        onClick={handleAutoFillDevOtp}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--partner)',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        ⚡ Auto-fill Dev Code
                      </button>
                    )}
                    <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                      Valid for 10 minutes
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  style={{
                    padding: '13px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--lemon)',
                    color: 'var(--ink)',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    cursor: (loading || otpCode.length !== 6) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: 'var(--shadow-lemon)',
                    opacity: (loading || otpCode.length !== 6) ? 0.7 : 1,
                  }}
                >
                  <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
                  {!loading && <ArrowRight size={16} />}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px' }}>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendCooldown > 0 || loading}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: resendCooldown > 0 ? 'var(--muted)' : 'var(--ink)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: resendCooldown > 0 ? 'default' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>{resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend Code'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setMode('login'); setError(null); }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted)',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    Change Email / Sign In
                  </button>
                </div>
              </form>
            )}

            {/* VIEW 2: FORGOT PASSWORD VIEW */}
            {mode === 'forgot_password' && (
              <div>
                {resetStep === 1 ? (
                  <form onSubmit={handleRequestPasswordReset} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ textAlign: 'center', padding: '8px 0' }}>
                      <h4 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink)' }}>
                        Forgot Password?
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)' }}>
                        Enter your registered email to receive a 6-digit recovery code.
                      </p>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                        Email Address
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Mail size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                        <input
                          type="email"
                          required
                          placeholder="name@domain.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px 10px 38px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        padding: '12px',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--lemon)',
                        color: 'var(--ink)',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {loading ? 'Sending code...' : 'Send Recovery Code'}
                    </button>

                    <button
                      type="button"
                      onClick={() => { setMode('login'); setError(null); }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      ← Back to Sign In
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ textAlign: 'center', padding: '6px 0' }}>
                      <h4 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--ink)' }}>
                        Enter Code & New Password
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>
                        Code sent to <strong>{email}</strong>
                      </p>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                        6-Digit Reset Code
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="••••••"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '12px',
                          border: '1px solid var(--border)',
                          fontSize: '1.25rem',
                          fontWeight: 700,
                          letterSpacing: '6px',
                          textAlign: 'center',
                          outline: 'none',
                          backgroundColor: 'var(--bg)',
                          color: 'var(--ink)',
                        }}
                      />
                      {showDevHelpers && (
                        <button
                          type="button"
                          onClick={handleAutoFillDevOtp}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--partner)',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            marginTop: '4px',
                          }}
                        >
                          ⚡ Auto-fill Dev Reset Code
                        </button>
                      )}
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                        New Password <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(8+ chars, A-Z, a-z, 0-9)</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Lock size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          placeholder="••••••••"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 38px 10px 38px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          style={{
                            position: 'absolute',
                            right: '10px',
                            top: '10px',
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--muted)',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        padding: '12px',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--lemon)',
                        color: 'var(--ink)',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {loading ? 'Updating...' : 'Update Password & Sign In'}
                    </button>

                    <button
                      type="button"
                      onClick={() => { setResetStep(1); setOtpCode(''); setError(null); setSuccessInfo(null); }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      ← Use Different Email / Resend Code
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* VIEW 3: LOGIN & REGISTER FORM */}
            {(mode === 'login' || mode === 'register') && (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {isRegister && (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                        Full Name
                      </label>
                      <div style={{ position: 'relative' }}>
                        <User size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Maya Lin"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px 10px 38px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                          Age
                        </label>
                        <input
                          type="number"
                          min="18"
                          max="99"
                          required
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                          City / Neighborhood
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Wicker Park"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                        Profession / Craft
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Briefcase size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                        <input
                          type="text"
                          placeholder="e.g. Studio Potter & Visual Designer"
                          value={profession}
                          onChange={(e) => setProfession(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '10px 12px 10px 38px',
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            fontSize: '0.88rem',
                            outline: 'none',
                            backgroundColor: 'var(--bg)',
                            color: 'var(--ink)',
                          }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Email field */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '6px' }}>
                    Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                    <input
                      type="email"
                      required
                      placeholder="name@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px 10px 38px',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                        fontSize: '0.88rem',
                        outline: 'none',
                        backgroundColor: 'var(--bg)',
                        color: 'var(--ink)',
                      }}
                    />
                  </div>
                </div>

                {/* Password field */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)' }}>
                      Password {isRegister && <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(8+ chars, A-Z, a-z, 0-9)</span>}
                    </label>
                    {!isRegister && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot_password');
                          setResetStep(1);
                          setOtpCode('');
                          setNewPassword('');
                          setError(null);
                          setSuccessInfo(null);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--partner)',
                          fontSize: '0.76rem',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} color="var(--muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 38px 10px 38px',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                        fontSize: '0.88rem',
                        outline: 'none',
                        backgroundColor: 'var(--bg)',
                        color: 'var(--ink)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '10px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: '8px',
                    padding: '13px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--lemon)',
                    color: 'var(--ink)',
                    border: 'none',
                    fontFamily: 'var(--font-headline)',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 16px rgba(247, 226, 75, 0.4)',
                    transition: 'all 0.15s ease',
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  <span>{loading ? 'Processing...' : isRegister ? 'Send 6-Digit Verification Code' : 'Sign In to SparkDuo'}</span>
                  {!loading && <ArrowRight size={16} />}
                </button>
              </form>
            )}
          </div>

          {/* Quick Demo Login Option (Only enabled when dev helpers or VITE_ALLOW_DEMO_LOGIN=true) */}
          {showDemoAccess && (
            <div
              style={{
                padding: '14px 24px 20px',
                backgroundColor: 'var(--bg)',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                marginTop: 'auto',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }} />
                <span style={{ fontSize: '0.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Instant Demo Access
                </span>
                <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }} />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setEmail('john.doe@sparkduo.app');
                    setPassword('Demo@123');
                  }}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '9999px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--ink)',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  Fill Demo Email
                </button>

                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={loading}
                  style={{
                    flex: 1.4,
                    padding: '9px 14px',
                    borderRadius: '9999px',
                    border: '1.5px solid var(--partner)',
                    backgroundColor: 'var(--lemon-tint)',
                    color: 'var(--partner)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                  }}
                >
                  <ShieldCheck size={15} />
                  <span>1-Click as John Doe</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
