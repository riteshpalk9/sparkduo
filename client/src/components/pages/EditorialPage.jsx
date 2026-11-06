import React, { useState, useEffect } from 'react';

/**
 * EditorialPage — "The Spark Journal: Volume 1"
 * An editorial publication exploring slow romance, intentional dating psychology,
 * and the art of human chemistry.
 */
export default function EditorialPage({ onNavigate, onOpenAuth }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [subscriberEmail, setSubscriberEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const categories = [
    { id: 'all', label: 'All Essays' },
    { id: 'psychology', label: 'Match Psychology' },
    { id: 'culture', label: 'Slow Romance' },
    { id: 'dates', label: 'Artisanal Dates' },
    { id: 'rituals', label: 'Sunday Rituals' },
  ];

  const articles = [
    {
      id: 'n2-science',
      category: 'psychology',
      readTime: '6 min read',
      date: 'November 2026',
      issue: 'Issue 01 // The Geometry of Choice',
      title: 'The Geometry of Two: Why Barry Schwartz Was Right About Love',
      subtitle: 'How infinite swipe catalogs engineered romantic paralysis, and why choosing between exactly two humans restores agency to dating.',
      author: 'Dr. Alistair Vance',
      authorRole: 'Behavioral Economist & Relationship Researcher',
      featured: true,
      excerpt:
        'When you browse two hundred profiles on a Tuesday night, you are not dating; you are catalog shopping. The psychological toll is devastating: every conversation feels provisional because the next swipe might reveal someone fractionally taller, funnier, or closer. In contrast, N=2 creates a sacred decision boundary. You stop wondering what is around the corner and start looking into the eyes in front of you.',
      quote: '“Love cannot take root in soil that is constantly being rototilled by the next swipe.”',
      takeaways: [
        'Decision fatigue drops by 84% when options are bounded to two intentional introductions.',
        'Conversations that start with bounded choice last 3.8x longer before fading.',
        'Buyer’s regret is virtually eliminated because both candidates receive genuine, unhurried consideration.',
      ],
    },
    {
      id: 'sunday-ritual',
      category: 'rituals',
      readTime: '4 min read',
      date: 'Autumn 2026',
      issue: 'Issue 02 // Rhythm & Rest',
      title: 'The Sunday Drop: Cultivating the Lost Art of Anticipation',
      subtitle: 'Why our weekly 10 AM drop replaces the anxious daily notification ping with a grounded weekend ritual.',
      author: 'Maya Lin',
      authorRole: 'Architect & SparkDuo Founding Member',
      featured: false,
      excerpt:
        'Modern apps demand our daily attention like frantic pocket slot machines. SparkDuo does the opposite: it stays silent all week. When Sunday morning arrives, you pour your pour-over coffee, sit in the sunlight, and open your two introductions. One week to speak, one date to plan, then the cycle rests.',
      quote: '“The best things in life arrive on Sundays, unhurried, with nothing to prove.”',
    },
    {
      id: 'artisanal-dates',
      category: 'dates',
      readTime: '5 min read',
      date: 'October 2026',
      issue: 'Issue 03 // Spatial Intimacy',
      title: 'Beyond the Cliché: Why We Replaced Drinks with Pottery & Matcha',
      subtitle: 'The sensory architecture of first dates: how shared activity breaks down social armor faster than alcohol ever could.',
      author: 'Julian Thorne',
      authorRole: 'Curator of Cultural Experiences',
      featured: false,
      excerpt:
        'Sitting across a high-top bar under blaring music shouting your life resume at a stranger is an interrogation, not romance. When hands are busy shaping clay or whisking ceremonial matcha, the gaze shifts from critical assessment to collaborative play. Nervous laughter becomes real warmth.',
      quote: '“When your hands are engaged, your defenses quietly fall away.”',
    },
    {
      id: 'digital-quietude',
      category: 'culture',
      readTime: '7 min read',
      date: 'September 2026',
      issue: 'Issue 04 // Mindful Romance',
      title: 'Digital Monogamy: Leaving the Dating Casino for Real Ground',
      subtitle: 'What happens to human conversation when ghosting is culturally obsolete and voice notes replace sterile texting.',
      author: 'Elena Rostova',
      authorRole: 'Linguist & Audio Storyteller',
      featured: false,
      excerpt:
        'Text messages are flat paper. A voice note holds breath, hesitation, timbre, and subtle humor. On SparkDuo, audio notes and planned video check-ins bridge the gap between digital safety and tactile human presence.',
      quote: '“A human voice in your ear does in ten seconds what three weeks of texting cannot accomplish.”',
    },
  ];

  const filteredArticles = selectedCategory === 'all'
    ? articles
    : articles.filter(a => a.category === selectedCategory);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (subscriberEmail.trim()) {
      setSubscribed(true);
      setTimeout(() => {
        setSubscriberEmail('');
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
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        {/* Editorial Header / Masthead */}
        <header
          style={{
            borderBottom: '2px solid var(--border, #E8E5DD)',
            paddingBottom: '32px',
            marginBottom: '48px',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#D45D43',
              marginBottom: '12px',
            }}
          >
            <span>SparkDuo Editorial</span>
            <span>●</span>
            <span>The Journal of Intentional Romance</span>
            <span>●</span>
            <span>Autumn / Winter 2026</span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontSize: 'clamp(2.5rem, 6vw, 4.2rem)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              lineHeight: 1.08,
              margin: '0 0 16px',
              color: 'var(--ink, #1F1A12)',
            }}
          >
            The Slow Romance Review
          </h1>

          <p
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontStyle: 'italic',
              fontSize: 'clamp(1.1rem, 2.2vw, 1.35rem)',
              color: 'var(--muted, #544D40)',
              maxWidth: '720px',
              margin: '0 auto 28px',
              lineHeight: 1.5,
            }}
          >
            Essays on love unhurried by algorithms, the mathematics of human chemistry, and the quiet dignity of choosing one person at a time.
          </p>

          {/* Navigation Pill Filters */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  backgroundColor: selectedCategory === cat.id ? '#1F5F4A' : 'var(--surface, #FFFFFF)',
                  color: selectedCategory === cat.id ? '#FAF9F6' : 'var(--muted, #544D40)',
                  border: selectedCategory === cat.id ? '1px solid #1F5F4A' : '1px solid var(--border, #E8E5DD)',
                  padding: '7px 18px',
                  borderRadius: '9999px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </header>

        {/* Featured Cover Essay */}
        {articles.find(a => a.featured) && (
          <article
            style={{
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: '28px',
              border: '1px solid var(--border, #E8E5DD)',
              padding: 'clamp(28px, 5vw, 56px)',
              boxShadow: '0 16px 40px -10px rgba(31, 26, 18, 0.06)',
              marginBottom: '56px',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '8px',
                backgroundColor: 'rgba(212, 93, 67, 0.1)',
                color: '#D45D43',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '16px',
              }}
            >
              Cover Story // Volume 1
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                fontSize: 'clamp(1.9rem, 4vw, 2.85rem)',
                fontWeight: 700,
                lineHeight: 1.18,
                letterSpacing: '-0.02em',
                margin: '0 0 16px',
                color: 'var(--ink, #1F1A12)',
              }}
            >
              {articles[0].title}
            </h2>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '13px',
                color: 'var(--muted, #544D40)',
                marginBottom: '24px',
                flexWrap: 'wrap',
              }}
            >
              <strong>By {articles[0].author}</strong>
              <span>•</span>
              <span>{articles[0].authorRole}</span>
              <span>•</span>
              <span>{articles[0].readTime}</span>
            </div>

            <p
              style={{
                fontSize: '17px',
                lineHeight: 1.75,
                color: 'var(--ink, #1F1A12)',
                marginBottom: '28px',
              }}
            >
              {articles[0].excerpt}
            </p>

            {/* Editorial Blockquote */}
            <blockquote
              style={{
                borderLeft: '4px solid #D45D43',
                paddingLeft: '24px',
                margin: '32px 0',
                fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                fontStyle: 'italic',
                fontSize: 'clamp(1.2rem, 2.5vw, 1.5rem)',
                lineHeight: 1.45,
                color: '#D45D43',
              }}
            >
              {articles[0].quote}
            </blockquote>

            {/* Key Findings Card */}
            <div
              style={{
                backgroundColor: 'var(--bg, #FAF9F6)',
                borderRadius: '18px',
                padding: '24px',
                border: '1px solid var(--border, #E8E5DD)',
                marginTop: '32px',
              }}
            >
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#1F5F4A',
                  marginBottom: '12px',
                }}
              >
                Key Takeaways from the SparkDuo Institute
              </div>
              <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14.5px', lineHeight: 1.6 }}>
                {articles[0].takeaways.map((item, idx) => (
                  <li key={idx} style={{ color: 'var(--ink, #1F1A12)' }}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        )}

        {/* Multi-Column Editorial Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '32px',
            marginBottom: '64px',
          }}
        >
          {filteredArticles.slice(1).map((article) => (
            <article
              key={article.id}
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                borderRadius: '24px',
                border: '1px solid var(--border, #E8E5DD)',
                padding: '32px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 8px 24px -4px rgba(31, 26, 18, 0.04)',
                transition: 'transform 180ms ease, box-shadow 180ms ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 16px 36px -6px rgba(31, 26, 18, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 8px 24px -4px rgba(31, 26, 18, 0.04)';
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: 'var(--muted, #544D40)',
                    marginBottom: '12px',
                    fontWeight: 600,
                  }}
                >
                  <span style={{ color: '#D45D43', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {article.category}
                  </span>
                  <span>{article.readTime}</span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
                    fontSize: '1.45rem',
                    fontWeight: 700,
                    lineHeight: 1.3,
                    margin: '0 0 10px',
                    color: 'var(--ink, #1F1A12)',
                  }}
                >
                  {article.title}
                </h3>

                <p
                  style={{
                    fontSize: '14.5px',
                    lineHeight: 1.65,
                    color: 'var(--muted, #544D40)',
                    margin: '0 0 20px',
                  }}
                >
                  {article.excerpt}
                </p>
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border, #E8E5DD)',
                  paddingTop: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                }}
              >
                <div>
                  <strong style={{ color: 'var(--ink, #1F1A12)' }}>{article.author}</strong>
                  <div style={{ fontSize: '11.5px', color: 'var(--muted, #544D40)' }}>{article.authorRole}</div>
                </div>
                <span style={{ color: '#1F5F4A', fontWeight: 700 }}>Read Essay →</span>
              </div>
            </article>
          ))}
        </div>

        {/* Sunday Journal Letter / Newsletter Subscription */}
        <section
          style={{
            backgroundColor: 'var(--surface, #FFFFFF)',
            borderRadius: '28px',
            border: '2px dashed var(--border, #E8E5DD)',
            padding: 'clamp(32px, 6vw, 48px)',
            textAlign: 'center',
            marginBottom: '48px',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: 'rgba(212, 93, 67, 0.1)',
              color: '#D45D43',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: '22px',
            }}
          >
            💌
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
              fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)',
              fontWeight: 700,
              margin: '0 0 10px',
            }}
          >
            Receive The Sunday Letter
          </h2>

          <p
            style={{
              fontSize: '15px',
              color: 'var(--muted, #544D40)',
              maxWidth: '560px',
              margin: '0 auto 24px',
              lineHeight: 1.6,
            }}
          >
            Every Sunday morning, we publish one thoughtful essay on romance, human chemistry, and living unhurried. No spam, no discounts, zero push notifications.
          </p>

          {subscribed ? (
            <div
              style={{
                display: 'inline-block',
                padding: '12px 28px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(31, 95, 74, 0.12)',
                color: '#1F5F4A',
                fontWeight: 700,
                fontSize: '15px',
              }}
            >
              ✓ Thank you for subscribing. Look for us this Sunday at 10 AM.
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                maxWidth: '480px',
                margin: '0 auto',
              }}
            >
              <input
                type="email"
                required
                placeholder="your.email@example.com"
                value={subscriberEmail}
                onChange={(e) => setSubscriberEmail(e.target.value)}
                style={{
                  flex: '1 1 240px',
                  padding: '13px 18px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border, #E8E5DD)',
                  backgroundColor: 'var(--bg, #FAF9F6)',
                  color: 'var(--ink, #1F1A12)',
                  fontSize: '14.5px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  backgroundColor: '#D45D43',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '14.5px',
                  padding: '13px 26px',
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px -4px rgba(212, 93, 67, 0.35)',
                }}
              >
                Join Sunday Letters
              </button>
            </form>
          )}
        </section>

        {/* Back to Application CTA */}
        <div style={{ textAlign: 'center' }}>
          <button
            onClick={() => onNavigate ? onNavigate('home') : (window.location.hash = 'home')}
            style={{
              backgroundColor: 'transparent',
              color: 'var(--muted, #544D40)',
              fontSize: '14px',
              fontWeight: 600,
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            ← Return to SparkDuo Home
          </button>
        </div>
      </div>
    </div>
  );
}

