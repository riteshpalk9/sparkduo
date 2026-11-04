import React, { useState, useEffect } from 'react';
import Navbar from './components/common/Navbar';
import DuoComparisonView from './components/duo/DuoComparisonView';
import SwipeDeck from './components/deck/SwipeDeck';
import MatchesView from './components/matches/MatchesView';
import ProfileView from './components/profile/ProfileView';
import OnboardingWizard from './components/onboarding/OnboardingWizard';
import AuthModal from './components/auth/AuthModal';
import Homepage from './components/home/Homepage';

import { useSelector, useDispatch } from 'react-redux';
import { login, getMe, logout, setUser } from './slices/authSlice'; // Deprecated, using Redux
import IncomingCallModal from './components/call/IncomingCallModal';
import ActiveCallModal from './components/call/ActiveCallModal';
import { api } from './services/api';
import { Sparkles, Layers, MessageSquare, User, Info, ShieldCheck, Heart, Compass } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTabState] = useState(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (['home', 'chat', 'matches', 'duo', 'deck', 'profile', 'onboarding'].includes(hash)) {
        return hash === 'chat' ? 'matches' : hash;
      }
      const saved = localStorage.getItem('sparkduo_active_tab');
      if (saved && ['home', 'chat', 'matches', 'duo', 'deck', 'profile', 'onboarding'].includes(saved)) {
        return saved === 'chat' ? 'matches' : saved;
      }
    }
    // Default to 'matches' if active intro exists, so chat is directly accessible
    return 'matches';
  });
  const [mode, setMode] = useState('hybrid'); // 'hybrid' | 'duo_only'
  const dispatch = useDispatch();
  const { user, token, isAuthenticated, loading: authLoading } = useSelector(state => state.auth);

  const [authChecking, setAuthChecking] = useState(() => {
    return typeof window !== 'undefined' && !!localStorage.getItem('sparkduo_token');
  });
  const [unreadMatchesCount, setUnreadMatchesCount] = useState(0);
  const [toastMessage, setToastMessage] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isRegisterInitial, setIsRegisterInitial] = useState(false);
  const [isChatOpenOnMobile, setIsChatOpenOnMobile] = useState(false);
  const [chatResetTrigger, setChatResetTrigger] = useState(0);
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sparkduo_theme');
      if (saved) return saved;
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('sparkduo_theme', theme);
    } catch (e) { }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const setActiveTab = (tab) => {
    const cleanTab = tab === 'chat' ? 'matches' : tab;
    setActiveTabState(cleanTab);
    if (cleanTab === 'matches') {
      setIsChatOpenOnMobile(false);
      setChatResetTrigger(prev => prev + 1);
    } else {
      setIsChatOpenOnMobile(false);
    }
    try {
      localStorage.setItem('sparkduo_active_tab', cleanTab);
      window.location.hash = cleanTab;
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    loadUserData();
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['chat', 'matches', 'duo', 'deck', 'profile', 'onboarding'].includes(hash)) {
        const clean = hash === 'chat' ? 'matches' : hash;
        setActiveTabState(clean);
        if (clean === 'matches') {
          setIsChatOpenOnMobile(false);
          setChatResetTrigger(prev => prev + 1);
        } else {
          setIsChatOpenOnMobile(false);
        }
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const loadUserData = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
    if (!token) {
      dispatch(setUser(null));
      setAuthChecking(false);
      return;
    }

    try {
      setAuthChecking(true);
      const res = await api.getMe();
      if (res?.user) {
        dispatch(setUser(res.user));
        try {
          localStorage.setItem('sparkduo_user', JSON.stringify(res.user));
        } catch (e) { }
        if (res.user.mode) setMode(res.user.mode);
        loadMatchesCount();
      } else {
        localStorage.removeItem('sparkduo_token');
        localStorage.removeItem('sparkduo_user');
        dispatch(setUser(null));
      }
    } catch (err) {
      localStorage.removeItem('sparkduo_token');
      localStorage.removeItem('sparkduo_user');
      dispatch(setUser(null));
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAuthSuccess = (authUser, token) => {
    dispatch(setUser(authUser));
    try {
      localStorage.setItem('sparkduo_user', JSON.stringify(authUser));
    } catch (e) { }
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${authUser.name}!`);
    loadMatchesCount();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) { }
    localStorage.removeItem('sparkduo_token');
    localStorage.removeItem('sparkduo_user');
    dispatch(setUser(null));
    showToast('Signed out of SparkDuo.');
  };

  const handleDemoLogin = async () => {
    try {
      const res = await api.demoLogin();
      if (res.token) {
        localStorage.setItem('sparkduo_token', res.token);
        handleAuthSuccess(res.user, res.token);
        showToast('Logged in as John Doe (Demo Account)');
      }
    } catch (e) {
      showToast('Demo login failed. Please try again.');
    }
  };

  const loadMatchesCount = async () => {
    try {
      const res = await api.getMatches();
      if (res.matches) {
        setUnreadMatchesCount(res.matches.length);
      }
    } catch (err) {
      // ignore
    }
  };

  const handleToggleMode = async () => {
    const nextMode = mode === 'hybrid' ? 'duo_only' : 'hybrid';
    setMode(nextMode);

    try {
      const res = await api.setMode(nextMode);
      showToast(res.message);
      if (nextMode === 'duo_only' && activeTab === 'deck') {
        setActiveTab('duo');
      }
    } catch (err) {
      console.error('Failed to update mode:', err);
    }
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Initial Auth Check Spinner
  if (authChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg)',
          color: 'var(--ink)',
          gap: '16px',
        }}
      >
        <img
          src="/logo/sparkduo_logo.png"
          alt="SparkDuo"
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-lemon)',
            animation: 'pulse 1.5s infinite ease-in-out',
          }}
        />
        <div style={{ fontFamily: 'var(--font-headline)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--ink)' }}>
          SparkDuo
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
          Verifying secure intentional dating session...
        </p>
      </div>
    );
  }

  return (

    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg)',
        color: 'var(--ink)',
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      {/* Top Single Header: Handles both logged-in and logged-out states with theme changer */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mode={mode}
        unreadMatchesCount={unreadMatchesCount}
        user={user}
        onOpenAuth={(isReg) => {
          setIsRegisterInitial(Boolean(isReg));
          setIsAuthModalOpen(true);
        }}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        hideBottomNav={isChatOpenOnMobile && (activeTab === 'matches' || activeTab === 'chat')}
      />



      {/* Floating Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '80px',
            right: '24px',
            zIndex: 100,
            backgroundColor: '#1A1B20',
            color: '#F7F4EE',
            padding: '14px 20px',
            borderRadius: '16px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
            fontSize: '0.88rem',
            maxWidth: '380px',
            lineHeight: 1.45,
            border: '1px solid #E5DFD5',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Main Content Area */}
      <main style={{ flex: 1, paddingBottom: (user && activeTab !== 'home' && !isChatOpenOnMobile) ? '60px' : '0' }}>
        {!user ? (
          <Homepage
            onOpenAuth={(isReg) => {
              setIsRegisterInitial(Boolean(isReg));
              setIsAuthModalOpen(true);
            }}
            onDemoLogin={handleDemoLogin}
            user={null}
            onGoToApp={() => {
              setIsRegisterInitial(false);
              setIsAuthModalOpen(true);
            }}
            theme={theme}
            toggleTheme={handleToggleTheme}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <Homepage
                onOpenAuth={(isReg) => {
                  setIsRegisterInitial(Boolean(isReg));
                  setIsAuthModalOpen(true);
                }}
                onDemoLogin={handleDemoLogin}
                user={user}
                onGoToApp={() => setActiveTab('duo')}
                theme={theme}
                toggleTheme={handleToggleTheme}
              />
            )}

            {activeTab === 'duo' && (
              <DuoComparisonView
                onNavigateToMatches={() => setActiveTab('matches')}
              />
            )}

            {activeTab === 'deck' && (
              <div>
                {mode === 'duo_only' ? (
                  <div
                    style={{
                      maxWidth: '540px',
                      margin: '60px auto',
                      padding: '36px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '24px',
                      textAlign: 'center',
                      border: '1px solid #E5DFD5',
                    }}
                  >
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(80, 114, 85, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 16px',
                        color: '#507255',
                      }}
                    >
                      <ShieldCheck size={28} />
                    </div>
                    <h3 style={{ fontFamily: 'Fraunces, serif', fontSize: '1.5rem', color: '#1A1B20' }}>
                      Swipe Deck is Paused
                    </h3>
                    <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginTop: '8px', lineHeight: 1.5 }}>
                      You are currently in <strong>Duo-Only Focus Mode</strong> to eliminate swipe fatigue. You can change your operating mode at any time in your Profile settings.
                    </p>
                    <button
                      onClick={() => setActiveTab('profile')}
                      style={{
                        marginTop: '20px',
                        padding: '12px 24px',
                        borderRadius: 'var(--r-pill)',
                        backgroundColor: 'var(--lemon)',
                        color: 'var(--ink)',
                        border: 'none',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: 'var(--shadow-lemon)',
                      }}
                    >
                      Manage in Profile
                    </button>
                  </div>
                ) : (
                  <SwipeDeck
                    onNavigateToMatches={() => setActiveTab('matches')}
                    onNavigateToDuo={() => setActiveTab('duo')}
                  />
                )}
              </div>
            )}

            {(activeTab === 'matches' || activeTab === 'chat') && (
              <MatchesView
                onNavigateToDuo={() => setActiveTab('duo')}
                onNavigateToDeck={() => setActiveTab('deck')}
                resetTrigger={chatResetTrigger}
                onChatOpenChange={setIsChatOpenOnMobile}
                currentUser={user}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                mode={mode}
                onToggleMode={handleToggleMode}
                user={user}
                onUserUpdate={(updatedUser) => {
                  setUser(updatedUser);
                  try {
                    localStorage.setItem('sparkduo_user', JSON.stringify(updatedUser));
                  } catch (e) { }
                }}
              />
            )}

            {activeTab === 'onboarding' && (
              <OnboardingWizard
                onComplete={() => {
                  setActiveTab('duo');
                  loadUserData();
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer: Redesigned based on Formulo-style layout with Brand Logo, Tagline, Socials, Multi-Column Links, Copyright & Location */}
      {(!user || activeTab === 'home') && (
        <footer
          style={{
            borderTop: '1px solid var(--border)',
            backgroundColor: 'var(--surface)',
            padding: user ? '56px 24px 96px' : '64px 24px 44px',
            color: 'var(--muted)',
            transition: 'background-color 200ms ease, border-color 200ms ease',
          }}
        >
          <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
            {/* Main Footer Row: Brand/Tagline/Socials on Left, 2-3 Columns on Right */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '40px',
                paddingBottom: '48px',
              }}
            >
              {/* ── LEFT SECTION: Logo, Tagline & Socials ── */}
              <div style={{ maxWidth: '360px' }}>
                {/* Logo + Name + Subtitle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <img
                    src="/logo/sparkduo_logo.png"
                    alt="SparkDuo"
                    style={{ width: '40px', height: '40px', borderRadius: '10px', objectFit: 'contain' }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-headline)',
                        fontSize: '1.55rem',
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
                        fontSize: '0.72rem',
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        color: 'var(--muted)',
                        fontWeight: 600,
                        lineHeight: 1,
                        marginTop: '4px',
                      }}
                    >
                      Intentional Dating
                    </div>
                  </div>
                </div>

                {/* Tagline */}
                <p
                  style={{
                    margin: '0 0 24px',
                    fontSize: '15px',
                    color: 'var(--muted)',
                    lineHeight: 1.6,
                  }}
                >
                  Two handpicked introductions every Sunday. One week to decide. Zero everyday phone distractions. The intentional dating standard.
                </p>

                {/* Social Buttons: Filled dark circular pills (matching Formulo style) */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  {/* Instagram */}
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#171614',
                      color: '#F4EFE2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                      transition: 'transform 140ms ease, background-color 140ms ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.backgroundColor = 'var(--partner)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.backgroundColor = '#171614';
                    }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>

                  {/* LinkedIn */}
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#171614',
                      color: '#F4EFE2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                      transition: 'transform 140ms ease, background-color 140ms ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.backgroundColor = 'var(--partner)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.backgroundColor = '#171614';
                    }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect width="4" height="12" x="2" y="9" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  </a>

                  {/* X / Twitter */}
                  <a
                    href="https://x.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="X (formerly Twitter)"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#171614',
                      color: '#F4EFE2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                      transition: 'transform 140ms ease, background-color 140ms ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.backgroundColor = 'var(--partner)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.backgroundColor = '#171614';
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>

                  {/* Email / Support */}
                  <a
                    href="mailto:hello@sparkduo.com"
                    aria-label="Email Support"
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#171614',
                      color: '#F4EFE2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textDecoration: 'none',
                      transition: 'transform 140ms ease, background-color 140ms ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.backgroundColor = 'var(--partner)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.backgroundColor = '#171614';
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* ── RIGHT SECTION: 2-3 Columns ── */}
              <div
                style={{
                  display: 'flex',
                  gap: '56px',
                  flexWrap: 'wrap',
                  minWidth: '280px',
                }}
              >
                {/* Column 1: COMPANY */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '130px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-headline)',
                      fontWeight: 800,
                      fontSize: '15px',
                      letterSpacing: '0.04em',
                      color: 'var(--ink)',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    Company
                  </span>
                  <a
                    href="#manifesto"
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById('manifesto');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Our Manifesto
                  </a>
                  <a
                    href="#paradox"
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById('paradox');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    The N=2 Science
                  </a>
                  <a
                    href="#problem"
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById('problem');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Why It's Broken
                  </a>
                  <a
                    href="mailto:contact@sparkduo.com"
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Contact Us
                  </a>
                </div>

                {/* Column 2: ABOUT & LEGAL */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '130px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-headline)',
                      fontWeight: 800,
                      fontSize: '15px',
                      letterSpacing: '0.04em',
                      color: 'var(--ink)',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    About
                  </span>
                  <a
                    href="/terms.html"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Terms & Conditions
                  </a>
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Privacy Policy
                  </a>
                  <a
                    href="/safety.html"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Safety Guidelines
                  </a>
                  <a
                    href="mailto:support@sparkduo.com"
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Help & Support
                  </a>
                </div>

                {/* Column 3: GET STARTED */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '130px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-headline)',
                      fontWeight: 800,
                      fontSize: '15px',
                      letterSpacing: '0.04em',
                      color: 'var(--ink)',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    Experience
                  </span>
                  {user ? (
                    <>
                      <button
                        onClick={() => setActiveTab('onboarding')}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--partner)', cursor: 'pointer', fontSize: '15px', fontWeight: 600 }}
                      >
                        Re-run Onboarding
                      </button>
                      <button
                        onClick={() => setActiveTab('duo')}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--muted)', cursor: 'pointer', fontSize: '15px', transition: 'color 140ms ease' }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                      >
                        My Sunday Duo
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setIsRegisterInitial(true);
                          setIsAuthModalOpen(true);
                        }}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--partner)', cursor: 'pointer', fontSize: '15px', fontWeight: 600 }}
                      >
                        Create Account
                      </button>
                      <button
                        onClick={() => {
                          setIsRegisterInitial(false);
                          setIsAuthModalOpen(true);
                        }}
                        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--muted)', cursor: 'pointer', fontSize: '15px', transition: 'color 140ms ease' }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                      >
                        Sign In
                      </button>
                    </>
                  )}
                  <a
                    href="#drop-preview"
                    onClick={(e) => {
                      e.preventDefault();
                      window.scrollTo({ top: 380, behavior: 'smooth' });
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Sunday Drop Preview
                  </a>
                </div>
              </div>
            </div>

            {/* ── LOWEST BOTTOM BAR: Copyright & Delhi Location (Matching Formulo style) ── */}
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '32px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                textAlign: 'center',
              }}
            >
              {/* Copyright Line */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: 'var(--ink)',
                }}
              >
                <span>COPYRIGHT © 2026 SPARKDUO INC. ALL RIGHTS RESERVED</span>
                <span style={{ color: 'var(--partner)', fontSize: '15px' }}>●</span>
              </div>

              {/* Version & Delhi Location */}
              <div style={{ fontSize: '13.5px', color: 'var(--muted)', lineHeight: 1.6 }}>
                <div>Version: 1.0.0</div>
                <div>Connaught Place, New Delhi, Delhi, 110001, India</div>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Authentication Modal (Sign In / Register / Demo) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        canClose={true}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        initialIsRegister={isRegisterInitial}
      />

      {/* Global In-App Video & Voice Calling Modals */}
      <IncomingCallModal />
      <ActiveCallModal />
    </div>

  );
}
