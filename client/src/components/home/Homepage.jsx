import React, { useState, useId } from 'react';
import { 
  Sparkles, ArrowRight, ShieldCheck, Clock, Users, Heart, 
  Compass, Coffee, BookOpen, Music, CheckCircle2, XCircle, 
  Moon, Sun, Flame, AlertCircle, Calendar, MessageCircle
} from 'lucide-react';

export default function Homepage({ onOpenAuth, onDemoLogin, user, onGoToApp }) {
  const [choicesCount, setChoicesCount] = useState(2);
  const [previewSelectedId, setPreviewSelectedId] = useState(null);
  const [previewPlanUnlocked, setPreviewPlanUnlocked] = useState(false);
  const [theme, setTheme] = useState('light');
  const sliderId = useId();

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Calculations for the Paradox of Choice interactive simulator
  // Schwartz Law: Satisfaction inversely proportional to choices; N=1 lacks agency
  const satisfactionScore = choicesCount === 1 
    ? 46 
    : Math.max(14, Math.round(100 / (1 + (choicesCount - 2) * 0.055)));
  
  const decisionFatigue = choicesCount === 1 
    ? 4 
    : Math.min(98, Math.round(12 + Math.pow(choicesCount, 0.72) * 3.4));
  
  const regretIndex = choicesCount === 1 
    ? 82 
    : Math.min(94, Math.round(8 + Math.log(choicesCount) * 19));

  return (
    <div 
      className={theme === 'dark' ? 'dark-theme' : ''}
      style={{
        backgroundColor: 'var(--bg)',
        color: 'var(--ink)',
        fontFamily: 'var(--font-body)',
        minHeight: '100vh',
        overflowX: 'hidden',
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      {/* 1. MINIMAL EDITORIAL NAVBAR */}
      <nav
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: 'var(--bg)',
          borderBottom: '1px solid var(--border)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          transition: 'background-color 200ms ease, border-color 200ms ease',
        }}
      >
        <div
          style={{
            maxWidth: '1160px',
            margin: '0 auto',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Logo with official SparkDuo icon */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', cursor: 'pointer' }}>
            <img
              src="/logo/sparkduo_logo.png"
              alt="SparkDuo Logo"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                objectFit: 'contain',
              }}
            />
            <span
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: '1.4rem',
                letterSpacing: '-0.02em',
                color: 'var(--ink)',
              }}
            >
              SparkDuo
            </span>
          </div>

          {/* Desktop Nav Links */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '28px',
            }}
            className="hidden-on-mobile"
          >
            <a href="#problem" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              The Flawed System
            </a>
            <a href="#paradox" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              The Choice Paradox (N=1 vs N=2)
            </a>
            <a href="#weekly-cycle" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              1-Week Calm Rhythm
            </a>
            <a href="#manifesto" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              Our Manifesto
            </a>
          </div>

          {/* Right Action Group (NO DEMO BUTTON ON NAVIGATION BAR as requested) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
            >
              {theme === 'dark' ? <Sun size={17} color="#F7E24B" /> : <Moon size={17} />}
            </button>

            {user ? (
              <button
                onClick={onGoToApp}
                style={{
                  backgroundColor: 'var(--lemon)',
                  color: '#10261E',
                  border: 'none',
                  borderRadius: 'var(--r-pill)',
                  padding: '9px 20px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 10px rgba(247, 226, 75, 0.3)',
                }}
              >
                Go to Sparks <ArrowRight size={15} />
              </button>
            ) : (
              <button
                onClick={() => onOpenAuth(false)}
                style={{
                  backgroundColor: 'var(--lemon)',
                  color: '#10261E',
                  border: 'none',
                  borderRadius: 'var(--r-pill)',
                  padding: '9px 22px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(247, 226, 75, 0.3)',
                  transition: 'transform 120ms ease',
                }}
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* 2. HERO SECTION */}
      <section style={{ maxWidth: '1160px', margin: '0 auto', padding: '64px 24px 72px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', fontSize: '13px', fontWeight: 600, marginBottom: '24px' }}>
          <Sparkles size={14} /> The 1-Week Intentional Dating Platform ($N=2$)
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-headline)',
            fontWeight: 800,
            fontSize: 'clamp(2.5rem, 6vw, 4.25rem)',
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: 'var(--ink)',
            maxWidth: '920px',
            margin: '0 auto 24px',
          }}
        >
          Dating apps were built to keep you swiping. <br />
          <span style={{ position: 'relative', display: 'inline-block' }}>
            We were built to get you off your phone.
            <span 
              style={{
                position: 'absolute',
                bottom: '4px',
                left: 0,
                right: 0,
                height: '10px',
                backgroundColor: 'var(--lemon)',
                opacity: 0.5,
                zIndex: -1,
                borderRadius: '4px',
              }}
            />
          </span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1.05rem, 2vw, 1.25rem)',
            color: 'var(--muted)',
            lineHeight: 1.6,
            maxWidth: '700px',
            margin: '0 auto 36px',
          }}
        >
          Less cataloging, more chemistry. SparkDuo replaces infinite superficial swiping with exactly two curated profiles every 7 days. <strong>A calm 1-week cycle means no everyday distraction of checking your phone.</strong>
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '44px' }}>
          <button
            onClick={() => onOpenAuth(true)}
            style={{
              backgroundColor: 'var(--lemon)',
              color: '#10261E',
              border: 'none',
              borderRadius: 'var(--r-pill)',
              padding: '16px 34px',
              fontFamily: 'var(--font-body)',
              fontWeight: 600,
              fontSize: '17px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 8px 24px rgba(247, 226, 75, 0.4)',
              transition: 'transform 120ms ease',
            }}
          >
            Start with a fresh account <ArrowRight size={18} />
          </button>
          
          <button
            onClick={onDemoLogin}
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-pill)',
              padding: '16px 26px',
              fontFamily: 'var(--font-body)',
              fontWeight: 500,
              fontSize: '16px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 150ms ease',
            }}
          >
            Explore as John Doe (1-Click Demo)
          </button>
        </div>

        {/* 3 Trust Signals */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '28px',
            flexWrap: 'wrap',
            color: 'var(--muted)',
            fontSize: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} color="var(--partner)" /> Exactly 2 choices per week
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} color="var(--partner)" /> 1-Week unhurried cycle (no daily phone addiction)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={16} color="var(--partner)" /> 100% transparent trait mathematics
          </div>
        </div>

        {/* 3. INTERACTIVE HERO DUO PREVIEW CARD (1-Week Cycle) */}
        <div style={{ maxWidth: '780px', margin: '48px auto 0', textAlign: 'left' }}>
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '32px',
              padding: '24px',
              boxShadow: '0 12px 36px rgba(31, 26, 18, 0.07)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '24px', margin: 0, color: 'var(--ink)' }}>
                  Your Weekly Duo is here
                </h2>
                <p style={{ margin: '2px 0 0', color: 'var(--muted)', fontSize: '14px' }}>
                  Two thoughtful humans selected for this 7-day cycle. Compare traits, say hello.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="chip" style={{ backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', padding: '5px 12px', borderRadius: 'var(--r-pill)', fontSize: '13px', fontWeight: 600 }}>
                  ⏳ 6d 22h left in weekly drop
                </span>
              </div>
            </div>

            {/* The Duo Candidates Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {/* Candidate A: Maya */}
              <div 
                style={{
                  border: previewSelectedId === 'maya' ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  borderRadius: 'var(--r-card)',
                  padding: '18px',
                  backgroundColor: previewSelectedId === 'maya' ? 'var(--tint)' : 'var(--surface)',
                  transition: 'all 200ms ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div 
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--partner)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontFamily: 'var(--font-headline)',
                      fontSize: '16px',
                    }}
                  >
                    M
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 600, fontSize: '18px', margin: 0, color: 'var(--ink)' }}>
                      Maya Lin, 26
                    </h3>
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '13px' }}>
                      Architectural Designer & Ceramicist • Wicker Park
                    </p>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--partner)' }}>96%</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    ☕ Slow mornings
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    💬 Direct vulnerability
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    🌿 Creative autonomy
                  </span>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--ink)', margin: 0, lineHeight: 1.5, fontStyle: 'italic' }}>
                  "Drafting daylight spaces by trade, throwing stoneware cups by weekend. Looking for unhurried dinners and intentional conversation."
                </p>

                <button
                  onClick={() => {
                    setPreviewSelectedId('maya');
                    setPreviewPlanUnlocked(true);
                  }}
                  style={{
                    backgroundColor: previewSelectedId === 'maya' ? 'var(--partner)' : 'var(--lemon)',
                    color: previewSelectedId === 'maya' ? '#FFFFFF' : '#10261E',
                    border: 'none',
                    borderRadius: 'var(--r-pill)',
                    padding: '10px 16px',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    width: '100%',
                    marginTop: 'auto',
                    transition: 'all 150ms ease',
                  }}
                >
                  {previewSelectedId === 'maya' ? '✓ Selected in Duo' : 'Select Maya'}
                </button>
              </div>

              {/* Candidate B: Marcus */}
              <div 
                style={{
                  border: previewSelectedId === 'marcus' ? '2px solid var(--lemon)' : '1px solid var(--border)',
                  borderRadius: 'var(--r-card)',
                  padding: '18px',
                  backgroundColor: previewSelectedId === 'marcus' ? 'var(--tint)' : 'var(--surface)',
                  transition: 'all 200ms ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div 
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--partner)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontFamily: 'var(--font-headline)',
                      fontSize: '16px',
                    }}
                  >
                    M
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 600, fontSize: '18px', margin: 0, color: 'var(--ink)' }}>
                      Marcus Thorne, 29
                    </h3>
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '13px' }}>
                      Urban Ecologist & Specialty Roaster • Logan Square
                    </p>
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--partner)' }}>92%</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    🌲 Outdoor exploration
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    🎙️ Thoughtful voice notes
                  </span>
                  <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--tint)', color: 'var(--tag-text)' }}>
                    🎯 Serious intent
                  </span>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--ink)', margin: 0, lineHeight: 1.5, fontStyle: 'italic' }}>
                  "Studying urban prairie microclimates and dialing in Ethiopian pour-overs. Ready for a real partner, not an eternal digital pen-pal."
                </p>

                <button
                  onClick={() => {
                    setPreviewSelectedId('marcus');
                    setPreviewPlanUnlocked(true);
                  }}
                  style={{
                    backgroundColor: previewSelectedId === 'marcus' ? 'var(--partner)' : 'var(--lemon)',
                    color: previewSelectedId === 'marcus' ? '#FFFFFF' : '#10261E',
                    border: 'none',
                    borderRadius: 'var(--r-pill)',
                    padding: '10px 16px',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    width: '100%',
                    marginTop: 'auto',
                    transition: 'all 150ms ease',
                  }}
                >
                  {previewSelectedId === 'marcus' ? '✓ Selected in Duo' : 'Select Marcus'}
                </button>
              </div>
            </div>

            {/* Burgundy Plan Moment Indicator */}
            {previewPlanUnlocked && (
              <div 
                style={{
                  marginTop: '16px',
                  padding: '12px 18px',
                  backgroundColor: 'var(--burg-tint)',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  border: '1px solid rgba(122, 31, 54, 0.2)',
                }}
              >
                <div 
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--burg)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    flexShrink: 0,
                  }}
                >
                  ✓
                </div>
                <div style={{ flex: 1, fontSize: '14px', color: 'var(--burg-text)', fontWeight: 600 }}>
                  Weekly Connection Confirmed: 1-Week Unhurried Window Initiated.
                </div>
                <button
                  onClick={() => onOpenAuth(true)}
                  style={{
                    padding: '6px 14px',
                    backgroundColor: 'var(--burg)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 'var(--r-pill)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Try In Live App →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. THE CORE PROBLEM WITH TRADITIONAL DATING APPS */}
      <section id="problem" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 56px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>
              The Systematic Failure
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              Why dating apps feel exhausting, biased, and fundamentally broken.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              It’s not bad luck or “bad texters.” Traditional dating apps are engineered like casino slot machines. The deeper you swipe, the more isolated you become.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '24px' }}>
            {/* Problem 1: Gender Asymmetry & Female Inbox Deluge */}
            <div
              style={{
                backgroundColor: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-card)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={22} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: 0, color: 'var(--ink)' }}>
                The Female Deluge & The Male Ghost Town
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                <strong>For women:</strong> A relentless tsunami of low-effort matches, unsolicited messages, and decision fatigue. Women are treated like catalog inventory rather than humans.
              </p>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                <strong>For men:</strong> An algorithmic desert where sub-1% match rates push men to swipe right indiscriminately, flooding women's inboxes even further in a vicious feedback spiral.
              </p>
            </div>

            {/* Problem 2: The Retention Business Model Trap */}
            <div
              style={{
                backgroundColor: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-card)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: 'var(--tint)', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Flame size={22} color="var(--burg)" />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: 0, color: 'var(--ink)' }}>
                The "Designed to Keep You" Business Model
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Dating conglomerates are public corporations whose stock price depends on <strong>Daily Active Users (DAU)</strong> and recurring monthly subscriptions.
              </p>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                If you find a loving, long-term partner today, <strong>the app loses two paying customers</strong>. Their algorithm is mathematically incentivized to keep you perpetually single and hungry.
              </p>
            </div>

            {/* Problem 3: Commoditization & Ghosting Culture */}
            <div
              style={{
                backgroundColor: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-card)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: 'var(--tint)', color: 'var(--tag-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={22} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: 0, color: 'var(--ink)' }}>
                Infinite Choice Destroys Real Connection
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                When you have 200 matches sitting in your archive, no single person feels valuable. Conversations die within three messages because people hoard matches without ever intending to meet.
              </p>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Ghosting has become the default because the illusion of infinite replacement makes everyone feel disposable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE SCIENCE: THE PARADOX OF CHOICE INTERACTIVE SIMULATOR (Includes N=1) */}
      <section id="paradox" style={{ borderTop: '1px solid var(--border)', padding: '80px 24px', backgroundColor: 'var(--bg)' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 48px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
              Cognitive Behavioral Science
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              The Paradox of Choice: Why N=2 is the Golden Ratio.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              In seminal psychological research by Barry Schwartz (<em>The Paradox of Choice</em>), subjects with zero choice ($N=1$) felt no personal agency, while subjects with 50+ options experienced paralysis and buyer's remorse.
            </p>
          </div>

          {/* Interactive Calculator Container */}
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '32px',
              padding: '36px',
              boxShadow: '0 8px 30px rgba(31, 26, 18, 0.05)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <label 
                  htmlFor={sliderId}
                  style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', color: 'var(--ink)', display: 'block' }}
                >
                  Adjust Active Candidate Choices (N):
                </label>
                <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '14px' }}>
                  Slide from N=1 (Zero Choice) to N=2 (SparkDuo) up to N=100 (Tinder/Bumble)
                </p>
              </div>
              <div 
                style={{
                  padding: '8px 20px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: choicesCount === 2 ? 'var(--lemon)' : choicesCount === 1 ? 'var(--tint)' : 'var(--tint)',
                  color: choicesCount === 2 ? '#10261E' : 'var(--ink)',
                  fontWeight: 800,
                  fontSize: '20px',
                  fontFamily: 'var(--font-headline)',
                }}
              >
                {choicesCount === 1 
                  ? 'N = 1 (No Choice / Direct Assignment)' 
                  : choicesCount === 2 
                    ? 'N = 2 (The SparkDuo Sweet Spot)' 
                    : `N = ${choicesCount} Choices (Choice Overload)`}
              </div>
            </div>

            {/* Range Slider starting from N=1 */}
            <input 
              id={sliderId}
              type="range"
              min="1"
              max="100"
              step="1"
              value={choicesCount}
              onChange={(e) => setChoicesCount(Number(e.target.value))}
              style={{
                width: '100%',
                height: '8px',
                borderRadius: '8px',
                accentColor: choicesCount === 2 ? 'var(--partner)' : choicesCount === 1 ? 'var(--muted)' : 'var(--burg)',
                cursor: 'pointer',
                marginBottom: '36px',
              }}
            />

            {/* Metric Gauges */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '28px' }}>
              {/* Satisfaction Score */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  Perceived Satisfaction & Buy-In
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: satisfactionScore > 65 ? 'var(--partner)' : choicesCount === 1 ? 'var(--muted)' : 'var(--burg)' }}>
                  {satisfactionScore}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${satisfactionScore}%`, height: '100%', backgroundColor: satisfactionScore > 65 ? 'var(--partner)' : choicesCount === 1 ? 'var(--muted)' : 'var(--burg)', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 1 ? 'Low buy-in; feels forced by algorithm' : choicesCount === 2 ? 'Optimal presence & gratitude' : 'Critical nitpicking & buyer’s remorse'}
                </p>
              </div>

              {/* Decision Paralysis */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  Decision Fatigue & Mental Load
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: decisionFatigue < 30 ? 'var(--partner)' : 'var(--burg)' }}>
                  {decisionFatigue}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${decisionFatigue}%`, height: '100%', backgroundColor: decisionFatigue < 30 ? 'var(--partner)' : 'var(--burg)', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 1 ? 'Zero decision made' : choicesCount === 2 ? 'Relaxed evaluation of 2 people' : 'Severe burnout from endless cards'}
                </p>
              </div>

              {/* Resentment / Regret */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  {choicesCount === 1 ? 'Lack of Agency & Resentment' : 'Regret & "Grass is Greener" FOMO'}
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: regretIndex < 25 ? 'var(--partner)' : 'var(--burg)' }}>
                  {regretIndex}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${regretIndex}%`, height: '100%', backgroundColor: regretIndex < 25 ? 'var(--partner)' : 'var(--burg)', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 1 ? 'Zero comparison creates resistance' : choicesCount === 2 ? 'Committed investment in chosen match' : 'Constantly wondering if someone better is 1 swipe away'}
                </p>
              </div>
            </div>

            {/* Scientific Explanation Box based on N */}
            <div 
              style={{
                backgroundColor: choicesCount === 2 ? 'var(--lemon-tint)' : 'var(--tint)',
                borderRadius: '16px',
                padding: '18px 22px',
                color: choicesCount === 2 ? 'var(--chip-text)' : 'var(--tag-text)',
                fontSize: '14px',
                lineHeight: 1.6,
              }}
            >
              {choicesCount === 1 ? (
                <span>
                  <strong>N = 1 (Zero Choice / Forced Assignment):</strong> When an app gives you exactly 1 person, you have no choice at all. It feels like an algorithm dictating your love life with zero personal agency. Cognitive research proves humans need at least two distinct paths to feel conviction and personal responsibility for their romantic choices.
                </span>
              ) : choicesCount === 2 ? (
                <span>
                  <strong>N = 2 (The Intentional Sweet Spot):</strong> When presented with exactly two thoughtful options, cognitive discernment reaches its peak. You don't ask "is this person 100% flawless?", you ask "which of these two distinct souls resonates with my values?". This unlocks deep presence, mutual respect, and genuine chemistry.
                </span>
              ) : (
                <span>
                  <strong>N = {choicesCount} (Choice Overload):</strong> At {choicesCount} choices, the human mind enters "catalog sorting mode." You unconsciously seek reasons to disqualify people (an unphotogenic angle, a trivial hobby) and feel chronic FOMO, convinced an ideal partner is just one more swipe away.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. THE 1-WEEK CALM RHYTHM (Point 5: No everyday phone distraction) */}
      <section id="weekly-cycle" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 56px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
              Unhurried 7-Day Cadence
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: 'clamp(2rem, 4vw, 2.85rem)',
                lineHeight: 1.15,
                margin: '10px 0 16px',
                color: 'var(--ink)',
              }}
            >
              Next drop in 1 week: No everyday distraction of checking your phone.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              Dating apps thrive on intermittent dopamine spikes — nudging you to check notifications 20 times a day. SparkDuo replaces notification anxiety with a calm, weekly rhythm.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
            {/* Reason 1 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Calendar size={18} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                One Calm Drop Every 7 Days
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                You get your curated 2-choice Duo once a week. You don't have to check the app every morning or night wondering if you missed a match.
              </p>
            </div>

            {/* Reason 2 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Clock size={18} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Space for Thoughtful Replies
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                With a full 7-day window, you have space to listen to audio voice notes and reply when you are relaxed, not rushed on a 2-minute subway ride.
              </p>
            </div>

            {/* Reason 3 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--burg)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                <Coffee size={18} />
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Natural Progression to In-Person
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                7 days aligns perfectly with real life: talk early in the week, lock in date consensus by Thursday, and meet for artisanal pour-over or matcha on the weekend.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. COMPARISON MATRIX — TRADITIONAL APPS VS SPARKDUO */}
      <section style={{ borderTop: '1px solid var(--border)', padding: '80px 24px', backgroundColor: 'var(--bg)' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '44px' }}>
            <h2 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: 'clamp(1.85rem, 3.5vw, 2.5rem)', color: 'var(--ink)', margin: '0 0 12px' }}>
              The Choice Architecture Comparison
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: '16px' }}>
              Why intentional constraints produce authentic human connections.
            </p>
          </div>

          <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '24px', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', padding: '16px 20px', backgroundColor: 'var(--tint)', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: '14px', color: 'var(--tag-text)' }}>
              <div>Dimension</div>
              <div>Traditional Dating Apps</div>
              <div style={{ color: 'var(--partner)' }}>SparkDuo ($N=2$)</div>
            </div>

            {[
              {
                feature: 'Profile Volume',
                old: 'Infinite (200 - 1,000 swipes/day)',
                spark: 'Exactly 2 curated profiles per 7 days',
              },
              {
                feature: 'Cycle Cadence',
                old: 'Hourly notifications & compulsive checks',
                spark: '1-Week rhythm: zero everyday phone distraction',
              },
              {
                feature: 'Business Model',
                old: 'Keep you single to maximize DAU & subs',
                spark: 'Get you into real-world dates and off the app',
              },
              {
                feature: 'Female Experience',
                old: 'Inundated with 99+ low-effort messages',
                spark: 'Protected attention; high-intent mutual interest',
              },
              {
                feature: 'Male Experience',
                old: 'Sub-1% match rate; pay-to-win boost traps',
                spark: 'Equal visibility, meaningful match velocity',
              },
              {
                feature: 'Matching Algorithm',
                old: 'Black-box engagement & addiction loops',
                spark: '100% transparent 5-dimension compatibility math',
              },
              {
                feature: 'Date Conversion',
                old: 'Endless texting pen-pals; <5% meet in person',
                spark: 'Collaborative date activity consensus ("It’s a plan")',
              },
            ].map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr',
                  padding: '16px 20px',
                  borderBottom: idx === 6 ? 'none' : '1px solid var(--border)',
                  fontSize: '14px',
                  alignItems: 'center',
                  backgroundColor: idx % 2 === 0 ? 'var(--surface)' : 'var(--bg)',
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{row.feature}</div>
                <div style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={15} color="var(--burg)" style={{ flexShrink: 0 }} /> {row.old}
                </div>
                <div style={{ color: 'var(--ink)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={15} color="var(--partner)" style={{ flexShrink: 0 }} /> {row.spark}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. OUR ANTI-ALGORITHM MANIFESTO */}
      <section id="manifesto" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--partner)' }}>
            Our Manifesto
          </span>
          <h2
            style={{
              fontFamily: 'var(--font-headline)',
              fontWeight: 800,
              fontSize: 'clamp(2rem, 4vw, 2.75rem)',
              lineHeight: 1.15,
              margin: '14px 0 24px',
              color: 'var(--ink)',
            }}
          >
            Dating should feel like meeting someone across a quiet table, not browsing a clearance rack.
          </h2>

          <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '18px', color: 'var(--muted)', fontSize: '17px', lineHeight: 1.7 }}>
            <p>
              We believe romance cannot survive in a casino. When human beings are reduced to cards to be flipped through in under 800 milliseconds, intimacy is replaced by dopamine withdrawal.
            </p>
            <p>
              We refuse to build an app that penalizes you for being thoughtful. We refuse to sell you $29.99 boosts to unlock attention an algorithm suppressed. We refuse to let your matches linger as dead notifications.
            </p>
            <p>
              SparkDuo is built on a quiet radical premise: <strong>Two people, given enough space, time, and mutual intent, can discover whether they belong together.</strong> Everything else is noise.
            </p>
          </div>

          <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center' }}>
            <button
              onClick={() => onOpenAuth(true)}
              style={{
                backgroundColor: 'var(--lemon)',
                color: '#10261E',
                border: 'none',
                borderRadius: 'var(--r-pill)',
                padding: '16px 36px',
                fontWeight: 600,
                fontSize: '17px',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(247, 226, 75, 0.4)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              Join the Intentional Dating Movement <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* 9. MINIMAL EDITORIAL FOOTER */}
      <footer style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--bg)', padding: '48px 24px 36px' }}>
        <div style={{ maxWidth: '1160px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/logo/sparkduo_logo.png"
              alt="SparkDuo"
              style={{ width: '24px', height: '24px', borderRadius: '6px', objectFit: 'contain' }}
            />
            <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '1.15rem', color: 'var(--ink)' }}>
              SparkDuo
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '13px', marginLeft: '12px' }}>
              Fewer, better choices. 1-week intentional rhythm.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--muted)' }}>
            <span>© 2026 SparkDuo Inc.</span>
            <span>•</span>
            <span>Privacy Pledge</span>
            <span>•</span>
            <span>Zero Everyday Distraction</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
