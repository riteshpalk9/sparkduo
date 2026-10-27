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
            backgroundColor: '#F7F4EE',
            borderBottom: '1px solid #E5DFD5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#D45D43',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(212, 93, 67, 0.25)',
              }}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.25rem', color: '#1A1B20', margin: 0 }}>
                {isRegister ? 'Join SparkDuo' : 'Welcome to SparkDuo'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#63646B', margin: 0 }}>
                {isRegister ? 'Intentional 2-choice dating with zero fatigue' : 'Sign in to access your calibrated drops & sparks'}
              </p>
            </div>
          </div>

          {canClose && (
            <button
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#63646B',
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
              backgroundColor: '#EFECE5',
              padding: '4px',
              borderRadius: '9999px',
              border: '1px solid #E5DFD5',
            }}
          >
            <button
              type="button"
              onClick={() => { setIsRegister(false); setError(null); }}
              style={{
                flex: 1,
                padding: '8px 12px',
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: !isRegister ? '#FFFFFF' : 'transparent',
                color: !isRegister ? '#D45D43' : '#63646B',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: !isRegister ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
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
                borderRadius: '9999px',
                border: 'none',
                backgroundColor: isRegister ? '#FFFFFF' : 'transparent',
                color: isRegister ? '#D45D43' : '#63646B',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: isRegister ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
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
                backgroundColor: '#FDECE9',
                color: '#D45D43',
                padding: '10px 14px',
                borderRadius: '12px',
                fontSize: '0.82rem',
                border: '1px solid rgba(212, 93, 67, 0.25)',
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
              padding: '12px',
              borderRadius: '9999px',
              backgroundColor: '#D45D43',
              color: '#FFFFFF',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 16px rgba(212, 93, 67, 0.3)',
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
            backgroundColor: '#FCFAF7',
            borderTop: '1px solid #E5DFD5',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
            <span style={{ height: '1px', flex: 1, backgroundColor: '#E5DFD5' }} />
            <span style={{ fontSize: '0.72rem', color: '#63646B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Instant Demo Access
            </span>
            <span style={{ height: '1px', flex: 1, backgroundColor: '#E5DFD5' }} />
          </div>

          {/* Demo Credentials Pill */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5DFD5',
              borderRadius: '12px',
              padding: '8px 12px',
              fontSize: '0.78rem',
              color: '#63646B',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Demo Email:</span>
              <strong style={{ color: '#1A1B20' }}>john.doe@sparkduo.app</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Password:</span>
              <strong style={{ color: '#D45D43', letterSpacing: '0.02em' }}>Demo@123</strong>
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
                border: '1px solid #E5DFD5',
                backgroundColor: '#FFFFFF',
                color: '#1A1B20',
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
                border: '1.5px solid #507255',
                backgroundColor: 'rgba(80, 114, 85, 0.1)',
                color: '#507255',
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
