import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Layers, MessageSquare, User, ShieldCheck, LogIn, LogOut, Sun, Moon } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  mode,
  onToggleMode,
  unreadMatchesCount = 0,
  user,
  onOpenAuth,
  onLogout,
  theme = 'light',
  onToggleTheme,
}) {
  const [isVisible, setIsVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(64);
  const headerRef = useRef(null);
  const lastScrollY = useRef(0);

  // Dynamically measure header height for pixel-perfect content spacing
  useEffect(() => {
    const updateHeight = () => {
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.offsetHeight);
      }
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // Track scroll direction with threshold sensitivity
  useEffect(() => {
    lastScrollY.current = window.pageYOffset || document.documentElement.scrollTop || 0;

    const handleScroll = () => {
      const currentScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || window.scrollY || 0);

      setIsScrolled(currentScrollY > 15);

      // Always show when near the very top of the page
      if (currentScrollY <= 40) {
        setIsVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      const diff = currentScrollY - lastScrollY.current;

      // Ignore micro jitters (less than 6px difference)
      if (Math.abs(diff) < 6) {
        return;
      }

      if (diff > 0) {
        // Scrolling DOWN -> slide up / hide
        setIsVisible(false);
      } else {
        // Scrolling UP -> slide down / show
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);

  // Ensure navbar is immediately visible when switching tabs
  useEffect(() => {
    setIsVisible(true);
  }, [activeTab]);

  return (
    <>
      {/* Top Main Navigation Header (Fixed auto-hiding with slide animation) */}
      <header
        ref={headerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          width: '100%',
          zIndex: 200,
          backgroundColor: theme === 'dark' ? 'rgba(24, 21, 16, 0.94)' : 'rgba(250, 249, 246, 0.94)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--border)',
          padding: '12px 20px',
          transform: isVisible ? 'translateY(0)' : 'translateY(-100%)',
          transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
          boxShadow: isScrolled ? '0 4px 20px rgba(0, 0, 0, 0.08)' : 'none',
          willChange: 'transform',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          {/* Brand Logo - Clicking takes to Home Page */}
          <div
            onClick={() => {
              if (setActiveTab) {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            title="SparkDuo Home"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <img
              src="/logo/sparkduo_logo.png"
              alt="SparkDuo Logo"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                objectFit: 'contain',
                boxShadow: '0 2px 8px rgba(31, 26, 18, 0.08)',
              }}
            />
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-headline)',
                  fontSize: '1.4rem',
                  fontWeight: 800,
                  color: 'var(--ink)',
                  letterSpacing: '-0.02em',
                  lineHeight: 1,
                  display: 'block',
                }}
              >
                SparkDuo
              </span>
              <div
                style={{
                  fontSize: '0.65rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  fontWeight: 600,
                  lineHeight: 1,
                  marginTop: '3px',
                }}
              >
                1-Week Intentional Dating
              </div>
            </div>
          </div>

          {/* Desktop Navigation: Logged In App Tabs vs Logged Out Editorial Links */}
          {user ? (
            <nav
              className="hide-on-mobile"
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'var(--tint)',
                padding: '4px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid var(--border)',
                gap: '4px',
              }}
            >
              <button
                onClick={() => setActiveTab('duo')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.15s ease',
                  backgroundColor: activeTab === 'duo' ? 'var(--lemon)' : 'transparent',
                  color: activeTab === 'duo' ? '#10261E' : 'var(--muted)',
                  boxShadow: activeTab === 'duo' ? '0 2px 8px rgba(247, 226, 75, 0.3)' : 'none',
                }}
              >
                <Sparkles size={16} />
                <span>Smart Duo (N=2)</span>
              </button>

              {/* Swipe Deck */}
              <button
                onClick={() => setActiveTab('deck')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.15s ease',
                  backgroundColor: activeTab === 'deck' ? 'var(--lemon)' : 'transparent',
                  color: activeTab === 'deck' ? '#10261E' : 'var(--muted)',
                  boxShadow: activeTab === 'deck' ? '0 2px 8px rgba(247, 226, 75, 0.3)' : 'none',
                  opacity: mode === 'duo_only' ? 0.6 : 1,
                }}
                title={mode === 'duo_only' ? 'Hidden in Duo-Only focus mode' : 'Classic Calibration Deck'}
              >
                <Layers size={16} />
                <span>Swipe Deck</span>
                {mode === 'duo_only' && (
                  <span style={{ fontSize: '0.65rem', backgroundColor: 'var(--border)', padding: '2px 6px', borderRadius: '4px' }}>
                    Paused
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('matches')}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.15s ease',
                  backgroundColor: (activeTab === 'matches' || activeTab === 'chat') ? 'var(--lemon)' : 'transparent',
                  color: (activeTab === 'matches' || activeTab === 'chat') ? '#10261E' : 'var(--muted)',
                  boxShadow: (activeTab === 'matches' || activeTab === 'chat') ? '0 2px 8px rgba(247, 226, 75, 0.3)' : 'none',
                }}
              >
                <MessageSquare size={16} />
                <span>Chat & Sparks</span>
                {unreadMatchesCount > 0 && (
                  <span
                    style={{
                      backgroundColor: 'var(--partner)',
                      color: '#FFFFFF',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {unreadMatchesCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--r-pill)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.15s ease',
                  backgroundColor: activeTab === 'profile' ? 'var(--lemon)' : 'transparent',
                  color: activeTab === 'profile' ? '#10261E' : 'var(--muted)',
                  boxShadow: activeTab === 'profile' ? '0 2px 8px rgba(247, 226, 75, 0.3)' : 'none',
                }}
              >
                <User size={16} />
                <span>Profile</span>
              </button>
            </nav>
          ) : (
            <div
              className="hide-on-mobile"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '24px',
              }}
            >
              <a href="#problem" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 150ms' }}>
                The Flawed System
              </a>
              <a href="#paradox" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 150ms' }}>
                The Choice Paradox
              </a>
              <a href="#weekly-cycle" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 150ms' }}>
                1-Week Calm Rhythm
              </a>
              <a href="#manifesto" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, transition: 'color 150ms' }}>
                Our Manifesto
              </a>
            </div>
          )}

          {/* Right Action Controls: Logged In vs Logged Out */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {/* Mode Switcher Pill */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--surface)',
                  padding: '5px 12px',
                  borderRadius: 'var(--r-pill)',
                  border: '1px solid var(--border)',
                  boxShadow: '0 2px 6px rgba(31, 26, 18, 0.03)',
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 600 }}>
                  {mode === 'duo_only' ? '🎯 Duo Focus' : '⚖️ Hybrid'}
                </span>
                <button
                  onClick={onToggleMode}
                  style={{
                    padding: '3px 9px',
                    borderRadius: 'var(--r-pill)',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: mode === 'duo_only' ? 'var(--tint)' : 'var(--lemon)',
                    color: '#10261E',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {mode === 'duo_only' ? 'Hybrid' : 'Focus'}
                </button>
              </div>

              {/* Theme Changer on Logged In Header */}
              <button
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  flexShrink: 0,
                  boxShadow: '0 1px 4px rgba(31, 26, 18, 0.04)',
                }}
              >
                {theme === 'dark' ? <Sun size={17} color="#F7E24B" /> : <Moon size={17} />}
              </button>

              {/* User Profile Pill */}
              <button
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--surface)',
                  padding: '4px 12px',
                  borderRadius: 'var(--r-pill)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--ink)',
                  boxShadow: '0 2px 6px rgba(31, 26, 18, 0.03)',
                }}
              >
                <img
                  src={user.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'}
                  alt={user.name}
                  style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span className="hide-on-mobile">{user.name?.split(' ')[0]}</span>
              </button>

              {/* Logout Button */}
              <button
                onClick={onLogout}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--muted)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Log out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
              {/* Theme Changer on Logged Out Header */}
              <button
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                  flexShrink: 0,
                  boxShadow: '0 1px 4px rgba(31, 26, 18, 0.04)',
                }}
              >
                {theme === 'dark' ? <Sun size={17} color="#F7E24B" /> : <Moon size={17} />}
              </button>

              {/* Sign In Button */}
              <button
                onClick={() => onOpenAuth && onOpenAuth(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--lemon)',
                  color: '#10261E',
                  border: 'none',
                  padding: '8px 18px',
                  borderRadius: 'var(--r-pill)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(247, 226, 75, 0.3)',
                  transition: 'transform 120ms ease',
                }}
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Dynamic Spacer so page content starts cleanly below the fixed header */}
      <div style={{ height: `${headerHeight}px`, flexShrink: 0 }} aria-hidden="true" />

      {/* Floating Bottom Navigation Bar for Mobile Screens (<= 768px) - Only when logged in */}
      {user && (
        <nav className="mobile-bottom-bar show-on-mobile" style={{ backgroundColor: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
          <button
            onClick={() => setActiveTab('duo')}
            className={`mobile-nav-item ${activeTab === 'duo' ? 'active' : ''}`}
          >
            <div className="nav-icon-wrapper">
              <Sparkles size={18} />
            </div>
            <span>Smart Duo</span>
          </button>

          <button
            onClick={() => setActiveTab('deck')}
            className={`mobile-nav-item ${activeTab === 'deck' ? 'active' : ''}`}
          >
            <div className="nav-icon-wrapper">
              <Layers size={18} />
            </div>
            <span>{mode === 'duo_only' ? 'Paused' : 'Deck'}</span>
          </button>

          <button
            onClick={() => setActiveTab('matches')}
            className={`mobile-nav-item ${(activeTab === 'matches' || activeTab === 'chat') ? 'active' : ''}`}
          >
            <div className="nav-icon-wrapper" style={{ position: 'relative' }}>
              <MessageSquare size={18} />
              {unreadMatchesCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-4px',
                    backgroundColor: 'var(--partner)',
                    color: '#FFFFFF',
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    width: '15px',
                    height: '15px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {unreadMatchesCount}
                </span>
              )}
            </div>
            <span>Chat</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`mobile-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          >
            <div className="nav-icon-wrapper">
              <User size={18} />
            </div>
            <span>Profile</span>
          </button>
        </nav>
      )}
    </>
  );
}

