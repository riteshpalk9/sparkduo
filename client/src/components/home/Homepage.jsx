import React, { useState, useId } from 'react';
import { 
  Sparkles, ArrowRight, ShieldCheck, Clock, Users, Heart, 
  Compass, Coffee, BookOpen, Music, CheckCircle2, XCircle, 
  Sliders, Moon, Sun, Lock, Flame, AlertCircle, ChevronRight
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
  // Schwartz Law: Satisfaction inversely proportional to choices
  const satisfactionScore = Math.max(14, Math.round(100 / (1 + (choicesCount - 2) * 0.055)));
  const decisionFatigue = Math.min(98, Math.round(12 + Math.pow(choicesCount, 0.72) * 3.4));
  const regretIndex = Math.min(94, Math.round(8 + Math.log(choicesCount) * 19));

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
          {/* Logo with dual avatar brand mark (Lemon 'A' + Forest 'R') */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div 
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--lemon)',
                  color: '#10261E',
                  fontWeight: 800,
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-headline)',
                }}
              >
                A
              </div>
              <div 
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--partner)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: '-8px',
                  border: '2px solid var(--bg)',
                  fontFamily: 'var(--font-headline)',
                }}
              >
                R
              </div>
            </div>
            <span
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: '1.35rem',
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
              gap: '24px',
            }}
            className="hidden-on-mobile"
          >
            <a href="#problem" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              The Flawed System
            </a>
            <a href="#paradox" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              The Choice Paradox
            </a>
            <a href="#how-it-works" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              How It Works
            </a>
            <a href="#manifesto" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', fontWeight: 500, transition: 'color 150ms' }}>
              Our Manifesto
            </a>
          </div>

          {/* Right Action Group */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                  padding: '9px 18px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px rgba(247, 226, 75, 0.3)',
                }}
              >
                Go to Sparks <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <button
                  onClick={onDemoLogin}
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--ink)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-pill)',
                    padding: '8px 16px',
                    fontWeight: 500,
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 150ms ease',
                  }}
                  className="hidden-on-mobile"
                >
                  Demo (John Doe)
                </button>
                <button
                  onClick={() => onOpenAuth(false)}
                  style={{
                    backgroundColor: 'var(--lemon)',
                    color: '#10261E',
                    border: 'none',
                    borderRadius: 'var(--r-pill)',
                    padding: '9px 20px',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    boxShadow: '0 2px 10px rgba(247, 226, 75, 0.3)',
                    transition: 'transform 120ms ease',
                  }}
                >
                  Log In
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* 2. HERO SECTION — TINDER-LEVEL MINIMALIST CONFIDENCE */}
      <section style={{ maxWidth: '1160px', margin: '0 auto', padding: '64px 24px 72px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: 'var(--r-pill)', backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', fontSize: '13px', fontWeight: 600, marginBottom: '24px' }}>
          <Sparkles size={14} /> The Intentional 2-Choice Dating Platform ($N=2$)
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-headline)',
            fontWeight: 800,
            fontSize: 'clamp(2.5rem, 6vw, 4.25rem)',
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: 'var(--ink)',
            maxWidth: '900px',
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
            maxWidth: '680px',
            margin: '0 auto 36px',
          }}
        >
          Less cataloging, more chemistry. SparkDuo replaces infinite superficial swiping with exactly two curated profiles every 48 hours. No ghosting, no pay-to-win boosts, no slot-machine loops.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '44px' }}>
          <button
            onClick={() => onOpenAuth(true)}
            style={{
              backgroundColor: 'var(--lemon)',
              color: '#10261E',
              border: 'none',
              borderRadius: 'var(--r-pill)',
              padding: '16px 32px',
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
            <CheckCircle2 size={16} color="var(--partner)" /> Exactly 2 choices per 48h
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={16} color="var(--partner)" /> 48-Hour decay timer (zero ghosting)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={16} color="var(--partner)" /> 100% transparent trait mathematics
          </div>
        </div>

        {/* 3. INTERACTIVE HERO DUO PREVIEW CARD (from brand_preview.html) */}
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
                  Your Duo is here
                </h2>
                <p style={{ margin: '2px 0 0', color: 'var(--muted)', fontSize: '14px' }}>
                  Two thoughtful humans selected for this cycle. Compare traits, say hello.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="chip" style={{ backgroundColor: 'var(--lemon-tint)', color: 'var(--chip-text)', padding: '5px 12px', borderRadius: 'var(--r-pill)', fontSize: '13px', fontWeight: 600 }}>
                  ⏳ 47h 58m left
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

            {/* Burgundy Plan Moment Indicator (Brand Rule: burgundy only for the plan moment) */}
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
                  animation: 'pop 400ms var(--spring) both',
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
                  Mutual Connection Confirmed: 48-Hour Unhurried Window Initiated.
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
                <Flame size={22} color="#D45D43" />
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
                Ghosting has become the default because infinite replacement illusion makes everyone feel disposable.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE SCIENCE: THE PARADOX OF CHOICE INTERACTIVE SIMULATOR */}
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
              The Paradox of Choice: Satisfaction is inversely proportional to your options.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              In seminal psychological research by Barry Schwartz (<em>The Paradox of Choice</em>), subjects presented with 24 options experienced heightened regret, hyper-criticism, and paralysis compared to those choosing between 2 options.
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
                  Drag slider to see how cognitive burnout shifts from SparkDuo ($N=2$) to Tinder ($N=100$)
                </p>
              </div>
              <div 
                style={{
                  padding: '8px 20px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: choicesCount === 2 ? 'var(--lemon)' : 'var(--tint)',
                  color: choicesCount === 2 ? '#10261E' : 'var(--ink)',
                  fontWeight: 800,
                  fontSize: '22px',
                  fontFamily: 'var(--font-headline)',
                }}
              >
                {choicesCount === 2 ? 'N = 2 (SparkDuo)' : `N = ${choicesCount} Choices (Tinder/Bumble)`}
              </div>
            </div>

            {/* Range Slider */}
            <input 
              id={sliderId}
              type="range"
              min="2"
              max="100"
              step="1"
              value={choicesCount}
              onChange={(e) => setChoicesCount(Number(e.target.value))}
              style={{
                width: '100%',
                height: '8px',
                borderRadius: '8px',
                accentColor: choicesCount === 2 ? 'var(--partner)' : '#D45D43',
                cursor: 'pointer',
                marginBottom: '36px',
              }}
            />

            {/* Metric Gauges */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '28px' }}>
              {/* Satisfaction Score */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  Relationship Chemistry & Satisfaction
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: satisfactionScore > 65 ? 'var(--partner)' : '#D45D43' }}>
                  {satisfactionScore}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${satisfactionScore}%`, height: '100%', backgroundColor: satisfactionScore > 65 ? 'var(--partner)' : '#D45D43', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 2 ? 'Optimal presence & gratitude' : 'Critical nitpicking & buyer’s remorse'}
                </p>
              </div>

              {/* Decision Paralysis */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  Decision Paralysis & Cognitive Exhaustion
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: decisionFatigue < 30 ? 'var(--partner)' : '#D45D43' }}>
                  {decisionFatigue}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${decisionFatigue}%`, height: '100%', backgroundColor: decisionFatigue < 30 ? 'var(--partner)' : '#D45D43', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 2 ? 'Zero fatigue; relaxed evaluation' : 'Severe mental burnout from infinite cards'}
                </p>
              </div>

              {/* Grass is Greener FOMO */}
              <div style={{ padding: '20px', borderRadius: 'var(--r-card)', backgroundColor: 'var(--bg)', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--muted)' }}>
                  "Grass is Greener" Regret Syndrome
                </p>
                <div style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-headline)', color: regretIndex < 25 ? 'var(--partner)' : '#D45D43' }}>
                  {regretIndex}%
                </div>
                <div style={{ width: '100%', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border)', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ width: `${regretIndex}%`, height: '100%', backgroundColor: regretIndex < 25 ? 'var(--partner)' : '#D45D43', transition: 'width 200ms ease' }} />
                </div>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                  {choicesCount === 2 ? 'Committed focus on who is in front of you' : 'Always wondering if a 5% better match is 1 swipe away'}
                </p>
              </div>
            </div>

            {/* Scientific Explanation Box */}
            <div 
              style={{
                backgroundColor: choicesCount === 2 ? 'var(--lemon-tint)' : 'var(--tint)',
                borderRadius: '16px',
                padding: '16px 20px',
                color: choicesCount === 2 ? 'var(--chip-text)' : 'var(--tag-text)',
                fontSize: '14px',
                lineHeight: 1.6,
              }}
            >
              {choicesCount === 2 ? (
                <span>
                  <strong>The $N=2$ Sweet Spot:</strong> When given exactly two options, human cognition operates at peak discernment. You don't ask "is this person flawless?", you ask "which of these two distinct souls resonates with my values?". This eliminates anxiety and fosters genuine mutual investment.
                </span>
              ) : (
                <span>
                  <strong>Choice Overload in Action:</strong> At {choicesCount} choices, the brain shifts from human connection into "commodity sorting mode." You unconsciously scan for reasons to disqualify people (an awkward photo angle, a trivial typo) and dread missing out on thousands of unseen profiles.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. HOW SPARKDUO WORKS — THE INTENTIONAL ARCHITECTURE */}
      <section id="how-it-works" style={{ borderTop: '1px solid var(--border)', backgroundColor: 'var(--surface)', padding: '80px 24px' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 56px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>
              The SparkDuo Architecture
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
              Fewer choices. Real chemistry. Actual dates.
            </h2>
            <p style={{ fontSize: '17px', color: 'var(--muted)', lineHeight: 1.6 }}>
              Four foundational pillars designed to take you from a digital introduction to sitting across a café table within 48 hours.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
            {/* Pillar 1 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                1
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                The 48-Hour Smart Duo ($N=2$)
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Every 48 hours, our psychological engine pairs you with exactly two contrasting, deeply compatible candidates. No endless catalog, no infinite queue.
              </p>
            </div>

            {/* Pillar 2 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                2
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Decaying 48h Timer (Zero Ghosting)
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Matches don't linger for weeks as stale trophies. You have a relaxed 48-hour window to converse, share audio notes, and propose an in-person date before the spark expires.
              </p>
            </div>

            {/* Pillar 3 */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                3
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                Transparent Trait Mathematics
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                No mysterious black-box AI. Daters inspect the exact 5-dimension psychological trait breakdown: Core Anchor, Conflict Resolution, Weekend Rhythm, and Intent Tier.
              </p>
            </div>

            {/* Pillar 4: The Burgundy Moment */}
            <div style={{ padding: '28px', backgroundColor: 'var(--bg)', borderRadius: 'var(--r-card)', border: '1px solid var(--border)' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--burg)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '16px' }}>
                4
              </div>
              <h3 style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '20px', margin: '0 0 10px', color: 'var(--ink)' }}>
                "It's a Plan" Date Consensus
              </h3>
              <p style={{ fontSize: '15px', color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
                Instead of awkward "so what do you want to do?", both daters rank 3 low-pressure activities. When consensus aligns, our signature Burgundy badge unlocks: <em>"It's a plan."</em>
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
                spark: 'Exactly 2 curated profiles per 48h',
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
                feature: 'Ghosting Prevention',
                old: 'Matches sit indefinitely as archived trophies',
                spark: '48h decaying timer (+24h grace extension)',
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
                  <XCircle size={15} color="#D45D43" style={{ flexShrink: 0 }} /> {row.old}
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
              We refuse to build an app that penalizes you for being thoughtful. We refuse to sell you $29.99 boosts to unlock the attention an algorithm suppressed. We refuse to let your matches linger as dead notifications.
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
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', backgroundColor: 'var(--lemon)', color: '#10261E', fontWeight: 800, fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                A
              </div>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', backgroundColor: 'var(--partner)', color: '#FFFFFF', fontWeight: 800, fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '-6px' }}>
                R
              </div>
            </div>
            <span style={{ fontFamily: 'var(--font-headline)', fontWeight: 800, fontSize: '1.1rem', color: 'var(--ink)' }}>
              SparkDuo
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '13px', marginLeft: '12px' }}>
              Fewer, better choices. Less cataloging, more chemistry.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--muted)' }}>
            <span>© 2026 SparkDuo Inc.</span>
            <span>•</span>
            <span>Privacy Pledge</span>
            <span>•</span>
            <span>Zero Ghosting Guarantee</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
