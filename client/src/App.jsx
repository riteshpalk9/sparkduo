import React, { useState, useEffect } from 'react';
import Navbar from './components/common/Navbar';
import DuoComparisonView from './components/duo/DuoComparisonView';
import SwipeDeck from './components/deck/SwipeDeck';
import MatchesView from './components/matches/MatchesView';
import ProfileView from './components/profile/ProfileView';
import OnboardingWizard from './components/onboarding/OnboardingWizard';
import AuthModal from './components/auth/AuthModal';
import Homepage from './components/home/Homepage';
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

  const setActiveTab = (tab) => {
    const cleanTab = tab === 'chat' ? 'matches' : tab;
    setActiveTabState(cleanTab);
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
        setActiveTabState(hash === 'chat' ? 'matches' : hash);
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
        if (res.user.mode) setMode(res.user.mode);
        loadMatchesCount();
      } else {
        localStorage.removeItem('sparkduo_token');
        setUser(null);
      }
    } catch (err) {
      localStorage.removeItem('sparkduo_token');
      setUser(null);
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAuthSuccess = (authUser, token) => {
    setUser(authUser);
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${authUser.name}!`);
    loadMatchesCount();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) {}
    localStorage.removeItem('sparkduo_token');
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
          backgroundColor: '#F7F4EE',
          color: '#1A1B20',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            backgroundColor: '#D45D43',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(212, 93, 67, 0.3)',
            animation: 'pulse 1.5s infinite ease-in-out',
          }}
        >
          <Sparkles size={24} />
        </div>
        <div style={{ fontFamily: 'Fraunces, serif', fontSize: '1.25rem', color: '#1A1B20' }}>
          Spark<span style={{ color: '#D45D43' }}>Duo</span>
        </div>
        <p style={{ fontSize: '0.82rem', color: '#63646B' }}>
          Verifying secure intentional dating session...
        </p>
      </div>
    );
  }

  // 2. Unauthenticated: Render the Homepage with seamless AuthModal triggers
  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg)',
        }}
      >
        <Homepage
          onOpenAuth={(isReg) => {
            setIsRegisterInitial(isReg);
            setIsAuthModalOpen(true);
          }}
          onDemoLogin={handleDemoLogin}
          user={null}
          onGoToApp={() => {
            setIsRegisterInitial(false);
            setIsAuthModalOpen(true);
          }}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          canClose={true}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          initialIsRegister={isRegisterInitial}
        />

        {toastMessage && (
          <div
            style={{
              position: 'fixed',
              bottom: '24px',
              right: '24px',
              zIndex: 1100,
              backgroundColor: 'var(--ink)',
              color: 'var(--bg)',
              padding: '14px 20px',
              borderRadius: '16px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
              fontSize: '0.88rem',
            }}
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#F7F4EE',
        color: '#1A1B20',
      }}
    >
      {/* Top Main Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mode={mode}
        onToggleMode={handleToggleMode}
        unreadMatchesCount={unreadMatchesCount}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      {/* Mode Notification Banner if Duo-Only is active */}
      {mode === 'duo_only' && (
        <div
          style={{
            backgroundColor: 'rgba(80, 114, 85, 0.12)',
            borderBottom: '1px solid rgba(80, 114, 85, 0.25)',
            padding: '8px 14px',
            textAlign: 'center',
            fontSize: '0.82rem',
            color: '#507255',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} />
            <span>
              <strong>Duo-Only Focus:</strong> Swiping paused. You are focused on your 2-choice drop.
            </span>
          </div>
          <button
            onClick={handleToggleMode}
            style={{
              textDecoration: 'underline',
              backgroundColor: 'transparent',
              border: 'none',
              color: '#507255',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.82rem',
            }}
          >
            Switch to Hybrid
          </button>
        </div>
      )}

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
      <main style={{ flex: 1, paddingBottom: '60px' }}>
        {activeTab === 'home' && (
          <Homepage
            onOpenAuth={(isReg) => {
              setIsRegisterInitial(isReg);
              setIsAuthModalOpen(true);
            }}
            onDemoLogin={handleDemoLogin}
            user={user}
            onGoToApp={() => setActiveTab('duo')}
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
                <p style={{ color: '#63646B', fontSize: '0.9rem', marginTop: '8px', lineHeight: 1.5 }}>
                  You are currently in <strong>Duo-Only Focus Mode</strong> to eliminate swipe fatigue. To use the calibration deck, switch back to Hybrid Mode.
                </p>
                <button
                  onClick={handleToggleMode}
                  style={{
                    marginTop: '20px',
                    padding: '12px 24px',
                    borderRadius: '9999px',
                    backgroundColor: '#D45D43',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Enable Hybrid Mode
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
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            mode={mode}
            onToggleMode={handleToggleMode}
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
      </main>

      {/* Footer with brand info & links to legal docs */}
      <footer
        style={{
          borderTop: '1px solid #E5DFD5',
          backgroundColor: '#FFFFFF',
          padding: '24px 20px 84px',
          textAlign: 'center',
          fontSize: '0.82rem',
          color: '#63646B',
        }}
      >
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Fraunces, serif', fontSize: '1.1rem', color: '#1A1B20' }}>
            <Sparkles size={16} color="#D45D43" />
            <span>SparkDuo</span>
            <span style={{ fontSize: '0.78rem', color: '#63646B', fontFamily: 'inherit' }}>
              • Artisanal Match & Sunlit Clay
            </span>
          </div>
          <p style={{ margin: 0 }}>
            Curated 2-choice introductions, 48-hour mutual scarcity, and transparent trait math.
          </p>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
            <button
              onClick={() => setActiveTab('onboarding')}
              style={{ background: 'none', border: 'none', color: '#D45D43', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
            >
              Re-run Onboarding
            </button>
            <a href="/landing.html" target="_blank" rel="noreferrer" style={{ color: '#63646B', textDecoration: 'none' }}>
              Landing Page
            </a>
            <a href="/safety.html" target="_blank" rel="noreferrer" style={{ color: '#63646B', textDecoration: 'none' }}>
              Safety Guidelines
            </a>
            <a href="/privacy.html" target="_blank" rel="noreferrer" style={{ color: '#63646B', textDecoration: 'none' }}>
              Privacy Policy
            </a>
            <a href="/terms.html" target="_blank" rel="noreferrer" style={{ color: '#63646B', textDecoration: 'none' }}>
              Terms of Service
            </a>
          </div>
        </div>
      </footer>

      {/* Authentication Modal (Sign In / Register / Demo) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
