import React, { useState, useEffect } from 'react';

/**
 * SafetyPage — Dating Safety Guidelines
 * Dedicated protocols for first dates, in-app calls, red flags, and personal protection.
 */
export default function SafetyPage({ onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      title: '1. The Pre-Date Video/Audio Check-In',
      icon: '🎙️',
      summary: 'Before sharing your personal phone number or meeting in person, spend 3 minutes on a SparkDuo voice note or in-app video check-in.',
      details: [
        'Confirms the person matches their photos without needing to hand out your private phone number.',
        'Lets you feel their actual vocal cadence, energy, and authenticity.',
        'Anyone who adamantly refuses a 2-minute check-in is an immediate red flag.',
      ],
    },
    {
      title: '2. The Public Sanctuary Rule',
      icon: '☕',
      summary: 'First dates should always take place in vibrant, populated public venues during daylight or early evening.',
      details: [
        'Choose curated public activities: pour-over cafes, art galleries, pottery workshops, or park strolls.',
        'Never agree to a first date at a private residence, hotel room, or isolated locale.',
        'If a match pressures you to change to a secluded spot, politely decline and end the date.',
      ],
    },
    {
      title: '3. Independent Transportation',
      icon: '🚗',
      summary: 'Always control your own arrival and departure.',
      details: [
        'Drive your own car, take public transit, or use rideshare to and from the venue.',
        'Never let a first date pick you up or drop you off directly at your home address.',
        'Keep enough battery and funds on your phone to leave at any moment if intuition speaks up.',
      ],
    },
    {
      title: '4. The Trusted Ally Circle',
      icon: '📱',
      summary: 'Keep one close friend or family member in the loop before you head out.',
      details: [
        'Send a friend a quick text with: date venue name, your match’s name, and estimated wrap-up time.',
        'Share your real-time phone location with them for the duration of the date.',
        'Establish a check-in text (e.g. "Arrived safely" / "Heading home").',
      ],
    },
    {
      title: '5. Financial Boundaries (Zero-Tolerance)',
      icon: '🛑',
      summary: 'Never send money, crypto, gift cards, or financial assistance to anyone you meet online.',
      details: [
        'SparkDuo members will NEVER ask you for financial help or business investments.',
        'Beware of sob stories: "lost wallet", "stranded abroad", or "crypto trading tips".',
        'Report any financial solicitation immediately to safety@sparkduo.com for permanent banning.',
      ],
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
              backgroundColor: 'rgba(212, 93, 67, 0.1)',
              color: '#D45D43',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}
          >
            <span>SparkDuo Member Protection</span>
            <span>●</span>
            <span>Safety Guidelines</span>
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
            Protecting Your Heart & Person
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
            Intentional dating requires emotional openness, but physical and emotional safety must always remain non-negotiable. Review our golden safety playbook before your first date.
          </p>
        </div>

        {/* Safety Steps Carousel / Stack */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '48px' }}>
          {steps.map((step, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                borderRadius: '24px',
                border: '1px solid var(--border, #E8E5DD)',
                padding: '28px 26px',
                boxShadow: '0 4px 16px -2px rgba(31, 26, 18, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                <span style={{ fontSize: '28px' }}>{step.icon}</span>
                <h2
                  style={{
                    fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                    fontSize: '1.35rem',
                    fontWeight: 700,
                    margin: 0,
                    color: 'var(--ink, #1F1A12)',
                  }}
                >
                  {step.title}
                </h2>
              </div>

              <p style={{ fontSize: '15px', color: 'var(--muted, #544D40)', lineHeight: 1.6, margin: '0 0 14px' }}>
                {step.summary}
              </p>

              <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', lineHeight: 1.6 }}>
                {step.details.map((detail, dIdx) => (
                  <li key={dIdx} style={{ color: 'var(--ink, #1F1A12)' }}>
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Urgent Help Card */}
        <div
          style={{
            backgroundColor: 'rgba(122, 31, 54, 0.06)',
            border: '2px solid rgba(122, 31, 54, 0.25)',
            borderRadius: '28px',
            padding: '32px 28px',
            marginBottom: '48px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', color: '#7A1F36' }}>
            <span style={{ fontSize: '22px' }}>🚨</span>
            <h3 style={{ fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)', fontSize: '1.4rem', margin: 0 }}>
              Need Urgent Assistance?
            </h3>
          </div>
          <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: 'var(--ink, #1F1A12)', margin: '0 0 16px' }}>
            If you ever feel unsafe, threatened, or need immediate assistance regarding an interaction on SparkDuo, reach out through our priority safety desk.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <a
              href="mailto:safety@sparkduo.com"
              style={{
                backgroundColor: '#7A1F36',
                color: '#FAF9F6',
                padding: '10px 20px',
                borderRadius: '9999px',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '13.5px',
              }}
            >
              Email 24/7 Safety Desk
            </a>
            <div
              style={{
                padding: '10px 16px',
                borderRadius: '9999px',
                backgroundColor: 'var(--surface, #FFFFFF)',
                border: '1px solid var(--border, #E8E5DD)',
                fontSize: '13.5px',
                color: 'var(--muted, #544D40)',
              }}
            >
              Emergency Helpline: <strong>112 / 911</strong>
            </div>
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
            onClick={() => onNavigate ? onNavigate('support') : (window.location.hash = 'support')}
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
            Help & Support Center →
          </button>
        </div>
      </div>
    </div>
  );
}

