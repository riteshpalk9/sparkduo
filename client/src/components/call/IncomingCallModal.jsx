import React, { useRef, useEffect } from 'react';
import { useCall } from '../../context/CallContext';
import { Phone, PhoneOff, Video, Mic, Eye, Sparkles } from 'lucide-react';

export default function IncomingCallModal() {
  const {
    callState,
    callType,
    callerData,
    previewStream,
    acceptCall,
    rejectCall,
  } = useCall();

  const previewVideoRef = useRef(null);

  // Bind live preview stream so user can check their hair & lighting
  useEffect(() => {
    if (previewVideoRef.current && previewStream) {
      previewVideoRef.current.srcObject = previewStream;
    }
    return () => {
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = null;
      }
    };
  }, [previewStream]);

  if (callState !== 'incoming' || !callerData) return null;

  const isVideo = callType === 'video';
  const caller = callerData.callerInfo || {};

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        backgroundColor: 'rgba(26, 27, 32, 0.78)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.25s ease',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: 'var(--surface)',
          borderRadius: '28px',
          border: '1px solid var(--border)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Caller Header Banner */}
        <div
          style={{
            width: '100%',
            padding: '28px 24px 20px',
            backgroundColor: 'var(--tint)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            position: 'relative',
          }}
        >
          {/* Pulsing Avatar Container */}
          <div style={{ position: 'relative', marginBottom: '14px' }}>
            <div
              style={{
                position: 'absolute',
                inset: '-8px',
                borderRadius: '50%',
                backgroundColor: 'var(--lemon)',
                opacity: 0.35,
                animation: 'pulse 1.8s infinite ease-in-out',
              }}
            />
            <img
              src={caller.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80'}
              alt={caller.name}
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                objectFit: 'cover',
                position: 'relative',
                border: '3px solid var(--surface)',
                boxShadow: '0 8px 24px rgba(31, 26, 18, 0.12)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '0px',
                right: '0px',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: isVideo ? 'var(--lemon)' : 'var(--partner)',
                color: isVideo ? 'var(--ink)' : '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--surface)',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              {isVideo ? <Video size={14} /> : <Phone size={14} />}
            </div>
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-headline)',
              fontSize: '1.45rem',
              fontWeight: 800,
              color: 'var(--ink)',
              margin: '0 0 4px',
            }}
          >
            {caller.name}
          </h3>

          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)' }}>
            {caller.profession || 'SparkDuo Calibrated Match'}
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              marginTop: '10px',
              padding: '4px 12px',
              borderRadius: 'var(--r-pill)',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--partner)',
            }}
          >
            <Sparkles size={12} />
            <span>Incoming {isVideo ? 'Video Date' : 'Voice Vibe Check'}...</span>
          </div>
        </div>

        {/* Live Camera "Mirror" Preview (Check your look before answering) */}
        {isVideo && previewStream && (
          <div
            style={{
              width: '100%',
              padding: '16px 24px 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.72rem',
                color: 'var(--muted)',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontWeight: 700,
              }}
            >
              <Eye size={12} />
              <span>Camera Preview (Check your look)</span>
            </div>

            <div
              style={{
                width: '100%',
                height: '140px',
                borderRadius: '16px',
                overflow: 'hidden',
                backgroundColor: '#1A1B20',
                border: '1px solid var(--border)',
                position: 'relative',
              }}
            >
              <video
                ref={previewVideoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)', // Mirror local camera view
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '6px',
                  right: '8px',
                  backgroundColor: 'rgba(0,0,0,0.6)',
                  color: '#FFFFFF',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  fontSize: '0.65rem',
                  fontWeight: 600,
                }}
              >
                You
              </div>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div
          style={{
            width: '100%',
            padding: '22px 24px 28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {/* Accept with Video Button (if video call) */}
          {isVideo && (
            <button
              onClick={() => acceptCall({ audioOnly: false })}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-headline)',
                fontSize: '0.96rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: 'var(--shadow-lemon)',
                transition: 'all 0.15s ease',
              }}
            >
              <Video size={18} />
              <span>Answer with Video Date</span>
            </button>
          )}

          {/* Pick Up Without Video / Audio Only Button */}
          <button
            onClick={() => acceptCall({ audioOnly: true })}
            style={{
              width: '100%',
              padding: '13px',
              borderRadius: 'var(--r-pill)',
              border: isVideo ? '1.5px solid var(--border)' : 'none',
              backgroundColor: isVideo ? 'var(--tint)' : 'var(--lemon)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-headline)',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.15s ease',
            }}
          >
            <Mic size={16} />
            <span>{isVideo ? 'Pick Up Without Video (Audio Only)' : 'Answer Voice Call'}</span>
          </button>

          {/* Decline Button */}
          <button
            onClick={() => rejectCall('declined')}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              backgroundColor: 'var(--burg-tint)',
              color: 'var(--burg)',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.15s ease',
            }}
          >
            <PhoneOff size={16} />
            <span>Decline</span>
          </button>
        </div>
      </div>
    </div>
  );
}

