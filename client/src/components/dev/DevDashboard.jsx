import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch, useStore } from 'react-redux';
import { setUser } from '../../slices/authSlice';

export default function DevDashboard() {
  // Strict guard: strictly disabled in production builds
  const isDev = import.meta.env.VITE_ENABLE_DEV_CONSOLE === 'true' || import.meta.env.DEV;
  if (!isDev) return null;

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('endpoints'); // 'endpoints' | 'state' | 'accounts'
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedState, setCopiedState] = useState(false);
  const [loadingAction, setLoadingAction] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [pingMs, setPingMs] = useState(null);
  const [message, setMessage] = useState(null);
  const [selectedPersona, setSelectedPersona] = useState('maya');
  const [customUserId, setCustomUserId] = useState('');

  // Mobile viewport and floating visibility controls
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));
  const [showFloatingButton, setShowFloatingButton] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('sparkduo_dev_button_visible');
    return saved !== null ? saved === 'true' : true;
  });
  const [dockPosition, setDockPosition] = useState(() => {
    if (typeof window === 'undefined') return 'bottom';
    return localStorage.getItem('sparkduo_dev_dock_position') || 'bottom';
  });

  // Accordion exclusivity: Only ONE operation open at a time to prevent modal distortion
  const [activeEndpoint, setActiveEndpoint] = useState('switchPersona');

  const dispatch = useDispatch();
  const store = useStore();
  const reduxState = activeTab === 'state' ? store.getState() : {};
  const { user, token, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    const handleToggleBtn = (e) => {
      if (typeof e.detail?.visible === 'boolean') {
        setShowFloatingButton(e.detail.visible);
      }
    };
    const handleOpenConsole = () => {
      setIsOpen(true);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('sparkduo:toggle_dev_button', handleToggleBtn);
    window.addEventListener('sparkduo:open_dev_console', handleOpenConsole);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('sparkduo:toggle_dev_button', handleToggleBtn);
      window.removeEventListener('sparkduo:open_dev_console', handleOpenConsole);
    };
  }, []);

  const toggleDockPosition = (e) => {
    if (e) e.stopPropagation();
    const next = dockPosition === 'bottom' ? 'top' : 'bottom';
    setDockPosition(next);
    try {
      localStorage.setItem('sparkduo_dev_dock_position', next);
    } catch (err) { }
    showFeedback(`Docked to ${next.toUpperCase()}`);
  };

  useEffect(() => {
    if (isOpen) {
      checkServerStatus();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isOpen]);

  const toggleEndpoint = (key) => {
    setActiveEndpoint((prev) => (prev === key ? null : key));
  };

  const showFeedback = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  };

  const checkServerStatus = async () => {
    const t0 = performance.now();
    try {
      const res = await fetch('/api/dev/status');
      const t1 = performance.now();
      setPingMs(Math.round(t1 - t0));
      if (res.ok) {
        const data = await res.json();
        setStatusData(data);
      }
    } catch {
      setStatusData({ status: 'offline', database: { type: 'unknown' } });
    }
  };

  const handleDemoLogin = async () => {
    setLoadingAction('login');
    try {
      const res = await fetch('/api/auth/demo-login', { method: 'POST' });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('sparkduo_token', data.token);
        localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
        dispatch(setUser({ user: data.user, token: data.token }));
        showFeedback('200 OK: Authenticated as John Doe');
        setTimeout(() => window.location.reload(), 450);
      } else {
        showFeedback(`Error: ${data.error || 'Login failed'}`);
      }
    } catch {
      showFeedback('500 Error: Could not connect to auth endpoint');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSwitchUser = async (userIdToUse, personaName, personaEmail) => {
    const targetId = userIdToUse || selectedPersona;
    setLoadingAction(targetId);
    try {
      const queryName = personaName ? `&name=${encodeURIComponent(personaName)}` : '';
      const queryEmail = personaEmail ? `&email=${encodeURIComponent(personaEmail)}` : '';
      const res = await fetch(`/api/dev/token?userId=${encodeURIComponent(targetId)}${queryName}${queryEmail}`);
      const data = await res.json();
      if (data.token && data.user) {
        localStorage.setItem('sparkduo_token', data.token);
        localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
        dispatch(setUser({ user: data.user, token: data.token }));
        showFeedback(`200 OK: Switched to ${data.user.name} (${targetId})`);
        setTimeout(() => window.location.reload(), 450);
      } else {
        showFeedback(`Error: ${data.error || 'Persona switch failed'}`);
      }
    } catch {
      showFeedback('500 Error: Failed to generate token');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCopyToken = () => {
    const currentToken = token || localStorage.getItem('sparkduo_token');
    if (!currentToken) {
      showFeedback('404: No active JWT token');
      return;
    }
    navigator.clipboard.writeText(currentToken);
    setCopiedToken(true);
    showFeedback('200 OK: Bearer token copied to clipboard');
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleCopyReduxState = () => {
    navigator.clipboard.writeText(JSON.stringify(reduxState, null, 2));
    setCopiedState(true);
    showFeedback('200 OK: Redux state JSON copied');
    setTimeout(() => setCopiedState(false), 2000);
  };

  const handleClearSession = () => {
    localStorage.removeItem('sparkduo_token');
    localStorage.removeItem('sparkduo_user');
    localStorage.removeItem('sparkduo_active_tab');
    window.location.hash = '';
    showFeedback('200 OK: Session cleared. Reloading...');
    setTimeout(() => window.location.reload(), 400);
  };

  const handleResetData = async () => {
    setLoadingAction('reset');
    try {
      const res = await fetch('/api/dev/reset-data', { method: 'POST' });
      if (res.ok) {
        showFeedback('200 OK: Mock database reset to clean baseline');
      }
    } catch {
      showFeedback('500 Error: Reset failed');
    } finally {
      setLoadingAction(null);
    }
  };

  const personaOptions = [
    { id: 'usr_john_doe', name: 'John Doe', email: 'john.doe@sparkduo.app', role: 'Main Dater' },
    { id: 'maya', name: 'Maya Lin', email: 'maya@sparkduo.app', role: 'Matched Dater' },
    { id: 'julian', name: 'Julian Vance', email: 'julian@sparkduo.app', role: 'Matched Dater' },
    { id: 'elena', name: 'Elena Rostova', email: 'elena@sparkduo.app', role: 'Duo Candidate' },
    { id: 'marcus', name: 'Marcus Chen', email: 'marcus@sparkduo.app', role: 'Duo Candidate' },
    { id: 'chloe', name: 'Chloe Bennett', email: 'chloe@sparkduo.app', role: 'Duo Candidate' },
  ];

  // Completely hidden if toggled off from the burger menu
  if (!showFloatingButton && !isOpen) return null;

  const positionStyles = isMobile
    ? dockPosition === 'bottom'
      ? { bottom: '80px', right: '12px' }
      : { top: '72px', right: '12px' }
    : dockPosition === 'bottom'
      ? { bottom: '24px', right: '24px' }
      : { top: '76px', right: '24px' };

  return (
    <>
      <style>{`
        .dev-row-scroll {
          scrollbar-width: thin;
          scrollbar-color: #49cc90 #f1f1f1;
          overscroll-behavior: contain;
        }
        .dev-row-scroll::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .dev-row-scroll::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 4px;
        }
        .dev-row-scroll::-webkit-scrollbar-thumb {
          background: #49cc90;
          border-radius: 4px;
        }
        .dev-row-scroll::-webkit-scrollbar-thumb:hover {
          background: #2e7d32;
        }
      `}</style>

      {/* Mobile Backdrop when expanded */}
      {isMobile && isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            zIndex: 999998,
          }}
        />
      )}

      <div
        style={{
          position: isMobile && isOpen ? 'fixed' : 'fixed',
          ...(isMobile && isOpen ? { bottom: 0, left: 0, right: 0 } : positionStyles),
          zIndex: 999999,
          fontFamily: "'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        {/* Toast Notification */}
        {message && (
          <div
            style={{
              position: 'absolute',
              bottom: isOpen ? (isMobile ? '86vh' : '630px') : '56px',
              right: isMobile && isOpen ? '16px' : '0',
              backgroundColor: '#1b1b1b',
              color: '#49cc90',
              padding: '9px 16px',
              borderRadius: '4px',
              fontSize: '12px',
              fontFamily: 'monospace',
              fontWeight: 700,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
              border: '1px solid #49cc90',
              whiteSpace: 'nowrap',
              animation: 'fadeIn 0.2s ease-out',
              zIndex: 1000001,
            }}
          >
            {message}
          </div>
        )}

        {/* Collapsed Trigger Pill Button (Swagger UI Styling with Position Flip) */}
        {!isOpen ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Dock Position Flip Button (Top <-> Bottom) */}
            <button
              onClick={toggleDockPosition}
              title={`Docked to ${dockPosition}. Click to flip to ${dockPosition === 'bottom' ? 'top' : 'bottom'}`}
              style={{
                backgroundColor: '#1b1b1b',
                color: '#49cc90',
                border: '1px solid #49cc90',
                borderRadius: '4px',
                padding: isMobile ? '7px 8px' : '9px 10px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 800,
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.35)',
                lineHeight: 1,
              }}
            >
              ↕
            </button>

            {/* Main Open Console Button */}
            <button
              onClick={() => setIsOpen(true)}
              title="Open Developer API Dashboard"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '6px' : '10px',
                backgroundColor: '#1b1b1b',
                color: '#ffffff',
                padding: isMobile ? '7px 12px' : '9px 16px',
                borderRadius: '4px',
                border: '2px solid #49cc90',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.4)',
                cursor: 'pointer',
                fontSize: isMobile ? '11px' : '12px',
                fontWeight: 700,
                letterSpacing: '0.04em',
                transition: 'transform 0.15s ease',
              }}
            >
              <span
                style={{
                  backgroundColor: '#11281eff',
                  color: '#ffffff',
                  padding: '2px 5px',
                  borderRadius: '3px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  fontWeight: 900,
                }}
              >
                {'</>'}
              </span>
              <span style={{ color: '#cbc818ff', fontWeight: 800 }}>DEV</span>
            </button>
          </div>
        ) : (
          /* Expanded Dashboard Modal (Responsive Bottom-Sheet on Mobile / Floating Card on Desktop) */
          <div
            onWheel={(e) => e.stopPropagation()}
            style={
              isMobile
                ? {
                  width: '100%',
                  maxWidth: '100vw',
                  height: '84vh',
                  maxHeight: '84vh',
                  backgroundColor: '#ffffff',
                  color: '#3b4151',
                  borderRadius: '16px 16px 0 0',
                  borderTop: '3px solid #49cc90',
                  boxShadow: '0 -10px 40px rgba(0, 0, 0, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  overscrollBehavior: 'contain',
                }
                : {
                  width: '460px',
                  maxWidth: 'calc(100vw - 32px)',
                  height: '620px',
                  maxHeight: '85vh',
                  backgroundColor: '#ffffff',
                  color: '#3b4151',
                  borderRadius: '6px',
                  border: '1px solid #d9d9d9',
                  boxShadow: '0 20px 45px rgba(0, 0, 0, 0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  overscrollBehavior: 'contain',
                }
            }
          >
            {/* Header Bar */}
            <div
              style={{
                backgroundColor: '#1b1b1b',
                color: '#ffffff',
                padding: isMobile ? '10px 14px' : '12px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '3px solid #49cc90',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    backgroundColor: '#49cc90',
                    color: '#ffffff',
                    padding: '3px 6px',
                    borderRadius: '3px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    fontWeight: 900,
                  }}
                >
                  {'</>'}
                </span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 800, fontSize: isMobile ? '13px' : '14px', letterSpacing: '0.02em', color: '#49cc90' }}>
                      SparkDuo
                    </span>
                    <span style={{ fontWeight: 600, fontSize: isMobile ? '12px' : '13px', color: '#ffffff' }}>
                      Dev Dashboard
                    </span>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        backgroundColor: '#3b4151',
                        color: '#61affe',
                        padding: '1px 5px',
                        borderRadius: '3px',
                        fontFamily: 'monospace',
                      }}
                    >
                      {isMobile ? 'DEV' : 'API EXPLORER / DEV'}
                    </span>
                  </div>
                  <div style={{ fontSize: '10px', color: '#888888', fontFamily: 'monospace' }}>
                    [ Base URL: http://localhost:5000/api ]
                  </div>
                </div>
              </div>

              {/* Header Action Buttons (Dock Flip + Close) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {!isMobile && (
                  <button
                    onClick={toggleDockPosition}
                    title={`Docked to ${dockPosition}. Click to dock to ${dockPosition === 'bottom' ? 'top' : 'bottom'}`}
                    style={{
                      background: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid #444',
                      color: '#49cc90',
                      borderRadius: '3px',
                      cursor: 'pointer',
                      fontSize: '10px',
                      padding: '3px 7px',
                      fontWeight: 700,
                      fontFamily: 'monospace',
                    }}
                  >
                    ↕ {dockPosition.toUpperCase()}
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#aaaaaa',
                    cursor: 'pointer',
                    fontSize: '18px',
                    lineHeight: 1,
                    padding: '4px',
                  }}
                  title="Close panel"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Subheader: Active Persona Status Bar */}
            <div
              style={{
                backgroundColor: '#fafafa',
                borderBottom: '1px solid #e6e6e6',
                padding: '9px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px',
                flexShrink: 0,
                overflowX: 'auto',
                scrollbarWidth: 'thin',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 'max-content' }}>
                <span style={{ fontWeight: 700, color: '#3b4151' }}>Active Persona:</span>
                {isAuthenticated && user ? (
                  <span style={{ color: '#49cc90', fontWeight: 700, fontFamily: 'monospace' }}>
                    {user.name} ({user.id})
                  </span>
                ) : (
                  <span style={{ color: '#999999', fontStyle: 'italic' }}>Guest (Unauthenticated)</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 'max-content' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    backgroundColor: statusData?.status === 'online' ? '#e8f5e9' : '#ffebee',
                    color: statusData?.status === 'online' ? '#2e7d32' : '#c62828',
                    padding: '2px 6px',
                    borderRadius: '3px',
                  }}
                >
                  ● {statusData?.status === 'online' ? `Online (${pingMs || 8}ms)` : 'Offline'}
                </span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid #e0e0e0',
                backgroundColor: '#f7f7f7',
                fontSize: '11.5px',
                fontWeight: 700,
                flexShrink: 0,
                overflowX: 'auto',
                scrollbarWidth: 'thin',
              }}
            >
              {[
                { id: 'endpoints', label: 'OPERATIONS' },
                { id: 'state', label: 'REDUX STATE' },
                { id: 'accounts', label: 'TEST ACCOUNTS' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    border: 'none',
                    background: activeTab === tab.id ? '#ffffff' : 'transparent',
                    color: activeTab === tab.id ? '#49cc90' : '#6b7280',
                    borderBottom: activeTab === tab.id ? '2px solid #49cc90' : 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Main Body with Dedicated Independent Scroll per Tab */}
            <div
              className="dev-row-scroll"
              onWheel={(e) => e.stopPropagation()}
              style={{
                flex: 1,
                minHeight: 0, // Critical for flexbox overflow scrolling
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                backgroundColor: '#fafafa',
              }}
            >
              {/* TAB 1: Operations (Single-Accordion Open) */}
              {activeTab === 'endpoints' && (
                <>
                  {/* 0. Error Pages & Network Diagnostics (Wrong URL + Offline) */}
                  <div
                    style={{
                      border: '1px solid #ea6c53',
                      backgroundColor: 'rgba(234, 108, 83, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('errorPages')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#d45d43',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          UI TEST
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Error Pages (404 & Offline)
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Heart Beep & Heart Crack
                        </span>
                      </div>
                      <span style={{ color: '#d45d43', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'errorPages' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'errorPages' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #ea6c53',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ fontSize: '11.5px', color: '#555', lineHeight: 1.4 }}>
                          Instantly test and view the custom <strong>Heart Beeping (Wrong URL 404)</strong> and <strong>Heart Crack (No Internet)</strong> pages on your domain.
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          <button
                            onClick={() => {
                              window.dispatchEvent(new CustomEvent('sparkduo:trigger-wrong-url', { detail: { url: '/wrong-url' } }));
                              showFeedback('Triggered Wrong URL 404 Page (Heart Beep)');
                            }}
                            style={{
                              backgroundColor: '#d45d43',
                              color: '#ffffff',
                              border: 'none',
                              padding: '7px 14px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            💓 VIEW WRONG URL (HEART BEEP)
                          </button>
                          <button
                            onClick={() => {
                              window.dispatchEvent(new CustomEvent('sparkduo:simulate-offline', { detail: { offline: true } }));
                              showFeedback('Simulated Offline Mode (Heart Crack)');
                            }}
                            style={{
                              backgroundColor: '#e2a03f',
                              color: '#1a1b20',
                              border: 'none',
                              padding: '7px 14px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            💔 SIMULATE NO INTERNET (HEART CRACK)
                          </button>
                          <button
                            onClick={() => {
                              window.dispatchEvent(new CustomEvent('sparkduo:simulate-offline', { detail: { offline: false } }));
                              window.history.pushState(null, '', '/');
                              window.location.hash = 'home';
                              showFeedback('Restored to Normal (Home)');
                            }}
                            style={{
                              backgroundColor: '#507255',
                              color: '#ffffff',
                              border: 'none',
                              padding: '7px 14px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            ✓ RESTORE NORMAL (HOME)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 1. POST /auth/demo-login */}
                  <div
                    style={{
                      border: '1px solid #61affe',
                      backgroundColor: 'rgba(97, 175, 254, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('demoLogin')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#61affe',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          POST
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          /api/auth/demo-login
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Quick Login (John Doe)
                        </span>
                      </div>
                      <span style={{ color: '#61affe', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'demoLogin' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'demoLogin' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #61affe',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ fontSize: '11.5px', color: '#555' }}>
                          Authenticates single-click as preset dater: <code>john.doe@sparkduo.app</code> / <code>Demo@123</code>.
                        </div>
                        <div>
                          <button
                            onClick={handleDemoLogin}
                            disabled={loadingAction === 'login'}
                            style={{
                              backgroundColor: '#4990e2',
                              color: '#ffffff',
                              border: 'none',
                              padding: '7px 18px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              cursor: 'pointer',
                              letterSpacing: '0.04em',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {loadingAction === 'login' ? 'EXECUTING...' : 'EXECUTE DEMO LOGIN'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. POST /dev/switch-persona */}
                  <div
                    style={{
                      border: '1px solid #61affe',
                      backgroundColor: 'rgba(97, 175, 254, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('switchPersona')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#61affe',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          POST
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          /api/dev/switch-persona
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Change Persona
                        </span>
                      </div>
                      <span style={{ color: '#61affe', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'switchPersona' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'switchPersona' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #61affe',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ fontSize: '11.5px', color: '#555', lineHeight: 1.4 }}>
                          Select a persona or enter a custom ID. Materializes the full user profile and updates your active session:
                        </div>

                        {/* Persona Select Dropdown */}
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', width: '100%' }}>
                          <select
                            value={selectedPersona}
                            onChange={(e) => setSelectedPersona(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              width: '100%',
                              padding: '7px 10px',
                              border: '1px solid #d9d9d9',
                              borderRadius: '4px',
                              fontSize: '12px',
                              fontWeight: 600,
                              fontFamily: 'monospace',
                              backgroundColor: '#fafafa',
                              color: '#3b4151',
                            }}
                          >
                            {personaOptions.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.id}) — {p.role}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => {
                              const p = personaOptions.find((opt) => opt.id === selectedPersona);
                              handleSwitchUser(selectedPersona, p?.name, p?.email);
                            }}
                            disabled={Boolean(loadingAction)}
                            style={{
                              backgroundColor: '#49cc90',
                              color: '#ffffff',
                              border: 'none',
                              padding: '7px 16px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            SWITCH
                          </button>
                        </div>

                        {/* Custom User ID Quick Input */}
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', width: '100%' }}>
                          <input
                            type="text"
                            placeholder="Or custom user ID (e.g. usr_custom_1)"
                            value={customUserId}
                            onChange={(e) => setCustomUserId(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              width: '100%',
                              padding: '6px 10px',
                              border: '1px solid #d9d9d9',
                              borderRadius: '4px',
                              fontSize: '11.5px',
                              fontFamily: 'monospace',
                            }}
                          />
                          <button
                            onClick={() => {
                              if (customUserId.trim()) {
                                handleSwitchUser(customUserId.trim(), customUserId.trim(), `${customUserId.trim()}@sparkduo.app`);
                              }
                            }}
                            disabled={!customUserId.trim() || Boolean(loadingAction)}
                            style={{
                              backgroundColor: '#61affe',
                              color: '#ffffff',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            MINT
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. GET /auth/me */}
                  <div
                    style={{
                      border: '1px solid #49cc90',
                      backgroundColor: 'rgba(73, 204, 144, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('currentUser')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#49cc90',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          GET
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          /api/auth/me
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Session Token & Profile
                        </span>
                      </div>
                      <span style={{ color: '#49cc90', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'currentUser' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'currentUser' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #49cc90',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '11.5px', color: '#555', fontWeight: 600 }}>
                            Active JWT Bearer Token:
                          </span>
                          <button
                            onClick={handleCopyToken}
                            style={{
                              backgroundColor: copiedToken ? '#49cc90' : '#1b1b1b',
                              color: '#ffffff',
                              border: 'none',
                              padding: '4px 10px',
                              borderRadius: '3px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            {copiedToken ? '✓ COPIED' : 'COPY TOKEN'}
                          </button>
                        </div>

                        <pre
                          style={{
                            backgroundColor: '#263238',
                            color: '#80cbc4',
                            padding: '8px 10px',
                            borderRadius: '4px',
                            fontSize: '10.5px',
                            fontFamily: 'monospace',
                            overflowX: 'auto',
                            margin: 0,
                            wordBreak: 'break-all',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {token || localStorage.getItem('sparkduo_token') || '// No token found'}
                        </pre>

                        <div style={{ fontSize: '11.5px', color: '#555', marginTop: '4px', fontWeight: 600 }}>
                          Authenticated Profile:
                        </div>
                        <pre
                          style={{
                            backgroundColor: '#263238',
                            color: '#c3e88d',
                            padding: '8px 10px',
                            borderRadius: '4px',
                            fontSize: '10.5px',
                            fontFamily: 'monospace',
                            overflowX: 'auto',
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {JSON.stringify(user || { message: 'Guest session' }, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* 4. GET /dev/status */}
                  <div
                    style={{
                      border: '1px solid #49cc90',
                      backgroundColor: 'rgba(73, 204, 144, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('systemStatus')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#49cc90',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          GET
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          /api/dev/status
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Runtime Diagnostics
                        </span>
                      </div>
                      <span style={{ color: '#49cc90', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'systemStatus' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'systemStatus' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #49cc90',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '11.5px', color: '#555', fontWeight: 600 }}>Response Body:</span>
                          <button
                            onClick={checkServerStatus}
                            style={{
                              backgroundColor: '#49cc90',
                              color: '#ffffff',
                              border: 'none',
                              padding: '4px 10px',
                              borderRadius: '3px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            PING SERVER
                          </button>
                        </div>

                        <pre
                          style={{
                            backgroundColor: '#263238',
                            color: '#ffcb6b',
                            padding: '8px 10px',
                            borderRadius: '4px',
                            fontSize: '10.5px',
                            fontFamily: 'monospace',
                            overflowX: 'auto',
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {JSON.stringify(statusData || { message: 'Click ping' }, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* 5. DELETE /auth/session */}
                  <div
                    style={{
                      border: '1px solid #f93e3e',
                      backgroundColor: 'rgba(249, 62, 62, 0.08)',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      onClick={() => toggleEndpoint('clearSession')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: '8px',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                        <span
                          style={{
                            backgroundColor: '#f93e3e',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 7px',
                            borderRadius: '3px',
                            fontFamily: 'monospace',
                            flexShrink: 0,
                          }}
                        >
                          DELETE
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'monospace', color: '#3b4151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          /api/auth/session
                        </span>
                        <span style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          Wipe Token & Logout
                        </span>
                      </div>
                      <span style={{ color: '#f93e3e', fontSize: '13px', flexShrink: 0, marginLeft: '6px' }}>
                        {activeEndpoint === 'clearSession' ? '▲' : '▼'}
                      </span>
                    </div>

                    {activeEndpoint === 'clearSession' && (
                      <div
                        style={{
                          padding: '12px',
                          borderTop: '1px solid #f93e3e',
                          backgroundColor: '#ffffff',
                        }}
                      >
                        <button
                          onClick={handleClearSession}
                          style={{
                            backgroundColor: '#f93e3e',
                            color: '#ffffff',
                            border: 'none',
                            padding: '7px 16px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            fontSize: '11.5px',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          EXECUTE LOGOUT
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 6. Quick Tool Links: OpenAPI Docs & Reset Data */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '2px', paddingBottom: '4px', flexShrink: 0 }}>
                    <a
                      href="http://localhost:5000/api/docs"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        border: '1px solid #49cc90',
                        backgroundColor: 'rgba(73, 204, 144, 0.1)',
                        color: '#2e7d32',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        textDecoration: 'none',
                        textAlign: 'center',
                        fontFamily: 'monospace',
                      }}
                    >
                      📖 OPEN API DOCS ↗
                    </a>

                    <button
                      onClick={handleResetData}
                      disabled={loadingAction === 'reset'}
                      style={{
                        border: '1px solid #fca130',
                        backgroundColor: 'rgba(252, 161, 48, 0.1)',
                        color: '#b26a00',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'monospace',
                      }}
                    >
                      🔄 RESET DATA
                    </button>
                  </div>
                </>
              )}

              {/* TAB 2: Redux State Viewer (with Independent Scroll & Copy Button) */}
              {activeTab === 'state' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#3b4151' }}>
                      Live Redux Store Snapshot:
                    </span>
                    <button
                      onClick={handleCopyReduxState}
                      style={{
                        backgroundColor: copiedState ? '#49cc90' : '#1b1b1b',
                        color: '#ffffff',
                        border: 'none',
                        padding: '4px 10px',
                        borderRadius: '3px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedState ? '✓ COPIED' : 'COPY JSON'}
                    </button>
                  </div>
                  <pre
                    style={{
                      backgroundColor: '#263238',
                      color: '#82aaff',
                      padding: '12px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      overflowX: 'auto',
                      margin: 0,
                    }}
                  >
                    {JSON.stringify(reduxState, null, 2)}
                  </pre>
                </div>
              )}

              {/* TAB 3: Pre-configured Test Accounts (with Independent Scroll) */}
              {activeTab === 'accounts' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: 0 }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#3b4151' }}>
                    Seeded Dater Profiles (Password: <code style={{ color: '#49cc90' }}>Demo@123</code>):
                  </div>

                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                  >
                    {personaOptions.map((acc) => (
                      <div
                        key={acc.id}
                        style={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e0e0e0',
                          borderRadius: '4px',
                          padding: '10px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          overflowX: 'auto',
                          overflowY: 'hidden',
                          scrollbarWidth: 'thin',
                          gap: '12px',
                          flexShrink: 0,
                        }}
                      >
                        <div style={{ minWidth: 'max-content' }}>
                          <div style={{ fontWeight: 700, fontSize: '13px', color: '#3b4151' }}>
                            {acc.name}
                          </div>
                          <div style={{ fontSize: '11px', color: '#6b7280', fontFamily: 'monospace' }}>
                            {acc.email} • ID: {acc.id}
                          </div>
                          <div style={{ fontSize: '10px', color: '#49cc90', fontWeight: 700 }}>
                            {acc.role}
                          </div>
                        </div>

                        <button
                          onClick={() => handleSwitchUser(acc.id, acc.name, acc.email)}
                          style={{
                            backgroundColor: '#49cc90',
                            color: '#ffffff',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '3px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          ACTIVATE
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
