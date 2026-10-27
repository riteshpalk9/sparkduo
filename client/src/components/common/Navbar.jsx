import React from 'react';
import { Sparkles, Layers, MessageSquare, User, ShieldCheck, Flame, Sliders, LogIn, LogOut, Compass } from 'lucide-react';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  mode, 
  onToggleMode, 
  unreadMatchesCount = 0,
  user,
  onOpenAuth,
  onLogout
}) {
  return (
    <>
      {/* Top Main Navigation Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'rgba(247, 244, 238, 0.94)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid #E5DFD5',
          padding: '10px 16px',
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
          {/* Brand Logo */}
          <div
            onClick={() => setActiveTab('duo')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                backgroundColor: '#D45D43',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 4px 12px rgba(212, 93, 67, 0.3)',
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <span
                style={{
                  fontFamily: 'Fraunces, Georgia, serif',
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  color: '#1A1B20',
                  letterSpacing: '-0.02em',
                }}
              >
                Spark<span style={{ color: '#D45D43' }}>Duo</span>
              </span>
              <div
                style={{
                  fontSize: '0.62rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#63646B',
                  fontWeight: 600,
                  lineHeight: 1,
                }}
              >
                2-Choice Dating
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs (Hidden on mobile) */}
          <nav
            className="hide-on-mobile"
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#EFECE5',
              padding: '4px',
              borderRadius: '9999px',
              border: '1px solid #E5DFD5',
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
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                transition: 'all 0.2s',
                backgroundColor: activeTab === 'duo' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'duo' ? '#D45D43' : '#63646B',
                boxShadow: activeTab === 'duo' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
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
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                transition: 'all 0.2s',
                backgroundColor: activeTab === 'deck' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'deck' ? '#1A1B20' : '#63646B',
                boxShadow: activeTab === 'deck' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                opacity: mode === 'duo_only' ? 0.6 : 1,
              }}
              title={mode === 'duo_only' ? 'Hidden in Duo-Only focus mode' : 'Classic Calibration Deck'}
            >
              <Layers size={16} />
              <span>Swipe Deck</span>
              {mode === 'duo_only' && (
                <span style={{ fontSize: '0.65rem', backgroundColor: '#E5DFD5', padding: '2px 6px', borderRadius: '4px' }}>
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
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                transition: 'all 0.2s',
                backgroundColor: (activeTab === 'matches' || activeTab === 'chat') ? '#FFFFFF' : 'transparent',
                color: (activeTab === 'matches' || activeTab === 'chat') ? '#D45D43' : '#63646B',
                boxShadow: (activeTab === 'matches' || activeTab === 'chat') ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <MessageSquare size={16} />
              <span>Chat & Sparks</span>
              {unreadMatchesCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#D45D43',
                    color: '#FFFFFF',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    width: '18px',
                    height: '18px',
                    borderRadius: '9999px',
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
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                transition: 'all 0.2s',
                backgroundColor: activeTab === 'profile' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'profile' ? '#1A1B20' : '#63646B',
                boxShadow: activeTab === 'profile' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <User size={16} />
              <span>Profile</span>
            </button>

            <button
              onClick={() => setActiveTab('home')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                transition: 'all 0.2s',
                backgroundColor: activeTab === 'home' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'home' ? 'var(--partner)' : '#63646B',
                boxShadow: activeTab === 'home' ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              <Compass size={16} />
              <span>Manifesto</span>
            </button>
          </nav>

          {/* Mode Switcher Pill */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#FFFFFF',
              padding: '5px 12px',
              borderRadius: '9999px',
              border: '1px solid #E5DFD5',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: '0.75rem', color: '#63646B', fontWeight: 600 }}>
              {mode === 'duo_only' ? '🎯 Duo Focus' : '⚖️ Hybrid'}
            </span>
            <button
              onClick={onToggleMode}
              style={{
                padding: '3px 8px',
                borderRadius: '9999px',
                fontSize: '0.7rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: mode === 'duo_only' ? 'rgba(80, 114, 85, 0.15)' : 'rgba(212, 93, 67, 0.12)',
                color: mode === 'duo_only' ? '#507255' : '#D45D43',
                transition: 'all 0.15s ease',
              }}
            >
              {mode === 'duo_only' ? 'Hybrid' : 'Focus'}
            </button>
          </div>

          {/* User Auth Pill / Login Trigger */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <button
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#FFFFFF',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: '1px solid #E5DFD5',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: '#1A1B20',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                }}
              >
                <img
                  src={user.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                  alt={user.name}
                  style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span className="hide-on-mobile">{user.name?.split(' ')[0]}</span>
              </button>
              <button
                onClick={onLogout}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#63646B',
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
            <button
              onClick={onOpenAuth}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#D45D43',
                color: '#FFFFFF',
                padding: '6px 14px',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 700,
                boxShadow: '0 2px 8px rgba(212, 93, 67, 0.25)',
                flexShrink: 0,
              }}
            >
              <LogIn size={14} />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* Floating Bottom Navigation Bar for Mobile Screens (<= 768px) */}
      <nav className="mobile-bottom-bar show-on-mobile">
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
                  backgroundColor: '#D45D43',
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

        <button
          onClick={() => setActiveTab('home')}
          className={`mobile-nav-item ${activeTab === 'home' ? 'active' : ''}`}
        >
          <div className="nav-icon-wrapper">
            <Compass size={18} />
          </div>
          <span>About</span>
        </button>
      </nav>
    </>
  );
}
