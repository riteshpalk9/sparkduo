import React, { useEffect } from 'react';
import {
  X,
  User,
  Settings,
  Sliders,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  LogIn,
  Heart,
  Layers,
  HelpCircle,
  Smartphone,
  Download,
} from '@/icons';

export default function NavDrawer({
  isOpen,
  onClose,
  direction = 'right',
  user,
  activeTab,
  setActiveTab,
  theme = 'light',
  onToggleTheme,
  onLogout,
  onOpenAuth,
}) {
  const isRight = direction !== 'left';

  // Lock background scrolling and attach ESC listener when drawer is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleNav = (tab) => {
    if (setActiveTab) setActiveTab(tab);
    onClose();
  };

  const [installPrompt, setInstallPrompt] = React.useState(null);
  const [isInstalled, setIsInstalled] = React.useState(false);

  // Developer Console controls for development mode
  const isDev = import.meta.env.VITE_ENABLE_DEV_CONSOLE === 'true' || import.meta.env.DEV;
  const [devButtonVisible, setDevButtonVisible] = React.useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('sparkduo_dev_button_visible');
    return saved !== null ? saved === 'true' : true;
  });

  const handleToggleDevButton = () => {
    const nextVal = !devButtonVisible;
    setDevButtonVisible(nextVal);
    try {
      localStorage.setItem('sparkduo_dev_button_visible', String(nextVal));
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('sparkduo:toggle_dev_button', { detail: { visible: nextVal } }));
  };

  useEffect(() => {
    const handleSync = (e) => {
      if (typeof e.detail?.visible === 'boolean') {
        setDevButtonVisible(e.detail.visible);
      }
    };
    window.addEventListener('sparkduo:toggle_dev_button', handleSync);
    return () => window.removeEventListener('sparkduo:toggle_dev_button', handleSync);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsInstalled(true);
    }

    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setIsInstalled(true);
      }
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      if (isIOS) {
        alert('To install SparkDuo on your device:\n1. Tap the Share button at the bottom of Safari.\n2. Tap "Add to Home Screen".');
      } else {
        alert('SparkDuo can be installed on your device!\nOn Chrome/Edge, look for the install icon in your address bar or browser menu.');
      }
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(26, 27, 32, 0.45)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? 'auto' : 'none',
        transition: 'opacity 0.25s ease',
      }}
      onClick={onClose}
      aria-hidden={!isOpen}
    >
      <aside
        style={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          [isRight ? 'right' : 'left']: 0,
          width: 'min(86vw, 360px)',
          height: '100%',
          backgroundColor: 'var(--surface)',
          [isRight ? 'borderLeft' : 'borderRight']: '1px solid var(--border)',
          boxShadow: isRight
            ? '-12px 0 36px rgba(26, 27, 32, 0.16)'
            : '12px 0 36px rgba(26, 27, 32, 0.16)',
          display: 'flex',
          flexDirection: 'column',
          transform: isOpen
            ? 'translateX(0)'
            : isRight
            ? 'translateX(100%)'
            : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          overscrollBehavior: 'contain',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Side menu"
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--tint)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/logo/sparkduo_logo.png"
              alt="SparkDuo"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                boxShadow: 'var(--shadow-lemon)',
              }}
            />
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-headline)',
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  color: 'var(--ink)',
                  display: 'block',
                  lineHeight: 1.1,
                }}
              >
                SparkDuo
              </span>
              <span
                style={{
                  fontSize: '0.62rem',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  fontWeight: 600,
                }}
              >
                Menu & Settings
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Drawer Body (Scrollable) */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          {/* Account Profile Card if logged in */}
          {user ? (
            <div
              onClick={() => handleNav('profile')}
              style={{
                backgroundColor: 'var(--tint)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <img
                src={user.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80'}
                alt={user.name}
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--lemon)',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-headline)',
                    fontSize: '0.98rem',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.name}
                </h4>
                <p
                  style={{
                    margin: '2px 0 0',
                    fontSize: '0.75rem',
                    color: 'var(--muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.email}
                </p>
                <div style={{ marginTop: '6px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: 'var(--partner)',
                      backgroundColor: 'var(--surface)',
                      padding: '2px 8px',
                      borderRadius: 'var(--r-pill)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <Sparkles size={11} />
                    <span>{Math.round(user.calibrationProgress || 88)}% Taste Calibrated</span>
                  </span>
                </div>
              </div>
              <ChevronRight size={18} color="var(--muted)" />
            </div>
          ) : (
            <div
              style={{
                backgroundColor: 'var(--tint)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontFamily: 'var(--font-headline)', fontSize: '0.95rem', fontWeight: 800, color: 'var(--ink)' }}>
                  Welcome to SparkDuo
                </h4>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'var(--muted)', lineHeight: 1.4 }}>
                  Intentional dating with 2 curated introductions every 7 days.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button
                  onClick={() => {
                    if (onOpenAuth) onOpenAuth(false);
                    onClose();
                  }}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'var(--lemon)',
                    color: '#10261E',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(247, 226, 75, 0.3)',
                  }}
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    if (onOpenAuth) onOpenAuth(true);
                    onClose();
                  }}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 'var(--r-pill)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--ink)',
                    border: '1px solid var(--border)',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  Join SparkDuo
                </button>
              </div>
            </div>
          )}

          {/* Quick Menu Section */}
          <div>
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: '8px',
                paddingLeft: '4px',
              }}
            >
              Account & Controls
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {/* Account / Profile Item */}
              {user && (
                <button
                  onClick={() => handleNav('profile')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: activeTab === 'profile' ? 'var(--tint)' : 'transparent',
                    color: 'var(--ink)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--tint)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ink)',
                      }}
                    >
                      <User size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>Account & Profile</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Bio, photos, & city details</div>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--muted)" />
                </button>
              )}

              {/* Settings / Intentional Preferences Item */}
              {user && (
                <button
                  onClick={() => handleNav('profile')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: 'var(--ink)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--tint)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ink)',
                      }}
                    >
                      <Sliders size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>Operating Mode & Preferences</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Duo-Focus vs Hybrid mode</div>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--muted)" />
                </button>
              )}

              {/* Theme Toggle Item */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  backgroundColor: 'transparent',
                  color: 'var(--ink)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--tint)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--ink)',
                    }}
                  >
                    {theme === 'dark' ? <Moon size={16} color="#F7E24B" /> : <Sun size={16} />}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>Interface Appearance</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                      Current: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                    </div>
                  </div>
                </div>

                <button
                  onClick={onToggleTheme}
                  aria-label="Toggle theme"
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--ink)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {theme === 'dark' ? <Sun size={13} color="#F7E24B" /> : <Moon size={13} />}
                  <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
              </div>

              {/* Install App / Add to Home Screen */}
              {!isInstalled && (
                <button
                  onClick={handleInstallApp}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: '1px solid var(--lemon)',
                    backgroundColor: 'var(--tint)',
                    color: 'var(--ink)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--lemon)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#10261E',
                        boxShadow: 'var(--shadow-lemon)',
                      }}
                    >
                      <Smartphone size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>Install SparkDuo App</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Add to Home Screen / Desktop</div>
                    </div>
                  </div>
                  <Download size={16} color="var(--ink)" />
                </button>
              )}

              {/* The Spark Journal (Editorial) */}
              <button
                onClick={() => handleNav('editorial')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(212, 93, 67, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#D45D43',
                      fontSize: '15px',
                    }}
                  >
                    📖
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>The Spark Journal</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Slow romance essays & culture</div>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--muted)" />
              </button>

              {/* Safety & Intentional Guidelines */}
              <button
                onClick={() => handleNav('safety')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--tint)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--ink)',
                    }}
                  >
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>Safety Guidelines</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Mutual respect & verified dates</div>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--muted)" />
              </button>

              {/* Help & Support Concierge */}
              <button
                onClick={() => handleNav('support')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: 'var(--ink)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(31, 95, 74, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#1F5F4A',
                      fontSize: '15px',
                    }}
                  >
                    💬
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>Help & Concierge</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>FAQ, date support & contact</div>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--muted)" />
              </button>

              {/* Developer Console Controls (Visible in Development Mode) */}
              {isDev && (
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: '14px',
                    marginTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: '#2e7d32',
                      paddingLeft: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span style={{ fontFamily: 'monospace' }}>{'{...}'}</span>
                    <span>Developer Tools</span>
                  </div>

                  {/* Toggle Floating Console Button ON / OFF */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--tint)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          backgroundColor: devButtonVisible ? 'rgba(73, 204, 144, 0.2)' : 'var(--surface)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: devButtonVisible ? '#2e7d32' : 'var(--muted)',
                          fontFamily: 'monospace',
                          fontWeight: 800,
                          fontSize: '12px',
                        }}
                      >
                        {'{ }'}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>Floating Dev Pill</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>
                          {devButtonVisible ? 'Visible on screen' : 'Hidden from screen'}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleToggleDevButton}
                      style={{
                        padding: '5px 12px',
                        borderRadius: 'var(--r-pill)',
                        border: '1px solid var(--border)',
                        backgroundColor: devButtonVisible ? '#49cc90' : 'var(--surface)',
                        color: devButtonVisible ? '#ffffff' : 'var(--muted)',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {devButtonVisible ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Direct Launch Button */}
                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('sparkduo:open_dev_console'));
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      border: '1px solid #49cc90',
                      backgroundColor: 'rgba(73, 204, 144, 0.1)',
                      color: 'var(--ink)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          backgroundColor: '#49cc90',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ffffff',
                          fontWeight: 800,
                          fontSize: '12px',
                        }}
                      >
                        ⚡
                      </div>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1b5e20' }}>Open Dev Console</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>API explorer & persona switch</div>
                      </div>
                    </div>
                    <ChevronRight size={16} color="#1b5e20" />
                  </button>
                </div>
              )}

              {/* Logout Option (if logged in) */}
              {user && (
                <button
                  onClick={() => {
                    if (onLogout) onLogout();
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: 'var(--burg)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    textAlign: 'left',
                    marginTop: '8px',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--burg-tint)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--burg)',
                    }}
                  >
                    <LogOut size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>Log Out</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>End your session on this device</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer with break line, logo, and user message */}
        <div
          style={{
            flexShrink: 0,
            borderTop: '1px solid var(--border)',
            padding: '18px 24px',
            backgroundColor: 'var(--tint)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <img
            src="/logo/sparkduo_logo.png"
            alt="SparkDuo"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              boxShadow: 'var(--shadow-lemon)',
              flexShrink: 0,
            }}
          />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-headline)',
                fontWeight: 800,
                fontSize: '0.94rem',
                color: 'var(--ink)',
                lineHeight: 1.1,
              }}
            >
              SparkDuo
            </div>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: '0.8rem',
                color: 'var(--muted)',
                fontWeight: 500,
                letterSpacing: '0.01em',
              }}
            >
              Real connection, no games.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
