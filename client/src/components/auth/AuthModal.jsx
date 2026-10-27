import React, { useState } from 'react';
import { api } from '../../services/api';
import { Sparkles, Mail, Lock, User, MapPin, Briefcase, X, ArrowRight, Eye, EyeOff, ShieldCheck, Heart } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, canClose = true, initialIsRegister = false }) {
  const [isRegister, setIsRegister] = useState(initialIsRegister);

  React.useEffect(() => {
    setIsRegister(initialIsRegister);
  }, [initialIsRegister, isOpen]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState(28);
  const [profession, setProfession] = useState('');
  const [location, setLocation] = useState('Chicago, IL');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let res;
      if (isRegister) {
        if (!name.trim()) throw new Error('Please enter your name');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');
        res = await api.register({
          email,
          password,
          name,
          age: Number(age),
          profession,
          location,
        });
      } else {
        res = await api.login(email, password);
      }

      if (res.token) {
        localStorage.setItem('sparkduo_token', res.token);
        if (onAuthSuccess) {
          onAuthSuccess(res.user, res.token);
        }
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin();
      if (res.token) {
        localStorage.setItem('sparkduo_token', res.token);
        if (onAuthSuccess) {
          onAuthSuccess(res.user, res.token);
        }
        onClose();
      }
    } catch (err) {
      setError('Demo login failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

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
      }}
      onClick={(e) => {
        if (canClose && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          border: '1px solid #E5DFD5',
          boxShadow: '0 20px 48px -10px rgba(26, 27, 32, 0.22)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px 16px',
            backgroundColor: 'var(--tint)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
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
                {isRegister ? 'Join SparkDuo' : 'Welcome to SparkDuo'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: 0 }}>
                {isRegister ? '1-week intentional dating with zero everyday phone distraction' : 'Sign in to access your calibrated drops & sparks'}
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

        {/* Auth Mode Toggle Pill */}
        <div style={{ padding: '16px 24px 0' }}>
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
              onClick={() => { setIsRegister(false); setError(null); }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: !isRegister ? 'var(--lemon)' : 'transparent',
                color: !isRegister ? 'var(--ink)' : 'var(--muted)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: !isRegister ? 'var(--shadow-lemon)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsRegister(true); setError(null); }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: isRegister ? 'var(--lemon)' : 'transparent',
                color: isRegister ? 'var(--ink)' : 'var(--muted)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: isRegister ? 'var(--shadow-lemon)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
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

          {/* Registration specific fields */}
          {isRegister && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="#63646B" style={{ position: 'absolute', left: '12px', top: '12px' }} />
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
                      border: '1px solid #E5DFD5',
                      fontSize: '0.88rem',
                      outline: 'none',
                      backgroundColor: '#FCFAF7',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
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
                      border: '1px solid #E5DFD5',
                      fontSize: '0.88rem',
                      outline: 'none',
                      backgroundColor: '#FCFAF7',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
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
                      border: '1px solid #E5DFD5',
                      fontSize: '0.88rem',
                      outline: 'none',
                      backgroundColor: '#FCFAF7',
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
                  Profession / Craft
                </label>
                <div style={{ position: 'relative' }}>
                  <Briefcase size={16} color="#63646B" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  <input
                    type="text"
                    placeholder="e.g. Studio Potter & Visual Designer"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      borderRadius: '12px',
                      border: '1px solid #E5DFD5',
                      fontSize: '0.88rem',
                      outline: 'none',
                      backgroundColor: '#FCFAF7',
                    }}
                  />
                </div>
              </div>
            </>
          )}

          {/* Email field */}
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="#63646B" style={{ position: 'absolute', left: '12px', top: '12px' }} />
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
                  border: '1px solid #E5DFD5',
                  fontSize: '0.88rem',
                  outline: 'none',
                  backgroundColor: '#FCFAF7',
                }}
              />
            </div>
          </div>

          {/* Password field */}
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#1A1B20', marginBottom: '6px' }}>
              Password {isRegister && <span style={{ fontWeight: 400, color: '#63646B' }}>(min. 6 characters)</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} color="#63646B" style={{ position: 'absolute', left: '12px', top: '12px' }} />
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
                  border: '1px solid #E5DFD5',
                  fontSize: '0.88rem',
                  outline: 'none',
                  backgroundColor: '#FCFAF7',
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
                  color: '#63646B',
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
            <span>{loading ? 'Processing...' : isRegister ? 'Create Account & Begin Calibration' : 'Sign In to SparkDuo'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* Quick Demo Login Option */}
        <div
          style={{
            padding: '14px 24px 20px',
            backgroundColor: 'var(--bg)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
            <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }} />
            <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Instant Demo Access
            </span>
            <span style={{ height: '1px', flex: 1, backgroundColor: 'var(--border)' }} />
          </div>

          {/* Demo Credentials Pill */}
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '8px 12px',
              fontSize: '0.78rem',
              color: 'var(--ink-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Demo Email:</span>
              <strong style={{ color: 'var(--ink)' }}>john.doe@sparkduo.app</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Password:</span>
              <strong style={{ color: 'var(--partner)', letterSpacing: '0.02em' }}>Demo@123</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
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
              Fill Credentials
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
                backgroundColor: 'var(--partner-tint)',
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
      </div>
    </div>
  );
}
