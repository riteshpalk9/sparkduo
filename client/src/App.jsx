import React, { useState, useEffect } from 'react';
import Navbar from './components/common/Navbar';
import DuoComparisonView from './components/duo/DuoComparisonView';
import SwipeDeck from './components/deck/SwipeDeck';
import MatchesView from './components/matches/MatchesView';
import ProfileView from './components/profile/ProfileView';
import OnboardingWizard from './components/onboarding/OnboardingWizard';
import AuthModal from './components/auth/AuthModal';
import Homepage from './components/home/Homepage';
import { CallProvider } from './context/CallContext';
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
  const [user, setUser] = useState(null);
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
    } catch (e) {}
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
      setUser(null);
      setAuthChecking(false);
      return;
    }

    try {
      setAuthChecking(true);
      const res = await api.getMe();
      if (res?.user) {
        setUser(res.user);
        try {
          localStorage.setItem('sparkduo_user', JSON.stringify(res.user));
        } catch (e) {}
        if (res.user.mode) setMode(res.user.mode);
        loadMatchesCount();
      } else {
        localStorage.removeItem('sparkduo_token');
        localStorage.removeItem('sparkduo_user');
        setUser(null);
      }
    } catch (err) {
      localStorage.removeItem('sparkduo_token');
      localStorage.removeItem('sparkduo_user');
      setUser(null);
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAuthSuccess = (authUser, token) => {
    setUser(authUser);
    try {
      localStorage.setItem('sparkduo_user', JSON.stringify(authUser));
    } catch (e) {}
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${authUser.name}!`);
    loadMatchesCount();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) {}
    localStorage.removeItem('sparkduo_token');
    localStorage.removeItem('sparkduo_user');
    setUser(null);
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
    <CallProvider currentUser={user}>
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
              } catch (e) {}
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

      {/* Footer: Rendered ONLY below the Homepage, not below app tabs after login */}
      {(!user || activeTab === 'home') && (
        <footer
          style={{
            borderTop: '1px solid var(--border)',
            backgroundColor: 'var(--surface)',
            padding: user ? '36px 20px 84px' : '40px 20px 40px',
            textAlign: 'center',
            fontSize: '0.84rem',
            color: 'var(--muted)',
            transition: 'background-color 200ms ease, border-color 200ms ease',
          }}
        >
          <div style={{ maxWidth: '1080px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
            {/* Brand Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontFamily: 'var(--font-headline)', fontSize: '1.2rem', color: 'var(--ink)', fontWeight: 800 }}>
              <img src="/logo/sparkduo_logo.png" alt="SparkDuo" style={{ width: '26px', height: '26px', borderRadius: '7px', objectFit: 'contain' }} />
              <span>SparkDuo</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
                • 1-Week Intentional Dating ($N=2$)
              </span>
            </div>

            <p style={{ margin: 0, maxWidth: '640px', lineHeight: 1.5, color: 'var(--muted)' }}>
              Fewer, better choices. 1-week intentional rhythm. Zero everyday phone distraction. Curated 2-choice introductions designed for real human connection.
            </p>

            {/* Nav & Legal Links */}
            <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginTop: '4px' }}>
              {user ? (
                <button
                  onClick={() => setActiveTab('onboarding')}
                  style={{ background: 'none', border: 'none', color: 'var(--partner)', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700 }}
                >
                  Re-run Onboarding
                </button>
              ) : (
                <button
                  onClick={() => {
                    setIsRegisterInitial(false);
                    setIsAuthModalOpen(true);
                  }}
                  style={{ background: 'none', border: 'none', color: 'var(--partner)', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700 }}
                >
                  Sign In
                </button>
              )}
              <button
                onClick={() => {
                  if (user) {
                    setActiveTab('home');
                  } else {
                    window.location.hash = 'manifesto';
                  }
                }}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 500 }}
              >
                Our Manifesto
              </button>
              <a href="/safety.html" target="_blank" rel="noreferrer" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                Safety Guidelines
              </a>
              <a href="/privacy.html" target="_blank" rel="noreferrer" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                Privacy Pledge & Policy
              </a>
              <a href="/terms.html" target="_blank" rel="noreferrer" style={{ color: 'var(--muted)', textDecoration: 'none' }}>
                Terms of Service
              </a>
            </div>

            {/* Copyright Notice */}
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', opacity: 0.85, marginTop: '6px' }}>
              © 2026 SparkDuo Inc. All rights reserved. • The Intentional Dating Standard ($N=2$)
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
  </CallProvider>
  );
}
