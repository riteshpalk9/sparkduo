import React, { useRef, useEffect, useState } from 'react';
import { useCall, ICEBREAKER_PROMPTS } from '../../context/CallContext';
import { useAudioActivity } from '../../hooks/useAudioActivity';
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
  const [audioBlocked, setAudioBlocked] = useState(false);

  // Real-time audio activity detection & volume monitoring
  const { isLocalSpeaking, isRemoteSpeaking, localLevel, remoteLevel } = useAudioActivity({
    localStream,
    remoteStream,
    isMicMuted,
    isSimulatedPeer,
  });

  // Ensure any blocked audio element is unmuted and playing upon any user gesture
  const ensureAudioPlayback = () => {
    setAudioBlocked(false);
    if (remoteVideoRef.current && remoteVideoRef.current.srcObject) {
      remoteVideoRef.current.play().catch(() => {});
    }
    if (remoteAudioRef.current && remoteAudioRef.current.srcObject) {
      remoteAudioRef.current.muted = false;
      remoteAudioRef.current.play().catch(() => {});
    }
  };

  // Bind local stream to preview video
  useEffect(() => {
    if (localVideoRef.current && localStream && !isVideoMuted) {
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(() => {});
    }
  }, [localStream, isVideoMuted]);

  // When camera is turned off, immediately detach stream so Chromium releases descriptor
  useEffect(() => {
    if (isVideoMuted && localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, [isVideoMuted]);

  // Unified stream playback:
  // 1. remoteVideoRef renders the VIDEO track with muted=true (guarantees inline video autoplay on mobile with NO play button)
  // 2. remoteAudioRef renders the AUDIO track with muted=false and volume=1.0 (plays voice through device speakers)
  useEffect(() => {
    if (!remoteStream) return;

    // 1. Audio Playback: active across all call modes (Voice & Video)
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.volume = 1.0;
      remoteAudioRef.current.muted = false;
      remoteAudioRef.current
        .play()
        .then(() => setAudioBlocked(false))
        .catch((e) => {
          console.warn('[Remote Audio Play] Waiting for user gesture:', e);
          setAudioBlocked(true);
        });
    }

    // 2. Video Playback: active when video call and remote video is on
    const isVideoMode = callType === 'video' && !isRemoteVideoOff;
    if (isVideoMode && remoteVideoRef.current) {
      const videoTracks = remoteStream.getVideoTracks();
      if (videoTracks.length > 0) {
        // Video-only MediaStream with muted=true guarantees Android WebView renders frames without play poster
        remoteVideoRef.current.srcObject = new MediaStream([videoTracks[0]]);
        remoteVideoRef.current.muted = true;
        remoteVideoRef.current.play().catch((e) => {
          console.warn('[Remote Video Play] Note:', e);
        });
      }
    } else if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  }, [remoteStream, callState, callType, isRemoteVideoOff]);

  // Cleanup media element references on unmount
  useEffect(() => {
    return () => {
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    };
  }, []);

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
      onClick={ensureAudioPlayback}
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
      {/* Dynamic CSS animations for speaking waves */}
      <style>{`
        @keyframes avatarSpeechWave1 {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(1.48); opacity: 0; }
        }
        @keyframes avatarSpeechWave2 {
          0% { transform: scale(1); opacity: 0.55; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes avatarSpeechWave3 {
          0% { transform: scale(1); opacity: 0.35; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes micWavePulse1 {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(1.65); opacity: 0; }
        }
        @keyframes micWavePulse2 {
          0% { transform: scale(1); opacity: 0.55; }
          100% { transform: scale(2.05); opacity: 0; }
        }
        @keyframes soundBarJump {
          0%, 100% { height: 4px; }
          50% { height: 16px; }
        }
      `}</style>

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
          <div style={{ position: 'relative' }}>
            <img
              src={partner.photo}
              alt={partner.name}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: isRemoteSpeaking ? '2.5px solid var(--lemon)' : '2px solid rgba(247, 226, 75, 0.5)',
                boxShadow: isRemoteSpeaking ? '0 0 16px rgba(247, 226, 75, 0.7)' : 'none',
                transition: 'all 0.2s ease',
              }}
            />
            {isRemoteSpeaking && (
              <span
                style={{
                  position: 'absolute',
                  bottom: '-2px',
                  right: '-2px',
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--lemon)',
                  border: '2px solid #0F1014',
                }}
              />
            )}
          </div>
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
              ) : isRemoteSpeaking ? (
                <span style={{ color: 'var(--lemon)', fontWeight: 600 }}>Speaking now...</span>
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

      {/* Autoplay Unlock Notice (in case browser requires click to output sound) */}
      {audioBlocked && (
        <div
          onClick={ensureAudioPlayback}
          style={{
            position: 'absolute',
            top: '78px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 18px',
            backgroundColor: 'var(--lemon)',
            color: 'var(--ink)',
            borderRadius: 'var(--r-pill)',
            fontWeight: 800,
            fontSize: '0.84rem',
            cursor: 'pointer',
            zIndex: 100,
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            animation: 'pulse 1.8s infinite',
          }}
        >
          <Volume2 size={16} />
          <span>Tap anywhere to enable sound</span>
        </div>
      )}

      {/* Dedicated Remote Audio Player */}
      {/* CRITICAL: Never display:none! Chromium blocks/suspends audio rendering on display:none elements. */}
      {/* Positioned off-screen with 1px dimensions so Chromium layout actively renders incoming voice */}
      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
        style={{
          position: 'fixed',
          top: '-9999px',
          left: '-9999px',
          width: '1px',
          height: '1px',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />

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
            {/* Remote video element: muted=true guarantees immediate inline video autoplay without play poster */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />

            {/* Video Mode: Remote Partner Speaking Indicator (Google Meet style) */}
            {isRemoteSpeaking && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '20px',
                  left: '20px',
                  padding: '8px 14px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: 'rgba(15, 16, 20, 0.88)',
                  backdropFilter: 'blur(12px)',
                  border: '1.5px solid rgba(247, 226, 75, 0.5)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                  color: 'var(--lemon)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  zIndex: 25,
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '14px' }}>
                  <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.5s infinite ease-in-out' }} />
                  <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.75s infinite ease-in-out 0.2s' }} />
                  <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.55s infinite ease-in-out 0.4s' }} />
                </div>
                <span>{partner.name}</span>
              </div>
            )}
          </div>
        ) : (
          /* Audio Call Mode or Remote Video Off: Display partner's profile picture with Speaking Waves */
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
            {/* Partner Avatar + Dynamic Speech Wave Animations */}
            <div style={{ position: 'relative', margin: '30px 0 20px' }}>
              {/* When partner speaks: 3 radiating concentric wave rings pulse outward */}
              {isRemoteSpeaking ? (
                <>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-12px',
                      borderRadius: '50%',
                      border: '2.5px solid rgba(247, 226, 75, 0.7)',
                      animation: 'avatarSpeechWave1 1.6s infinite cubic-bezier(0.2, 0.8, 0.2, 1)',
                      pointerEvents: 'none',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-24px',
                      borderRadius: '50%',
                      border: '2px solid rgba(247, 226, 75, 0.5)',
                      animation: 'avatarSpeechWave2 1.6s infinite cubic-bezier(0.2, 0.8, 0.2, 1) 0.4s',
                      pointerEvents: 'none',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-36px',
                      borderRadius: '50%',
                      border: '1.5px solid rgba(247, 226, 75, 0.35)',
                      animation: 'avatarSpeechWave3 1.6s infinite cubic-bezier(0.2, 0.8, 0.2, 1) 0.8s',
                      pointerEvents: 'none',
                    }}
                  />
                </>
              ) : (
                /* Subtle ambient breathing rings when silent */
                <>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-24px',
                      borderRadius: '50%',
                      border: '2px solid rgba(247, 226, 75, 0.2)',
                      animation: 'pulse 2.4s infinite ease-in-out',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-12px',
                      borderRadius: '50%',
                      border: '2px solid rgba(247, 226, 75, 0.35)',
                      animation: 'pulse 1.8s infinite ease-in-out',
                    }}
                  />
                </>
              )}

              <img
                src={partner.photo}
                alt={partner.name}
                style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  position: 'relative',
                  border: isRemoteSpeaking ? '4px solid var(--lemon)' : '4px solid rgba(247, 226, 75, 0.7)',
                  boxShadow: isRemoteSpeaking
                    ? '0 0 45px rgba(247, 226, 75, 0.65)'
                    : '0 16px 40px rgba(247, 226, 75, 0.25)',
                  transition: 'all 0.25s ease',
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

            {/* SparkDuo Live Audio Status Pill with Real-time Speaking Feedback */}
            {!isConnecting && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 16px',
                  borderRadius: 'var(--r-pill)',
                  backgroundColor: isRemoteSpeaking ? 'rgba(247, 226, 75, 0.16)' : 'rgba(255, 255, 255, 0.08)',
                  border: isRemoteSpeaking ? '1px solid rgba(247, 226, 75, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)',
                  fontSize: '0.8rem',
                  color: 'var(--lemon)',
                  fontWeight: 700,
                  transition: 'all 0.2s ease',
                }}
              >
                {isRemoteSpeaking ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '14px' }}>
                      <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.5s infinite ease-in-out' }} />
                      <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.75s infinite ease-in-out 0.2s' }} />
                      <span style={{ width: '3px', backgroundColor: 'var(--lemon)', borderRadius: '2px', animation: 'soundBarJump 0.55s infinite ease-in-out 0.4s' }} />
                    </div>
                    <span>{partner.name} is speaking...</span>
                  </>
                ) : (
                  <>
                    <Volume2 size={15} />
                    <span>Encrypted HD Audio Stream Active</span>
                  </>
                )}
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
              border: isLocalSpeaking && !isMicMuted ? '2px solid var(--lemon)' : '2px solid rgba(255, 255, 255, 0.25)',
              boxShadow: isLocalSpeaking && !isMicMuted ? '0 0 20px rgba(247, 226, 75, 0.5)' : '0 12px 32px rgba(0,0,0,0.4)',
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
                backgroundColor: 'rgba(0,0,0,0.7)',
                color: isLocalSpeaking && !isMicMuted ? 'var(--lemon)' : '#FFFFFF',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '0.62rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {isLocalSpeaking && !isMicMuted && (
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: 'var(--lemon)' }} />
              )}
              <span>You</span>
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

      {/* SparkDuo Icebreaker Prompts Drawer */}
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
        {/* Mic Toggle Button with Google Meet Style Speaking Waves */}
        <div style={{ position: 'relative' }}>
          {/* Wave animation emanating from audio button when user speaks (Google Meet style) */}
          {isLocalSpeaking && !isMicMuted && (
            <>
              <div
                style={{
                  position: 'absolute',
                  inset: '-6px',
                  borderRadius: '50%',
                  border: '2.5px solid rgba(247, 226, 75, 0.75)',
                  animation: 'micWavePulse1 1.4s infinite cubic-bezier(0.2, 0.8, 0.2, 1)',
                  pointerEvents: 'none',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '-14px',
                  borderRadius: '50%',
                  border: '1.5px solid rgba(247, 226, 75, 0.45)',
                  animation: 'micWavePulse2 1.4s infinite cubic-bezier(0.2, 0.8, 0.2, 1) 0.35s',
                  pointerEvents: 'none',
                }}
              />
            </>
          )}

          <button
            onClick={toggleMute}
            title={isMicMuted ? 'Unmute Microphone' : isLocalSpeaking ? 'Speaking... (Click to mute)' : 'Mute Microphone'}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              border: isLocalSpeaking && !isMicMuted ? '2px solid var(--lemon)' : 'none',
              backgroundColor: isMicMuted
                ? '#E03131'
                : isLocalSpeaking
                ? 'rgba(247, 226, 75, 0.28)'
                : 'rgba(255, 255, 255, 0.16)',
              color: isLocalSpeaking && !isMicMuted ? 'var(--lemon)' : '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: isMicMuted
                ? '0 8px 24px rgba(224, 49, 49, 0.4)'
                : isLocalSpeaking
                ? '0 0 28px rgba(247, 226, 75, 0.65)'
                : '0 8px 24px rgba(0,0,0,0.3)',
              transition: 'all 0.18s ease',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {isMicMuted ? <MicOff size={22} /> : <Mic size={22} />}
          </button>
        </div>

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
