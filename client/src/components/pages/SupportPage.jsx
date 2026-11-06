import React, { useState, useEffect } from 'react';

/**
 * SupportPage — SparkDuo Concierge & Member Support Hub
 * Interactive FAQ accordion, direct concierge inquiry form, and contact desk.
 */
export default function SupportPage({ onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [formCategory, setFormCategory] = useState('dates');
  const [formEmail, setFormEmail] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const faqs = [
    {
      id: 'drop',
      q: 'How does the Sunday 10:00 AM Drop work?',
      a: 'Every Sunday morning at 10 AM local time, active members receive exactly two handpicked introductions (Candidate A and Candidate B) based on shared values and trait math. You have 7 days to review them, exchange voice notes, and select one to plan an in-person date. On Saturday at 11:59 PM, unselected introductions gracefully reset.',
    },
    {
      id: 'modes',
      q: 'What is the difference between Duo-Only and Hybrid Mode?',
      a: 'In Duo-Only mode, the infinite swipe deck is completely paused to protect you from burnout and swipe addiction; you interact solely with your 2 Sunday introductions. In Hybrid mode, you have access to both your Sunday Duo and an intentional calibration swipe deck.',
    },
    {
      id: 'dates',
      q: 'How does in-app date planning work?',
      a: 'Once both daters express mutual chemistry, SparkDuo opens the Date Scheduling tool. You can select from curated artisanal venues (pottery workshops, tea ceremonies, botanical gardens, coffee roasters) and propose a day and time without ever having to manage awkward logistical back-and-forth.',
    },
    {
      id: 'neither',
      q: 'What if neither Sunday candidate feels like a match?',
      a: 'You are under zero obligation to choose someone who does not meet your standards. Simply let the 7-day cycle rest. SparkDuo learns from your calibrations to refine your matches for the following Sunday.',
    },
    {
      id: 'calling',
      q: 'Are in-app audio and video calls private?',
      a: 'Yes. Video and voice calls run on encrypted peer-to-peer WebRTC pipelines. SparkDuo does not record, monitor, or listen to your dates. They are provided so you can establish chemistry before sharing your phone number.',
    },
  ];

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter(f => f.q.toLowerCase().includes(searchQuery.toLowerCase()) || f.a.toLowerCase().includes(searchQuery.toLowerCase()))
    : faqs;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formEmail.trim() && formMessage.trim()) {
      setFormSubmitted(true);
      setTimeout(() => {
        setFormEmail('');
        setFormMessage('');
      }, 3000);
    }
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
              backgroundColor: 'rgba(31, 95, 74, 0.1)',
              color: '#1F5F4A',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '16px',
            }}
          >
            <span>SparkDuo Member Care</span>
            <span>●</span>
            <span>Concierge & Support</span>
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
            How Can Our Concierge Assist You?
          </h1>

          <p
            style={{
              fontSize: '16px',
              color: 'var(--muted, #544D40)',
              maxWidth: '680px',
              margin: '0 auto 28px',
              lineHeight: 1.6,
            }}
          >
            Have questions about your Sunday Drop, date scheduling, or account settings? Our concierge team responds with real human care.
          </p>

          {/* Search Input */}
          <div style={{ maxWidth: '480px', margin: '0 auto', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search frequently asked questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 20px 14px 44px',
                borderRadius: '9999px',
                border: '1px solid var(--border, #E8E5DD)',
                backgroundColor: 'var(--surface, #FFFFFF)',
                color: 'var(--ink, #1F1A12)',
                fontSize: '15px',
                outline: 'none',
                boxShadow: '0 4px 16px -2px rgba(31, 26, 18, 0.04)',
              }}
            />
            <span style={{ position: 'absolute', left: '18px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>
              🔍
            </span>
          </div>
        </div>

        {/* FAQ Accordion Section */}
        <section style={{ marginBottom: '56px' }}>
          <h2
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontSize: '1.7rem',
              fontWeight: 700,
              marginBottom: '20px',
            }}
          >
            Frequently Asked Questions
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredFaqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div
                  key={faq.id}
                  style={{
                    backgroundColor: 'var(--surface, #FFFFFF)',
                    borderRadius: '18px',
                    border: '1px solid var(--border, #E8E5DD)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    style={{
                      width: '100%',
                      padding: '20px 24px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      color: 'var(--ink, #1F1A12)',
                      fontWeight: 700,
                      fontSize: '16px',
                    }}
                  >
                    <span>{faq.q}</span>
                    <span style={{ color: '#D45D43', fontSize: '18px', marginLeft: '12px' }}>
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        padding: '0 24px 20px',
                        fontSize: '14.5px',
                        lineHeight: 1.65,
                        color: 'var(--muted, #544D40)',
                        borderTop: '1px solid var(--border, #E8E5DD)',
                        paddingTop: '16px',
                      }}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Concierge Message Form */}
        <section
          style={{
            backgroundColor: 'var(--surface, #FFFFFF)',
            borderRadius: '28px',
            border: '1px solid var(--border, #E8E5DD)',
            padding: 'clamp(28px, 5vw, 44px)',
            boxShadow: '0 8px 30px -6px rgba(31, 26, 18, 0.05)',
            marginBottom: '48px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <span style={{ fontSize: '24px' }}>💬</span>
            <h2
              style={{
                fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                fontSize: '1.6rem',
                fontWeight: 700,
                margin: 0,
              }}
            >
              Direct Concierge Dispatch
            </h2>
          </div>
          <p style={{ fontSize: '14.5px', color: 'var(--muted, #544D40)', marginBottom: '24px', lineHeight: 1.6 }}>
            Cannot find the answer above? Leave our member care specialists a dispatch. We review every note personally.
          </p>

          {formSubmitted ? (
            <div
              style={{
                padding: '24px',
                borderRadius: '18px',
                backgroundColor: 'rgba(31, 95, 74, 0.1)',
                color: '#1F5F4A',
                textAlign: 'center',
                lineHeight: 1.6,
              }}
            >
              <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem', fontWeight: 700 }}>
                ✓ Dispatch Received
              </h3>
              <p style={{ margin: 0, fontSize: '14.5px' }}>
                Thank you. An intentional member care concierge will follow up at your email address within 4 hours.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--ink, #1F1A12)' }}>
                  Topic of Inquiry
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border, #E8E5DD)',
                    backgroundColor: 'var(--bg, #FAF9F6)',
                    color: 'var(--ink, #1F1A12)',
                    fontSize: '14.5px',
                    outline: 'none',
                  }}
                >
                  <option value="dates">Artisanal Date Scheduling & Venues</option>
                  <option value="duo">Sunday 2-Choice Drop Questions</option>
                  <option value="account">Profile Verification & Account Access</option>
                  <option value="safety">Safety Desk & Report an Issue</option>
                  <option value="editorial">Journal & Editorial Submissions</option>
                  <option value="other">General Inquiry</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--ink, #1F1A12)' }}>
                  Your Contact Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border, #E8E5DD)',
                    backgroundColor: 'var(--bg, #FAF9F6)',
                    color: 'var(--ink, #1F1A12)',
                    fontSize: '14.5px',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: 'var(--ink, #1F1A12)' }}>
                  Message
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="How can we assist your dating journey?"
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid var(--border, #E8E5DD)',
                    backgroundColor: 'var(--bg, #FAF9F6)',
                    color: 'var(--ink, #1F1A12)',
                    fontSize: '14.5px',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#D45D43',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '14.5px',
                  padding: '12px 28px',
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px -4px rgba(212, 93, 67, 0.35)',
                }}
              >
                Send Message to Concierge
              </button>
            </form>
          )}
        </section>

        {/* Direct Email Contacts & Operational Status */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
            marginBottom: '48px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: '20px',
              border: '1px solid var(--border, #E8E5DD)',
              padding: '24px 20px',
            }}
          >
            <strong style={{ fontSize: '15px', color: 'var(--ink, #1F1A12)', display: 'block', marginBottom: '8px' }}>
              Direct Desks
            </strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
              <div>General: <a href="mailto:hello@sparkduo.com" style={{ color: '#D45D43', fontWeight: 600 }}>hello@sparkduo.com</a></div>
              <div>Safety: <a href="mailto:safety@sparkduo.com" style={{ color: '#D45D43', fontWeight: 600 }}>safety@sparkduo.com</a></div>
              <div>Privacy: <a href="mailto:privacy@sparkduo.com" style={{ color: '#D45D43', fontWeight: 600 }}>privacy@sparkduo.com</a></div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: '20px',
              border: '1px solid var(--border, #E8E5DD)',
              padding: '24px 20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ color: '#507255', fontSize: '16px' }}>●</span>
              <strong style={{ fontSize: '15px', color: 'var(--ink, #1F1A12)' }}>
                System Status: Operational
              </strong>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--muted, #544D40)', lineHeight: 1.5, margin: 0 }}>
              Sunday Match Engine: <strong>Online</strong> • Video Relay: <strong>Operational</strong> • Chat Latency: <strong>Normal (22ms)</strong>
            </p>
          </div>
        </div>

        {/* Footer Navigation */}
        <div style={{ textAlign: 'center' }}>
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
            ← Return to SparkDuo Home
          </button>
        </div>
      </div>
    </div>
  );
}

