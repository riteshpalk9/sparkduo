import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Navbar from './components/common/Navbar';
import Homepage from './components/home/Homepage';

import { useSelector, useDispatch } from 'react-redux';
import { setUser } from './slices/authSlice';
import { api, setAccessToken, clearStoredAuthSession } from './services/api';
import { ShieldCheck } from '@/icons';
import { Analytics } from "@vercel/analytics/react";

// Lazy-load non-initial views, modals, and secondary pages to minimize first-paint JS
const DuoComparisonView = lazy(() => import('./components/duo/DuoComparisonView'));
const SwipeDeck = lazy(() => import('./components/deck/SwipeDeck'));
const MatchesView = lazy(() => import('./components/matches/MatchesView'));
const ProfileView = lazy(() => import('./components/profile/ProfileView'));
const OnboardingWizard = lazy(() => import('./components/onboarding/OnboardingWizard'));
const AuthModal = lazy(() => import('./components/auth/AuthModal'));
const NotFoundPage = lazy(() => import('./components/error/NotFoundPage'));
const OfflinePage = lazy(() => import('./components/error/OfflinePage'));
const EditorialPage = lazy(() => import('./components/pages/EditorialPage'));
const TermsPage = lazy(() => import('./components/pages/TermsPage'));
const PrivacyPage = lazy(() => import('./components/pages/PrivacyPage'));
const SafetyPage = lazy(() => import('./components/pages/SafetyPage'));
const CookiePolicyPage = lazy(() => import('./components/pages/CookiePolicyPage'));
const SupportPage = lazy(() => import('./components/pages/SupportPage'));
const IncomingCallModal = lazy(() => import('./components/call/IncomingCallModal'));
const ActiveCallModal = lazy(() => import('./components/call/ActiveCallModal'));
const DevDashboard = lazy(() => import('./components/dev/DevDashboard'));

const SHOW_DEV_CONSOLE = import.meta.env.VITE_ENABLE_DEV_CONSOLE === 'true' || import.meta.env.DEV;
const IS_CAPACITOR_ENV = typeof window !== 'undefined' && (
  window.Capacitor?.isNativePlatform?.() ||
  window.location.protocol === 'capacitor:'
);

function sanitizeAnalyticsEvent(event) {
  if (!event?.url) return event;
  try {
    const parsed = new URL(event.url);
    parsed.search = '';
    parsed.hash = '';
    return { ...event, url: parsed.toString() };
  } catch {
    return event;
  }
}

const VALID_TABS = [
  'home', 'chat', 'matches', 'duo', 'deck', 'profile', 'onboarding',
  'editorial', 'terms', 'privacy', 'safety', 'cookies', 'support'
];
const PUBLIC_TABS = [
  'home', 'editorial', 'terms', 'privacy', 'safety', 'cookies', 'support'
];
const VALID_HOMEPAGE_ANCHORS = [
  'drop-preview', 'features', 'how-it-works', 'faq', 'pricing', 'manifesto',
  'stats', 'reviews', 'security', 'terms', 'privacy', 'guidelines', 'contact'
];

const CANONICAL_ORIGIN = 'https://www.sparkduo.in';

const PUBLIC_SEO_META = {
  home: {
    path: '/',
    title: 'SparkDuo — Intentional 2-Choice & Hybrid Dating',
    description: 'SparkDuo — Intentional 2-Choice & Hybrid Dating Platform. Two curated introductions every Sunday, one calm week at a time without endless swiping.',
  },
  editorial: {
    path: '/editorial',
    title: 'The Spark Journal (Editorial) — SparkDuo',
    description: 'Essays on slow romance, intentional dating psychology, N=2 match science, and mindful weekly Sunday rituals from SparkDuo.',
  },
  safety: {
    path: '/safety',
    title: 'Dating Safety Guidelines — SparkDuo',
    description: 'SparkDuo dating safety protocols: pre-date audio/video check-ins, public first-date venues, independent transit, trusted allies, and zero-tolerance protection.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy for Intimate Data — SparkDuo',
    description: 'SparkDuo Privacy Policy: zero ad brokering, fuzzy neighborhood cloaking, encrypted peer-to-peer WebRTC calls, and instant account deletion.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Mutual Intention & Respect — SparkDuo',
    description: 'SparkDuo Terms of Service: the intentional dating covenant, N=2 Sunday Drop 7-day cycle, community conduct, and transparent pricing.',
  },
  cookies: {
    path: '/cookies',
    title: 'Cookie & Session Transparency — SparkDuo',
    description: 'SparkDuo Cookie Policy: httpOnly authentication tokens, local UI theme preferences, and zero third-party advertising trackers.',
  },
  support: {
    path: '/support',
    title: 'Member Concierge & Help Center — SparkDuo',
    description: 'Get help with SparkDuo Sunday Drops, Duo-Only vs Hybrid Mode, date scheduling, in-app WebRTC calling, and member concierge support.',
  },
};

const PRIVATE_TAB_TITLES = {
  duo: 'My Sunday Duo — SparkDuo',
  deck: 'Calibration Deck — SparkDuo',
  matches: 'Active Chats & Sparks — SparkDuo',
  chat: 'Active Chats & Sparks — SparkDuo',
  profile: 'Profile & Settings — SparkDuo',
  onboarding: 'Onboarding & Preferences — SparkDuo',
};

function upsertHeadMeta(attrKey, attrValue, content) {
  if (typeof document === 'undefined' || !document.head) return;
  let el = document.head.querySelector(`meta[${attrKey}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrKey, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href) {
  if (typeof document === 'undefined' || !document.head) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function checkRouteValidity() {
  if (typeof window === 'undefined') {
    return { isWrongUrl: false, tab: 'home', badPath: '' };
  }

  const pathname = window.location.pathname;
  const hash = window.location.hash.replace(/^#/, '');

  // 1. Explicit 404 / wrong URL requests
  if (pathname === '/404' || pathname === '/wrong-url' || hash === '404' || hash === 'wrong-url') {
    return {
      isWrongUrl: true,
      tab: 'home',
      badPath: pathname + (window.location.hash || ''),
    };
  }

  // Normalize route names (e.g. terms.html -> terms)
  const normalizeTab = (raw) => {
    if (!raw) return null;
    const clean = raw.toLowerCase().replace(/\.html$/, '');
    if (clean === 'help') return 'support';
    if (clean === 'cookie-policy' || clean === 'cookie') return 'cookies';
    if (clean === 'journal' || clean === 'magazine') return 'editorial';
    if (clean === 'chat') return 'matches';
    return clean;
  };

  // 2. Check pathname: if not root '/' and not 'index.html'
  const cleanPath = pathname.replace(/^\/+|\/+$/g, '');
  if (cleanPath && cleanPath !== 'index.html') {
    const normalized = normalizeTab(cleanPath);
    if (normalized && VALID_TABS.includes(normalized)) {
      return {
        isWrongUrl: false,
        tab: normalized,
        badPath: '',
      };
    }
    // Pathname is unknown -> 404!
    return {
      isWrongUrl: true,
      tab: 'home',
      badPath: pathname + (window.location.hash || ''),
    };
  }

  // 3. Pathname is root '/', check hash if provided
  if (hash) {
    const normalized = normalizeTab(hash);
    if (normalized && VALID_TABS.includes(normalized)) {
      return {
        isWrongUrl: false,
        tab: normalized,
        badPath: '',
      };
    }
    if (VALID_HOMEPAGE_ANCHORS.includes(hash)) {
      return {
        isWrongUrl: false,
        tab: 'home',
        badPath: '',
      };
    }
    // Hash is unknown -> 404!
    return {
      isWrongUrl: true,
      tab: 'home',
      badPath: pathname + window.location.hash,
    };
  }

  return { isWrongUrl: false, tab: null, badPath: '' };
}

function hasStoredSessionHint() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    localStorage.getItem('sparkduo_token') ||
    localStorage.getItem('sparkduo_has_session') === '1'
  );
}

export default function App() {
  const [routeInfo, setRouteInfo] = useState(() => checkRouteValidity());
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(false);

  const [initialRedirectToAuth] = useState(() => {
    if (typeof window === 'undefined') return false;
    const initialRoute = checkRouteValidity();
    return Boolean(
      !initialRoute.isWrongUrl &&
      initialRoute.tab &&
      !PUBLIC_TABS.includes(initialRoute.tab) &&
      !hasStoredSessionHint()
    );
  });

  const [activeTab, setActiveTabState] = useState(() => {
    if (typeof window !== 'undefined') {
      const initialRoute = checkRouteValidity();
      if (initialRoute.tab) {
        if (!PUBLIC_TABS.includes(initialRoute.tab) && !hasStoredSessionHint()) {
          return 'home';
        }
        return initialRoute.tab;
      }

      // Unauthenticated visitors strictly default to 'home'
      if (!hasStoredSessionHint()) {
        return 'home';
      }

      const hash = window.location.hash.replace('#', '');
      if (VALID_TABS.includes(hash)) {
        return hash === 'chat' ? 'matches' : hash;
      }
      const saved = localStorage.getItem('sparkduo_active_tab');
      if (saved && VALID_TABS.includes(saved)) {
        return saved === 'chat' ? 'matches' : saved;
      }
      return 'duo';
    }
    return 'home';
  });
  const [mode, setMode] = useState('hybrid'); // 'hybrid' | 'duo_only'
  const dispatch = useDispatch();
  const { user, token } = useSelector(state => state.auth);
  const verifiedUserRef = useRef(user);
  verifiedUserRef.current = user;

  // Never block public pages on auth checking; only gate protected routes when verifying a stored session
  const [authChecking, setAuthChecking] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isPublicOrError = routeInfo.isWrongUrl || PUBLIC_TABS.includes(activeTab);
    return hasStoredSessionHint() && !isPublicOrError;
  });
  const [unreadMatchesCount, setUnreadMatchesCount] = useState(0);
  const [toastMessage, setToastMessage] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(() => initialRedirectToAuth);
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

  // Keep document title, canonical URL, Open Graph, and robots metadata synchronized per view
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const effectivePrivateRoute = routeInfo.tab && !PUBLIC_TABS.includes(routeInfo.tab)
      ? routeInfo.tab
      : (!PUBLIC_TABS.includes(activeTab) ? activeTab : null);

    let title;
    let description;
    let canonicalUrl;
    let robots = 'index, follow';

    if (isOffline || isSimulatedOffline) {
      title = 'Offline — SparkDuo';
      description = PUBLIC_SEO_META.home.description;
      canonicalUrl = `${CANONICAL_ORIGIN}/`;
      robots = 'noindex, nofollow';
    } else if (routeInfo.isWrongUrl) {
      title = 'Page Not Found (404) — SparkDuo';
      description = 'The requested SparkDuo page could not be found. Return to the SparkDuo homepage to explore intentional 2-choice dating.';
      canonicalUrl = `${CANONICAL_ORIGIN}/`;
      robots = 'noindex, nofollow';
    } else if (effectivePrivateRoute) {
      title = PRIVATE_TAB_TITLES[effectivePrivateRoute] || 'SparkDuo Member App';
      description = PUBLIC_SEO_META.home.description;
      canonicalUrl = `${CANONICAL_ORIGIN}/`;
      robots = 'noindex, nofollow';
    } else {
      const seo = PUBLIC_SEO_META[activeTab] || PUBLIC_SEO_META.home;
      title = seo.title;
      description = seo.description;
      canonicalUrl = `${CANONICAL_ORIGIN}${seo.path}`;
      robots = 'index, follow';
    }

    document.title = title;
    upsertHeadMeta('name', 'description', description);
    upsertHeadMeta('name', 'robots', robots);
    upsertCanonicalLink(canonicalUrl);
    upsertHeadMeta('property', 'og:title', title);
    upsertHeadMeta('property', 'og:description', description);
    upsertHeadMeta('property', 'og:url', canonicalUrl);
    upsertHeadMeta('name', 'twitter:title', title);
    upsertHeadMeta('name', 'twitter:description', description);
  }, [activeTab, routeInfo.isWrongUrl, routeInfo.tab, isOffline, isSimulatedOffline]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const setActiveTab = (tab) => {
    // Navigating explicitly clears wrong URL error state
    setRouteInfo({ isWrongUrl: false, tab, badPath: '' });

    const cleanTab = tab === 'chat' ? 'matches' : tab;
    const isVerifiedAuth = Boolean(user && (token || (typeof window !== 'undefined' && localStorage.getItem('sparkduo_token'))));

    // Strict Route Guard: Unverified/guest visitors cannot enter protected app views, but can visit all public pages
    if (!isVerifiedAuth && !PUBLIC_TABS.includes(cleanTab)) {
      setIsRegisterInitial(false);
      setIsAuthModalOpen(true);
      return;
    }

    setActiveTabState(cleanTab);
    if (cleanTab === 'matches') {
      setIsChatOpenOnMobile(false);
      setChatResetTrigger(prev => prev + 1);
    } else {
      setIsChatOpenOnMobile(false);
    }

    // Always reset scroll to the very top when navigating views
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    }

    try {
      localStorage.setItem('sparkduo_active_tab', cleanTab);
      const targetPath = cleanTab === 'home' ? '/' : `/${cleanTab}`;
      window.history.pushState(null, '', targetPath);
    } catch (e) {
      // ignore
    }
  };

  // Prevent browser from automatically keeping / restoring bottom scroll across view switches
  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      try {
        window.history.scrollRestoration = 'manual';
      } catch (e) { }
    }
  }, []);

  // Scroll to top on every tab / route change unless explicitly targeting an anchor section
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#/, '');
    if (hash && document.getElementById(hash)) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
      // Run once more on next animation frame to override any asynchronous layout shifts
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
      });
    }
  }, [activeTab, routeInfo.isWrongUrl]);

  useEffect(() => {
    loadUserData();

    const handleUrlChange = () => {
      const evaluation = checkRouteValidity();
      setRouteInfo(evaluation);

      const isVerifiedAuth = Boolean(verifiedUserRef.current && localStorage.getItem('sparkduo_token'));

      if (!evaluation.isWrongUrl && evaluation.tab) {
        // If visitor is unauthenticated and tries to access a protected route
        if (!isVerifiedAuth && !PUBLIC_TABS.includes(evaluation.tab)) {
          setActiveTabState('home');
          window.location.hash = 'home';
          setIsRegisterInitial(false);
          setIsAuthModalOpen(true);
          return;
        }

        const clean = evaluation.tab === 'chat' ? 'matches' : evaluation.tab;
        setActiveTabState(clean);
        if (clean === 'matches') {
          setIsChatOpenOnMobile(false);
          setChatResetTrigger(prev => prev + 1);
        } else {
          setIsChatOpenOnMobile(false);
        }

        // Reset scroll to top on URL popstate / navigation
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }
      }
    };

    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);

    const handleOnline = () => {
      setIsOffline(false);
      showToast('Connection restored! You are back online.');
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleSimulateOffline = (e) => {
      setIsSimulatedOffline(Boolean(e.detail?.offline));
    };
    window.addEventListener('sparkduo:simulate-offline', handleSimulateOffline);

    const handleTriggerWrongUrl = (e) => {
      const targetUrl = e.detail?.url || '/wrong-url';
      window.history.pushState(null, '', targetUrl);
      setRouteInfo({
        isWrongUrl: true,
        tab: 'home',
        badPath: targetUrl,
      });
    };
    window.addEventListener('sparkduo:trigger-wrong-url', handleTriggerWrongUrl);

    return () => {
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sparkduo:simulate-offline', handleSimulateOffline);
      window.removeEventListener('sparkduo:trigger-wrong-url', handleTriggerWrongUrl);
    };
  }, []);

  const loadUserData = async () => {
    const storedToken = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
    const hasSessionHint = typeof window !== 'undefined' && localStorage.getItem('sparkduo_has_session') === '1';

    // No stored token or session marker: remain guest immediately without unnecessary /auth/refresh calls
    if (!storedToken && !hasSessionHint) {
      dispatch(setUser(null));
      setAuthChecking(false);
      return;
    }

    try {
      let verifiedUser = null;

      if (storedToken) {
        setAccessToken(storedToken);
        const res = await api.getMe();
        verifiedUser = res?.user || null;
      } else if (hasSessionHint) {
        const refreshRes = await api.refresh();
        if (refreshRes?.token && refreshRes?.user) {
          setAccessToken(refreshRes.token);
          verifiedUser = refreshRes.user;
        }
      }

      if (verifiedUser) {
        dispatch(setUser(verifiedUser));
        try {
          localStorage.setItem('sparkduo_user', JSON.stringify(verifiedUser));
          localStorage.setItem('sparkduo_has_session', '1');
        } catch (e) { }
        if (verifiedUser.mode) setMode(verifiedUser.mode);
        loadMatchesCount();
      } else {
        clearStoredAuthSession();
        localStorage.removeItem('sparkduo_active_tab');
        dispatch(setUser(null));
        setActiveTabState((prev) => (PUBLIC_TABS.includes(prev) ? prev : 'home'));
      }
    } catch (err) {
      clearStoredAuthSession();
      localStorage.removeItem('sparkduo_active_tab');
      dispatch(setUser(null));
      setActiveTabState((prev) => (PUBLIC_TABS.includes(prev) ? prev : 'home'));
    } finally {
      setAuthChecking(false);
    }
  };

  const handleAuthSuccess = (authUser, authToken) => {
    if (authToken) setAccessToken(authToken);
    dispatch(setUser(authUser));
    try {
      localStorage.setItem('sparkduo_user', JSON.stringify(authUser));
      if (authToken) localStorage.setItem('sparkduo_token', authToken);
      localStorage.setItem('sparkduo_has_session', '1');
    } catch (e) { }
    setIsAuthModalOpen(false);
    showToast(`Welcome back, ${authUser.name}!`);
    setActiveTabState('duo');
    window.location.hash = 'duo';
    loadMatchesCount();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (e) { }
    clearStoredAuthSession();
    localStorage.removeItem('sparkduo_active_tab');
    window.location.hash = '';
    dispatch(setUser(null));
    setActiveTabState('home');
    import('./services/socket')
      .then(({ disconnectSocket }) => disconnectSocket())
      .catch(() => { });
    showToast('Signed out of SparkDuo.');
  };

  const handleDemoLogin = async () => {
    try {
      const res = await api.demoLogin();
      if (res.token) {
        setAccessToken(res.token);
        handleAuthSuccess(res.user, res.token);
        showToast('Logged in as John Doe (Demo Account)');
      }
    } catch (e) {
      showToast('Demo login failed. Please try again.');
    }
  };

  const loadMatchesCount = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null;
    if (!token) return;
    try {
      const res = await api.getMatches();
      if (res?.matches) {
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
      <main style={{ flex: 1, paddingBottom: (user && activeTab !== 'home' && !isChatOpenOnMobile && !routeInfo.isWrongUrl && !isOffline && !isSimulatedOffline) ? '60px' : '0' }}>
        <Suspense fallback={<div style={{ minHeight: '60vh' }} />}>
          {/* Priority 1: Offline / No Internet Connection View with Heart Crack */}
          {(isOffline || isSimulatedOffline) ? (
            <OfflinePage
              isSimulated={isSimulatedOffline}
              onReconnect={() => {
                setIsOffline(false);
                setIsSimulatedOffline(false);
                showToast('Connection verified! Welcome back online.');
              }}
              onDismissSimulation={() => setIsSimulatedOffline(false)}
            />
          ) : routeInfo.isWrongUrl ? (
            /* Priority 2: Wrong URL / 404 View with Heart Beeping */
            <NotFoundPage
              currentPath={routeInfo.badPath}
              onReturnHome={() => setActiveTab('home')}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          ) : activeTab === 'editorial' ? (
            <EditorialPage
              onNavigate={setActiveTab}
              onOpenAuth={(isReg) => {
                setIsRegisterInitial(Boolean(isReg));
                setIsAuthModalOpen(true);
              }}
            />
          ) : activeTab === 'terms' ? (
            <TermsPage onNavigate={setActiveTab} />
          ) : activeTab === 'privacy' ? (
            <PrivacyPage onNavigate={setActiveTab} />
          ) : activeTab === 'safety' ? (
            <SafetyPage onNavigate={setActiveTab} />
          ) : activeTab === 'cookies' ? (
            <CookiePolicyPage onNavigate={setActiveTab} />
          ) : activeTab === 'support' ? (
            <SupportPage onNavigate={setActiveTab} />
          ) : !user ? (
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
                    dispatch(setUser(updatedUser));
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
        </Suspense>
      </main>

      {/* Footer: Redesigned based on Formulo-style layout with Brand Logo, Tagline, Socials, Multi-Column Links, Copyright & Location */}
      {(!user || ['home', 'editorial', 'terms', 'privacy', 'safety', 'cookies', 'support'].includes(activeTab) || routeInfo.isWrongUrl) && !(isOffline || isSimulatedOffline) && (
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
                      if (activeTab !== 'home') setActiveTab('home');
                      setTimeout(() => {
                        const el = document.getElementById('manifesto');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }, 50);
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
                      if (activeTab !== 'home') setActiveTab('home');
                      setTimeout(() => {
                        const el = document.getElementById('paradox');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }, 50);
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
                      if (activeTab !== 'home') setActiveTab('home');
                      setTimeout(() => {
                        const el = document.getElementById('problem');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }, 50);
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Why It's Broken
                  </a>
                  <a
                    href="/editorial"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('editorial');
                      }
                    }}
                    style={{ color: 'var(--partner)', fontWeight: 600, textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                  >
                    The Spark Journal (Editorial)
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
                    About & Legal
                  </span>
                  <a
                    href="/terms"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('terms');
                      }
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Terms & Conditions
                  </a>
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('privacy');
                      }
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Privacy Policy
                  </a>
                  <a
                    href="/safety"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('safety');
                      }
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Safety Guidelines
                  </a>
                  <a
                    href="/cookies"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('cookies');
                      }
                    }}
                    style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '15px', transition: 'color 140ms ease' }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--partner)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--muted)')}
                  >
                    Cookie Policy
                  </a>
                  <a
                    href="/support"
                    onClick={(e) => {
                      if (!e.ctrlKey && !e.metaKey && e.button === 0) {
                        e.preventDefault();
                        setActiveTab('support');
                      }
                    }}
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
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            canClose={true}
            onClose={() => setIsAuthModalOpen(false)}
            onAuthSuccess={handleAuthSuccess}
            initialIsRegister={isRegisterInitial}
          />
        </Suspense>
      )}

      {/* Global In-App Video & Voice Calling Modals (Authenticated Users Only) */}
      {user && (
        <Suspense fallback={null}>
          <IncomingCallModal />
          <ActiveCallModal />
        </Suspense>
      )}

      {/* Developer Testing Toolbar (Only active in Development Mode) */}
      {SHOW_DEV_CONSOLE && (
        <Suspense fallback={null}>
          <DevDashboard />
        </Suspense>
      )}

      {/* Vercel Web Analytics (Production web builds only; strips query/hash metadata) */}
      {import.meta.env.PROD && !IS_CAPACITOR_ENV && (
        <Analytics mode="production" beforeSend={sanitizeAnalyticsEvent} />
      )}
    </div>

  );
}
