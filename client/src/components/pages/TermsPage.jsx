import React, { useState, useEffect } from 'react';

/**
 * TermsPage — Terms of Intention & Respect
 * Designed with SparkDuo's warm, editorial aesthetic and human-first dating values.
 */
export default function TermsPage({ onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [activeSection, setActiveSection] = useState('covenant');

  const sections = [
    {
      id: 'covenant',
      title: '1. The Intentional Dating Covenant',
      icon: '🌿',
      content: (
        <>
          <p>
            SparkDuo is founded on the radical premise that modern dating is not a game, a swipe casino, or an infinite catalog. By creating an account, you enter a mutual covenant with our community: to treat every introduction with unhurried attention, emotional honesty, and basic human dignity.
          </p>
          <div style={{ backgroundColor: 'var(--bg, #FAF9F6)', padding: '16px 20px', borderRadius: '14px', border: '1px solid var(--border, #E8E5DD)', marginTop: '14px' }}>
            <strong>The Dater's Pledge:</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: '20px', lineHeight: 1.6 }}>
              <li>I will represent my true identity, values, intentions, and recent photographs honestly.</li>
              <li>I will not string along candidates or hoard conversations I have no intention of pursuing.</li>
              <li>If I choose not to proceed with a match, I will decline with quiet kindness rather than cruel ghosting.</li>
            </ul>
          </div>
        </>
      ),
    },
    {
      id: 'n2-cycle',
      title: '2. The 2-Choice (N=2) & 7-Day Cycle',
      icon: '⚖️',
      content: (
        <>
          <p>
            Every Sunday at 10:00 AM local time, active members receive exactly two handpicked introductions based on mutual trait mathematics and lifestyle compatibility.
          </p>
          <ul style={{ margin: '12px 0', paddingLeft: '20px', lineHeight: 1.7 }}>
            <li><strong>The One-Week Window:</strong> You have seven days to review your Duo, initiate conversation, send voice notes, and schedule a date.</li>
            <li><strong>Decisive Selection:</strong> You may advance with Candidate A, Candidate B, or choose neither if neither aligns with your standards. SparkDuo does not penalize you for saying no.</li>
            <li><strong>Reset Mechanism:</strong> At 11:59 PM on the subsequent Saturday, unprogressed introductions gracefully decay to keep mental bandwidth pristine and eliminate conversational graveyards.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'safety-conduct',
      title: '3. Community Conduct & Safe Calling',
      icon: '🛡️',
      content: (
        <>
          <p>
            We maintain an absolute zero-tolerance policy for harassment, coercion, financial solicitation, hate speech, or non-consensual sexual content.
          </p>
          <p>
            SparkDuo provides integrated, secure in-app video and audio calling. These services are provided so you can establish authentic chemistry without surrendering personal phone numbers or social media handles before you feel safe.
          </p>
          <div style={{ backgroundColor: 'rgba(212, 93, 67, 0.08)', padding: '16px 20px', borderRadius: '14px', border: '1px solid rgba(212, 93, 67, 0.25)', marginTop: '14px', color: 'var(--ink, #1F1A12)' }}>
            <strong>Immediate Grounds for Account Revocation:</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: '20px', lineHeight: 1.6 }}>
              <li>Soliciting money, cryptocurrency, loans, or commercial services.</li>
              <li>Misrepresenting age (all users must be at least 18 years old).</li>
              <li>Distributing non-consensual media, recordings, or screenshots of private calls.</li>
              <li>Stalking, harassment, or retaliation after a match has politely declined contact.</li>
            </ul>
          </div>
        </>
      ),
    },
    {
      id: 'pricing',
      title: '4. Pricing Transparency: No Loneliness Tax',
      icon: '✨',
      content: (
        <>
          <p>
            Traditional dating apps use algorithmic scarcity and "boosts" designed to monetize your singlehood. SparkDuo rejects pay-to-win mechanics:
          </p>
          <ul style={{ margin: '12px 0', paddingLeft: '20px', lineHeight: 1.7 }}>
            <li><strong>Equal Visibility:</strong> Every verified member receives identical placement in Sunday Drops. There are no paid "SuperLikes" or artificial profile throttling.</li>
            <li><strong>Transparent Subscriptions:</strong> If you subscribe to SparkDuo Concierge, billing is clear, predictable, and cancelable with a single tap from your profile settings.</li>
            <li><strong>No Dark Patterns:</strong> We will never hide your matches behind secret paywalls or create fake ghost activity to manipulate subscription renewals.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'termination',
      title: '5. The Right to Leave (Our Success Metric)',
      icon: '🚪',
      content: (
        <>
          <p>
            Our core corporate key result is not daily active time spent staring at a screen — it is dates planned and meaningful relationships formed.
          </p>
          <p>
            When you meet someone and decide to delete your account, we celebrate. You may pause, snooze, or permanently delete your profile at any second from your Settings. Upon deletion, your conversational logs, profile answers, and media are completely scrubbed from active storage.
          </p>
        </>
      ),
    },
    {
      id: 'legal-contact',
      title: '6. Governing Jurisdiction & Contact',
      icon: '📜',
      content: (
        <>
          <p>
            These Terms are governed by international consumer protection standards and the laws of the jurisdiction where SparkDuo Inc. operates.
          </p>
          <p style={{ marginTop: '8px' }}>
            Questions regarding our Terms of Service should be directed to{' '}
            <a href="mailto:legal@sparkduo.com" style={{ color: '#D45D43', fontWeight: 600 }}>
              legal@sparkduo.com
            </a>
            .
          </p>
          <div style={{ fontSize: '13px', color: 'var(--muted, #544D40)', marginTop: '16px' }}>
            SparkDuo Inc. • Connaught Place, New Delhi, Delhi, 110001, India • Effective Date: November 2026
          </div>
        </>
      ),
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
              backgroundColor: 'rgba(31, 95, 74, 0.1)',
              color: '#1F5F4A',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}
          >
            <span>SparkDuo Governance</span>
            <span>●</span>
            <span>Terms of Service</span>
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
            Terms of Mutual Intention & Respect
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
            Clear, honest expectations designed to protect your heart, your time, and your emotional safety. No hidden clauses, no exploitative algorithmic traps.
          </p>
        </div>

        {/* Section Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            justifyContent: 'center',
            marginBottom: '36px',
          }}
        >
          {sections.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id)}
              style={{
                backgroundColor: activeSection === sec.id ? 'var(--surface, #FFFFFF)' : 'transparent',
                color: activeSection === sec.id ? '#D45D43' : 'var(--muted, #544D40)',
                border: activeSection === sec.id ? '2px solid #D45D43' : '1px solid var(--border, #E8E5DD)',
                borderRadius: '9999px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 140ms ease',
              }}
            >
              <span>{sec.icon}</span>
              <span>{sec.title.split('.')[1]}</span>
            </button>
          ))}
        </div>

        {/* Sections Content Accordion / Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '56px' }}>
          {sections.map((sec) => (
            <div
              key={sec.id}
              id={sec.id}
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                borderRadius: '24px',
                border: activeSection === sec.id ? '2px solid #D45D43' : '1px solid var(--border, #E8E5DD)',
                padding: '32px 28px',
                boxShadow: activeSection === sec.id
                  ? '0 12px 32px -4px rgba(212, 93, 67, 0.12)'
                  : '0 4px 16px -2px rgba(31, 26, 18, 0.04)',
                transition: 'border 180ms ease, box-shadow 180ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <span style={{ fontSize: '24px' }}>{sec.icon}</span>
                <h2
                  style={{
                    fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                    fontSize: '1.45rem',
                    fontWeight: 700,
                    margin: 0,
                    color: 'var(--ink, #1F1A12)',
                  }}
                >
                  {sec.title}
                </h2>
              </div>

              <div
                style={{
                  fontSize: '15px',
                  lineHeight: 1.7,
                  color: 'var(--ink, #1F1A12)',
                }}
              >
                {sec.content}
              </div>
            </div>
          ))}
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
            onClick={() => onNavigate ? onNavigate('privacy') : (window.location.hash = 'privacy')}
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
            Read Privacy Policy →
          </button>
        </div>
      </div>
    </div>
  );
}

