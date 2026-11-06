import React, { useState, useEffect } from 'react';

/**
 * PrivacyPage — Privacy for Intimate Data
 * Details SparkDuo's privacy architecture, zero-ad-broker pledge, and call encryption.
 */
export default function PrivacyPage({ onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [activeTab, setActiveTab] = useState('principles');

  const principles = [
    {
      title: 'Zero Ad Brokering',
      desc: 'We never sell, rent, or lease your romantic answers, lifestyle preferences, or photos to ad networks, data brokers, or marketing affiliates.',
      icon: '🚫',
    },
    {
      title: 'Fuzzy Location Cloaking',
      desc: 'We never expose your exact GPS coordinates. Matches only ever see your curated neighborhood or district (e.g. "Connaught Place" or "Wicker Park").',
      icon: '📍',
    },
    {
      title: 'Ephemeral Date Calling',
      desc: 'Our WebRTC audio and video calling connects peer-to-peer. SparkDuo does not monitor, transcribe, record, or archive your live conversations.',
      icon: '🔒',
    },
    {
      title: 'One-Tap Total Erasure',
      desc: 'When you choose to delete your account, your data is expunged from primary operational databases immediately. No ghost profiles, no zombie accounts.',
      icon: '🗑️',
    },
  ];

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
              backgroundColor: 'rgba(80, 114, 85, 0.1)',
              color: '#1F5F4A',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}
          >
            <span>SparkDuo Trust & Safety</span>
            <span>●</span>
            <span>Privacy Policy</span>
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
            Privacy for Intimate Data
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
            Dating data is deeply personal. Here is our solemn pledge on how your photos, conversations, trait scores, and locations are guarded.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '44px',
          }}
        >
          {principles.map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                borderRadius: '20px',
                border: '1px solid var(--border, #E8E5DD)',
                padding: '24px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '28px' }}>{item.icon}</span>
              <strong style={{ fontSize: '16px', color: 'var(--ink, #1F1A12)' }}>{item.title}</strong>
              <p style={{ fontSize: '13.5px', color: 'var(--muted, #544D40)', lineHeight: 1.55, margin: 0 }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Deep Dive Policy Sections */}
        <div
          style={{
            backgroundColor: 'var(--surface, #FFFFFF)',
            borderRadius: '28px',
            border: '1px solid var(--border, #E8E5DD)',
            padding: 'clamp(28px, 5vw, 44px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '32px',
            marginBottom: '48px',
          }}
        >
          <section>
            <h2 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.45rem', marginBottom: '12px' }}>
              1. What We Collect & Why
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--ink, #1F1A12)' }}>
              To compute your Sunday 2-Choice matches, we collect information you explicitly provide: your name, verified email or phone, date of birth, sexual orientation, relationship intentions, location district, profile photography, and trait calibration responses. We do not inspect external browser histories, purchase records, or social contact lists.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.45rem', marginBottom: '12px' }}>
              2. Trait Mathematics & Compatibility Scoring
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--ink, #1F1A12)' }}>
              Our compatibility calculations evaluate multidimensional alignment across emotional pace, values, activity preferences, and conversation rhythm. This scoring operates internally. Candidates only see shared positive trait tags (e.g. <em>"🌿 Both: Slow Sunday Mornings"</em>), not your private psychological answers or personal boundaries.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.45rem', marginBottom: '12px' }}>
              3. Secure Token Authentication & Session Cookies
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--ink, #1F1A12)' }}>
              SparkDuo uses dual-token JWT security: an encrypted short-lived in-memory access token and an <code>httpOnly</code>, <code>SameSite=Strict</code> secure refresh token. This prevents third-party script injection (XSS) and cross-site forgery (CSRF), ensuring your dating account cannot be hijacked.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.45rem', marginBottom: '12px' }}>
              4. Your Global Rights (GDPR, CCPA & Beyond)
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--ink, #1F1A12)' }}>
              Regardless of your citizenship, SparkDuo grants universal data rights:
            </p>
            <ul style={{ margin: '8px 0', paddingLeft: '20px', lineHeight: 1.7, fontSize: '15px' }}>
              <li><strong>The Right to Access:</strong> Export a portable machine-readable copy of your profile, messages, and dates at any time.</li>
              <li><strong>The Right to Rectification:</strong> Edit or update any biographical, photograph, or trait calibration data instantly.</li>
              <li><strong>The Right to Permanent Erasure:</strong> One click in Profile Settings wipes your identity from our production clusters.</li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.45rem', marginBottom: '12px' }}>
              5. Data Protection Officer & Inquiries
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'var(--ink, #1F1A12)' }}>
              For privacy compliance requests, data export requests, or security inquiries, email our dedicated privacy officer at{' '}
              <a href="mailto:privacy@sparkduo.com" style={{ color: '#1F5F4A', fontWeight: 600 }}>
                privacy@sparkduo.com
              </a>
              .
            </p>
          </section>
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
            onClick={() => onNavigate ? onNavigate('safety') : (window.location.hash = 'safety')}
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
            View Safety Guidelines →
          </button>
        </div>
      </div>
    </div>
  );
}

