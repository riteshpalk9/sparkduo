import React, { useRef, useEffect, useState } from 'react';
import { useCall, ICEBREAKER_PROMPTS } from '../../context/CallContext';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  RefreshCw,
  Sparkles,
  ChevronDown,
  Volume2,
  Heart,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';

export default function ActiveCallModal() {
  const {
    currentUser,
    callState,
    callType,
    callerData,
    activeCandidate,
    localStream,
    remoteStream,
    isMicMuted,
    isVideoMuted,
    isRemoteVideoOff,
    isFrontCamera,
    callDuration,
    connectionStatus,
    isSimulatedPeer,
    videoUpgradeRequest,
    isWaitingForUpgradeResponse,
    upgradeStatusMessage,
    respondToVideoUpgrade,
    endCall,
    toggleMute,
    toggleVideo,
    flipCamera,
  } = useCall();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [promptIndex, setPromptIndex] = useState(0);
  const [showPrompts, setShowPrompts] = useState(false);
  const [isLocalFloating, setIsLocalFloating] = useState(true);

  // Bind local stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [localStream, isVideoMuted]);

  // Bind remote stream to audio output
  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play().catch((e) => {
        console.log('[Remote Audio Play] Handled:', e);
      });
    }
  }, [remoteStream, callState]);

  // Bind remote stream to video output
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch((e) => {
        console.log('[Remote Video Play] Handled:', e);
      });
    }
  }, [remoteStream, callState, callType, isVideoMuted, isRemoteVideoOff]);

  if (callState !== 'calling' && callState !== 'connected') {
    return null;
  }

  const partner = activeCandidate || callerData?.callerInfo || {
    name: 'Maya Lin',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    profession: 'Architectural Designer & Ceramicist',
  };

  const myUser = currentUser || (() => {
    try {
      const raw = localStorage.getItem('sparkduo_user');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  })() || {
    name: 'You',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  };

  const isVideo = callType === 'video' && !isVideoMuted;
  const isConnecting = callState === 'calling' || connectionStatus === 'Ringing...' || connectionStatus === 'Connecting...';

  // Format call duration MM:SS
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const nextPrompt = () => {
    setPromptIndex((prev) => (prev + 1) % ICEBREAKER_PROMPTS.length);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2100,
        backgroundColor: '#0F1014',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        animation: 'fadeIn 0.25s ease',
        overflow: 'hidden',
        color: '#FAF9F6',
      }}
    >
      {/* Top Header Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '1200px',
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 10,
          background: 'linear-gradient(to bottom, rgba(15, 16, 20, 0.85), transparent)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img
            src={partner.photo}
            alt={partner.name}
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--lemon)',
            }}
          />
          <div>
            <h4
              style={{
                fontFamily: 'var(--font-headline)',
                fontSize: '1.1rem',
                fontWeight: 800,
                color: '#FAF9F6',
                margin: 0,
              }}
            >
              {partner.name}
            </h4>
            <p style={{ margin: 0, fontSize: '0.74rem', color: '#B0B1B6' }}>
              {isConnecting ? (
                <span style={{ color: 'var(--lemon)' }}>Ringing...</span>
              ) : (
                <span>In-Call • {callType === 'video' ? 'Video Date' : 'Voice Vibe Check'}</span>
              )}
            </p>
          </div>
        </div>

        {/* Call Timer / Status Pill */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            padding: '6px 14px',
            borderRadius: 'var(--r-pill)',
            fontSize: '0.82rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: isConnecting ? '#F7E24B' : '#52C41A',
              display: 'inline-block',
              animation: isConnecting ? 'pulse 1.4s infinite' : 'none',
            }}
          />
          <span>{isConnecting ? 'Calling' : formatDuration(callDuration)}</span>
        </div>
      </div>

      {/* Upgrade to Video Date Status Notification Pill */}
      {upgradeStatusMessage && (
        <div
          style={{
            position: 'absolute',
            top: '86px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 22px',
            backgroundColor: 'rgba(26, 27, 32, 0.94)',
            backdropFilter: 'blur(16px)',
            borderRadius: 'var(--r-pill)',
            border: '1px solid rgba(247, 226, 75, 0.45)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            color: '#FAF9F6',
            fontSize: '0.86rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            zIndex: 60,
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <Sparkles size={16} color="var(--lemon)" />
          <span>{upgradeStatusMessage}</span>
        </div>
      )}

      {/* Dedicated Remote Audio Player (Ensures incoming voice is ALWAYS heard in all modes) */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />

      {/* Main Stream Area */}
      <div
        style={{
          flex: 1,
          width: '100%',
          maxWidth: '1200px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 20px',
        }}
      >
        {/* Remote Video Stream (if video active, stream available, and other side video is not off) */}
        {callType === 'video' && remoteStream && !isRemoteVideoOff ? (
          <div
            style={{
              width: '100%',
              height: '100%',
              maxHeight: '74vh',
              borderRadius: '24px',
              overflow: 'hidden',
              backgroundColor: '#1A1B20',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              position: 'relative',
            }}
          >
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        ) : (
          /* Audio Call Mode or Remote Video Off: Display partner's profile picture */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              width: '100%',
              height: '100%',
            }}
          >
            {/* Animated Audio Wave Rings + Partner Profile Picture */}
            <div style={{ position: 'relative', margin: '30px 0 20px' }}>
              <div
                style={{
                  position: 'absolute',
                  inset: '-24px',
                  borderRadius: '50%',
                  border: '2px solid rgba(247, 226, 75, 0.25)',
                  animation: 'pulse 2.2s infinite ease-in-out',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '-12px',
                  borderRadius: '50%',
                  border: '2px solid rgba(247, 226, 75, 0.45)',
                  animation: 'pulse 1.6s infinite ease-in-out',
                }}
              />
              <img
                src={partner.photo}
                alt={partner.name}
                style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  position: 'relative',
                  border: '4px solid var(--lemon)',
                  boxShadow: '0 16px 40px rgba(247, 226, 75, 0.3)',
                }}
              />
            </div>

            <h3
              style={{
                fontFamily: 'var(--font-headline)',
                fontSize: '1.6rem',
                fontWeight: 800,
                color: '#FAF9F6',
                margin: '0 0 6px',
              }}
            >
              {partner.name}
            </h3>

            <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: '#B0B1B6' }}>
              {isConnecting ? 'Ringing and connecting securely...' : partner.profession}
            </p>

            {/* SparkDuo Live Audio Indicator */}
            {!isConnecting && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  fontSize: '0.78rem',
                  color: 'var(--lemon)',
                  fontWeight: 600,
                }}
              >
                <Volume2 size={15} />
                <span>Encrypted HD Audio Stream Active</span>
              </div>
            )}
          </div>
        )}

        {/* Local Video Thumbnail (Picture-in-Picture) */}
        {localStream && callType === 'video' && (
          <div
            style={{
              position: 'absolute',
              top: '16px',
              right: '32px',
              width: '130px',
              height: '175px',
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: '#1A1B20',
              border: '2px solid rgba(255, 255, 255, 0.25)',
              boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
              zIndex: 20,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isVideoMuted ? (
              /* Local camera is off: Display user's profile picture cleanly */
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#16171B',
                  padding: '10px',
                }}
              >
                <img
                  src={myUser?.photo || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'}
                  alt={myUser?.name || 'You'}
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2.5px solid var(--lemon)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
                  }}
                />
              </div>
            ) : (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: isFrontCamera ? 'scaleX(-1)' : 'none',
                }}
              />
            )}
            <div
              style={{
                position: 'absolute',
                bottom: '6px',
                right: '8px',
                backgroundColor: 'rgba(0,0,0,0.65)',
                color: '#FFFFFF',
                padding: '2px 6px',
                borderRadius: '6px',
                fontSize: '0.62rem',
                fontWeight: 700,
              }}
            >
              You
            </div>
          </div>
        )}
      </div>

      {/* Video Date Upgrade Invitation Card (Option 2 consent-first UX) */}
      {videoUpgradeRequest && (
        <div
          style={{
            position: 'absolute',
            bottom: '124px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '92%',
            maxWidth: '430px',
            backgroundColor: '#1C1D22',
            borderRadius: '24px',
            border: '2px solid var(--lemon)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
            padding: '22px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            zIndex: 100,
            animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              backgroundColor: 'rgba(247, 226, 75, 0.15)',
              border: '1.5px solid var(--lemon)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--lemon)',
              marginBottom: '12px',
            }}
          >
            <Video size={24} />
          </div>
          <h4
            style={{
              fontFamily: 'var(--font-headline)',
              fontSize: '1.14rem',
              fontWeight: 800,
              color: '#FAF9F6',
              margin: '0 0 6px',
            }}
          >
            Switch to a Video Date? ✨
          </h4>
          <p
            style={{
              fontSize: '0.84rem',
              color: '#B0B1B6',
              margin: '0 0 18px',
              lineHeight: 1.45,
            }}
          >
            {partner.name} invited you to turn on cameras and see each other face-to-face.
          </p>
          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
            <button
              onClick={() => respondToVideoUpgrade(false)}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: 'var(--r-pill)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                color: '#FAF9F6',
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Stay on Voice
            </button>
            <button
              onClick={() => respondToVideoUpgrade(true)}
              style={{
                flex: 1.3,
                padding: '12px',
                borderRadius: 'var(--r-pill)',
                border: 'none',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: 'var(--shadow-lemon)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              <Video size={16} />
              <span>Switch to Video</span>
            </button>
          </div>
        </div>
      )}

      {/* SparkDuo Icebreaker Prompts Drawer (For awkward silences) */}
      <div
        style={{
          width: '100%',
          maxWidth: '560px',
          padding: '0 20px',
          zIndex: 10,
        }}
      >
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(12px)',
            borderRadius: '18px',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'var(--lemon)',
                color: 'var(--ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Sparkles size={16} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--lemon)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Conversation Icebreaker
              </div>
              <p
                style={{
                  margin: '2px 0 0',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  color: '#FAF9F6',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                "{ICEBREAKER_PROMPTS[promptIndex]}"
              </p>
            </div>
          </div>

          <button
            onClick={nextPrompt}
            title="Next conversation prompt"
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--r-pill)',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: 'rgba(255,255,255,0.12)',
              color: '#FAF9F6',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              flexShrink: 0,
            }}
          >
            <span>Next</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Bottom Floating Control Dock */}
      <div
        style={{
          width: '100%',
          padding: '24px 20px 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '18px',
          zIndex: 10,
          background: 'linear-gradient(to top, rgba(15, 16, 20, 0.95), transparent)',
        }}
      >
        {/* Mic Toggle Button */}
        <button
          onClick={toggleMute}
          title={isMicMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: isMicMuted ? '#E03131' : 'rgba(255, 255, 255, 0.16)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            transition: 'all 0.15s ease',
          }}
        >
          {isMicMuted ? <MicOff size={22} /> : <Mic size={22} />}
        </button>

        {/* Video Toggle Button (Turn camera on/off or Invite to Video Date) */}
        <button
          onClick={toggleVideo}
          title={
            callType === 'audio'
              ? isWaitingForUpgradeResponse
                ? 'Waiting for partner response...'
                : 'Invite to Switch to Video Date'
              : isVideoMuted
              ? 'Turn Camera On'
              : 'Turn Camera Off'
          }
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: isWaitingForUpgradeResponse ? '2px solid var(--lemon)' : 'none',
            backgroundColor:
              callType === 'audio'
                ? isWaitingForUpgradeResponse
                  ? 'rgba(247, 226, 75, 0.22)'
                  : 'rgba(255, 255, 255, 0.16)'
                : isVideoMuted
                ? '#E03131'
                : 'rgba(255, 255, 255, 0.16)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: isWaitingForUpgradeResponse
              ? '0 0 20px rgba(247, 226, 75, 0.5)'
              : '0 8px 24px rgba(0,0,0,0.3)',
            transition: 'all 0.18s ease',
            position: 'relative',
          }}
        >
          {callType === 'audio' ? (
            <>
              <Video size={22} color={isWaitingForUpgradeResponse ? 'var(--lemon)' : '#FFFFFF'} />
              <Sparkles
                size={12}
                color="var(--lemon)"
                style={{ position: 'absolute', top: '10px', right: '10px' }}
              />
            </>
          ) : isVideoMuted ? (
            <VideoOff size={22} />
          ) : (
            <Video size={22} />
          )}
        </button>

        {/* Flip Camera Button (mobile front/back) */}
        <button
          onClick={flipCamera}
          title="Flip Camera"
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            transition: 'all 0.15s ease',
          }}
        >
          <RefreshCw size={20} />
        </button>

        {/* End Call Button (Big Red Button) */}
        <button
          onClick={endCall}
          title="End Call"
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: '#D32F2F',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(211, 47, 47, 0.45)',
            transform: 'scale(1)',
            transition: 'transform 0.15s ease',
          }}
        >
          <PhoneOff size={26} />
        </button>
      </div>
    </div>
  );
}

