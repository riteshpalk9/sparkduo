import React, { useState, useEffect, useRef } from 'react';

/**
 * NotFoundPage (Wrong URL / 404 Error Page)
 * Features a high-craft rhythmic "Heart Beeping" animation with ECG monitor,
 * audio blip synthesis via Web Audio API, and helpful navigation options.
 */
export default function NotFoundPage({ currentPath = '', onReturnHome, onNavigate }) {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [bpm, setBpm] = useState(74);
  const [copied, setCopied] = useState(false);
  const audioCtxRef = useRef(null);

  // Synthesize cardiac monitor blip using Web Audio API
  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // High pitch monitor blip
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Audio autoplay policy fallback
    }
  };

  // Subtle fluctuation in simulated heart rate
  useEffect(() => {
    const interval = setInterval(() => {
      setBpm(prev => {
        const delta = Math.floor(Math.random() * 5) - 2;
        return Math.min(88, Math.max(68, prev + delta));
      });
      playBeep();
    }, 1200);

    return () => {
      clearInterval(interval);
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch { }
      }
    };
  }, [soundEnabled]);

  const displayUrl = typeof window !== 'undefined'
    ? (window.location.origin + (currentPath || window.location.pathname + window.location.hash))
    : (currentPath || 'https://sparkduo.com/wrong-url');

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(displayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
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
      {/* Background Ambient Glow Circles */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '15%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '540px',
          height: '540px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(212, 93, 67, 0.08) 0%, rgba(247, 226, 75, 0.04) 50%, transparent 75%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Main 404 Container Card */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: '680px',
          width: '100%',
          backgroundColor: 'var(--surface, #FFFFFF)',
          borderRadius: '32px',
          border: '1px solid var(--border, #E8E5DD)',
          boxShadow: '0 20px 48px -12px rgba(31, 26, 18, 0.08), 0 4px 12px -2px rgba(31, 26, 18, 0.04)',
          padding: '48px 36px 40px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Status Eyebrow Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(212, 93, 67, 0.09)',
            color: '#D45D43',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: '28px',
            border: '1px solid rgba(212, 93, 67, 0.2)',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#D45D43',
              boxShadow: '0 0 8px #D45D43',
              animation: 'spark-dot-pulse 1.2s infinite ease-in-out',
            }}
          />
          <span>404 // FREQUENCY NOT FOUND</span>
        </div>

        {/* ── HEART BEEPING VISUAL MONITOR ── */}
        <div
          style={{
            position: 'relative',
            width: '260px',
            height: '200px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '24px',
          }}
        >
          {/* Outer Sonar Radar Ripple Rings */}
          <div
            style={{
              position: 'absolute',
              width: '180px',
              height: '180px',
              borderRadius: '50%',
              border: '2px solid rgba(212, 93, 67, 0.3)',
              animation: 'sonar-ping 2.4s cubic-bezier(0, 0.2, 0.8, 1) infinite',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: '180px',
              height: '180px',
              borderRadius: '50%',
              border: '2px solid rgba(247, 226, 75, 0.4)',
              animation: 'sonar-ping 2.4s cubic-bezier(0, 0.2, 0.8, 1) infinite 1.2s',
              pointerEvents: 'none',
            }}
          />

          {/* Cardiac Monitor Grid Frame */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '20px',
              background: 'linear-gradient(145deg, rgba(31, 26, 18, 0.03), rgba(31, 26, 18, 0.01))',
              border: '1px solid rgba(212, 93, 67, 0.15)',
              overflow: 'hidden',
            }}
          >
            {/* Monitor Scan Grid Lines */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `
                  linear-gradient(to right, rgba(212, 93, 67, 0.05) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(212, 93, 67, 0.05) 1px, transparent 1px)
                `,
                backgroundSize: '16px 16px',
              }}
            />

            {/* Glowing ECG Waveform Line */}
            <svg
              viewBox="0 0 260 80"
              style={{
                position: 'absolute',
                bottom: '14px',
                left: 0,
                width: '100%',
                height: '70px',
                pointerEvents: 'none',
              }}
            >
              {/* Baseline faint track */}
              <path
                d="M 0,40 L 45,40 L 55,40 L 65,34 L 75,44 L 85,40 L 95,40 L 105,10 L 115,70 L 125,40 L 135,40 L 148,32 L 160,40 L 260,40"
                fill="none"
                stroke="rgba(212, 93, 67, 0.25)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Animated Glowing ECG Pulse Trace */}
              <path
                d="M 0,40 L 45,40 L 55,40 L 65,34 L 75,44 L 85,40 L 95,40 L 105,10 L 115,70 L 125,40 L 135,40 L 148,32 L 160,40 L 260,40"
                fill="none"
                stroke="#D45D43"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="260"
                strokeDashoffset="260"
                style={{
                  filter: 'drop-shadow(0 0 6px rgba(212, 93, 67, 0.8))',
                  animation: 'ecg-sweep 1.2s cubic-bezier(0.4, 0, 0.2, 1) infinite',
                }}
              />
            </svg>

            {/* Monitor HUD Data in Top Corners */}
            <div
              style={{
                position: 'absolute',
                top: '10px',
                left: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontFamily: 'monospace',
                color: 'var(--muted, #544D40)',
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: '#507255',
                  boxShadow: '0 0 6px #507255',
                }}
              />
              <span>RHYTHM // {bpm} BPM</span>
            </div>

            <div
              style={{
                position: 'absolute',
                top: '10px',
                right: '12px',
                fontSize: '11px',
                fontFamily: 'monospace',
                color: '#D45D43',
                fontWeight: 700,
              }}
            >
              VITAL: SEARCHING
            </div>
          </div>

          {/* The Beeping Heart (Rhythmic Animated SVG) */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              animation: 'heart-lub-dub 1.2s infinite ease-in-out',
              cursor: 'pointer',
              filter: 'drop-shadow(0 8px 24px rgba(212, 93, 67, 0.35))',
            }}
            onClick={() => {
              setSoundEnabled(prev => !prev);
              playBeep();
            }}
            title="Click to toggle cardiac monitor beeps"
          >
            <svg
              width="88"
              height="80"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="heartGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EA6C53" />
                  <stop offset="60%" stopColor="#D45D43" />
                  <stop offset="100%" stopColor="#8A2338" />
                </linearGradient>
                <linearGradient id="innerGlow" x1="12" y1="4" x2="12" y2="20" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFF176" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#D45D43" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Heart Body */}
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="url(#heartGradient)"
              />

              {/* Soft Inner Highlight */}
              <path
                d="M12 5.5c-1.2-1.5-3-2-4.5-2C5 3.5 3.5 5 3.5 7.2c0 2.8 2.5 5.3 6.8 9.2l1.7 1.5 1.7-1.5c4.3-3.9 6.8-6.4 6.8-9.2 0-2.2-1.5-3.7-4-3.7-1.5 0-3.3.5-4.5 2z"
                fill="url(#innerGlow)"
                opacity="0.35"
              />

              {/* Heart Pulse Waves */}
              <circle cx="12" cy="10" r="3" fill="#FFF3B0" opacity="0.9">
                <animate attributeName="r" values="2;5;2" dur="1.2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.2s" repeatCount="indefinite" />
              </circle>
            </svg>
          </div>
        </div>

        {/* Audio Beep Switch Control */}
        <button
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) playBeep();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: soundEnabled ? 'rgba(80, 114, 85, 0.12)' : 'var(--tint, #F0EEE8)',
            border: soundEnabled ? '1px solid #507255' : '1px solid var(--border, #E8E5DD)',
            color: soundEnabled ? '#507255' : 'var(--muted, #544D40)',
            padding: '6px 14px',
            borderRadius: '9999px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: '20px',
            transition: 'all 160ms ease',
          }}
        >
          <span>{soundEnabled ? '🔊 Heart Audio Beep: ON' : '🔈 Heart Audio Beep: Muted'}</span>
          <span style={{ fontSize: '10px', opacity: 0.8 }}>(Click to {soundEnabled ? 'mute' : 'listen'})</span>
        </button>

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
          This Spark Couldn't Find Its Match.
        </h1>

        {/* Narrative Description */}
        <p
          style={{
            fontSize: '15px',
            color: 'var(--muted, #544D40)',
            maxWidth: '520px',
            lineHeight: 1.6,
            margin: '0 0 24px',
          }}
        >
          The link or address you requested does not exist on our domain, was retired, or was mistyped. In intentional dating, wrong turns happen — let’s guide your heart back to familiar ground.
        </p>

        {/* Bad URL Chip with Copy Option */}
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            backgroundColor: 'var(--bg, #FAF9F6)',
            border: '1px dashed var(--border, #E8E5DD)',
            borderRadius: '16px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '32px',
          }}
        >
          <div
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontFamily: 'monospace',
              fontSize: '12.5px',
              color: '#D45D43',
              textAlign: 'left',
            }}
          >
            {displayUrl}
          </div>
          <button
            onClick={handleCopyUrl}
            style={{
              flexShrink: 0,
              backgroundColor: 'var(--surface, #FFFFFF)',
              border: '1px solid var(--border, #E8E5DD)',
              borderRadius: '8px',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--ink, #1F1A12)',
              cursor: 'pointer',
            }}
          >
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        </div>

        {/* Primary Action Buttons */}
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
            onClick={() => {
              if (onReturnHome) onReturnHome();
              else {
                window.location.hash = 'home';
                window.history.pushState(null, '', '/');
              }
            }}
            style={{
              backgroundColor: '#F7E24B',
              color: '#1F1A12',
              fontWeight: 700,
              fontSize: '15px',
              padding: '13px 28px',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 8px 24px -4px rgba(247, 226, 75, 0.45)',
              transition: 'transform 140ms ease, box-shadow 140ms ease',
            }}
            onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            Return to Safety (Home)
          </button>

          <button
            onClick={() => {
              if (onNavigate) onNavigate('duo');
              else {
                window.location.hash = 'duo';
                window.history.pushState(null, '', '/');
              }
            }}
            style={{
              backgroundColor: 'transparent',
              color: 'var(--ink, #1F1A12)',
              fontWeight: 600,
              fontSize: '15px',
              padding: '12px 24px',
              borderRadius: '9999px',
              border: '1px solid var(--border, #E8E5DD)',
              cursor: 'pointer',
              transition: 'background-color 140ms ease',
            }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--tint, #F0EEE8)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            Find My Matches
          </button>

          <button
            onClick={() => window.history.back()}
            style={{
              backgroundColor: 'transparent',
              color: 'var(--muted, #544D40)',
              fontWeight: 500,
              fontSize: '14px',
              padding: '12px 18px',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            ← Previous Page
          </button>
        </div>

        {/* Quick Recommended Destinations */}
        <div
          style={{
            borderTop: '1px solid var(--border, #E8E5DD)',
            paddingTop: '20px',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted, #544D40)', fontWeight: 600 }}>
            Or jump straight to:
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
            {[
              { label: 'Sunday Duo', tab: 'duo' },
              { label: 'Swipe Deck', tab: 'deck' },
              { label: 'Messages & Matches', tab: 'matches' },
              { label: 'My Profile', tab: 'profile' },
            ].map(item => (
              <button
                key={item.tab}
                onClick={() => {
                  if (onNavigate) onNavigate(item.tab);
                  else {
                    window.location.hash = item.tab;
                    window.history.pushState(null, '', '/');
                  }
                }}
                style={{
                  backgroundColor: 'var(--tint, #F0EEE8)',
                  color: 'var(--ink, #1F1A12)',
                  border: '1px solid var(--border, #E8E5DD)',
                  borderRadius: '12px',
                  padding: '6px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Animation Styles */}
      <style>{`
        @keyframes heart-lub-dub {
          0% { transform: scale(1); }
          12% { transform: scale(1.15); }
          22% { transform: scale(1.03); }
          34% { transform: scale(1.22); }
          55% { transform: scale(1); }
          100% { transform: scale(1); }
        }

        @keyframes ecg-sweep {
          0% { stroke-dashoffset: 260; }
          60% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -260; }
        }

        @keyframes sonar-ping {
          0% { transform: scale(0.7); opacity: 0.8; }
          70% { transform: scale(1.4); opacity: 0.1; }
          100% { transform: scale(1.7); opacity: 0; }
        }

        @keyframes spark-dot-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(0.75); }
        }
      `}</style>
    </div>
  );
}

