import React, { useState, useEffect } from 'react';

/**
 * CookiePolicyPage — Cookie & Session Transparency
 * Complete breakdown of session storage, httpOnly tokens, and interactive preferences.
 */
export default function CookiePolicyPage({ onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [preferences, setPreferences] = useState({
    essential: true, // Always locked
    functional: true,
    telemetry: false,
  });
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleToggle = (key) => {
    if (key === 'essential') return;
    setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    try {
      localStorage.setItem('sparkduo_cookie_consent', JSON.stringify(preferences));
    } catch { }
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg, #FAF9F6)',
        color: 'var(--ink, #1F1A12)',
        minHeight: '100vh',
        padding: '40px 24px 80px',
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '44px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(247, 226, 75, 0.25)',
              color: '#5C4A00',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}
          >
            <span>SparkDuo Data Ethics</span>
            <span>●</span>
            <span>Cookie Policy</span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              margin: '0 0 16px',
            }}
          >
            Cookie & Session Transparency
          </h1>

          <p
            style={{
              fontSize: '16px',
              color: 'var(--muted, #544D40)',
              maxWidth: '680px',
              margin: '0 auto',
              lineHeight: 1.6,
            }}
          >
            We despise creepy cross-site surveillance as much as you do. SparkDuo does not use behavioral ad pixels or sell cookie data. Here is exactly what we store and why.
          </p>
        </div>

        {/* Interactive Preferences Control Center */}
        <div
          style={{
            backgroundColor: 'var(--surface, #FFFFFF)',
            borderRadius: '28px',
            border: '1px solid var(--border, #E8E5DD)',
            padding: 'clamp(28px, 5vw, 44px)',
            boxShadow: '0 8px 30px -6px rgba(31, 26, 18, 0.05)',
            marginBottom: '48px',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontSize: '1.5rem',
              fontWeight: 700,
              marginBottom: '8px',
            }}
          >
            Your Cookie Preferences
          </h2>
          <p style={{ fontSize: '14.5px', color: 'var(--muted, #544D40)', marginBottom: '28px', lineHeight: 1.6 }}>
            Customize which cookies and storage keys are enabled on your device. Essential tokens are necessary to maintain secure authenticated sessions.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
            {/* 1. Essential */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '20px',
                borderRadius: '18px',
                backgroundColor: 'var(--bg, #FAF9F6)',
                border: '1px solid var(--border, #E8E5DD)',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '15.5px', color: 'var(--ink, #1F1A12)' }}>1. Strictly Essential Session Security</strong>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#507255', color: '#FFFFFF' }}>
                    ALWAYS ACTIVE
                  </span>
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--muted, #544D40)', lineHeight: 1.5, margin: 0 }}>
                  Includes <code>sparkduo_token</code> and our encrypted <code>httpOnly</code> refresh cookie. These authenticate your account, encrypt WebRTC peer connections, and shield against CSRF attacks.
                </p>
              </div>
              <input type="checkbox" checked disabled style={{ cursor: 'not-allowed', width: '20px', height: '20px' }} />
            </div>

            {/* 2. Functional */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '20px',
                borderRadius: '18px',
                backgroundColor: 'var(--bg, #FAF9F6)',
                border: '1px solid var(--border, #E8E5DD)',
                gap: '16px',
              }}
            >
              <div>
                <strong style={{ fontSize: '15.5px', color: 'var(--ink, #1F1A12)', display: 'block', marginBottom: '6px' }}>
                  2. Functional Preferences & Theme State
                </strong>
                <p style={{ fontSize: '13.5px', color: 'var(--muted, #544D40)', lineHeight: 1.5, margin: 0 }}>
                  Remembers your editorial Dark/Light theme selection (<code>sparkduo_theme</code>) and your active navigation position (<code>sparkduo_active_tab</code>).
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.functional}
                onChange={() => handleToggle('functional')}
                style={{ cursor: 'pointer', width: '20px', height: '20px' }}
              />
            </div>

            {/* 3. Telemetry */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: '20px',
                borderRadius: '18px',
                backgroundColor: 'var(--bg, #FAF9F6)',
                border: '1px solid var(--border, #E8E5DD)',
                gap: '16px',
              }}
            >
              <div>
                <strong style={{ fontSize: '15.5px', color: 'var(--ink, #1F1A12)', display: 'block', marginBottom: '6px' }}>
                  3. Performance & Latency Telemetry
                </strong>
                <p style={{ fontSize: '13.5px', color: 'var(--muted, #544D40)', lineHeight: 1.5, margin: 0 }}>
                  Anonymous network ping measurements to optimize video calling quality and connection stability. Completely devoid of personal identifiers.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.telemetry}
                onChange={() => handleToggle('telemetry')}
                style={{ cursor: 'pointer', width: '20px', height: '20px' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              onClick={handleSave}
              style={{
                backgroundColor: '#1F5F4A',
                color: '#FAF9F6',
                fontWeight: 700,
                fontSize: '14.5px',
                padding: '12px 28px',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 20px -4px rgba(31, 95, 74, 0.35)',
              }}
            >
              Save Cookie Preferences
            </button>
            {savedFeedback && (
              <span style={{ fontSize: '14px', color: '#1F5F4A', fontWeight: 600 }}>
                ✓ Preferences updated successfully.
              </span>
            )}
          </div>
        </div>

        {/* Footer Navigation */}
        <div style={{ textAlign: 'center', display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <button
            onClick={() => onNavigate ? onNavigate('home') : (window.location.hash = 'home')}
            style={{
              backgroundColor: '#F7E24B',
              color: '#1F1A12',
              fontWeight: 700,
              fontSize: '14.5px',
              padding: '12px 26px',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            ← Return to SparkDuo
          </button>
          <button
            onClick={() => onNavigate ? onNavigate('terms') : (window.location.hash = 'terms')}
            style={{
              backgroundColor: 'transparent',
              color: 'var(--muted, #544D40)',
              fontWeight: 600,
              fontSize: '14px',
              padding: '12px 20px',
              borderRadius: '9999px',
              border: '1px solid var(--border, #E8E5DD)',
              cursor: 'pointer',
            }}
          >
            Terms & Conditions →
          </button>
        </div>
      </div>
    </div>
  );
}

