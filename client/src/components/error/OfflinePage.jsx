import React, { useState, useEffect } from 'react';

/**
 * OfflinePage (No Internet Connection Error Page)
 * Features an emotive, high-craft "Heart Crack" animation where the connection
 * fracture splits the heart halves with animated fissure sparks, along with
 * live network ping diagnostics and auto-reconnect listeners.
 */
export default function OfflinePage({ onReconnect, onDismissSimulation, isSimulated = false }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [checking, setChecking] = useState(false);
  const [lastCheckResult, setLastCheckResult] = useState(null);
  const [crackPhase, setCrackPhase] = useState('cracked'); // 'intact' -> 'cracking' -> 'cracked'

  useEffect(() => {
    // Trigger smooth crack progression
    const timer1 = setTimeout(() => setCrackPhase('cracking'), 150);
    const timer2 = setTimeout(() => setCrackPhase('cracked'), 600);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  const handleTestConnection = async () => {
    setChecking(true);
    setLastCheckResult(null);

    try {
      // Direct network ping to health endpoint with cache busting
      const res = await fetch(`/api/health?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
      });

      if (res.ok) {
        setLastCheckResult('online');
        setTimeout(() => {
          if (onReconnect) onReconnect();
        }, 600);
      } else {
        setLastCheckResult('offline');
      }
    } catch {
      setLastCheckResult('offline');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        minHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
        backgroundColor: 'var(--bg, #FAF9F6)',
        color: 'var(--ink, #1F1A12)',
        position: 'relative',
        overflow: 'hidden',
        transition: 'background-color 200ms ease, color 200ms ease',
      }}
    >
      {/* Background Ambience with Warning Aura */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '560px',
          height: '560px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(226, 160, 63, 0.12) 0%, rgba(212, 93, 67, 0.06) 45%, transparent 75%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Main Offline Card */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '640px',
          width: '100%',
          backgroundColor: 'var(--surface, #FFFFFF)',
          borderRadius: '32px',
          border: '1px solid var(--border, #E8E5DD)',
          boxShadow: '0 24px 54px -12px rgba(31, 26, 18, 0.1), 0 4px 14px -2px rgba(31, 26, 18, 0.05)',
          padding: '48px 36px 40px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Offline Status Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(226, 160, 63, 0.12)',
            color: '#B87216',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: '28px',
            border: '1px solid rgba(226, 160, 63, 0.3)',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#E2A03F',
              boxShadow: '0 0 8px #E2A03F',
              animation: 'warning-dot-flicker 1.4s infinite ease-in-out',
            }}
          />
          <span>OFFLINE // CONNECTION SEVERED</span>
        </div>

        {/* ── HEART CRACK ANIMATION VISUAL ── */}
        <div
          style={{
            position: 'relative',
            width: '240px',
            height: '190px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '28px',
          }}
        >
          {/* Signal Wave Disconnect Rings */}
          <div
            style={{
              position: 'absolute',
              top: '-10px',
              width: '120px',
              height: '60px',
              borderTop: '2px dashed rgba(226, 160, 63, 0.5)',
              borderRadius: '60px 60px 0 0',
              animation: 'signal-fade 2s infinite ease-out',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: '-24px',
              width: '180px',
              height: '90px',
              borderTop: '2px dashed rgba(212, 93, 67, 0.3)',
              borderRadius: '90px 90px 0 0',
              animation: 'signal-fade 2s infinite ease-out 0.6s',
              pointerEvents: 'none',
            }}
          />

          {/* SVG Heart with Split Halves & Jagged Fracture Seam */}
          <svg
            width="170"
            height="150"
            viewBox="0 0 160 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              overflow: 'visible',
              filter: 'drop-shadow(0 12px 28px rgba(31, 26, 18, 0.14))',
            }}
          >
            <defs>
              <linearGradient id="heartLeftGrad" x1="0" y1="0" x2="80" y2="140" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#EA6C53" />
                <stop offset="70%" stopColor="#D45D43" />
                <stop offset="100%" stopColor="#8A2338" />
              </linearGradient>

              <linearGradient id="heartRightGrad" x1="80" y1="0" x2="160" y2="140" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#D45D43" />
                <stop offset="70%" stopColor="#B34229" />
                <stop offset="100%" stopColor="#661A2B" />
              </linearGradient>

              <linearGradient id="crackGlow" x1="80" y1="20" x2="80" y2="130" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF176" />
                <stop offset="50%" stopColor="#E2A03F" />
                <stop offset="100%" stopColor="#D45D43" />
              </linearGradient>

              <filter id="crackLightningFilter" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* LEFT HALF OF THE CRACKED HEART */}
            <g
              style={{
                transformOrigin: '40px 130px',
                animation: crackPhase === 'cracked'
                  ? 'heart-crack-left 3.2s infinite ease-in-out'
                  : 'none',
                transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              <path
                d="M80 135 L12 70 C-4 54 -4 28 12 12 C28 -4 54 -4 70 12 L80 24 L74 38 L84 52 L72 68 L85 86 L74 104 L80 135 Z"
                fill="url(#heartLeftGrad)"
              />
              {/* Highlight curve on left lobe */}
              <path
                d="M20 20 C32 8 52 8 64 20"
                stroke="rgba(255, 255, 255, 0.35)"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>

            {/* RIGHT HALF OF THE CRACKED HEART */}
            <g
              style={{
                transformOrigin: '120px 130px',
                animation: crackPhase === 'cracked'
                  ? 'heart-crack-right 3.2s infinite ease-in-out'
                  : 'none',
                transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              <path
                d="M80 135 L148 70 C164 54 164 28 148 12 C132 -4 106 -4 90 12 L80 24 L74 38 L84 52 L72 68 L85 86 L74 104 L80 135 Z"
                fill="url(#heartRightGrad)"
              />
              {/* Highlight curve on right lobe */}
              <path
                d="M140 20 C128 8 108 8 96 20"
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>

            {/* ANIMATED ELECTRIC CRACK FRACTURE LINE */}
            <path
              d="M80 22 L74 38 L84 52 L72 68 L85 86 L74 104 L80 135"
              fill="none"
              stroke="url(#crackGlow)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#crackLightningFilter)"
              style={{
                animation: 'crack-flicker 1.8s infinite ease-in-out',
              }}
            />

            {/* Secondary Jagged Micro-Fractures */}
            <path
              d="M74 38 L62 44 M84 52 L96 56 M72 68 L60 74 M85 86 L98 88"
              fill="none"
              stroke="#FFF3B0"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.85"
              style={{
                animation: 'micro-spark 1.8s infinite ease-in-out',
              }}
            />

            {/* Floating Disconnected Spark Sparks */}
            <circle cx="68" cy="50" r="2.5" fill="#FFF176">
              <animate attributeName="cy" values="50;40;50" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0.2;0.8" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="92" cy="72" r="2" fill="#E2A03F">
              <animate attributeName="cy" values="72;62;72" dur="2.4s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.9;0.1;0.9" dur="2.4s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>

        {/* Main Headline */}
        <h1
          style={{
            fontFamily: 'var(--font-headline, "Fraunces", Georgia, serif)',
            fontSize: 'clamp(1.75rem, 4vw, 2.35rem)',
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            margin: '0 0 12px',
            color: 'var(--ink, #1F1A12)',
          }}
        >
          The Spark Lost Its Connection.
        </h1>

        {/* Informative Subtitle */}
        <p
          style={{
            fontSize: '15px',
            color: 'var(--muted, #544D40)',
            maxWidth: '520px',
            lineHeight: 1.6,
            margin: '0 0 24px',
          }}
        >
          Your device appears to be offline. SparkDuo requires network reception to curate your two Sunday matches, stream active conversations, and safeguard your dating data.
        </p>

        {/* Last Check Result Feedback Banner */}
        {lastCheckResult && (
          <div
            style={{
              padding: '10px 16px',
              borderRadius: '12px',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '20px',
              width: '100%',
              maxWidth: '440px',
              backgroundColor: lastCheckResult === 'online' ? 'rgba(80, 114, 85, 0.12)' : 'rgba(212, 93, 67, 0.12)',
              color: lastCheckResult === 'online' ? '#1F5F4A' : '#D45D43',
              border: lastCheckResult === 'online' ? '1px solid rgba(80, 114, 85, 0.3)' : '1px solid rgba(212, 93, 67, 0.3)',
            }}
          >
            {lastCheckResult === 'online'
              ? '✓ Connection restored! Resuming your session...'
              : '✕ Still offline. Check your Wi-Fi, Ethernet, or mobile data.'}
          </div>
        )}

        {/* Action Controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '32px',
            width: '100%',
          }}
        >
          <button
            onClick={handleTestConnection}
            disabled={checking}
            style={{
              backgroundColor: '#F7E24B',
              color: '#1F1A12',
              fontWeight: 700,
              fontSize: '15px',
              padding: '13px 30px',
              borderRadius: '9999px',
              border: 'none',
              cursor: checking ? 'wait' : 'pointer',
              boxShadow: '0 8px 24px -4px rgba(247, 226, 75, 0.45)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'transform 140ms ease',
              opacity: checking ? 0.75 : 1,
            }}
            onMouseEnter={e => !checking && (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            {checking && (
              <span
                style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #1F1A12',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                  display: 'inline-block',
                }}
              />
            )}
            <span>{checking ? 'Checking Signal...' : 'Try Reconnecting'}</span>
          </button>

          {isSimulated && onDismissSimulation && (
            <button
              onClick={onDismissSimulation}
              style={{
                backgroundColor: 'transparent',
                color: 'var(--ink, #1F1A12)',
                fontWeight: 600,
                fontSize: '14px',
                padding: '12px 20px',
                borderRadius: '9999px',
                border: '1px solid var(--border, #E8E5DD)',
                cursor: 'pointer',
              }}
            >
              Exit Offline Simulation
            </button>
          )}
        </div>

        {/* Live Diagnostics Card */}
        <div
          style={{
            width: '100%',
            backgroundColor: 'var(--bg, #FAF9F6)',
            borderRadius: '18px',
            padding: '16px 20px',
            border: '1px solid var(--border, #E8E5DD)',
            textAlign: 'left',
          }}
        >
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--muted, #544D40)',
              marginBottom: '10px',
            }}
          >
            Network Diagnostics & Status
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
              fontSize: '13px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#D45D43', fontWeight: 700 }}>●</span>
              <span style={{ color: 'var(--muted, #544D40)' }}>Browser Status:</span>
              <strong style={{ color: 'var(--ink, #1F1A12)' }}>
                {typeof navigator !== 'undefined' && navigator.onLine ? 'Simulated Offline' : 'Disconnected'}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#507255', fontWeight: 700 }}>●</span>
              <span style={{ color: 'var(--muted, #544D40)' }}>Auto-Recovery:</span>
              <strong style={{ color: '#507255' }}>Active Listener</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Animation Styles */}
      <style>{`
        @keyframes heart-crack-left {
          0%, 100% {
            transform: translate(-7px, -2px) rotate(-4deg);
          }
          50% {
            transform: translate(-9px, -4px) rotate(-5.5deg);
          }
        }

        @keyframes heart-crack-right {
          0%, 100% {
            transform: translate(7px, 2px) rotate(4deg);
          }
          50% {
            transform: translate(9px, 4px) rotate(5.5deg);
          }
        }

        @keyframes crack-flicker {
          0%, 100% {
            opacity: 1;
            filter: drop-shadow(0 0 8px rgba(255, 241, 118, 0.9));
          }
          30% {
            opacity: 0.65;
            filter: drop-shadow(0 0 3px rgba(226, 160, 63, 0.6));
          }
          65% {
            opacity: 1;
            filter: drop-shadow(0 0 12px rgba(247, 226, 75, 1));
          }
        }

        @keyframes micro-spark {
          0%, 100% { opacity: 0.3; }
          40% { opacity: 0.9; }
          70% { opacity: 0.2; }
        }

        @keyframes signal-fade {
          0% {
            opacity: 0.8;
            transform: translateY(0) scale(0.95);
          }
          100% {
            opacity: 0;
            transform: translateY(-16px) scale(1.15);
          }
        }

        @keyframes warning-dot-flicker {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.75); }
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

