import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { getSocket } from '../services/socket';
import {
  playOutgoingRingtone,
  playIncomingChime,
  playConnectedChime,
  playEndedTone,
  stopAllCallSounds,
} from '../utils/callSounds';

const CallContext = createContext(null);

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export const ICEBREAKER_PROMPTS = [
  "What slow morning ritual grounds you the most?",
  "What creative work or passion project makes you lose track of time?",
  "Coffee shop sanctuary or outdoor hike at golden hour?",
  "What made you laugh or smile this week?",
  "What was the best meal or hidden spot you discovered recently in the city?",
  "Vinyl records, curated playlists, or quiet natural acoustics?",
  "What's one thing you're genuinely looking forward to this month?",
];

/**
 * Creates a synthetic MediaStream for simulated candidate calls (Maya, Julian, etc.)
 * Generates both animated visualizer video track and voice greeting audio track
 */
function createSimulatedCandidateMedia(candidate, callType = 'video') {
  // 1. Audio generation via Web Audio API
  let audioTrack = null;
  let audioContext = null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  if (AudioCtx) {
    try {
      audioContext = new AudioCtx();
      const dest = audioContext.createMediaStreamDestination();

      const osc1 = audioContext.createOscillator();
      const osc2 = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(261.63, audioContext.currentTime); // C4
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(329.63, audioContext.currentTime); // E4

      gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.03, audioContext.currentTime + 1.2);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(dest);

      osc1.start();
      osc2.start();

      audioTrack = dest.stream.getAudioTracks()[0];
    } catch (e) {
      console.warn('[Simulated Audio] Note:', e);
    }
  }

  // 2. Synthesized Speech greeting
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    setTimeout(() => {
      try {
        window.speechSynthesis.cancel();
        const greetingText = `Hey there! It's so nice to connect with you on SparkDuo. I'm really glad we matched! How has your week been going so far?`;
        const utterance = new SpeechSynthesisUtterance(greetingText);
        utterance.rate = 0.95;
        utterance.pitch = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            (v.name.includes('Samantha') ||
              v.name.includes('Google') ||
              v.name.includes('Natural') ||
              v.name.includes('Female'))
        );
        if (preferredVoice) utterance.voice = preferredVoice;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('[Simulated Speech] Note:', err);
      }
    }, 1200);
  }

  // 3. Dynamic Video Canvas Track (if video call)
  let videoTrack = null;
  let animId = null;

  if (callType === 'video' && typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src =
        candidate?.photo ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';

      let frame = 0;
      const render = () => {
        frame++;
        ctx.fillStyle = '#14151A';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Ambient radial light
        const grad = ctx.createRadialGradient(320, 240, 40, 320, 240, 260);
        grad.addColorStop(0, 'rgba(247, 226, 75, 0.22)');
        grad.addColorStop(1, 'rgba(15, 16, 20, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Breathing pulse calculation
        const scale = 1 + Math.sin(frame * 0.04) * 0.025;
        const pulse = Math.sin(frame * 0.06) * 10;

        // Outer glowing ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(320, 215, 112 + pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(247, 226, 75, 0.4)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Clipped avatar circle
        ctx.beginPath();
        ctx.arc(320, 215, 105, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        if (img.complete && img.naturalWidth > 0) {
          const w = 210 * scale;
          const h = 210 * scale;
          ctx.drawImage(img, 320 - w / 2, 215 - h / 2, w, h);
        } else {
          ctx.fillStyle = '#2A2D35';
          ctx.fill();
        }
        ctx.restore();

        // Watermark badge
        ctx.fillStyle = '#F7E24B';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`✨ ${candidate?.name || 'SparkDuo Date'} • Virtual Date`, 320, 370);

        ctx.fillStyle = 'rgba(250, 249, 246, 0.8)';
        ctx.font = '13px sans-serif';
        ctx.fillText(candidate?.profession || 'Verified Connection', 320, 395);
      };

      const interval = setInterval(render, 1000 / 30);
      animId = interval;

      if (canvas.captureStream) {
        const stream = canvas.captureStream(30);
        videoTrack = stream.getVideoTracks()[0];
      }
    } catch (err) {
      console.warn('[Simulated Canvas] Video track note:', err);
    }
  }

  const tracks = [];
  if (videoTrack) tracks.push(videoTrack);
  if (audioTrack) tracks.push(audioTrack);

  const finalStream = new MediaStream(tracks);
  finalStream._teardown = () => {
    if (animId) clearInterval(animId);
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return finalStream;
}

export function CallProvider({ children, currentUser }) {
  const [callState, setCallState] = useState('idle'); // 'idle' | 'calling' | 'incoming' | 'connected' | 'ended'
  const [callType, setCallType] = useState('video'); // 'video' | 'audio'
  const [callerData, setCallerData] = useState(null);
  const [activeMatch, setActiveMatch] = useState(null);
  const [activeCandidate, setActiveCandidate] = useState(null);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [previewStream, setPreviewStream] = useState(null);

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState('');
  const [isSimulatedPeer, setIsSimulatedPeer] = useState(false);
  const [isRemoteVideoOff, setIsRemoteVideoOff] = useState(false);
  const [videoUpgradeRequest, setVideoUpgradeRequest] = useState(null);
  const [isWaitingForUpgradeResponse, setIsWaitingForUpgradeResponse] = useState(false);
  const [upgradeStatusMessage, setUpgradeStatusMessage] = useState(null);

  // References to keep callbacks current and track hardware resources
  const peerConnectionRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const activeMatchRef = useRef(null);
  const activeCandidateRef = useRef(null);
  const targetUserIdRef = useRef(null);
  const candidateQueueRef = useRef([]);
  const simulatedStreamRef = useRef(null);
  const callStateRef = useRef('idle');

  // Strict hardware media tracking refs to prevent leftover camera/mic access
  const localStreamRef = useRef(null);
  const previewStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const liveTracksRef = useRef(new Set());

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    activeMatchRef.current = activeMatch;
  }, [activeMatch]);

  useEffect(() => {
    activeCandidateRef.current = activeCandidate;
  }, [activeCandidate]);

  // Clean timer & media streams on unmount or tab close / navigate away
  useEffect(() => {
    const handleUnload = () => {
      if (callStateRef.current !== 'idle') {
        const socket = getSocket();
        const mId = activeMatchRef.current?.id || callerData?.matchId;
        if (mId && socket) {
          socket.emit('call:end', {
            matchId: mId,
            duration: callDuration,
            callType,
          });
        }
        cleanupMediaStreams();
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      stopAllCallSounds();
      cleanupMediaStreams();
    };
  }, []);

  const startCallTimer = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setCallDuration(0);
    timerIntervalRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
  };

  const stopCallTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  /**
   * Drain any queued ICE candidates once remoteDescription is set
   */
  const drainCandidateQueue = async (pc) => {
    while (candidateQueueRef.current.length > 0) {
      const candidate = candidateQueueRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.warn('[WebRTC] Error adding queued ICE candidate:', e);
      }
    }
  };

  /**
   * Helper to retrieve WebRTC audio RTCRtpSender across transceiver & sender APIs
   */
  const getAudioSender = (pc) => {
    if (!pc) return null;
    if (typeof pc.getTransceivers === 'function') {
      const transceiver = pc.getTransceivers().find(
        (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
      );
      if (transceiver?.sender) return transceiver.sender;
    }
    if (typeof pc.getSenders === 'function') {
      return (
        pc.getSenders().find((s) => s.track?.kind === 'audio') ||
        null
      );
    }
    return null;
  };

  /**
   * Helper to retrieve WebRTC video RTCRtpSender across transceiver & sender APIs
   */
  const getVideoSender = (pc) => {
    if (!pc) return null;
    if (typeof pc.getTransceivers === 'function') {
      const transceiver = pc.getTransceivers().find(
        (t) => t.receiver?.track?.kind === 'video' || t.sender?.track?.kind === 'video'
      );
      if (transceiver?.sender) return transceiver.sender;
    }
    if (typeof pc.getSenders === 'function') {
      return (
        pc.getSenders().find((s) => s.track?.kind === 'video') ||
        pc.getSenders().find((s) => !s.track) ||
        null
      );
    }
    return null;
  };

  /**
   * Setup PeerConnection with STUN servers
   */
  const createPeerConnection = (matchId, stream, isVideoCall = true) => {
    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.close();
      } catch (e) {}
      peerConnectionRef.current = null;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    const socket = getSocket();

    let hasAudioTrack = false;
    let hasVideoTrack = false;
    // Stream out local tracks
    if (stream) {
      stream.getTracks().forEach((track) => {
        if (track.kind === 'video') hasVideoTrack = true;
        if (track.kind === 'audio') hasAudioTrack = true;
        pc.addTrack(track, stream);
      });
    }

    // Allocate audio transceiver if no local audio track present
    if (!hasAudioTrack) {
      try {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      } catch (e) {
        console.warn('[WebRTC] addTransceiver audio fallback:', e);
      }
    }

    // In a video call, if no local video track is present (e.g. user answered without video),
    // allocate a video transceiver so WebRTC negotiates the video m-line without opening camera hardware.
    if (!hasVideoTrack && isVideoCall) {
      try {
        pc.addTransceiver('video', { direction: 'sendrecv' });
      } catch (e) {
        console.warn('[WebRTC] addTransceiver video fallback:', e);
      }
    }

    // Stream in remote tracks
    pc.ontrack = (event) => {
      console.log('[WebRTC] Received remote track:', event.track.kind, event.track.id);
      event.track.enabled = true;
      const updateStream = () => {
        let stream = event.streams && event.streams[0];
        if (!stream) {
          stream = remoteStreamRef.current || new MediaStream();
          if (!stream.getTracks().some((t) => t.id === event.track.id)) {
            stream.addTrack(event.track);
          }
        }
        // Always construct a new MediaStream instance with all tracks
        // so React state detects the update and re-binds video elements!
        const freshStream = new MediaStream(stream.getTracks());
        remoteStreamRef.current = freshStream;
        setRemoteStream(freshStream);
      };

      updateStream();
      event.track.onunmute = () => {
        console.log('[WebRTC] Remote track unmuted:', event.track.kind);
        updateStream();
      };
    };

    // ICE Candidate exchange
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc:ice-candidate', {
          matchId,
          candidate: event.candidate,
          targetUserId: targetUserIdRef.current,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Connection state changed:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        setConnectionStatus('Connected');
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setConnectionStatus('Partner disconnected');
        // If peer connection was interrupted (e.g. killed tab or network drop), terminate call after brief grace period
        setTimeout(() => {
          if (
            peerConnectionRef.current &&
            (peerConnectionRef.current.connectionState === 'disconnected' ||
              peerConnectionRef.current.connectionState === 'failed')
          ) {
            handleCallEnded();
          }
        }, 2000);
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  // Setup Socket listener once at root level (no drops during lifecycle)
  useEffect(() => {
    const socket = getSocket();

    const handleIncomingCall = (data) => {
      if (callStateRef.current !== 'idle') {
        socket.emit('call:reject', {
          matchId: data.matchId,
          callerId: data.callerId,
          reason: 'busy',
          callType: data.callType,
        });
        return;
      }

      setCallerData(data);
      targetUserIdRef.current = data.callerId;
      setCallType(data.callType || 'video');
      setActiveMatch({ id: data.matchId });
      setCallState('incoming');
      setConnectionStatus('Incoming call...');
      playIncomingChime();

      if (data.callType === 'video') {
        startCameraPreview();
      }
    };

    const handleCallAccepted = async (data) => {
      stopAllCallSounds();
      stopCameraPreview();
      playConnectedChime();
      setCallState('connected');
      setConnectionStatus('Connected');
      setIsSimulatedPeer(Boolean(data.isCandidateSimulated));

      if (data.audioOnly) {
        setIsRemoteVideoOff(true);
      } else {
        setIsRemoteVideoOff(false);
      }

      startCallTimer();

      // If simulated peer (e.g. Maya, Julian), generate simulated candidate media stream
      if (data.isCandidateSimulated) {
        const simStream = createSimulatedCandidateMedia(
          activeCandidateRef.current,
          data.audioOnly ? 'audio' : 'video'
        );
        simulatedStreamRef.current = simStream;
        remoteStreamRef.current = simStream;
        setRemoteStream(simStream);
      } else if (peerConnectionRef.current) {
        // Real user WebRTC call: initiate offer
        try {
          const offer = await peerConnectionRef.current.createOffer();
          await peerConnectionRef.current.setLocalDescription(offer);
          socket.emit('webrtc:offer', {
            matchId: data.matchId,
            sdp: offer,
            targetUserId: data.calleeId || targetUserIdRef.current,
          });
        } catch (err) {
          console.error('[WebRTC] Error creating offer:', err);
        }
      }
    };

    const handleCallRejected = (data) => {
      stopAllCallSounds();
      playEndedTone();
      setConnectionStatus(data.reason === 'busy' ? 'User is busy' : 'Call declined');
      cleanupCall(true);
    };

    const handleCallEnded = () => {
      stopAllCallSounds();
      playEndedTone();
      setConnectionStatus('Call ended');
      cleanupCall(true);
    };

    const handleWebRTCOffer = async ({ sdp, from }) => {
      targetUserIdRef.current = from;
      const pc = peerConnectionRef.current;
      if (!pc) return;
      try {
        if (pc.signalingState !== 'stable' && pc.signalingState !== 'have-local-offer') {
          console.warn('[WebRTC] Signaling state is', pc.signalingState, '- ignoring duplicate or conflicting offer');
          return;
        }
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await drainCandidateQueue(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          matchId: activeMatchRef.current?.id || callerData?.matchId,
          sdp: answer,
          targetUserId: from,
        });
      } catch (err) {
        console.error('[WebRTC] Error handling offer:', err);
      }
    };

    const handleWebRTCAnswer = async ({ sdp }) => {
      const pc = peerConnectionRef.current;
      if (!pc) return;
      try {
        if (pc.signalingState !== 'have-local-offer') {
          console.warn('[WebRTC] Signaling state is', pc.signalingState, '- ignoring duplicate answer');
          return;
        }
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await drainCandidateQueue(pc);
      } catch (err) {
        console.error('[WebRTC] Error handling answer:', err);
      }
    };

    const handleWebRTCCandidate = async ({ candidate }) => {
      if (!candidate) return;
      const pc = peerConnectionRef.current;
      if (pc && pc.remoteDescription && pc.remoteDescription.type) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn('[WebRTC] Error adding ICE candidate:', err);
        }
      } else {
        candidateQueueRef.current.push(candidate);
      }
    };

    const handleRemoteVideoToggle = ({ isVideoMuted }) => {
      console.log('[WebRTC] Remote peer toggled video:', isVideoMuted);
      setIsRemoteVideoOff(Boolean(isVideoMuted));
    };

    const handleUpgradeRequest = (data) => {
      console.log('[Video Upgrade] Received invitation to switch to video:', data);
      setVideoUpgradeRequest(data);
      playIncomingChime();
    };

    const handleUpgradeResponse = async ({ accepted }) => {
      console.log('[Video Upgrade] Partner responded to upgrade:', accepted);
      setIsWaitingForUpgradeResponse(false);
      if (accepted) {
        setCallType('video');
        setIsRemoteVideoOff(false);
        setUpgradeStatusMessage('✨ Video Date accepted!');
        setTimeout(() => setUpgradeStatusMessage(null), 3500);
        await turnCameraOn();
      } else {
        const partnerName = activeCandidateRef.current?.name || callerData?.callerInfo?.name || 'Partner';
        setUpgradeStatusMessage(`${partnerName} prefers to keep this on voice for now`);
        setTimeout(() => setUpgradeStatusMessage(null), 4000);
      }
    };

    socket.on('call:incoming', handleIncomingCall);
    socket.on('call:accepted', handleCallAccepted);
    socket.on('call:rejected', handleCallRejected);
    socket.on('call:ended', handleCallEnded);
    socket.on('webrtc:offer', handleWebRTCOffer);
    socket.on('webrtc:answer', handleWebRTCAnswer);
    socket.on('webrtc:ice-candidate', handleWebRTCCandidate);
    socket.on('call:video-toggle', handleRemoteVideoToggle);
    socket.on('call:upgrade-request', handleUpgradeRequest);
    socket.on('call:upgrade-response', handleUpgradeResponse);

    return () => {
      socket.off('call:incoming', handleIncomingCall);
      socket.off('call:accepted', handleCallAccepted);
      socket.off('call:rejected', handleCallRejected);
      socket.off('call:ended', handleCallEnded);
      socket.off('webrtc:offer', handleWebRTCOffer);
      socket.off('webrtc:answer', handleWebRTCAnswer);
      socket.off('webrtc:ice-candidate', handleWebRTCCandidate);
      socket.off('call:video-toggle', handleRemoteVideoToggle);
      socket.off('call:upgrade-request', handleUpgradeRequest);
      socket.off('call:upgrade-response', handleUpgradeResponse);
    };
  }, []);

  /**
   * Start Live Camera Preview (Self-Mirror) before answering or calling
   */
  const startCameraPreview = async () => {
    try {
      if (previewStreamRef.current) return previewStreamRef.current;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      stream.getTracks().forEach((track) => liveTracksRef.current.add(track));
      previewStreamRef.current = stream;
      setPreviewStream(stream);
      return stream;
    } catch (err) {
      console.warn('[Camera Preview] Camera permission not granted or unavailable:', err);
      return null;
    }
  };

  /**
   * Stop Live Camera Preview and release camera hardware
   */
  const stopCameraPreview = () => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((track) => {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
        liveTracksRef.current.delete(track);
      });
      previewStreamRef.current = null;
    }
    setPreviewStream(null);
  };

  /**
   * Initiate Call (Voice or Video)
   */
  const startCall = async ({ match, candidate, type = 'video' }) => {
    stopCameraPreview();
    setCallType(type);
    setActiveMatch(match);
    setActiveCandidate(candidate);
    targetUserIdRef.current = candidate?.id || match.candidateId;
    setCallState('calling');
    setConnectionStatus('Ringing...');
    setIsMicMuted(false);
    setIsVideoMuted(type === 'audio');
    setIsRemoteVideoOff(type === 'audio');
    playOutgoingRingtone();

    const socket = getSocket();

    // Acquire user media with independent hardware sessions
    // (Separate audio and video requests ensure Chrome/Android OS can release each hardware device independently!)
    let audioStream = null;
    let videoStream = null;

    try {
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
    } catch (audioErr) {
      console.warn('[Call] No microphone available:', audioErr);
      setIsMicMuted(true);
    }

    if (type === 'video') {
      try {
        videoStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
      } catch (videoErr) {
        console.warn('[Call] No camera available:', videoErr);
        setIsVideoMuted(true);
      }
    }

    const initialTracks = [
      ...(audioStream ? audioStream.getTracks() : []),
      ...(videoStream ? videoStream.getTracks() : []),
    ];
    const stream = initialTracks.length > 0 ? new MediaStream(initialTracks) : null;

    if (stream) {
      stream.getTracks().forEach((track) => liveTracksRef.current.add(track));
      localStreamRef.current = stream;
      setLocalStream(stream);
    }

    createPeerConnection(match.id, stream, type === 'video');

    socket.emit('call:initiate', {
      matchId: match.id,
      calleeId: candidate?.id || match.candidateId,
      callType: type,
      callerInfo: {
        name: currentUser?.name || 'John Doe',
        photo:
          currentUser?.photo ||
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
        profession: currentUser?.profession || 'Visual Designer & Photographer',
      },
    });
  };

  /**
   * Accept Incoming Call
   */
  const acceptCall = async ({ audioOnly = false } = {}) => {
    stopAllCallSounds();
    stopCameraPreview();

    const socket = getSocket();
    const incomingCallType = callerData?.callType || callType;
    const isVideoCall = incomingCallType === 'video';

    // Keep callType as 'video' if either side started a video call
    setCallType(isVideoCall ? 'video' : 'audio');

    // Local user's camera is muted if user answered without video or if pure audio call
    const shouldMuteLocalVideo = Boolean(audioOnly) || !isVideoCall;
    setIsVideoMuted(shouldMuteLocalVideo);

    // Remote camera is only off if the original call was voice-only
    setIsRemoteVideoOff(!isVideoCall);

    setCallState('connected');
    setConnectionStatus('Connected');
    playConnectedChime();
    startCallTimer();

    let stream = null;
    try {
      if (isVideoCall && !shouldMuteLocalVideo) {
        // User answered WITH video: acquire camera and microphone independently
        let aStream = null;
        let vStream = null;
        try {
          aStream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
        } catch (e) {
          console.warn('[Call Accept] Microphone unavailable:', e);
          setIsMicMuted(true);
        }
        try {
          vStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: isFrontCamera ? 'user' : 'environment',
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          });
        } catch (e) {
          console.warn('[Call Accept] Camera unavailable:', e);
          setIsVideoMuted(true);
        }
        const combined = [
          ...(aStream ? aStream.getTracks() : []),
          ...(vStream ? vStream.getTracks() : []),
        ];
        stream = combined.length > 0 ? new MediaStream(combined) : null;
      } else {
        // User answered WITHOUT video: ONLY acquire microphone!
        // Physical camera hardware is NEVER accessed or opened (Google Meet style)
        stream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
      }
    } catch (err) {
      console.warn('[Call Accept] Camera/mic fallback:', err);
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
        setIsVideoMuted(true);
      } catch (e) {
        console.error('[Call Accept] Media capture failed:', e);
      }
    }

    if (stream) {
      stream.getTracks().forEach((track) => liveTracksRef.current.add(track));
      localStreamRef.current = stream;
      setLocalStream(stream);
    }

    const mId = callerData?.matchId || activeMatch?.id;
    createPeerConnection(mId, stream, isVideoCall);

    socket.emit('call:accept', {
      matchId: mId,
      callId: callerData?.callId,
      callerId: callerData?.callerId,
      audioOnly: Boolean(audioOnly),
    });
  };

  /**
   * Reject Incoming Call
   */
  const rejectCall = (reason = 'declined') => {
    stopAllCallSounds();
    stopCameraPreview();
    playEndedTone();

    const socket = getSocket();
    const mId = callerData?.matchId || activeMatch?.id;
    socket.emit('call:reject', {
      matchId: mId,
      callerId: callerData?.callerId,
      reason,
      callType,
    });

    cleanupCall(false);
  };

  /**
   * End Active Call
   */
  const endCall = () => {
    stopAllCallSounds();
    stopCameraPreview();
    stopCallTimer();
    playEndedTone();

    const socket = getSocket();
    const mId = activeMatch?.id || callerData?.matchId;
    if (mId) {
      socket.emit('call:end', {
        matchId: mId,
        duration: callDuration,
        callType,
      });
    }

    cleanupCall(false);
  };

  /**
   * In-Call Control: Mute / Unmute Mic (Google Meet style hardware release)
   */
  const toggleMute = async () => {
    const pc = peerConnectionRef.current;
    const currentStream = localStreamRef.current;

    if (!isMicMuted) {
      // -------------------------------------------------------------
      // MIC IS CURRENTLY ON -> MUTE & RELEASE HARDWARE
      // -------------------------------------------------------------
      // 1. Detach audio track from all WebRTC audio senders
      if (pc) {
        try {
          if (typeof pc.getSenders === 'function') {
            pc.getSenders().forEach((s) => {
              if (s.track && s.track.kind === 'audio') {
                s.replaceTrack(null);
              }
            });
          }
          const audioSender = getAudioSender(pc);
          if (audioSender) {
            await audioSender.replaceTrack(null);
          }
        } catch (e) {
          console.warn('[WebRTC] Error detaching audio track:', e);
        }
      }

      // 2. Completely STOP physical microphone hardware track (releases OS sensor & turns off indicator)
      liveTracksRef.current.forEach((track) => {
        if (track.kind === 'audio') {
          try {
            track.enabled = false;
            track.stop();
          } catch (e) {}
          liveTracksRef.current.delete(track);
        }
      });

      if (currentStream) {
        const audioTracks = currentStream.getAudioTracks();
        audioTracks.forEach((track) => {
          try {
            track.enabled = false;
            track.stop();
          } catch (e) {}
          currentStream.removeTrack(track);
        });
        setLocalStream(new MediaStream(currentStream.getTracks()));
      }

      setIsMicMuted(true);

    } else {
      // -------------------------------------------------------------
      // MIC IS CURRENTLY MUTED -> ACQUIRE MIC HARDWARE & STREAM
      // -------------------------------------------------------------
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
        const newAudioTrack = audioStream.getAudioTracks()[0];
        if (!newAudioTrack) return;

        liveTracksRef.current.add(newAudioTrack);

        let streamObj = localStreamRef.current;
        if (!streamObj) {
          streamObj = new MediaStream([newAudioTrack]);
          localStreamRef.current = streamObj;
        } else {
          // Remove any dead audio tracks
          streamObj.getAudioTracks().forEach((t) => streamObj.removeTrack(t));
          streamObj.addTrack(newAudioTrack);
        }
        setLocalStream(new MediaStream(streamObj.getTracks()));
        setIsMicMuted(false);

        // Attach new audio track to WebRTC peer connection & renegotiate if needed
        if (pc) {
          let audioTransceiver = null;
          if (typeof pc.getTransceivers === 'function') {
            audioTransceiver = pc.getTransceivers().find(
              (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
            );
          }

          let needsRenegotiation = false;

          if (audioTransceiver) {
            if (audioTransceiver.direction !== 'sendrecv') {
              audioTransceiver.direction = 'sendrecv';
              needsRenegotiation = true;
            }
            if (audioTransceiver.currentDirection !== 'sendrecv') {
              needsRenegotiation = true;
            }
            await audioTransceiver.sender.replaceTrack(newAudioTrack);
          } else {
            const audioSender = getAudioSender(pc);
            if (audioSender) {
              await audioSender.replaceTrack(newAudioTrack);
              needsRenegotiation = true;
            } else {
              pc.addTrack(newAudioTrack, streamObj);
              needsRenegotiation = true;
            }
          }

          if (needsRenegotiation && pc.signalingState === 'stable') {
            try {
              console.log('[WebRTC] Renegotiating SDP offer after unmuting microphone');
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              const socket = getSocket();
              const mId = activeMatchRef.current?.id || callerData?.matchId;
              socket.emit('webrtc:offer', {
                matchId: mId,
                sdp: offer,
                targetUserId: targetUserIdRef.current,
              });
            } catch (renegErr) {
              console.warn('[WebRTC] Renegotiation error on mic unmute:', renegErr);
            }
          }
        }
      } catch (err) {
        console.error('[Mic Unmute] Failed to acquire microphone:', err);
      }
    }
  };

  /**
   * Helper to turn camera on and connect to WebRTC (used by toggleVideo and upgrade flows)
   */
  const turnCameraOn = async () => {
    const pc = peerConnectionRef.current;
    try {
      const videoStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: isFrontCamera ? 'user' : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      const newVideoTrack = videoStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      liveTracksRef.current.add(newVideoTrack);

      let streamObj = localStreamRef.current;
      if (!streamObj) {
        streamObj = new MediaStream([newVideoTrack]);
        localStreamRef.current = streamObj;
      } else {
        streamObj.getVideoTracks().forEach((t) => streamObj.removeTrack(t));
        streamObj.addTrack(newVideoTrack);
      }
      setLocalStream(new MediaStream(streamObj.getTracks()));
      setCallType('video');
      setIsVideoMuted(false);

      // Attach new video track to WebRTC peer connection & renegotiate if needed
      if (pc) {
        let videoTransceiver = null;
        if (typeof pc.getTransceivers === 'function') {
          videoTransceiver = pc.getTransceivers().find(
            (t) => t.receiver?.track?.kind === 'video' || t.sender?.track?.kind === 'video'
          );
        }

        let needsRenegotiation = false;

        if (videoTransceiver) {
          if (videoTransceiver.direction !== 'sendrecv') {
            videoTransceiver.direction = 'sendrecv';
            needsRenegotiation = true;
          }
          if (videoTransceiver.currentDirection !== 'sendrecv') {
            needsRenegotiation = true;
          }
          await videoTransceiver.sender.replaceTrack(newVideoTrack);
        } else {
          const videoSender = getVideoSender(pc);
          if (videoSender) {
            await videoSender.replaceTrack(newVideoTrack);
            needsRenegotiation = true;
          } else {
            pc.addTrack(newVideoTrack, streamObj);
            needsRenegotiation = true;
          }
        }

        if (needsRenegotiation && pc.signalingState === 'stable') {
          try {
            console.log('[WebRTC] Renegotiating SDP offer after turning camera on');
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            const socket = getSocket();
            const mId = activeMatchRef.current?.id || callerData?.matchId;
            socket.emit('webrtc:offer', {
              matchId: mId,
              sdp: offer,
              targetUserId: targetUserIdRef.current,
            });
          } catch (renegErr) {
            console.warn('[WebRTC] Renegotiation error on camera toggle:', renegErr);
          }
        }
      }

      // Notify remote peer to switch to live video in real-time
      try {
        const socket = getSocket();
        const mId = activeMatchRef.current?.id || callerData?.matchId;
        socket.emit('call:video-toggle', {
          matchId: mId,
          isVideoMuted: false,
          targetUserId: targetUserIdRef.current,
        });
      } catch (e) {}
    } catch (err) {
      console.error('[Video Toggle] Failed to acquire camera:', err);
    }
  };

  /**
   * Helper to turn camera off and completely release hardware
   */
  const turnCameraOff = async () => {
    const pc = peerConnectionRef.current;
    const currentStream = localStreamRef.current;

    // 1. Detach video track from WebRTC senders
    if (pc) {
      try {
        if (typeof pc.getSenders === 'function') {
          pc.getSenders().forEach((s) => {
            if (s.track && s.track.kind === 'video') {
              s.replaceTrack(null);
            }
          });
        }
        const videoSender = getVideoSender(pc);
        if (videoSender) {
          await videoSender.replaceTrack(null);
        }
      } catch (e) {
        console.warn('[WebRTC] Error detaching video track:', e);
      }
    }

    // 2. Completely STOP physical camera hardware tracks across registry & stream
    liveTracksRef.current.forEach((track) => {
      if (track.kind === 'video') {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
        liveTracksRef.current.delete(track);
      }
    });

    stopCameraPreview();

    if (currentStream) {
      const videoTracks = currentStream.getVideoTracks();
      videoTracks.forEach((track) => {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
        currentStream.removeTrack(track);
      });
      setLocalStream(new MediaStream(currentStream.getTracks()));
    }

    setIsVideoMuted(true);

    // 3. Notify remote peer of camera mute state in real-time
    try {
      const socket = getSocket();
      const mId = activeMatchRef.current?.id || callerData?.matchId;
      socket.emit('call:video-toggle', {
        matchId: mId,
        isVideoMuted: true,
        targetUserId: targetUserIdRef.current,
      });
    } catch (e) {}
  };

  /**
   * Request Upgrade from Voice Call to Video Date (Option 2 invitation flow)
   */
  const requestVideoUpgrade = () => {
    if (isWaitingForUpgradeResponse) return;
    const socket = getSocket();
    const mId = activeMatchRef.current?.id || callerData?.matchId;
    if (!mId) return;

    setIsWaitingForUpgradeResponse(true);
    setUpgradeStatusMessage('Video invitation sent...');

    // Auto-dismiss waiting indicator after 20s if no response
    setTimeout(() => {
      setIsWaitingForUpgradeResponse((prev) => {
        if (prev) {
          setUpgradeStatusMessage(null);
          return false;
        }
        return prev;
      });
    }, 20000);

    // If simulated AI peer (Maya, Julian, etc.), auto-accept after 2.2s
    if (isSimulatedPeer) {
      setTimeout(async () => {
        setIsWaitingForUpgradeResponse(false);
        setCallType('video');
        setIsRemoteVideoOff(false);
        setUpgradeStatusMessage('✨ Video Date accepted!');
        setTimeout(() => setUpgradeStatusMessage(null), 3500);

        const simStream = createSimulatedCandidateMedia(activeCandidateRef.current, 'video');
        simulatedStreamRef.current = simStream;
        remoteStreamRef.current = simStream;
        setRemoteStream(simStream);

        await turnCameraOn();
      }, 2200);
      return;
    }

    socket.emit('call:upgrade-request', {
      matchId: mId,
      targetUserId: targetUserIdRef.current,
      callerInfo: {
        name: currentUser?.name || 'You',
        photo: currentUser?.photo || '',
      },
    });
  };

  /**
   * Respond to Video Upgrade Invitation (Accept or Decline)
   */
  const respondToVideoUpgrade = async (accept) => {
    const req = videoUpgradeRequest;
    setVideoUpgradeRequest(null);
    const socket = getSocket();
    const mId = req?.matchId || activeMatchRef.current?.id || callerData?.matchId;

    socket.emit('call:upgrade-response', {
      matchId: mId,
      targetUserId: req?.from || targetUserIdRef.current,
      accepted: Boolean(accept),
    });

    if (accept) {
      setCallType('video');
      setIsRemoteVideoOff(false);
      setUpgradeStatusMessage('✨ Switched to Video Date!');
      setTimeout(() => setUpgradeStatusMessage(null), 3500);
      await turnCameraOn();
    }
  };

  /**
   * In-Call Control: Turn Local Camera On / Off (Google Meet style hardware release)
   */
  const toggleVideo = async () => {
    // If in a voice call, tapping the camera button invites partner to upgrade to Video Date!
    if (callType === 'audio') {
      requestVideoUpgrade();
      return;
    }

    if (!isVideoMuted) {
      await turnCameraOff();
    } else {
      await turnCameraOn();
    }
  };

  /**
   * In-Call Control: Flip Camera
   */
  const flipCamera = async () => {
    if (isVideoMuted) {
      setIsFrontCamera((prev) => !prev);
      return;
    }

    const stream = localStreamRef.current;
    if (!stream) return;
    const nextFacing = !isFrontCamera;
    setIsFrontCamera(nextFacing);

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: nextFacing ? 'user' : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      const newTrack = newStream.getVideoTracks()[0];
      const oldTrack = stream.getVideoTracks()[0];

      if (oldTrack) {
        try {
          oldTrack.enabled = false;
          oldTrack.stop();
        } catch (e) {}
        liveTracksRef.current.delete(oldTrack);
        stream.removeTrack(oldTrack);
      }

      if (newTrack) {
        liveTracksRef.current.add(newTrack);
        stream.addTrack(newTrack);
        const pc = peerConnectionRef.current;
        if (pc) {
          const videoSender = getVideoSender(pc);
          if (videoSender) {
            await videoSender.replaceTrack(newTrack);
          }
        }
        setLocalStream(new MediaStream(stream.getTracks()));
      }
    } catch (err) {
      console.warn('[Camera Flip] Unable to flip camera:', err);
    }
  };

  /**
   * Rigorous Teardown & hardware release
   * Guarantees all camera and microphone tracks are stopped immediately
   */
  const cleanupMediaStreams = () => {
    // 1. Immediately stop every track in global live track registry
    liveTracksRef.current.forEach((track) => {
      try {
        track.enabled = false;
        track.stop();
      } catch (e) {}
    });
    liveTracksRef.current.clear();

    // 2. Stop localStream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
      });
      localStreamRef.current = null;
    }
    setLocalStream(null);

    // 3. Stop previewStream
    stopCameraPreview();

    // 4. Stop remoteStream
    if (remoteStreamRef.current) {
      if (remoteStreamRef.current._teardown) {
        try {
          remoteStreamRef.current._teardown();
        } catch (e) {}
      }
      remoteStreamRef.current.getTracks().forEach((track) => {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
      });
      remoteStreamRef.current = null;
    }
    setRemoteStream(null);

    // 5. Stop simulated stream
    if (simulatedStreamRef.current) {
      if (simulatedStreamRef.current._teardown) {
        try {
          simulatedStreamRef.current._teardown();
        } catch (e) {}
      }
      simulatedStreamRef.current.getTracks().forEach((track) => {
        try {
          track.enabled = false;
          track.stop();
        } catch (e) {}
      });
      simulatedStreamRef.current = null;
    }

    // 6. Stop all tracks in RTCPeerConnection
    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.getSenders().forEach((sender) => {
          if (sender.track) {
            try {
              sender.track.enabled = false;
              sender.track.stop();
            } catch (e) {}
          }
        });
        peerConnectionRef.current.getReceivers().forEach((receiver) => {
          if (receiver.track) {
            try {
              receiver.track.enabled = false;
              receiver.track.stop();
            } catch (e) {}
          }
        });
        peerConnectionRef.current.close();
      } catch (e) {}
      peerConnectionRef.current = null;
    }

    // 7. Stop any speech synthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
  };

  const cleanupCall = (delayed = false) => {
    stopCallTimer();
    stopAllCallSounds();
    // Hardware tracks are ALWAYS stopped instantly with zero delay
    cleanupMediaStreams();
    candidateQueueRef.current = [];

    const resetState = () => {
      setCallState('idle');
      setCallerData(null);
      setActiveMatch(null);
      setActiveCandidate(null);
      setCallDuration(0);
      setConnectionStatus('');
      setIsSimulatedPeer(false);
      setIsRemoteVideoOff(false);
      setVideoUpgradeRequest(null);
      setIsWaitingForUpgradeResponse(false);
      setUpgradeStatusMessage(null);
      targetUserIdRef.current = null;
    };

    if (delayed) {
      setTimeout(resetState, 1200);
    } else {
      resetState();
    }
  };

  return (
    <CallContext.Provider
      value={{
        currentUser,
        callState,
        callType,
        callerData,
        activeMatch,
        activeCandidate,
        localStream,
        remoteStream,
        previewStream,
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
        startCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute,
        toggleVideo,
        flipCamera,
        requestVideoUpgrade,
        respondToVideoUpgrade,
        startCameraPreview,
        stopCameraPreview,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
}
